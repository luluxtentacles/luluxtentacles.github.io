import {fillDistrictSteps} from './city-blocks.js?v=sv133';
import {paintSign} from './signage.js?v=sv107';
import {addUrbanGround} from './urban-ground.js?v=sv107';
import { AVENUE_STAIR } from './sniper-nav.js?v=sv107';
import {EXPANSION_SPECS} from './expansion-layouts.js?v=sv107';
import {buildExpansionDistrict} from './expansion-world.js?v=sv120';
import {dressDistrict} from './district-detail.js?v=sv107';
import {finishEnvironmentSteps,separateCoplanarWalls} from './scene-art.js?v=sv133';
// ---------- textures ----------
import * as THREE from 'three';
import { AVENUE_SPOTS, TAU, mulberry32, LOCATIONS, FOV_WIDE, REDUCED } from './config.js?v=sv107';
import { makeCityKit } from './city-kit.js?v=sv107';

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
    for (let i = 0; i < 150; i++) {
      const fx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const fy = Math.abs(Math.sin(i * 78.233) * 12345.6789) % 1;
      if (fy > 0.55) continue;
      g.fillStyle = `rgba(235,225,255,${(0.2 + fx * 0.55).toFixed(2)})`;
      const sz = fx > 0.9 ? 2 : 1;
      g.fillRect(fx * w, fy * h * 0.62, sz, sz);
    }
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
    const glow = g.createLinearGradient(0, h * 0.83, 0, h * 0.95);
    glow.addColorStop(0, 'rgba(255,120,190,0)');
    glow.addColorStop(0.4, 'rgba(255,120,190,0.32)');
    glow.addColorStop(1, 'rgba(255,120,190,0)');
    g.fillStyle = glow;
    g.fillRect(0, h * 0.83, w, h * 0.12);
  });
}

function finishSkyBackground(scene){
 const skyMap=canvasTex(16,256,(g,w,h)=>{const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#101725');grad.addColorStop(.44,'#293b50');grad.addColorStop(.53,'#60515e');grad.addColorStop(.65,'#242d3f');grad.addColorStop(1,'#171d29');g.fillStyle=grad;g.fillRect(0,0,w,h);});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(850,24,16),new THREE.MeshBasicMaterial({map:skyMap,side:THREE.BackSide,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));
 dome.name='360-degree-background';dome.renderOrder=-1000;dome.frustumCulled=false;dome.userData.keepBackdrop=true;scene.add(dome);
 scene.traverse(o=>{if(o.isMesh&&o.geometry?.type==='PlaneGeometry'&&o.material?.fog===false&&o.material?.depthWrite===false&&!o.material?.transparent&&o.geometry.parameters.width>=100){o.renderOrder=-999;o.material.depthTest=false;o.userData.keepBackdrop=true;}});
}

function makeFacadeMaps(variant) {
  const pal = [
    ['#ff6ad5', '#4fe3ff', '#ffd166'],
    ['#b388ff', '#ff7ab8', '#6bf0d0'],
    ['#ffb15c', '#57d8ff', '#ff5fa2'],
    ['#7c6cff', '#ffcf5c', '#3ee6c4'],
  ][variant % 4];
  const wall = ['#150a2c', '#1a0d34', '#120a26', '#1c0f38'][variant % 4];
  const cols = 5, rows = 12;
  const lit = (r, c) => Math.sin(variant * 91.7 + r * 13.3 + c * 7.1) > 0.12;
  const map = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    for (let r = 0; r < rows; r++) g.fillRect(0, 6 + r * 42, w, 2);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = 14 + c * 46, y = 8 + r * 41;
        g.fillStyle = lit(r, c) ? '#ffe0b0' : '#22164a';
        g.fillRect(x, y, 31, 32);
        g.fillStyle = 'rgba(18,10,40,0.45)';
        g.fillRect(x, y + 24, 31, 3);
      }
    }
  });
  const emissiveMap = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!lit(r, c)) continue;
        const x = 14 + c * 46, y = 8 + r * 41;
        g.fillStyle = pal[(r * 7 + c * 3 + variant) % pal.length];
        g.fillRect(x, y, 31, 32);
        g.fillStyle = 'rgba(0,0,0,0.45)';
        g.fillRect(x, y + 24, 31, 3);
      }
    }
  });
  return { map, emissiveMap };
}

function makeSignTexture(text, color) {
  return canvasTex(512, 128, (g, w, h) => {
    paintSign(g,w,h,text,color);
  });
}

// ---------- scene helper mats ----------
function matStd(hex, rough = 0.75, metal = 0.05, em = 0x000000, ei = 0) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, emissive: em, emissiveIntensity: ei });
}
function matBasic(hex, opts) {
  return new THREE.MeshBasicMaterial(Object.assign({ color: hex, toneMapped: false }, opts || {}));
}
function box(scene, w, h, d, x, y, z, mat, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (!opts || opts.cast !== false) m.castShadow = false;
  if (opts && opts.recv) m.receiveShadow = true;
  scene.add(m);
  return m;
}
function sphere(scene, r, x, y, z, mat, ws = 10, hs = 8) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat);
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}

// ---------- avenue location ----------
export function buildAvenue(scene) {
  const out = { decor: [], updaters: [] };
  const kit = makeCityKit(0x0A1E, 'avenue');
  scene.background = new THREE.Color(0x080314);
  scene.fog = new THREE.Fog(0x1a0936, 120, 520);

  scene.add(new THREE.HemisphereLight(0x9a6bff, 0x1a0a2e, 1.15));
  const sun = new THREE.DirectionalLight(0xffd0b0, 2.3);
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
  scene.add(sun);
  scene.add(sun.target);

  const pl1 = new THREE.PointLight(0xff4fd8, 90, 38, 2); pl1.position.set(-7, 5, 6); scene.add(pl1);
  const pl2 = new THREE.PointLight(0x3fe8ff, 90, 38, 2); pl2.position.set(7, 5, -12); scene.add(pl2);
  const pl3 = new THREE.PointLight(0xffb15c, 90, 40, 2); pl3.position.set(-6, 5, -30); scene.add(pl3);
  const pl4 = new THREE.PointLight(0xff6ad5, 90, 40, 2); pl4.position.set(6, 5, -48); scene.add(pl4);

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 210),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false })
  );
  sky.position.set(0, 88, -188);
  scene.add(sky);
  

  addUrbanGround(scene,{y:-.28,extent:900,detailExtent:450,spacing:28,centerZ:-10});
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x33373a, roughness: 0.78, metalness: 0.08 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 320), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -10);
  road.receiveShadow = true;
  scene.add(road);
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x53524d, roughness: 0.84, metalness: 0.05 });
  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 320), walkMat);
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(side * 8.8, 0.06, -10);
    walk.receiveShadow = true;
    scene.add(walk);
    const strip = box(scene, 0.09, 0.09, 320, side * 6.5, 0.07, -10, matBasic(side < 0 ? 0x3fe8ff : 0xff4fd8));
    strip.castShadow = false;
  }

  const laneMat = matStd(0xc7c2ad,.88,.03);
  for (let z = 148; z > -162; z -= 6.5) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.4), laneMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.015, z);
    scene.add(dash);
  }
  const zebraMat = matBasic(0xb9a6ff, { transparent: true, opacity: 0.5 });
  for (let i = 0; i < 10; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 3.0), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-5.85 + i * 1.3, 0.016, -12);
    scene.add(stripe);
  }

  const roofMat = matStd(0x0b0718, 0.85, 0.1);
  const signs = ['VESPER', 'HOTEL', 'ARCADE', '24H', 'LOVE', 'DREAM', 'NITE', 'PLAZA', 'ORBIT', 'MOTEL'];
  const signCols = ['#ff5fd2', '#4fe6ff', '#ffd166', '#b388ff', '#ff8a7a', '#6bf0d0'];
  const heights = [18, 30, 15, 26, 34, 16, 28, 22];
  let signI = 0;
  for (const side of [-1, 1]) {
    for (let b = 0; b < 26; b++) {
      const zc = 150 - b * 11.6;
      const h = heights[(b + (side > 0 ? 3 : 0)) % heights.length]+((b*b+7*b+(side>0?5:1))%11)-3;
      const facMat = kit.facade((b * 3 + (side > 0 ? 1 : 0)) % 10, 10, h);
      const bx = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10.9), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
      bx.position.set(side * 16, h / 2, zc);
      bx.receiveShadow = true;
      scene.add(bx);
      if(b>=9&&b<=18){
        // Deep reveals and projecting cornices on the playable street.
        for(const dz of [-5.26,5.26])box(scene,.36,h,.28,side*10.93,h/2,zc+dz,roofMat);
        for(let y=3.4;y<h;y+=4.3)box(scene,.6,.16,10.82,side*10.95,y,zc,walkMat);
        if(b%3!==0){
          const lift=2.4+(b%4)*1.8;
          box(scene,6,lift,6,side*17.8,h+lift/2,zc+1.4,kit.facade((b+1)%10,6,lift));
          box(scene,6.4,.23,6.4,side*17.8,h+lift,zc+1.4,roofMat);
        }
      }
      kit.addRoofDetails(scene, side * 16, zc, 10, 10.9, h, {
        detail: b % 2 === 0 || h > 24,
        ad: (b + (side > 0 ? 2 : 0)) % 6 === 1 && zc > -150 && zc < 36,
      });
      // glowing ground-floor shop fronts + awnings along the sidewalk
      for (let p = 0; p < 3; p++) {
        const pz = zc - 3.4 + p * 3.4;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 2.0), kit.shopMats[(b + p + (side > 0 ? 2 : 0)) % kit.shopMats.length]);
        win.position.set(side * 10.93, 1.58, pz);
        win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(win);
        if (p === 1) {
          const aw = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.09, 2.9), kit.awningMats[(b + (side > 0 ? 1 : 0)) % kit.awningMats.length]);
          aw.position.set(side * 10.36, 3.12, pz);
          aw.rotation.z = side > 0 ? 0.12 : -0.12;
          scene.add(aw);
        }
      }
      box(scene, 0.09, 0.09, 10.7, side * 10.94, h + 0.05, zc, matBasic(signCols[(b + signI) % signCols.length]));
      if (b % 2 === 0 || b % 4 === 3) {
        const text = signs[signI % signs.length];
        const color = signCols[(signI + 1) % signCols.length];
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.5), kit.marqueeMat(text, color));
        sign.position.set(side * 10.92, Math.min(h - 1.2, 13.3 + (b % 3) * 1.25), zc + (side > 0 ? -1.1 : 1.1) * (b % 2 ? 1 : 0.2));
        sign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(sign);
        signI++;
      }
      if (h >= 22 && (b + (side > 0 ? 1 : 0)) % 3 === 0) {
        kit.addVerticalSign(scene, side * 10.7, Math.min(h + 1.2, 15.8 + (b % 4) * 1.3), zc - 4.9, 1.15, 3.4 + (b % 3) * 0.5, Math.PI / 2, (b * 3 + (side > 0 ? 4 : 0)) % kit.signMats.length);
      }
      if (h >= 30 && (b + (side > 0 ? 3 : 0)) % 7 === 2) {
        kit.addAdBoard(scene, side * 10.86, 17.2 + (b % 3) * 2.2, zc + 2.0, 5.0, 2.35, side > 0 ? -Math.PI / 2 : Math.PI / 2, (b + (side > 0 ? 5 : 0)) % kit.adMats.length, true);
      }
    }
  }

  // Neon-Zenith depth layers: inner megacity towers, far skyline halo, landmark spire
  kit.addSkyline(scene, { zNear: -24, zFar: -190, xNear: 29, xFar: 86, perSide: 12, minH: 40, maxH: 150, adChance: 0.35 });
  kit.addSkyline(scene, { zNear: -110, zFar: -300, xNear: 8, xFar: 118, perSide: 15, minH: 36, maxH: 145, adChance: 0.3, center: true, centerCount: 16 });
  kit.addSpire(scene, 0, -252, 24, 58, { tiers: 6, neonA: 0xff4fd8, neonB: 0x4fe6ff });

  const trunkMat = matStd(0x1c1230, 0.8, 0.1);
  const leafMat = matStd(0x0e6b5c, 0.7, 0.05, 0x17d2b0, 0.35);
  const poleMat = matStd(0x241a3e, 0.5, 0.6);
  const bulbMat = matBasic(0xffe3a8);
  const slabMat = matStd(0x696867, 0.85, 0.06);
  const railMat = matStd(0x42494d, 0.60, 0.44);
  const frameMat = matStd(0x1a1030, 0.6, 0.3);
  const glassMat = matBasic(0x7fd8ff, { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });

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
  for (const z of [15, 2, -11, -24, -37, -50, -61]) {
    addPalm(-8.7, z, 1 + (Math.abs(z) % 3) * 0.08);
    addPalm(8.7, z - 5.5, 0.92 + (Math.abs(z) % 4) * 0.05);
  }

  for (const side of [-1, 1]) {
    for (let z = 145; z > -155; z -= 12) {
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

  // bus stop
  box(scene, 1.9, 0.1, 0.45, -9.0, 0.5, 12.4, slabMat);
  for (const dz of [-0.7, 0.7]) box(scene, 0.08, 0.5, 0.08, -9.0, 0.25, 12.4 + dz, railMat);
  const busPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.0, 8), railMat);
  busPole.position.set(-9.7, 1.5, 12.9);
  scene.add(busPole);
  box(scene, 0.06, 0.7, 0.55, -9.7, 2.6, 12.9, matBasic(0x58d7ff));

  // hotel entrance
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.2), matStd(0x7a1a3a, 0.9, 0));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(-8.5, 0.02, -23.6);
  scene.add(carpet);
  box(scene, 1.7, 0.12, 3.0, -10.2, 3.3, -23.6, matStd(0xb0205a, 0.6, 0.1));
  box(scene, 0.08, 2.3, 1.7, -10.95, 1.2, -23.6, matBasic(0xffd9a0));
  for (const dz of [-1.4, 1.4]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.75, 8), matStd(0xc9a04a, 0.3, 0.8));
    bol.position.set(-9.2, 0.4, -23.6 + dz);
    scene.add(bol);
  }
  // arcade entrance
  box(scene, 0.08, 2.2, 2.0, 10.95, 1.15, 0.4, matBasic(0xff5fd2));
  box(scene, 0.09, 0.09, 2.4, 10.93, 2.5, 0.4, matBasic(0x3fe8ff));
  for (const dz of [-1.15, 1.15]) box(scene, 0.2, 2.6, 0.16, 10.85, 1.3, 0.4 + dz, railMat);

  // fountain plaza
  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, 0.35, 28), slabMat);
  plazaBase.position.set(0, 0.175, -180);
  scene.add(plazaBase);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.08, 28), matBasic(0x39d8ff, { transparent: true, opacity: 0.72 }));
  water.position.set(0, 0.39, -180);
  scene.add(water);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 1.25, 14), slabMat);
  ped.position.set(0, 0.62, -180);
  scene.add(ped);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.42, 0.2, 18), slabMat);
  bowl.position.set(0, 1.3, -180);
  scene.add(bowl);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.1, 10), matBasic(0x9ff0ff, { transparent: true, opacity: 0.65 }));
  jet.position.set(0, 1.25, -180);
  scene.add(jet);

  // market stalls
  function addStall(sign, z, colorHex) {
    const g = new THREE.Group();
    const canopyMat = matStd(colorHex, 0.72, 0.05);
    box(g, 2.0, 0.1, 3.0, sign * 9.95, 2.7, 0, canopyMat);
    box(g, 0.05, 0.32, 3.0, sign * 8.95, 2.52, 0, canopyMat);
    for (const dz of [-1.4, 1.4]) for (const dx of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.7, 6), railMat);
      post.position.set(sign * 9.95 + dx, 1.35, dz);
      g.add(post);
    }
    box(g, 1.1, 0.85, 2.7, sign * 10.15, 0.43, 0, slabMat);
    for (let i = 0; i < 3; i++) {
      sphere(g, 0.09, sign * 9.7, 2.4, -0.95 + i * 0.95, matBasic(i % 2 ? 0xffd166 : 0xff7ab8), 8, 6);
      box(g, 0.42, 0.24, 0.42, sign * 10.12, 0.98, -0.9 + i * 0.9, matStd(0x3a2a52, 0.8));
      sphere(g, 0.14, sign * 10.12, 1.18, -0.9 + i * 0.9, matBasic(i === 1 ? 0xff5fa2 : 0xffb84d), 8, 6);
    }
    g.position.set(0, 0, z);
    scene.add(g);
  }
  addStall(-1, -50.2, 0xc8447a);
  addStall(1, -53.4, 0x2f8fa8);

  // skybridge (open-fronted so bridge targets stay visible; stairs connect it
  // to the street at both sidewalk ends)
  box(scene, 22, 0.22, 2.0, 0, 9.31, -30.5, slabMat, { recv: true });
  box(scene, 22, 0.16, 2.0, 0, 11.68, -30.5, frameMat);
  for (let x = -6.6; x <= 6.61; x += 2.2) box(scene, 0.09, 0.55, 0.09, x, 9.7, -29.47, railMat);
  box(scene, 14.4, 0.07, 0.07, 0, 9.96, -29.47, railMat);
  box(scene, 20, 0.05, 0.3, 0, 11.58, -30.5, matBasic(0xffe0b0));
  box(scene, 14.4, 0.05, 0.06, 0, 9.43, -29.44, matBasic(0x3fe8ff));
  for(const sx of [-1,1]){box(scene,2.0,.07,.07,sx*10,9.96,-29.47,railMat);for(const x of [9.05,11])box(scene,.09,.55,.09,sx*x,9.7,-29.47,railMat);}
  // Load-bearing lower girders and rear truss; keep the front glass-free
  // at the actual combat perches so elevated characters have clear silhouettes.
  const beamBetween=(a,b,w,mat)=>{
    const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),d=bv.clone().sub(av);
    const m=box(scene,w,d.length(),w,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,mat);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  };
  for(const z of [-31.36,-29.68])box(scene,22,.38,.16,0,9.06,z,frameMat);
  for(let x=-10.8;x<10.7;x+=2.7){
    box(scene,.14,.23,1.9,x,9.08,-30.5,frameMat);
    beamBetween([x,9.49,-31.43],[Math.min(10.8,x+2.7),11.55,-31.43],.13,frameMat);
    box(scene,.12,2.22,.12,x,10.57,-31.43,frameMat);
  }
  // Human-scale stair risers, wide landings and continuous handrails.
  for (const sx of [-1, 1]) {
    const {x,steps,run,rise,start}=AVENUE_STAIR,stairX=sx*x;
    for(let k=0;k<steps;k++){
      const t=(k+1)/steps,z=start-run*(k+.5)/steps;
      box(scene,1.55,.20,run/steps+.015,stairX,rise*t-.10,z,slabMat,{recv:true});
      box(scene,1.50,.023,.035,stairX,rise*t+.012,z+run/steps*.46,matStd(0xb7a68b,.7,.22));
    }
    for(const x of [stairX-.74,stairX+.74]){
      beamBetween([x,.87,start],[x,rise+.87,start-run],.055,railMat);
      beamBetween([x,-.10,start],[x,rise-.10,start-run],.17,frameMat);
      for(let k=0;k<=steps;k+=6){const t=k/steps;box(scene,.055,.87,.055,x,rise*t+.435,start-run*t,railMat);}
    }
    for(const t of [.33,.66,1]){
      box(scene,.24,rise*t,.24,stairX,rise*t/2,start-run*t,frameMat);
    }
    box(scene,1.65,.20,1.0,stairX,9.305,-30.30,slabMat);
  }

  dressDistrict(scene,'avenue',AVENUE_SPOTS);
  // balconies and window alcoves
  for (const sp of AVENUE_SPOTS) {
    if (sp.place !== 'elevated') continue;
    const sign = Math.sign(sp.x);
    if (sp.group === 'balcony') {
      // The batched apartment facade pass builds this balcony at the exact spawn floor.
    } else if (sp.group === 'window') {
      box(scene, 0.06, 2.3, 2.3, sign * 10.94, sp.y + 1.12, sp.z, matBasic(0xffd9a8));
      for (const dz of [-1.2, 1.2]) box(scene, 0.72, 2.3, 0.1, sign * 10.6, sp.y + 1.12, sp.z + dz, frameMat);
      box(scene, 0.76, 0.12, 2.5, sign * 10.6, sp.y + 2.26, sp.z, frameMat);
      box(scene, 1.75, 0.12, 2.5, sign * 10.25, sp.y - 0.06, sp.z, slabMat, { recv: true });
      box(scene, 0.025, 2.08, 2.26, sign * 10.85, sp.y + 1.12, sp.z, glassMat);
      // warm front light so the shooter in the window reads clearly from the street
      const wl = new THREE.PointLight(0xffd9a8, 6, 8, 2);
      wl.position.set(sign * 8.2, sp.y + 1.5, sp.z);
      scene.add(wl);
    }
  }

  kit.addWetReflections(scene, { xMin: -5.8, xMax: 5.8, zStart: 46, zEnd: -142, count: 36, y: 0.035, lenMin: 6, lenMax: 20 });
  out.rain = REDUCED ? null : kit.addRain(scene, { count: 760, xHalf: 28, yMax: 84, zNear: 62, zFar: -152, opacity: 0.17 });
  out.updaters.push(kit.addHoloFish(scene, { x: 0, y: 34, z: -92, scale: 2.5, color: 0x6bf0d0, color2: 0xff4fd8, speed: 0.7 }));
  out.updaters.push(kit.addSearchlight(scene, -26, 22, -64, 0xff4fd8, { length: 120, spread: 8, opacity: 0.075, tiltX: -0.55, tiltZ: 0.35 }));
  out.updaters.push(kit.addSearchlight(scene, 26, 22, -72, 0x4fe6ff, { length: 120, spread: 8, opacity: 0.075, tiltX: -0.55, tiltZ: -0.35 }));

  const wire1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), new THREE.MeshBasicMaterial({ color: 0xff5fd2, wireframe: true, transparent: true, opacity: 0.55, toneMapped: false }));
  wire1.position.set(-17, 18, -56);
  scene.add(wire1);
  const wire2 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.8, 6, 10), new THREE.MeshBasicMaterial({ color: 0x4fe6ff, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false }));
  wire2.position.set(18, 16, -50);
  scene.add(wire2);
  out.decor.push(wire1, wire2);
  return out;
}

// ---------- rooftop pool garden location ----------
export function buildRooftop(scene) {
  const out = { decor: [], updaters: [] };
  const kit = makeCityKit(0x200F, 'rooftop');
  scene.background = new THREE.Color(0x0a0620);
  scene.fog = new THREE.Fog(0x25123f, 120, 500);
  scene.add(new THREE.HemisphereLight(0xb088ff, 0x241238, 1.2));
  const sun = new THREE.DirectionalLight(0xffd0b0, 2.2);
  sun.position.set(10, 24, 12);
  sun.target.position.set(0, 0, -4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -22; sun.shadow.camera.right = 22; sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -18; sun.shadow.camera.near = 2; sun.shadow.camera.far = 70; sun.shadow.bias = -0.0008;
  scene.add(sun); scene.add(sun.target);
  const p1 = new THREE.PointLight(0x3fe8ff, 90, 32, 2); p1.position.set(-2, 3.8, -3.6); scene.add(p1);
  const p2 = new THREE.PointLight(0xff4fd8, 90, 32, 2); p2.position.set(9, 3.6, 0); scene.add(p2);
  const p3 = new THREE.PointLight(0xffb15c, 80, 26, 2); p3.position.set(-9.5, 3.0, -6.5); scene.add(p3);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(520, 260), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 60, -160); scene.add(sky);
  const farMat = matBasic(0x130b28);
  const cityWallMat = kit.facade(1, 26.4, 44);
  const vantageMat = kit.facade(3, 56, 60);
  addUrbanGround(scene,{y:-46,extent:1100,detailExtent:580,spacing:28,centerZ:-30});
  // Hotel tower beneath the roof deck so the set reads as a real rooftop.
  const hotel = new THREE.Mesh(new THREE.BoxGeometry(26.4, 44, 21.8), [cityWallMat, cityWallMat, matStd(0x0b0718, 0.85, 0.1), matStd(0x0b0718, 0.85, 0.1), cityWallMat, cityWallMat]);
  hotel.position.set(0, -23, -1.3); hotel.scale.y=46/44; scene.add(hotel);
  // Vantage building across from the hotel (roof edge just under the camera).
  const vantage = new THREE.Mesh(new THREE.BoxGeometry(56, 60, 42), [vantageMat, vantageMat, matStd(0x0b0718, 0.85, 0.1), matStd(0x0b0718, 0.85, 0.1), vantageMat, vantageMat]);
  vantage.position.set(0, (14.8-46)/2, 103); vantage.scale.y=60.8/60; scene.add(vantage);
  // Surrounding blocks, kept below the sightline corridor and under the eye line.
  for (let gx = -120; gx <= 120; gx += 24) {
    for (let gz = -150; gz <= 44; gz += 26) {
      if (Math.abs(gx) < 22 && gz > -24) continue;
      const h = 14 + ((Math.abs(gx * 13 + gz * 7) % 34));
      if (-46 + h > 12) continue;
      const bw = 15 + (Math.abs(gx * 5 + gz * 3) % 6);
      const bMat = kit.facade((Math.abs(gx * 3 + gz) | 0) % 10, bw, h);
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, h, 16), [bMat, bMat, farMat, farMat, bMat, bMat]);
      b.position.set(gx, -46 + h / 2, gz);
      scene.add(b);
    }
  }

  // deck
  box(scene, 26.4, 0.3, 21.8, 0, -0.15, -1.3, matStd(0x1a1233, 0.6, 0.15), { recv: true });
  box(scene, 26.4, 0.06, 0.08, 0, 0.05, 9.48, matBasic(0x3fe8ff));
  box(scene, 26.4, 0.95, 0.05, 0, 0.5, 9.52, matBasic(0x7fd8ff, { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  box(scene, 26.4, 0.07, 0.09, 0, 1.0, 9.52, matStd(0x2a2046, 0.4, 0.6));

  // back wall with lit facade
  const facMat = kit.facade(2, 26.4, 11);
  const roofMat = matStd(0x0b0718, 0.85, 0.1);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(26.4, 11, 0.9), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
  wall.position.set(0, 5.5, -12.75);
  wall.receiveShadow = true;
  scene.add(wall);
  box(scene, 3.6, 3.0, 0.1, 3.2, 1.6, -12.25, matBasic(0xffd9a0));
  for (const dx of [-1.9, 1.9]) box(scene, 0.22, 3.2, 0.24, 3.2 + dx, 1.65, -12.2, matStd(0x1a1030, 0.5, 0.4));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.15), new THREE.MeshBasicMaterial({
    map: makeSignTexture('HOTEL VESPER', '#ff5fd2'), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  sign.position.set(-2.2, 5.5, -12.2);
  scene.add(sign);

  // pool
  box(scene, 9.6, 0.14, 6.0, -1.2, 0.02, -3.4, matStd(0x24183e, 0.45, 0.35), { recv: true });
  box(scene, 8.6, 0.05, 5.0, -1.2, 0.1, -3.4, matBasic(0x35d6ff, { transparent: true, opacity: 0.78 }));
  box(scene, 8.8, 0.03, 0.06, -1.2, 0.11, -3.4, matBasic(0x9ff2ff, { transparent: true, opacity: 0.4 }));
  box(scene, 9.3, 0.05, 0.07, -1.2, 0.1, -0.44, matBasic(0x9ff0ff));
  box(scene, 9.3, 0.05, 0.07, -1.2, 0.1, -6.36, matBasic(0x9ff0ff));
  for (const [lx, lz] of [[-5.7, -5.9], [-5.7, -5.55]]) box(scene, 0.06, 0.95, 0.06, lx, 0.45, lz, matStd(0x9fb0cc, 0.3, 0.8));
  box(scene, 0.06, 0.06, 0.6, -5.7, 0.92, -5.72, matStd(0x9fb0cc, 0.3, 0.8));

  // bar
  const barMat = matStd(0x2b1c4a, 0.5, 0.3);
  box(scene, 4.2, 1.0, 1.2, -9.5, 0.5, -6.5, barMat);
  box(scene, 4.6, 0.1, 1.5, -9.5, 1.05, -6.5, matStd(0x3b2860, 0.4, 0.4));
  box(scene, 4.0, 0.08, 0.06, -9.5, 0.12, -5.88, matBasic(0xff5fd2));
  box(scene, 4.0, 2.4, 0.5, -9.5, 1.2, -8.0, matStd(0x1b1236, 0.6, 0.2));
  for (let i = 0; i < 8; i++) {
    box(scene, 0.12, 0.34 + (i % 3) * 0.08, 0.12, -11.2 + i * 0.48, 1.1, -7.72, matBasic([0xffd166, 0x6bf0d0, 0xff7ab8, 0x8ab4ff][i % 4]));
  }
  for (const [sx, sz] of [[-10.4, -5.3], [-9.1, -5.3], [-7.8, -5.3]]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10), matStd(0x2a2044, 0.5, 0.4));
    st.position.set(sx, 0.28, sz);
    st.castShadow = true;
    scene.add(st);
  }

  // cabanas on the right
  const cabMats = [0xc8447a, 0x2f8fa8, 0xb8862c];
  [-4.1, -0.3, 3.5].forEach((cz, i) => {
    const cm = matStd(cabMats[i], 0.7, 0.05);
    box(scene, 3.0, 0.1, 2.4, 11.2, 2.35, cz, cm);
    box(scene, 0.08, 2.3, 2.4, 9.72, 1.2, cz, matStd(0x231a3e, 0.5, 0.4));
    box(scene, 0.08, 2.3, 2.4, 12.68, 1.2, cz, matStd(0x231a3e, 0.5, 0.4));
    box(scene, 1.1, 0.28, 2.0, 11.4, 0.24, cz, matStd(0x2a2044, 0.6, 0.2));
    box(scene, 1.0, 0.16, 0.7, 11.4, 0.52, cz - 0.6, matStd(0x35285a, 0.7, 0.1));
    box(scene, 2.9, 0.05, 0.06, 11.2, 2.25, cz + 1.2, matBasic(i === 1 ? 0x3fe8ff : 0xff5fd2));
  });

  // VIP deck (elevated, left rear)
  box(scene, 5.8, 0.75, 3.0, -10.2, 1.125, -10.75, matStd(0x1b1234, 0.6, 0.2), { recv: true });
  box(scene, 5.8, 0.06, 0.08, -10.2, 1.53, -9.22, matBasic(0xff5fd2));
  for (const dx of [-13.0, -10.2, -7.4]) box(scene, 0.06, 0.95, 0.06, dx, 1.98, -9.24, matStd(0x231a3e, 0.5, 0.4));
  box(scene, 5.7, 0.06, 0.07, -10.2, 2.45, -9.24, matStd(0x2a2046, 0.4, 0.6));
  box(scene, 5.6, 0.85, 0.03, -10.2, 1.98, -9.24, matBasic(0x7fd8ff, { transparent: true, opacity: 0.1, depthWrite: false }));

  // skylights
  for (const sx of [1.4, 4.0, 6.6]) {
    box(scene, 2.0, 0.2, 1.35, sx, 0.1, -10.1, matStd(0x1a1030, 0.5, 0.4));
    box(scene, 1.8, 0.08, 1.15, sx, 0.22, -10.1, matBasic(0xffd9a0));
  }

  // glass elevator
  const elevTube = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.4, 16, 1, true), matBasic(0x7fd8ff, { transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
  elevTube.position.set(11.9, 1.7, 7.2);
  scene.add(elevTube);
  const elevCore = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.2, 10), matBasic(0x9ff0ff));

  elevCore.position.set(11.9, 1.7, 7.2);
  scene.add(elevCore);

  // potted palms
  const potMat = matStd(0x2a1f48, 0.6, 0.2);
  const trunkMat = matStd(0x1c1230, 0.8, 0.1);
  const leafMat = matStd(0x0e6b5c, 0.7, 0.05, 0x17d2b0, 0.35);
  function potPalm(px, pz, sc) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.5, 10), potMat);
    pot.position.set(px, 0.25, pz);
    pot.castShadow = true;
    scene.add(pot);
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.6, 6), trunkMat);
    trunk.position.y = 1.8;
    g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.8, 4), leafMat);
      leaf.scale.set(1, 1, 0.22);
      leaf.position.set(Math.cos(i * TAU / 6) * 0.58, 3.55, Math.sin(i * TAU / 6) * 0.58);
      leaf.rotation.z = Math.cos(i * TAU / 6) * 0.95;
      leaf.rotation.x = -Math.sin(i * TAU / 6) * 0.95;
      g.add(leaf);
    }
    g.position.set(px, 0.45, pz);
    g.scale.setScalar(sc);
    scene.add(g);
  }
  potPalm(-12.3, 6.4, 0.68);
  potPalm(12.3, 8.7, 0.66);
  potPalm(-6.8, -8.9, 0.6);

  // string lights
  for (let i = 0; i < 15; i++) {
    sphere(scene, 0.08, -11.5 + i * 1.65, 3.4 + Math.sin(i * 0.7) * 0.25, 8.95, matBasic(i % 2 ? 0xffd166 : 0xff7ab8), 8, 6);
  }
  // neon tiles by the lounge
  for (let i = 0; i < 6; i++) {
    box(scene, 0.9, 0.03, 0.9, -6.8 + (i % 3) * 1.5, 0.03, 2.6 + Math.floor(i / 3) * 1.5, matBasic(i % 2 ? 0xff4fd8 : 0x3fe8ff, { transparent: true, opacity: 0.35 }));
  }
  kit.addVerticalSign(scene, -10.8, 7.2, -12.15, 1.05, 3.0, 0, 6);
  kit.addVerticalSign(scene, 10.8, 7.2, -12.15, 1.05, 3.0, 0, 1);
  const poolSign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), kit.marqueeMat('POOL BAR', '#ff5fd2'));
  poolSign.position.set(-9.5, 3.05, -7.72); scene.add(poolSign);
  for (const cz of [-4.1, -0.3, 3.5]) kit.box(scene, 0.07, 0.07, 2.4, 9.62, 2.39, cz, kit.neonMat(0xff5fd2));
  const groundedSkyline=new THREE.Group();groundedSkyline.position.y=-46;scene.add(groundedSkyline);
  kit.addSkyline(groundedSkyline, { zNear: -38, zFar: -200, xNear: 26, xFar: 108, perSide: 16, minH: 74, maxH: 196, adChance: 0.35, center: true, centerCount: 9 });
  kit.addSpire(groundedSkyline, 22, -166, 20, 46, { tiers: 5, neonA: 0xff6ad5, neonB: 0x57e0ff });
  kit.addWetReflections(scene, { xMin: -12, xMax: 12, zStart: 8, zEnd: -12, count: 12, y: 0.061, widthMin: 0.35, widthMax: 0.9, lenMin: 1.2, lenMax: 3.4 });
  out.rain = REDUCED ? null : kit.addRain(scene, { count: 380, xHalf: 22, yMax: 34, zNear: 74, zFar: -18, opacity: 0.13, len: 1.2 });
  out.updaters.push(kit.addHoloFish(scene, { x: 0, y: 27, z: -58, scale: 1.7, color: 0x6bf0d0, color2: 0xff6ad5, speed: 1.4 }));
  out.updaters.push(kit.addSearchlight(scene, -34, 16, -64, 0xff6ad5, { length: 110, spread: 7, opacity: 0.07, tiltX: -0.5, tiltZ: 0.35 }));
  out.updaters.push(kit.addSearchlight(scene, 34, 16, -72, 0x57e0ff, { length: 110, spread: 7, opacity: 0.07, tiltX: -0.5, tiltZ: -0.35 }));
  const w1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), new THREE.MeshBasicMaterial({ color: 0xff5fd2, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false }));
  w1.position.set(-18, 20, -54);
  scene.add(w1);
  out.decor.push(w1);
  return out;
}

// ---------- tower penthouse atrium location ----------
export function buildTower(scene) {
  const out = { decor: [], updaters: [] };
  const kit = makeCityKit(0x70E1, 'tower');
  scene.background = new THREE.Color(0x07041a);
  scene.fog = new THREE.Fog(0x1b0e36, 110, 420);
  scene.add(new THREE.HemisphereLight(0xa88cff, 0x1c1236, 1.15));
  const key = new THREE.DirectionalLight(0xffd6c2, 2.2);
  key.position.set(8, 22, 16);
  key.target.position.set(0, 2.5, -6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -22; key.shadow.camera.right = 22; key.shadow.camera.top = 26; key.shadow.camera.bottom = -16; key.shadow.camera.near = 2; key.shadow.camera.far = 80; key.shadow.bias = -0.0008;
  scene.add(key); scene.add(key.target);
  const lp1 = new THREE.PointLight(0xff4fd8, 110, 42, 2); lp1.position.set(0, 9, -2); scene.add(lp1);
  const lp2 = new THREE.PointLight(0x3fe8ff, 90, 38, 2); lp2.position.set(-10, 4, -6); scene.add(lp2);
  const lp3 = new THREE.PointLight(0xffb15c, 80, 30, 2); lp3.position.set(9, 4, 1); scene.add(lp3);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 12, -26);
  scene.add(sky);
  addUrbanGround(scene,{y:-.48,extent:850,detailExtent:470,spacing:28,centerZ:-60});
  // the atrium glass wall opens onto a full vertical megacity
  kit.addSkyline(scene, { zNear: -68, zFar: -250, xNear: 12, xFar: 118, perSide: 14, minH: 34, maxH: 160, adChance: 0.35, center: true, centerCount: 14 });
  kit.addSpire(scene, -24, -188, 22, 52, { tiers: 5, neonA: 0xb388ff, neonB: 0x4fe6ff });

  // floor + ceiling
  box(scene, 28, 0.4, 24.5, 0, -0.2, -2, matStd(0x0f0a20, 0.35, 0.5), { recv: true });
  box(scene, 20, 0.02, 0.08, 0, 0.02, -3.4, matBasic(0xff4fd8, { transparent: true, opacity: 0.5 }));
  box(scene, 0.08, 0.02, 14, 0, 0.02, 2.5, matBasic(0x3fe8ff, { transparent: true, opacity: 0.45 }));
  box(scene, 28.6, 0.3, 25.2, 0, 12.15, -2, matStd(0x100a22, 0.8, 0.1));

  // glass wall mullions (back wall at z -14)
  const frameMat = matStd(0x211740, 0.4, 0.6);
  for (let x = -14; x <= 14.01; x += 3.5) box(scene, 0.14, 11.6, 0.16, x, 5.8, -14.0, frameMat);
  box(scene, 28, 0.16, 0.2, 0, 0.3, -14.0, frameMat);
  box(scene, 28, 0.1, 0.2, 0, 11.5, -14.0, frameMat);

  // mezzanine (y=4)
  box(scene, 28, 0.3, 4.6, 0, 3.85, -11.7, matStd(0x171030, 0.5, 0.35), { recv: true });
  box(scene, 28, 0.06, 0.08, 0, 4.02, -9.42, matBasic(0xff5fd2));
  for (let x = -13; x <= 13.01; x += 2.6) box(scene, 0.06, 0.95, 0.06, x, 4.48, -9.42, matStd(0x2a2046, 0.4, 0.6));
  box(scene, 28, 0.07, 0.08, 0, 4.96, -9.42, matStd(0x2a2046, 0.4, 0.6));

  // upper gallery (y=8)
  box(scene, 28, 0.3, 3.2, 0, 7.85, -12.6, matStd(0x171030, 0.5, 0.35), { recv: true });
  box(scene, 28, 0.06, 0.08, 0, 8.02, -10.98, matBasic(0x3fe8ff));
  for (let x = -13; x <= 13.01; x += 2.6) box(scene, 0.06, 0.9, 0.06, x, 8.46, -10.98, matStd(0x2a2046, 0.4, 0.6));
  box(scene, 28, 0.07, 0.08, 0, 8.92, -10.98, matStd(0x2a2046, 0.4, 0.6));

  // columns
  const colMat = matStd(0x231a44, 0.45, 0.55);
  for (const cx of [-12.4, -4.2, 4.2, 12.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 12, 10), colMat);
    col.position.set(cx, 6, -8.2);
    col.castShadow = true;
    scene.add(col);
  }

  // extended atrium hall running back to the gallery vantages
  box(scene, 28, 0.4, 100, 0, -0.2, 60, matStd(0x0f0a20, 0.35, 0.5), { recv: true });
  box(scene, 28.6, 0.3, 100, 0, 12.15, 60, matStd(0x100a22, 0.8, 0.1));
  const sideGlassMat = matBasic(0x7fd8ff, { transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    box(scene, 0.12, 12, 100, side * 13.9, 6, 60, frameMat);
    box(scene, 0.02, 10.8, 98, side * 13.82, 6, 60, sideGlassMat);
    for (let z = 108; z >= 12; z -= 4.0) box(scene, 0.16, 11.8, 0.16, side * 13.82, 5.9, z, frameMat);
    box(scene, 0.2, 0.16, 100, side * 13.82, 4.2, 60, frameMat);
    box(scene, 0.2, 0.16, 100, side * 13.82, 8.4, 60, frameMat);
  }
  const ceilLightMat = matBasic(0xffe2b4, { transparent: true, opacity: 0.75, toneMapped: false });
  for (let z = 102; z >= 12; z -= 12) {
    for (const x of [-7, 7]) box(scene, 0.12, 0.05, 4.2, x, 11.93, z, ceilLightMat);
  }
  for (const z of [20, 48, 76, 102]) {
    for (const cx of [-12.4, 12.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 12, 10), colMat);
      col.position.set(cx, 6, z); scene.add(col);
    }
  }
  const hallL1 = new THREE.PointLight(0xff5fd2, 60, 46, 2); hallL1.position.set(0, 9.5, 42); scene.add(hallL1);
  const hallL2 = new THREE.PointLight(0x3fe8ff, 60, 46, 2); hallL2.position.set(0, 9.5, 76); scene.add(hallL2);

  // stair (right): from z -9.4 (y 4) down to z -3.8 (y 0)
  for (let i = 0; i < 10; i++) {
    const topY = 4 - i * 0.4;
    box(scene, 2.4, 0.4, 0.58, 10.1, topY - 0.2, -9.4 + i * 0.56 + 0.29, matStd(0x1b1336, 0.55, 0.3));
    box(scene, 2.4, 0.04, 0.06, 10.1, topY + 0.02, -9.4 + i * 0.56 + 0.56, matBasic(0xff5fd2, { transparent: true, opacity: 0.4 }));
  }
  box(scene, 0.06, 0.06, 5.2, 8.88, 2.95, -6.7, matStd(0x2a2046, 0.4, 0.6));
  for (const dz of [-8.9, -6.7, -4.5]) box(scene, 0.06, 0.95, 0.06, 8.88, 2.5, dz, matStd(0x2a2046, 0.4, 0.6));

  // executive desk
  box(scene, 3.2, 1.0, 1.3, -1.6, 0.5, -5.8, matStd(0x281b4a, 0.4, 0.4));
  box(scene, 3.4, 0.08, 1.5, -1.6, 1.02, -5.8, matStd(0x3b2860, 0.35, 0.5));
  box(scene, 1.0, 0.5, 0.06, -2.65, 1.36, -5.8, matBasic(0x6bf0d0, { transparent: true, opacity: 0.75 }));
  box(scene, 0.06, 0.42, 0.06, -2.65, 1.2, -5.8, matStd(0x1a1030, 0.4, 0.5));

  // elevator door (left wall)
  box(scene, 0.1, 2.6, 2.0, -13.95, 1.35, 0.2, matBasic(0xffd9a0));
  box(scene, 0.14, 2.9, 0.22, -13.9, 1.5, -0.9, matStd(0x241a44, 0.4, 0.5));
  box(scene, 0.14, 2.9, 0.22, -13.9, 1.5, 1.3, matStd(0x241a44, 0.4, 0.5));
  box(scene, 0.14, 0.22, 2.5, -13.9, 2.95, 0.2, matStd(0x241a44, 0.4, 0.5));

  // console bar (right)
  box(scene, 3.0, 1.0, 1.2, 11.6, 0.5, 1.6, matStd(0x281b4a, 0.45, 0.35));
  box(scene, 3.2, 0.08, 1.4, 11.6, 1.02, 1.6, matStd(0x3b2860, 0.35, 0.5));
  for (let i = 0; i < 5; i++) box(scene, 0.4, 0.28, 0.05, 10.5 + i * 0.52, 1.24, 1.0, matBasic([0x6bf0d0, 0xff7ab8, 0xffd166][i % 3], { transparent: true, opacity: 0.7 }));

  // chandelier rings
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 8, 40), matBasic(0xff5fd2));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 9.2, -2.2);
  scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 30), matBasic(0x6bf0d0));
  ring2.rotation.x = Math.PI / 2;
  ring2.position.set(0, 9.9, -2.2);
  scene.add(ring2);
  for (const ang of [0, 1.05, 2.1, 3.15, 4.2, 5.25]) box(scene, 0.03, 1.2, 0.03, Math.cos(ang) * 2.6, 9.8, -2.2 + Math.sin(ang) * 2.6, matStd(0x2a2046, 0.4, 0.6));

  // back sign
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.95), new THREE.MeshBasicMaterial({
    map: makeSignTexture('VESPER TOWER', '#4fe6ff'), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  sign.position.set(0, 6.25, -13.85);
  scene.add(sign);

  // planters
  const potMat = matStd(0x281c4a, 0.6, 0.2);
  for (const [px, pz] of [[-12.3, 7.2], [12.4, 7.4], [-12.6, -8.6], [12.6, -8.4]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.38, 0.62, 10), potMat);
    pot.position.set(px, 0.31, pz);
    pot.castShadow = true;
    scene.add(pot);
    const fronds = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.5, 7), matStd(0x0f6a5c, 0.7, 0.05, 0x17d2b0, 0.3));
    fronds.position.set(px, 1.55, pz);
    fronds.castShadow = true;
    scene.add(fronds);
  }

  // sofas (front)
  for (const [sx, sz] of [[-7.6, 4.6], [-2.0, 5.4], [2.6, 6.2]]) {
    box(scene, 2.0, 0.5, 0.85, sx, 0.28, sz, matStd(0x2c1f52, 0.7, 0.1));
    box(scene, 2.0, 0.4, 0.18, sx, 0.62, sz - 0.34, matStd(0x372866, 0.7, 0.1));
  }

  // neon banners, side screens, floor sheen and the city alive outside the glass
  kit.addVerticalSign(scene, -12.01, 8.6, -13.84, 1.05, 2.8, 0, 5);
  kit.addVerticalSign(scene, 12.01, 8.6, -13.84, 1.05, 2.8, 0, 13);
  kit.addAdBoard(scene, -13.72, 7.2, -7.0, 4.6, 2.2, Math.PI / 2, 3, true);
  kit.addAdBoard(scene, 13.72, 7.2, -7.0, 4.6, 2.2, -Math.PI / 2, 1, true);
  const bannerA = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 3.0), kit.marqueeMat('VESPER', '#ffcf7a', true));
  bannerA.position.set(-10.4, 8.7, -13.78); scene.add(bannerA);
  const bannerB = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 3.0), kit.marqueeMat('TOWER', '#4fe6ff', true));
  bannerB.position.set(10.4, 8.7, -13.78); scene.add(bannerB);
  kit.addWetReflections(scene, { xMin: -11, xMax: 11, zStart: 9, zEnd: -12.5, count: 14, y: 0.017, widthMin: 0.3, widthMax: 0.8, lenMin: 1.2, lenMax: 4 });
  out.rain = REDUCED ? null : kit.addRain(scene, { count: 420, xHalf: 42, yMax: 70, zNear: -20, zFar: -132, opacity: 0.16 });
  out.updaters.push(kit.addHoloFish(scene, { x: -4, y: 17, z: -42, scale: 1.35, color: 0x6bf0d0, color2: 0xb388ff, speed: 1.8 }));
  out.updaters.push(kit.addSearchlight(scene, -30, 18, -78, 0xb388ff, { length: 110, spread: 7, opacity: 0.06, tiltX: -0.5, tiltZ: 0.3 }));
  out.updaters.push(kit.addSearchlight(scene, 30, 18, -86, 0x4fe6ff, { length: 110, spread: 7, opacity: 0.06, tiltX: -0.5, tiltZ: -0.3 }));
  const w1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 0), new THREE.MeshBasicMaterial({ color: 0x4fe6ff, wireframe: true, transparent: true, opacity: 0.4, toneMapped: false }));
  w1.position.set(12, 20, -50);
  scene.add(w1);
  out.decor.push(w1);
  return out;
}

// Seeded procedural skyscraper-window texture: a grid of warm rooms, dark glass and
// neon accent windows; some towers get a glass curtain-wall treatment (tall panes).
// Approach adapted from Midnight Metropolis textures.js (MIT).
function makeSkylineFacade(seed) {
  const rr = mulberry32((seed >>> 0) || 7);
  const cols = 6 + ((rr() * 10) | 0), rows = 16 + ((rr() * 16) | 0), cs = 8;
  const W = cols * cs, H = rows * cs;
  const cm = document.createElement('canvas'); cm.width = W; cm.height = H;
  const ce = document.createElement('canvas'); ce.width = W; ce.height = H;
  const gm = cm.getContext('2d'), ge = ce.getContext('2d');
  const facade = ['#171a21', '#131722', '#191b1e', '#10141c', '#1b1d23', '#0f1219'][(rr() * 6) | 0];
  const warm = ['#ffd9a0', '#ffe8c2', '#ffc987', '#fff4dd', '#f5ede0'];
  const accent = ['#4bd8ff', '#ff4bd8', '#ff5c4b', '#8a5cff', '#4bffb0'];
  gm.fillStyle = facade; gm.fillRect(0, 0, W, H);
  ge.fillStyle = '#000000'; ge.fillRect(0, 0, W, H);
  const litP = 0.24 + rr() * 0.34;
  const accentP = rr() * 0.3;
  const curtain = rr() < 0.35;
  const cellH = curtain ? Math.round(cs * 2.6) : cs;
  for (let y = 0; y < rows; y++) {
    const rowLit = rr() < litP;
    for (let x = 0; x < cols; x++) {
      const lit = rr() < (rowLit ? 0.86 : 0.2);
      if (!lit) continue;
      const px = x * cs + (curtain ? 1 : 1.5);
      const py = y * cellH + (curtain ? 1 : 2);
      const pw = curtain ? cs - 2 : cs - 3;
      const ph = curtain ? cs * 2.6 - 2 : cs - 3.5;
      if (py + ph > H) continue;
      const hex = rr() < accentP ? accent[(rr() * accent.length) | 0] : warm[(rr() * warm.length) | 0];
      const dim = 0.45 + rr() * 0.55;
      gm.save(); gm.globalAlpha = dim; gm.fillStyle = hex; gm.fillRect(px, py, pw, ph); gm.restore();
      ge.save(); ge.globalAlpha = dim; ge.fillStyle = hex; ge.fillRect(px, py, pw, ph); ge.restore();
    }
  }
  for (let y = 0; y <= rows; y++) {
    const yy = y * cellH;
    if (yy >= H) break;
    gm.fillStyle = 'rgba(0,0,0,0.4)'; gm.fillRect(0, yy, W, 1);
    ge.fillStyle = 'rgba(0,0,0,0.5)'; ge.fillRect(0, yy, W, 1);
  }
  const map = new THREE.CanvasTexture(cm);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const emissiveMap = new THREE.CanvasTexture(ce);
  emissiveMap.colorSpace = THREE.SRGBColorSpace; emissiveMap.anisotropy = 4;
  return { map, emissiveMap };
}

// Seeded procedural city skyline: blocks with lit facades, stepped-tier towers, rooftop
// beacons and neon signs. Approach adapted from Midnight Metropolis (MIT,
// github.com/omarjazaa/Midnight-metropolis) and mrdoob's classic procedural city demo.
function addCityBackdrop(scene, seed, opts) {
  const o = Object.assign({ zNear: -40, zFar: -104, xHalf: 60, cell: 12, minH: 9, maxH: 46, signChance: 0.16 }, opts || {});
  const r = mulberry32((seed >>> 0) || 1);
  // skyscraper windows: seeded per-building window grids (warm rooms + neon accent
  // panes, occasional glass curtain-wall towers) - approach from Midnight Metropolis
  const fMats = Array.from({ length: 10 }, (_, i) => {
    const t = makeSkylineFacade((seed >>> 0) ^ Math.imul(i + 1, 0x9e3779b1));
    return new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.05, roughness: 0.78, metalness: 0.08 });
  });
  const roof = matStd(0x0a0718, 0.85, 0.1);
  const spireMat = matStd(0x11141b, 0.7, 0.6);
  const beacons = [0xff4fd8, 0x3fe8ff, 0xffd166];
  const words = ['VESPER', 'DOCKS', 'PIER 9', 'HARBOR', 'NITE', 'ORBIT', '24H', 'BRIDGE', 'CITY'];
  for (let z = o.zNear; z >= o.zFar; z -= o.cell) {
    for (let x = -o.xHalf; x <= o.xHalf; x += o.cell) {
      if (r() < 0.24) continue;
      const w = o.cell * (0.52 + r() * 0.34);
      const d = o.cell * (0.52 + r() * 0.34);
      const h = o.minH + Math.pow(r(), 1.45) * (o.maxH - o.minH);
      const fm = fMats[(r() * fMats.length) | 0];
      const bx = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [fm, fm, roof, roof, fm, fm]);
      bx.position.set(x + (r() - 0.5) * 4.5, h / 2, z + (r() - 0.5) * 4);
      scene.add(bx);
      let top = h;
      if (h > o.minH + (o.maxH - o.minH) * 0.55 && r() < 0.55) {
        const spH = 3 + r() * 6;
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, spH, 5), spireMat);
        sp.position.set(bx.position.x, top + spH / 2, bx.position.z);
        scene.add(sp);
        top += spH;
        sphere(scene, 0.28, bx.position.x, top + 0.3, bx.position.z, matBasic(beacons[(r() * 3) | 0]), 6, 5);
      }
      if (r() < o.signChance && h > 14) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.55), new THREE.MeshBasicMaterial({
          map: makeSignTexture(words[(r() * words.length) | 0], ['#ff5fd2', '#4fe6ff', '#ffd166', '#b388ff'][(r() * 4) | 0]),
          transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
        }));
        sign.position.set(bx.position.x, Math.min(h - 2, 8 + r() * 16), z + d / 2 + 0.06);
        scene.add(sign);
      }
    }
  }
}

// ---------- district 4: Vesper Docks ----------
export function buildDocks(scene) {
  const out = { decor: [], updaters: [] };
  const kit = makeCityKit(0xD0C5, 'docks');
  scene.background = new THREE.Color(0x05081a);
  scene.fog = new THREE.Fog(0x101a38, 120, 480);
  scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x141a2e, 1.15));
  const key = new THREE.DirectionalLight(0xffd8b8, 2.1);
  key.position.set(-10, 24, 14);
  key.target.position.set(0, 0, -5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -24; key.shadow.camera.right = 24; key.shadow.camera.top = 24; key.shadow.camera.bottom = -18;
  key.shadow.camera.near = 2; key.shadow.camera.far = 80; key.shadow.bias = -0.0008;
  scene.add(key); scene.add(key.target);
  const l1 = new THREE.PointLight(0x3fe8ff, 80, 34, 2); l1.position.set(-8, 4, -4); scene.add(l1);

  const l2 = new THREE.PointLight(0xffa64d, 90, 36, 2); l2.position.set(7, 4.5, 2); scene.add(l2);
  const l3 = new THREE.PointLight(0xff5fd2, 70, 30, 2); l3.position.set(0, 5, -11); scene.add(l3);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(380, 190), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 62, -124); scene.add(sky);
  addCityBackdrop(scene, 0x51d0c0, { zNear: -38, zFar: -108, xHalf: 62, cell: 12, minH: 8, maxH: 42, signChance: 0.2 });

  // harbour water + neon reflections
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1000, 780), matStd(0x06101f, 0.18, 0.7));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.55, 25);
  scene.add(water);
  addUrbanGround(scene,{y:-.38,extent:850,depth:430,detailExtent:420,spacing:28,centerZ:-240});
  // foreground harbour silhouettes for depth between the vantages and the quay
  box(scene, 6.0, 1.2, 14, -18, 0.2, 52, matStd(0x131a2c, 0.55, 0.25));
  box(scene, 4.6, 1.7, 5, -18, 1.5, 48, matStd(0x1a2238, 0.5, 0.3));
  box(scene, 3.0, 0.12, 5.2, -18, 2.42, 48, matBasic(0x3fe8ff, { transparent: true, opacity: 0.5 }));
  box(scene, 40, 55, 30, 0, -15, 105, matStd(0x11182a, 0.75, 0.15));
  for (const [px, pz] of [[-22, 70], [-14, 66], [20, 62], [26, 74]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.4, 8), matStd(0x232a46, 0.5, 0.4));
    post.position.set(px, 0.6, pz); scene.add(post);
  }
  for (let i = 0; i < 14; i++) {
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + (i % 3) * 0.25, 16 + (i % 4) * 5), matBasic(i % 2 ? 0x2aa8c8 : 0xc845a8, { transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.rotation.x = -Math.PI / 2;
    gl.position.set(-22 + i * 3.3, -0.5, 22 + (i % 3) * 4);
    scene.add(gl);
  }

  // quay deck, top at y=0
  box(scene, 28.4, 0.5, 24.6, 0, -0.25, -2, matStd(0x161a2c, 0.55, 0.25), { recv: true });
  box(scene, 28.4, 0.08, 0.1, 0, 0.04, 10.24, matBasic(0x3fe8ff));
  for (let i = 0; i < 7; i++) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 10), matStd(0x222838, 0.5, 0.5));
    bol.position.set(-12 + i * 4, 0.3, 9.9);
    bol.castShadow = true;
    scene.add(bol);
  }

  // warehouse back wall
  const facMat = kit.facade(2, 28.4, 12);
  const roofMat = matStd(0x0a0718, 0.85, 0.1);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(28.4, 12, 1.0), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
  wall.position.set(0, 6, -14.8);
  wall.receiveShadow = true;
  scene.add(wall);
  for (const dx of [-8, 0, 8]) {
    box(scene, 4.2, 3.2, 0.12, dx, 1.6, -14.24, matBasic(0xffd9a0));
    for (const ox of [-2.15, 2.15]) box(scene, 0.2, 3.4, 0.2, dx + ox, 1.7, -14.2, matStd(0x1a2032, 0.5, 0.4));
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 2.2), new THREE.MeshBasicMaterial({
    map: makeSignTexture('VESPER DOCKS', '#4fe6ff'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  sign.position.set(0, 7.6, -14.2);
  scene.add(sign);

  // loading dock platform, top y=1.2
  box(scene, 4.4, 1.2, 3.0, -11.0, 0.6, -12.75, matStd(0x222a40, 0.6, 0.2), { recv: true });
  box(scene, 4.4, 0.06, 0.08, -11.0, 1.22, -11.24, matBasic(0xffb15c));

  // shipping containers (2.5 x 2.6 x 6.0; alongZ switches the footprint)
  const contCols = [0x2f8fa8, 0xb85a3a, 0x6b45c9, 0x2f7a5a, 0xc89a2e];
  function container(cx, cy, cz, alongZ, col) {
    const w = alongZ ? 2.5 : 6.0, d = alongZ ? 6.0 : 2.5;
    box(scene, w, 2.6, d, cx, cy + 1.3, cz, matStd(col, 0.62, 0.22));
    box(scene, w * 0.94, 0.08, 0.06, cx, cy + 2.58, cz + d / 2 + 0.03, matStd(0x0d1220, 0.6, 0.3));
    box(scene, w * 0.9, 0.06, d * 0.06, cx, cy + 1.4, cz + d / 2 + 0.04, matBasic(0x9ff0ff, { transparent: true, opacity: 0.35 }));
    const ribMat = matStd(0x0a1018, 0.55, 0.4);
    if (alongZ) {
      for (let k = -1; k <= 1; k++) {
        box(scene, 0.06, 2.2, 0.1, cx - w / 2 - 0.02, cy + 1.3, cz + k * d * 0.22, ribMat);
        box(scene, 0.06, 2.2, 0.1, cx + w / 2 + 0.02, cy + 1.3, cz + k * d * 0.22, ribMat);
      }
    } else {
      for (let k = -1; k <= 1; k++) {
        box(scene, 0.1, 2.2, 0.06, cx + k * w * 0.22, cy + 1.3, cz - d / 2 - 0.02, ribMat);
        box(scene, 0.1, 2.2, 0.06, cx + k * w * 0.22, cy + 1.3, cz + d / 2 + 0.02, ribMat);
      }
    }
  }
  // left rear stack (two bases + one on top, top y=5.2)
  container(-10.8, 0, -8.3, true, contCols[0]);
  container(-7.9, 0, -8.3, true, contCols[1]);
  container(-9.35, 2.6, -8.3, true, contCols[2]);
  // right rear stack
  container(7.9, 0, -8.3, true, contCols[3]);
  container(10.8, 0, -8.3, true, contCols[4]);
  container(9.35, 2.6, -8.3, true, contCols[1]);
  // mid singles along x (top y=2.6)
  container(-9.6, 0, -1.2, false, contCols[4]);
  container(9.6, 0, 1.0, false, contCols[2]);

  // crates in the right front corner
  box(scene, 1.2, 1.2, 1.2, 12.2, 0.6, 8.4, matStd(0x4a3a2a, 0.8, 0.05));
  box(scene, 1.0, 0.9, 1.0, 12.1, 1.65, 8.4, matStd(0x2f5a7a, 0.7, 0.1));

  // crane on the right rear
  const craneMat = matStd(0x2a3450, 0.45, 0.6);
  for (const [ox, oz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) {
    box(scene, 0.12, 11.2, 0.12, 12.8 + ox, 5.6, -4.8 + oz, craneMat);
  }
  for (const y of [3.0, 6.0, 9.0]) {
    box(scene, 0.95, 0.1, 0.1, 12.8, y, -5.15, craneMat);
    box(scene, 0.1, 0.1, 0.95, 12.45, y, -4.8, craneMat);
  }
  box(scene, 1.1, 0.9, 1.1, 12.8, 10.4, -4.8, matStd(0x1b2238, 0.5, 0.4));
  box(scene, 0.8, 0.32, 0.06, 12.8, 10.45, -4.22, matBasic(0xffc46b));
  box(scene, 8.5, 0.45, 0.5, 8.6, 11.3, -4.8, matStd(0x232a44, 0.45, 0.6));
  box(scene, 8.4, 0.07, 0.09, 8.6, 11.04, -4.8, matBasic(0xff5fd2));
  box(scene, 0.05, 4.4, 0.05, 5.0, 8.9, -4.8, matStd(0x11141c, 0.4, 0.7));
  box(scene, 0.5, 0.5, 0.5, 5.0, 6.6, -4.8, matStd(0x2a3450, 0.4, 0.7));

  // lamp posts
  const poleMat = matStd(0x232a46, 0.45, 0.55);
  for (const [lx, lz, col] of [[-13.2, 6.9, 0xffc46b], [13.2, 6.9, 0xff7ab8], [-13.2, 1.0, 0xffc46b], [12.9, 3.0, 0x3fe8ff]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.0, 6), poleMat);
    pole.position.set(lx, 2.5, lz);
    scene.add(pole);
    sphere(scene, 0.15, lx, 5.05, lz, matBasic(col), 8, 6);
  }

  // puddles
  for (const [px, pz, pw, pd] of [[-2.0, 5.9, 3.2, 1.2], [4.2, -6.8, 2.4, 1.0], [-4.0, 1.2, 2.0, 0.8]]) {
    const pud = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), matBasic(0x3a86c8, { transparent: true, opacity: 0.18, depthWrite: false }));
    pud.rotation.x = -Math.PI / 2;
    pud.position.set(px, 0.02, pz);
    scene.add(pud);
  }

  // moored boat on the water to the left
  box(scene, 2.6, 0.5, 7.5, -19, -0.4, 4, matStd(0x131a2c, 0.5, 0.3));
  box(scene, 2.0, 1.1, 2.6, -19, 0.5, 3.2, matStd(0x1a2236, 0.5, 0.3));
  box(scene, 1.8, 0.35, 0.08, -19, 0.75, 4.54, matBasic(0x3fe8ff));

  // layered harbour: extra stacks, a loaded freighter, megacity skyline and weather
  const bgStacks = [[-21, 0, -10, true, contCols[0]], [-24, 0, -12, true, contCols[2]], [-22.5, 2.6, -11, true, contCols[1]], [21, 0, -14, true, contCols[3]], [24, 0, -16, true, contCols[4]], [22.5, 2.6, -15, true, contCols[0]], [-19, 0, -30, false, contCols[3]], [19, 0, -34, false, contCols[2]], [-26, 0, -42, true, contCols[4]], [27, 0, -44, true, contCols[1]]];
  for (const [cx, cy, cz, az, col] of bgStacks) container(cx, cy, cz, az, col);
  const shipMat = matStd(0x182034, 0.55, 0.35);
  box(scene, 7.2, 3.2, 25, -29, 0.6, -8, shipMat);
  box(scene, 7.6, 0.35, 25.6, -29, 2.35, -8, matStd(0x202a44, 0.5, 0.4));
  box(scene, 5.0, 4.6, 5.2, -29, 4.5, 2.6, matStd(0x243050, 0.5, 0.4));
  box(scene, 5.3, 0.18, 5.5, -29, 6.85, 2.6, kit.darkMetal);
  box(scene, 4.2, 0.48, 0.08, -29, 5.8, 5.16, matBasic(0xffe2a8));
  box(scene, 0.12, 7.5, 0.12, -29, 10.5, 0.4, kit.steelMat);
  sphere(scene, 0.22, -29, 14.3, 0.4, matBasic(0xff3b4e), 6, 5);
  for (let i = 0; i < 5; i++) {
    const ccol = i % 2 ? contCols[(i + 2) % 5] : contCols[i % 5];
    box(scene, 5.2, 2.1, 3.4, -29, 3.6, -17 + i * 4.0, matStd(ccol, 0.62, 0.22));
    if (i % 2 === 0) box(scene, 5.0, 2.0, 3.2, -29, 5.6, -17 + i * 4.0, matStd(contCols[(i + 3) % 5], 0.62, 0.22));
  }
  for (const dx of [-8, 0, 8]) box(scene, 4.4, 0.06, 0.18, dx, 3.25, -14.17, matBasic(0xffc46b));
  kit.addVerticalSign(scene, -12.6, 8.2, -14.16, 0.9, 2.6, 0, 13);
  kit.addVerticalSign(scene, 12.6, 8.2, -14.16, 0.9, 2.6, 0, 3);
  kit.addSkyline(scene, { zNear: -72, zFar: -260, xNear: 26, xFar: 118, perSide: 15, minH: 34, maxH: 145, adChance: 0.35, center: true, centerCount: 11 });
  kit.addSpire(scene, 16, -162, 20, 48, { tiers: 5, neonA: 0x4fe6ff, neonB: 0xffb15c });
  kit.addWetReflections(scene, { xMin: -12.5, xMax: 12.5, zStart: 8.5, zEnd: -12, count: 18, y: 0.022, widthMin: 0.4, widthMax: 1.3, lenMin: 1.2, lenMax: 4.5 });
  out.rain = REDUCED ? null : kit.addRain(scene, { count: 720, xHalf: 30, yMax: 78, zNear: 62, zFar: -132, opacity: 0.17 });
  out.updaters.push(kit.addHoloFish(scene, { x: 2, y: 22, z: -48, scale: 2.1, color: 0x4fe6ff, color2: 0xffb15c, speed: 2.0 }));
  out.updaters.push(kit.addSearchlight(scene, -24, 16, -62, 0x4fe6ff, { length: 115, spread: 8, opacity: 0.075, tiltX: -0.52, tiltZ: 0.3 }));
  out.updaters.push(kit.addSearchlight(scene, 22, 14, -54, 0xffb15c, { length: 110, spread: 7, opacity: 0.065, tiltX: -0.52, tiltZ: -0.32 }));
  kit.addHorizonGlow(scene, -128, 0x4fe6ff, 0.08, 380, 120);
  const w1 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.6, 6, 9), new THREE.MeshBasicMaterial({ color: 0x4fe6ff, wireframe: true, transparent: true, opacity: 0.45, toneMapped: false }));
  w1.position.set(-16, 19, -48);
  scene.add(w1);
  out.decor.push(w1);
  return out;
}

// ---------- district 5: Vesper Bridge ----------
export function buildBridge(scene) {
  const out = { decor: [], updaters: [] };
  const kit = makeCityKit(0xB21D, 'bridge');
  scene.background = new THREE.Color(0x050618);
  scene.fog = new THREE.Fog(0x151232, 130, 520);
  scene.add(new THREE.HemisphereLight(0x9d8cff, 0x17122c, 1.15));
  const key = new THREE.DirectionalLight(0xffd2c2, 2.0);
  key.position.set(8, 24, 12);
  key.target.position.set(0, 1.5, -12);
  key.castShadow = true;

  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -16; key.shadow.camera.right = 16; key.shadow.camera.top = 26; key.shadow.camera.bottom = -14;
  key.shadow.camera.near = 2; key.shadow.camera.far = 90; key.shadow.bias = -0.0008;
  scene.add(key); scene.add(key.target);
  const p1 = new THREE.PointLight(0xff4fd8, 80, 34, 2); p1.position.set(-4, 5, 2); scene.add(p1);
  const p2 = new THREE.PointLight(0x3fe8ff, 80, 34, 2); p2.position.set(4, 5, -8); scene.add(p2);
  const p3 = new THREE.PointLight(0xffb15c, 80, 36, 2); p3.position.set(0, 5, -20); scene.add(p3);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 66, -136); scene.add(sky);
  addCityBackdrop(scene, 0xb21d6e, { zNear: -44, zFar: -112, xHalf: 64, cell: 12, minH: 8, maxH: 44, signChance: 0.2 });

  // river below + neon streaks on both sides
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1000, 780), matStd(0x050f20, 0.16, 0.75));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.75, 0);
  scene.add(water);
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + (i % 3) * 0.35, 18 + (i % 4) * 5), matBasic(side > 0 ? 0x2aa8c8 : 0xc845a8, { transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.rotation.x = -Math.PI / 2;
    gl.position.set(side * (9 + (i % 4) * 2.2), -0.72, -8 + ((i * 3.2) % 18));
    scene.add(gl);
  }

  addUrbanGround(scene,{y:-.48,extent:850,depth:430,detailExtent:420,spacing:28,centerZ:-254});
  // bridge deck and sidewalk extension toward the bridge-house vantages
  const DECK_Z0 = -38, DECK_Z1 = 108;
  const DECK_LEN = DECK_Z1 - DECK_Z0;
  const DECK_MID = (DECK_Z0 + DECK_Z1) / 2;
  box(scene, 10.8, 0.6, DECK_LEN, 0, -0.3, DECK_MID, matStd(0x121527, 0.42, 0.45), { recv: true });
  for (const side of [-1, 1]) {
    box(scene, 1.5, 0.14, DECK_LEN, side * 4.55, 0.07, DECK_MID, matStd(0x1c2140, 0.7, 0.15), { recv: true });
    box(scene, 0.12, 1.0, DECK_LEN, side * 5.25, 0.55, DECK_MID, matStd(0x232a4a, 0.45, 0.55));
    box(scene, 0.08, 0.06, DECK_LEN, side * 5.25, 1.1, DECK_MID, matBasic(side < 0 ? 0xff4fd8 : 0x3fe8ff));
    for (const pz of [-30, -19, -5, 20, 44, 68, 92]) box(scene, 1.0, 6, 1.4, side * 3.5, -3.2, pz, matStd(0x141a30, 0.6, 0.3));
  }

  // road markings
  const dashMat = matBasic(0xffc46b, { transparent: true, opacity: 0.55 });
  for (let z = 104; z > -36; z -= 5.2) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.2), dashMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(0, 0.015, z);
    scene.add(d);
  }
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.1, DECK_LEN), matBasic(0x9fa8c8, { transparent: true, opacity: 0.4 }));
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(side * 3.55, 0.018, DECK_MID);
    scene.add(edge);
  }
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.0), matBasic(0xb9c8ff, { transparent: true, opacity: 0.35 }));
    s.rotation.x = -Math.PI / 2;
    s.position.set(-2.5 + i * 1.0, 0.02, 9.4);
    scene.add(s);
  }

  // neon truss portals continuing down the bridge to the camera
  const steel = matStd(0x1d2542, 0.45, 0.6);
  const portalZs = [];
  for (let z = 102; z >= 2; z -= 10) portalZs.push(z);
  for (const pz of [-8, -18, -28]) portalZs.push(pz);
  for (const pz of portalZs) {
    for (const side of [-1, 1]) box(scene, 0.5, 10.4, 0.5, side * 5.6, 5.2, pz, steel);
    box(scene, 12.2, 0.6, 0.55, 0, 10.2, pz, steel);
    box(scene, 10.6, 0.08, 0.09, 0, 9.86, pz, matBasic(pz === -8 ? 0x3fe8ff : 0xff4fd8));
    for (const side of [-1, 1]) box(scene, 1.6, 0.12, 0.12, side * 4.9, 9.1, pz, steel);
  }

  // Continuous longitudinal beams and diagonal overhead braces give the
  // portals a connected load-bearing structure rather than isolated arches.
  for(const side of [-1,1]){
    box(scene,.27,.42,139,side*5.6,9.99,37,steel);
    box(scene,.31,.62,139,side*4.95,-.36,37,steel);
    for(let z=97;z>-27;z-=10){
      const a=new THREE.Vector3(side*5.6,7.0,z),b=new THREE.Vector3(side*5.6,10.1,z-10),d=b.clone().sub(a);
      const m=box(scene,.20,d.length(),.20,a.x,(a.y+b.y)/2,(a.z+b.z)/2,steel);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    }
  }
  // maintenance perches on the z=-8 portal, platform top y=3.2
  for (const side of [-1, 1]) {
    box(scene, 2.0, 0.2, 2.4, side * 6.4, 3.1, -7.0, matStd(0x1b223c, 0.55, 0.35), { recv: true });
    box(scene, 0.06, 0.8, 2.4, side * 7.38, 3.6, -7.0, steel);
    box(scene, 2.0, 0.06, 0.06, side * 6.4, 3.26, -5.82, matBasic(side < 0 ? 0xff4fd8 : 0x3fe8ff));
  }

  // stalled van on the left roadway edge, roof top y=2.8
  box(scene, 2.2, 2.2, 4.6, -4.4, 1.4, -2.0, matStd(0x26304a, 0.45, 0.45));
  box(scene, 2.0, 0.3, 4.2, -4.4, 2.65, -2.0, matStd(0x1c2238, 0.4, 0.5));
  box(scene, 1.9, 0.55, 0.06, -4.4, 1.85, 0.32, matStd(0x0c1024, 0.15, 0.85));
  box(scene, 1.8, 0.09, 0.07, -4.4, 1.1, 0.36, matBasic(0xffd9a0));
  box(scene, 1.8, 0.09, 0.07, -4.4, 1.1, -4.36, matBasic(0xff2e6e));
  for (const dz of [-3.5, -1.6, 1.6, 3.5]) {
    for (const dx of [-0.95, 0.95]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10), matStd(0x0b0912, 0.9, 0.1));
      wh.rotation.z = Math.PI / 2;
      wh.position.set(-4.4 + dx, 0.32, -2.0 + dz);
      scene.add(wh);
    }
  }

  // overhead toll gantry + bridge sign at z=-31
  for (const side of [-1, 1]) box(scene, 0.6, 10.4, 0.6, side * 5.9, 5.2, -31, steel);
  box(scene, 12.4, 0.7, 0.6, 0, 9.9, -31, steel);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.0), new THREE.MeshBasicMaterial({
    map: makeSignTexture('VESPER BRIDGE', '#ff5fd2'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  sign.position.set(0, 8.45, -30.64);
  scene.add(sign);

  // lamp posts along the sidewalks
  const poleMat = matStd(0x232a46, 0.45, 0.55);
  for (let z = 98; z > -28; z -= 18) {
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.6, 6), poleMat);
      pole.position.set(side * 5.75, 2.3, z);
      scene.add(pole);
      sphere(scene, 0.13, side * 5.75, 4.55, z, matBasic(side < 0 ? 0xffc46b : 0xff7ab8), 8, 6);
    }
  }

  // cable-stayed pylons framing the span (outside the target lanes)
  const pylonMat = matStd(0x171d34, 0.42, 0.6);
  const cableMat = new THREE.LineBasicMaterial({ color: 0x7f8cc0, transparent: true, opacity: 0.45 });
  const pylonDefs = [{ z: 37, dz: [-15, -8, 8, 15] }, { z: -33, dz: [-4, 7, 14, 21] }];
  for (const side of [-1, 1]) {
    for (const pdef of pylonDefs) {
      const px = side * 7.2, pz = pdef.z;
      box(scene, 0.6, 26, 1.0, px, 13, pz, pylonMat);
      box(scene, 0.16, 24, 0.12, px - side * 0.4, 14.5, pz, matBasic(side < 0 ? 0xff4fd8 : 0x3fe8ff));
      sphere(scene, 0.22, px, 26.4, pz, matBasic(0xff3b4e), 6, 5);
      for (const dz of pdef.dz) {
        const pts = [new THREE.Vector3(px, 21.5, pz), new THREE.Vector3(side * 5.45, 1.15, pz + dz)];
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cableMat));
        const pts2 = [new THREE.Vector3(px, 12.5, pz), new THREE.Vector3(side * 5.45, 1.15, pz + dz * 0.62)];
        scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts2), cableMat));
      }
      kit.addVerticalSign(scene, px, 16.2, pz + 0.55, 1.15, 3.6, 0, side < 0 ? 14 : 0);
    }
  }
  kit.addSkyline(scene, { zNear: -66, zFar: -250, xNear: 26, xFar: 118, perSide: 15, minH: 32, maxH: 145, adChance: 0.35, center: true, centerCount: 12 });
  kit.addSpire(scene, -18, -170, 20, 46, { tiers: 5, neonA: 0xff4fd8, neonB: 0x3fe8ff });
  kit.addWetReflections(scene, { xMin: -3.4, xMax: 3.4, zStart: 70, zEnd: -33, count: 22, y: 0.023, widthMin: 0.4, widthMax: 1.2, lenMin: 1.2, lenMax: 4.5 });
  out.rain = REDUCED ? null : kit.addRain(scene, { count: 760, xHalf: 26, yMax: 70, zNear: 66, zFar: -140, opacity: 0.18 });
  out.updaters.push(kit.addHoloFish(scene, { x: 10, y: 22, z: -56, scale: 2.0, color: 0x6bf0d0, color2: 0xff4fd8, speed: 1.1 }));
  out.updaters.push(kit.addSearchlight(scene, -28, 16, -66, 0xff4fd8, { length: 110, spread: 8, opacity: 0.07, tiltX: -0.5, tiltZ: 0.3 }));
  out.updaters.push(kit.addSearchlight(scene, 28, 16, -74, 0x3fe8ff, { length: 110, spread: 8, opacity: 0.07, tiltX: -0.5, tiltZ: -0.3 }));
  kit.addHorizonGlow(scene, -138, 0xff4fd8, 0.075, 400, 125);
  const w1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), new THREE.MeshBasicMaterial({ color: 0xff5fd2, wireframe: true, transparent: true, opacity: 0.45, toneMapped: false }));
  w1.position.set(16, 22, -56);
  scene.add(w1);
  out.decor.push(w1);
  return out;
}

// ---------- district 6: Vesper Skyline (helicopter) ----------
export function buildSkyline(scene) {
  const out = { decor: [], updaters: [] };
  const kit = makeCityKit(0x5C1E, 'rooftop');
  scene.background = new THREE.Color(0x050412);
  scene.fog = new THREE.Fog(0x1b1238, 130, 520);
  scene.add(new THREE.HemisphereLight(0xa0a8ff, 0x151028, 1.15));
  const sun = new THREE.DirectionalLight(0xffd6b8, 2.1);
  sun.position.set(-14, 30, 18); sun.target.position.set(0, 0, -4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -26; sun.shadow.camera.right = 26; sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -20;
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 100; sun.shadow.bias = -0.0008;
  scene.add(sun); scene.add(sun.target);
  const p1 = new THREE.PointLight(0xff4fd8, 100, 40, 2); p1.position.set(-8, 6, 3); scene.add(p1);
  const p2 = new THREE.PointLight(0x4fe6ff, 100, 40, 2); p2.position.set(8, 6, -5); scene.add(p2);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(520, 260), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 65, -170); scene.add(sky);
  addUrbanGround(scene,{y:-44,extent:1100,detailExtent:580,spacing:28,centerZ:-30});
  // Grounded tower beneath the actual rooftop deck.
  box(scene,26,44,22,0,-22,0,kit.facade(kit.pickFacade(.65),26,44));

  // rooftop deck at y=0, fast-looking helipad and skybridge perches
  box(scene, 26, 0.6, 22, 0, -0.3, 0, matStd(0x141428, 0.55, 0.35), { recv: true });
  box(scene, 26.4, 0.08, 0.08, 0, 0.02, 10.9, matBasic(0x4fe6ff));
  box(scene, 26.4, 0.08, 0.08, 0, 0.02, -10.9, matBasic(0xff4fd8));
  for (const side of [-1, 1]) box(scene, 0.08, 0.08, 21.8, side * 12.95, 0.02, 0, matBasic(side < 0 ? 0xff4fd8 : 0x4fe6ff));
  const padMat = matBasic(0xffc46b, { transparent: true, opacity: 0.55 });
  const padRing = new THREE.Mesh(new THREE.RingGeometry(3.3, 3.55, 32), padMat);
  padRing.rotation.x = -Math.PI / 2; padRing.position.set(0, 0.035, -4.6); scene.add(padRing);
  box(scene, 0.5, 0.03, 2.8, -1.0, 0.04, -4.6, padMat);
  box(scene, 0.5, 0.03, 2.8, 1.0, 0.04, -4.6, padMat);
  box(scene, 2.5, 0.03, 0.5, 0, 0.04, -4.6, padMat);
  // rooftop plants (match sky-ac-l / sky-ac-r / sky-pair-3)
  box(scene, 3.4, 2.4, 5.0, -9.4, 1.2, -1.6, matStd(0x1c1f3a, 0.55, 0.4), { recv: true });
  box(scene, 3.6, 0.16, 5.2, -9.4, 2.4, -1.6, kit.neonMat(0xff4fd8));
  for (let i = 0; i < 3; i++) box(scene, 0.9, 0.6, 0.7, -10.6 + i * 1.1, 2.72, -2.6, kit.acMat);
  box(scene, 4.2, 2.6, 5.4, 9.0, 1.3, -3.4, matStd(0x1a2036, 0.52, 0.4), { recv: true });
  box(scene, 4.4, 0.18, 5.6, 9.0, 2.6, -3.4, kit.neonMat(0x4fe6ff));
  for (let i = 0; i < 3; i++) box(scene, 0.9, 0.6, 0.7, 7.8 + i * 1.15, 2.92, -4.6, kit.acMat);
  kit.addVerticalSign(scene, -11.35, 6.2, -1.2, 1.05, 3.2, Math.PI / 2, 7);
  kit.addVerticalSign(scene, 11.35, 6.6, -5.2, 1.05, 3.4, Math.PI / 2, 3);
  // getaway van (match sky-van)
  box(scene, 2.4, 1.8, 3.4, -1.6, 0.9, -9.4, matStd(0x26304a, 0.42, 0.5), { recv: true });
  box(scene, 2.2, 0.22, 3.2, -1.6, 1.88, -9.4, matStd(0x1a2238, 0.4, 0.5));
  box(scene, 2.1, 0.55, 0.06, -1.6, 1.28, -7.68, matStd(0x0c1024, 0.16, 0.85));
  box(scene, 1.9, 0.08, 0.07, -1.6, 0.82, -7.64, matBasic(0xffd9a0));
  // skybridge perches
  for (const [px, col] of [[-8.8, 0xff4fd8], [8.8, 0x4fe6ff]]) {
    box(scene, 3.4, 0.3, 2.8, px, 1.45, -10.4, matStd(0x1b223c, 0.5, 0.4), { recv: true });
    box(scene, 3.4, 0.07, 0.07, px, 1.64, -9.04, matBasic(col));
    box(scene, 0.07, 0.9, 2.6, px + (px < 0 ? -1.64 : 1.64), 2.05, -10.4, kit.steelMat);
  }
  // vents and roof pipes out of the target lanes
  for (const [vx, vz] of [[-3.4, 9.6], [4.4, 9.8], [-11.2, 7.4], [11.2, 5.0]]) {
    box(scene, 0.9, 0.55, 0.9, vx, 0.28, vz, kit.acMat);
    box(scene, 1.0, 0.07, 1.0, vx, 0.58, vz, kit.darkMetal);
  }
  // surrounding towers rising around the heli-deck
  const towers = [
    [-22, -12, 14, 14, 58], [22, -15, 16, 16, 76], [-20, 12, 13, 13, 44], [21, 9, 14, 14, 52],
    [-32, -36, 18, 18, 104], [31, -39, 19, 19, 116], [-15, -31, 13, 13, 78], [15, -34, 13, 13, 88],
    [0, -42, 15, 15, 70], [-44, 16, 17, 17, 118], [44, 20, 17, 17, 124],
  ];
  const cityBase=new THREE.Group();cityBase.position.y=-44;scene.add(cityBase);
  for (const [tx, tz, tw, td, th] of towers) kit.addTower(cityBase, tx, tz, tw, td, th+44, { ad: true, adChance: 0.45 });
  kit.addSkyline(cityBase, { zNear: -52, zFar: -270, xNear: 28, xFar: 124, perSide: 16, minH: 88, maxH: 209, adChance: 0.4, center: true, centerCount: 15 });
  kit.addSpire(cityBase, 0, -238, 24, 56, { tiers: 6, neonA: 0xff4fd8, neonB: 0x4fe6ff });

  // friendly spotter chopper hanging off the starboard side
  const heli = new THREE.Group();
  const hBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 1.55), kit.steelMat); heli.add(hBody);
  const hCab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 1.3), matBasic(0x1a2440)); hCab.position.set(1.55, 0.34, 0); heli.add(hCab);
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 0.22), kit.steelMat); hTail.position.set(-3.1, 0.28, 0); heli.add(hTail);
  const rotor = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 5.8), kit.darkMetal);
    blade.rotation.y = (i / 3) * Math.PI; rotor.add(blade);
  }
  rotor.position.set(0.2, 0.86, 0); heli.add(rotor);
  for (const sz of [-0.85, 0.85]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.1, 0.12), kit.darkMetal);
    skid.position.set(0, -0.72, sz); heli.add(skid);
    for (const sx of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.1), kit.darkMetal);
      leg.position.set(sx, -0.45, sz); heli.add(leg);
    }
  }
  const hLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), matBasic(0xff3b4e)); hLight.position.set(1.2, -0.45, 0); heli.add(hLight);
  heli.position.set(17, 22, -6); heli.rotation.y = -0.9; scene.add(heli);

  kit.addWetReflections(scene, { xMin: -11.5, xMax: 11.5, zStart: 9.5, zEnd: -10.5, count: 18, y: 0.031, widthMin: 0.4, widthMax: 1.2, lenMin: 1.2, lenMax: 4.2 });
  out.rain = REDUCED ? null : kit.addRain(scene, { count: 700, xHalf: 34, yMax: 70, zNear: 70, zFar: -140, opacity: 0.18 });
  out.updaters.push(kit.addHoloFish(scene, { x: 0, y: 27, z: -58, scale: 2.2, color: 0xffd166, color2: 0xff4fd8, speed: 0.9 }));
  out.updaters.push(kit.addSearchlight(scene, -28, 16, -56, 0xff4fd8, { length: 110, spread: 8, opacity: 0.075, tiltX: -0.5, tiltZ: 0.35 }));
  out.updaters.push(kit.addSearchlight(scene, 28, 16, -62, 0x4fe6ff, { length: 110, spread: 8, opacity: 0.075, tiltX: -0.5, tiltZ: -0.35 }));
  kit.addHorizonGlow(scene, -136, 0xff4fd8, 0.07, 420, 125);
  out.updaters.push((dt, t) => {
    heli.position.y = 22 + Math.sin(t * 1.05) * 0.55;
    heli.position.x = 17 + Math.sin(t * 0.31) * 1.6;
    rotor.rotation.y += dt * 15;
  });
  return out;
}

// ---------- district 7: Lotus Bazaar ----------
export function buildBazaar(scene) {
  const out = { decor: [], updaters: [] };
  const kit = makeCityKit(0xBA2A, 'avenue');
  scene.background = new THREE.Color(0x0b0418);
  scene.fog = new THREE.Fog(0x2a1038, 100, 420);
  scene.add(new THREE.HemisphereLight(0xffa87a, 0x140a20, 1.15));
  const sun = new THREE.DirectionalLight(0xffc48a, 1.8);
  sun.position.set(-10, 24, 18); sun.target.position.set(0, 0, -4); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -20; sun.shadow.camera.right = 20; sun.shadow.camera.top = 26; sun.shadow.camera.bottom = -16;
  sun.shadow.camera.near = 2; sun.shadow.camera.far = 80; sun.shadow.bias = -0.0008;
  scene.add(sun); scene.add(sun.target);
  const p1 = new THREE.PointLight(0xffb15c, 95, 38, 2); p1.position.set(-7, 5.5, 4); scene.add(p1);
  const p2 = new THREE.PointLight(0xff4f8a, 95, 38, 2); p2.position.set(7, 5.5, -6); scene.add(p2);
  const p3 = new THREE.PointLight(0xffd166, 85, 34, 2); p3.position.set(0, 5.2, -15); scene.add(p3);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(460, 230), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 62, -160); scene.add(sky);

  addUrbanGround(scene,{y:-.44,extent:850,detailExtent:450,spacing:28,centerZ:-45});
  // wet street and raised side walks
  box(scene, 23, 0.35, 132, 0, -0.18, 10, matStd(0x15101e, 0.42, 0.38), { recv: true });
  box(scene, 11, 0.05, 132, 0, 0.02, 10, matStd(0x0d0a16, 0.22, 0.65), { recv: true });
  for (const side of [-1, 1]) box(scene, 5.2, 0.07, 132, side * 7.9, 0.035, 10, matStd(0x1b1230, 0.72, 0.15), { recv: true });

  const roofMat = matStd(0x0b0718, 0.85, 0.1);
  const heights = [15, 21, 12, 18, 25, 14, 19, 16, 23, 13, 17, 20, 14, 22];
  const signs = ['LOTUS', 'GOLD', 'TEA', 'NOODLES', 'SILK', 'JADE', '24H', 'DRAGON', 'LANTERN', 'NITE'];
  const signCols = ['#ff5fd2', '#ffd166', '#ff6a5a', '#4fe6ff', '#ffb15c', '#6bf0d0'];
  for (const side of [-1, 1]) {
    for (let b = 0; b < 14; b++) {
      const zc = 62 - b * 8.2;
      const h = heights[(b + (side > 0 ? 4 : 0)) % heights.length];
      const facMat = kit.facade((b * 3 + (side > 0 ? 1 : 0)) % 10, 8, h);
      const bx = new THREE.Mesh(new THREE.BoxGeometry(8, h, 8.3), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
      bx.position.set(side * 15.5, h / 2, zc); bx.receiveShadow = true; scene.add(bx);
      kit.addRoofDetails(scene, side * 15.5, zc, 8, 8.3, h, { detail: b % 2 === 0 });
      for (let p = 0; p < 2; p++) {
        const pz = zc - 2.1 + p * 4.2;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.0), kit.shopMats[(b + p + (side > 0 ? 2 : 0)) % kit.shopMats.length]);
        win.position.set(side * 11.46, 1.6, pz); win.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(win);
        const aw = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.09, 3.3), kit.awningMats[(b + p + (side > 0 ? 1 : 0)) % kit.awningMats.length]);
        aw.position.set(side * 10.86, 3.0, pz); aw.rotation.z = side > 0 ? 0.14 : -0.14; scene.add(aw);
      }
      if (h >= 16 && (b + (side > 0 ? 2 : 0)) % 3 === 0) {
        kit.addVerticalSign(scene, side * 11.1, Math.min(h + 1.0, 7.8 + (b % 3) * 1.1), zc - 3.2, 1.05, 2.8 + (b % 2) * 0.5, Math.PI / 2, (b * 2 + (side > 0 ? 5 : 0)) % kit.signMats.length);
      }
      if (h >= 20 && (b + (side > 0 ? 4 : 0)) % 5 === 2) {
        kit.addAdBoard(scene, side * 11.42, 10.6 + (b % 2) * 1.6, zc + 1.4, 4.6, 2.1, side > 0 ? -Math.PI / 2 : Math.PI / 2, (b + (side > 0 ? 3 : 0)) % kit.adMats.length, true);
      }
      if (b % 4 === 1) {
        const text = signs[(b + (side > 0 ? 3 : 0)) % signs.length];
        const color = signCols[(b + (side > 0 ? 1 : 0)) % signCols.length];
        const sgn = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), kit.marqueeMat(text, color));
        sgn.position.set(side * 11.44, 5.2 + (b % 3) * 1.1, zc); sgn.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(sgn);
      }
    }
  }

  // balconies / stall roofs matching the elevated spots
  const platMat = matStd(0x1c1430, 0.55, 0.25);
  const balconies = [
    [-9.25, 2.85, -5.2, 2.8, 0.3, 2.4],
    [9.15, 3.05, -12.6, 2.8, 0.3, 2.4],
    [-9.35, 5.25, -11.2, 2.6, 0.3, 2.2],
    [8.55, 2.05, 1.2, 2.4, 0.3, 2.4],
  ];
  for (const [bx, by, bz, bw, bh, bd] of balconies) {
    box(scene, bw, bh, bd, bx, by, bz, platMat, { recv: true });
    const wallSide = bx < 0 ? -1 : 1;
    const beamW = Math.abs(wallSide * 11.5 - bx);
    box(scene, beamW, 0.12, 0.14, (bx + wallSide * 11.5) / 2, by - 0.7, bz - bd * 0.32, kit.steelMat);
    box(scene, beamW, 0.12, 0.14, (bx + wallSide * 11.5) / 2, by - 0.7, bz + bd * 0.32, kit.steelMat);
    box(scene, 0.06, 0.7, bd, bx - wallSide * (bw / 2 - 0.06), by + 0.35, bz, matStd(0x444d51,.52,.45));
  }

  // stalls on the side lanes (floor spots stay clear at |x| <= 6.2)
  function stall(sx, sz, col) {
    const w = 1.7, d = 2.4;
    box(scene, w, 0.9, d, sx, 0.45, sz, matStd(0x3a2a3e, 0.72, 0.1), { recv: true });
    for (let i = -1; i <= 1; i++) box(scene, w * 0.75, 0.2, 0.3, sx, 1.02, sz + i * d * 0.28, matStd(i % 2 ? col : 0xd6a23a, 0.6, 0.05));
    const canopy = box(scene, w + 0.7, 0.1, d + 0.5, sx, 2.15, sz, kit.awningMats[(Math.abs(Math.round(sx * 3 + sz)) + 1) % kit.awningMats.length]);
    canopy.rotation.z = sx < 0 ? -0.08 : 0.08;
    sphere(scene, 0.13, sx, 1.95, sz + d * 0.45, matBasic(0xffe2a8), 7, 5);
  }
  const stallCols = [0xc83a5a, 0x2f8f9e, 0xd6a23a, 0x7d4cc4, 0x3e8a5c];
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const sz = 15 - i * 3.5;
    if (Math.abs(sz + 5.2) < 1.7 || Math.abs(sz - 1.2) < 1.5) continue;
    stall(side * 8.35, sz, stallCols[i % stallCols.length]);
  }

  // lantern cables strung across the bazaar
  const lanternCols = [0xff5b4a, 0xffc857, 0xff8a5c, 0xffd6a0];
  for (const z of [18, 10, 2, -6, -14, -22, -30]) {
    const pts = [];
    const y0 = 6.0 + ((Math.abs(z) % 5) * 0.18);
    for (let k = 0; k <= 10; k++) {
      const t = k / 10, x = -11 + 22 * t;
      pts.push(new THREE.Vector3(x, y0 - Math.sin(t * Math.PI) * 0.85, z));
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x251015 })));
    for (let k = 1; k < 10; k++) {
      const t = k / 10, x = -11 + 22 * t, y = y0 - Math.sin(t * Math.PI) * 0.85 - 0.28;
      const lant = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 5), kit.neonMat(lanternCols[(k + Math.abs(Math.round(z))) % lanternCols.length]));
      lant.scale.y = 1.25; lant.position.set(x, y, z); scene.add(lant);
    }
  }

  // jade gate arch at the back of the first market run
  for (const side of [-1, 1]) box(scene, 0.42, 4.7, 0.42, side * 9.1, 2.35, -8.4, matStd(0x271738, 0.5, 0.4));
  box(scene, 18.7, 0.55, 0.5, 0, 4.78, -8.4, matStd(0x271738, 0.5, 0.4));
  const gateSign = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.25), kit.marqueeMat('LOTUS BAZAAR', '#ffd166'));
  gateSign.position.set(0, 5.05, -8.1); scene.add(gateSign);
  kit.addVerticalSign(scene, -9.1, 6.1, -8.1, 1.0, 2.8, 0, 10);
  kit.addVerticalSign(scene, 9.1, 6.1, -8.1, 1.0, 2.8, 0, 6);

  // deep bazaar glow, gate lantern and skyline halo
  kit.addSkyline(scene, { zNear: -54, zFar: -260, xNear: 24, xFar: 112, perSide: 14, minH: 34, maxH: 145, adChance: 0.35, center: true, centerCount: 12 });
  kit.addSpire(scene, 16, -168, 20, 46, { tiers: 5, neonA: 0xffd166, neonB: 0xff5fa2 });
  const bigLantern = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 10), matBasic(0xff5b4a, { transparent: true, opacity: 0.85 }));
  bigLantern.position.set(0, 9.3, -18.5); bigLantern.scale.y = 1.2; scene.add(bigLantern);
  box(scene, 2.4, 0.12, 0.12, 0, 10.9, -18.5, kit.darkMetal);
  box(scene, 0.05, 1.4, 0.05, 0, 10.2, -18.5, kit.steelMat);

  kit.addWetReflections(scene, { xMin: -5.6, xMax: 5.6, zStart: 24, zEnd: -40, count: 30, y: 0.05, widthMin: 0.4, widthMax: 1.4, lenMin: 2, lenMax: 6.5 });
  out.rain = REDUCED ? null : kit.addRain(scene, { count: 760, xHalf: 26, yMax: 62, zNear: 70, zFar: -110, opacity: 0.18 });
  out.updaters.push(kit.addHoloFish(scene, { x: 0, y: 22, z: -48, scale: 1.8, color: 0xffd166, color2: 0xff5fa2, speed: 1.5 }));
  out.updaters.push(kit.addSearchlight(scene, -26, 15, -58, 0xffd166, { length: 106, spread: 7, opacity: 0.065, tiltX: -0.5, tiltZ: 0.3 }));
  out.updaters.push(kit.addSearchlight(scene, 26, 15, -66, 0xff5fa2, { length: 106, spread: 7, opacity: 0.065, tiltX: -0.5, tiltZ: -0.3 }));
  kit.addHorizonGlow(scene, -132, 0xffb15c, 0.075, 380, 120);
  return out;
}

// ---------- district 8: Vesper Central station ----------
export function buildMetro(scene) {
  const out = { decor: [], updaters: [] };
  const kit = makeCityKit(0x3E7A, 'tower');
  scene.background = new THREE.Color(0x07051a);
  scene.fog = new THREE.Fog(0x181436, 110, 430);
  scene.add(new THREE.HemisphereLight(0x9fa8ff, 0x15122c, 1.15));
  const key = new THREE.DirectionalLight(0xffe0c4, 2.1);
  key.position.set(10, 24, 18); key.target.position.set(0, 1.5, -4); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -24; key.shadow.camera.right = 24; key.shadow.camera.top = 24; key.shadow.camera.bottom = -18;
  key.shadow.camera.near = 2; key.shadow.camera.far = 85; key.shadow.bias = -0.0008;
  scene.add(key); scene.add(key.target);
  const l1 = new THREE.PointLight(0x4fe6ff, 95, 42, 2); l1.position.set(-7, 7, 0); scene.add(l1);
  const l2 = new THREE.PointLight(0xffb15c, 95, 42, 2); l2.position.set(7, 7, -5); scene.add(l2);
  const l3 = new THREE.PointLight(0xff4fd8, 80, 38, 2); l3.position.set(0, 8, -10); scene.add(l3);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(460, 230), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 64, -170); scene.add(sky);
  kit.addSkyline(scene, { zNear: -58, zFar: -250, xNear: 18, xFar: 118, perSide: 14, minH: 38, maxH: 155, adChance: 0.35, center: true, centerCount: 12 });
  kit.addSpire(scene, -18, -170, 22, 50, { tiers: 5, neonA: 0xb388ff, neonB: 0x4fe6ff });

  addUrbanGround(scene,{y:-.48,extent:850,detailExtent:450,spacing:28,centerZ:-45});
  // concourse floor, wet sheen, tracks
  box(scene, 28, 0.4, 124, 0, -0.2, 22, matStd(0x16142a, 0.36, 0.48), { recv: true });
  box(scene, 16, 0.03, 118, 0, 0.015, 22, matStd(0x1b1838, 0.2, 0.62), { recv: true });
  for (const side of [-1, 1]) {
    box(scene, 0.22, 0.04, 118, side * 8.45, 0.035, 22, matBasic(0xffc857, { transparent: true, opacity: 0.55 }));
    box(scene, 3.6, 0.1, 118, side * 11.2, -0.06, 22, matStd(0x090b14, 0.8, 0.2));
    for (const rx of [-0.75, 0.75]) box(scene, 0.08, 0.08, 118, side * 11.2 + rx, 0.02, 22, matStd(0x39435a, 0.35, 0.7));
    box(scene, 0.35, 0.035, 118, side * 9.05, 0.035, 22, matBasic(0xffb15c, { transparent: true, opacity: 0.45 }));
  }
  // hall roof + long side walls
  box(scene, 29, 0.35, 124, 0, 11.3, 22, matStd(0x0b0a1a, 0.72, 0.28));
  const wallFac = kit.facade(1, 120, 11);
  for (const side of [-1, 1]) {
    box(scene, 0.5, 11.2, 124, side * 14.1, 5.6, 22, wallFac);
    for (let z = 66; z >= -12; z -= 9) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.4), kit.shopMats[(Math.abs(Math.round(z)) + (side > 0 ? 2 : 0)) % kit.shopMats.length]);
      panel.position.set(side * 13.82, 2.0, z); panel.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; scene.add(panel);
      if (((z / 9) | 0) % 2 === 0) kit.addAdBoard(scene, side * 13.78, 6.5, z, 4.4, 2.1, side > 0 ? -Math.PI / 2 : Math.PI / 2, (Math.abs(z) + (side > 0 ? 5 : 0)) % kit.adMats.length, true);
    }
  }
  // ceiling ribs, lamp bars, columns along the walls
  for (let z = 66; z >= -36; z -= 10.2) {
    box(scene, 28.4, 0.55, 0.55, 0, 10.75, z, kit.steelMat);
    box(scene, 0.35, 0.35, 0.35, 0, 9.7, z, kit.darkMetal);
    box(scene, 9.0, 0.08, 0.22, 0, 10.35, z, matBasic(0xffe2b4, { toneMapped: false }));
  }
  for (const side of [-1, 1]) {
    for (let z = 70; z >= -34; z -= 13) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 11, 10), matStd(0x211c3e, 0.42, 0.58));
      col.position.set(side * 12.6, 5.5, z); scene.add(col);
      box(scene, 0.12, 8.8, 0.12, side * 12.2, 5.4, z, kit.neonMat(side < 0 ? 0xff4fd8 : 0x4fe6ff));
    }
  }

  // two parked trains carrying the roof spots
  function metroTrain(cx, cz, len) {
    const cy = 1.5, bodyH = 3.0;
    box(scene, 3.2, bodyH, len, cx, cy, cz, matStd(0x1b2542, 0.36, 0.62), { recv: true });
    box(scene, 3.4, 0.16, len + 0.2, cx, 3.0, cz, matStd(0x2b3454, 0.42, 0.55));
    for (let z = cz - len / 2 + 1; z <= cz + len / 2 - 0.8; z += 2.2) box(scene, 3.1, 0.06, 0.16, cx, 3.1, z, kit.darkMetal);
    const faceX = cx < 0 ? cx + 1.63 : cx - 1.63;
    for (let z = cz - len / 2 + 1.5; z <= cz + len / 2 - 1.2; z += 2.0) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.86), matBasic(0xffdca4, { transparent: true, opacity: 0.85 }));
      w.position.set(faceX, 2.0, z); w.rotation.y = cx < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(w);
    }
    const stripeSide = cx < 0 ? cx + 1.61 : cx - 1.61;
    box(scene, 0.04, 0.14, len - 0.5, stripeSide, 0.95, cz, matBasic(cx < 0 ? 0x4fe6ff : 0xff4fd8));
    for (const dz of [-len * 0.28, len * 0.28]) box(scene, 0.05, 2.3, 1.25, stripeSide, 1.35, cz + dz, matStd(0x0c1020, 0.3, 0.6));
    box(scene, 1.7, 0.42, 0.14, cx, 0.85, cz + len / 2 + 0.05, matBasic(0xfff0c8));
  }
  metroTrain(-10.9, -5, 16);
  metroTrain(10.9, 0, 16);

  // kiosks under met-kiosk spots
  box(scene, 2.6, 2.2, 2.4, -8.2, 1.1, 1.0, matStd(0x242044, 0.5, 0.35), { recv: true });
  box(scene, 2.8, 0.18, 2.6, -8.2, 2.2, 1.0, kit.neonMat(0xff4fd8));
  const ksL = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), matBasic(0xffd9a0)); ksL.position.set(-8.2, 1.35, 2.22); scene.add(ksL);
  box(scene, 2.6, 2.2, 2.4, 7.9, 1.1, -4.8, matStd(0x242044, 0.5, 0.35), { recv: true });
  box(scene, 2.8, 0.18, 2.6, 7.9, 2.2, -4.8, kit.neonMat(0x4fe6ff));
  const ksR = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.3), matBasic(0x9fe8ff)); ksR.position.set(7.9, 1.35, -3.58); scene.add(ksR);

  // departure board hanging at the far end of the concourse
  box(scene, 12.6, 2.4, 0.35, 0, 8.2, -13.4, matStd(0x0b0d1a, 0.5, 0.3));
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(11.8, 1.9), kit.marqueeMat('LAST TRAIN 05:15  ·  VESPER CENTRAL', '#ffd166'));
  boardFace.position.set(0, 8.2, -13.19); scene.add(boardFace);
  for (const bx of [-4.6, 4.6]) box(scene, 0.08, 2.4, 0.08, bx, 9.9, -13.4, kit.steelMat);
  for (const [sx, sz, txt, col] of [[-7.2, 6.0, 'PLATFORM 1', '#4fe6ff'], [7.2, 2.0, 'PLATFORM 2', '#ff4fd8']]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.95), kit.marqueeMat(txt, col));
    s.position.set(sx, 8.6, sz); scene.add(s);
    box(scene, 0.06, 0.8, 0.06, sx - 1.6, 9.4, sz, kit.steelMat);
    box(scene, 0.06, 0.8, 0.06, sx + 1.6, 9.4, sz, kit.steelMat);
  }
  // benches along the wall side
  for (const side of [-1, 1]) for (const bz of [6.4, -7.0, -11.5]) {
    box(scene, 1.7, 0.42, 0.55, side * 8.2, 0.24, bz, matStd(0x211b3e, 0.6, 0.2));
    box(scene, 1.7, 0.5, 0.12, side * 8.2, 0.62, bz - 0.24, matStd(0x2a2350, 0.6, 0.2));
  }

  kit.addWetReflections(scene, { xMin: -8.2, xMax: 8.2, zStart: 10, zEnd: -12.5, count: 16, y: 0.032, widthMin: 0.3, widthMax: 0.9, lenMin: 1.2, lenMax: 4.0 });
  out.rain = REDUCED ? null : kit.addRain(scene, { count: 480, xHalf: 36, yMax: 65, zNear: -42, zFar: -142, opacity: 0.17 });
  out.updaters.push(kit.addHoloFish(scene, { x: 0, y: 22, z: -64, scale: 1.6, color: 0x6bf0d0, color2: 0xb388ff, speed: 1.3 }));
  out.updaters.push(kit.addSearchlight(scene, -28, 17, -82, 0x4fe6ff, { length: 112, spread: 7, opacity: 0.06, tiltX: -0.5, tiltZ: 0.3 }));
  out.updaters.push(kit.addSearchlight(scene, 28, 17, -90, 0xb388ff, { length: 112, spread: 7, opacity: 0.06, tiltX: -0.5, tiltZ: -0.3 }));
  kit.addHorizonGlow(scene, -138, 0xb388ff, 0.07, 390, 120);
  return out;
}

export function buildWorld(scene) {
  return buildAvenue(scene);
}

// The sniper never turns away from the action: keep only geometry that falls
// inside at least one wide-view vantage frustum, with a generous margin so
// scope pans and ultrawide canvases still have their edges covered.
function pruneToVantageViews(scene, id) {
  const loc = LOCATIONS[id];
  if (!loc || !loc.vantages || !loc.vantages.length || ['rooftop','skyline'].includes(id) || EXPANSION_SPECS[id]) return;
  const frustums = loc.vantages.map((v) => {
    const cam = new THREE.PerspectiveCamera((FOV_WIDE || 30) * 1.3, 2.4, 0.3, 1500);
    cam.position.set(v.cam.x, v.cam.y, v.cam.z);
    cam.lookAt(v.look.x, v.look.y, v.look.z);
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    return new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    );
  });
  const box = new THREE.Box3();
  const victims = [];
  for (const child of scene.children) {
    if (!child || child.isLight || child.isCamera || child.userData.keepBackdrop) continue;
    box.setFromObject(child).expandByScalar(10);
    if (box.isEmpty()) continue;
    if (!frustums.some((f) => f.intersectsBox(box))) victims.push(child);
  }
  for (const c of victims) {
    scene.remove(c);
    // Geometries may be shared by retained props; do not dispose them here.
  }
}

function enrichDistrict(scene,id){
  const metal=matStd(0x48515c,.55,.60),concrete=matStd(0x777780,.84,.1),warm=matBasic(0xffe5b9),cool=matBasic(0xa1dfea);
  if(id==='tower'){
    for(let y of [3.78,7.78])for(let x=-12;x<=12;x+=4){
      box(scene,.24,.5,3.0,x,y-.15,-12,metal);
      box(scene,2.7,.07,.38,x,y-.43,-11.6,warm);
    }
  }else if(id==='metro'){
    for(const side of [-1,1])for(let z=64;z>-36;z-=4.2){
      box(scene,2.0,.09,.19,side*11.2,-.025,z,metal);
      box(scene,.14,.05,.55,side*8.7,.03,z,concrete);
      box(scene,.16,.11,2.2,side*12.1,10.37,z,cool);
    }
  }else if(id==='rooftop'||id==='skyline'){
    const y=id==='skyline'?-.38:-.13;
    for(const side of [-1,1])for(let z=-10;z<=10;z+=4){
      box(scene,.31,.58,2.9,side*13.1,y-.22,z,metal);
      box(scene,.12,.07,2.8,side*13.12,y+.09,z,cool);
    }
  }else if(id==='docks'){
    for(const x of [-13.8,13.8])for(let z=-12;z<10;z+=3.3){
      box(scene,.38,.33,2.8,x,-.22,z,metal);
      box(scene,.24,.19,.24,x,.12,z,concrete);
    }
  }else if(id==='bazaar'){
    for(const sp of LOCATIONS.bazaar.spots.filter(s=>s.group==='balcony')){
      const side=Math.sign(sp.x);
      box(scene,2.2,.22,2.6,sp.x+side*.65,sp.y-.17,sp.z,metal);
      box(scene,.12,2.16,1.7,sp.x+side*1.65,sp.y+1.06,sp.z,metal);
      box(scene,.14,1.97,1.52,sp.x+side*1.57,sp.y+1.06,sp.z,matStd(0x633e3c,.66,.22));
      for(const dz of [-1.1,1.1])box(scene,.18,.68,.16,sp.x+side*.8,sp.y-.47,sp.z+dz,metal);
    }
  }
}
export function buildLocation(scene,id){
 const work=buildLocationSteps(scene,id);let step;
 do{step=work.next();}while(!step.done);return step.value;
}
export function* buildLocationSteps(scene, id) {
  yield;
  let ref;
  if(EXPANSION_SPECS[id])ref=buildExpansionDistrict(scene,id);
  else if (id === 'rooftop') ref = buildRooftop(scene);
  else if (id === 'tower') ref = buildTower(scene);
  else if (id === 'docks') ref = buildDocks(scene);
  else if (id === 'bridge') ref = buildBridge(scene);
  else if (id === 'skyline') ref = buildSkyline(scene);
  else if (id === 'bazaar') ref = buildBazaar(scene);
  else if (id === 'metro') ref = buildMetro(scene);
  else ref = buildAvenue(scene);
  yield;
  finishSkyBackground(scene);
  yield;
  enrichDistrict(scene,id);
  yield;
  if(id!=='avenue')dressDistrict(scene,id,LOCATIONS[id]?.spots||[]);
  yield;
  pruneToVantageViews(scene, id);
  const ground=scene.getObjectByName('urban-ground');
  if(ground)yield* fillDistrictSteps(ground,LOCATIONS[id],[],id);
  yield* finishEnvironmentSteps(scene);
  yield;
  separateCoplanarWalls(scene);
  if (ref && ref.rain && ref.rain.userData && typeof ref.rain.userData.tick === 'function') {
    ref.updaters.push(ref.rain.userData.tick);
  }
  // breathing neon: point lights drift a few percent so the street feels alive
  if (ref && ref.updaters) {
    const lights = [];
    scene.traverse((o) => { if (o.isPointLight) lights.push({ l: o, base: o.intensity, ph: lights.length * 1.73 }); });
    if (lights.length) {
      ref.updaters.push((dt, t) => {
        for (const e of lights) e.l.intensity = e.base * (0.9 + 0.1 * Math.sin(t * 1.55 + e.ph));
      });
    }
  }
  return ref;
}
