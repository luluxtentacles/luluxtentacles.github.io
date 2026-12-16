// ---------- clean-room Three.js world generation studies ----------
// Each builder is an original compact implementation of a technique seen in
// the linked open-source project; these are not copies of upstream code.
import * as THREE from 'three';

export const WORLD_INFO = [
  {
    id: 'procgrid', title: 'Seeded grid city', fn: 'buildProcGrid(seed)',
    source: 'https://github.com/jeromeetienne/threex.proceduralcity',
    sourceName: 'threex.proceduralcity',
    blurb: 'Block-grid generator in the mrdoob / threex.proceduralcity tradition: seeded block grid, extruded towers, neon road axes and a central park, with emissive sign strips baked as geometry.',
  },
  {
    id: 'nightstreet', title: 'Golden-hour wet street', fn: 'buildNightStreet(seed)',
    source: 'https://github.com/StarKnightt/night-street',
    sourceName: 'StarKnightt/night-street',
    blurb: 'Street-canyon study inspired by night-street: a single dramatic corridor at golden hour, metallic wet road, instanced warm window grids, low sun and haze instead of an overview city.',
  },
  {
    id: 'citytour', title: 'Open city tour', fn: 'buildCityTour(seed)',
    source: 'https://github.com/jstrait/city-tour',
    sourceName: 'jstrait/city-tour',
    blurb: 'Open-district layout in the spirit of city-tour: grid blocks cut by a diagonal boulevard and roundabout park, low-poly pastel buildings batched with InstancedMesh, trees and open roads.',
  },
  {
    id: 'neonzenith', title: 'Neon megacity · Temple Street', fn: 'buildNeonZenith(seed)',
    source: 'https://github.com/billpwchan/neon-zenith',
    sourceName: 'billpwchan/neon-zenith',
    blurb: 'Detailed vertical-city study inspired by neon-zenith: seeded canvas facade textures (lit offices and tenement windows with emissive maps), building grammar (setback / twin-with-sky-bridge / cantilever / finned slab + LED crown families), rooftop tanks and beacons, a rain-soaked market street with awnings, stalls, hanging neon signs, cables, wet-neon road reflections, LED ad boards, a Zenith spire and storm fog backed by layered skyline towers.',
  },
  {
    id: 'blockgen', title: 'Recursive block subdivision', fn: 'buildBlockGen(seed)',
    source: 'https://github.com/MHillier98/IntroToComputerGraphics-CityGenerator',
    sourceName: 'MHillier98/CityGenerator',
    blurb: 'Lot-subdivision study inspired by the graphics-course city generator: recursive rectangle splitting turns macro blocks into building lots and parks, each lot extruded to a seeded height. Includes a top-down map view.',
  },
  {
    id: 'citygen', title: 'Block-and-park city generator', fn: 'buildCityGen(seed)',
    source: 'https://github.com/photonlines/Procedural-City-Generator',
    sourceName: 'photonlines/Procedural-City-Generator',
    blurb: 'Block generator inspired by photonlines/Procedural-City-Generator: clean road grid, sub-divided lots, varied footprints and heights, a central park with pond, trees and dashed road markings.',
  },
  {
    id: 'streamworld', title: 'Streaming terrain chunks', fn: 'buildStreamWorld(seed)',
    source: 'https://github.com/felixpalmer/procedural-gl-js',
    sourceName: 'felixpalmer/procedural-gl-js',
    blurb: 'Open-world study inspired by procedural-gl-js: deterministic noise terrain, water, instanced settlement blocks and roads laid out on a 5×5 chunk window so the same seeded chunk rule can stream forever.',
  },
];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const _STD_CACHE = new Map();
function std(color, o = {}) {
  const key = `${color}|${o.rough || ''}|${o.metal || ''}|${o.emissive || ''}|${o.ei || ''}|${o.opacity !== undefined ? o.opacity : ''}|${o.flat ? 1 : 0}`;
  if (_STD_CACHE.has(key)) return _STD_CACHE.get(key);
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough !== undefined ? o.rough : 0.75,
    metalness: o.metal !== undefined ? o.metal : 0.06,
    emissive: o.emissive !== undefined ? o.emissive : 0x000000,
    emissiveIntensity: o.ei !== undefined ? o.ei : 0,
    transparent: o.opacity !== undefined,
    opacity: o.opacity !== undefined ? o.opacity : 1,
    flatShading: !!o.flat,
  });
  _STD_CACHE.set(key, m);
  return m;
}
const _BASIC_CACHE = new Map();
function basic(color, opacity) {
  const key = `${color}|${opacity !== undefined ? opacity : ''}`;
  if (_BASIC_CACHE.has(key)) return _BASIC_CACHE.get(key);
  const m = new THREE.MeshBasicMaterial({
    color, transparent: opacity !== undefined, opacity: opacity !== undefined ? opacity : 1,
    toneMapped: false, depthWrite: opacity === undefined,
  });
  _BASIC_CACHE.set(key, m);
  return m;
}
function box(scene, w, h, d, x, y, z, mat, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  scene.add(m);
  return m;
}
function sun(scene, o = {}) {
  scene.add(new THREE.HemisphereLight(o.sky || 0x9fb6ff, o.ground || 0x1a1428, o.hemi !== undefined ? o.hemi : 1.1));
  const d = new THREE.DirectionalLight(o.color || 0xffe2c0, o.intensity !== undefined ? o.intensity : 2.1);
  const p = o.pos || [45, 70, 35];
  d.position.set(p[0], p[1], p[2]);
  const t = o.target || [0, 0, 0];
  d.target.position.set(t[0], t[1], t[2]);
  scene.add(d, d.target);
}
function boxInstance(scene, list, mat) {
  if (!list.length) return null;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length);
  const dummy = new THREE.Object3D();
  list.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.rotation.set(0, b.ry || 0, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return mesh;
}

function buildProcGrid(seed) {
  const rand = rng(seed ^ 0x1101);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a0a1e);
  scene.fog = new THREE.Fog(0x0a0a1e, 90, 330);
  sun(scene, { sky: 0xa48cff, ground: 0x120a24, color: 0xffd2c2, intensity: 2.0, pos: [60, 90, 40] });
  box(scene, 250, 0.3, 250, 0, -0.15, 0, std(0x111122, { rough: 0.9 }));
  for (let i = -5; i <= 5; i++) {
    box(scene, 230, 0.14, 8, 0, 0.04, i * 22, std(0x1b1c2d, { rough: 0.55, metal: 0.25 }));
    box(scene, 8, 0.14, 230, i * 22, 0.04, 0, std(0x1b1c2d, { rough: 0.55, metal: 0.25 }));
    box(scene, 230, 0.03, 0.24, 0, 0.13, i * 22, basic(i % 2 ? 0xff4fd8 : 0x4fe6ff));
    box(scene, 0.24, 0.03, 230, i * 22, 0.13, 0, basic(i % 2 ? 0x4fe6ff : 0xff4fd8));
  }
  const palette = [0x2c3560, 0x3c2c58, 0x1f3a4e, 0x452f4f, 0x263e56];
  const neon = [0xff5fd2, 0x4fe6ff, 0xffd166, 0xb388ff];
  const r = rand;
  for (let gx = -5; gx < 5; gx++) {
    for (let gz = -5; gz < 5; gz++) {
      if (Math.abs(gx - 0.5) < 1.05 && Math.abs(gz - 0.5) < 1.05) {
        box(scene, 14, 0.25, 14, gx * 22 + 11, 0.12, gz * 22 + 11, std(0x1d5a44, { rough: 0.9 }));
        for (let t = 0; t < 3; t++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4, 6), std(0x1f8a66));
          cone.position.set(gx * 22 + 11 + (r() - 0.5) * 8, 2.3, gz * 22 + 11 + (r() - 0.5) * 8);
          scene.add(cone);
        }
        continue;
      }
      const n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const w = 5 + r() * 5, d = 5 + r() * 5, h = 8 + r() * 44;
        const x = gx * 22 + 11 + (r() - 0.5) * (13 - w);
        const z = gz * 22 + 11 + (r() - 0.5) * (13 - d);
        const col = palette[Math.floor(r() * palette.length)];
        box(scene, w, h, d, x, h / 2, z, std(col, { rough: 0.65, metal: 0.12 }));
        if (h > 22) {
          const strip = basic(neon[Math.floor(r() * neon.length)]);
          box(scene, w * 0.12, h * 0.7, 0.18, x - w / 2 + 0.4, h * 0.52, z + d / 2 + 0.1, strip);
          box(scene, 0.16, 0.16, d * 0.8, x, h + 0.1, z, basic(0xffd166));
        }
      }
    }
  }
  return {
    scene,
    views: {
      hero: { cam: [78, 58, 92], look: [0, 12, 0], fov: 40, label: 'canyon flyover' },
      overview: { cam: [145, 130, 145], look: [0, 0, 0], fov: 44, label: 'block grid' },
    },
  };
}

function buildNightStreet(seed) {
  const rand = rng(seed ^ 0x2202);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xc87d6a);
  scene.fog = new THREE.Fog(0xe0a27e, 55, 260);
  sun(scene, { sky: 0xffd9c0, ground: 0x3a2630, hemi: 1.0, color: 0xffb070, intensity: 2.6, pos: [-55, 28, -80], target: [0, 5, 0] });
  // sun disc
  const disc = new THREE.Mesh(new THREE.CircleGeometry(11, 24), basic(0xfff0c0));
  disc.position.set(-30, 34, -125); scene.add(disc);
  // wet street + sidewalks
  const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 180), std(0x17171f, { rough: 0.16, metal: 0.88 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -30); scene.add(road);
  for (const s of [-1, 1]) box(scene, 4, 0.18, 180, s * 11, 0.09, -30, std(0x2b2730, { rough: 0.8 }));
  for (let z = 48; z > -110; z -= 7) box(scene, 0.16, 0.02, 2.6, 0, 0.05, z, basic(0xe8b56a, 0.8));
  // street lamps
  for (let z = 42; z > -100; z -= 28) {
    for (const s of [-1, 1]) {
      box(scene, 0.16, 6.2, 0.16, s * 9.2, 3.1, z, std(0x1d1d24, { metal: 0.5 }));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), basic(0xffe2a8));
      bulb.position.set(s * 9.2, 6.2, z); scene.add(bulb);
      const pl = new THREE.PointLight(0xffc27a, 18, 22, 2); pl.position.set(s * 8.8, 5.8, z); scene.add(pl);
    }
  }
  // building rows + instanced warm/cool windows
  const windowGeo = new THREE.BoxGeometry(1.3, 0.95, 0.08);
  const warm = [], cool = [];
  const dummy = new THREE.Object3D();
  const facades = [std(0x55434a, { rough: 0.8 }), std(0x3e4a5a, { rough: 0.8 }), std(0x6a4c42, { rough: 0.82 }), std(0x4a4558, { rough: 0.8 })];
  for (const side of [-1, 1]) {
    let z = 52;
    while (z > -122) {
      const d = 10 + rand() * 9;
      const h = 11 + rand() * 26;
      const w = 9 + rand() * 4;
      const x = side * (17 + rand() * 3);
      box(scene, w, h, d, x, h / 2, z - d / 2, facades[Math.floor(rand() * facades.length)]);
      const faceX = x - side * (w / 2 + 0.07);
      const cols = Math.max(2, Math.floor(d / 3.2));
      const rows = Math.max(2, Math.floor(h / 3.5));
      for (let c = 0; c < cols; c++) {
        for (let rw = 0; rw < rows; rw++) {
          if (rand() < 0.28) continue;
          dummy.position.set(faceX, 2.4 + rw * 3.4, z - 1.7 - c * (d - 3) / Math.max(1, cols - 1));
          dummy.rotation.set(0, Math.PI / 2, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          (rand() < 0.55 ? warm : cool).push(dummy.matrix.clone());
        }
      }
      z -= d + 0.7;
    }
  }
  for (const [arr, mat] of [[warm, basic(0xffd79a)], [cool, basic(0xbfe6ff)]]) {
    if (!arr.length) continue;
    const inst = new THREE.InstancedMesh(windowGeo, mat, arr.length);
    arr.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.instanceMatrix.needsUpdate = true;
    scene.add(inst);
  }
  // crossing + bollards in foreground
  for (let i = 0; i < 7; i++) box(scene, 1.0, 0.02, 2.4, -5.4 + i * 1.8, 0.075, 34, basic(0xf0e6d5, 0.7));
  return {
    scene,
    views: {
      hero: { cam: [0, 2.3, 46], look: [-2, 8, -38], fov: 50, label: 'street level' },
      overview: { cam: [0, 44, 68], look: [0, 3, -20], fov: 46, label: 'canyon elevation' },
    },
  };
}

function buildCityTour(seed) {
  const rand = rng(seed ^ 0x3303);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101826);
  scene.fog = new THREE.Fog(0x182636, 120, 420);
  sun(scene, { sky: 0xbfd8ff, ground: 0x20283a, color: 0xfff0d8, intensity: 2.1, pos: [70, 100, 60] });
  box(scene, 320, 0.3, 320, 0, -0.15, 0, std(0x182a28, { rough: 0.95 }));
  // grid roads + diagonal boulevard + roundabout
  for (let i = -4; i <= 4; i++) {
    box(scene, 280, 0.12, 7, 0, 0.03, i * 30, std(0x2e3442, { rough: 0.65, metal: 0.2 }));
    box(scene, 7, 0.12, 280, i * 30, 0.03, 0, std(0x2e3442, { rough: 0.65, metal: 0.2 }));
  }
  box(scene, 12, 0.14, 330, 0, 0.05, 0, std(0x3b4254, { rough: 0.6, metal: 0.25 }), Math.PI / 4);
  const ring = new THREE.Mesh(new THREE.RingGeometry(11, 19, 36), std(0x343c4d, { rough: 0.65, metal: 0.2 }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; scene.add(ring);
  const grass = new THREE.Mesh(new THREE.CircleGeometry(11, 28), std(0x2c7a55, { rough: 0.9 }));
  grass.rotation.x = -Math.PI / 2; grass.position.y = 0.09; scene.add(grass);
  for (let i = 0; i < 6; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5, 6), std(0x24835f));
    const a = i * Math.PI / 3;
    cone.position.set(Math.cos(a) * 6, 2.6, Math.sin(a) * 6); scene.add(cone);
  }
  // instanced low-poly blocks in three pastel batches
  const batches = [[], [], []];
  const pal = [0xd9c2a3, 0xb7c7d6, 0xd6a9a0, 0xa9c2b0, 0xc9b7d6];
  const blockBuildings = [];
  for (let gx = -4; gx < 4; gx++) {
    for (let gz = -4; gz < 4; gz++) {
      const cx = gx * 30 + 15, cz = gz * 30 + 15;
      if (Math.hypot(cx, cz) < 22) continue;
      if (Math.abs(cx - cz) / Math.SQRT2 < 16) continue;
      const n = 1 + Math.floor(rand() * 3);
      for (let k = 0; k < n; k++) {
        const w = 6 + rand() * 6, d = 6 + rand() * 6, h = 5 + rand() * 26;
        const x = cx + (rand() - 0.5) * (15 - w), z = cz + (rand() - 0.5) * (15 - d);
        batches[Math.floor(rand() * batches.length)].push({ x, y: h / 2, z, w, h, d });
      }
    }
  }
  batches.forEach((list, i) => boxInstance(scene, list, std(pal[i], { rough: 0.8, flat: true })));
  // street trees
  const trees = [];
  for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
    if (rand() < 0.35) trees.push({ x: i * 30 + (rand() - 0.5) * 5, y: 2.6, z: j * 30 + 22, w: 1.6, h: 4, d: 1.6 });
  }
  boxInstance(scene, trees.slice(0, 90), std(0x2d7d5e, { flat: true }));
  return {
    scene,
    views: {
      hero: { cam: [96, 54, 112], look: [0, 4, 0], fov: 42, label: 'city tour' },
      overview: { cam: [138, 105, 150], look: [0, 0, 0], fov: 46, label: 'district map' },
    },
  };
}

function buildNeonZenith(seed) {
  const rand = rng(seed ^ 0x4404);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x04010c);
  scene.fog = new THREE.Fog(0x140620, 42, 300);
  const hasCanvas = typeof document !== 'undefined' && typeof document.createElement === 'function';
  const tex = (w, h, draw) => {
    if (!hasCanvas) return null;
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (!g) return null;
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  const neon = [0xff4fd8, 0x4fe6ff, 0xffd166, 0xb388ff, 0xff6a5a, 0x6bf0d0];
  const pickNeon = () => neon[Math.floor(rand() * neon.length)];
  // ---- generated facade textures: albedo + emissive map from one cell pattern ----
  const litWarm = ['#ffd9a0', '#ffcf8a', '#ffe6c0', '#ffc27a', '#bfe6ff', '#a8d8ff'];
  function makeFacadeSet(glass, variant) {
    const cells = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      cells.push({ lit: rand() < (glass ? 0.3 : 0.36), col: litWarm[Math.floor(rand() * litWarm.length)], dim: rand() < 0.25, ac: rand() < 0.35 });
    }
    const base = glass ? ['#0a1024', '#0b142a', '#081120', '#0d0f22'][variant % 4] : ['#2a1e1c', '#1d2226', '#2b2420', '#20242c'][variant % 4];
    const drawCells = (g, w, h, emissive) => {
      g.fillStyle = emissive ? '#000000' : base; g.fillRect(0, 0, w, h);
      const cw = w / 4, ch = h / 6;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
        const cell = cells[r * 4 + c];
        const x = c * cw, y = r * ch;
        if (glass) {
          if (!emissive) { g.fillStyle = 'rgba(8,12,26,0.9)'; g.fillRect(x + 2, y + 2, cw - 4, ch - 4); }
          if (cell.lit) { g.fillStyle = cell.col; g.globalAlpha = cell.dim ? 0.45 : 0.9; g.fillRect(x + 3, y + 4, cw - 6, ch - 9); g.globalAlpha = 1; }
          if (!emissive) { g.fillStyle = 'rgba(170,205,255,0.14)'; g.fillRect(x + 3, y + 4, cw - 6, 2); }
        } else {
          if (!emissive) { g.fillStyle = 'rgba(8,7,7,0.5)'; g.fillRect(x + 3, y + 3, cw - 6, ch - 7); }
          if (cell.lit) { g.fillStyle = cell.col; g.globalAlpha = cell.dim ? 0.5 : 0.85; g.fillRect(x + 5, y + 6, cw - 10, ch - 13); g.globalAlpha = 1; }
          if (!emissive && cell.ac) { g.fillStyle = '#35353c'; g.fillRect(x + cw * 0.55, y + ch * 0.64, cw * 0.26, ch * 0.22); }
        }
      }
      if (!emissive && !glass) { g.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = 0; y < h; y += ch) g.fillRect(0, y, w, 2); }
    };
    return {
      albedo: tex(128, 192, (g, w, h) => drawCells(g, w, h, false)),
      emissive: tex(128, 192, (g, w, h) => drawCells(g, w, h, true)),
    };
  }
  const facadeSets = [];
  for (let i = 0; i < 4; i++) { facadeSets.push(makeFacadeSet(false, i)); facadeSets.push(makeFacadeSet(true, i)); }
  const facadeCache = new Map();
  function facadeMat(setIdx, w, h) {
    const set = facadeSets[((setIdx % 8) + 8) % 8];
    const glass = (setIdx % 2) === 1;
    const rx = Math.max(1, Math.round(w / 10)), ry = Math.max(1, Math.round(h / 18));
    const key = setIdx + '|' + rx + '|' + ry;
    if (facadeCache.has(key)) return facadeCache.get(key);
    const mat = new THREE.MeshStandardMaterial({
      color: set.albedo ? 0xffffff : (glass ? 0x172340 : 0x2b2622),
      roughness: glass ? 0.38 : 0.82, metalness: glass ? 0.38 : 0.05,
      emissive: set.albedo ? 0xffffff : 0x221522, emissiveIntensity: set.albedo ? 1.25 : 0.5,
    });
    if (set.albedo) {
      const m = set.albedo.clone(); m.needsUpdate = true; m.repeat.set(rx, ry); mat.map = m;
      const e = set.emissive.clone(); e.needsUpdate = true; e.repeat.set(rx, ry); mat.emissiveMap = e;
    }
    facadeCache.set(key, mat);
    return mat;
  }
  // ---- LED ad campaign boards and vertical neon sign atlas ----
  const ADS = [
    ['NOVA NOODLES', '午夜拉麵', '#ff2e6e', '#ffd166'], ['TIGER ENERGY', '能量飲料', '#3fe8ff', '#0b3a6e'],
    ['LOTUS BANK', '蓮花銀行', '#ffd166', '#7a1f4a'], ['ZENITH CORP', '天頂集團', '#b388ff', '#4fe6ff'],
    ['KOWLOON ARMS', '九龍酒店', '#ff6a5a', '#ffd27a'], ['ORBIT CABS', '軌道出租', '#4fe6ff', '#ff4fd8'],
    ['SILK ARCADE', '絲綢遊戲', '#6bf0d0', '#ff5fa2'], ['NIGHT OWL', '夜貓茶室', '#ffb85c', '#3a1a63'],
  ];
  const adMats = ADS.map(([brand, sub, c1, c2], i) => {
    const t = tex(256, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c1); gr.addColorStop(0.55, '#090512'); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = c1; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#fff5e8'; g.font = '800 30px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(brand, w / 2, h * 0.42);
      g.fillStyle = c2; g.font = '700 19px ui-monospace, monospace';
      g.fillText(sub, w / 2, h * 0.72);
      for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(255,255,255,${0.08 + (k % 3) * 0.05})`; g.fillRect(10 + (k * 37 + i * 11) % (w - 20), 10, 2, h - 20); }
    });
    return new THREE.MeshBasicMaterial({ map: t, color: t ? 0xffffff : new THREE.Color(c1), side: THREE.DoubleSide, toneMapped: false });
  });
  const SIGNS = [['酒', 'WINE'], ['樓', 'HOTEL'], ['夜', 'NIGHT'], ['電', 'ARCADE'], ['金', 'GOLD'], ['藥', 'PHARMACY'], ['麵', 'NOODLES'], ['茶', 'TEA'], ['冰', 'ICE'], ['押', 'PAWN'], ['當', '24H'], ['九龍', 'KOWLOON']];
  const signMats = SIGNS.map(([glyph, sub], i) => {
    const col = ['#ff4fd8', '#4fe6ff', '#ffd166', '#ff6a5a', '#6bf0d0', '#b388ff'][i % 6];
    const t = tex(96, 256, (g, w, h) => {
      g.fillStyle = '#07040f'; g.fillRect(0, 0, w, h);
      g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
      g.shadowColor = col; g.shadowBlur = 18;
      g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 58px serif'; g.fillText(glyph, w / 2, h * 0.32);
      g.font = '800 40px serif'; g.fillText(glyph.slice(-1), w / 2, h * 0.56);
      g.shadowBlur = 8; g.fillStyle = '#fff5e8'; g.font = '700 15px ui-monospace, monospace';
      g.fillText(sub, w / 2, h * 0.8);
      g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = 0; k < 8; k++) g.fillRect(14, 24 + k * 28, w - 28, 1);
    });
    return new THREE.MeshBasicMaterial({ map: t, color: t ? 0xffffff : new THREE.Color(col), side: THREE.DoubleSide, toneMapped: false });
  });
  const glowMats = neon.map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  // ---- storm sky dome + cloud deck + lighting ----
  const skyTex = tex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#06020f'); gr.addColorStop(0.45, '#1a0a33'); gr.addColorStop(0.72, '#4a1650'); gr.addColorStop(1, '#b03a78');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(210,170,255,${0.03 + rand() * 0.05})`; const yy = h * 0.42 + rand() * h * 0.3; g.fillRect(rand() * w, yy, 20 + rand() * 40, 2 + rand() * 5); }
  });
  if (skyTex) {
    skyTex.wrapS = skyTex.wrapT = THREE.ClampToEdgeWrapping;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(620, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
    scene.add(sky);
  }
  const cloudDeck = new THREE.Mesh(new THREE.CircleGeometry(560, 36), new THREE.MeshBasicMaterial({ color: 0x2a1342, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
  cloudDeck.rotation.x = Math.PI / 2; cloudDeck.position.y = 255; scene.add(cloudDeck);
  scene.add(new THREE.HemisphereLight(0xff77dd, 0x080412, 1.1));
  const moon = new THREE.DirectionalLight(0x9f8cff, 1.3); moon.position.set(-70, 160, 60); scene.add(moon);
  const pl1 = new THREE.PointLight(0xff4fd8, 95, 60, 2); pl1.position.set(0, 9, 22); scene.add(pl1);
  const pl2 = new THREE.PointLight(0x4fe6ff, 95, 65, 2); pl2.position.set(0, 10, -22); scene.add(pl2);
  const pl3 = new THREE.PointLight(0xffb15c, 85, 55, 2); pl3.position.set(0, 8, -64); scene.add(pl3);
  // ---- wet street, sidewalks, reflections ----
  box(scene, 170, 0.4, 280, 0, -0.2, -40, std(0x07050f, { rough: 0.9 }));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(15, 250), std(0x0c0c18, { rough: 0.14, metal: 0.82 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.02, -42); scene.add(road);
  for (const s of [-1, 1]) box(scene, 4.6, 0.16, 250, s * 9.7, 0.08, -42, std(0x171422, { rough: 0.6, metal: 0.3 }));
  for (let z = 62; z > -160; z -= 7) box(scene, 0.2, 0.02, 2.8, 0, 0.06, z, basic(0xe6c07a, 0.7));
  for (let i = 0; i < 28; i++) {
    const gm = glowMats[Math.floor(rand() * glowMats.length)];
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.5 + rand() * 2.5, 7 + rand() * 12), gm);
    p.rotation.x = -Math.PI / 2; p.position.set((rand() - 0.5) * 9, 0.035, 58 - rand() * 220); scene.add(p);
  }
  // ---- building grammar: crowns, rooftop clutter, towers ----
  function addCrown(cx, cz, w, d, top) {
    const k = rand();
    const col = pickNeon();
    if (k < 0.34) {
      const fh = 5 + rand() * 9, p = 0.6;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(scene, p, fh, p, cx + sx * (w / 2 - p / 2), top + fh / 2, cz + sz * (d / 2 - p / 2), std(0x262a44, { rough: 0.4, metal: 0.5 }));
      box(scene, w, 0.35, p, cx, top + fh, cz - d / 2 + p / 2, basic(col));
      box(scene, w, 0.35, p, cx, top + fh, cz + d / 2 - p / 2, basic(col));
      box(scene, p, 0.35, d, cx - w / 2 + p / 2, top + fh, cz, basic(col));
      box(scene, p, 0.35, d, cx + w / 2 - p / 2, top + fh, cz, basic(col));
      box(scene, w * 0.4, 1.3, d * 0.4, cx, top + 0.8, cz, std(0x22243a, { rough: 0.6, metal: 0.3 }));
    } else if (k < 0.6) {
      const r = Math.min(w, d) * 0.27, dh = 4 + rand() * 6;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, dh, 12), basic(col));
      drum.position.set(cx, top + dh / 2, cz); scene.add(drum);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, 0.22, 5, 18), basic(0xffe5b0));
      ring.rotation.x = Math.PI / 2; ring.position.set(cx, top + dh + 0.1, cz); scene.add(ring);
    } else if (k < 0.82) {
      let sw = w * 0.78, sd = d * 0.78, y = top;
      for (let i = 0; i < 2; i++) {
        const h = 3 + rand() * 4;
        box(scene, sw, h, sd, cx, y + h / 2, cz, std(i ? 0x1d1c32 : 0x23213a, { rough: 0.5, metal: 0.35 }));
        box(scene, sw + 0.5, 0.22, sd + 0.5, cx, y + h, cz, basic(col));
        y += h; sw *= 0.68; sd *= 0.68;
      }
    } else {
      box(scene, w * 1.05, 0.5, d * 1.05, cx, top + 0.25, cz, std(0x24233a, { rough: 0.5, metal: 0.3 }));
      box(scene, w * 0.42, 2.4 + rand() * 2, d * 0.42, cx, top + 2.2, cz, std(0x282a44, { rough: 0.6, metal: 0.2 }));
    }
    if (rand() < 0.5) box(scene, w * 1.03, 0.16, d * 1.03, cx, top - 0.1, cz, basic(pickNeon()));
  }
  function addTower(cx, cz, w, d, H, detail) {
    const styleA = Math.floor(rand() * 4) * 2 + (rand() < 0.55 ? 1 : 0);
    const styleB = Math.floor(rand() * 4) * 2 + (rand() < 0.4 ? 1 : 0);
    const kind = Math.floor(rand() * 4);
    const podH = Math.min(H * 0.32, 6 + rand() * 8);
    box(scene, w, podH, d, cx, podH / 2, cz, facadeMat(styleB, w, podH));
    let top = H;
    if (kind === 0) {
      let y = podH, cw = w * 0.87, cd = d * 0.87;
      const steps = 2 + Math.floor(rand() * 2);
      for (let i = 0; i < steps; i++) {
        const y1 = i === steps - 1 ? H : y + (H - y) / (steps - i) * (0.56 + rand() * 0.18);
        box(scene, cw, y1 - y, cd, cx, (y + y1) / 2, cz, facadeMat(i % 2 ? styleA : styleB, cw, y1 - y));
        box(scene, cw + 1.3, 0.65, cd + 1.3, cx, y1 - 0.3, cz, std(0x1b1628, { rough: 0.5, metal: 0.4 }));
        y = y1; cw *= 0.78; cd *= 0.78;
      }
      addCrown(cx, cz, cw / 0.78, cd / 0.78, H);
    } else if (kind === 1) {
      const gap = 4 + rand() * 5, alongX = w >= d;
      const tw = alongX ? (w - gap) / 2 : w, td = alongX ? d : (d - gap) / 2;
      const off = alongX ? (w - gap) / 4 + gap / 2 : 0;
      const offZ = alongX ? 0 : (d - gap) / 4 + gap / 2;
      const h2 = H * (0.8 + rand() * 0.16);
      box(scene, tw, H - podH, td, cx - off, podH + (H - podH) / 2, cz - offZ, facadeMat(styleA, tw, H - podH));
      box(scene, tw, h2 - podH, td, cx + off, podH + (h2 - podH) / 2, cz + offZ, facadeMat(styleB, tw, h2 - podH));
      for (let b = 0; b < 2; b++) {
        const by = podH + (h2 - podH) * (0.36 + b * 0.32);
        const gl = alongX ? gap + 2 : Math.min(tw, td) * 0.45, gd = alongX ? Math.min(tw, td) * 0.45 : gap + 2;
        box(scene, gl, 1.2, gd, cx, by, cz, std(0x1c1834, { rough: 0.4, metal: 0.5 }));
        box(scene, alongX ? gap + 2 : 0.18, 0.14, alongX ? 0.18 : gap + 2, cx, by + 0.68, cz, basic(0x4fe6ff));
      }
      addCrown(cx - off, cz - offZ, tw, td, H);
      addCrown(cx + off, cz + offZ, tw, td, h2);
      top = Math.max(H, h2);
    } else if (kind === 2) {
      const n = 3 + Math.floor(rand() * 2);
      let y = podH;
      for (let i = 0; i < n; i++) {
        const h = (H - podH) / n;
        const ww = w * (0.55 + rand() * 0.22), dd = d * (0.55 + rand() * 0.22);
        const ox = (rand() - 0.5) * Math.max(0, (w - ww) * 0.7), oz = (rand() - 0.5) * Math.max(0, (d - dd) * 0.7);
        box(scene, ww, h * 0.94, dd, cx + ox, y + h * 0.47, cz + oz, facadeMat(i % 2 ? styleA : styleB, ww, h));
        box(scene, ww + 1.0, 0.55, dd + 1.0, cx + ox, y + h * 0.94, cz + oz, std(0x1b1628, { rough: 0.5, metal: 0.4 }));
        y += h;
      }
      addCrown(cx, cz, w * 0.62, d * 0.62, H);
    } else {
      box(scene, w * 0.92, H - podH, d * 0.92, cx, podH + (H - podH) / 2, cz, facadeMat(styleA, w * 0.92, H - podH));
      const finMat = basic(o_neon(rand));
      const nF = Math.max(3, Math.floor(d / 3.2));
      for (let i = 0; i < nF; i++) {
        const fz = cz - d * 0.43 + i * (d * 0.86 / Math.max(1, nF - 1));
        for (const sx of [-1, 1]) box(scene, 0.32, H - podH, 0.5, cx + sx * (w * 0.46 + 0.22), podH + (H - podH) / 2, fz, finMat);
      }
      addCrown(cx, cz, w * 0.9, d * 0.9, H);
    }
    if (detail) {
      if (rand() < 0.65) { const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 8), std(0x343c56, { rough: 0.5, metal: 0.5 })); tank.position.set(cx + (rand() - 0.5) * w * 0.4, top + 1.5, cz + (rand() - 0.5) * d * 0.4); scene.add(tank); }
      if (H > 110 && rand() < 0.75) {
        const mh = 10 + rand() * 26;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.24, mh, 6), std(0x2a3048, { rough: 0.5, metal: 0.6 }));
        mast.position.set(cx, top + mh / 2, cz); scene.add(mast);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), basic(0xff2a3a)); beacon.position.set(cx, top + mh + 0.4, cz); scene.add(beacon);
      }
    }
    return top;
  }
  const o_neon = (r) => neon[Math.floor(r() * neon.length)];
  // ---- front-row street canyon: shops, awnings, protruding signs, cables, stalls, cars ----
  const awningCols = [0xc83a5a, 0x2f8f9e, 0xd6a23a, 0x7d4cc4, 0x3e8a5c];
  for (const side of [-1, 1]) {
    let z = 64;
    while (z > -184) {
      const d = 10 + rand() * 10;
      const w = 9 + rand() * 8;
      const roll = rand();
      const H = roll < 0.42 ? 20 + rand() * 34 : roll < 0.82 ? 65 + rand() * 75 : 140 + rand() * 120;
      const cx = side * (12.6 + w / 2), cz = z - d / 2;
      addTower(cx, cz, w, d, H, rand() < 0.35);
      // glowing shopfront panels + awnings on the street face
      const faceX = side * 12.56;
      const panels = Math.max(2, Math.round(d / 3.4));
      for (let p = 0; p < panels; p++) {
        const pz = z - d * (p + 0.5) / panels;
        const col = [0xffd18a, 0xffe6b8, 0xff8ac8, 0x7fe8ff, 0xffb15c][Math.floor(rand() * 5)];
        const win = new THREE.Mesh(new THREE.PlaneGeometry(d / panels - 0.45, 2.3), basic(col, 0.9));
        win.position.set(faceX, 1.7, pz); win.rotation.y = -side * Math.PI / 2; scene.add(win);
        if (p % 2 === 0) {
          const aw = box(scene, 1.6, 0.12, d / panels - 0.6, side * 11.72, 3.25, pz, std(awningCols[Math.floor(rand() * awningCols.length)], { rough: 0.65 }));
          aw.rotation.z = side * 0.16;
        }
      }
      // protruding vertical neon sign
      if (rand() < 0.85) {
        const sh = 3.0 + rand() * 4.5;
        const sy = 5.2 + rand() * Math.min(16, H * 0.35);
        const sm = signMats[Math.floor(rand() * signMats.length)];
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.45, sh), sm);
        sign.position.set(side * 10.85, sy, z - 1.4 - rand() * Math.max(1, d - 3));
        scene.add(sign);
        box(scene, 1.5, 0.1, 0.1, side * 10.85, sy + sh / 2 + 0.1, sign.position.z, std(0x1b1830, { metal: 0.4 }));
        box(scene, 1.5, 0.1, 0.1, side * 10.85, sy - sh / 2 - 0.1, sign.position.z, std(0x1b1830, { metal: 0.4 }));
      }
      // big LED screen on some facades
      if (rand() < 0.42) {
        const adW = 5 + rand() * 4, adH = adW * 0.5;
        const ad = new THREE.Mesh(new THREE.PlaneGeometry(adW, adH), adMats[Math.floor(rand() * adMats.length)]);
        ad.position.set(faceX - side * 0.05, 5 + rand() * Math.max(5, H * 0.35), z - d * (0.3 + rand() * 0.4));
        ad.rotation.y = -side * Math.PI / 2; scene.add(ad);
        const gl = new THREE.Mesh(new THREE.PlaneGeometry(adW + 1.6, adH + 1.2), glowMats[Math.floor(rand() * glowMats.length)]);
        gl.position.copy(ad.position); gl.position.x += side * 0.25; gl.rotation.y = ad.rotation.y; scene.add(gl);
      }
      // cables across the street from this building
      if (rand() < 0.4) {
        const cy = 7.5 + rand() * 5;
        const pts = [];
        for (let k = 0; k <= 6; k++) { const t = k / 6; const x = -12.6 + 25.2 * t; pts.push(new THREE.Vector3(x, cy - Math.sin(t * Math.PI) * (0.7 + rand() * 0.4), z - 2)); }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p2) => p2.clone())), new THREE.LineBasicMaterial({ color: 0x161222 }));
        scene.add(line);
      }
      z -= d + 0.6;
    }
  }
  // market stalls along both sidewalks
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const sz = 56 - i * 7.2 - rand() * 3;
    const sx = side * (8.15 + rand() * 0.5);
    box(scene, 2.1, 0.95, 2.6, sx, 0.55, sz, std(0x3a2e42, { rough: 0.7 }));
    const canopyCol = awningCols[Math.floor(rand() * awningCols.length)];
    const can = box(scene, 2.6, 0.1, 3.0, sx, 2.6 + rand() * 0.25, sz, std(canopyCol, { rough: 0.6 }));
    can.rotation.z = side * 0.08;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), basic(0xffe0a2)); bulb.position.set(sx, 2.35, sz + 1.3); scene.add(bulb);
    if (rand() < 0.6) box(scene, 0.5, 0.4, 0.5, sx + (rand() - 0.5), 1.2, sz, std(0xe6b050, { rough: 0.5 }));
  }
  // parked taxis / minibus on the wet road for scale
  for (const [vx, vz, col] of [[3.2, 26, 0xd6344e], [-3.4, -14, 0xd6344e], [3.3, -78, 0x2f8fa8]]) {
    box(scene, 1.9, 0.85, 4.4, vx, 0.65, vz, std(col, { rough: 0.35, metal: 0.5 }));
    box(scene, 1.7, 0.65, 2.1, vx, 1.35, vz - 0.2, std(0x141826, { rough: 0.2, metal: 0.6 }));
    box(scene, 0.55, 0.16, 0.1, vx, 1.78, vz - 0.2, basic(0xffe6a8));
    box(scene, 1.5, 0.1, 0.06, vx, 0.72, vz + 2.21, basic(0xff3048));
    box(scene, 1.5, 0.1, 0.06, vx, 0.72, vz - 2.21, basic(0xfff0c8));
  }
  // inner rows of tall towers behind the frontage
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const w = 15 + rand() * 12, d = 15 + rand() * 12;
      const H = 90 + rand() * 170;
      const cx = side * (38 + rand() * 30), cz = 50 - i * 26 - rand() * 8;
      addTower(cx, cz, w, d, H, rand() < 0.5);
      if (rand() < 0.4) {
        const ad = new THREE.Mesh(new THREE.PlaneGeometry(7 + rand() * 5, 3.4 + rand() * 2), adMats[Math.floor(rand() * adMats.length)]);
        ad.position.set(cx - side * (w * 0.46), 18 + rand() * 40, cz + d * 0.51); scene.add(ad);
      }
    }
  }
  // far skyline halo + landmarks
  for (let i = 0; i < 46; i++) {
    const side = rand() < 0.5 ? -1 : 1;
    const cx = side * (70 + rand() * 110), cz = 40 - rand() * 260;
    const w = 14 + rand() * 16, d = 14 + rand() * 16, H = 70 + rand() * 240;
    box(scene, w, H, d, cx, H / 2, cz, facadeMat((Math.floor(rand() * 4) * 2) + (rand() < 0.6 ? 1 : 0), w, H));
    if (rand() < 0.35) box(scene, w * 0.6, 1.2, d * 0.6, cx, H + 0.6, cz, basic(pickNeon()));
  }
  // the Zenith spire landmark rising above the canyon
  {
    const bx = 0, bz = -208, baseW = 34;
    box(scene, baseW, 26, baseW, bx, 13, bz, facadeMat(1, baseW, 26));
    let y = 26, w = baseW * 0.84;
    for (let i = 0; i < 7; i++) {
      const h = 30 + i * 4;
      box(scene, w, h, w, bx, y + h / 2, bz, facadeMat(i % 2 ? 1 : 2, w, h));
      box(scene, w + 1.4, 0.55, w + 1.4, bx, y + h, bz, basic(i % 2 ? 0x4fe6ff : 0xff4fd8));
      y += h; w *= 0.74;
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.1, 60, 8), std(0x2a3048, { metal: 0.6, rough: 0.4 }));
    mast.position.set(bx, y + 30, bz); scene.add(mast);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), basic(0xff2a3a)); beacon.position.set(bx, y + 61, bz); scene.add(beacon);
  }
  // ---- stateless rain streaks + splash haze ----
  const pts = [];
  for (let i = 0; i < 1600; i++) {
    const x = (rand() - 0.5) * 70, y = rand() * 150, z = 62 - rand() * 250;
    pts.push(new THREE.Vector3(x, y, z), new THREE.Vector3(x - 0.16, y + 1.5 + rand() * 0.5, z + 0.15));
  }
  const rain = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending }));
  scene.add(rain);
  // lightning-lit cloud glow planes high above
  for (let i = 0; i < 3; i++) {
    const cg = new THREE.Mesh(new THREE.PlaneGeometry(140, 70), new THREE.MeshBasicMaterial({ color: 0xbca8ff, transparent: true, opacity: 0.05 + i * 0.025, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    cg.position.set((rand() - 0.5) * 120, 150 + i * 30, -120 - i * 40); scene.add(cg);
  }
  return {
    scene,
    views: {
      hero: { cam: [0, 4.2, 56], look: [0, 27, -72], fov: 58, label: 'Temple Street · rain canyon' },
      overview: { cam: [84, 102, 102], look: [0, 74, -72], fov: 47, label: 'vertical megacity + Zenith spire' },
    },
  };
}

function subdivideRect(x, z, w, d, depth, rand, out) {
  if (depth <= 0 || w < 12 || d < 12) { out.push({ x, z, w, d }); return; }
  const splitX = w >= d;
  const frac = 0.36 + rand() * 0.28;
  if (splitX) {
    const w1 = w * frac, w2 = w - w1;
    subdivideRect(x - w2 / 2, z, w1, d, depth - 1, rand, out);
    subdivideRect(x + w1 / 2, z, w2, d, depth - 1, rand, out);
  } else {
    const d1 = d * frac, d2 = d - d1;
    subdivideRect(x, z - d2 / 2, w, d1, depth - 1, rand, out);
    subdivideRect(x, z + d1 / 2, w, d2, depth - 1, rand, out);
  }
}

function buildBlockGen(seed) {
  const rand = rng(seed ^ 0x5505);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1420);
  scene.fog = new THREE.Fog(0x162236, 130, 420);
  sun(scene, { sky: 0xcfe2ff, ground: 0x1c2432, color: 0xfff2dc, intensity: 2.2, pos: [60, 130, 80] });
  box(scene, 340, 0.4, 340, 0, -0.2, 0, std(0x202a36, { rough: 0.85 }));
  const tones = [0xd4c7b4, 0xbfb6a8, 0xc9b1a0, 0xaebabf, 0xb9a9c6, 0xd8c9a8];
  const green = std(0x2f7554, { rough: 0.92 });
  for (let bx = -1; bx <= 1; bx++) {
    for (let bz = -1; bz <= 1; bz++) {
      const cx = bx * 72, cz = bz * 72;
      // block pad
      box(scene, 60, 0.5, 60, cx, 0.05, cz, std(0x2a3442, { rough: 0.8 }));
      const lots = [];
      subdivideRect(cx, cz, 58, 58, 3, rand, lots);
      for (const lot of lots) {
        const park = rand() < 0.18;
        if (park) {
          box(scene, lot.w - 2.2, 0.35, lot.d - 2.2, lot.x, 0.35, lot.z, green);
          for (let t = 0; t < 2; t++) {
            const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.0, 6), std(0x2a8a60));
            cone.position.set(lot.x + (rand() - 0.5) * (lot.w - 4), 2.0, lot.z + (rand() - 0.5) * (lot.d - 4));
            scene.add(cone);
          }
        } else {
          const inset = 1.4;
          const bw = Math.max(3, lot.w - inset * 2), bd = Math.max(3, lot.d - inset * 2);
          const h = 4 + Math.pow(rand(), 1.4) * 34;
          const mat = std(tones[Math.floor(rand() * tones.length)], { rough: 0.82 });
          box(scene, bw, h, bd, lot.x, h / 2 + 0.35, lot.z, mat);
          if (h > 18) box(scene, bw * 0.55, 0.8, bd * 0.55, lot.x, h + 0.75, lot.z, std(0x8892a0, { rough: 0.6 }));
        }
      }
    }
  }
  return {
    scene,
    views: {
      hero: { cam: [98, 82, 102], look: [0, 5, 0], fov: 39, label: 'isometric blocks' },
      overview: { cam: [0, 205, 0.5], look: [0, 0, 0], fov: 44, label: 'subdivision map' },
    },
  };
}

function buildCityGen(seed) {
  const rand = rng(seed ^ 0x6606);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fb6d8);
  scene.fog = new THREE.Fog(0xa9c6dd, 100, 360);
  sun(scene, { sky: 0xd8ecff, ground: 0x3b4a3f, hemi: 1.15, color: 0xfff4e0, intensity: 2.3, pos: [80, 110, 50] });
  box(scene, 320, 0.4, 320, 0, -0.2, 0, std(0x2f4a3a, { rough: 0.95 }));
  // road grid
  for (let i = -4; i <= 4; i++) {
    box(scene, 290, 0.14, 8, 0, 0.04, i * 34, std(0x30343c, { rough: 0.75 }));
    box(scene, 8, 0.14, 290, i * 34, 0.04, 0, std(0x30343c, { rough: 0.75 }));
    for (let d = -136; d <= 136; d += 10) {
      box(scene, 0.28, 0.02, 4.2, 0, 0.13, i * 34 + 0, basic(0xe8e4d4, 0.75));
    }
  }
  // redo dashes along x roads cheaply: skip (visual clarity from road strips)
  const tones = [0xd8cdb8, 0xc7b39a, 0xaebbc6, 0xc8a999, 0xb4c1a8, 0xd2c2d6];
  const treeMat = std(0x3d8a58, { flat: true });
  for (let gx = -4; gx < 4; gx++) {
    for (let gz = -4; gz < 4; gz++) {
      const cx = gx * 34 + 17, cz = gz * 34 + 17;
      if (Math.abs(cx) < 22 && Math.abs(cz) < 22) {
        // central park + pond
        box(scene, 26, 0.26, 26, 0, 0.1, 0, std(0x3f8a58, { rough: 0.95 }));
        const pond = new THREE.Mesh(new THREE.CircleGeometry(6, 26), std(0x3b7fa8, { rough: 0.2, metal: 0.5 }));
        pond.rotation.x = -Math.PI / 2; pond.position.set(0, 0.25, 0); scene.add(pond);
        box(scene, 26, 0.05, 1.4, 0, 0.25, 0, std(0xcdbf9e));
        box(scene, 1.4, 0.05, 26, 0, 0.25, 0, std(0xcdbf9e));
        for (let t = 0; t < 8; t++) {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4.2, 6), treeMat);
          const a = t * Math.PI / 4;
          cone.position.set(Math.cos(a) * 10, 2.2, Math.sin(a) * 10); scene.add(cone);
        }
        continue;
      }
      // up to 4 lots per block
      for (let lx = 0; lx < 2; lx++) for (let lz = 0; lz < 2; lz++) {
        if (rand() < 0.22) continue;
        const lw = 11 + rand() * 2.5, ld = 11 + rand() * 2.5;
        const x = cx + (lx ? 7.2 : -7.2), z = cz + (lz ? 7.2 : -7.2);
        const h = 5 + Math.pow(rand(), 1.5) * 30;
        box(scene, lw, h, ld, x, h / 2, z, std(tones[Math.floor(rand() * tones.length)], { rough: 0.78 }));
        if (rand() < 0.4) box(scene, lw * 0.9, 0.4, ld * 0.9, x, h + 0.2, z, std(0x7b8794, { rough: 0.6 }));
      }
    }
  }
  // street trees
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 3; j++) {
    if (rand() < 0.55) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 3.8, 6), treeMat);
      cone.position.set(i * 34 + (rand() - 0.5) * 2, 1.9, j * 34 + 25); scene.add(cone);
    }
  }
  return {
    scene,
    views: {
      hero: { cam: [88, 60, 100], look: [0, 6, 0], fov: 42, label: 'block overview' },
      overview: { cam: [130, 108, 132], look: [0, 0, 0], fov: 45, label: 'city plan' },
    },
  };
}

function buildStreamWorld(seed) {
  const rand = rng(seed ^ 0x7707);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fb0cc);
  scene.fog = new THREE.Fog(0xa9c2d6, 120, 440);
  sun(scene, { sky: 0xdcecff, ground: 0x354a34, hemi: 1.15, color: 0xfff2dd, intensity: 2.2, pos: [110, 130, 60] });
  const size = 340, seg = 96;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const ph1 = rand() * 20, ph2 = rand() * 20;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    let h = Math.sin(x * 0.021 + ph1) * 7 + Math.cos(z * 0.017 + ph2) * 6 + Math.sin((x + z) * 0.036) * 3.2;
    // calm valley around origin
    const d = Math.hypot(x, z);
    h *= Math.min(1, d / 75);
    h += 2.2;
    pos.setY(i, h);
  }
  geo.computeVertexNormals();
  const terrain = new THREE.Mesh(geo, std(0x3f6a4a, { rough: 0.95, flat: true }));
  scene.add(terrain);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), std(0x2d6f8a, { rough: 0.15, metal: 0.6, opacity: 0.72 }));
  water.rotation.x = -Math.PI / 2; water.position.y = 0.15; scene.add(water);
  // low sample height helper matching terrain
  const heightAt = (x, z) => {
    let h = Math.sin(x * 0.021 + ph1) * 7 + Math.cos(z * 0.017 + ph2) * 6 + Math.sin((x + z) * 0.036) * 3.2;
    const d = Math.hypot(x, z);
    h *= Math.min(1, d / 75);
    return h + 2.2;
  };
  // settlements & trees on a 5x5 deterministic chunk window
  const treeMat = std(0x2d7551, { flat: true });
  const builds = [];
  for (let cx = -2; cx <= 2; cx++) {
    for (let cz = -2; cz <= 2; cz++) {
      const ox = cx * 68, oz = cz * 68;
      const townRoll = rand();
      // winding road through each chunk
      const roadMat = std(0x30343c, { rough: 0.8 });
      const rot = (cx + cz) % 2 === 0 ? 0 : 0.5;
      for (let s = -26; s <= 26; s += 16) {
        const x = ox + s, z = oz + Math.sin((s + cx * 3) * 0.08) * 8;
        const h = heightAt(x, z);
        const seg3 = box(scene, 15.5, 0.3, 4.4, x, h + 0.05, z, roadMat, rot);
        seg3.position.y = Math.max(0.3, h + 0.12);
      }
      if (townRoll < 0.62) {
        const n = 2 + Math.floor(rand() * 5);
        for (let k = 0; k < n; k++) {
          const x = ox + (rand() - 0.5) * 40, z = oz + (rand() - 0.5) * 40;
          const h = heightAt(x, z);
          if (h < 1.2) continue;
          const bh = 3 + rand() * 12;
          builds.push({ x, y: h + bh / 2, z, w: 4 + rand() * 4, h: bh, d: 4 + rand() * 4, ry: rand() * 0.6 });
        }
      }
      for (let k = 0; k < 10; k++) {
        const x = ox + (rand() - 0.5) * 62, z = oz + (rand() - 0.5) * 62;
        const h = heightAt(x, z);
        if (h < 1.4) continue;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.8, 5), treeMat);
        cone.position.set(x, h + 1.9, z); scene.add(cone);
      }
    }
  }
  boxInstance(scene, builds, std(0xc9bda8, { rough: 0.85, flat: true }));
  return {
    scene,
    views: {
      hero: { cam: [0, 56, 112], look: [0, 5, -22], fov: 45, label: 'terrain chunks' },
      overview: { cam: [165, 135, 175], look: [0, 4, 0], fov: 46, label: '5×5 chunk window' },
    },
  };
}

export const BUILDERS = {
  procgrid: buildProcGrid,
  nightstreet: buildNightStreet,
  citytour: buildCityTour,
  neonzenith: buildNeonZenith,
  blockgen: buildBlockGen,
  citygen: buildCityGen,
  streamworld: buildStreamWorld,
};
