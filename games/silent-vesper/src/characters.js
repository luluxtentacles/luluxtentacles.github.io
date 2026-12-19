// V5 modular cast service: preloads the fitted character/weapon templates in
// loadModels(), then spawns clones synchronously from createPersonRig().
import * as THREE from 'three';
import { buildGaitClips } from './gait.js?v=sv79';
import { CIVILIAN_LOOKS } from './appearance.js?v=sv79';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { CAST, ENEMY_CASTS, SUBBOSS_CAST, SUBBOSS_CAST_FEMALE, SNIPER_CAST, SNIPER_CAST_FEMALE, BOSS_CASTS, HOSTAGE_CASTS, CHAR_SCALE, clamp } from './config.js?v=sv79';
import { WardrobeLibrary } from './wardrobe.js?v=sv79';
import { createPumpWeapon } from './weapon-art.js?v=sv79';
import { WeaponLibrary, WeaponRig } from './weapons.js?v=sv79';

// Explicit per-cast looks (manifest IDs only). A cast may override any field
// with cast.wardrobe = { body, outfit, hair, weapon, tone, hairTint, clothingTint }.
const LOOKS = {
  ...CIVILIAN_LOOKS,
  // raiders
  e1: { body: 'm_urban', outfit: 'infantry', hair: 'short03', weapon: 'rifle_carbine' },
  e2: { body: 'm_urban', outfit: 'infantry', hair: 'short01', weapon: 'rifle_field' },
  e3: { body: 'm_veteran', outfit: 'infantry', hair: 'short04', weapon: 'rifle_carbine' },
  e4: { body: 'm_veteran', outfit: 'infantry', hair: 'short03', weapon: 'rifle_field' },
  e5: { body: 'm_urban', outfit: 'infantry', hair: 'short02', weapon: 'rifle_field' },
  e6: { body: 'm_heavy', outfit: 'infantry', hair: 'short04', weapon: 'rifle_field' },
  e7: { body: 'm_heavy', outfit: 'infantry', hair: 'short02', weapon: 'rifle_carbine' },
  e8: { body: 'f_athletic', outfit: 'infantry', hair: 'long01', weapon: 'rifle_field' },
  e9: { body: 'f_professional', outfit: 'infantry', hair: 'braid01', weapon: 'rifle_carbine' },
  e10: { body: 'f_urban', outfit: 'infantry', hair: 'bob02', weapon: 'rifle_carbine' },
  e11: { body: 'f_athletic', outfit: 'infantry', hair: 'ponytail01', weapon: 'rifle_field' },
  e12: { body: 'f_professional', outfit: 'infantry', hair: 'short02', weapon: 'rifle_carbine' },
  e13: { body: 'f_urban', outfit: 'infantry', hair: 'bob01', weapon: 'rifle_field' },
  e14: { body: 'f_athletic', outfit: 'infantry', hair: 'braid01', weapon: 'rifle_carbine' },
  'sub-f': { body: 'f_professional', outfit: 'assassin', hair: 'bob02', weapon: 'pistol_tactical' },
  'sniper-f': { body: 'f_athletic', outfit: 'sniper', hair: 'ponytail01', weapon: 'sniper_marksman' },
  sub: { body: 'm_veteran', outfit: 'assassin', hair: 'short04', weapon: 'pistol_tactical' },
  sniper: { body: 'm_veteran', outfit: 'sniper', hair: 'jujube_newsboy_cap', weapon: 'sniper_marksman' },
  // armoured bosses
  broker: { body: 'm_heavy', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  warden: { body: 'm_heavy', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  monica: { body: 'f_professional', outfit: 'heavy', hair: 'bob01', weapon: 'rifle_tactical' },
  mako: { body: 'm_heavy', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  baron: { body: 'm_heavy', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  pilot: { body: 'm_heavy', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  lotus: { body: 'f_athletic', outfit: 'heavy', hair: 'long01', weapon: 'rifle_tactical' },
  conductor: { body: 'm_veteran', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  curator: { body: 'm_heavy', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  matron: { body: 'f_professional', outfit: 'heavy', hair: 'braid01', weapon: 'rifle_tactical' },
  magician: { body: 'm_veteran', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  inspector: { body: 'm_heavy', outfit: 'heavy', hair: 'mrgreaterthan_m1_helmet', weapon: 'rifle_tactical' },
  // hostages
  hostage: { body: 'f_professional', outfit: 'blouse', hair: 'bob01' },
  hostage2: { body: 'f_urban', outfit: 'street', hair: 'ponytail01' },
  hostage3: { body: 'f_athletic', outfit: 'blouse', hair: 'bob02' },
};

const ROLES = [
  ...CAST.map((cast) => ({ cast, role: 'civilian' })),
  ...ENEMY_CASTS.map((cast) => ({ cast, role: 'enemy' })),
  { cast: SUBBOSS_CAST, role: 'subboss' },
  { cast: SUBBOSS_CAST_FEMALE, role: 'subboss' },
  { cast: SNIPER_CAST, role: 'sniper' },
  { cast: SNIPER_CAST_FEMALE, role: 'sniper' },
  ...BOSS_CASTS.map((cast) => ({ cast, role: 'boss' })),
  ...HOSTAGE_CASTS.map((cast) => ({ cast, role: 'hostage' })),
];
const COLORED_ROLES = new Set(['civilian', 'hostage', 'contract']);
const ARMED_ROLES = new Set(['enemy', 'boss', 'subboss', 'sniper']);
const UNIFORM_FALLBACK = {
  enemy: 'infantry', boss: 'heavy', subboss: 'assassin', sniper: 'sniper',
};

function hexLum(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return 0.6;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function toneFromSkin(hex) {
  return clamp((0.82 - hexLum(hex)) / 0.55, 0, 1);
}
function lookFor(cast, role) {
  const w = cast.wardrobe || {};
  const female = /Female/i.test(cast.model || '');
  const base = LOOKS[cast.id] || {
    body: female ? 'f_urban' : 'm_urban',
    outfit: UNIFORM_FALLBACK[role] || 'street',
    hair: female ? 'ponytail01' : 'short02',
    weapon: ARMED_ROLES.has(role) ? 'rifle_carbine' : null,
  };
  return {
    body: w.body || base.body,
    outfit: w.outfit || base.outfit,
    hair: w.hair || base.hair,
    hairShape: w.hairShape || base.hairShape,
    face: w.face || cast.id,
    weapon: w.weapon !== undefined ? w.weapon : (base.weapon || null),
    tone: w.tone !== undefined ? clamp(Number(w.tone) || 0, 0, 1) : toneFromSkin(cast.skin),
    hairTint: w.hairTint || cast.hairHex || '#ffffff',
    clothingTint: w.clothingTint || (COLORED_ROLES.has(role) ? (cast.jacketHex || '#ffffff') : '#ffffff'),
  };
}

const templates = new Map();
const weaponTemplates = new Map();
let loaded = false;
let loadPromise = null;

function buildCompatClip(name, data) {
  const tracks = [];
  for (const [bone, tr] of Object.entries(data.tracks || {})) {
    if (Array.isArray(tr.rot) && tr.rot.length) {
      const times = new Float32Array(tr.rot.length);
      const values = new Float32Array(tr.rot.length * 4);
      for (let i = 0; i < tr.rot.length; i++) {
        const r = tr.rot[i];
        times[i] = r[0];
        values[i * 4] = r[1]; values[i * 4 + 1] = r[2]; values[i * 4 + 2] = r[3]; values[i * 4 + 3] = r[4];
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(bone + '.quaternion', times, values));
    } else if (Array.isArray(tr.q)) {
      const v = tr.q;
      const times = new Float32Array([0, data.duration]);
      const values = new Float32Array([v[0], v[1], v[2], v[3], v[0], v[1], v[2], v[3]]);
      tracks.push(new THREE.QuaternionKeyframeTrack(bone + '.quaternion', times, values));
    }
    if (Array.isArray(tr.pos) && tr.pos.length) {
      const times = new Float32Array(tr.pos.length);
      const values = new Float32Array(tr.pos.length * 3);
      for (let i = 0; i < tr.pos.length; i++) {
        const r = tr.pos[i];
        times[i] = r[0];
        values[i * 3] = r[1]; values[i * 3 + 1] = r[2]; values[i * 3 + 2] = r[3];
      }
      tracks.push(new THREE.VectorKeyframeTrack(bone + '.position', times, values));
    }
  }
  return new THREE.AnimationClip(name, data.duration, tracks);
}

export function loadModels(onProgress = () => {}) {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const compatUrl = new URL('../assets/v5/compat-clips.json', import.meta.url);
    const [wardrobe, weaponLib, compat] = await Promise.all([
      new WardrobeLibrary().init(),
      new WeaponLibrary().init(),
      fetch(compatUrl).then((r) => {
        if (!r.ok) throw new Error('Missing V5 compat clips');
        return r.json();
      }),
    ]);
    const entries = new Map();
    for (const e of ROLES) if (!entries.has(e.cast.id)) entries.set(e.cast.id, e);
    const looks = new Map();
    const weaponIds = new Set(weaponLib.manifest.map(w=>w.id));
    weaponTemplates.set('shotgun_pump',createPumpWeapon());
    for (const { cast, role } of entries.values()) {
      const look = lookFor(cast, role);
      looks.set(cast.id, look);
      if (ARMED_ROLES.has(role) && look.weapon) weaponIds.add(look.weapon);
    }
    const compatBodies = compat.bodies || {};
    const gaitByBody = new Map();
    const total = weaponIds.size + entries.size;
    let done = 0;
    const tasks = [
      ...Array.from(weaponIds, (id) => async () => {
        weaponTemplates.set(id, await weaponLib.create(id));
      }),
      ...Array.from(entries.values(), ({ cast, role }) => async () => {
        const look = looks.get(cast.id);
        const person = await wardrobe.create(look.body, { outfit: look.outfit, hair: look.hair, tone: look.tone });
        person.setColors({ hair: look.hairTint, clothing: look.clothingTint });
        person.styleFace(look.face, look.hairShape);
        let top = 0;
        person.root.traverse((o) => {
          if (o.isSkinnedMesh && o.name.startsWith('SkinBody')) {
            o.geometry.computeBoundingBox();
            top = Math.max(top, o.geometry.boundingBox.max.y);
          }
        });
        const height = top > 0.5 ? top : 1.7;
        const clips = {};
        for (const clip of person.clips || []) clips[clip.name] = clip;
        const extra = compatBodies[look.body] && compatBodies[look.body].clips;
        if (extra) {
          for (const name of ['Idle', 'Death', 'SitDown']) {
            if (extra[name]) clips[name] = buildCompatClip(name, extra[name]);
          }
        }
        // All templates on one body share the same native stride clips.
        if (!gaitByBody.has(look.body)) {
          const baked = clips.Idle && buildGaitClips(person.root, clips.Idle);
          gaitByBody.set(look.body, baked || {clips:{},speeds:measureGait(person.root, clips)});
        }
        const gait = gaitByBody.get(look.body);
        Object.assign(clips,gait.clips);
        templates.set(cast.id, { person, look, height, clips, gait:gait.speeds, crouch:gait.crouch });
      }),
    ];
    onProgress(done, total);
    // Limit concurrent GLB decoding and canvas work to keep the UI responsive
    // (particularly on mobile) rather than launching the entire cast at once.
    let next = 0;
    const worker = async () => {
      while (next < tasks.length) {
        const task = tasks[next++];
        await task();
        onProgress(++done, total);
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, tasks.length) }, worker));
    loaded = true;
    return true;
  })().catch((e) => {
    loadPromise = null;
    throw e;
  });
  return loadPromise;
}

export function createPersonRig(cast, height, opts = {}) {
  if (!loaded || !cast) return null;
  const tpl = templates.get(cast.id);
  if (!tpl) return null;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const model = cloneSkeleton(tpl.person.root);
  model.scale.setScalar(height / tpl.height);
  model.traverse((o) => {
    if (o.isMesh || o.isSkinnedMesh) {
      o.castShadow = true;
      o.frustumCulled = false;
    }
  });
  root.add(model);
  root.scale.setScalar(opts.charScale ?? CHAR_SCALE);
  // Canonical V5 joint names plus the legacy stripped-lowercase aliases the
  // Quaternius rigs exposed (hand_r / hand_l also answer to fistr / fistl).
  const bones = {};
  model.traverse((o) => {
    if (!o.isBone) return;
    const raw = o.name;
    bones[raw] = o;
    bones[raw.toLowerCase()] = o;
    bones[raw.toLowerCase().replace(/[^a-z0-9]/g, '')] = o;
  });
  if (bones.hand_r) bones.fistr = bones.hand_r;
  if (bones.hand_l) bones.fistl = bones.hand_l;
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const nm of ['Idle', 'IdleLook', 'IdleTalk', 'IdleCheck', 'Walk', 'Run', 'StrafeL', 'StrafeR', 'Alert', 'Death', 'SitDown']) {
    if (tpl.clips[nm]) actions[nm] = mixer.clipAction(tpl.clips[nm]);
  }
  const rig = { root, model, bones, mixer, actions, gait: tpl.gait, crouch:tpl.crouch, modelScale: height / tpl.height * (opts.charScale ?? CHAR_SCALE), animName: null, weaponRig: null, rifle: null };
  if (opts.armed) {
    const ow = cast.wardrobe && cast.wardrobe.weapon;
    const wid = opts.weapon || (ow !== undefined ? ow : (tpl.look.weapon || 'rifle_carbine'));
    const src = wid ? weaponTemplates.get(wid) : null;
    if (src) {
      const weaponRig = new WeaponRig(rig, { mountRoot: root, height });
      weaponRig.equip({ spec: src.spec, root: src.root.clone(true) });
      rig.weaponRig = weaponRig;
      rig.rifle = weaponRig.mount;
    }
  }
  return rig;
}

export function poseArmedArms(rig, dt = 1 / 60, aiming = 0, kick = 0, target = null) {
  if (!rig || !rig.weaponRig) return;
  if (!rig.rifle || !rig.rifle.visible) return;
  rig.weaponRig.setAim(typeof aiming === 'number' ? aiming : (aiming ? 1 : 0));
  rig.weaponRig.aimTarget = target;
  rig.weaponRig.update(dt, kick || 0);
}

export function setAnim(rig, name, opts) {
  if (!rig) return;
  if (!rig.actions[name] && name === 'Run') name = 'Walk';
  if (!rig.actions[name]) return;
  if (rig.animName === name) {
    if (opts && Number.isFinite(opts.rate)) rig.actions[name].timeScale = opts.rate;
    return;
  }
  const prev = rig.animName ? rig.actions[rig.animName] : null;
  if (prev) {
    if (prev.paused) { prev.stop(); prev.paused = false; }
    else prev.fadeOut(0.16);
  }
  const next = rig.actions[name];
  const stridePhase = prev && ['Walk','Run','StrafeL','StrafeR'].includes(rig.animName) && ['Walk','Run','StrafeL','StrafeR'].includes(name)
    ? (prev.time / prev.getClip().duration) % 1 : null;
  next.reset();
  if (stridePhase != null) next.time = stridePhase * next.getClip().duration;
  else if (name.startsWith('Idle') && Number.isFinite(rig.idlePhase)) next.time=rig.idlePhase*next.getClip().duration;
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
    next.timeScale = opts && Number.isFinite(opts.rate) ? opts.rate : 1;
    next.fadeIn(0.16).play();
  }
  rig.animName = name;
}

// Sample one native stride at load time. The lowest foot is assumed to be
// planted; its backward travel gives a model-space ground speed.
function measureGait(root, clips) {
  const copy = cloneSkeleton(root), mixer = new THREE.AnimationMixer(copy);
  const feet = ['ball_l', 'ball_r'].map(n => copy.getObjectByName(n));
  const speeds = { Walk: 1.25, Run: 3.6 };
  if (!feet.every(Boolean)) return speeds;
  for (const name of ['Walk', 'Run']) {
    const clip = clips[name]; if (!clip || clip.duration <= 0) continue;
    const a = mixer.clipAction(clip); a.reset().play();
    let prev = null, travel = 0;
    for (let i = 0; i <= 48; i++) {
      mixer.setTime(i * clip.duration / 48);
      copy.updateMatrixWorld(true);
      const pos = feet.map(f => f.getWorldPosition(new THREE.Vector3()));
      if (prev) {
        const k = (pos[0].y + prev[0].y < pos[1].y + prev[1].y) ? 0 : 1;
        travel += Math.max(0, prev[k].z - pos[k].z);
      }
      prev = pos;
    }
    a.stop();
    const measured = travel / clip.duration;
    if (measured > 0.2 && measured < 8) speeds[name] = measured;
  }
  mixer.uncacheRoot(copy);
  return speeds;
}
export function updateLocomotion(rig, speed, dt, moving, strafe = null) {
  if (!rig) return;
  if (moving) {
    const name = strafe && rig.actions[strafe]
      ? strafe
      : (speed >= (rig.animName === 'Run' ? 1.9 : 2.15) && rig.actions.Run ? 'Run' : 'Walk');
    const nominal = (rig.gait[name] || 1.25) * rig.modelScale;
    setAnim(rig, name, { rate: clamp(speed / nominal, 0.12, 2.65) });
  }
  rig.mixer.update(dt);
}
