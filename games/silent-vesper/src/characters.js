import {fitRocketbox,trimSkin} from './rocketbox.js?v=ion1';
import {options,styled} from './style-options.js';
import {detail,portraits,portraitTone,uniform,helmet} from './urban-cast.js?v=natural1';
// V5 modular cast service: preloads the fitted character/weapon templates in
// loadModels(), then spawns clones synchronously from createPersonRig().
import * as THREE from 'three';
import { buildGaitClips } from './gait.js?v=stride1';
import { ROLES, ARMED_ROLES, lookFor, fittedLook } from './cast-looks.js?v=sv107';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';
import { CHAR_SCALE, clamp } from './config.js?v=sv176';
import {applyCivilianTextile} from './clothing-textures.js?v=sv107';
import { WardrobeLibrary } from './wardrobe.js?v=face3';
import { createPumpWeapon, createRocketWeapon } from './weapon-art.js?v=sv107';
import { WeaponLibrary, WeaponRig } from './weapons.js?v=sv108';

const templates = new Map();
const weaponTemplates = new Map();
const armourTemplates=new Map();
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
    await portraits;
    const entries = new Map();
    for (const e of ROLES) if (!entries.has(e.cast.id)) entries.set(e.cast.id, e);
    const looks = new Map();
    const weaponIds = new Set(weaponLib.manifest.map(w=>w.id));
    weaponTemplates.set('shotgun_pump',createPumpWeapon());
    weaponTemplates.set('rocket_arcade',createRocketWeapon());
    for (const { cast, role } of entries.values()) {
      const requested = lookFor(cast, role);
      const look = fittedLook(requested, wardrobe.manifest, role);
      if (look.body !== requested.body || look.outfit !== requested.outfit || look.hair !== requested.hair) {
        console.warn('Adjusted unavailable cast wardrobe:', cast.id, requested, look);
      }
      looks.set(cast.id, look);
      if (ARMED_ROLES.has(role) && look.weapon) weaponIds.add(look.weapon);
    }
    const compatBodies = compat.bodies || {};
    const gaitByBody = new Map();
    const armourBodies=[...new Set([...entries.values()].filter(e=>['enemy','sniper','subboss'].includes(e.role)).map(e=>looks.get(e.cast.id).body))];
    const total = weaponIds.size + entries.size + armourBodies.length;
    let done = 0;
    const tasks = [
      ...armourBodies.map(body=>async()=>{
        try{
          const fitted=wardrobe.manifest.bodies.find(b=>b.id===body)?.outfits.find(o=>o.id==='heavy');
          if(fitted){const gltf=await wardrobe.load('assets/'+body+'/outfits/heavy.glb');gltf.scene.updateMatrixWorld(true);armourTemplates.set(body,gltf.scene);}
        }catch(e){console.warn('Optional armour unavailable for '+body,e);}
      }),
      ...Array.from(weaponIds, (id) => async () => {
        weaponTemplates.set(id, await weaponLib.create(id));
      }),
      ...Array.from(entries.values(), ({ cast, role }) => async () => {
        const baseLook = looks.get(cast.id),look=styled(baseLook,options(cast.id));
        const person = await wardrobe.create(look.body, { outfit: look.outfit, hair: look.hair, tone: portraitTone(cast,look) });
        person.setColors({ hair: look.hairTint, clothing: look.clothingTint });
        person.styleFace(look.face, look.hairShape);
        applyCivilianTextile(person.root,look.pattern);detail(person,cast,look);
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
        await fitRocketbox(person,cast,height,look.body);
        templates.set(cast.id, { fittedCast:{...cast,wardrobe:{...look}}, wardrobe, person, baseLook, look, height, clips, gait:gait.speeds, crouch:gait.crouch });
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

// Use the complete fitted outfit (including its skin mask), not layered
// armor on top of unrelated clothes or artificial spherical limb plates.
function applySoldierArmour(model,bones,body,tier,cast,look){
 if(tier==='light')return;
 const src=armourTemplates.get(body),old=model.getObjectByName('Wardrobe_outfit');
 if(!src||!old)return;
 const fitted=new THREE.Group();fitted.name='Wardrobe_outfit';
 let valid=true,skin=null;
 old.traverse(o=>{if(o.name.startsWith('SkinBody')&&o.isMesh)skin=o.material;});
 src.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  const joints=o.skeleton.bones.map(b=>bones[b.name]);if(joints.some(b=>!b)){valid=false;return;}
  const mesh=o.clone(false);
  const material=m=>{const n=m.clone();if(o.name.startsWith('Armor_'))n.color.multiply(new THREE.Color(tier==='heavy'?0x667582:0x9da68a));return n;};
  mesh.material=o.name.startsWith('SkinBody')&&skin?(Array.isArray(skin)?skin.map(m=>m.clone()):skin.clone()):Array.isArray(o.material)?o.material.map(material):material(o.material);
  o.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);
  mesh.bind(new THREE.Skeleton(joints,o.skeleton.boneInverses.map(m=>m.clone())),o.bindMatrix.clone());
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;fitted.add(mesh);
 });
 if(!valid||!fitted.children.some(o=>o.name.startsWith('Armor_')))return;
 old.removeFromParent();model.add(fitted);
 detail({root:fitted},cast,look);
 if(model.userData.rocketbox)fitted.traverse(o=>{if(o.isMesh&&o.name.startsWith('SkinBody'))trimSkin(o)});
}
// Build only the edited preview. Gameplay continues using its cached templates.
export async function previewTemplate(cast,selection){
 const tpl=templates.get(cast.id),look=styled(tpl.baseLook,selection);
 const person=await tpl.wardrobe.create(look.body,{outfit:look.outfit,hair:look.hair,tone:portraitTone(cast,look)});
 person.setColors({hair:look.hairTint,clothing:look.clothingTint});
 person.styleFace(look.face,look.hairShape);
 applyCivilianTextile(person.root,look.pattern);detail(person,cast,look);
 return {...tpl,person,look}
}
export function createPersonRig(cast, height, opts = {}) {
  if (!loaded || !cast) return null;
  const tpl = opts.preview || templates.get(cast.id);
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
  if(!model.userData.fullBody){
  if(opts.armourClass)applySoldierArmour(model,bones,tpl.look.body,opts.armourClass,cast,tpl.look);
  if(/^e[0-9]+$|^sniper/.test(cast.id))uniform(model,cast.id,opts.armourClass,tpl.wardrobe);
  if(opts.armourClass==='heavy'&&/^e[0-9]+$/.test(cast.id))helmet(model,bones,cast.id);
  }
  const mixer = new THREE.AnimationMixer(model);
  const actions = {};
  for (const nm of ['Idle', 'IdleLook', 'IdleTalk', 'IdleCheck', 'Stroll', 'Walk', 'Run', 'StrafeL', 'StrafeR', 'Vault', 'Alert', 'Death', 'SitDown']) {
    if (tpl.clips[nm]) actions[nm] = mixer.clipAction(tpl.clips[nm]);
  }
  const rig = { fittedCast:tpl.fittedCast, root, model, bones, mixer, actions, gait: tpl.gait, crouch:tpl.crouch, modelScale: height / tpl.height * (opts.charScale ?? CHAR_SCALE), animName: null, weaponRig: null, rifle: null };
  rig.hitExpressions=[];model.traverse(o=>{const i=o.morphTargetDictionary?.HitGrimace;if(Number.isInteger(i))rig.hitExpressions.push({o,i});});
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
  const stridePhase = prev && ['Stroll','Walk','Run','StrafeL','StrafeR'].includes(rig.animName) && ['Stroll','Walk','Run','StrafeL','StrafeR'].includes(name)
    ? (prev.time / prev.getClip().duration) % 1 : null;
  next.reset();
  if (stridePhase != null) next.time = stridePhase * next.getClip().duration;
  else if ((name==='Walk'||name==='Stroll') && Number.isFinite(rig.idlePhase)) next.time=rig.idlePhase*next.getClip().duration;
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
      : (speed >= (rig.animName === 'Run' ? 1.9 : 2.15) && rig.actions.Run ? 'Run' : !rig.weaponRig && rig.actions.Stroll && speed < (rig.animName==='Stroll'?1.01:.84) ? 'Stroll' : 'Walk');
    const nominal = (rig.gait[name] || 1.25) * rig.modelScale;
    setAnim(rig, name, { rate: clamp(speed / nominal, 0.12, 2.65) });
  }
  rig.mixer.update(dt);
}

