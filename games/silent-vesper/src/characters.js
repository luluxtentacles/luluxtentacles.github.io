// ---------- 3D character models (Quaternius CC0 GLBs) ----------
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { CAST, ENEMY_CASTS, SUBBOSS_CAST, BOSS_CASTS, HOSTAGE_CAST, clamp } from './config.js';

const MODEL_TEMPLATES = {};
const MAT_SHARED = new Map();
const GEO_BOX = new Map();

function geoBox(w, h, d) {
  const k = `${w}|${h}|${d}`;
  if (!GEO_BOX.has(k)) GEO_BOX.set(k, new THREE.BoxGeometry(w, h, d));
  return GEO_BOX.get(k);
}

function modelPalette(cast) {
  const suit = cast.model === 'Suit_Male.glb';
  const p = {
    Skin: cast.skin,
    Face: '#f6efe4',
    Hair: cast.hairHex,
    Belt: '#1a1410',
  };
  if (suit) {
    p.Black = cast.jacketHex;
    p.Shirt = cast.shirtHex || '#ddd8cc';
    p.Details = cast.tieHex || '#15131c';
  } else {
    p.Shirt = cast.jacketHex;
    p.Pants = cast.pants;
  }
  return p;
}

export function loadModels() {
  const loader = new GLTFLoader();
  const all = [...CAST, ...ENEMY_CASTS, SUBBOSS_CAST, ...BOSS_CASTS, HOSTAGE_CAST];
  const files = Array.from(new Set(all.map((c) => c.model)));
  return Promise.all(files.map((f) => loader.loadAsync('assets/people/' + f).then((gltf) => {
    const box3 = new THREE.Box3().setFromObject(gltf.scene);
    const h = Math.max(1, box3.max.y - box3.min.y);
    const clips = {};
    for (const clip of gltf.animations) clips[clip.name] = clip;
    gltf.scene.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true;
        o.frustumCulled = false;
      }
    });
    MODEL_TEMPLATES[f] = { scene: gltf.scene, clips, height: h };
  })));
}

function attachRifle(rig, height) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x1a1c26, roughness: 0.32, metalness: 0.72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0e1016, roughness: 0.5, metalness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a2c1c, roughness: 0.72, metalness: 0.08 });
  const red = new THREE.MeshBasicMaterial({ color: 0xff3b4e, toneMapped: false });
  const g = new THREE.Group();
  function part(w, h, d, mat, x, y, z, rz) {
    const m = new THREE.Mesh(geoBox(w, h, d), mat);
    m.position.set(x, y, z);
    if (rz) m.rotation.z = rz;
    m.castShadow = true;
    g.add(m);
    return m;
  }
  // rifle: stock -> receiver -> barrel -> muzzle
  part(0.34, 0.12, 0.065, wood, -0.4, -0.03, 0);
  part(0.36, 0.14, 0.08, steel, 0.0, 0.0, 0);
  part(0.58, 0.06, 0.06, dark, 0.46, 0.03, 0);
  part(0.1, 0.085, 0.085, steel, 0.78, 0.03, 0);
  part(0.1, 0.24, 0.06, dark, 0.07, -0.16, 0, -0.22); // magazine
  part(0.32, 0.075, 0.075, dark, 0.05, 0.15, 0); // scope
  part(0.07, 0.16, 0.085, red, -0.16, 0.0, 0); // red band
  part(0.07, 0.16, 0.085, red, 0.2, 0.0, 0); // red band
  g.scale.setScalar(1.08);
  
  // find the right hand bone and attach rifle to it
  let handBone = null;
  rig.model.traverse((o) => {
    if (o.isBone) {
      const name = o.name.toLowerCase();
      if (name.includes('righthand') || name.includes('right_hand') || name.includes('hand_r')) {
        handBone = o;
      }
    }
  });
  
  if (handBone) {
    // attach to the hand bone - rifle extends forward from the grip
    handBone.add(g);
    g.position.set(0, 0, 0);
    g.rotation.set(0.1, Math.PI / 2, 0); // barrel points forward
  } else {
    // fallback: attach to root if no hand bone found
    g.position.set(0.04, height * 0.61, 0.27);
    g.rotation.set(0.12, -0.18, 0.72);
    rig.root.add(g);
  }
  
  rig.rifle = g;
  rig.slungQ = new THREE.Quaternion().setFromEuler(g.rotation.clone());
  rig.aimQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
  rig.slungP = g.position.clone();
  rig.aimP = g.position.clone();
  rig.aimBlend = 0;
}

export function createPersonRig(cast, height, opts) {
  const tpl = MODEL_TEMPLATES[cast.model];
  if (!tpl) return null;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const model = cloneSkeleton(tpl.scene);
  const palette = modelPalette(cast);
  model.traverse((o) => {
    if (!o.isMesh && !o.isSkinnedMesh) return;
    const src = o.material;
    const name = src.name || '';
    const col = palette[name];
    const key = name + '|' + (col || src.color.getHexString());
    let m = MAT_SHARED.get(key);
    if (!m) {
      m = src.clone();
      if (col) m.color.set(col);
      m.roughness = 0.72;
      m.metalness = 0.03;
      if (m.map) m.map = null;
      MAT_SHARED.set(key, m);
    }
    o.material = m;
    o.castShadow = true;
    o.frustumCulled = false;
  });
  model.scale.setScalar(height / tpl.height);
  root.add(model);
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const nm of ['Idle', 'Walk', 'Death', 'SitDown']) {
    if (tpl.clips[nm]) actions[nm] = mixer.clipAction(tpl.clips[nm]);
  }
  const rig = { root, model, mixer, actions, animName: null };
  if (opts && opts.armed) attachRifle(rig, height);
  return rig;
}

export function createCarRig(colorHex) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.32, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0c1024, roughness: 0.15, metalness: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0912, roughness: 0.9, metalness: 0.1 });
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2e6e, toneMapped: false });
  function part(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(geoBox(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  }
  // low convertible so the driver reads from across the street (local +z = front)
  part(1.9, 0.5, 4.3, bodyMat, 0, 0.56, 0);
  part(1.7, 0.16, 1.1, bodyMat, 0, 0.88, 1.55); // hood
  part(1.66, 0.34, 0.14, bodyMat, 0, 0.98, -0.78); // rear deck
  part(1.5, 0.42, 0.05, glassMat, 0, 1.04, 0.8); // windshield
  part(1.5, 0.1, 0.04, lightMat, 0, 0.62, 2.16); // headlights
  part(1.5, 0.09, 0.04, tailMat, 0, 0.62, -2.16); // tail lights
  for (const sx of [-0.95, 0.95]) {
    for (const sz of [-1.35, 1.35]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 12), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.34, sz);
      wheel.castShadow = true;
      g.add(wheel);
    }
  }
  return g;
}

export function setAnim(rig, name, opts) {
  if (!rig || !rig.actions[name] || rig.animName === name) return;
  const prev = rig.animName ? rig.actions[rig.animName] : null;
  if (prev) {
    if (prev.paused) { prev.stop(); prev.paused = false; }
    else prev.fadeOut(0.16);
  }
  const next = rig.actions[name];
  next.reset();
  next.enabled = true;
  next.setEffectiveWeight(1);
  if (name === 'Death') {
    next.setLoop(THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
    next.timeScale = 1;
    next.fadeIn(0.12).play();
  } else if (name === 'SitDown') {
    next.setLoop(THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
    next.timeScale = 1;
    next.play();
    if (opts && opts.freeze) {
      next.time = Math.max(0, next.getClip().duration - 0.02);
      next.paused = true;
    }
  } else {
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.timeScale = name === 'Walk' ? clamp((opts && opts.speed ? opts.speed : 0.95) / 0.95, 0.55, 1.7) : 1;
    next.fadeIn(0.16).play();
  }
  rig.animName = name;
}
