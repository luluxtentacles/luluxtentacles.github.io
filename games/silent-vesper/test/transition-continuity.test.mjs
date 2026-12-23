import assert from 'node:assert/strict';
import {register} from 'node:module';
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
const {buildDeparture} = await import(base + 'destination-arrival.js');
const {createUrbanVehicle} = await import(base + 'vehicle-art.js');
const {
  createAreaTransition, destinationEntrance, destinationLocalPath,
  sourceExitAnchor, trimDepartureAtGate,
} = await import(base + 'area-streaming.js');
const {firstRailObstruction} = await import(base + 'rail-clearance.js');

const V = p => new THREE.Vector3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]);
function sceneFor(w) {
  const s = new THREE.Scene();
  const lay = w.missionLayout || (w.mode === 'vcop' && w.arcadeLayout);
  if (w.mode === 'chase') buildChaseStage(s, {forward: !!w.forwardChase});
  else if (lay) buildVcopStage(s, w.location, lay);
  else buildLocation(s, w.location);
  s.updateMatrixWorld(true);
  return s;
}
function camFor(w) {
  const lay = w.missionLayout || w.arcadeLayout;
  const sc = (w.mode === 'vcop' || w.missionLayout) && lay?.scenes?.length ? lay.scenes.at(-1) : null;
  return {cam: V(sc?.cam || w.vantage.cam), look: V(sc?.look || w.vantage.look)};
}
function pairStage(from, to, allowCut = false) {
  const fromScene = sceneFor(from), toScene = sceneFor(to);
  const {cam, look} = camFor(from);
  const dep = buildDeparture(fromScene, from, to, cam, look, []);
  assert.ok(dep?.root && dep.points?.length >= 2, `${transferKind(from, to)}: departure route`);
  if (!dep.continuous && !dep.carStop && dep.root.userData.gate) trimDepartureAtGate(dep);
  const enterA = destinationEntrance(to);
  assert.ok(enterA, `${transferKind(from, to)}: destination entrance`);
  const localPts = destinationLocalPath(to, enterA, toScene);
  assert.ok(localPts?.length >= 2, `${transferKind(from, to)}: destination path`);
  const kind = transferKind(from, to);
  const stage = createAreaTransition({fromScene, toScene, fromWave: from, toWave: to, depSet: dep, kind, enterA, localPts});
  if (!allowCut) assert.ok(stage, `${kind}: production stage`);
  return {stage, dep, enterA, localPts, fromScene, toScene, kind};
}
const rigLevel = (from, to, kind) => !!(to?.airborne || to?.roofLanding || from?.airborne || ['roof-heli', 'car-heli', 'linked-roof-landing'].includes(kind));

// Every real gallery join must build through the production profile (no test
// profile override), with elevation taken from the two actual floors.
{
  const g = makeTestContract('TTRANS', 'a');
  let checked = 0;
  const cuts = [];
  for (let i = 0; i + 1 < g.waves.length; i++) {
    const from = g.waves[i], to = g.waves[i + 1], kind = transferKind(from, to);
    const linked = !!(from.airborne && to.roofLanding && from.linkedRoof && from.linkedRoof === to.linkedRoof);
    if (linked) continue;
    const {stage, dep} = pairStage(from, to, true);
    const exitA = sourceExitAnchor(dep), enterA = destinationEntrance(to);
    const actual = enterA.floorY - exitA.floorY;
    if (!stage) {
      // No walkable link: street -> high sniper nest, roof -> flying heli,
      // or an elevated roof-walk that would need a stair tower to the sky.
      const CUT = ['arrival-roof', 'roof-heli', 'car-heli', 'street-heli', 'tower-heli'];
      const STAIR = ['stairs-up', 'stairs-down', 'roof-to-street', 'tower-heli', 'stairs'];
      assert.ok(CUT.includes(kind) || (!STAIR.includes(kind) && Math.abs(actual) > 4.2),
        `${kind}: only unwalkable elevation / air pairs cut (rise ${actual.toFixed(2)} m)`);
      cuts.push(kind);
      continue;
    }
    if (!rigLevel(from, to, kind) && Math.abs(actual) >= 0.14) {
      assert.ok(Math.abs(stage.profile.rise - actual) < 0.005,
        `${kind}: connector rise ${stage.profile.rise} tracks floor delta ${actual.toFixed(2)}`);
    } else {
      assert.equal(stage.profile.rise, 0, `${kind}: rig-level join stays level`);
    }
    // All floor pieces stop at the two clip planes: no overlapping coplanar
    // slabs at either seam (the source of flicker).
    const t = 0.035;
    stage.connector.traverse(o => {
      if (!o.isMesh || !o.material?.userData?.transitionFloor) return;
      const d = o.geometry.parameters.depth;
      assert.ok(o.position.z - d / 2 >= t - 1e-6, `${kind}: connector floor starts behind source seam`);
      assert.ok(o.position.z + d / 2 <= stage.profile.gap - t + 1e-6, `${kind}: connector floor ends before destination seam`);
    });
    // A connector must not use a sampled panorama as its sky.
    if (stage.backgroundBlend) {
      const sh = stage.backgroundBlend.mesh.material.fragmentShader || '';
      assert.ok(!/texture2D|sampler2D/.test(sh), `${kind}: sky blend is a tone, not a rendered outside image`);
      assert.ok(!stage.backgroundBlend.uniforms.toMap && !stage.backgroundBlend.uniforms.fromMap);
    }
    stage.release();
    checked++;
  }
  assert.ok(checked >= 10, `all gallery joins checked (${checked})`);
  assert.ok(cuts.includes('arrival-roof') && cuts.includes('roof-heli'), `cut hand-overs exercised (${cuts.join(', ')})`);
}

// Tall vertical changes become multi-flight stairwells and the camera rail
// follows the landings rather than cutting diagonally through one flight.
{
  const [from, to] = makeTestContract('TUPSTAIRS', 'a').waves;
  const {stage, dep, enterA} = pairStage(from, to);
  const rise = enterA.floorY - sourceExitAnchor(dep).floorY;
  assert.ok(rise > 12, `tower climb has real elevation (${rise.toFixed(1)} m)`);
  assert.equal(stage.profile.archetype, 'stairs');
  assert.ok(stage.profile.layout.segments.length >= 4, 'tower climb uses multiple flights');
  assert.ok(stage.profile.layout.platforms.length === stage.profile.layout.segments.length + 1, 'each flight lands on a deck');
  let prev = stage.sample(0).posHost, maxStep = 0;
  const deckYs = new Set();
  for (let i = 1; i <= 360; i++) {
    const s = stage.sample(i / 360);
    const pos = s.posHost;
    maxStep = Math.max(maxStep, pos.distanceTo(prev));
    if (s.leg === 'host' && Math.abs(pos.y - Math.round(pos.y * 2) / 2) < 0.05) deckYs.add(Math.round(pos.y));
    prev = pos;
  }
  assert.ok(maxStep < 0.6, `tower rail has no teleport (${maxStep.toFixed(2)} m/step)`);
  assert.ok(deckYs.size >= 3, 'camera visits multiple landing elevations');
  stage.release();
}

// Train boarding leaves the platform toward the parked train side and enters
// the train's side portal, never its end coupling.
{
  const [platform, train] = makeTestContract('TLINE', 'a').waves;
  const {stage, dep, enterA, fromScene, localPts} = pairStage(platform, train);
  assert.equal(dep.root.userData.trainBoard, true, 'platform departure uses train side door');
  assert.ok(enterA.layoutKind === 'train-side-door', 'train entrance is the side portal');
  assert.equal(enterA.pos.x, train.arcadeLayout.rooms[0].portal.threshold.x);
  assert.equal(enterA.pos.z, train.arcadeLayout.rooms[0].portal.threshold.z);
  assert.ok(stage.profile.half <= 1.35, 'train connector fits a train doorway');
  assert.ok(stage.profile.gap <= 1.36, 'train connector is a short side boarding link');
  assert.equal(firstRailObstruction(fromScene, dep.points), null, 'platform walk reaches the clear edge');
  assert.equal(firstRailObstruction(stage.toScene, localPts), null, 'train interior aisle is clear');
  stage.release();
}

// Chase arrivals aim at the rear side door, and the player cabin carries a
// real bench/backrest plus an open door on the seat side.
{
  const {stage, enterA} = pairStage(...makeTestContract('TBOARD', 'a').waves);
  assert.ok(/^chase-side-door/.test(enterA.layoutKind), 'car entrance is the side door');
  assert.ok(Math.abs(enterA.pos.x - 0.94) < 0.01, 'car door plane sits at the body side');
  assert.ok(Math.abs(enterA.yaw - Math.PI / 2) < 0.01, 'car door faces sideways off the seat');
  assert.ok(stage.profile.half <= 1.21, 'car connector fits the side doorway');
  stage.release();
  for (const side of [-1, 1]) {
    const car = createUrbanVehicle({player: true, openSide: side});
    assert.equal(car.userData.kind, 'sedan');
    assert.equal(car.userData.openSide, side);
    assert.ok(car.userData.rearSeat?.cushion?.isMesh, 'procedural rear seat cushion exists');
    assert.equal(car.userData.rearSeat.cushion.name, 'rear-bench-cushion');
    assert.equal(car.userData.rearSeat.backrest.name, 'rear-bench-back');
    assert.ok(car.userData.rearSeat.cushion.visible && car.userData.rearSeat.backrest.visible, 'back seat renders');
    const door = car.getObjectByName('open-side-door');
    assert.ok(door, 'open side door is real geometry');
    assert.equal(Math.sign(door.position.x), side, 'door is on the camera-seat side');
    assert.equal(Math.sign(door.rotation.y), side, 'door swings outward');
    assert.equal(car.userData.rearSeat.cushion.material, car.userData.rearSeat.backrest.material);
  }
}
console.log('Transition continuity: elevation, multi-flight landings, car side door/cabin, train side boarding, backdrop imagery and seam overlap passed.');
