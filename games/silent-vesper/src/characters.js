// ---------- 3D character models (Quaternius CC0 GLBs) ----------
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { CAST, ENEMY_CASTS, SUBBOSS_CAST, SNIPER_CAST, BOSS_CASTS, HOSTAGE_CASTS, CHAR_SCALE, clamp } from './config.js?v=sv60';

const MODEL_TEMPLATES = {};
const MAT_SHARED = new Map();
const GEO_BOX = new Map();

function geoBox(w, h, d) {
  const k = `${w}|${h}|${d}`;
  if (!GEO_BOX.has(k)) GEO_BOX.set(k, new THREE.BoxGeometry(w, h, d));
  return GEO_BOX.get(k);
}

function modelPalette(cast) {
  const suit = String(cast.model || '').startsWith('Suit_');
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
  const all = [...CAST, ...ENEMY_CASTS, SUBBOSS_CAST, SNIPER_CAST, ...BOSS_CASTS, ...HOSTAGE_CASTS];
  const files = Array.from(new Set(all.map((c) => c.model)));
  return Promise.all(files.map((f) => loader.loadAsync('assets/people/' + f).then((gltf) => {
    const box3 = new THREE.Box3().setFromObject(gltf.scene);
    let h = Math.max(1, box3.max.y - box3.min.y);
    // Box3.setFromObject measures un-skinned geometry bounds; measure the real
    // rendered rest-pose height so declared heights match what is drawn.
    gltf.scene.updateMatrixWorld(true);
    let minY = Infinity, maxY = -Infinity, measured = false;
    const v = new THREE.Vector3();
    gltf.scene.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      if (o.skeleton && o.skeleton.update) o.skeleton.update();
      const pos = o.geometry.attributes.position;
      if (!pos) return;
      measured = true;
      for (let i = 0; i < pos.count; i++) {
        o.getVertexPosition(i, v);
        v.applyMatrix4(o.matrixWorld);
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
      }
    });
    if (measured && maxY > minY) h = Math.max(1, maxY - minY);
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

  // The skinned rigs have arm and fist bones, so the rifle is anchored on the
  // root in character-local space and both arms IK onto its grips each frame.
  // Barrel is authored along +X; -90deg about Y aims it along local +Z.
  const k = height / 1.8;
  g.scale.setScalar(0.92 * k);
  rig.root.add(g);

  rig.slungP = new THREE.Vector3(-0.10 * k, height * 0.54, 0.12 * k);
  rig.aimP = new THREE.Vector3(-0.06 * k, height * 0.66, 0.17 * k);
  rig.slungQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.30, -Math.PI / 2 - 0.10, 0));
  rig.aimQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2 - 0.03, 0));
  g.position.copy(rig.slungP);
  g.quaternion.copy(rig.slungQ);

  rig.rifle = g;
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
  root.scale.setScalar(CHAR_SCALE);
  // GLTFLoader sanitizes node names, so "UpperArm.R" arrives as "UpperArmR".
  // Index bones by their stripped lowercase name so both forms resolve.
  const bones = {};
  model.traverse((o) => {
    if (o.isBone) bones[o.name.toLowerCase().replace(/[^a-z0-9]/g, '')] = o;
  });
  let armLens = null;
  if (bones.upperarmr && bones.lowerarmr && bones.fistr && bones.upperarml && bones.lowerarml && bones.fistl) {
    root.updateMatrixWorld(true);
    const wp = (b) => b.getWorldPosition(new THREE.Vector3());
    armLens = {
      r: [wp(bones.lowerarmr).distanceTo(wp(bones.upperarmr)), wp(bones.fistr).distanceTo(wp(bones.lowerarmr))],
      l: [wp(bones.lowerarml).distanceTo(wp(bones.upperarml)), wp(bones.fistl).distanceTo(wp(bones.lowerarml))],
    };
  }
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const nm of ['Idle', 'Walk', 'Death', 'SitDown']) {
    if (tpl.clips[nm]) actions[nm] = mixer.clipAction(tpl.clips[nm]);
  }
  const rig = { root, model, mixer, actions, animName: null, bones, armLens };
  if (opts && opts.armed) attachRifle(rig, height);
  return rig;
}

const _UP = new THREE.Vector3(0, 1, 0);
const GRIP_R = new THREE.Vector3(0.0, -0.11, 0.02);
const GRIP_L = new THREE.Vector3(0.32, -0.05, 0.0);
const _fs1 = new THREE.Vector3(), _fs2 = new THREE.Vector3(), _ft = new THREE.Vector3();
const _fdir = new THREE.Vector3(), _fbend = new THREE.Vector3(), _fe = new THREE.Vector3();
const _fq1 = new THREE.Quaternion(), _fq2 = new THREE.Quaternion();
const _gripR = new THREE.Vector3(), _gripL = new THREE.Vector3();
const _rootQ = new THREE.Quaternion(), _hintR = new THREE.Vector3(), _hintL = new THREE.Vector3();

function solveArm(upper, lower, targetWorld, l1, l2, hintWorld) {
  const S = upper.getWorldPosition(_fs1);
  const T = _ft.copy(targetWorld);
  const to = _fs2.copy(T).sub(S);
  let d = to.length();
  if (d < 1e-5) return;
  const maxReach = (l1 + l2) * 0.995;
  const minReach = Math.abs(l1 - l2) + 0.01;
  if (d > maxReach) { T.copy(S).addScaledVector(to.normalize(), maxReach); d = maxReach; }
  else if (d < minReach) { T.copy(S).addScaledVector(to.normalize(), minReach); d = minReach; }
  const dir = _fdir.copy(T).sub(S).normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const bend = _fbend.copy(hintWorld).projectOnPlane(dir);
  if (bend.lengthSq() < 1e-6) bend.set(0, -1, 0).projectOnPlane(dir);
  bend.normalize();
  const E = _fe.copy(S).addScaledVector(dir, a).addScaledVector(bend, h);
  upper.parent.getWorldQuaternion(_fq1);
  _fq2.setFromUnitVectors(_UP, _fs2.copy(E).sub(S).normalize());
  upper.quaternion.copy(_fq1.invert()).multiply(_fq2);
  upper.updateMatrixWorld(true);
  lower.parent.getWorldQuaternion(_fq1);
  _fq2.setFromUnitVectors(_UP, _fs2.copy(T).sub(E).normalize());
  lower.quaternion.copy(_fq1.invert()).multiply(_fq2);
  lower.updateMatrixWorld(true);
}

// Two-bone IK: both hands stay glued to the rifle's grip and fore-end in every clip.
export function poseArmedArms(rig) {
  const b = rig && rig.bones, lens = rig && rig.armLens;
  if (!b || !lens || !rig.rifle) return;
  const upperR = b.upperarmr, lowerR = b.lowerarmr;
  const upperL = b.upperarml, lowerL = b.lowerarml;
  if (!upperR || !lowerR || !upperL || !lowerL) return;
  rig.root.updateMatrixWorld(true);
  rig.rifle.updateWorldMatrix(true, false);
  const targetR = rig.rifle.localToWorld(_gripR.copy(GRIP_R));
  const targetL = rig.rifle.localToWorld(_gripL.copy(GRIP_L));
  rig.root.getWorldQuaternion(_rootQ);
  const hintR = _hintR.set(-0.85, -0.55, -0.05).applyQuaternion(_rootQ);
  const hintL = _hintL.set(0.85, -0.55, -0.05).applyQuaternion(_rootQ);
  solveArm(upperR, lowerR, targetR, lens.r[0], lens.r[1], hintR);
  solveArm(upperL, lowerL, targetL, lens.l[0], lens.l[1], hintL);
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
