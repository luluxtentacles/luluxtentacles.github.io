// ---------- car chase section: CC0 car mesh + enemy cars ----------
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CHAR_SCALE, clamp } from './config.js?v=sv72';

let carTemplate = null;
let carLoading = null;

// CC0 asset: Vuena / free-low-poly-toy-cars-cc0 (muscle_blue.glb),
// copied to assets/cars/chase_car.glb with its CC0 licence alongside.
export function loadChaseModel() {
  if (carLoading) return carLoading;
  const loader = new GLTFLoader();
  carLoading = loader.loadAsync('assets/cars/chase_car.glb').then((gltf) => {
    const sc = gltf.scene;
    sc.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(sc);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = 4.05 / Math.max(0.01, size.z);
    sc.scale.setScalar(s);
    sc.position.set(
      -((box.min.x + box.max.x) * 0.5) * s,
      -box.min.y * s,
      -((box.min.z + box.max.z) * 0.5) * s
    );
    sc.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; }
    });
    const wrap = new THREE.Group();
    wrap.add(sc);
    carTemplate = wrap;
  }).catch((err) => {
    console.warn('chase car model unavailable, using procedural fallback', err);
    carTemplate = null;
  });
  return carLoading;
}

function fallbackCarMesh() {
  const g = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({ color: 0x1f6f8f, roughness: 0.32, metalness: 0.62 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b1422, roughness: 0.15, metalness: 0.55 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0d0d12, roughness: 0.92, metalness: 0.05 });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xff4b3a, toneMapped: false });
  const add = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  };
  add(1.86, 0.44, 3.9, 0, 0.62, 0, paint);
  add(1.72, 0.18, 1.9, 0, 0.98, -0.2, paint);
  add(1.58, 0.34, 1.6, 0, 0.99, -0.1, glass);
  for (const sx of [-0.92, 0.92]) for (const sz of [-1.3, 1.3]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 14), rubber);
    w.rotation.z = Math.PI / 2; w.position.set(sx, 0.34, sz); g.add(w);
  }
  add(0.44, 0.13, 0.06, -0.62, 0.68, -1.98, lamp);
  add(0.44, 0.13, 0.06, 0.62, 0.68, -1.98, lamp);
  return g;
}

export function buildChaseCar(ch, parent) {
  const g = carTemplate ? carTemplate.clone(true) : fallbackCarMesh();
  if (carTemplate) {
    // clone() shares materials; tint the body so each car reads separately.
    const tints = [0x2f8fb8, 0xa63b52, 0xa07d2f, 0x4b8a52, 0x6f51a8, 0x3b7f9e];
    const tint = tints[Math.abs(Math.round((ch.z || 0) * 10 + (ch.x || 0) * 3)) % tints.length];
    g.traverse((o) => {
      if (o.isMesh && o.material) {
        o.material = o.material.clone();
        if (o.material.color) o.material.color.multiply(new THREE.Color(tint).lerp(new THREE.Color(0xffffff), 0.15));
      }
    });
  }
  // Red tail lamps + bright headlights so pursuit cars read front and rear.
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff3b36, toneMapped: false });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2, toneMapped: false });
  for (const sx of [-0.58, 0.58]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.08), tailMat);
    tail.position.set(sx, 0.72, 1.99);
    g.add(tail);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.09), headMat);
    head.position.set(sx, 0.7, -2.03);
    g.add(head);
  }
  g.position.set(ch.x, ch.y || 0, ch.z);
  g.rotation.y = ch.faceY || Math.PI;
  g.scale.setScalar(Math.max(1, CHAR_SCALE));
  if (parent) parent.add(g);
  return g;
}

// Keep wheel hit centres in world space; ballistics tests these spheres only,
// so shooting the armoured body does nothing until a wheel goes down.
export function syncChaseCar(ch) {
  if (!ch || ch.role !== 'car') return;
  const y = ch.y || 0;
  ch.wheels = [
    { x: ch.x - 0.93, y: y + 0.34, z: ch.z - 1.32 },
    { x: ch.x + 0.93, y: y + 0.34, z: ch.z - 1.32 },
    { x: ch.x - 0.93, y: y + 0.34, z: ch.z + 1.32 },
    { x: ch.x + 0.93, y: y + 0.34, z: ch.z + 1.32 },
  ];
  if (ch.carMesh) {
    ch.carMesh.position.set(ch.x, y, ch.z);
    ch.carMesh.rotation.y = ch.faceY || Math.PI;
  }
}

export function stepChase(S, dt) {
  if (!S || !S.wave || S.wave.mode !== 'chase' || !S.chars) return;
  for (const ch of S.chars) {
    if (!ch.car || ch.down || ch.escaped) continue;
    ch.chaseT = (ch.chaseT || 0) + dt;
    const t = ch.chaseT;
    const sway = Math.sin(t * (ch.chaseWob || 0.55) + (ch.chasePhase || 0)) * 0.46;
    ch.x = Math.max(-7.2, Math.min(7.2, (ch.chaseLane || 0) + sway));
    ch.z = (ch.chaseZ || -10) + Math.sin(t * 0.42 + (ch.chasePhase || 0) * 0.7) * 1.4;
    ch.y = Number.isFinite(ch.baseY) ? ch.baseY : 0;
    ch.faceY = Math.PI;
    syncChaseCar(ch);
  }
  // Each pursuit car carries a gunner who leans out of its window, aims on a
  // fresh clock and fires with the normal enemy rules, then ducks back in.
  const cars = new Map();
  for (const c of S.chars) if (c.car) cars.set(c.id, c);
  for (const g of S.chars) {
    if (!g.carGunner || g.escaped) continue;
    const side = g.gunnerSide >= 0 ? 1 : -1;
    if (g.down) {
      // Dead crew leave the car behind: drop onto the road once, then stay put.
      if (!g.detached) {
        g.detached = true;
        g.hidden = false;
        g.x += side * 0.4; g.z += 0.3; g.y = 0.05;
        if (g.rig) {
          g.rig.root.visible = true;
          g.rig.root.position.set(g.x, g.y, g.z);
        }
      }
      continue;
    }
    const car = cars.get(g.carOwner);
    if (!car) continue;
    if (car.down) {
      // Fallback for any wreck path that skipped resolveShot's crew cleanup.
      g.down = true; g.dying = false; g.hidden = false; g.detached = true; g.kick = 1;
      g.x = car.x + side * 0.62; g.y = 0.05; g.z = car.z + 0.55;
      if (g.rig) { g.rig.root.visible = true; g.rig.root.position.set(g.x, g.y, g.z); }
      S.targetsDown = Math.min(S.targetsTotal || 0, (S.targetsDown || 0) + 1);
      continue;
    }
    g.chaseT = (g.chaseT || 0) + dt;
    g.gunCycleT = (g.gunCycleT || 0) + dt;
    if (g.duckT > 0) {
      g.duckT = Math.max(0, g.duckT - dt);
      g.hidden = true;
      g.gunLean = clamp((g.gunLean || 0) - dt * 8, 0, 1);
      g.x = car.x + side * (0.2 + 0.68 * g.gunLean);
      g.y = car.y + 0.22; g.z = car.z + 0.12;
      if (g.rig) g.rig.root.visible = false;
      if (g.duckT > 0) continue;
    }
    const period = 4.8 + ((g.chasePhase || 0) % 1) * 1.2;
    const cyc = ((g.gunCycleT + (g.chasePhase || 0) * 0.7) % period) / period;
    const wantOut = cyc > 0.26 && cyc < 0.9;
    if (wantOut && g.hidden) {
      g.hidden = false;
      // Fresh random re-aim delay after every duck or previous shot.
      g.aimT = 1.6 + Math.random() * 2.6;
    } else if (!wantOut && !g.hidden) {
      g.hidden = true;
    }
    g.gunLean = clamp((g.gunLean || 0) + ((wantOut ? 1 : 0) - (g.gunLean || 0)) * Math.min(1, dt * 7), 0, 1);
    g.x = car.x + side * (0.2 + 0.68 * g.gunLean);
    g.y = car.y + 0.22;
    g.z = car.z + 0.12;
    g.faceY = 0;
    if (g.rig) {
      g.rig.root.position.set(g.x, g.y, g.z);
      g.rig.root.rotation.y = g.faceY;
      g.rig.root.visible = wantOut && !g.hidden;
    }
  }
}

