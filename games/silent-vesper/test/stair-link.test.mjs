import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs', import.meta.url);
// Canvas rasterization is a browser responsibility; build full real Three.js
// geometry and textures here using a no-op 2D canvas adapter.
globalThis.document = {createElement: () => {
  const cv = {width: 1, height: 1};
  const pixels = (w, h) => ({data: new Uint8ClampedArray(w * h * 4), width: w, height: h});
  const g = new Proxy({canvas: cv, createLinearGradient: () => ({addColorStop() {}}), createRadialGradient: () => ({addColorStop() {}}), measureText: s => ({width: String(s).length * 8}), getImageData: (x, y, w, h) => pixels(w, h), createImageData: pixels}, {get: (o, k) => k in o ? o[k] : () => {}});
  cv.getContext = () => g; return cv;
}};
const THREE = await import('three');
const {makeTestContract} = await import('../src/contracts.js');
const {buildLocation} = await import('../src/world-builders.js');
const {buildVcopStage} = await import('../src/vcop-stage.js');
const {buildDeparture} = await import('../src/destination-arrival.js');
const {isContinuousClimb} = await import('../src/stairwell.js?v=sv165');
const {transferKind} = await import('../src/mission-transit.js');
const {
  createAreaTransition, sourceExitAnchor, destinationEntrance, destinationLocalPath, trimDepartureAtGate,
} = await import('../src/area-streaming.js?v=sv165');
const V = p => new THREE.Vector3(p.x, p.y, p.z);

// Roof access is the enclosed lift now: no pair is a continuous stairwell
// climb, and the tower join builds a lift with closed doors and a floor counter.
for (const code of ['TUPSTAIRS', 'TROOFESCAPE']) {
  const ws = makeTestContract(code, 'a').waves;
  for (let i = 0; i + 1 < ws.length; i++) {
    assert.equal(isContinuousClimb(ws[i], ws[i + 1]), false, `${code} ${i}->${i + 1}: no continuous stairwell climb`);
  }
}

{
  const [from, to] = makeTestContract('TUPSTAIRS', 'a').waves;
  const fromScene = new THREE.Scene();
  buildVcopStage(fromScene, from.location, from.arcadeLayout);
  fromScene.updateMatrixWorld(true);
  const toScene = new THREE.Scene();
  buildLocation(toScene, to.location);
  toScene.updateMatrixWorld(true);
  const sc = from.arcadeLayout.scenes.at(-1);
  const dep = buildDeparture(fromScene, from, to, V(sc.cam), V(sc.look));
  assert.ok(dep && !dep.continuous, 'roof departure is a normal walk to the lift, not a continuous stair climb');
  assert.ok(!dep.root?.userData?.stairwell && !dep.root?.getObjectByName?.('stairwell'), 'no stairwell is built for the roof climb');
  if (!dep.continuous && !dep.carStop && dep.root.userData.gate) trimDepartureAtGate(dep);
  const exitA = sourceExitAnchor(dep);
  const enterA = destinationEntrance(to);
  const localPts = destinationLocalPath(to, enterA, toScene);
  const kind = transferKind(from, to);
  const stage = createAreaTransition({fromScene, toScene, fromWave: from, toWave: to, depSet: dep, kind, enterA, localPts});
  assert.ok(stage, 'roof-access lift stage builds');
  assert.equal(stage.profile.archetype, 'lift', 'roof climb uses the lift');
  assert.equal(stage.profile.closedDoors, true, 'lift has closed doors');
  assert.equal(stage.profile.floorCounter, true, 'lift has a floor counter');
  assert.ok(stage.profile.floors >= 4, 'floor counter counts the storeys to the roof');
  assert.ok(!stage.profile.layout.parts, 'no long stair parts are built');
  assert.equal(stage.connector.getObjectByName?.('dog-leg-stair'), undefined, 'no stairwell stair geometry in the lift connector');
  let prev = stage.sample(0).posHost, maxStep = 0;
  for (let i = 1; i <= 240; i++) {
    const s = stage.sample(i / 240);
    const pos = s.posHost;
    maxStep = Math.max(maxStep, pos.distanceTo(prev));
    prev = pos;
  }
  assert.ok(maxStep < 0.6, `lift rail has no teleport (${maxStep.toFixed(2)} m/step)`);
  stage.release();
}

console.log('Roof access takes the lift (closed doors, floor counter, smooth rail); no long stairs or continuous stairwell remain.');
