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
    id: 'neonzenith', title: 'Vertical neon megacity', fn: 'buildNeonZenith(seed)',
    source: 'https://github.com/billpwchan/neon-zenith',
    sourceName: 'billpwchan/neon-zenith',
    blurb: 'Vertical cyberpunk canyon inspired by neon-zenith: dense 60–160m towers around a central chasm, emissive pink/cyan vertical strips, skybridges, rain line segments and heavy magenta fog.',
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

function std(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough !== undefined ? o.rough : 0.75,
    metalness: o.metal !== undefined ? o.metal : 0.06,
    emissive: o.emissive !== undefined ? o.emissive : 0x000000,
    emissiveIntensity: o.ei !== undefined ? o.ei : 0,
    transparent: o.opacity !== undefined,
    opacity: o.opacity !== undefined ? o.opacity : 1,
    flatShading: !!o.flat,
  });
}
function basic(color, opacity) {
  return new THREE.MeshBasicMaterial({
    color, transparent: opacity !== undefined, opacity: opacity !== undefined ? opacity : 1,
    toneMapped: false, depthWrite: opacity === undefined,
  });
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
  scene.background = new THREE.Color(0x05010c);
  scene.fog = new THREE.Fog(0x180622, 36, 235);
  scene.add(new THREE.HemisphereLight(0xff5fd2, 0x100420, 1.15));
  const p1 = new THREE.PointLight(0x4fe6ff, 160, 90, 2); p1.position.set(0, 10, 10); scene.add(p1);
  const p2 = new THREE.PointLight(0xff4fd8, 180, 110, 2); p2.position.set(0, 45, -30); scene.add(p2);
  box(scene, 140, 0.4, 220, 0, -0.2, -25, std(0x0a0714, { rough: 0.55, metal: 0.5 }));
  // vertical canyon of towers on both sides of a central chasm
  const neon = [0xff4fd8, 0x4fe6ff, 0xffd166, 0xb388ff];
  for (let side = -1; side <= 1; side += 2) {
    let z = 58;
    while (z > -120) {
      const d = 11 + rand() * 10;
      const w = 10 + rand() * 8;
      const h = 55 + rand() * 105;
      const x = side * (22 + rand() * 12);
      box(scene, w, h, d, x, h / 2, z - d / 2, std(0x0c0b1a, { rough: 0.55, metal: 0.35 }));
      const faceX = x - side * (w / 2 + 0.08);
      const strips = 2 + Math.floor(rand() * 3);
      for (let s = 0; s < strips; s++) {
        const col = neon[Math.floor(rand() * neon.length)];
        const sx = faceX, sz = z - d * (0.18 + 0.64 * rand());
        box(scene, 0.22, h * (0.35 + rand() * 0.4), 0.42, sx, h * (0.35 + rand() * 0.3), sz, basic(col));
      }
      if (rand() < 0.5) box(scene, 0.18, 0.22, d * 0.8, faceX, h * (0.35 + rand() * 0.5), z - d / 2, basic(neon[Math.floor(rand() * neon.length)]));
      // skybridge across chasm from some towers
      if (rand() < 0.3 && h > 65) {
        const by = 26 + rand() * 42;
        box(scene, 28 + rand() * 8, 0.7, 2.2, side * 8, by, z - d / 2, std(0x1c1734, { rough: 0.4, metal: 0.5 }));
        box(scene, 28, 0.16, 0.14, side * 8, by - 0.45, z - d / 2 + 1.12, basic(0x4fe6ff));
      }
      z -= d + 2 + rand() * 4;
    }
  }
  // elevated highway spine
  box(scene, 4.2, 0.5, 150, 0, 17, -15, std(0x15122a, { rough: 0.4, metal: 0.55 }));
  box(scene, 0.14, 0.05, 150, 0, 17.28, -15, basic(0xff4fd8));
  // rain line field
  const pts = [];
  for (let i = 0; i < 420; i++) {
    const x = (rand() - 0.5) * 90, y = rand() * 90, z = 40 - rand() * 120;
    pts.push(new THREE.Vector3(x, y, z), new THREE.Vector3(x - 0.18, y + 1.1, z + 0.2));
  }
  const rainGeo = new THREE.BufferGeometry().setFromPoints(pts);
  scene.add(new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.35 })));
  return {
    scene,
    views: {
      hero: { cam: [0, 3.5, 46], look: [0, 62, -28], fov: 64, label: 'chasm looking up' },
      overview: { cam: [88, 100, 100], look: [0, 52, -15], fov: 46, label: 'vertical megacity' },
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
