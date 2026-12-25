import {facadeArt,facadeTexture} from './art-images.js?v=sv152';
// ---------- procedural neon-city kit (clean-room, inspired by neon-zenith) ----------
// Reusable detail systems lifted from the worldtest study into the playable
// districts: seeded facade atlases, sign/board catalogues, building grammar,
// rooftop clutter, wet-street reflections, rain and sky-life.
import * as THREE from 'three';
import { mulberry32, clamp } from './config.js?v=sv107';

export const NEON = [0xff4fd8, 0x4fe6ff, 0xffd166, 0xb388ff, 0xff6a5a, 0x6bf0d0];

const THEMES = {
  avenue: { base: ['#1b1430', '#181026', '#201429', '#171a2c'], neon: [0xff4fd8, 0x4fe6ff, 0xffd166, 0xb388ff, 0xff6a5a], glass: 0.5, sky: 0x080314 },
  rooftop: { base: ['#221637', '#1d1730', '#2a1a3a', '#161d36'], neon: [0xff6ad5, 0x57e0ff, 0xffc27a, 0xb388ff, 0x6bf0d0], glass: 0.62, sky: 0x0a0620 },
  tower: { base: ['#241a34', '#1e1732', '#2a1c38', '#171c36'], neon: [0xffcf7a, 0x4fe6ff, 0xb388ff, 0xff5fa2, 0x6bf0d0], glass: 0.7, sky: 0x07041a },
  docks: { base: ['#1a1d2c', '#171a28', '#211c2c', '#141c2c'], neon: [0x4fe6ff, 0xffb15c, 0xff5fa2, 0x8fa8ff, 0xffd166], glass: 0.4, sky: 0x05081a },
  bridge: { base: ['#1e1430', '#1a1732', '#25172f', '#16192e'], neon: [0xff4fd8, 0x3fe8ff, 0xffc46b, 0xb388ff, 0xff6a5a], glass: 0.55, sky: 0x050618 },
};

const ADS = [
  ['VESPER RAMEN', '深夜拉麵', '#ff2e6e', '#ffd166'],
  ['TIGER ENERGY', '能量飲料', '#3fe8ff', '#0b3a6e'],
  ['LOTUS BANK', '蓮花銀行', '#ffd166', '#7a1f4a'],
  ['ZENITH CORP', '天頂集團', '#b388ff', '#4fe6ff'],
  ['ORBIT CABS', '軌道出租', '#4fe6ff', '#ff4fd8'],
  ['KITSUNE ARCADE', '狐遊戲場', '#6bf0d0', '#ff5fa2'],
  ['SILK HOTEL', '絲綢酒店', '#ff6a5a', '#ffd27a'],
  ['NIGHT OWL', '夜貓茶室', '#ffb85c', '#3a1a63'],
  ['HALCYON', '海市蜃樓', '#8fa8ff', '#ff4fd8'],
  ['MIDNIGHT OIL', '午夜燃油', '#ff5fa2', '#6bf0d0'],
];

const SIGNS = [
  ['酒', 'WINE'], ['樓', 'HOTEL'], ['夜', 'NIGHT'], ['電', 'ARCADE'],
  ['金', 'GOLD'], ['藥', 'PHARMACY'], ['麵', 'NOODLES'], ['茶', 'TEA'],
  ['冰', 'ICE'], ['押', 'PAWN'], ['當', '24H'], ['龍', 'DRAGON'],
  ['狐', 'KITSUNE'], ['港', 'HARBOUR'], ['橋', 'BRIDGE'], ['夢', 'DREAM'],
];

const SHOP_COLS = [0xffd18a, 0xffe6b8, 0xff8ac8, 0x7fe8ff, 0xffb15c, 0x9dffcf, 0xff6a7a];
const AWNING_COLS = [0xc83a5a, 0x2f8f9e, 0xd6a23a, 0x7d4cc4, 0x3e8a5c, 0xb84f8a];

export function makeCityKit(seed, themeName) {
  const P = THEMES[themeName] || THEMES.avenue;
  const rand = mulberry32(((seed >>> 0) ^ 0x9e3779b1) >>> 0);
  const hasCanvas = typeof document !== 'undefined' && typeof document.createElement === 'function';

  function tex(w, h, draw, opts) {
    if (!hasCanvas) return null;
    let c;
    try { c = document.createElement('canvas'); } catch (e) { return null; }
    if (!c || !c.getContext) return null;
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (!g || typeof g.fillRect !== 'function') return null;
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    t.wrapS = t.wrapT = (opts && opts.clamp) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    return t;
  }

  const neonPick = () => {
    if (themeName === 'avenue' || themeName === 'rooftop' || themeName === 'tower') return P.neon[Math.floor(rand() * P.neon.length)];
    if (themeName === 'docks') return [0x4fe6ff, 0xffb15c, 0xffd166, 0x8fa8ff][Math.floor(rand() * 4)];
    return P.neon[Math.floor(rand() * P.neon.length)];
  };
  const hexOf = (n) => '#' + n.toString(16).padStart(6, '0');

  // ---------- facade atlas: 4x6 window cells, albedo + emissive ----------
  const litWarm = ['#ffd9a0', '#ffcf8a', '#ffe6c0', '#ffc27a', '#bfe6ff', '#a8d8ff'];
  function makeFacadeSet(glass, variant) {
    const cells = [];
    const litP = glass ? 0.28 + rand() * 0.14 : 0.32 + rand() * 0.18;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
      cells.push({
        lit: rand() < litP,
        col: litWarm[Math.floor(rand() * litWarm.length)],
        dim: rand() < 0.26,
        ac: !glass && rand() < 0.4,
        mullion: glass || rand() < 0.4,
      });
    }
    const base = glass
      ? ['#0a1024', '#0b142a', '#081120', '#0d0f22'][variant % 4]
      : ['#494b50','#56524b','#3e464b','#5b5754','#444d4b'][variant % 5];
    const accent = P.neon[variant % P.neon.length];
    const draw = (g, w, h, emissive) => {
      g.fillStyle = emissive ? '#000000' : base; g.fillRect(0, 0, w, h);
      const cw = w / 4, ch = h / 6;
      if(!emissive&&!glass){
        // Layered masonry joints, subtle plaster stains and sill shadows.
        for(let y=0;y<h;y+=8){g.fillStyle='rgba(16,16,19,.18)';g.fillRect(0,y,w,1);
          for(let x=(y%16?8:0);x<w;x+=16)g.fillRect(x,y,1,8);}
        for(let i=0;i<48;i++){const x=(i*37+variant*13)%w,y=(i*71)%h;g.fillStyle=i%3?'rgba(0,0,0,.045)':'rgba(255,255,255,.045)';g.fillRect(x,y,3+i%5,4+i%7);}
      }
      for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) {
        const cell = cells[r * 4 + c];
        const x = c * cw, y = r * ch;
        const artwork=facadeArt(glass?(variant%2?'towerwindow':'officewindow'):(variant%2?'brickwindow':'apartment'));
        if(artwork){
          if(!emissive){
            g.drawImage(artwork,x,y,cw,ch);
            const reveal=g.createLinearGradient(x,y,x,y+ch);
            reveal.addColorStop(0,'rgba(3,9,16,.55)');reveal.addColorStop(.14,'rgba(3,9,16,.04)');
            reveal.addColorStop(.89,'rgba(3,9,16,.08)');reveal.addColorStop(1,'rgba(2,5,11,.38)');
            g.fillStyle=reveal;g.fillRect(x,y,cw,ch);
            g.fillStyle='rgba(225,234,239,.37)';g.fillRect(x+1,y+ch-3,cw-2,1);
            g.fillStyle='rgba(5,10,15,.50)';g.fillRect(x,y,2,ch);
            if(cell.mullion)g.fillRect(x+cw*.49,y+ch*.25,2,ch*.46);
            g.fillStyle=cell.lit?cell.col:'#070c15';g.globalAlpha=cell.lit?.12:.28;
            g.fillRect(x+cw*.24,y+ch*.25,cw*.52,ch*.46);g.globalAlpha=1;
          }else if(cell.lit){
            g.fillStyle=cell.col;g.globalAlpha=cell.dim?.23:.43;g.fillRect(x+cw*.26,y+ch*.27,cw*.48,ch*.40);g.globalAlpha=1;
          }
          continue;
        }
        if (glass) {
          if (!emissive) {
            g.fillStyle = 'rgba(8,12,26,0.92)'; g.fillRect(x + 2, y + 2, cw - 4, ch - 4);
            g.fillStyle = 'rgba(170,205,255,0.16)'; g.fillRect(x + 3, y + 4, cw - 6, 2);
            if (cell.lit) { g.fillStyle = cell.col; g.globalAlpha = cell.dim ? 0.38 : 0.82; g.fillRect(x + 3, y + 5, cw - 6, ch - 10); g.globalAlpha = 1; }
          } else if (cell.lit) {
            g.fillStyle = cell.col; g.globalAlpha = cell.dim ? 0.45 : 0.95; g.fillRect(x + 3, y + 5, cw - 6, ch - 10); g.globalAlpha = 1;
          }
          if (!emissive) { g.fillStyle = 'rgba(4,7,16,0.75)'; g.fillRect(x + cw / 2 - 0.5, y, 1, ch); }
        } else {
          if (!emissive) {
            g.fillStyle='rgba(215,207,192,.25)';g.fillRect(x+2,y+3,cw-4,ch-5);g.fillStyle = 'rgba(6,5,8,0.82)'; g.fillRect(x + 4, y + 5, cw - 8, ch - 9);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x+1,y+ch-3,cw-2,2);
            if (cell.lit) { g.fillStyle = cell.col; g.globalAlpha = cell.dim ? 0.5 : 0.86; g.fillRect(x + 5, y + 6, cw - 10, ch - 13); g.globalAlpha = 1; }
            if (cell.ac) { g.fillStyle = '#34333a'; g.fillRect(x + cw * 0.56, y + ch * 0.66, cw * 0.26, ch * 0.2); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x + cw * 0.58, y + ch * 0.68, cw * 0.22, 1); }
            if (cell.mullion) { g.fillStyle = 'rgba(16,12,18,0.7)'; g.fillRect(x + cw / 2 - 0.5, y + 4, 1, ch - 8); }
          } else if (cell.lit) {
            g.fillStyle = cell.col; g.globalAlpha = cell.dim ? 0.44 : 0.9; g.fillRect(x + 5, y + 6, cw - 10, ch - 13); g.globalAlpha = 1;
          }
        }
      }
      if (!emissive) {
        g.fillStyle = 'rgba(0,0,0,0.34)';
        for (let y = 0; y < h; y += ch) g.fillRect(0, y, w, 2);
      }
      // occasional neon accent strip in emissive for vertical life
      if (emissive && variant % 4 === 0) {
        g.fillStyle = hexOf(accent); g.globalAlpha = 0.38;
        g.fillRect(w - 4, 0, 3, h); g.globalAlpha = 1;
      }
    };
    return {
      albedo: tex(384, 576, (g, w, h) => draw(g, w, h, false)),
      emissive: tex(384, 576, (g, w, h) => draw(g, w, h, true)),
      glass, base, accent,
    };
  }

  const facadeSets = [];
  for (let i = 0; i < 5; i++) {
    facadeSets.push(makeFacadeSet(false, i));
    facadeSets.push(makeFacadeSet(true, i));
  }
  const facadeCache = new Map();
  function facade(style, w, h) {
    const si = ((style | 0) % facadeSets.length + facadeSets.length) % facadeSets.length;
    const set = facadeSets[si];
    const rx = Math.max(1, Math.round(w / 10));
    const ry = Math.max(1, Math.round(h / 18));
    const key = `${si}|${rx}|${ry}`;
    if (facadeCache.has(key)) return facadeCache.get(key);
    const mat = new THREE.MeshStandardMaterial({
      color: set.albedo ? 0xffffff : (set.glass ? 0x172340 : 0x2b2622),
      roughness: set.glass ? 0.36 : 0.82,
      metalness: set.glass ? 0.4 : 0.05,
      emissive: set.albedo ? 0xffffff : 0x221522,
      emissiveIntensity: set.albedo ? 1.25 : 0.5,
    });
    if (set.albedo && set.emissive) {
      const m = set.albedo.clone(); m.needsUpdate = true; m.repeat.set(rx, ry); mat.map = m; mat.bumpMap=m; mat.bumpScale=set.glass?.014:.052;
      const e = set.emissive.clone(); e.needsUpdate = true; e.repeat.set(rx, ry); mat.emissiveMap = e;
    }
    facadeCache.set(key, mat);
    return mat;
  }
  function pickFacade(glassChance) {
    const wantGlass = rand() < (glassChance != null ? glassChance : P.glass);
    return Math.floor(rand() * 5) * 2 + (wantGlass ? 1 : 0);
  }

  // ---------- LED ad boards ----------
  const adMats = ADS.map(([brand, sub, c1, c2], i) => {
    const t = tex(256, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c1); gr.addColorStop(0.55, '#090512'); gr.addColorStop(1, c2);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = c1; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#fff5e8'; g.font = '800 28px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(brand, w / 2, h * 0.42);
      g.fillStyle = c2; g.font = '700 18px ui-monospace, monospace';
      g.fillText(sub, w / 2, h * 0.72);
      for (let k = 0; k < 24; k++) { g.fillStyle = `rgba(255,255,255,${0.06 + (k % 3) * 0.05})`; g.fillRect(10 + (k * 37 + i * 11) % (w - 20), 10, 2, h - 20); }
      g.fillStyle = 'rgba(4,3,10,0.22)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    }, { clamp: true });
    return new THREE.MeshBasicMaterial({
      map: t || null, color: t ? 0xffffff : c1,
      side: THREE.DoubleSide, toneMapped: false, fog: true,
    });
  });

  // ---------- vertical neon signs ----------
  const signMats = SIGNS.map(([glyph, sub], i) => {
    const col = ['#ff4fd8', '#4fe6ff', '#ffd166', '#ff6a5a', '#6bf0d0', '#b388ff'][i % 6];
    const t = tex(96, 256, (g, w, h) => {
      g.fillStyle = '#07040f'; g.fillRect(0, 0, w, h);
      g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10);
      g.shadowColor = col; g.shadowBlur = 18;
      g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 56px serif'; g.fillText(glyph, w / 2, h * 0.34);
      g.font = '800 34px serif'; g.fillText(glyph.slice(-1), w / 2, h * 0.58);
      g.shadowBlur = 8; g.fillStyle = '#fff5e8'; g.font = '700 14px ui-monospace, monospace';
      g.fillText(sub, w / 2, h * 0.82);
      g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.14)';
      for (let k = 0; k < 8; k++) g.fillRect(14, 22 + k * 28, w - 28, 1);
    }, { clamp: true });
    return new THREE.MeshBasicMaterial({
      map: t || null, color: t ? 0xffffff : col,
      side: THREE.DoubleSide, toneMapped: false,
    });
  });

  // ---------- marquee / vertical text signs ----------
  const marqueeCache = new Map();
  function marqueeMat(text, colorHex, vertical) {
    const key = `${text}|${colorHex}|${vertical ? 1 : 0}`;
    if (marqueeCache.has(key)) return marqueeCache.get(key);
    const W = vertical ? 128 : 512, H = vertical ? 512 : 128;
    const col = hexOf(typeof colorHex === 'string' ? parseInt(colorHex.replace('#', ''), 16) : colorHex);
    const t = tex(W, H, (g, w, h) => {
      g.fillStyle = '#06040d'; g.fillRect(0, 0, w, h);
      g.strokeStyle = col; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
      g.shadowColor = col; g.shadowBlur = 20;
      g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (vertical) {
        const chars = Array.from(text);
        g.font = `800 ${Math.min(64, Math.floor(320 / Math.max(1, chars.length)))}px Georgia, serif`;
        chars.forEach((ch, i) => g.fillText(ch, w / 2, h * (i + 0.5) / chars.length));
      } else {
        g.font = '800 62px "Trebuchet MS", Arial, sans-serif';
        g.fillText(text, w / 2, h / 2 + 4);
      }
      g.shadowBlur = 6; g.fillStyle = 'rgba(255,246,255,0.7)';
      if (!vertical) { g.font = '700 32px "Trebuchet MS", Arial, sans-serif'; g.fillText(text, w / 2, h / 2 + 4); }
    }, { clamp: true });
    const mat = new THREE.MeshBasicMaterial({
      map: t || null, color: t ? 0xffffff : colorHex,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      side: THREE.DoubleSide, toneMapped: false, fog: false,
    });
    marqueeCache.set(key, mat);
    return mat;
  }

  // ---------- flat materials / helpers ----------
  const glowCache = new Map();
  function glowMat(hex, opacity) {
    const op = opacity != null ? opacity : 0.2;
    const key = `${hex}|${op}`;
    if (glowCache.has(key)) return glowCache.get(key);
    const m = new THREE.MeshBasicMaterial({
      color: hex, transparent: true, opacity: op, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    glowCache.set(key, m);
    return m;
  }
  const neonMatCache = new Map();
  function neonMat(hex) {
    if (neonMatCache.has(hex)) return neonMatCache.get(hex);
    const m = new THREE.MeshBasicMaterial({ color: hex, toneMapped: false });
    neonMatCache.set(hex, m);
    return m;
  }
  const shopMats = SHOP_COLS.map((hex,i) => {
    const map=facadeTexture(['retail','cafe','closedshop','retail','ticket'][i%5]);
    return map?new THREE.MeshStandardMaterial({map,color:0xffffff,roughness:.78,metalness:.08,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.16,side:THREE.DoubleSide}):
      new THREE.MeshBasicMaterial({color:hex,transparent:true,opacity:.92,side:THREE.DoubleSide,toneMapped:false});
  });
  const awningMats = AWNING_COLS.map((hex) => new THREE.MeshStandardMaterial({
    color: hex, roughness: 0.68, metalness: 0.04,
  }));
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1b1830, roughness: 0.45, metalness: 0.55 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0b0718, roughness: 0.85, metalness: 0.1 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2a3048, roughness: 0.48, metalness: 0.62 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x343c56, roughness: 0.52, metalness: 0.5 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x191a2a, roughness: 0.85, metalness: 0.08 });
  const acMat = new THREE.MeshStandardMaterial({ color: 0x30323d, roughness: 0.62, metalness: 0.32 });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff2a3a, toneMapped: false });

  function box(scene, w, h, d, x, y, z, mat, opts) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (opts && opts.ry) m.rotation.y = opts.ry;
    if (opts && opts.rx) m.rotation.x = opts.rx;
    if (opts && opts.rz) m.rotation.z = opts.rz;
    if (opts && opts.cast) m.castShadow = true;
    if (opts && opts.recv) m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  function plane(scene, w, h, x, y, z, mat, ry, rx) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    if (rx) m.rotation.x = rx;
    scene.add(m);
    return m;
  }

  function addVerticalSign(scene, x, y, z, w, h, ry, idx) {
    const mat = signMats[((idx != null ? idx : Math.floor(rand() * signMats.length)) % signMats.length + signMats.length) % signMats.length];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    scene.add(m);
    // thin steel bracket above/below, oriented with the face
    const alongX = Math.abs(Math.sin(ry || 0)) > 0.5;
    const bw = alongX ? 0.1 : w * 0.9, bd = alongX ? w * 0.9 : 0.1;
    box(scene, bw, 0.09, bd, x, y + h / 2 + 0.1, z, darkMetal);
    box(scene, bw, 0.09, bd, x, y - h / 2 - 0.1, z, darkMetal);
    return m;
  }
  function addAdBoard(scene, x, y, z, w, h, ry, idx, withGlow) {
    const mat = adMats[((idx != null ? idx : Math.floor(rand() * adMats.length)) % adMats.length + adMats.length) % adMats.length];
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    scene.add(m);
    box(scene, Math.abs(Math.cos(ry || 0)) * w + Math.abs(Math.sin(ry || 0)) * 0.25 + 0.2, 0.14, Math.abs(Math.cos(ry || 0)) * 0.25 + Math.abs(Math.sin(ry || 0)) * w + 0.2, x, y + h / 2 + 0.09, z, darkMetal);
    if (withGlow !== false) {
      const gm = glowMat(0xff4fd8, 0.09);
      const g = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.2, h * 1.25), gm);
      g.position.set(x, y, z);
      g.rotation.y = ry || 0;
      g.position.addScaledVector(new THREE.Vector3(Math.sin(ry || 0), 0, Math.cos(ry || 0)), 0.06);
      scene.add(g);
    }
    return m;
  }

  // ---------- rooftop clutter ----------
  function addCrown(scene, cx, cz, w, d, top) {
    const k = rand();
    const col = neonPick();
    if (k < 0.32) {
      const fh = 3.5 + rand() * 6, p = 0.55;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(scene, p, fh, p, cx + sx * (w / 2 - p / 2), top + fh / 2, cz + sz * (d / 2 - p / 2), darkMetal);
      if (rand() < 0.65) {
        box(scene, w, 0.28, p, cx, top + fh, cz - d / 2 + p / 2, neonMat(col));
        box(scene, w, 0.28, p, cx, top + fh, cz + d / 2 - p / 2, neonMat(col));
        box(scene, p, 0.28, d, cx - w / 2 + p / 2, top + fh, cz, neonMat(col));
        box(scene, p, 0.28, d, cx + w / 2 - p / 2, top + fh, cz, neonMat(col));
      }
      box(scene, w * 0.36, 1.2, d * 0.36, cx, top + 0.7, cz, acMat);
    } else if (k < 0.56) {
      const r = Math.min(w, d) * 0.25, dh = 2.6 + rand() * 4;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.86, r, dh, 12), steelMat);
      drum.position.set(cx, top + dh / 2, cz); scene.add(drum);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, 0.16, 5, 16), neonMat(col));
      ring.rotation.x = Math.PI / 2; ring.position.set(cx, top + dh + 0.06, cz); scene.add(ring);
    } else if (k < 0.78) {
      let sw = w * 0.76, sd = d * 0.76, y = top;
      for (let i = 0; i < 2; i++) {
        const hh = 2.2 + rand() * 3.2;
        box(scene, sw, hh, sd, cx, y + hh / 2, cz, concreteMat);
        box(scene, sw + 0.4, 0.18, sd + 0.4, cx, y + hh, cz, neonMat(col));
        y += hh; sw *= 0.66; sd *= 0.66;
      }
    } else {
      box(scene, w * 1.03, 0.36, d * 1.03, cx, top + 0.18, cz, darkMetal);
      box(scene, w * 0.4, 1.8 + rand() * 1.8, d * 0.4, cx, top + 1.7, cz, concreteMat);
    }
    if (rand() < 0.5) box(scene, w * 1.02, 0.15, d * 1.02, cx, top - 0.1, cz, neonMat(neonPick()));
  }

  function addRoofDetails(scene, cx, cz, w, d, top, opts) {
    const o = opts || {};
    const detail = o.detail !== false;
    if (detail) {
      addCrown(scene, cx, cz, w, d, top);
      if (rand() < 0.55) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.9 + rand() * 0.6, 1.0 + rand() * 0.5, 2.0 + rand() * 1.4, 8), tankMat);
        tank.position.set(cx + (rand() - 0.5) * w * 0.45, top + 1.4, cz + (rand() - 0.5) * d * 0.45);
        scene.add(tank);
      }
      // AC boxes clustered on the roof
      const nAC = 2 + Math.floor(rand() * 3);
      for (let i = 0; i < nAC; i++) {
        box(scene, 0.9 + rand() * 0.6, 0.55, 0.65 + rand() * 0.4, cx + (rand() - 0.5) * w * 0.55, top + 0.5, cz + (rand() - 0.5) * d * 0.55, acMat);
      }
      if (top > 26 && rand() < 0.5) {
        const mh = 6 + rand() * 11;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, mh, 6), steelMat);
        mast.position.set(cx + (rand() - 0.5) * w * 0.3, top + mh / 2, cz + (rand() - 0.5) * d * 0.3); scene.add(mast);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.26, 6, 5), redMat);
        beacon.position.set(mast.position.x, top + mh + 0.25, mast.position.z); scene.add(beacon);
      }
    }
    if (o.ad) {
      const aw = Math.min(w * 0.72, 8 + rand() * 5), ah = aw * 0.48;
      addAdBoard(scene, cx + (rand() - 0.5) * w * 0.25, top + 2.4 + ah / 2 + rand() * 3, cz + d * 0.42, aw, ah, 0, null, true);
      box(scene, 0.12, 2.2, 0.12, cx - aw * 0.3, top + 1.1, cz + d * 0.4, steelMat);
      box(scene, 0.12, 2.2, 0.12, cx + aw * 0.3, top + 1.1, cz + d * 0.4, steelMat);
    }
  }

  // ---------- tower grammar: setback / twin bridge / cantilever / finned ----------
  function addTower(scene, cx, cz, w, d, H, opts) {
    const o = opts || {};
    const simple = !!o.simple;
    const styleA = pickFacade(o.glass != null ? o.glass : P.glass);
    const styleB = pickFacade(o.glass != null ? o.glass : P.glass);
    const kind = o.kind != null ? o.kind : Math.floor(rand() * 4);
    const podH = Math.min(H * 0.3, o.podH != null ? o.podH : 4 + rand() * 6);
    box(scene, w, podH, d, cx, podH / 2, cz, facade(styleB, w, podH), { recv: true });
    let top = H;
    if (simple) {
      box(scene, w * 0.92, H - podH, d * 0.92, cx, podH + (H - podH) / 2, cz, facade(styleA, w * 0.92, H - podH));
      if (rand() < 0.7) box(scene, w * 0.96, 0.5, d * 0.96, cx, H + 0.25, cz, darkMetal);
    } else if (kind === 0) {
      let y = podH, cw = w * 0.87, cd = d * 0.87;
      const steps = 2 + Math.floor(rand() * 2);
      for (let i = 0; i < steps; i++) {
        const y1 = i === steps - 1 ? H : y + (H - y) / (steps - i) * (0.56 + rand() * 0.18);
        box(scene, cw, y1 - y, cd, cx, (y + y1) / 2, cz, facade(i % 2 ? styleA : styleB, cw, y1 - y));
        box(scene, cw + 0.9, 0.48, cd + 0.9, cx, y1 - 0.24, cz, darkMetal);
        y = y1; cw *= 0.78; cd *= 0.78;
      }
    } else if (kind === 1) {
      const gap = 3 + rand() * 3, alongX = w >= d;
      const tw = alongX ? (w - gap) / 2 : w, td = alongX ? d : (d - gap) / 2;
      const off = alongX ? (w - gap) / 4 + gap / 2 : 0;
      const offZ = alongX ? 0 : (d - gap) / 4 + gap / 2;
      const h2 = H * (0.8 + rand() * 0.16);
      box(scene, tw, H - podH, td, cx - off, podH + (H - podH) / 2, cz - offZ, facade(styleA, tw, H - podH));
      box(scene, tw, h2 - podH, td, cx + off, podH + (h2 - podH) / 2, cz + offZ, facade(styleB, tw, h2 - podH));
      const by = podH + (Math.min(H, h2) - podH) * 0.58;
      const gl = alongX ? gap + 1.6 : Math.min(tw, td) * 0.45, gd = alongX ? Math.min(tw, td) * 0.45 : gap + 1.6;
      box(scene, gl, 1.0, gd, cx, by, cz, darkMetal);
      box(scene, alongX ? gap + 1.6 : 0.14, 0.12, alongX ? 0.14 : gap + 1.6, cx, by + 0.56, cz, neonMat(neonPick()));
      top = Math.max(H, h2);
    } else if (kind === 2) {
      const n = 2 + Math.floor(rand() * 2);
      let y = podH;
      for (let i = 0; i < n; i++) {
        const hh = (H - podH) / n;
        const ww = w * (0.62 + rand() * 0.22), dd = d * (0.62 + rand() * 0.22);
        const ox = (rand() - 0.5) * Math.max(0, (w - ww) * 0.7), oz = (rand() - 0.5) * Math.max(0, (d - dd) * 0.7);
        box(scene, ww, hh * 0.94, dd, cx + ox, y + hh * 0.47, cz + oz, facade(i % 2 ? styleA : styleB, ww, hh));
        box(scene, ww + 0.8, 0.44, dd + 0.8, cx + ox, y + hh * 0.94, cz + oz, darkMetal);
        y += hh;
      }
    } else {
      box(scene, w * 0.92, H - podH, d * 0.92, cx, podH + (H - podH) / 2, cz, facade(styleA, w * 0.92, H - podH));
      const finMat = neonMat(neonPick());
      const nF = Math.max(2, Math.min(7, Math.floor(d / 4)));
      for (let i = 0; i < nF; i++) {
        const fz = cz - d * 0.43 + i * (d * 0.86 / Math.max(1, nF - 1));
        for (const sx of [-1, 1]) box(scene, 0.24, H - podH, 0.4, cx + sx * (w * 0.46 + 0.16), podH + (H - podH) / 2, fz, finMat);
      }
    }
    if (!simple) addCrown(scene, cx, cz, w * 0.82, d * 0.82, top);
    else if (rand() < 0.55) box(scene, w * 0.72, 0.28, d * 0.22, cx, top + 0.6, cz, neonMat(neonPick()));
    if (o.ad && rand() < (o.adChance != null ? o.adChance : 0.3)) {
      const aw = Math.min(w * 0.7, 6 + rand() * 4), ah = aw * 0.48;
      addAdBoard(scene, cx + (rand() - 0.5) * w * 0.3, Math.min(H * 0.66, 8 + rand() * 22), cz + d * 0.47, aw, ah, 0, null, true);
    }
    return top;
  }

  function addSpire(scene, bx, bz, baseW, baseH, opts) {
    const o = opts || {};
    const tintA = o.neonA || P.neon[0], tintB = o.neonB || P.neon[1];
    box(scene, baseW, 22, baseW, bx, 11, bz, facade(1, baseW, 22));
    let y = 22, w = baseW * 0.84;
    const tiers = o.tiers || 6;
    for (let i = 0; i < tiers; i++) {
      const hh = 22 + i * 4;
      box(scene, w, hh, w, bx, y + hh / 2, bz, facade(i % 2 ? 1 : 2, w, hh));
      box(scene, w + 1.1, 0.45, w + 1.1, bx, y + hh, bz, neonMat(i % 2 ? tintB : tintA));
      y += hh; w *= 0.76;
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.8, baseH || 48, 8), steelMat);
    mast.position.set(bx, y + (baseH || 48) / 2, bz); scene.add(mast);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.0, 8, 6), redMat);
    beacon.position.set(bx, y + (baseH || 48) + 1, bz); scene.add(beacon);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(w * 1.2, 0.26, 6, 20), neonMat(tintB));
    ring.rotation.x = Math.PI / 2; ring.position.set(bx, y - 2, bz); scene.add(ring);
    return y;
  }

  function addSkyline(scene, opts) {
    const o = Object.assign({ zNear: -130, zFar: -320, xNear: 30, xFar: 105, perSide: 14, minH: 38, maxH: 130, adChance: 0.25, center: false }, opts || {});
    for (const side of [-1, 1]) {
      for (let i = 0; i < o.perSide; i++) {
        const t = rand();
        const z = o.zNear + (o.zFar - o.zNear) * t + (rand() - 0.5) * 10;
        const x = side * (o.xNear + rand() * (o.xFar - o.xNear));
        const w = 13 + rand() * 14, d = 13 + rand() * 14;
        const H = o.minH + Math.pow(rand(), 1.3) * (o.maxH - o.minH);
        addTower(scene, x, z, w, d, H, { simple: true, podH: 4 + rand() * 8, ad: true, adChance: o.adChance });
      }
    }
    if (o.center) {
      const n = o.centerCount != null ? o.centerCount : 16;
      for (let i = 0; i < n; i++) {
        const x = (rand() - 0.5) * (o.xFar * 1.7);
        const z = o.zFar - 4 - rand() * 70;
        const w = 15 + rand() * 16, d = 15 + rand() * 16;
        const H = o.minH + 15 + Math.pow(rand(), 1.2) * (o.maxH - o.minH);
        addTower(scene, x, z, w, d, H, { simple: true, podH: 4 + rand() * 7, ad: rand() < 0.3, adChance: 0.35 });
      }
    }
  }

  // ---------- wet-street neon reflections ----------
  function addWetReflections(scene, opts) {
    const o = Object.assign({ xMin: -6, xMax: 6, zStart: 100, zEnd: -140, count: 26, widthMin: 0.7, widthMax: 2.4, lenMin: 5, lenMax: 16, y: 0.032 }, opts || {});
    for (let i = 0; i < o.count; i++) {
      const col = neonPick();
      const mat = glowMat(col, 0.08 + rand() * 0.11);
      const w = o.widthMin + rand() * (o.widthMax - o.widthMin);
      const l = o.lenMin + rand() * (o.lenMax - o.lenMin);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mat);
      p.rotation.x = -Math.PI / 2;
      p.position.set(o.xMin + rand() * (o.xMax - o.xMin), o.y + (i % 4) * 0.004, o.zStart + rand() * (o.zEnd - o.zStart));
      scene.add(p);
    }
  }

  // ---------- rain: additive line streaks (animated, wind-slanted) ----------
  function addRain(scene, opts) {
    const o = Object.assign({ count: 700, xHalf: 32, yMax: 95, zNear: 64, zFar: -150, opacity: 0.22, len: 1.4, wind: 2.4, speedMin: 27, speedMax: 44 }, opts || {});
    const drops = [];
    const pos = new Float32Array(o.count * 6);
    for (let i = 0; i < o.count; i++) {
      drops.push({
        x: (rand() - 0.5) * o.xHalf * 2,
        y: rand() * o.yMax,
        z: o.zFar + rand() * (o.zNear - o.zFar),
        speed: o.speedMin + rand() * (o.speedMax - o.speedMin),
        len: o.len * (0.62 + rand() * 0.85),
        bright: 0.55 + rand() * 0.5,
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
        const d = drops[i];
        const j = i * 6;
        // top of streak trails opposite the fall velocity (wind + gravity)
        const k = d.len / d.speed;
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
        if (d.x > o.xHalf) d.x -= o.xHalf * 2;
        else if (d.x < -o.xHalf) d.x += o.xHalf * 2;
      }
      write();
    }
    write();
    rain.userData.tick = tick;
    scene.add(rain);
    return rain;
  }

  // ---------- sky traffic / drones far above the action ----------
  function addSkyTraffic(scene, opts) {
    const o = Object.assign({ count: 8, yMin: 34, yMax: 72, xHalf: 62, zNear: -46, zFar: -150, speed: 4.5 }, opts || {});
    const craft = [];
    const bodyMats = [darkMetal, steelMat];
    for (let i = 0; i < o.count; i++) {
      const g = new THREE.Group();
      const col = neonPick();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.55), bodyMats[i % 2]);
      g.add(body);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.12), glowMat(col, 0.8));
      strip.position.set(0, -0.2, 0); g.add(strip);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.18), neonMat(i % 2 ? 0xfff0c8 : 0xff3b4e));
      head.position.set(i % 3 === 0 ? -0.85 : 0.85, 0, 0); g.add(head);
      const y = o.yMin + rand() * (o.yMax - o.yMin);
      const z = o.zNear + rand() * (o.zFar - o.zNear);
      const dir = rand() < 0.5 ? 1 : -1;
      const speed = o.speed * (0.6 + rand() * 0.7);
      g.position.set((rand() - 0.5) * o.xHalf * 2, y, z);
      g.userData = { dir, speed, xHalf: o.xHalf };
      scene.add(g);
      craft.push(g);
    }
    return (dt) => {
      for (const g of craft) {
        const d = g.userData;
        g.position.x += d.dir * d.speed * dt;
        if (g.position.x > d.xHalf) g.position.x = -d.xHalf;
        else if (g.position.x < -d.xHalf) g.position.x = d.xHalf;
      }
    };
  }

  // ---------- searchlight beams / sky glow ----------
  function addSearchlight(scene, x, y, z, color, opts) {
    const o = Object.assign({ length: 110, spread: 9, opacity: 0.11, tiltX: -0.5, tiltZ: 0.2 }, opts || {});
    const geo = new THREE.ConeGeometry(o.spread, o.length, 16, 1, true);
    geo.translate(0, -o.length / 2, 0);
    const mat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: o.opacity, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const cone = new THREE.Mesh(geo, mat);
    cone.position.set(x, y, z);
    cone.rotation.x = Math.PI + o.tiltX;
    cone.rotation.z = o.tiltZ;
    scene.add(cone);
    return (dt, t) => {
      cone.rotation.z = o.tiltZ + Math.sin(t * 0.22 + x * 0.1) * 0.18;
    };
  }

  // ---------- holographic koi / serpent set-piece ----------
  function addHoloFish(scene, opts) {
    const o = Object.assign({ x: 0, y: 26, z: -58, scale: 1, color: 0x6bf0d0, color2: 0xff4fd8, speed: 0.35 }, opts || {});
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: o.color, wireframe: true, transparent: true, opacity: 0.42, toneMapped: false });
    const mat2 = new THREE.MeshBasicMaterial({ color: o.color2, wireframe: true, transparent: true, opacity: 0.3, toneMapped: false });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 6), mat);
    body.scale.set(1.85, 0.72, 0.48);
    g.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.2, 4), mat2);
    tail.rotation.z = Math.PI / 2; tail.position.x = -3.54; tail.scale.set(1, 1, 0.4); g.add(tail);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.5, 4), mat2);
    fin.position.set(0.2, 1.05, 0); fin.scale.set(1, 1, 0.3); g.add(fin);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false }));
      eye.position.set(2.25, 0.35, s * 0.48); g.add(eye);
    }
    g.position.set(o.x, o.y, o.z);
    g.scale.setScalar(o.scale);
    scene.add(g);
    return (dt, t) => {
      g.position.x = o.x + Math.sin(t * 0.16 + o.speed) * 16;
      g.position.y = o.y + Math.sin(t * 0.42) * 1.5;
      g.rotation.y = Math.PI + Math.sin(t * 0.2) * 0.25;
      g.rotation.z = Math.sin(t * 0.5) * 0.08;
      tail.rotation.y = Math.sin(t * 2.2) * 0.45;
    };
  }

  // ---------- atmospheric backdrop helpers ----------
  function addHorizonGlow(scene, z, color, opacity, width, height) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(width || 360, height || 110), glowMat(color, opacity != null ? opacity : 0.07));
    m.position.set(0, (height || 110) * 0.3, z);
    scene.add(m);
    return m;
  }

  return {
    theme: themeName, P, rand, tex, neonPick, facade, pickFacade,
    adMats, signMats, shopMats, awningMats, darkMetal, roofMat, steelMat, tankMat, concreteMat, acMat, redMat,
    glowMat, neonMat, marqueeMat,
    box, plane, addVerticalSign, addAdBoard, addRoofDetails, addTower, addSpire,
    addSkyline, addWetReflections, addRain, addSkyTraffic, addSearchlight, addHoloFish, addHorizonGlow,
  };
}


// Shared distant skyline for every exterior district. Foreground architecture
// stays area-specific; the city beyond it uses one seeded facade texture/style.
export function addVesperCityBackdrop(scene) {
  const kit = makeCityKit(0x56535052, 'avenue');
  kit.addSkyline(scene, {
    zNear: -48, zFar: -258, xNear: 20, xFar: 118,
    perSide: 15, minH: 34, maxH: 146, adChance: 0.32,
    center: true, centerCount: 14,
  });
  kit.addSpire(scene, 0, -218, 22, 50, {
    tiers: 5, neonA: 0xff4fd8, neonB: 0x4fe6ff,
  });
  return kit;
}
