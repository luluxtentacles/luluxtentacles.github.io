// Dedicated Virtua Cop arcade street stage. Not a sniper district: road,
// storefronts both sides, real cover pieces aligned to VCOP_LAYOUT, streetlights,
// neon signs and a closed end blockade. One scene per district theme.
import * as THREE from 'three';
import { VCOP_LAYOUT, mulberry32 } from './config.js?v=sv32';
import { makeCityKit } from './city-kit.js?v=sv32';

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const THEME_BY_LOC = {
  avenue: 'avenue', rooftop: 'rooftop', tower: 'tower', docks: 'docks',
  bridge: 'bridge', skyline: 'bridge', bazaar: 'avenue', metro: 'tower',
};

function addBox(parent, w, h, d, x, y, z, mat, ry) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (ry) m.rotation.y = ry;
  parent.add(m);
  return m;
}

export function buildVcopStage(scene, locId) {
  const layout = VCOP_LAYOUT;
  const seed = hashStr('vcop-' + locId) ^ 0x51a6e5c3;
  const rand = mulberry32(seed);
  const kit = makeCityKit(seed, THEME_BY_LOC[locId] || 'avenue');
  const P = kit.P || {};
  const neon = P.neon && P.neon.length ? P.neon : [0xff4fd8, 0x4fe6ff, 0xffd166, 0xb388ff, 0xff6a5a, 0x6bf0d0];
  const pick = () => neon[Math.floor(rand() * neon.length)];
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  const out = { decor: [], updaters: [] };

  scene.background = new THREE.Color(P.sky != null ? P.sky : 0x070314);
  scene.fog = new THREE.Fog(0x140a28, 46, 240);

  scene.add(new THREE.HemisphereLight(0x9a6bff, 0x1a0a2e, 1.15));
  const sun = new THREE.DirectionalLight(0xffd0b0, 1.9);
  sun.position.set(-18, 48, 44);
  scene.add(sun);
  const cool = new THREE.DirectionalLight(0x7fb8ff, 0.65);
  cool.position.set(22, 26, 8);
  scene.add(cool);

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

  const zNear = layout.zNear, zFar = layout.zFar, roadHalf = layout.roadHalf, edge = layout.sidewalkEdge;
  const len = zNear - zFar, zMid = (zNear + zFar) * 0.5;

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
  for (const cz of [22.2, -11.5]) {
    for (let i = -3; i <= 3; i++) addBox(scene, 0.72, 0.025, 2.6, i * 1.35, 0.022, cz, whitePaint);
  }

  // storefront buildings on both sides with lit window atlases, awnings and neon signs
  const signWords = ['ARCADE', 'HOTEL', 'RAMEN', '24H', 'PAWN', 'CLUB', 'NEON', 'TAXI'];
  function facadeMaps(variant) {
    const cells = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) cells.push(rand() < 0.46 ? Math.floor(rand() * neon.length) : -1);
    const drawCell = (g, w, h, emissive) => {
      g.fillStyle = emissive ? '#000000' : ['#150d2a', '#120b22', '#1a1030', '#0e0d20'][variant % 4];
      g.fillRect(0, 0, w, h);
      const cw = w / 4, ch = h / 7;
      for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) {
        const ci = cells[r * 4 + c];
        const x = c * cw + 5, y = r * ch + 4, ww = cw - 10, hh = ch - 9;
        if (emissive) {
          if (ci < 0) continue;
          g.fillStyle = hex(neon[ci % neon.length]);
          g.fillRect(x + 2, y + 2, ww - 4, hh - 4);
        } else {
          g.fillStyle = 'rgba(4,4,10,0.75)'; g.fillRect(x, y, ww, hh);
          if (ci >= 0) { g.fillStyle = hex(neon[ci % neon.length]); g.globalAlpha = 0.78; g.fillRect(x + 2, y + 2, ww - 4, hh - 4); g.globalAlpha = 1; }
        }
      }
      if (!emissive) { g.fillStyle = 'rgba(0,0,0,0.35)'; for (let r = 0; r <= 7; r++) g.fillRect(0, r * ch, w, 2); }
    };
    return {
      map: kit.tex(128, 256, (g, w, h) => drawCell(g, w, h, false)),
      em: kit.tex(128, 256, (g, w, h) => drawCell(g, w, h, true)),
    };
  }
  let bIdx = 0;
  for (const side of [-1, 1]) {
    for (let z = zNear - 2.5; z > zFar + 2; z -= 7.6) {
      const h = 8.5 + rand() * 12.5;
      const wZ = 6.9 + rand() * 0.45;
      const { map, em } = facadeMaps(bIdx);
      const bmat = new THREE.MeshStandardMaterial({
        map: map || null, emissiveMap: em || null, color: map ? 0xffffff : 0x1a1236,
        emissive: 0xffffff, emissiveIntensity: map ? 1.05 : 0.35, roughness: 0.82, metalness: 0.12,
      });
      addBox(scene, 6.4, h, wZ, side * (edge + 3.2), h * 0.5, z, bmat);
      const awnCol = neon[(bIdx + 1) % neon.length];
      addBox(scene, 0.95, 0.16, wZ - 0.9, side * (edge - 0.48), 2.85 + (bIdx % 2) * 0.2, z,
        new THREE.MeshStandardMaterial({ color: awnCol, roughness: 0.5, metalness: 0.2, emissive: awnCol, emissiveIntensity: 0.35 }));
      addBox(scene, 0.08, 1.65, wZ - 2.0, side * (edge - 0.05), 1.35, z,
        new THREE.MeshStandardMaterial({ color: 0xffe2b0, roughness: 0.4, metalness: 0.1, emissive: 0xffca7a, emissiveIntensity: 0.75 }));
      const word = signWords[(bIdx + (side > 0 ? 3 : 0)) % signWords.length];
      const col = neon[bIdx % neon.length];
      const signTex = kit.tex(384, 96, (g, w, hh) => {
        g.fillStyle = 'rgba(6,4,14,0.92)'; g.fillRect(0, 0, w, hh);
        g.strokeStyle = hex(col); g.lineWidth = 4; g.strokeRect(5, 5, w - 10, hh - 10);
        g.font = 'bold 56px "Trebuchet MS", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = hex(col); g.shadowBlur = 18; g.fillStyle = '#fff3fa';
        g.fillText(word, w / 2, hh / 2 + 3);
      });
      const signMat = signTex
        ? new THREE.MeshBasicMaterial({ map: signTex, transparent: true, toneMapped: false, side: THREE.DoubleSide })
        : new THREE.MeshBasicMaterial({ color: col, toneMapped: false, side: THREE.DoubleSide });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.02), signMat);
      sign.position.set(side * (edge - 0.12), 4.5 + (bIdx % 3) * 0.75, z);
      sign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(sign);
      bIdx++;
    }
  }

  // end of the street: cross wall, neon board, blockade truck
  addBox(scene, edge * 2 + 8, 13, 2.4, 0, 6.5, zFar - 1.6, new THREE.MeshStandardMaterial({ color: 0x141026, roughness: 0.85, metalness: 0.1 }));
  addBox(scene, 6.4, 2.15, 2.6, 0, 1.1, zFar + 3.3, darkMetal);
  addBox(scene, 6.5, 0.5, 2.7, 0, 0.98, zFar + 3.3, new THREE.MeshStandardMaterial({ color: 0xffb15c, roughness: 0.5, metalness: 0.2, emissive: 0xff7a2a, emissiveIntensity: 0.35 }));
  const endTex = kit.tex(512, 128, (g, w, h) => {
    g.fillStyle = 'rgba(6,4,14,0.92)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4fe6ff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
    g.font = 'bold 62px "Trebuchet MS", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#ff4fd8'; g.shadowBlur = 22; g.fillStyle = '#fff3fa';
    g.fillText('VESPER ARCADE', w / 2, h / 2 + 4);
  });
  const endMat = endTex
    ? new THREE.MeshBasicMaterial({ map: endTex, transparent: true, toneMapped: false, side: THREE.DoubleSide })
    : new THREE.MeshBasicMaterial({ color: 0xff4fd8, toneMapped: false, side: THREE.DoubleSide });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 3.1), endMat);
  board.position.set(0, 7.6, zFar + 0.05);
  scene.add(board);

  // cover props aligned to the authored enemy spots
  function addCar(c, variant) {
    const g = new THREE.Group();
    const cols = [0x8c2f4f, 0x1f5f78, 0x8a6a22, 0x3a4f8a, 0x5a3a78];
    const bodyMat = new THREE.MeshStandardMaterial({ color: cols[variant % cols.length], roughness: 0.38, metalness: 0.55 });
    addBox(g, 1.88, 0.46, 4.05, 0, 0.56, 0, bodyMat);
    addBox(g, 1.78, 0.22, 3.9, 0, 0.3, 0, wheelMat);
    addBox(g, 1.52, 0.26, 1.95, 0, 0.89, -0.12, glassMat);
    addBox(g, 1.44, 0.05, 1.72, 0, 1.05, -0.12, bodyMat);
    for (const wx of [-0.96, 0.96]) for (const wz of [-1.28, 1.28]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.24, 10), wheelMat);
      wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.29, wz); g.add(wh);
    }
    for (const hx of [-0.6, 0.6]) {
      addBox(g, 0.32, 0.12, 0.06, hx, 0.62, 2.04, new THREE.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }));
      addBox(g, 0.3, 0.1, 0.05, hx, 0.64, -2.03, new THREE.MeshBasicMaterial({ color: 0xff3348, toneMapped: false }));
    }
    addBox(g, 1.9, 0.06, 0.12, 0, 0.36, 2.03, chromeMat);
    g.position.set(c.x, 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addCrates(c, variant) {
    const g = new THREE.Group();
    const matA = new THREE.MeshStandardMaterial({ color: variant % 2 ? 0x39463a : 0x4a4032, roughness: 0.82, metalness: 0.12 });
    const matB = new THREE.MeshStandardMaterial({ color: variant % 2 ? 0x2b3440 : 0x3b3540, roughness: 0.78, metalness: 0.2 });
    addBox(g, 1.5, 0.54, 0.95, 0, 0.27, 0, matA);
    addBox(g, 1.28, 0.38, 0.84, 0.05, 0.73, 0.03, matB);
    addBox(g, 0.62, 0.5, 0.68, 0.98, 0.25, 0.08, matA);
    addBox(g, 1.54, 0.06, 0.99, 0, 0.54, 0, chromeMat);
    addBox(g, 1.32, 0.06, 0.88, 0.05, 0.92, 0.03, chromeMat);
    g.position.set(c.x, 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addBarrier(c) {
    const g = new THREE.Group();
    addBox(g, 2.2, 0.82, 0.42, 0, 0.41, 0, concreteMat);
    addBox(g, 2.26, 0.1, 0.46, 0, 0.87, 0, concreteTop);
    addBox(g, 2.2, 0.15, 0.43, 0, 0.62, 0, new THREE.MeshStandardMaterial({ color: 0xff8a3c, roughness: 0.55, metalness: 0.12, emissive: 0xff6a20, emissiveIntensity: 0.32 }));
    g.position.set(c.x, 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  function addDumpster(c) {
    const g = new THREE.Group();
    const green = new THREE.MeshStandardMaterial({ color: 0x1f3a34, roughness: 0.7, metalness: 0.35 });
    addBox(g, 1.85, 0.86, 1.0, 0, 0.47, 0, green);
    addBox(g, 1.95, 0.1, 1.08, 0, 0.95, 0, darkMetal);
    addBox(g, 1.5, 0.1, 0.06, 0, 0.55, 0.53, chromeMat);
    addBox(g, 1.2, 0.16, 0.04, 0, 0.72, 0.52, new THREE.MeshBasicMaterial({ color: 0xffd166, toneMapped: false }));
    g.position.set(c.x, 0, c.z); g.rotation.y = c.rot || 0; scene.add(g);
  }
  layout.covers.forEach((c, i) => {
    if (c.kind === 'car') addCar(c, i);
    else if (c.kind === 'crates') addCrates(c, i);
    else if (c.kind === 'barrier') addBarrier(c);
    else addDumpster(c);
  });

  // streetlights + cones + barrels (no collision, just street dressing)
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6a2a, roughness: 0.6, metalness: 0.1, emissive: 0xff4a1a, emissiveIntensity: 0.3 });
  for (const [lx, lz] of [[-6.3, 25], [6.3, 18], [-6.3, 6], [6.3, -2], [-6.3, -14], [6.3, -22]]) {
    addBox(scene, 0.14, 5.2, 0.14, lx, 2.6, lz, chromeMat);
    addBox(scene, 0.75, 0.14, 0.28, lx - Math.sign(lx) * 0.3, 5.2, lz, chromeMat);
    const lampCol = pick();
    addBox(scene, 0.5, 0.08, 0.2, lx - Math.sign(lx) * 0.55, 5.1, lz, new THREE.MeshBasicMaterial({ color: lampCol, toneMapped: false }));
    const pl = new THREE.PointLight(lampCol, 11, 16, 2);
    pl.position.set(lx - Math.sign(lx) * 0.55, 4.7, lz);
    scene.add(pl);
  }
  for (const [cx, cz] of [[-5.9, 24], [-5.9, 23.1], [5.9, 16.5], [5.9, 15.6], [5.6, -10.5], [-5.6, -25.5]]) {
    addBox(scene, 0.34, 0.62, 0.34, cx, 0.31, cz, coneMat);
    addBox(scene, 0.2, 0.12, 0.2, cx, 0.68, cz, whitePaint);
  }

  // sky traffic + rain
  try {
    out.updaters.push(kit.addSkyTraffic(scene, { count: 4, yMin: 25, yMax: 40, xHalf: 14, zNear: 18, zFar: -58, speed: 3.8 }));
  } catch (e) { /* traffic is optional dressing */ }
  const rain = kit.addRain(scene, { count: 850, xHalf: 15, yMax: 32, zNear: 38, zFar: -36, opacity: 0.2, len: 1.1, wind: 1.8, speedMin: 26, speedMax: 42 });
  out.rain = rain;
  if (rain && rain.userData && typeof rain.userData.tick === 'function') out.updaters.push(rain.userData.tick);

  return out;
}
