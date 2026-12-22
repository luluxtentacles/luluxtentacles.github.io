import * as THREE from 'three';

export const STAGE_AREA_GAP = 24;

function isBackdrop(o) {
  if (!o?.isMesh) return true;
  const mat = Array.isArray(o.material) ? o.material[0] : o.material;
  if (o.userData?.keepBackdrop && o.name !== 'continuous-city-foundation') return true;
  if (o.name === '360-degree-background' || o.name === 'flight-sky' || o.name === 'transition-background-blend') return true;
  return !!(mat?.fog === false && mat?.depthWrite === false && !mat?.transparent &&
    (o.geometry?.parameters?.width >= 100 || o.geometry?.type === 'SphereGeometry'));
}

export function sceneContentBounds(scene) {
  if (!scene) return null;
  const box = new THREE.Box3();
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh || !o.visible || isBackdrop(o)) return;
    const b = new THREE.Box3().setFromObject(o);
    if (!b.isEmpty()) box.union(b);
  });
  return box.isEmpty() ? null : box;
}

// Lay independent area scenes out along +X with a hard clearance gap. The
// offsets are metadata for a future single-world/portal mount; active play
// still renders one detached scene at a time in its own local coordinates.
// Content bounds ignore sky domes and backdrop planes so a 900m sky sphere
// cannot inflate the separation distance.
export function planStageLayout(entries, gap = STAGE_AREA_GAP) {
  let cursor = 0;
  const plan = [];
  for (let i = 0; i < (entries || []).length; i++) {
    const entry = entries[i];
    const scene = entry?.scene || entry || null;
    const id = entry?.id ?? i;
    const bounds = sceneContentBounds(scene);
    const width = bounds ? Math.max(0, bounds.max.x - bounds.min.x) : 0;
    const offset = { x: bounds ? cursor - bounds.min.x : cursor, y: 0, z: 0 };
    plan.push({ id, scene, bounds, offset, width });
    cursor += width + Math.max(0, gap);
  }
  return plan;
}

export function applyStageLayout(plan) {
  for (const item of plan || []) {
    if (!item?.scene) continue;
    item.scene.userData.stageOffset = { ...item.offset };
    item.scene.userData.stageBounds = item.bounds
      ? { min: item.bounds.min.clone(), max: item.bounds.max.clone() }
      : null;
  }
  return plan;
}
