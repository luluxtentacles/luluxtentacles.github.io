import {trainMotion} from './train-motion.js?v=sv185';
import {officeDetail,roomFloor,detailCar} from './indoor-detail.js?v=sv185';
import {ammoCover} from './ammo-cover.js?v=sv186';
import {addRoofDistrict} from './roof-district.js?v=sv169';
import {fillDistrictSteps} from './city-blocks.js?v=sv176';
import {paintSign} from './signage.js?v=sv107';
import {addUrbanGround} from './urban-ground.js?v=sv107';
import {streetSightScreens} from './vcop-connectors.js?v=sv107';
import {facadeTexture} from './art-images.js?v=sv152';
import {createUrbanVehicle} from './vehicle-art.js?v=sv162';
import {finishEnvironmentSteps,separateCoplanarWalls,cargoCrate,ventilationUnit} from './scene-art.js?v=sv133';
// Virtua Cop stage builder. Builds either the outdoor arcade street or an
// indoor room-to-room run from the layout handed in by the procedural generator
// (vcop-gen.js). All cover props are placed from layout.covers; all camera
// scene data comes from layout.scenes. One scene per generated layout.
import * as THREE from 'three';
import { VCOP_LAYOUT, mulberry32 } from './config.js?v=sv176';
import { makeCityKit, addVesperCityBackdrop } from './city-kit.js?v=sv169';

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function buildTemporaryBarrier(band=null,length=2.2){
  return ammoCover(length);
}

const THEME_BY_LOC = {
  skyport:"docks",glassgarden:"avenue",archive:"tower",estate:"avenue",
  canal:"docks",foundry:"docks",datahub:"tower",terminal:"tower",
  avenue: 'avenue', rooftop: 'rooftop', tower: 'tower', docks: 'docks',
  bridge: 'bridge', skyline: 'bridge', bazaar: 'avenue', metro: 'tower',
};

const ROOM_PALETTES = {
 skyport:{bg:0x1b242f,fog:0x324250,wall:0x8b9aa3,floor:0x485766,trim:0x35434f,accent:0xffbc62,light:0xffe5cd,side:0x809da8},
 glassgarden:{bg:0x14221f,fog:0x2d4740,wall:0x78928a,floor:0x465b55,trim:0x344a40,accent:0x99e6a4,light:0xe0ffe6,side:0x719d83},
 archive:{bg:0x211d1a,fog:0x453d36,wall:0x9c8c79,floor:0x5f554a,trim:0x5b4739,accent:0xe9bb89,light:0xffe9ce,side:0x91796b},
 estate:{bg:0x231b22,fog:0x453640,wall:0x907e7a,floor:0x5b5051,trim:0x604c49,accent:0xe7a2c8,light:0xffe7d2,side:0xa9888f},
 canal:{bg:0x101a20,fog:0x20303a,wall:0x627275,floor:0x394b50,trim:0x39464a,accent:0x58d9ca,light:0xe5e9de,side:0x789694},
 foundry:{bg:0x1d1918,fog:0x332b29,wall:0x766b60,floor:0x413f3d,trim:0x53473a,accent:0xffbd65,light:0xffe1bc,side:0x9b8170},
 datahub:{bg:0x101722,fog:0x202c3e,wall:0x607482,floor:0x333e4b,trim:0x374a66,accent:0x8aafff,light:0xe7f4ff,side:0x687ca7},
 terminal:{bg:0x161d24,fog:0x26343e,wall:0x7d8588,floor:0x454e50,trim:0x405560,accent:0x68e6f5,light:0xf0f5e8,side:0x7a9ca7},

  clinic: {bg:0x1b262c,fog:0x2c3b40,wall:0x899b9a,floor:0x536969,trim:0x385d61,accent:0x72f7cb,light:0xd8f9f2,side:0x429e9b},
  foodhall: {bg:0x222122,fog:0x393134,wall:0x80675a,floor:0x403d3b,trim:0x5e3833,accent:0xffa75b,light:0xffe5c1,side:0x9c5343},
  theatre: {bg:0x131625,fog:0x222639,wall:0x453f57,floor:0x252530,trim:0x534a65,accent:0xe38dff,light:0xd8cfff,side:0x8b659a},
  suite: { bg: 0x0a0612, fog: 0x120a1c, wall: 0x2a1c38, floor: 0x180f22, trim: 0x52336a, accent: 0xff4fd8, light: 0xffd7b0, side: 0x7a4fb0 },
  office: { bg: 0x050b12, fog: 0x0a1520, wall: 0x162838, floor: 0x0e1a24, trim: 0x2f526c, accent: 0x4fe6ff, light: 0xd8f2ff, side: 0x2f7fa8 },
  mall: { bg: 0x0c0714, fog: 0x160d22, wall: 0x30253f, floor: 0x1e172c, trim: 0x63457f, accent: 0xffd166, light: 0xffe2b0, side: 0xb069d8 },
  arcade: { bg: 0x05091a, fog: 0x0b1228, wall: 0x101b33, floor: 0x0b1122, trim: 0x28488a, accent: 0x6bf0d0, light: 0xbfe9ff, side: 0x4fe6ff },
  club: { bg: 0x0d0510, fog: 0x170817, wall: 0x2b1226, floor: 0x1a0c18, trim: 0x5a2147, accent: 0xff6a5a, light: 0xff9ac4, side: 0x9a5bff },
  hotel: { bg: 0x0a0710, fog: 0x151020, wall: 0x2e2238, floor: 0x1c1524, trim: 0x6a4e5c, accent: 0xffc857, light: 0xffe4bd, side: 0xc275a8 },
  museum: { bg: 0x081014, fog: 0x0d1a20, wall: 0x23343c, floor: 0x152228, trim: 0x496a74, accent: 0x78e6d2, light: 0xe6f5ff, side: 0x528cba },
  parking: { bg: 0x10151d, fog: 0x17222d, wall: 0x46515c, floor: 0x252c35, trim: 0x293743, accent: 0xffc14d, light: 0xe0eef4, side: 0x7b9da5 },
  subway: { bg: 0x101822, fog: 0x192735, wall: 0x526675, floor: 0x28333d, trim: 0x20394b, accent: 0x45bde3, light: 0xebf2ea, side: 0xf8cf63 },
  vault: { bg: 0x080a0c, fog: 0x10161a, wall: 0x222a2c, floor: 0x141a1c, trim: 0x4b5a58, accent: 0xffcc66, light: 0xf3e6c4, side: 0x7aa88a },
};

const STREET_PALETTES = [
  [0xff4fd8, 0x4fe6ff, 0xffd166, 0xb388ff, 0xff6a5a, 0x6bf0d0],
  [0xff8a3c, 0xffd166, 0xff4fd8, 0x4fe6ff, 0x6bf0d0, 0xb388ff],
  [0x6bf0d0, 0x4fe6ff, 0xb388ff, 0xff4fd8, 0xffd166, 0xff6a5a],
];

function addBox(parent, w, h, d, x, y, z, mat, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  parent.add(m);
  return m;
}

export function buildVcopStage(scene, locId, layout = VCOP_LAYOUT) {
  const work = buildVcopStageSteps(scene, locId, layout);
  let step;
  do { step = work.next(); } while (!step.done);
  return step.value;
}
// Background builds use exactly the same deterministic construction, but yield
// between rooms, passage sections, scenery and individual cover props.
export function* buildVcopStageSteps(scene, locId, layout = VCOP_LAYOUT) {
  layout = layout || VCOP_LAYOUT;
  const worldScene = scene;
  const motion=layout.nsLine?(scene.userData.trainMotion=trainMotion()):null;
  const stageRoot = new THREE.Group();
  stageRoot.rotation.y = Number.isFinite(layout.yaw) ? layout.yaw : 0;
  scene.add(stageRoot);
  scene = stageRoot;
  const indoors = layout.kind === 'rooms';
  if (!indoors && !layout.train) addVesperCityBackdrop(scene);
  const seed = (((layout && layout.seed) || hashStr('vcop-' + locId)) ^ 0x51a6e5c3) >>> 0;
  const rand = mulberry32(seed);
  const theme = indoors ? (layout.theme || 'arcade') : (layout.theme || THEME_BY_LOC[locId] || 'avenue');
  const kit = makeCityKit(seed, indoors ? 'tower' : (THEME_BY_LOC[locId] || 'avenue'));
  const P = kit.P || {};
  const fallbackNeon = [0xff4fd8, 0x4fe6ff, 0xffd166, 0xb388ff, 0xff6a5a, 0x6bf0d0];
  const roomPal = ROOM_PALETTES[theme] || ROOM_PALETTES.arcade;
  // Enemy health bars are amber (#ffd166), so indoor prop accent bars avoid
  // yellow/amber hues entirely to keep them from reading as HP bars.
  const amberish = (c) => {
    const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    if (g < 105) return false;
    return r > b + 55 && g > b + 30 && r >= g - 25;
  };
  const indoorNeon = [roomPal.accent, roomPal.side, roomPal.light, 0xff4fd8, 0x4fe6ff, 0xffd166].filter((c) => !amberish(c));
  const neon = indoors
    ? (indoorNeon.length ? indoorNeon : [0xff4fd8, 0x4fe6ff, 0xb388ff, 0x6bf0d0])
    : (P.neon && P.neon.length ? P.neon : fallbackNeon);
  const streetNeon = STREET_PALETTES[Math.abs(seed) % STREET_PALETTES.length].concat(neon.slice(0, 2));
  const officeTrim=[0x879fa4,0xc8b995,0xa2b8b5,0xdad0be];
  const pick = () => layout.sgFlight?officeTrim[Math.floor(rand()*4)]:(indoors ? neon : streetNeon)[Math.floor(rand() * (indoors ? neon : streetNeon).length)];
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  const out = { decor: [], updaters: [] };
  const parkedCars=[];
  // Local y-offset-aware box helper: per-room loops set yOff so one room builder
  // can be stacked at any floor level; covers/transitions reset yOff to 0.
  let yOff = 0;
  const addBox = (parent, w, h, d, x, y, z, mat, ry) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + yOff, z);
    if (ry) m.rotation.y = ry;
    parent.add(m);
    return m;
  };
  const signWords = ['ARCADE', 'HOTEL', 'RAMEN', '24H', 'PAWN', 'CLUB', 'NEON', 'TAXI', 'NIGHT', 'VESPER'];
  const signAt = (word, x, y, z, w, h, col, ry, parent = scene) => {
    const tex = kit.tex(384, 96, (g, cw, ch) => {
      paintSign(g,cw,ch,word,hex(col));
    });
    const mat = tex
      ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, side: THREE.DoubleSide, polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2 })
      : new THREE.MeshBasicMaterial({ color: col, toneMapped: false, side: THREE.DoubleSide });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    sign.position.set(x, y + yOff, z);
    if (ry) sign.rotation.y = ry;
    parent.add(sign);
    return sign;
  };

  // shared materials
  const asphalt = new THREE.MeshStandardMaterial({ color: 0x0b0f1c, roughness: 0.38, metalness: 0.5 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x242b3b, roughness: 0.82, metalness: 0.12 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x3b4457, roughness: 0.75, metalness: 0.15 });
  const laneMat = new THREE.MeshStandardMaterial({ color: 0x8d8158, roughness: 0.6, metalness: 0.1, emissive: 0x5c4a1e, emissiveIntensity: 0.55 });
  const whitePaint = new THREE.MeshStandardMaterial({ color: 0xa8adb8, roughness: 0.7, metalness: 0.08 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.16, metalness: 0.7, emissive: 0x16283f, emissiveIntensity: 0.45 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: 0.85, metalness: 0.1 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0x6b7685, roughness: 0.35, metalness: 0.8 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x4d5767, roughness: 0.82, metalness: 0.12 });
  const concreteTop = new THREE.MeshStandardMaterial({ color: 0x69758a, roughness: 0.7, metalness: 0.12 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.58, metalness: 0.55 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3324, roughness: 0.66, metalness: 0.08 });
  const fabricMat = new THREE.MeshStandardMaterial({ color: 0x3d2a52, roughness: 0.9, metalness: 0.02 });

  const zNear = layout.zNear || 42, zFar = layout.zFar || -36;
  const roadHalf = layout.roadHalf || 5.2, edge = layout.sidewalkEdge || 10.2;
  const len = zNear - zFar, zMid = (zNear + zFar) * 0.5;
  const floorYs = Array.isArray(layout.floors) && layout.floors.length === 3 ? layout.floors.map(Number) : [0, 0, 0];
  const maxFy = Math.max(0, ...floorYs);
  const transitions = Array.isArray(layout.transitions) ? layout.transitions : [];
  const floorBands = Array.isArray(layout.floorBands) ? layout.floorBands : null;

  // Build one connecting passage/flight between two area floors: steps or a flat
  // corridor, side walls/handrails, floor-specific portal framing and neon label.
  function buildTransition(tr, i, opt = {}) {
    const z0 = tr.z0, z1 = tr.z1, y0 = tr.y0 || 0, y1 = tr.y1 || 0;
    const hw = tr.halfW || 2.2, xC = tr.x || 0;
    const slope = Math.abs(y1 - y0) > 0.2;
    const steps = tr.steps || 12, zLen = Math.abs(z0 - z1), kind = tr.kind || 'corridor';
    const indoorStyle = !!opt.indoor;
    yOff = 0;
    const treadMat = indoorStyle ? (opt.floorMats && opt.floorMats[i % opt.floorMats.length]) : sidewalkMat;
    if (slope) {
      for (let k = 0; k < steps; k++) {
        const t0 = k / steps, t1 = (k + 1) / steps;
        const zc = z0 + (z1 - z0) * (t0 + t1) * 0.5;
        const depth = zLen / steps + 0.025;
        const top = y0 + (y1 - y0) * t1;
        addBox(scene, hw * 2, 0.2, depth, xC, top - 0.1, zc, treadMat);
        if (k % 3 === 0 || k === steps - 1) addBox(scene, hw * 2 - 0.24, 0.035, 0.08, xC, top + 0.015, zc - (z1 - z0) / steps * 0.36, opt.stepGlow || concreteTop);
      }
    } else {
      const zc = (z0 + z1) * 0.5;
      addBox(scene, hw * 2, 0.18, zLen + 0.3, xC, y0 - 0.09, zc, treadMat);
      addBox(scene, hw * 2 - 0.25, 0.03, 0.12, xC, y0 + 0.015, zc, opt.trimMat || concreteTop);
    }
    for (const sx of [-1, 1]) {
      const x = xC + sx * hw;
      if (indoorStyle) {
        const lo = Math.min(y0, y1), span = Math.abs(y1 - y0);
        const wallH = (opt.H || 4.4) + span + 0.4;
        const wm = opt.wallMats ? opt.wallMats[i % opt.wallMats.length] : concreteMat;
        addBox(scene, 0.24, wallH, zLen + 0.5, x + sx * 0.12, lo + wallH / 2 - 0.1, (z0 + z1) / 2, wm);
        for (let k = 0; k <= 4; k++) {
          const tt = k / 4, zz = z0 + (z1 - z0) * tt, yy = y0 + (y1 - y0) * tt + 0.92;
          addBox(scene, 0.09, 0.09, 0.6, x - sx * 0.1, yy, zz, opt.trimMat || chromeMat);
        }
        for (let k = 0; k < 3; k++) {
          const tt = (k + 0.5) / 3, zz = z0 + (z1 - z0) * tt, yy = y0 + (y1 - y0) * tt + 1.85;
          addBox(scene, 0.05, 0.07, 0.9, x - sx * 0.15, yy, zz, opt.glowMat || opt.trimMat || chromeMat);
        }
      } else {
        const glowMat = opt.glowMat || new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false });
        for (let k = 0; k <= 4; k++) {
          const tt = k / 4, zz = z0 + (z1 - z0) * tt, yy = y0 + (y1 - y0) * tt;
          addBox(scene, 0.08, 1.0, 0.08, x, yy + 0.5, zz, chromeMat);
        }
        for (let k = 0; k < 4; k++) {
          const a = k / 4, b = (k + 1) / 4;
          const zz = z0 + (z1 - z0) * (a + b) * 0.5;
          const yy = y0 + (y1 - y0) * (a + b) * 0.5 + 0.98;
          const dz = (z1 - z0) / 4, dy = (y1 - y0) / 4;
          const seg = addBox(scene, 0.07, 0.07, Math.hypot(dz, dy) + 0.03, x, yy, zz, glowMat);
          seg.rotation.x = -Math.atan2(dy, dz);
        }
      }
    }
    if (indoorStyle) {
      const rh = opt.rh || 7.4, H = opt.H || 4.4, doorH = opt.doorH || 3.1;
      const wm = opt.wallMats ? opt.wallMats[i % opt.wallMats.length] : concreteMat;
      for (const [zz, fy] of [[z0, y0], [z1, y1]]) {
        for (const sx of [-1, 1]) {
          const wingW = Math.max(0.2, rh - hw);
          const wingH = H + Math.abs(y1 - y0) + 0.4;
          addBox(scene, wingW, wingH, 0.36, sx * (hw + wingW * 0.5), Math.min(y0, y1) + wingH / 2, zz, wm);
        }
        addBox(scene, hw * 2, Math.max(0.2, H - doorH), 0.36, 0, fy + doorH + (H - doorH) * 0.5, zz, wm);
        for (const sx of [-1, 1]) {
          addBox(scene, 0.16, doorH, 0.5, sx * (hw + 0.05), fy + doorH * 0.5, zz, opt.trimMat || chromeMat);
          addBox(scene, 0.06, doorH - 0.3, 0.54, sx * (hw - 0.05), fy + doorH * 0.5, zz, opt.glowMat || opt.trimMat || chromeMat);
        }
      }
      addBox(scene, rh * 2 + 0.2, 0.2, zLen + 0.3, 0, Math.max(y0, y1) + H + 0.05, (z0 + z1) * 0.5, opt.ceilMat || darkMetal);
    } else if (kind === 'pedestrian-bridge') {
      const hiY = Math.max(y0, y1), zc = (z0 + z1) * 0.5;
      for (const sx of [-1, 1]) addBox(scene, 0.14, 2.6, 0.14, xC + sx * (hw + 0.15), hiY + 1.3, zc, chromeMat);
      addBox(scene, hw * 2 + 0.8, 0.16, 0.2, xC, hiY + 2.65, zc, chromeMat);
      addBox(scene, hw * 2 + 0.3, 0.32, 0.08, xC, hiY + 2.35, Math.min(z0, z1), new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
    } else if (kind === 'side-street') {
      const m1 = new THREE.MeshStandardMaterial({ color: 0x1a1730, roughness: 0.85, metalness: 0.1 });
      const zc = (z0 + z1) * 0.5;
      const wallLen = Math.max(0.8, zLen - 0.35);
      for (const sx of [-1, 1]) {
        addBox(scene, 0.5, 5.2 + Math.abs(y1 - y0), wallLen, xC + sx * (hw + 0.3), Math.min(y0, y1) + 2.6, zc, m1);
        addBox(scene, 0.07, 1.8, wallLen * 0.72, xC + sx * (hw + 0.03), Math.min(y0, y1) + 1.9, zc, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
      }
      addBox(scene, hw * 2 + 1.2, 0.34, 0.5, xC, Math.max(y0, y1) + 5.3, zc, m1);
    } else if (kind === 'enter-building') {
      const lo = Math.min(y0, y1), hi = Math.max(y0, y1), zc = (z0 + z1) * 0.5;
      const wallLen = Math.max(0.8, zLen - 0.35);
      for (const sx of [-1, 1]) {
        addBox(scene, 0.5, 5.5, wallLen, xC + sx * (hw + 0.25), lo + 2.75, zc, concreteMat);
        addBox(scene, 0.08, 1.9, wallLen * 0.72, xC + sx * (hw - 0.04), lo + 1.9, zc, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
      }
      addBox(scene, hw * 2 + 1.2, 0.55, wallLen, xC, hi + 3.0, zc, darkMetal);
      addBox(scene, hw * 2 + 0.7, 0.3, wallLen, xC, hi + 3.35, zc, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
      addBox(scene, hw * 2, 0.2, wallLen, xC, hi + 4.3, zc, darkMetal);
      addBox(scene, hw * 2, 0.2, 0.32, xC, hi + 2.6, z0, chromeMat);
      addBox(scene, hw * 2, 0.2, 0.32, xC, hi + 2.6, z1, chromeMat);
    } else if (kind === 'alley' || kind === 'ramp') {
      for (const sx of [-1, 1]) addBox(scene, 0.18, 0.9, zLen, xC + sx * (hw + 0.1), y0 + 0.45, (z0 + z1) * 0.5, concreteMat);
    }
    const labelY = Math.max(y0, y1) + (indoorStyle ? (opt.doorH || 3.1) + 0.34 : 3.0);
    const lbl = (tr.label || '').slice(0, 13);
    if (lbl) signAt(lbl, 0, labelY, z1 - 0.12, Math.min(4.6, hw * 2 + 0.8), 0.62, pick(), 0);
    yOff = 0;
  }

  if (layout.chain) {
    // ---------- oriented block chain (rooms or street chunks) ----------
    if (indoors) {
      scene.background = new THREE.Color(roomPal.bg);
      scene.fog = new THREE.Fog(roomPal.fog, 24, 96);
      scene.add(new THREE.HemisphereLight(roomPal.light, roomPal.bg, 0.62));
      if(layout.rooftop)scene.add(new THREE.HemisphereLight(0xfff8ef,0xa3a6ad,1.1));
      if(layout.train){
        scene.add(new THREE.HemisphereLight(0xe1f4ff,0x96878a,1.85));
        const key=new THREE.DirectionalLight(0xffedce,2.15);
        key.position.set(-3,5,6);scene.add(key);
      }
    } else {
      scene.background = new THREE.Color(P.sky != null ? P.sky : 0x070314);
      scene.fog = new THREE.Fog(0x140a28, 46, 240);
      scene.add(new THREE.HemisphereLight(0x9a6bff, 0x1a0a2e, 1.15));
      const sun = new THREE.DirectionalLight(0xffd0b0, 1.9);
      sun.position.set(-18, 48, 44); scene.add(sun);
      const cool = new THREE.DirectionalLight(0x7fb8ff, 0.65);
      cool.position.set(22, 26, 8); scene.add(cool);
    }
    const chunks = Array.isArray(layout.rooms) ? layout.rooms : [];
    yield;
    if(!indoors&&!layout.sgFlight)addUrbanGround(scene,{y:-.28,extent:680,detailExtent:400,spacing:30});
    if(layout.rooftop){
      scene.background=new THREE.Color(layout.roofTheme==='harbour'?0x182b3f:0x182033);
      scene.fog=new THREE.Fog(0x182638,75,250);
      scene.add(new THREE.HemisphereLight(0xc3e6ff,0x424254,1.35));
      const moon=new THREE.DirectionalLight(0xd9e7ff,1.6);moon.position.set(15,36,20);scene.add(moon);
      const b=layout.bounds;
      if(!layout.sgFlight){
      addUrbanGround(scene,{y:-3,extent:880,detailExtent:520,spacing:28});
      addRoofDistrict(scene,-3,(b.xMin+b.xMax)/2,b.zMin-12);
      }
      yield;
    }
    const defaultRh = layout.roomHalf || 7.4, H = layout.sgFlight?3.65:layout.roomHeight || 4.4;
    const doorH = layout.doorH || 3.1, doorHalf = layout.doorHalf || 2.3;
    const trimMat = new THREE.MeshStandardMaterial({ color: roomPal.trim, roughness: 0.42, metalness: 0.45 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: indoors ? 0x0e0b16 : 0x1b2230, roughness: 0.9, metalness: 0.04 });
    const doorGlow = new THREE.MeshBasicMaterial({ color: roomPal.accent, toneMapped: false });
    const doorSide = new THREE.MeshBasicMaterial({ color: roomPal.side, toneMapped: false });
    const roomWallMats = chunks.map((_, i) => new THREE.MeshStandardMaterial({
      color: new THREE.Color((ROOM_PALETTES[chunks[i].theme] || roomPal).wall).lerp(new THREE.Color(roomPal.trim), 0.12 + (i % 2) * 0.12).getHex(),
      roughness: 0.86, metalness: 0.08,
    }));
    const roomFloorColor = new THREE.Color(roomPal.floor).lerp(new THREE.Color(roomPal.trim), 0.16).getHex();
    const roomFloorMats = chunks.map(() => {
      const material = new THREE.MeshStandardMaterial({color:roomFloorColor, roughness:0.78, metalness:0.10});
      material.userData.silentVesperRoomFloor = true;
      return material;
    });
    const glowPick = (c) => new THREE.MeshBasicMaterial({ color: c != null ? c : pick(), toneMapped: false });

    for (const [idx, rm] of chunks.entries()) {
      yield;
      const g = new THREE.Group();
      g.position.set(rm.center.x, 0, rm.center.z);
      g.rotation.y = rm.yaw || 0;
      scene.add(g);
      const fy = Number.isFinite(floorYs[idx]) ? floorYs[idx] : (rm.floorY || 0);
      const hd = rm.halfD || 9;
      const enclosed = rm.enclosed ?? indoors, rh = enclosed ? rm.walkHalfW || defaultRh : defaultRh;
      const localTheme = rm.theme || theme;
      const palette = ROOM_PALETTES[localTheme] || roomPal;
      // Frame active service lanes with a projecting canopy, recessed ribs
      // and floor markings. Leave the complete three metre opening clear.
      if(rm.portal&&!layout.train){
        const side=rm.portal.side,x=side*(enclosed?rh:edge);
        const signal=glowPick([0x51ede7,0xffad50,0xff6478][idx%3]);
        const steel=new THREE.MeshStandardMaterial({color:0x253346,metalness:.55,roughness:.45});
        addBox(g,1.35,.16,3.72,x,fy+2.97,0,steel);
        addBox(g,.08,.095,3.48,x-side*.67,fy+2.92,0,signal);
        for(const sign of [-1,1]){
          addBox(g,.28,2.92,.18,x,fy+1.46,sign*1.63,steel);
          for(let j=0;j<3;j++)addBox(g,.07,.21,.12,x-side*.15,fy+1.8+j*.31,sign*1.63,signal);
          for(let j=0;j<5;j++)addBox(g,.31,.014,.08,x-side*(.35+j*.49),fy+.017,sign*1.31,signal);
        }
      }
      yOff = 0;
      if(layout.rooftop&&!layout.sgFlight){
        // Structural foundation reaches street level, with paneled exterior
        // instead of floating platforms. The three connected wings share a
        // skyline and are physically linked by the generated descending stairs.
        const base=-3.0,depth=rm.halfD*2,width=(rm.walkHalfW||defaultRh)*2;
        const shell=kit.facade(kit.pickFacade(.55),Math.max(width,depth),fy-base);
        addBox(g,width,fy-base-.20,depth,0,(fy+base)/2-.10,0,shell);
        for(let by=base+3;by<fy-1;by+=3.2){
          for(const sign of [-1,1]){
            addBox(g,width+.12,.14,.16,0,by,sign*(hd+.07),trimMat);
            addBox(g,.16,.14,depth+.12,sign*(width/2+.07),by,0,trimMat);
          }
        }
      }
      if(layout.train){
        if(layout.nsLine){g.userData.nsCar=idx;detailCar(g,rm)}
        const windowMat=glassMat.clone();windowMat.transparent=true;windowMat.opacity=.29;windowMat.depthWrite=false;
        // SMRT North-South Line carriage: off-white shell, blue bench seats,
        // red NSL line accent and white strip lighting.
        const shell=new THREE.MeshStandardMaterial({color:layout.nsLine?0xe3eaed:0xa6b3b5,metalness:.24,roughness:.5});
        const fabric=new THREE.MeshStandardMaterial({color:layout.nsLine?0x1f4f96:[0x296777,0x783e4a,0x354f78][idx],roughness:.91});
        const warm=glowPick(layout.nsLine?0xf4f8ff:0xffebbc),signal=glowPick(layout.nsLine?0xd8202f:[0x63e2dc,0xffb55c,0x86bdff][idx]);
        const dark=new THREE.MeshStandardMaterial({color:0x152535,roughness:.32,metalness:.54});
        addBox(g,5.76,.18,21,0,-.09,0,layout.nsLine?roomFloor(5.76,21,true):roomFloorMats[idx]);
        addBox(g,5.76,.18,21,0,2.99,0,shell);
        for(const s of [-1,1]){
          for(const end of [-1,1]){
            addBox(g,1.69,2.9,.18,s*1.985,1.45,end*10.42,shell);
            addBox(g,.09,2.4,.19,s*1.13,1.2,end*10.42,signal);
          }
          addBox(g,.12,.05,20.9,s*.82,2.84,0,warm);
          if(!layout.nsLine)addBox(g,.046,.012,20.9,s*.65,.009,0,signal);
          addBox(g,.058,.06,20.4,s*1.48,2.28,0,chromeMat);
          if(s===rm.portal.side){
            if(motion){
              const z=rm.portal.threshold.z-rm.center.z;
              for(const side of [-1,1]){
                const leaf=new THREE.Group();leaf.name='MRT sliding door';g.add(leaf);
                leaf.position.x=s*2.81;
                addBox(leaf,.104,2.38,.998,0,1.19,0,shell);
                addBox(leaf,.04,1.21,.74,-s*.062,1.58,0,dark);
                addBox(leaf,.03,1.13,.67,-s*.091,1.58,0,windowMat);
                addBox(leaf,.05,.115,.99,-s*.06,.81,0,signal);
                addBox(leaf,.055,2.4,.038,-s*.065,1.2,-side*.48,dark);
                motion.doors.push({leaf,side,car:idx,z});
              }
              addBox(g,.2,.52,2,s*2.78,2.64,z,shell);
              addBox(g,.1,.055,1.96,s*2.65,2.39,z,signal);
            }
            // Cut the platform doorway through the outer carriage shell.
            const doorZ=rm.portal.threshold.z-rm.center.z,doorHalf=(rm.portal.width||2)*.5;
            const rearLen=Math.max(0,doorZ-doorHalf+10.5),frontLen=Math.max(0,10.5-doorZ-doorHalf);
            if(rearLen>.05)addBox(g,.16,2.95,rearLen,s*4.3,1.47,-10.5+rearLen/2,dark).userData.trainTunnel=true;
            if(frontLen>.05)addBox(g,.16,2.95,frontLen,s*4.3,1.47,doorZ+doorHalf+frontLen/2,dark).userData.trainTunnel=true;
            addBox(g,.16,.28,doorHalf*2,s*4.3,2.81,doorZ,dark).userData.trainTunnel=true;
          }else addBox(g,.16,2.95,21,s*4.3,1.47,0,dark).userData.trainTunnel=true;
          // Window apertures expose moving tunnel lights beyond the glass.
          for(const sign of [-1,1]){
            const doorZ=s===rm.portal.side?rm.portal.threshold.z-rm.center.z:0;
            const span=9.5-sign*doorZ,z=doorZ+sign*(1+span/2);
            const panes=Math.max(1,Math.round(span/2.375)),pitch=span/panes;
            addBox(g,.19,1.04,span,s*2.78,.52,z,shell);
            addBox(g,.19,.68,span,s*2.78,2.56,z,shell);
            addBox(g,.06,.1,span,s*2.65,2.35,z,signal);
            for(let j=0;j<=panes;j++){
              const p=doorZ+sign*(1+j*pitch);
              addBox(g,.19,1.19,.23,s*2.78,1.63,p,shell);
              if(j===panes||pitch<.5)continue;
              addBox(g,.035,1.16,pitch-.2,s*2.74,1.63,p+sign*pitch/2,windowMat);
              if(layout.nsLine)continue;
              addBox(g,.058,2.78,.058,s*2.37,1.39,p,chromeMat);
              const loop=new THREE.Mesh(new THREE.TorusGeometry(.088,.016,6,14),signal);
              loop.position.set(s*1.48,2.10,p);g.add(loop);
              addBox(g,.04,.11,.045,s*1.48,2.22,p,dark);
            }
          }
          if(s!==rm.portal.side)addBox(g,.19,2.9,2,s*2.78,1.45,0,shell);
          else{
            addBox(g,1.59,.15,2,s*3.49,-.075,rm.portal.threshold.z-rm.center.z,chromeMat);
            for(const sign of [-1,1])addBox(g,1.59,2.9,.08,s*3.49,1.45,rm.portal.threshold.z-rm.center.z+sign,dark);
          }
          for(let k=0;k<4;k++){
            const lamp=addBox(g,.04,.33,1.95,s*4.11,1.8,0,warm);
            lamp.userData.trainTunnel=true;
            if(motion){motion.lamps.push({lamp,offset:k*5.3+idx*2});continue}
            out.updaters.push((dt,t)=>{lamp.position.z=((k*5.3+t*13+idx*2)%21)-10.5;});
          }
        }
        for(const end of [-1,1])addBox(g,2.28,.56,.18,0,2.63,end*10.42,dark);
        signAt(layout.nsLine?['NS21 NEWTON','NEXT • ORCHARD','NS22 ORCHARD'][idx]:['NIGHT LINE','WESTBOUND','CENTRAL'][idx],0,2.62,-10.29,2.1,.37,0xa1edff,0,g);
        // Longitudinal bench bays between four door pairs. The aisle retains
        // the original game's clearance for animation and reinforcement paths.
        if(layout.nsLine)for(const s of [-1,1]){
          for(const z of [-7.8,-2.6,2.6,7.8]){

            if(s===rm.portal.side&&Math.abs(z-(rm.portal.threshold.z-rm.center.z))<2)continue;
            for(const k of [-1,1]){
              addBox(g,.09,2.27,.94,s*2.61,1.135,z+k*.48,shell);
              addBox(g,.05,1.05,.71,s*2.55,1.58,z+k*.48,dark);
              addBox(g,.035,.91,.6,s*2.51,1.58,z+k*.48,windowMat);
            }

          }
          for(const z of [-5.2,0,5.2]){
            if(s===rm.portal.side&&Math.abs(z-(rm.portal.threshold.z-rm.center.z))<2.55)continue;
            addBox(g,.39,.27,3,s*2.47,.25,z,chromeMat);
            // Moulded seats and tubular stanchions are instanced in the NSL finish pass.
          }
        }
        const caseMat=layout.nsLine?new THREE.MeshStandardMaterial({color:0xedaa30}):null;
        function equipment(make){
          make(1.43,.89,.55,0,.46,0,dark);
          for(const y of [.08,.82,.94])make(1.47,.055,.59,0,y,0,chromeMat);
          for(const x of [-.57,.57])make(.085,.84,.58,x,.46,0,caseMat);
          for(const s of [-1,1])make(.39,.09,.04,0,.59,s*.28,chromeMat);
        }
        for(const c of layout.covers.filter(c=>c.scene===idx)){
          const z=c.z-rm.center.z;
          if(layout.nsLine){
            const b=ammoCover(1.84);
            if(c.shared){
              worldScene.userData.sharedCounters??=[];
              worldScene.userData.sharedCounters[idx]=b;
              b.userData.sharedCounter=true;
            }
            b.position.set(c.x,0,z);
            g.add(b);continue;
          }
          addBox(g,1.74,.86,.18,c.x,.47,z,fabric);
          addBox(g,1.77,.08,.21,c.x,.94,z,chromeMat);
          for(const dx of [-.43,.43]){
            addBox(g,.82,.15,.54,c.x+dx,.44,z+.32,fabric);
            addBox(g,.13,.39,.36,c.x+dx,.20,z+.29,dark);
          }
        }
        // Left/right seat rows flanking the player's stop, built from the
        // same carriage seats so the player uses real seats as cover.
        if(layout.scenes?.[idx]?.cam){
          const pSc=layout.scenes[idx],yw=rm.yaw||0,cy=Math.cos(yw),sy=Math.sin(yw);
          const dxp=pSc.cam.x-rm.center.x,dzp=pSc.cam.z-rm.center.z;
          const lx=dxp*cy-dzp*sy,lz=dxp*sy+dzp*cy;
          const fx0=pSc.look.x-pSc.cam.x,fz0=pSc.look.z-pSc.cam.z;
          let lfx=fx0*cy-fz0*sy,lfz=fx0*sy+fz0*cy;const fl=Math.hypot(lfx,lfz)||1;lfx/=fl;lfz/=fl;
          const rgt=lfx*lx+lfz*lz;
          const seatRowAt=(sd,mx,mz,rot)=>{
            const row=new THREE.Group();row.name='train-seat-row';
            const rb=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);row.add(o);return o;};
            if(layout.nsLine){row.name="temporary-barrier-row";row.add(ammoCover(1.84))}else{
            rb(1.74,.86,.18,0,.47,0,fabric);rb(1.77,.08,.21,0,.94,0,chromeMat);
            for(const dxx of [-.43,.43]){rb(.82,.15,.54,dxx,.44,.32,fabric);rb(.13,.39,.36,dxx,.20,.29,dark);}
            }
            row.position.set(mx,0,mz);row.rotation.y=rot;
            row.userData.seatRow={side:sd,scene:idx};
            g.add(row);
            const bucket=worldScene.userData.seatRows||(worldScene.userData.seatRows=[]);
            bucket[idx]=Object.assign(bucket[idx]||{}, {[sd]:row});
          };
          const rot=Math.atan2(-lfx,-lfz),rx=-lfz,rz=lfx;
          for(const sd of [-1,1])seatRowAt(sd,(idx?lx:0)+lfx*1.35+rx*sd*1.72,lz+lfz*1.35+rz*sd*1.72,rot);
        }
        if(idx===2){
          // Sealed front cab bulkhead and windscreen: this is not a passage.
          addBox(g,5.76,1.0,.22,0,.50,-10.42,shell);
          addBox(g,1.48,1.28,.22,-2.14,1.64,-10.42,shell);
          addBox(g,1.48,1.28,.22,2.14,1.64,-10.42,shell);
          addBox(g,5.76,.62,.22,0,2.81,-10.42,shell);
          addBox(g,2.8,1.22,.07,0,1.64,-10.30,windowMat);
          addBox(g,2.9,.07,.08,0,2.29,-10.28,signal);
          worldScene.userData.exitLeaves=[];
        }
        continue;
      }
      if(layout.rooftop&&idx===(layout.roofIndex??0)){
        const rw=rm.walkHalfW||defaultRh;
        const roofMat=new THREE.MeshStandardMaterial({color:0x53626c,roughness:.83,metalness:.15});
        addBox(g,rw*2,.20,hd*2,0,fy-.10,0,roofMat);
        // Rear landing pad, illuminated safety markings, perimeter parapets,
        // service access portal through to the genuine downstairs connector.
        const padZ=layout.roofExtraction?-hd+3.2:hd-4.3,paint=new THREE.MeshStandardMaterial({color:0xe7d3a6,roughness:.75});
        for(const x of [-3.15,3.15])addBox(g,.16,.018,6.3,x,fy+.012,padZ,paint);
        for(const z of [padZ-3.15,padZ+3.15])addBox(g,6.3,.018,.16,0,fy+.012,z,paint);
        for(const x of [-.8,.8])addBox(g,.24,.021,2.25,x,fy+.016,padZ,paint);
        addBox(g,1.65,.021,.24,0,fy+.016,padZ,paint);
        for(const sx of [-1,1]){
          addBox(g,.25,.86,hd*2,sx*rw,fy+.43,0,concreteMat);
          addBox(g,.33,.07,hd*2,sx*rw,fy+.89,0,chromeMat);
          for(const z of [-hd+1.5,0,hd-1.5])addBox(g,.20,.12,.23,sx*(rw-.17),fy+.94,z,glowPick(0xffa85d));
          addBox(g,rw-2.25,.86,.25,sx*(rw+2.25)/2,fy+.43,-hd,concreteMat);
        }
        if(layout.roofExtraction){
          for(const sx of [-1,1])addBox(g,rw-2.25,.75,.25,sx*(rw+2.25)/2,fy+.375,hd,concreteMat);
          addBox(g,4.6,.2,.45,0,fy+2.8,hd,trimMat);
        }else addBox(g,rw*2,.75,.25,0,fy+.375,hd,concreteMat);
        if(!layout.roofExtraction){
        // Roof-access vestibule has an opaque roof and side walls. Reinforcements
        // begin under its roof then walk out through the front doorway.
        for(const sx of [-1,1]){addBox(g,.22,2.9,3.6,sx*2.37,fy+1.45,-hd+1.8,concreteMat);addBox(g,1.34,2.9,.24,sx*1.72,fy+1.45,-hd+3.6,concreteMat);}
        addBox(g,4.96,.22,3.86,0,fy+3,-hd+1.8,concreteMat);
        addBox(g,2.2,.49,.24,0,fy+2.68,-hd+3.6,trimMat);
        for(const sx of [-1,1])addBox(g,.12,2.40,.30,sx*1.06,fy+1.20,-hd+3.6,trimMat);
        if(layout.sgFlight){
          const front=-hd+3.6;
          // Unify the stair hood with the door surround.
          for(const side of [-1,1]){
            for(let j=0;j<7;j++)addBox(g,.91,.045,.065,side*1.72,fy+1.53+j*.085,front+.15,trimMat);
            addBox(g,.065,2.89,.07,side*2.32,fy+1.445,front+.155,trimMat);
          }
          addBox(g,4.94,.12,.38,0,fy+2.92,front+.24,trimMat);
          addBox(g,1.68,.04,.16,0,fy+2.41,front+.13,glowPick(0xfff1ca));
          signAt('ROOF   /   333',0,fy+2.67,front+.17,2,.32,0xffe2a2,0,g);
          for(const side of [-1,1]){
            // Protect the door returns while keeping the two-metre opening clear.
            const x=side*1.77;
            addBox(g,1.32,.78,.51,x,fy+.39,front+.39,concreteMat);
            addBox(g,1.35,.09,.53,x,fy+.81,front+.39,trimMat);
            for(let i=-2;i<=2;i++)addBox(g,.13,.16,.03,x+i*.24,fy+.59,front+.66,paint);
            addBox(g,.44,.10,.16,x,fy+2.32,front+.17,glowPick(0xffc277));
            addBox(g,.09,2.38,.07,side*1.13,fy+1.19,front+.17,paint);
          }
        }
        // The real open stair entrance is framed but never walled off.
        for(const sx of [-1,1])addBox(g,.20,2.7,.45,sx*2.27,fy+1.35,-hd,trimMat);
        addBox(g,4.75,.23,.45,0,fy+2.72,-hd,trimMat);
        signAt('STAIR ACCESS',0,fy+2.63,-hd+.25,3.2,.36,0xc1e9ff,0,g);
        }
        for(const sx of [-1,1]){
          const hv=ventilationUnit(1.15,.55,.5);hv.position.set(sx*(rw-1.05),fy+.01,-hd+1.6);g.add(hv);
        }
      }else if (enclosed) {
        if(layout.sgFlight){
          for(const side of [-1,1]){
            for(let j=-3;j<=3;j++){
              const z=j*2.46;
              if(rm.portal?.side===side&&j===0)continue;
              addBox(g,.09,H-.12,.047,side*(rh-.29),fy+H/2,z,trimMat);
              addBox(g,.064,.14,2.42,side*(rh-.29),fy+.07,z,trimMat);
            }
            for(let i=-2;i<=2;i++){
              addBox(g,.67,.09,1.84,side*2.7,fy+H-.055,i*3.5,trimMat);
              addBox(g,.57,.028,1.72,side*2.7,fy+H-.11,i*3.5,glowPick(0xfff9e7));
            }
          }
        }
        const wm = roomWallMats[idx % roomWallMats.length], fm = roomFloorMats[idx % roomFloorMats.length];
        const fittedOffice=['vault','office','datahub','archive'].includes(localTheme);
        if(fittedOffice){
          wm.color.set(0xc2c0b6);
          if(layout.sgFlight){
            const cladding=new THREE.TextureLoader().load(new URL('../orchard/finishes/wall.webp',import.meta.url).href);
            cladding.wrapS=cladding.wrapT=THREE.RepeatWrapping;cladding.colorSpace=THREE.SRGBColorSpace;
            cladding.repeat.set(2,1);cladding.anisotropy=8;wm.map=wm.bumpMap=cladding;wm.bumpScale=.002;
          }
          officeDetail(g,rm,H);
        }
        addBox(g, rh * 2, 0.16, hd * 2, 0, fy - 0.08, 0, fittedOffice?roomFloor(rh*2,hd*2,false):fm);
        addBox(g, rh * 2 + 0.4, 0.22, hd * 2, 0, fy + H + 0.11, 0, ceilMat);
        for (const side of [-1,1]) {
          const special = localTheme === 'parking' || localTheme === 'subway';
          const opening=rm.portal?.side===side;
          const subwayCut=localTheme==='subway'&&side===1&&!opening;
          const recess=opening?0:subwayCut?8.05:localTheme==='parking'?2.95:0;
          const gap = 1.5, wallX = side*(rh-0.12+recess);
          if(recess){
            const bx=side*(rh+recess/2-.05), track=localTheme==='subway';
            addBox(g,recess+.15,.20,hd*2,bx,fy-(track?.67:.10),0,fm);
            addBox(g,recess+.2,.22,hd*2,bx,fy+H+.11,0,ceilMat);
            for(const z of [-hd,hd])if(!(subwayCut&&z===-hd))addBox(g,recess+.15,H,.25,bx,fy+H/2,z,wm);
          }
          if (!opening) addBox(g,0.24,H,hd*2,wallX,fy+H/2,0,wm);
          else {
            for (const z of [-1,1]) addBox(g,0.24,H,hd-gap,wallX,fy+H/2,z*(hd+gap)/2,wm);
            addBox(g,0.24,H-doorH,gap*2,wallX,fy+doorH+(H-doorH)/2,0,wm);
            const depth = 2.1, bx=side*(rh+depth/2);
            addBox(g,depth,0.16,4.8,bx,fy-0.08,0,fm);
            addBox(g,depth,0.2,4.8,bx,fy+H+0.1,0,ceilMat);
            addBox(g,0.24,H,4.8,side*(rh+depth),fy+H/2,0,wm);
            for (const z of [-2.4,2.4]) addBox(g,depth,H,0.22,bx,fy+H/2,z,wm);
            addBox(g,0.12,doorH,0.14,wallX,fy+doorH/2,-gap,doorGlow);
            addBox(g,0.12,doorH,0.14,wallX,fy+doorH/2,gap,doorGlow);
            addBox(g,0.9,0.07,1.8,bx,fy+H-0.1,0,doorSide);
            signAt('EXIT  •  SERVICE',wallX-side*.18,fy+doorH+.32,0,2.5,.48,palette.accent,side>0?-Math.PI/2:Math.PI/2,g);
            addBox(g,.16,2.32,1.65,side*(rh+depth-.16),fy+1.16,0,darkMetal);
            addBox(g,.18,.10,1.85,side*(rh+depth-.26),fy+2.36,0,doorGlow);
            addBox(g,.13,.32,.62,side*(rh+depth-.22),fy+1.72,0,glassMat);
            addBox(g,.12,.12,.22,side*(rh+depth-.24),fy+1.04,.38,chromeMat);
            addBox(g,.65,1.10,.66,bx,fy+.55,1.8,trimMat);
            addBox(g,.72,.08,.70,bx,fy+1.11,1.8,chromeMat);
          }
        }
        const endWall = (zWall, sideSign, withDoor) => {
          const wz = zWall + sideSign * 0.18;
          if (!withDoor) { addBox(g, rh * 2 + 0.6, H + 0.25, 0.36, 0, fy + (H + 0.25) / 2 - 0.05, wz, wm); return; }
          const head = H - doorH, wing = rh - doorHalf;
          if (wing > 0.08) {
            addBox(g, wing, H, 0.36, -(doorHalf + wing / 2), fy + H / 2, wz, wm);
            addBox(g, wing, H, 0.36, (doorHalf + wing / 2), fy + H / 2, wz, wm);
          }
          if (head > 0.08) addBox(g, doorHalf * 2, head, 0.36, 0, fy + doorH + head / 2, wz, wm);
          addBox(g, 0.16, doorH, 0.12, -doorHalf, fy + doorH / 2, wz, doorGlow);
          addBox(g, 0.16, doorH, 0.12, doorHalf, fy + doorH / 2, wz, doorGlow);
          addBox(g, doorHalf * 2 + 0.16, 0.16, 0.12, 0, fy + doorH, wz, doorSide);
        };
        endWall(-hd, -1, true);
        if(idx===layout.rooms.length-1){
          const depth=3.55;
          // Leaves retract into the jambs as the camera enters the lobby.
          const leaves=[];
          for(const side of [-1,1]){
            const leaf=addBox(g,layout.sgFlight?1.18:1.15,2.76,.12,side*.58,fy+1.38,-hd-3.36,chromeMat);
            leaves.push({leaf,side});
            addBox(g,doorHalf-1.02,H,.21,side*(doorHalf+1.32)/2,fy+H/2,-hd-3.53,wm);
            addBox(g,.08,2.8,.15,side*1.15,fy+1.4,-hd-3.21,doorGlow);
            addBox(g,.08,.09,depth-.5,side*(doorHalf+.06),fy+.29,-hd-depth/2,doorGlow);
          }
          worldScene.userData.exitLeaves=leaves;
          addBox(g,2.36,H-2.77,.22,0,fy+(H+2.77)/2,-hd-3.53,wm);
          addBox(g,1.8,.06,.45,0,fy+2.87,-hd-1.65,doorSide);
          addBox(g,doorHalf*2+.45,.18,depth,0,fy-.09,-hd-depth/2,fm);
          for(const side of [-1,1])addBox(g,.20,H,depth,side*(doorHalf+.2),fy+H/2,-hd-depth/2,wm);
          addBox(g,doorHalf*2+.45,.18,depth,0,fy+H,-hd-depth/2,ceilMat);

          addBox(g,.7,.08,.14,0,fy+doorH+.18,-hd-depth+.16,doorGlow);
        }
        endWall(hd, 1, true);
        for (const side of [-1, 1]) {
          // A subway room's +1 wall is cut away for the track recess; nothing
          // may hang where that wall used to be.
          if (localTheme === 'subway' && side === 1 && rm.portal?.side !== side) continue;
          addBox(g, 0.06, 0.07, Math.max(2, hd * 1.45), side * (rh - 0.3), fy + 1.12, 0, glowPick());
          for (let k = 0; k < 2; k++) {
            const pz = (k ? 1 : -1) * Math.min(4.8, hd * 0.45);
            const artKind={canal:'service',foundry:'vent',datahub:'server',terminal:'ticket',skyport:'ticket',glassgarden:'officewindow',archive:'service',estate:'officewindow',parking:'shutter',subway:'ticket'}[localTheme]||'officewindow';
            const art=facadeTexture(artKind);
            const panelMat=new THREE.MeshStandardMaterial({color:art?0xffffff:0x3c4852,map:art||null,roughness:.7,metalness:.15,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
            if(rm.portal?.side===side&&Math.abs(pz)<3.0)continue;
            addBox(g,.15,2.12,3.13,side*(rh-.23),fy+2.0,pz,trimMat);
            const detail=new THREE.Mesh(new THREE.PlaneGeometry(2.9,1.9),panelMat);
            detail.rotation.y=side>0?-Math.PI/2:Math.PI/2;
            detail.position.set(side*(rh-.31),fy+2.25,pz);g.add(detail);
            addBox(g, 0.04, 0.1, 2.6, side * (rh - 0.35), fy + 3.2, pz, glowPick());
          }
        }
        for (const lx of [-rh * 0.46, 0, rh * 0.46]) {
          addBox(g, 0.12, 0.08, Math.max(2, hd * 1.2), lx, fy + H - 0.05, 0, darkMetal);
          addBox(g, 0.72, 0.07, 1.8, lx, fy + H - 0.1, 0, new THREE.MeshBasicMaterial({ color: roomPal.light, toneMapped: false }));
        }
        // Structural bays, acoustic ceiling panels and wall skirting visually
        // divide the room without changing the encounter/navigation footprint.
        for(let z=-hd+1.5;z<hd-1;z+=3.6){
          addBox(g,rh*2,.16,.22,0,fy+H-.19,z,trimMat);
          for(const x of [-rh*.62,rh*.62])addBox(g,.84,.06,.76,x,fy+H-.31,z,glowPick(palette.light));
        }
        for(const side of [-1,1])if(localTheme!=='parking'&&localTheme!=='subway'){
          for(let z=-hd+1.6;z<hd-1;z+=3.1){
            if(side===(idx%2?1:-1)&&Math.abs(z)<2.2)continue;
            addBox(g,.13,H,.18,side*(rh-.18),fy+H/2,z,trimMat);
            addBox(g,.045,.16,2.75,side*(rh-.2),fy+.12,z+.6,chromeMat);
          }
          signAt(localTheme==='office'?'RECEPTION':localTheme==='hotel'?'GUEST ROOMS':'DIRECTORY',side*(rh-.32),fy+2.45,hd*.62,2.45,.58,palette.accent,side>0?-Math.PI/2:Math.PI/2,g);
        }
        const pl1 = new THREE.PointLight(roomPal.light, 12, 23, 2); pl1.position.set(-rh * 0.35, fy + H - 0.55, hd * 0.28); g.add(pl1);
        const pl2 = new THREE.PointLight(fittedOffice?0xffe8cd:roomPal.accent, fittedOffice?19:10, 21, 2); pl2.position.set(rh * 0.35, fy + H - 0.55, -hd * 0.28); g.add(pl2);
        if(['clinic','foodhall','theatre'].includes(localTheme)){
          const clinic=localTheme==='clinic',food=localTheme==='foodhall',themeMat=new THREE.MeshStandardMaterial({color:clinic?0x8ba7a4:food?0x705244:0x432e47,roughness:.7,metalness:.2});
          const tiles=[-hd*.62,hd*.62];
          for(const side of [-1,1])for(const z of tiles){
            addBox(g,.50,2.65,2.6,side*(rh-.32),fy+1.33,z,themeMat);
            for(const k of [-.8,0,.8])addBox(g,.58,.09,.68,side*(rh-.32),fy+1.10,z+k,chromeMat);
            addBox(g,.56,.11,2.55,side*(rh-.34),fy+2.47,z,doorSide);
            signAt(clinic?'ASTER  •  CARE':food?'NIGHT MARKET':'MIRAGE  •  SCREEN',side*(rh-.61),fy+2.1,z,2.4,.48,clinic?0x96f2e0:food?0xffc382:0xd8a0ff,side>0?-Math.PI/2:Math.PI/2,g);
          }
        }
        // Location-specific side-wall furniture sits outside the combat
        // lane. It is anchored to each area's actual floor, including stairs.
        if(['skyport','glassgarden','archive','estate'].includes(localTheme)){
          const themeMetal=new THREE.MeshStandardMaterial({color:palette.trim,roughness:.65,metalness:.34});
          const foliage=new THREE.MeshStandardMaterial({color:0x397b49,roughness:.9});
          const bookMats=[0x987456,0x4d6a79,0x8d5850,0x607d66].map(color=>new THREE.MeshStandardMaterial({color,roughness:.9}));
          const label={skyport:'ARRIVALS  /  01',glassgarden:'HYDROPONICS',archive:'READING ROOM',estate:'LANTERN  /  RESIDENCES'}[localTheme];
          for(const side of [-1,1])for(const z of [-hd*.58,hd*.58]){
            if(rm.portal?.side===side&&Math.abs(z)<3.0)continue;
            const x=side*(rh-.26),face=side*(rh-.59);
            if(localTheme==='skyport'){
              addBox(g,.55,.65,3.4,x,fy+.40,z,themeMetal);
              addBox(g,.59,.10,3.45,x,fy+.77,z,darkMetal);
              for(let k=-1;k<=1;k++){addBox(g,.43,.37,.64,x,fy+1.0,z+k*.94,bookMats[(k+3)%4]);addBox(g,.07,.025,.23,x,fy+1.20,z+k*.94,chromeMat);}
            }else if(localTheme==='glassgarden'){
              for(const h of [.48,1.3,2.12]){
                addBox(g,.59,.14,3.15,x,fy+h,z,themeMetal);
                for(let k=-2;k<=2;k++){
                  addBox(g,.39,.22,.48,x,fy+h+.19,z+k*.56,bookMats[3]);
                  for(const q of [-1,1]){const plant=new THREE.Mesh(new THREE.SphereGeometry(.17,6,5),foliage);plant.scale.set(.65,1.1,1.25);plant.position.set(x,fy+h+.4,z+k*.56+q*.1);g.add(plant);}
                }
              }
            }else if(localTheme==='archive'){
              addBox(g,.46,2.48,3.25,x,fy+1.26,z,themeMetal);
              for(const h of [.43,1.02,1.61,2.2]){
                addBox(g,.53,.07,3.28,x,fy+h,z,chromeMat);
                for(let j=0;j<14;j++)addBox(g,.27,.31+(j%3)*.055,.17,x-side*.13,fy+h+.23,z-1.42+j*.216,bookMats[j%4]);
              }
            }else{
              addBox(g,.42,2.6,2.75,x,fy+1.3,z,themeMetal);
              addBox(g,.07,2.33,1.25,face,fy+1.25,z-.65,chromeMat);
              addBox(g,.07,2.33,1.25,face,fy+1.25,z+.65,chromeMat);
              addBox(g,.09,.36,.44,face,fy+1.43,z,darkMetal);
              for(const h of [1.36,1.51])addBox(g,.10,.06,.09,face-side*.04,fy+h,z,glowPick(palette.accent));
            }
            signAt(label,side*(rh-.66),fy+3.36,z,3.25,.44,palette.accent,side>0?-Math.PI/2:Math.PI/2,g);
          }
        }
        if(localTheme==='mall'||localTheme==='office'){
          const isMall=localTheme==='mall',shops=['RAMEN','NEON','NIGHT','ARCADE','24H','PAWN'];
          const pale=new THREE.MeshStandardMaterial({color:isMall?0x8a8780:0x596a72,roughness:.68,metalness:.12});
          const shopGlass=new THREE.MeshStandardMaterial({color:0x6ba1af,roughness:.23,metalness:.55,transparent:true,opacity:.29,depthWrite:false});
          const warm=new THREE.MeshBasicMaterial({color:isMall?0xffe1ae:0xc5e6ed});
          for(const side of [-1,1])for(let j=0;j<3;j++){
            const z=-hd+2.5+j*(hd*2-5)/2;
            if(side===(idx%2?1:-1)&&Math.abs(z)<2.7)continue;
            const x=side*(rh-.38),span=Math.min(3.7,hd*.45);
            addBox(g,.11,2.75,span,x,fy+1.48,z,pale);
            const tex=facadeTexture(isMall?['retail','cafe','closedshop'][j%3]:'officewindow');
            if(tex){const panel=new THREE.Mesh(new THREE.PlaneGeometry(span-.35,2.04),new THREE.MeshStandardMaterial({map:tex,color:0xffffff,roughness:.65,metalness:.1,side:THREE.DoubleSide}));panel.position.set(x-side*.08,fy+1.3,z);panel.rotation.y=side>0?-Math.PI/2:Math.PI/2;g.add(panel);}
            addBox(g,.055,2.04,span-.36,x-side*.13,fy+1.3,z,shopGlass);
            for(const k of [-1,0,1])addBox(g,.075,2.14,.055,x-side*.17,fy+1.33,z+k*(span-.36)/2,darkMetal);
            addBox(g,.35,.12,span,x-side*.1,fy+2.66,z,warm);
            signAt(isMall?shops[(j+(side>0?3:0))%shops.length]:['MERIDIAN','MEETING 04','WORKSPACE'][j],x-side*.23,fy+2.93,z,span-.15,.48,isMall?pick():0x80bfc6,side>0?-Math.PI/2:Math.PI/2,g);
          }
          if(isMall){for(let z=-hd+1;z<hd-1;z+=2.4){addBox(g,.075,.016,2.18,-rh+.82,fy+.014,z,whitePaint);addBox(g,.075,.016,2.18,rh-.82,fy+.014,z,whitePaint);}}
          else {for(let j=0;j<3;j++)addBox(g,1.3,.065,1.9,-rh*.55+j*rh*.55,fy+H-.29,0,warm);}
        }
        if (localTheme === 'parking') {
          const yellow = new THREE.MeshStandardMaterial({color:0xe8b74b,roughness:.72});
          for (const side of [-1,1]) {
            if(rm.portal?.side===side)continue;
            for(let z=-hd+1.2;z<hd-2.5;z+=3.15) {
              addBox(g,2.65,.018,.07,side*(rh+.85),fy+.012,z,yellow);
              addBox(g,.12,.24,1.9,side*(rh+2.58),fy+.12,z+1.35,concreteMat);
            }
            // Real parked vehicles behind the marked edge, clear of nav.
            for(let z=-hd+3.4;z<hd-2.85;z+=6.1){
              const car=createUrbanVehicle({color:side<0?0x566577:0x67494a,variant:Math.round(z+hd)%4});
              car.scale.setScalar(.96);car.position.set(side*(rh+1.32),fy,z);car.rotation.y=side>0?Math.PI:0;g.add(car);parkedCars.push(car);
            }
            addBox(g,.06,.018,hd*2-1,side*(rh-2.75),fy+.012,0,whitePaint);
            signAt('P  B1',side*(rh+1.92),fy+2.65,-hd*.35,2.5,.7,0xffcb55,side>0?-Math.PI/2:Math.PI/2,g);
          }
          for(let z=-hd+1.5;z<hd-1;z+=4) addBox(g,.12,.022,1.9,0,fy+.014,z,whitePaint);
          // Exposed overhead conduits and ventilation equipment; no new
          // ground obstacles are introduced.
          for(const side of [-1,1]){
            const pipeMat=new THREE.MeshStandardMaterial({color:side<0?0x854943:0x727b82,roughness:.55,metalness:.44});
            for(const x of [side*(rh-.72),side*(rh-1.12)]){
              const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.078,.078,hd*2-.8,10),pipeMat);
              pipe.rotation.x=Math.PI/2;pipe.position.set(x,fy+H-.23,0);g.add(pipe);
            }
            for(const z of [-hd*.52,hd*.52]){const vent=ventilationUnit(1.2,.48,.18);vent.rotation.y=side>0?-Math.PI/2:Math.PI/2;vent.position.set(side*(rh+1.85),fy+H-.55,z);g.add(vent);}
          }
        }
        if (localTheme === 'subway') {
          const yellow = new THREE.MeshStandardMaterial({color:0xffc845,roughness:.8});
          const tunnelDark = new THREE.MeshBasicMaterial({color:0x070a0e});
          const tunnelCap = new THREE.MeshBasicMaterial({color:0x010203});
          // Empty station: platform, safety line + tactile strip, open track cut
          // and two continuous tunnel mouths. The carriage is parked at the kerb
          // in its own scene; nothing is parked on the platform here.
          const stationKit = locId === 'metro' || layout.station === true;
          const edgeX=rh-0.9, trackX=rh+3.6, trackFar=rh+7.93;
          addBox(g,.22,.025,hd*2-.65,edgeX,fy+.018,0,yellow);
          for(let z=-hd+.45;z<hd-.4;z+=.34) addBox(g,.26,.03,.12,edgeX,fy+.027,z,yellow);
          const openH=4.2;
          if(stationKit){
            // Tactile warning strip along the platform edge.
            addBox(g,.36,.022,hd*2-1.2,edgeX-.32,fy+.012,0,yellow);
            for(let z=-hd+.7;z<hd-.5;z+=.42) addBox(g,.30,.028,.07,edgeX-.32,fy+.028,z,yellow);
            // Rails and sleepers run 20 m into each tunnel mouth unless another
            // generated room sits in the way.
            const yw0=rm.yaw||0, cs0=Math.cos(yw0), sn0=Math.sin(yw0), RUN=20;
            const ext={'-1':RUN,'1':RUN};
            for(const [j,o] of (layout.rooms||[]).entries()){
              if(j===idx||!o.center)continue;
              const dx=o.center.x-rm.center.x, dz=o.center.z-rm.center.z;
              const lx=dx*cs0-dz*sn0, lz=dx*sn0+dz*cs0;
              if(lx>rh-2 && lx<trackFar+14) for(const d of [-1,1])
                if(lz*d>hd-2) ext[d]=Math.max(0,Math.min(ext[d],lz*d-hd-15));
            }
            const zLo=-(hd+ext[-1])+.15, zHi=hd+ext[1]-.15;
            for(const x of [trackX-.72,trackX+.72])addBox(g,.105,.10,zHi-zLo,x,fy-.48,(zHi+zLo)/2,0,chromeMat);
            for(let z=-(hd+ext[-1])+.48;z<hd+ext[1]-.3;z+=2.16)addBox(g,2.3,.09,.19,trackX,fy-.54,z,darkMetal);
            addBox(g,.24,.70,hd*2,trackFar,fy-.35,0,wm);
            addBox(g,.18,.14,hd*2-.5,rh-.05,fy-.11,0,concreteMat);
            for(const dir of [-1,1]){
              const mz=dir*(hd+.18), len=ext[dir];
              if(len<2){ addBox(g,trackFar-rh+.25,5.2,.10,(rh+trackFar)/2,fy+1.95,dir*(hd+2.55),tunnelCap); continue; }
              addBox(g,trackFar-rh+.15,2.2,.36,(rh+trackFar)/2,fy+openH+1.1,mz,wm);
              addBox(g,trackFar-rh+.05,.26,.34,(rh+trackFar)/2,fy+openH+.07,mz-dir*.16,concreteMat);
              addBox(g,1.4,.10,.08,(rh+trackFar)/2,fy+openH-.30,mz-dir*.36,doorGlow);
              const zc=dir*(hd+len/2);
              addBox(g,trackFar-rh+.3,.20,len+.1,(rh+trackFar)/2,fy-.67,zc,tunnelDark);
              addBox(g,.18,5.35,len+.1,trackFar+.09,fy+1.95,zc,tunnelDark);
              addBox(g,.18,5.35,len+.1,rh-.02,fy+1.95,zc,tunnelDark);
              addBox(g,trackFar-rh+.3,.22,len+.1,(rh+trackFar)/2,fy+4.55,zc,tunnelDark);
              addBox(g,trackFar-rh+.5,5.6,.14,(rh+trackFar)/2,fy+1.95,dir*(hd+len+.06),tunnelCap);
              addBox(g,trackFar-rh+.25,.20,2.5,(rh+trackFar)/2,fy-.67,dir*(hd+1.25),tunnelDark);
              addBox(g,trackFar-rh+.25,.20,2.5,(rh+trackFar)/2,fy+4.5,dir*(hd+1.25),tunnelDark);
              addBox(g,.20,5.1,2.5,trackFar+0.02,fy+2.0,dir*(hd+1.25),tunnelDark);
            }
            // End-of-platform barriers with gate leaves and warning signs.
            const barMat=new THREE.MeshStandardMaterial({color:0x2b3a46,roughness:.55,metalness:.45});
            for(const dir of [-1,1]){
              const bz=dir*(hd-.42), g0=-1.25, g1=1.25;
              for(const [x0,x1] of [[-rh+.35,g0],[g1,edgeX-.12]]){
                const cx=(x0+x1)/2, w=x1-x0;
                for(const h of [.55,1.05]) addBox(g,w,.07,.07,cx,fy+h,bz,barMat);
                const n=Math.max(1,Math.round(w/1.4));
                for(let i=0;i<=n;i++) addBox(g,.08,1.12,.08,x0+(x1-x0)*i/n,fy+.56,bz,barMat);
              }
              for(const px of [g0,g1]) addBox(g,.1,1.28,.1,px,fy+.64,bz,barMat);
              for(const [hp,dirS] of [[g0,1],[g1,-1]]){
                const gate=addBox(g,.9,.9,.05,hp+dirS*.12,fy+.55,bz+dir*.2,barMat);
                gate.rotation.y=dirS*dir*.62;
              }
              signAt('WARNING',(-rh+.35+g0)/2,fy+1.52,bz-dir*.07,1.5,.3,0xffd166,0,g);
              signAt('LIVE TRACKS',(g1+edgeX-.12)/2,fy+1.26,bz-dir*.07,1.7,.26,0xff9a3d,0,g);
            }
          } else {
            // Ordinary subway-themed room: one track cut and one mouth (sv163).
            for(const x of [trackX-.72,trackX+.72])addBox(g,.105,.10,hd*2-.3,x,fy-.48,0,chromeMat);
            for(let z=-hd+.48;z<hd-.3;z+=2.16)addBox(g,2.3,.09,.19,trackX,fy-.54,z,darkMetal);
            addBox(g,.24,.70,hd*2,trackFar,fy-.35,0,wm);
            addBox(g,.18,.14,hd*2-.5,rh-.05,fy-.11,0,concreteMat);
            const mouthZ=-hd-.18, lipZ=-hd-1.25;
            addBox(g,trackFar-rh+.15,2.2,.36,(rh+trackFar)/2,fy+openH+1.1,mouthZ,wm);
            addBox(g,trackFar-rh+.05,.26,.34,(rh+trackFar)/2,fy+openH+.07,mouthZ+.16,concreteMat);
            addBox(g,1.4,.10,.08,(rh+trackFar)/2,fy+openH-.30,mouthZ+.36,doorGlow);
            addBox(g,trackFar-rh+.25,.20,2.5,(rh+trackFar)/2,fy-.67,lipZ,tunnelDark);
            addBox(g,trackFar-rh+.25,.20,2.5,(rh+trackFar)/2,fy+4.5,lipZ,tunnelDark);
            addBox(g,.20,5.1,2.5,trackFar+0.02,fy+2.0,lipZ,tunnelDark);
            addBox(g,trackFar-rh+.25,5.2,.10,(rh+trackFar)/2,fy+1.95,-hd-2.55,tunnelCap);
          }
          g.userData.subwayPlatform=true;
          g.userData.subwaySeam={
            floor:{color:fm.color.getHex(),roughness:fm.roughness,metalness:fm.metalness},
            wall:{color:wm.color.getHex(),roughness:wm.roughness,metalness:wm.metalness},
            ceil:{color:ceilMat.color.getHex(),roughness:ceilMat.roughness,metalness:ceilMat.metalness},
            chrome:{color:chromeMat.color.getHex(),roughness:chromeMat.roughness,metalness:chromeMat.metalness},
            dark:{color:darkMetal.color.getHex(),roughness:darkMetal.roughness,metalness:darkMetal.metalness},
            lamp:{color:doorGlow.color.getHex()},
          };
          for(let z=-hd+2;z<hd-1;z+=5.4)signAt('LINE 02  •  CENTRAL',-rh+.18,fy+2.48,z,3.2,.5,0x4fe6ff,Math.PI/2,g);
          signAt('M  LINE 02',-rh+.18,fy+2.75,0,3.4,.8,0x4fe6ff,Math.PI/2,g);
          addBox(g,.07,.1,hd*2-1,-rh+.18,fy+1.25,0,doorGlow);
          // Platform seat rows flanking the player's stop (left/right):
          // these are the player's cover, not a separate barrier prop.
          if(layout.scenes?.[idx]?.cam){
            const pSc=layout.scenes[idx],yw=rm.yaw||0,cy=Math.cos(yw),sy=Math.sin(yw);
            const dxp=pSc.cam.x-rm.center.x,dzp=pSc.cam.z-rm.center.z;
            const lx=dxp*cy-dzp*sy,lz=dxp*sy+dzp*cy;
            const fx0=pSc.look.x-pSc.cam.x,fz0=pSc.look.z-pSc.cam.z;
            let lfx=fx0*cy-fz0*sy,lfz=fx0*sy+fz0*cy;const fl=Math.hypot(lfx,lfz)||1;lfx/=fl;lfz/=fl;
            const rgt=lfx*lx+lfz*lz;
            const seatMat=new THREE.MeshStandardMaterial({color:0x2f6f7a,roughness:.88,metalness:.05});
            const seatRowAt=(sd,mx,mz,rot)=>{
              const row=new THREE.Group();row.name='subway-seat-row';
              const rb=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);row.add(o);return o;};
              if(layout.nsLine){row.name="temporary-barrier-row";row.add(ammoCover(1.84))}else{
            rb(1.74,.86,.18,0,.47,0,seatMat);rb(1.77,.08,.21,0,.94,0,chromeMat);
              for(const dxx of [-.43,.43]){rb(.82,.15,.54,dxx,.44,.32,seatMat);rb(.13,.39,.36,dxx,.20,.29,darkMetal);}
              }
            row.position.set(mx,fy,mz);row.rotation.y=rot;
              row.userData.seatRow={side:sd,scene:idx};
              g.add(row);
              const bucket=worldScene.userData.seatRows||(worldScene.userData.seatRows=[]);
              bucket[idx]=Object.assign(bucket[idx]||{}, {[sd]:row});
            };
            const rot=Math.atan2(-lfx,-lfz),rx=-lfz,rz=lfx;
            for(const sd of [-1,1])seatRowAt(sd,(idx?lx:0)+lfx*1.35+rx*sd*1.72,lz+lfz*1.35+rz*sd*1.72,rot);
          }
        }
        const areaWord = layout.areas && layout.areas[idx] && layout.areas[idx].name
          ? layout.areas[idx].name.replace(/^the /i, '').toUpperCase().slice(0, 16)
          : ['SUITE', 'OFFICE', 'GALLERY'][idx % 3];
        signAt(areaWord, 0, fy + H - 0.75, -hd + 0.22, 3.8, 0.95, pick(), 0, g);
      } else {
        if (fy>0.15) addBox(g,edge*2+.3,fy,hd*2,0,fy/2-.09,0,concreteMat);
        yOff = fy;
        addBox(g, roadHalf * 2, 0.12, hd * 2, 0, -0.06, 0, asphalt);
        const swW = edge - roadHalf;
        for (const side of [-1, 1]) {
          addBox(g, swW, 0.16, hd * 2, side * (roadHalf + swW / 2), 0, 0, sidewalkMat);
          addBox(g, 0.24, 0.2, hd * 2, side * roadHalf, 0.02, 0, curbMat);
        }
        for (let z = -hd + 3.6; z < hd - 2.4; z += 5.2) addBox(g, 0.14, 0.03, 2.3, 0, 0.02, z, laneMat);
        let bIdx = idx * 9;
        for (const side of [-1, 1]) {
          for (let z = -hd + 4.0; z < hd - 2.6; z += 6.9 + rand() * 1.1) {
            const profile={skyport:[5.8,2.2],glassgarden:[6.5,3],archive:[9,3.5],estate:[13,8]}[localTheme]||[8.2,11.5];
            const bh = profile[0] + rand() * profile[1], bw = 4.5, bd = 6.1 + rand() * 0.7;
            if(rm.portal?.side===side&&Math.abs(z)<bd/2+1.7)continue;
            const bg = kit.facade(kit.pickFacade(.42),bd,bh);
            addBox(g, bw, bh, bd, side * (edge + 2.45), bh / 2, z, bg);
            if(fy>.15)addBox(g,bw,fy+.26,bd,side*(edge+2.45),-fy/2-.13,z,concreteMat);
            const ac = ROOM_PALETTES[localTheme]?.accent||streetNeon[bIdx % streetNeon.length];
            addBox(g, 0.42, 0.14, bd * 0.86, side * (edge + 0.15), 2.9, z, new THREE.MeshStandardMaterial({ color: ac, roughness: 0.5, metalness: 0.2, emissive: ac, emissiveIntensity: 0.35 }));
            // Storefront glazing, mullions and recessed doorway, all flush
            // with the original building edge rather than in the nav lane.
            const front=side*(edge+.05);
            addBox(g,.12,2.28,bd-.72,front,1.30,z,darkMetal);
            for(const k of [-1,1]){
              addBox(g,.055,1.65,(bd-1.65)/2,front-side*.14,1.43,z+k*(bd*.25+.12),glassMat);
              addBox(g,.072,.045,(bd-1.65)/2,front-side*.19,1.06,z+k*(bd*.25+.12),chromeMat);
            }
            for(const k of [-1,1])addBox(g,.11,2.1,.09,front-side*.22,1.18,z+k*.62,chromeMat);
            addBox(g,.09,2.12,1.15,front-side*.155,1.18,z,new THREE.MeshStandardMaterial({color:0x18262f,roughness:.50,metalness:.46}));
            addBox(g,.12,.10,.15,front-side*.22,1.14,z+.40,chromeMat);
            for(let level=1;level<=Math.min(localTheme==='estate'?5:4,Math.floor((bh-2)/3.0));level++){
              const y=3.15+level*2.9;
              if(y+2.3>bh)break;
              const bx=front-side*.47;
              addBox(g,.89,.19,2.75,bx,y-.09,z,concreteMat);
              addBox(g,.08,.09,2.75,front-side*.91,y+.96,z,chromeMat);
              for(const k of [-1.3,-.65,0,.65,1.3])addBox(g,.055,.94,.055,front-side*.9,y+.48,z+k,chromeMat);
              for(const k of [-1.28,1.28])addBox(g,.85,.07,.07,bx,y+.94,z+k,chromeMat);
              addBox(g,.10,2.05,1.68,front-side*.045,y+1.03,z,darkMetal);
              addBox(g,.12,1.89,1.52,front-side*.145,y+1.03,z,glassMat);
              addBox(g,.13,1.89,.055,front-side*.23,y+1.03,z,chromeMat);
            }
            if(localTheme==='skyport'){
              addBox(g,.16,3.65,bd-.54,front-side*.25,2.12,z,darkMetal);
              for(let h=.5;h<3.9;h+=.28)addBox(g,.19,.05,bd-.66,front-side*.34,h,z,chromeMat);
              addBox(g,.3,.19,bd,front-side*.22,bh-.18,z,glowPick(ac));
            }else if(localTheme==='glassgarden'){
              for(const q of [-1,1])addBox(g,.17,4.3,.18,front-side*.24,4.8,z+q*(bd/2-.2),chromeMat);
              for(let h=3.4;h<bh-.6;h+=1.18)addBox(g,.11,.82,bd-.55,front-side*.12,h,z,glassMat);
              addBox(g,4.6,.16,bd+.12,side*(edge+2.45),bh+.07,z,chromeMat);
            }else if(localTheme==='archive'){
              for(const q of [-1,1])addBox(g,.48,Math.min(6,bh-.8),.52,front-side*.31,Math.min(6,bh-.8)/2,z+q*(bd/2-.53),concreteMat);
              addBox(g,.52,.36,bd+.05,front-side*.22,Math.min(6,bh-.8),z,concreteMat);
            }else if(localTheme==='estate'){
              addBox(g,.70,.18,bd-.55,front-side*.20,3.0,z,trimMat);
              for(const q of [-1,1])addBox(g,.18,1.0,.60,front-side*.60,3.53,z+q*(bd*.40),concreteMat);
            }
            const hvac=ventilationUnit(.85,.48,.15);hvac.rotation.y=side>0?-Math.PI/2:Math.PI/2;hvac.position.set(front-side*.13,5.4,z-bd*.30);g.add(hvac);
            const localWords={skyport:['CINDER AIR','CARGO 06','GROUND OPS'],glassgarden:['VERDANT','SEED LAB','CANOPY'],archive:['MARROW','PUBLIC LIBRARY','CIVIC RECORDS'],estate:['LANTERN','NO. 08','CORNER GROCER']}[localTheme]||signWords;
            const word = localWords[(bIdx + (side > 0 ? 3 : 0)) % localWords.length];
            signAt(word, side * (edge - 0.16), 4.35 + (bIdx % 3) * 0.62, z, 3.7, 0.9, ac, side > 0 ? -Math.PI / 2 : Math.PI / 2, g);
            bIdx++;
          }
        }
      }
      if(!enclosed&&rm.portal&&!(layout.rooftop&&idx===(layout.roofIndex??0))){
        const side=rm.portal.side,px=edge+1.12;
        addBox(g,2.32,.18,3.1,side*px,-.08,0,sidewalkMat);
        for(const z of [-1.57,1.57])addBox(g,2.8,3.25,.18,side*px,1.62,z,concreteMat);
        if(idx===chunks.length-1){
          const leaves=[];
          for(const sign of [-1,1]){
            const leaf=addBox(g,.14,2.82,1.16,side*(edge+2.27),1.41,sign*.58,chromeMat);
            leaves.push({leaf,side:sign,axis:'z'});
            addBox(g,.24,3.25,.49,side*(edge+2.42),1.625,sign*1.41,darkMetal);
          }
          addBox(g,.26,.48,3.32,side*(edge+2.42),3.05,0,darkMetal);
          worldScene.userData.exitLeaves=leaves;
        }else addBox(g,.28,3.25,3.32,side*(edge+2.3),1.62,0,darkMetal);
        addBox(g,2.7,.17,3.34,side*px,3.29,0,trimMat);
        signAt('EXIT  •  SERVICE',side*(edge-.04),2.79,0,2.55,.40,0x7fe4b1,side>0?-Math.PI/2:Math.PI/2,g);
      }
      yOff = 0;
    }

    // Taller textured street-end façades and bend screens hide the next
    // combat block until the player traverses its real gateway/corner.
    yOff=0;
    for(const b of streetSightScreens(layout)){
      yield;
      const width=b.hw*2,depth=b.hd*2;
      const edgeLight=new THREE.MeshBasicMaterial({color:0xf6c68e});
      // Articulated street frontage built around the original navigation opening.
      const facade=new THREE.Group();facade.position.set(b.x,b.y,b.z);facade.rotation.y=b.rot;scene.add(facade);
      const index=Math.abs(Math.round(b.x*3+b.z));
      const skin=kit.facade(kit.pickFacade(.42),width,b.h);
      addBox(facade,width,b.h,depth,0,b.h/2,0,skin);
      if(width>3)for(const side of [-1,1]){
        const face=side*(depth/2+.04);
        addBox(facade,width-.15,2.96,.08,0,1.5,face,darkMetal);
        const panels=Math.max(1,Math.floor(width/3.2));
        for(let j=0;j<panels;j++){
          const step=(width-.44)/panels;
          addBox(facade,step-.13,2.35,.08,step*(j+.5-panels/2),1.4,face+side*.09,kit.shopMats[(j+index)%kit.shopMats.length]);
        }
        const brand=['NIGHT','RAMEN','24H','NEON','CLUB','ARCADE'][index%6];
        signAt(brand,0,3.72,face+side*.17,Math.min(4.2,width-.35),.84,index%2?0xffc288:0x72d5d9,side>0?0:Math.PI,facade);
        addBox(facade,width,.21,.82,0,3.04,face,darkMetal);
        addBox(facade,width-.3,.05,.11,0,2.91,face+side*.34,edgeLight);
        for(const y of [3.25,6.5])addBox(facade,width,.14,.25,0,y,face,chromeMat);
      }
      addBox(scene,width+.10,.18,depth+.10,b.x,b.y+b.h+.09,b.z,darkMetal,b.rot);
    }
    const trFloorMat = (i) => indoors ? roomFloorMats[i % roomFloorMats.length] : asphalt;
    const armFloor = (a, b, ya, yb, hw, mat) => {
      const axisX = Math.abs(b.x - a.x) >= Math.abs(b.z - a.z);
      const len = Math.abs(axisX ? b.x - a.x : b.z - a.z);
      if (len < 0.05) return;
      const sloped = Math.abs(yb - ya) > 0.18;
      const steps = sloped ? Math.max(4, Math.ceil(Math.abs(yb-ya)/0.17), Math.ceil(len / 0.75)) : 1;
      for (let k = 0; k < steps; k++) {
        const t0 = k / steps, t1 = (k + 1) / steps, tm = (t0 + t1) * 0.5;
        const top = ya + (yb - ya) * t1;
        const thickness = sloped ? top-Math.min(ya,yb)+0.22 : 0.22;
        const yCenter = top-thickness/2;
        if (axisX) {
          const cx = a.x + (b.x - a.x) * tm;
          addBox(scene, len / steps + (sloped?.005:0), thickness, hw * 2, cx, yCenter, a.z, mat);
          if (sloped && (k % 3 === 0 || k === steps - 1)) addBox(scene, len / steps - 0.02, 0.035, hw * 2 - 0.3, cx, top + 0.015, a.z, concreteTop);
        } else {
          const cz = a.z + (b.z - a.z) * tm;
          addBox(scene, hw * 2, thickness, len / steps + (sloped?.005:0), a.x, yCenter, cz, mat);
          if (sloped && (k % 3 === 0 || k === steps - 1)) addBox(scene, hw * 2 - 0.3, 0.035, len / steps - 0.02, a.x, top + 0.015, cz, concreteTop);
        }
      }
    };
    const armShell = (a, b, ya, yb, hw, tr, idx) => {
      const axisX = Math.abs(b.x - a.x) >= Math.abs(b.z - a.z);
      const len = Math.abs(axisX ? b.x - a.x : b.z - a.z);
      if (len < 0.05) return;
      const cx = (a.x + b.x) * 0.5, cz = (a.z + b.z) * 0.5;
      const lo = Math.min(ya, yb), hi = Math.max(ya, yb), dy = Math.abs(yb - ya);
      const midY = (ya + yb) * 0.5;
      const kind = tr.kind || (indoors ? 'corridor' : 'side-street');
      if(kind.startsWith('escalator')&&dy>.25){
        for(const side of [-1,1]){
          const across=hw-.30,railLen=Math.hypot(len,dy);
          const rail=axisX?addBox(scene,railLen,.09,.11,cx,midY+1.03,a.z+side*across,darkMetal):addBox(scene,.11,.09,railLen,a.x+side*across,midY+1.03,cz,darkMetal);
          if(axisX)rail.rotation.z=Math.atan2(yb-ya,b.x-a.x);else rail.rotation.x=-Math.atan2(yb-ya,b.z-a.z);
          const bal=axisX?addBox(scene,railLen,.72,.075,cx,midY+.56,a.z+side*across,glassMat):addBox(scene,.075,.72,railLen,a.x+side*across,midY+.56,cz,glassMat);
          if(axisX)bal.rotation.z=rail.rotation.z;else bal.rotation.x=rail.rotation.x;
        }
      }
      if (tr.enclosed ?? indoors) {
        const wallH = (layout.sgFlight&&idx===0?3.18:H + 0.4) + dy, wallMid = lo + wallH / 2 - 0.1;
        const wm = roomWallMats[idx % roomWallMats.length];
        for (const s of [-1, 1]) {
          if (axisX) {
            addBox(scene, len + 0.14, wallH, 0.24, cx, wallMid, a.z + s * (hw + 0.15), wm);
            addBox(scene, len, 0.07, 0.06, cx, midY + 0.92, a.z + s * (hw + 0.02), glowPick());
            addBox(scene, len, 0.12, 0.08, cx, midY + 2.0, a.z + s * (hw + 0.04), chromeMat);
          } else {
            addBox(scene, 0.24, wallH, len + 0.14, a.x + s * (hw + 0.15), wallMid, cz, wm);
            addBox(scene, 0.06, 0.07, len, a.x + s * (hw + 0.02), midY + 0.92, cz, glowPick());
            addBox(scene, 0.08, 0.12, len, a.x + s * (hw + 0.04), midY + 2.0, cz, chromeMat);
          }
        }
        const ceilY = hi + (layout.sgFlight&&idx===0?3:H+.05);
        if (axisX) addBox(scene, len + 0.45, 0.2, hw * 2 + 0.5, cx, ceilY, cz, ceilMat);
        else addBox(scene, hw * 2 + 0.5, 0.2, len + 0.45, cx, ceilY, cz, ceilMat);
      } else if (kind === 'pedestrian-bridge' || kind === 'stairs-down') {
        for (const s of [-1, 1]) {
          const across = hw - 0.08;
          for (let k = 0; k <= 4; k++) {
            const t = k / 4, yy = ya + (yb - ya) * t;
            if (axisX) addBox(scene, 0.08, 1.0, 0.08, a.x + (b.x - a.x) * t, yy + 0.5, a.z + s * across, chromeMat);
            else addBox(scene, 0.08, 1.0, 0.08, a.x + s * across, yy + 0.5, a.z + (b.z - a.z) * t, chromeMat);
          }
          if (axisX) {
            const rail = addBox(scene, len + 0.12, 0.07, 0.07, cx, midY + 0.98, a.z + s * across, kind === 'pedestrian-bridge' ? chromeMat : glowPick());
            rail.rotation.z = Math.atan2(yb - ya, b.x - a.x);
          } else {
            const rail = addBox(scene, 0.07, 0.07, len + 0.12, a.x + s * across, midY + 0.98, cz, kind === 'pedestrian-bridge' ? chromeMat : glowPick());
            rail.rotation.x = -Math.atan2(yb - ya, b.z - a.z);
          }
        }
      } else {
        const wallH = 5.2 + dy, m1 = new THREE.MeshStandardMaterial({ color: 0x1a1730, roughness: 0.85, metalness: 0.1 });
        for (const s of [-1, 1]) {
          if (axisX) {
            addBox(scene, Math.max(.05,len-.06), wallH, 0.42, cx, lo + wallH / 2, a.z + s * (hw + 0.3), m1);
            addBox(scene, len * 0.8, 0.14, 0.08, cx, midY + 1.9, a.z + s * (hw + 0.06), glowPick());
          } else {
            addBox(scene, 0.42, wallH, Math.max(.05,len-.06), a.x + s * (hw + 0.3), lo + wallH / 2, cz, m1);
            addBox(scene, 0.08, 0.14, len * 0.8, a.x + s * (hw + 0.06), midY + 1.9, cz, glowPick());
          }
        }
      }
    };
    for (const [i, tr] of transitions.entries()) {
      yield;
      if (!tr || !tr.exit || !tr.corner || !tr.entry) continue;
      yOff = 0;
      const y0 = tr.y0 || 0, y1 = tr.y1 || 0;
      const totalSpan = Math.max(0.001, (tr.armA || 0) + (tr.armB || 0));
      const yCorner = layout.sgFlight&&i===0 ? y1 : y0 + (y1 - y0) * ((tr.armA || 0) / totalSpan);
      const hw = tr.halfW || (indoors ? 2.15 : 2.6);
      const mat = tr.enclosed ? roomFloorMats[i % roomFloorMats.length] : trFloorMat(i);
      if (tr.straight) {
        armFloor(tr.exit, tr.entry, y0, y1, hw, mat);
        armShell(tr.exit, tr.entry, y0, y1, hw, tr, i);
      } else {
        
        armFloor(tr.corner, tr.entry, yCorner, y1, hw, mat);
        const cut = hw + (layout.sgFlight?.04:.18), out=tr.dirOut, inn=tr.dirIn, C=tr.corner;
        const pre={x:C.x-out.x*cut,z:C.z-out.z*cut}, post={x:C.x+inn.x*cut,z:C.z+inn.z*cut};
        if(layout.sgFlight&&i===0){
          armFloor(tr.exit,pre,y0,y1,hw,mat);
          armFloor(pre,C,y1,y1,hw,mat);
        }else armFloor(tr.exit,C,y0,yCorner,hw,mat);
        armShell(tr.exit,pre,y0,yCorner,hw,tr,i);
        armShell(post,tr.entry,yCorner,y1,hw,tr,i);
        const wall=roomWallMats[i%roomWallMats.length], h=layout.sgFlight&&i===0?y0+3-yCorner:(tr.enclosed??indoors)?H:4.2;
        // Only the two exterior faces of the corner landing get walls.
        for(const v of [{x:out.x,z:out.z},{x:-inn.x,z:-inn.z}]) {
          addBox(scene,v.x? .24:hw*2+.5,h,v.z?.24:hw*2+.5,
            C.x+v.x*(hw+.12),yCorner+h/2,C.z+v.z*(hw+.12),wall);
        }
        // corner landing + ceiling so the turn reads as a real junction
        addBox(scene, hw * 2 + 0.28, 0.2, hw * 2 + 0.28, tr.corner.x, yCorner - 0.115, tr.corner.z, mat);
        if (tr.enclosed ?? indoors) {
          addBox(scene, hw * 2 + 0.6, 0.2, hw * 2 + 0.6, tr.corner.x, Math.max(y0, y1) + (layout.sgFlight&&i===0?3:H+.05), tr.corner.z, ceilMat);
        }
      }
      if(layout.sgFlight&&tr.enclosed){
        // Close the upper void where a tall descending stair shaft meets
        // the lower office ceiling. Leave the full floor-to-ceiling opening.
        const wall=roomWallMats[i+1],top=y0+(i===0?3:H+.05);
        const bottom=y1+H,span=hw*2+.64;
        const cap=(x,z,w,d)=>addBox(scene,w,top-bottom+.14,d,x,(top+bottom)/2,z,wall);
        if(top>bottom){
          const axisX=Math.abs(tr.dirIn.x)>.5;
          cap(tr.entry.x,tr.entry.z,axisX?.24:span,axisX?span:.24);
          if(!tr.straight){
            const C=tr.corner;
            // Continue the wall and soffit over the short leg after the bend.
            const len=Math.abs(tr.entry.x-C.x)-hw;
            for(const side of [-1,1])cap(tr.entry.x-tr.dirIn.x*len/2,C.z+side*(hw+.15),len+.24,.24);
            addBox(scene,len+.45,.2,span,tr.entry.x-tr.dirIn.x*len/2,top,C.z,ceilMat);
            addBox(scene,.30,top-yCorner,.30,C.x-tr.dirIn.x*(hw+.12),(top+yCorner)/2,C.z-tr.dirOut.z*(hw+.12),wall);
          }
        }
      }
      const inn = tr.dirIn || { x: 0, z: -1 };
      const lbl = (tr.label || '').slice(0, 13);
      if (lbl) signAt(lbl, tr.entry.x - inn.x * 0.42, y1 + (indoors ? doorH + 0.42 : 3.1), tr.entry.z - inn.z * 0.42,
        Math.min(4.6, hw * 2 + 0.6), 0.62, pick(), Math.atan2(-inn.x, -inn.z));
    }
    if (!indoors) {
      const b = layout.bounds || { xMin: -20, xMax: 20, zMin: -20, zMax: 20 };
      const rain = kit.addRain(scene, { count: 700, xHalf: 26, yMax: 32, zNear: 34, zFar: -34, opacity: 0.2, len: 1.1, wind: 1.8, speedMin: 26, speedMax: 42 });
      if (rain) rain.position.set((b.xMin + b.xMax) * 0.5, 0, (b.zMin + b.zMax) * 0.5);
      out.rain = rain;
      if (rain && rain.userData && typeof rain.userData.tick === 'function') out.updaters.push(rain.userData.tick);
    }
    yOff = 0;
  } else if (indoors) {
    // ---------- indoor room-to-room run ----------
    scene.background = new THREE.Color(roomPal.bg);
    scene.fog = new THREE.Fog(roomPal.fog, 24, 96);
    scene.add(new THREE.HemisphereLight(roomPal.light, roomPal.bg, 0.62));

    if (layout.lateralRooms) {
      // Real side-by-side rooms: each room is offset on X and opens through a
      // side doorway onto a corridor/stair connector to the next room.
      const rh = layout.roomHalf || 7.4, H = layout.roomHeight || 4.4;
      const doorH = layout.doorH || 3.1, doorHalf = layout.doorHalf || 2.25;
      const rms = Array.isArray(layout.rooms) ? layout.rooms : [];
      const dxs = layout.roomDx || [];
      const doorZ = Number.isFinite(layout.doorZ) ? layout.doorZ : 0;
      const trimMat = new THREE.MeshStandardMaterial({ color: roomPal.trim, roughness: 0.42, metalness: 0.45 });
      const ceilMat = new THREE.MeshStandardMaterial({ color: 0x0e0b16, roughness: 0.9, metalness: 0.04 });
      const doorGlow = new THREE.MeshBasicMaterial({ color: roomPal.accent, toneMapped: false });
      const doorSide = new THREE.MeshBasicMaterial({ color: roomPal.side, toneMapped: false });
      for (const [idx, rm] of rms.entries()) {
        yield;
        const ox = Number.isFinite(dxs[idx]) ? dxs[idx] : 0;
        const fy = Number.isFinite(rm.floorY) ? rm.floorY : (floorYs[idx] || 0);
        const z0 = Math.min(rm.z0, rm.z1), z1 = Math.max(rm.z0, rm.z1);
        const zc = (z0 + z1) * 0.5, ln = z1 - z0;
        const wm = new THREE.MeshStandardMaterial({
          color: new THREE.Color(roomPal.wall).lerp(new THREE.Color(roomPal.trim), 0.12 + (idx % 2) * 0.12).getHex(),
          roughness: 0.86, metalness: 0.08,
        });
        const fm = new THREE.MeshStandardMaterial({
          color: new THREE.Color(roomPal.floor).lerp(new THREE.Color(roomPal.trim), 0.14 + (idx % 2) * 0.08).getHex(),
          roughness: 0.74, metalness: 0.16,
        });
        addBox(scene, rh * 2, 0.16, ln, ox, fy - 0.08, zc, fm);
        addBox(scene, rh * 2 + 0.4, 0.22, ln, ox, fy + H + 0.11, zc, ceilMat);
        const endpoints = (layout.transitions || []).flatMap((t) => [
          t.from === idx ? { x: t.x, z: t.z0, axis: t.axis } : null,
          t.to === idx ? { x: t.x1, z: t.z1, axis: t.axis } : null,
        ]).filter(Boolean);
        const buildEndWall = (wz, zSide) => {
          const op = endpoints.find((p) => Math.abs(p.z - wz) < 0.7);
          const wzBox = wz + zSide * 0.18;
          if (!op) { addBox(scene, rh * 2 + 0.6, H + 0.25, 0.36, ox, fy + (H + 0.25) / 2 - 0.05, wzBox, wm); return; }
          const xL = ox - rh, xR = ox + rh;
          const a = Math.max(xL, op.x - doorHalf), b = Math.min(xR, op.x + doorHalf);
          const before = a - xL, after = xR - b, head = H - doorH;
          if (before > 0.08) addBox(scene, before, H, 0.36, xL + before / 2, fy + H / 2, wzBox, wm);
          if (after > 0.08) addBox(scene, after, H, 0.36, b + after / 2, fy + H / 2, wzBox, wm);
          if (head > 0.08) addBox(scene, b - a, head, 0.36, (a + b) / 2, fy + doorH + head / 2, wzBox, wm);
          addBox(scene, 0.16, doorH, 0.1, a, fy + doorH / 2, wzBox, doorGlow);
          addBox(scene, 0.16, doorH, 0.1, b, fy + doorH / 2, wzBox, doorGlow);
          addBox(scene, b - a, 0.16, 0.1, (a + b) / 2, fy + doorH, wzBox, doorSide);
        };
        buildEndWall(z0, -1); buildEndWall(z1, 1);
        for (const side of [-1, 1]) {
          const wx = ox + side * rh;
          const links = endpoints.filter((p) => Math.abs(p.x - wx) < 0.7);
          if (!links.length) { addBox(scene, 0.24, H, ln, wx, fy + H / 2, zc, wm); continue; }
          const dZ = links[0].z != null ? links[0].z : doorZ;
          const a = Math.max(z0, dZ - doorHalf), b = Math.min(z1, dZ + doorHalf);
          const before = a - z0, after = z1 - b, head = H - doorH;
          if (before > 0.08) addBox(scene, 0.24, H, before, wx, fy + H / 2, z0 + before / 2, wm);
          if (after > 0.08) addBox(scene, 0.24, H, after, wx, fy + H / 2, b + after / 2, wm);
          if (head > 0.08) addBox(scene, 0.24, head, b - a, wx, fy + doorH + head / 2, (a + b) / 2, wm);
          addBox(scene, 0.1, doorH, 0.16, wx, fy + doorH / 2, a, doorGlow);
          addBox(scene, 0.1, doorH, 0.16, wx, fy + doorH / 2, b, doorGlow);
          addBox(scene, 0.1, 0.16, b - a, wx, fy + doorH, (a + b) / 2, doorSide);
        }
        addBox(scene, 0.06, 0.07, Math.max(2, ln * 0.72), ox - rh + 0.3, fy + 1.12, zc, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
        addBox(scene, 0.06, 0.07, Math.max(2, ln * 0.72), ox + rh - 0.3, fy + 1.12, zc, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
        // Structural bays, acoustic ceiling panels and wall skirting visually
        // divide the room without changing the encounter/navigation footprint.
        for(let z=-hd+1.5;z<hd-1;z+=3.6){
          addBox(g,rh*2,.16,.22,0,fy+H-.19,z,trimMat);
          for(const x of [-rh*.62,rh*.62])addBox(g,.84,.06,.76,x,fy+H-.31,z,glowPick(palette.light));
        }
        for(const side of [-1,1])if(localTheme!=='parking'&&localTheme!=='subway'){
          for(let z=-hd+1.6;z<hd-1;z+=3.1){
            if(side===(idx%2?1:-1)&&Math.abs(z)<2.2)continue;
            addBox(g,.13,H,.18,side*(rh-.18),fy+H/2,z,trimMat);
            addBox(g,.045,.16,2.75,side*(rh-.2),fy+.12,z+.6,chromeMat);
          }
          signAt(localTheme==='office'?'RECEPTION':localTheme==='hotel'?'GUEST ROOMS':'DIRECTORY',side*(rh-.32),fy+2.45,hd*.62,2.45,.58,palette.accent,side>0?-Math.PI/2:Math.PI/2,g);
        }
        const pl1 = new THREE.PointLight(roomPal.light, 12, 24, 2); pl1.position.set(ox, fy + H - 0.55, zc + 2); scene.add(pl1);
        const pl2 = new THREE.PointLight(roomPal.accent, 10, 22, 2); pl2.position.set(ox, fy + H - 0.55, zc - 2); scene.add(pl2);
        const areaWord = layout.areas && layout.areas[idx] && layout.areas[idx].name
          ? layout.areas[idx].name.replace(/^the /i, '').toUpperCase().slice(0, 16)
          : ['SUITE', 'OFFICE', 'GALLERY'][idx % 3];
        signAt(areaWord, ox, fy + H - 0.75, z0 + 0.05, 3.8, 0.95, pick(), 0);
      }
      (layout.transitions || []).forEach((tr) => {
        const hw = tr.halfW || 2.15, y0 = tr.y0 || 0, y1 = tr.y1 || 0;
        const steps = tr.steps || 12, sloped = Math.abs(y1 - y0) > 0.2;
        const tread = new THREE.MeshStandardMaterial({ color: roomPal.floor, roughness: 0.74, metalness: 0.16 });
        if (tr.axis === 'z') {
          const za = tr.z0, zb = tr.z1, lo = Math.min(za, zb), hi = Math.max(za, zb), len = hi - lo, mid = (lo + hi) * 0.5;
          const xc = tr.x;
          if (sloped) {
            for (let k = 0; k < steps; k++) {
              const top = y0 + (y1 - y0) * ((k + 1) / steps);
              const zz = lo + (k + 0.5) * len / steps;
              addBox(scene, hw * 2, 0.2, len / steps + (sloped?.005:0), xc, top - 0.1, zz, tread);
              if (k % 3 === 0 || k === steps - 1) addBox(scene, hw * 2 - 0.3, 0.035, len / steps - 0.02, xc, top + 0.015, zz, concreteTop);
            }
          } else {
            addBox(scene, hw * 2, 0.18, len + 0.35, xc, y0 - 0.09, mid, tread);
          }
          for (const s of [-1, 1]) {
            const xx = xc + s * (hw - 0.08);
            addBox(scene, 0.07, 0.07, len + 0.2, xx, y0 + 0.96, mid, chromeMat);
            addBox(scene, 0.07, 0.07, len + 0.2, xx, y1 + 0.96, mid, chromeMat);
            for (let k = 0; k <= 4; k++) {
              const tt = k / 4, zz = lo + len * tt, yy = y0 + (y1 - y0) * tt;
              addBox(scene, 0.08, 1.0, 0.08, xx, yy + 0.5, zz, chromeMat);
            }
          }
          for (const [pz, py] of [[za, y0], [zb, y1]]) {
            for (const s of [-1, 1]) addBox(scene, 0.14, doorH, 0.12, xc + s * (hw - 0.04), py + doorH / 2, pz, doorGlow);
            addBox(scene, hw * 2 - 0.08, 0.14, 0.12, xc, py + doorH, pz, doorGlow);
          }
          return;
        }
        if (!Number.isFinite(tr.x) || !Number.isFinite(tr.x1)) return;
        const zc = Number.isFinite(tr.z0) ? tr.z0 : doorZ;
        const xa = tr.x, xb = tr.x1, lo = Math.min(xa, xb), hi = Math.max(xa, xb);
        const len = hi - lo, mid = (lo + hi) * 0.5;
        if (sloped) {
          for (let k = 0; k < steps; k++) {
            const top = y0 + (y1 - y0) * ((k + 1) / steps);
            const xc = lo + (k + 0.5) * len / steps;
            addBox(scene, len / steps + (sloped?.005:0), 0.2, hw * 2, xc, top - 0.1, zc, tread);
            if (k % 3 === 0 || k === steps - 1) addBox(scene, len / steps - 0.02, 0.035, hw * 2 - 0.3, xc, top + 0.015, zc, concreteTop);
          }
        } else {
          addBox(scene, len + 0.35, 0.18, hw * 2, mid, y0 - 0.09, zc, tread);
        }
        for (const s of [-1, 1]) {
          const zz = zc + s * (hw - 0.08);
          addBox(scene, len + 0.2, 0.07, 0.07, mid, y0 + 0.96, zz, chromeMat);
          addBox(scene, len + 0.2, 0.07, 0.07, mid, y1 + 0.96, zz, chromeMat);
          for (let k = 0; k <= 4; k++) {
            const tt = k / 4, xx = lo + len * tt, yy = y0 + (y1 - y0) * tt;
            addBox(scene, 0.08, 1.0, 0.08, xx, yy + 0.5, zz, chromeMat);
          }
        }
        for (const [px, py] of [[xa, y0], [xb, y1]]) {
          for (const s of [-1, 1]) addBox(scene, 0.12, doorH, 0.14, px, py + doorH / 2, zc + s * (hw - 0.04), doorGlow);
          addBox(scene, 0.12, 0.14, hw * 2 - 0.08, px, py + doorH, zc, doorGlow);
        }
      });
    } else {
    // ---------- legacy forward indoor chain (street pitches) ----------
    const rooms = Array.isArray(layout.rooms) && layout.rooms.length ? layout.rooms : [
      { z0: 14, z1: 37 }, { z0: -7, z1: 14 }, { z0: -31, z1: -7 },
    ];
    const rh = layout.roomHalf || 7.4, H = layout.roomHeight || 4.4;
    const doorHalf = layout.doorHalf || 2.25, doorH = layout.doorH || 3.1;
    const wallMats = rooms.map((rm, i) => new THREE.MeshStandardMaterial({
      color: new THREE.Color(roomPal.wall).lerp(new THREE.Color(roomPal.trim), 0.12 + (i % 2) * 0.12).getHex(),
      roughness: 0.86, metalness: 0.08,
    }));
    const floorMats = rooms.map((rm, i) => new THREE.MeshStandardMaterial({
      color: new THREE.Color(roomPal.floor).lerp(new THREE.Color(roomPal.trim), 0.14 + (i % 2) * 0.08).getHex(),
      roughness: 0.74, metalness: 0.16,
    }));
    const trimMat = new THREE.MeshStandardMaterial({ color: roomPal.trim, roughness: 0.42, metalness: 0.45 });
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x0e0b16, roughness: 0.9, metalness: 0.04 });
    const doorGlow = new THREE.MeshBasicMaterial({ color: roomPal.accent, toneMapped: false });
    const doorSide = new THREE.MeshBasicMaterial({ color: roomPal.side, toneMapped: false });

    const shellH = H + maxFy + 0.4;
    const wallFull = (side) => {
      // continuous outer shell so the camera never sees out of the rooms, tall
      // enough to cover every stacked floor.
      addBox(scene, 0.36, shellH, len + 1.2, side * (rh + 0.18), shellH / 2 - 0.1, zMid, new THREE.MeshStandardMaterial({ color: roomPal.bg, roughness: 0.92, metalness: 0.05 }));
      addBox(scene, 0.22, 0.5, len, side * (rh - 0.02), H * 0.5 + 0.35, zMid, trimMat);
    };
    yOff = 0; wallFull(-1); wallFull(1);

    for (const [idx, rm] of rooms.entries()) {
      yield;
      const zc = (rm.z0 + rm.z1) * 0.5, ln = rm.z1 - rm.z0;
      const fy = Number.isFinite(rm.floorY) ? rm.floorY : (floorYs[idx] || 0);
      yOff = fy;
      // floor / ceiling / inner side walls
      addBox(scene, rh * 2, 0.16, ln, 0, -0.08, zc, floorMats[idx]);
      addBox(scene, rh * 2 + 0.5, 0.22, ln, 0, H + 0.11, zc, ceilMat);
      addBox(scene, 0.24, H, ln, -(rh - 0.12), H / 2, zc, wallMats[idx]);
      addBox(scene, 0.24, H, ln, (rh - 0.12), H / 2, zc, wallMats[idx]);
      // dado rail + skirting strips
      const accentMat = new THREE.MeshBasicMaterial({ color: (STREET_PALETTES[idx % STREET_PALETTES.length][0] || roomPal.accent), toneMapped: false });
      addBox(scene, 0.08, 0.06, ln - 1.2, -(rh - 0.27), 1.08, zc, accentMat);
      addBox(scene, 0.08, 0.06, ln - 1.2, (rh - 0.27), 1.08, zc, accentMat);
      addBox(scene, 0.12, 0.16, ln - 0.4, -(rh - 0.26), 0.08, zc, trimMat);
      addBox(scene, 0.12, 0.16, ln - 0.4, (rh - 0.26), 0.08, zc, trimMat);
      // wall panels: dark inset boards + framed neon art panels
      for (const side of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const pz = zc + (k ? 1 : -1) * Math.min(4.8, ln * 0.24);
          addBox(scene, 0.06, 1.9, 2.9, side * (rh - 0.3), 2.25, pz, new THREE.MeshStandardMaterial({ color: 0x0f0c18, roughness: 0.7, metalness: 0.25 }));
          addBox(scene, 0.04, 0.1, 2.6, side * (rh - 0.35), 3.2, pz, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
          addBox(scene, 0.04, 0.1, 2.6, side * (rh - 0.35), 1.3, pz, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
        }
      }
      // ceiling light rails + fixtures
      for (const lx of [-rh * 0.46, 0, rh * 0.46]) {
        addBox(scene, 0.12, 0.08, ln * 0.62, lx, H - 0.05, zc, darkMetal);
        addBox(scene, 0.72, 0.07, 1.8, lx, H - 0.1, zc - ln * 0.18, new THREE.MeshBasicMaterial({ color: roomPal.light, toneMapped: false }));
        addBox(scene, 0.72, 0.07, 1.8, lx, H - 0.1, zc + ln * 0.18, new THREE.MeshBasicMaterial({ color: roomPal.light, toneMapped: false }));
      }
      const pl1 = new THREE.PointLight(roomPal.light, 12, 17, 2);
      pl1.position.set(-rh * 0.35, H - 0.55 + fy, zc + ln * 0.2);
      scene.add(pl1);
      const pl2 = new THREE.PointLight(roomPal.accent, 10, 16, 2);
      pl2.position.set(rh * 0.35, H - 0.55 + fy, zc - ln * 0.2);
      scene.add(pl2);
      // room sign above the far doorway / on the far wall (procedural area name)
      const areaWord = layout.areas && layout.areas[idx] && layout.areas[idx].name
        ? layout.areas[idx].name.replace(/^the /i, '').toUpperCase().slice(0, 16)
        : ['SUITE', 'OFFICE', 'GALLERY', 'ARCADE', 'VIP', 'LOUNGE'][(idx + Math.abs(seed)) % 6];
      signAt(areaWord, 0, H - 0.75, zc - ln * 0.34, 3.6, 0.9, pick(), 0);
      // side neon sign visible at an angle
      signAt(signWords[(idx + Math.abs(seed)) % signWords.length], idx % 2 ? (rh - 0.52) : -(rh - 0.52), 2.75, zc, 2.6, 0.7, pick(), idx % 2 ? -Math.PI / 2 : Math.PI / 2);
      yOff = 0;
    }

    // Connected stairwells/corridors between the area floors.
    if (transitions.length) {
      for (const rm of rooms) if (!Number.isFinite(rm.floorY)) rm.floorY = 0;
      transitions.forEach((tr, i) => buildTransition(tr, i, {
        indoor: true, floorMats, wallMats, trimMat, glowMat: doorGlow, ceilMat, H, rh, doorH, stepGlow: doorSide,
      }));
    }
    // room dividers with door openings (legacy flat layouts without transitions)
    for (let i = 0; i < (transitions.length ? 0 : rooms.length - 1); i++) {
      const z = rooms[i].z0;
      const wm = wallMats[i];
      const segW = rh - doorHalf;
      addBox(scene, segW, H, 0.36, -(rh + doorHalf) / 2, H / 2, z, wm);
      addBox(scene, segW, H, 0.36, (rh + doorHalf) / 2, H / 2, z, wm);
      addBox(scene, doorHalf * 2, H - doorH, 0.36, 0, doorH + (H - doorH) / 2, z, wm);
      // lit door frame
      for (const sx of [-1, 1]) {
        addBox(scene, 0.16, doorH, 0.52, sx * (doorHalf + 0.03), doorH / 2, z, trimMat);
        addBox(scene, 0.06, doorH - 0.3, 0.56, sx * (doorHalf - 0.06), doorH / 2, z, doorGlow);
        addBox(scene, 0.2, 0.12, 0.54, sx * (doorHalf + 0.03), doorH + 0.05, z, doorSide);
      }
      addBox(scene, doorHalf * 2 + 0.34, 0.18, 0.54, 0, doorH + 0.02, z, trimMat);
      addBox(scene, doorHalf * 2 - 0.2, 0.05, 0.56, 0, doorH - 0.09, z, doorGlow);
      // floor threshold strip (thin, below the shots)
      addBox(scene, doorHalf * 2, 0.025, 0.5, 0, 0.012, z, new THREE.MeshBasicMaterial({ color: roomPal.accent, toneMapped: false }));
    }
    // near and far end walls on their own floor levels
    yOff = floorYs[0] || 0;
    addBox(scene, rh * 2 + 0.8, H + 0.4, 0.4, 0, (H + 0.4) / 2 - 0.1, zNear + 0.2, wallMats[0]);
    yOff = floorYs[2] || 0;
    addBox(scene, rh * 2 + 0.8, H + 0.4, 0.4, 0, (H + 0.4) / 2 - 0.1, zFar - 0.2, wallMats[wallMats.length - 1]);
    // shutter door + big sign on the far wall
    addBox(scene, 4.6, 3.0, 0.18, 0, 1.5, zFar + 0.06, darkMetal);
    for (let y = 0.35; y < 2.9; y += 0.32) addBox(scene, 4.4, 0.06, 0.22, 0, y, zFar + 0.05, chromeMat);
    signAt('ROOF ACCESS', 0, H - 0.7, zFar + 0.08, 4.0, 1.0, roomPal.accent, 0);
    yOff = 0;
    }
  } else {
    // ---------- outdoor arcade street ----------
    scene.background = new THREE.Color(P.sky != null ? P.sky : 0x070314);
    scene.fog = new THREE.Fog(0x140a28, 46, 240);
    scene.add(new THREE.HemisphereLight(0x9a6bff, 0x1a0a2e, 1.15));
    const sun = new THREE.DirectionalLight(0xffd0b0, 1.9);
    sun.position.set(-18, 48, 44);
    scene.add(sun);
    const cool = new THREE.DirectionalLight(0x7fb8ff, 0.65);
    cool.position.set(22, 26, 8);
    scene.add(cool);

    // road, sidewalks, curbs
    addBox(scene, roadHalf * 2, 0.12, len, 0, -0.06, zMid, asphalt);
    for (const side of [-1, 1]) {
      const swW = edge - roadHalf;
      addBox(scene, swW, 0.16, len, side * (roadHalf + swW / 2), 0, zMid, sidewalkMat);
      addBox(scene, 0.24, 0.2, len, side * roadHalf, 0.02, zMid, curbMat);
    }
    for (let z = zNear - 4; z > zFar + 2; z -= 5.2) {
      if (Math.abs(z + 11.5) < 2.8 || Math.abs(z - 22.2) < 2.8) continue;
      addBox(scene, 0.14, 0.03, 2.3, 0, 0.02, z, laneMat);
    }
    for (const cz of [zNear - 19.8, zFar + 24.5]) {
      for (let i = -3; i <= 3; i++) addBox(scene, 0.72, 0.025, 2.6, i * 1.35, 0.022, cz, whitePaint);
    }

    // storefront buildings on both sides, same city-kit facade as every other
    // outside building so the facade system never changes between areas.
    let bIdx = 0;
    for (const side of [-1, 1]) {
      for (let z = zNear - 2.5; z > zFar + 2; z -= 6.8 + rand() * 1.6) {
        yield;
        const h = 8.5 + rand() * 12.5;
        const wZ = 6.3 + rand() * 1.1;
        const bmat = kit.facade(kit.pickFacade(.42), 6.4, h);
        addBox(scene, 6.4, h, wZ, side * (edge + 3.2), h * 0.5, z, bmat);
        const awnCol = pick();
        addBox(scene, 0.95, 0.16, wZ - 0.9, side * (edge - 0.48), 2.85 + (bIdx % 2) * 0.2, z,
          new THREE.MeshStandardMaterial({ color: awnCol, roughness: 0.5, metalness: 0.2, emissive: awnCol, emissiveIntensity: 0.35 }));
        addBox(scene, 0.08, 1.65, wZ - 2.0, side * (edge - 0.05), 1.35, z,
          new THREE.MeshStandardMaterial({ color: 0xffe2b0, roughness: 0.4, metalness: 0.1, emissive: 0xffca7a, emissiveIntensity: 0.75 }));
        const word = signWords[(bIdx + (side > 0 ? 3 : 0)) % signWords.length];
        const col = streetNeon[bIdx % streetNeon.length];
        signAt(word, side * (edge - 0.12), 4.5 + (bIdx % 3) * 0.75, z, 4.1, 1.02, col, side > 0 ? -Math.PI / 2 : Math.PI / 2);
        bIdx++;
      }
    }

    // end of the street: cross wall, neon board, blockade truck
    addBox(scene, edge * 2 + 8, 13, 2.4, 0, 6.5, zFar - 1.6, new THREE.MeshStandardMaterial({ color: 0x141026, roughness: 0.85, metalness: 0.1 }));
    addBox(scene, 6.4, 2.15, 2.6, 0, 1.1, zFar + 3.3, darkMetal);
    addBox(scene, 6.5, 0.5, 2.7, 0, 0.98, zFar + 3.3, new THREE.MeshStandardMaterial({ color: 0xffb15c, roughness: 0.5, metalness: 0.2, emissive: 0xff7a2a, emissiveIntensity: 0.35 }));
    signAt(signWords[(Math.abs(seed) + 1) % signWords.length] + ' ARCADE', 0, 7.6, zFar + 0.05, 12.5, 3.1, streetNeon[1 % streetNeon.length], 0);

    // streetlights + cones
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6a2a, roughness: 0.6, metalness: 0.1, emissive: 0xff4a1a, emissiveIntensity: 0.3 });
    for (const side of [-1, 1]) {
      for (let z = zNear - 12; z > zFar + 6; z -= 10.5) {
        const lx = side * (edge + 0.15), lz = z + (rand() - 0.5) * 1.4;
        addBox(scene, 0.14, 5.2, 0.14, lx, 2.6, lz, chromeMat);
        addBox(scene, 3.9, 0.14, 0.28, lx - Math.sign(lx) * 1.95, 5.2, lz, chromeMat);
        const lampCol = pick();
        addBox(scene, 0.5, 0.08, 0.2, lx - Math.sign(lx) * 3.65, 5.1, lz, new THREE.MeshBasicMaterial({ color: lampCol, toneMapped: false }));
        const pl = new THREE.PointLight(lampCol, 11, 16, 2);
        pl.position.set(lx - Math.sign(lx) * 3.55, 4.7, lz);
        scene.add(pl);
      }
    }
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? -1 : 1;
      const cx = side * (roadHalf + 0.55 + rand() * 0.5);
      const cz = zNear - 14 - i * 7.6 - rand() * 2.0;
      if (cz < zFar + 4) continue;
      addBox(scene, 0.34, 0.62, 0.34, cx, 0.31, cz, coneMat);
      addBox(scene, 0.2, 0.12, 0.2, cx, 0.68, cz, whitePaint);
    }

    // elevated decks and connecting transitions for stacked street areas
    yOff = 0;
    for (let s = 0; s < 3; s++) {
      const fy = floorYs[s] || 0;
      if (fy <= 0.05) continue;
      const band = floorBands && floorBands[s];
      if (!band) continue;
      const [z0, z1] = band, zc = (z0 + z1) * 0.5, dz = z1 - z0;
      addBox(scene, edge * 2, 0.24, dz, 0, fy - 0.12, zc, sidewalkMat);
      addBox(scene, roadHalf * 2, 0.05, dz, 0, fy + 0.005, zc, asphalt);
      for (const sx of [-1, 1]) {
        addBox(scene, 0.18, 0.16, dz, sx * (edge - 0.25), fy + 0.08, zc, new THREE.MeshBasicMaterial({ color: streetNeon[s % streetNeon.length], toneMapped: false }));
        addBox(scene, 0.07, 0.07, dz, sx * (edge - 0.2), fy + 1.02, zc, chromeMat);
        for (let k = 0; k <= 6; k++) {
          const zz = z0 + (k / 6) * dz;
          addBox(scene, 0.09, 1.0, 0.09, sx * (edge - 0.2), fy + 0.5, zz, chromeMat);
          if (k === 0 || k === 3 || k === 6) addBox(scene, 0.45, fy, 0.45, sx * (roadHalf + 2.6), fy * 0.5, zz, concreteMat);
        }
      }
    }
    transitions.forEach((tr, i) => buildTransition(tr, i, {
      indoor: false, glowMat: new THREE.MeshBasicMaterial({ color: streetNeon[i % streetNeon.length], toneMapped: false }), stepGlow: streetNeon[i % streetNeon.length],
    }));
    if (Array.isArray(layout.areas)) {
      layout.areas.forEach((a, idx) => {
        const fy = floorYs[idx] || 0;
        const zc = ((a.zMin || 0) + (a.zMax || 0)) * 0.5;
        const word = String(a.name || '').replace(/^the /i, '').toUpperCase().slice(0, 15);
        if (word) signAt(word, (idx % 2 ? 1 : -1) * (edge - 0.12), fy + 5.15, zc, 4.2, 1.0, streetNeon[idx % streetNeon.length], idx % 2 ? -Math.PI / 2 : Math.PI / 2);
      });
    }

    // rain only - no free-floating sky cars over the street
    const rain = kit.addRain(scene, { count: 850, xHalf: 15, yMax: 32, zNear: 38, zFar: -36, opacity: 0.2, len: 1.1, wind: 1.8, speedMin: 26, speedMax: 42 });
    out.rain = rain;
    if (rain && rain.userData && typeof rain.userData.tick === 'function') out.updaters.push(rain.userData.tick);
  }

  // ---------- cover props (shared; placed from layout.covers) ----------
  const carMats = [0x8c2f4f, 0x1f5f78, 0x8a6a22, 0x3a4f8a, 0x5a3a78];
  function addCar(c,variant){
    const g=createUrbanVehicle({color:carMats[variant%carMats.length],variant:variant%3});
    // Parked cars use the chase asset but keep the existing gameplay cover
    // envelope (low body, with the cabin scaled to avoid a false bullet shield).
    g.scale.setScalar(.98);g.position.set(c.x,c.y||0,c.z);g.rotation.y=c.rot||0;scene.add(g);
  }
  function addCrates(c,variant){
    const g=new THREE.Group(),lower=cargoCrate(variant%2?0x485348:0x655444,1.55,.54,.95),upper=cargoCrate(variant%2?0x39424b:0x564347,1.30,.38,.84);
    upper.position.set(.04,.54,.02);g.add(lower,upper);
    g.position.set(c.x,c.y||0,c.z);g.rotation.y=c.rot||0;scene.add(g);
  }
  function addBarrier(c) {
    const band = indoors ? new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }) : null;
    const g = buildTemporaryBarrier(band);
    if(c.insertionWall){
      const bounds=new THREE.Box3().setFromObject(g);
      g.scale.y=c.wallHeight/(bounds.max.y-bounds.min.y);
      for(const mesh of g.children)mesh.position.y-=bounds.min.y;
    }
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addDumpster(c) {
    const g = new THREE.Group();
    const green = new THREE.MeshStandardMaterial({ color: 0x1f3a34, roughness: 0.7, metalness: 0.35 });
    addBox(g, 1.85, 0.86, 1.0, 0, 0.47, 0, green);
    addBox(g, 1.95, 0.1, 1.08, 0, 0.95, 0, darkMetal);
    addBox(g, 1.5, 0.1, 0.06, 0, 0.55, 0.53, chromeMat);
    addBox(g, 1.2, 0.16, 0.04, 0, 0.72, 0.52, new THREE.MeshBasicMaterial({ color: indoors ? pick() : 0xffd166, toneMapped: false }));
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addPillar(c) {
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x27303c, roughness: 0.72, metalness: 0.25 });
    if(c.wallLength){
      const x=c.wallSide*(.54+c.wallLength/2);
      addBox(g,c.wallLength,3.6,.36,x,1.8,0,concreteMat);
      addBox(g,c.wallLength,.22,.41,x,.11,0,darkMetal);
      addBox(g,c.wallLength,.13,.42,x,2.8,0,chromeMat);
      addBox(g,c.wallLength,.045,.44,x,2.69,0,new THREE.MeshBasicMaterial({color:0x99e6df}));
      addBox(g,1.15,1.13,.95,0,3.035,0,stone);
      for(let i=1;i<c.wallLength;i+=1.4)addBox(g,.036,3.6,.39,c.wallSide*(.54+i),1.8,0,darkMetal);
    }
    addBox(g, 1.15, 2.35, 0.95, 0, 1.18, 0, stone);
    addBox(g, 1.3, 0.14, 1.08, 0, 2.4, 0, darkMetal);
    addBox(g, 1.28, 0.22, 1.06, 0, 0.11, 0, darkMetal);
    const vent=ventilationUnit(.48,.35,.09);vent.position.set(0,.61,.51);g.add(vent);
    addBox(g, 0.94, 0.06, 0.05, 0, 1.35, 0.49, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addAdStand(c, variant) {
    const g = new THREE.Group();
    const accent = pick();
    const frame = new THREE.MeshStandardMaterial({ color: 0x1a1d28, roughness: 0.45, metalness: 0.65 });
    addBox(g, 1.36, 0.07, 0.5, 0, 0.035, 0, frame);
    for (const sx of [-0.56, 0.56]) addBox(g, 0.07, 0.92, 0.07, sx, 0.48, 0, chromeMat);
    addBox(g, 1.16, 0.8, 0.09, 0, 0.6, 0.08, new THREE.MeshBasicMaterial({ color: accent, toneMapped: false }), -0.1);
    addBox(g, 1.03, 0.58, 0.04, 0, 0.62, 0.15, new THREE.MeshStandardMaterial({ color: 0xf7ecd2, roughness: 0.48, metalness: 0.05 }), -0.1);
    addBox(g, 0.72, 0.08, 0.03, 0, 0.48, 0.2, new THREE.MeshBasicMaterial({ color: 0x1a1410, toneMapped: false }), -0.1);
    addBox(g, 0.44, 0.06, 0.03, -0.2, 0.68, 0.2, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }), -0.1);
    addBox(g, 0.8, 0.05, 0.35, 0, 1.0, 0.02, chromeMat);
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addPlanter(c, variant = 0) {
    const g = new THREE.Group();
    addBox(g, 1.5, 0.68, 0.7, 0, 0.34, 0, concreteMat);
    addBox(g, 1.6, 0.09, 0.8, 0, 0.72, 0, concreteTop);
    addBox(g, 1.32, 0.08, 0.56, 0, 0.78, 0, new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.95, metalness: 0.02 }));
    const leaf = new THREE.MeshStandardMaterial({ color: variant % 2 ? 0x2b5c46 : 0x376b4f, roughness: 0.86, metalness: 0.02 });
    addBox(g, 1.2, 0.18, 0.5, 0, 0.88, 0, leaf);
    addBox(g, 0.78, 0.1, 0.38, 0.1, 0.97, 0, leaf);
    addBox(g, 1.54, 0.07, 0.06, 0, 0.58, 0.36, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addFoundation(c) {
    const g = new THREE.Group();
    const concrete = new THREE.MeshStandardMaterial({ color: 0x3d4652, roughness: 0.86, metalness: 0.08 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x252d38, roughness: 0.5, metalness: 0.6 });
    addBox(g, 1.36, 0.3, 1.08, 0, 0.15, 0, concrete);
    addBox(g, 0.94, 2.0, 0.82, 0, 1.3, 0, concrete);
    addBox(g, 1.1, 0.18, 0.98, 0, 2.38, 0, darkMetal);
    addBox(g, 1.14, 0.16, 1.02, 0, 0.34, 0, steel);
    for (const sx of [-0.48, 0.48]) addBox(g, 0.08, 2.0, 0.86, sx, 1.3, 0, steel);
    addBox(g, 0.98, 0.09, 0.86, 0, 1.65, 0, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
    addBox(g, 0.98, 0.12, 0.86, 0, 0.55, 0, indoors
      ? new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false })
      : new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.6, metalness: 0.2, emissive: 0x8a5a12, emissiveIntensity: 0.3 }));
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addDesk(c, variant) {
    const g = new THREE.Group();
    const accent = pick();
    addBox(g, 2.0, 0.08, 0.86, 0, 0.74, 0, woodMat);
    addBox(g, 0.13, 0.72, 0.78, -0.86, 0.36, 0, darkMetal);
    addBox(g, 0.13, 0.72, 0.78, 0.86, 0.36, 0, darkMetal);
    addBox(g, 1.62, 0.5, 0.07, 0, 0.46, 0.38, new THREE.MeshStandardMaterial({ color: 0x241a16, roughness: 0.75, metalness: 0.1 }));
    addBox(g, 0.52, 0.32, 0.05, 0.3, 0.57, 0.43, new THREE.MeshBasicMaterial({ color: accent, toneMapped: false }));
    addBox(g, 0.58, 0.05, 0.34, 0.3, 0.34, 0.3, darkMetal);
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addCounter(c, variant) {
    const g = new THREE.Group();
    const accent = pick();
    addBox(g, 2.25, 0.94, 0.62, 0, 0.47, 0, new THREE.MeshStandardMaterial({ color: 0x231c2e, roughness: 0.62, metalness: 0.22 }));
    addBox(g, 2.34, 0.08, 0.7, 0, 0.98, 0, chromeMat);
    addBox(g, 2.0, 0.08, 0.05, 0, 0.68, 0.33, new THREE.MeshBasicMaterial({ color: accent, toneMapped: false }));
    addBox(g, 0.44, 0.2, 0.3, -0.62, 0.86, -0.05, darkMetal);
    addBox(g, 0.3, 0.14, 0.04, -0.62, 0.88, 0.11, new THREE.MeshBasicMaterial({ color: pick(), toneMapped: false }));
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addSofa(c, variant) {
    const g = new THREE.Group();
    const fmat = new THREE.MeshStandardMaterial({ color: variant % 2 ? 0x3d2a52 : 0x263b52, roughness: 0.9, metalness: 0.02 });
    addBox(g, 2.0, 0.38, 0.86, 0, 0.2, 0, fabricMat);
    addBox(g, 1.86, 0.22, 0.72, 0, 0.45, 0.04, fmat);
    addBox(g, 2.0, 0.58, 0.24, 0, 0.62, -0.36, fmat);
    addBox(g, 0.24, 0.52, 0.86, -0.98, 0.4, 0, fmat);
    addBox(g, 0.24, 0.52, 0.86, 0.98, 0.4, 0, fmat);
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addShelf(c, variant) {
    const g = new THREE.Group();
    const accent = pick();
    addBox(g, 1.7, 1.0, 0.1, 0, 0.5, -0.18, darkMetal);
    addBox(g, 0.1, 1.0, 0.44, -0.8, 0.5, 0, darkMetal);
    addBox(g, 0.1, 1.0, 0.44, 0.8, 0.5, 0, darkMetal);
    for (const sy of [0.26, 0.56, 0.86]) addBox(g, 1.6, 0.06, 0.42, 0, sy, 0, woodMat);
    for (let k = 0; k < 5; k++) {
      const bw = 0.16 + rand() * 0.12;
      addBox(g, bw, 0.22, 0.3, -0.6 + k * 0.3, 0.4 + (k % 2) * 0.3, 0.02, new THREE.MeshStandardMaterial({ color: pick(), roughness: 0.6, metalness: 0.15, emissive: accent, emissiveIntensity: 0.08 }));
    }
    g.position.set(c.x, c.y || 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }

  const impactCovers=[...parkedCars],carCovers=[...parkedCars];
  for (const [i, c] of (layout.coversLocal || layout.covers || []).entries()) {
    yield;
    if(layout.train)continue;
    const start=scene.children.length;
    if(layout.sgFlight&&c.kind==='crates')addBarrier(c);
    else if (c.kind === 'car') {addCar(c,i);carCovers.push(...scene.children.slice(start));}
    else if (c.kind === 'crates') addCrates(c, i);
    else if (c.kind === 'barrier') addBarrier(c);
    else if (c.kind === 'dumpster') addDumpster(c);
    else if (c.kind === 'pillar') addPillar(c);
    else if (c.kind === 'adstand') addAdStand(c, i);
    else if (c.kind === 'planter') addPlanter(c, i);
    else if (c.kind === 'foundation') addFoundation(c);
    else if (c.kind === 'desk') addDesk(c, i);
    else if (c.kind === 'counter') addCounter(c, i);
    else if (c.kind === 'sofa') addSofa(c, i);
    else if (c.kind === 'shelf') addShelf(c, i);
    else addCrates(c, i);
    impactCovers.push(...scene.children.slice(start));
  }
  worldScene.userData.impactCovers=impactCovers;
  worldScene.userData.carCoverMeshes=carCovers;

  // Background/fog belong to the real Scene, not the rotated stage group.
  if (worldScene) {
    if (scene.background != null) worldScene.background = scene.background;
    if (scene.fog) worldScene.fog = scene.fog;
  }
  const ground=stageRoot.getObjectByName('urban-ground');
  if(ground&&!layout.rooftop){
    stageRoot.add(new THREE.HemisphereLight(0xc2dcf6,0x908885,1.22));
    yield;
    yield* fillDistrictSteps(ground,null,layout.rooms||[],String(layout.id||'street'));
    // The perimeter lanes are on the district grid beyond the room bounds.
    // Keep the combat roadway and evacuation routes clear.
    const {spacing}=ground.userData;
    for(const side of [-1,1]){
      const limit=side>0?layout.bounds.xMax:-layout.bounds.xMin;
      const lane=side*(Math.ceil((limit+17)/spacing)*spacing+2);
      const vehicle=createUrbanVehicle({kind:'sedan',color:side>0?0x56727a:0x945c4e});
      vehicle.rotation.y=side>0?Math.PI:0;ground.add(vehicle);
      const traffic=(_,clock)=>{
        const d=clock*12+side*50;
        vehicle.position.set(lane,.02,side*((d+360)%360-180));
        for(const w of vehicle.userData.wheels||[])w.spin.rotation.x=-d/w.radius;
      };
      traffic(0,0);out.updaters.push(traffic);
    }
    if(worldScene.fog?.isFog)worldScene.fog.far=Math.max(340,worldScene.fog.far);
  }
  yield;
  motion?.reset();
  yield* finishEnvironmentSteps(stageRoot);
  yield;
  separateCoplanarWalls(stageRoot);
  return out;
}
