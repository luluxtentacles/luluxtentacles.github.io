import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs', import.meta.url);
const THREE = await import('three');
const {planStageLayout, applyStageLayout, sceneContentBounds, STAGE_AREA_GAP} = await import('../src/stage-layout.js');

function boxScene(width, x = 0) {
  const scene = new THREE.Scene();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 2, 4), new THREE.MeshBasicMaterial());
  mesh.position.x = x;
  scene.add(mesh);
  scene.updateMatrixWorld(true);
  return scene;
}

const a = boxScene(10, -3); // local x: -8..2
const b = boxScene(14, 4);  // local x: -3..11
const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 8, 6), new THREE.MeshBasicMaterial());
sky.name = 'flight-sky';
b.add(sky);
b.updateMatrixWorld(true);

assert.equal(sceneContentBounds(a).min.x, -8);
assert.equal(sceneContentBounds(b).max.x, 11, 'huge sky sphere must not inflate area bounds');

const gap = 20;
const plan = planStageLayout([{id: 'a', scene: a}, {id: 'b', scene: b}], gap);
assert.equal(plan.length, 2);
const firstMin = plan[0].offset.x + plan[0].bounds.min.x;
const firstMax = plan[0].offset.x + plan[0].bounds.max.x;
const secondMin = plan[1].offset.x + plan[1].bounds.min.x;
const secondMax = plan[1].offset.x + plan[1].bounds.max.x;
assert(Math.abs(firstMin) < 1e-6);
assert(Math.abs(firstMax - 10) < 1e-6);
assert(Math.abs(secondMin - (10 + gap)) < 1e-6, 'second area starts after the full clearance gap');
assert(secondMin >= firstMax + gap - 1e-6, 'areas must never overlap');
assert(Math.abs(secondMax - (10 + gap + 14)) < 1e-6);

applyStageLayout(plan);
assert.equal(a.userData.stageOffset.x, plan[0].offset.x);
assert.equal(b.userData.stageOffset.x, plan[1].offset.x);
assert.equal(b.userData.stageBounds.max.x, 11);
assert.equal(STAGE_AREA_GAP, 24);

console.log('Stage separation: backdrop-safe bounds and non-overlapping world offsets passed.');
