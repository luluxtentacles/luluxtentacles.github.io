// Dedicated car-chase stage. The player is in the back seat of their own car
// looking back down an endless streaming neon highway at pursuing cars.
// Every prop wraps individually beyond the fog line; nothing is group-reset.
import * as THREE from 'three';

export const CHASE_CAM = { x: 0, y: 1.32, z: 24 };
export const CHASE_LOOK = { x: 0, y: 1.12, z: -24 };

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEON = [0xff4fd8, 0x4fe6ff, 0xffc857, 0x9d7bff, 0xff6a5a, 0x6bf0d0];

export function buildChaseStage(scene) {
  const rand = rng(0x5a17c0de);
  scene.background = new THREE.Color(0x04060e);
  scene.fog = new THREE.Fog(0x070c19, 26, 176);
  scene.add(new THREE.HemisphereLight(0x8cc8ff, 0x120c18, 1.08));
  const key = new THREE.DirectionalLight(0xbfe4ff, 1.5);
  key.position.set(-10, 20, 14);
  scene.add(key);

  const roadMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.28, metalness: 0.55 });
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.8, metalness: 0.18 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x394860, roughness: 0.4, metalness: 0.7 });
  const stripWhite = new THREE.MeshBasicMaterial({ color: 0xd9ecff, toneMapped: false });
  const stripAmber = new THREE.MeshBasicMaterial({ color: 0xffc857, toneMapped: false });
  const stripCyan = new THREE.MeshBasicMaterial({ color: 0x4fe6ff, toneMapped: false });

  const box = (parent, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // Long static roadway + kerbs; moving details supply the speed.
  box(scene, 21.6, 0.4, 420, 0, -0.22, -80, roadMat);
  for (const sx of [-11.2, 11.2]) {
    box(scene, 0.5, 0.32, 420, sx, 0.08, -80, kerbMat);
    box(scene, 0.14, 0.12, 420, sx * 0.94, 0.75, -80, railMat);
    box(scene, 0.08, 0.45, 420, sx * 0.94, 0.45, -80, railMat);
  }
  for (const sx of [-8.1, -4.0, 0, 4.0, 8.1]) {
    box(scene, 0.05, 0.025, 420, sx, 0.02, -80, Math.abs(sx) > 7 ? stripAmber : stripCyan);
  }
  // Far skyline silhouettes, static behind the fog.
  for (let i = 0; i < 14; i++) {
    const sx = i % 2 ? 1 : -1;
    const w = 12 + rand() * 16, h = 24 + rand() * 38;
    box(scene, w, h, 9, sx * (24 + rand() * 26), h * 0.5 - 1, -195 - rand() * 55,
      new THREE.MeshBasicMaterial({ color: 0x0a1222 }));
  }

  const streamers = [];
  const MIN_Z = -248;
  function addStreamer(obj, speed, span, z, onWrap) {
    obj.position.z = z;
    scene.add(obj);
    streamers.push({ obj, speed, span, onWrap });
  }
  const wrapZ = (rec) => {
    // Re-enters well behind the camera (z > 90), then streams into the fog.
    rec.obj.position.z += rec.span;
    if (rec.onWrap) rec.onWrap(rec.obj);
  };

  // Lane dashes: individual meshes wrap out of sight, so the rhythm never snaps.
  const dashGeo = new THREE.BoxGeometry(0.14, 0.026, 3.1);
  for (const lane of [-6.05, -2.0, 2.0, 6.05]) {
    for (let z = 130; z > MIN_Z; z -= 6.4) {
      const m = new THREE.Mesh(dashGeo, stripWhite);
      m.position.set(lane, 0.025, z);
      addStreamer(m, 27.5 + (lane % 2) * 0.04, 390, z);
    }
  }

  const lampGeo = new THREE.BoxGeometry(1, 1, 1);
  const lampMats = NEON.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  function makeLamp(side, z) {
    const g = new THREE.Group();
    box(g, 0.12, 6.2, 0.12, side * 11.7, 3.1, 0, railMat);
    box(g, 1.3, 0.1, 0.12, side * 11.15, 6.12, 0, railMat);
    const head = box(g, 0.55, 0.13, 0.3, side * 10.55, 6.06, 0, lampMats[0]);
    g.userData.side = side;
    g.userData.head = head;
    return g;
  }
  for (const side of [-1, 1]) {
    for (let z = 118 - (side > 0 ? 7 : 0); z > MIN_Z; z -= 23) {
      const g = makeLamp(side, z);
      addStreamer(g, 25.2 + (side > 0 ? 0.35 : 0), 396, z, (o) => {
        o.userData.head.material = lampMats[Math.floor(rand() * lampMats.length)];
        o.userData.head.scale.y = 0.11 + rand() * 0.07;
      });
    }
  }

  // Buildings: a reusable unit-box body + neon ribs whose dimensions/colours are
  // re-rolled every time that building exits the fog behind the camera.
  const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
  const buildingBodyMat = new THREE.MeshStandardMaterial({ color: 0x0b111e, roughness: 0.78, metalness: 0.22 });
  const stripMats = NEON.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  function makeBuilding(side, z) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, buildingBodyMat.clone());
    g.add(body);
    const ribs = [];
    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(bodyGeo, stripMats[i].clone());
      g.add(rib);
      ribs.push(rib);
    }
    const windows = [];
    for (let i = 0; i < 5; i++) {
      const win = new THREE.Mesh(bodyGeo, stripMats[(i + 2) % stripMats.length].clone());
      g.add(win);
      windows.push(win);
    }
    g.userData = { side, body, ribs, windows };
    respawnBuilding(g);
    return g;
  }
  function respawnBuilding(g) {
    const u = g.userData, side = u.side;
    const w = 6.2 + rand() * 4.2;
    const h = 11 + rand() * 21;
    const d = 12 + rand() * 9;
    const x = 15.4 + rand() * 3.6;
    g.position.x = side * x;
    u.body.scale.set(w, h, d);
    u.body.position.set(0, h * 0.5, 0);
    u.body.material.color.setHSL(0.57 + rand() * 0.07, 0.35 + rand() * 0.18, 0.055 + rand() * 0.055);
    const faceX = -side * (w * 0.5 + 0.04);
    u.ribs.forEach((rib, i) => {
      rib.scale.set(0.09, h * (0.34 + i * 0.16), 0.22);
      rib.position.set(faceX, h * (0.35 + i * 0.14), (i - 1) * d * 0.3);
      rib.material.color.setHex(NEON[Math.floor(rand() * NEON.length)]);
    });
    u.windows.forEach((win, i) => {
      win.scale.set(0.075, 0.15, d * (0.52 + (i % 2) * 0.2));
      win.position.set(faceX - side * 0.02, 3.0 + (i / 4) * (h - 6.2) + rand() * 0.5, (i % 2 ? 1 : -1) * 1.2);
      win.material.color.setHex(i % 2 ? 0x4fe6ff : NEON[Math.floor(rand() * NEON.length)]);
    });
  }
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const g = makeBuilding(side, 0);
    // Evenly staggered widths of street, each with its own jitter and lane speed.
    const z = -246 + ((i >> 1) + rand() * 0.75) * 30;
    addStreamer(g, 18.4 + (i % 5) * 0.55, 456, z, (o) => respawnBuilding(o));
  }

  // Overhead gantries, also individually wrapped and recoloured on the far side.
  function makeGantry(z) {
    const g = new THREE.Group();
    box(g, 22.4, 0.32, 0.34, 0, 8.9, 0, railMat);
    box(g, 0.3, 8.9, 0.34, -11.2, 4.45, 0, railMat);
    box(g, 0.3, 8.9, 0.34, 11.2, 4.45, 0, railMat);
    const glow = box(g, 9.4, 0.1, 0.2, 0, 8.68, -0.1, stripMats[0]);
    box(g, 3.6, 1.1, 0.18, 0, 8.05, 0, new THREE.MeshStandardMaterial({ color: 0x111a2c, roughness: 0.72 }));
    g.userData.glow = glow;
    g.userData.dim = 0.62;
    return g;
  }
  for (let i = 0; i < 5; i++) {
    const g = makeGantry(0);
    const z = 88 - i * 78 + rand() * 22;
    addStreamer(g, 27.5, 456, z, (o) => {
      o.userData.glow.material = stripMats[Math.floor(rand() * stripMats.length)];
      o.userData.glow.scale.x = 0.62 + rand() * 0.28;
    });
  }

  const updater = (dt) => {
    for (const rec of streamers) {
      rec.obj.position.z -= rec.speed * dt;
      if (rec.obj.position.z < MIN_Z) wrapZ(rec);
    }
  };
  return { decor: [], updaters: [updater], rain: null };
}
