import assert from 'node:assert/strict';
import {register} from 'node:module';
import {readFileSync} from 'node:fs';
register('./real-three-loader.mjs', import.meta.url);
// Canvas rasterization is a browser responsibility; build the real Three.js
// geometry here with a no-op 2D canvas adapter.
globalThis.document = {createElement: () => {
  const cv = {width: 1, height: 1};
  const pixels = (w, h) => ({data: new Uint8ClampedArray(w * h * 4), width: w, height: h});
  const g = new Proxy({canvas: cv, createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}}), measureText: s => ({width: String(s).length * 8}), getImageData: (x, y, w, h) => pixels(w, h), createImageData: pixels}, {get: (o, k) => k in o ? o[k] : () => {}});
  cv.getContext = () => g; return cv;
}};
const THREE = await import('three');
const {makeTestContract, makeStageContract} = await import('../src/contracts.js');
const {buildLocation} = await import('../src/world-builders.js');
const {buildVcopStage,buildVcopStageSteps} = await import('../src/vcop-stage.js');
const {buildChaseStage} = await import('../src/chase-stage.js?v=sv107');
const {firstRailObstruction} = await import('../src/rail-clearance.js');
const {buildDeparture, arrivalPose} = await import('../src/destination-arrival.js');
const {isContinuousClimb} = await import('../src/stairwell.js?v=sv127');
const {transferKind} = await import('../src/mission-transit.js?v=sv124');
const {
  createAreaTransition, destinationEntrance, alignEntrance, sourceExitAnchor, connectorProfile,
  destinationLocalPath, disposeSceneTree, preservedResources, vcopSceneKey,
} = await import('../src/area-streaming.js?v=sv146');

const V = p => new THREE.Vector3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]);
const forward = yaw => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function buildWaveScene(wave) {
  const s = new THREE.Scene();
  if (wave.mode === 'chase') buildChaseStage(s, {forward: !!wave.forwardChase});
  else if (wave.mode === 'vcop' && wave.arcadeLayout) buildVcopStage(s, wave.location, wave.arcadeLayout);
  else buildLocation(s, wave.location);
  s.updateMatrixWorld(true);
  return s;
}

// The outgoing camera is wherever the previous wave actually finished.
function sourceCam(wave) {
  const layout = wave.arcadeLayout;
  if (wave.mode === 'vcop' && layout?.scenes?.length) {
    const sc = layout.scenes.at(-1);
    return {cam: V(sc.cam), look: V(sc.look)};
  }
  return {cam: V(wave.vantage.cam), look: V(wave.vantage.look)};
}

function buildPair(from, to, decorateScenes = null) {
  const fromScene = from.mode === 'chase' ? new THREE.Scene() : buildWaveScene(from);
  const toScene = buildWaveScene(to);
  decorateScenes?.(fromScene, toScene);
  const {cam, look} = sourceCam(from);
  const depSet = buildDeparture(fromScene, from, to, cam, look, []);
  if (!depSet || depSet.continuous || depSet.parkedHeli || depSet.flightCabin) return null;
  const exitA = sourceExitAnchor(depSet);
  const enterA = destinationEntrance(to);
  const localPts = destinationLocalPath(to, enterA, toScene);
  assert.equal(firstRailObstruction(toScene, localPts, []), null, 'destination approach clear before parenting');
  const profile = connectorProfile(transferKind(from, to));
  const stage = createAreaTransition({fromScene, toScene, fromWave: from, toWave: to, depSet, enterA, localPts, profile, kind: transferKind(from, to)});
  return {fromScene, toScene, cam, look, depSet, exitA, enterA, localPts, profile, stage, from, to};
}

function checkStage(pair, label) {
  const {stage, depSet, exitA, enterA, profile, cam, look, to, toScene} = pair;
  assert(stage, `${label}: shared stage must build`);
  const {M} = stage;
  // 1. Rigid alignment: destination entrance plane sits `gap` along source exit.
  const exitEye = exitA.pos.y;
  const placed = M.apply(enterA.pos);
  const expectPlaced = {
    x: exitA.pos.x + forward(exitA.yaw).x * profile.gap,
    y: exitA.floorY + profile.rise,
    z: exitA.pos.z + forward(exitA.yaw).z * profile.gap,
  };
  assert(Math.abs(placed.x - expectPlaced.x) < 1e-4 && Math.abs(placed.y - expectPlaced.y) < 1e-4 && Math.abs(placed.z - expectPlaced.z) < 1e-4, `${label}: entrance aligned to exit`);
  // Destination's outward heading now faces back toward the source.
  const destOutWorld = enterA.yaw + M.theta;
  assert(Math.abs(wrap(destOutWorld - (exitA.yaw + Math.PI))) < 1e-6, `${label}: headings opposed`);
  // The real host hierarchy reproduces the same rigid transform for destination-local points.
  stage.host.updateMatrixWorld(true);
  for (const probe of [V(to.vantage.cam), V(to.vantage.look), new THREE.Vector3(enterA.inside.x, enterA.floorY + 1.62, enterA.inside.z)]) {
    const viaHierarchy = probe.clone().applyMatrix4(stage.toInner.matrixWorld);
    const viaMath = M.apply(probe);
    assert(viaHierarchy.distanceTo(viaMath) < 1e-4, `${label}: hierarchy matches rigid transform`);
  }
  // Both environments are mounted in the host at the same time.
  assert(stage.fromScene.parent === stage.fromRoot && stage.fromRoot.parent === stage.host, `${label}: source mounted`);
  assert(stage.toScene.parent === stage.toInner && stage.toInner.parent === stage.toRoot && stage.toRoot.parent === stage.host, `${label}: destination mounted`);
  assert(stage.host.children.includes(stage.connector), `${label}: connector mounted`);
  const destinationGround=toScene.getObjectByName('urban-ground');
  if(destinationGround)assert(destinationGround.visible, 'destination street/city geometry must not be hidden as backdrop');
  assert(stage.handoffDist>=stage.cum[stage.hostPts.reduce((best,p,i)=>p.distanceTo(M.apply(new THREE.Vector3(enterA.pos.x,enterA.floorY+(enterA.eye??1.62),enterA.pos.z)))<stage.hostPts[best].distanceTo(M.apply(new THREE.Vector3(enterA.pos.x,enterA.floorY+(enterA.eye??1.62),enterA.pos.z)))?i:best,0)]-.01,'handoff must not happen before doorway');
  // 2. Camera continuity across activation (host leg -> destination-local leg).
  const eps = 2e-4;
  const before = stage.sample(Math.max(0, stage.kHandoff - eps));
  const after = stage.sample(Math.min(1, stage.kHandoff + eps));
  assert(before.leg === 'host' && after.leg === 'destination', `${label}: leg flips at handoff`);
  assert(before.cam.distanceTo(M.apply(after.cam)) < 0.05, `${label}: camera position continuous across activation (${before.cam.distanceTo(M.apply(after.cam))})`);
  assert(Math.abs(wrap((after.yaw - M.theta) - before.yaw)) < 0.02, `${label}: heading continuous across activation`);
  assert(Math.abs(after.pitch - before.pitch) < 0.02, `${label}: pitch continuous across activation`);
  // 3. Start and end poses match the real cameras exactly.
  const start = stage.sample(0), end = stage.sample(1);
  // A car-stop departure brakes to the kerb in the live scene before the walk
  // starts, so its rail begins at the parked point; everything else starts at
  // the live combat camera.
  const startCam = depSet?.carStop ? V(depSet.carStop.park) : cam;
  assert(start.cam.distanceTo(startCam) < 0.06, `${label}: starts at the live camera`);
  const startDir = start.look.clone().sub(start.cam).normalize();
  const wantStart = look.clone().sub(cam).normalize();
  assert(startDir.dot(wantStart) > 0.995, `${label}: preserves start heading`);
  const toCam = V(to.vantage.cam), toLook = V(to.vantage.look);
  assert(end.cam.distanceTo(toCam) < 0.06, `${label}: ends at the next vantage`);
  const endDir = end.look.clone().sub(end.cam).normalize();
  const wantEnd = toLook.clone().sub(toCam).normalize();
  assert(endDir.dot(wantEnd) > 0.995, `${label}: ends on the next heading and pitch`);
  // 4. Camera moves smoothly: no frame-scale teleport anywhere along the rail.
  let prev = null;
  const steps = 120;
  for (let i = 0; i <= steps; i++) {
    const p = stage.sample(i / steps);
    const hostCam = p.leg === 'host' ? p.cam : M.apply(p.cam);
    if (prev) assert(hostCam.distanceTo(prev) < stage.total / 28, `${label}: no camera jump at k=${(i / steps).toFixed(2)} (${hostCam.distanceTo(prev).toFixed(2)}m)`);
    prev = hostCam;
  }
  // 5. Connector path is clear of architecture once doors slide open.
  stage.sample(Math.max(0, stage.kHandoff - 0.005));
  const doors = stage.doors.map(d => d.leaf);
  const gateIdx = stage.hostPts.reduce((best, p, i) => p.distanceTo(stage.M.apply(new THREE.Vector3(enterA.pos.x, enterA.floorY + 1.62, enterA.pos.z))) < stage.hostPts[best].distanceTo(stage.M.apply(new THREE.Vector3(enterA.pos.x, enterA.floorY + 1.62, enterA.pos.z))) ? i : best, 0);
  const connectorPts = stage.hostPts.slice(Math.max(0, gateIdx - Math.ceil(stage.profile.gap * 3) - 4), gateIdx + 2);
  const inLink = connectorPts.filter(p => p.distanceTo(M.apply(enterA.pos)) < stage.profile.gap + 1.5);
  if (inLink.length >= 2) {
    stage.connector.updateMatrixWorld(true);
    const hit = firstRailObstruction(stage.connector, inLink, doors);
    assert.equal(hit, null, `${label}: connector path blocked at ${hit && hit.point.toArray().map(n => n.toFixed(1))}`);
  }
  // 6. Destination approach is clear of the destination's own walls (checked
  // in host space now that the destination is parented under the rigid move).
  const destHit = firstRailObstruction(toScene, stage.localPts.map(p => M.apply(p)), []);
  assert.equal(destHit, null, `${label}: destination approach blocked at ${destHit && destHit.point.toArray().map(n => n.toFixed(1))}`);
  // 7. No black overlay: the shared stage is explicitly fade-free; each side's
  // local practicals stay full on their own side and crossfade only across the
  // connector window, so nothing dims mid-walk and source lamps are off by the door.
  assert.equal(stage.fadeFree, true, `${label}: fade-free flag`);
  const locals = stage.lights.filter(l => l.local);
  stage.sample(0);
  for (const l of locals.filter(l => l.side === 'from')) assert(Math.abs(l.light.intensity - l.base) < 1e-6, `${label}: source local light dimmed mid-transition`);
  for (const l of locals.filter(l => l.side === 'to')) assert(Math.abs(l.light.intensity) < 1e-6, `${label}: destination local light leaks into the source room`);
  stage.sample(Math.min(1, stage.kHandoff + 0.002));
  for (const l of locals.filter(l => l.side === 'to')) assert(Math.abs(l.light.intensity - l.base) < 1e-3, `${label}: destination local lights not full at the doorway (${l.light.intensity} vs ${l.base})`);
  for (const l of locals.filter(l => l.side === 'from')) assert(Math.abs(l.light.intensity) < 1e-3, `${label}: source local lights still bleeding at the doorway (${l.light.intensity} vs ${l.base})`);
  // 8. Activation hands the destination back pristine and disposes the connector.
  const toChildren = toScene.children.filter(c => !(stage.attachedTargets || []).includes(c)).length;
  const toPos = toScene.position.clone();
  const fromLightBase = stage.lights.filter(l => l.side === 'from').map(l => l.base);
  const dest = stage.activate();
  assert(dest === toScene, `${label}: returns destination scene`);
  assert(toScene.parent === null, `${label}: destination detached`);
  assert(stage.fromScene.parent === null, `${label}: source detached`);
  assert(stage.connector.parent === null, `${label}: connector detached`);
  assert.equal(stage.host.children.length, 0, `${label}: host emptied`);
  const bgAttached = stage.backgroundBlend && stage.backgroundBlend.mesh.parent === toScene;
  assert.equal(toScene.children.length, toChildren + (bgAttached ? 1 : 0), `${label}: destination geometry intact`);
  assert(toScene.position.distanceTo(toPos) < 1e-9 && Math.abs(toScene.rotation.y) < 1e-9, `${label}: destination transforms reset`);
  stage.lights.filter(l => l.side === 'from').forEach((l, i) => assert.equal(l.light.intensity, fromLightBase[i], `${label}: source lights restored`));
  assert.equal(stage.sample(stage.kHandoff + 0.01).leg, 'destination', `${label}: sampler keeps working after activation`);
  void exitEye;
}

// --- Scenario transitions covering the physical designs ---------------------
const scenarios = ['TROOFESCAPE', 'TUPSTAIRS', 'TEXITSTREET', 'TSTREETENTRY', 'TDISEMBARK', 'TBOARD', 'TELEVATOR', 'TCITY', 'TROOFSNIPER'];
let checked = 0;
const seenKinds = new Set();
for (const code of scenarios) {
  const contract = makeTestContract(code, 'a');
  const waves = contract.waves;
  for (let i = 0; i + 1 < waves.length; i++) {
    const from = waves[i], to = waves[i + 1];
    if (from.airborne) continue;
    if (to.airborne || to.roofLanding || to.mechanicalEncounter || to.missionLayout) continue;
    if (from.mechanicalEncounter) continue;
    if (from.mode === 'chase' && transferKind(from, to) === 'car-continuation') continue;
    if (isContinuousClimb(from, to)) continue;
    const pair = buildPair(from, to);
    if (!pair || !pair.stage) continue;
    checkStage(pair, `${code} ${i}->${i + 1} (${pair.stage.kind})`);
    seenKinds.add(transferKind(from, to));
    checked++;
  }
}
assert(checked >= 8, `expected at least 8 scenario transitions, checked ${checked}`);
for (const need of ['doorway', 'exit-side-street', 'building-entry', 'stairs-up', 'garage-exit']) {
  assert(seenKinds.has(need), `scenario coverage missing transition kind ${need} (saw ${[...seenKinds].join(', ')})`);
}
console.log(`Scenario transitions checked: ${checked} across ${[...seenKinds].join(', ')}`);

// --- Procedural layouts: seeds must join with the same guarantees -----------
let seedChecked = 0;
for (let seed = 1; seed <= 5; seed++) {
  const contract = makeStageContract(seed, 0, 'a', 'normal');
  for (let i = 0; i + 1 < contract.waves.length; i++) {
    const from = contract.waves[i], to = contract.waves[i + 1];
    if (from.mode === 'chase' || from.mode === 'sniper' || from.airborne || from.mechanicalEncounter) continue;
    if (to.mode === 'chase' || to.airborne || to.roofLanding || to.mechanicalEncounter || to.missionLayout) continue;
    if (isContinuousClimb(from, to)) continue;
    if (seedChecked >= 6) break;
    const pair = buildPair(from, to);
    if (!pair || !pair.stage) continue;
    checkStage(pair, `seed ${seed} ${i}->${i + 1} (${pair.stage.kind})`);
    seedChecked++;
  }
  if (seedChecked >= 6) break;
}
assert(seedChecked >= 3, `expected multi-seed procedural transitions, checked ${seedChecked}`);
console.log(`Procedural seed transitions checked: ${seedChecked}`);

// --- Cache keys distinguish different procedural layouts --------------------
const contractA = makeStageContract(7, 0, 'a', 'normal');
const vcopWaves = contractA.waves.filter(w => w.mode === 'vcop' && w.arcadeLayout);
assert(vcopWaves.length >= 1);
const lay = vcopWaves[0].arcadeLayout;
assert.notEqual(vcopSceneKey('tower', lay), vcopSceneKey('avenue', lay));
assert.notEqual(vcopSceneKey('tower', {...lay, seed: (lay.seed || 0) + 1}), vcopSceneKey('tower', lay));
assert.notEqual(vcopSceneKey('tower', {...lay, id: lay.id + '-b'}), vcopSceneKey('tower', lay));

// --- Shared resources are never disposed with an evicted scene --------------
{
  const sharedGeo = new THREE.BoxGeometry(1, 1, 1);
  const sharedMat = new THREE.MeshStandardMaterial({color: 0x445566});
  let sharedGeoDisposed = false, sharedMatDisposed = false, ownGeoDisposed = false, ownMatDisposed = false;
  for (const [o, flag] of [[sharedGeo, 'g'], [sharedMat, 'm']]) {
    const d = o.dispose.bind(o);
    o.dispose = () => { if (flag === 'g') sharedGeoDisposed = true; else sharedMatDisposed = true; d(); };
  }
  const ownGeo = new THREE.BoxGeometry(1, 1, 1), ownMat = new THREE.MeshStandardMaterial({color: 0x111111});
  const dg = ownGeo.dispose.bind(ownGeo), dm = ownMat.dispose.bind(ownMat);
  ownGeo.dispose = () => { ownGeoDisposed = true; dg(); };
  ownMat.dispose = () => { ownMatDisposed = true; dm(); };
  const live = new THREE.Scene();
  const liveMesh = new THREE.Mesh(sharedGeo, sharedMat);
  live.add(liveMesh);
  const victim = new THREE.Scene();
  victim.add(new THREE.Mesh(ownGeo, ownMat));
  victim.add(new THREE.Mesh(sharedGeo, sharedMat));
  const keep = preservedResources([live]);
  disposeSceneTree(victim, keep);
  assert.equal(ownGeoDisposed, true, 'evicted scene geometry released');
  assert.equal(ownMatDisposed, true, 'evicted scene material released');
  assert.equal(sharedGeoDisposed, false, 'shared geometry kept alive');
  assert.equal(sharedMatDisposed, false, 'shared material kept alive');
  assert(keep.has(sharedGeo) && keep.has(sharedMat));
}


// --- Mixed colour/photo backgrounds remain continuous through handoff ------
{
  const from = makeTestContract('TEXITSTREET', 'a').waves[0];
  const to = makeTestContract('TEXITSTREET', 'a').waves[1];
  let sky;
  const pair = buildPair(from, to, (fromScene, toScene) => {
    fromScene.background = new THREE.Color(0x12091f);
    sky = new THREE.DataTexture(new Uint8Array([110, 135, 160, 255]), 1, 1);
    sky.mapping = THREE.EquirectangularReflectionMapping;
    sky.colorSpace = THREE.SRGBColorSpace;
    sky.needsUpdate = true;
    toScene.background = sky;
  });
  assert(pair?.stage?.backgroundBlend, 'colour-to-photo sky transition gets a blend layer');
  const blend = pair.stage.backgroundBlend;
  const sourceLeaves = pair.fromScene.userData?.exitLeaves || [];
  if (sourceLeaves.length) {
    const before = sourceLeaves.map(({leaf,axis='x'}) => leaf.position[axis]);
    for (let i=0;i<=100;i++) pair.stage.sample(i/100);
    assert(sourceLeaves.some(({leaf,axis='x'},i) => Math.abs(leaf.position[axis]-before[i]) > 0.5), 'actual source-room exit panels open as the rail approaches');
    pair.stage.activate();
    sourceLeaves.forEach(({leaf,axis='x'},i) => assert.equal(leaf.position[axis], before[i], 'source panels restore after handoff'));
  }
  const connectorFloor = pair.stage.connector.children.find(o => o.material?.userData?.transitionFloor);
  assert(connectorFloor, 'connector floor uses a dedicated material');
  assert.equal(connectorFloor.material.map, null, 'connector floor is not covered by a contrasting tile texture');
  const roomFloorColors = new Set();
  pair.fromScene.traverse(o => {
    // Full-width room slabs only: the generated indoor connector floor is the
    // one deliberately contrasting finish.
    if (!(o.geometry?.parameters?.width >= 10)) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const mat of mats) if (mat?.userData?.silentVesperRoomFloor) roomFloorColors.add(mat.color.getHex());
  });
  assert(roomFloorColors.size <= 1, 'all rooms in one generated indoor area share one floor finish');
  blend.setMix(0);
  assert.equal(blend.uniforms.mixFactor.value, 0);
  blend.setMix(0.5);
  assert.equal(blend.uniforms.mixFactor.value, 0.5);
  blend.setMix(1);
  assert.equal(blend.uniforms.mixFactor.value, 1);
  const destination = pair.stage.activate();
  assert.equal(blend.mesh.parent, destination, 'blend remains mounted after destination activation');
  pair.stage.release();
  assert.equal(blend.mesh.parent, null, 'temporary background is released with the rail');
  sky.dispose();
}

// --- Repeated transitions do not accumulate state ---------------------------

{
  const from = makeTestContract('TEXITSTREET', 'a').waves[0];
  const to = makeTestContract('TEXITSTREET', 'a').waves[1];
  const fromScene = buildWaveScene(from), toScene = buildWaveScene(to);
  const fromKids = fromScene.children.length, toKids = toScene.children.length;
  const {cam, look} = sourceCam(from);
  for (let i = 0; i < 10; i++) {
    const depSet = buildDeparture(fromScene, from, to, cam, look, []);
    const stage = createAreaTransition({fromScene, toScene, fromWave: from, toWave: to, depSet, kind: transferKind(from, to)});
    assert(stage, `repeat ${i}: stage built`);
    stage.sample(0.3); stage.sample(0.8);
    stage.activate();
    // The background blend is adopted by the live destination on activate; it
    // has to leave with the host so repeated joins do not pile meshes up.
    stage.release();
    // Departure geometry owned by the source scene is the caller's to clean up.
    const dep = fromScene.getObjectByName('mission-departure');
    if (dep) fromScene.remove(dep);
    assert.equal(fromScene.children.length, fromKids, `repeat ${i}: source children stable`);
    assert.equal(toScene.children.length, toKids, `repeat ${i}: destination children stable`);
    assert.equal(stage.host.children.length, 0, `repeat ${i}: host emptied`);
  }
}

// --- Preparation must not mutate active gameplay state (source guard) -------
{
  const src = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('function prepareWaveEntry'), src.indexOf('function makeWaveRig'));
  assert(body.length > 100);
  for (const forbidden of ['applyLocation', 'clearAreaProps', 'setPhase', 'S.wave =', 'S.rail =', 'S.chars =', 'S.contract =']) {
    assert(!body.includes(forbidden), `prepareWaveEntry must not touch ${forbidden}`);
  }
  // Ordinary stream traversal never asks for a black fade.
  assert(/mode: 'stream'[^\n]*\n?[^\n]*fade: 0/.test(src), 'stream rail is created with fade 0');
  assert(/else if\(r\.mode==='stream'\)\{[\s\S]{0,400}r\.fade=0;/.test(src), 'stream rail keeps fade at 0 every frame');
}

// A complete stage is identical whether built synchronously or resumed.
{
  const wave=makeTestContract('TCITY','a').waves.find(w=>w.arcadeLayout);
  const a=new THREE.Scene(),b=new THREE.Scene();
  buildVcopStage(a,wave.location,wave.arcadeLayout);
  const work=buildVcopStageSteps(b,wave.location,wave.arcadeLayout);
  let count=0,next;
  do{next=work.next();count++;}while(!next.done);
  const signature=sc=>{const out=[];sc.traverse(o=>{if(o.isMesh)out.push([o.geometry.type,o.position.toArray(),o.rotation.y]);});return out;};
  assert(count>25,'stage construction must yield many small work units');
  assert.deepEqual(signature(a),signature(b),'incremental work preserves geometry and transforms');
  console.log('Incremental scene construction: '+count+' resumable steps with identical mesh layout.');
}
console.log('Area streaming: alignment, continuity, clearance, disposal, leaks and layout keys passed.');
