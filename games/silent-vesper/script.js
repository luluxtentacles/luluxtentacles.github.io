/* silent vesper - a 3D vaporwave sniper scope in three.js (r170, MIT).
   The avenue, buildings, signs, palms, cars and the eight walkers are modelled
   at runtime from primitives and canvas textures: no model files, no pixel art.
   The scope is dead steady under the pointer; only distance drop, wind drift
   and a walker's pace decide the shot. */
import * as THREE from 'three';

// ---------- constants ----------
export const CONTRACTS = 5;
const MAX_STRIKES = 3;
const ROUNDS = 3;
export const ZOOM_MIN = 1.6, ZOOM_MAX = 4.6, ZOOM_DEFAULT = 2.4;
const CONTRACT_TIME = 24;
export const SHOT_SPEED = 240;   // metres per second
export const GRAVITY = 18;       // effective drop, m/s^2
export const WIND_F = 0.5;       // sideways drift per (m/s of wind * second in flight)
const FOV_WIDE = 46;
const CAM_POS = Object.freeze({ x: 0, y: 15.5, z: 27 });
const CAM_LOOK = Object.freeze({ x: 0, y: 1.2, z: -9 });
const TAU = Math.PI * 2;
const CAM_V = new THREE.Vector3(CAM_POS.x, CAM_POS.y, CAM_POS.z);
const LOOK_V = new THREE.Vector3(CAM_LOOK.x, CAM_LOOK.y, CAM_LOOK.z);
const UP_V = new THREE.Vector3(0, 1, 0);

// stretches of the avenue where a contract's crowd stands or walks
export const ZONES = [
  { id: 'corner', name: 'the corner',       x0: -4.4, x1: 4.4, z0:  8.0,  z1: 13.4 },
  { id: 'arcade', name: 'the arcade front', x0: -4.8, x1: 4.8, z0: -3.0,  z1:  2.4 },
  { id: 'cross',  name: 'the crosswalk',    x0: -5.0, x1: 5.0, z0: -15.0, z1: -9.0 },
  { id: 'hotel',  name: 'the hotel steps',  x0: -5.0, x1: 5.0, z0: -27.0, z1: -20.5 },
  { id: 'plaza',  name: 'the far plaza',    x0: -5.2, x1: 5.2, z0: -41.0, z1: -34.0 },
];

// eight walkers, each with a unique hair + jacket pair the briefing can name
export const CAST = [
  { id: 'a', hair: 'sandy',  hairHex: '#d8b06a', hairStyle: 'short', jacket: 'purple',   jacketHex: '#7a5cd6', pants: '#2a2440', skin: '#e3b58e', bag: null },
  { id: 'b', hair: 'blonde', hairHex: '#f2d98a', hairStyle: 'long',  jacket: 'blue',     jacketHex: '#2f6ee0', pants: '#1e2a4a', skin: '#f3d3b3', bag: 'case' },
  { id: 'c', hair: 'brown',  hairHex: '#5c3a24', hairStyle: 'short', jacket: 'charcoal', jacketHex: '#34323f', pants: '#191923', skin: '#b98b66', bag: null },
  { id: 'd', hair: 'blonde', hairHex: '#f2d98a', hairStyle: 'bun',   jacket: 'brown',    jacketHex: '#8a5a34', pants: '#3a2a1e', skin: '#d8a27a', bag: 'bag' },
  { id: 'e', hair: 'brown',  hairHex: '#5c3a24', hairStyle: 'pony',  jacket: 'rust',     jacketHex: '#c25a28', pants: '#2b2420', skin: '#a87552', bag: null },
  { id: 'f', hair: 'pink',   hairHex: '#ff5fa2', hairStyle: 'long',  jacket: 'yellow',   jacketHex: '#e8c23a', pants: '#332a48', skin: '#f0c6a0', bag: 'case' },
  { id: 'g', hair: 'black',  hairHex: '#1c1620', hairStyle: 'short', jacket: 'lime',     jacketHex: '#9ad65a', pants: '#1d1f2b', skin: '#7a4f36', bag: 'bag' },
  { id: 'h', hair: 'green',  hairHex: '#4fe08a', hairStyle: 'bun',   jacket: 'amber',    jacketHex: '#e89a3c', pants: '#22303a', skin: '#d8a27a', bag: null },
];

const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- small helpers ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, r) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}
function randomSeed() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return s;
}

export function rangeToZone(zone) {
  const zc = (zone.z0 + zone.z1) / 2;
  return Math.hypot(0 - CAM_POS.x, 1.1 - CAM_POS.y, zc - CAM_POS.z);
}

// ---------- contracts (pure, seeded) ----------
export function makeContract(index, r, zone) {
  const diff = index / (CONTRACTS - 1);
  const mag = 0.5 + r() * (2.2 + diff * 3.2);
  const wind = Math.round((r() < 0.5 ? -1 : 1) * mag * 10) / 10;
  const n = Math.min(7, 4 + Math.floor(diff * 2.4 + r() * 0.7));

  const order = shuffle(CAST.map((_, i) => i), r);
  const castIdx = order.slice(0, n);
  const targetSlot = Math.floor(r() * n);
  const walkChance = 0.25 + diff * 0.5;

  const chars = castIdx.map((ci, i) => {
    const isTarget = i === targetSlot;
    const cast = CAST[ci];
    const x = zone.x0 + 0.6 + r() * (zone.x1 - zone.x0 - 1.2);
    const z = zone.z0 + 0.5 + r() * (zone.z1 - zone.z0 - 1.0);
    const height = 1.69 + r() * 0.17;
    const faceY = (r() - 0.5) * 1.6;
    const phase = r() * 10;
    let walk = null;
    let dirX = 1, dirZ = 1;
    if (r() < (isTarget ? walkChance : 0.12 + diff * 0.2)) {
      const axis = r() < 0.8 ? 'x' : 'z';
      const speed = 0.72 + r() * (0.5 + diff * 0.5);
      if (axis === 'x') {
        dirX = r() < 0.5 ? -1 : 1;
        walk = { axis: 'x', speed, minX: zone.x0 + 0.35, maxX: zone.x1 - 0.35, minZ: 0, maxZ: 0 };
      } else {
        dirZ = r() < 0.5 ? -1 : 1;
        walk = { axis: 'z', speed, minX: 0, maxX: 0, minZ: zone.z0 + 0.35, maxZ: zone.z1 - 0.35 };
      }
    }
    return {
      cast, height, x, z, homeX: x, homeZ: z,
      faceY, phase, walk, dirX, dirZ, isTarget,
      down: false,
    };
  });

  return {
    zone,
    wind,
    chars,
    targetIdx: targetSlot,
    targetCast: chars[targetSlot].cast,
    time: CONTRACT_TIME,
    ammo: ROUNDS,
  };
}

export function makeAllContracts(seed) {
  const r = mulberry32(seed ^ 0x51ed270b);
  const zones = shuffle(ZONES.slice(), r);
  const out = [];
  for (let i = 0; i < CONTRACTS; i++) out.push(makeContract(i, r, zones[i]));
  return out;
}

export function targetText(c) {
  const cast = c.targetCast;
  return `${cast.hair} hair, ${cast.jacket} jacket`;
}

// ---------- ballistics (pure, testable) ----------
export function bulletAt(cam, dir, right, s, wind) {
  const t = s / SHOT_SPEED;
  const drop = 0.5 * GRAVITY * t * t;
  const drift = wind * t * WIND_F;
  return new THREE.Vector3(
    cam.x + dir.x * s + right.x * drift,
    cam.y + dir.y * s - drop,
    cam.z + dir.z * s + right.z * drift
  );
}

export function groundImpactDistance(cam, dir) {
  if (dir.y >= -0.02) return null;
  let s = -cam.y / dir.y;
  for (let i = 0; i < 4; i++) {
    const t = s / SHOT_SPEED;
    const drop = 0.5 * GRAVITY * t * t;
    s = (cam.y - drop) / (-dir.y);
  }
  return s;
}

export function hitTestPerson(person, point) {
  const dx = point.x - person.x;
  const dz = point.z - person.z;
  const rr = Math.hypot(dx, dz);
  const h = person.height || 1.8;
  const headY = h * 0.935;
  if (Math.abs(point.y - headY) <= 0.21 && rr <= 0.22) return 'head';
  if (point.y > 0.03 && point.y < h * 0.87 && rr <= 0.35) return 'body';
  return null;
}

export function findNearestHit(cam, dir, right, wind, people) {
  if (Math.abs(dir.z) < 0.05) return null;
  let best = null;
  for (const p of people) {
    if (p.down) continue;
    const s = (p.z - cam.z) / dir.z;
    if (s < 3 || s > 160) continue;
    const pt = bulletAt(cam, dir, right, s, wind);
    const zone = hitTestPerson(p, pt);
    if (zone && (!best || s < best.s)) {
      best = { p, s, zone, head: zone === 'head', point: pt };
    }
  }
  return best;
}

// ---------- geometry + material caches ----------
const geoCache = new Map();
const matCache = new Map();

function capsuleGeo(r, len, cs = 5, rs = 10) {
  const k = `cap|${r}|${len}|${cs}|${rs}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.CapsuleGeometry(r, len, cs, rs));
  return geoCache.get(k);
}
function boxGeo(w, h, d) {
  const k = `box|${w}|${h}|${d}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return geoCache.get(k);
}
function sphereGeo(r, ws = 12, hs = 9) {
  const k = `sph|${r}|${ws}|${hs}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.SphereGeometry(r, ws, hs));
  return geoCache.get(k);
}
function cylGeo(rt, rb, h, seg = 8) {
  const k = `cyl|${rt}|${rb}|${h}|${seg}`;
  if (!geoCache.has(k)) geoCache.set(k, new THREE.CylinderGeometry(rt, rb, h, seg));
  return geoCache.get(k);
}
function stdMat(hex, rough = 0.75, metal = 0.05, emissiveHex = 0x000000, ei = 0) {
  const k = `${hex}|${rough}|${metal}|${emissiveHex}|${ei}`;
  if (!matCache.has(k)) {
    matCache.set(k, new THREE.MeshStandardMaterial({
      color: hex, roughness: rough, metalness: metal,
      emissive: emissiveHex, emissiveIntensity: ei,
    }));
  }
  return matCache.get(k);
}

// ---------- 3D person (stylised humanoid, 1.8 m tall before scaling) ----------
export function createPerson(cast, height) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.scale.setScalar(height / 1.8);

  const skinMat = stdMat(cast.skin, 0.78, 0.02);
  const hairMat = stdMat(cast.hairHex, 0.9, 0.0, cast.hairHex, 0.05);
  const jacketMat = stdMat(cast.jacketHex, 0.62, 0.1, cast.jacketHex, 0.12);
  const pantsMat = stdMat(cast.pants, 0.82, 0.03);
  const shoeMat = stdMat('#15121d', 0.5, 0.15);
  const darkMat = stdMat('#0f0c18', 0.6, 0.2);

  const body = new THREE.Group();
  root.add(body);

  // torso / coat / shoulders / hips
  const torso = new THREE.Mesh(capsuleGeo(0.175, 0.34), jacketMat);
  torso.scale.set(1.26, 1, 0.8);
  torso.position.y = 1.30;
  body.add(torso);
  const shoulders = new THREE.Mesh(capsuleGeo(0.105, 0.42), jacketMat);
  shoulders.rotation.z = Math.PI / 2;
  shoulders.position.y = 1.50;
  body.add(shoulders);
  const hips = new THREE.Mesh(sphereGeo(0.16, 12, 8), pantsMat);
  hips.scale.set(1.2, 0.75, 0.85);
  hips.position.y = 0.95;
  body.add(hips);
  const seam = new THREE.Mesh(boxGeo(0.03, 0.5, 0.02), darkMat);
  seam.position.set(0, 1.28, 0.158);
  body.add(seam);

  // head
  const head = new THREE.Group();
  head.position.y = 1.58;
  body.add(head);
  const neck = new THREE.Mesh(cylGeo(0.055, 0.06, 0.1, 8), skinMat);
  neck.position.y = 0.03;
  head.add(neck);
  const skull = new THREE.Mesh(sphereGeo(0.135, 14, 10), skinMat);
  skull.scale.set(0.94, 1.08, 0.98);
  skull.position.y = 0.12;
  head.add(skull);
  const eyeMat = stdMat('#17121f', 0.4, 0.1);
  for (const ex of [-0.045, 0.045]) {
    const eye = new THREE.Mesh(sphereGeo(0.015, 6, 5), eyeMat);
    eye.position.set(ex, 0.135, 0.123);
    head.add(eye);
  }
  // hair cap (top hemisphere) and style extras
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.146, 14, 8, 0, TAU, 0, Math.PI * 0.56), hairMat);
  cap.position.set(0, 0.13, -0.012);
  cap.rotation.x = -0.16;
  cap.scale.set(1.0, 1.06, 1.02);
  head.add(cap);
  if (cast.hairStyle === 'long') {
    const back = new THREE.Mesh(boxGeo(0.25, 0.36, 0.10), hairMat);
    back.position.set(0, -0.02, -0.10);
    head.add(back);
    for (const sx of [-0.125, 0.125]) {
      const strand = new THREE.Mesh(boxGeo(0.05, 0.3, 0.07), hairMat);
      strand.position.set(sx, 0.0, -0.01);
      head.add(strand);
    }
  } else if (cast.hairStyle === 'bun') {
    const bun = new THREE.Mesh(sphereGeo(0.075, 10, 8), hairMat);
    bun.position.set(0, 0.24, -0.10);
    head.add(bun);
  } else if (cast.hairStyle === 'pony') {
    const pony = new THREE.Mesh(capsuleGeo(0.045, 0.22, 4, 8), hairMat);
    pony.position.set(0, 0.04, -0.17);
    pony.rotation.x = 0.55;
    head.add(pony);
  }

  // arms
  const arms = {};
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(side * 0.305, 1.49, 0);
    const upper = new THREE.Mesh(capsuleGeo(0.068, 0.18, 4, 8), jacketMat);
    upper.position.y = -0.14;
    g.add(upper);
    const fore = new THREE.Mesh(capsuleGeo(0.058, 0.18, 4, 8), jacketMat);
    fore.position.y = -0.40;
    g.add(fore);
    const hand = new THREE.Mesh(sphereGeo(0.055, 8, 6), skinMat);
    hand.position.y = -0.56;
    g.add(hand);
    g.rotation.z = side * 0.07;
    body.add(g);
    arms[side < 0 ? 'L' : 'R'] = g;
  }

  // legs
  const legs = {};
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(side * 0.105, 0.94, 0);
    const thigh = new THREE.Mesh(capsuleGeo(0.085, 0.26, 4, 8), pantsMat);
    thigh.position.y = -0.235;
    g.add(thigh);
    const shin = new THREE.Mesh(capsuleGeo(0.065, 0.28, 4, 8), pantsMat);
    shin.position.y = -0.66;
    g.add(shin);
    const shoe = new THREE.Mesh(boxGeo(0.115, 0.075, 0.27), shoeMat);
    shoe.position.set(0, -0.905, 0.05);
    g.add(shoe);
    body.add(g);
    legs[side < 0 ? 'L' : 'R'] = g;
  }

  // accessories: briefcase in the right hand, or a shoulder bag
  if (cast.bag === 'case') {
    const leather = stdMat('#4a3220', 0.65, 0.1);
    const caseMesh = new THREE.Mesh(boxGeo(0.34, 0.27, 0.09), leather);
    caseMesh.position.set(0.02, -0.74, 0.04);
    arms.R.add(caseMesh);
    const handle = new THREE.Mesh(boxGeo(0.14, 0.05, 0.03), darkMat);
    handle.position.set(0.02, -0.59, 0.04);
    arms.R.add(handle);
  } else if (cast.bag === 'bag') {
    const leather = stdMat('#4a3220', 0.65, 0.1);
    const strap = new THREE.Mesh(boxGeo(0.035, 0.72, 0.03), stdMat('#2b1e1a', 0.7, 0.05));
    strap.position.set(0.02, 1.30, 0.158);
    strap.rotation.z = 0.62;
    body.add(strap);
    const bag = new THREE.Mesh(boxGeo(0.30, 0.22, 0.11), leather);
    bag.position.set(0.30, 1.02, 0.02);
    body.add(bag);
  }

  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, body, head, armL: arms.L, armR: arms.R, legL: legs.L, legR: legs.R };
}

// ---------- canvas textures ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeSkyTexture() {
  return canvasTex(768, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#05021a');
    sky.addColorStop(0.3, '#160a44');
    sky.addColorStop(0.52, '#451a78');
    sky.addColorStop(0.68, '#b12f8f');
    sky.addColorStop(0.79, '#ff6a6f');
    sky.addColorStop(0.86, '#ffc27a');
    sky.addColorStop(0.905, '#2a1048');
    sky.addColorStop(1, '#10061f');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    // stars
    for (let i = 0; i < 150; i++) {
      const fx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const fy = Math.abs(Math.sin(i * 78.233) * 12345.6789) % 1;
      if (fy > 0.55) continue;
      g.fillStyle = `rgba(235,225,255,${(0.2 + fx * 0.55).toFixed(2)})`;
      const sz = fx > 0.9 ? 2 : 1;
      g.fillRect(fx * w, fy * h * 0.62, sz, sz);
    }
    // striped synth sun
    const cx = w * 0.5, cy = h * 0.54, R = h * 0.175;
    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.clip();
    const sg = g.createLinearGradient(0, cy - R, 0, cy + R);
    sg.addColorStop(0, '#fff38a');
    sg.addColorStop(0.45, '#ffb25e');
    sg.addColorStop(0.8, '#ff5a9e');
    sg.addColorStop(1, '#c936c9');
    g.fillStyle = sg;
    g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.fillStyle = '#2d1256';
    for (let i = 0; i < 6; i++) {
      const yy = cy + R * (0.08 + i * 0.16);
      g.fillRect(cx - R, yy, R * 2, R * (0.025 + i * 0.012));
    }
    g.restore();
    // horizon glow
    const glow = g.createLinearGradient(0, h * 0.83, 0, h * 0.95);
    glow.addColorStop(0, 'rgba(255,120,190,0)');
    glow.addColorStop(0.4, 'rgba(255,120,190,0.32)');
    glow.addColorStop(1, 'rgba(255,120,190,0)');
    g.fillStyle = glow;
    g.fillRect(0, h * 0.83, w, h * 0.12);
  });
}

function makeFacadeMaps(variant) {
  const pal = [
    ['#ff6ad5', '#4fe3ff', '#ffd166'],
    ['#b388ff', '#ff7ab8', '#6bf0d0'],
    ['#ffb15c', '#57d8ff', '#ff5fa2'],
    ['#7c6cff', '#ffcf5c', '#3ee6c4'],
  ][variant % 4];
  const wall = ['#150a2c', '#1a0d34', '#120a26', '#1c0f38'][variant % 4];
  const cols = 5, rows = 8;
  const lit = (r, c) => Math.sin(variant * 91.7 + r * 13.3 + c * 7.1) > 0.12;
  const map = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    for (let r = 0; r < rows; r++) g.fillRect(0, 16 + r * 60, w, 3);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = 14 + c * 46, y = 16 + r * 60;
        g.fillStyle = lit(r, c) ? '#ffe0b0' : '#22164a';
        g.fillRect(x, y, 31, 38);
        g.fillStyle = 'rgba(18,10,40,0.45)';
        g.fillRect(x, y + 28, 31, 3);
      }
    }
  });
  const emissiveMap = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!lit(r, c)) continue;
        const x = 14 + c * 46, y = 16 + r * 60;
        g.fillStyle = pal[(r * 7 + c * 3 + variant) % pal.length];
        g.fillRect(x, y, 31, 38);
        g.fillStyle = 'rgba(0,0,0,0.45)';
        g.fillRect(x, y + 28, 31, 3);
      }
    }
  });
  return { map, emissiveMap };
}

function makeSignTexture(text, color) {
  return canvasTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 72px "Trebuchet MS", Arial, sans-serif';
    g.shadowColor = color;
    g.shadowBlur = 26;
    g.strokeStyle = color;
    g.lineWidth = 4;
    g.strokeRect(10, 12, w - 20, h - 24);
    g.fillStyle = color;
    g.fillText(text, w / 2, h / 2 + 4);
    g.shadowBlur = 8;
    g.fillStyle = '#fff6ff';
    g.globalAlpha = 0.72;
    g.fillText(text, w / 2, h / 2 + 4);
    g.globalAlpha = 1;
    g.shadowBlur = 0;
  });
}

// ---------- the 3D avenue ----------
export function buildWorld(scene) {
  const out = { decor: [] };
  scene.background = new THREE.Color(0x080314);
  scene.fog = new THREE.Fog(0x1a0936, 36, 150);

  // lights
  scene.add(new THREE.HemisphereLight(0x9a6bff, 0x1a0a2e, 1.15));
  const sun = new THREE.DirectionalLight(0xffd0b0, 2.35);
  sun.position.set(12, 26, 8);
  sun.target.position.set(0, 0, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -26;
  sun.shadow.camera.right = 26;
  sun.shadow.camera.top = 36;
  sun.shadow.camera.bottom = -22;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  scene.add(sun.target);

  const pl1 = new THREE.PointLight(0xff4fd8, 80, 34, 2);
  pl1.position.set(-7, 5, 6);
  scene.add(pl1);
  const pl2 = new THREE.PointLight(0x3fe8ff, 80, 34, 2);
  pl2.position.set(7, 5, -10);
  scene.add(pl2);
  const pl3 = new THREE.PointLight(0xffb15c, 80, 36, 2);
  pl3.position.set(-6, 5, -28);
  scene.add(pl3);

  // sky backdrop
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(380, 190),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false })
  );
  sky.position.set(0, 80, -175);
  scene.add(sky);

  // retro grid far behind the skyline
  const grid = new THREE.GridHelper(260, 52, 0xff4fd8, 0x3f1a7a);
  grid.position.set(0, -0.1, -115);
  scene.add(grid);

  // ground: wet road + sidewalks + neon curb strips
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x0d0820, roughness: 0.32, metalness: 0.55 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 130), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -25);
  road.receiveShadow = true;
  scene.add(road);
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x1b1233, roughness: 0.72, metalness: 0.15 });
  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 130), walkMat);
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(side * 8.8, 0.06, -25);
    walk.receiveShadow = true;
    scene.add(walk);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 130),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0x3fe8ff : 0xff4fd8, toneMapped: false })
    );
    strip.position.set(side * 6.5, 0.07, -25);
    scene.add(strip);
  }

  // lane dashes + crosswalk
  const laneMat = new THREE.MeshBasicMaterial({ color: 0xff4fb0, transparent: true, opacity: 0.6, toneMapped: false });
  for (let z = 16; z > -64; z -= 6.5) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.4), laneMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.015, z);
    scene.add(dash);
  }
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xb9a6ff, transparent: true, opacity: 0.5, toneMapped: false });
  for (let i = 0; i < 8; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 3.0), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-4.9 + i * 1.4, 0.016, -12);
    scene.add(stripe);
  }

  // building facades
  const facades = [0, 1, 2, 3].map((v) => {
    const t = makeFacadeMaps(v);
    return new THREE.MeshStandardMaterial({
      map: t.map, emissiveMap: t.emissiveMap, emissive: 0xffffff,
      emissiveIntensity: 0.78, roughness: 0.78, metalness: 0.05,
    });
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0b0718, roughness: 0.85, metalness: 0.1 });
  const signs = ['VESPER', 'HOTEL', 'ARCADE', '24H', 'LOVE', 'DREAM', 'NITE', 'PLAZA'];
  const signCols = ['#ff5fd2', '#4fe6ff', '#ffd166', '#b388ff', '#ff8a7a', '#6bf0d0'];
  const heights = [15, 21, 12.5, 18, 24, 13.5, 19, 16.5];
  let signI = 0;
  for (const side of [-1, 1]) {
    for (let b = 0; b < 8; b++) {
      const zc = 18 - b * 11.6;
      const h = heights[(b + (side > 0 ? 3 : 0)) % heights.length];
      const facMat = facades[(b + (side > 0 ? 2 : 0)) % facades.length];
      const box = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10.9), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
      box.position.set(side * 16, h / 2, zc);
      box.receiveShadow = true;
      scene.add(box);
      // roof neon cap
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 10.7),
        new THREE.MeshBasicMaterial({ color: signCols[(b + signI) % signCols.length], toneMapped: false })
      );
      cap.position.set(side * 10.94, h + 0.05, zc);
      scene.add(cap);
      // neon sign on every other inner wall
      if (b % 2 === 0 || b === 3) {
        const text = signs[signI % signs.length];
        const color = signCols[(signI + 1) % signCols.length];
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.6, 1.65),
          new THREE.MeshBasicMaterial({
            map: makeSignTexture(text, color), transparent: true,
            blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
            side: THREE.DoubleSide, fog: false,
          })
        );
        sign.position.set(side * 10.92, 5.2 + (b % 3) * 1.3, zc + (side > 0 ? -1.1 : 1.1) * (b % 2 ? 1 : 0.2));
        sign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(sign);
        signI++;
      }
    }
  }

  // distant skyline silhouettes
  const farMat = new THREE.MeshBasicMaterial({ color: 0x120a2a });
  for (let i = 0; i < 18; i++) {
    const fx = (i - 8.5) * 9.5;
    const fh = 10 + ((i * 37) % 22);
    const b = new THREE.Mesh(new THREE.BoxGeometry(6.5, fh, 6), farMat);
    b.position.set(fx, fh / 2, -86 - (i % 3) * 7);
    scene.add(b);
  }

  // palms on the sidewalks
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x1c1230, roughness: 0.8, metalness: 0.1 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x0e6b5c, roughness: 0.7, metalness: 0.05,
    emissive: 0x17d2b0, emissiveIntensity: 0.35,
  });
  function addPalm(x, z, scale) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 5.4, 6), trunkMat);
    trunk.position.y = 2.7;
    trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 4), leafMat);
      leaf.scale.set(1, 1, 0.22);
      leaf.position.set(Math.cos(i * TAU / 6) * 0.85, 5.3, Math.sin(i * TAU / 6) * 0.85);
      leaf.rotation.z = Math.cos(i * TAU / 6) * 0.95;
      leaf.rotation.x = -Math.sin(i * TAU / 6) * 0.95;
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, 0.06, z);
    g.scale.setScalar(scale);
    scene.add(g);
  }
  for (const z of [15, 3, -9, -21, -33, -45]) {
    addPalm(-8.7, z, 1 + (Math.abs(z) % 3) * 0.08);
    addPalm(8.7, z - 5.5, 0.92 + (Math.abs(z) % 4) * 0.05);
  }

  // street lamps
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x241a3e, roughness: 0.5, metalness: 0.6 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe3a8, toneMapped: false });
  for (const side of [-1, 1]) {
    for (let z = 14; z > -56; z -= 12) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 4.8, 6), poleMat);
      pole.position.y = 2.4;
      g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), poleMat);
      arm.position.set(-side * 0.45, 4.75, 0);
      g.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bulbMat);
      bulb.position.set(-side * 0.85, 4.68, 0);
      g.add(bulb);
      g.position.set(side * 8.95, 0.06, z);
      scene.add(g);
    }
  }

  // parked low-poly cars with underglow
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0912, roughness: 0.9, metalness: 0.1 });
  function addCar(x, z, colorHex, glowHex) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.32, metalness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0c1024, roughness: 0.15, metalness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 4.3), bodyMat);
    body.position.y = 0.56;
    body.castShadow = true;
    g.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.4, 2.0), glassMat);
    cabin.position.set(0, 0.98, -0.15);
    cabin.castShadow = true;
    g.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 1.5), bodyMat);
    roof.position.set(0, 1.2, -0.15);
    g.add(roof);
    for (const sx of [-0.94, 0.94]) {
      for (const sz of [-1.35, 1.35]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, 0.32, sz);
        g.add(wheel);
      }
    }
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.04), new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false }));
    head.position.set(0, 0.62, -2.16);
    g.add(head);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.04), new THREE.MeshBasicMaterial({ color: 0xff2e6e, toneMapped: false }));
    tail.position.set(0, 0.62, 2.16);
    g.add(tail);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 5.2),
      new THREE.MeshBasicMaterial({ color: glowHex, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.02;
    g.add(glow);
    g.position.set(x, 0, z);
    scene.add(g);
  }
  addCar(6.4, -6.0, 0xe94f9e, 0xff4fd8);
  addCar(-6.4, -24.5, 0x36c8e6, 0x3fe8ff);
  addCar(6.4, -37.5, 0xe8c23a, 0xffd166);
  addCar(-6.4, 6.0, 0x8a5cd6, 0xb388ff);

  // floating wireframe decor
  const wire1 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.6, 0),
    new THREE.MeshBasicMaterial({ color: 0xff5fd2, wireframe: true, transparent: true, opacity: 0.55, toneMapped: false })
  );
  wire1.position.set(-17, 17, -52);
  scene.add(wire1);
  const wire2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.8, 6, 10),
    new THREE.MeshBasicMaterial({ color: 0x4fe6ff, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false })
  );
  wire2.position.set(18, 15, -46);
  scene.add(wire2);
  out.decor.push(wire1, wire2);

  return out;
}

// ---------- state ----------
const S = {
  phase: 'loading',       // loading | intro | playing | resolved | paused | over
  ready: false,
  seedStr: '',
  seed: 0,
  contracts: [],
  contractIdx: 0,
  contract: null,
  chars: [],
  target: null,
  timeLeft: 0,
  ammo: 0,
  score: 0,
  strikes: 0,
  cleared: 0,
  shots: 0,
  hits: 0,
  bestShot: 0,
  wind: 0,
  zoom: ZOOM_DEFAULT,
  pointer: { x: 0, y: 0 },
  dir: new THREE.Vector3(0, -0.2, -1).normalize(),
  right: new THREE.Vector3(1, 0, 0),
  keys: Object.create(null),
  clock: 0,
  shot: null,
  effects: [],
  popups: [],
  flash: 0,
  mark: 0,
  markKind: 'good',
  transition: 0,
  transitionAction: null,
  pausedFrom: null,
  muted: false,
  best: 0,
  cssW: 1,
  cssH: 1,
  dpr: 1,
  lensR: 180,
  copyText: '',
  rangeNow: null,
  crowdGroup: null,
};

// ---------- runtime objects (filled in init) ----------
let stageEl, canvasEl, lensEl, fx;
let rendererW, rendererL, scene, wideCam, scopeCam, worldRef;
let ui = {};
let music = null, shotSnd = null;
let AC = null, master = null;
let lastTs = 0;

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();

// ---------- audio ----------
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return AC; }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    AC = new Ctor();
    master = AC.createGain();
    master.gain.value = S.muted ? 0 : 0.45;
    master.connect(AC.destination);
  } catch (e) { AC = null; }
  return AC;
}
function tone(freq, dur, type, gain, slideTo, delay) {
  if (!AC || S.muted) return;
  const t0 = AC.currentTime + (delay || 0);
  const osc = AC.createOscillator();
  const g = AC.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.03);
}
function sfxTick() { tone(720, 0.045, 'square', 0.03); }
function sfxGood(head) {
  tone(660, 0.16, 'triangle', 0.18);
  tone(990, 0.22, 'triangle', 0.14, null, 0.07);
  if (head) tone(1320, 0.24, 'triangle', 0.12, null, 0.15);
}
function sfxBad() {
  tone(190, 0.32, 'sawtooth', 0.13, 90);
  tone(140, 0.4, 'sawtooth', 0.1, 70, 0.06);
}
function sfxMiss() { tone(240, 0.09, 'square', 0.05, 140); }
function sfxBolt() {
  tone(320, 0.045, 'square', 0.045);
  tone(220, 0.05, 'square', 0.04, null, 0.06);
  tone(420, 0.04, 'square', 0.035, null, 0.12);
}
function startMusic() {
  if (S.muted || !music) return;
  try { music.play().catch(() => {}); } catch (e) { /* ignore */ }
}
function stopMusic() {
  if (!music) return;
  try { music.pause(); } catch (e) { /* ignore */ }
}

// ---------- aiming helpers ----------
export function pointerDir(px, py, cssW, cssH, camera) {
  const nx = (px / cssW) * 2 - 1;
  const ny = 1 - (py / cssH) * 2;
  return new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(CAM_V).normalize();
}

function aimDir() {
  if (S.cssW < 4 || S.cssH < 4 || !wideCam) return _v.copy(S.dir);
  return pointerDir(S.pointer.x, S.pointer.y, S.cssW, S.cssH, wideCam);
}

function worldToScreen(v) {
  _v2.copy(v).project(wideCam);
  return {
    x: (_v2.x * 0.5 + 0.5) * S.cssW,
    y: (-_v2.y * 0.5 + 0.5) * S.cssH,
  };
}

function syncScopeCamera() {
  if (!scopeCam) return;
  const spanFrac = (2 * S.lensR) / S.cssH;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV_WIDE / 2)) * spanFrac / S.zoom;
  scopeCam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.01, tanHalf)));
  scopeCam.aspect = 1;
  scopeCam.position.copy(CAM_V);
  scopeCam.up.set(0, 1, 0);
  scopeCam.lookAt(_v.copy(CAM_V).add(S.dir));
  scopeCam.updateProjectionMatrix();
  scopeCam.updateMatrixWorld(true);
}

function computeRange() {
  let best = null;
  for (const p of S.chars) {
    if (p.down) continue;
    const dx = p.x - CAM_V.x, dy = 1.0 - CAM_V.y, dz = p.z - CAM_V.z;
    const s = dx * S.dir.x + dy * S.dir.y + dz * S.dir.z;
    if (s < 2) continue;
    _v.set(dx, dy, dz).addScaledVector(S.dir, -s);
    if (_v.length() < 0.95 && (!best || s < best.s)) best = { s, range: Math.hypot(dx, dy, dz) };
  }
  if (best) return best.range;
  if (S.dir.y < -0.02) {
    const sg = groundImpactDistance(CAM_V, S.dir);
    if (sg && sg < 160) return sg;
  }
  return null;
}

function aimDepth() {
  let best = null;
  for (const p of S.chars) {
    if (p.down) continue;
    const dx = p.x - CAM_V.x, dy = 1.0 - CAM_V.y, dz = p.z - CAM_V.z;
    const s = dx * S.dir.x + dy * S.dir.y + dz * S.dir.z;
    if (s < 2) continue;
    _v.set(dx, dy, dz).addScaledVector(S.dir, -s);
    if (_v.length() < 1.1 && (!best || s < best.s)) best = { s };
  }
  if (best) return best.s;
  if (S.dir.y < -0.02) {
    const sg = groundImpactDistance(CAM_V, S.dir);
    if (sg && sg < 120) return sg;
  }
  return 40;
}

// ---------- game flow ----------
function loadContract(i) {
  S.contractIdx = i;
  const c = S.contracts[i];
  S.contract = c;
  if (S.crowdGroup) scene.remove(S.crowdGroup);
  S.crowdGroup = new THREE.Group();
  scene.add(S.crowdGroup);

  S.chars = c.chars.map((ch) => {
    const obj = createPerson(ch.cast, ch.height);
    obj.root.position.set(ch.x, 0, ch.z);
    obj.root.rotation.y = ch.faceY;
    S.crowdGroup.add(obj.root);
    return Object.assign({}, ch, {
      obj,
      down: false,
      downT: 0,
      faceDown: ch.faceY,
      dirX: ch.dirX,
      dirZ: ch.dirZ,
    });
  });
  S.target = S.chars[c.targetIdx];
  S.wind = c.wind;
  S.timeLeft = c.time;
  S.ammo = c.ammo;
  S.shot = null;
  for (const e of S.effects) scene.remove(e.mesh);
  S.effects = [];
  S.popups = [];

  const zc = (c.zone.z0 + c.zone.z1) / 2;
  const sp = worldToScreen(_v.set(0, 1.2, zc));
  S.pointer.x = clamp(S.cssW > 40 ? sp.x : 400, 40, Math.max(40, S.cssW - 40));
  S.pointer.y = clamp(S.cssH > 40 ? sp.y : 220, 40, Math.max(40, S.cssH - 40));
  updateHud();
}

function setPhase(p) {
  S.phase = p;
  if (stageEl) stageEl.dataset.phase = p;
  if (p !== 'paused') S.pausedFrom = null;
  updateOverlay();
}

function updateOverlay() {
  if (!ui.overlay) return;
  const p = S.phase;
  ui.overlay.hidden = (p === 'playing' || p === 'resolved');
  ui.startScreen.hidden = p !== 'intro' && p !== 'loading';
  ui.overScreen.hidden = p !== 'over';
  ui.pauseScreen.hidden = p !== 'paused';
}

function beginRun(seedStr) {
  ensureAudio();
  S.seedStr = String(seedStr).toUpperCase();
  S.seed = hashSeed(S.seedStr);
  S.contracts = makeAllContracts(S.seed);
  S.score = 0; S.strikes = 0; S.cleared = 0; S.shots = 0; S.hits = 0; S.bestShot = 0;
  S.zoom = ZOOM_DEFAULT;
  S.flash = 0; S.mark = 0;
  S.popups = [];
  for (const el of ui.seedShows) el.textContent = S.seedStr;
  try { history.replaceState(null, '', `?seed=${S.seedStr}`); } catch (e) { /* ignore */ }
  loadContract(0);
  updateHud();
  setPhase('playing');
  startMusic();
  sfxBolt();
  if (canvasEl) canvasEl.focus({ preventScroll: true });
}

function failContract(reason, skipPopup) {
  if (S.phase !== 'playing') return;
  S.strikes++;
  S.transition = 1.8;
  S.transitionAction = 'fail';
  sfxBad();
  if (!skipPopup) {
    const label = reason === 'time expired' ? 'OUT OF TIME' : (reason === 'out of rounds' ? 'OUT OF ROUNDS' : 'CIVILIAN DOWN');
    addPopup(S.pointer.x, S.pointer.y - 24, label, 'bad', 1.7);
  }
  setPhase('resolved');
  updateHud();
}

function advanceAfterResolve() {
  S.transitionAction = null;
  if (S.strikes >= MAX_STRIKES) { endRun(); return; }
  const next = S.contractIdx + 1;
  if (next >= CONTRACTS) { endRun(); return; }
  loadContract(next);
  setPhase('playing');
  sfxBolt();
}

function endRun() {
  if (S.score > S.best) {
    S.best = S.score;
    try { localStorage.setItem('silent-vesper-best', String(S.best)); } catch (e) { /* ignore */ }
  }
  if (ui.bestLine) ui.bestLine.textContent = String(S.best);
  const acc = S.shots ? Math.round((S.hits / S.shots) * 100) : 0;
  let eyebrow, title;
  if (S.strikes >= MAX_STRIKES) { eyebrow = 'three strikes'; title = 'the watch is broken'; }
  else if (S.cleared >= CONTRACTS) { eyebrow = 'watch complete'; title = 'five contracts closed'; }
  else { eyebrow = 'the night got away'; title = 'dawn came early'; }
  ui.overEyebrow.textContent = eyebrow;
  ui.overTitle.textContent = title;
  const rows = [
    ['score', String(S.score)],
    ['contracts cleared', `${S.cleared} / ${CONTRACTS}`],
    ['accuracy', `${acc}%  (${S.hits} / ${S.shots})`],
    ['longest shot', S.bestShot ? `${Math.round(S.bestShot)} m` : 'none'],
    ['best watch', String(S.best)],
  ];
  ui.report.textContent = '';
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    ui.report.append(dt, dd);
  }
  S.copyText = `silent vesper - seed ${S.seedStr} - score ${S.score} - ${S.cleared}/${CONTRACTS} contracts - ${acc}% accuracy - longest ${Math.round(S.bestShot || 0)} m - best ${S.best}`;
  ui.overLine.textContent = `seed ${S.seedStr} \u00b7 ${S.cleared === CONTRACTS && S.strikes < MAX_STRIKES ? 'the avenue is quiet until morning' : 'the avenue keeps its secrets'}`;
  ui.copyBtn.textContent = 'copy report';
  setPhase('over');
}

function togglePause(force) {
  if (S.phase === 'playing') {
    S.pausedFrom = 'playing';
    setPhase('paused');
    stopMusic();
  } else if (S.phase === 'paused' && force !== true) {
    setPhase(S.pausedFrom || 'playing');
    startMusic();
    if (canvasEl) canvasEl.focus({ preventScroll: true });
  }
}

function addPopup(x, y, text, kind, life) {
  S.popups.push({ x, y, text, kind, t: 0, life: life || 1.2 });
}

function spawnImpactFx(point, kind) {
  if (!scene) return;
  const ringMat = new THREE.MeshBasicMaterial({
    color: kind === 'good' ? 0xffb15c : 0xff6a8a,
    transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.2, 18), ringMat);
  ring.position.copy(point);
  const onGround = point.y < 0.4;
  if (onGround) {
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
  }
  ring.scale.setScalar(0.5);
  scene.add(ring);
  S.effects.push({ mesh: ring, mat: ringMat, t: 0, life: 0.62, grow: 3.2 });

  const fMat = new THREE.MeshBasicMaterial({
    color: 0xffe6a8, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const flash = new THREE.Mesh(sphereGeo(0.1, 8, 6), fMat);
  flash.position.copy(point);
  scene.add(flash);
  S.effects.push({ mesh: flash, mat: fMat, t: 0, life: 0.3, grow: 1.8 });
}

// ---------- firing ----------
function fire() {
  if (S.phase !== 'playing' || S.shot || S.ammo <= 0) return;
  ensureAudio();
  S.ammo--;
  S.shots++;
  const dir = aimDir().clone();
  const right = new THREE.Vector3().crossVectors(dir, UP_V).normalize();
  const depth = aimDepth();
  const travel = clamp(depth / SHOT_SPEED, 0.07, 1.0);
  const endPt = bulletAt(CAM_V, dir, right, Math.min(depth, 90), S.wind);
  const endScreen = worldToScreen(endPt);
  S.shot = { t: 0, travel, dir, right, resolved: false, endScreen };
  S.flash = REDUCED ? 0.3 : 1;
  S.mark = 0;
  try { if (shotSnd && !S.muted) { shotSnd.currentTime = 0; shotSnd.play().catch(() => {}); } } catch (e) { /* ignore */ }
  updateHud();
}

function resolveShot() {
  const shot = S.shot;
  if (!shot) return;
  const hit = findNearestHit(CAM_V, shot.dir, shot.right, S.wind, S.chars);
  if (!hit) {
    if (shot.dir.y < -0.01) {
      const sg = groundImpactDistance(CAM_V, shot.dir);
      if (sg) {
        const pt = bulletAt(CAM_V, shot.dir, shot.right, sg, S.wind);
        pt.y = 0.03;
        spawnImpactFx(pt, 'miss');
        const sc = worldToScreen(pt);
        addPopup(sc.x, sc.y, 'miss', 'miss', 0.95);
      } else {
        addPopup(S.pointer.x, S.pointer.y - 18, 'miss', 'miss', 0.95);
      }
    } else {
      addPopup(S.pointer.x, S.pointer.y - 18, 'miss', 'miss', 0.95);
    }
    sfxMiss();
    if (S.ammo <= 0) failContract('out of rounds');
    else updateHud();
    return;
  }
  const ch = hit.p;
  ch.down = true;
  ch.downT = 0;
  ch.faceDown = ch.obj.root.rotation.y;
  spawnImpactFx(hit.point, ch === S.target ? 'good' : 'bad');
  const sc = worldToScreen(_v.set(ch.x, ch.height + 0.25, ch.z));
  if (ch === S.target) {
    S.cleared++;
    S.hits++;
    const range = Math.hypot(ch.x - CAM_V.x, 1.0 - CAM_V.y, ch.z - CAM_V.z);
    S.bestShot = Math.max(S.bestShot, range);
    const timeBonus = Math.round(S.timeLeft * 8);
    const rangeBonus = Math.round(range / 2);
    const pts = 150 + timeBonus + rangeBonus + (hit.head ? 75 : 0);
    S.score += pts;
    addPopup(sc.x, sc.y - 14, (hit.head ? 'HEADSHOT  ' : 'TARGET DOWN  ') + '+' + pts, 'good', 1.6);
    S.mark = 1;
    S.markKind = 'good';
    sfxGood(hit.head);
    S.transition = 1.55;
    S.transitionAction = 'next';
    setPhase('resolved');
    updateHud();
  } else {
    addPopup(sc.x, sc.y - 14, 'CIVILIAN DOWN', 'bad', 1.6);
    S.mark = 1;
    S.markKind = 'bad';
    failContract('civilian hit', true);
  }
}

// ---------- input ----------
function setZoom(z) {
  const nz = clamp(z, ZOOM_MIN, ZOOM_MAX);
  if (Math.abs(nz - S.zoom) < 0.001) return;
  S.zoom = nz;
  sfxTick();
}

function toggleMute() {
  S.muted = !S.muted;
  if (music) music.muted = S.muted;
  if (shotSnd) shotSnd.muted = S.muted;
  if (master) master.gain.value = S.muted ? 0 : 0.45;
  if (S.muted) stopMusic();
  else if (S.phase === 'playing' || S.phase === 'resolved') startMusic();
  if (ui.muteBtn) {
    ui.muteBtn.textContent = S.muted ? 'sound off' : 'sound on';
    ui.muteBtn.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
  }
}

function bindEvents() {
  const point = (e) => {
    const r = stageEl.getBoundingClientRect();
    S.pointer.x = clamp(e.clientX - r.left, 2, r.width - 2);
    S.pointer.y = clamp(e.clientY - r.top, 2, r.height - 2);
  };
  stageEl.addEventListener('pointermove', (e) => {
    if (S.phase === 'playing') point(e);
  });
  stageEl.addEventListener('pointerdown', (e) => {
    if (canvasEl) canvasEl.focus({ preventScroll: true });
    if (S.phase !== 'playing' && S.phase !== 'resolved') return;
    point(e);
    if (e.pointerType === 'touch') return;
    if (e.button === 0) fire();
  });
  stageEl.addEventListener('contextmenu', (e) => e.preventDefault());
  stageEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (S.phase === 'paused' || S.phase === 'loading') return;
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    setZoom(S.zoom * Math.exp(-dy * 0.0011));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      S.keys[k] = true;
      if (S.phase === 'playing') e.preventDefault();
      return;
    }
    if (k === 'Enter' || k === 'f' || k === 'F') {
      if (S.phase === 'playing') { fire(); e.preventDefault(); }
      return;
    }
    if (k === '+' || k === '=') { setZoom(S.zoom * 1.12); return; }
    if (k === '-' || k === '_') { setZoom(S.zoom / 1.12); return; }
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (S.phase === 'playing' || S.phase === 'paused') { togglePause(); e.preventDefault(); }
      return;
    }
    if (k === 'm' || k === 'M') { ensureAudio(); toggleMute(); }
  });
  window.addEventListener('keyup', (e) => {
    if (S.keys[e.key] !== undefined) S.keys[e.key] = false;
  });
  window.addEventListener('blur', () => { S.keys = Object.create(null); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && S.phase === 'playing') togglePause();
  });
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stageEl);

  // buttons
  ui.startBtn.addEventListener('click', () => { if (S.ready) beginRun(S.seedStr); });
  ui.againBtn.addEventListener('click', () => {
    if (!S.ready) return;
    const old = S.seedStr;
    let ns = randomSeed();
    while (ns === old) ns = randomSeed();
    S.seedStr = ns;
    for (const el of ui.seedShows) el.textContent = ns;
    beginRun(ns);
  });
  ui.resumeBtn.addEventListener('click', () => togglePause());
  ui.copyBtn.addEventListener('click', () => {
    const text = S.copyText || '';
    const done = () => { ui.copyBtn.textContent = 'copied'; };
    const fail = () => { ui.copyBtn.textContent = 'copy failed'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fail);
    } else {
      fail();
    }
  });
  ui.fireBtn.addEventListener('click', () => { if (canvasEl) canvasEl.focus({ preventScroll: true }); fire(); });
  const zoomIn = ui.zoomInBtn;
  const zoomOut = ui.zoomOutBtn;
  if (zoomIn) zoomIn.addEventListener('click', () => { ensureAudio(); setZoom(S.zoom * 1.15); });
  if (zoomOut) zoomOut.addEventListener('click', () => { ensureAudio(); setZoom(S.zoom / 1.15); });
  ui.muteBtn.addEventListener('click', () => { ensureAudio(); toggleMute(); });
}

// ---------- HUD ----------
function updateHud() {
  if (!ui.score) return;
  ui.contractNum.textContent = `contract ${Math.min(S.contractIdx + 1, CONTRACTS)} / ${CONTRACTS}`;
  if (S.contract) {
    const approx = Math.round(rangeToZone(S.contract.zone));
    ui.targetLine.textContent = `${S.contract.zone.name} \u00b7 ~${approx} m \u00b7 ${targetText(S.contract)}`;
  }
  ui.score.textContent = String(S.score);
  let ammoHtml = '';
  for (let i = 0; i < ROUNDS; i++) ammoHtml += `<i class="mk round${i < S.ammo ? '' : ' spent'}"></i>`;
  ui.ammo.innerHTML = ammoHtml;
  let strikeHtml = '';
  for (let i = 0; i < MAX_STRIKES; i++) strikeHtml += `<i class="mk strike${i < S.strikes ? ' spent' : ''}"></i>`;
  ui.strikes.innerHTML = strikeHtml;
  updateTimeBar();
}

function updateTimeBar() {
  if (!ui.timebar) return;
  const total = S.contract ? S.contract.time : CONTRACT_TIME;
  const pct = clamp((S.timeLeft / total) * 100, 0, 100);
  ui.timebar.style.width = pct.toFixed(1) + '%';
  ui.timebar.classList.toggle('low', S.timeLeft < 6 && S.phase === 'playing');
}

// ---------- resize ----------
function resize() {
  if (!stageEl || !rendererW) return;
  const r = stageEl.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  S.cssW = Math.max(1, r.width);
  S.cssH = Math.max(1, r.height);
  S.dpr = dpr;
  S.lensR = clamp(Math.min(S.cssW, S.cssH) * 0.36, 62, 240);

  canvasEl.width = Math.round(S.cssW * dpr);
  canvasEl.height = Math.round(S.cssH * dpr);

  const ratioW = Math.min(window.devicePixelRatio || 1, 1.75);
  rendererW.setPixelRatio(ratioW);
  rendererW.setSize(S.cssW, S.cssH, false);
  wideCam.aspect = S.cssW / S.cssH;
  wideCam.updateProjectionMatrix();
  wideCam.updateMatrixWorld(true);

  const size = Math.round(S.lensR * 2);
  const ratioL = Math.min(window.devicePixelRatio || 1, 2);
  rendererL.setPixelRatio(ratioL);
  rendererL.setSize(size, size, false);
  lensEl.style.width = size + 'px';
  lensEl.style.height = size + 'px';
  scopeCam.aspect = 1;
  scopeCam.updateProjectionMatrix();
}

// ---------- update ----------
function update(dt) {
  S.clock += dt;

  // decorative pointer drift while on the start / result cards
  if (S.phase === 'intro' || S.phase === 'over') {
    const t = S.clock;
    S.pointer.x = S.cssW * 0.5 + Math.sin(t * 0.13) * S.cssW * 0.15;
    S.pointer.y = S.cssH * 0.58 + Math.cos(t * 0.1) * S.cssH * 0.055;
  } else if (S.phase === 'playing') {
    const nudge = S.cssW * 0.3 * dt;
    if (S.keys.ArrowLeft) S.pointer.x -= nudge;
    if (S.keys.ArrowRight) S.pointer.x += nudge;
    if (S.keys.ArrowUp) S.pointer.y -= nudge;
    if (S.keys.ArrowDown) S.pointer.y += nudge;
    S.pointer.x = clamp(S.pointer.x, 2, S.cssW - 2);
    S.pointer.y = clamp(S.pointer.y, 2, S.cssH - 2);
  }

  // aim ray, exact, no sway
  S.dir.copy(aimDir()).normalize();
  S.right.crossVectors(S.dir, UP_V).normalize();
  syncScopeCamera();
  S.rangeNow = computeRange();

  S.flash = Math.max(0, S.flash - dt * 7);
  S.mark = Math.max(0, S.mark - dt * 3.4);

  // decorations rotate gently
  if (worldRef && !REDUCED) {
    for (const m of worldRef.decor) {
      m.rotation.y += dt * 0.28;
      m.rotation.x += dt * 0.11;
    }
  }

  // crowd movement + animation
  for (const p of S.chars) {
    if (p.down) {
      p.downT += dt;
      const k = Math.min(1, p.downT / 0.45);
      p.obj.root.rotation.y = p.faceDown;
      p.obj.root.rotation.x = -k * Math.PI / 2;
      p.obj.root.position.set(p.x, 0.16 * k, p.z);
      continue;
    }
    if (p.walk) {
      const w = p.walk;
      if (w.axis === 'x') {
        p.x += w.speed * p.dirX * dt;
        if (p.x < w.minX) { p.x = w.minX; p.dirX = 1; }
        if (p.x > w.maxX) { p.x = w.maxX; p.dirX = -1; }
        p.obj.root.rotation.y = p.dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        p.z += w.speed * p.dirZ * dt;
        if (p.z < w.minZ) { p.z = w.minZ; p.dirZ = 1; }
        if (p.z > w.maxZ) { p.z = w.maxZ; p.dirZ = -1; }
        p.obj.root.rotation.y = p.dirZ > 0 ? 0 : Math.PI;
      }
      p.phase += dt * w.speed * 5.2;
      const sw = Math.sin(p.phase);
      const amp = 0.55 * Math.min(1, w.speed / 1.0);
      p.obj.legL.rotation.x = sw * amp;
      p.obj.legR.rotation.x = -sw * amp;
      p.obj.armL.rotation.x = -sw * amp * 0.72;
      p.obj.armR.rotation.x = sw * amp * 0.72;
      p.obj.body.position.y = Math.abs(Math.sin(p.phase)) * 0.03;
    } else {
      const t = S.clock * 1.1 + p.phase;
      p.obj.root.rotation.y = p.faceY;
      p.obj.root.rotation.x = 0;
      p.obj.root.position.set(p.x, 0, p.z);
      p.obj.legL.rotation.x = 0;
      p.obj.legR.rotation.x = 0;
      p.obj.armL.rotation.x = Math.sin(t * 0.9) * 0.04;
      p.obj.armR.rotation.x = -Math.sin(t * 0.9) * 0.04;
      p.obj.body.rotation.z = Math.sin(t) * 0.012;
      p.obj.body.position.y = 0;
    }
    if (!p.down) p.obj.root.position.set(p.x, 0, p.z);
  }

  // effects fade
  for (const e of S.effects) e.t += dt;
  S.effects = S.effects.filter((e) => {
    if (e.t >= e.life) {
      if (scene) scene.remove(e.mesh);
      if (e.mat) e.mat.dispose();
      return false;
    }
    const k = e.t / e.life;
    if (e.grow) e.mesh.scale.setScalar(0.5 + k * e.grow);
    if (e.mat) e.mat.opacity = 0.9 * (1 - k);
    return true;
  });
  for (const p of S.popups) p.t += dt;
  S.popups = S.popups.filter((p) => p.t < p.life);

  // shot flight
  if (S.shot) {
    S.shot.t += dt;
    if (!S.shot.resolved && S.shot.t >= S.shot.travel) {
      S.shot.resolved = true;
      resolveShot();
    }
    if (S.shot.t > S.shot.travel + 0.45) S.shot = null;
  }

  if (S.phase === 'playing') {
    S.timeLeft -= dt;
    updateTimeBar();
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      failContract('time expired');
    }
  } else if (S.phase === 'resolved') {
    S.transition -= dt;
    if (S.transition <= 0) advanceAfterResolve();
  }
}

// ---------- 2D scope overlay ----------
function drawReticle(g, lx, ly, R) {
  const col = 'rgba(238,230,198,0.9)';
  const dim = 'rgba(238,230,198,0.55)';
  g.save();
  g.translate(lx, ly);
  g.strokeStyle = dim;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-R, 0); g.lineTo(-4, 0);
  g.moveTo(4, 0); g.lineTo(R, 0);
  g.moveTo(0, -R); g.lineTo(0, -4);
  g.moveTo(0, 4); g.lineTo(0, R);
  g.stroke();
  g.strokeStyle = col;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-R, 0); g.lineTo(-R * 0.6, 0);
  g.moveTo(R * 0.6, 0); g.lineTo(R, 0);
  g.moveTo(0, R * 0.6); g.lineTo(0, R);
  g.stroke();
  g.fillStyle = dim;
  const step = R * 0.105;
  for (let i = 1; i <= 5; i++) {
    const d = step * i;
    if (d > R * 0.55) break;
    g.beginPath();
    g.arc(0, d, 1.7, 0, TAU);
    g.fill();
    if (d <= R * 0.4) {
      g.beginPath();
      g.arc(d, 0, 1.4, 0, TAU);
      g.arc(-d, 0, 1.4, 0, TAU);
      g.fill();
    }
  }
  g.fillStyle = 'rgba(255,122,90,0.95)';
  g.beginPath();
  g.arc(0, 0, 2, 0, TAU);
  g.fill();
  g.restore();
}

function drawFx() {
  if (!fx) return;
  const w = S.cssW, h = S.cssH;
  const g = fx;
  g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const lx = S.pointer.x, ly = S.pointer.y;
  const R = S.lensR;

  // darken everything outside the lens
  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.arc(lx, ly, R, 0, TAU, true);
  g.fillStyle = 'rgba(3,5,11,0.72)';
  g.fill('evenodd');
  g.restore();

  // soft shadow around the tube
  const ring = g.createRadialGradient(lx, ly, R * 0.95, lx, ly, R * 1.18);
  ring.addColorStop(0, 'rgba(0,0,0,0)');
  ring.addColorStop(0.5, 'rgba(0,0,0,0.42)');
  ring.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = ring;
  g.beginPath();
  g.arc(lx, ly, R * 1.18, 0, TAU);
  g.fill();

  // inner vignette + reticle inside the glass
  g.save();
  g.beginPath();
  g.arc(lx, ly, R, 0, TAU);
  g.clip();
  const vg = g.createRadialGradient(lx, ly, R * 0.62, lx, ly, R);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = vg;
  g.fillRect(lx - R, ly - R, R * 2, R * 2);
  drawReticle(g, lx, ly, R);
  if (S.mark > 0) {
    const a = S.mark;
    g.strokeStyle = S.markKind === 'good' ? `rgba(160,236,186,${a})` : `rgba(255,122,122,${a})`;
    g.lineWidth = 2.5;
    const d = 11;
    g.beginPath();
    g.moveTo(lx - d, ly - d); g.lineTo(lx - d * 0.45, ly - d * 0.45);
    g.moveTo(lx + d, ly - d); g.lineTo(lx + d * 0.45, ly - d * 0.45);
    g.moveTo(lx - d, ly + d); g.lineTo(lx - d * 0.45, ly + d * 0.45);
    g.moveTo(lx + d, ly + d); g.lineTo(lx + d * 0.45, ly + d * 0.45);
    g.stroke();
  }
  g.restore();

  // lens rim
  g.lineWidth = 7;
  g.strokeStyle = 'rgba(2,3,6,0.95)';
  g.beginPath(); g.arc(lx, ly, R + 3, 0, TAU); g.stroke();
  g.lineWidth = 1.2;
  g.strokeStyle = 'rgba(150,170,200,0.42)';
  g.beginPath(); g.arc(lx, ly, R + 0.6, 0, TAU); g.stroke();
  g.lineWidth = 1.5;
  g.strokeStyle = 'rgba(255,255,255,0.10)';
  g.beginPath(); g.arc(lx, ly, R - 3, Math.PI * 1.05, Math.PI * 1.55); g.stroke();

  // tracer
  if (S.shot && S.shot.endScreen) {
    const p = clamp(S.shot.t / S.shot.travel, 0, 1);
    const x0 = w * 0.87, y0 = h * 1.03;
    const x1 = S.shot.endScreen.x, y1 = S.shot.endScreen.y;
    const cx = x0 + (x1 - x0) * p;
    const cy = y0 + (y1 - y0) * p;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const grad = g.createLinearGradient(x0, y0, cx, cy);
    grad.addColorStop(0, 'rgba(255,220,150,0)');
    grad.addColorStop(0.7, 'rgba(255,220,150,0.35)');
    grad.addColorStop(1, 'rgba(255,240,200,0.9)');
    g.strokeStyle = grad;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(cx, cy);
    g.stroke();
    g.restore();
  }

  // popups
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const p of S.popups) {
    const k = p.t / p.life;
    const a = clamp(1 - k * k, 0, 1);
    const px = clamp(p.x, 70, w - 70);
    const py = clamp(p.y - k * 22, 30, h - 20);
    const size = p.kind === 'good' ? 16 : 13;
    g.font = `700 ${size}px ui-monospace, "Courier New", monospace`;
    g.fillStyle = p.kind === 'good'
      ? `rgba(160,236,186,${a})`
      : (p.kind === 'bad' ? `rgba(255,122,122,${a})` : `rgba(232,224,196,${a})`);
    g.shadowColor = 'rgba(0,0,0,0.9)';
    g.shadowBlur = 6;
    g.fillText(p.text, px, py);
  }
  g.restore();

  // muzzle flash tint
  if (S.flash > 0) {
    g.fillStyle = `rgba(255,220,170,${S.flash * 0.15})`;
    g.fillRect(0, 0, w, h);
  }

  // scope readout
  const arrow = S.wind >= 0 ? '\u2192' : '\u2190';
  const lines = [
    `RNG ${S.rangeNow ? Math.round(S.rangeNow) + ' m' : '---'}`,
    `WIND ${Math.abs(S.wind).toFixed(1)} m/s ${arrow}`,
    `ZOOM ${S.zoom.toFixed(1)}x`,
  ];
  g.save();
  g.font = '600 12px ui-monospace, "Courier New", monospace';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0,0,0,0.92)';
  g.shadowBlur = 5;
  let ty = h - 14 - (lines.length - 1) * 16;
  for (const line of lines) {
    g.fillStyle = 'rgba(236,229,205,0.86)';
    g.fillText(line, 16, ty);
    ty += 16;
  }
  g.restore();
}

// ---------- render loop ----------
function render() {
  if (rendererW) rendererW.render(scene, wideCam);
  if (rendererL) rendererL.render(scene, scopeCam);
  if (lensEl) {
    const R = S.lensR;
    lensEl.style.transform = `translate3d(${(S.pointer.x - R).toFixed(1)}px, ${(S.pointer.y - R).toFixed(1)}px, 0)`;
  }
  drawFx();
}

function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  if (S.phase !== 'paused' && S.phase !== 'loading') update(dt);
  render();
  requestAnimationFrame(frame);
}

// ---------- boot ----------
function init() {
  stageEl = document.getElementById('stage');
  canvasEl = document.getElementById('game');
  lensEl = document.getElementById('lens');
  fx = canvasEl.getContext('2d');
  ui = {
    contractNum: document.getElementById('contract-num'),
    targetLine: document.getElementById('target-line'),
    score: document.getElementById('score'),
    ammo: document.getElementById('ammo'),
    strikes: document.getElementById('strikes'),
    timebar: document.getElementById('timebar'),
    overlay: document.getElementById('overlay'),
    startScreen: document.getElementById('start-screen'),
    overScreen: document.getElementById('over-screen'),
    pauseScreen: document.getElementById('pause-screen'),
    startBtn: document.getElementById('start-btn'),
    againBtn: document.getElementById('again-btn'),
    copyBtn: document.getElementById('copy-btn'),
    resumeBtn: document.getElementById('resume-btn'),
    fireBtn: document.getElementById('fire-btn'),
    zoomInBtn: document.getElementById('zoom-in-btn'),
    zoomOutBtn: document.getElementById('zoom-out-btn'),
    muteBtn: document.getElementById('mute-btn'),
    bestLine: document.getElementById('best-line'),
    overEyebrow: document.getElementById('over-eyebrow'),
    overTitle: document.getElementById('over-title'),
    report: document.getElementById('report'),
    overLine: document.getElementById('over-line'),
    seedShows: document.querySelectorAll('.seed-show'),
  };

  music = new Audio('assets/audio/city.ogg');
  music.loop = true;
  music.preload = 'auto';
  music.volume = 0.34;
  shotSnd = new Audio('assets/audio/shot.ogg');
  shotSnd.preload = 'auto';
  shotSnd.volume = 0.85;

  let seedStr = '';
  let autoPlay = false;
  try {
    const params = new URLSearchParams(location.search);
    seedStr = (params.get('seed') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    autoPlay = params.get('play') === '1';
  } catch (e) { /* ignore */ }
  if (!seedStr) seedStr = randomSeed();
  S.seedStr = seedStr;
  S.seed = hashSeed(seedStr);
  for (const el of ui.seedShows) el.textContent = seedStr;
  try { S.best = Number(localStorage.getItem('silent-vesper-best') || 0) || 0; } catch (e) { S.best = 0; }
  ui.bestLine.textContent = String(S.best);

  // renderers
  try {
    const worldCanvas = document.getElementById('world');
    rendererW = new THREE.WebGLRenderer({ canvas: worldCanvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    rendererW.toneMapping = THREE.ACESFilmicToneMapping;
    rendererW.toneMappingExposure = 1.1;
    rendererW.outputColorSpace = THREE.SRGBColorSpace;
    rendererW.shadowMap.enabled = true;
    rendererW.shadowMap.type = THREE.PCFSoftShadowMap;

    rendererL = new THREE.WebGLRenderer({ canvas: lensEl, antialias: true, alpha: false, powerPreference: 'high-performance' });
    rendererL.toneMapping = THREE.ACESFilmicToneMapping;
    rendererL.toneMappingExposure = 1.1;
    rendererL.outputColorSpace = THREE.SRGBColorSpace;
    rendererL.shadowMap.enabled = true;
    rendererL.shadowMap.type = THREE.PCFSoftShadowMap;
  } catch (err) {
    console.error('WebGL unavailable', err);
    ui.startBtn.disabled = true;
    ui.startBtn.textContent = 'WebGL unavailable';
    return;
  }

  scene = new THREE.Scene();
  wideCam = new THREE.PerspectiveCamera(FOV_WIDE, 16 / 9, 0.5, 420);
  wideCam.position.copy(CAM_V);
  wideCam.lookAt(LOOK_V);
  wideCam.updateMatrixWorld(true);
  scopeCam = new THREE.PerspectiveCamera(15, 1, 0.5, 420);
  scopeCam.position.copy(CAM_V);
  scopeCam.lookAt(LOOK_V);
  scopeCam.updateMatrixWorld(true);

  worldRef = buildWorld(scene);
  bindEvents();
  resize();

  S.contracts = makeAllContracts(S.seed);
  loadContract(0);
  setPhase('intro');
  updateHud();
  S.ready = true;
  ui.startBtn.disabled = false;
  ui.startBtn.textContent = 'begin the watch';
  requestAnimationFrame(frame);
  if (autoPlay) beginRun(S.seedStr);
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && !globalThis.__SV_TEST__) {
  init();
}
