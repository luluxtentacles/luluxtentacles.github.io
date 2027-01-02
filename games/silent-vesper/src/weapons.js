// V5 exterior weapon props: nine fictional GLBs in metres (Y up, +X muzzle
// forward) mounted on the character root with named Grip_R / Grip_L / Muzzle
// anchors. The armed-arm solver orients each hand around its grip and poses
// all finger chains; IK clamps when a body cannot reach the anchor.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class WeaponLibrary {
  constructor(root = new URL('../assets/v5/', import.meta.url)) {
    this.root = new URL(root, document.baseURI);
    this.loader = new GLTFLoader();
    this.cache = new Map();
    this.manifest = [];
  }
  async init() {
    const r = await fetch(new URL('assets/weapons/manifest.json', this.root));
    if (!r.ok) throw new Error('V5 weapon manifest not found');
    this.manifest = await r.json();
    return this;
  }
  async preload(id) {
    const spec = this.manifest.find((w) => w.id === id);
    if (!spec) throw new Error('Unknown V5 weapon ' + id);
    if (!this.cache.has(id)) {
      this.cache.set(id, this.loader.loadAsync(new URL(spec.file, this.root).href).catch((e) => {
        this.cache.delete(id);
        throw e;
      }));
    }
    return this.cache.get(id);
  }
  async create(id) {
    const spec = this.manifest.find((w) => w.id === id);
    if (!spec) throw new Error('Unknown V5 weapon ' + id);
    const g = await this.preload(id);
    const root = g.scene.clone(true);
    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return { spec, root };
  }
}

function findBone(map, name, alias) {
  if (!map) return null;
  if (map instanceof Map) return map.get(name) || (alias ? map.get(alias) : null) || null;
  return map[name] || (alias ? map[alias] : null) || null;
}

// Rotate a bone about a world-space axis, keeping its local quaternion in sync.
function rotateWorld(bone, axis, angle) {
  if (axis.lengthSq() < 1e-10) return;
  const world = bone.getWorldQuaternion(new THREE.Quaternion())
    .premultiply(new THREE.Quaternion().setFromAxisAngle(axis.clone().normalize(), angle));
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world));
  bone.updateMatrixWorld(true);
}

// Aim one bone segment (bone -> child origin) at a world point.
function aimBone(bone, child, target) {
  const origin = bone.getWorldPosition(new THREE.Vector3());
  const from = child.getWorldPosition(new THREE.Vector3()).sub(origin);
  const to = target.clone().sub(origin);
  if (from.lengthSq() < 1e-10 || to.lengthSq() < 1e-10) return;
  const delta = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
  const world = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(delta);
  const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  bone.quaternion.copy(parent.multiply(world));
  bone.updateMatrixWorld(true);
}

// Analytic two-link arm IK. Positions the hand bone (wrist) at target when in
// reach; the hand orientation is set separately by the grip solver.
export function solveArm(upper, lower, hand, target, pole) {
  if (!upper || !lower || !hand) return;
  const s = upper.getWorldPosition(new THREE.Vector3());
  const e = lower.getWorldPosition(new THREE.Vector3());
  const w = hand.getWorldPosition(new THREE.Vector3());
  const l1 = s.distanceTo(e);
  const l2 = e.distanceTo(w);
  if (l1 < 1e-5 || l2 < 1e-5) return;
  const delta = target.clone().sub(s);
  const len = delta.length();
  if (len < 1e-6) return;
  const dir = delta.normalize();
  const d = THREE.MathUtils.clamp(len, Math.abs(l1 - l2) + 0.0001, (l1 + l2) * 0.995);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const bend = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (bend.lengthSq() < 1e-5) bend.set(0, -1, 0).addScaledVector(dir, dir.y);
  bend.normalize();
  const elbow = s.clone().addScaledVector(dir, x).addScaledVector(bend, h);
  aimBone(upper, lower, elbow);
  aimBone(lower, hand, s.clone().addScaledVector(dir, d));
}

function dirFromYawPitch(yaw, pitch) {
  const cp = Math.cos(pitch);
  return new THREE.Vector3(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
}

// Weapon local +X is the bore, +Y is up; build the root-local orientation
// from a forward vector without roll.
function mountQuat(forward) {
  const d = forward.clone().normalize();
  const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0));
  if (side.lengthSq() < 1e-8) side.set(0, 0, -1); else side.normalize();
  const up = new THREE.Vector3().crossVectors(side, d).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(d, up, side),
  );
}

// Desired hand axes in WEAPON space: +X muzzle forward, +Y up, +Z to the
// shooter's right. N is the palm normal pointing from the palm into the grip.
const GRIP = {
  r: { F: [1.0, 0.24, -0.10], N: [-0.05, 0.10, -1.0] },
  l: { F: [1.0, 0.06, 0.05], N: [0.05, 1.0, 0.34] },
};

// MPFB hand frames from the rest skeleton: F = wrist toward the middle knuckle,
// N = palm normal (left = +cross(F, index-pinky), right = negated), B = F x N.
// gripLocal puts the centre of the gripped handle in the middle of the palm.
function readHandFrame(bones, side) {
  const get = (d, i = 1) => findBone(bones, d + '_0' + i + '_' + side, d + '0' + i + side);
  const index = get('index'), middle = get('middle'), pinky = get('pinky');
  if (!index || !middle || !pinky) return null;
  const F = middle.position.clone();
  const len = F.length();
  if (len < 1e-4) return null;
  F.multiplyScalar(1 / len);
  const A = index.position.clone().sub(pinky.position);
  A.addScaledVector(F, -A.dot(F));
  if (A.lengthSq() < 1e-8) return null;
  A.normalize();
  const N = new THREE.Vector3().crossVectors(F, A).normalize();
  if (side === 'r') N.negate();
  const B = new THREE.Vector3().crossVectors(F, N).normalize();
  const gripLocal = F.clone().multiplyScalar(len * 0.56).addScaledVector(N, 0.018 * (len / 0.11));
  return { F, N, B, gripLocal };
}

const FINGER_CURL = {
  index: [0.62, 0.86, 0.52],
  middle: [0.74, 1.02, 0.64],
  ring: [0.78, 1.06, 0.66],
  pinky: [0.82, 1.08, 0.68],
};

function curlFingers(bones, side, normalWorld, anchorWorld) {
  const get = (d, i = 1) => findBone(bones, d + '_0' + i + '_' + side, d + '0' + i + side);
  for (const digit of ['index', 'middle', 'ring', 'pinky']) {
    const angles = FINGER_CURL[digit];
    for (let i = 1; i <= 3; i++) {
      const b = get(digit, i);
      if (!b) continue;
      const nxt = get(digit, i + 1);
      const prev = i > 1 ? get(digit, i - 1) : null;
      const bp = b.getWorldPosition(new THREE.Vector3());
      let dir;
      if (nxt) dir = nxt.getWorldPosition(new THREE.Vector3()).sub(bp);
      else if (prev) dir = bp.clone().sub(prev.getWorldPosition(new THREE.Vector3()));
      else continue;
      if (dir.lengthSq() < 1e-10) continue;
      dir.normalize();
      const axis = new THREE.Vector3().crossVectors(dir, normalWorld);
      if (axis.lengthSq() < 1e-10) continue;
      rotateWorld(b, axis.normalize(), angles[i - 1]);
    }
  }
  // Thumb curls in toward the grip from the index side and opposes the fingers.
  const thumbBend = [0.36, 0.46, 0.40];
  for (let i = 1; i <= 3; i++) {
    const b = get('thumb', i);
    if (!b) continue;
    const bp = b.getWorldPosition(new THREE.Vector3());
    const nxt = get('thumb', i + 1);
    const prev = i > 1 ? get('thumb', i - 1) : null;
    let dir;
    if (nxt) dir = nxt.getWorldPosition(new THREE.Vector3()).sub(bp);
    else if (prev) dir = bp.clone().sub(prev.getWorldPosition(new THREE.Vector3()));
    else continue;
    if (dir.lengthSq() < 1e-10) continue;
    dir.normalize();
    const toGrip = anchorWorld.clone().sub(bp);
    const len = toGrip.length();
    if (len < 0.01) continue;
    // Stop at the grip surface (2 cm radius) rather than aiming at its axis.
    const targetDir = toGrip.clone().multiplyScalar(Math.max(0, (len - 0.02) / len)).normalize();
    const axis = new THREE.Vector3().crossVectors(dir, targetDir);
    if (axis.lengthSq() < 1e-10) continue;
    const ang = Math.acos(THREE.MathUtils.clamp(dir.dot(targetDir), -1, 1));
    rotateWorld(b, axis.normalize(), ang * thumbBend[i - 1]);
  }
}

export class WeaponRig {
  constructor(character, { mountRoot = character.root, height = null } = {}) {
    this.character = character;
    this.root = mountRoot;
    this.bones = character.bones;
    let h = height;
    if (h == null) {
      let top = -Infinity;
      const v = new THREE.Vector3();
      character.root.updateMatrixWorld(true);
      character.root.traverse((o) => {
        if (!o.isSkinnedMesh || !o.name.startsWith('SkinBody')) return;
        const pos = o.geometry.attributes.position;
        if (!pos) return;
        for (let i = 0; i < pos.count; i++) {
          o.getVertexPosition(i, v);
          v.applyMatrix4(o.matrixWorld);
          if (v.y > top) top = v.y;
        }
      });
      h = Number.isFinite(top) ? top : 1.7;
    }
    this.height = h;
    this.mount = new THREE.Group();
    this.mount.name = 'WeaponMount';
    this.root.add(this.mount);
    this.aim = 0;
    this.current = null;
    this.targetAim = 0;
    this.frames = { l: readHandFrame(this.bones, 'l'), r: readHandFrame(this.bones, 'r') };
    this.fingerBase = [];
    const list = this.bones instanceof Map ? [...this.bones.values()] : Object.values(this.bones);
    for (const b of new Set(list)) {
      if (/^(index|middle|ring|pinky|thumb)/i.test(b.name || '')) this.fingerBase.push([b, b.quaternion.clone()]);
    }
    this.headBone = findBone(this.bones, 'head', 'head');
    this.shoulderR = findBone(this.bones, 'upperarm_r', 'upperarmr');
    this.posture = [];
    for (const [name, alias] of [
      ['spine_02', 'spine02'], ['spine_03', 'spine03'],
      ['neck_01', 'neck01'], ['head', 'head'],
      ['clavicle_l', 'claviclel'], ['clavicle_r', 'clavicler'],
    ]) {
      const bone = findBone(this.bones, name, alias);
      if (bone && !this.posture.some((p) => p.bone === bone)) {
        this.posture.push({ bone, base: bone.quaternion.clone(), last: null });
      }
    }
    this.aimLocal = new THREE.Vector3();
    this.stockX = -0.3;
  }
  equip(weapon) {
    this.mount.clear();
    this.current = weapon;
    this.mount.add(weapon.root);
    const spec = weapon.spec;
    this.gripR = weapon.root.getObjectByName(spec.primaryGrip);
    this.gripL = spec.supportGrip ? weapon.root.getObjectByName(spec.supportGrip) : null;
    this.muzzle = weapon.root.getObjectByName(spec.muzzle);
    this.aimRef = spec.aimReference ? weapon.root.getObjectByName(spec.aimReference) : null;
    if (!this.gripR || !this.muzzle) throw new Error('V5 weapon is missing an attachment marker');
    this.mount.scale.setScalar(this.height / 1.75);
    this.root.updateMatrixWorld(true);
    this.aimLocal.set(-0.09, 0.158, 0);
    if (this.aimRef) {
      this.aimRef.getWorldPosition(this.aimLocal);
      weapon.root.worldToLocal(this.aimLocal);
    }
    // Local mesh extent along the bore: the stock butt is the rear-most point
    // and is what has to rest against the shoulder when aiming.
    const box = new THREE.Box3();
    const inv = new THREE.Matrix4().copy(weapon.root.matrixWorld).invert();
    weapon.root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox;
      for (let i = 0; i < 8; i++) {
        const p = new THREE.Vector3(
          i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z,
        ).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
        box.expandByPoint(p);
      }
    });
    this.stockX = box.isEmpty() ? -0.3 : Math.min(0, box.min.x);
    this.update(0);
  }
  setAim(value) {
    this.targetAim = THREE.MathUtils.clamp(Number(value) || 0, 0, 1);
  }
  update(dt = 1 / 60, recoil = 0) {
    if (!this.current || !this.mount.visible) return;
    for (const [b, rotation] of this.fingerBase) b.quaternion.copy(rotation);
    this.aim = THREE.MathUtils.lerp(this.aim, this.targetAim, 1 - Math.exp(-12 * Math.max(0, dt)));
    const h = this.height;
    const s = h / 1.75;
    const a = this.aim;
    const pistol = this.current.spec.hands === 1;

    // Restore animated bone bases before re-applying the aim posture. The
    // stored base only advances when something other than this solver (the
    // AnimationMixer) wrote the bone, so repeated update() calls are safe.
    for (const p of this.posture) {
      if (!p.last || !p.last.equals(p.bone.quaternion)) p.base.copy(p.bone.quaternion);
      p.bone.quaternion.copy(p.base);
    }
    this.root.updateMatrixWorld(true);
    const rootQ = this.root.getWorldQuaternion(new THREE.Quaternion());
    const upAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(rootQ).normalize();
    const blade = pistol ? 0 : a;
    const twist = [
      ['spine_02', -0.13 * blade],
      ['spine_03', -0.17 * blade],
      ['clavicle_l', -0.10 * blade],
      ['clavicle_r', -0.10 * blade],
      ['neck_01', 0.15 * blade],
      ['head', 0.15 * blade],
    ];
    for (const [name, angle] of twist) {
      if (Math.abs(angle) < 1e-6) continue;
      const b = findBone(this.bones, name, name.replace(/_/g, ''));
      if (b) rotateWorld(b, upAxis, angle);
    }
    for (const p of this.posture) p.last = p.bone.quaternion.clone();
    this.root.updateMatrixWorld(true);

    // Measure the posed actor in root space to place the weapon against the
    // actual shoulder and eye line instead of a guessed chest height.
    const root = this.root;
    const headW = this.headBone ? this.headBone.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, h * 0.91, 0.04);
    const shW = this.shoulderR ? this.shoulderR.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(-h * 0.105, h * 0.80, 0.02);
    const headL = root.worldToLocal(headW);
    const shR = root.worldToLocal(shW);
    const eye = new THREE.Vector3(headL.x - 0.03 * s, headL.y + 0.06 * s, headL.z + 0.045 * s);
    const aimL = this.aimLocal;
    const stockX = this.stockX;
    let p0, d0, p1, d1;
    if (pistol) {
      // Carry at the right hip; aimed, the pistol arm is nearly straight at
      // eye line with the sight centred on the firing eye.
      p0 = new THREE.Vector3(shR.x + 0.04 * s, shR.y - 0.34 * s, shR.z + 0.07 * s);
      d0 = dirFromYawPitch(0.04, -0.95);
      p1 = new THREE.Vector3(
        this.guard ? -.46*s : eye.x,
        eye.y - aimL.y * s - 0.012 * s,
        shR.z + 0.43 * s,
      );
      d1 = new THREE.Vector3(0, 0, 1);
    } else {
      // Low ready: rifle across the body, muzzle down-left, stock clear of
      // the torso near the right shoulder. Aimed: stock butt in the shoulder
      // pocket, bore to the eye line, support hand still on the fore-end.
      p0 = new THREE.Vector3(shR.x + 0.05 * s, shR.y - 0.195 * s, shR.z + 0.155 * s);
      d0 = dirFromYawPitch(0.698, -0.611);
      const targetStockX = shR.x + 0.085 * s;
      const targetStockZ = shR.z + 0.045 * s;
      const yaw = 0.05;
      const sinYaw = Math.sin(yaw);
      const cosYaw = Math.cos(yaw);
      p1 = new THREE.Vector3(
        targetStockX - stockX * s * sinYaw,
        eye.y - aimL.y * s - 0.012 * s,
        targetStockZ - stockX * s * cosYaw,
      );
      d1 = new THREE.Vector3(sinYaw, 0, cosYaw);
    }
    if (this.aimTarget && a>0.01) {
      const targetL=root.worldToLocal(this.aimTarget.clone());
      const bore=targetL.sub(p1);
      if(bore.lengthSq()>0.01)d1.copy(bore.normalize());
    }
    const pos = p0.lerp(p1, a);
    const dir = d0.lerp(d1, a).normalize();
    pos.addScaledVector(dir, -Math.max(0, recoil) * 0.035 * s);
    this.mount.position.copy(pos);
    this.mount.quaternion.copy(mountQuat(dir));
    this.root.updateMatrixWorld(true);
    // Keep the primary hand within its reach envelope, including the actual
    // scale of shorter/taller bodies. Reposition the mount instead of leaving
    // the weapon floating away from the gripping hand.
    const ur=findBone(this.bones,'upperarm_r','upperarmr'), lr=findBone(this.bones,'lowerarm_r','lowerarmr'), hr=findBone(this.bones,'hand_r','fistr');
    if(ur && lr && hr && this.gripR) {
      const shoulder=ur.getWorldPosition(new THREE.Vector3()), elbow=lr.getWorldPosition(new THREE.Vector3()), wrist=hr.getWorldPosition(new THREE.Vector3());
      const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist);
      const anchor=this.gripR.getWorldPosition(new THREE.Vector3());
      const offset=anchor.clone().sub(shoulder), d=offset.length();
      if(d>reach*.91 && d>0.0001) {
        const corrected=anchor.addScaledVector(offset,-(d-reach*.91)/d);
        const shift=root.worldToLocal(corrected).sub(root.worldToLocal(this.gripR.getWorldPosition(new THREE.Vector3())));
        this.mount.position.add(shift);
        this.root.updateMatrixWorld(true);
      }
    }
    const weaponQ = this.current.root.getWorldQuaternion(new THREE.Quaternion());
    const apply = (s, anchor) => {
      if (!anchor) return;
      const upper = findBone(this.bones, 'upperarm_' + s, 'upperarm' + s);
      const lower = findBone(this.bones, 'lowerarm_' + s, 'lowerarm' + s);
      const hand = findBone(this.bones, 'hand_' + s, 'fist' + s) || findBone(this.bones, 'hand' + s);
      if (!upper || !lower || !hand) return;
      const pole = new THREE.Vector3(s === 'r' ? -0.85 : 0.85, -0.5, -0.13).applyQuaternion(rootQ);
      const anchorW = anchor.getWorldPosition(new THREE.Vector3());
      const frame = this.frames[s];
      if (!frame) {
        solveArm(upper, lower, hand, anchorW, pole);
        return;
      }
      const def = GRIP[s];
      const fw = new THREE.Vector3().fromArray(def.F).applyQuaternion(weaponQ).normalize();
      const nw = new THREE.Vector3().fromArray(def.N).applyQuaternion(weaponQ);
      nw.addScaledVector(fw, -nw.dot(fw));
      if (nw.lengthSq() < 1e-8) return;
      nw.normalize();
      const bw = new THREE.Vector3().crossVectors(fw, nw).normalize();
      const rot = new THREE.Matrix4().makeBasis(fw, nw, bw)
        .multiply(new THREE.Matrix4().makeBasis(frame.F, frame.N, frame.B).transpose());
      const handQ = new THREE.Quaternion().setFromRotationMatrix(rot);
      const gripW = frame.gripLocal.clone().multiply(hand.getWorldScale(new THREE.Vector3())).applyQuaternion(handQ);
      if (s === 'l') {
        // The V5 arm can be a little short of the fore-end marker when the
        // stock is actually shouldered. Slide the support hand back along
        // the handguard toward the receiver just enough to keep contact
        // instead of letting IK clamp and leave the hand floating.
        const sPos = upper.getWorldPosition(new THREE.Vector3());
        const ePos = lower.getWorldPosition(new THREE.Vector3());
        const wPos = hand.getWorldPosition(new THREE.Vector3());
        const maxReach = (sPos.distanceTo(ePos) + ePos.distanceTo(wPos)) * 0.985;
        const fwdW = new THREE.Vector3(1, 0, 0).applyQuaternion(weaponQ);
        let slide = 0;
        for (let i = 0; i < 3; i++) {
          const dv = anchorW.clone().addScaledVector(fwdW, -slide).sub(gripW).sub(sPos);
          const dist = dv.length();
          if (dist <= maxReach) break;
          const toward = dv.normalize().dot(fwdW);
          if (toward < 0.15) break;
          slide = Math.min(0.19 * h / 1.75, slide + (dist - maxReach) / toward);
        }
        if (slide > 0) anchorW.addScaledVector(fwdW, -slide);
      }
      solveArm(upper, lower, hand, anchorW.clone().sub(gripW), pole);
      // Set the wrist orientation after IK: the hand origin does not move.
      hand.parent.updateMatrixWorld(true);
      const pq = hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      hand.quaternion.copy(pq.multiply(handQ)).normalize();
      hand.updateMatrixWorld(true);
      curlFingers(this.bones, s, nw, anchorW);
    };
    apply('r', this.gripR);
    if (!pistol) apply('l', this.gripL);
    this.root.updateMatrixWorld(true);
  }
  muzzleWorld(target = new THREE.Vector3()) {
    return this.muzzle ? this.muzzle.getWorldPosition(target) : null;
  }
  detach() {
    this.mount.removeFromParent();
    this.current = null;
    this.gripR = this.gripL = this.muzzle = null;
  }
}

// The same two-link IK used by the weapon rig now grips a world-space rope.
// Both palms stay on the rope even when the body sways or the knees bend.
export function poseRappelGrip(rig, rope, height, progress, landing=0){
  if(!rig?.bones)return;
  const b=rig.bones, root=rig.root;
  root.updateMatrixWorld(true);
  const rootQ=root.getWorldQuaternion(new THREE.Quaternion());
  const sideAxis=new THREE.Vector3(1,0,0).applyQuaternion(rootQ);
  const forward=new THREE.Vector3(0,0,1).applyQuaternion(rootQ);
  const bend=(1-landing)*(.70+.08*Math.sin(progress*Math.PI*6));
  for(const s of ['l','r']){
    const shift=s==='r'?.06:-.06;
    if(b['thigh_'+s])rotateWorld(b['thigh_'+s],sideAxis,-bend+shift*(1-landing));
    if(b['calf_'+s])rotateWorld(b['calf_'+s],sideAxis,bend*1.55);
    if(b['foot_'+s])rotateWorld(b['foot_'+s],sideAxis,-bend*.55);
    const upper=b['upperarm_'+s],lower=b['lowerarm_'+s],hand=b['hand_'+s];
    if(!upper||!lower||!hand)continue;
    const frame=rig.weaponRig?.frames?.[s]||readHandFrame(b,s);
    // The top hand guides the rope, lower hand brakes at chest level.
    const anchor=new THREE.Vector3(rope.x,root.position.y+height*(s==='r'?.91:.70),rope.z);
    anchor.y-=landing*height*.15;
    const pole=sideAxis.clone().multiplyScalar(s==='r'?-1:1).addScaledVector(forward,-.3);
    if(!frame){solveArm(upper,lower,hand,anchor,pole);continue;}
    const fw=new THREE.Vector3(0,s==='r'?.10:-.15,0).addScaledVector(forward,1).normalize();
    const nw=sideAxis.clone().multiplyScalar(s==='r'?1:-1);nw.addScaledVector(fw,-nw.dot(fw)).normalize();
    const bw=new THREE.Vector3().crossVectors(fw,nw).normalize();
    const rot=new THREE.Matrix4().makeBasis(fw,nw,bw).multiply(new THREE.Matrix4().makeBasis(frame.F,frame.N,frame.B).transpose());
    const handQ=new THREE.Quaternion().setFromRotationMatrix(rot);
    const grip=frame.gripLocal.clone().multiply(hand.getWorldScale(new THREE.Vector3())).applyQuaternion(handQ);
    solveArm(upper,lower,hand,anchor.clone().sub(grip),pole);
    hand.quaternion.copy(hand.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(handQ)).normalize();
    hand.updateMatrixWorld(true);
    curlFingers(b,s,nw,anchor);
  }
  if(rig.rifle){
    // Muzzle-up sling on the back, leaving both hands free for descent.
    rig.rifle.position.set(0,height*.56,-height*.16);
    rig.rifle.rotation.set(0,0,Math.PI*.47);
  }
  root.updateMatrixWorld(true);
}

// Hold the captive's shoulder with the free hand while the sidearm remains
// in the right hand. The captive raises both hands to shoulder level.
export function poseHostageGrip(holder,hostage){
 if(!holder?.bones||!hostage?.bones)return;
 const h=hostage.bones,b=holder.bones;
 hostage.root.updateMatrixWorld(true);holder.root.updateMatrixWorld(true);
 const anchor=h.neck_01?.getWorldPosition(new THREE.Vector3());if(!anchor)return;
 // Build the lateral axis from the actual shoulders. Rig handedness and
 // captive yaw can differ from the guard's, especially in the kneeling pose.
 const left=h.upperarm_l?.getWorldPosition(new THREE.Vector3()),right=h.upperarm_r?.getWorldPosition(new THREE.Vector3());
 if(!left||!right)return;
 const side=right.clone().sub(left).normalize();
 const forward=new THREE.Vector3(0,0,1).applyQuaternion(hostage.root.getWorldQuaternion(new THREE.Quaternion()));
 const shoulder=b.upperarm_l?.getWorldPosition(new THREE.Vector3());
 if(shoulder){
   const near=shoulder.distanceTo(left)<shoulder.distanceTo(right)?left:right;
   const grip=near.clone().lerp(anchor,.26).addScaledVector(forward,-.055);
   solveArm(b.upperarm_l,b.lowerarm_l,b.hand_l,grip,new THREE.Vector3(0,-1,0).addScaledVector(side,near===left?-.45:.45));
 }
 for(const s of ['l','r']){
   const upper=h['upperarm_'+s],lower=h['lowerarm_'+s],hand=h['hand_'+s];if(!upper||!lower||!hand)continue;
   const origin=s==='l'?left:right,out=side.clone().multiplyScalar(s==='l'?-1:1);
   const elbow=lower.getWorldPosition(new THREE.Vector3());
   const reach=origin.distanceTo(elbow)+elbow.distanceTo(hand.getWorldPosition(new THREE.Vector3()));
   const target=origin.clone().addScaledVector(out,.29*reach).addScaledVector(forward,.43*reach);
   target.y+=.26*reach;
   solveArm(upper,lower,hand,target,new THREE.Vector3(0,-1,0).addScaledVector(out,.55));
 }
 holder.root.updateMatrixWorld(true);hostage.root.updateMatrixWorld(true);
}
