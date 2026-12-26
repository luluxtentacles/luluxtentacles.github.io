import {profiles} from './orchard-profiles.js?v=1';
// Singapore outside world — the open-air avenue district.
// Built from the Bus 106 route: Orchard Road shophouses and malls, an HDB
// skyline, Raffles Hotel's white colonnade, an SBS Transit double-decker,
// the Singapore Flyer, Supertrees and Marina Bay Sands over the bay.
// Every static part is an InstancedMesh batch, so the whole street is a few
// dozen draw calls instead of thousands of one-off boxes.
import * as THREE from 'three';
import { AVENUE_SPOTS, TAU, mulberry32, REDUCED } from './config.js?v=sv175';
import { AVENUE_STAIR } from './sniper-nav.js?v=sv107';
import { addUrbanGround } from './urban-ground.js?v=sv107';
import { dressDistrict } from './district-detail.js?v=sv107';
import { getQualityTier, qualityCaps } from './quality-tier.js?v=sv175';
import { buildings, streets, lawns } from './orchard-map.js?v=1';

// ---------- small helpers ----------
function canvasTex(w, h, draw) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  let c;
  try { c = document.createElement('canvas'); } catch (e) { return null; }
  if (!c || !c.getContext) return null;
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (!g) return null;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };

// ---------- facade atlases (up to 8 bays x 16 storeys) ----------
// Canvas top = top of the building; bottom row is the ground storey.
const BAYS = REDUCED ? 4 : 8, FLOORS = REDUCED ? 8 : 16;
const FAS = REDUCED ? 256 : 1024, FAH = REDUCED ? 512 : 2048;

function facilityCells(seed) {
  const rand = mulberry32(seed);
  const cells = [];
  for (let i = 0; i < BAYS * FLOORS; i++) {
    cells.push({
      lit: rand() < 0.37, warm: rand() < 0.62, dim: rand() < 0.3,
      ac: rand() < 0.35, tone: Math.floor(rand() * 5), open: rand() < 0.4,
    });
  }
  return cells;
}
const LIT_COLS = ['#ffdca6', '#ffcf8a', '#f4e6c4', '#bfe4f2', '#ffe9c4'];

// Each painter draws in a 128x128 cell space; albedo (emissive=false) and the
// emissive map share the same coordinates so lit windows line up.
function paintFacade(g, w, h, cells, style, emissive) {
  const cw = w / BAYS, ch = h / FLOORS;
  rect(g, 0, 0, w, h, emissive ? '#000000' : '#e7e1d6');
  for (let r = 0; r < FLOORS; r++) {
    const ground = r === FLOORS - 1;
    for (let c = 0; c < BAYS; c++) {
      const cell = cells[r * BAYS + c];
      g.save();
      g.translate(c * cw, r * ch);
      g.scale(cw / 128, ch / 128);
      if (style === 'hdb') {
        if (!emissive) {
          rect(g, 0, 110, 128, 18, 'rgba(26,32,40,.30)');      // corridor band
          rect(g, 0, 105, 128, 5, 'rgba(255,255,255,.30)');
          rect(g, 0, 104, 128, 2, 'rgba(20,26,34,.55)');
          rect(g, 0, 0, 128, 3, 'rgba(20,26,34,.22)');
        }
        for (const wx of [14, 70]) {
          if (!emissive) {
            rect(g, wx - 3, 28, 50, 62, '#3a434c');            // frame
            g.fillStyle = cell.lit ? (cell.warm ? LIT_COLS[cell.tone % 3] : LIT_COLS[3]) : '#2a3b4c';
            g.globalAlpha = cell.lit ? 0.92 : 1; g.fillRect(wx, 31, 44, 56); g.globalAlpha = 1;
            rect(g, wx + 20, 31, 3, 56, '#2b3644');
            rect(g, wx - 4, 89, 52, 4, '#c8c2b4');
            if (cell.ac) rect(g, wx + 6, 94, 34, 12, '#8a9399');
            if (cell.lit) { g.fillStyle = 'rgba(20,26,34,.22)'; g.fillRect(wx, 31, 44, 20); }
          } else if (cell.lit) {
            g.fillStyle = cell.warm ? LIT_COLS[cell.tone % 3] : LIT_COLS[3];
            g.globalAlpha = cell.dim ? 0.35 : 0.85; g.fillRect(wx, 31, 44, 56); g.globalAlpha = 1;
            rect(g, wx + 20, 31, 3, 56, '#000000');
          }
        }
      } else if (style === 'shophouse') {
        if (!emissive) {
          rect(g, 0, 0, 6, 128, 'rgba(20,22,26,.28)');          // pilaster edge
          rect(g, 122, 0, 6, 128, 'rgba(20,22,26,.28)');
          rect(g, 0, 116, 128, 12, 'rgba(26,32,40,.28)');       // cornice
          rect(g, 0, 112, 128, 4, 'rgba(255,255,255,.35)');
          rect(g, 0, 112, 128, 2, 'rgba(20,24,30,.55)');
        }
        const shutter = ['#2f5a5e', '#6b3f34', '#b9ad8c', '#4a5c6e', '#3e5a48'][cell.tone];
        const wy = 22, wh = 84;
        if (!emissive) {
          rect(g, 20, wy - 4, 88, wh + 8, '#2b2a2a');
          for (let s = 0; s < 2; s++) {
            const sx = 24 + s * 44;
            rect(g, sx, wy, 40, wh, shutter);
            for (let k = 6; k < wh; k += 9) rect(g, sx, wy + k, 40, 2, 'rgba(0,0,0,.35)');
          }
          if (cell.lit) { g.fillStyle = cell.warm ? LIT_COLS[0] : LIT_COLS[1]; g.globalAlpha = 0.75; g.fillRect(26, wy + 34, 36, 30); g.globalAlpha = 1; }
          // peranakan transom tile
          rect(g, 34, wy - 16, 60, 10, cell.tone % 2 ? '#2f7d7a' : '#c46a5a');
          for (let k = 0; k < 4; k++) rect(g, 38 + k * 14, wy - 14, 6, 6, '#f0e2c0');
        } else if (cell.lit) {
          g.fillStyle = cell.warm ? LIT_COLS[0] : LIT_COLS[2];
          g.globalAlpha = 0.6; g.fillRect(26, wy + 34, 36, 30); g.globalAlpha = 1;
        }
      } else if (style === 'mall') {
        if (!emissive) {
          rect(g, 0, 0, 128, 10, '#dfe6ec');                  // floor slab
          rect(g, 0, 10, 128, 3, 'rgba(10,16,24,.45)');
          for (const mx of [0, 31, 63, 95, 124]) rect(g, mx, 10, 4, 118, '#9fb0bd');
          g.fillStyle = '#16212c'; g.fillRect(4, 13, 121, 115);
        }
        if (cell.lit) {
          const c1 = cell.warm ? '#ffd9a0' : '#9fe8ff', c2 = cell.tone % 2 ? '#ff8ac8' : '#ffe6b8';
          if (!emissive) { g.fillStyle = c1; g.globalAlpha = 0.82; g.fillRect(8, 18, 114, 102); g.globalAlpha = 1; rect(g, 8, 18, 114, 26, c2); }
          else { g.fillStyle = c1; g.globalAlpha = cell.dim ? 0.4 : 0.9; g.fillRect(8, 18, 114, 102); g.globalAlpha = 1; g.fillStyle = c2; g.fillRect(8, 18, 114, 26); }
        } else if (!emissive) {
          g.fillStyle = '#22384a'; g.fillRect(8, 18, 114, 102);
          g.fillStyle = 'rgba(160,210,240,.22)'; g.fillRect(8, 18, 114, 30);
        }
      } else if (style === 'colonial') {
        if (!emissive) {
          for (let k = 0; k < 4; k++) rect(g, 0, 30 + k * 26, 128, 2, 'rgba(60,54,40,.14)');
          rect(g, 0, 112, 128, 16, 'rgba(60,54,40,.25)');    // verandah floor
          rect(g, 0, 108, 128, 5, 'rgba(255,255,255,.5)');
          for (let k = 2; k < 128; k += 10) rect(g, k, 114, 4, 10, 'rgba(60,54,40,.35)'); // balustrade
        }
        if (ground) {
          if (!emissive) {
            g.fillStyle = '#2e4a3e'; g.beginPath(); g.arc(64, 54, 44, Math.PI, 0); g.rect(20, 54, 88, 54); g.fill();
            g.fillStyle = cell.lit ? '#ffdca6' : '#233540'; g.beginPath(); g.arc(64, 58, 34, Math.PI, 0); g.rect(30, 58, 68, 44); g.fill();
            rect(g, 64, 24, 3, 78, '#2e4a3e');
          } else if (cell.lit) {
            g.fillStyle = '#ffdca6'; g.beginPath(); g.arc(64, 58, 34, Math.PI, 0); g.rect(30, 58, 68, 44); g.fill();
          }
        } else if (!emissive) {
          rect(g, 36, 22, 56, 78, '#2e4a3e');                // shutters
          for (let k = 28; k < 96; k += 7) rect(g, 38, k, 52, 2, 'rgba(0,0,0,.3)');
          if (cell.lit) rect(g, 44, 30, 40, 62, '#ffdca6');
          rect(g, 62, 22, 4, 78, '#243a32');
          rect(g, 30, 100, 68, 5, '#f7f2e4');
        } else if (cell.lit) {
          rect(g, 44, 30, 40, 62, '#ffdca6');
        }
      } else if (style === 'condo') {
        if (!emissive) {
          rect(g, 0, 92, 128, 20, 'rgba(30,36,44,.35)');     // balcony slab
          rect(g, 0, 86, 128, 8, 'rgba(180,215,230,.35)');   // glass rail
          rect(g, 0, 0, 8, 128, 'rgba(30,36,44,.3)');
          rect(g, 10, 22, 108, 62, '#33414d');
          g.fillStyle = cell.lit ? (cell.warm ? '#ffdca6' : '#bfe4f2') : '#263a49';
          g.globalAlpha = cell.lit ? 0.9 : 1; g.fillRect(14, 26, 100, 54); g.globalAlpha = 1;
          rect(g, 62, 26, 4, 54, '#28323c');
        } else if (cell.lit) {
          g.fillStyle = cell.warm ? '#ffdca6' : '#bfe4f2';
          g.globalAlpha = cell.dim ? 0.4 : 0.9; g.fillRect(14, 26, 100, 54); g.globalAlpha = 1;
          rect(g, 62, 26, 4, 54, '#000000');
        }
      } else { // tower
        if (!emissive) {
          g.fillStyle = '#16212c'; g.fillRect(0, 0, 128, 128);
          rect(g, 0, 0, 128, 5, '#a9b8c4');
          for (const mx of [0, 32, 64, 96, 125]) rect(g, mx, 0, 3, 128, '#8a9aa8');
        }
        const cols = 3, rows = 2, pw = 38, ph = 52;
        for (let ry = 0; ry < rows; ry++) for (let cx = 0; cx < cols; cx++) {
          const piece = cells[((r * BAYS + c) * 37 + ry * cols + cx) % cells.length];
          const x = 6 + cx * 40, y = 10 + ry * 58;
          if (!emissive) {
            g.fillStyle = piece.lit ? (piece.warm ? '#ffe2b0' : '#bfe4f2') : '#1d3040';
            g.globalAlpha = piece.lit ? 0.85 : 1; g.fillRect(x, y, pw - 2, ph); g.globalAlpha = 1;
          } else if (piece.lit) {
            g.fillStyle = piece.warm ? '#ffe2b0' : '#bfe4f2';
            g.globalAlpha = piece.dim ? 0.35 : 0.8; g.fillRect(x, y, pw - 2, ph); g.globalAlpha = 1;
          }
        }
      }
      // Keep frame shadows and blinds registered across both passes.
      if (style === 'mall' || style === 'tower') {
        const mall = style === 'mall';
        const x = mall ? 8 : 4, y = mall ? 18 : 9;
        const width = 128 - 2*x;
        const shadow = g.createLinearGradient(0,y,0,122);
        shadow.addColorStop(0,'rgba(4,10,17,.72)');
        shadow.addColorStop(.13,'rgba(4,10,17,.15)');
        shadow.addColorStop(.66,'rgba(5,14,24,.04)');
        shadow.addColorStop(1,'rgba(5,12,18,.56)');
        rect(g,x,y,width,122-y,shadow);
        const frame = emissive ? '#000' : '#344452';
        for(let j=0;j<3;j++){
          const left=x+j*width/3;
          const pane=cells[(r*BAYS+c+j*7)%cells.length];
          if(pane.open){
            for(let k=0;k<4+pane.tone*3;k++)
              rect(g,left,y+k*3,width/3,2,emissive?'rgba(0,0,0,.67)':'rgba(168,173,167,.76)');
          }
          rect(g,left,y,3,122-y,frame);
          if(!emissive) rect(g,left+3,y,1,122-y,'#a9b9bf');
        }
        rect(g,x,122,width,4,frame);
        if(!emissive) rect(g,0,126,128,2,'#96a5ac');
      }
      if(style==='tower'||style==='mall'){
        const rnd=mulberry32(291+r*57+c);
        for(let pane=0;pane<3;pane++){
          const x=8+pane*38;
          const shade=emissive?'rgba(0,0,0,.82)':'rgba(13,25,36,.72)';
          const y=85+rnd()*18;
          rect(g,x,y,32,3,shade);
          rect(g,x+3,y-13,14,11,shade);
          rect(g,x+8,y-2,3,3,shade);
          if(rnd()<.5)rect(g,x+24,y-22,6,22,shade);
          if(!emissive)rect(g,x,24,31,2,'rgba(231,246,255,.34)');
        }
      }
      if(!emissive){
        const noise=mulberry32(1931+r*BAYS+c);
        for(let j=0;j<90;j++) rect(g,noise()*128,noise()*128,1,1+noise()*4,'rgba(9,18,31,.065)');
      }
      g.restore();
    }
  }
}

const _facadeTex = new Map();
function facadeAtlas(style) {
  if (_facadeTex.has(style)) return _facadeTex.get(style);
  const cells = facilityCells(0x5161 + style.charCodeAt(0) * 977 + style.length);
  const map = canvasTex(FAS, FAH, (g, w, h) => paintFacade(g, w, h, cells, style, false));
  const emissive = canvasTex(FAS, FAH, (g, w, h) => paintFacade(g, w, h, cells, style, true));
  const out = { map, emissive };
  _facadeTex.set(style, out);
  return out;
}

const _facadeMat = new Map();
function facadeMaterial(style) {
  if (_facadeMat.has(style)) return _facadeMat.get(style);
  const tex = facadeAtlas(style);
  const glassy = style === 'mall' || style === 'tower';
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: glassy ? 0.42 : 0.82,
    metalness: glassy ? 0.35 : 0.05,
    map: tex.map,
    emissive: 0xffffff,
    emissiveMap: tex.emissive,
    emissiveIntensity: glassy ? 0.52 : 0.68,
  });
  if (tex.map && tex.emissive) {
    // Per-instance tiling: bays by building width, storeys by building height.
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_INSTANCING
          vec3 sgSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          float span = abs(normal.x) > .5 ? sgSize.z : sgSize.x;
          vec2 modules = max(vec2(1.), floor(vec2(span / 3.2, sgSize.y / 3.3) + .5));
          float seed = dot(instanceMatrix[3].xz, vec2(.317,.583)) + dot(normal.xz,vec2(.27,.61));
          vec2 sgUv = (uv * modules + vec2(floor(fract(seed)*${BAYS}.),0.)) / vec2(${BAYS}.,${FLOORS}.);
          #ifdef USE_MAP
            vMapUv = sgUv;
          #endif
          #ifdef USE_EMISSIVEMAP
            vEmissiveMapUv = sgUv;
          #endif
        #endif`);
    };
  }
  _facadeMat.set(style, mat);
  return mat;
}

// ---------- sign + shopfront textures ----------
const _signCache = new Map();
function signMaterial(text, color) {
  const key = text + '|' + color;
  if (_signCache.has(key)) return _signCache.get(key);
  const map = canvasTex(512, 128, (g, w, h) => {
    rect(g, 0, 0, w, h, '#0c1016');
    g.strokeStyle = color; g.lineWidth = 7; g.strokeRect(7, 7, w - 14, h - 14);
    g.fillStyle = color; g.font = '700 52px Arial, Helvetica, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 3);
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  });
  const mat = new THREE.MeshBasicMaterial({ map, color: map ? 0xffffff : 0xdfe7ee, toneMapped: false });
  _signCache.set(key, mat);
  return mat;
}

const SHOP_SCHEMES = [
  ['#ffcf8a', '#6e3c1c', '#2a1f18'],
  ['#9fe8ff', '#1c4a5e', '#122430'],
  ['#ff9ac2', '#5e1c3c', '#2a1220'],
  ['#b9f2b0', '#245a3a', '#14261c'],
];
const _shopMats = [];
function shopMaterial(variant) {
  const i = ((variant % SHOP_SCHEMES.length) + SHOP_SCHEMES.length) % SHOP_SCHEMES.length;
  if (_shopMats[i]) return _shopMats[i];
  const [glow, deep, trim] = SHOP_SCHEMES[i];
  const map = canvasTex(256, 192, (g, w, h) => {
    rect(g, 0, 0, w, h, trim);
    const grad = g.createLinearGradient(0, 34, 0, h);
    grad.addColorStop(0, '#47545b'); grad.addColorStop(0.55, '#24313b'); grad.addColorStop(1, '#0c1016');
    g.fillStyle = grad; g.fillRect(10, 38, w - 20, h - 50);
    rect(g, 0, 0, w, 34, '#151b23');
    g.fillStyle=glow;
    g.font='bold 17px sans-serif';
    g.fillText(['KOPI','ATELIER','LOTUS','VERDE'][i],12,23);
    const seed=mulberry32(i*93+1);
    for(let shelf=0;shelf<3;shelf++){
      const y=87+shelf*32;
      rect(g,14,y,137,4,'#a88762');
      for(let k=0;k<13;k++){
        const height=6+seed()*17;
        rect(g,18+k*10,y-height,7,height,['#b7aa88','#80473b','#66807a','#dbba74'][Math.floor(seed()*4)]);
      }
    }
    for(let k=0;k<4;k++)rect(g,22+58*k,51,38,3,'#fce6b4');
    for(let k=0;k<50;k++)rect(g,10+k*4,38,3,138,'rgba(169,204,219,.14)');
    rect(g, 186, 10, 48, 14, glow);
    for (let k = 0; k < 4; k++) rect(g, 20 + k * 58, 44, 4, h - 58, trim);
    rect(g, w * 0.62, 70, 46, h - 82, '#0a0e13');
    rect(g, w * 0.62 + 4, 74, 38, h - 92, deep);
    rect(g, 10, h - 12, w - 20, 6, 'rgba(0,0,0,.5)');
  });
  const mat = new THREE.MeshBasicMaterial({ map, color: map ? 0xffffff : 0x9aa9b8, toneMapped: false });
  _shopMats[i] = mat;
  return mat;
}

// ---------- instanced batch ----------
const _geo = {};
function unitGeo(kind) {
  if (_geo[kind]) return _geo[kind];
  if (kind === 'box') _geo[kind] = new THREE.BoxGeometry(1, 1, 1);
  else if (kind === 'slim') _geo[kind] = new THREE.CylinderGeometry(.5,.5,1,6);
  else if (kind === 'cyl') _geo[kind] = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  else if (kind === 'cone') _geo[kind] = new THREE.ConeGeometry(0.5, 1, 10);
  else if (kind === 'sphere') _geo[kind] = new THREE.IcosahedronGeometry(0.5, 1);
  else if (kind === 'plane') _geo[kind] = new THREE.PlaneGeometry(1, 1);
  else if (kind === 'torus') _geo[kind] = new THREE.TorusGeometry(1, 0.04, 8, 40);
  return _geo[kind];
}

class Batch {
  constructor() { this.buckets = new Map(); }
  add(kind, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, color = null) {
    const key = kind + '|' + mat.uuid;
    let b = this.buckets.get(key);
    if (!b) { b = { kind, mat, items: [], tinted: false }; this.buckets.set(key, b); }
    if (color != null) b.tinted = true;
    b.items.push([x, y, z, sx, sy, sz, ry, rx, rz, color]);
  }
  flush(parent) {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (const b of this.buckets.values()) {
      const mesh = new THREE.InstancedMesh(unitGeo(b.kind), b.mat, b.items.length);
      mesh.name = 'sg-' + b.kind;
      b.items.forEach((it, i) => {
        o.position.set(it[0], it[1], it[2]);
        o.scale.set(it[3], it[4], it[5]);
        o.rotation.set(it[7], it[6], it[8], 'YXZ');
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
        if (b.tinted) mesh.setColorAt(i, c.setHex(it[9] == null ? 0xffffff : it[9]));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
  }
}

// ---------- light rain for the tropical night ----------
function addRain(scene, o) {
  const count = Math.max(40, Math.round(o.count));
  const drops = [];
  const pos = new Float32Array(count * 6);
  const rand = mulberry32(0x7a1f);
  for (let i = 0; i < count; i++) {
    drops.push({
      x: (rand() - 0.5) * o.xHalf * 2, y: rand() * o.yMax,
      z: o.zFar + rand() * (o.zNear - o.zFar),
      speed: o.speedMin + rand() * (o.speedMax - o.speedMin),
      len: o.len * (0.62 + rand() * 0.85),
    });
  }
  const geo = new THREE.BufferGeometry();
  const attr = new THREE.BufferAttribute(pos, 3);
  attr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  const mat = new THREE.LineBasicMaterial({
    color: 0xcfe8ff, transparent: true, opacity: o.opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const rain = new THREE.LineSegments(geo, mat);
  rain.frustumCulled = false;
  function write() {
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i], j = i * 6, k = d.len / d.speed;
      pos[j] = d.x; pos[j + 1] = d.y; pos[j + 2] = d.z;
      pos[j + 3] = d.x - o.wind * k; pos[j + 4] = d.y + d.len; pos[j + 5] = d.z;
    }
    attr.needsUpdate = true;
  }
  function tick(dt) {
    const step = Math.min(dt || 0.016, 0.06);
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      d.y -= d.speed * step;
      d.x += o.wind * step;
      if (d.y < 0) d.y += o.yMax;
      if (d.x > o.xHalf) d.x -= o.xHalf * 2; else if (d.x < -o.xHalf) d.x += o.xHalf * 2;
    }
    write();
  }
  write();
  rain.userData.tick = tick;
  scene.add(rain);
  return rain;
}

// ---------- Singapore sky backdrop ----------
function makeSkyTexture() {
  return canvasTex(768, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#04121e');
    sky.addColorStop(0.3, '#0b2440');
    sky.addColorStop(0.52, '#2c2658');
    sky.addColorStop(0.68, '#7a3a6e');
    sky.addColorStop(0.79, '#e0606a');
    sky.addColorStop(0.86, '#ffb070');
    sky.addColorStop(0.925, '#2a1240');
    sky.addColorStop(1, '#10061f');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const fx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const fy = Math.abs(Math.sin(i * 78.233) * 12345.6789) % 1;
      if (fy > 0.55) continue;
      g.fillStyle = `rgba(235,235,255,${(0.2 + fx * 0.5).toFixed(2)})`;
      g.fillRect(fx * w, fy * h * 0.6, fx > 0.9 ? 2 : 1, fx > 0.9 ? 2 : 1);
    }
    // low sun sinking behind the bay
    const cx = w * 0.5, cy = h * 0.72, R = h * 0.12;
    const sg = g.createLinearGradient(0, cy - R, 0, cy + R);
    sg.addColorStop(0, '#fff1a0'); sg.addColorStop(0.5, '#ff9a5c'); sg.addColorStop(1, '#ff4f7a');
    g.fillStyle = sg; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
    const haze = g.createLinearGradient(0, h * 0.3, 0, h * 0.9);
    haze.addColorStop(0, 'rgba(255,120,120,0)');
    haze.addColorStop(0.7, 'rgba(255,150,130,.22)');
    haze.addColorStop(1, 'rgba(255,150,130,0)');
    g.fillStyle = haze; g.fillRect(0, h * 0.3, w, h * 0.6);
  });
}

// ---------- the district ----------
const ROW_START = 150, ROW_STEP = 11.6, ROW_N = 26;
const HEIGHTS = [18, 30, 15, 26, 34, 16, 28, 22];
const TINTS = {
  hdb: [0xf3cfc0, 0xcfe4d8, 0xf5e6b8, 0xc9ddf0, 0xe2cfe6, 0xf6f1e8, 0xd7e3c4, 0xf0d9b8],
  shophouse: [0xe9b6a0, 0x9fc9c1, 0xe7d39b, 0xb9c8e8, 0xe3b6c8, 0xc8d8a8, 0xf0c98b, 0xd6b3e0],
  mall: [0xe4eef6, 0xd9e8f2, 0xeef3f4, 0xcfe0ec],
  colonial: [0xfbf8f0, 0xf6f1e4],
  condo: [0xdfe6ea, 0xe8dcd4, 0xd6e0e4],
  tower: [0xb7c7d6, 0xcfd9e4, 0xa9bccd],
};
const NEON = [0xff4fd8, 0x4fe6ff, 0xffd166, 0xb388ff, 0xff6a5a, 0x6bf0d0];
const SIGNS = [
  ['ORCHARD RD', '#ffb347'], ['ION', '#4fe6ff'], ['PARAGON', '#ffd166'], ['RAFFLES HOTEL', '#ffcf8a'],
  ['LUCKY PLAZA', '#ff6ad5'], ['SUNTEC CITY', '#6bf0d0'], ['MARINA BAY', '#5fe0ff'], ['TANGS', '#ffb15c'],
  ['LAU PA SAT', '#ff8a7a'], ['SBS 106', '#7fe08a'], ['KOPI', '#ffd9a0'], ['LION CITY', '#b388ff'],
];

// ---------- outdoor sections: same corridor, different stretch + obstacle pack ----------
const SIGN_COLS = ['#ffb347', '#4fe6ff', '#ffd166', '#ffcf8a', '#ff6ad5', '#6bf0d0', '#5fe0ff', '#ffb15c'];
const signSet = (texts) => texts.map((t, i) => [t, SIGN_COLS[i % SIGN_COLS.length]]);
const EXPANSION_GATES = {
  concourse: 'MARINA SQUARE', canal: 'CLARKE QUAY', foundry: 'JURONG', datahub: 'ONE NORTH',
  terminal: 'NORTHLINE', skyport: 'CHANGI AIRPORT', glassgarden: 'GARDENS BY THE BAY',
  archive: 'BRAS BASAH', estate: 'TOA PAYOH',
};
const SECTIONS = {
  orchard: {
    shift: 0, seed: 0, expansion: false, signs: SIGNS,
    gates: [[-72, 'ORCHARD ROAD', '#ffb347'], [-142, 'MARINA BAY', '#5fe0ff']], mrt: 'MRT ORCHARD',
    bg: 0x0a0c1e, fog: [0x231a48, 130, 640], hemi: 0x8ea0ff, ground: 0x1a1426, sun: 0xffd2b0,
  },
  docks: {
    shift: 5, seed: 11, expansion: false,
    signs: signSet(['KEPPEL', 'HARBOURFRONT', 'PSA', 'VIVOCITY', 'SENTOSA', 'TUAS', 'FERRY', 'BERTH 9', 'COLD STORE', 'DOCKYARD', 'PORT', 'SINGAPORE']),
    gates: [[-72, 'KEPPEL ROAD', '#7fe6ff'], [-142, 'HARBOURFRONT', '#ffb347']], mrt: 'MRT HARBOURFRONT',
    bg: 0x050c1c, fog: [0x0e1c38, 110, 600], hemi: 0x8fb4ff, ground: 0x101828, sun: 0xffd8b8,
  },
  bridge: {
    shift: 9, seed: 23, expansion: false,
    signs: signSet(['HELIX', 'ESPLANADE', 'MERLION', 'CAVENAGH', 'ANDERSON', 'BOAT QUAY', 'CLARKE QUAY', 'MARINA', 'RIVER', 'CITY HALL', 'RAFFLES', 'SINGAPORE']),
    gates: [[-72, 'HELIX BRIDGE', '#ff8fd0'], [-142, 'MARINA BAY', '#5fe0ff']], mrt: 'MRT CITY HALL',
    bg: 0x0a0620, fog: [0x241844, 120, 620], hemi: 0xa08cff, ground: 0x17122c, sun: 0xffd2c2,
  },
  bazaar: {
    shift: 2, seed: 37, expansion: false,
    signs: signSet(['LAU PA SAT', 'MAXWELL', 'CHINATOWN', 'TEKKA', 'HAWKER', 'SATAY', 'LAKSA', 'TEH TARIK', 'DIM SUM', 'BAK KUT TEH', 'DURIAN', 'PASAR']),
    gates: [[-72, 'CHINATOWN', '#ffb347'], [-142, 'TELOK AYER', '#ff8a7a']], mrt: 'MRT CHINATOWN',
    bg: 0x10061a, fog: [0x2a1236, 100, 560], hemi: 0xffa87a, ground: 0x140a20, sun: 0xffc48a,
  },
  thaiembassy: {
    shift: 0, seed: 77, expansion: false, osm: true,
    signs: signSet(['ROYAL THAI EMBASSY', 'ORCHARD RD', 'SHAW HOUSE', 'FAR EAST', 'LIAT TOWERS', 'SHAW CENTRE', 'YOTEL', 'THAI PAVILION', 'ORCHARD', 'TANGS', 'SINGAPORE', 'LION CITY']),
    gates: [[-72, 'ORCHARD ROAD', '#ffb347'], [-142, 'DHOBY GHAUT', '#5fe0ff']], mrt: 'MRT ORCHARD',
    bg: 0x0a0c1e, fog: [0x231a48, 130, 640], hemi: 0x8ea0ff, ground: 0x1a1426, sun: 0xffd2b0,
  },
};
const EXPANSION_SIGNS = {
  concourse: signSet(['SUNTEC', 'MARINA SQUARE', 'CITY HALL', 'RAFFLES CITY', 'BUGIS', 'BRAS BASAH', 'CONCOURSE', 'SINGAPORE']),
  canal: signSet(['CLARKE QUAY', 'ROBERTSON', 'BOAT QUAY', 'KALLANG', 'RIVERSIDE', 'CANAL', 'MARINA', 'SINGAPORE']),
  foundry: signSet(['JURONG', 'TUAS', 'KEPPEL', 'STEELWORKS', 'TURBINE', 'FOUNDRY', 'DOCKYARD', 'SINGAPORE']),
  datahub: signSet(['ONE NORTH', 'PAYA LEBAR', 'FUSIONOPOLIS', 'BIOPOLIS', 'SERVER', 'DATA', 'CLOUD', 'SINGAPORE']),
  terminal: signSet(['JURONG EAST', 'BUONA VISTA', 'LAKESIDE', 'CHINESE GARDEN', 'INTERCHANGE', 'NORTHLINE', 'TERMINAL', 'SINGAPORE']),
  skyport: signSet(['CHANGI', 'JEWEL', 'TERMINAL 3', 'T4', 'CARGO', 'APRON', 'AIRPORT', 'SINGAPORE']),
  glassgarden: signSet(['GARDENS', 'BOTANIC', 'SUPERTREE', 'FLOWER DOME', 'ORCHID', 'CLOUD FOREST', 'FERN', 'SINGAPORE']),
  archive: signSet(['MUSEUM', 'NATIONAL', 'CIVIC', 'BRAS BASAH', 'HERITAGE', 'ARCHIVE', 'GALLERY', 'SINGAPORE']),
  estate: signSet(['HDB', 'TOA PAYOH', 'BISHAN', 'TAMPINES', 'BEDOK', 'ANG MO KIO', 'WOODLANDS', 'SINGAPORE']),
};
for (const [id, signs] of Object.entries(EXPANSION_SIGNS)) {
  SECTIONS[id] = {
    shift: 3 + (id.length % 11), seed: 41 + id.length * 7, expansion: true, signs,
    gates: [[-72, EXPANSION_GATES[id], '#ffb347'], [-142, 'SINGAPORE', '#5fe0ff']],
    mrt: 'MRT ' + id.toUpperCase(),
    bg: 0x0c1220, fog: [0x1c2844, 120, 600], hemi: 0xddebf7, ground: 0x655e5a, sun: 0xe8d6cb,
  };
}

// Obstacle packs are the only per-location geometry: support props under the
// authored elevated spots plus location-specific cover objects.
function addOutsideObstacles(location, add, M) {
  const { matte, gloss, metal, glow, foliage } = M;
  const container = (cx, cz, col, levels = 1) => {
    for (let k = 0; k < levels; k++) {
      const cy = k * 2.6;
      add('box', gloss, cx, cy + 1.3, cz, 2.5, 2.6, 6.0, 0, 0, 0, col);
      add('box', matte, cx, cy + 2.62, cz, 2.56, 0.08, 6.06, 0, 0, 0, 0x0d1220);
      add('box', matte, cx, cy + 1.3, cz + 3.03, 2.2, 0.08, 0.06, 0, 0, 0, 0x9ff0ff);
      add('box', matte, cx, cy + 1.3, cz - 3.03, 2.2, 0.08, 0.06, 0, 0, 0, 0x0d1220);
    }
  };
  if (location === 'docks') {
    container(-9.35, -8.3, 0x2f8fa8, 2);
    container(9.35, -8.3, 0x6b45c9, 2);
    container(-9.6, -1.2, 0xb85a3a, 1);
    container(9.6, 1.0, 0x2f7a5a, 1);
    add('box', matte, -10.2, 0.6, -12.3, 1.8, 1.2, 3.0, 0, 0, 0, 0x222a40);
    add('box', glow, -10.2, 1.23, -10.82, 1.8, 0.05, 0.08, 0, 0, 0, 0xffb15c);
  } else if (location === 'bridge') {
    add('box', gloss, -4.4, 1.45, -2, 2.2, 2.7, 4.6, 0, 0, 0, 0xe6efe0);
    add('box', gloss, -4.4, 2.0, 0.31, 1.7, 0.7, 0.06, 0, 0, 0, 0x1b2b36);
    for (const sx of [-1, 1]) add('box', gloss, -4.4 + sx * 1.11, 2.0, -2, 0.06, 0.7, 2.8, 0, 0, 0, 0x1b2b36);
    for (const wz of [-3.4, 0.6]) for (const dx of [-1.12, 1.12]) {
      add('cyl', matte, -4.4 + dx, 0.5, -2 + wz, 1.0, 0.28, 1.0, 0, 0, Math.PI / 2, 0x14171b);
    }
    for (const sx of [-1, 1]) {
      const px = sx * 6.4;
      for (const [dx, dz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
        add('cyl', metal, px + dx, 1.5, -7 + dz, 0.1, 3.0, 0.1, 0, 0, 0, 0x5a6670);
      }
      add('box', matte, px, 3.12, -7, 1.5, 0.16, 1.5, 0, 0, 0, 0x8d9094);
      add('box', metal, px, 3.55, -7.68, 1.4, 0.06, 0.06, 0, 0, 0, 0x5a6670);
      for (const dx of [-0.68, 0.68]) add('box', metal, px + dx, 3.36, -7.68, 0.05, 0.42, 0.05, 0, 0, 0, 0x5a6670);
    }
    for (const sx of [-1, 1]) add('box', matte, sx * 4.4, 0.07, 3.4, 1.3, 0.14, 6.0, 0, 0, 0, 0x1c2140);
  } else if (location === 'bazaar') {
    const ledge = (cx, top, cz, w, d) => {
      add('box', matte, cx, top - 0.13, cz, w, 0.26, d, 0, 0, 0, 0x6b4a3c);
      add('box', metal, cx, top + 0.45, cz - d / 2 + 0.05, w, 0.05, 0.05, 0, 0, 0, 0x5a6670);
      add('box', metal, cx, top + 0.45, cz + d / 2 - 0.05, w, 0.05, 0.05, 0, 0, 0, 0x5a6670);
      for (const sx of [-1, 1]) add('box', metal, cx + sx * (w / 2 - 0.04), top + 0.22, cz - d / 2 + 0.05, 0.05, 0.5, 0.05, 0, 0, 0, 0x5a6670);
    };
    ledge(-9.75, 3.0, -5.2, 2.5, 2.4);
    ledge(9.75, 3.2, -12.6, 2.5, 2.4);
    ledge(-9.8, 5.4, -11.2, 2.4, 2.2);
    add('box', gloss, 8.95, 2.12, 1.2, 2.3, 0.16, 2.8, 0, 0, 0, 0xc8447a);
    for (const dz of [-1.25, 1.25]) for (const dx of [7.95, 9.95]) {
      add('cyl', metal, dx, 1.05, 1.2 + dz, 0.08, 2.1, 0.08, 0, 0, 0, 0x5a6670);
    }
    add('box', matte, 8.95, 0.5, 1.2, 1.1, 0.9, 2.4, 0, 0, 0, 0x8d9094);
  } else if (SECTIONS[location]?.expansion) {
    add('box', matte, 0, 3.35, -13.6, 22.2, 0.3, 2.6, 0, 0, 0, 0x8d9094);
    add('box', metal, 0, 4.45, -14.87, 21.8, 0.06, 0.06, 0, 0, 0, 0x5a6670);
    for (let x = -10.6; x <= 10.61; x += 1.77) add('box', metal, x, 4.0, -14.87, 0.06, 0.9, 0.06, 0, 0, 0, 0x5a6670);
    add('box', glow, 0, 3.36, -12.28, 21.4, 0.05, 0.07, 0, 0, 0, 0xffe0b0);
    for (const sx of [-1, 1]) add('box', matte, sx * 9.9, 1.6, -13.6, 0.4, 3.2, 0.4, 0, 0, 0, 0x343d47);
  } else if (location === 'thaiembassy') {
    const lawn=surface("turf",3,4);
    const pavers=surface("paving",17,13);
    add('plane',pavers,-52.5,.003,38,82,62,1,0,-Math.PI/2);
    shadeSurface(lawn,0);shadeSurface(pavers,0);
    // Embassy forecourt between Orchard Road and the embassy steps (top y = 0).
    add('box', matte, -52.5, -0.035, 38, 82, 0.07, 62, 0, 0, 0, 0xbdb5a4);
    add('box', matte, -50, -0.012, 40, 80, 0.04, 6.0, 0, 0, 0, 0x4b5156);
    for(const side of [-1,1]){
      for(const x of [-28,-48,-68,-85]){
        const z=40+side*16;
        add('plane',lawn,x,.025,z,15,19,1,0,-Math.PI/2);
        for(const edge of [-1,1])add('box',matte,x,.045,z+9.45*edge,15,.09,.12,0,0,0,0x979789);
        add('box',foliage,x,.32,z+side*8.6,14,.58,1.35,0,0,0,0x284738);
      }
    }
    // Compound wall along the pavement with a gate gap at z 34..46.
    for (const [z0, z1] of [[8, 33.4], [46.6, 68]]) {
      const mid = (z0 + z1) / 2, len = z1 - z0;
      add('box', matte, -13.0, 0.9, mid, 0.35, 1.8, len, 0, 0, 0, 0xe6dfcf);
      add('box', matte, -13.0, 1.86, mid, 0.5, 0.12, len, 0, 0, 0, 0x2f5a4a);
    }
    // Gate pillars (top y = 3.1) carry the elevated pillar spots.
    for (const z of [34, 46]) {
      add('box', matte, -13.0, 1.49, z, 0.9, 2.98, 0.9, 0, 0, 0, 0xf1ead8);
      add('box', matte, -13.0, 3.04, z, 1.1, 0.12, 1.1, 0, 0, 0, 0x2f5a4a);
      add('box', glow, -12.46, 2.9, z, 0.06, 0.26, 0.36, 0, 0, 0, 0xffd166);
    }
    // Guard house at the gate (roof top y = 2.8) carries the roof spot.
    add('box', matte, -18, 1.4, 60, 2.4, 2.8, 3.0, 0, 0, 0, 0xe4dccb);
    add('box', gloss, -18, 2.0, 61.52, 1.4, 0.8, 0.05, 0, 0, 0, 0x1b2b36);
    add('box', matte, -18, 2.73, 60, 2.8, 0.14, 3.4, 0, 0, 0, 0x2f5a4a);
    // Flags in front of the embassy steps: Thai tricolour red-white-blue-white-red.
    for (const z of [34, 40, 46]) {
      add('cyl', metal, -88.5, 4.2, z, 0.1, 8.4, 0.1, 0, 0, 0, 0xcfd3d8);
      for (let k = 0; k < 5; k++) {
        const col = k === 0 || k === 4 ? 0xa5192e : k === 2 ? 0x1b2a5e : 0xf4f5f8;
        add('box', matte, -87.6, 8.0 - k * 0.2, z, 1.6, 0.2, 0.06, 0, 0, 0, col);
      }
    }
    // Gate arch + embassy signs; the 09179 bus stop sits at the world origin.
    // Signs sit on the compound wall either side of the gate — nothing spans
    // the opening, so every sightline across the road stays clear.
    add('plane', signMaterial('ROYAL THAI EMBASSY', '#f0c060'), -12.78, 2.42, 20, 6.4, 1.0, 1, Math.PI / 2, 0, 0);
    add('plane', signMaterial('370 ORCHARD ROAD', '#f2ead8'), -12.78, 2.42, 28.4, 3.6, 0.46, 1, Math.PI / 2, 0, 0);
    add('box', matte, -9.3, 2.62, -1.6, 1.9, 0.1, 3.6, 0, 0, 0, 0x8d9094);
    for (const dz of [-1.6, 1.6]) add('box', metal, -9.3, 1.31, -1.6 + dz, 0.08, 2.6, 0.08, 0, 0, 0, 0x5a6670);
    add('box', matte, -9.7, 0.5, -1.6, 0.42, 0.1, 2.6, 0, 0, 0, 0x7d8186);
    add('cyl', metal, -10.2, 1.5, 1.4, 0.1, 3.0, 0.1, 0, 0, 0, 0x5a6670);
    add('box', glow, -10.2, 2.78, 1.4, 0.09, 0.74, 0.62, 0, 0, 0, 0xff9b1c);
    add('plane', signMaterial('BUS 09179', '#ff9b1c'), -10.15, 3.32, 1.4, 1.5, 0.42, 1, Math.PI / 2, 0, 0);

  }
}

// Local station offsets along the same Orchard Road axis, in metres.
export const orchardStations = {thaiembassy:0, avenue:-235};

// Static sun occlusion, generated once in district space. It stays anchored
// when a mission shifts its local origin and needs no extra shadow pass.
let orchardShade;
function shadeSurface(material,station){
  if(!orchardShade){
    const size=REDUCED?1024:2048;
    orchardShade=canvasTex(size,size,(g,w,h)=>{
      rect(g,0,0,w,h,'white');
      g.translate(w/2,h/2);g.scale(w/1440,h/1440);
      g.fillStyle='#929292';
      for(const [height,,outer] of buildings){
        const dx=-height*.052,dz=-height*.069;
        for(let j=0;j<outer.length;j+=2){
          const k=(j+2)%outer.length,x=outer[j]/10,z=outer[j+1]/10,u=outer[k]/10,v=outer[k+1]/10;
          g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.lineTo(u+dx,v+dz);g.lineTo(x+dx,z+dz);g.closePath();g.fill();
        }
      }
    });
  }
  if(orchardShade)material.onBeforeCompile=shader=>{
    shader.uniforms.sunMask={value:orchardShade};
    shader.uniforms.stationZ={value:station};
    shader.vertexShader='varying vec2 districtUV;uniform float stationZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 groundPoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        groundPoint=instanceMatrix*groundPoint;
      #endif
      districtUV=((modelMatrix*groundPoint).xz+vec2(0.,stationZ))*vec2(1.,-1.)/1440.+.5;`);
    shader.fragmentShader='varying vec2 districtUV;uniform sampler2D sunMask;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      diffuseColor.rgb*=mix(vec3(.40,.49,.62),vec3(1.),texture2D(sunMask,districtUV).r);`);
  };
  return material;
}

// Orchard surface library. Texture repeats are expressed in metres at the call site.
function surface(kind, across, along) {
  const rnd=mulberry32(817+kind.length);
  const map=canvasTex(512,512,(g,w,h)=>{
    const paving=kind==='paving', turf=kind==='turf';
    rect(g,0,0,w,h,paving?'#696861':turf?'#708149':kind==='roof'?'#a19f99':'#555958');
    if(paving)for(let y=0;y<h;y+=64)for(let x=0;x<w;x+=64){
      const v=155+Math.floor(rnd()*20);
      rect(g,x+1,y+1,62,62,'rgb('+v+','+(v-3)+','+(v-11)+')');
      rect(g,x+1,y+1,62,1,'#cac6bb');
    }
    for(let n=0;n<65;n++){
      const x=rnd()*w,y=rnd()*h,r=6+rnd()*90;
      const cloud=g.createRadialGradient(x,y,0,x,y,r);
      cloud.addColorStop(0,rnd()>.5?'rgba(0,0,0,.12)':'rgba(225,215,173,.09)');
      cloud.addColorStop(1,'rgba(0,0,0,0)');
      rect(g,x-r,y-r,2*r,2*r,cloud);
    }
    for(let i=0;i<47000;i++)rect(g,rnd()*w,rnd()*h,.6+rnd()*1.6,turf?4:1.6,
      rnd()>.5?'rgba(235,233,201,.17)':'rgba(15,19,24,.24)');
    if(kind==='roof')for(let k=0;k<512;k+=128){
      rect(g,k,0,2,512,'#716f6b');rect(g,0,k,512,2,'#716f6b');
      rect(g,k+2,0,2,512,'#b2b3ad');
    }
    if(kind==='asphalt')for(const x of [48,113,175,235,284,346,411,469]){
      for(let j=0;j<75;j++)rect(g,x+rnd()*14,rnd()*h,1+rnd()*3,12+rnd()*90,'rgba(10,13,18,.045)');
    }
  });
  if(map)map.repeat.set(across,along);
  return new THREE.MeshStandardMaterial({map,roughness:.87,bumpMap:REDUCED?null:map,bumpScale:.018});
}

function orchardSky(scene){
  const sky=canvasTex(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,290);
    for(const [stop,col] of [[0,'#264b76'],[.54,'#6098bf'],[.78,'#b0cedc'],[.89,'#ffe1ba'],[1,'#c3cdd2']])grad.addColorStop(stop,col);
    rect(g,0,0,w,h,grad);
    const rnd=mulberry32(3451);
    for(let i=0;i<85;i++){
      const x=rnd()*w,y=125+rnd()*121;
      for(let j=0;j<12;j++){
        const a=x+rnd()*90,b=y+rnd()*11,r=5+rnd()*21;
        for(const dx of [0,-w,w]){
          const haze=g.createRadialGradient(a+dx,b,0,a+dx,b,r);
          haze.addColorStop(0,'rgba(255,248,236,.17)');haze.addColorStop(1,'rgba(255,255,255,0)');
          rect(g,a+dx-r,b-r,2*r,2*r,haze);
        }
      }
    }
  });
  if(sky){sky.mapping=THREE.EquirectangularReflectionMapping;scene.background=sky;}
  scene.fog=new THREE.FogExp2(0xbccbd0,.00295);
}

// Branches and crossed cutout leaf clusters share a single canopy material.
function plantOrchard(add,matte,metal,station){
  const rnd=mulberry32(2402);
  const leaves=canvasTex(512,512,g=>{
    for(let i=0;i<95;i++){
      const a=rnd()*TAU,r=Math.sqrt(rnd())*194,x=256+Math.cos(a)*r,y=256+Math.sin(a)*r;
      const light=(1-y/512)*.55+rnd()*.45;
      for(let k=0;k<58;k++){
        const t=rnd()*TAU,d=rnd()*52;
        g.fillStyle='hsl('+(81+rnd()*37)+',39%,'+(12+light*37+rnd()*12)+'%)';
        g.beginPath();g.ellipse(x+Math.cos(t)*d,y+Math.sin(t)*d,5+rnd()*11,3+rnd()*4,t,0,TAU);g.fill();
      }
    }
  });
  const crown=new THREE.MeshBasicMaterial({map:leaves,side:THREE.DoubleSide,alphaTest:.43});
  const shade=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvasTex(128,128,g=>{
    const fall=g.createRadialGradient(64,64,0,64,64,64);
    fall.addColorStop(0,'rgba(14,22,25,.65)');fall.addColorStop(.7,'rgba(10,14,24,.23)');fall.addColorStop(1,'rgba(10,14,24,0)');
    rect(g,0,0,128,128,fall);
  })});
  const grate=new THREE.MeshStandardMaterial({map:canvasTex(128,128,g=>{
    rect(g,0,0,128,128,'#232b30');
    for(let i=4;i<128;i+=13)rect(g,4,i,120,4,'#797f80');
    for(let i=0;i<128;i+=41)rect(g,i,0,5,128,'#646c70');
  })});
  function tree(x,z,y,scale){
    const h=scale*(4.1+rnd()*1.8);
    add('cyl',matte,x,y+h/2,z,.33*scale,h,.33*scale,0,0,0,0x655444);
    add('plane',shade,x+.6,y+.016,z+.4,7*scale,5*scale,1,0,-Math.PI/2);
    for(let i=0;i<5;i++){
      const t=i*TAU/5+rnd()*.42,l=(1.7+rnd()*.85)*scale;
      const dx=Math.sin(t)*l*.707,dz=Math.cos(t)*l*.707;
      add('cyl',matte,x+dx/2,y+h-.85+ l*.354,z+dz/2,.14*scale,l,.14*scale,t,.785,0,0x584d41);
      for(let j=0;j<(REDUCED?2:4);j++)add('plane',crown,x+dx,y+h-1+l*.707+rnd()*.86,z+dz,
        4.6*scale,3.7*scale,1,t+j*1.45+rnd()*.45,j===3?-.84:rnd()*1.1-.55,rnd()*.52-.26,[0xb3c3ac,0xdfe7bb,0xcdddac,0xa4bca2][j]);
    }
  }
  for(const side of [-1,1]){
    for(let z=-151;z<150;z+=13){
      if(side<0 && ((z>5&&z<23)||(z>29&&z<48)))continue;
      tree(side*9.55,z,.06,.81+rnd()*.35);
      const x=side*6.05;

      add('plane',grate,x,.017,z,.51,.83,1,0,-Math.PI/2);
      for(let i=0;i<3;i++){
        const u=z+3+i*1.35;
        add('cyl',metal,side*7,.48,u,.13,.86,.13,0,0,0,0x34434a);
        add('cyl',metal,side*7,.79,u,.136,.075,.136,0,0,0,0xd3b570);
      }
    }
  }
  // Plant the edges of the pedestrian plaza, keeping the central gate clear.
  if(station===0)for(const z of [11,65]){
    for(const x of [-20,-33,-54,-78]){
      const y=.04;
      add('box',matte,x,y+.21,z,5.6,.42,1.3,0,0,0,0x908b7f);
      for(let k=0;k<11;k++)for(let j=0;j<2;j++)
        add('plane',crown,x-2.45+k*.49,y+.7,z,1.35,1.12,1,j*1.6,.24,rnd()*.5,0xb2c480);
    }
  }
  for(const x of [-26,-46,-70])for(const z of [18,63])tree(x,z-station,station===0?.03:-.21,1.05);
}

// Original bay elevations. Each family has its own glazing ratio, pier spacing,
// sill height and finish. Building ids belong to the fixed Orchard extract.
const elevations=[
  ['#466579','#284458','#96bac9',3,5,3.1], // blue curtain wall
  ['#e2d9c5','#384e58','#78929a',15,24,3.7], // apartment
  ['#ab835d','#433a36','#a89277',7,14,2.5], // bronze screen
  ['#f4e8c9','#453735','#886c54',26,20,3.4], // arcade
  ['#b3b1a3','#3c5056','#85959a',8,29,4.6], // concrete ribbon
  ['#a9c2cb','#19384c','#5795a7',2,4,4.8], // silver lattice
  ['#d9d3bb','#254343','#629181',7,16,4.1], // garden
  ['#ab6043','#463733','#a29b87',17,18,2.8], // terracotta
  ['#263849','#182e43','#607f97',4,9,2.3], // fluted
  ['#dcc8a4','#514b43','#928975',19,14,3.1] // limestone
];
function elevationMaterial(index){
  const [wall,dark,sky,pier,sill]=elevations[index];
  const random=mulberry32(6601+index);
  const map=canvasTex(REDUCED?256:512,REDUCED?512:1024,(g,w,h)=>{
    g.scale(w/512,h/1024);
    for(let row=0;row<8;row++)for(let col=0;col<4;col++){
      g.save();g.translate(col*128,row*128);
      rect(g,0,0,128,128,wall);
      const x=pier,y=sill*.62,width=128-2*x,height=128-sill*1.55;
      const glass=g.createLinearGradient(0,y,0,y+height);
      glass.addColorStop(0,dark);glass.addColorStop(.19,sky);glass.addColorStop(1,dark);
      rect(g,x,y,width,height,glass);
      g.save();g.beginPath();g.rect(x,y,width,height);g.clip();
      const panes=[3,2,2,2,4,3,3,2,2,2][index];
      for(let k=0;k<panes;k++){
        const left=x+k*width/panes,span=width/panes;
        if(random()<.27){
          const drop=random()*height*.86;
          rect(g,left,y,span,drop,'rgba(229,219,191,.46)');
          for(let t=0;t<drop;t+=4)rect(g,left,y+t,span,1,'rgba(26,29,29,.22)');
        }else{
          rect(g,left,y,span,height,random()<.45?'rgba(10,18,32,.22)':'rgba(197,218,229,.08)');
          if(random()<.25)rect(g,left+3,y+height*.23,span-6,2,'#dfceac');
          rect(g,left+4,y+height*.78,span*.42,18,'rgba(19,22,26,.34)');
        }
        rect(g,left,y,2,height,dark);
        rect(g,left+2,y,1,height,'rgba(244,248,247,.46)');
      }
      if(index===3){
        g.fillStyle=wall;g.beginPath();g.moveTo(x,y);g.lineTo(x+width,y);
        g.lineTo(x+width,y+width/2);g.arc(64,y+width/2,width/2,0,Math.PI,true);g.fill();
      }
      if(index===5){
        g.strokeStyle='#c2d2d1';g.lineWidth=3;g.beginPath();
        g.moveTo(0,64);g.lineTo(64,0);g.lineTo(128,64);g.lineTo(64,128);g.closePath();g.stroke();
      }
      g.restore();
      rect(g,x,y,width,6,'rgba(9,17,26,.42)');
      rect(g,x,y,4,height,'rgba(9,17,26,.32)');
      rect(g,x,y+height,width,2,'rgba(255,255,246,.66)');
      rect(g,0,124,128,4,'rgba(14,18,20,.28)');
      for(let j=0;j<70;j++)rect(g,random()*128,random()*128,1,random()*8,'rgba(18,19,15,.055)');
      g.restore();
    }
  });
  return new THREE.MeshStandardMaterial({map,roughness:[.32,.78,.51,.79,.87,.29,.51,.85,.36,.72][index],metalness:.08});
}

function dressElevation(add,matte,a,b,len,lo,hi,levels,family,id,near){
  const yaw=Math.atan2(a.y-b.y,b.x-a.x),dx=(b.x-a.x)/len,dz=(b.y-a.y)/len;
  const height=hi-lo;
  const trim=[0xaac3ce,0xe8dfc6,0xb18455,0xece3cd,0xb8b7ad,0xc5d6dd,0xdfdac9,0xc7825b,0x758999,0xe1cfac][family];
  function piece(t,y,depth,width,h,d,color,rz=0){
    add('box',matte,a.x+t*dx-dz*depth,y,a.y+t*dz+dx*depth,width,h,d,yaw,0,rz,color);
  }
  const strip=(y,h,d,color)=>piece(len/2,y,0,len,h,d,color);
  strip(hi+.12,.32,family===5?1.7:.58,trim);
  if(!near||REDUCED)return;
  const bays=Math.max(1,Math.round(len/elevations[family][5]));
  const pitch=len/bays;
  if([0,2,8,9].includes(family)){
    const step=family===2?1:family===8?1:2;
    for(let n=0;n<bays;n+=step){
      const depth=family===2?.85:family===8?.58:.36;
      piece(pitch*n,lo+height/2,.1,family===9?.62:.17,height,depth,trim);
      if(family===2)piece(pitch*n+.29,lo+height/2,.15,.095,height,.49,0x66482e);
    }
  }
  if(family===5){
    const segments=Math.ceil(len/6),stride=len/segments;
    for(let j=0;j<segments;j++){
      const t=(j+.5)*stride;
      const rise=height*.87;
      for(const sign of [-1,1])piece(t,lo+height/2,.29,Math.hypot(stride,rise),.22,.32,trim,sign*Math.atan2(rise,stride));
    }
  }
  for(let f=1;f<levels;f++){
    const y=lo+f*height/levels;
    if(family===6 && f%3===0){
      strip(y,.55,3.1,trim);
      piece(len/2,y+.45,1.05,len,.57,.8,0x45643b);
    }else if(family===1){
      for(let n=f%2;n<bays;n+=2){
        piece((n+.5)*pitch,y,.55,pitch-.18,.18,1.45,trim);
        piece((n+.5)*pitch,y+.58,1.19,pitch-.18,1,.1,0x557481);
      }
    }else if([3,4,7,9].includes(family)||f%4===0)strip(y,family===4?.64:.22,family===3?1.42:.79,trim);
  }
  if(lo<0 && len>9 && height>4 && id!==238){
    const mid=len/2,wide=Math.min(len*.7,family===5?18:9);
    piece(mid,3.63,1.02,wide,.32,2.55,trim);
    for(const side of [-1,1])piece(mid+side*(wide/2-.34),1.73,1.88,.27,3.51,.32,trim);
    piece(mid,1.68,.18,3.35,3.43,.27,0x223d47);
    for(const side of [-1,1])piece(mid+side*.8,1.63,.34,1.5,3,.07,0x5c797e);
    if(family===3||family===6)return;
    for(let n=0;n<bays;n++){
      const t=(n+.5)*pitch;
      if(Math.abs(t-mid)<pitch/2+1.7)continue;
      add('plane',shopMaterial(id+Math.floor(n/3)),a.x+t*dx-.1*dz,1.48,a.y+t*dz+.1*dx,pitch-.13,3,1,yaw);
    }
  }
}

// Site-specific additions in survey coordinates. These are artistic interpretations.
function orchardLandmarks(group,station,add,matte){
  const tile=new THREE.MeshStandardMaterial({color:0xa44b33,roughness:.8,side:THREE.DoubleSide});
  const canopy=new THREE.MeshStandardMaterial({color:0x8ab0bc,metalness:.26,roughness:.32,side:THREE.DoubleSide});
  const plate=(x,y,z,w,h,d,c,yaw=0,rx=0,rz=0)=>add('box',matte,x,y,z-station,w,h,d,yaw,rx,rz,c);
  function panels(points,indices,material){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
    const obj=new THREE.Mesh(g,material);obj.position.z=-station;group.add(obj);
  }
  // Hipped tile roofs, deep eaves and a projecting central portico.
  function hip(x,y,z,w,d,rise){
    const l=x-w/2,r=x+w/2,s=z-d/2,e=z+d/2,b=Math.min(w,d)*.36;
    panels([[l,y,s],[r,y,s],[r,y,e],[l,y,e],[x,y+rise,s+b],[x,y+rise,e-b]],
      [0,1,4,1,2,5,1,5,4,2,3,5,3,0,4,3,4,5],tile);
    plate(x,y-.1,z,w,.25,d,0xf1d9ac);
    plate(x,y+rise,z,.24,.23,d-2*b+.4,0x753224);
  }
  hip(-98.9,10.33,38,12,51.3,3.15);
  hip(-98.9,12.2,38,8.6,44,2.7);
  hip(-93.8,10.6,38,8.5,13,3.35);
  for(const z of [32.6,35,41,43.4]){
    plate(-90.6,5.24,z,.65,10.5,.65,0xf5e2b9);
    plate(-90.6,9.93,z,1,.64,1,0xc69952);
  }
  plate(-91.9,5.2,38,4.5,.35,12,0xe5d7b5);
  for(let k=0;k<4;k++)plate(-90+k*.38,.41-k*.1,38,.55,.83-k*.2,11,0xd7c6a7);
  plate(-93.94,2.14,38,.3,3.53,4.5,0x4f3829);
  for(const dz of [-1,1]){
    plate(-93.7,2.1,38+dz,.23,3.34,1.86,0x785037);
    plate(-93.53,2.05,38+.23*dz,.12,.64,.09,0xd6a952);
  }
  // Ribbed glass wave over the mall's west entrance. The outer edge
  // sweeps forward in plan, with a raised arch at the centre.
  const verts=[],faces=[];
  for(let j=0;j<=28;j++){
    const t=j/28,z=-241+t*34,r=Math.sin(Math.PI*t),w=3+8*r;
    const y=5.6+3.8*r;
    verts.push([44.6,5.8,z],[44.6-w,y,z]);
    if(j){const a=2*j;faces.push(a-2,a-1,a,a,a-1,a+1);}
    plate(44.6-w/2,(5.8+y)/2,z,Math.hypot(w,y-5.8),.22,.16,0xe8e5d6,0,0,Math.atan2(5.8-y,w));
    if(j%7===0)plate(44.9-w,y/2,z,.24,y,.24,0xc5d2da);
  }
  panels(verts,faces,canopy);
  plate(44.05,2.03,-231,.54,4.5,7.3,0x1c3039);
  for(let j=-2;j<=2;j++)plate(43.68,1.88,-231+j*1.4,.22,3.95,1.28,0x507587);
  plate(43.61,4.35,-231,.35,.35,7.65,0xcbdad6);
  // Bronze vertical shade screen with a scalloped edge on Shaw House.
  for(let j=0;j<23;j++){
    const z=-126+j*2.7,x=-19.4+(z+128.6)*.038;
    const d=.85+1.7*(1+Math.cos(j*.57));
    plate(x+d/2,7.35,z,d,7.5,.19,0xad7946,-.038);
  }
  // Off-centre rooftop lantern and paired aerials on the tall western tower.
  plate(-130,161.4,-259,23,4,33,0x41596a);
  for(let i=0;i<8;i++)plate(-130,163.7+i*.49,-259,24-i*.9,.29,34-i*.85,0x8fa8b8);
  for(const dx of [-6,6])plate(-130+dx,172,-259,.42,17,.42,0xd0d6db);
}

function buildOrchard(group, station, add, matte, facade) {
  const styles=['tower','condo','mall','shophouse','hdb'];
  const base=new THREE.Mesh(new THREE.PlaneGeometry(1900,1900),
    surface('paving',390,390));
  base.rotation.x=-Math.PI/2;
  base.position.set(0,-.23,-station);
  shadeSurface(base.material,station);
  group.add(base);
  group.userData.orchardStation=station;
  orchardLandmarks(group,station,add,matte);
  group.userData.attribution='© OpenStreetMap contributors (ODbL)';
  const unpack = flat => {
    const ring=[];
    for(let j=0;j<flat.length;j+=2) ring.push(new THREE.Vector2(flat[j]/10,flat[j+1]/10-station));
    return ring;
  };
  // Combine walls by material and spatial cell for frustum culling.
  const fan=new THREE.MeshStandardMaterial({map:canvasTex(128,128,g=>{
    rect(g,0,0,128,128,'#8b9495');
    g.translate(64,64);
    g.beginPath();g.arc(0,0,62,0,TAU);g.fillStyle='#243238';g.fill();
    for(let j=0;j<8;j++){
      g.rotate(TAU/8);g.beginPath();g.ellipse(26,4,29,10,.34,0,TAU);g.fillStyle='#637478';g.fill();
    }
    g.strokeStyle='#a5b4b9';g.lineWidth=2;
    for(let j=10;j<64;j+=6){g.beginPath();g.arc(0,0,j,0,TAU);g.stroke();}
  })});
  const batches=new Map();
  const materials=elevations.map((_,i)=>elevationMaterial(i));
  const roof=surface("roof",1,1);
  roof.side=THREE.DoubleSide;
  roof.color.setHex(0xc6ced2);
  function buffer(cell,material){
    const key=cell+':'+material.uuid;
    if(!batches.has(key)) batches.set(key,{material,p:[],uv:[],ix:[],colors:[]});
    return batches.get(key);
  }
  buildings.forEach(([height,style,...rings],id)=>{
    const [family,...steps]=profiles[id];
    const stack=[[0,[rings]],...steps];
    stack.forEach(([bottom,polys],level)=>{
    const lo=level?bottom:-.24, h=stack[level+1]?.[0]??height/10;
    const last=level===stack.length-1;
    for(const shape of polys){
    const [outer,...holes]=shape.map(unpack);
    const center=new THREE.Box2().setFromPoints(outer).getCenter(new THREE.Vector2());
    const cell=Math.floor(center.x/280)+','+Math.floor((center.y+station)/280);
    const near=center.length()<(REDUCED?85:175) || [0,33,34,48,51,53,126,238].includes(id);
    const kind=styles[style],palette=TINTS[kind], tint=new THREE.Color(palette[id%palette.length]);
    const skin=id===240?0:level>0 && family===2?8:level>0 && family===9?0:family;
    const wall=buffer(cell,materials[skin]),top=buffer(cell,roof);
    const triangles=THREE.ShapeUtils.triangulateShape(outer,holes);
    // A triangle's incircle keeps mechanical equipment inside concave roofs.
    if(last && id!==238 && center.length()<315 && h>8 && !REDUCED){
      const points=[outer,...holes].flat();
      let best=0,anchor;
      for(const tri of triangles){
        const [a,b,c]=tri.map(i=>points[i]),u=b.distanceTo(c),v=c.distanceTo(a),w=a.distanceTo(b),p=u+v+w;
        const radius=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/p;
        if(radius>best){best=radius;anchor=[(a.x*u+b.x*v+c.x*w)/p,(a.y*u+b.y*v+c.y*w)/p];}
      }
      if(best>3){
        const [x,z]=anchor;
        if(best>6){
          const w=Math.min(best*.78,10);
          add('box',matte,x,h+1.5,z-w*.54,w,3,w*.49,0,0,0,0x868882);
          add('box',matte,x,h+3.07,z-w*.54,w+.26,.14,w*.49+.26,0,0,0,0xb5b7b6);
          for(let i=0;i<7;i++)add('box',matte,x,h+1+i*.2,z-w*.29,w*.65,.12,.12,0,0,0,0x454949);
          add('box',matte,x+2.35,h+.24,z,.44,.48,w,0,0,0,0xbabdc0);
        }
        add('box',matte,x,h+.85,z,3.8,1.7,3,0,0,0,0x8b9495);
        for(const dx of [-.95,.95]){
          add('plane',fan,x+dx,h+1.72,z,1.52,1.52,1,0,-Math.PI/2);

        }
      }
    }
    const offset=top.p.length/3;
    for(const ring of [outer,...holes]) for(const v of ring) {top.p.push(v.x,h,v.y);top.uv.push(v.x/14,v.y/14);}
    for(const [a,b,c] of triangles) top.ix.push(offset+a,offset+c,offset+b);
    const floors=Math.max(1,Math.round((h-lo)/(family===5?4.6:3.4)));
    for(const ring of [outer,...holes]){
      if(THREE.ShapeUtils.isClockWise(ring)!==(ring===outer)) ring.reverse();
      for(let j=0;j<ring.length;j++){
        const a=ring[j],b=ring[(j+1)%ring.length],len=a.distanceTo(b);
        if(len<.05)continue;
        const start=wall.p.length/3;
        wall.p.push(a.x,lo,a.y,b.x,lo,b.y,b.x,h,b.y,a.x,h,a.y);
        const u=(id%4)/4,end=u+Math.max(1,Math.round(len/elevations[skin][5]))/4;
        wall.uv.push(u,0,end,0,end,floors/8,u,floors/8);
        wall.ix.push(start,start+1,start+2,start,start+2,start+3);
        for(let k=0;k<4;k++){
          const ao=k<2?(level ? .83 : .6):1.16;
          wall.colors.push(tint.r*ao,tint.g*ao,tint.b*ao);
        }
        if(len>=2 && (near||center.length()<310 && last && len>7))
          dressElevation(add,matte,a,b,len,lo,h,floors,skin,id,near);
      }
    }
    }
    });
  });
  for(const {material,p,uv,ix,colors} of batches.values()){
    if(!ix.length)continue;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    if(uv.length){
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    }
    if(colors.length){
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      material.vertexColors=true;
    }
    geo.setIndex(ix);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const mesh=new THREE.Mesh(geo,material);
    mesh.name='orchard-'+(colors.length?'walls':'roofs');
    group.add(mesh);
  }
  const grass=shadeSurface(surface("turf",1,1),station);grass.side=THREE.DoubleSide;
  for(const line of lawns){
    const ring=unpack(line);
    const geo=new THREE.BufferGeometry().setFromPoints(ring.map(v=>new THREE.Vector3(v.x,-.21,v.y)));
    geo.setAttribute("uv",new THREE.Float32BufferAttribute(ring.flatMap(v=>[v.x/5,v.y/5]),2));
    geo.setIndex(THREE.ShapeUtils.triangulateShape(ring,[]).flat());
    geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo,grass));
  }
  const streetSurface=shadeSurface(new THREE.MeshStandardMaterial({roughness:.86}),station);
  for(const [width,line] of streets){
    const points=unpack(line),w=width/10;
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j],len=a.distanceTo(b);
      if(len<.1)continue;
      const angle=Math.atan2(a.y-b.y,b.x-a.x);
      const x=(a.x+b.x)/2,z=(a.y+b.y)/2;
      // Slight depth separation at overlapping junctions.
      const y=-.19+Math.min(w,16)*.004+(j%3)*.001;
      add('box',streetSurface,x,y,z,len+Math.min(.65,w*.15),.04,w,angle,0,0,w<3?0x818079:0x30363c);
      if(w>=8 && len>5) add('box',matte,x,y+.027,z,len,.01,.09,angle,0,0,0xbcb8a4);
    }
  }
}

function styleFor(side, b) {
  if (side < 0) {
    if (b >= 13 && b <= 16) return 'colonial';     // Raffles Hotel frontage (z -0.8 .. -35.6)
    if (b >= 4 && b <= 12) return 'shophouse';
    if (b >= 17 && b <= 19) return 'shophouse';
    return 'hdb';
  }
  if (b >= 10 && b <= 17) return 'mall';           // Orchard Road malls (z 34 .. -47.2)
  if (b <= 3) return 'hdb';
  if (b <= 9) return 'shophouse';
  if (b <= 21) return 'condo';
  return 'hdb';
}

export function buildSingaporeAvenue(scene) { return buildSingaporeOutside(scene, 'avenue'); }

export function buildSingaporeOutside(scene, location = 'avenue') {
  const out = { decor: [], updaters: [] };
  const sec = location === 'avenue' ? {...SECTIONS.orchard,osm:true} : SECTIONS[location] || SECTIONS.orchard;
  const shift = sec.shift || 0;
  const rand = mulberry32(0x5161a7e ^ (sec.seed || 0));
  const tier = getQualityTier();
  const rainScale = qualityCaps(tier, false).rain || 1;

  // materials shared by every instanced batch
  const matte = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.08 });
  matte.userData.surfaceKind = 'concrete';
  const gloss = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.45 });
  gloss.userData.surfaceKind = 'painted';
  const metal = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.68 });
  metal.userData.surfaceKind = 'steel';
  const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.55 });
  glass.userData.surfaceKind = 'painted';
  const foliage = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0, flatShading: true });
  foliage.userData.surfaceKind = 'concrete';
  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const water = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.6 });
  const reflect = new THREE.MeshBasicMaterial({
    color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.13,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });

  const group = new THREE.Group();
  group.name = 'singapore-outside-' + location;
  scene.add(group);
  const batch = new Batch();
  const add = (kind, mat, ...rest) => {
    const small=sec.osm && kind==='cyl' && rest[3]<.42;
    batch.add(small?'slim':kind,mat,...rest);
  };
  const facade = (style) => facadeMaterial(style);

  // ---- atmosphere ----
  scene.background = new THREE.Color(sec.bg);
  scene.fog = new THREE.Fog(sec.fog[0], sec.fog[1], sec.fog[2]);
  scene.add(new THREE.HemisphereLight(sec.hemi, sec.ground, 1.15));
  const sun = new THREE.DirectionalLight(sec.sun, 2.2);
  sun.position.set(12, 28, 8);
  sun.target.position.set(0, 0, -16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 42;
  sun.shadow.camera.bottom = -26;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0008;
  scene.add(sun, sun.target);
  if(!sec.osm){
  // two warm practicals down the street instead of four big point lights
  const pl1 = new THREE.PointLight(0xffa86a, 74, 36, 2); pl1.position.set(-7, 5, 6); scene.add(pl1);
  const pl2 = new THREE.PointLight(0x66e0ff, 74, 36, 2); pl2.position.set(7, 5, -12); scene.add(pl2);
  const pl3 = new THREE.PointLight(0xffb46a, 74, 38, 2); pl3.position.set(-6, 5, -34); scene.add(pl3);
  }

  if(sec.osm){
    orchardSky(scene);
    sun.position.set(28,42,27);
    sun.intensity=2.65;
    scene.add(new THREE.HemisphereLight(0xdaf0ff,0xbca591,1.18));
  } else {
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 210),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false })
  );
  sky.position.set(0, 88, -188);
  scene.add(sky);
  }

  // ---- ground + roadway ----
  if (!sec.osm) addUrbanGround(scene, { y: -0.28, extent: 900, detailExtent: 450, spacing: 28, centerZ: -10 });
  const ground = scene.getObjectByName('urban-ground');
  if (ground) {
    ground.userData.exclude = [{ x0: -108, x1: 108, z0: -340, z1: -146 }];
    if (sec.osm) ground.userData.exclude.push({ x0: -285, x1: 285, z0: -275, z1: 125 });
  }

  const roadMat = sec.osm ? surface("asphalt",1,25) : new THREE.MeshStandardMaterial({ color: 0x33373a, roughness: 0.78, metalness: 0.08 });
  if(sec.osm)shadeSurface(roadMat,orchardStations[location]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 320), roadMat);
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0, -10); road.receiveShadow = true;
  scene.add(road);
  const walkMat = sec.osm ? surface("paving",1,70) : new THREE.MeshStandardMaterial({ color: 0x57544d, roughness: 0.84, metalness: 0.05 });
  if(sec.osm)shadeSurface(walkMat,orchardStations[location]);
  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 320), walkMat);
    walk.rotation.x = -Math.PI / 2; walk.position.set(side * 8.8, 0.06, -10); walk.receiveShadow = true;
    scene.add(walk);
    if(!sec.osm)add('box', glow, side * 6.5, 0.07, -10, 0.09, 0.09, 320, 0, 0, 0, side < 0 ? 0x6be6d8 : 0xffb56a);
    // kerb
    add('box', matte, side * 6.62, 0.07, -10, 0.22, 0.15, 320, 0, 0, 0, 0x8b9290);
  }
  // lane dashes + crossing in one instanced plane batch
  for (let z = 148; z > -162; z -= 6.5) add('plane', matte, 0, 0.015, z, 0.14, 2.4, 1, 0, -Math.PI / 2, 0, 0xd7cfae);
  for (let i = 0; i < 10; i++) add('plane', matte, -5.85 + i * 1.3, 0.018, -12, 0.6, 3.0, 1, 0, -Math.PI / 2, 0, 0xe2dcc4);
  for (let i = 0; i < 8; i++) add('plane', matte, 0.9 + i * .7, 0.018, -61, 2.2, 0.5, 1, 0, -Math.PI / 2, 0, 0xe2dcc4);
  // bus-lane edge dashes (SBS 106 curb lane)
  for (let z = 140; z > -150; z -= 4) add('plane', glow, 3.1, 0.02, z, 0.12, 2.0, 1, 0, -Math.PI / 2, 0, 0xff9b3c);

  // ---- building rows (procedural) or real OSM footprints ----
  if (sec.osm) buildOrchard(group, orchardStations[location], add, matte, facade);
  let signI = 0;
  for (const side of sec.osm ? [] : [-1, 1]) {
    for (let b = 0; b < ROW_N; b++) {
      const zc = ROW_START - b * ROW_STEP;
      const h = HEIGHTS[(b + (side > 0 ? 3 : 0)) % 8];
      const style = styleFor(side, b + shift);
      const pal = TINTS[style];
      const tint = pal[(b * 3 + shift * 2 + (side > 0 ? 5 : 0)) % pal.length];
      add('box', facade(style), side * 16, h / 2, zc, 10, h, 10.9, 0, 0, 0, tint);
      add('box', matte, side * 16, h + 0.17, zc, 10.5, 0.34, 11.4, 0, 0, 0, style === 'shophouse' ? 0xa8533a : 0x343d47);
      // roof clutter (instanced)
      if (Math.abs(zc) < 96 || b % 3 === 0) {
        for (let k = 0; k < 2; k++) add('box', matte, side * 16 + (rand() - .5) * 5, h + 0.62, zc + (rand() - .5) * 6, 1.1, 0.55, 0.75, 0, 0, 0, 0x9aa3a8);
        if (rand() < 0.6) add('cyl', matte, side * 16 + (rand() - .5) * 4, h + 1.45, zc + (rand() - .5) * 4, 1.7, 2.2, 1.7, 0, 0, 0, 0xb8b9b4);
        if (h >= 28 && rand() < 0.7) {
          add('cyl', metal, side * 16 + (rand() - .5) * 3, h + 3.4, zc + (rand() - .5) * 3, 0.16, 6.2, 0.16, 0, 0, 0, 0x828f98);
          add('sphere', glow, side * 16, h + 6.6, zc, 0.42, 0.42, 0.42, 0, 0, 0, 0xff4a3c);
        }
      }
      // glowing roof-line strip
      add('box', glow, side * 10.94, h + 0.06, zc, 0.09, 0.09, 10.7, 0, 0, 0, NEON[(b + signI) % NEON.length]);
      // storefronts + awnings along the sidewalk
      for (let p = 0; p < 3; p++) {
        const pz = zc - 3.4 + p * 3.4;
        add('plane', shopMaterial((b + p + (side > 0 ? 2 : 0)) % SHOP_SCHEMES.length),
          side * 10.93, 1.58, pz, 2.7, 2.0, 1, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0);
        if (p === 1) {
          add('box', matte, side * 10.32, 3.12, pz, 1.15, 0.09, 2.9, 0, 0, side > 0 ? 0.12 : -0.12,
            [0xc8447a, 0x2f8fa8, 0xd6a23a, 0x7d4cc4, 0x3e8a5c, 0xb84f8a][(b + (side > 0 ? 1 : 0)) % 6]);
        }
      }
      // shop signs (Singapore names), batched per material
      if (b % 2 === 0 || b % 4 === 3) {
        const [text, col] = sec.signs[signI % sec.signs.length];
        add('plane', signMaterial(text, col), side * 10.92, Math.min(h - 1.2, 13.3 + (b % 3) * 1.25),
          zc + (side > 0 ? -1.1 : 1.1) * (b % 2 ? 1 : 0.2), 5.8, 1.5, 1, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0);
        signI++;
      }
      // vertical blade sign
      if (h >= 22 && (b + (side > 0 ? 1 : 0)) % 3 === 0) {
        add('box', glow, side * 10.72, Math.min(h + 1.2, 15.8 + (b % 4) * 1.3), zc - 4.9,
          0.14, 3.4 + (b % 3) * 0.5, 1.3, 0, 0, 0, NEON[(b * 3 + (side > 0 ? 4 : 0)) % NEON.length]);
      }
    }
  }

  // ---- obstacle pack for this stretch of the corridor (elevated spot supports + cover) ----
  addOutsideObstacles(location, add, { matte, gloss, metal, glow, foliage });

  // ---- district gateways + MRT marker ----
  for (const [gz, label, col] of sec.gates) {
    for (const sx of [-1, 1]) add('cyl', metal, sx * 6.92, 3.1, gz, 0.24, 6.2, 0.24, 0, 0, 0, 0x9aa6b0);
    add('box', metal, 0, 6.25, gz, 14.4, 0.24, 0.24, 0, 0, 0, 0x9aa6b0);
    add('plane', signMaterial(label, col), 0, 5.34, gz + 0.02, 6.4, 1.35, 1, 0, 0, 0);
  }
  // MRT entrance canopy + sign
  add('box', metal, -10.2, 2.74, 4.2, 1.7, 0.16, 3.0, 0, 0, 0, 0xbfc9d2);
  for (const dz of [-1.3, 1.3]) add('cyl', metal, -10.95, 1.37, 4.2 + dz, 0.14, 2.74, 0.14, 0, 0, 0, 0x8d99a3);
  add('plane', signMaterial(sec.mrt || 'MRT ORCHARD', '#ff9b1c'), -10.4, 3.32, 4.2, 2.6, 0.68, 1, Math.PI / 2, 0, 0);

  // ---- bus stop + SBS Transit double-decker 106 ----
  add('box', matte, -9.0, 2.62, 12.4, 1.9, 0.1, 3.4, 0, 0, 0, 0x8d9094);
  for (const dz of [-1.5, 1.5]) add('box', metal, -9.0, 1.31, 12.4 + dz, 0.08, 2.6, 0.08, 0, 0, 0, 0x5a6670);
  add('box', matte, -9.75, 0.5, 12.4, 0.42, 0.1, 2.6, 0, 0, 0, 0x7d8186);
  for (const dz of [-1.1, 1.1]) add('box', metal, -9.75, 0.25, 12.4 + dz, 0.08, 0.5, 0.08, 0, 0, 0, 0x5a6670);
  add('cyl', metal, -9.9, 1.5, 14.5, 0.1, 3.0, 0.1, 0, 0, 0, 0x5a6670);
  add('box', glow, -9.9, 2.74, 14.5, 0.09, 0.74, 0.62, 0, 0, 0, 0xff9b1c);
  add('plane', signMaterial('BUS 106', '#ff9b1c'), -9.86, 3.3, 14.5, 1.5, 0.42, 1, Math.PI / 2, 0, 0);

  {
    const bx = 4.85, bz = -64, bw = 2.5, bl = 11.2;
    add('box', gloss, bx, 1.55, bz, bw, 2.0, bl, 0, 0, 0, 0xe6efe0);
    add('box', gloss, bx, 3.55, bz, bw, 1.9, bl, 0, 0, 0, 0xe6efe0);
    add('box', matte, bx, 0.78, bz, bw + 0.04, 0.56, bl + 0.04, 0, 0, 0, 0x2f8f5a);
    add('box', matte, bx, 2.62, bz, bw + 0.05, 0.14, bl + 0.02, 0, 0, 0, 0x2f8f5a);
    add('box', gloss, bx, 4.56, bz, bw - 0.5, 0.18, bl - 1.6, 0, 0, 0, 0xd6ded2);
    for (const dx of [-1.0, 1.0]) {
      add('box', glass, bx + dx, 1.72, bz, 0.06, 0.72, bl - 1.6, 0, 0, 0, 0x1b2b36);
      add('box', glass, bx + dx, 3.5, bz, 0.06, 0.82, bl - 1.4, 0, 0, 0, 0x1b2b36);
    }
    add('box', glass, bx, 1.72, bz + bl / 2 - 0.02, bw - 0.3, 0.74, 0.06, 0, 0, 0, 0x1b2b36);
    add('box', glass, bx, 3.5, bz + bl / 2 - 0.02, bw - 0.34, 0.82, 0.06, 0, 0, 0, 0x1b2b36);
    add('box', glow, bx, 2.92, bz + bl / 2 + 0.02, 1.7, 0.34, 0.06, 0, 0, 0, 0xffa41c);
    for (const wz of [-3.5, 3.5]) for (const dx of [-1.12, 1.12]) {
      add('cyl', matte, bx + dx, 0.54, bz + wz, 1.06, 0.3, 1.06, 0, 0, Math.PI / 2, 0x14171b);
    }
  }

  // ---- entrances: Raffles Hotel (colonial) + Orchard arcade ----
  add('plane', matte, -8.5, 0.03, -23.6, 4.6, 1.2, 1, 0, -Math.PI / 2, 0, 0x8a2440);
  add('box', matte, -10.2, 3.3, -23.6, 1.7, 0.12, 3.0, 0, 0, 0, 0xf2ead8);
  add('box', glow, -10.95, 1.2, -23.6, 0.08, 2.3, 1.7, 0, 0, 0, 0xffd9a0);
  for (const dz of [-1.4, 1.4]) add('cyl', metal, -9.2, 0.4, -23.6 + dz, 0.17, 0.75, 0.17, 0, 0, 0, 0xc9a04a);
  // arcade front
  add('box', sec.osm?matte:glow, 10.95, 1.15, 0.4, 0.08, 2.2, 2.0, 0, 0, 0, sec.osm?0x4c6067:0xff5fa2);
  add('box', glow, 10.93, 2.5, 0.4, 0.09, 0.09, 2.4, 0, 0, 0, 0x4fe6ff);
  for (const dz of [-1.15, 1.15]) add('box', metal, 10.85, 1.3, 0.4 + dz, 0.2, 2.6, 0.16, 0, 0, 0, 0x5a6670);

  // ---- hawker stalls ----
  function stall(sign, z, canopy, name, nameCol) {
    add('box', matte, sign * 9.95, 2.7, z, 2.0, 0.1, 3.0, 0, 0, 0, canopy);
    add('box', matte, sign * 8.95, 2.52, z, 0.05, 0.32, 3.0, 0, 0, 0, canopy);
    for (const dz of [-1.4, 1.4]) for (const dx of [-0.95, 0.95]) {
      add('cyl', metal, sign * 9.95 + dx, 1.35, z + dz, 0.09, 2.7, 0.09, 0, 0, 0, 0x5a6670);
    }
    add('box', matte, sign * 10.15, 0.43, z, 1.1, 0.85, 2.7, 0, 0, 0, 0x8d9094);
    add('box', glow, sign * 8.9, 2.42, z, 0.05, 0.07, 2.7, 0, 0, 0, 0xffd166);
    for (let i = 0; i < 3; i++) {
      add('sphere', glow, sign * 9.7, 2.4, z - 0.95 + i * 0.95, 0.2, 0.2, 0.2, 0, 0, 0, i % 2 ? 0xffd166 : 0xff7ab8);
      add('box', matte, sign * 10.12, 0.98, z - 0.9 + i * 0.9, 0.42, 0.24, 0.42, 0, 0, 0, 0x3a2a52);
      add('sphere', glow, sign * 10.12, 1.18, z - 0.9 + i * 0.9, 0.28, 0.28, 0.28, 0, 0, 0, i === 1 ? 0xff5fa2 : 0xffb84d);
    }
    add('plane', signMaterial(name, nameCol), sign * 8.9, 3.18, z, 2.0, 0.52, 1, sign > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0);
  }
  stall(-1, -50.2, 0xc8447a, 'SATAY', '#ffb347');
  stall(1, -53.4, 0x2f8fa8, 'LAKSA', '#ffd166');

  // ---- overhead bridge + stairs (exact gameplay geometry) ----
  const zB = -30.5;
  const beamXY = (x1, y1, x2, y2, z, w, color) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    add('box', matte, (x1 + x2) / 2, (y1 + y2) / 2, z, w, len, w, 0, 0, Math.atan2(-dx, dy), color);
  };
  const beamYZ = (x, y1, z1, y2, z2, w, color) => {
    const dy = y2 - y1, dz = z2 - z1, len = Math.hypot(dy, dz);
    add('box', metal, x, (y1 + y2) / 2, (z1 + z2) / 2, w, len, w, 0, Math.atan2(dz, dy), 0, color);
  };
  add('box', matte, 0, 9.31, zB, 22, 0.22, 2.0, 0, 0, 0, 0x83878c);
  add('box', matte, 0, 11.68, zB, 22, 0.16, 2.0, 0, 0, 0, 0x2c3440);
  for (let x = -10.8; x <= 10.81; x += 0.9) {
    add('box', metal, x, 9.72, -29.47, 0.07, 0.6, 0.07, 0, 0, 0, 0x5a6670);
  }
  for (let x = -6.6; x <= 6.61; x += 2.2) add('box', metal, x, 9.7, -31.5, 0.09, 0.55, 0.09, 0, 0, 0, 0x5a6670);
  add('box', metal, 0, 9.96, -29.47, 21.6, 0.07, 0.07, 0, 0, 0, 0x5a6670);
  add('box', metal, 0, 9.96, -31.53, 21.6, 0.07, 0.07, 0, 0, 0, 0x5a6670);
  add('box', glow, 0, 11.58, zB, 20, 0.05, 0.3, 0, 0, 0, 0xffe0b0);
  add('box', glow, 0, 9.44, -29.44, 20, 0.05, 0.06, 0, 0, 0, 0x4fe6ff);
  for (const z of [-31.36, -29.68]) add('box', matte, 0, 9.06, z, 22, 0.38, 0.16, 0, 0, 0, 0x2c3440);
  for (let x = -10.8; x < 10.7; x += 2.7) {
    add('box', matte, x, 9.08, zB, 0.14, 0.23, 1.9, 0, 0, 0, 0x2c3440);
    beamXY(x + 1.35, 9.49, x + 2.7, 11.55, -31.43, 0.13, 0x2c3440);
    add('box', matte, x, 10.57, -31.43, 0.12, 2.22, 0.12, 0, 0, 0, 0x2c3440);
  }
  for (const sx of [-1, 1]) {
    const { x, steps, run, rise, start } = AVENUE_STAIR, stairX = sx * x;
    for (let k = 0; k < steps; k++) {
      const t = (k + 1) / steps, z = start - run * (k + 0.5) / steps;
      add('box', matte, stairX, rise * t - 0.10, z, 1.55, 0.20, run / steps + 0.015, 0, 0, 0, 0x999a9b);
      add('box', matte, stairX, rise * t + 0.012, z + run / steps * 0.46, 1.50, 0.023, 0.035, 0, 0, 0, 0xc7b596);
    }
    for (const rx of [stairX - 0.74, stairX + 0.74]) {
      beamYZ(rx, 0.87, start, rise + 0.87, start - run, 0.055, 0x5a6670);
      beamYZ(rx, -0.10, start, rise - 0.10, start - run, 0.17, 0x2c3440);
      for (let k = 0; k <= steps; k += 6) {
        const t = k / steps;
        add('box', metal, rx, rise * t + 0.435, start - run * t, 0.055, 0.87, 0.055, 0, 0, 0, 0x5a6670);
      }
    }
    for (const t of [0.33, 0.66, 1]) {
      add('box', matte, stairX, rise * t / 2, start - run * t, 0.24, rise * t, 0.24, 0, 0, 0, 0x2c3440);
    }
    add('box', matte, stairX, 9.305, -30.30, 1.65, 0.20, 1.0, 0, 0, 0, 0x999a9b);
  }

  // pedestrian facade trim (balconies, floor bands, columns, rails) — avenue
  // dressing for the procedural rows; a real-OSM section has no corridor rows
  // for it to attach to, so it would just float there.
  if (!sec.osm) dressDistrict(group, 'avenue', AVENUE_SPOTS);

  // window alcoves for the authored elevated spots
  if (location !== "thaiembassy") for (const sp of AVENUE_SPOTS) {
    if (sp.place !== 'elevated' || sp.group !== 'window') continue;
    const sign = Math.sign(sp.x);
    if (sec.osm) add('box', facade("condo"), sign*12.5, (sp.y+3)/2, sp.z, 3,sp.y+3,3,0,0,0,0x56616a);
    add('box', glow, sign * 10.94, sp.y + 1.12, sp.z, 0.06, 2.3, 2.3, 0, 0, 0, 0xffd9a8);
    for (const dz of [-1.2, 1.2]) add('box', matte, sign * 10.6, sp.y + 1.12, sp.z + dz, 0.72, 2.3, 0.1, 0, 0, 0, 0x2c3440);
    add('box', matte, sign * 10.6, sp.y + 2.26, sp.z, 0.76, 0.12, 2.5, 0, 0, 0, 0x2c3440);
    add('box', matte, sign * 10.25, sp.y - 0.06, sp.z, 1.75, 0.12, 2.5, 0, 0, 0, 0x999a9b);
    const wl = new THREE.PointLight(0xffd9a8, 6, 8, 2);
    wl.position.set(sign * 8.2, sp.y + 1.5, sp.z);
    if(!sec.osm)scene.add(wl);
  }

  // ---- tropical street trees + street lamps (instanced) ----
  if(sec.osm)plantOrchard(add,matte,metal,orchardStations[location]);
  else for (const [x, z] of [[-8.7, 15], [-8.7, 2], [-8.7, -11], [-8.7, -24], [-8.7, -37], [-8.7, -50], [-8.7, -61],
    [8.7, 9.5], [8.7, -3.5], [8.7, -16.5], [8.7, -29.5], [8.7, -42.5], [8.7, -55.5], [8.7, -66.5]]) {
    add('cyl', matte, x, 2.7, z, 0.34, 5.4, 0.34, 0, 0, 0, 0x4a3a2c);
    for (let j = 0; j < 3; j++) {
      add('sphere', foliage, x + Math.sin(j * 2.4) * 0.95, 5.6 + j * 0.42, z + Math.cos(j * 2.1) * 0.9,
        3.5, 2.0, 3.5, 0, 0, 0, [0x2e6b4f, 0x3c7d4a, 0x4c8f52][j % 3]);
    }
  }
  for (const side of [-1, 1]) {
    for (let z = 145; z > -156; z -= 12) {
      add('cyl', metal, side * 8.95, 2.4, z, 0.13, 4.8, 0.13, 0, 0, 0, 0x4a5260);
      add('box', metal, side * 8.5, 4.75, z, 0.9, 0.06, 0.06, 0, 0, 0, 0x4a5260);
      add('sphere', glow, side * 8.1, 4.66, z, 0.3, 0.3, 0.3, 0, 0, 0, 0xffe3a8);
    }
  }

  // ---- wet-road neon reflections (one instanced plane batch) ----
  if(!sec.osm) for (let i = 0; i < 34; i++) {
    const w = 0.7 + rand() * 1.6, l = 5 + rand() * 15;
    add('plane', reflect, -5.8 + rand() * 11.6, 0.035 + (i % 4) * 0.004, 46 - rand() * 188,
      w, l, 1, 0, -Math.PI / 2, 0, NEON[i % NEON.length]);
  }

  // ---- far city skyline ----
  for (let i = 0; i < (sec.osm ? 0 : 44); i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (34 + rand() * 96);
    const z = -112 - rand() * 190;
    const w = 14 + rand() * 12, d = 14 + rand() * 12;
    const h = 34 + Math.pow(rand(), 1.25) * 105;
    const style = rand() < 0.55 ? 'tower' : rand() < 0.6 ? 'condo' : 'hdb';
    const pal = TINTS[style];
    add('box', facade(style), x, h / 2, z, w, h, d, 0, 0, 0, pal[i % pal.length]);
    add('box', matte, x, h + 0.22, z, w + 0.6, 0.44, d + 0.6, 0, 0, 0, 0x2d3640);
  }

  // ---- Marina Bay landmarks ----
  if (!sec.osm) {
    // Marina Bay Sands: three towers under one boat-shaped SkyPark.
    const mx = -64, mz = -246;
    for (let k = -1; k <= 1; k++) {
      const x = mx + k * 24;
      add('box', facade('tower'), x, 48, mz, 19, 96, 15, 0, 0, 0, 0xc4d4e0);
      add('box', facade('tower'), x, 100, mz, 16, 8, 13, 0, 0, 0, 0xc4d4e0);
    }
    add('box', facade('tower'), mx - 2, 107, mz, 88, 5.6, 18, 0, 0, 0.055, 0xd6e2ec);
    add('box', facade('tower'), mx + 46, 104.6, mz, 16, 3.4, 13, 0, 0, -0.24, 0xd6e2ec);
    add('box', glow, mx + 46, 102.1, mz, 13, 0.35, 1.6, 0, 0, -0.24, 0xffe2a8);
    add('box', glow, mx - 44, 104.2, mz, 2.2, 0.4, 14, 0, 0, 0.07, 0xffe2a8);

    // ArtScience Museum — white lotus petals by the water.
    for (let k = -2; k <= 2; k++) {
      add('box', matte, -98 + k * 5.4, 5 + (2 - Math.abs(k)) * 1.2, -214,
        6.2, 10 + (2 - Math.abs(k)) * 2.2, 15, 0, 0, k * 0.2, 0xeef1ec);
    }
    add('box', glow, -98, 0.5, -214, 30, 0.5, 9, 0, 0, 0, 0x6fc7d8);

    // Singapore Flyer — the observation wheel on the bay.
    const fx = 60, fy = 37, fz = -238, R = 30;
    add('torus', glow, fx, fy, fz, R, R, R, 0, 0, 0, 0xa9d8ff);
    for (let i = 0; i < 24; i++) {
      const a = i * TAU / 24;
      add('box', glow, fx + Math.cos(a) * (R + 1.5), fy + Math.sin(a) * (R + 1.5), fz, 2.3, 2.7, 2.0, 0, 0, 0,
        i % 3 ? 0xffe0a6 : 0xfff4d8);
    }
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12;
      add('box', metal, fx + Math.cos(a) * R * 0.5, fy + Math.sin(a) * R * 0.5, fz, 0.28, R, 0.28, 0, 0, a - Math.PI / 2, 0xcfd9e2);
    }
    add('cyl', metal, fx, fy, fz, 3.4, 4.2, 3.4, 0, Math.PI / 2, 0, 0xdde5ea);
    beamXY(fx - 10, 0, fx, fy, fz, 0.85, 0xb9c6d0);
    beamXY(fx + 10, 0, fx, fy, fz, 0.85, 0xb9c6d0);
    add('box', matte, fx, 3, fz + 8, 16, 6, 9, 0, 0, 0, 0xc7d2da);

    // Supertrees at Gardens by the Bay.
    for (const [tx, tz, th] of [[24, -206, 20], [33, -212, 26], [43, -204, 18], [37, -221, 23]]) {
      add('cone', matte, tx, th / 2, tz, 3.4, th, 3.4, 0, Math.PI, 0, 0x4a3a55);
      add('sphere', foliage, tx, th + 1.4, tz, 9, 5, 9, 0, 0, 0, 0x5a4a86);
      add('sphere', glow, tx, th + 1.0, tz, 4.6, 2.4, 4.6, 0, 0, 0, 0xc45cff);
    }

    // Suntec / Bayfront office cluster round the Fountain of Wealth.
    for (const [x, z, h, w] of [[-32, -198, 58, 17], [-43, -214, 44, 15], [31, -200, 62, 18], [44, -218, 48, 16], [-16, -232, 74, 16]]) {
      add('box', facade('tower'), x, h / 2, z, w, h, w * 0.86, 0, 0, 0, 0xc3d2e0);
      add('box', matte, x, h + 0.35, z, w + 0.8, 0.5, w * 0.86 + 0.8, 0, 0, 0, 0x323c47);
    }
    // Fountain of Wealth (plaza centre, z = -180)
    add('cyl', matte, 0, 0.18, -180, 5.0, 0.36, 5.0, 0, 0, 0, 0x8d9094);
    add('cyl', water, 0, 0.42, -180, 4.3, 0.06, 4.3, 0, 0, 0, 0x39d8ff);
    add('cyl', matte, 0, 0.62, -180, 0.72, 0.9, 0.72, 0, 0, 0, 0x9a9c9e);
    add('cyl', matte, 0, 1.36, -180, 1.56, 0.22, 1.56, 0, 0, 0, 0x9a9c9e);
    add('torus', metal, 0, 2.5, -180, 4.2, 4.2, 4.2, 0, Math.PI / 2, 0, 0xb08a4f);
    add('cyl', water, 0, 1.9, -180, 0.14, 1.2, 0.14, 0, 0, 0, 0x9ff0ff);
  }

  batch.flush(group);

  // ---- moving pieces: rain, two bay searchlights ----
  if(sec.osm){
    scene.userData.orchardSky=true;
    return out;
  }
  const rainCount = Math.round((REDUCED ? 0 : 700) * rainScale);
  if (rainCount > 0) {
    out.rain = addRain(scene, { count: rainCount, xHalf: 28, yMax: 84, zNear: 62, zFar: -152, opacity: 0.17, len: 1.4, wind: 2.4, speedMin: 27, speedMax: 44 });
  }
  for (const [sx, col] of [[-1, 0xff8fb0], [1, 0x7fe6ff]]) {
    const geo = new THREE.ConeGeometry(8, 130, 14, 1, true);
    geo.translate(0, -65, 0);
    const cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    }));
    cone.position.set(sx * 34, 24, -150);
    cone.rotation.x = Math.PI - 0.5;
    cone.rotation.z = sx * -0.3;
    scene.add(cone);
    out.updaters.push((dt, t) => { cone.rotation.z = sx * -0.3 + Math.sin(t * 0.22 + sx) * 0.16; });
  }
  return out;
}

