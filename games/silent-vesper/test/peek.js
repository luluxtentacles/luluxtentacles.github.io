// Peek bench: one soldier, one cover, driven by the game's own cover / pose code.
// Served from the site root: /games/silent-vesper/test/peek.html
// It imports game.js with __SV_TEST__ set (see peek.html) so init() never boots.
import * as THREE from 'three';
import { ENEMY_CASTS, CHAR_SCALE, CAM_V, clamp } from '../src/config.js?v=sv77';
import { loadModels, createPersonRig, setAnim, poseArmedArms } from '../src/characters.js?v=sv77';
import {
  COVER_FRONTS, setCoverMeta, facePlayerY, easeRigYaw, animateCharacterMotion,
  stepCoverTransition, popFromCover, duckIntoCover, applyCoverCrouch, applyPeekPose,
  isPillarCover, startCoverRun, stepAlongPath,
} from '../src/game.js?v=sv77';

const $ = (id) => document.getElementById(id);
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070a14);
scene.fog = new THREE.Fog(0x070a14, 16, 34);

const CAM_POS = new THREE.Vector3(0.55, 2.0, 8.3);
const CAM_LOOK = new THREE.Vector3(0.0, 1.04, 0);
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 80);
camera.position.copy(CAM_POS);
camera.lookAt(CAM_LOOK);
// facePlayerY() aims at the player view point from config.
CAM_V.set(CAM_POS.x, CAM_POS.y, CAM_POS.z);

scene.add(new THREE.HemisphereLight(0x9db9ff, 0x12131d, 1.1));
const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
key.position.set(3.5, 8, 6.5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -5; key.shadow.camera.right = 5;
key.shadow.camera.top = 6; key.shadow.camera.bottom = -2;
key.shadow.bias = -0.0015;
scene.add(key);
const rimA = new THREE.PointLight(0x4fe6ff, 26, 16, 2); rimA.position.set(-4.5, 3.2, 2.5); scene.add(rimA);
const rimB = new THREE.PointLight(0xff4fd8, 20, 16, 2); rimB.position.set(4.5, 2.6, -1.5); scene.add(rimB);
const flashLight = new THREE.PointLight(0xffc46b, 0, 9, 2); scene.add(flashLight);
const flashMesh = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8),
  new THREE.MeshBasicMaterial({ color: 0xffc46b, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(flashMesh);

// --- stage dressing -------------------------------------------------------
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x151a26, roughness: 0.94, metalness: 0.06 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const wall = new THREE.Mesh(new THREE.BoxGeometry(24, 9, 0.3),
  new THREE.MeshStandardMaterial({ color: 0x0d1322, roughness: 0.95 }));
wall.position.set(0, 4.4, -6.2);
scene.add(wall);
for (let i = -3; i <= 3; i++) {
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06),
    new THREE.MeshBasicMaterial({ color: i % 2 ? 0x4fe6ff : 0xff4fd8, toneMapped: false }));
  strip.position.set(i * 2.6, 2.3, -6.02);
  scene.add(strip);
}

const matDark = new THREE.MeshStandardMaterial({ color: 0x1c2431, roughness: 0.55, metalness: 0.55 });
const matStone = new THREE.MeshStandardMaterial({ color: 0x27303c, roughness: 0.72, metalness: 0.25 });
const matConcrete = new THREE.MeshStandardMaterial({ color: 0x3a4450, roughness: 0.85, metalness: 0.08 });
function addBox(parent, w, h, d, x, y, z, m) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.castShadow = true; mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const COVERS = [
  { id: 'pillar', label: 'tall pillar', coverGroup: 'vc-pillar', x: -1.15, z: 0 },
  { id: 'barrier', label: 'low barrier', coverGroup: 'vc-barrier', x: 1.35, z: 0 },
];
const coverGroup = new THREE.Group();
scene.add(coverGroup);
function buildCoverProps() {
  coverGroup.clear();
  for (const c of COVERS) {
    const g = new THREE.Group();
    const propZ = c.z + (COVER_FRONTS[c.coverGroup] || 0.95);
    if (isPillarCover(c)) {
      const glow = new THREE.MeshBasicMaterial({ color: 0x4fe6ff, toneMapped: false });
      addBox(g, 1.15, 2.35, 0.95, 0, 1.18, 0, matStone);
      addBox(g, 1.3, 0.14, 1.08, 0, 2.4, 0, matDark);
      addBox(g, 1.28, 0.22, 1.06, 0, 0.11, 0, matDark);
      addBox(g, 0.94, 0.06, 0.05, 0, 1.35, 0.49, glow);
    } else {
      const stripe = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.6, metalness: 0.2, emissive: 0x5a3a10, emissiveIntensity: 0.35 });
      addBox(g, 1.95, 0.8, 0.38, 0, 0.42, 0, matConcrete);
      addBox(g, 2.06, 0.08, 0.46, 0, 0.86, 0, matDark);
      addBox(g, 1.6, 0.12, 0.04, 0, 0.55, 0.2, stripe);
    }
    g.position.set(c.x, 0, propZ);
    coverGroup.add(g);
  }
}
buildCoverProps();

// --- the soldier ----------------------------------------------------------
let castIndex = 0;
let ch = null;
let bones = [];
let prevBonePos = new Map();

function makeChar(cov, cast) {
  const modelH = cast.height || 1.78;
  const rig = createPersonRig(cast, modelH, { armed: true });
  scene.add(rig.root);
  setAnim(rig, 'Idle');
  rig.idlePhase = 0;
  return {
    cast, height: modelH * CHAR_SCALE, x: cov.x, y: 0, z: cov.z,
    homeX: cov.x, homeZ: cov.z, faceY: 0, phase: 0.37, walk: null, off: 0,
    place: 'floor', role: 'enemy', isTarget: true, pose: 'stand', armor: 0,
    rig, rigYaw: 0, car: false, waitPeek: false, down: false, dying: false, dyingT: 0,
    overkill: 0, escaped: false, escaping: false, aimT: 10, aimWait: 0, inDanger: false,
    vcopAimOn: false, kick: 0, hidden: true, popCycle: true, popUp: false, popT: 0,
    coverK: 1, hasCover: true, coverState: 'cover',
    coverX: cov.x, coverY: 0, coverZ: cov.z, reactT: 0, runT: 0, runDur: 0,
    runFromX: cov.x, runFromY: 0, runFromZ: cov.z, panicT: 0, panicKind: null,
    fleeX: cov.x, fleeZ: cov.z, fleeSpeed: 0, fleeDirX: 0, fleeDirZ: 0, fleeMode: null,
    coverGroup: cov.coverGroup, coverStyle: null, spotGroup: cov.coverGroup,
    coverTop: 0, coverHittable: false, coverFront: 0.95,
    peekX: cov.x, peekZ: cov.z, peekSide: 1, flinch: 0, flinchSide: 1,
    bossBattle: false, bossWaitingClear: false, captor: false,
    motionPos: { x: cov.x, z: cov.z },
    peekStyle: 'low', peekK: 0, peekLeanTarget: 0, coverLean: 0, coverMotion: null,
    peekHit: null, runPath: null,
  };
}

function collectBones(rig) {
  const seen = new Set(), list = [];
  rig.model.traverse((o) => {
    if (o.isBone && !seen.has(o.name)) { seen.add(o.name); list.push(o); }
  });
  return list;
}

let coverIdx = 0;
let phase = 'duck', phaseT = 0.95;
let aiming = false, autoLoop = true, paused = false, timeScale = 1, flashT = 0;
let stepOnce = false;
let animSwitches = 0, lastAnimName = '';
let jumpLog = [];

function spawnSoldier(idx) {
  if (ch && ch.rig) scene.remove(ch.rig.root);
  const cov = COVERS[coverIdx];
  const cast = ENEMY_CASTS[idx % ENEMY_CASTS.length];
  ch = makeChar(cov, cast);
  setCoverMeta(ch);
  ch.faceY = facePlayerY(ch);
  ch.rigYaw = ch.faceY;
  ch.rig.root.position.set(ch.x, ch.y, ch.z);
  easeRigYaw(ch, 0.001, 100);
  bones = collectBones(ch.rig);
  prevBonePos = new Map(bones.map((b) => [b.name, b.getWorldPosition(new THREE.Vector3())]));
  jumpLog = [];
  resetCycle();
}
function resetCycle() {
  if (!ch) return;
  ch.coverState = 'cover'; ch.popUp = false; ch.hidden = true; ch.coverK = 1;
  ch.coverLean = 0; ch.coverMotion = null; ch.peekStyle = 'low'; ch.peekK = 0;
  ch.x = ch.coverX; ch.z = ch.coverZ; ch.y = ch.coverY || 0;
  phase = 'duck'; phaseT = 0.95; aiming = false;
}

function selectCover(i) {
  coverIdx = i;
  if (ch) {
    const cov = COVERS[i];
    ch.coverGroup = cov.coverGroup; ch.spotGroup = cov.coverGroup; ch.coverStyle = null;
    ch.coverX = cov.x; ch.coverY = 0; ch.coverZ = cov.z;
    ch.runT = 0; ch.runPath = null; ch.runDur = 0; ch.motionPos = { x: cov.x, z: cov.z };
    setCoverMeta(ch);
    spawnSoldier(castIndex);
  }
}

function changeCover() {
  if (!ch || ch.runT > 0 || ch.coverState === 'run') return;
  const dest = COVERS[(coverIdx + 1) % COVERS.length];
  const y = ch.y || 0;
  ch.coverGroup = dest.coverGroup; ch.spotGroup = dest.coverGroup; ch.coverStyle = null;
  const ok = startCoverRun(ch, dest.x, y, dest.z, 5.0);
  if (ok) {
    ch.peekX = dest.x; ch.peekZ = dest.z; ch.peekSide = 1;
    setCoverMeta(ch);
    coverIdx = COVERS.indexOf(dest);
    syncCoverButtons();
  }
}

function fire() {
  ch.kick = 1;
  flashT = 0.075;
  const w = ch.rig.weaponRig;
  if (w && w.muzzleWorld) {
    const m = w.muzzleWorld(new THREE.Vector3());
    flashMesh.position.copy(m);
    flashLight.position.copy(m);
  }
}

// --- per-frame soldier update (mirrors the game's update loop path) -------
function stepSoldier(dt) {
  if (ch.coverMotion) stepCoverTransition(ch, dt);
  const movingNow = animateCharacterMotion(ch, dt);
  if (!movingNow && ch.rig && ch.rig.animName !== 'SitDown') setAnim(ch.rig, 'Idle');
  if (ch.rig.animName !== lastAnimName) { animSwitches++; lastAnimName = ch.rig.animName; }
  ch.kick = Math.max(0, (ch.kick || 0) - dt * 5.5);
  const aimingNow = aiming && !movingNow && !ch.coverMotion && !ch.hidden;
  if (aimingNow) ch.faceY = facePlayerY(ch);
  if (ch.isTarget && ch.role !== 'contract' && !ch.down && !movingNow && !ch.coverMotion) {
    ch.faceY = facePlayerY(ch);
  }
  ch.rig.root.position.set(ch.x, ch.y || 0, ch.z);
  easeRigYaw(ch, dt, movingNow ? 24 : 11);
  ch.rig.root.scale.setScalar(CHAR_SCALE);
  ch.rig.root.rotation.x = 0;
  ch.rig.root.rotation.z = 0;
  const crouchK = (ch.hasCover && ch.popCycle && ch.coverState === 'cover' && !isPillarCover(ch))
    ? clamp(ch.coverK || 0, 0, 1) : 0;
  applyCoverCrouch(ch, crouchK);
  applyPeekPose(ch);
  if (ch.rig.rifle) poseArmedArms(ch.rig, dt, aimingNow, ch.kick, camera.position);
  measureJumps(dt);
}

function measureJumps(dt) {
  const now = performance.now() / 1000;
  let max = 0, who = '';
  for (const b of bones) {
    const p = b.getWorldPosition(new THREE.Vector3());
    const prev = prevBonePos.get(b.name);
    if (prev) {
      const d = p.distanceTo(prev);
      if (d > max) { max = d; who = b.name; }
    }
    prevBonePos.set(b.name, p);
  }
  jumpLog.push({ t: now, d: max, who });
  while (jumpLog.length && now - jumpLog[0].t > 2) jumpLog.shift();
}

// --- state machine --------------------------------------------------------
const T = { duck: 1.0, settle: 0.18, aim: 1.0, fire: 0.42 };
function advanceState(dt) {
  // Cover-to-cover run: same stepAreaMode block the game runs.
  if (ch.runT > 0) {
    ch.runT = Math.max(0, ch.runT - dt);
    const k = 1 - ch.runT / Math.max(0.01, ch.runDur);
    if (ch.runPath) stepAlongPath(ch, ch.runPath, k);
    else {
      ch.x = ch.runFromX + (ch.coverX - ch.runFromX) * k;
      ch.z = ch.runFromZ + (ch.coverZ - ch.runFromZ) * k;
      ch.y = 0;
    }
    ch.hidden = false; ch.popUp = true; ch.coverK = 0;
    if (ch.runT <= 0) {
      ch.x = ch.coverX; ch.z = ch.coverZ; ch.y = ch.coverY || 0; ch.runPath = null;
      duckIntoCover(ch, 0.14);
      phase = 'duck'; phaseT = T.duck; aiming = false;
    }
    return;
  }
  if (!autoLoop) {
    if (phase === 'duck' && ch.popUp) { aiming = true; }
    return;
  }
  phaseT -= dt;
  if (phaseT > 0) return;
  if (phase === 'duck') {
    popFromCover(ch);
    phase = 'slide';
    phaseT = ((ch.coverMotion && ch.coverMotion.duration) || 0.2) + T.settle;
    aiming = false;
  } else if (phase === 'slide') {
    phase = 'aim'; phaseT = T.aim; aiming = true;
  } else if (phase === 'aim') {
    fire(); phase = 'fire'; phaseT = T.fire; aiming = true;
  } else if (phase === 'fire') {
    duckIntoCover(ch, 0.8); phase = 'duck'; phaseT = T.duck; aiming = false;
  }
}

// --- stats readout --------------------------------------------------------
const statsEl = $('stats');
let statAccum = 0;
function updateStats(dt) {
  statAccum += dt;
  if (statAccum < 0.1) return;
  statAccum = 0;
  const now = performance.now() / 1000;
  let worst = { d: 0, who: '', t: now };
  for (const j of jumpLog) if (j.d > worst.d) worst = j;
  const headP = ch.rig.bones.head ? ch.rig.bones.head.getWorldPosition(new THREE.Vector3()) : null;
  const lines = [
    `phase ${phase}  t=${phaseT.toFixed(2)}  aiming=${aiming ? 1 : 0}`,
    `cover ${COVERS[coverIdx].label} (${ch.coverGroup})  state ${ch.coverState}  popUp=${ch.popUp ? 1 : 0}  hidden=${ch.hidden ? 1 : 0}`,
    `x=${ch.x.toFixed(2)} z=${ch.z.toFixed(2)}  lean=${(ch.coverLean || 0).toFixed(2)}  k=${(ch.coverK || 0).toFixed(2)}  style=${ch.peekStyle || '-'}`,
    `anim ${ch.rig.animName}  rate ${(ch.rig.actions[ch.rig.animName]?.timeScale ?? 1).toFixed(2)}  switches ${animSwitches}`,
    `yaw face=${(ch.faceY || 0).toFixed(2)} rig=${(ch.rigYaw || 0).toFixed(2)}`,
    `max bone jump/2s  ${worst.d.toFixed(3)} m  @${worst.who || '-'}`,
    headP ? `head world  x=${headP.x.toFixed(2)} y=${headP.y.toFixed(2)} z=${headP.z.toFixed(2)}` : 'head -',
  ];
  statsEl.textContent = lines.join('\n');
}

// --- loop -----------------------------------------------------------------
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!ch) return;
  let sim = paused ? 0 : dt * timeScale;
  if (stepOnce) { sim = 1 / 60; stepOnce = false; }
  if (sim > 0) {
    advanceState(sim);
    stepSoldier(sim);
    if (flashT > 0) flashT = Math.max(0, flashT - sim);
  }
  const f = flashT > 0 ? (flashT / 0.075) : 0;
  flashLight.intensity = 60 * f;
  flashMesh.material.opacity = f;
  flashMesh.visible = f > 0;
  updateStats(dt || 1 / 60);
  renderer.render(scene, camera);
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// --- UI wiring ------------------------------------------------------------
function syncCoverButtons() {
  document.querySelectorAll('[data-cover]').forEach((b) => {
    b.classList.toggle('on', Number(b.dataset.cover) === coverIdx);
  });
}
document.querySelectorAll('[data-cover]').forEach((b) => b.addEventListener('click', () => selectCover(Number(b.dataset.cover))));

$('btn-swap').addEventListener('click', () => {
  if (ch && ch.runT <= 0 && ch.coverState !== 'run') changeCover();
});

$('btn-pause').addEventListener('click', (e) => {
  paused = !paused; e.currentTarget.classList.toggle('on', paused);
  e.currentTarget.textContent = paused ? 'resume' : 'pause';
});
$('btn-slow').addEventListener('click', (e) => {
  timeScale = timeScale === 1 ? 0.2 : 1;
  e.currentTarget.classList.toggle('on', timeScale !== 1);
});
$('btn-step').addEventListener('click', () => { paused = true; $('btn-pause').classList.add('on'); $('btn-pause').textContent = 'resume'; stepOnce = true; });
$('btn-loop').addEventListener('click', (e) => {
  autoLoop = !autoLoop; e.currentTarget.classList.toggle('on', autoLoop);
});
$('btn-pose').addEventListener('click', () => {
  if (ch.runT > 0) return;
  if (ch.popUp) { duckIntoCover(ch, 0.6); phase = 'duck'; phaseT = T.duck; aiming = false; }
  else { popFromCover(ch); phase = 'slide'; phaseT = ((ch.coverMotion && ch.coverMotion.duration) || 0.2) + T.settle; aiming = false; }
});
$('btn-cast').addEventListener('click', () => { castIndex = (castIndex + 1) % ENEMY_CASTS.length; spawnSoldier(castIndex); });

// --- boot -----------------------------------------------------------------
(async () => {
  try {
    await loadModels((done, total) => {
      $('load-msg').textContent = `loading cast… ${done}/${total}`;
      $('load-bar').style.width = `${Math.round((done / Math.max(1, total)) * 100)}%`;
    });
    spawnSoldier(castIndex);
    $('loading').classList.add('hidden');
    requestAnimationFrame((t) => { last = t; frame(t); });
  } catch (err) {
    $('load-err').textContent = 'bench failed: ' + (err && err.stack || err);
    console.error(err);
  }
})();
