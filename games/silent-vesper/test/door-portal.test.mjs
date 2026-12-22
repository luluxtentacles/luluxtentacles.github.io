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
const {makeTestContract} = await import('../src/contracts.js');
const {buildVcopStage} = await import('../src/vcop-stage.js');
const {buildDeparture} = await import('../src/destination-arrival.js');
const {buildDoorPortal, renderDoorPortal, disposeDoorPortal, supportsDoorPortal} = await import('../src/door-portal.js');

const V = p => new THREE.Vector3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]);
const contract = makeTestContract('TEXITSTREET', 'a');
const from = contract.waves[0], to = contract.waves[1];
const scene = new THREE.Scene();
buildVcopStage(scene, from.location, from.arcadeLayout);
scene.updateMatrixWorld(true);
const toScene = new THREE.Scene();
buildVcopStage(toScene, to.location, to.arcadeLayout);
toScene.updateMatrixWorld(true);
const cam = V(from.vantage.cam), look = V(from.vantage.look);
const depSet = buildDeparture(scene, from, to, cam, look, []);
assert.equal(depSet.kind, 'exit-side-street');
assert.equal(supportsDoorPortal(depSet.kind), true);
const gate = V(depSet.root.userData.gate);
const oldLast = new THREE.Vector3(...depSet.points.at(-1));
const oldDur = depSet.dur;
assert.ok(oldLast.distanceTo(gate) > 5, 'legacy departure rail walked far past the outer door');

const portal = buildDoorPortal({depSet, fromWave: from, toWave: to, toScene, oldCam: cam, oldLook: look, fov: 60});
assert.ok(portal, 'exit-side-street must get a doorway portal');
assert.equal(depSet.portal, true);
assert.equal(depSet.arrivalSet, portal.arrivalSet);
assert.equal(portal.arrivalSet.root.parent, toScene, 'arrival preview lives in the destination scene');
assert.equal(portal.mesh.parent, depSet.root, 'portal plane lives on the source departure root');
assert.equal(portal.mesh.name, 'door-portal');
assert.ok(toScene.getObjectByName('destination-arrival'), 'destination arrival is prebuilt for immediate reuse');

const last = new THREE.Vector3(...depSet.points.at(-1));
const backoff = last.distanceTo(gate);
assert.ok(backoff > 0.9 && backoff < 1.2, `rail must stop just before the doorway, got ${backoff}`);
assert.ok(depSet.dur < oldDur, 'portal departure is shorter than the old fake-landing walk');
const gateLocal = depSet.root.worldToLocal(gate.clone());
assert.ok(Math.abs(portal.mesh.position.z - (gateLocal.z + 0.02)) < 1e-6, 'portal is mounted at the real outer exit plane');
assert.ok(portal.camera.position.distanceTo(new THREE.Vector3(...portal.arrivalSet.points[0])) < 1e-4, 'portal camera matches the arrival start pose');

let target = 'screen';
const calls = [];
const fakeRenderer = {
  getRenderTarget: () => target,
  setRenderTarget: (t) => { calls.push(t); target = t; },
  clear: () => {},
  render: (s, c) => calls.push([s, c]),
};
renderDoorPortal(fakeRenderer, portal);
assert.equal(portal.rendered, true);
assert.equal(target, 'screen', 'portal pass restores the main render target');
assert.ok(calls.includes(portal.target), 'portal renders into its own target');
const afterFirst = calls.length;
renderDoorPortal(fakeRenderer, portal);
assert.equal(calls.length, afterFirst, 'static portal view is not re-rendered every frame');
assert.equal(buildDoorPortal({depSet, fromWave: from, toWave: to, toScene, oldCam: cam, oldLook: look, fov: 60}), null, 'portal creation is idempotent for a destination with existing arrival');
disposeDoorPortal(portal);
assert.equal(portal.mesh.parent, null);
assert.equal(portal.disposed, true);

const src = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8');
assert.match(src, /if \(supportsDoorPortal\(set\.kind\)\)/);
assert.match(src, /if \(portal && rendererW\) renderDoorPortal\(rendererW, portal\)/);
assert.match(src, /r\.set\.shared\|\|r\.set\.continuous\|\|r\.set\.portal\|\|r\.fastHandoff/);
assert.match(src, /beginArrival\(r\.nextIdx,r\.opts,r\.fromWave,r\.oldCam,r\.oldLook,r\.toCam,r\.toLook,!!r\.set\?\.portal,r\.arrivalSet\|\|null\)/);

console.log('TEXITSTREET doorway portal, threshold trim, arrival reuse and zero-fade handoff checks passed.');
