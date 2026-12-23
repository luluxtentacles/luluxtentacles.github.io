import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
register('./real-three-loader.mjs', import.meta.url);
globalThis.document = {createElement: () => {
  const cv = {width: 1, height: 1};
  const pixels = (w, h) => ({data: new Uint8ClampedArray(w * h * 4), width: w, height: h});
  const g = new Proxy({canvas: cv, createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}}), measureText: s => ({width: String(s).length * 8}), getImageData: (x, y, w, h) => pixels(w, h), createImageData: pixels}, {get: (o, k) => k in o ? o[k] : () => {}});
  cv.getContext = () => g; return cv;
}};
const THREE = await import('three');
const base = '../src/';
const {makeTestContract} = await import(base + 'contracts.js');
const {transferKind} = await import(base + 'mission-transit.js');
const {buildLocation} = await import(base + 'world-builders.js');
const {buildVcopStage} = await import(base + 'vcop-stage.js');
const {buildChaseStage} = await import(base + 'chase-stage.js');
const {firstRailObstruction} = await import(base + 'rail-clearance.js');
const {buildDeparture, buildDestinationArrival} = await import(base + 'destination-arrival.js');
const {
  createAreaTransition, destinationEntrance, destinationLocalPath,
  connectorProfile, trimDepartureAtGate, warmSharedStage,
} = await import(base + 'area-streaming.js');

const V = p => new THREE.Vector3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]);
function sceneFor(w) {
  const s = new THREE.Scene();
  const vcop = w.missionLayout || (w.mode === 'vcop' && w.arcadeLayout);
  if (w.mode === 'chase') buildChaseStage(s, {forward: !!w.forwardChase});
  else if (vcop) buildVcopStage(s, w.location, w.missionLayout || w.arcadeLayout);
  else buildLocation(s, w.location);
  s.updateMatrixWorld(true);
  return s;
}
function camFor(w) {
  const lay = w.missionLayout || w.arcadeLayout;
  if ((w.mode === 'vcop' || w.missionLayout) && lay?.scenes?.length) {
    const sc = lay.scenes.at(-1);
    return {cam: V(sc.cam), look: V(sc.look)};
  }
  return {cam: V(w.vantage.cam), look: V(w.vantage.look)};
}

const gallery = makeTestContract('TTRANS', 'a');
const joins = [];
const cuts = [];
const linked = [];
const culling = {};
for (let i = 0; i + 1 < gallery.waves.length; i++) {
  const from = gallery.waves[i], to = gallery.waves[i + 1];
  const kind = transferKind(from, to);
  const isLinkedRoof = !!(from.airborne && to.roofLanding && from.linkedRoof && from.linkedRoof === to.linkedRoof);
  if (isLinkedRoof) {
    const toScene = sceneFor(to);
    const {cam, look} = camFor(from);
    const arrival = buildDestinationArrival(toScene, from, to, cam, look);
    assert.equal(arrival.shared, true, `${kind}: linked roof must use shared arrival`);
    assert.ok(arrival.heli, `${kind}: shared roof arrival must carry the helicopter rig`);
    linked.push(kind);
    continue;
  }
  const fromScene = sceneFor(from), toScene = sceneFor(to);
  const {cam, look} = camFor(from);
  const dep = buildDeparture(fromScene, from, to, cam, look, []);
  assert.ok(!dep.routeBlocked && dep.points?.length >= 2, `${kind}: departure route must exist`);
  if (!dep.continuous && !dep.carStop && dep.root?.userData?.gate) {
    const before = dep.points.length;
    assert.equal(trimDepartureAtGate(dep), true, `${kind}: gate trim`);
    assert.ok(dep.points.length <= before, `${kind}: trim shortens path`);
  }
  if (kind === 'roof-heli') assert.ok(dep.parkedHeli, 'roof-heli uses parked-helicopter geometry');
  assert.ok(!dep.continuous && !dep.flightCabin, `${kind}: not a continuous-cabin fallback`);

  const enterA = destinationEntrance(to);
  assert.ok(enterA, `${kind}: destination entrance`);
  const localPts = destinationLocalPath(to, enterA, toScene);
  assert.ok(localPts && localPts.length >= 2, `${kind}: destination path`);
  assert.equal(firstRailObstruction(toScene, localPts, toScene.userData.vcopPlayerObstacles || []), null, `${kind}: destination path clear`);

  const stage = createAreaTransition({
    fromScene, toScene, fromWave: from, toWave: to, depSet: dep, kind, enterA, localPts,
  });
  if (!stage) {
    // Feathered cuts: the production profile refuses an unwalkable join
    // (street -> high sniper nest, roof -> flying heli, roof-walk over a
    // stair-tower climb, or an exit that would need a 5 m+ stair tower).
    const depEnd = dep.points.at(-1);
    const cutRise = (enterA.floorY ?? 0) - ((depEnd[1] ?? depEnd.y ?? 0) - 1.62);
    assert.ok(['arrival-roof', 'roof-heli', 'car-heli', 'street-heli', 'tower-heli'].includes(kind) || Math.abs(cutRise) > 4.2,
      `${kind}: only unwalkable pairs return no host (rise ${cutRise.toFixed(2)} m)`);
    cuts.push(kind);
    continue;
  }
  assert.ok(stage, `${kind}: shared geometry must build`);
  assert.ok(stage.connector, `${kind}: physical connector present`);
  assert.ok(stage.total > 0.5, `${kind}: camera rail has length`);
  assert.ok(stage.mixEnd > stage.mixStart, `${kind}: light/sky mix has a connector window`);
  assert.equal(stage.sample(0).mix, 0, `${kind}: source lighting stays full at departure start`);
  assert.equal(stage.sample(1).mix, 1, `${kind}: destination lighting is full at arrival`);
  assert.ok(stage.clippedMeshes.length > 0, `${kind}: doorway partition clipping active`);
  culling[kind] = (culling[kind] || 0) + stage.culledMeshes.length;
  if (i === 12) {
    assert.ok(stage.backgroundBlend, `${kind}: host carries the shared night sky`);
  }
  if (i === 12) {
    const dome = fromScene.getObjectByName('360-degree-background');
    assert.ok(dome && dome.visible === false, 'stairs-down hides the live source dome in host');
    stage.suspend();
    assert.equal(dome.visible, true, 'stairs-down suspend restores source dome for preview');
    stage.resume();
    assert.equal(dome.visible, false, 'stairs-down resume hides source dome again');
  }
  assert.equal(typeof stage.suspend, 'function');
  assert.equal(typeof stage.resume, 'function');

  const sample = stage.clippedMeshes[0];
  assert.equal(sample.o.material, sample.clipped, `${kind}: clipped material applied`);
  stage.suspend();
  assert.equal(sample.o.material, sample.original, `${kind}: suspend restores the live preview`);
  stage.resume();
  assert.equal(sample.o.material, sample.clipped, `${kind}: resume reapplies clipping`);
  if (stage.culledMeshes.length) {
    assert.equal(stage.culledMeshes[0].visible, false, `${kind}: far-half mesh culled`);
    stage.suspend();
    assert.equal(stage.culledMeshes[0].visible, true, `${kind}: suspend restores culled mesh`);
    stage.resume();
  }
  stage.release();
  joins.push(kind);
}

assert.ok(Object.values(culling).reduce((a, b) => a + b, 0) > 500, 'double-world culling removes clipped-side meshes');
assert.ok(culling['exit-side-street'] > 0, 'exit-side-street culls the far half of the street');
assert.ok(cuts.includes('roof-heli'), 'roof-heli is a feathered cut, not a host join');
assert.ok(cuts.includes('arrival-roof'), 'arrival-roof is a feathered cut, not a host join');
assert.equal(linked.length, 1, 'one linked roof landing handled by shared arrival');
assert.ok(joins.length >= 9, `expected most gallery pairs joined geometrically, got ${joins.length}`);

// The warmup must issue one real offscreen render and restore the prior target.
{
  const from = gallery.waves[1], to = gallery.waves[2];
  const fromScene = sceneFor(from), toScene = sceneFor(to);
  const {cam, look} = camFor(from);
  const dep = buildDeparture(fromScene, from, to, cam, look, []);
  trimDepartureAtGate(dep);
  const enterA = destinationEntrance(to);
  const localPts = destinationLocalPath(to, enterA, toScene);
  const stage = createAreaTransition({fromScene, toScene, fromWave: from, toWave: to, depSet: dep, kind: 'exit-side-street', enterA, localPts});
  let target = 'screen';
  const calls = [];
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: t => { calls.push(t); target = t; },
    clear: () => {}, render: (s, c) => calls.push([s, c]), autoClear: true,
  };
  assert.equal(warmSharedStage(renderer, stage, 16 / 9, 60), true);
  assert.equal(target, 'screen', 'warmup restores the main render target');
  assert.ok(calls.some(x => Array.isArray(x) && x[0] === stage.host), 'warmup renders the real shared host');
  stage.release();
}

const src = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
assert.doesNotMatch(src, /door-portal|buildDoorPortal|renderDoorPortal/, 'flat billboard path removed');
assert.match(src, /trimDepartureAtGate\(set\)/);
assert.match(src, /warmSharedStage\(rendererW, desc\.stage/);
assert.match(src, /desc\.stage\.suspend\?\.\(\)/);
assert.match(src, /stage\.resume\?\.\(\)/);
assert.match(src, /const airJoin = kind === 'roof-heli'/);
assert.doesNotMatch(src, /if \(wave\.airborne \|\| wave\.roofLanding\) return null/);

console.log(`Shared transitions: ${joins.length} real geometry joins + ${linked.length} linked-roof shared arrival passed.`);
