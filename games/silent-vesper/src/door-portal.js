import * as THREE from 'three';
import {buildDestinationArrival, arrivalPose} from './destination-arrival.js?v=sv149';
import {railTravelDuration} from './rail-motion.js?v=sv108';

// Doorway portal for exits where the destination is already preloaded. The
// destination is rendered once into a small texture from the arrival camera's
// start pose; the source world is still the only full scene in the main pass.
const PORTAL_KINDS = new Set(['exit-side-street']);
const PORTAL_WIDTH = 2.25;
const PORTAL_HEIGHT = 2.78;
const PORTAL_CENTER_Y = 1.42;
const PORTAL_BACKOFF = 1.05;
const PORTAL_RT_W = 384;
const PORTAL_RT_H = 480;

const V = p => p?.isVector3 ? p.clone() : new THREE.Vector3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]);

export function supportsDoorPortal(kind) {
  return PORTAL_KINDS.has(kind);
}

// Return the prefix of a polyline ending near `endPoint`, optionally backed
// off along the path so the camera never reaches the portal plane itself.
export function trimTransferPath(points, endPoint, backoff = 0) {
  if (!Array.isArray(points) || points.length < 2) return null;
  const pts = points.map(V);
  const end = V(endPoint);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), ab = new THREE.Vector3(), ap = new THREE.Vector3();
  let best = null;
  for (let i = 1; i < pts.length; i++) {
    a.copy(pts[i - 1]); b.copy(pts[i]); ab.copy(b).sub(a);
    const len2 = ab.lengthSq();
    if (len2 < 1e-9) continue;
    ap.copy(end).sub(a);
    const t = Math.max(0, Math.min(1, ap.dot(ab) / len2));
    const q = a.clone().addScaledVector(ab, t);
    const d2 = q.distanceToSquared(end);
    if (!best || d2 < best.d2) best = { d2, i, q };
  }
  if (!best) return null;
  let upTo = 0;
  for (let i = 1; i < best.i; i++) upTo += pts[i].distanceTo(pts[i - 1]);
  upTo += best.q.distanceTo(pts[best.i - 1]);
  const stopAt = Math.max(0, upTo - Math.max(0, backoff));
  const out = [pts[0].clone()];
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const a2 = pts[i - 1], b2 = pts[i], seg = a2.distanceTo(b2);
    if (seg < 1e-9) continue;
    if (run + seg >= stopAt) {
      const t = Math.max(0, Math.min(1, (stopAt - run) / seg));
      if (t > 1e-4) out.push(a2.clone().lerp(b2, t));
      break;
    }
    out.push(b2.clone());
    run += seg;
  }
  const cleaned = [];
  for (const p of out) {
    if (!cleaned.length || V(cleaned.at(-1)).distanceTo(p) > 1e-4) cleaned.push([p.x, p.y, p.z]);
  }
  return cleaned.length >= 2 ? cleaned : null;
}

function disposeArrivalPreview(arrivalSet) {
  if (!arrivalSet?.root) return;
  arrivalSet.root.removeFromParent();
  arrivalSet.root.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry?.dispose?.();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) m?.dispose?.();
  });
}

export function buildDoorPortal({ depSet, fromWave, toWave, toScene, oldCam, oldLook, fov = 60 }) {
  if (!supportsDoorPortal(depSet?.kind) || !depSet.root?.userData?.gate || !toScene) return null;
  if (!toWave?.arcadeLayout?.rooms?.length || toWave.mode !== 'vcop') return null;
  if (toScene.getObjectByName('destination-arrival')) return null;
  let arrivalSet;
  try {
    arrivalSet = buildDestinationArrival(toScene, fromWave, toWave, oldCam, oldLook);
  } catch (e) {
    console.warn('Door portal arrival preview failed', e);
    return null;
  }
  if (!arrivalSet?.root || !arrivalSet.points?.length) {
    disposeArrivalPreview(arrivalSet);
    return null;
  }
  let pose;
  try {
    pose = arrivalPose(arrivalSet, 0);
  } catch (e) {
    console.warn('Door portal camera preview failed', e);
    disposeArrivalPreview(arrivalSet);
    return null;
  }

  const root = depSet.root;
  root.updateMatrixWorld(true);
  const gateWorld = V(root.userData.gate);
  const gateLocal = root.worldToLocal(gateWorld.clone());
  const headingBefore = V(depSet.look).sub(V(depSet.target));
  if (headingBefore.lengthSq() < 1e-6) headingBefore.set(0, 0, -1);
  headingBefore.normalize();
  const trimmed = trimTransferPath(depSet.points, gateWorld, PORTAL_BACKOFF);
  if (!trimmed) {
    disposeArrivalPreview(arrivalSet);
    return null;
  }

  const target = new THREE.WebGLRenderTarget(PORTAL_RT_W, PORTAL_RT_H, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: true, stencilBuffer: false,
  });
  target.texture.name = 'door-portal-view';
  const camera = new THREE.PerspectiveCamera(fov, PORTAL_WIDTH / PORTAL_HEIGHT, 0.5, 1200);
  camera.position.copy(pose.cam);
  camera.lookAt(pose.look);
  camera.updateMatrixWorld(true);

  const geometry = new THREE.PlaneGeometry(PORTAL_WIDTH, PORTAL_HEIGHT);
  const material = new THREE.MeshBasicMaterial({
    map: target.texture, side: THREE.DoubleSide, depthWrite: false, fog: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'door-portal';
  mesh.position.set(gateLocal.x, PORTAL_CENTER_Y, gateLocal.z + 0.02);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  root.add(mesh);

  depSet.points = trimmed;
  const last = V(trimmed.at(-1));
  depSet.target = last.toArray();
  depSet.look = last.clone().add(headingBefore).toArray();
  const pathLen = trimmed.reduce((sum, p, i) => i ? sum + V(p).distanceTo(V(trimmed[i - 1])) : 0, 0);
  depSet.dur = Math.max(0.8, railTravelDuration(pathLen, depSet.kind, false));
  depSet.arrivalSet = arrivalSet;

  const portal = {
    mesh, geometry, material, target, camera, scene: toScene, arrivalSet,
    rendered: false, age: 0, disposed: false,
  };
  root.userData.doorPortal = portal;
  depSet.portal = true;
  return portal;
}

export function renderDoorPortal(renderer, portal) {
  if (!renderer || !portal || portal.disposed) return;
  portal.age = (portal.age || 0) + 1;
  if (portal.rendered && portal.age % 30 !== 0) return;
  const prevTarget = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(portal.target);
    renderer.clear();
    renderer.render(portal.scene, portal.camera);
  } finally {
    renderer.setRenderTarget(prevTarget);
    portal.rendered = true;
  }
}

export function disposeDoorPortal(portal) {
  if (!portal || portal.disposed) return;
  portal.disposed = true;
  portal.mesh?.removeFromParent();
  portal.geometry?.dispose?.();
  portal.material?.dispose?.();
  portal.target?.dispose?.();
}
