import {poseGuard,guardPose,plateHit,breakPlate,stepPlates} from './guard.js?v=sv211';
const practice=testing||new URLSearchParams(location.search).get('test')==='1';
import {testing,sectorFor,decision,checkpoint,destination,restore,readSave,saveKey,pace} from './operation.js?v=sv209';
import {scanScene,visibleSample,encounterFov} from './peek-scan.js?v=sv212';
import {stageCommander,prepareMezzanines,prepareEscorts,fitVcopProtection,strikeVcop} from './ion-command.js?v=sv213';
import {driveTraffic} from './road-traffic.js?v=sv194';
import {shotLimit,countShot,commanderHit,breakBossPlate,fitHelmet} from './fire-cycle.js?v=sv193';
import {ammoCover,fieldBarrier} from './ammo-cover.js?v=sv213';
import {alertDefender,reverseConnector,entryDepth,approaches,rearFirst,assignRearPosts} from './entry-path.js?v=sv191';
import {fleetVehicle} from './sg-cars.js?v=sv198';
import {dress} from './fabric.js?v=sv182';
import {ensureSniperBoss,roofPost,reliefPlan,updateRelief,meetBroker,stepMeeting,nextMeeting} from './sniper-relief.js?v=sv213';
import {assignPedestrians,fadePedestrian,stepPedestrian,pavementEscape} from './pedestrians.js?v=sv200';
import {stageOpeningCover,stepOpeningHold} from './opening-cover.js?v=sv133';
import {rivals,rivalAction,warningRGB} from './battle.js?v=sv112';
import {battlePhase} from './mechanical-encounters.js?v=sv108';
import {crewLimit,roofShell,outsideAccess,nextActivity,phaseGuard} from './continuity.js?v=sv191';
import {restoreStairwellVolume} from './stairwell.js?v=sv168';
import {roundTransferPath, transferKind} from './mission-transit.js?v=sv124';
import {firstRailObstruction,stopShortOf} from './rail-clearance.js?v=sv126';
import {applyNightSky,NIGHT_SKY_BG} from './night-sky.js?v=sv162';
import {createAreaTransition, destinationEntrance, destinationLocalPath, connectorSurfaceTexture, vcopSceneKey, trimDepartureAtGate, warmSharedStage} from './area-streaming.js?v=sv168';
// Stage scenes remain isolated; don't scan thousands of meshes for unused offsets.
import {desktopAim,dragAim,zoomGain} from './desktop-aim.js?v=sv189';
import {loadVehicleArt} from './asset-models.js?v=sv124';
import {barragePattern,makeRocket,stepRocket,rocketHit,damageRocket,launcherDamage,machineAttackPlan} from './rocket-projectiles.js?v=sv108';
import {buildMachine,updateMachine,buildMachineArena,buildDoorGun} from './machine-art.js?v=sv124';
import {rocketCanEnter,shelterRoute,hostageHeadOnly} from './npc-behaviour.js?v=sv107';
import {ROCKET_TROOPER_HP} from './enemy-armour.js?v=sv212';
// ---------- game state, audio, aiming, loop and entry point ----------
import * as THREE from 'three';
import {sightGeometrySteps,sightClear} from './vcop-visibility.js?v=sv149';
import {buildUpperPosts,stageTeam,postPeek,coverBias,signalEntry,stepSignal} from './upper-posts.js?v=sv212';
import {
  WAVES_PER_STAGE, MAX_HP, MAG_SIZE, SNIPER_MAG_SIZE, magSizeForMode, RELOAD_TIME,
  BOSS_HP, BOSS_SHOOT_TIME, BOSS_POST_PEEK_AIM, BOSS_VCOP_POST_PEEK_AIM, BOSS_HEADSHOT_DAMAGE, BOSS_RUN_SPEED, VCOP_INITIAL_CREW,
  SNIPER_REACTION_BASE, SNIPER_REACTION_STEP, SNIPER_REACTION_CAP, VCOP_HIT_COVER_CHANCE,
  ZOOM_MIN, ZOOM_MAX, ZOOM_DEFAULT, SHOT_SPEED,
  DANGER_LEAD, DANGER_MARKER_LEAD, FOV_WIDE, VCOP_FOV, TAU, CAM_V, LOOK_V, UP_V,
  STAGES, STAGE_COUNT, LOCATIONS, CAST, REDUCED, CHAR_SCALE, WEATHER_INFO,
  RECOIL, recoilKick, stepRecoil, RAIL_TRANSIT_TIME, RAIL_INTRO_TIME, RAIL_WAVE_DRIFT, RAIL_BANK, STAGE_TIME_BONUS, runStageOrder, stageRoute, AIM_AGAIN, AIM_TIME_MULT,
  VCOP_LAYOUT, VCOP_AIM_MULT, VCOP_SHOOT_TIME, CONTRACT_LEAVE_TIME, enemyWeaponKind, enemyFireMode, clamp, hashSeed, randomSeed, rankForScore,
} from './config.js?v=sv176';
import { difficultyRules, normalizeDifficulty, routeChoices } from './difficulty.js?v=sv107';
import { aimPriority, eligibleAim, selectAimSlots, releaseAimSlot, chaseAimSeconds, aimHandoffDelay, stepAimHandoff, recordAimHandoff, arcadeThreatVisual } from './aim-budget.js?v=sv206';
import { makeStageContract, makeTestContract, testScenarioForSeed, initialAimT, stepAims } from './contracts.js?v=sv176';
import { bulletAt, groundImpactDistance, findAllHits, hitTestPerson, rayCastBoxes, boxesBlockSegment, posedPersonHit } from './ballistics.js?v=deck2';
import { rushViews, rushInFrame, rushDestinations, rushArrived, addHitStagger, markProximity, SHOTGUN_RUSHER_HP, SHOTGUN_COOLDOWN, sniperHabit, habitTime, rappelProgress } from './engagement.js?v=sv212';
import { rocketCommander, isRocketActor, rocketLockSeconds, chasePeekFuse } from './aim-budget.js?v=sv206';
import { buildDestinationArrival, buildDeparture, arrivalPose, buildInsertionHelicopter } from './destination-arrival.js?v=sv171';
import { aerialPose } from './aerial-flight.js?v=sv108';
import { avenueWalkable, avenueStairPath, bridgeEscape, onAvenueBridge, sniperNavPath, sniperExitPortals, sniperExitPath } from './sniper-nav.js?v=sv107';
import {railHeading,sampleHeading,railProgress,railTravelDuration,carStopProgress,pullAway} from './rail-motion.js?v=sv108';
import { PLAYER_WEAPONS, ammoDrop, pelletPattern, weaponForArea, canSwitchWeapon, ammoRewardKey, projectileDamage } from './player-weapons.js?v=sv213';
import { reportSamples, reportWav } from './player-report.js?v=sv107';
import { touchAimPoint, touchPress, touchRelease, touchOffset, TOUCH_OFFSET_DEFAULT } from './touch-controls.js?v=sv107';
import { solveArm, poseRappelGrip, poseHostageGrip } from './weapons.js?v=sv108';
import { describeAppearance } from './appearance.js?v=sv107';
import { loadModels, createPersonRig, setAnim, poseArmedArms, updateLocomotion } from './characters.js?v=sv120';
import {loadEnvironmentArt,applyPhotoSky} from './art-images.js?v=sv152';
import { detectQualityTier, qualityCaps } from './quality-tier.js?v=sv176';
import { buildLocationSteps } from './world-builders.js?v=sv176';
import { buildVcopStageSteps } from './vcop-stage.js?v=sv176';
import { buildChaseStageSteps, chaseRoadPose } from './chase-stage.js?v=sv170';
import { createUrbanVehicle } from './vehicle-art.js?v=sv192';
import { chaseDurability, initChaseDurability, damageChaseHealth, canRetreatConvoy, CONVOY_PHASES } from './chase-damage.js?v=sv191';
import { seatDriver, loadChaseModel, buildChaseCar, syncChaseCar, stepChase, damageChasePart, beginConvoyRetreat } from './chase.js?v=sv197';
import {streetSightScreens} from './vcop-connectors.js?v=sv107';
import { wingBox, planVcopPath, planVcopVaultPath, planVcopRailPath, vcopFloorAt, vcopLocalToWorld, vcopObstacleBoxes, vcopPointBlocked } from './vcop-nav.js?v=sv150';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Automatic area-to-area rail transfer: the player pivots away from one set,
// the district swaps while the camera is turned away, then the camera walks and
// turns onto the next vantage. No player movement input is involved.
const RAIL_TURN = 1.95;        // radians (~112 deg) turned away at the swap
const RAIL_INTRO_TURN = 1.35;  // starting turn-in for a stage's first area
const RAIL_SWAP_AT = 0.46;     // normalized moment of the district swap
const RAIL_WALK_BACK = 1.05;   // metres walked in from behind the new vantage
const RAIL_WALK_SIDE = 0.45;   // metres lateral step during the turn-in
const PEEK_BARRICADE_SHIFT = 1.35; // metres leaned out to clear real world cover
const PEEK_PILLAR_SHIFT = 1.25;    // wider step when leaning around a pillar

// Cover crouch: the raider stays on their floor behind the low cover piece and
// drops into the seated pose; the rig never sinks below the floor plane.
const DYING_WINDOW = 1.8;      // seconds a downed raider can still be shot for overkill points
// Cover top heights in metres above the enemy's floor. A hidden raider behind
// low cover remains shootable above this line; tall pillars shield completely.
const COVER_TOPS = {
  'vc-car': 1.05, 'vc-crates': 0.92, 'vc-barrier': 0.88, 'vc-skip': 0.95,
  'vc-desk': 0.76, 'vc-counter': 0.98, 'vc-sofa': 0.82, 'vc-shelf': 0.98,
  'vc-pillar': 2.5, 'vc-foundation': 2.5, 'vc-adstand': 1.02, 'vc-planter': 0.98,
  barrier: 1.04, car: 0.99, adstand: 1.04, crates: 0.90, planter: 1.0,
};
// How far in front of the raider the cover prop sits (metres toward camera).
export const COVER_FRONTS = {
  'vc-car': 2.05, 'vc-skip': 1.55, 'vc-crates': 1.45, 'vc-barrier': 1.45,
  'vc-desk': 1.35, 'vc-counter': 1.45, 'vc-sofa': 1.35, 'vc-shelf': 1.5,
  'vc-pillar': 0.95, 'vc-adstand': 1.35, 'vc-planter': 1.35, 'vc-foundation': 0.95,
  barrier: 0.95, car: 0.95, adstand: 0.95, crates: 0.95, planter: 0.95,
};
// Side-step clearance around a cover prop: half the prop width plus a body
// margin, so a peeking raider never looks wedged inside the cover object.
const COVER_PEEK_CLEAR = {
  barrier: 1.42, car: 1.48, adstand: 1.14, crates: 1.48, planter: 1.34,
  'vc-car': 1.46, 'vc-crates': 1.3, 'vc-barrier': 1.52, 'vc-skip': 1.42,
  'vc-desk': 1.42, 'vc-counter': 1.54, 'vc-sofa': 1.42, 'vc-shelf': 1.32,
  'vc-pillar': 1.32, 'vc-adstand': 1.2, 'vc-planter': 1.34, 'vc-foundation': 1.32,
};
export function coverPeekSide(ch) {
  const key = ch && (ch.coverStyle || ch.coverGroup || ch.spotGroup);
  return (key && COVER_PEEK_CLEAR[key]) || 1.32;
}
// Cover prop boxes for bullet blocking and enemy line of sight: half-width
// (local X), half-depth (local Z) and height in metres. `y` is the prop floor.
const VCOP_COVER_BOX = {
  car: { hw: 1.01, hd: 2.42, h: 1.94 }, crates: { hw: 1.0, hd: 0.48, h: 0.95 },
  barrier: { hw: 1.13, hd: 0.23, h: 0.92 }, dumpster: { hw: 0.98, hd: 0.54, h: 1.0 },
  pillar: { hw: 0.58, hd: 0.48, h: 2.47 }, adstand: { hw: 0.68, hd: 0.25, h: 1.03 },
  planter: { hw: 0.8, hd: 0.4, h: 1.0 }, foundation: { hw: 0.53, hd: 0.44, h: 2.47 },
  desk: { hw: 1.0, hd: 0.43, h: 0.78 }, counter: { hw: 1.17, hd: 0.35, h: 1.02 },
  sofa: { hw: 1.0, hd: 0.43, h: 0.91 }, shelf: { hw: 0.85, hd: 0.23, h: 0.95 },
};
const SNIPER_COVER_BOX = {
  barrier: { hw: 0.87, hd: 0.25, h: 1.08 }, car: { hw: 0.87, hd: 0.36, h: 0.98 },
  adstand: { hw: 0.64, hd: 0.27, h: 1.02 }, crates: { hw: 0.8, hd: 0.38, h: 0.92 },
  planter: { hw: 0.8, hd: 0.4, h: 1.0 },
};
// Mirror buildCoverBarrier's placement: the prop sits 0.95m in front of the
// anchor along the camera ray, turned to face the camera.
function sniperCoverBox(anchor, cam, variant) {
  const dims = SNIPER_COVER_BOX[variant] || SNIPER_COVER_BOX.barrier;
  const dx = anchor.x - cam.x, dz = anchor.z - cam.z;
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len, uz = dz / len;
  return { x: anchor.x - ux * 0.95, y: anchor.y || 0, z: anchor.z - uz * 0.95, rot: Math.atan2(ux, uz), ...dims };
}
function coverTopForGroup(group) {
  if (group && COVER_TOPS[group] != null) return COVER_TOPS[group];
  return 0.95;
}
export function setCoverMeta(ch) {
  if (!ch || !ch.isTarget || ch.role === 'contract' || ch.captor) {
    if (ch) { ch.coverTop = 0; ch.coverHittable = false; }
    return;
  }
  const key = ch.coverStyle || ch.coverGroup || ch.spotGroup;
  const top = coverTopForGroup(key);
  ch.coverTop = top;
  ch.coverFront = COVER_FRONTS[key] != null ? COVER_FRONTS[key] : 0.95;
  // Part of the standing hit volume peeks above the cover line.
  ch.coverHittable = top < (ch.height || 1.9) * 0.9;
}
// Short recovery hold after a fast cover action.
const COVER_TAKE_TIME_BONUS = 0.32;
const _crouchQ = new THREE.Quaternion();
const _crouchX = new THREE.Vector3(1, 0, 0);
function rotateBoneWorld(bone, axis, angle) {
  if (!bone || !bone.parent || Math.abs(angle) < 1e-6) return;
  const q = bone.getWorldQuaternion(new THREE.Quaternion())
    .premultiply(new THREE.Quaternion().setFromAxisAngle(axis, angle));
  bone.quaternion.copy(bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)).normalize();
  bone.updateMatrixWorld(true);
}
function crouchIdleBase(rig) {
  if (rig._crouchIdleBase) return rig._crouchIdleBase;
  const base = { q: new Map(), pelvisPos: null };
  if (rig.actions.Idle) {
    const clip = rig.actions.Idle.getClip();
    for (const nm of ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'spine_01']) {
      const tr = clip.tracks.find((t) => t.name === nm + '.quaternion');
      if (tr && tr.values && tr.values.length >= 4) {
        base.q.set(nm, new THREE.Quaternion(tr.values[0], tr.values[1], tr.values[2], tr.values[3]).normalize());
      }
    }
    const pt = clip.tracks.find((t) => t.name === 'pelvis.position');
    if (pt && pt.values && pt.values.length >= 3) {
      base.pelvisPos = new THREE.Vector3(pt.values[0], pt.values[1], pt.values[2]);
    }
  }
  rig._crouchIdleBase = base;
  return base;
}

function crouchV5(rig, b, kk) {
  rig.root.updateMatrixWorld(true);
  const spine = b.spine_01;
  if (kk <= 0.001) {
    if (spine && rig._crouchSpineOn) {
      const ib = crouchIdleBase(rig);
      const q = ib.q.get('spine_01');
      if (q) spine.quaternion.copy(q);
      rig._crouchSpineOn = false;
      rig.root.updateMatrixWorld(true);
    }
    return;
  }
  const ke = kk * kk * (3 - 2 * kk);
  const live = 1 - ke;
  const base = crouchIdleBase(rig);
  // Blend the canonical Idle stance into the live clip pose as coverK goes
  // down. At full crouch the lower body is fixed to that stance (so Idle's
  // own leg sway cannot bob the crouch), and when standing it is pure clip.
  for (const nm of ['thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', 'spine_01']) {
    const bone = b[nm], bq = base.q.get(nm);
    if (!bone || !bq) continue;
    const cur = bone.quaternion.clone();
    bone.quaternion.copy(bq).slerp(cur, live);
  }
  if (spine) rig._crouchSpineOn = true;
  if (base.pelvisPos) b.pelvis.position.copy(base.pelvisPos).lerp(b.pelvis.position.clone(), live);
  rig.root.updateMatrixWorld(true);

  const rootQ = rig.root.getWorldQuaternion(new THREE.Quaternion());
  const axisX = new THREE.Vector3(1, 0, 0).applyQuaternion(rootQ).normalize();
  const sole = () => Math.min(
    b.ball_l ? b.ball_l.getWorldPosition(new THREE.Vector3()).y : Infinity,
    b.ball_r ? b.ball_r.getWorldPosition(new THREE.Vector3()).y : Infinity,
  );
  const baseSole = sole();
  // Deep grounded squat: thighs fold forward, shins fold back, feet stay
  // level and directly under the hips instead of the old raw-name no-op.
  const A = 1.5 * ke, B = 2.7 * ke;
  for (const side of ['l', 'r']) rotateBoneWorld(b['thigh_' + side], axisX, -A);
  for (const side of ['l', 'r']) rotateBoneWorld(b['calf_' + side], axisX, B);
  for (const side of ['l', 'r']) rotateBoneWorld(b['foot_' + side], axisX, -(B - A));
  rig.root.updateMatrixWorld(true);
  const lift = Math.max(0, sole() - baseSole);
  const pelvis = b.pelvis;
  const pw = pelvis.getWorldPosition(new THREE.Vector3());
  pw.y -= lift;
  pelvis.parent.updateMatrixWorld(true);
  pelvis.parent.worldToLocal(pw);
  pelvis.position.copy(pw);
  rig.root.updateMatrixWorld(true);
  // Hunch the whole upper body at the waist; the aim solver owns the
  // spine/neck/head above this joint, so keep that chain untouched here.
  if (spine) rotateBoneWorld(spine, axisX, 0.72 * ke);
  rig.root.updateMatrixWorld(true);
}

// Real crouch: bend knees, drop the hips and hunch the spine. No rig scaling.
export function applyCoverCrouch(p, k) {
  const rig = p && p.rig, b = rig && rig.bones;
  if (!b) return;
  const kk = clamp(k || 0, 0, 1);
  if (rig.crouch && kk>0.001) {
    const t=kk*(rig.crouch.length-1), a=rig.crouch[Math.floor(t)], z=rig.crouch[Math.ceil(t)], f=t-Math.floor(t);
    const blend=Math.min(1,kk*5);
    for(const n of Object.keys(a.q)) {
      if(b[n]) b[n].quaternion.slerp(a.q[n].clone().slerp(z.q[n],f),blend);
    }
    b.pelvis.position.lerp(a.pelvis.clone().lerp(z.pelvis,f),blend);
    rig.root.updateMatrixWorld(true);
    return;
  }
  if (rig.crouch) return; // mixer already restored the standing pose
  if (b.pelvis && b.thigh_l && b.calf_l && b.foot_l) {
    crouchV5(rig, b, kk);
    return;
  }
  if (!b.hips) return;
  if (kk <= 0.001) return;
  const ms = (rig.model && rig.model.scale.x) || 1;
  const hWorld = p.height || 1.8 * CHAR_SCALE;
  const nh = hWorld / (1.8 * CHAR_SCALE);
  const coverH = p.coverTop > 0 ? p.coverTop : 1.04;
  // Drop deeper behind low desks/cars so the head stays under the lip; no
  // nonuniform scaling -- the knees and spine take the whole crouch.
  const drop = Math.max(0.72 * nh, hWorld - coverH - 0.06);
  b.hips.position.y -= (drop * kk) / Math.max(0.01, ms);
  const pose = [[b.upperlegl, -1.15], [b.upperlegr, -1.15], [b.lowerlegl, 2.1], [b.lowerlegr, 2.1], [b.torso, 0.38]];
  for (const [bone, angle] of pose) {
    if (!bone) continue;
    _crouchQ.setFromAxisAngle(_crouchX, angle * kk);
    bone.quaternion.multiply(_crouchQ);
  }
}
// Lean the upper body around the cover edge and, while out of cover, publish
// the exposed head/chest hit volumes. Shared by the game loop and the peek bench.
// A peek is an additive offset on ONE joint, applied to this frame's
// animated pose. Restore it before mixer/crouch evaluation; the weapon IK
// owns the upper spine, neck and arms, so never roll those a second time.
export function restorePeekPose(rig) {
  const prev=rig && rig._peekPose;
  if (!prev) return;
  const b=rig.bones.spine_01;
  if(b && b.quaternion.angleTo(prev.applied)<1e-4)b.quaternion.copy(prev.base);
  rig._peekPose=null;
}
export function applyPeekPose(p) {
  if(!p)return;
  const rig=p.rig,b=rig&&rig.bones;
  p.peekHit=null;
  if(!b||!b.spine_01)return;
  restorePeekPose(rig);
  if(p.coverState!=='cover'||!p.peekStyle)return;
  const lean=clamp(p.coverLean||0,-.54,.54);
  if(Math.abs(lean)>1e-4){
    const base=b.spine_01.quaternion.clone();
    const axis=new THREE.Vector3(0,0,1).applyQuaternion(rig.root.getWorldQuaternion(new THREE.Quaternion())).normalize();
    rotateBoneWorld(b.spine_01,axis,-lean);
    rig._peekPose={base,applied:b.spine_01.quaternion.clone()};
  }
  rig.root.updateMatrixWorld(true);
  if((p.popUp||p.coverMotion)&&b.head&&b.spine_02&&b.spine_03){
    const head=b.head.getWorldPosition(new THREE.Vector3());head.y+=p.height*.045;
    const chest=b.spine_03.getWorldPosition(new THREE.Vector3()).lerp(b.spine_02.getWorldPosition(new THREE.Vector3()),.35);
    p.peekHit={head,torso:chest,headR:p.height*.115,bodyR:p.height*.18,coverX:p.coverX,coverZ:p.coverZ,coverY:p.coverY||0,coverTop:p.coverTop,coverFront:p.coverFront||.95,coverWidth:isPillarCover(p)?.52:Math.max(.52,coverPeekSide(p)-.54)};
  }
}

const BOSS_COVER_TAKE_TIME_BONUS = 0.45;
function coverTimeBonus(ch) {
  return ch && ch.role === 'boss' && ch.bossBattle ? BOSS_COVER_TAKE_TIME_BONUS : COVER_TAKE_TIME_BONUS;
}
function coverHideDelay(ch, base) {
  return Math.max(0.05, base || 0.05) + coverTimeBonus(ch);
}
function placeRig(ch) {
  const root = ch && ch.rig && ch.rig.root;
  const pos = root && root.position;
  if (!pos) return;
  if (typeof pos.set === 'function') pos.set(ch.x, ch.y || 0, ch.z);
  else { pos.x = ch.x; pos.y = ch.y || 0; pos.z = ch.z; }
}
function syncWaitPeek() {
  // Kept as a reset hook only: enemies no longer stall until the next peek.
  for (const c of S.chars || []) if (c.waitPeek) c.waitPeek = false;
}
function initBossCoverMeta(ch) {
  const cv = Array.isArray(ch.bossCovers) && ch.bossCovers.length ? ch.bossCovers[0] : null;
  ch.bossCoverIdx = 0;
  if (cv) {
    ch.coverX = cv.x; ch.coverY = Number.isFinite(cv.y) ? cv.y : (ch.y || 0); ch.coverZ = cv.z;
    ch.coverGroup = cv.group || ch.coverGroup;
    ch.peekX = Number.isFinite(cv.peekX) ? cv.peekX : cv.x;
    ch.peekZ = Number.isFinite(cv.peekZ) ? cv.peekZ : cv.z;
    ch.peekSide = cv.peekSide || 1;
    ch.popCycle = true; ch.hasCover = true;
    setCoverMeta(ch);
  } else {
    ch.coverTop = 0; ch.coverHittable = false; ch.popCycle = false; ch.hasCover = false;
    ch.coverX = ch.x; ch.coverY = ch.y || 0; ch.coverZ = ch.z;
  }
  // Bosses start exposed at their first cover, then break/hide/pop on hits.
  ch.bossWaitingClear = false;
  ch.coverState = 'exposed'; ch.popUp = true; ch.hidden = false; ch.coverK = 0; ch.coverLean=0; ch.peekStyle=null;
  return !!cv;
}
// Choose where the next peek comes from: pillars only open left/right; low
// barricades pop over the top or step out either side.
// Score a candidate peek point against the live wide camera: <= 1 means the
// whole visible body stays inside the frame. Used to keep pop-outs off edges.
// Project cover choices from the same full lean used for rendering, even when
// the player is reloading. Keep actual fire and hit tests on the live camera.
const peekCamera=new THREE.PerspectiveCamera();
const peekPoint=new THREE.Vector3();
function combatView(){
  const r=S.road,i=r?.idx;
  if(!wideCam||!r||r.moving||r.push||S.rail||S.wave?.mode!=='vcop'||!r.stops[i]||!r.looks[i])return wideCam;
  const cam=r.stops[i],look=r.looks[i],pillar=S.peekKind==='pillar';
  const side=S.peekSide||1;
  const cached=r.peekFrame;
  if(cached&&cached.cam===cam&&cached.look===look&&cached.pillar===pillar&&cached.side===side&&cached.aspect===wideCam.aspect&&cached.i===i)return peekCamera;
  const frame=rushViews(cam,look,side,pillar?PEEK_PILLAR_SHIFT:PEEK_BARRICADE_SHIFT,pillar?.22:.32,VCOP_FOV,wideCam.aspect);
  const L=S.wave.arcadeLayout;
  const base=fitWideFov(VCOP_FOV,wideCam.aspect);
  const fov=encounterFov(frame,base,L,i,r.advancedAt===i);
  peekCamera.copy(wideCam,false);
  peekCamera.fov=fov;peekCamera.updateProjectionMatrix();
  peekCamera.position.copy(frame.views[2]);
  peekCamera.up.set(0,1,0);
  peekCamera.lookAt(peekPoint.copy(peekCamera.position).add(frame.f));
  peekCamera.updateMatrixWorld(true);
  r.peekFrame={cam,look,side,pillar,aspect:wideCam.aspect,i};
  return peekCamera;
}
function postInFrame(p){
  const camera=combatView();
  if(!camera)return true;
  peekPoint.set(p.peekX??p.x,p.y+1.45,p.peekZ??p.z).project(camera);
  return Math.abs(peekPoint.x)<.92&&Math.abs(peekPoint.y)<.9&&Math.abs(peekPoint.z)<1;
}

function peekScreenCost(ch, x, z) {
  const camera=combatView();
  if (!wideCam) return 0;
  const baseY = ch.y || 0, h = ch.height || 1.8 * CHAR_SCALE;
  let worst = 0;
  for (const f of [0.24, 0.56, 0.86]) {
    _v2.set(x, baseY + h * f, z).project(camera);
    if (_v2.z <= -1 || _v2.z >= 1) return 99;
    worst = Math.max(worst, Math.abs(_v2.x) / 0.94, Math.abs(_v2.y) / 0.95);
  }
  return worst;
}

function streetScan(){
  const L=S.wave?.arcadeLayout;
  if(!L?.bay||!scene?.userData.streetShell)return null;
  const data=scene.userData,key=[S.road?.idx,S.road?.advancedAt,data.shellRevision].join('/');
  if(key!==data.scanKey){
    data.scanKey=key;
    data.scan=scanScene(scene,combatView().position);
  }
  return data.scan;
}

export function chooseCoverPeek(ch) {
  if(S.wave?.linkedRoof&&ch.coverGroup==='vc-barrier'){
    ch.peekX=ch.coverX;ch.peekZ=ch.coverZ;ch.peekK=0;ch.peekLeanTarget=0;ch.peekStyle='high';return;
  }
  if(ch.roofPost){
    ch.peekK=0;ch.peekStyle=ch.roofPost.tall?'lean':'high';
    ch.peekLeanTarget=ch.roofPost.tall?ch.roofPost.side*.18:0;
    return;
  }
  if(ch.carPost){ch.peekK=0;ch.peekLeanTarget=0;ch.peekStyle='low';return;}
  if(ch.upperPost)return postPeek(ch);
  const cx = Number.isFinite(ch.coverX) ? ch.coverX : ch.x;
  const cz = Number.isFinite(ch.coverZ) ? ch.coverZ : ch.z;
  const cam = S.wave?.airborne?CAM_V:playerViewPoint();
  const dx = cx - cam.x, dz = cz - cam.z;
  const dl = Math.hypot(dx, dz) || 1;
  const rx = -dz / dl, rz = dx / dl;
  const candidates = [];
  const tall = isPillarCover(ch);
  const add = (side, style, bias, wider=false) => {
    // Edge peeks move the hips only a little; the spine bends around the
    // remaining distance. Feet and most of the legs stay behind the prop.
    const off = style === 'lean' ? (tall ? (wider ? (S.wave?.arcadeLayout?.street ? .81 : .43) : .33) : Math.min(wider?.68:.43,coverPeekSide(ch)*(wider?.52:.31))) : 0;
    const x = cx + rx * side * off, z = cz + rz * side * off;
    const layout = S.wave && (S.wave.arcadeLayout||S.wave.missionLayout);
    if (layout && side) {
      const f = vcopFloorAt(layout,x,z,0.2);
      if (!f || Math.abs(f.y-(ch.coverY||0))>0.3) return;
    }
    // Gentle distributed lean (applyPeekPose bends the spine); the sightline
    // follows the head while the hips stay inside the pillar silhouette.
    const lean = style === 'lean' ? side * (tall ? (wider?.53:.47) : .23) : 0;
    const k = tall ? 0 : layout?.street ? .09 : style === 'lean' ? 0.37 : style === 'high' ? 0.10 : 0.42;
    const reach=tall?Math.sin(lean)*(ch.height||1.8)*.43:lean*.35;
    const cost=peekScreenCost(ch,x+rx*reach,z+rz*reach)+bias;
    const eye={x:x+rx*reach,y:(ch.coverY||ch.y||0)+(ch.height||1.8)*(.91-.24*k),z:z+rz*reach};
    const view=combatView(),scan=streetScan();
    const clear=scan?visibleSample(scan,view,eye)&&visibleSample(scan,view,{...eye,y:eye.y-.28}):seesPlayerFrom(eye,view?.position);
    candidates.push({side,x,z,cost,style,k,lean,clear});
  };
  const side = ch.peekSide ? -ch.peekSide : Math.random()<0.5 ? -1:1;
  if (tall) {
    add(side,'lean',0);add(-side,'lean',0.02);
  } else {
    const pref=sniperHabit(ch)?.peek;
    const roll=Math.random()<.72&&pref ? ({low:.2,lean:.55,high:.9})[pref] : Math.random();
    if(roll<0.43){add(0,'low',0);add(side,'lean',0.03);add(-side,'lean',0.04);}
    else if(roll<0.72){add(side,'lean',0);add(-side,'lean',0.02);add(0,'low',0.05);}
    else {add(0,'high',0);add(side,'lean',0.02);}
  }
  if(!sniperUnalerted()||S.wave?.mode==='vcop'){
    if(!tall)add(0,'high',.12);
    add(side,'lean',.13,true);add(-side,'lean',.15,true);
  }
  let best=candidates[0] || {side:0,x:cx,z:cz,cost:99,style:'low',k:0.15,lean:0};
  if(S.wave?.arcadeLayout?.street&&tall){
    // Require shoulder clearance before preferring the shallower lean.
    for(const c of candidates)if(Math.hypot(c.x-cx,c.z-cz)<.45)c.cost+=.32;
  }
  const viable=candidates.filter(c=>c.clear&&c.cost<=1);
  if(viable.length)best=viable.sort((a,b)=>(a.cost+(a.side===ch.peekSide&&a.style===ch.peekStyle? .08:0))-(b.cost+(b.side===ch.peekSide&&b.style===ch.peekStyle? .08:0)))[0];
  else best=candidates.sort((a,b)=>(a.cost+(a.clear?0:2))-(b.cost+(b.clear?0:2)))[0]||best;
  ch.peekBlocked=!best.clear;
  ch.peekSide=best.side;ch.peekX=best.x;ch.peekZ=best.z;
  ch.peekStyle=best.style;ch.peekK=best.k;ch.peekLeanTarget=best.lean;
}

export function beginCoverTransition(ch,x,z,targetK,lean=0) {
  const distance=Math.hypot(x-ch.x,z-ch.z);
  const ducking=!ch.popUp;
  const duration=isPillarCover(ch)?(ducking?.38:.52):Math.max(ducking?0.11:0.19, distance/(ducking?7.8:4.8));
  ch.coverMotion={x0:ch.x,z0:ch.z,x1:x,z1:z,
    k0:clamp(ch.coverK||0,0,1),k1:targetK,
    l0:ch.coverLean||0,l1:lean,elapsed:0,duration,
    leanDur:Math.max(duration, ducking?0.14:0.23)};
}
export function stepCoverTransition(ch,dt) {
  const m=ch.coverMotion;if(!m)return;
  m.elapsed+=dt;
  const t=clamp(m.elapsed/m.duration,0,1),e=t*t*(3-2*t);
  ch.x=m.x0+(m.x1-m.x0)*e;ch.z=m.z0+(m.z1-m.z0)*e;
  ch.coverK=m.k0+(m.k1-m.k0)*e;
  const lt=clamp(m.elapsed/(m.leanDur||m.duration),0,1),le=lt*lt*(3-2*lt);
  ch.coverLean=m.l0+(m.l1-m.l0)*le;
  if(t>=1 && lt>=1)ch.coverMotion=null;
}

function elevatedVcopGuard(ch) { return S.wave?.mode === 'vcop' && !!ch.upperPost && ch.role !== 'boss'; }

export function popFromCover(ch) {
  if(ch.openingHidden)return;
  chooseCoverPeek(ch);
  ch.coverState = 'cover';
  ch.popUp = true;
  // Leave coverK to the pose tick so pillars/side-peeks slide out of cover
  // smoothly instead of snapping to the peek point on the first frame.
  beginCoverTransition(ch, ch.peekX, ch.peekZ, ch.peekK || 0, ch.peekLeanTarget || 0);
  setCharHidden(ch, false);
  ch.kick = 0;
  ch.inDanger = false;
  ch.reactT = 0;
  if(elevatedVcopGuard(ch)) ch.upperExposeUntil = S.clock + 4;
  if (ch.role === 'boss' && (ch.bossBattle||ch.rpgBoss)) {
    const sniperBoss = !!(S.wave && S.wave.mode === 'sniper');
    const wait = ch.rpgBoss?rocketLockSeconds(ch,'sniper'):sniperBoss ? BOSS_POST_PEEK_AIM : VCOP_BOSS_AIM;
    ch.aimT = wait;
    ch.aimAgain = wait;
    if(sniperBoss)ch.aimWait = ch.rpgBoss?.25:nextAimDelay(ch);
    ch.vcopAimOn = false;
  } else if (S.wave?.mode !== 'vcop') {
    ch.aimWait = S.wave?.mode==='sniper'&&S.sniperAwake?.15+Math.random()*.35:nextAimDelay(ch);
  }
  // A pop-out always buys the player at least one full second of aim tell,
  // resetting a near-empty fuse up to 1.0s rather than stacking time onto it.
  ch.aimT = Math.max(Number.isFinite(ch.aimT) ? ch.aimT : 1.0, 1.0);
  if (ch.rig) setAnim(ch.rig, 'Idle');
}

export function duckIntoCover(ch, baseDelay) {
  if(ch.openingHidden||ch.surveyedRoof&&!ch.hasCover)return;
  if(elevatedVcopGuard(ch) && !ch.hidden && S.clock < (ch.upperExposeUntil ?? -Infinity)) { ch.popT=Math.max(ch.popT||0,.3); return; }
  releaseAimSlot(ch);
  ch.walk=null;
  ch.coverState = 'cover';
  ch.popUp = false;
  beginCoverTransition(ch, Number.isFinite(ch.coverX) ? ch.coverX : ch.x,
    Number.isFinite(ch.coverZ) ? ch.coverZ : ch.z, 1);
  setCharHidden(ch, true);
  ch.popT = elevatedVcopGuard(ch) ? .45 + Math.random()*.3 : coverHideDelay(ch, baseDelay);
  ch.peekStyle = ch.peekStyle || 'low';
  ch.reactT = 0;
  if (ch.role === 'boss' && (ch.bossBattle||ch.rpgBoss)) {
    ch.aimT = ch.bossShootTime || BOSS_SHOOT_TIME;
    ch.aimAgain = ch.bossShootTime || BOSS_SHOOT_TIME;
    ch.inDanger = false;
    ch.vcopAimOn = false;
  } else {
    if(S.wave?.mode==='vcop')resetVcopAim(ch);
    else ch.aimWait = nextAimDelay(ch);
  }
  if (ch.rig) {
    setAnim(ch.rig, 'Idle');
  }
}

// Polyline move used by bosses: waypoints with cumulative lengths so the boss
// can run a nav-planned route around cover and through stair corridors.
function pathMove(pts, dur) {
  const list = (Array.isArray(pts) && pts.length >= 2) ? pts.map((p) => ({ x: p.x, y: p.y || 0, z: p.z, plant:p.plant,vault:p.vault })) : null;
  if (!list) return null;
  const cum = [0];
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    cum.push(cum[i - 1] + Math.hypot(b.x - a.x, (b.y || 0) - (a.y || 0), b.z - a.z)*(a.vault!=null&&b.vault!=null&&b.vault>a.vault&&b.vault-a.vault<=.11?1.65:1));
  }
  const a = list[0], b = list[list.length - 1];
  return {
    pts: list, cum, len: cum[cum.length - 1],
    x0: a.x, y0: a.y || 0, z0: a.z, x1: b.x, y1: b.y || 0, z1: b.z,
    t: 0, dur: Math.max(0.05, dur),
  };
}
export function stepAlongPath(p, mv, ease) {
  const pts = mv && mv.pts;
  if (!Array.isArray(pts) || pts.length < 2) return null;
  const target = clamp(ease, 0, 1) * mv.len;
  let idx = 1;
  while (idx < pts.length - 1 && target > mv.cum[idx]) idx++;
  const a = pts[idx - 1], b = pts[idx];
  const seg = Math.max(1e-5, mv.cum[idx] - mv.cum[idx - 1]);
  const f = clamp((target - mv.cum[idx - 1]) / seg, 0, 1);
  p.x = a.x + (b.x - a.x) * f;
  p.y = (a.y || 0) + ((b.y || 0) - (a.y || 0)) * f;
  p.z = a.z + (b.z - a.z) * f;
  p.vaultPhase=ease<1&&a.vault!=null&&b.vault!=null&&b.vault>a.vault&&b.vault-a.vault<=.11?a.vault+(b.vault-a.vault)*f:null;
  p.plant=p.vaultPhase!=null?a.plant:null;
  if(p.vaultPhase!=null)p.vaultYaw=Math.atan2(b.x-a.x,b.z-a.z);
  return { dx: b.x - a.x, dz: b.z - a.z };
}
// Apply after weapon IK. Keep the right hand on the weapon and plant
// the free hand at one fixed point while the feet sweep across the body.
function sideVault(p){
  if(!p.plant||p.vaultPhase==null)return;
  const {root,bones:b}=p.rig,t=p.vaultPhase;
  if(!b.hand_l||!b.pelvis)return;
  const k=Math.sin(Math.PI*t)**2,side=new THREE.Vector3(Math.cos(p.vaultYaw),0,-Math.sin(p.vaultYaw));
  const fwd=new THREE.Vector3(Math.sin(p.vaultYaw),0,Math.cos(p.vaultYaw));
  root.position.y-=.46*k;
  root.updateMatrixWorld(true);
  const pos=o=>o.getWorldPosition(new THREE.Vector3());
  const palm=new THREE.Vector3().copy(p.plant);palm.y+=.035;
  const shoulder=pos(b.upperarm_l);
  const reach=shoulder.distanceTo(pos(b.lowerarm_l))+pos(b.lowerarm_l).distanceTo(pos(b.hand_l));
  const contact=Math.min(1,k*1.35);
  root.position.addScaledVector(palm.clone().sub(shoulder).normalize(),contact*Math.max(0,shoulder.distanceTo(palm)-reach*.97));
  root.updateMatrixWorld(true);
  for(const leg of ['l','r']){
    const hip=b['thigh_'+leg],foot=b['foot_'+leg];
    if(!hip||!foot)continue;
    const target=pos(hip).addScaledVector(side,leg==='l'?-.56:-.75).addScaledVector(fwd,leg==='l'?.38:-.12);
    target.y=p.plant.y+.21+(leg==='l'?.12:0);
    solveArm(hip,b['calf_'+leg],foot,pos(foot).lerp(target,Math.min(1,k*1.65)),side.clone().negate().add(fwd));
  }
  solveArm(b.upperarm_l,b.lowerarm_l,b.hand_l,pos(b.hand_l).lerp(palm,contact),side);
}
function vcopNavExtras() {
  return (scene && scene.userData && Array.isArray(scene.userData.vcopNavObstacles))
    ? scene.userData.vcopNavObstacles : [];
}
function bossRoutePoints(fromX, fromY, fromZ, toX, toY, toZ) {
  if (S.wave && (S.wave.arcadeLayout||S.wave.missionLayout)) {
    const pts = (S.wave.mode==='vcop'?planVcopVaultPath:planVcopPath)(S.wave.arcadeLayout||S.wave.missionLayout,
      { x: fromX, y: fromY || 0, z: fromZ }, { x: toX, y: toY || 0, z: toZ }, vcopNavExtras());
    if (pts && pts.length >= 2) return pts;
    return null;
  }
  return sniperNavPath(S.wave?.location,{x:fromX,y:fromY||0,z:fromZ},{x:toX,y:toY||0,z:toZ});
}

// Boss cover shift: damage cancels aim once, the boss runs to the next cover
// anchor, ducks/hides there, then pops out again to restart its aim countdown.
// Hits during the run or while hidden do not start a second chained shift.
function beginBossCoverShift(ch) {
  if(ch.openingHidden)return false;
  if (!ch || ch.role !== 'boss' || !(ch.bossBattle||ch.rpgBoss||ch.ionBoss) || ch.down || ch.escaped || ch.bossRetreating) return false;
  if (ch.bossMove || ch.coverMotion || ch.runT>0 || (ch.bossNavAfter||0)>S.clock) return false;
  if (!(ch.coverState === 'exposed' || (ch.coverState === 'cover' && ch.popUp && !ch.hidden))) return false;
  const covers = Array.isArray(ch.bossCovers) ? ch.bossCovers : null;
  if (!covers || covers.length < 2) return false;
  // Bosses never shorten their post-peek aim tell with cover switches.
  if(ch.rpgBoss){ch.bossShootTime=rocketLockSeconds(ch,'sniper');}
  else if (S.wave && S.wave.mode === 'sniper') {
    ch.bossShootTime = BOSS_POST_PEEK_AIM;
  } else {
    ch.bossShootTime = VCOP_BOSS_AIM;
  }
  let nextIdx = (Number.isFinite(ch.bossCoverIdx) ? ch.bossCoverIdx : 0) + 1;
  if (nextIdx >= covers.length) nextIdx = 0;
  if (nextIdx === ch.bossCoverIdx) nextIdx = (nextIdx + 1) % covers.length;
  if(S.wave?.mode==='vcop'){for(let k=0;k<covers.length-1;k++){const v=covers[nextIdx];if(nextIdx!==ch.bossCoverIdx&&seesPlayerFrom(new THREE.Vector3(v.peekX??v.x,(v.y||0)+1.5,v.peekZ??v.z)))break;nextIdx=(nextIdx+1)%covers.length;}}
  if(ch.rival==='flank'&&S.wave?.mode==='vcop'){
    const cam=playerViewPoint(),look=S.road?.looks?.[S.road.idx];
    if(look){
      const lateral=q=>(q.x-cam.x)*(look.z-cam.z)-(q.z-cam.z)*(look.x-cam.x);
      const opposite=covers.findIndex(v=>lateral(v)*lateral(ch)<0&&seesPlayerFrom(new THREE.Vector3(v.peekX??v.x,(v.y||0)+1.5,v.peekZ??v.z)));
      if(opposite>=0)nextIdx=opposite;
    }
  }
  const next = covers[nextIdx];
  if (!next) return false;
  const ny = Number.isFinite(next.y) ? next.y : (ch.y || 0);
  const runSpeed = Math.min(ch.bossRunSpeed || BOSS_RUN_SPEED,3.8);
  ch.bossNavAfter=S.clock+.8;
  const route = bossRoutePoints(ch.x, ch.y || 0, ch.z, next.x, ny, next.z);
  if(route?.length){
    // Navigation can snap start and end to walkable cells. Never snap the actor.
    const first=route[0],last=route.at(-1);
    if(Math.hypot(first.x-ch.x,first.z-ch.z)>.01)route.unshift({x:ch.x,y:ch.y||0,z:ch.z});
    if(Math.hypot(last.x-next.x,last.z-next.z)>.01)route.push({x:next.x,y:ny,z:next.z});
  }
  if (!route) { duckIntoCover(ch,0.25); return true; }
  ch.bossCoverIdx = nextIdx;
  let runDist = 0;
  for (let i = 1; i < route.length; i++) {
    runDist += Math.hypot(route[i].x - route[i - 1].x, (route[i].y || 0) - (route[i - 1].y || 0), route[i].z - route[i - 1].z);
  }
  ch.bossMove = pathMove(route, Math.max(0.75, runDist / runSpeed));
  if(route.some(p=>p.vault!=null))ch.bossMove.dur=Math.max(.75,ch.bossMove.len/runSpeed);
  ch.bossMove.delay=.24;
  ch.runPath=null;ch.runT=0;ch.pose='stand';ch.motionPos={x:ch.x,z:ch.z};
  releaseAimSlot(ch);
  ch.coverX = next.x; ch.coverY = ny; ch.coverZ = next.z;
  ch.coverGroup = next.group || ch.coverGroup;
  ch.peekX = Number.isFinite(next.peekX) ? next.peekX : next.x;
  ch.peekZ = Number.isFinite(next.peekZ) ? next.peekZ : next.z;
  ch.peekSide = next.peekSide || 1;
  setCoverMeta(ch);
  ch.coverMotion = null;
  ch.coverLean=0;ch.peekStyle=null;ch.peekHit=null;
  ch.coverState = 'run';
  ch.popUp = true;
  ch.hidden = false;
  ch.coverK = 0;
  ch.walk = null; ch.off = 0; ch.reactT = 0;
  ch.aimT = ch.bossShootTime || BOSS_SHOOT_TIME;
  ch.aimAgain = ch.bossShootTime || BOSS_SHOOT_TIME;
  ch.inDanger = false;
  ch.vcopAimOn = false;
  if (ch.rig) {
    ch.rig.root.visible = true;
    setAnim(ch.rig, 'Run');
  }
  return true;
}
const COVER_BODY_GEO = new THREE.BoxGeometry(1.65, 1.0, 0.42);
const COVER_TOP_GEO = new THREE.BoxGeometry(1.74, 0.08, 0.5);
const COVER_BODY_MAT = new THREE.MeshStandardMaterial({ color: 0x232c36, roughness: 0.8, metalness: 0.32 });
const COVER_TOP_MAT = new THREE.MeshStandardMaterial({ color: 0x3c4a5a, roughness: 0.62, metalness: 0.38 });

// ---------- state ----------
const S = {
  phase: 'loading',
  ready: false,
  seedStr: '',
  seed: 0,
  contract: null,
  contractIdx: 0,
  stage: 0,
  waveIdx: 0,
  wave: null,
  location: 'avenue',
  pendingStage: 0,
  route: 'a',
  difficulty: 'normal',
  routeMult: 1,
  chars: [],
  walkGroups: {},
  targetsTotal: 0,
  targetsDown: 0,
  targetsEscaped: 0,
  captorsTotal: 0,
  captorsDown: 0,
  bomb: null,
  bombGroup: null,
  bombGlowMat: null,
  bombT: 0,
  bombActive: false,
  bombDone: false,
  waveRescued: false,
  waveRescues: 0,
  waveBombs: 0,
  rescues: 0,
  bombs: 0,
  timeLeft: 0,
  timeMax: 96,
  weapon:'pistol', arcadeWeapon:'pistol', reserves:{smg:0,shotgun:0,dmr:0}, standardMags:{pistol:MAG_SIZE,rifle:SNIPER_MAG_SIZE},
  fireCooldown:0, triggerHeld:null, ammoAwarded:new Set(),
  mag: MAG_SIZE,
  magSize: MAG_SIZE,
  reloadT: 0,
  score: 0,
  strikes: 0,
  cleared: 0,
  shots: 0,
  hits: 0,
  heads: 0,
  bestShot: 0,
  streak: 0,
  wind: 0,
  touchMode: false,
  quality: 'full',
  zoom: ZOOM_DEFAULT,
  dangerSoon: 99,
  pointer: { x: 0, y: 0 },
  touchStick: { active: false, primaryId: null },
  touchScopeOffset: TOUCH_OFFSET_DEFAULT,
  dir: new THREE.Vector3(0, -0.2, -1).normalize(),
  right: new THREE.Vector3(1, 0, 0),
  keys: Object.create(null),
  clock: 0,
  shot: null,
  effects: [],
  popups: [],
  banner: null,
  roundCallout: null,
  flash: 0,
  hurt: 0,
  mark: 0,
  markKind: 'good',
  transition: 0,
  transitionAction: null,
  resolveGate: false,
  resolveWait: 0,
  railPrep: null,
  pausedFrom: null,
  muted: false,
  best: 0,
  cssW: 1,
  cssH: 1,
  dpr: 1,
  lensR: 180,
  copyText: '',
  rangeNow: null,
  crowdGroup: null,
  vantageName: '',
  dangerKey: '',
  weather: 'clear',
  weatherInfo: null,
  rainMesh: null,
  fogBase: null,
  lightning: 0,
  lightningT: 5,
  hover: null,
  baseCam: { x: 0, y: 0, z: 0 },
  baseLook: { x: 0, y: 0, z: 0 },
  // rail-shooter mission state
  runOrder: [],
  rail: null,
  road: null,
  arcadeView: false,
  waveT: 0,
  // player cover: hold Space / the peek button to lean out from barricade or pillar
  peekKey: false,
  peekHold: false,
  peekVis: 0,
  peekKind: 'barricade',
  peekSide: 1,
  playerCover: null,
  playerCoverLabel: 'bus stop',
  peekingTouch: false,
  // scope recoil (offset from the mouse pointer, in css px)
  recoil: { x: 0, y: 0, vx: 0, vy: 0 },
  recoilHeat: 0,
  // last raw mouse position for zoom-scaled relative sniper aiming
  mouseAim: null,
  flashLight: null,
  fogColorBase: null,
  // arcade pass: tracers, shell casings, rail banking, time bonus, health drops
  tracers: [],
  shells: [],
  camRoll: 0,
  timeBonus: 0,
  medkitGroup: null,
  medkitGlowMat: null,
  medkitBaseY: 0,
  medkitDone: false,
  medkitActive: false,
  hostageT: 0,
  hostageWarned: false,
};

// ---------- runtime objects ----------
let stageEl, canvasEl, lensEl, fx;
// Include late Three.js model dependencies in the startup gate.
const loadingManager=THREE.DefaultLoadingManager;
let pendingResources=0;
const startResource=loadingManager.itemStart,endResource=loadingManager.itemEnd;
loadingManager.itemStart=url=>{pendingResources++;startResource.call(loadingManager,url)};
loadingManager.itemEnd=url=>{pendingResources=Math.max(0,pendingResources-1);endResource.call(loadingManager,url)};
let rendererW, rendererL, scene = null, wideCam, scopeCam, worldRef;
let composerW = null, composerL = null, renderPassW = null, renderPassL = null, bloomW = null, bloomL = null;
let WORLD_SCENES = {};
let VCOP_SCENES = {};
let CHASE_SCENE = null;
let CHASE_SCENES={};
let ui = {};
let music = null, dieSnd = null, reloadSnd = null;
const emptyVoices = [];
const playerReports={rifle:{file:'assets/audio/shot.ogg',voices:[],idx:0},pistol:{file:'assets/audio/player-pistol.mp3',voices:[],idx:0},shotgun:{file:'assets/audio/shotgun-report.wav',voices:[],idx:0},smg:{file:'assets/audio/smg-001.mp3',voices:[],idx:0},machinegun:{file:'assets/audio/smg-report.wav?v=sv108',voices:[],idx:0}};
const enemyShotPools = { assault: [], pistol: [], heavy: [], sniper: [], shotgun: [] };
const enemyShotIdx = { assault: 0, pistol: 0, heavy: 0, sniper: 0, shotgun: 0 };
let emptyVoiceIdx = 0;
let briefOpen = false;
let AC = null, master = null;
let lastTs = 0;

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _roadCam = new THREE.Vector3();
const _roadLook = new THREE.Vector3();
const _roadLook2 = new THREE.Vector3();
const _roadTo = new THREE.Vector3();

// ---------- audio ----------
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return AC; }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    AC = new Ctor();
    master = AC.createGain();
    master.gain.value = S.muted ? 0 : 0.225;
    master.connect(AC.destination);
    // +100% death sound: route oof.mp3 through a 2.0x gain node
    if (dieSnd && !dieSnd._boosted && AC.createMediaElementSource) {
      try {
        const src = AC.createMediaElementSource(dieSnd);
        const boost = AC.createGain();
        boost.gain.value = 2.0;
        src.connect(boost);
        // straight to the speakers: the 0.45 master bus is for synth tones, and
        // running oof.mp3 through it would halve the lift. 0.72 x 2.0 = 1.44 (+100%).
        boost.connect(AC.destination);
        dieSnd._boosted = true;
      } catch (e) { /* ignore */ }
    }
    // Decode the existing report if supported. The synthesized buffer is
    // ready immediately, so a missing file, codec or slow download cannot
    // swallow the first shot (or any later shots).
    for(const [kind,report] of Object.entries(playerReports)){
      if(!['shotgun','smg','machinegun'].includes(kind)){const wave=reportSamples(kind,AC.sampleRate);
      report.fallback=AC.createBuffer(1,wave.length,AC.sampleRate);
      report.fallback.getChannelData(0).set(wave);}
      fetch(report.file).then(r=>{if(!r.ok)throw Error('report unavailable');return r.arrayBuffer();})
        .then(bytes=>AC.decodeAudioData(bytes)).then(buf=>{if(buf&&buf.length)report.decoded=buf;}).catch(()=>{});
    }
  } catch (e) { AC = null; }
  return AC;
}
function playPlayerReport(kind){
  if(S.muted)return;
  const report=playerReports[kind];
  const web=()=>{
    if(S.muted||AC?.state!=='running'||!(report.decoded||report.fallback))return false;
    try{
      const src=AC.createBufferSource(), gain=AC.createGain();
      src.buffer=report.decoded||report.fallback;
      if(kind==='machinegun')src.playbackRate.value=.94+Math.random()*.065;
      gain.gain.value=kind==='smg'?2.55:kind==='machinegun'?1.18:report.decoded?1.55:2.25;
      src.connect(gain);gain.connect(master);src.start();
      return true;
    }catch(e){return false;}
  };
  if(web())return;
  // A native PCM voice also works where Web Audio is disabled or temporarily
  // suspended. Independent voices avoid resetting a still-playing report.
  const a=report.voices[report.idx++%report.voices.length];
  const retry=()=>{if(S.muted||!AC)return;AC.resume().then(web).catch(()=>{});};
  if(!a){retry();return;}
  try{a.pause();a.currentTime=0;a.volume=kind==='smg'?1:kind==='machinegun'?.82:.55;a.muted=false;Promise.resolve(a.play()).catch(retry);}
  catch(e){retry();}
}
function tone(freq, dur, type, gain, slideTo, delay) {
  if (!AC || S.muted) return;
  const t0 = AC.currentTime + (delay || 0);
  const osc = AC.createOscillator();
  const g = AC.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.03);
}
function sfxTick() { tone(720, 0.045, 'square', 0.03); }
function sfxBad(){noiseBurst(.28,.14,230,95);}
function sfxRescue() {
  tone(523.25, 0.18, 'triangle', 0.15);
  tone(659.25, 0.2, 'triangle', 0.14, null, 0.09);
  tone(783.99, 0.24, 'triangle', 0.14, null, 0.18);
  tone(1046.5, 0.36, 'triangle', 0.12, null, 0.27);
}
function sfxDefuse() {
  tone(392, 0.16, 'sine', 0.14);
  tone(523.25, 0.2, 'sine', 0.13, null, 0.1);
  tone(659.25, 0.34, 'sine', 0.12, null, 0.2);
}
function sfxBolt(){noiseBurst(.11,.08,2200,480);}
// Hostile fire uses its own real gunshot report, not the player's rifle and
// not layered synth buzz. A small round-robin pool covers simultaneous shots.
function sfxEnemyShot(kind = 'assault') {
  const k = enemyShotPools[kind] ? kind : 'assault';
  const pool = enemyShotPools[k];
  if (S.muted || !pool.length) return;
  const a = pool[enemyShotIdx[k]++ % pool.length];
  try {
    a.pause();
    a.currentTime = 0;
    a.volume = k === 'pistol' ? 0.62 : k === 'heavy' ? 0.72 : k === 'sniper' ? 0.85 : 0.8;
    a.playbackRate = 0.95 + Math.random() * 0.08;
    a.muted = false;
    a.play().catch(() => {});
  } catch (e) { /* ignore */ }
}
function noiseBurst(dur, gain, f0, f1) {
  if (!AC || S.muted) return;
  const t0 = AC.currentTime;
  const len = Math.max(1, Math.floor(AC.sampleRate * dur));
  const buf = AC.createBuffer(1, len, AC.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = AC.createBufferSource(); src.buffer = buf;
  const flt = AC.createBiquadFilter();
  flt.type = 'bandpass';
  flt.frequency.setValueAtTime(f0, t0);
  flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
  flt.Q.value = 0.9;
  const g = AC.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(flt); flt.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.02);
}
function sfxRail() { noiseBurst(1.5, 0.16, 150, 760); tone(68, 1.1, 'sine', 0.05, 118); }
// Barrel detonation: deep pitch-dropping boom, low-passed noise blast and a
// short debris crackle so it clearly reads bigger than a gunshot.
const explosionVoices=[];let explosionIdx=0;
function sfxExplosion(){
 if(S.muted||!explosionVoices.length)return;
 const a=explosionVoices[explosionIdx++%explosionVoices.length];
 try{a.pause();a.currentTime=0;a.volume=.88;a.playbackRate=.94+Math.random()*.09;a.muted=false;a.play().catch(()=>{});}catch(e){}
}
function startMusic() {
  if (S.muted || !music) return;
  try { music.play().catch(() => {}); } catch (e) { /* ignore */ }
}
function stopMusic() {
  if (!music) return;
  try { music.pause(); } catch (e) { /* ignore */ }
}
function playReloadSnd() {
  if (!reloadSnd || S.muted) return;
  try { reloadSnd.currentTime = 0; reloadSnd.play().catch(() => {}); } catch (e) { /* ignore */ }
}
// Dry-fire click when the trigger is pulled on an empty magazine.
function sfxEmpty() {
  if (S.muted || !emptyVoices.length) return;
  const a = emptyVoices[emptyVoiceIdx++ % emptyVoices.length];
  try {
    a.pause();
    a.currentTime = 0;
    a.volume = 0.82;
    a.playbackRate = 0.97 + Math.random() * 0.06;
    a.muted = false;
    a.play().catch(() => {});
  } catch (e) { /* ignore */ }
}
function specialWeapon(kind=S.weapon){return !!PLAYER_WEAPONS[kind]?.special;}
function canFlank(){
  return ['ifv','heliv'].includes(S.wave?.mechanicalEncounter)&&S.phase==='playing'&&!S.rail&&!peekHeld();
}
function switchAtEdge(x,width){
  if(!canFlank()||width<=0)return false;
  const margin=Math.min(width*.14,Math.max(44,width*.08));
  const side=x<=margin?-1:x>=width-margin?1:0;
  if(!side)return false;
  S.flank=S.flank===side?0:side;
  return true;
}
function standardLoadout(){return !!S.wave&&S.wave.mode!=='sniper'&&!S.wave.airSniper&&!S.wave.mountedGun;}
function syncWeaponMenu(){
  const menu=document.getElementById('weapon-select');
  if(!menu)return;
  menu.hidden=!!S.wave?.airSniper||!!S.wave?.mountedGun||!(S.wave?.mode!=='sniper'&&S.phase==='playing'&&!peekHeld()&&!S.rail&&!(S.road&&S.road.moving)&&(!S.shot||S.shot.resolved));
  const signature=[S.weapon,S.wave?.mode,S.reserves.smg,S.reserves.shotgun,S.reserves.dmr].join(':');
  if(menu.dataset.signature===signature)return;menu.dataset.signature=signature;
  for(const b of menu.querySelectorAll('[data-weapon]')){
    const k=b.dataset.weapon, special=specialWeapon(k);
    b.hidden=k==='rifle';
    b.disabled=special&&!S.reserves[k];
    b.setAttribute('aria-pressed',String(S.weapon===k));
    b.textContent=PLAYER_WEAPONS[k].label+(special?' · '+(practice||S.contract?.testMode?'∞':S.reserves[k]):'');
  }
}
function selectWeapon(kind,automatic=false){
  if(S.wave?.airSniper||S.wave?.mountedGun||kind===S.weapon||!canSwitchWeapon(S.wave?.mode,kind,S.reserves))return false;
  if(!automatic&&(S.phase!=='playing'||peekHeld()||S.rail||S.road?.moving||S.shot&&!S.shot.resolved))return false;
  if(kind==='rifle'&&S.wave?.mode!=='sniper'||specialWeapon(kind)&&!S.reserves[kind])return false;
  if(!specialWeapon())S.standardMags[S.weapon]=S.mag;
  S.weapon=kind;S.arcadeWeapon=kind;S.reloadT=0;S.triggerHeld=null;
  S.magSize=kind==='rifle'?SNIPER_MAG_SIZE:MAG_SIZE;
  S.mag=specialWeapon()?S.reserves[kind]:S.standardMags[kind];
  if(!specialWeapon()&&!peekHeld()&&S.mag<S.magSize)startReload();
  updateHud();return true;
}
function beginTrigger(id){if(S.triggerHeld===id)return;S.triggerHeld=id;fire();}
function endTrigger(id){if(S.triggerHeld===id)S.triggerHeld=null;}
function awardAmmo(ch){
  if(!ch?.isTarget||['contract','hostage','civilian'].includes(ch.role))return;
  const key=ammoRewardKey(S.contractIdx,S.waveIdx,ch.id);
  if(S.ammoAwarded.has(key))return;
  S.ammoAwarded.add(key);
  const drop=ammoDrop(Math.random,ch.role==='boss'||ch.role==='subboss'||ch.bossVehicle||ch.mountedGunner,standardLoadout());if(!drop)return;S.reserves[drop.weapon]+=drop.count;
  if(S.weapon===drop.weapon)S.mag=S.reserves[drop.weapon];
  const sc=worldToScreen(new THREE.Vector3(ch.x,(ch.y||0)+(ch.height||1.7),ch.z));
  addPopup(sc.x,sc.y+15,'+'+drop.count+' '+(drop.weapon==='dmr'?'DMR AMMO':drop.weapon==='smg'?'SMG AMMO':'SHELL'),'good',1.2);
}
function currentMagSize() {
  return S.magSize || magSizeForMode(S.wave && S.wave.mode);
}
function startReload() {
  if (specialWeapon() || S.reloadT > 0 || S.mag >= currentMagSize()) return;
  S.reloadT = RELOAD_TIME;
  playReloadSnd();
  updateHud();
}

// ---------- aiming helpers ----------
export function pointerDir(px, py, cssW, cssH, camera) {
  const nx = (px / cssW) * 2 - 1;
  const ny = 1 - (py / cssH) * 2;
  return new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
}

function aimPoint() {
  const r = S.recoil;
  return {
    x: clamp(S.pointer.x + r.x, 1, S.cssW - 1),
    y: clamp(S.pointer.y + r.y, 1, S.cssH - 1),
  };
}

function aimDir() {
  if (S.cssW < 4 || S.cssH < 4 || !wideCam) return _v.copy(S.dir);
  const a = aimPoint();
  return pointerDir(a.x, a.y, S.cssW, S.cssH, wideCam);
}

function worldToScreen(v) {
  _v2.copy(v).project(wideCam);
  return {
    x: (_v2.x * 0.5 + 0.5) * S.cssW,
    y: (-_v2.y * 0.5 + 0.5) * S.cssH,
  };
}

function dmrScope(){
  return S.weapon==='dmr'&&standardLoadout()&&S.phase==='playing'&&!S.rail&&!S.road?.moving&&!S.road?.push;
}
function syncScopeCamera(previewDMR=false) {
  if (!scopeCam) return;
  const spanFrac = (2 * S.lensR) / S.cssH;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(wideCam.getEffectiveFOV() / 2)) * spanFrac / (previewDMR||dmrScope()?PLAYER_WEAPONS.dmr.zoom:S.zoom);
  scopeCam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.01, tanHalf)));
  scopeCam.aspect = 1;
  scopeCam.position.copy(CAM_V);
  scopeCam.up.set(Math.sin(S.camRoll || 0), Math.cos(S.camRoll || 0), 0);
  scopeCam.lookAt(_v.copy(CAM_V).add(S.dir));
  scopeCam.updateProjectionMatrix();
  scopeCam.updateMatrixWorld(true);
}

// The local zero plane is the observation deck. The active roof can be
// over 100 metres below it, so use its centre for empty-sky HUD readings.
function sweepDepth(){
  const spot=S.relief?.stages[S.relief.index]?.look;
  return spot?Math.hypot(spot[0]-CAM_V.x,spot[1]-CAM_V.y,spot[2]-CAM_V.z):null;
}
function computeRange() {
  let best = null;
  for (const p of S.chars) {
    if (p.down || p.escaped || p.hidden) continue;
    const ph = p.height || 1.8 * CHAR_SCALE;
    const dx = p.x - CAM_V.x, dy = (p.y || 0) + ph * 0.55 - CAM_V.y, dz = p.z - CAM_V.z;
    const s = dx * S.dir.x + dy * S.dir.y + dz * S.dir.z;
    if (s < 2) continue;
    _v.set(dx, dy, dz).addScaledVector(S.dir, -s);
    if (_v.length() < ph * 0.53 && (!best || s < best.s)) best = { s, range: Math.hypot(dx, dy, dz) };
  }
  if (best) return best.range;
  if(S.wave?.sweep)return sweepDepth();
  if (S.dir.y < -0.02) {
    const sg = groundImpactDistance(CAM_V, S.dir);
    if (sg && sg < 180) return sg;
  }
  return null;
}

function aimDepth() {
  let best = null;
  for (const p of S.chars) {
    if (p.down || p.escaped || p.hidden) continue;
    const ph = p.height || 1.8 * CHAR_SCALE;
    const dx = p.x - CAM_V.x, dy = (p.y || 0) + ph * 0.55 - CAM_V.y, dz = p.z - CAM_V.z;
    const s = dx * S.dir.x + dy * S.dir.y + dz * S.dir.z;
    if (s < 2) continue;
    _v.set(dx, dy, dz).addScaledVector(S.dir, -s);
    if (_v.length() < ph * 0.61 && (!best || s < best.s)) best = { s };
  }
  if (best) return best.s;
  if(S.wave?.sweep)return sweepDepth()??40;
  if (S.dir.y < -0.02) {
    const sg = groundImpactDistance(CAM_V, S.dir);
    if (sg && sg < 130) return sg;
  }
  return 40;
}

// Silent Scope scope furniture on the fx canvas: threat warning box and the
// target inset.
// Each round strips at most one layer, regardless of weapon multipliers.
function stripSniperLayer(ch,head){
 const key=head?'helmet':'body',layers=ch.sniperLayers;
 if(layers.shared){
  const message=breakBossPlate(layers,head);
  ch.armor=layers.body;
  if(!layers.body){
   ch.helmetOn=fitHelmet(ch.rig,false);
   ch.rig?.root?.traverse(o=>{if(o.name.startsWith('Armor_'))o.visible=false});
  }
  return message;
 }
 if(head&&layers.body===1){layers.body=layers.helmet=0;return null;}
 if(!layers[key])return null;
 layers[key]--;
 if(head){
  ch.helmetOn=fitHelmet(ch.rig,false);
  return 'HELMET OFF';
 }
 ch.armor=layers.body;
 if(!layers.body)ch.rig?.root?.traverse(o=>{if(o.name.startsWith('Armor_'))o.visible=false});
 return layers.body?'BODY ARMOUR · 1 LEFT':'BODY ARMOUR BROKEN';
}
function recordSniperImpact(ch,hit,shot){
 const pose=shot.snap?.get(ch)||ch,part=hit.part||'';
 const up=clamp((hit.point.y-(pose.y||0))/(pose.height||1.8),0,1);
 const lateral=((hit.point.x-pose.x)*shot.right.x+(hit.point.z-pose.z)*shot.right.z)/(pose.height||1.8);
 const leg=part?/^(thigh|calf|foot)/.test(part):up<.46;
 const arm=part?/^(upperarm_|lowerarm_|hand_)/.test(part)&&part!=='shoulders':!leg&&Math.abs(lateral)>.118;
 const side=lateral<0?-1:1;
 const row={pelvis:46,spine_02:33,neck_01:22,shoulders:25,upperarm:31,lowerarm:43,hand:51,thigh:56,calf:69,foot:78};
 const y=hit.head?13:row[part.replace(/_[lr]$/,'')]??clamp(80-up*68,23,78);
 const x=hit.head?42:42+(leg?side*7:arm?side*(10+(clamp(y,25,51)-25)*.31):clamp(lateral*70,-7,7));
 S.sniperImpact={x,y:arm&&!hit.head?Math.min(y,51):y,label:hit.head?'HEAD':leg?'LEG':arm?'ARM':'BODY',until:S.clock+1.2};
}
function drawSniperScopeHud(g, w, h, lx, ly, R) {
  const mono = 'ui-monospace, "Courier New", monospace';
  // threat warning box, SS-style, flashing faster as the shot nears
  if (S.danger && S.dangerSoon < 1.15) {
    const urg = clamp(1 - (S.dangerSoon - 0.15) / 1.0, 0, 1);
    const alpha = 0.55 + 0.45 * Math.sin(S.clock * (6 + urg * 10));
    const bw = Math.min(w * 0.52, 460), bh = Math.min(34, h * 0.055);
    const bx = w / 2 - bw / 2, by = h - Math.min(74, h * 0.1);
    g.save();
    g.textAlign = 'center';
    g.fillStyle = `rgba(8,10,14,${0.78 + 0.2 * urg})`;
    g.beginPath();
    if (g.roundRect) g.roundRect(bx, by, bw, bh, 8); else g.rect(bx, by, bw, bh);
    g.fill();
    g.font = `800 ${Math.round(Math.min(15, w * 0.017))}px ${mono}`;
    g.fillStyle = `rgba(255,110,90,${alpha})`;
    g.fillText('WATCH OUT! THE ENEMY IS GOING TO SHOOT!', w / 2, by + bh / 2);
    g.restore();
  }
  const mark=S.sniperImpact;
  if(!mark||mark.until<=S.clock)return;
  g.save();
  g.globalAlpha=Math.min(1,(mark.until-S.clock)*4);
  const scale=Math.min(1,w/420,h/360);
  g.translate(14,Math.min(78,h*.13));g.scale(scale,scale);
  g.fillStyle='rgba(6,14,24,.89)';g.fillRect(0,0,84,100);
  g.strokeStyle='#8dc5eb';g.lineWidth=8;g.lineCap='round';
  for(const side of [-1,1]){
    g.beginPath();g.moveTo(42+side*10,25);g.lineTo(42+side*18,51);g.stroke();
    g.beginPath();g.moveTo(42+side*5,49);g.lineTo(42+side*8,78);g.stroke();
  }
  g.fillStyle='#8dc5eb';g.fillRect(33,21,18,32);
  g.beginPath();g.arc(42,13,7,0,TAU);g.fill();
  g.fillStyle='#ff453d';g.strokeStyle='white';g.lineWidth=1.4;
  g.beginPath();g.arc(mark.x,mark.y,4.2,0,TAU);g.fill();g.stroke();
  g.fillStyle='#fff';g.textAlign='center';g.font='bold 11px '+mono;g.fillText(mark.label,42,95);
  g.restore();
}

// Keep the full 16:9 horizontal field on narrower viewports by widening the
// vertical FOV instead of clipping enemies/cover off the left and right edges.
function fitWideFov(baseFov, aspect) {
  const ref = 16 / 9;
  const a = aspect > 0.2 ? aspect : ref;
  if (a >= ref) return baseFov;
  const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov / 2)) * (ref / a));
  return Math.min(88, THREE.MathUtils.radToDeg(half * 2));
}
function applyWideFov() {
  if (!wideCam) return;
  if(S.road)S.road.peekFrame=null;
  const base = S.arcadeView ? VCOP_FOV : FOV_WIDE;
  let fov = fitWideFov(base, wideCam.aspect);
  if(S.touchMode&&!S.arcadeView&&S.watchView){
    // Keep enough vertical space for the HUD, without zooming a narrow
    // portrait display all the way out to the campaign's 16:9 framing.
    const width=S.watchView==="street" ? .27 : S.watchView==="gallery" ? .36 : .22;
    const min=S.watchView==='meridian'?37:30;
    fov=Math.max(min,Math.atan(width/wideCam.aspect)*360/Math.PI);
  }
  if (Math.abs(wideCam.fov - fov) > 0.01) {
    wideCam.fov = fov;
    wideCam.updateProjectionMatrix();
  }
}
function setArcadeView(on) {
  S.arcadeView = !!on;
  if (stageEl) stageEl.dataset.view = on ? 'arcade' : 'scope';
  applyWideFov();
}

// ---------- scene lifecycle ----------
// Release one scene without breaking resources still used by a live scene.
function liveScenes(except, extra = []) {
  const set = new Set();
  const add = (s) => { if (s && s !== except) set.add(s); };
  add(scene);
  for (const map of [VCOP_SCENES, WORLD_SCENES, CHASE_SCENES]) {
    for (const e of Object.values(map)) add(e?.scene);
  }
  for (const e of preparedPool) add(e?.scene);
  if (S.rail?.stage) { add(S.rail.stage.fromScene); add(S.rail.stage.toScene); }
  for (const e of extra) add(e?.scene || e);
  return [...set];
}
const sceneDisposalQueue=[];
const pendingSceneDisposals=new WeakSet();
function disposeOwned(scn,extra=[]){if(!scn||scn===scene||pendingSceneDisposals.has(scn))return;pendingSceneDisposals.add(scn);sceneDisposalQueue.push({scene:scn,extra,work:null});}
function* collectPreservedResourcesSteps(roots){
 const keep=new Set(),stack=[...(roots||[])];let visited=0;
 while(stack.length){const o=stack.pop();if(o.geometry)keep.add(o.geometry);const mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
  for(const m of mats){if(!m)continue;keep.add(m);for(const k of ['map','emissiveMap','alphaMap','bumpMap','normalMap','roughnessMap','metalnessMap','aoMap','displacementMap','envMap'])if(m[k])keep.add(m[k]);}
  for(const child of o.children||[])stack.push(child);if(++visited%128===0)yield;
 }return keep;
}
function* disposeOwnedSteps(scn,extra=[]){
 const keep=yield* collectPreservedResourcesSteps(liveScenes(scn,extra)),stack=[scn],geometries=new Set(),materials=new Set(),textures=new Set();
 const keys=['map','emissiveMap','alphaMap','bumpMap','normalMap','roughnessMap','metalnessMap','aoMap','displacementMap','envMap'];
 while(stack.length){const o=stack.pop();for(const child of o.children||[])stack.push(child);
  const geo=o.geometry;if(geo&&!geometries.has(geo)&&!keep.has(geo)&&!geo.userData?.shared){geometries.add(geo);geo.dispose?.();}
  const mats=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];
  for(const mat of mats){if(!mat||materials.has(mat)||keep.has(mat)||mat.userData?.shared)continue;materials.add(mat);for(const k of keys){const tex=mat[k];if(tex&&!textures.has(tex)&&!keep.has(tex)&&!tex.userData?.shared){textures.add(tex);tex.dispose?.();}}mat.dispose?.();}
  yield;
 }
}
function pumpSceneDisposals(frameStarted){
 const deadline=Math.min(frameStarted+2.5,performance.now()+.7);
 while(sceneDisposalQueue.length&&performance.now()<deadline){const job=sceneDisposalQueue[0];if(!job.work)job.work=disposeOwnedSteps(job.scene,job.extra);let n=0,done=false;
  while(n++<80&&performance.now()<deadline){if(job.work.next().done){done=true;break;}}
  if(done){pendingSceneDisposals.delete(job.scene);sceneDisposalQueue.shift();}
 }
}

// Virtua Cop layouts are procedurally generated per wave, so the arcade scene
// is built on demand for the layout the current wave carries (and the previous
// generated stage is freed).
const PLAYER_COVER_BOX = {
  lowbarricade: [2.35, 0.34], car: [0.85, 1.1],
};
const preparedVcop = new WeakMap();
const preparedPool = new Set();
function registerPrepared(wave, entry) {
  entry.wave = wave;
  preparedVcop.set(wave, entry);
  preparedPool.add(entry);
  return entry;
}
function takePrepared(wave, entry) {
  if (wave) preparedVcop.delete(wave);
  preparedPool.delete(entry);
}
function releasePreparedEntry(entry) {
  if (!entry) return;
  preparedPool.delete(entry);
  if (entry.wave) preparedVcop.delete(entry.wave);
  if (!entry.scene || entry.released) return;
  if (Object.values(VCOP_SCENES).includes(entry) || Object.values(WORLD_SCENES).includes(entry)) return;
  disposeOwned(entry.scene);
  entry.scene = null;
  entry.released = true;
}
// Abandoned routes or a replaced contract must not keep prepared geometry.
function releasePreparedOutside(contract, keepIndexes = []) {
  const keep = new Set(keepIndexes.map(i => contract?.waves?.[i]).filter(Boolean));
  for (const entry of [...preparedPool]) {
    if (entry.wave && keep.has(entry.wave)) continue;
    if (!keepIndexes.length && entry.wave && contract && contract.waves?.includes(entry.wave)) continue;
    releasePreparedEntry(entry);
  }
}
function ensureVcopScene(locId, layout, wave, prepareOnly=false, waveIndex=S.waveIdx) {
  const work = ensureVcopSceneSteps(locId, layout, wave, prepareOnly, waveIndex);
  let step;
  do { step = work.next(); } while (!step.done);
  return step.value;
}
function* ensureVcopSceneSteps(locId, layout, wave, prepareOnly=false, waveIndex=S.waveIdx) {
  const lay = layout || VCOP_LAYOUT;
  const key = vcopSceneKey(locId, lay);
  const cur = VCOP_SCENES[locId];
  if (cur && cur.key === key) {
    const held = wave && preparedVcop.get(wave);
    if (held && held !== cur) { takePrepared(wave, held); releasePreparedEntry(held); }
    return cur;
  }
  const prepared = wave && preparedVcop.get(wave);
  if (prepared) {
    if (prepared.key !== key) {
      takePrepared(wave, prepared);
      releasePreparedEntry(prepared);
    } else {
      if (prepareOnly) return prepared;
      takePrepared(wave, prepared);
      if (cur?.scene && cur.scene !== prepared.scene) disposeOwned(cur.scene, [prepared.scene]);
      VCOP_SCENES[locId] = prepared;
      return prepared;
    }
  }
  if (!prepareOnly && cur && cur.key && cur.scene && cur.key !== key) disposeOwned(cur.scene);
  const entry = yield* buildVcopEntrySteps(locId, lay, wave, waveIndex, key);
  if (prepareOnly && wave) return registerPrepared(wave, entry);
  VCOP_SCENES[locId] = entry;
  return entry;
}
// Build one VCOP scene instance. The cache wrapper above reuses the entry
// for a given layout key; this generator is also used to author a second
// distinct instance when two waves share the same cached layout.
function* buildVcopEntrySteps(locId, lay, wave, waveIndex, key) {
  const vsc = new THREE.Scene();
  const vref = yield* buildVcopStageSteps(vsc, locId, lay);
  yield;
  if(!lay.street&&!wave?.mechanicalEncounter)buildUpperPosts(vsc,lay);
  yield;
  vsc.userData.sightGeometry=yield* sightGeometrySteps(vsc);
  // The player's cover is real stage furniture at every rail stop: baked into
  // the VCOP scene up front instead of popping in when the rail transition ends.
  const covers = [];
  const navObstacles = [];
  const scenes = Array.isArray(lay.scenes) ? lay.scenes : [];
  for (let si = 0; si < scenes.length; si++) {
    yield;
    const sc = scenes[si];
    if (!sc || !sc.cam || !sc.look) continue;
    const rm = lay.rooms?.[si] || {};
    const localTheme = rm.theme || lay.theme;
    const seatCover = !!lay.train || localTheme === 'subway';
    const side = sc.seatSide ?? (((waveIndex + S.contractIdx + si) % 2) ? 1 : -1);
    const seatRows = seatCover ? vsc.userData.seatRows?.[si] : null;
    const seatRow = seatRows ? (seatRows[side] || seatRows[-side] || seatRows[1] || seatRows[-1]) : null;
    if (seatRow) {
      // Bind the cover mesh already positioned at this stop.
      prepareCoverFade(seatRow);
      seatRow.userData.stagedCover = true;
      seatRow.userData.peekKind = 'barricade';
      seatRow.userData.peekSide = lay.train ? -side : side;
      seatRow.userData.label = lay.nsLine?'temporary cover':'seat row';
      covers.push(seatRow);
      if(lay.nsLine){
        const next=vsc.userData.sharedCounters[si];
        prepareCoverFade(next);
        Object.assign(next.userData,{stagedCover:true,peekKind:'barricade',peekSide:-side,label:'temporary cover'});
      }
    } else {
      const cfgBase = choosePlayerCoverConfig(wave || { mode: 'vcop', location: locId, arcadeLayout: lay }, 'vcop', si);
      const cfg = Object.assign({}, cfgBase, { side, kind: seatCover ? 'seatrow' : cfgBase.kind, label: seatCover ? 'temporary cover' : cfgBase.label });
      // Use mapped columns at their own anchors. A new centreline pillar
      // here used to obscure the next gallery and its entire entrance.
      if(seatCover)cfg.cameraKind='barricade';
      const hb = seatCover?[1.56,.29]:PLAYER_COVER_BOX[cfg.kind] || PLAYER_COVER_BOX.lowbarricade;
      const g = lay.bay?vsc.userData.fieldStart(si,cfg):buildPlayerCoverGroup(cfg);
      placePlayerCoverAt(g, sc.cam, sc.look);
      prepareCoverFade(g);
      g.userData.stagedCover = true;
      g.userData.peekKind = cfg.cameraKind || 'barricade';
      g.userData.peekSide = side;
      g.userData.label = cfg.label;
      vsc.add(g);
      covers.push(g);
      if(sc.advance){
        const next=vsc.userData.sharedCounters[si];
        prepareCoverFade(next);
        Object.assign(next.userData,{stagedCover:true,peekKind:'barricade',peekSide:side,label:'captured counter'});
      }
      const fx = sc.look.x - sc.cam.x, fz = sc.look.z - sc.cam.z;
      const fl = Math.hypot(fx, fz) || 1;
      if(!sc.column)navObstacles.push({
        x: sc.cam.x + (fx / fl) * 2.15,
        z: sc.cam.z + (fz / fl) * 2.15,
        rot: Math.atan2(fx / fl, fz / fl), hw: hb[0], hd: hb[1], y:sc.cam.y-1.62, vaultTop:cfg.kind==='lowbarricade'?.98:undefined,
      });
    }
  }
  for(const post of vsc.userData.upperPosts||[]){
    if(!post)continue;
    for(const b of post.boxes)if(b.h>2.3)navObstacles.push(b);
  }
  vsc.userData.vcopPlayerCovers = covers;
  vsc.userData.vcopNavObstacles = navObstacles;
  const entry = { scene: vsc, decor: vref.decor || [], updaters: vref.updaters || [], rain: vref.rain || null, key };
  return entry;
}
function buildFreshVcopEntry(locId, lay, wave, waveIndex) {
  const key = vcopSceneKey(locId, lay);
  const it = buildVcopEntrySteps(locId, lay, wave, waveIndex, key);
  let step;
  do { step = it.next(); } while (!step.done);
  return step.value;
}
function ensureChaseScene(forward=false){
 const work=ensureChaseSceneSteps(forward);let step;
 do{step=work.next();}while(!step.done);return step.value;
}
function* ensureChaseSceneSteps(forward=false,prepareOnly=false) {
  const key=forward?"forward":"rear";
  if(CHASE_SCENES[key])return prepareOnly?CHASE_SCENES[key]:(CHASE_SCENE=CHASE_SCENES[key]);
  const csc = new THREE.Scene();
  const cref = yield* buildChaseStageSteps(csc,{forward});
  const road=new THREE.Group();
  road.name='curb-merge';
  for(const child of [...csc.children])if(!child.isLight&&!child.userData.keepBackdrop)road.add(child);
  csc.add(road);csc.userData.mergeRoad=road;
  const entry={ scene: csc, decor: cref.decor || [], updaters: cref.updaters || [], rain: cref.rain || null, key: 'chase-road-'+key };
  if(CHASE_SCENES[key])disposeOwned(csc);
  else CHASE_SCENES[key]=entry;
  if(!prepareOnly)CHASE_SCENE=CHASE_SCENES[key];
  return CHASE_SCENES[key];
}

function ensureWorldScene(locId){
  const work=ensureWorldSceneSteps(locId);let step;
  do{step=work.next();}while(!step.done);return step.value;
}
function* ensureWorldSceneSteps(locId) {

  if(locId==='crossway'){
    if(!WORLD_SCENES.crossway){
      const scene=new THREE.Scene();
      WORLD_SCENES.crossway={scene,...glasshouse.buildCrossway(scene)};
    }
    return WORLD_SCENES.crossway;
  }
  const id = (locId==='glasshouse' && glasshouse) || LOCATIONS[locId] ? locId : 'avenue';
  if (!WORLD_SCENES[id]) {
    const sc = new THREE.Scene();
    const ref = id==='glasshouse' ? glasshouse.build(sc) : yield* buildLocationSteps(sc, id);
    if(WORLD_SCENES[id])disposeOwned(sc);
    else WORLD_SCENES[id] = { scene: sc, decor: ref.decor || [], updaters: ref.updaters || [], rain: ref.rain || null };
  }
  return WORLD_SCENES[id];
}

function applyFlightSky(scn){
  // One shared night sky for every scene, including airborne insertion and
  // rooftop work. No day-lit or per-area skyboxes remain.
  scn.environment=null;
  applyNightSky(scn);
}
function prepareEnvironmentSky(scn,wave,locId){
  if(scn.userData.renderBay)return;
  if(locId==='glasshouse')return;
  applyNightSky(scn);
  if(wave?.airborne||wave?.airSniper||wave?.roofLanding||wave?.roofExtraction||wave?.missionLayout?.rooftop||['pursuit','heliv'].includes(wave?.mechanicalEncounter)){
    scn.environment=null;return;
  }
  const rooms=wave?.arcadeLayout?.rooms;
  if(wave?.mechanicalEncounter||wave?.mode==='chase'||rooms?.some(r=>!r.enclosed)||(!rooms&&!['subway','garage','office','mall','clinic'].includes(locId)))applyPhotoSky(scn);
}
// Prepare static destination geometry without changing the active scene or camera.
// Static destination entry for a wave, prepared without touching active play.
function prepareWaveEntry(contract, index) {
  const wave = contract?.waves?.[index];
  if (!wave) return null;
  const locId = wave.location || contract.location;
  if (wave.mechanicalEncounter) {
    const key = 'machine-' + wave.mechanicalEncounter;
    if (!WORLD_SCENES[key]) {
      const sc = new THREE.Scene(), ref = buildMachineArena(sc, wave.mechanicalEncounter);
      WORLD_SCENES[key] = { scene: sc, ...ref };
    }
    return WORLD_SCENES[key];
  }
  if (wave.mode === 'chase') {
    // Cache the chase road without switching the active chase rig.
    const active = CHASE_SCENE;
    const entry = ensureChaseScene(!!wave.forwardChase);
    CHASE_SCENE = active;
    return entry;
  }
  if (wave.missionLayout || (!wave.airSniper && (wave.mode === 'vcop' || wave.arcade || wave.vantage?.arcade))) {
    return ensureVcopScene(locId, wave.missionLayout || wave.arcadeLayout || VCOP_LAYOUT, wave, true, index);
  }
  return ensureWorldScene(wave.crossway?'crossway':locId);
}
// One next-wave job; never force a large idle callback into a combat frame.
let streamJob = null;
const preparedRigs = new WeakMap();
function makeWaveRig(ch) {
  if (ch.role === 'car' || ch.mechanicalBoss) return null;
  const armed = ['enemy','boss','subboss','sniper'].includes(ch.role);
  return dress(createPersonRig(ch.cast, ch.height, {armed, weapon:ch.weapon, armourClass:ch.armourClass}),[S.seedStr,ch.cast?.id,ch.tag,ch.x,ch.z].join("|"));
}
function* streamWave(contract, index, job = null) {
  const wave = contract.waves[index], locId = wave.location || contract.location;
  const arcade = !wave.airSniper && (wave.mode === 'vcop' || wave.arcade || wave.vantage?.arcade);
  // Coarse monotone progress for the end-of-level loading bar: scene .45,
  // character rigs .20, texture warmup .20, shader compile .15.
  const prog = { scene: 0, rigs: 0, tex: 0, comp: 0 };
  const bump = () => { if (job) job.progress = Math.min(.999, .45 * prog.scene + .20 * prog.rigs + .20 * prog.tex + .15 * prog.comp); };
  let entry;
  if (!wave.mechanicalEncounter && wave.mode !== 'chase' && (wave.missionLayout || arcade)) {
    entry = yield* ensureVcopSceneSteps(locId, wave.missionLayout || wave.arcadeLayout || VCOP_LAYOUT, wave, true, index);
  } else if(wave.mode==='chase'){
    entry=yield* ensureChaseSceneSteps(!!wave.forwardChase,true);
  } else if(!wave.mechanicalEncounter){
    entry=yield* ensureWorldSceneSteps(wave.crossway?'crossway':locId);
  } else {
    yield;
    entry = prepareWaveEntry(contract, index);
  }
  prog.scene = 1; bump();
  const rigs = [];
  ensureSniperBoss(wave);
  const castToWarm=(wave.chars||[]).concat((wave.hotelStages||wave.ionSweep||wave.watch==='gallery')?reliefPlan(wave)?.actors||[]:[]);
  const charTotal = castToWarm.length;
  for (const ch of castToWarm) {
    yield;
    rigs.push(makeWaveRig(ch));
    prog.rigs = rigs.length / Math.max(1, charTotal); bump();
  }
  preparedRigs.set(wave, rigs);
  if (!entry?.scene) return;
  const dest = entry.scene;
  // Prepare backdrop before the first visible frame, just as applyLocation does.
  if(dest!==scene)prepareEnvironmentSky(dest,wave,locId);
  const textures = new Set([connectorSurfaceTexture()]);
  function* scanTextures(root){const stack=[root];let visited=0;while(stack.length){const o=stack.pop();for(const child of o.children||[])stack.push(child);
   for(const m of (Array.isArray(o.material)?o.material:[o.material])){if(!m)continue;for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}
   if(++visited%96===0)yield;
  }}
  yield* scanTextures(dest);for(const rig of rigs)if(rig?.root)yield* scanTextures(rig.root);
  if (dest.background?.isTexture) textures.add(dest.background);
  if (dest.environment?.isTexture) textures.add(dest.environment);
  const texTotal = textures.size;
  let texDone = 0;
  for (const tex of textures) {
    for (const renderer of [rendererW, ...(['sniper','vcop'].includes(wave.mode) ? [rendererL] : [])]) {
      yield;
      try { renderer?.initTexture?.(tex); } catch (e) { console.warn('Texture warmup skipped',e); }
    }
    texDone++;
    prog.tex = texDone / Math.max(1, texTotal); bump();
  }
  if (!texTotal) { prog.tex = 1; bump(); }
  // Shader compilation uses the real environment's lighting; the renderers
  // own independent WebGL contexts. Temporary rigs never touch the active scene.
  const compJobs = [[rendererW,wideCam], ...(['sniper','vcop'].includes(wave.mode)?[[rendererL,scopeCam]]:[])]
    .filter(([renderer,cam]) => renderer?.compileAsync && cam && dest !== scene);
  let compDone = 0;
  for (const [renderer,cam] of compJobs) {
    while (S.rail?.mode!=='garage' && S.phase !== 'resolved' && S.phase !== 'route' && S.phase !== 'rail' && S.phase !== 'loading') yield;
    yield;
    const cast = new THREE.Group();
    for (const rig of rigs) if (rig) cast.add(rig.root);
    dest.add(cast);
    let done = false;
    try {
      renderer.compileAsync(dest,cam).catch(e=>console.warn('Shader warmup skipped',e)).finally(()=>{ done=true; });
    } catch(e) { done=true; }
    finally { cast.removeFromParent(); cast.clear(); }
    const deadline=performance.now()+3000;
    while (!done && performance.now()<deadline) yield;
    compDone++;
    prog.comp = compDone / Math.max(1, compJobs.length); bump();
  }
  if (!compJobs.length) { prog.comp = 1; bump(); }
}
// Build every area of a stage behind the loading/route screen. Areas keep
// their generated scenes and rigs in the prepared caches, so a transition is
// only a visibility/state swap rather than a synchronous build.
function* streamStage(contract, job = null) {
  const waves = contract?.waves || [];
  for (let i = 0; i < waves.length; i++) {
    const waveJob = { progress: 0 };
    const work = streamWave(contract, i, waveJob);
    for (;;) {
      const step = work.next();
      if (job) job.progress = (i + Math.max(0, Math.min(1, waveJob.progress || 0))) / Math.max(1, waves.length);
      if (step.done) break;
      yield;
    }
  }
  if (job) job.progress = 1;
}
let stagePreload = null;
let galleryHold = 0;
function stagePreloaded(contract) {
  return !!(contract && stagePreload?.contract === contract && stagePreload.done);
}
function prepareStageLayout(contract, job) {
  if (!job) return null;
  // Active gameplay swaps between independent scenes. Their world-space bounds
  // are not used, so a full Box3 scan here only creates a post-load frame hitch.
  job.layout = [];
  return job.layout;
}
function pumpStagePreload(frameStarted) {
  const job = stagePreload;
  if (!job || job.done) return;
  if (!job.work) job.work = streamStage(job.contract, job);
  const deadline = Math.min(frameStarted + 14, performance.now() + 12);
  try {
    let steps = 0;
    while (steps < 240 && (steps === 0 || performance.now() < deadline)) {
      if (job.work.next().done) { job.done = true; job.progress = 1; break; }
      steps++;
    }
  } catch (e) {
    console.warn('Stage preload failed; starting on demand', e);
    stagePreload = null;
    bootStatus('Preload skipped; building this area on demand.');
    try {
      beginRun(S.seedStr, job.index);
      if (ui?.startBtn) { ui.startBtn.disabled = false; ui.startBtn.textContent = 'begin the watch'; }
      bootStatus('');
    } catch (err) { showBootFailure('Could not prepare this area.', err); }
    return;
  }
  const waves = job.contract?.waves?.length || 1;
  const pct = Math.round(Math.max(0, Math.min(1, job.progress || 0)) * 100);
  const area = Math.min(waves, Math.floor((job.progress || 0) * waves) + 1);
  const shown=Math.min(98,job.initial?85+Math.floor(.13*pct):Math.floor(.98*pct));
  const meter=document.getElementById('boot-progress');if(meter)meter.value=shown;
  if(ui?.startBtn)ui.startBtn.textContent=(job.initial?'loading ':'preparing ')+shown+'%';
  bootStatus(`Preparing chapter ${job.index + 1} · area ${area}/${waves}`);
  if (job.done) {
    prepareStageLayout(job.contract, job);
    try {
      beginRun(S.seedStr, job.index, job.contract);
      const resume=S.phase;
      setPhase('loading');bootStatus('Warming the gameplay camera…');
      S.warmup={resume,frames:0};
    } catch (err) { showBootFailure('Could not prepare this area.', err); }
  }
}
function queueNextEnvironment() {
  const contract = S.contract, index = S.waveIdx + 1;
  if (!contract?.waves[index]) { streamJob=null; return; }
  // Whole-stage preload already owns every wave; do not rebuild or discard it.
  if (stagePreloaded(contract)) { streamJob=null; return; }
  if (streamJob?.contract===contract && streamJob.index===index) return;
  releasePreparedOutside(contract, [index]);
  streamJob = {contract,index,done:false,progress:0};
  streamJob.work = streamWave(contract,index,streamJob);
  cancelRailPrep();
}
function pumpAreaStream(frameStarted) {
  pumpSceneDisposals(frameStarted);
  // The last kill's death animation is still playing on the clear screen:
  // give it clean frames before any loader work steals the frame budget.
  const settling = S.phase==='resolved' && S.resolveGate && S.chars.some(c=>c.dying);
  if(S.phase==='route' || (S.phase==='resolved' && S.resolveGate && S.transitionAction==='stage' && !settling)) {pumpRouteStream(frameStarted);pumpSceneDisposals(frameStarted);return;}
  if(S.phase==='resolved'&&S.resolveGate&&S.transitionAction==='wave'&&!streamJob&&!settling)queueNextEnvironment();
  const job=streamJob;
  if (job && !job.done && !settling) {
    if (job.contract!==S.contract || S.waveIdx>=job.index) { streamJob=null; }
    else if (S.phase==='paused' || S.phase==='over') { /* hold */ }
    else {
      // A small post-render budget, with only one atomic step if the frame is
      // already busy. Individual geometry builders cannot be preempted mid-call.
      // End-of-level pauses have no combat frame to protect; stream harder there.
      const budget = S.phase === 'resolved'||S.rail?.mode==='garage' ? 30 : 12;
      const end=S.rail?.mode==='garage'?performance.now()+3:Math.min(frameStarted+budget,performance.now()+1);
      if (performance.now() < end) {
        try {
          let steps=0;
          while(steps++<2 && performance.now()<end) { if (job.work.next().done) { job.done=true; job.progress=1; break; } }
        } catch(e) { console.warn('Area stream failed; using normal load',e); job.done=true; }
      }
    }
  }
  // Wave-clear gate: once the next area has streamed, build the actual rail
  // (departure geometry + shared host) under the stats card so the click
  // commits instantly instead of stalling one giant frame.
  if (S.phase==='resolved' && S.resolveGate && S.transitionAction==='wave' && !S.rail && !settling
      && (!streamJob || streamJob.done)) {
    if (!S.railPrep && S.contract?.waves[S.waveIdx+1]) {
      S.railPrep = {contract:S.contract, nextIdx:S.waveIdx+1, done:false, steps:0, desc:null};
      S.railPrep.work = buildRailSteps(S.waveIdx+1, {});
    }
    const rp=S.railPrep;
    if (rp && rp.contract===S.contract && !rp.done && rp.work) {
      const end=Math.min(frameStarted+30,performance.now()+1);
      try {
        let n=0;
        while(n++<3 && performance.now()<end){ rp.steps++; const r=rp.work.next(); if(r.done){rp.done=true;rp.desc=r.value||null;break;} }
      } catch(e){ console.warn('Rail prep failed; click will build inline',e); rp.done=true; rp.desc=null; }
    }
  }
  if(S.phase==='playing'&&!S.rail&&S.reserveReleasePending!=null)pumpVcopReserveRelease();
  if(S.phase==='playing'&&!S.rail&&S.roofLandingPending)pumpRoofLandingRelease();
  if(S.phase==='playing'&&!S.rail&&S.roofReserveRoutePending)pumpRoofReserveRoute();
  if((S.phase==='playing'||S.phase==='resolved')&&!S.rail&&pendingHostageEscapes.size)pumpHostageEscapes();
  pumpSceneDisposals(frameStarted);
}
function applyLocation(locId, wave) {
  const L = LOCATIONS[locId] || LOCATIONS.avenue;
  const cam = wave && wave.vantage ? wave.vantage.cam : L.cam;
  const look = wave && wave.vantage ? wave.vantage.look : L.look;
  const chaseMode = !!(wave && wave.mode === 'chase');
  S.watchView=wave?.location==='glasshouse'?(wave.watch||'meridian'):null;
  setArcadeView(!wave?.airSniper&&!!(wave && (chaseMode || wave.mode === 'vcop' || wave.arcade || (wave.vantage && wave.vantage.arcade))));
  let machineEntry=null;
  if(wave?.mechanicalEncounter){
    const key='machine-'+wave.mechanicalEncounter;
    if(!WORLD_SCENES[key]){const sc=new THREE.Scene(),ref=buildMachineArena(sc,wave.mechanicalEncounter);WORLD_SCENES[key]={scene:sc,...ref};}
    machineEntry=WORLD_SCENES[key];
  }else if (chaseMode) ensureChaseScene(!!wave.forwardChase);
  else if (S.arcadeView || wave?.missionLayout) ensureVcopScene(locId, wave?.missionLayout || wave?.arcadeLayout || VCOP_LAYOUT, wave);
  CAM_V.set(cam.x, cam.y, cam.z);
  LOOK_V.set(look.x, look.y, look.z);
  wideCam.position.copy(CAM_V);
  wideCam.lookAt(LOOK_V);
  wideCam.updateMatrixWorld(true);
  scopeCam.position.copy(CAM_V);
  scopeCam.lookAt(LOOK_V);
  scopeCam.updateMatrixWorld(true);
  const entry = machineEntry || (chaseMode ? CHASE_SCENE : ((S.arcadeView || wave?.missionLayout) ? VCOP_SCENES[locId] : ensureWorldScene(wave?.crossway?'crossway':locId)));
  scene = entry.scene;

  if(wave?.crossway)glasshouse.bindCrossway(scene);
  if(wave?.sgFlight)glasshouse.mountFlight(scene,wave);
  else prepareEnvironmentSky(scene,wave,locId);
  worldRef = { decor: entry.decor, updaters: entry.updaters || [] };
  if (renderPassW) renderPassW.scene = scene;
  if (renderPassL) renderPassL.scene = scene;
  let fl = scene.userData.flashLight;
  if (!fl) {
    fl = new THREE.DirectionalLight(0xbfd6ff, 0);
    fl.position.set(-30, 90, 40);
    scene.add(fl);
    scene.userData.flashLight = fl;
  }
  fl.intensity = 0;
  S.flashLight = fl;
  S.fogColorBase = scene.fog ? scene.fog.color.clone() : null;
  S.location = locId;
  S.vantageName = wave && wave.vantage ? wave.vantage.name : (L.vantages && L.vantages[0] ? L.vantages[0].name : '');
  S.baseCam = { x: cam.x, y: cam.y, z: cam.z };
  S.baseLook = { x: look.x, y: look.y, z: look.z };
  S.hover = chaseMode || wave?.airborne ? null : L.hover || null;
  S.rainMesh = entry.rain || null;
  S.fogBase = scene.fog ? { near: scene.fog.near, far: scene.fog.far } : null;
}

function applyWeather(name) {
  const info = WEATHER_INFO[name] || WEATHER_INFO.clear;
  S.weather = name;
  S.weatherInfo = info;
  if (S.rainMesh) {
    S.rainMesh.visible = !!(info.rain && !REDUCED);
    if (S.rainMesh.material) S.rainMesh.material.opacity = info.opacity;
  }
  if (scene && scene.fog && S.fogBase) {
    scene.fog.near = S.fogBase.near * info.fogNear;
    scene.fog.far = S.fogBase.far * info.fogFar;
  }
  S.lightning = 0;
  S.lightningT = info.lightning ? 4 + Math.random() * 5 : 0;
}

// ---------- game flow ----------
function buildBombProp(b) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x24283a, roughness: 0.46, metalness: 0.55 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffc46b, roughness: 0.55, metalness: 0.2 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xff3048, toneMapped: false });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.5), bodyMat);
  core.position.y = 0.21; g.add(core);
  for (const sy of [-0.13, 0.13]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.54), stripeMat);
    band.position.y = 0.21 + sy; g.add(band);
  }
  const coreGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.54, 12), glowMat);
  coreGlow.rotation.x = Math.PI / 2; coreGlow.position.set(0, 0.21, 0.02); g.add(coreGlow);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 8, 24), glowMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.45; g.add(ring);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.58, 6), bodyMat);
  antenna.position.set(0.24, 0.7, -0.1); g.add(antenna);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), glowMat);
  tip.position.set(0.24, 1.0, -0.1); g.add(tip);
  // Unmissable hazard beacon so the planted charge reads from across the street
  // or the back of an indoor room.
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.26, 3.8, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })
  );
  beacon.position.y = 2.0; g.add(beacon);
  const topLamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), glowMat);
  topLamp.position.y = 1.28; g.add(topLamp);
  const beaconLight = new THREE.PointLight(0xff3048, 9, 15, 2);
  beaconLight.position.set(0, 1.1, 0); g.add(beaconLight);
  g.position.set(b.x, b.y - 0.42, b.z);
  return { group: g, glowMat };
}

// A low cover piece between a gunman and the camera. It hides the lower body
// while crouched and just the legs while standing, so the enemy is visibly in
// the scene the whole time.
function buildCoverBarrier(ch, cam, variant) {
  const dx = ch.x - cam.x, dz = ch.z - cam.z;
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len, uz = dz / len;
  const g = new THREE.Group();
  const add = (w, h, d, x, y, z, mat, rx) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    g.add(m);
    return m;
  };
  const kind = variant || 'barrier';
  if (kind === 'car') {
    const body = new THREE.MeshStandardMaterial({ color: 0x5a3a78, roughness: 0.4, metalness: 0.55 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0a1220, roughness: 0.2, metalness: 0.7, emissive: 0x16283f, emissiveIntensity: 0.4 });
    add(1.72, 0.5, 0.72, 0, 0.3, 0, body);
    add(0.98, 0.38, 0.56, 0, 0.76, 0, glass);
    add(0.9, 0.05, 0.48, 0, 0.97, 0, body);
    add(0.3, 0.1, 0.05, -0.5, 0.46, 0.37, new THREE.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }));
    add(0.3, 0.1, 0.05, 0.5, 0.46, 0.37, new THREE.MeshBasicMaterial({ color: 0xfff3c4, toneMapped: false }));
    add(1.74, 0.05, 0.1, 0, 0.16, 0.36, COVER_TOP_MAT);
  } else if (kind === 'adstand') {
    const board = new THREE.MeshStandardMaterial({ color: 0xf2e6cf, roughness: 0.5, metalness: 0.08 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xff4fd8, toneMapped: false });
    add(1.26, 0.08, 0.5, 0, 0.04, 0, COVER_TOP_MAT);
    add(0.07, 0.92, 0.07, -0.54, 0.48, 0, COVER_TOP_MAT);
    add(0.07, 0.92, 0.07, 0.54, 0.48, 0, COVER_TOP_MAT);
    add(1.12, 0.82, 0.09, 0, 0.59, 0.08, glow, -0.08);
    add(1.0, 0.6, 0.05, 0, 0.61, 0.13, board, -0.08);
    add(0.72, 0.08, 0.04, 0, 0.48, 0.18, new THREE.MeshBasicMaterial({ color: 0x1a1410, toneMapped: false }), -0.08);
  } else if (kind === 'crates') {
    const woodA = new THREE.MeshStandardMaterial({ color: 0x4a4032, roughness: 0.82, metalness: 0.12 });
    const woodB = new THREE.MeshStandardMaterial({ color: 0x2b3440, roughness: 0.78, metalness: 0.2 });
    add(1.42, 0.5, 0.7, 0, 0.25, 0, woodA);
    add(1.02, 0.36, 0.6, 0.08, 0.68, 0, woodB);
    add(0.48, 0.44, 0.54, 0.88, 0.22, 0.02, woodA);
    add(1.48, 0.05, 0.74, 0, 0.51, 0, COVER_TOP_MAT);
    add(1.06, 0.05, 0.64, 0.08, 0.87, 0, COVER_TOP_MAT);
  } else if (kind === 'planter') {
    const leaf = new THREE.MeshStandardMaterial({ color: 0x2b5c46, roughness: 0.88, metalness: 0.02 });
    add(1.5, 0.66, 0.7, 0, 0.33, 0, COVER_TOP_MAT);
    add(1.6, 0.08, 0.8, 0, 0.7, 0, COVER_BODY_MAT);
    add(1.32, 0.07, 0.56, 0, 0.76, 0, leaf);
    add(1.24, 0.18, 0.5, 0, 0.84, 0, leaf);
    add(0.7, 0.09, 0.34, 0.1, 0.95, 0, leaf);
  } else {
    const body = new THREE.Mesh(COVER_BODY_GEO, COVER_BODY_MAT);
    body.position.y = 0.5;
    const top = new THREE.Mesh(COVER_TOP_GEO, COVER_TOP_MAT);
    top.position.y = 1.04;
    g.add(body); g.add(top);
  }
  g.position.set(ch.x - ux * 0.95, ch.y || 0, ch.z - uz * 0.95);
  g.rotation.y = Math.atan2(ux, uz);
  return g;
}

// ---------- player cover: real 3D scenery in front of the camera ----------
// The old 2D slab sat on the FX canvas over the WebGL enemies (aim timers
// painted above it) so bodies looked missing. This prop lives in the scene at
// the player's feet; the camera starts behind it and leans clear on Space.
function playerCoverIndoors(wave, areaMode) {
  const layout = wave && wave.arcadeLayout;
  if (areaMode === 'vcop') return !!(layout && (layout.kind === 'rooms' || (layout.env && layout.env.indoor)));
  const loc = String((wave && wave.location) || 'avenue');
  return loc === 'tower';
}
function choosePlayerCoverConfig(wave, areaMode, sectionIdx) {
  if(wave?.mountedGun)return {kind:'door-gun',label:'helicopter door gun',cameraKind:'barricade',perch:false};
  if (wave?.airborne && (wave.airSniper||wave.airConvoy||areaMode==='sniper')) return {kind:'helicopter',label:'helicopter cabin sill',cameraKind:'barricade',perch:false};
  if (areaMode === 'chase') return { kind: 'car', label: 'back-seat window', cameraKind: 'car', perch: false };
  const indoor = playerCoverIndoors(wave, areaMode);
  // Indoor sections use a low room barrier baked in at the camera stop - no
  // freestanding doorway wall, pillar or lone counter in the middle of the room.
  return {
    kind: 'lowbarricade', label: 'temporary cover',
    cameraKind: 'barricade', perch: areaMode === 'sniper', indoor,
  };
}

function buildPlayerCoverGroup(cfg,forwardChase=false) {
  const g = new THREE.Group();
  g.name = 'player-cover-' + cfg.kind;
  const box = (w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  const metal = new THREE.MeshStandardMaterial({ color: 0x29303e, roughness: 0.46, metalness: 0.64 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x596178, roughness: 0.4, metalness: 0.72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x171b25, roughness: 0.72, metalness: 0.22 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.84, metalness: 0.04 });
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x3a2b22, roughness: 0.82, metalness: 0.08 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x777b87, roughness: 0.9, metalness: 0.03 });
  const teal = new THREE.MeshStandardMaterial({ color: 0x2f8aa2, roughness: 0.42, metalness: 0.5 });
  const green = new THREE.MeshStandardMaterial({ color: 0x2f6e55, roughness: 0.62, metalness: 0.18 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x315d9a, roughness: 0.6, metalness: 0.2 });
  const white = new THREE.MeshStandardMaterial({ color: 0xd6dde8, roughness: 0.55, metalness: 0.25 });
  const glowWarm = new THREE.MeshBasicMaterial({ color: 0xffc36a, toneMapped: false });
  const glowCyan = new THREE.MeshBasicMaterial({ color: 0x5fe6ff, toneMapped: false });
  const glowPink = new THREE.MeshBasicMaterial({ color: 0xff5fa2, toneMapped: false });

  if (cfg.perch) {
    // A real roof/balcony slab so the cover prop never floats in mid-air.
    box(2.8, 0.5, 3.6, 0, -0.25, 1.05, concrete);
    box(2.86, 0.07, 0.16, 0, 0.03, 2.82, steel);
  }

  if(cfg.kind==='column'){
    box(1,cfg.columnH,1,0,cfg.columnH/2,2.15,concrete);
    box(1.05,.2,1.05,0,.1,2.15,metal);
    box(1.04,.08,1.04,0,2.25,2.15,glowWarm);
    return g;
  }
  if(cfg.kind==='door-gun'){
    box(3.75,.28,2.42,0,-.13,.39,metal);box(3.75,.16,.26,0,.59,1.13,steel);
    box(.12,2.48,.18,-1.42,1.15,1.12,metal);box(.12,2.48,.18,1.42,1.15,1.12,metal);box(3.1,.15,.75,0,2.55,.75,metal);
    const gun=buildDoorGun();gun.position.set(-.41,1.04,.96);g.add(gun);g.userData.doorGun=gun;
    return g;
  }
  if(cfg.kind==='helicopter'){
    box(3.5,.95,.20,0,.48,1.38,metal);box(3.5,.12,.32,0,.99,1.38,steel);
    for(const x of [-1.68,1.68])box(.15,2.1,.24,x,1.6,1.38,dark);
    box(3.5,.14,.85,0,2.6,1.16,metal);
    return g;
  }
  if(cfg.kind==='car'){
    // Player occupies the rear passenger seat. The cabin is never faded;
    // the camera physically leans past the open side window.
    const vehicle=createUrbanVehicle({color:0x304d61,variant:1,player:true,openSide:0});
    vehicle.position.set(.54,0,forwardChase?.62:-.62);vehicle.rotation.y=forwardChase?Math.PI:0;
    const driver=createPersonRig(CAST[1],1.72,{armed:false});
    if(driver)seatDriver(vehicle,driver);
    g.add(vehicle);g.userData.isChaseCabin=true;
    return g;
  }

  const Z = 2.15;
  if(cfg.kind==='seatrow'){
    const stack=ammoCover(3.12);
    stack.position.z=Z;g.add(stack);
    return g;
  }
  if (cfg.kind === 'busstop') {
    box(1.3, 0.1, 0.46, 0, 0.52, Z, wood);
    box(1.3, 0.44, 0.09, 0, 0.78, Z + 0.24, woodDark);
    box(0.09, 0.54, 0.09, -0.55, 0.27, Z, metal);
    box(0.09, 0.54, 0.09, 0.55, 0.27, Z, metal);
    box(1.42, 0.06, 0.42, 0, 1.01, Z + 0.24, steel);
    box(0.6, 0.06, 0.1, -0.3, 0.69, Z - 0.16, steel);
    const sideNow = Number.isFinite(cfg.side) ? cfg.side : S.peekSide;
    const signSide = sideNow >= 0 ? -1 : 1;
    box(0.055, 1.98, 0.055, signSide * 0.84, 0.99, Z + 0.02, metal);
    box(0.46, 0.38, 0.055, signSide * 0.84, 1.97, Z + 0.015, blue);
    box(0.3, 0.05, 0.06, signSide * 0.84, 1.99, Z - 0.02, glowCyan);
    box(0.3, 0.05, 0.06, signSide * 0.84, 1.9, Z - 0.02, white);
  } else if (cfg.kind === 'fence') {
    box(0.075, 1.08, 0.075, -0.67, 0.54, Z, metal);
    box(0.075, 1.08, 0.075, 0.67, 0.54, Z, metal);
    box(1.44, 0.065, 0.065, 0, 0.94, Z, steel);
    box(1.44, 0.065, 0.065, 0, 0.54, Z, steel);
    box(1.44, 0.06, 0.07, 0, 1.06, Z, metal);
    for (let x = -0.52; x <= 0.521; x += 0.17) box(0.038, 0.96, 0.038, x, 0.53, Z, steel);
    box(1.36, 0.04, 0.035, 0, 0.78, Z - 0.045, glowWarm);
  } else if (cfg.kind === 'garbage') {
    for (const [bx, bodyMat] of [[-0.32, green], [0.32, blue]]) {
      box(0.58, 0.84, 0.56, bx, 0.45, Z, bodyMat);
      box(0.63, 0.1, 0.62, bx, 0.93, Z, dark);
      box(0.3, 0.05, 0.06, bx, 0.99, Z - 0.3, steel);
      box(0.2, 0.09, 0.035, bx, 0.63, Z - 0.3, glowCyan);
      box(0.62, 0.06, 0.6, bx, 0.04, Z, metal);
    }
  } else if (cfg.kind === 'crates') {
    box(1.16, 0.68, 0.62, 0, 0.34, Z, wood);
    box(0.82, 0.46, 0.54, 0.12, 0.91, Z, woodDark);
    box(0.5, 0.34, 0.5, -0.42, 0.7, Z + 0.02, woodDark);
    box(1.08, 0.055, 0.64, 0, 0.05, Z, steel);
    box(0.3, 0.06, 0.04, 0.12, 0.86, Z - 0.29, glowWarm);
    box(0.04, 0.62, 0.04, -0.48, 0.36, Z - 0.33, steel);
    box(0.04, 0.62, 0.04, 0.48, 0.36, Z - 0.33, steel);
  } else if (cfg.kind === 'lowbarricade') {
    const cases=ammoCover(4.48);cases.position.z=Z;g.add(cases);
  } else {
    // Fallback: a plain reception counter.
    box(1.34, 0.96, 0.44, 0, 0.49, Z, dark);
    box(1.44, 0.086, 0.58, 0, 1.02, Z, steel);
    box(1.2, 0.34, 0.05, 0, 0.76, Z - 0.25, woodDark);
    box(1.22, 0.055, 0.04, 0, 0.42, Z - 0.26, glowWarm);
    box(0.28, 0.22, 0.28, 0.4, 1.17, Z + 0.03, metal);
    box(0.2, 0.13, 0.035, 0.4, 1.18, Z - 0.12, glowCyan);
    box(0.06, 0.72, 0.06, -0.58, 0.36, Z, metal);
    box(0.06, 0.72, 0.06, 0.58, 0.36, Z, metal);
  }
  return g;
}

function prepareCoverFade(group) {
  const fadeMats = [];
  const seenMats = new Set();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m || seenMats.has(m)) continue;
      seenMats.add(m);
      m.userData.coverBase = {
        opacity: m.opacity == null ? 1 : m.opacity,
        transparent: !!m.transparent,
        depthWrite: m.depthWrite !== false,
      };
      fadeMats.push(m);
    }
  });
  group.userData.fadeMats = fadeMats;
}

function placePlayerCoverAt(group, cam, look) {
  const fx = look.x - cam.x, fz = look.z - cam.z;
  const fl = Math.hypot(fx, fz) || 1;
  group.position.set(cam.x, cam.y - 1.62, cam.z);
  group.rotation.y = Math.atan2(fx / fl, fz / fl);
  group.visible = true;
}

function applyCoverFade(g, fade) {
  g.visible = fade > 0.015;
  for (const m of g.userData.fadeMats || []) {
    const b = m.userData.coverBase;
    if (!b) continue;
    if (fade >= 0.999) {
      m.transparent = b.transparent;
      m.opacity = b.opacity;
      m.depthWrite = b.depthWrite;
    } else {
      m.transparent = true;
      m.opacity = b.opacity * fade;
      m.depthWrite = false;
    }
  }
}

function bindVcopPlayerCover(idx) {
  const covers = scene && scene.userData && scene.userData.vcopPlayerCovers;
  if (!Array.isArray(covers) || !covers.length) return false;
  const g = covers[Math.max(0, Math.min(covers.length - 1, idx | 0))];
  if (!g) return false;
  S.playerCover = g;
  S.peekKind = g.userData.peekKind || 'barricade';
  S.peekSide = g.userData.peekSide || 1;
  S.playerCoverLabel = g.userData.label || 'barricade';
  return true;
}

function setupPlayerCover(wave, areaMode) {
  const cfg = choosePlayerCoverConfig(wave, areaMode, 0);
  if (areaMode === 'vcop' && !wave.mechanicalEncounter && bindVcopPlayerCover(S.road ? S.road.idx : 0)) return;
  if (areaMode === 'chase') S.peekSide = 1;
  S.peekKind = cfg.cameraKind || 'barricade';
  S.playerCoverLabel = wave.riverEvent?'terrace rail':(wave.ionSweep||wave.watch==='gallery')?'roof parapet':cfg.label;
  if(wave.sweepPeekSide)S.peekSide=wave.sweepPeekSide;
  S.playerCover = (wave.ionSweep||wave.watch==='gallery')?glasshouse.parapet():buildPlayerCoverGroup(cfg,!!wave.forwardChase);
  prepareCoverFade(S.playerCover);
  S.playerCover.visible = false;
  if (S.crowdGroup) S.crowdGroup.add(S.playerCover);
}

function positionPlayerCoverProp() {
  const g = S.playerCover;
  if (!g) return;
  const fade = 1 - clamp(((S.peekVis || 0) - 0.04) / 0.34, 0, 1);
  // Staged VCOP covers are fixed stage geometry: never hide or re-anchor them
  // during rail transitions; only fade them out while the player peeks.
  if(g.userData?.sharedCounter)return;
  if (g.userData && g.userData.stagedCover) {
    applyCoverFade(g, fade);
    return;
  }
  const on = !!(S.wave && !S.rail && !(S.road && S.road.moving)
    && (S.phase === 'playing' || S.phase === 'resolved' || S.phase === 'paused'));
  // While a rail runs the area's foreground cover stays parked at its vantage:
  // the first departure frame matches the area's last frame (the prop does
  // not vanish), and the destination's cover is already waiting before the
  // rail ends (it does not pop in on the first free frame).
  const parked = !!(S.wave && S.rail && S.baseCam && S.baseLook);
  if(g.userData.isChaseCabin){
    g.visible=!!S.wave&&['playing','resolved','paused'].includes(S.phase);
    const stop=S.rail?.parkedStop||(S.rail?.mode==='departure'&&S.rail.set?.carStop);
    const merge=S.rail?.parkedStop?1:stop?carStopProgress(S.rail.t/S.rail.dur).merge:0;
    g.position.set(S.baseCam.x+(S.driverLane||0)+(S.rail?.set?.boarding?pullAway(S.rail.t/S.rail.dur).offset:0)+(stop?(stop.park[0]-stop.start[0])*merge:0),0,S.baseCam.z+(stop?(stop.park[2]-stop.start[2])*merge:0));
    g.rotation.y=Math.PI+(stop?Math.sin(merge*Math.PI)*.15:0);
    for(const w of g.children[0].userData.wheels)w.spin.rotation.x=-(S.chaseElapsed||0)*26/.34;
    return;
  }
  if (!on && !parked) { g.visible = false; return; }
  if(g.userData.doorGun){
    if(!on){g.visible=false;return;}
    g.visible=true;const f=LOOK_V.clone().sub(CAM_V);g.position.set(CAM_V.x,CAM_V.y-1.62,CAM_V.z);g.rotation.y=Math.atan2(f.x,f.z);
    const mount=g.userData.doorGun.userData.pivot;
    const target=aimDir();const base=g.rotation.y;mount.rotation.y=Math.max(-.48,Math.min(.48,Math.atan2(Math.sin(Math.atan2(target.x,target.z)-base),Math.cos(Math.atan2(target.x,target.z)-base))));mount.rotation.x=-Math.max(-.38,Math.min(.38,Math.asin(target.y)));
    g.userData.doorGun.visible=true;return;
  }
  // Fade the whole cover prop out as the player leans into a peek so the
  // barricade / pillar / car frame can never clip across the shooting view.
  applyCoverFade(g, fade);
  if (!g.visible) return;
  if(g.userData.parapet){
    g.quaternion.copy(wideCam.quaternion);
    g.position.set(0,-1.2*.90*Math.tan(wideCam.fov*Math.PI/360),-1.2).applyQuaternion(g.quaternion).add(wideCam.position);
    return;
  }
  if (S.rail?.mode!=='flyIn'&&((parked && !on) || (S.wave?.location==='glasshouse' && S.baseCam && S.baseLook))) {
    const ax = S.baseLook.x - S.baseCam.x, az = S.baseLook.z - S.baseCam.z, al = Math.hypot(ax, az) || 1;
    g.position.set(S.baseCam.x, S.wave?.mode === 'chase' ? 0 : S.baseCam.y - 1.62, S.baseCam.z);
    g.rotation.y = Math.atan2(ax / al, az / al);
    return;
  }
  const fx = LOOK_V.x - CAM_V.x, fz = LOOK_V.z - CAM_V.z;
  const fl = Math.hypot(fx, fz) || 1;
  const chase = !!(S.wave && S.wave.mode === 'chase');
  // The downward insertion angle intersects the standard level-flight sill.
  const sill=S.wave?.sgFlight&&S.wave?.airborne&&!chase ? .68 : 0;
  g.position.set(CAM_V.x, chase ? 0 : CAM_V.y - 1.62 - sill, CAM_V.z);
  g.rotation.y = Math.atan2(fx / fl, fz / fl);
}

function buildMedkitProp(m) {
  const g = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({ color: 0xe8f4ef, roughness: 0.42, metalness: 0.1 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x3dff9a, toneMapped: false, transparent: true, opacity: 0.95 });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x3dff9a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.34), caseMat);
  g.add(core);
  const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.37), glowMat);
  g.add(crossA);
  const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.37), glowMat);
  g.add(crossB);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 26), ringMat);
  ring.rotation.x = Math.PI / 2; ring.position.y = -0.72; g.add(ring);
  g.position.set(m.x, m.y, m.z);
  return { group: g, glowMat };
}

// Remove the medkit from the scene for good: hidden, untraced and disposed so
// a collected kit can never linger in front of the camera.
function removeMedkit(dispose) {
  const g = S.medkitGroup;
  if (g) {g.visible=false;g.traverse(o=>{o.visible=false;});removeFromParentNode(g);if(dispose)disposeOwned(g);}
  S.medkitGroup = null;
  S.medkitGlowMat = null;
}

// Strip the current area's actors and shootables while keeping the scene itself
// visible for the turn-away half of a district transfer.
function removeFromParentNode(o) {
  if (!o) return;
  if (o.parent) o.parent.remove(o);
  else if (scene) scene.remove(o);
}
function clearAreaProps() {
  clearIncomingRockets();
  if (S.crowdGroup || S.bombGroup) {
    for(const c of S.chars||[])if(c.signal)stepSignal(c,1);
    removeFromParentNode(S.crowdGroup);removeFromParentNode(S.bombGroup);disposeOwned(S.crowdGroup);disposeOwned(S.bombGroup);
  }
  S.crowdGroup = null;
  S.bombGroup = null; S.bombGlowMat = null;
  removeMedkit(true);
  S.chars = [];
  S.reserveReleasePending=null;S.roofLandingPending=null;S.roofReserveRoutePending=null;pendingHostageEscapes.clear();
  S.wave = null;
  S.road = null;
  S.bombActive = false; S.bombDone = false;
  S.medkitActive = false; S.medkitDone = false;
}

function releaseArrivalRoot(root = S.arrivalRoot) {
  if (!root) return;
  restoreStairwellVolume(root);
  root.removeFromParent();
  disposeOwned(root);
  if (S.arrivalRoot === root) S.arrivalRoot = null;
}

// Camera start offset for the walk-in half of a rail transfer: a small step
// back and to the side of the vantage, easing to zero as the camera settles.
function walkInPos(base, fwd, sign, amt) {
  const flat = fwd.clone(); flat.y = 0;
  if (flat.lengthSq() < 1e-6) flat.set(0, 0, -1); else flat.normalize();
  const side = new THREE.Vector3(-flat.z, 0, flat.x);
  const p = base.clone();
  p.addScaledVector(flat, -RAIL_WALK_BACK * amt);
  p.addScaledVector(side, sign * RAIL_WALK_SIDE * amt);
  p.y += Math.sin(amt * Math.PI * 2.5) * 0.035 * amt;
  return p;
}

// Visible route endpoints are sheltered alcoves, so escape ends inside a
// doorway instead of vanishing in the middle of the pedestrian lane.
function buildSniperExitProps(locId){
  const exits=sniperExitPortals(locId,LOCATIONS[locId]?.routes||[]);
  const wall=new THREE.MeshStandardMaterial({color:0x43515a,roughness:.84}),back=new THREE.MeshStandardMaterial({color:0x161d23,roughness:1}),light=new THREE.MeshBasicMaterial({color:0x9bffd7});
  for(const p of exits){
    if(p.existing)continue;
    const g=new THREE.Group();g.position.set(p.end.x,0,p.end.z);g.rotation.y=Math.atan2(p.dx,p.dz);S.crowdGroup.add(g);
    const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);};
    for(const x of [-1.13,1.13])box(.24,2.65,1.75,x,1.325,-.35,wall);
    box(2.5,.25,1.75,0,2.775,-.35,wall);box(2.5,2.65,.18,0,1.325,.55,back);
    box(.9,.12,.08,0,2.51,-1.27,light);
  }
}

function loadWave(wave, opts) {
  if (S.rail?.mode === 'stream' && !S.rail.switched) cancelSharedStage();
  if (S.rail?.stage && !S.rail.stage.activated) { try { S.rail.stage.release(); } catch (e) { /* best effort */ } }
  if (!scene) scene = new THREE.Scene();
  clearEnemyTracers();clearIncomingRockets();
  for(const c of S.chars||[])if(c.signal)stepSignal(c,1);
  const losBoxes = []; // cover-prop boxes that block bullets / line of sight
  const keepClock = !!(opts && opts.keepClock);
  const areaMode = wave.mode || 'sniper';
  if(S.arrivalRoot)releaseArrivalRoot(S.arrivalRoot);
  S.rail = null;
  S.road = null;
  S.flank=0;S.flankX=0;
  S.waveT = 0;
  S.reserveReleasePending=null;S.roofLandingPending=null;S.roofReserveRoutePending=null;pendingHostageEscapes.clear();
  // Give the player a short, visible reorientation window at every new area.
  // The clock begins on the first free-play frames, not during the arrival rail.
  S.aimHandoff = 1.8;
  S.nextEntryAt=0;S.roofReleaseT=0;S.lastChaseArrival=0;S.chasePhase=0;S.chasePhaseT=0;S.convoyRetreat=null;S.traffic=null;S.dodge=null;S.driverGoal=S.driverLane=0;S.chaseElapsed=0;S.boardingTime=null;S.chaseLaunch=0;S.fleePlanAfter=0;S.navAfter=0;S.reserveCheckAfter=0;
  S.director=null;S.waveShot = false;
  S.sniperAwake = false;S.roofReleaseT=0;
  S.roofLandingT = 0.9;
  S.contractMarkT = 0;
  S.contractRevealed = false;
  S.contractLeaveT = 0;
  S.sniperReactionShots = 0;
  S.mouseAim = null;
  releasePeekInputs();
  S.peekVis = 0;
  S.wasPeeking = false;
  S.barrels = [];
  S.playerCover = null;
  S.rappelHelis = [];S.rockets=[];
  S.peekKind = 'barricade';
  S.peekSide = ((S.waveIdx + S.contractIdx) % 2) ? 1 : -1;
  if (S.crowdGroup) {removeFromParentNode(S.crowdGroup);disposeOwned(S.crowdGroup);}
  if (S.bombGroup) {removeFromParentNode(S.bombGroup);disposeOwned(S.bombGroup);S.bombGroup=null;S.bombGlowMat=null;}
  removeMedkit(true);
  applyLocation(wave.location || S.contract.location, wave);
  scene.userData.trainMotion?.reset();
  S.impactCovers=(areaMode==='vcop'||wave.airborne)?[...(scene.userData.impactCovers||[])]:[];
  scene.updateMatrixWorld(true);
  applyWeather(wave.weather || 'clear');
  S.crowdGroup = new THREE.Group();
  scene.add(S.crowdGroup);
  if(areaMode==='sniper'&&wave.location!=='glasshouse'&&!wave.airborne&&!wave.mechanicalEncounter)buildSniperExitProps(wave.location);

  S.walkGroups = {};
  for (const k of Object.keys(wave.walkGroups || {})) {
    const wg = Object.assign({}, wave.walkGroups[k]);
    wg.speed *= CHAR_SCALE;
    S.walkGroups[k] = wg;
  }

  const warmRigs = preparedRigs.get(wave);
  preparedRigs.delete(wave);
  ensureSniperBoss(wave);
  S.relief=reliefPlan(wave);S.reliefTitle=null;
  if(wave.watch&&scene.fog)scene.background=scene.fog.color.clone();
  const headgear=new Map();
  S.chars = wave.chars.concat(S.relief?.actors||[]).map((ch,actorIndex) => {
    const vest=false; // explosive runners retired; retain armed shotgun role
    const armed = ch.role === 'enemy' || ch.role === 'boss' || ch.role === 'subboss' || ch.role === 'sniper';
    const modelH = ch.height;
    const car = ch.role === 'car';
    const rig = car || ch.mechanicalBoss ? null : (warmRigs?.[actorIndex] || makeWaveRig(ch));
    if (rig) {
      rig.idlePhase=((ch.phase||0)*0.317)%1;
      rig.root.position.set(ch.x, ch.y || 0, ch.z);
      rig.root.rotation.y = ch.faceY;
      S.crowdGroup.add(rig.root);
      if (ch.walk) setAnim(rig, 'Walk', { speed: (wave.walkGroups[ch.walk] || {}).speed || 0.9 });
      else if (ch.pose === 'sit') setAnim(rig, 'SitDown', { freeze: true });
      else setAnim(rig, (ch.role==='civilian'||ch.role==='contract')?civilianIdleName(ch):'Idle');
    }
    const mapped = Object.assign({}, ch, { bossHit:false, id:ch.id??'actor-'+actorIndex, height: ch.mechanicalBoss?modelH:modelH * CHAR_SCALE, rig, rigYaw: ch.faceY || 0, car, carMesh: null, wheels: [], waitPeek: false, down: false, dying: false, dyingT: 0, overkill: 0, escaped: false, escaping: false, aimT: 0, aimWait: 0, aimSlot: false, aimQueueTime:0, inDanger: false, vcopAimOn: false, kick: 0, hidden: false, popCycle: false, popUp: false, popT: 0, coverK: 0, hasCover: false, coverState: 'exposed', coverX: ch.x, coverY: ch.y || 0, coverZ: ch.z, reactT: 0, runT: 0, runDur: 0, runFromX: ch.x, runFromY: ch.y || 0, runFromZ: ch.z, panicT: 0, panicKind: null, fleeX: ch.x, fleeZ: ch.z, fleeSpeed: 0, fleeDirX: 0, fleeDirZ: 0, fleeMode: null, coverGroup: ch.spotGroup || null, coverTop: 0, coverHittable: false, peekX: Number.isFinite(ch.peekX) ? ch.peekX : ch.x, peekZ: Number.isFinite(ch.peekZ) ? ch.peekZ : ch.z, peekSide: ch.peekSide || 1, flinch: 0, flinchSide: 1 });
    if(armed&&rig){
      const group=ch.arcadeScene??0;
      const count=headgear.get(group)||0;
      const boss=ch.role==='boss'||ch.role==='subboss'||ch.rpgBoss;
      mapped.helmetOn=fitHelmet(rig,true);
      if(!boss&&mapped.helmetOn){
        if((count+group)%2===0)mapped.helmetOn=fitHelmet(rig,false);
        headgear.set(group,count+1);
      }
    }
    if(vest){
      mapped.vest=true;mapped.name='Blast runner';mapped.weapon=null;
      const lamp=new THREE.MeshStandardMaterial({color:0xff4110,emissive:0xff2100});
      mapped.vestLamp=lamp;
      mapped.vestMesh=new THREE.Group();rig.root.add(mapped.vestMesh);
      for(const x of [-.12,0,.12]){
        const panel=new THREE.Mesh(new THREE.BoxGeometry(.105,.29,.09),lamp);
        panel.position.set(x,1.24,.18);mapped.vestMesh.add(panel);
      }
      rig.root.updateMatrixWorld(true);
      rig.bones.spine_02?.attach(mapped.vestMesh);
    }
    if(ch.activity==='cafe'){
      const furniture=new THREE.Group();furniture.position.set(ch.x,ch.y||0,ch.z);furniture.rotation.y=ch.faceY;
      const wood=new THREE.MeshStandardMaterial({color:0x755044,roughness:.8}),metal=new THREE.MeshStandardMaterial({color:0x293b42,metalness:.5,roughness:.5});
      const add=(w,h,d,x,y,z,mat)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);furniture.add(o);};
      add(.48,.08,.48,0,.47,-.02,wood);add(.48,.45,.07,0,.73,-.24,wood);
      for(const x of [-.18,.18])for(const z of [-.18,.18])add(.045,.44,.045,x,.23,z,metal);
      add(.68,.065,.6,0,.73,.68,wood);add(.08,.71,.08,0,.35,.68,metal);add(.50,.04,.44,0,.025,.68,metal);add(.09,.12,.09,.12,.82,.66,metal);
      S.crowdGroup.add(furniture);
    }
    if(ch.mechanicalBoss){
      mapped.machineMesh=buildMachine(ch.machineKind);
      if(ch.machineSlot){
        mapped.aimWait=1.25*ch.machineSlot;
        for(const pod of mapped.machineMesh.userData.launchers){pod.hp=0;pod.group.visible=false;}
      }
      S.crowdGroup.add(mapped.machineMesh);mapped.bossShootTime=ch.bossShootTime;mapped.aimAgain=ch.aimAgain;updateMachine(mapped,wave,0,0,CAM_V);}
    if (car) { initChaseDurability(mapped); mapped.carMesh = buildChaseCar(mapped, S.crowdGroup, !!wave.sgFlight); syncChaseCar(mapped); }
    if(ch.mountedGunner||ch.rocketChaseBoss){mapped.maxHp=chaseDurability(true).commander;mapped.hp=mapped.maxHp;}
    if(ch.carGunner){mapped.hidden=true;if(mapped.rig)mapped.rig.root.visible=false;}
    if(ch.roofReserve||ch.relief!=null){mapped.pendingRoof=true;mapped.hidden=true;if(mapped.rig)mapped.rig.root.visible=false;}
    if (ch.chaseReserve) {mapped.pendingChase=true;mapped.hidden=true;if(mapped.rig)mapped.rig.root.visible=false;if(mapped.carMesh)mapped.carMesh.visible=false;}
    return mapped;
  });
  S.escorts=S.chars.filter(c=>c.escortFor!=null);
  for(const c of S.escorts)c.rig.root.visible=false;
  S.chars=S.chars.filter(c=>c.escortFor==null);
  for (const ch of S.chars) {
    if (ch.role === 'contract') ch.aimT = 1e9;
  }
  assignPedestrians(wave,S.chars);
  if(wave.watch==='street')meetBroker(S.chars,nextMeeting());
  // Ground-clamp sniper actors to their platform: elevated spots keep their
  // balcony/window/bridge height, avenue sidewalk spots sit on the kerb plane,
  // and negative/undefined ground positions can never sink a rig into the road.
  if (areaMode === 'sniper') {
    const locId = wave.location || S.contract.location;
    for (const ch of S.chars) {
      if (!ch.rig || ch.role === 'car'||ch.mechanicalBoss) continue;
      const y0 = Number.isFinite(ch.y) ? ch.y : 0;
      if (ch.surveyedRoof || ch.place === 'elevated' || y0 > 0.25) continue;
      const floor = locId === 'avenue' && Math.abs(ch.x) >= 6.5 && Math.abs(ch.x) <= 11.1 ? 0.06 : 0;
      if (y0 < floor - 0.005) {
        ch.y = floor;
        ch.coverY = floor;
        ch.runFromY = floor;
        if (ch.rig && ch.rig.root) ch.rig.root.position.y = floor;
      }
    }
  }
  if(areaMode==='sniper'&&!wave.watch&&wave.location==='avenue'){
    // A sidewalk pedestrian starts at the real access stairs, making upward
    // trips visible even in contracts with no civilian spawned on the bridge.
    const c=S.chars.find(c=>c.role==='civilian'&&!c.walk&&!(c.y>.55)&&c.pose!=='sit'&&!c.socialPartner);
    if(c){
      const side=Math.sign(c.x||1),pts=avenueStairPath(side),start=pts[0];
      if(!S.chars.some(o=>o!==c&&Math.hypot(o.x-start.x,o.z-start.z)<.65&&Math.abs((o.y||0)-start.y)<.6)){
        c.x=start.x;c.y=start.y;c.z=start.z;
        c.stairPatrol=pathMove(pts,1);c.stairPatrol.dur=c.stairPatrol.len/1.65;
        if(c.rig)c.rig.root.position.set(c.x,c.y,c.z);
      }
    }
  }
  // shuffle aim slots so each wave's targets start aiming at scattered times
  const aimTargets = S.chars.filter((ch) => ch.isTarget && ch.role !== 'contract' && ch.role !== 'car');
  const aimSlots = aimTargets.map((_, i) => i);
  for (let i = aimSlots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = aimSlots[i]; aimSlots[i] = aimSlots[j]; aimSlots[j] = tmp;
  }
  aimTargets.forEach((ch, i) => {
    const fuse=initialAimT(ch.role, ch.tag, aimSlots[i]);
    ch.aimT=areaMode==='chase'?chaseAimSeconds(fuse):fuse;
    if(areaMode==='chase'){ch.aimAgain=chaseAimSeconds(ch.aimAgain||AIM_AGAIN);ch.chaseAimSpan=ch.aimT;}
  });
  // ---- cover firefight AI: every armed gunman uses cover in both modes ----
  // Virtua Cop: gunmen start crouched behind the street's real cover props,
  // grouped into three camera sections; they pop up in bursts, duck again fast
  // and sprint to new cover when allies die. Their aim fuses run 50% longer
  // (VCOP_AIM_MULT = 1.5), and taking cover resets the aim to a fresh countdown
  // so nobody pops back up already at 0% and insta-shoots.
  // Sniper: every gunman gets a low cover prop at their spot and starts beside
  // it. When a soldier drops they duck or run back behind cover and start
  // peeking/ducking. Sniper aim clocks tick through cover.
  setupPlayerCover(wave, areaMode);
  S.allyDeaths = 0;
  S.combatPanic = false;
  S.comboHits = 0;
  S.comboId = null;
  S.comboT = 0;
  if (areaMode === 'vcop') {
    // HP is assigned before character creation so the fitted uniform matches.
    // Rocket troopers have 3 HP; shotgun rushers, bosses and sub-bosses have 5.
    // Repeated hits before the combo cools build a multiplier.
    for (const ch of S.chars) {
      if (!ch.isTarget || ch.mechanicalBoss || ch.role === 'contract' || (ch.role === 'boss' && ch.bossBattle)) continue;
      const hp = ch.vest?2:ch.shotgunner ? SHOTGUN_RUSHER_HP : ch.rocketTrooper ? ROCKET_TROOPER_HP : ch.role === 'boss' || ch.role === 'subboss' ? 5 : (ch.maxHp??ch.hp??3);
      if(ch.rpgBoss){ch.maxHp=ch.hp=hp;continue}
      fitVcopProtection(ch,hp);
      if(ch.ionBoss){
        ch.bossCovers=vcopBossPhaseCoverSet(wave,ch.arcadeScene).filter(v=>!wave.arcadeLayout.enemySpots.some(o=>o.shared&&o.x===v.x&&o.z===v.z));
        ch.bossShootTime=VCOP_BOSS_AIM;ch.bossCoverIdx=0;
      }
    }
    for (const ch of aimTargets) {
      ch.aimT = VCOP_SHOOT_TIME;
      ch.aimAgain = VCOP_SHOOT_TIME;
      ch.inDanger = false;
      ch.vcopAimOn = false;
    }
    if (wave.vantage && Array.isArray(wave.vantage.roadStops) && wave.vantage.roadStops.length > 1) {
      const stops = wave.vantage.roadStops;
      const looks = wave.vantage.roadLooks || stops.map(() => wave.vantage.look);
      const ctrl = wave.vantage.roadCtrl || [];
      S.road = {
        stops:stops.slice(), looks:looks.slice(), ctrl, idx: 0, moving: false, aimHold: 0.6, t: 0, dur: 2.0, readyT: 0, toIdx: 0, pendingBossPhase: false,
        fromCam: new THREE.Vector3(), fromLook: new THREE.Vector3(),
        p0: new THREE.Vector3(), p1: new THREE.Vector3(), p2: new THREE.Vector3(),
        transitions: (wave.vantage && wave.vantage.roadTransitions) || null,
        areas: (wave.vantage && wave.vantage.roadAreas) || null,
        pathPts: [], pathCum: [], pathLen: 0, trans: null,
      };
      const stop0 = stops[0];
      const sorted = aimTargets.slice().sort((a, b) => {
        const da = Math.hypot(a.x - stop0.x, a.z - stop0.z);
        const db = Math.hypot(b.x - stop0.x, b.z - stop0.z);
        return (da - db) || ((a.tag || 0) - (b.tag || 0));
      });
      const n = sorted.length, groups = stops.length;
      sorted.forEach((ch, i) => {
        let g = Math.min(groups - 1, Math.floor((i * groups) / Math.max(1, n)));
        if (typeof ch.arcadeScene === 'number') g = Math.max(0, Math.min(groups - 1, ch.arcadeScene));
        if (ch.captor && ch.arcadeScene==null) g = 0;
        ch.roadGroup = g;
        ch.sceneReady = false;
        if (ch.role === 'boss' && ch.bossBattle) {
          initBossCoverMeta(ch);
          ch.sceneReady = true;
          if (ch.rig && ch.rig.root) {
            ch.rig.root.position.set(ch.x, ch.y || 0, ch.z);
            ch.rig.root.visible = true;
            setAnim(ch.rig, 'Idle');
          }
          return;
        }
        if (ch.shotgunner&&!(wave.roofLanding&&g===0)) { ch.coverX=ch.x;ch.coverY=ch.y||0;ch.coverZ=ch.z;ch.sceneReady=false;ch.hasCover=true;ch.popCycle=true;ch.hidden=true;ch.coverState='cover';ch.coverK=1;ch.rushWait=0;setCoverMeta(ch);return; }
        if(ch.walk&&!ch.captor){
          const spots=(wave.arcadeLayout?.enemySpots||[]).filter(p=>p.scene===g&&!aimTargets.some(o=>o!==ch&&Math.hypot(o.x-p.x,o.z-p.z)<1.1));
          const spot=spots.sort((a,b)=>Math.hypot(a.x-ch.x,a.z-ch.z)-Math.hypot(b.x-ch.x,b.z-ch.z))[0];
          if(spot){Object.assign(ch,{x:spot.x,y:spot.y||0,z:spot.z,peekX:spot.peekX??spot.x,peekZ:spot.peekZ??spot.z,coverGroup:spot.group,walk:null});}
        }
        if (ch.captor || ch.walk) {
          ch.sceneReady=true;
          ch.coverTop = 0; ch.coverHittable = false;
          ch.popUp = true; ch.hidden = false;
          return;
        }
        setCoverMeta(ch);
        ch.popCycle = true;
        ch.hasCover = true;
        ch.coverState = 'cover';
        ch.popUp = false;
        ch.coverK = 1;
        ch.hidden = true;
        ch.popT = 0;
        ch.coverX = ch.x; ch.coverY = ch.y || 0; ch.coverZ = ch.z;
        if (ch.rig && ch.rig.root) {
          ch.rig.root.position.y = ch.y || 0;
          setAnim(ch.rig, 'Idle');
        }
      });
      // Keep the opening point defender at the counter even if the cast
      // generator assigned that spot to the rushing shotgunner.
      if(wave.arcadeLayout.ion)for(const spot of wave.arcadeLayout.enemySpots.filter(s=>s.shared)){
        const group=aimTargets.filter(c=>c.roadGroup===spot.scene);
        const holder=group.find(c=>Math.hypot(c.x-spot.x,c.z-spot.z)<.1);
        if(!holder?.shotgunner)continue;
        const other=group.find(c=>!c.shotgunner&&!c.captor&&c.popCycle);
        if(!other)continue;
        for(const key of ['x','y','z','homeX','homeZ','coverX','coverY','coverZ','peekX','peekZ','peekSide','faceY','coverGroup','spotGroup']){
          [holder[key],other[key]]=[other[key],holder[key]];
        }
        for(const c of [holder,other]){c.coverX=c.x;c.coverY=c.y;c.coverZ=c.z;setCoverMeta(c);c.rig?.root.position.set(c.x,c.y,c.z)}
      }
      // Opening VCOP crew cap: keep VCOP_INITIAL_CREW regular cover raiders
      // active per section; hold the rest off-stage as backup reinforcements.
      const crewByGroup = new Map();
      for (const ch of S.chars) {
        if(ch.upperEntry){
          ch.vcopReserveOrder=ch.tag%2?2.5:.5;
          stageVcopReserve(ch,wave.arcadeLayout);
          continue;
        }
        if (!ch.isTarget || !['enemy','sniper'].includes(ch.role) || ch.captor || (ch.shotgunner&&!(wave.roofLanding&&ch.roadGroup===0)) || ch.walk || !ch.popCycle) continue;
        const g = ch.roadGroup;
        if (!crewByGroup.has(g)) crewByGroup.set(g, []);
        crewByGroup.get(g).push(ch);
      }
      for (const crew of crewByGroup.values()) {
        const groupIndex=crew[0].roadGroup;
        const shared=wave.arcadeLayout.enemySpots.find(p=>p.scene===groupIndex&&p.shared);
        for(const c of assignRearPosts(crew,wave.arcadeLayout.scenes[groupIndex],shared)){
          setCoverMeta(c);c.rig?.root.position.set(c.x,c.y||0,c.z);
        }
        const view=stops[crew[0].roadGroup];
        crew.sort((a,b)=>Math.hypot(a.x-view.x,a.z-view.z)-Math.hypot(b.x-view.x,b.z-view.z));
        if(wave.arcadeLayout.ion){
          const point=wave.arcadeLayout.enemySpots.find(p=>p.scene===crew[0].roadGroup&&p.shared);
          const index=crew.findIndex(c=>point&&Math.hypot(c.x-point.x,c.z-point.z)<.1);
          if(index>0)crew.unshift(...crew.splice(index,1));
        }
        if(wave.arcadeLayout.nsLine)crew.sort((a,b)=>b.z-a.z);
        else if(crew.length>2)crew.splice(1,0,crew.pop());
        const fixed=aimTargets.filter(c=>c.roadGroup===crew[0].roadGroup&&!crew.includes(c)&&!c.upperEntry&&!c.vest).length;
        const shortHold=wave.arcadeLayout.bay&&!wave.arcadeLayout.scenes[crew[0].roadGroup].advance;
        const landing=wave.roofLanding&&crew[0].roadGroup===0;
        let startAt = wave.arcadeLayout.nsLine?crew.filter(c=>c.z>wave.arcadeLayout.rooms[groupIndex].center.z-3).length:landing?0:shortHold ? Math.max(0,Math.min(3-fixed,crew.length-1)) : wave.arcadeLayout.ion ? Math.max(0,Math.min(4-fixed,crew.length-3)) : Math.min(crew.length,Math.max(0,4-fixed-(wave.bossBattle&&!crew.some(c=>c.role==='boss')&&crew[0].roadGroup>0?1:0)),2+Math.floor(Math.random()*3));
        const connected=!!wave.arcadeLayout.transitions?.[groupIndex]?.entry&&!landing;
        if(connected&&!stagedMrt(wave.arcadeLayout,groupIndex))startAt=Math.min(startAt,Math.max(1,crew.length-2));
        if(wave.arcadeLayout.street&&scene.userData.upperPosts?.[groupIndex]&&crew.length>=2)startAt=Math.max(2,startAt);
        const column=wave.arcadeLayout.street&&wave.arcadeLayout.enemySpots.find(p=>p.scene===groupIndex&&p.natural);
        if(column&&!shortHold&&crew.length>3)startAt=Math.max(3,startAt);
        if(wave.arcadeLayout.scenes[groupIndex].upper?.overpass)startAt=Math.min(3,crew.length);
        stageTeam(crew,scene.userData.upperPosts?.[groupIndex],startAt,view);
        if(column){
          // Keep the shared advance post occupied. A short hold can open
          // directly with the colonnade defender instead.
          const active=crew.slice(0,startAt).filter(c=>!c.upperPost);
          const guard=active.find(c=>Math.hypot(c.x-column.x,c.z-column.z)<.3)
            ||active.find(c=>shortHold||Math.hypot(c.x-shared.x,c.z-shared.z)>.3);
          if(guard){
            Object.assign(guard,{x:column.x,z:column.z,coverX:column.x,coverZ:column.z,
              peekX:column.peekX,peekZ:column.peekZ,peekSide:column.peekSide,
              coverGroup:column.group,coverStyle:null,spotGroup:column.group});
            setCoverMeta(guard);guard.rig?.root.position.set(column.x,0,column.z);
          }
        }
        if(connected&&wave.arcadeLayout.nsLine){
          // Keep posts that cannot be reached from the gangway occupied from the start.
          const L=wave.arcadeLayout,stop=L.scenes[groupIndex].advance;
          const depth=entryDepth(stop.cam,stop.look),gate=reverseConnector(L,groupIndex,1).at(-1);
          const rear=crew.slice(startAt),extra=vcopNavExtras();
          const reachable=new Set(rear.filter(c=>approaches(planVcopVaultPath(L,gate,c,extra),depth)));
          rear.sort((a,b)=>Number(reachable.has(a))-Number(reachable.has(b)));
          crew.splice(startAt,rear.length,...rear);
        }
        let activeIdx = 0;
        crew.forEach((ch, i) => {
          ch.roofWave=!!landing;
          const staged=stagedMrt(wave.arcadeLayout,groupIndex);
          const hiddenCount=connected?Math.min(2,Math.max(0,crew.length-startAt-1)):0;
          ch.rearHold = staged && i>=startAt && i<crew.length-hiddenCount;
          ch.vcopReserve = !ch.rearHold && i >= startAt;
          ch.vcopReserveOrder = ch.vcopReserve ? i - startAt + 1 : 0;
          ch.vcopReleased = false;
          ch.vcopEntering = false;
          if (ch.vcopReserve) { stageVcopReserve(ch, wave.arcadeLayout); return; }
          // All opening defenders begin tucked into their assigned cover.
          ch.popT = coverHideDelay(ch,0.12 + (activeIdx++ % 4)*0.12 + Math.random()*0.12);
        });
      }
      for(const c of aimTargets.filter(c=>c.vest)){
        c.vcopReserveOrder=1+S.chars.filter(o=>o.roadGroup===c.roadGroup&&o.vcopReserve).length;
        stageVcopReserve(c,wave.arcadeLayout);
      }
      for(const c of aimTargets)if(c.roadGroup>0&&c.rig)c.rig.root.visible=false;
      activateRoadGroup(0);
    }
  } else if (areaMode === 'sniper') {
    // Sniper sections: every regular gunman is a one-shot drop again.
    // Sniper: every armed non-captor soldier has a cover anchor + prop and
    // starts exposed beside it; the first ally lost makes them use it.
    const coverVariants = ['barrier', 'car', 'adstand', 'crates', 'planter'];
    let coverIdx = 0;
    for (const ch of aimTargets) {
      if (ch.captor||ch.pendingRoof||ch.mechanicalBoss) continue;
      if (ch.role === 'boss' && ch.bossBattle) {
        initBossCoverMeta(ch);
        continue;
      }
      const ci = coverIdx++;
      // Elevated balcony/window/skybridge actors keep clear silhouettes: a
      // ground-cover barrier in front of them plus the building geometry was
      // fully obscuring them from the sniper nest.

      ch.popCycle = true;
      ch.hasCover = true;
      ch.coverState = 'exposed';
      ch.popUp = true;
      ch.hidden = false;
      ch.coverK = 0;
      ch.popT = 2.6 + Math.random() * 3.2;
      ch.coverX = ch.x; ch.coverY = ch.y || 0; ch.coverZ = ch.z;
      const variant = (ch.y||0)>.55 ? 'barrier' : coverVariants[Math.abs(Math.round(ch.x * 3.1 + ch.z * 1.7 + (ch.y || 0) * 2.3 + ci * 1.9)) % coverVariants.length];
      ch.coverStyle = variant;
      setCoverMeta(ch);
      if(wave.location!=='glasshouse'&&(ch.y||0)<=.55){
        const barrier = buildCoverBarrier(ch, wave.vantage.cam, variant);
        if (S.crowdGroup) S.crowdGroup.add(barrier);
        S.impactCovers.push(barrier);
        losBoxes.push(sniperCoverBox(ch, wave.vantage.cam, variant));
      }
      if (!ch.walk && wave.mode!=='sniper') {
        // Some gunmen open the area already crouched behind their cover.
        ch.coverState = 'cover';
        ch.popUp = false;
        ch.hidden = true;
        ch.coverK = 1;
        ch.popT = coverHideDelay(ch, 0.25 + Math.random() * 0.4);
        ch.x = ch.coverX; ch.z = ch.coverZ;
        if (ch.rig && ch.rig.root) {
          ch.rig.root.position.set(ch.x, ch.y || 0, ch.z);
          setAnim(ch.rig, 'Idle');
        }
      }
    }
    // Barricades stay in the world while the camera turns. Future crews
    // remain hidden until their own turn has finished.
    const firstKind=Math.floor(Math.random()*3);
    S.impactCovers.push(...(scene.userData.windowRooms||[]));
    for(const ch of S.chars){
      if(wave.hotelStages||!ch.surveyedRoof||ch.suiteGuest||wave.riverEvent&&ch.rim)continue;
      const post=ch.roofPost=roofPost(ch,wave.vantage.cam);
      if(ch.opening){
        losBoxes.push({x:ch.x,y:ch.y,z:ch.z,rot:post.yaw,hw:post.width/2,hd:.04,h:post.height});continue;
      }
      if(!ch.temporary&&glasshouse?.roofTrim){
        const trim=glasshouse.roofTrim(post);trim.rotation.y=post.yaw;trim.position.set(ch.x,ch.y,ch.z);
        S.crowdGroup.add(trim);S.impactCovers.push(trim);
        losBoxes.push({x:ch.x,y:ch.y,z:ch.z,rot:post.yaw,hw:post.width/2,hd:.13,h:post.height});continue;
      }
      const wall=fieldBarrier(post,(firstKind+ch.slot+ch.relief)%3);
      wall.rotation.y=post.yaw;
      wall.position.set(ch.x,ch.y+wall.position.y,ch.z);
      S.crowdGroup.add(wall);
      S.impactCovers.push(wall);
      losBoxes.push({x:ch.x,y:ch.y,z:ch.z,rot:post.yaw,hw:post.width/2,hd:.31,h:post.height});
    }
    // Boss battleground: place a cover piece at every cover the boss can hop to.
    for (const ch of aimTargets) {
      if (ch.role !== 'boss' || !ch.bossBattle || !Array.isArray(ch.bossCovers)) continue;
      let bi = 0;
      for (const cv of ch.bossCovers) {
        const variant = coverVariants[Math.abs(Math.round(cv.x * 3.1 + cv.z * 1.7 + (cv.y || 0) * 2.3 + bi * 1.9)) % coverVariants.length];
        const coverY = Number.isFinite(cv.y) ? cv.y : (Number.isFinite(ch.y) ? ch.y : 0);
        const barrier = buildCoverBarrier({ x: cv.x, y: coverY, z: cv.z }, wave.vantage.cam, variant);
        if (S.crowdGroup) S.crowdGroup.add(barrier);
        S.impactCovers.push(barrier);
        losBoxes.push(sniperCoverBox({ x: cv.x, y: coverY, z: cv.z }, wave.vantage.cam, variant));
        bi++;
      }
    }
  }
  // Stage-final bosses: HP and continuous aim depend on the area mode. A VCOP
  // boss splits its HP across the layout's three rail sections and retreats to
  // the next one when a phase is defeated.
  for (const ch of S.chars) {
    if (ch.mechanicalBoss || ch.role !== 'boss' || !ch.bossBattle) continue;
    const bossMode = areaMode === 'vcop' ? 'vcop' : 'sniper';
    const bp = BOSS_HP[bossMode] || BOSS_HP.sniper;
    const chaseSections = bossMode === 'vcop' && wave.arcadeLayout && S.road && Array.isArray(S.road.stops)
      ? S.road.stops.length : 1;
    const phaseHp = chaseSections > 1 ? Math.max(1, Math.ceil(bp / chaseSections)) : bp;
    ch.bossPhaseTotal = chaseSections;
    ch.bossPhaseIndex = 0;
    ch.bossTotalHp = bp;
    ch.plate=ch.rival==='guard'?3:0;
    ch.feintReady=ch.rival==='flank';
    ch.salvos=0;
    ch.bossRetreating = false;
    ch.bossRetreatMove = null;
    ch.bossPhaseSets = null;
    if (chaseSections > 1) {
      const preset = Array.isArray(wave.bossCoverSets) && wave.bossCoverSets.length === chaseSections
        ? wave.bossCoverSets.map((set) => set.map((cv) => Object.assign({}, cv))) : null;
      const sets = preset || [];
      if (!preset) {
        for (let si = 0; si < chaseSections; si++) sets.push(vcopBossPhaseCoverSet(wave, si));
      }
      ch.bossPhaseSets = sets;
      if (sets[0] && sets[0].length) ch.bossCovers = sets[0];
      initBossCoverMeta(ch);
      ch.x = Number.isFinite(ch.peekX) ? ch.peekX : ch.x;
      ch.z = Number.isFinite(ch.peekZ) ? ch.peekZ : ch.z;
      ch.y = Number.isFinite(ch.coverY) ? ch.coverY : (ch.y || 0);
      const camPt = (S.road && S.road.stops && S.road.stops[0]) || CAM_V;
      ch.faceY = Math.atan2(camPt.x - ch.x, camPt.z - ch.z);
      if (ch.rig && ch.rig.root) {
        ch.rig.root.position.set(ch.x, ch.y || 0, ch.z);
        ch.rig.root.rotation.y = ch.faceY;
        ch.rigYaw = ch.faceY;
        ch.rig.root.visible = true;
        setAnim(ch.rig, 'Idle');
      }
    }
    ch.maxHp = phaseHp; ch.hp = phaseHp; ch.armor = 0;
    const bossWait = bossMode === 'vcop' ? VCOP_BOSS_AIM : BOSS_POST_PEEK_AIM;
    ch.aimT = bossWait; ch.aimAgain = bossWait;
    ch.inDanger = false;
    ch.vcopAimOn = bossMode === 'vcop';
    ch.bossCoverIdx = Number.isFinite(ch.bossCoverIdx) ? ch.bossCoverIdx : 0;
    ch.bossHeadshotDamage = BOSS_HEADSHOT_DAMAGE;
    ch.bossRunSpeed = BOSS_RUN_SPEED;
    ch.bossShootTime = bossWait;
  }
  // Cover props that block bullets and enemy line of sight for this wave.
  if ((wave.arcadeLayout || wave.missionLayout) && Array.isArray((wave.arcadeLayout || wave.missionLayout).covers)) {
    for (const c of (wave.arcadeLayout || wave.missionLayout).covers) {
      if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) continue;
      if(c.natural){losBoxes.push({x:c.x,y:c.y,z:c.z,rot:c.rot,hw:c.hw,hd:c.hw,h:3.3});continue;}
      const wing=wingBox(c);if(wing)losBoxes.push(wing);
      losBoxes.push({ x: c.x, y: c.y || 0, z: c.z, rot: c.rot || 0, ...(c.insertionWall?{hw:1.1,hd:.31,h:c.wallHeight}:VCOP_COVER_BOX[c.kind] || VCOP_COVER_BOX.crates) });
    }
  }
  if(areaMode==='vcop')for(const post of scene.userData.upperPosts||[])if(post)losBoxes.push(...post.boxes);
  losBoxes.push(...streetSightScreens(wave.arcadeLayout));
  S.accessWalls=roofShell(wave.missionLayout||wave.arcadeLayout);
  if(wave.sgFlight==='TROOF'){
    const r=wave.missionLayout.rooms[0];
    for(const side of [-1,1])S.accessWalls.push({x:r.center.x+side*1.77,z:r.center.z-r.halfD+3.99,y:r.floorY,hw:.675,hd:.265,h:.855,rot:0});
  }
  losBoxes.push(...S.accessWalls);
  if(scene.userData.suiteBoxes)losBoxes.push(...scene.userData.suiteBoxes);
  S.losBoxes = losBoxes;
  S.wave = wave;
  S.sniperImpact=null;
  if(areaMode==='sniper')for(const ch of S.chars){
    if(ch.mechanicalBoss||ch.car||(ch.rocketTrooper&&!ch.rpgBoss))continue;
    if(ch.rpgBoss){ch.commanderArmor=4;ch.hp=ch.maxHp=5;ch.armor=ch.plate=0;continue;}
    if(ch.role==='boss'||ch.role==='subboss'||ch.armor>0&&ch.isTarget){
      ch.sniperLayers={body:2,helmet:Number(!!ch.helmetOn),shared:ch.role==='boss'||ch.role==='subboss'};
      ch.armor=2;ch.plate=0;ch.hp=ch.maxHp=1;
    }
  }
  if(areaMode==='sniper'&&wave.location!=='glasshouse'&&!wave.airborne&&!wave.mechanicalEncounter)for(const c of S.chars.filter(c=>c.role==='contract')){
    const ay=c.y||0,cam=wave.vantage.cam;
    if(ay>.55)continue;
    // Provide useful real shelter in otherwise open courtyards. The kiosk is
    // already present when the level loads, never spawned in reaction to a shot.
    for(const side of [-1,1]){
      const q={x:c.x,y:ay,z:c.z+side*2.25};
      if(wave.location==='avenue'&&(!avenueWalkable(q)||Math.sign(q.x)!==Math.sign(c.x)))continue;
      if(S.chars.some(a=>Math.abs((a.y||0)-ay)<.5&&Math.hypot(a.x-q.x,a.z-q.z)<1.05))continue;
      if(losBoxes.some(b=>Math.abs((b.y||0)-ay)<.5&&Math.hypot(b.x-q.x,b.z-q.z)<Math.max(b.hw,b.hd)+.8))continue;
      const kiosk=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0x52636a,roughness:.72,metalness:.25});
      const body=new THREE.Mesh(new THREE.BoxGeometry(1.38,1.8,.70),mat);body.position.y=.9;kiosk.add(body);
      const cap=new THREE.Mesh(new THREE.BoxGeometry(1.47,.10,.78),mat);cap.position.y=1.84;kiosk.add(cap);
      kiosk.position.set(q.x,ay,q.z);kiosk.rotation.y=Math.atan2(q.x-cam.x,q.z-cam.z);S.crowdGroup.add(kiosk);
      losBoxes.push({x:q.x,y:ay,z:q.z,rot:kiosk.rotation.y,hw:.69,hd:.35,h:1.8});S.impactCovers.push(kiosk);break;
    }
  }
  S.navLoiterBoxes=wave.arcadeLayout?vcopObstacleBoxes(wave.arcadeLayout,vcopNavExtras()):null;
  if(areaMode==='vcop'||areaMode==='sniper') {
    for(const ch of aimTargets) {
      if(ch.pendingRoof||ch.roofEntering||ch.vcopReserve||ch.captor)continue;
      if(areaMode==='vcop'&&ch.roadGroup!=null&&ch.roadGroup!==0)continue;
      if(areaMode==='vcop'&&!ch.hasCover&&!ch.mechanicalBoss&&!ch.captor&&ch.spotGroup&&!ch.walk&&!ch.carGunner){ch.hasCover=true;ch.popCycle=true;setCoverMeta(ch);}
      hideOpeningDefender(ch);
    }
  }
  // Spread initial animation phases before the scene becomes visible.
  for(const ch of S.chars)if(ch.rig&&!ch.pendingChase&&!ch.pendingRoof){ch.rig.mixer.update(.08+(ch.phase||0)%1.3);if(ch.openingHidden&&ch.hasCover&&!isPillarCover(ch))applyCoverCrouch(ch,1);ch.motionPos={x:ch.x,z:ch.z};}
  if(areaMode==='chase'){if(scene.userData.mergeRoad)scene.userData.mergeRoad.position.x=S.rail?.mode==='stream'?-7.15:0;scene.userData.chaseClock=0;for(const u of worldRef?.updaters||[])u(0,0);stepChase(S,0);driveTraffic(S,0,fleetVehicle,chaseRoadPose);positionPlayerCoverProp();}
  if (wave.bomb) {
    const bp = buildBombProp(wave.bomb);
    S.bombGroup = bp.group;
    S.bombGlowMat = bp.glowMat;
    scene.add(S.bombGroup);
  }
  if(!wave.airborne&&!wave.mechanicalEncounter)spawnExplosiveBarrels(wave);
  S.medkitDone = false;
  S.medkitActive = !!(wave.medkit);
  if (wave.medkit) {
    const mp = buildMedkitProp(wave.medkit);
    S.medkitGroup = mp.group;
    S.medkitGlowMat = mp.glowMat;
    S.medkitBaseY = wave.medkit.y;
    scene.add(S.medkitGroup);
  }
  S.targetsTotal = wave.targets.length;
  S.targetsDown = 0;
  S.targetsEscaped = 0;
  S.captorsTotal = S.chars.filter((c) => c.captor).length;
  S.captorsDown = 0;
  S.bombDone = false;
  S.bombActive = !!(wave.bomb);
  S.bombT = wave.bomb ? wave.bomb.timer : 0;
  S.waveRescued = false;
  S.waveRescues = 0;
  S.waveBombs = 0;
  if(wave.riverEvent)wave.hostageCount=0;
  S.hostageT = wave.hostageCount ? (wave.hostageTime || 32) : 0;
  S.hostageWarned = false;
  // the stage clock is continuous across waves: only a fresh stage resets it
  if (!keepClock) {
    S.timeLeft = wave.time;
    S.timeMax = wave.time;
  }
  S.standardMags={pistol:MAG_SIZE,rifle:SNIPER_MAG_SIZE};
  S.weapon=wave.airSniper?'rifle':wave.mountedGun?'machinegun':weaponForArea(areaMode,S.arcadeWeapon,S.reserves);
  if(areaMode!=='sniper'&&!wave.mountedGun&&!wave.airSniper)S.arcadeWeapon=S.weapon;
  S.magSize=wave.mountedGun?80:S.weapon==='rifle'?SNIPER_MAG_SIZE:MAG_SIZE;
  S.mag=specialWeapon()?S.reserves[S.weapon]:S.magSize;
  S.triggerHeld=null;S.fireCooldown=0;
  S.reloadT = 0;
  S.recoil.x = 0; S.recoil.y = 0; S.recoil.vx = 0; S.recoil.vy = 0;
  S.recoilHeat = 0;
  S.shot = null;
  S.hurt = 0;
  S.dangerKey = '';
  S.danger = false;
  // Auto-show brief when there's an objective to read up on
  const hasContract = wave.targetsInfo && wave.targetsInfo.some(t => t.contract);
  const hasSniper = wave.targetsInfo && wave.targetsInfo.some(t => t.sniper);
  if (hasContract || wave.hostageCount || wave.bomb || hasSniper || areaMode !== 'sniper') setBrief(true);
  for (const e of S.effects) for (const sc of Object.values(WORLD_SCENES).concat(Object.values(VCOP_SCENES), CHASE_SCENE ? [CHASE_SCENE] : [])) sc.scene.remove(e.mesh);
  S.effects = [];
  S.popups = [];
  S.banner = null;
  S.roundCallout = null;
  if (!keepClock) {
    S.pointer.x = S.cssW * 0.5;
    S.pointer.y = S.cssH * (S.touchMode&&S.watchView ? .42 : .52);
  }
  // No area streaming during combat: the handoff measured 7.1s combat freezes
  // from atomic builder steps on this path (0.4s without it). The stats card
  // is the loading screen instead; the rolling preload after each rail stays.
  updateHud();
}

// ---------- explosive barrels (VCOP only): shoot one, nearby gunmen go up ----------
function buildBarrelMesh(b) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.94, 14), new THREE.MeshStandardMaterial({ color: 0xb62932, roughness: 0.4, metalness: 0.42 }));
  body.position.y = 0.47; body.castShadow = true; g.add(body);
  const bandMat = new THREE.MeshStandardMaterial({ color: 0x18151c, roughness: 0.55, metalness: 0.45 });
  for (const y of [0.24, 0.7]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.06, 14), bandMat);
    band.position.y = y; g.add(band);
  }
  const hazard = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.13, 14), new THREE.MeshBasicMaterial({ color: 0xffc23a, toneMapped: false }));
  hazard.position.y = 0.47; g.add(hazard);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, toneMapped: false });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.07, 12), glowMat);
  cap.position.y = 0.97; g.add(cap);
  g.position.set(b.x, b.y || 0, b.z);
  if (S.crowdGroup) S.crowdGroup.add(g); else if (scene) scene.add(g);
  b.mesh = g; b.glowMat = glowMat;
}
function spawnExplosiveBarrels(wave) {
  S.barrels = [];
  if (!wave || wave.mode !== 'vcop') return;
  const pool = S.chars.filter((c) => c.isTarget && !c.down && c.role !== 'contract' && c.role !== 'boss' && !c.captor);
  if (!pool.length) return;
  // Exactly one eligible prop per generated room/street, never two in
  // the same combat area. Keep the scene-relative camera for placement.
  const groups=new Map();
  for(const c of pool){
    const k=c.roadGroup??c.arcadeScene??0;
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(c);
  }
  const eligible=[...groups.entries()];
  const seed=hashSeed((wave.arcadeLayout?.id||wave.location||'')+':barrel');
  if((seed>>>0)%5!==0)return;
  for(const [idx,list] of [eligible[(seed>>>0)%eligible.length]]){
    const a=list[Math.floor(list.length/2)];
    const cam=wave.vantage?.roadStops?.[idx]||wave.vantage?.cam||CAM_V;
    const dx = a.x - cam.x, dz = a.z - cam.z, l = Math.hypot(dx, dz) || 1;
    const ux = dx / l, uz = dz / l, rx = -uz, rz = ux;
    const side = a.x >= cam.x ? -1 : 1;
    const b = {
      x: a.x + rx * side * 1.35 + ux * 0.55,
      y: a.y || 0,
      z: a.z + rz * side * 1.35 + uz * 0.55,
      radius: 3.4, roadGroup:idx, exploded: false, mesh: null, glowMat: null,
    };
    buildBarrelMesh(b);
    S.barrels.push(b);
  }
}
function nearestBarrelShot(shot) {
  let best = null;
  for (const b of S.barrels || []) {
    if (b.exploded || (S.road&&b.roadGroup!==S.road.idx)) continue;
    const cam=shot.cam||CAM_V;const ox = b.x - cam.x, oy = b.y + 0.55 - cam.y, oz = b.z - cam.z;
    const q = ox * shot.dir.x + oy * shot.dir.y + oz * shot.dir.z;
    if (q < 1.5) continue;
    const d2 = ox * ox + oy * oy + oz * oz - q * q;
    if (d2 > 0.62 * 0.62) continue;
    const t = q - Math.sqrt(Math.max(0, 0.62 * 0.62 - d2));
    if (t < 1.5) continue;
    if (!best || t < best.t) best = { b, t };
  }
  return best;
}
function spawnBlastFx(point) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xff8a2c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), mat);
  m.position.copy(point); scene.add(m);
  S.effects.push({ mesh: m, mat, t: 0, life: 0.45, grow: 5.5 });
  spawnImpactFx(point, 'bad');
}
function blastKillTarget(ch, b) {
  if (!ch || !ch.isTarget || ch.down || ch.escaped) return false;
  if (ch.role === 'contract' || ch.role === 'hostage' || ch.role === 'boss' || ch.car) return false;
  // Staged backup is not on the board yet: a blast must not silently delete an arrival.
  if ((ch.vcopReserve && !ch.vcopReleased) || ch.pendingChase || ch.pendingRoof) return false;
  if ((ch.roadGroup??ch.arcadeScene??0)!==b.roadGroup || Math.abs((ch.y||0)-(b.y||0))>2 || Math.hypot(ch.x - b.x, ch.z - b.z) > b.radius) return false;
  ch.hp = 0; ch.down = true; ch.dying = true; ch.dyingT = DYING_WINDOW; ch.deathFrozen = false; ch.hidden = false; ch.popUp = true; ch.kick = 1;
  if(ch.vestMesh)ch.vestMesh.visible=false;
  if (ch.rig) {
    ch.rig.root.visible = true; ch.rig.root.scale.setScalar(CHAR_SCALE); placeRig(ch);
    setAnim(ch.rig, 'Death'); if (ch.rig.rifle) ch.rig.rifle.visible = false;
  }
  S.targetsDown = (S.targetsDown || 0) + 1;
  if (ch.captor) S.captorsDown = (S.captorsDown || 0) + 1;
  S.hits = (S.hits || 0) + 1; S.streak = (S.streak || 0) + 1;
  const pts = Math.round(100 * comboMult() * S.routeMult);
  S.score += pts; S.timeLeft = Math.min(S.timeMax * 2, (S.timeLeft || 0) + 10);
  S.mark = 1; S.markKind = 'good';
  const sc = worldToScreen(_v.set(ch.x, (ch.y || 0) + ch.height + 0.25, ch.z));
  addPopup(sc.x, sc.y - 14, `BLAST KILL  +${pts}`, 'good', 1.35);
  if (typeof onAllyDown === 'function') onAllyDown(ch);
  if (ch.rocketTrooper) explodeRocketTrooper(ch);
  return true;
}
function detonateBarrel(b) {
  if (!b || b.exploded) return;
  b.exploded = true; if (b.mesh) b.mesh.visible = false;
  spawnBlastFx(new THREE.Vector3(b.x, (b.y || 0) + 0.6, b.z));
  sfxExplosion(); startCombatPanic();
  const sc = worldToScreen(_v.set(b.x, (b.y || 0) + 1.0, b.z));
  addPopup(sc.x, sc.y - 18, b.vest?'VEST BLAST':'BOOM - BARREL DETONATED', 'bad', 1.35);
  for (const ch of S.chars) blastKillTarget(ch, b);
  for (const o of S.barrels || []) if (o !== b && o.roadGroup===b.roadGroup && !o.exploded && Math.hypot(o.x - b.x, o.z - b.z) <= b.radius) detonateBarrel(o);
  if (S.phase === 'playing') finishWaveIfClear();
}
// Rocket troopers go up like barrels: a short blast that deals 3 damage to
// nearby targets and can chain into other rocket troopers.
function explodeRocketTrooper(ch) {
  if (!ch || !ch.rocketTrooper || ch.rocketExploded) return;
  ch.rocketExploded = true;
  const b = { x: ch.x, y: ch.y || 0, z: ch.z, radius: 3.4, roadGroup: ch.roadGroup ?? ch.arcadeScene ?? 0 };
  spawnBlastFx(new THREE.Vector3(b.x, b.y + 0.6, b.z));
  sfxExplosion(); startCombatPanic();
  const sc = worldToScreen(_v.set(b.x, b.y + 1.0, b.z));
  addPopup(sc.x, sc.y - 18, 'ROCKET TROOPER DETONATED', 'bad', 1.35);
  for (const o of S.chars) blastDamageTarget(o, b, 3);
}
function blastDamageTarget(ch, b, dmg) {
  if (!ch || !ch.isTarget || ch.down || ch.escaped) return false;
  if (ch.role === 'contract' || ch.role === 'hostage' || ch.role === 'boss' || ch.car) return false;
  if ((ch.vcopReserve && !ch.vcopReleased) || ch.pendingChase || ch.pendingRoof) return false;
  if ((ch.roadGroup ?? ch.arcadeScene ?? 0) !== b.roadGroup || Math.abs((ch.y || 0) - (b.y || 0)) > 2 || Math.hypot(ch.x - b.x, ch.z - b.z) > b.radius) return false;
  const before = ch.hp == null ? 1 : ch.hp;
  const after = before - dmg;
  if (after <= 0) return blastKillTarget(ch, b);
  ch.hp = after;
  if (!(ch.maxHp > 0)) ch.maxHp = before;
  ch.kick = 1; ch.flinch = 1; addHitStagger(ch, 1);
  const sc = worldToScreen(_v.set(ch.x, (ch.y || 0) + ch.height + 0.25, ch.z));
  addPopup(sc.x, sc.y - 14, `BLAST HIT  -${dmg} HP  (${after} LEFT)`, 'bad', 1.1);
  return false;
}
function stepBarrels() {
  const t = S.clock || 0;
  for (const b of S.barrels || []) {
    if (b.exploded || !b.glowMat) continue;
    b.glowMat.color.setRGB(1, 0.42 + 0.22 * Math.sin(t * 5 + b.x), 0.12);
  }
}

function setCharHidden(ch, hidden) {
  ch.hidden = !!hidden;
  if (hidden) {
    ch.inDanger = false;
    ch.vcopAimOn = false;
  }
}

function playerViewPoint() {
  if (S.wave && S.wave.mode === 'vcop' && S.road && S.road.stops) {
    return S.road.stops[S.road.idx] || S.road.stops[0] || CAM_V;
  }
  return CAM_V;
}
export function facePlayerY(ch) {
  const v = playerViewPoint();
  const rp = charHitXZ(ch);
  return Math.atan2(v.x - rp.x, v.z - rp.z);
}
export function wrapAngle(a) {
  a = (a + Math.PI) % (Math.PI * 2);
  return (a < 0 ? a + Math.PI * 2 : a) - Math.PI;
}
// Turn in shortest-arc, damped yaw instead of snapping to a new world angle.
export function easeRigYaw(p, dt, rate = 11) {
  const target = Number.isFinite(p.faceY) ? p.faceY : 0;
  if (!Number.isFinite(p.rigYaw)) p.rigYaw = target;
  const delta = wrapAngle(target - p.rigYaw);
  p.rigYaw = wrapAngle(p.rigYaw + delta * (1 - Math.exp(-Math.max(0, dt || 0) * rate)));
  if (p.rig && p.rig.root) p.rig.root.rotation.y = p.rigYaw;
  return p.rigYaw;
}
function civilianIdleName(c) {
  if(c.activity==='pause')return 'Idle';
  if(c.activity==='talk')return 'IdleTalk';
  if(c.activity==='phone')return 'IdleCheck';
  if(c.activity==='look')return 'IdleLook';
  const index=Math.floor((c.phase||0)*4.19)%3;
  return ['IdleLook','IdleTalk','IdleCheck'][index] || 'IdleLook';
}
function sniperUnalerted() {
  return !!(S.wave && S.wave.mode === 'sniper' && !S.waveShot);
}
// Unalerted sniper guards get their own idle so the area is not a chorus line.
function idleAnimName(c) {
  if (isAmbientCivilian(c)) return civilianIdleName(c);
  const habit=sniperHabit(c);
  if(habit&&!c.hidden&&!c.popUp&&!isAimingAtPlayer(c))return habit.idle;
  if (sniperUnalerted() && c.isTarget && c.role !== 'contract' && !c.car && !(c.role === 'boss' && c.bossBattle)) {
    if(habit)return habit.idle;
    const i = Math.floor(Math.abs(c.phase || 0) * 7) % 4;
    return ['IdleLook', 'IdleTalk', 'IdleCheck', 'Idle'][i] || 'Idle';
  }
  return c.isTarget?['IdleLook','IdleCheck','Idle'][Math.floor(Math.abs(c.phase||0)*3)%3]:'Idle';
}
function isAmbientCivilian(c) {
  return (c.role==='civilian'||c.role==='contract')&&!c.escaping&&!c.escaped&&!c.contractRun&&!(c.panicT>0)&&!c.down;
}
function stepCivilianLoiter(c,dt) {
  if(c.officeGuest){
    if(!c.pendingRoof&&isAmbientCivilian(c)){
      const time=S.waveT+c.phase*4;
      c.activity=['look','phone','pause','talk'][Math.floor(time/(4+c.tag%4))%4];
    }
    return;
  }
  if(c.contractShelter)return;
  if(c.galleryTask&&isAmbientCivilian(c)){glasshouse.officeRoutine(c,S.waveT);return}
  if(c.meeting&&isAmbientCivilian(c)&&!S.waveShot){
    stepMeeting(c,S.waveT);return;
  }
  if(c.ped){
    if(isAmbientCivilian(c)&&S.phase==='playing'&&!c.fleeRequest)stepPedestrian(c,dt,S.chars);
    return;
  }
  if(!isAmbientCivilian(c)||c.walk||c.pose==='sit'||!scene||S.phase!=='playing'||c.contractShelter)return;
  if(c.socialPartner){const partner=S.chars.find(o=>o.id===c.socialPartner);if(partner&&!partner.down&&!partner.escaped&&!partner.panicKind)return;c.socialPartner=null;c.activity='look';}
  if(S.wave?.location==='avenue' && (c.stairPatrol||onAvenueBridge(c))){
    if(!c.stairPatrol){
      if(c.loiterWait==null)c.loiterWait=1+(c.phase||0)%4;
      c.loiterWait-=dt;if(c.loiterWait>0)return;
      const path=bridgeEscape('avenue',c);
      if(!path)return;
      c.stairPatrol=pathMove(path,1);
      c.stairPatrol.dur=c.stairPatrol.len/1.65;
    }
    const m=c.stairPatrol;m.t=Math.min(m.dur,m.t+dt);
    stepAlongPath(c,m,m.t/m.dur);
    if(m.t>=m.dur){c.stairPatrol=pathMove(m.pts.slice().reverse(),1);c.stairPatrol.dur=c.stairPatrol.len/1.65;}
    return;
  }
  // Raised ledges, stairs and windows are idle-only for safety. Ground
  // actors stroll a short distance near their dossier location and return.
  if((!S.wave?.arcadeLayout&&(c.y||0)>0.55) || c.place==='elevated' || /window|balcony|bridge|stair|rail/i.test(c.spotGroup||''))return;
  if (c.loiterWait==null) c.loiterWait=(c.phase||0)%0.65;
  if(!c.loiterGoal) {
    c.loiterWait-=dt;if(c.loiterWait>0)return;
    const action=nextActivity(c);
    c.activity=action.action;
    if(action.action!=='stroll'){c.loiterWait=action.duration;return;}
    c.loiterPoint=null;c.loiterNoPath=false;
    const home={x:c.homeX??c.x,z:c.homeZ??c.z},atHome=Math.hypot(home.x-c.x,home.z-c.z)<0.2;
    const obstacles=scene.children.filter(o=>o!==S.crowdGroup&&o!==S.playerCover);
    let goal=null;
    if(!atHome)goal=home;
    else if(c.loiterPoint)goal=c.loiterPoint;
    else if(c.loiterNoPath){c.loiterWait=8;return;}
    else {
      const theta=(c.faceY||0)+Math.floor(Math.random()*4)*Math.PI/2;
      for(let i=0;i<4;i++){
        const a=theta+i*Math.PI/2,dist=1.0+0.38*Math.sin((c.phase||0)*1.7+i)**2;
        const g={x:c.x+Math.sin(a)*dist,z:c.z+Math.cos(a)*dist};
        if(S.wave?.mode==='sniper'&&S.wave.location==='avenue'&&(!avenueWalkable(g)||Math.sign(g.x)!==Math.sign(c.x)))continue;
        if(S.chars.some(other=>other!==c&&!other.down&&!other.escaped&&Math.abs((other.y||0)-(c.y||0))<0.6&&Math.hypot(other.x-g.x,other.z-g.z)<0.85))continue;
        const layout=S.wave&&S.wave.arcadeLayout;
        if(layout){const f=vcopFloorAt(layout,g.x,g.z,0.22);if(!f||Math.abs(f.y-(c.y||0))>0.18)continue;}
        const dir=new THREE.Vector3(g.x-c.x,0,g.z-c.z).normalize();
        const blocked=layout? [0.2,.5,.8,1].some(t=>vcopPointBlocked(layout,c.x+(g.x-c.x)*t,c.z+(g.z-c.z)*t,S.navLoiterBoxes||[],.25)):[0.35,1.05].some(y=>{
          const origin=new THREE.Vector3(c.x,(c.y||0)+y,c.z);
          const rc=new THREE.Raycaster(origin,dir,0.12,dist+0.25);
          return rc.intersectObjects(obstacles,true).some(h=>h.object.visible && h.object.isMesh && !h.object.material?.transparent);
        });
        if(!blocked){goal=g;c.loiterPoint=g;break;}
      }
    }
    if(goal){c.loiterGoal=goal;c.strollSpeed=0;}
    else {c.loiterNoPath=true;c.loiterWait=8;return;}
  }
  const g=c.loiterGoal,dx=g.x-c.x,dz=g.z-c.z,d=Math.hypot(dx,dz);
  if(d<0.035){c.loiterGoal=null;c.loiterWait=1.2+((c.phase||0)%2.3);return;}
  // Yield to another actor instead of walking through them.
  if(S.chars.some(o=>o!==c&&!o.down&&!o.escaped&&Math.abs((o.y||0)-(c.y||0))<0.6&&Math.hypot(o.x-(c.x+dx/d*0.24),o.z-(c.z+dz/d*0.24))<0.48)) {
    c.loiterGoal=null;c.loiterWait=1.1;return;
  }
  c.faceY=Math.atan2(dx,dz);
  const turn=Math.abs(wrapAngle(c.faceY-(c.rigYaw??c.faceY)));
  if(turn>.58)return;
  c.strollSpeed=Math.min((c.strollSpeed||0)+dt*1.8,Math.sqrt(3.2*d),.86+((c.phase||0)%1)*.42);
  const step=Math.min(d,c.strollSpeed*dt);
  c.x+=dx/d*step;c.z+=dz/d*step;
}
export function animateCharacterMotion(p, dt) {
  if (!p.rig) return false;
  restorePeekPose(p.rig);
  const previous = p.motionPos || {x:p.x,z:p.z};
  const dx = p.x-previous.x, dz = p.z-previous.z;
  const speed = Math.hypot(dx,dz)/Math.max(0.001,dt);
  p.motionPos = {x:p.x,z:p.z};
  if(p.vaultPhase!=null&&!p.down){
    p.faceY=p.vaultYaw;
    if(p.rig.actions.Vault){
      setAnim(p.rig,'Vault');
      const a=p.rig.actions.Vault;a.paused=true;a.time=Math.min(.999,p.vaultPhase);
      p.rig.mixer.update(dt);
    }else{
      setAnim(p.rig,'Idle');p.rig.mixer.update(dt);
      applyCoverCrouch(p,Math.pow(Math.sin(Math.PI*p.vaultPhase),.75)*.88);
    }
    return true;
  }
  const bossPath=p.bossMove||p.bossRetreatMove;
  const moving = !p.passenger && !p.carGunner && speed > 0.06 && (speed < 16||bossPath) && !p.down && !p.coverMotion && !(p.coverState === 'cover' && p.peekStyle);
  // Only cover-to-cover sprints strafe: the chest stays on the player while the
  // legs side-step. Patrol lane walkers and the boss's retreat run keep facing
  // their travel direction like a normal walk.
  const strafeCover = S.wave?.mode!=='vcop' && moving && p.isTarget && p.hasCover && p.role !== 'contract' && !p.bossRetreatMove
    && !p.vcopEntering && (p.coverState === 'run' || p.runT > 0 || p.bossMove);
  let strafe = null;
  if (strafeCover) {
    p.faceY = facePlayerY(p);
    const sideRight = -dx * Math.cos(p.faceY) + dz * Math.sin(p.faceY);
    strafe = sideRight >= 0 ? 'StrafeR' : 'StrafeL';
  } else if (moving) {
    p.faceY = Math.atan2(dx,dz);
  } else if (p.coverMotion || (p.coverState === 'cover' && p.peekStyle)) {
    p.faceY = facePlayerY(p);
  } else if (['Stroll','Walk','Run','StrafeL','StrafeR','Vault'].includes(p.rig.animName)) {
    setAnim(p.rig,idleAnimName(p),{rate:sniperHabit(p)?.rate||1});
  }
  updateLocomotion(p.rig,bossPath?Math.min(speed,6.2):speed,dt,moving,strafe);
  return moving;
}
export function isPillarCover(ch) {
  return !!(ch && (ch.coverGroup === 'vc-pillar' || ch.coverGroup === 'vc-foundation' || ch.roofPost?.tall || !ch.roofPost&&ch.coverTop >= 1.7));
}
function peekHeld() { return !!(S.peekKey || S.peekHold || (S.touchStick && S.touchStick.active)); }
function playerPeeking() {
  return !!(S.wave && S.phase === 'playing' && peekHeld() && !S.rail && !(S.road && S.road.moving));
}
function syncPeekButtons() {
  const on = peekHeld();
  if(!on)S.triggerHeld=null;
  syncWeaponMenu();
  for (const b of [ui.peekBtn, ui.fsPeekBtn]) {
    if (!b) continue;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.classList.toggle('held', on);
  }
}
function releasePeekInputs() {
  S.triggerHeld=null;
  S.peekKey = false;
  S.peekHold = false;
  if (S.touchStick) { S.touchStick.active = false; S.touchStick.primaryId = null; }
  S.peekingTouch = false;
  syncPeekButtons();
}
// Sight point for an enemy: the posed head while leaning out of cover,
// otherwise the standing eye line.
function enemyEyePoint(ch) {
  if (ch.peekHit && ch.peekHit.head) return ch.peekHit.head;
  return { x: ch.x, y: (ch.y || 0) + (ch.height || 1.8) * 0.85, z: ch.z };
}
function seesPlayerFrom(eye,target=wideCam?.position||CAM_V) {
  return !boxesBlockSegment(S.losBoxes||[],eye,target)&&
    (S.wave?.mode!=='vcop'||!scene?.userData.sightGeometry||sightClear(scene.userData.sightGeometry,eye,target));
}
// Cheap logical LOS from static geometry, not hundreds of parked-car meshes.
// Reuse within the frame: aiming, animations and HUD each ask about the same actor.
export function enemySeesPlayer(ch) {
  if(ch.sniperChief&&!ch.bossBattle&&sniperUnalerted())return false;
  if(ch.pendingRoof||ch.roofEntering||ch.roofSheltered||ch.vcopEntering)return false;
  if(S.wave?.missionLayout?.rooftop&&S.wave.airborne&&!outsideAccess(S.wave.missionLayout,ch))return false;
  if(ch._sightFrame===S.clock)return ch._sight;
  ch._sightFrame=S.clock;
  const scan=streetScan();
  if(scan){
    const view=combatView(),head=enemyEyePoint(ch);
    return ch._sight=visibleSample(scan,view,head);
  }
  return ch._sight=seesPlayerFrom(enemyEyePoint(ch));
}
function aimContext() {
  return {
    mode:S.wave?.mode, section:S.road?.idx??0, difficulty:S.difficulty, handoffWait:S.aimHandoff||0,
    transition: S.phase!=='playing'||!!S.rail||!!S.road?.moving||
      (S.wave?.mode==='vcop'&&(S.road?.aimHold||0)>0),
    awake: S.wave?.mode!=='sniper'||(!!S.sniperAwake&&S.clock>=(S.sniperRetaliateAt||0)),
    dangerLead:DANGER_LEAD, canSee:enemySeesPlayer
  };
}
function isAimingAtPlayer(c) {
  if(c?.vaultPhase!=null)return false;
  return !(c?.staggerT>0)&&!!c?.aimSlot && eligibleAim(c,aimContext());
}
// Half the ordinary yellow fuse, retaining the full lethal warning.
const VCOP_BOSS_AIM = 1 + Math.max(0, VCOP_SHOOT_TIME - 1) / 2;
function aimDisplaySpan(ch) {
  if(ch.warningSpan)return ch.warningSpan;
  if(isRocketActor(ch))return ch.rocketLockSpan||rocketLockSeconds(ch,S.wave?.mode);
  if (ch?.shotgunner) return SHOTGUN_COOLDOWN;
  if (S.wave?.mode==='chase') return ch.chaseAimSpan||chaseAimSeconds(DANGER_LEAD);
  if(ch?.mechanicalBoss)return ch.machineAimSpan||ch.bossShootTime;
  if (ch?.role==='boss' && ch.bossBattle) return ch.bossShootTime||BOSS_SHOOT_TIME;
  return S.wave?.mode==='vcop'?VCOP_SHOOT_TIME:DANGER_LEAD;
}
function assignAimSlots(dt) {
  const mode=S.wave?.mode;
  const context=aimContext();
  if(mode==='vcop'&&S.wave.arcadeLayout&&!context.transition&&!S.road?.push){
    const d=S.director=pace(S.director,context.section,S.road?.advancedAt===context.section,dt,S.strikes);
    context.opening=d.opening;
    if(d.rest)context.handoffWait=Math.max(context.handoffWait,.01);
  }
  return selectAimSlots(S.chars,context,dt,(c,holders)=>{
    const minTell=mode==='chase'?chaseAimSeconds(1):1;
    // Never let a waiting/replaced enemy restart with a nearly empty fuse.
    if(mode==='vcop'&&c.role==='boss'&&c.bossBattle&&!c.mechanicalBoss&&!c.rpgBoss)c.aimT=c.aimAgain=2+Math.random()*.5;
    else if(c.rival&&c.bossBattle)c.aimT=Math.max(1.1,Math.min(c.aimT||c.bossShootTime,c.bossShootTime-.2*(c.bossPhaseIndex||0)));
    else if(c.mechanicalBoss){const plan=machineAttackPlan(c);c.machineAttack=plan.kind;c.machineLauncher=plan.launcher;c.machineAimSpan=plan.span;c.aimT=c.aimAgain=plan.span;}
    else if(isRocketActor(c)){c.rocketLockSpan=mode==='chase'?chasePeekFuse(c):rocketLockSeconds(c,mode);c.aimT=c.aimAgain=c.rocketLockSpan;}
    else if(c.shotgunner)c.aimT=c.aimAgain=SHOTGUN_COOLDOWN;
    else if(mode==='vcop'&&(!aimPriority(c)||c.shotgunner)){
      c.aimT=3+Math.random();
      // Pick a different full tell within the allowed range if possible.
      for(let i=0;i<5;i++){
        if(!holders.some(o=>o!==c&&Number.isFinite(o.aimT)&&Math.abs(o.aimT-c.aimT)<.25))break;
        c.aimT=3+Math.random();
      }
      c.aimAgain=VCOP_SHOOT_TIME;
    } else c.aimT=Math.max(minTell,Number.isFinite(c.aimT)?c.aimT:(c.aimAgain||AIM_AGAIN));
    c.warningSpan=c.aimT;
    if(mode==='chase')c.chaseAimSpan=c.aimT;
    c.inDanger=false;
  });
}

// Random idle beat before a target starts its next aim fuse: regular enemies
// 1-5s, bosses 1-2s. aimWait gates stepAims so the fuse only starts after it.
// In sniper rounds the non-marksmen keep a full 1-5s notice beat even when a
// cover habit also defines their patrol pacing.
function nextAimDelay(ch) {
  if(ch?.rocketChaseBoss)return .55;
  if (S.wave?.mode==='vcop'||S.wave?.mode==='chase')return aimHandoffDelay(S.wave.mode);
  if (S.wave && S.wave.mode === 'sniper' && ch && ch.role !== 'sniper'
      && !(ch.role === 'boss' && ch.bossBattle))
    return 1 + Math.random() * 4;
  const habit=sniperHabit(ch);if(habit)return habitTime(habit.wait);
  return (ch && ch.role === 'boss' && ch.bossBattle)
    ? 1 + Math.random()
    : 1 + Math.random() * 4;
}

// Virtua Cop cover wipe / hit / post-shot reset: fresh fuse, staggered from
// the other live raider so no two danger rings fill in lockstep.
function resetVcopAim(ch, afterShot=false) {
  if (!S.wave || S.wave.mode !== 'vcop') return;
  if (ch.role === 'boss' && ch.bossBattle) {
    const wait = ch.bossShootTime || VCOP_BOSS_AIM;
    ch.aimT = wait;
    ch.aimAgain = wait;
    if(afterShot)ch.aimWait = nextAimDelay(ch);
    ch.inDanger = false;
    ch.vcopAimOn = true;
    return;
  }
  const wait = VCOP_SHOOT_TIME;
  ch.aimT = wait;
  ch.aimAgain = wait;
  if(afterShot)ch.aimWait = nextAimDelay(ch);
  ch.inDanger = false;
}

function resetBossAim(ch) {
  ch.aimT = ch.bossShootTime || BOSS_SHOOT_TIME;
  ch.aimAgain = ch.bossShootTime || BOSS_SHOOT_TIME;
  ch.aimWait = nextAimDelay(ch);
  ch.inDanger = false;
  if (S.wave && S.wave.mode === 'vcop') ch.vcopAimOn = true;
}

// Pick an off-camera entry lane for a VCOP backup raider: near the side
// wall/pavement edge when a clear lane exists, otherwise deeper back behind
// the section's cover obstacles.
function lateral(L,i,p){
  const origin=L.scenes[i].cam;
  if(L.street)return -(p.x-origin.x)*L.scenes[i].dz+(p.z-origin.z)*L.scenes[i].dx;
  return (L.bay?L.scenes[i].east:L.folded&&i===(L.ascent?5:2))?p.z-origin.z:p.x-origin.x;
}
function safePost(L,i,p){
 if(L.bay){
   const s=L.scenes[i],eye=s.advance?.cam||s.cam;
   if(L.street)return (p.x-eye.x)*s.dx+(p.z-eye.z)*s.dz>5;
   return (s.east?p.x-eye.x:eye.z-p.z)>5;
 }
 if(!L.newton&&!L.ascent)return true;
 const eye=L.scenes[i].advance.cam;
 const forward=L.ascent?(i===5?eye.x-p.x:p.z-eye.z):eye.z-p.z;
 return forward>=4.5&&Math.hypot(p.x-eye.x,p.z-eye.z)>=5;
}
function orchardStage(L,i){
 if(L.crossing)return L.areas[i].name;
 if(L.chinatown)return L.areas[i].name;
 if(L.street)return L.street.stages[Math.floor(i/3)]+' · '+(i%3+1)+' / 3';
 if(L.helix)return ['Helix','Plaza','Shoppes'][Math.floor(i/3)]+' · '+(i%3+1)+' / 3';
 if(L.street)return L.areas[i].name;
 if(L.bay)return 'Bay '+(1+Math.floor(i/3))+' / 3 · Area '+(i%3+1)+' / 3';
 if(L.newton)return 'Newton   '+(i+1)+' / 3';
 if(L.ascent)return i<3?'MRT   '+(i+1)+' / 3':'ION   '+Math.ceil((i-2)/2)+' / 3';
 const mall=L.mrtOnly?0:5;
 return i<mall?'ION   '+(Math.floor(i/2)+1)+' / 3':'MRT   '+(i-mall+1)+' / 3';
}
function vcopBackupEntry(ch, lay, sceneIdx) {
  if(lay.nsLine){
    const room=lay.rooms[sceneIdx];
    return {x:Math.sign(ch.coverX)*.42,y:room.floorY,z:room.center.z-9.9,kind:'back'};
  }
  if(lay.bay){
    const n=(ch.vcopReserveOrder-1)%3;
    if(lay.scenes[sceneIdx].entries[n].kind)return {...lay.scenes[sceneIdx].entries[n]};
    return {...lay.scenes[sceneIdx].entries[n],kind:n===2||(lay.helix&&sceneIdx<3)?'back':'side'};
  }
  if(lay.ion){
    const stage=sceneIdx+(lay.mrtOnly?3:0), cam=lay.scenes[sceneIdx].cam;
    if(ch.upperEntry)return {...ch.upperEntry.origin,kind:'balcony'};
    const balcony=!lay.ascent&&lay.scenes[sceneIdx].balcony;
    if(balcony&&ch.vcopReserveOrder===(stage%2?2:1))return {...balcony.origin,kind:'balcony'};
    if(lay.ascent){
      const s=ch.vcopReserveOrder%2?-1:1;
      const shop=lay.shops.find(p=>p.scene===sceneIdx&&p.side===s);
      if(shop)return {...shop.origin,kind:'shop'};
      const e=sceneIdx===5;
      return {x:cam.x+(e?-12:s*5),y:lay.floors[sceneIdx],z:cam.z+(e?s*5:12),kind:'side'};
    }
    const stairs=lay.transitions[sceneIdx],east=lay.folded&&sceneIdx===2;
    if((ch.vcopReserveOrder===1)===(stage%2===0)){
      if(lay.folded&&sceneIdx===1)return {x:6.8,y:30,z:152.5,kind:'side'};
      const start=stairs?.exit||cam,d=stairs?4:24;
      const x=start.x+(east?d:0),z=start.z-(east?0:d);
      return {x,y:vcopFloorAt(lay,x,z).y,z,kind:stairs?'stairs':'back'};
    }
    const shop=lay.shops?.find(p=>p.scene===sceneIdx&&p.side===(stage%2?1:-1));
    if(shop)return {...shop.origin,kind:'shop'};
    const side=lay.folded&&sceneIdx===1?-5.8:stage%2?5.8:-5.8;
    return {x:cam.x+(east?10:side),y:lay.floors[sceneIdx],z:cam.z+(east?side:-10),kind:'side'};
  }
  const L = lay || VCOP_LAYOUT;
  const scn = (L.scenes && L.scenes[sceneIdx]) || null;
  const cam = (scn && scn.cam) || (S.road && S.road.stops && S.road.stops[sceneIdx]) || CAM_V;
  const indoor = (L.rooms && L.rooms[sceneIdx] && L.rooms[sceneIdx].enclosed) ?? (L.kind === 'rooms' || !!(L.env && L.env.indoor));
  const room = indoor && Array.isArray(L.rooms) ? L.rooms[sceneIdx] : null;
  const area = Array.isArray(L.areas) ? (L.areas.find((a) => a.scene === sceneIdx) || L.areas[sceneIdx]) : null;
  const coverX = Number.isFinite(ch.coverX) ? ch.coverX : ch.x;
  const coverZ = Number.isFinite(ch.coverZ) ? ch.coverZ : ch.z;
  const fx = coverX - cam.x, fz = coverZ - cam.z;
  const fl = Math.hypot(fx, fz) || 1;
  const ux = fx / fl, uz = fz / fl;
  const sx = -uz, sz = ux;
  const y = Number.isFinite(ch.coverY) ? ch.coverY : (ch.y || 0);
  const order = ch.vcopReserveOrder || 1;
  // Positive when a point sits on the far side of the cover from the player.
  const behindScore = (px, pz) => (px - coverX) * ux + (pz - coverZ) * uz;
  const walkable = (px, pz) => !!vcopFloorAt(L, px, pz, 0.12);
  if (L.chain && Array.isArray(L.rooms)) {
    const here = L.rooms[sceneIdx];
    // Rooftop landing: the roof wave comes up through the roof-access stairwell.
    if (L.rooftop && !L.roofExtraction && sceneIdx === 0 && here) {
      const door = here.exitInside || here.exitDoor;
      if (door) return { x: door.x, y, z: door.z, kind: 'stairs' };
    }
    // Every second outdoor reinforcement rappels straight down onto its cover.
    if (!indoor && order % 3 === 0) return { x: coverX, y: y + 7.2, z: coverZ, kind: 'rappel' };
    // Entrances: the created door/alley portal, plus the connector from the
    // next area of the stage so backups can arrive from behind the cover line.
    const entries = [];
    const portal = here && here.portal ? here.portal.end : null;
    if (portal) entries.push({ x: portal.x, y, z: portal.z, kind: 'service' });
    const tr = Array.isArray(L.transitions) ? L.transitions[sceneIdx] : null;
    if (tr) {
      const nextRoom = L.rooms[sceneIdx + 1];
      const cand = [];
      if (nextRoom && nextRoom.entryInside) cand.push({ x: nextRoom.entryInside.x, y: nextRoom.floorY, z: nextRoom.entryInside.z });
      else if (tr.entry) cand.push({ x: tr.entry.x, y: Number.isFinite(tr.y1) ? tr.y1 : y, z: tr.entry.z });
      if (tr.exit) cand.push({ x: tr.exit.x, y: Number.isFinite(tr.y0) ? tr.y0 : y, z: tr.exit.z });
      const p = cand.find((q) => walkable(q.x, q.z));
      if (p) entries.push({ ...p, kind: 'next-area' });
    }
    if (entries.length) {
      // Mix created entrances with next-area arrivals, but never pick an
      // entrance on the player's side of the cover when a behind-cover one
      // exists — runners go to cover from behind, not across the front.
      const nextEnt = entries.find((e) => e.kind === 'next-area');
      const doorEnt = entries.find((e) => e.kind === 'service');
      let pick;
      if(ch.tactic==='flanker'&&doorEnt)pick=doorEnt;
      else if(ch.tactic==='support'&&nextEnt)pick=nextEnt;
      else if (indoor) pick = (order % 2 === 0 && nextEnt) ? nextEnt : (doorEnt && behindScore(doorEnt.x, doorEnt.z) > 0.35 ? doorEnt : (nextEnt || doorEnt));
      else pick = order%2 ? doorEnt||nextEnt : nextEnt||doorEnt;
      if (!pick) pick = entries[0];
      if (ch.tactic!=='flanker'&&behindScore(pick.x, pick.z) < -0.15) {
        const better = entries
          .filter((e) => e !== pick)
          .sort((a, b) => behindScore(b.x, b.z) - behindScore(a.x, a.z))[0];
        if (better && behindScore(better.x, better.z) > behindScore(pick.x, pick.z) + 0.35) pick = better;
      }
      return { x: pick.x, y: pick.y, z: pick.z, kind: pick.kind };
    }
    // No authored entrance: come in from behind their own cover.
    const covers = Array.isArray(L.covers) ? L.covers.filter((c) => c.scene === sceneIdx) : [];
    const inSection = (x, z) => {
      const f = vcopFloorAt(L, x, z, 0.12);
      return !!f && !f.transition && f.zone === sceneIdx;
    };
    const clearSpot = (x, z) => inSection(x, z) && !covers.some((cv) => cv.group !== ch.coverGroup && Math.hypot(cv.x - x, cv.z - z) < 1.05);
    const back = { x: coverX + ux * 3.4, z: coverZ + uz * 3.4 };
    const sideA = { x: coverX + sx * 3.8, z: coverZ + sz * 3.8 };
    const sideB = { x: coverX - sx * 3.8, z: coverZ - sz * 3.8 };
    const valid = (p) => clearSpot(p.x, p.z) && Math.hypot(p.x - coverX, p.z - coverZ) >= 1.25;
    const sides = [sideA, sideB].filter(valid).sort((a, b) => Math.hypot(b.x - cam.x, b.z - cam.z) - Math.hypot(a.x - cam.x, a.z - cam.z));
    let pick, kind;
    if (valid(back)) { pick = back; kind = 'back'; }
    else if (sides.length) { pick = sides[0]; kind = 'side'; }
    else {
      const near = [{ x: coverX + ux * 2.0, z: coverZ + uz * 2.0 }, { x: coverX - ux * 2.0, z: coverZ - uz * 2.0 }]
        .find((p) => inSection(p.x, p.z));
      pick = near || { x: coverX, z: coverZ }; kind = 'back';
    }
    return { x: pick.x, y, z: pick.z, kind };
  }
  const halfX = indoor ? Math.max(2, (L.roomHalf || 7.4) - 0.85) : Math.max(3, (L.sidewalkEdge || 10.2) - 0.45);
  const zMin = indoor && room ? room.z0 + 0.8 : (area ? area.zMin - 1.1 : (L.zFar || -30) + 2);
  const zMax = indoor && room ? room.z1 - 0.8 : (area ? area.zMax + 1.1 : (L.zNear || 30) - 2);
  const covers = Array.isArray(L.covers) ? L.covers.filter((c) => c.scene === sceneIdx) : [];
  const clearSpot = (x, z) => {
    if (Math.abs(x) > halfX || z < zMin || z > zMax) return false;
    for (const cv of covers) {
      if (cv.group && cv.group === ch.coverGroup) continue;
      if (Math.hypot(cv.x - x, cv.z - z) < 1.05) return false;
    }
    return true;
  };
  const back = { x: clamp(ch.coverX + ux * 3.4, -halfX, halfX), z: clamp(ch.coverZ + uz * 3.4, zMin, zMax) };
  const sideA = { x: clamp(ch.coverX + sx * 3.8, -halfX, halfX), z: clamp(ch.coverZ + sz * 3.8, zMin, zMax) };
  const sideB = { x: clamp(ch.coverX - sx * 3.8, -halfX, halfX), z: clamp(ch.coverZ - sz * 3.8, zMin, zMax) };
  const valid = (p) => clearSpot(p.x, p.z) && Math.hypot(p.x - ch.coverX, p.z - ch.coverZ) >= 1.25;
  const sides = [sideA, sideB].filter(valid).sort((a, b) => Math.abs(b.x) - Math.abs(a.x));
  const backOk = valid(back);
  const preferSide = indoor || ((ch.vcopReserveOrder || 1) % 2 === 1);
  let pick, kind;
  if (preferSide && sides.length) { pick = sides[0]; kind = 'side'; }
  else if (backOk) { pick = back; kind = 'back'; }
  else if (sides.length) { pick = sides[0]; kind = 'side'; }
  else { pick = { x: clamp(ch.coverX + ux * 2.0, -halfX, halfX), z: clamp(ch.coverZ + uz * 2.0, zMin, zMax) }; kind = 'back'; }
  // Every second VCOP reinforcement rappels straight down onto its cover from
  // a hovering helicopter instead of jogging in from the street edge.
  if (!indoor && ((ch.vcopReserveOrder || 1) % 2 === 0)) {
    return { x: clamp(ch.coverX, -halfX, halfX), y: y + 7.2, z: clamp(ch.coverZ, zMin, zMax), kind: 'rappel' };
  }
  return { x: pick.x, y, z: pick.z, kind };
}

function spawnVcopHeli(ch) {
  if (!S.crowdGroup) return;
  const topY = Number.isFinite(ch.entryY) ? ch.entryY : (ch.coverY || 0) + 7.2;
  const floorY = ch.coverY || 0;
  const g=buildInsertionHelicopter(),r=ch.rappel,rx=r.x,rz=r.z;
  g.position.set(rx-1.02,topY+.25,rz);S.crowdGroup.add(g);
  const pilot=createPersonRig(ch.cast,1.72,{armed:false});
  if(pilot){setAnim(pilot,'SitDown',{freeze:true});pilot.mixer.update(.02);pilot.root.rotation.y=Math.PI;pilot.root.updateMatrixWorld(true);const head=pilot.bones.head?.getWorldPosition(new THREE.Vector3());if(head)pilot.root.position.set(.34,1.68,-1.30).sub(head);g.add(pilot.root);}
  const ropeH=Math.max(1.5,g.position.y+.95-floorY);
  const rope=new THREE.Mesh(new THREE.CylinderGeometry(.027,.027,1,8),new THREE.MeshStandardMaterial({color:0x857e69,roughness:1}));
  rope.position.set(rx,floorY+ropeH*.5,rz);rope.scale.y=ropeH;S.crowdGroup.add(rope);
  S.rappelHelis.push({id:'rappel-air-'+ch.id,g,rotor:g.userData.rotor,rope,pilot,t:ch.runDur+3.2,baseY:g.position.y,floorY,ch,hp:10,pilotHp:2,role:'rappelHelicopter',height:2.5,isTarget:true,x:g.position.x,y:g.position.y,z:g.position.z});
}
function stepVcopHelis(dt) {
  const list=S.rappelHelis||[];
  for(const h of list){
    h.t-=dt;
    if(h.rotor)h.rotor.rotation.y+=dt*28;
    if(h.g.userData.tailRotor)h.g.userData.tailRotor.rotation.x+=dt*42;
    if(h.down){
      h.g.position.y-=dt*5.5;h.g.position.x+=dt*3.4;h.g.rotation.z-=dt*.75;h.rope.visible=false;
      if(h.g.position.y<h.floorY+.15){spawnBlastFx(h.g.position.clone());sfxExplosion();h.t=0;}
    }else {
      h.g.position.y=h.baseY+Math.sin(h.t*4)*.08+Math.max(0,1.7-h.t)*2.1;
      const ropeTop=h.g.position.y+.95,bottom=h.floorY+(h.t<1.7?(1-h.t/1.7)*(ropeTop-h.floorY):0);
      h.rope.position.y=(ropeTop+bottom)*.5;h.rope.scale.y=Math.max(.02,ropeTop-bottom);
    }
    h.x=h.g.position.x;h.y=h.g.position.y;h.z=h.g.position.z;
  }
  S.rappelHelis=list.filter(h=>{if(h.t>0)return true;h.g.removeFromParent();h.rope.removeFromParent();return false;});
}

function stageVcopReserve(ch, lay) {
  const sc = typeof ch.arcadeScene === 'number' ? ch.arcadeScene : 0;
  const r=lay.rooms?.[sc];
  const entry = ch.vest&&r ? {...(r.portal?.end||r.exitInside),y:r.floorY,kind:r.portal?'service':'stairs'} : vcopBackupEntry(ch, lay, sc);
  ch.vcopReserve = true;
  ch.vcopReleased = false;
  ch.vcopEntering = false;
  ch.sceneReady = false;
  ch.hidden = true;
  ch.popUp = false;
  ch.coverK = 1;
  ch.coverState = 'cover';
  ch.coverHittable = false;
  ch.entryX = entry.x; ch.entryY = entry.y; ch.entryZ = entry.z; ch.entryKind = entry.kind;
  ch.x = entry.x; ch.y = entry.y; ch.z = entry.z;
  if (ch.rig && ch.rig.root) {
    ch.rig.root.position.set(entry.x, entry.y, entry.z);
    ch.rig.root.visible = false;
    setAnim(ch.rig, 'Idle');
  }
  return entry;
}

function releaseVcopReserve(ch) {
  if(!rocketCanEnter(S.chars,ch,ch.roadGroup))return false;
  if (!ch || !ch.vcopReserve || ch.vcopReleased || ch.down || ch.escaped || S.clock<(ch.entryRetry||0)) return false;
  const layout=S.wave.arcadeLayout;
  const depth=entryDepth(S.baseCam,S.baseLook);
  if(!ch.upperEntry&&ch.entryKind==='balcony'&&depth(layout.scenes[ch.roadGroup].balcony.lane)>depth({x:ch.entryX,z:ch.entryZ})+.08)ch.entryKind='back';
  const drop=layout.street&&layout.scenes[ch.roadGroup].drop;
  const scanner=drop&&streetScan();
  const freeDrop=drop&&!ch.vest&&!ch.shotgunner&&!ch.rocketTrooper&&scanner&&
    !S.chars.some(c=>c.roadGroup===ch.roadGroup&&c.fromLedge)&&
    [1.36,1.61].every(y=>visibleSample(scanner,combatView(),{x:drop.x,y,z:drop.z}))&&
    !scanner(new THREE.Vector3(drop.x,drop.top,drop.z),new THREE.Vector3(drop.x,.2,drop.z));
  if(freeDrop){
    Object.assign(ch,{entryKind:'rappel',fromLedge:drop,entryX:drop.x,entryZ:drop.z,entryY:drop.top,
     coverX:drop.x,coverZ:drop.z,coverY:0,peekX:drop.x,peekZ:drop.z,hasCover:true,coverGroup:'vc-barrier'});
  }else if(ch.entryKind==='balcony'){
    const {lane}=ch.upperEntry||layout.scenes[ch.roadGroup].balcony;
    Object.assign(ch,{upperPost:{lanes:[lane]},laneIndex:0,coverX:lane.x,coverY:lane.y,coverZ:lane.z,
      peekX:lane.x,peekZ:lane.z,coverStyle:'vc-barrier',coverGroup:'vc-barrier',tactic:'sentry'});
  }else if(layout.ion&&!ch.vest){
    const busy=S.chars.filter(o=>o!==ch&&o.roadGroup===ch.roadGroup&&o.isTarget&&!o.down&&!o.escaped&&(!o.vcopReserve||o.vcopReleased));
    const origin={x:ch.entryX,y:ch.entryY,z:ch.entryZ};
    const distance=p=>Math.hypot(p.x-origin.x,p.z-origin.z);
    const posts=(layout.shops||[]).map(s=>s.post);
    const options=[...layout.enemySpots,...posts].filter(p=>!p.shared&&safePost(layout,ch.roadGroup,p)&&p.scene===ch.roadGroup&&!busy.some(o=>
      Math.hypot(o.coverX-p.x,o.coverZ-p.z)<.95||Math.hypot(o.x-p.x,o.z-p.z)<.85));
    const side=ch.entryKind==='side'||ch.entryKind==='shop';
    
    const extras=vcopNavExtras();
    const visible=p=>{
      const q={x:p.peekX??p.x,y:p.y+1.5,z:p.peekZ??p.z},scan=streetScan();
      return postInFrame(p)&&(scan?visibleSample(scan,combatView(),q):seesPlayerFrom(q,combatView()?.position));
    };
    const rank=new Map(options.map(p=>[p,visible(p)?0:postInFrame(p)?1:2]));
    const closest=()=>options.sort((a,b)=>rank.get(a)-rank.get(b)||rearFirst(ch,depth,a,b)||distance(a)-distance(b)).find(p=>
      rank.get(p)<2&&depth(p)<=depth(origin)+.08&&(!side||lateral(layout,ch.roadGroup,p)*lateral(layout,ch.roadGroup,origin)>0)&&planVcopVaultPath(layout,origin,p,extras)?.length>1);
    const counter=layout.street&&ch.entryKind==='shop'&&options.find(p=>p.shop&&distance(p)<2.5&&depth(p)<=depth(origin)&&postInFrame(p));
    let spot=counter||closest();
    ch.shopCounter=!!counter;
    if(!spot&&side&&!layout.street){const axis=(layout.bay?layout.scenes[ch.roadGroup].east:layout.folded&&ch.roadGroup===(layout.ascent?5:2))?'z':'x';
      origin[axis]=2*layout.scenes[ch.roadGroup].cam[axis]-origin[axis];spot=closest();}
    ch.entryX=origin.x;ch.entryZ=origin.z;
    if(!spot)spot=options.filter(p=>rank.get(p)<2).sort((a,b)=>rearFirst(ch,depth,a,b)||distance(a)-distance(b))[0];
    if(!spot){ch.entryRetry=S.clock+.45;return false;}
    Object.assign(ch,{coverX:spot.x,coverY:spot.y,coverZ:spot.z,coverGroup:spot.group,
      peekX:spot.peekX,peekZ:spot.peekZ,peekSide:spot.peekSide});
  }
  ch.vcopReleased = true;
  if(ch.vest){
    ch.vcopEntering=false;ch.sceneReady=true;ch.hidden=false;ch.popUp=true;ch.coverK=0;ch.coverState='exposed';ch.hasCover=false;
    ch.x=ch.entryX;ch.y=ch.entryY;ch.z=ch.entryZ;ch.rushWait=.15;
    ch.rig.root.position.set(ch.x,ch.y,ch.z);ch.rig.root.visible=true;signalEntry(scene,ch,S.wave.arcadeLayout);return true;
  }
  ch.vcopEntering = true;
  ch.sceneReady = false;
  setCoverMeta(ch);
  ch.hidden = false;
  ch.popUp = true;
  ch.coverK = 0;
  ch.coverMotion = null;
  ch.coverLean=0;ch.peekStyle=null;ch.peekHit=null;
  ch.coverState = 'run';
  ch.x = ch.entryX; ch.y = ch.entryY; ch.z = ch.entryZ;
  ch.runFromX = ch.entryX; ch.runFromY = ch.entryY; ch.runFromZ = ch.entryZ;
  ch.runDur = ch.entryKind === 'rappel' ? 1.65
    : clamp(Math.hypot(ch.coverX - ch.entryX, ch.coverZ - ch.entryZ) / 6.5, 0.35, 1.25);
  if(ch.entryKind==='balcony'){
    ch.runPath=pathMove([{x:ch.x,y:ch.y,z:ch.z},{x:ch.coverX,y:ch.coverY,z:ch.coverZ}],1);
    ch.runDur=ch.runPath.len/4.2;
  }else if (ch.entryKind !== 'rappel' && S.wave && S.wave.arcadeLayout) {
    const L=S.wave.arcadeLayout, extras=vcopNavExtras();
    const end={x:ch.coverX,y:ch.coverY,z:ch.coverZ};
    // Go straight to cover: a waypoint behind it made entrants overshoot and double back.
    const start={x:ch.x,y:ch.y,z:ch.z};
    const room=L.rooms?.[ch.roadGroup];
    let route;
    const link=L.transitions?.[ch.roadGroup];
    const incoming=!(L.street&&ch.entryKind==='shop')&&!ch.roofWave&&reverseConnector(L,ch.roadGroup,ch.vcopReserveOrder);
    if(L.street&&ch.shopCounter&&approaches([start,end],depth))route=[start,end];
    if(!route&&L.street&&ch.entryKind==='shop'){
      // Cross the threshold forward of the display, then join the sidewalk grid.
      const sc=L.scenes[ch.roadGroup],u=lateral(L,ch.roadGroup,start);
      const offset=u-Math.sign(u)*(sc.width/2+.54);
      const exit={x:start.x+sc.dz*offset-.12*sc.dx,z:start.z-sc.dx*offset-.12*sc.dz,y:0};
      const path=planVcopVaultPath(L,exit,end,extras);
      if(path&&approaches([start,...path],depth))route=[start,...path];
    }
    if(!route&&incoming&&depth(incoming.at(-1))>=depth(end)-.08){
      const path=planVcopVaultPath(L,incoming.at(-1),end,extras);
      const candidate=path&&[...incoming,...path.slice(1)];
      // The initial sidestep is behind the train bulkhead.
      if(candidate&&approaches(L.nsLine?candidate.slice(1):candidate,depth)){
        route=candidate;ch.entryKind=link.kind==='escalator'?'escalator':'connector';
      }
    }
    if(route){ch.runFromY=route[0].y;}
    else if(ch.roofWave){
      // Stay on the doorway centreline until clear of both concrete returns.
      const threshold={x:start.x,y:start.y,z:room.center.z-room.halfD+4.55};
      const path=planVcopVaultPath(L,threshold,end,extras);
      if(path&&approaches([start,...path],depth))route=[start,...path];
      // Grid snapping can put the first waypoint a few centimetres
      // behind the threshold. Start the route further inside the door.
      if(!route&&path&&approaches([start,...path.slice(1)],depth)){
        const gate={...threshold,z:Math.min(threshold.z,path[1].z-.02)};
        route=[start,gate,...path.slice(1)];
      }
    }else{
      const origins=L.nsLine?[]:L.train?[start]:[start,...[room?.portal?.inside,room?.exitInside].filter(Boolean).map(p=>({...p,y:room.floorY}))];
      for(const a of origins){
        if(depth(a)<depth(end)-.08)continue;
        const path=planVcopVaultPath(L,a,end,extras);
        if(approaches(path,depth)){route=path;break}
      }
      // If a side entrance requires backtracking, emerge just behind the
      // selected barrier on its own walkable floor instead.
      if(!route&&!L.train){
        const dx=S.baseLook.x-S.baseCam.x,dz=S.baseLook.z-S.baseCam.z,n=Math.hypot(dx,dz)||1;
        for(const d of [2.4,1.6,.9,.45]){
          const a={x:end.x+dx*d/n,y:end.y,z:end.z+dz*d/n};
          const f=vcopFloorAt(L,a.x,a.z,.12);
          if(!f||Math.abs(f.y-end.y)>.2||vcopPointBlocked(L,a.x,a.z,extras,.18))continue;
          const path=planVcopVaultPath(L,a,end,extras);
          if(approaches(path,depth)){route=path;ch.entryKind='back';break}
        }
      }
    }
    if(route){
      const a=route[0];
      ch.x=ch.entryX=ch.runFromX=a.x;ch.y=ch.entryY=ch.runFromY=a.y;ch.z=ch.entryZ=ch.runFromZ=a.z;
    }
    if (route && route.length>=2) { ch.runPath=pathMove(route,1); ch.runDur=Math.max(.5,ch.runPath.len/6.5); }
    else { ch.vcopReleased=false;ch.vcopEntering=false;ch.hidden=true;ch.popUp=false;ch.coverState='cover';ch.coverK=1;ch.entryRetry=S.clock+.85;
      ch.entryFailures=(ch.entryFailures||0)+1;
      if(ch.entryFailures>=4){ch.escaped=true;if(ch.rig)ch.rig.root.visible=false;}
      return false; }
  }
  signalEntry(scene,ch,S.wave.arcadeLayout);
  ch.runT = ch.runDur;
  ch.faceY = Math.atan2(ch.coverX-ch.x,ch.coverZ-ch.z);
  if (ch.rig && ch.rig.root) {
    ch.rig.root.visible = true;
    ch.rig.root.position.set(ch.x, ch.y || 0, ch.z);
    setAnim(ch.rig, ch.entryKind === 'rappel' ? 'Idle' : 'Run');
  }
  if (ch.entryKind === 'rappel') {
    ch.faceY=facePlayerY(ch);ch.rigYaw=ch.faceY;
    const yaw=ch.faceY,offset=(ch.height||1.8)*.19;
    ch.rappel={x:ch.coverX+Math.sin(yaw)*offset,z:ch.coverZ+Math.cos(yaw)*offset,
      yaw,floor:ch.coverY||0,start:ch.entryY,elapsed:0,duration:ch.runDur,progress:0,landing:0};
    ch.x=ch.coverX;ch.z=ch.coverZ;
    if(ch.fromLedge){
      // Anchor the return segment to the eave and the free end to the street.
      const a=ch.fromLedge.edge,b=ch.rappel;
      const points=[new THREE.Vector3(a.x,a.y,a.z),new THREE.Vector3(b.x,b.start+.2,b.z),new THREE.Vector3(b.x,b.floor,b.z)];
      const rope=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x373025}));
      S.crowdGroup.add(rope);ch.line=rope;
    }else spawnVcopHeli(ch);
  }
  return true;
}

// Replace a casualty even when the casualty was itself a reinforcement.
function tryReleaseVcopReserves(roadIdx){
 if(S.wave?.roofLanding&&roadIdx===0)return 0;
 if(S.wave?.arcadeLayout?.scenes[roadIdx]?.advance&&S.road?.advancedAt!==roadIdx)return 0;
 if(S.wave?.mode!=='vcop'||S.road?.moving||S.rail||S.clock<(S.nextEntryAt||0))return 0;
 const crew=S.chars.filter(c=>c.isTarget&&c.roadGroup===roadIdx&&!c.down&&!c.escaped),active=crew.filter(c=>!c.vcopReserve||c.vcopReleased);
 const casualties=S.chars.filter(c=>c.isTarget&&c.roadGroup===roadIdx&&(c.down||c.escaped)&&(!c.vcopReserve||c.vcopReleased)).length;
 const alreadyReleased=S.chars.filter(c=>c.isTarget&&c.roadGroup===roadIdx&&c.vcopReserve&&c.vcopReleased).length;
 const capacity=Math.min(4-active.length,Math.max(active.every(c=>c.bossWaitingClear)?1:0,casualties-alreadyReleased));
 if(S.director?.section===roadIdx&&S.director.rest&&active.some(c=>!c.bossWaitingClear))return 0;
 if(capacity<=0||active.some(c=>c.openingHidden))return 0;
 const candidate=crew.filter(c=>c.vcopReserve&&!c.vcopReleased&&(c.entryRetry||0)<=S.clock).sort((a,b)=>a.vcopReserveOrder-b.vcopReserveOrder)[0];
 if(!candidate)return 0;
 const released=releaseVcopReserve(candidate)?1:0;S.nextEntryAt=S.clock+(released ? (S.wave.arcadeLayout?.helix ? .37+Math.random()*.42 : .65+Math.random()*.85) : .9);return released;
}
function queueVcopReserveRelease(roadIdx){if(S.wave?.mode==='vcop')S.reserveReleasePending=Number.isInteger(roadIdx)?roadIdx:(S.road?.idx||0);}
function pumpVcopReserveRelease(){
 const roadIdx=S.reserveReleasePending;if(roadIdx==null||S.phase!=='playing'||S.wave?.mode!=='vcop'||S.rail||S.road?.moving||S.clock<(S.nextEntryAt||0))return;
 S.reserveReleasePending=null;tryReleaseVcopReserves(roadIdx);
 const crew=S.chars.filter(c=>c.isTarget&&c.roadGroup===roadIdx&&!c.down&&!c.escaped),active=crew.filter(c=>!c.vcopReserve||c.vcopReleased);
 const casualties=S.chars.filter(c=>c.isTarget&&c.roadGroup===roadIdx&&(c.down||c.escaped)&&(!c.vcopReserve||c.vcopReleased)).length;
 const released=S.chars.filter(c=>c.isTarget&&c.roadGroup===roadIdx&&c.vcopReserve&&c.vcopReleased).length;
 if(crew.some(c=>c.vcopReserve&&!c.vcopReleased)&&Math.min(4-active.length,Math.max(active.every(c=>c.bossWaitingClear)?1:0,casualties-released))>0&&!active.some(c=>c.openingHidden))S.reserveReleasePending=roadIdx;
 if(!S.chars.some(c=>c.isTarget&&!c.down&&!c.escaped)&&S.phase==='playing')finishWaveIfClear();
}

// Cover AI for every armed gunman, sniper and Virtua Cop alike. Crouching
// behind cover removes the raider's aim token and marker; low cover still
// leaves the body above coverTop shootable. In Virtua Cop areas entering
// cover resets the aim to a fresh countdown (and hidden raiders do not run
// their clock in the update loop); sniper aim clocks still tick in stepAims.
// An enemy in the middle of an aim never randomly ducks - only incoming fire
// (near miss or a hit, 25% each) can break their aim into cover.
function enemyMidAim(ch) {
  if (!ch || ch.aimWait > 0) return false;
  return !!ch.aimSlot || (ch.role==='boss'&&ch.bossBattle);
}
// Rush to a close, camera-visible point on the walkable floor. The first
// round is queued as soon as the feet reach that point, then the pump cycles.
// The normal player-cover rule applies to every round, at every range.
function stepShotgunRusher(ch,dt){
  const cam=playerViewPoint(),layout=S.wave.arcadeLayout;
  if(ch.vest){
    ch.vestLamp.emissiveIntensity=1.5+Math.sin(S.clock*16);
    if(Math.hypot(ch.x-cam.x,ch.z-cam.z)<3.45&&ch.vaultPhase==null&&Math.abs(ch.y+1.62-cam.y)<.65){
      ch.down=true;ch.hp=0;ch.rig.root.visible=false;ch.escaped=true;
      releaseAimSlot(ch);onAllyDown(ch);
      rocketImpact(new THREE.Vector3(ch.x,ch.y+.8,ch.z),'VEST BLAST −1 HP');
      if(S.phase==='playing')for(const o of S.chars)blastKillTarget(o,{...ch,radius:3.4});
      return;
    }
  }
  if(ch.rushWait>0){ch.rushWait=Math.max(0,ch.rushWait-dt);return;}
  if(ch.rushPump>0)ch.rushPump=Math.max(0,ch.rushPump-dt);
  const look=S.road?.looks?.[S.road.idx]||S.baseLook;
  const frame=rushViews(cam,look,S.peekSide||1,S.peekKind==='pillar'?PEEK_PILLAR_SHIFT:PEEK_BARRICADE_SHIFT,S.peekKind==='pillar'?.22:.32,wideCam?.fov||VCOP_FOV,wideCam?.aspect||16/9);
  // A hidden camera can sit behind a pillar. Only the actual peek must be clear.
  const eye=frame.views[2],scanner=streetScan();
  const visible=p=>rushInFrame(frame,p)&&[1.15,1.53].every(y=>{
    const q={x:p.x,y:(p.y||0)+y,z:p.z};
    return !boxesBlockSegment(S.losBoxes||[],q,eye)&&!scanner?.(eye,q);
  });
  const ready=()=>!ch.vest&&rushArrived(ch,ch.rushGoal)&&visible(ch);
  ch.rushClose=!ch.vest&&ch.vaultPhase==null&&visible(ch);
  ch.faceY=facePlayerY(ch);
  if(ready()){ch.rushPath=null;return;}
  if(!ch.rushPath){
    if((ch.rushReplan||0)>0){ch.rushReplan-=dt;return;}
    let pts=null;
    const boxes=layout?vcopObstacleBoxes(layout,vcopNavExtras()):[];
    for(const p of rushDestinations(cam,frame)){
      const f=layout&&vcopFloorAt(layout,p.x,p.z,.35);
      if(layout&&(!f||(S.road&&!layout.bay&&f.zone!==S.road.idx)||vcopPointBlocked(layout,p.x,p.z,boxes,.26)))continue;
      const goal={...p,y:f?f.y:ch.y||0,height:ch.height};
      if(ch.vest?Math.hypot(goal.x-cam.x,goal.z-cam.z)>3.4:!visible(goal)||Math.abs(goal.y-(cam.y-1.62))>1.4)continue;
      pts=layout?planVcopPath(layout,{x:ch.x,y:ch.y||0,z:ch.z},goal,vcopNavExtras()):[{x:ch.x,y:ch.y||0,z:ch.z},goal];
      if(pts&&pts.length>=2&&Math.hypot(pts.at(-1).x-goal.x,pts.at(-1).z-goal.z)<.16){ch.rushGoal=goal;break;}
      pts=null;
    }
    if(!pts||pts.length<2){ch.rushGoal=null;ch.rushReplan=.65;
      if((ch.failedRush=(ch.failedRush||0)+1)>=3){
        const rm=layout?.rooms?.[ch.roadGroup];
        if(ch.vest&&rm){
          const path=planVcopVaultPath(layout,ch,{x:cam.x,y:rm.floorY||0,z:cam.z},vcopNavExtras());
          if(path?.length>1){ch.rushPath=pathMove(path,1);ch.rushPath.dur=ch.rushPath.len/5;return;}
        }
        if(ch.vest){
          // Retreat when the whole approach is disconnected, never hit from afar.
          if(ch.failedRush>=6){ch.escaped=true;ch.rig.root.visible=false;releaseAimSlot(ch);queueVcopReserveRelease(ch.roadGroup);}
        }else{
          // Try a low obstacle only after the walking planner failed.
          const target=rushDestinations(cam,frame).find(p=>visible({...p,y:ch.y,height:ch.height})&&!vcopPointBlocked(layout,p.x,p.z,boxes,.32));
          const path=target&&planVcopVaultPath(layout,ch,{...target,y:ch.y||0},vcopNavExtras());
          if(path?.length>1){
            ch.rushGoal={...target,y:ch.y||0};ch.rushPath=pathMove(path,1);ch.rushPath.dur=ch.rushPath.len/1.85;return;
          }
          if(ch.failedRush>=5&&!visible(ch)){
            ch.escaped=true;ch.rig.root.visible=false;releaseAimSlot(ch);queueVcopReserveRelease(ch.roadGroup);
          }
          ch.rushReplan=1;
        }
      }
      return;}
    ch.failedRush=0;const m=pathMove(pts,1);m.dur=Math.max(.08,m.len/(ch.vest?5.2:1.85));ch.rushPath=m;
  }
  const m=ch.rushPath;m.t+=dt;const k=clamp(m.t/m.dur,0,1);stepAlongPath(ch,m,k);
  if(k>=1){
    ch.rushPath=null;
    if(ready()){ch.rushClose=true;ch.faceY=facePlayerY(ch);}
  }
}
function pumpRoofReserveRoute(){const c=S.roofReserveRoutePending;if(!c||S.phase!=='playing'||S.rail||!S.chars.includes(c)||!c.pendingRoof)return;S.roofReserveRoutePending=null;
 const entry=c.roofEntry,door=c.roofDoor||entry,goal={x:c.homeX,y:c.y||0,z:c.homeZ},path=planVcopPath(S.wave.missionLayout,door,goal,[]);
 if(!path){S.roofReserveRoutePending=c;S.roofReleaseT=.35;return;}const route=[entry,...path];c.pendingRoof=false;c.hidden=false;c.roofSheltered=true;c.popUp=true;c.hasCover=false;c.coverState='exposed';c.coverK=0;
 c.x=entry.x;c.y=entry.y;c.z=entry.z;c.roofEntering=true;c.roofPath=pathMove(route,1);c.roofPath.dur=Math.max(.5,c.roofPath.len/3.4);c.aimT=c.rpgBoss?rocketLockSeconds(c,'sniper'):DANGER_LEAD;c.aimAgain=c.aimT;c.aimWait=.5;c.motionPos={x:c.x,z:c.z};
 if(c.rig){c.rig.root.visible=true;c.rig.root.position.set(c.x,c.y,c.z);}S.roofReleaseT=1.05;
 if(c.roofReserveOrder===0||c.rpgBoss)S.banner={text:c.rpgBoss?'ROCKET COMMANDER':'STAIRWELL REINFORCEMENTS',sub:c.rpgBoss?'Shoot down the incoming rocket · 1 HP':'More enemies are reaching the roof',t:0,life:2.1,kind:'bad'};
}
function stepRoofReinforcements(dt){
  if(!S.wave?.airborne||!S.wave?.missionLayout?.rooftop)return;
  if((S.waveT||0)>2)S.sniperAwake=true;
  const reserves=S.chars.filter(c=>c.roofReserve);
  if(S.chars.some(c=>c.isTarget&&!c.roofReserve&&!c.down&&!c.escaped))return;
  S.roofReleaseT=(S.roofReleaseT||0)-dt;
  if(S.roofReleaseT<=0&&reserves.filter(c=>!c.pendingRoof&&!c.down&&!c.escaped).length<crewLimit(S.wave.difficulty)){
    const c=reserves.find(c=>c.pendingRoof&&rocketCanEnter(S.chars,c));
    if(c){
      const goal={x:c.homeX,y:c.y||0,z:c.homeZ};
      const entry=c.roofEntry;
      const door=c.roofDoor||entry;
      S.roofReserveRoutePending=c;S.roofReleaseT=.35;
    }
  }
  for(const c of reserves){
    if(!c.roofEntering||c.down)continue;
    const m=c.roofPath;m.t+=dt;stepAlongPath(c,m,clamp(m.t/m.dur,0,1));c.roofSheltered=!outsideAccess(S.wave.missionLayout,c);
    if(m.t>=m.dur){c.roofEntering=false;c.roofSheltered=false;c.roofPath=null;c.aimWait=.4;
      c.coverX=c.x;c.coverY=c.y;c.coverZ=c.z;c.coverGroup=c.spotGroup;c.hasCover=true;c.popCycle=true;c.sceneReady=true;
      setCoverMeta(c);
      if(!c.rpgBoss)duckIntoCover(c,.4+Math.random()*.55);
      if(c.rpgBoss){initBossCoverMeta(c);c.bossShootTime=rocketLockSeconds(c,'sniper');c.aimT=c.aimAgain=c.bossShootTime;c.popT=.65;}}
  }
}

// Roof landing: release the roof-access wave one runner at a time so the crew
// pours out of the stairwell entrance and fans out behind the roof covers
// instead of jumping the camera straight into the tower.
function stepRoofLandingWave(dt) {
  if (!S.wave?.roofLanding || !S.road || S.road.idx !== 0) return;
  S.roofLandingT = Math.max(0, (S.roofLandingT ?? 0.9) - dt);
  if (S.roofLandingT > 0) return;
  const next = S.chars
    .filter((c) => c.isTarget && c.roofWave && !c.down && !c.escaped && !c.vcopReleased && rocketCanEnter(S.chars,c,c.roadGroup))
    .sort((a, b) => (a.vcopReserveOrder || 0) - (b.vcopReserveOrder || 0))[0];
  if (!next||S.chars.filter(c=>c.roadGroup===0&&c.isTarget&&!c.down&&(!c.vcopReserve||c.vcopReleased)).length>=Math.min(4,crewLimit(S.wave.difficulty)))return;
  S.roofLandingPending=next;S.roofLandingT=.25;
}
function pumpRoofLandingRelease(){const next=S.roofLandingPending;if(!next||S.phase!=='playing'||S.rail)return;S.roofLandingPending=null;S.roofLandingT=releaseVcopReserve(next)?.45:.25;}

function stepAreaMode(dt) {
  scene?.userData?.rideSteps?.(dt);
  const w = S.wave;
  if (!w) return;
  // Don't pop/duck anyone while the district rail camera is still turning in:
  // peek scoring would otherwise run against a transitional view.
  const vcop = w.mode === 'vcop';
  const preparing=!!S.rail||!!S.road?.moving;
  const roadIdx=S.road?(S.road.moving?S.road.toIdx:S.road.idx):0;
  if(preparing)return;
  // Locals bolt the moment the player reaches a section, before anyone draws
  // a bead or fires a shot.
  if(vcop)startCombatPanic();
  if(vcop&&!preparing&&S.clock>=(S.reserveCheckAfter||0)){S.reserveCheckAfter=S.clock+.2;queueVcopReserveRelease(roadIdx);}
  
  for (const ch of S.chars) {
    if(ch.signal)stepSignal(ch,dt);
    if(ch.mechanicalBoss||ch.vcopReserve&&!ch.vcopReleased)continue;
    if(ch.down||ch.escaped)continue;
    if(ch.openingHidden){
      if(vcop&&ch.roadGroup!=null&&ch.roadGroup!==roadIdx)continue;
      if(ch.rearHold&&S.road?.advancedAt!==roadIdx)continue;
      if(!stepOpeningHold(ch,dt))continue;
      if(ch.shotgunner){ch.hasCover=false;ch.popCycle=false;ch.coverState='exposed';ch.coverK=0;ch.hidden=false;ch.popUp=true;ch.rushWait=0;if(ch.rig)ch.rig.root.visible=true;}
      else if(ch.hasCover){popFromCover(ch);ch.popT=4.1+Math.random()*1.3;}
      else {ch.hidden=false;ch.popUp=true;if(ch.rig)ch.rig.root.visible=true;}
      continue;
    }
    if(vcop&&!preparing&&ch.roadGroup===roadIdx&&ch.sceneReady&&!ch.down&&!ch.escaped){
      if(ch.rival&&!ch.bossRetreating&&!ch.bossMove&&!ch.bossWaitingClear&&!ch.aimSlot&&ch.popUp&&S.clock>=(ch.tacticAt||0)){
        ch.tacticAt=S.clock+4+Math.random()*2;
        if(ch.rival==='flank')beginBossCoverShift(ch);
        if(ch.rival==='guard')for(const ally of S.chars.filter(o=>o.roadGroup===roadIdx&&o.sceneReady&&!o.down&&o.role==='enemy'&&o.hidden&&!o.runT))ally.popT=.15;
        if(ch.rival==='pair'){ch.aimWait=0;ch.aimT=1.45;}
      }
      if(!cycleLimit(ch)&&ch.role==='enemy'&&ch.hasCover&&!ch.captor&&!ch.aimSlot&&!ch.runT&&!ch.coverMotion&&ch.popUp&&S.clock>=(ch.decisionAt||0)){
        ch.decisionAt=S.clock+2+Math.random()*3;
        if(!elevatedVcopGuard(ch)&&Math.random()<.38){ch.aimWait=.9+Math.random()*1.5;duckIntoCover(ch,ch.aimWait);continue;}
      }
    }
    if (ch.ionBoss&&ch.bossRetreating||ch.role === 'boss' && ch.bossBattle && (ch.bossWaitingClear || ch.bossRetreating)) continue;
    if(ch.pendingRoof||ch.roofEntering||ch.staggerT>0&&ch.vaultPhase==null)continue;
    if(!preparing&&vcop&&ch.role==='boss'&&ch.bossBattle&&!ch.hidden&&!ch.bossMove&&ch.popUp&&!enemySeesPlayer(ch)){ch.blockedBossT=(ch.blockedBossT||0)+dt;if(ch.blockedBossT>1){beginBossCoverShift(ch);ch.blockedBossT=0;}}else if(!ch.rpgBoss)ch.blockedBossT=0;
    if(ch.shotgunner&&!ch.vcopEntering&&!ch.returning){if(!preparing&&!ch.down&&!ch.escaped&&ch.sceneReady&&ch.roadGroup===roadIdx)stepShotgunRusher(ch,dt);continue;}
    if (!ch.isTarget || ch.down || ch.escaped || !ch.hasCover || ch.captor) continue;
    // Backup raider sprinting in from the scene's back/side entry point.
    if (vcop && ch.vcopEntering) {
      if(ch.rappel){
        const r=ch.rappel;r.elapsed+=dt;
        const air=r.duration-.30;
        r.progress=clamp(r.elapsed/air,0,1);
        r.landing=clamp((r.elapsed-air)/.30,0,1);
        ch.y=r.start+(r.floor-r.start)*rappelProgress(r.progress);
        ch.x=ch.coverX+Math.cos(r.yaw)*.08*Math.sin(r.progress*Math.PI*3)*(1-r.progress);
        ch.z=ch.coverZ-Math.sin(r.yaw)*.08*Math.sin(r.progress*Math.PI*3)*(1-r.progress);
        ch.faceY=r.yaw;ch.runT=Math.max(0,r.duration-r.elapsed);
        if(ch.runT<=0){
          ch.rappel=null;ch.vcopEntering=false;ch.sceneReady=true;
          ch.x=ch.coverX;ch.z=ch.coverZ;ch.y=r.floor;ch.coverK=.5;
          if(ch.fromLedge){
            ch.hasCover=false;ch.popCycle=false;ch.coverK=0;ch.coverState='exposed';ch.popUp=true;
            ch.hidden=false;ch.aimWait=.55;ch.relocateT=1.5;
          }else if(ch.shotgunner){ch.hasCover=false;ch.coverK=0;ch.coverState='exposed';ch.rushWait=0;}
          else duckIntoCover(ch,.22+Math.random()*.18);
        }
        continue;
      }
      ch.faceY = facePlayerY(ch);
      ch.runT = Math.max(0, ch.runT - dt);
      const k = 1 - ch.runT / Math.max(0.01, ch.runDur);
      if(ch.runPath){
        const dir=stepAlongPath(ch,ch.runPath,k);
        if(dir&&k<.87)ch.faceY=Math.atan2(dir.dx,dir.dz);
      }else{
        ch.x=ch.runFromX+(ch.coverX-ch.runFromX)*k;
        ch.z=ch.runFromZ+(ch.coverZ-ch.runFromZ)*k;
        ch.y=ch.runFromY+(ch.coverY-ch.runFromY)*k;
      }
      ch.hidden=false;ch.popUp=true;ch.coverK=0;
      if(ch.runT<=0){
        ch.vcopEntering = false;
        ch.sceneReady = true;
        ch.x = ch.coverX; ch.z = ch.coverZ; ch.y = ch.coverY || 0; ch.runPath = null;
        if(ch.escortLanding){
          ch.hasCover=false;ch.popCycle=false;ch.coverState='exposed';ch.coverK=0;ch.hidden=false;ch.popUp=true;continue;
        }
        setCoverMeta(ch);
        if(ch.shotgunner){
          ch.coverMotion=null;ch.hasCover=false;ch.coverState='exposed';ch.hidden=false;ch.coverK=0;ch.popUp=true;ch.rushWait=0;continue;
        }
        duckIntoCover(ch,ch.tactic==='flanker'?.09:.38);
        ch.relocateT=ch.tactic==='flanker'?2.3:6.5;
        const watch=S.chars.find(o=>o.upperPost&&o.roadGroup===roadIdx&&!o.down&&o.hidden);
        if(watch)watch.popT=Math.min(watch.popT,.22);
      }
      continue;
    }
    if (vcop && (typeof ch.roadGroup !== 'number' || ch.roadGroup !== roadIdx || !ch.sceneReady)) continue;
    if (ch.bossMove || ch.coverMotion) continue; // boss cover runs are stepped in the character update
    // Every cover raider keeps its chest to the player camera, in both modes
    // and even while sprinting sideways to a new cover spot. Sniper crews are
    // unalerted until the first round, so they hold their natural facing.
    if (!sniperUnalerted() || (ch.role === 'boss' && ch.bossBattle)) ch.faceY = facePlayerY(ch);
    // sprinting between cover spots / back to cover
    if (ch.runT > 0) {
      ch.runT = Math.max(0, ch.runT - dt);
      const k = 1 - ch.runT / Math.max(0.01, ch.runDur);
      if (ch.runPath) {
        const dir=stepAlongPath(ch,ch.runPath,k);
        if(vcop&&dir&&k<.87)ch.faceY=Math.atan2(dir.dx,dir.dz);
      }
      else {
        ch.x = ch.runFromX + (ch.coverX - ch.runFromX) * k;
        ch.z = ch.runFromZ + (ch.coverZ - ch.runFromZ) * k;
        ch.y = ch.runFromY + (ch.coverY - ch.runFromY) * k;
      }
      ch.hidden = false;
      ch.popUp = true;
      ch.coverK = 0;
      if (ch.runT <= 0) {
        ch.x = ch.coverX; ch.z = ch.coverZ; ch.y = ch.coverY || 0; ch.runPath = null;
        if(ch.relocateOpen){ch.relocateOpen=false;ch.hasCover=false;ch.popCycle=false;ch.coverState='exposed';ch.coverK=0;ch.hidden=false;ch.popUp=true;ch.aimWait=.35;}
        else duckIntoCover(ch, 0.14 + Math.random() * 0.2);
      }
      continue;
    }
    // A peeking raider with no line of sight past the cover props breaks for
    // another cover instead of holding a dead angle.
    if (!preparing && !ch.hidden && ch.popUp && ch.reactT <= 0
        && !(ch.role === 'boss' && ch.bossBattle)
        && !(w.mode === 'sniper' && !S.waveShot)
        && !enemySeesPlayer(ch)) {
      ch.sightBlockedT=(ch.sightBlockedT||0)+dt;
      if(ch.sightBlockedT>(vcop?.42:.2)){ch.reactT=.12;ch.sightBlockedT=0;}
    } else ch.sightBlockedT=0;
    // an ally dropped: react after a short beat
    if (!preparing&&ch.reactT > 0) {
      ch.reactT -= dt;
      if (ch.reactT <= 0) {
        ch.reactT = 0;
        beginCoverMove(ch, vcop, roadIdx);
        if (ch.runT > 0) continue;
      }
    }
    if(!ch.rounds&&!preparing && (vcop||(!sniperUnalerted()&&w.mode==='sniper')) && ch.role!=='boss' && !ch.captor && !ch.shotgunner && ch.hasCover){
      ch.relocateT=(ch.relocateT??(2.5+Math.random()*4.5))-dt;
      const otherMoving=S.chars.some(o=>o!==ch&&o.roadGroup===roadIdx&&o.runT>0&&!o.vcopEntering);
      if(ch.relocateT<=0&&!otherMoving&&!enemyMidAim(ch)&&(!playerPeeking()||ch.hidden)){
        ch.relocateT=9+Math.random()*6;
        beginCoverMove(ch,vcop,roadIdx);
        if(ch.runT>0)continue;
      }
    }
    if(ch.returning&&!(ch.runT>0)&&!ch.coverMotion&&!ch.popUp){
      if((ch.popT-=dt)<=0){
        ch.returning=false;ch.hidden=false;ch.coverK=0;ch.popUp=true;ch.hasCover=false;ch.coverState='exposed';ch.rushGoal=null;
      }
      continue;
    }
    if(!ch.carPost&&!ch.roofPost&&cycleLimit(ch)&&ch.popUp&&enemySeesPlayer(ch))continue;
    const habit=sniperHabit(ch);
    if (ch.coverState === 'exposed') {
      ch.popUp = true;
      ch.hidden = false;
      ch.coverK = 0;
      if (ch.role === 'boss' && (ch.bossBattle||ch.rpgBoss)) {if(ch.rpgBoss&&!ch.aimSlot&&!enemySeesPlayer(ch)){ch.blockedBossT=(ch.blockedBossT||0)+dt;if(ch.blockedBossT>1.2){ch.blockedBossT=0;beginBossCoverShift(ch);}}else if(ch.rpgBoss)ch.blockedBossT=0;continue;}
      // Idle guards (sniper areas start exposed) may wander back behind cover
      // when they are not aiming; the opening sniper hold keeps them still
      // until the first round is fired.
      if (w.mode === 'sniper' && !S.waveShot) continue;
      ch.popT = (ch.popT || 0) - dt;
      if (ch.popT <= 0) {
        if (enemyMidAim(ch) || ((w.mode==='sniper'||(ch.aimQueueTime||0)>.05) && ch.aimWait<=0 && enemySeesPlayer(ch) && (w.mode==='sniper'||(ch.aimQueueTime||0)<3.8))) { ch.popT = 0.2; continue; }
        const base = habit?habitTime(habit.hide):vcop ? 0.32 + Math.random() * 0.38 : 0.55 + Math.random() * 0.65;
        if(ch.walk&&Math.hypot(ch.x-ch.coverX,ch.z-ch.coverZ)>.42){beginCoverMove(ch,false,roadIdx);continue;}
        duckIntoCover(ch, base);
      }
      continue;
    }
    // peek / duck cycle behind cover; ducking into cover adds the take-cover
    // recovery hold. Random ducking is allowed only while
    // the raider is NOT aiming; an aim in progress holds the peek until it
    // fires or is broken by incoming fire.
    if (sniperUnalerted() && !(ch.role === 'boss' && (ch.bossBattle||ch.rpgBoss))) continue; // stay tucked until alerted
    ch.popT = (ch.popT || 0) - dt;
    if (ch.popT <= 0) {
      if (ch.popUp) {
        if (enemyMidAim(ch) || ((w.mode==='sniper'||(ch.aimQueueTime||0)>.05) && ch.aimWait<=0 && enemySeesPlayer(ch) && (w.mode==='sniper'||(ch.aimQueueTime||0)<3.8))) { ch.popT = 0.2; continue; }
        const base = habit?habitTime(habit.hide):vcop ? 0.32 + Math.random() * 0.38 : 0.55 + Math.random() * 0.65;
        duckIntoCover(ch, base);
      } else {
        popFromCover(ch);
        ch.popT = ch.rpgBoss?7:vcop ? 4.1 + Math.random() * 1.3 : habit?habitTime(habit.show):2.3 + Math.random() * 1.2;
      }
    }
  }
}

export function startCoverRun(ch, x, y, z, speed, localOnly=false) {
  if(ch.openingHidden)return false;
  ch.runFromX = ch.x; ch.runFromY = ch.y || 0; ch.runFromZ = ch.z;
  const layout = S.wave && S.wave.arcadeLayout;
  const from = {x:ch.x,y:ch.y||0,z:ch.z}, to = {x,y:y||0,z};
  const route = layout ? planVcopVaultPath(layout,from,to,vcopNavExtras()) : sniperNavPath(S.wave?.location,from,to);
  if (!route || route.length < 2) {
    duckIntoCover(ch,0.25); return false;
  }
  if(localOnly&&(route.some(p=>lateral(layout,ch.roadGroup,p)*lateral(layout,ch.roadGroup,from)<-.1)||pathMove(route,1).len>9))return false;
  ch.walk=null;ch.off=0;releaseAimSlot(ch);ch.aimT=0;ch.inDanger=false;
  ch.lastCover={x:ch.coverX,z:ch.coverZ};ch.coverSwitchT=S.waveT||0;
  ch.coverX=x;ch.coverY=y||0;ch.coverZ=z;
  ch.runPath = pathMove(route,1);
  ch.runDur = Math.max(0.32, ch.runPath.len/(speed || 3.4));
  ch.runPath.dur = ch.runDur;
  ch.runT = ch.runDur;
  ch.coverMotion = null;
  ch.coverLean=0;ch.peekStyle=null;ch.peekHit=null;
  ch.coverState = 'run';
  ch.hidden = false;
  ch.popUp = true;
  ch.coverK = 0;
  ch.faceY = facePlayerY(ch);
  if (ch.rig) setAnim(ch.rig, 'Run');
  return true;
}

function beginCoverMove(ch, vcop, roadIdx) {
  if(ch.carPost||ch.roofPost){ch.reactT=0;if(ch.popUp&&!ch.coverMotion)duckIntoCover(ch,.85);return;}
  if(ch.openingHidden)return;
  if(vcop&&S.waveT-(ch.coverSwitchT??-20)<6){duckIntoCover(ch,.45);return;}
  if(ch.upperPost){
    ch.reactT=0;
    if(ch.popUp&&!ch.coverMotion&&!enemyMidAim(ch))duckIntoCover(ch,.42);
    return;
  }
  if (vcop) {
    const curScene = typeof ch.arcadeScene === 'number' ? ch.arcadeScene : 0;
    if (ch.roadGroup !== roadIdx) { ch.reactT = 0; return; }
    const occupied = S.chars
      .filter((c) => c !== ch && c.isTarget && !c.down && !c.escaped && c.hasCover && (!S.wave.arcadeLayout.ion||!c.vcopReserve||c.vcopReleased) && !c.captor && c.arcadeScene === curScene)
      .map((c) => ({ x: c.coverX, z: c.coverZ }));
    const arcLayout = (S.wave && S.wave.arcadeLayout) || VCOP_LAYOUT;
    const spots = [...arcLayout.enemySpots,...(arcLayout.shops||[]).map(s=>s.post)].filter((s) => !s.shared && safePost(arcLayout,curScene,s) && s.scene === curScene && Math.hypot(s.x - ch.coverX, s.z - ch.coverZ) > 2.0);
    const bossReserved=S.chars.filter(c=>c.role==='boss'&&c.bossBattle&&!c.down).flatMap(c=>c.bossPhaseSets?.[curScene]||c.bossCovers||[]);
    const free = spots.filter(s=>!occupied.concat(bossReserved).some(o=>Math.hypot(o.x-s.x,o.z-s.z)<.9));
    // Prefer a free spot whose peek point can actually see the player; if none
    // clears, use the free pool anyway so the raider still changes position.
    const visible = free.filter((s) => {
      const px = Number.isFinite(s.peekX) ? s.peekX : s.x;
      const pz = Number.isFinite(s.peekZ) ? s.peekZ : s.z;
      const py = Number.isFinite(s.y) ? s.y : (ch.coverY || 0);
      return postInFrame(s)&&seesPlayerFrom({ x: px, y: py + 1.5, z: pz },combatView()?.position);
    });
    const pool = arcLayout.nsLine?visible.filter(p=>p.shared!==(S.road.advancedAt===roadIdx)):arcLayout.ion ? visible.filter(p=>lateral(arcLayout,roadIdx,p)*lateral(arcLayout,roadIdx,ch)>=0&&Math.hypot(p.x-ch.x,p.z-ch.z)<=7.5) : visible;
    if (pool.length) {
      const score=p=>arcLayout.ion?Math.hypot(p.x-ch.x,p.z-ch.z):coverBias(ch,p,playerViewPoint())+Math.hypot(p.x-ch.x,p.z-ch.z)+(ch.lastCover&&Math.hypot(p.x-ch.lastCover.x,p.z-ch.lastCover.z)<.9?6:0)+peekScreenCost(ch,p.peekX??p.x,p.peekZ??p.z)*2;
      const depth=entryDepth(S.baseCam,S.baseLook);
      const ranked=pool.slice().sort((a,b)=>rearFirst(ch,depth,a,b)||score(a)-score(b));
      for(const pick of ranked){
      const py = Number.isFinite(pick.y) ? pick.y : (Number.isFinite(ch.coverY) ? ch.coverY : (ch.y || 0));
      if (startCoverRun(ch, pick.x, py, pick.z, ch.tactic==='flanker'?5.4:3.9,arcLayout.ion)) {
        ch.coverGroup = pick.group;
        ch.peekX = Number.isFinite(pick.peekX) ? pick.peekX : pick.x;
        ch.peekZ = Number.isFinite(pick.peekZ) ? pick.peekZ : pick.z;
        ch.peekSide = pick.peekSide || 1;
        setCoverMeta(ch);return;
      }}
    }
    if(arcLayout.ion||S.wave.roofLanding&&seesPlayerFrom({x:ch.coverX,y:ch.coverY+1.6,z:ch.coverZ})){duckIntoCover(ch,.45);return;}
    // No unoccupied cover with a clear firing angle: run into a clear aisle.
    // This is deliberately a last resort, so an enemy cannot soft-lock the
    // encounter by repeatedly choosing a parking car that masks their body.
    if(arcLayout&&S.road){
      const cam=S.road.stops[roadIdx],look=S.road.looks[roadIdx],floor=ch.y||0;
      const frame=rushViews(cam,look,S.peekSide||1,S.peekKind==='pillar'?PEEK_PILLAR_SHIFT:PEEK_BARRICADE_SHIFT,S.peekKind==='pillar'?.22:.32,wideCam?.fov||VCOP_FOV,wideCam?.aspect||16/9);
      const boxes=vcopObstacleBoxes(arcLayout,vcopNavExtras());
      const goals=rushDestinations(cam,frame).map(q=>({...q,y:floor,height:ch.height})).filter(q=>{
        const f=vcopFloorAt(arcLayout,q.x,q.z,.22);
        return f&&f.zone===curScene&&Math.abs(f.y-floor)<.22&&!vcopPointBlocked(arcLayout,q.x,q.z,boxes,.38)&&
          rushInFrame(frame,q,.94)&&Math.hypot(ch.x-q.x,ch.z-q.z)>.65&&
          !S.chars.some(o=>o!==ch&&!o.down&&!o.escaped&&Math.abs((o.y||0)-q.y)<.55&&Math.hypot(o.x-q.x,o.z-q.z)<.85)&&
          seesPlayerFrom({x:q.x,y:q.y+1.35,z:q.z});
      }).sort((a,b)=>Math.hypot(a.x-ch.x,a.z-ch.z)-Math.hypot(b.x-ch.x,b.z-ch.z));
      for(const q of goals)if(startCoverRun(ch,q.x,q.y,q.z,3.9)){ch.relocateOpen=true;return;}
    }
  } else {
    if(!ch.captor&&!ch.rpgBoss&&ch.role!=='boss'&&(S.waveT-(ch.coverSwitchT??-10)>2)){
      const available=S.chars.filter(o=>o!==ch&&o.down&&o.hasCover&&Math.abs((o.coverY||0)-(ch.y||0))<.35&&Math.hypot(o.coverX-ch.x,o.coverZ-ch.z)<9&&Math.hypot(o.coverX-ch.coverX,o.coverZ-ch.coverZ)>1.1)
        .filter(o=>!S.chars.some(a=>a!==ch&&!a.down&&!a.escaped&&a.hasCover&&Math.hypot(a.coverX-o.coverX,a.coverZ-o.coverZ)<.9))
        .filter(o=>seesPlayerFrom({x:o.peekX??o.coverX,y:(o.coverY||0)+1.5,z:o.peekZ??o.coverZ}));
      for(const o of available)if(startCoverRun(ch,o.coverX,o.coverY,o.coverZ,4.5)){ch.coverGroup=o.coverGroup;setCoverMeta(ch);return;}
    }
    const tx = Number.isFinite(ch.coverX) ? ch.coverX : ch.x;
    const tz = Number.isFinite(ch.coverZ) ? ch.coverZ : ch.z;
    const ty = Number.isFinite(ch.coverY) ? ch.coverY : (ch.y || 0);
    if (Math.hypot(tx - ch.x, tz - ch.z) > 0.42) {
      startCoverRun(ch, tx, ty, tz, 5.0);
      return;
    }
  }
  // already at cover (or no free spot): duck now and peek again after the
  // take-cover hold, which includes the cover-time bonus.
  duckIntoCover(ch, 0.14 + Math.random() * 0.22);
}

// A soldier just dropped: Virtua Cop releases backup reserves. Survivors no
// longer react to an ally's death by diving for cover - cover is triggered by
// bullets flying near them, hits, or the idle peek/duck cycle while not aiming.
function onAllyDown(slain) {
  const w = S.wave;
  if (!w) return;
  awardAmmo(slain);
  if (slain && (slain.role === 'contract' || slain.role === 'hostage')) return;
  const vcop = w.mode === 'vcop';
  const roadIdx = S.road ? S.road.idx : 0;
  S.allyDeaths = (S.allyDeaths || 0) + 1;
  if (vcop) queueVcopReserveRelease(roadIdx);
  if(slain&&!slain.mechanicalBoss){
    const nearby=S.chars.filter(c=>c!==slain&&c.isTarget&&c.hasCover&&!c.down&&!c.escaped&&!c.captor&&!c.shotgunner&&!c.mechanicalBoss&&c.role!=='boss'&&!enemyMidAim(c)&&!c.runT&&(!vcop||c.roadGroup===roadIdx)&&Math.hypot(c.x-slain.x,c.z-slain.z)<7);
    if(nearby.length&&Math.random()<.6)nearby[Math.floor(Math.random()*nearby.length)].reactT=.28+Math.random()*.35;
  }
}

// Plan a civilian escape: VCOP racers follow the real rooms/doors/stairs to the
// roof-access exit or sidewalk edge; sniper bystanders take a stair path down
// from elevated perches before running out along the ground.
function vcopFleePlan(c, gx, gz, lay) {
  if(lay.train&&c.ped){
    const door=lay.portals[c.arcadeScene];
    return {mode:'door',path:[{x:c.x,y:c.y,z:c.z},{x:c.x,y:c.y,z:door.inside.z},door.inside,door.end]};
  }
  if(lay.ion&&c.shopEscape?.length)return {mode:'door',path:[{x:c.x,y:c.y,z:c.z},...c.shopEscape]};
  const indoor = lay.kind === 'rooms';
  const extra = typeof vcopNavExtras === 'function' ? vcopNavExtras() : [];
  const start = { x: c.x, y: c.y || 0, z: c.z };
  if(lay.portals?.length){
    const zi=vcopFloorAt(lay,c.x,c.z,.12)?.zone;
    const choices=[...lay.portals].sort((a,b)=>(a.scene===zi?-100:0)-(b.scene===zi?-100:0)+Math.hypot(a.inside.x-c.x,a.inside.z-c.z)-Math.hypot(b.inside.x-c.x,b.inside.z-c.z));
    for(const portal of choices){
      const path=planVcopPath(lay,start,portal.end,extra);
      if(path?.length>=2)return {path,mode:'door'};
    }
    return {path:[],mode:'door'};
  }
  let goal, mode;
  if (indoor) {
    const floors = Array.isArray(lay.floors) ? lay.floors : [0, 0, 0];
    const gy = Number.isFinite(floors[2]) ? floors[2] : 0;
    const lastRoom = Array.isArray(lay.rooms) && lay.rooms.length ? lay.rooms[lay.rooms.length - 1] : null;
    if (lay.chain && lastRoom) {
      const g = lastRoom.exitInside || { x: lastRoom.center.x + (lastRoom.dirVec ? lastRoom.dirVec.x : 0) * (lastRoom.halfD - 1.15), z: lastRoom.center.z + (lastRoom.dirVec ? lastRoom.dirVec.z : -1) * (lastRoom.halfD - 1.15) };
      goal = { x: g.x, y: gy, z: g.z };
    } else if (lay.lateralRooms && lastRoom) {
      const ox = lay.roomDx && Number.isFinite(lay.roomDx[2]) ? lay.roomDx[2] : 0;
      goal = { x: ox, y: gy, z: Math.min(lastRoom.z0, lastRoom.z1) + 1.15 };
    } else {
      const gp = vcopLocalToWorld(lay, 0, (lay.zFar != null ? lay.zFar : -33) + 1.15);
      goal = { x: gp.x, y: gy, z: gp.z };
    }
    mode = 'door';
  } else {
    const f0 = vcopFloorAt(lay, c.x, c.z, 0);
    if (lay.chain && Array.isArray(lay.rooms) && lay.rooms.length) {
      const zi = f0 && f0.zone < 3 ? f0.zone : 0;
      const room = lay.rooms[zi] || lay.rooms[0];
      const rvx = -(room.dirVec ? room.dirVec.z : -1), rvz = room.dirVec ? room.dirVec.x : 0;
      const side = ((c.x - gx) * rvx + (c.z - gz) * rvz) >= 0 ? 1 : -1;
      const lg = side > 0 ? room.fleeRight : room.fleeLeft;
      goal = { x: lg.x, y: f0 ? f0.y : 0, z: lg.z };
    } else {
      const side = c.x >= gx ? 1 : -1;
      const edge = (lay.sidewalkEdge || 10.2) - 0.65;
      const zNear = (lay.zNear || 42) - 2.0, zFar = (lay.zFar || -36) + 2.0;
      goal = { x: side * edge, y: f0 ? f0.y : 0, z: clamp(c.z + (c.z >= gz ? 4.5 : -4.5), zFar, zNear) };
    }
    mode = 'edge';
  }
  let path = planVcopPath(lay, start, goal, extra);
  if (!path || path.length < 2) {
    const room = lay.rooms && lay.rooms[(vcopFloorAt(lay,c.x,c.z,0)||{}).zone];
    const options = room ? [room.entryInside,room.exitInside,room.fleeLeft,room.fleeRight].filter(Boolean) : [];
    for (const alternative of options) {
      path = planVcopPath(lay,start,{...alternative,y:room.floorY||0},extra);
      if (path && path.length >= 2) break;
    }
  }
  return { path: path && path.length >= 2 ? path : [], mode };
}
function sniperFleePlan(c, gx, gz) {
  if(c.ped?.street)return pavementEscape(c,gz);
  if(S.wave?.location==='glasshouse'&&c.z<0)return {path:(S.wave.crossway?glasshouse.crossEscape:glasshouse.officePath)(c,true),mode:'door'};
  const locId=S.wave?.location,loc=LOCATIONS[locId]||{},portals=sniperExitPortals(locId,loc.routes||[]);
  const stairs=(c.y||0)>.55?bridgeEscape(locId,c):null;
  if(stairs){c.stairPatrol=null;const last=stairs.at(-1),rest=sniperExitPath(last,portals,gx,gz);return {path:rest.length?stairs.concat(rest.slice(1)):stairs,mode:rest.length?'door':'platform'};}
  if((c.y||0)>.55){
    return {path:[{x:c.x,y:c.y,z:c.z},{x:c.x,y:c.y,z:c.z}],mode:'platform'};
  }
  return {path:sniperExitPath(c,portals,gx,gz),mode:'door'};
}
function civilianEscapePlan(c, gx, gz) {
  const lay = S.wave && S.wave.arcadeLayout;
  const plan = lay ? vcopFleePlan(c, gx, gz, lay) : sniperFleePlan(c, gx, gz);
  const p0 = plan.path[0] || { x: c.x, z: c.z };
  const p1 = plan.path[1] || plan.path[plan.path.length - 1] || p0;
  return Object.assign({}, plan, { dx: p1.x - p0.x, dz: p1.z - p0.z });
}

function stepScheduledFlee(){
  if(S.clock<(S.fleePlanAfter||0))return;
  const c=S.chars.find(c=>c.fleeRequest&&!c.down&&!c.escaped);
  if(!c)return;const a=c.fleeRequest;c.fleeRequest=null;S.fleePlanAfter=S.clock+.09;startCivilianFlee(c,...a,true);
}
function startCivilianFlee(c, gx, gz, minT, now=false) {
  if (c.role !== 'civilian' || c.down || c.escaped || c.escaping) return false;
  if(c.officeGuest){
    const b=c.opening;c.escaping=true;c.escapeSpeed=2.8;
    c.escapeX=c.x-b.nz*1.45;c.escapeZ=c.z+b.nx*1.45;return true;
  }
  if(S.road&&c.arcadeScene!=null&&(c.arcadeScene!==S.road.idx||S.road.moving))return false;
  if(c.shopEscape){
    now=true;c.activity=null;c.loiterGoal=null;
  }
  if(!now&&S.wave?.arcadeLayout&&!c.panicKind){c.fleeRequest??=[gx,gz,minT];return true;}
  if (!c.panicKind) {
    const plan = civilianEscapePlan(c, gx, gz);
    c.stairPatrol=null;
    if (!plan.path || plan.path.length < 2) return false;
    c.walk=null;c.off=0;c.activity=null;c.loiterGoal=null;c.fleeRequest=null;
    c.fleeDelay=.07+Math.random()*.38;
    c.pose = null;
    c.panicKind = 'flee';
    c.fleePath = plan.path;
    c.fleePathI = 1;
    const last = plan.path[plan.path.length - 1] || { x: c.x, z: c.z };
    c.fleeX = last.x; c.fleeZ = last.z;
    c.fleeDirX = plan.dx; c.fleeDirZ = plan.dz;
    c.fleeMode = plan.mode;
    c.fleeSpeed = c.shopEscape?5.6+Math.random():3.6 + Math.random() * 0.9;
  }
  c.panicT = Math.max(c.panicT || 0, minT || 3.4, c.fleePath ? 24 : 0);
  return true;
}

function panicCiviliansAt(x, z, radius, floorY) {
  if(S.wave?.mode==="sniper")return 0;
  if (!S.wave) return 0;
  const rad = radius || 9.5;
  let n = 0;
  for (const c of S.chars) {
    if (c.role !== 'civilian' || c.down || c.escaped || c.escaping) continue;
    if (S.wave.location==='glasshouse' && Number.isFinite(floorY) && Math.abs(c.y-floorY)>1) continue;
    if (Math.hypot(c.x - x, c.z - z) > rad) continue;
    n++;
    startCivilianFlee(c, x, z, 3.0 + Math.random() * 1.5);
  }
  return n;
}

function startCombatPanic() {
  if (!S.wave) return;
  const panicSection = S.road ? S.road.idx : 0;
  if (S.combatPanicSection === panicSection && S.combatPanic) return;
  if(S.road?.moving)return;
  if(S.wave.mode==='sniper')return;
  S.combatPanic = true; S.combatPanicSection = panicSection;
  for (const c of S.chars) {
    if (S.road && c.arcadeScene != null && c.arcadeScene !== panicSection) continue;
    if (c.role !== 'civilian' || c.down || c.escaped || c.escaping) continue;
    if (c.panicKind) continue;
    let gx = CAM_V.x, gz = CAM_V.z, best = Infinity;
    for (const e of S.chars) {
      if (!e.isTarget || e.down || e.escaped || e.captor) continue;
      const d = Math.hypot(e.x - c.x, e.z - c.z);
      if (d < best) { best = d; gx = e.x; gz = e.z; }
    }
    startCivilianFlee(c, gx, gz, 4.4 + Math.random() * 1.6);
  }
}

// Contract targets seek cover only once the player fires. Escape attempts
// happen 30 seconds after that shot, not after mission arrival.
function shelterContract(ch,relocate=false){
  ch.ped=null;ch.meeting=null;ch.galleryTask=null;ch.walk=null;ch.off=0;ch.pose=null;ch.socialPartner=null;ch.activity=null;ch.stairPatrol=null;ch.loiterGoal=null;
  const start={x:ch.x,y:ch.y||0,z:ch.z};
  const allowed=p=>S.wave.location!=='avenue'||start.y>.55||(avenueWalkable(p)&&Math.sign(p.x)===Math.sign(start.x));
  const occupied=p=>(relocate&&Math.hypot(p.x-start.x,p.z-start.z)<1.8)||S.chars.some(c=>c!==ch&&!c.down&&Math.hypot(c.x-p.x,c.z-p.z)<.62&&Math.abs((c.y||0)-p.y)<.7);
  const result=S.wave.watch?(S.wave.crossway?glasshouse.crossShelter:glasshouse.watchShelter)(ch,occupied):S.wave.location==='glasshouse'?{path:glasshouse.officePath(ch)}:shelterRoute(start,CAM_V,S.losBoxes||[],allowed,(a,b)=>sniperNavPath(S.wave.location,a,b),occupied);
  const route=result?.path;
  // High kiosks require a lateral peek even when the actor stands upright.
  if(result?.box&&route?.length){
    const home=route.at(-1),boxes=S.losBoxes||[];
    for(const sign of [-1,1]){
      const p={...home,x:home.x+sign*(result.box.hw+.46)};
      if(!allowed(p)||boxesBlockSegment(boxes,{...home,y:home.y+.5},{...p,y:p.y+.5}))continue;
      if(!boxesBlockSegment(boxes,CAM_V,{...p,y:p.y+1.5})){result.peek=p;break}
    }
  }else if(!S.wave.watch&&S.wave.location==='glasshouse'&&route?.length&&route.at(-1).z===-13.05){
    // Meridian has continuous party walls. Alternate jambs within this suite.
    const center=Math.round(start.x/3.5)*3.5,side=ch.jambSide=-(ch.jambSide||1);
    route.splice(1,route.length-1,{x:center+side*1.34,y:start.y,z:-11.94});
    result.peek={x:center+side*.53};
  }
  ch.contractShelter={peek:result?.peek,home:route?.at(-1),move:route?pathMove(route,1):null,crouch:0,protected:!!route,beat:0};
  if(ch.contractShelter.move){const m=ch.contractShelter.move;m.dur=Math.max(.3,m.len/3.4);}
}
function stepContractShelter(ch,dt){
  const h=ch.contractShelter;if(!h||ch.contractRun)return;
  if(h.move){const m=h.move;m.t+=dt;const dir=stepAlongPath(ch,m,clamp(m.t/m.dur,0,1));if(dir)ch.faceY=Math.atan2(dir.dx,dir.dz);if(m.t>=m.dur){h.move=null;h.crouch=1;}}
  else {h.beat=(h.beat||0)+dt;const peek=h.beat>1.1&&h.beat<2.1;h.crouch=clamp(h.crouch+(peek?-1:1)*dt*4.5,0,1);
    if(h.peek){
      const reach=clamp(Math.min(h.beat-.89,2.54-h.beat)/.46,0,1);
      ch.x=h.home.x+(h.peek.x-h.home.x)*reach;
      ch.faceY=facePlayerY(ch);
    }
    if(h.beat>3.2)shelterContract(ch,true);
  }
}
function startContractFlee(ch) {
  if (!ch || ch.role !== 'contract' || ch.down || ch.escaped || ch.contractRun) return false;
  const plan=civilianEscapePlan(ch,CAM_V.x,CAM_V.z);
  if(plan.mode==='platform'||!plan.path||plan.path.length<2)return despawnContractRunner(ch);
  ch.contractShelter=null;ch.pose=null;
  ch.contractRun = true;
  ch.contractRunT = 0;
  ch.walk = null; ch.off = 0; ch.panicT = 0; ch.panicKind = null;
  const fx = LOOK_V.x - CAM_V.x, fz = LOOK_V.z - CAM_V.z;
  const fl = Math.hypot(fx, fz) || 1;
  const fwdx = fx / fl, fwdz = fz / fl;
  const rx = -fwdz, rz = fwdx;
  const cx = ch.x - CAM_V.x, cz = ch.z - CAM_V.z;
  const side = (cx * rx + cz * rz) >= 0 ? 1 : -1;
  // Sprint toward the nearest side of the frame while breaking deeper into
  // the scene, so the exit reads as fleeing instead of strafing.
  const dx = rx * side + fwdx * 0.35;
  const dz = rz * side + fwdz * 0.35;
  const dl = Math.hypot(dx, dz) || 1;
  ch.contractRx = dx / dl;
  ch.contractRz = dz / dl;
  ch.contractSpeed = 4.0 + Math.random() * 0.7;
  ch.contractPath = plan.path && plan.path.length>=2 ? pathMove(plan.path,1) : null;
  ch.contractFleeMode=plan.mode;
  if(ch.contractPath) ch.contractPath.dur=ch.contractPath.len/ch.contractSpeed;
  return true;
}

function despawnContractRunner(ch) {
  if (!ch || ch.role !== 'contract' || ch.down || ch.escaped) return false;
  ch.contractRun = false;
  ch.contractRx = 0; ch.contractRz = 0;
  ch.walk = null; ch.off = 0; ch.panicT = 0; ch.panicKind = null;
  ch.escaped = true;
  if (ch.rig && ch.rig.root) ch.rig.root.visible = false;
  S.targetsEscaped = (S.targetsEscaped || 0) + 1;
  S.targetsDown = Math.min(S.targetsTotal || 0, (S.targetsDown || 0) + 1);
  addPopup(S.cssW * 0.5, S.cssH * 0.34, 'CONTRACT ESCAPED', 'bad', 1.8);
  renderTargets();
  const cleared = finishWaveIfClear();
  if (!cleared && S.phase === 'playing') {
    S.banner = { text: 'CONTRACT ESCAPED', sub: 'the target slipped the frame - finish the armed targets', t: 0, life: 1.8, kind: 'bad' };
    updateHud();
  }
  return true;
}

function beginWaveGunfire() {
  if (!S.wave || S.wave.mode !== 'sniper') return;
  S.sniperAwake = true;
  S.sniperRetaliateAt=S.clock+3+Math.random()*2;
  if(!S.wave?.riverEvent&&S.chars.some(c=>c.role==='contract'&&!c.down&&!c.escaped)){S.contractLeaveT=CONTRACT_LEAVE_TIME;for(const c of S.chars)if(c.role==='contract'&&!c.down&&!c.escaped)shelterContract(c);}
  for (const ch of S.chars) {
    if (!ch.isTarget || ch.down || ch.escaped || ch.role === 'contract' || ch.role === 'boss') continue;
    const habit=sniperHabit(ch);
    ch.popT=ch.hidden?.15+Math.random()*.35:Math.max(5,habit?habitTime(habit.show):5);
    if (ch.role === 'sniper') {
      // Marksmen begin lining up their single shot at once, and never spray:
      // the only round that leaves the rifle is the one fired at aimT 0.
      ch.aimWait = 0;
      ch.aimT = ch.aimAgain = Math.min(DANGER_LEAD, DANGER_LEAD*(habit?.fuse||1));
    } else {
      // Other gunmen take 1-5s to notice the shooter before aiming; from then
      // on they spray cosmetic suppress fire until the aim clock hits zero.
      ch.aimWait = .15 + Math.random() * .65;
      ch.aimT = ch.aimAgain = DANGER_LEAD;
    }
    ch.inDanger = false;
  }
}

// Every resolved sniper shot raises the chance that one exposed gunman snaps
// into an active aim inside the DANGER window.
function sniperReactionOnShot() {
  const w = S.wave;
  if (!w || w.mode !== 'sniper' || w.bossBattle || S.phase !== 'playing' || S.rail) return;
  S.sniperReactionShots = (S.sniperReactionShots || 0) + 1;
  const chance = Math.min(SNIPER_REACTION_CAP,
    SNIPER_REACTION_BASE + (S.sniperReactionShots - 1) * SNIPER_REACTION_STEP);
  if (Math.random() >= chance) return;
  const pool = S.chars.filter((c) => c.isTarget && !c.down && !c.escaped && !c.hidden
    && c.role !== 'contract' && c.role !== 'boss'
    && Number.isFinite(c.aimT) && c.aimT > DANGER_LEAD + 0.01);
  if (!pool.length) return;
  const ch = pool[Math.floor(Math.random() * pool.length)];
  ch.aimT = DANGER_LEAD * (0.65 + Math.random() * 0.35);
  ch.inDanger = false;
}

// Big HUD title for the first few seconds of a sniper area with a contract.
function startRoundCallout() {
  S.roundCallout = null;
  const w = S.wave;
  if (!w || w.mode !== 'sniper') return;
  if (!(w.targetsInfo || []).some((t) => t.contract)) return;
  S.contractLeaveT = 0;
  S.roundCallout = {
    text: 'CONTRACT KILL',
    kicker: 'SNIPER ROUND \u00b7 CONTRACT TARGET',
    sub: 'identify every assigned target by description',
    t: 0,
    life: 3.4,
  };
}

// Hold the first action until 1–2 seconds of actual combat time have
// elapsed, not 1–2 seconds of the camera's approach.
function hideOpeningDefender(ch) {
  if(!stageOpeningCover(ch))return;
  if(ch.rig) {placeRig(ch); setAnim(ch.rig,'Idle');}
}
function activateRoadGroup(g,opts={}) {
  for (const ch of S.chars) {
    if (!ch.isTarget || ch.down || ch.escaped || ch.roadGroup !== g) continue;
    if (ch.vcopReserve) {ch.sceneReady=false;ch.hidden=true;ch.popUp=false;continue;}
    if(opts.preparing&&ch.bossRetreating)continue;
    ch.sceneReady=true;
    if(ch.rig)ch.rig.root.visible=true;
    if(ch.shotgunner&&!ch.hasCover){ch.hidden=true;ch.popUp=false;ch.openingHold=1+Math.random();ch.openingHidden=true;ch.rushWait=0;ch.aimT=SHOTGUN_COOLDOWN;if(ch.rig)ch.rig.root.visible=false;continue;}
    if(ch.hasCover&&!ch.captor){
      resetVcopAim(ch);
      hideOpeningDefender(ch);
    } else { ch.popUp=true;setCharHidden(ch,false);ch.kick=0; }
  }
}

// Per-section cover sets for a VCOP boss chase: each rail section gets its
// own shuffled set so retreating to the next stop starts a fresh cover fight.
function vcopBossPhaseCoverSet(wave, sceneIdx) {
  const lay = wave && wave.arcadeLayout;
  const all = lay && Array.isArray(lay.enemySpots)
    ? lay.enemySpots.filter((s) => s.scene === sceneIdx)
    : [];
  // Keep boss covers inside the section floor band, on real stage floor (some
  // rear spots can fall past an elevated deck edge or into the stair landing).
  const onFloorSpots = lay ? all.filter((s) => {
    const px = Number.isFinite(s.peekX) ? s.peekX : s.x;
    const pz = Number.isFinite(s.peekZ) ? s.peekZ : s.z;
    const f = vcopFloorAt(lay, px, pz, 0);
    return !!f && !f.transition && f.zone === sceneIdx && Math.abs((s.y || 0) - f.y) <= 0.5;
  }) : all;
  const spots = onFloorSpots.length ? onFloorSpots : all;
  const pool = spots.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.map((s) => ({
    x: s.x, y: s.y || 0, z: s.z,
    peekX: Number.isFinite(s.peekX) ? s.peekX : s.x,
    peekZ: Number.isFinite(s.peekZ) ? s.peekZ : s.z,
    peekSide: s.peekSide || 1, group: s.group, scene: s.scene,
  }));
}

// Clear the room the boss just abandoned: its surviving raiders are left
// behind and counted down so city-progress / wipe-all checks never strand the
// player with unreachable targets in a room the rail camera left.
function retireRoadCrew(roadIdx) {
  let n = 0;
  for (const c of S.chars) {
    if (!c.isTarget || c.down || c.escaped || c.roadGroup !== roadIdx) continue;
    if (c.role === 'boss' && c.bossBattle) continue;
    if (c.role === 'contract' || c.role === 'hostage' || c.car) continue;
    c.down = true; c.dying = false; c.hidden = false; c.popUp = true;
    c.vcopReserve = false; c.vcopEntering = false; c.runT = 0; c.reactT = 0;
    if (c.rig && c.rig.root) c.rig.root.visible = false;
    S.targetsDown = Math.min(S.targetsTotal || 0, (S.targetsDown || 0) + 1);
    n++;
  }
  return n;
}

// A defeated VCOP boss holds the current section at 0 HP until every soldier
// in that room is down, then falls back to the next rail section.
function vcopBossSoldiersLeft(ch) {
  const r = S.road;
  if (!ch || !r || !S.wave || S.wave.mode !== 'vcop') return 0;
  return S.chars.filter((c) => c.isTarget && c !== ch && c.roadGroup === r.idx
    && !c.down && !c.escaped && c.role !== 'boss'
    && c.role !== 'contract' && c.role !== 'hostage' && !c.car).length;
}
function holdVcopBossForRoom(ch, left) {
  ch.bossWaitingClear = true;
  ch.bossMove = null;
  ch.bossRetreating = false;
  ch.aimT = 1e9; ch.aimAgain = 1e9;
  ch.inDanger = false; ch.vcopAimOn = false;
  ch.coverState = 'exposed'; ch.popUp = true; ch.hidden = false; ch.coverK = 0; ch.coverLean=0; ch.peekStyle=null;
  setCharHidden(ch, false);
  if (ch.rig && ch.rig.root) {
    ch.rig.root.visible = true;
    ch.rig.root.position.set(ch.x, ch.y || 0, ch.z);
    ch.rig.root.rotation.set(0, ch.faceY || 0, 0);
    setAnim(ch.rig, 'Idle');
  }
  S.banner = { text: 'BOSS DOWN - CLEAR THE ROOM',
    sub: `${left} soldier${left === 1 ? '' : 's'} left before he falls back`, t: 0, life: 2.2, kind: 'bad' };
  renderTargets();
  updateHud();
}

// A defeated VCOP boss falls back to the next rail section instead of dying.
// The road transition starts only once the current room is cleared; the boss
// runs ahead while the camera follows, and the next phase arms on arrival.
function insertionSteps(t){
  const corner=t.corner,cut=t.halfW+.18;
  return [{...t.exit,y:t.y0},{x:corner.x,z:corner.z+cut,y:t.y1},{...corner,y:t.y1},{...t.entry,y:t.y1}];
}
function coverRetreat(i){
 const L=S.wave.arcadeLayout,t=L.transitions[i],depth=entryDepth(S.baseCam,S.baseLook);
 const path=S.wave.roofLanding&&i===0?insertionSteps(t).reverse():reverseConnector(L,i,1);
 if(!path?.length)return;
 const gate=path.at(-1),dir=path.at(-2),dx=gate.x-dir.x,dz=gate.z-dir.z,len=Math.hypot(dx,dz)||1;
 const posts=L.enemySpots.filter(p=>p.scene===i&&!p.shared&&depth(p)>4&&depth(p)<=depth(gate)+.1)
  .sort((a,b)=>depth(b)-depth(a));
 for(const [j,ch] of S.escorts.filter(c=>c.escortFor===i&&!c.dispatched).entries()){
  const offset=(j?1:-1)*Math.min(.48,(t.halfW||1)*.38);
  const route=path.map(p=>({...p,x:p.x-offset*dz/len,z:p.z+offset*dx/len}));
  let post;
  for(const p of posts){
   if(S.chars.some(c=>c.isTarget&&!c.down&&!c.escaped&&!c.bossRetreating&&c.roadGroup===i&&(!c.vcopReserve||c.vcopReleased)&&Math.hypot(c.coverX-p.x,c.coverZ-p.z)<.9))continue;
   const trail=planVcopPath(L,route.at(-1),p,vcopNavExtras());
   if(!approaches(trail,depth))continue;
   post=p;route.push(...trail.slice(1));break;
  }
  const a=route[0],end=post||route.at(-1),runPath=pathMove(route,1);
  Object.assign(ch,{dispatched:true,roadGroup:i,hasCover:true,sceneReady:false,vcopEntering:true,
   entryKind:'connector',runPath,runT:Math.max(.6,runPath.len/5.6),coverState:'run',coverK:0,hidden:false,popUp:true,
   x:a.x,y:a.y,z:a.z,coverX:end.x,coverY:end.y,coverZ:end.z,peekX:end.peekX??end.x,peekZ:end.peekZ??end.z,
   coverGroup:post?.group,escortLanding:!post,aimT:VCOP_SHOOT_TIME,aimAgain:VCOP_SHOOT_TIME,aimWait:.45+j*.28});
  ch.runDur=ch.runT;fitVcopProtection(ch,4);
  ch.rig.root.position.set(a.x,a.y,a.z);ch.rig.root.visible=true;
  setAnim(ch.rig,'Run');S.chars.push(ch);S.targetsTotal++;
 }
}
function withdrawCommander(ch){
  const L=S.wave.arcadeLayout,t=L.transitions[ch.roadGroup];
  const start={x:ch.x,y:ch.y||0,z:ch.z};
  const exit={...t.exit,y:t.exit.y??t.y0};
  const path=planVcopVaultPath(L,start,exit,vcopNavExtras())||planVcopPath(L,start,exit,[])||[start,exit];
  const route=S.wave.roofLanding&&ch.roadGroup===0?
    [...path.slice(0,-1),...insertionSteps(t)]:[...path,...(t.via||[]),{...t.entry,y:t.entry.y??t.y1}];
  if(Math.hypot(route[0].x-start.x,route[0].z-start.z)>.01)route.unshift(start);
  ch.bossRetreatMove=pathMove(route,1);
  ch.bossRetreatMove.dur=ch.bossRetreatMove.len/6;
  coverRetreat(ch.roadGroup);
  releaseAimSlot(ch);
  Object.assign(ch,{bossRetreating:true,bossMove:null,coverMotion:null,hidden:false,popUp:true,
    coverK:0,coverState:'run',inDanger:false,aimWait:1e6,reactT:0,runT:0});
}
function startVcopBossRetreat(ch) {
  const r = S.road;
  const w = S.wave;
  if (!ch || !r || !w || w.mode !== 'vcop' || !w.bossBattle || r.moving || ch.bossRetreating) return false;
  const next = r.idx + 1;
  if (next >= r.stops.length || next >= (ch.bossPhaseTotal || 1)) return false;
  const nextSet = ch.bossPhaseSets && ch.bossPhaseSets[next];
  if (!nextSet || !nextSet.length) return false;
  // Pick the first cover in the next section that has a walkable route from
  // the boss's current spot so he never runs straight through stage props.
  const lay = w.arcadeLayout;
  const extra = vcopNavExtras();
  let cv = nextSet[0], pts = null, cvIdx = 0;
  if (lay) {
    for (let i = 0; i < nextSet.length; i++) {
      const c = nextSet[i];
      const cx = c.x;
      const cz = c.z;
      const cy = Number.isFinite(c.y) ? c.y : (ch.y || 0);
      const p = planVcopVaultPath(lay, { x: ch.x, y: ch.y || 0, z: ch.z }, { x: cx, y: cy, z: cz }, extra);
      if (p && p.length >= 2) { cv = c; pts = p; cvIdx = i; break; }
    }
  }
  if (!pts) {
    cv = nextSet[0];
    const x = Number.isFinite(cv.peekX) ? cv.peekX : cv.x;
    const z = Number.isFinite(cv.peekZ) ? cv.peekZ : cv.z;
    const y = Number.isFinite(cv.y) ? cv.y : (ch.y || 0);
    pts = [{ x: ch.x, y: ch.y || 0, z: ch.z }, { x, y, z }];
  }
  if(Math.hypot(pts[0].x-ch.x,pts[0].z-ch.z)>.01)pts.unshift({x:ch.x,y:ch.y||0,z:ch.z});
  if(Math.hypot(pts.at(-1).x-cv.x,pts.at(-1).z-cv.z)>.01)pts.push({x:cv.x,y:cv.y||0,z:cv.z});
  if (cvIdx !== 0) {
    const tmp = nextSet[0]; nextSet[0] = nextSet[cvIdx]; nextSet[cvIdx] = tmp;
  }
  ch.bossCovers = nextSet;
  const tx = Number.isFinite(cv.peekX) ? cv.peekX : cv.x;
  const tz = Number.isFinite(cv.peekZ) ? cv.peekZ : cv.z;
  const ty = Number.isFinite(cv.y) ? cv.y : (ch.y || 0);
  coverRetreat(r.idx);
  ch.bossPhaseIndex = next;
  ch.bossRetreating = true;
  ch.bossWaitingClear = false;
  ch.roadGroup = next;
  ch.sceneReady = false;
  r.pendingBossPhase = true;
  ch.bossMove = null;
  let runLen = 0;
  for (let pi = 1; pi < pts.length; pi++) runLen += Math.hypot(pts[pi].x - pts[pi - 1].x, (pts[pi].y || 0) - (pts[pi - 1].y || 0), pts[pi].z - pts[pi - 1].z);
  ch.coverLean=0;ch.peekStyle=null;ch.peekHit=null;
  ch.coverState='run';ch.popUp=true;ch.hidden=false;ch.coverK=0;
  ch.bossRetreatMove = pathMove(pts, Math.max(0.55,runLen / 6.2));
  if(pts.some(p=>p.vault!=null))ch.bossRetreatMove.dur=Math.max(.55,ch.bossRetreatMove.len/Math.max(9.0,ch.bossRunSpeed||BOSS_RUN_SPEED));
  ch.coverX=cv.x;ch.coverY=ty;ch.coverZ=cv.z;ch.coverMotion=null;
  ch.aimT = 1e9;
  ch.aimAgain = 1e9;
  ch.aimWait = 0;
  ch.inDanger = false;
  ch.vcopAimOn = false;
  ch.kick = 1;
  if (ch.rig) {
    ch.rig.root.visible = true;
    ch.rig.root.rotation.x = 0;
    ch.rig.root.rotation.z = 0;
    setAnim(ch.rig, 'Run');
  }
  S.banner = {
    text: 'BOSS FALLING BACK',
    sub: `phase ${next + 1} / ${ch.bossPhaseTotal || r.stops.length} - clear this room to follow him`,
    t: 0, life: 2.2, kind: 'bad',
  };
  updateHud();
  return true;
}

function arriveVcopBossPhase(sceneIdx) {
  const boss = S.chars.find((c) => c.role === 'boss' && c.bossBattle);
  if (!boss) return null;
  const set = boss.bossPhaseSets && boss.bossPhaseSets[sceneIdx];
  if (Array.isArray(set) && set.length) boss.bossCovers = set;
  boss.bossCoverIdx = 0;
  boss.bossPhaseIndex = sceneIdx;
  boss.plate=boss.rival==='guard'?3+sceneIdx:0;
  boss.feintReady=boss.rival==='flank';boss.salvos=0;
  boss.bossRetreating = false;
  boss.bossRetreatMove = null;
  boss.bossMove = null; boss.coverMotion = null;
  boss.down = false; boss.dying = false; boss.escaped = false; boss.armor = 0;
  boss.roadGroup = sceneIdx; boss.sceneReady = true;
  boss.bossWaitingClear = false;
  boss.bossShootTime = VCOP_BOSS_AIM;
  initBossCoverMeta(boss);
  boss.hp = boss.maxHp;
  boss.aimT = VCOP_BOSS_AIM; boss.aimAgain = VCOP_BOSS_AIM;
  boss.inDanger = false; boss.vcopAimOn = false; boss.kick = 0; boss.flinch = 0;
  boss.x = boss.coverX; boss.z = boss.coverZ;
  boss.y = Number.isFinite(boss.coverY) ? boss.coverY : (boss.y || 0);
  boss.faceY = facePlayerY(boss);
  if (boss.rig) {
    boss.rig.root.visible = true;
    boss.rig.root.position.set(boss.x, boss.y, boss.z);
    boss.rig.root.rotation.set(0, boss.faceY, 0);
    boss.rigYaw = boss.faceY;
    boss.rig.root.scale.setScalar(CHAR_SCALE);
    setAnim(boss.rig, 'Idle');
  }
  // He hides behind the next cover until the player arrives and peeks out.
  hideOpeningDefender(boss);
  return boss;
}

// Shared rail-transition starter used by the auto road sweep and a boss retreat.
// Weighted distance keeps ordinary running at 10.2 m/s, even on mixed routes.
function playerRailDistance(a,b,kind=''){
  const d=a.distanceTo(b);
  // Orchard uses mixed walking and escalator legs in one transition.
  
  if(S.wave?.arcadeLayout?.ion)return d;
  const vault=a.vault!=null&&b.vault!=null&&b.vault>a.vault&&b.vault-a.vault<=.11;
  if(vault)return d*1.85;
  const grade=Math.abs(b.y-a.y)/Math.max(.01,d);
  return d*(kind.includes('escalator')?10.2/4.6:1+Math.min(1,grade*2)*.67);
}
function playerRailDuration(length){return Math.max(.22,length/(10.2*.84));}
function beginRoadMove(r, next, opts) {
  if (!r || r.moving || !Number.isFinite(next) || next <= r.idx || next >= r.stops.length) return false;
  if(S.wave?.arcadeLayout?.ascent&&next!==r.idx+1)return false;
  r.moving = true; r.t = 0; r.toIdx = next; r.readyT = 0;
  r.bossRetreat = !!(opts && opts.bossRetreat);
  const waitForLanding=S.wave?.arcadeLayout?.ion&&!stagedMrt(S.wave.arcadeLayout,next)&&!S.wave.arcadeLayout.scenes[next].landingFight;
  if(!waitForLanding)activateRoadGroup(next,{preparing:true});
  r.preparedGroup=waitForLanding?null:next;
  // Drop every aim token while the camera walks; nobody starts aiming until
  // the transition has finished and the next group activates.
  for (const c of S.chars) {
    if (!c.isTarget) continue;
    releaseAimSlot(c);
    c.inDanger = false;
  }
  S.aimHandoff=0;
  const from = r.stops[r.idx], to = r.stops[next];
  const fromL = r.looks[r.idx] || r.looks[0];
  r.fromLook.copy(LOOK_V);
  const actualFrom=CAM_V.clone();
  releasePeekInputs();
  const tr = (r.transitions && next === r.idx + 1 && r.transitions[r.idx]) ? r.transitions[r.idx] : null;
  r.trans = tr || null;
  if (tr) {
    // Walk the connecting geometry: area camera -> connector -> next area
    // camera. Generated connector routes sweep sideways across the room and
    // climb/descend the real stair link, so rail legs are not all straight ahead.
    const eye0 = clamp(from.y - (tr.y0 || 0), 1.2, 2.2);
    const eye1 = clamp(to.y - (tr.y1 || 0), 1.2, 2.2);
    const pts = [actualFrom];
    const layout = S.wave && S.wave.arcadeLayout;
    const nav = layout && planVcopRailPath(layout,
      {x:from.x,y:tr.y0||0,z:from.z},{x:to.x,y:tr.y1||0,z:to.z},layout.bay&&tr.straight?null:tr,vcopNavExtras(),!layout.bay);
    if(S.wave.roofLanding&&r.idx===0&&tr.corner){
      const approach=planVcopRailPath(layout,{x:from.x,y:tr.y0,z:from.z},{x:0,y:tr.y0,z:-4.5},null,vcopNavExtras(),true);
      for(const p of [...(approach||[]).slice(1,-1),{x:0,y:tr.y0,z:-4.5},...insertionSteps(tr)])
        pts.push(new THREE.Vector3(p.x,p.y+eye0,p.z));
    }else if(layout?.ascent&&r.idx===5&&next===6){
      // Cross L2, ride exactly one flight, then face the L3 defenders.
      // Stay in the centre lane instead of routing back over a neighbouring belt.
      for(const p of [{x:19.5,y:25.62,z:152.5},{x:7.5,y:31.62,z:152.5}])pts.push(new THREE.Vector3(p.x,p.y,p.z));
    }else if(tr.streetPath){
      for(const p of tr.route)pts.push(new THREE.Vector3(p.x,p.y,p.z));
    }else if (nav && nav.length >= 2) {
      for (const wp of nav.slice(1,-1)) {const v=new THREE.Vector3(wp.x,wp.y+eye0,wp.z);v.vault=wp.vault;v.plant=wp.plant;pts.push(v);}
    } else if (Array.isArray(tr.route) && tr.route.length) {
      // Route data can include the approach from a previous area. Start at
      // the route point nearest the current camera so the rail never swings
      // backwards through the room first.
      let near = 0, nearD = Infinity;
      tr.route.forEach((wp, i) => { const d = Math.hypot(wp.x - actualFrom.x, wp.z - actualFrom.z); if (d < nearD) { nearD = d; near = i; } });
      for (const wp of tr.route.slice(near)) pts.push(new THREE.Vector3(wp.x, wp.y || 0, wp.z));
    } else {
      pts.push(new THREE.Vector3(tr.x || 0, (tr.y0 || 0) + eye0, tr.z0));
      pts.push(new THREE.Vector3(tr.x || 0, (tr.y1 || 0) + eye1, tr.z1));
    }
    pts.push(new THREE.Vector3(to.x, to.y, to.z));
    // Bank into a bend only when the entire rounded path clears the wall.
    if(!tr.streetPath&&pts.length>2&&!pts.some(p=>p.vault!=null)){
      const curved=roundTransferPath(pts.map(p=>p.toArray()),1.25).map(p=>new THREE.Vector3(...p));
      if(!firstRailObstruction(scene,curved,[S.crowdGroup,S.playerCover]))pts.splice(0,pts.length,...curved);
    }
    r.pathPts = pts;
    const cum = [0];
    for (let pi = 1; pi < pts.length; pi++) cum.push(cum[pi - 1] + playerRailDistance(pts[pi-1],pts[pi],tr.kind));
    r.pathCum = cum;
    r.pathLen = cum[cum.length - 1];
    const toL=r.looks[next]||r.fromLook;
    r.heading=railHeading(pts,cum,r.fromLook.clone().sub(actualFrom),new THREE.Vector3(toL.x-to.x,toL.y-to.y,toL.z-to.z));
    const climb = Math.abs((tr.y1 || 0) - (tr.y0 || 0)) > 0.25;
    r.dur = playerRailDuration(r.pathLen);
    const retreat = S.chars.find(c => c.bossRetreatMove);
    if(retreat)r.dur=Math.max(r.dur,retreat.bossRetreatMove.dur+.1);
  } else {
    r.pathPts = [];
    r.p0.copy(actualFrom);
    r.p2.set(to.x, to.y, to.z);
    const cc = r.ctrl && r.ctrl[r.idx] ? r.ctrl[r.idx] : null;
    if (cc) r.p1.set(cc.x, cc.y, cc.z);
    else r.p1.set((from.x + to.x) * 0.5, Math.max(from.y, to.y) + 0.2, (from.z + to.z) * 0.5);
    const seg = Math.hypot(to.x - from.x, to.z - from.z);
    r.dur = clamp(seg / 11.0, 1.25, 2.15);
    const L=S.wave?.arcadeLayout;
    const nav=L&&planVcopVaultPath(L,{x:from.x,y:from.y-1.62,z:from.z},{x:to.x,y:to.y-1.62,z:to.z},vcopNavExtras());
    const pts=nav?.length>=2?[actualFrom,...nav.slice(1,-1).map(p=>{const v=new THREE.Vector3(p.x,p.y+1.62,p.z);v.vault=p.vault;v.plant=p.plant;return v;}),r.p2.clone()]:Array.from({length:17},(_,i)=>{const t=i/16,u=1-t;return r.p0.clone().multiplyScalar(u*u).addScaledVector(r.p1,2*u*t).addScaledVector(r.p2,t*t);});
    const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+playerRailDistance(pts[i-1],pts[i]));
    r.pathPts=pts;r.pathCum=cum;r.pathLen=cum.at(-1);r.dur=playerRailDuration(r.pathLen);
    const toL=r.looks[next]||r.fromLook;r.heading=railHeading(pts,cum,r.fromLook.clone().sub(actualFrom),new THREE.Vector3(toL.x-to.x,toL.y-to.y,toL.z-to.z));
  }
  const railIgnore=[S.crowdGroup,S.playerCover];
  r.obstructed=!!firstRailObstruction(scene,r.pathPts,railIgnore);
  if(r.obstructed&&S.wave?.arcadeLayout){
    const L=S.wave.arcadeLayout,extras=vcopNavExtras();
    const start={x:actualFrom.x,y:from.y-1.62,z:actualFrom.z},goal={x:to.x,y:to.y-1.62,z:to.z};
    for(const route of [
      planVcopRailPath(L,start,goal,tr,extras,false),
      planVcopPath(L,start,goal,extras),
      planVcopVaultPath(L,start,goal,extras)
    ]){
      if(!route||route.length<2)continue;
      const pts=[actualFrom,...route.slice(1,-1).map(p=>{const v=new THREE.Vector3(p.x,p.y+1.62,p.z);v.vault=p.vault;v.plant=p.plant;return v;}),new THREE.Vector3(to.x,to.y,to.z)];
      if(firstRailObstruction(scene,pts,railIgnore))continue;
      const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+playerRailDistance(pts[i-1],pts[i],tr?.kind));
      r.pathPts=pts;r.pathCum=cum;r.pathLen=cum.at(-1);r.dur=playerRailDuration(r.pathLen);
      const toL=r.looks[next]||r.fromLook;
      r.heading=railHeading(pts,cum,r.fromLook.clone().sub(actualFrom),new THREE.Vector3(toL.x-to.x,toL.y-to.y,toL.z-to.z));
      r.obstructed=false;break;
    }
  }
  // A lateral step changes position without turning the camera into the wall.
  r.streetAim=null;
  if(!tr?.streetPath&&(S.wave?.arcadeLayout?.bay||tr?.straight&&tr.kind==='walk'&&Math.abs(from.y-to.y)<.1)){
    const end=r.looks[next],a=Math.atan2(r.fromLook.z-actualFrom.z,r.fromLook.x-actualFrom.x);
    const d=Math.atan2(end.z-to.z,end.x-to.x)-a;
    r.streetAim={a,d:Math.atan2(Math.sin(d),Math.cos(d))};
  }
  if(S.wave?.arcadeLayout?.crossing&&r.idx<3)r.dur=r.pathLen/6.8;
  else if(tr?.streetPath)r.dur=r.pathLen/6.8;
  else if(S.wave?.arcadeLayout?.ion)r.dur=Math.max(.22,r.pathLen/(13.5*.75));
  
  return true;
}

// Virtua Cop scripted rail: after a section is cleared the camera snaps onto a
// bent bezier rail and sweeps to the next section faster than before.
function stagedMrt(L,i){return L.nsLine||L.mrtOnly||L.ascent&&(i<3||L.scenes[i]?.landingFight)}
function advanceOrchard(r,L,dt){
  const i=r.idx,sc=L.scenes[i];
  if(!sc?.advance||r.advancedAt===i||r.moving||S.phase!=='playing')return;
  if(!r.push){
    const living=S.chars.filter(c=>c.isTarget&&c.roadGroup===i&&!c.down&&!c.escaped);
    if(!living.length||S.rockets?.some(c=>!c.down))return;
    if(stagedMrt(L,i)){
      if(living.some(c=>!c.rearHold&&(!c.vcopReserve||c.vcopReleased)))return;
    }else if(living.some(c=>!c.vcopReserve||c.vcopReleased||c.vcopEntering||c.sceneReady||c.rig?.root.visible))return;
    r.push={time:0,side:(i%2?1:-1)*(L.ascent?-1:1)};
    releasePeekInputs();
    S.aimHandoff=0;
  }
  const p=r.push;
  p.time+=dt*.75;
  const t=Math.min(1,p.time/(L.crossing?1.18:.83)),k=t*t*(3-2*t);
  const a=sc.cam,b=sc.advance.cam;
  // Swing around the existing seats and settle behind the second barrier.
  const east=(L.bay?L.scenes[i].east:L.folded&&i===(L.ascent?5:2)),distance=Math.hypot(b.x-a.x,b.z-a.z);
  const clearance=Math.min(1,k*distance/1.55,(1-k)*distance/.52);
  // A diagonal push should clear the near prop on the way to the next hold.
  const lateral=(b.z-a.z)*(sc.dx??(east?1:0))-(b.x-a.x)*(sc.dz??(east?0:-1));
  const bow=L.bay?(Math.sign(lateral)||p.side)*Math.max(.12,1.32-Math.abs(lateral)*.31):p.side*(2.25-1.35*k);
  const arc=bow*clearance*clearance*(3-2*clearance);
  const cam={x:a.x+(b.x-a.x)*k+(east?0:arc),y:a.y,z:a.z+(b.z-a.z)*k+(east?arc:0)};
  if(L.street){cam.x=a.x+(b.x-a.x)*k-L.scenes[i].dz*arc;cam.z=a.z+(b.z-a.z)*k+L.scenes[i].dx*arc}
  if(L.nsLine){
    const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
    cam.x=a.x*(1-ease(k/.16))+b.x*ease((k-.81)/.19);
  }
  r.stops[i]=cam;
  r.looks[i]={x:sc.look.x+(sc.advance.look.x-sc.look.x)*k,y:sc.look.y+(sc.advance.look.y-sc.look.y)*k,z:sc.look.z+(sc.advance.look.z-sc.look.z)*k};
  if(t>=1){
    r.advancedAt=i;r.push=null;
    S.baseCam={...b};S.baseLook={...sc.advance.look};
    S.playerCover=scene.userData.sharedCounters[i];
    S.peekKind='barricade';S.peekSide=S.playerCover.userData.peekSide;
    S.playerCoverLabel=L.nsLine?'captured cover':L.bay?'captured cover':'captured counter';
    S.nextEntryAt=S.clock;
    queueVcopReserveRelease(i);
  }
}
function stepRoadCamera(dt) {
  const r = S.road;
  if (!r) return null;
  if(S.wave?.arcadeLayout?.scenes[r.idx]?.advance)advanceOrchard(r,S.wave.arcadeLayout,dt);
  if (!r.moving && (r.aimHold || 0) > 0) r.aimHold = Math.max(0, r.aimHold - dt);
  if (!r.moving && S.phase === 'playing' && S.wave) {
    const pendingBomb = !!(S.wave.bomb && !S.bombDone);
    const bombScene = pendingBomb ? (S.wave.bomb.scene || 0) : -1;
    const bombHere = pendingBomb && bombScene === r.idx;
    const aliveHere = S.chars.some((c) => c.isTarget && !c.down && !c.escaped && c.roadGroup === r.idx);
    if (!aliveHere && !S.rockets?.some(r=>!r.down)) {
      if (bombHere) {
        // Never drive past a live charge: hold this section until it is defused.
        r.readyT = 0;
        if (!r.bombHoldShown) {
          r.bombHoldShown = true;
          S.banner = { text: 'CHARGE ACTIVE', sub: 'shoot the glowing red beacon to clear the section', t: 0, life: 1.8, kind: 'bad' };
          updateHud();
        }
      } else {
      r.readyT = (r.readyT || 0) + dt;
      if (r.readyT >= 0.16) {
        let next = r.idx + 1;

        if (next < r.stops.length) beginRoadMove(r, next);
      }
      }
    } else r.readyT = 0;
  }
  let cam, look, roll = 0;
  if (!r.moving) {
    const stop = r.stops[r.idx];
    const lk = r.looks[r.idx] || r.looks[0];
    const t = S.clock;
    cam = _roadCam.set(stop.x + Math.sin(t * 0.7) * 0.045, stop.y + Math.sin(t * 1.6) * 0.022, stop.z);
    look = _roadLook.set(lk.x, lk.y, lk.z);
  } else {
    r.t += dt;
    const k = clamp(r.t / r.dur, 0, 1);
    const e = railProgress(k);
    const u = 1 - e;
    const tr = r.trans;
    if (r.pathPts?.length) {
      const target = e * r.pathLen;
      let seg = 0;
      while (seg < r.pathPts.length - 2 && target > r.pathCum[seg + 1]) seg++;
      const a = r.pathPts[seg], b = r.pathPts[seg + 1];
      const segLen = Math.max(1e-4, r.pathCum[seg + 1] - r.pathCum[seg]);
      const f = clamp((target - r.pathCum[seg]) / segLen, 0, 1);
      cam = _roadCam.copy(a).lerp(b, f);
      const vault=a.vault!=null&&b.vault!=null&&b.vault>a.vault&&b.vault-a.vault<=.11?a.vault+(b.vault-a.vault)*f:null;
      if(vault!=null){
        // Tuck the torso over the planted hand rather than standing on top.
        const tuck=Math.sin(Math.PI*vault)**2;
        cam.y-=.62*tuck;
      }
      const climbing = !!tr && Math.abs((tr.y1 || 0) - (tr.y0 || 0)) > 0.25
        && Math.abs((b.y || 0) - (a.y || 0)) > 0.05;
      if (climbing && tr.kind !== 'escalator' && tr.kind !== 'escalator-up' && tr.kind !== 'escalator-down') {
        // Footfall phase follows distance, independent of navigation segmentation.
        if(!REDUCED)cam.y+=.018*Math.sin(target*TAU/1.48)*Math.sin(k*Math.PI);
      }
      const {yaw:ang,pitch}=movementHeading(r,e);
      const ridePitch=tr?.kind==='escalator'&&!REDUCED?Math.min(0,pitch)*.42:0;
      const vaultPitch=vault!=null&&!REDUCED?pitch*.35-.24*Math.sin(Math.PI*vault):pitch+ridePitch;
      const cp = Math.cos(vaultPitch);
      look = _roadLook.set(
        cam.x + Math.cos(ang) * 12 * cp,
        cam.y + Math.sin(vaultPitch) * 12,
        cam.z + Math.sin(ang) * 12 * cp
      );
      // Glance toward the upper approach, returning to the authored aim on arrival.
      const landing=scene.userData.upperPosts?.[r.toIdx];
      if(landing&&!r.streetAim&&!REDUCED&&e>.64){
        const targetPost=landing.lanes[0];
        const v=new THREE.Vector3(targetPost.x,targetPost.y+1.3,targetPost.z).sub(cam);
        if(v.dot(look.clone().sub(cam))>0){
          const lead=Math.sin(Math.PI*(e-.64)/.36);
          look.lerp(v.setLength(12).add(cam),.32*lead*lead);
        }
      }
      const turn=tr?.streetPath?0:movementHeading(r,Math.min(1,e+.055)).yaw-movementHeading(r,Math.max(0,e-.055)).yaw;
      roll=REDUCED?0:clamp(-turn*.037,-.038,.038)*Math.sin(k*Math.PI);
      if(vault!=null&&!REDUCED){
        const plant=a.plant;
        const side=plant?Math.sign((plant.x-cam.x)*Math.sin(ang)-(plant.z-cam.z)*Math.cos(ang))||1:1;
        roll+=side*.19*Math.sin(Math.PI*vault)**2;
      }
    } else {
      cam = _roadCam.set(
        u * u * r.p0.x + 2 * u * e * r.p1.x + e * e * r.p2.x,
        u * u * r.p0.y + 2 * u * e * r.p1.y + e * e * r.p2.y,
        u * u * r.p0.z + 2 * u * e * r.p1.z + e * e * r.p2.z
      );
      cam.y += Math.sin(k * Math.PI * 3) * 0.045 * (1 - e) + Math.sin(k * Math.PI) * 0.03;
      const toL = r.looks[r.toIdx] || r.fromLook;
      const {yaw,pitch}=movementHeading(r,e),cp=Math.cos(pitch);
      look=_roadLook.set(cam.x+12*Math.cos(yaw)*cp,cam.y+12*Math.sin(pitch),cam.z+12*Math.sin(yaw)*cp);
      roll = Math.sin(k * Math.PI) * 0.032;
    }
    if(r.obstructed&&k<1){
      const at=k<.5?r.pathPts[0]:r.pathPts.at(-1),lk=k<.5?r.fromLook:r.looks[r.toIdx];
      cam.copy(at);look.set(lk.x,lk.y,lk.z);
    }
    if (k >= 1 && !(r.pendingBossPhase&&S.chars.some(c=>c.bossRetreatMove&&!c.down))) {
      r.obstructed=false;
      const wasBossRetreat = !!r.bossRetreat || !!r.pendingBossPhase;
      r.moving = false; r.idx = r.toIdx; r.t = 0; r.readyT = 0;
      r.aimHold = wasBossRetreat ? 0.35 : 0.6;
      bindVcopPlayerCover(r.idx);
      const to = r.stops[r.idx];
      const lk = r.looks[r.idx] || r.looks[0];
      S.baseCam = { x: to.x, y: to.y, z: to.z };
      S.baseLook = { x: lk.x, y: lk.y, z: lk.z };
      cam.set(to.x, to.y, to.z);
      look.set(lk.x, lk.y, lk.z);
      if(r.preparedGroup!==r.idx)activateRoadGroup(r.idx);
      r.preparedGroup=null;
      const w = S.wave;
      const arrivedTr = r.trans;
      const areaName = r.areas && r.areas[r.idx] && r.areas[r.idx].name
        ? ' \u00b7 ' + String(r.areas[r.idx].name).replace(/^the /i, '').toUpperCase().slice(0, 24) : '';
      const bossArrived = wasBossRetreat ? arriveVcopBossPhase(r.idx) : null;
      r.bossRetreat = false;
      r.pendingBossPhase = false;
      if (w) {
        S.banner = bossArrived
          ? { text: `BOSS PHASE ${r.idx + 1} / ${bossArrived.bossPhaseTotal || r.stops.length}`, sub: `${w.modeLabel || 'VIRTUA COP'} \u00b7 he fell back${areaName ? ' to ' + areaName.replace(/^ \u00b7 /, '') : ''} \u00b7 keep on him`, t: 0, life: 1.9, kind: 'bad' }
          : { text: w.arcadeLayout?.ion?orchardStage(w.arcadeLayout,r.idx):`STAGE ${r.idx + 1} / ${r.stops.length}`, sub: `${w.modeLabel || 'VIRTUA COP'} \u00b7 ${arrivedTr ? arrivedTr.label : 'moving up the street'}${areaName}`, t: 0, life: 1.8, kind: 'good' };
      }
      r.trans = null;
      r.pathPts = [];
      updateHud();
    }
  }
  return { cam, look, roll };
}

function setPhase(p) {
  S.phase = p;
  if (p === 'playing') S.mouseAim = null;
  if (p !== 'playing') releasePeekInputs();
  // Keep mouse capture through the short area-clear banner, but hand the
  // cursor back whenever a menu, pause card or route choice needs clicking.
  if (p !== 'playing' && p !== 'resolved') releaseStagePointerLock();
  if (stageEl) stageEl.dataset.phase = p;
  if(p==='playing'&&S.touchMode&&S.watchView&&stageEl&&!document.fullscreenElement)
    stageEl.scrollIntoView({block:'center',behavior:'instant'});
  if (p !== 'paused') S.pausedFrom = null;
  updateOverlay();
}

function updateOverlay() {
  if (!ui.overlay) return;
  const p = S.phase;
  ui.overlay.hidden = (p === 'playing' || p === 'resolved');
  ui.startScreen.hidden = p !== 'intro' && p !== 'loading';
  ui.overScreen.hidden = p !== 'over';
  ui.pauseScreen.hidden = p !== 'paused';
  if (ui.routeScreen) ui.routeScreen.hidden = p !== 'route';

}

function startStage(i, preparedContract = null) {
  const fromWave=S.phase==='route'?S.wave:null;
  const testCode = testScenarioForSeed(S.seedStr);
  const cachedJob = S.routeContracts?.[S.route];
  const c = preparedContract || glasshouse?.contract(S.difficulty) || (testCode ? makeTestContract(S.seedStr, S.route, S.difficulty)
    : (cachedJob && cachedJob.stage === i ? cachedJob.contract : makeStageContract(S.seed, i, S.route, S.difficulty)));
  if (cachedJob && cachedJob.stage !== i) S.routeContracts = null;
  if (!stagePreloaded(c)) stagePreload = null;
  S.contract = c;
  if(practice||c.testMode){S.strikes=0;S.reserves={smg:Infinity,shotgun:Infinity,dmr:Infinity};}
  S.contractIdx = testCode ? 0 : i;
  S.stage = testCode ? 0 : i;
  S.waveIdx = 0;
  S.wind = c.wind;
  S.rail = null;
  if(!fromWave)S.wave = null;
  S.flank=0;S.flankX=0;
  S.waveT = 0;
  S.medkitDone = false;
  S.medkitActive = false;
  const w0 = c.waves[0];
  // Automatic stage opening: the first area is loaded and the camera starts
  // turned away, then walks and turns onto the vantage by itself.
  startRail(0, {
    intro: !fromWave, fromWave, keepClock: false,
    title: testCode ? `TEST \u00b7 ${c.title.toUpperCase()}` : `STAGE ${i + 1} \u00b7 ${c.title.toUpperCase()}`,
    sub: `${w0.locationTitle} \u00b7 ${w0.vantage.name} \u00b7 area 1 of ${c.waves.length}`,
  });
  startMusic();
  sfxBolt();
  if (canvasEl && canvasEl.focus) canvasEl.focus({ preventScroll: true });
}

function beginRun(seedStr, startAt, preparedContract = null) {
  ensureAudio();
  S.weapon='pistol';S.arcadeWeapon='pistol';S.reserves={smg:0,shotgun:0,dmr:0};S.ammoAwarded=new Set();S.fireCooldown=0;S.triggerHeld=null;
  S.seedStr = String(seedStr).toUpperCase();
  S.seed = hashSeed(S.seedStr);
  S.runOrder = runStageOrder(S.seed);
  S.score = 0; S.strikes = 0; S.cleared = 0; S.shots = 0; S.hits = 0; S.heads = 0; S.bestShot = 0;
  S.accBonus = 0; S.accBonusDone = false;
  S.rescues = 0; S.bombs = 0; S.waveRescues = 0; S.waveBombs = 0; S.captorsTotal = 0; S.captorsDown = 0;
  S.bombDone = false; S.bombActive = false; S.waveRescued = false;
  S.streak = 0;
  S.route = 'a';
  S.routeMult = 1;
  S.zoom = ZOOM_DEFAULT;
  S.flash = 0; S.mark = 0;
  S.recoil.x = 0; S.recoil.y = 0; S.recoil.vx = 0; S.recoil.vy = 0;
  S.recoilHeat = 0;
  cancelSharedStage();
  S.rail = null;
  S.routeContracts = null;
  streamJob=null;
  galleryHold=0;
  releasePreparedOutside(preparedContract);
  S.timeBonus = 0;
  clearEnemyTracers();
  S.shells = [];
  S.camRoll = 0;
  S.medkitGroup = null;
  S.popups = [];
  S.transition = 0; S.transitionAction = null;
  S.resolveGate = false; S.resolveWait = 0;
  cancelRailPrep();
  for (const el of ui.seedShows) el.textContent = S.seedStr;
  try { const url=new URL(location.href);url.searchParams.set('seed',S.seedStr);history.replaceState(null,'',url); } catch (e) { /* ignore */ }
  S.branch=null;
  restore(S,readSave());
  if(testing&&S.operation&&!S.historyLegs.length){
    const start=new URLSearchParams(location.search).get('start');
    if(S.operation!=='ion'){S.historyLegs=['ion'];S.cleared=1;}
    if(['drive','street'].includes(start))S.liftExit='intercept';
    if(['roof','convoy'].includes(start))S.liftExit='overwatch';
  }
  startStage(clamp(startAt || 0, 0, STAGE_COUNT - 1), preparedContract);
}

function comboMult() {
  return Math.min(2, 1 + Math.max(0, S.streak - 1) * 0.25);
}

function openRouteChoice() {
  const cur = S.contract;
  const order = S.runOrder && S.runOrder.length ? S.runOrder : runStageOrder(S.seed);
  S.runOrder = order;
  const nextDef = STAGES[order[S.pendingStage]];
  ui.routeEyebrow.textContent = `stage ${S.contractIdx + 1} clear · ${S.score} pts`;
  ui.routeTitle.textContent = `next: stage ${S.pendingStage + 1} · ${nextDef.title}`;
  if (ui.routeStory) ui.routeStory.textContent = `${cur.storyOut} ${nextDef.storyIn}`;
  if (ui.routeLine) ui.routeLine.textContent = 'Choose how to enter the next district. The remaining encounters and boss finale follow automatically.';
  S.routeOptions=routeChoices(S.seed,S.pendingStage,S.wave?.mode);
  for(const button of document.querySelectorAll('[data-entry-route]')){
    button.hidden=!S.routeOptions.includes(button.dataset.entryRoute);
    button.style.order=String(S.routeOptions.indexOf(button.dataset.entryRoute));
  }
  updateHud();
  setPhase('route');
  queueRoutePreloads();
  updateRouteLoadingStatus();
}
// While the player picks a route the current 3D area stays on screen; the
// likely first environments for each offered route prepare in the background.
function queueRoutePreloads() {
  if (testScenarioForSeed(S.seedStr)
      || !Number.isInteger(S.pendingStage)
      || S.pendingStage < 0 || S.pendingStage >= STAGE_COUNT) return;
  // Build only the route the player actually chooses. Preparing every
  // alternative at once competes with the active renderer and causes frame
  // spikes; the selected route streams behind the route screen instead.
  S.routePending = null;
  S.routeContracts = {};
}
function updateRouteLoadingStatus() {
  if(S.branch||S.wave?.ionExit)return;
  if (S.phase !== 'route' || !ui.routeLine) return;
  const options = S.routeOptions || [];
  if (!options.length) return;
  const jobs = S.routeContracts || {};
  const ready = options.filter(route => jobs[route]?.done).length;
  const progress = options.reduce((sum, route) => {
    const job = jobs[route];
    return sum + (job?.done ? 1 : clamp(job?.progress || 0, 0, 1));
  }, 0) / options.length;
  if (S.routePending) {
    const route = S.routePending;
    const button = [...document.querySelectorAll('[data-entry-route]')]
      .find(el => el.dataset.entryRoute === route);
    const label = button?.querySelector('span')?.textContent.trim() || route;
    const job = jobs[route];
    const pct = Math.round((job?.done ? 1 : job?.progress || 0) * 100);
    ui.routeLine.textContent = `Preparing ${label} · ${pct}% · this choice starts automatically when ready.`;
  } else {
    ui.routeLine.textContent = ready
      ? `${ready}/${options.length} entrances ready. Choose where to go.`
      : 'Choose an entrance. Only that route will be prepared.';
  }
}
function pumpRouteStream(frameStarted){
  if(S.branch||S.wave?.ionExit)return;
  const stage=S.pendingStage, options=S.routeOptions||[];
  if (!Number.isInteger(stage) || stage < 0 || stage >= STAGE_COUNT || !options.length) return;
  S.routeContracts ??= {};
  // Round-robin every pending route inside one frame budget instead of
  // finishing them one at a time, so the route the player picks is likely
  // already built while the menu is still on screen.
  // Do no speculative work while the player is deciding. Once a route is
  // selected, stream that one destination only.
  const pending = S.routePending ? [S.routePending] : [];
  if (!pending.length) { updateRouteLoadingStatus(); return; }
  const end=Math.min(frameStarted+14,performance.now()+2);
  for (const route of pending) {
    // chooseRoute() can start the new stage and clear routeContracts from
    // inside this loop. Stop before touching the cleared queue on the next route.
    const jobs = S.routeContracts;
    if (!jobs) break;
    let job=jobs[route];
    try {
      if(!job || job.stage!==stage){
        const contract=makeStageContract(S.seed,stage,route,S.difficulty);
        job=jobs[route]={stage,contract,done:false,progress:0};
        job.work=streamStage(contract,job);
      } else if(!job.done) {
        do {if(job.work.next().done){job.done=true;job.progress=1;break;}}while(performance.now()<end);
      }
    }catch(e){console.warn('Route preload skipped',e);if(job){job.done=true;job.progress=1;job.failed=true;}else return;}
    if(S.routePending===route&&job.done) {
      chooseRoute(route);
      break;
    }
  }
  updateRouteLoadingStatus();
}
function chooseRoute(route) {
  if (S.phase !== 'route') return;
  ensureAudio();
  if(!S.routeOptions?.includes(route))return;
  const option=S.branch?.options.find(o=>o[0]===route);
  if(option?.[3]){
    const save=checkpoint(S,option[3]);
    const url=destination(save);
    if(!url){ui.routeLine.textContent='Invalid campaign history. Resume from the mission selector.';return;}
    try{localStorage.setItem(saveKey,JSON.stringify(save))}catch{
      ui.routeLine.textContent='Storage unavailable. Allow site storage to save and continue.';return;
    }
    S.routeOptions=[];
    ui.routeLine.textContent='Checkpoint saved · Travelling to '+option[1];
    location.assign(new URL(url,document.baseURI));return;
  }
  S.branch=null;
  if(S.wave?.ionExit){
    S.liftExit=route;
    const index=S.waveIdx+1;
    if(route==='intercept'){
      cancelRailPrep();streamJob=null;
      glasshouse.chooseGarage(S.contract,index,S.wave.difficulty||S.difficulty);
      stagePreload=null;releasePreparedOutside(S.contract,[]);
    }
    S.routeOptions=[];
    startRail(index,{});updateHud();return;
  }
  const job=S.routeContracts?.[route];
  if(!job?.done&&!testScenarioForSeed(S.seedStr)){
    S.routePending=route;
    updateRouteLoadingStatus();
    return;
  }
  S.routePending=null;
  const contract = job?.contract || null;
  if (contract) releasePreparedOutside(contract);
  else releasePreparedOutside(null);
  if (job?.done && contract) { prepareStageLayout(contract, job); stagePreload = job; }
  else if (stagePreload?.contract !== contract) stagePreload = null;
  S.route = route;
  S.routeMult = 1;
  startStage(S.pendingStage, job?.done ? contract : null);
  S.routeContracts=null;
  requestStagePointerLock();
}

function resetWave(title, sub) {
  S.rescues = Math.max(0, S.rescues - S.waveRescues);
  S.bombs = Math.max(0, S.bombs - S.waveBombs);
  S.waveRescues = 0;
  S.waveBombs = 0;
  S.roundCallout = null;
  S.banner = { text: title, sub, t: 0, life: 1.7, kind: 'bad' };
  S.transition = 1.6;
  S.transitionAction = 'retry';
  S.resolveGate = false;
  cancelRailPrep();
  setPhase('resolved');
  updateHud();
}

function advanceAfterResolve() {
  const act = S.transitionAction;
  S.transitionAction = null;
  S.resolveGate = false;
  S.resolveWait = 0;
  if (act === 'retry') {
    if (S.strikes >= MAX_HP) { endRun(); return; }
    loadWave(S.contract.waves[S.waveIdx], { keepClock: true });
    setPhase('playing');
    startRoundCallout();
    sfxBolt();
    return;
  }
  const branch=decision(act==='wave'&&S.wave.ionExit?'lift':act==='stage'?S.operation:null);
  if(branch){
    S.branch=branch;
    ui.routeEyebrow.textContent=branch.place+' · '+S.score+' pts';
    ui.routeTitle.textContent=branch.title;
    ui.routeStory.textContent=branch.story;
    ui.routeLine.textContent=S.wave.ionExit?'Select a destination':S.operation==='ion'?'Your choice saves a checkpoint':S.civilianHit?'Civilian hit · no time bonus':'Civilians protected · +15s on next assignment';
    S.routeOptions=branch.options.map(o=>o[0]);
    for(const b of document.querySelectorAll('[data-entry-route]')){
      const i=S.routeOptions.indexOf(b.dataset.entryRoute);
      b.hidden=i<0;b.style.order=i;
      if(i<0)continue;
      const [,title,description]=branch.options[i];
      b.querySelector('span').textContent=title;
      b.querySelector('small').textContent=description;
    }
    setPhase('route');return;
  }
  if (act === 'wave') {
    queueNextEnvironment();
    if(streamJob && !streamJob.done){S.transitionAction='wave';S.resolveGate=true;S.resolveWait=0.8;return;}
    const nextIdx = S.waveIdx + 1;
    if (nextIdx >= S.contract.waves.length) { endRun(); return; }
    const rp = S.railPrep;
    S.railPrep = null;
    if (rp && rp.contract === S.contract && rp.nextIdx === nextIdx && rp.done && rp.desc) {
      commitRailDescriptor(rp.desc);
      return;
    }
    // Never rebuild the entire rail synchronously in the click handler. A
    // failed/unsupported prebuild takes a short fade into the already-streamed
    // destination instead of freezing the main thread.
    if(S.contract.waves[nextIdx]?.arcadeLayout?.chinatown||S.contract.waves[nextIdx]?.cinematic||S.contract.waves[nextIdx]?.sgPickup||S.contract.waves[nextIdx]?.skyLift)startRail(nextIdx,{});
    else commitSafeRailFallback(nextIdx);
    return;
  }
  if (act === 'stage') {
    if (glasshouse || S.contract?.testMode) { endRun(); return; }
    const next = S.contractIdx + 1;
    if (next >= STAGE_COUNT) { endRun(); return; }
    S.pendingStage = next;
    openRouteChoice();
  }
}

// Click on the end-of-level stats card: advance into the next rail only once
// the next area has finished streaming; otherwise keep holding with a hint.
function advanceResolvedOnInput() {
  if (S.phase !== 'resolved' || !S.resolveGate || S.rail) return;
  if (S.transitionAction === 'wave') {
    // The death animation owns the screen until the bodies settle; a click
    // during the fall would start loading mid-animation and lag it.
    if (S.chars.some(c=>c.dying)) { S.resolveWait = 0.9; return; }
    if (streamJob && !streamJob.done) { S.resolveWait = 0.9; return; }
    // The click must be instant: hold until the rail itself is prebuilt.
    const rp = S.railPrep;
    if (rp && !rp.done) { S.resolveWait = 0.9; return; }
    advanceAfterResolve();
    return;
  }
  if (S.transitionAction === 'stage') {
    // Stage clears hand over to the route choice immediately: the menu is its
    // own gate (chooseRoute waits for the picked route), and holding the click
    // until all offered routes had fully streamed made the end-of-level pause
    // far longer than it ever was before the stats card existed.
    advanceAfterResolve();
    return;
  }
  advanceAfterResolve();
}

// The whole rail (departure geometry, clearance, shared host or legacy walk)
// builds as a steppable generator so it can be prepared during the
// end-of-level stats card instead of stalling one frame at the click.
function* buildRailSteps(nextIdx, opts) {
  opts = opts || {};
  const nextWave = S.contract.waves[nextIdx];
  if (!nextWave) return null;
  const toCam = new THREE.Vector3(nextWave.vantage.cam.x, nextWave.vantage.cam.y, nextWave.vantage.cam.z);
  const toLook = new THREE.Vector3(nextWave.vantage.look.x, nextWave.vantage.look.y, nextWave.vantage.look.z);
  if(nextWave.arcadeLayout?.chinatown&&!opts.intro)return {cinematic:'pagoda',nextIdx,toCam,toLook};
  if(nextWave.cinematic&&!opts.intro)return {cinematic:nextWave.cinematic,nextIdx,toCam,toLook};
  if(nextWave.sgPickup&&!opts.intro)return {sgPickup:true,crossPickup:nextWave.crossPickup,nextIdx,toCam,toLook};
  if(nextWave.garageExit&&!opts.intro)return {garageExit:true,nextIdx,toCam,toLook};
  if(nextWave.skyLift&&!opts.intro)return {skyLift:true,nextIdx,toCam,toLook};
  if (opts.intro || nextWave.location==='glasshouse') return {intro:true, nextIdx, toCam, toLook, opts};
  const fromWave=opts.fromWave||S.wave,oldCam=CAM_V.clone(),oldLook=LOOK_V.clone();
  const linkedRoof=!!(fromWave?.airborne&&nextWave.roofLanding&&fromWave.linkedRoof&&fromWave.linkedRoof===nextWave.linkedRoof);
  if(!(fromWave&&scene&&!linkedRoof)) return {nextIdx,opts,fromWave,oldCam,oldLook,toCam,toLook};
  const set=buildDeparture(scene,fromWave,nextWave,oldCam,oldLook,vcopNavExtras());
  yield;
  if(set?.routeBlocked||!Array.isArray(set?.points)||set.points.length<2)return {intro:true,nextIdx,toCam,toLook,opts,routeBlocked:true};
  if (!set.continuous && !set.carStop && set.root?.userData?.gate) trimDepartureAtGate(set);
  const railLength=set.points.reduce((sum,p,i)=>sum+(i?new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...set.points[i-1])):0),0);
  if(railLength<.25){set.root?.removeFromParent();return {intro:true,nextIdx,toCam,toLook,opts,routeBlocked:true};}
  if(set.carStop)set.parkLook=arrivalPose(set,.48).look;
  if(!fromWave.airborne&&!set.parkedHeli&&!set.carStop&&!set.continuous){
    // Exit doors slide open as the camera approaches, so they are not walls.
    const doors=(set.root.userData.exitLeaves||[]).map(d=>d.leaf);
    const block=firstRailObstruction(scene,set.points,[S.crowdGroup,S.playerCover,...doors]);
    if(block){const safe=stopShortOf(set.points,block);set.points=safe;if(safe.length<2){set.root?.removeFromParent();return {intro:true,nextIdx,toCam,toLook,opts,routeBlocked:true};}set.target=safe.at(-1);set.dur=Math.max(set.carStop?3.6:.8,railTravelDuration(safe.reduce((n,p,i)=>i?n+new THREE.Vector3(...p).distanceTo(new THREE.Vector3(...safe[i-1])):n,0),set.kind));}
  }
  yield;
  let desc = null;
  try { desc = buildSharedTransition(nextIdx,opts,fromWave,nextWave,oldCam,oldLook,set,linkedRoof); }
  catch (e) { console.warn('Rail prep: shared transition failed; legacy walk will be used', e); desc = null; }
  if (desc?.stage) {
    yield;
    if (rendererW) desc.warmed = warmSharedStage(rendererW, desc.stage, wideCam?.aspect || 16 / 9, wideCam?.fov || 60);
    desc.stage.suspend?.();
  }
  if(set.carStop)arrivalPose(set,0);
  return {nextIdx,opts,fromWave,nextWave,oldCam,oldLook,toCam,toLook,set,desc};
}
// Apply a prepared rail descriptor. The heavy geometry already exists, so the
// commit frame swaps state only — no stall at the click.
function commitRailDescriptor(d) {
  if(d.cinematic){
    releasePeekInputs();clearEnemyTracers();
    S.rail={...d,t:0,dur:d.cinematic==='pagoda'?4.6:3.6,mode:'cut',start:CAM_V.clone(),dir:LOOK_V.clone().sub(CAM_V).normalize(),fade:0};
    S.transition=0;setPhase('playing');sfxRail();return;
  }
  if(d.sgPickup){
    releasePeekInputs();clearEnemyTracers();
    const heli=buildInsertionHelicopter();scene.add(heli);
    S.rail={...d,t:0,dur:8,mode:'pickup',heli,start:CAM_V.clone(),dir:LOOK_V.clone().sub(CAM_V).normalize(),fade:0,title:d.crossPickup?'ORCHARD CROSSWALK':'ION SKY',sub:'Roof pickup'};
    S.transition=0;setPhase('playing');sfxRail();return;
  }
  if(d.garageExit){
    releasePeekInputs();clearEnemyTracers();
    const car=createUrbanVehicle({color:0x304d61,variant:1,player:true,openSide:1});
    const driver=createPersonRig(CAST[1],1.72,{armed:false});
    if(driver)seatDriver(car,driver);
    const deck=glasshouse.parkingDeck(scene,car,fleetVehicle);
    S.rail={...d,deck,t:0,dur:11,mode:'garage',fade:0,start:CAM_V.clone(),doors:scene.userData.skyDoors,title:'B3 · CAR PARK',sub:'Meet your driver'};
    S.transition=0;setPhase('playing');sfxRail();
    streamJob={contract:S.contract,index:d.nextIdx,done:false,progress:0};
    streamJob.work=streamWave(S.contract,d.nextIdx,streamJob);
    return;
  }
  if(d.skyLift){
    releasePeekInputs();clearEnemyTracers();
    S.rail={...d,t:0,dur:6.6,mode:'skyLift',fade:0,start:CAM_V.clone(),doors:scene.userData.skyDoors,title:'ION SKY',sub:'Express lift · Rooftop'};
    S.transition=0;setPhase('playing');sfxRail();return;
  }
  if (d.intro) {
    S.waveIdx=d.nextIdx;
    loadWave(S.contract.waves[d.nextIdx],{keepClock:d.opts.keepClock!==false});
    S.rail={mode:'intro',t:0,dur:.85,nextIdx:d.nextIdx,toCam:d.toCam,toLook:d.toLook,swapped:true,fade:0};
    startApproach(S.rail);
    S.transition=0;setPhase('playing');updateHud();
    return;
  }
  if (d.set) {
    if(S.arrivalRoot)releaseArrivalRoot(S.arrivalRoot);
    S.arrivalRoot=d.set.root;releasePeekInputs();clearEnemyTracers();
    setArcadeView(true);
    if(d.desc&&d.set.carStop){
      S.rail={...d,mode:'departure',t:0,dur:d.set.dur,fade:0,title:d.set.title,sub:d.set.sub,braking:true};
      S.sharedStage=d.desc.stage;
      S.transition=0;setPhase('playing');updateHud();return;
    }
    if (d.desc) { commitSharedTransition(d.desc, d.nextIdx, d.opts, d.fromWave, d.nextWave, d.oldCam, d.oldLook, d.set, false); return; }
    S.rail={mode:'departure',set:d.set,t:0,dur:d.set.dur,nextIdx:d.nextIdx,toCam:d.toCam,toLook:d.toLook,opts:d.opts,fromWave:d.fromWave,oldCam:d.oldCam,oldLook:d.oldLook,fade:0,title:d.set.title,sub:d.set.sub,arrivalSet:d.set.arrivalSet||null};
    const startPose=arrivalPose(d.set,0);
    CAM_V.copy(startPose.cam);LOOK_V.copy(startPose.look);S.camRoll=0;
    if(wideCam){wideCam.up.set(0,1,0);wideCam.position.copy(CAM_V);wideCam.lookAt(LOOK_V);wideCam.updateMatrixWorld(true);}
    S.transition=0;S.banner=null;S.roundCallout=null;
    setPhase('playing');sfxRail();updateHud();return;
  }
  beginArrival(d.nextIdx,d.opts,d.fromWave,d.oldCam,d.oldLook,d.toCam,d.toLook);
}
function startRail(nextIdx, opts) {
  let d = null;
  try {
    const it = buildRailSteps(nextIdx, opts);
    for (;;) { const r = it.next(); if (r.done) { d = r.value; break; } }
  } catch (e) { console.warn('Rail build failed', e); }
  if (d) commitRailDescriptor(d);
}
function commitSafeRailFallback(nextIdx, opts = {}) {
  const nextWave = S.contract?.waves?.[nextIdx];
  if (!nextWave) { endRun(); return; }
  if (S.sharedStage) cancelSharedStage();
  clearEnemyTracers();
  clearAreaProps();
  S.waveIdx = nextIdx;
  loadWave(nextWave, {keepClock: opts.keepClock !== false});
  const toCam = new THREE.Vector3(nextWave.vantage.cam.x, nextWave.vantage.cam.y, nextWave.vantage.cam.z);
  const toLook = new THREE.Vector3(nextWave.vantage.look.x, nextWave.vantage.look.y, nextWave.vantage.look.z);
  S.rail = {mode:'intro', t:0, dur:.85, nextIdx, toCam, toLook, swapped:true, fade:0};
  S.transition = 0; S.banner = null; S.roundCallout = null;
  setPhase('playing'); sfxRail(); updateHud();
}
// Inert stand-ins for the destination cast while the area is still a preview.
// Built at the destination's own local coordinates; the real wave load takes
// over at the doorway with the same poses, so nobody pops into existence.
function buildDestinationPreview(wave, destScene) {
  if (!wave || wave.airborne || wave.mechanicalEncounter) return null;
  if (wave.mode === 'chase') {
    // The parked car the player walks up to and gets into; the live chase
    // cabin replaces it at the doorway with identical local transforms.
    const g = new THREE.Group();
    g.name = 'destination-preview';
    const forward = !!wave.forwardChase;
    const vehicle = createUrbanVehicle({color: 0x304d61, variant: 1, player: true, openSide: forward ? 1 : -1});
    vehicle.position.set(.54, 0, forward ? .62 : -.62);
    vehicle.rotation.y = forward ? Math.PI : 0;
    g.add(vehicle);
    g.position.set(wave.vantage.cam.x, 0, wave.vantage.cam.z);
    g.rotation.y = Math.PI;
    destScene.add(g);
    return g;
  }
  const group = new THREE.Group();
  group.name = 'destination-preview';
  for (const [actorIndex,ch] of (wave.chars || []).entries()) {
    if (!ch || ch.role === 'car' || ch.roofReserve || ch.chaseReserve || ch.carGunner) continue;
    const armed = ch.role === 'enemy' || ch.role === 'boss' || ch.role === 'subboss' || ch.role === 'sniper';
    if (armed) continue; // defenders are concealed until the real area activates
    let rig = null;
    try {
      rig = preparedRigs.get(wave)?.[actorIndex] || makeWaveRig(ch);
    } catch (e) { rig = null; }
    if (!rig) continue;
    rig.root.position.set(ch.x, ch.y || 0, ch.z);
    rig.root.rotation.y = ch.faceY || 0;
    if (ch.walk && wave.walkGroups?.[ch.walk]) setAnim(rig, 'Walk', { speed: (wave.walkGroups[ch.walk].speed || 0.9) * CHAR_SCALE });
    else if (ch.pose === 'sit') setAnim(rig, 'SitDown', { freeze: true });
    else setAnim(rig, (ch.role === 'civilian' || ch.role === 'contract') ? civilianIdleName(ch) : 'Idle');
    rig.mixer?.update(0.08 + ((ch.phase || 0) % 1.3));
    group.add(rig.root);
  }
  if (!group.children.length) return null;
  destScene.add(group);
  return group;
}
// Render the outgoing and incoming environments together and walk one camera
// rail through a generated connector. Falls back to the legacy transfer (which
// returns null) only when the destination cannot be physically joined.
// Pure: builds geometry and returns a descriptor without touching game state,
// so the transition can be prepared during the end-of-level stats card.
function logTransitionFallback(reason, expected = false) {
  // Every drop to the legacy transfer is logged with replayable context so a
  // bad seed/stage/wave pair can be reproduced without a debugger.
  const line = `Shared transition fallback: ${reason} (seed ${S.seedStr}, stage ${S.contractIdx + 1}, wave ${S.waveIdx + 1})`;
  if (expected) console.info(line); else console.warn(line);
}
function buildSharedTransition(nextIdx, opts, fromWave, nextWave, oldCam, oldLook, set, linkedRoof) {
  const kind = transferKind(fromWave, nextWave);
  const airJoin = kind === 'roof-heli';
  if (linkedRoof || set.continuous || (set.parkedHeli && !airJoin) || set.flightCabin) { logTransitionFallback('unjoinable pair (linked roof / heli / flight)', true); return null; }
  if ((nextWave.airborne && !airJoin) || nextWave.roofLanding) { logTransitionFallback('destination airborne or roof landing', true); return null; }
  if (fromWave.airborne || !scene) { logTransitionFallback('source airborne or no scene', true); return null; }
  if (kind === 'car-continuation') { logTransitionFallback('car continuation', true); return null; }
  let destEntry = null;
  try { destEntry = prepareWaveEntry(S.contract, nextIdx); } catch (e) { console.warn('Destination preparation failed; using legacy transfer', e); logTransitionFallback('destination preparation threw'); return null; }
  if (destEntry?.scene === scene) {
    // Two consecutive waves generated from the same cached layout (adjacent
    // interior rooms): build a second instance so the join is hosted instead
    // of falling back, and point the live cache at it for activation.
    const lay = nextWave.missionLayout || nextWave.arcadeLayout;
    const locId = nextWave.location || S.contract?.location;
    if (lay && locId) {
      try {
        const fresh = buildFreshVcopEntry(locId, lay, nextWave, nextIdx);
        if (fresh?.scene && fresh.scene !== scene) {
          VCOP_SCENES[locId] = fresh;
          destEntry = fresh;
        }
      } catch (e) { console.warn('Fresh destination build failed; using legacy transfer', e); }
    }
  }
  if (!destEntry?.scene || destEntry.scene === scene) { logTransitionFallback('no distinct destination scene'); return null; }
  // Validate the destination approach in destination-local space now, while
  // the scene still has identity transforms; once parented into the host its
  // world boxes live in host coordinates.
  let enterA = null, localPts = null;
  try {
    if(destEntry.scene.userData.mergeRoad){
      destEntry.scene.userData.mergeRoad.position.x=-7.15;
      destEntry.scene.userData.chaseClock=0;
      for(const u of CHASE_SCENES[nextWave.forwardChase?'forward':'rear']?.updaters||[])u(0,0);
    }
    enterA = destinationEntrance(nextWave);
    localPts = enterA ? destinationLocalPath(nextWave, enterA, destEntry.scene) : null;
    if (!enterA) { logTransitionFallback('no destination entrance'); return null; }
    if (localPts && firstRailObstruction(destEntry.scene, localPts, destEntry.scene.userData.vcopPlayerCovers||[])) { logTransitionFallback('destination approach obstructed'); return null; }
  } catch (e) { console.warn('Destination approach unavailable; using legacy transfer', e); logTransitionFallback('destination approach threw'); return null; }
  let stage = null;
  try {
    stage = createAreaTransition({
      fromScene: scene, toScene: destEntry.scene, fromWave, toWave: nextWave, depSet: set,
      kind, enterA, localPts,
    });
  } catch (e) { console.warn('Shared transition unavailable; using legacy transfer', e); stage = null; }
  if (!stage) { logTransitionFallback('host build returned null'); return null; }
  const toCam = new THREE.Vector3(nextWave.vantage.cam.x, nextWave.vantage.cam.y, nextWave.vantage.cam.z);
  const toLook = new THREE.Vector3(nextWave.vantage.look.x, nextWave.vantage.look.y, nextWave.vantage.look.z);
  const preview = buildDestinationPreview(nextWave, destEntry.scene);
  return { stage, preview, toCam, toLook };
}
// Apply a descriptor from buildSharedTransition: swap the host in as the
// rendered scene and start the stream leg. Pure state swaps — the heavy
// geometry already exists, so the commit frame has no stall.
function commitSharedTransition(desc, nextIdx, opts, fromWave, nextWave, oldCam, oldLook, set, linkedRoof) {
  const stage = desc.stage;
  stage.resume?.();
  scene = stage.host;
  if (renderPassW) renderPassW.scene = scene;
  if (renderPassL) renderPassL.scene = scene;
  S.sharedStage = stage;
  S.rail = {
    mode: 'stream', stage, preview: desc.preview, t: 0, dur: stage.dur, nextIdx, toCam: desc.toCam, toLook: desc.toLook, opts, fromWave, oldCam, oldLook,
    fade: 0, title: set.title, sub: set.sub, switched: false,
  };
  S.transition = 0; S.banner = null; S.roundCallout = null;
  try {
    const p0 = stage.sample(0);
    CAM_V.copy(p0.cam); LOOK_V.copy(p0.look); S.camRoll = 0;
    if (wideCam) { wideCam.up.set(0,1,0); wideCam.position.copy(CAM_V); wideCam.lookAt(LOOK_V); wideCam.updateMatrixWorld(true); }
  } catch (e) { /* first update samples the rail anyway */ }
  setPhase('playing'); sfxRail(); updateHud();
}
// The destination doorway is crossed: detach the shared host, make the
// destination scene the active one and load its wave without snapping the
// camera (the arrival leg keeps using the same rail progress).
function activateSharedDestination(r) {
  if (r.switched) return;
  r.switched = true;
  if (r.preview) { r.preview.removeFromParent(); r.preview = null; }
  const stage = r.stage;
  clearEnemyTracers();
  clearAreaProps();
  const destScene = stage.activate();
  S.sharedStage = null;
  scene = destScene;
  if (renderPassW) renderPassW.scene = scene;
  if (renderPassL) renderPassL.scene = scene;
  for (const {leaf, side, axis = 'x'} of r.set?.root?.userData?.exitLeaves || []) leaf.position[axis] = side * 0.58;
  S.waveIdx = r.nextIdx;
  loadWave(S.contract.waves[r.nextIdx], {keepClock: r.opts.keepClock !== false});
  if(scene.userData.mergeRoad)scene.userData.mergeRoad.position.x=-7.15;
  r.finalArcade = S.arcadeView;
  setArcadeView(true);
  r.activated = true;
  r.set = null;
  r.fade = 0;
  S.rail = r; // loadWave clears S.rail; the arrival leg is still running
  S.waveIdx = r.nextIdx;
  S.transition = 0;
}
function cancelSharedStage() {
  const stage = S.sharedStage || (S.rail?.mode === 'stream' ? S.rail.stage : null);
  if (stage) { try { stage.release(); } catch (e) { /* best effort */ } }
  S.sharedStage = null;
  if (S.rail?.mode === 'stream') {
    if (S.rail.preview) S.rail.preview.removeFromParent();
    S.rail = null;
  }
}
// A prebuilt shared stage owns its destination preview until the click commits
// it. Backing out on the clear card must detach both instead of leaving the
// joined host and the preview parked on prepared scenes.
function cancelRailPrep() {
  const rp = S.railPrep;
  S.railPrep = null;
  const outer = rp?.desc;
  if (!outer) return;
  if (outer.set?.root) outer.set.root.removeFromParent();
  const shared = outer.desc ?? (outer.stage ? outer : null);
  if (shared) {
    if (shared.preview) shared.preview.removeFromParent();
    if (shared.stage && !shared.stage.activated) {
      try { shared.stage.release(); } catch (e) { console.warn('Prepared transition cleanup skipped', e); }
    }
    if (outer.desc) outer.desc = null;
  }
}
function beginArrival(nextIdx,opts,fromWave,oldCam,oldLook,toCam,toLook,fastHandoff=false,preparedArrival=null){
  restoreStairwellVolume(S.rail?.set?.root);
  const previousFrame=null; // a hard cut at the doorway; never cross-dissolve two places
  for(const {leaf,side,axis='x'} of S.rail?.set?.root?.userData?.exitLeaves||[])leaf.position[axis]=side*.58;
  if(S.rail?.set?.root)S.rail.set.root.removeFromParent();
  const nextWave=S.contract.waves[nextIdx];
  const chaseContinuation=fromWave?.mode==='chase'&&nextWave.mode==='chase',chaseClock=S.chaseElapsed||0;
  clearEnemyTracers();
  clearAreaProps();
  S.waveIdx=nextIdx;
  loadWave(nextWave,{keepClock:opts.keepClock!==false});
  if(chaseContinuation)S.chaseElapsed=chaseClock;
  const finalArcade=S.arcadeView;
  setArcadeView(true);
  const set=preparedArrival || buildDestinationArrival(scene,fromWave,nextWave,oldCam,oldLook);
  if(!set.continuous&&!set.shared&&!set.heli&&!set.lift&&!nextWave.airborne&&nextWave.mode!=='chase'){
    // Start on the destination side of any obstructed connector. Do not pan
    // through solid architecture; preserve the actual clear approach to cover.
    let guard=0,hit;
    while(guard++<8&&(hit=firstRailObstruction(scene,set.points,[S.crowdGroup,S.playerCover]))){set.points=set.points.slice(hit.segment);if(set.points.length<2){set.points=[set.target,set.target];break;}}
  }
  if(set.boarding){S.boardingTime=0;stepChase(S,0);}
  S.arrivalRoot=set.root;
  if(S.playerCover?.userData.isChaseCabin){
    S.playerCover.visible=true;S.playerCover.position.set(S.baseCam.x,0,S.baseCam.z);S.playerCover.rotation.y=Math.PI;
  }
  S.rail={mode:'arrival',previousFrame,t:0,dur:set.dur,nextIdx,toCam,toLook,swapped:true,fade:0,fastHandoff,set,title:set.title,sub:set.sub,finalArcade};
  S.transition=0;S.banner=null;S.roundCallout=null;
  // Put the camera on the rail's own first frame now: loadWave left it on the
  // destination vantage, which would otherwise flash the landing stance for
  // one frame before the arrival starts above it.
  const startPose=arrivalPose(set,0);
  CAM_V.copy(startPose.cam);LOOK_V.copy(startPose.look);S.camRoll=0;
  if(wideCam){wideCam.up.set(0,1,0);wideCam.position.copy(CAM_V);wideCam.lookAt(LOOK_V);wideCam.updateMatrixWorld(true);}
  setPhase('playing');sfxRail();updateHud();
}

function startApproach(r){
  if(S.wave?.sgFlight!=='TROOF'||!S.wave.airborne)return false;
  S.waveT=0;
  S.rail={mode:'flyIn',nextIdx:r.nextIdx,t:0,dur:5.6,fade:1,title:'INSERTION',sub:'Rooftop approach'};
  return true;
}
function finishRail() {
  const r = S.rail;
  if (!r) return;
  S.rail = null;
  if(r.stage){try{r.stage.release();}catch(e){/* best effort */}S.sharedStage=null;}
  if(r.set?.root?.userData.transientAircraft){r.set.root.removeFromParent();r.set.root.traverse(o=>o.geometry?.dispose());S.arrivalRoot=null;}
  if(r.finalArcade!=null)setArcadeView(r.finalArcade);
  S.camRoll = 0;
  const ni = r.nextIdx;
  S.waveIdx = ni;
  const nextWave = S.contract.waves[ni];
  // Stepping into the parked car: ease the road up to speed instead of
  // snapping from the doorway walk to full chase motion.
  if (nextWave?.mode === 'chase' && r.mode === 'stream') S.chaseLaunch = 2.4;
  queueNextEnvironment();
  // settle the camera exactly on the vantage so the held view starts clean
  if (nextWave && nextWave.vantage) {
    S.baseCam = { x: nextWave.vantage.cam.x, y: nextWave.vantage.cam.y, z: nextWave.vantage.cam.z };
    S.baseLook = { x: nextWave.vantage.look.x, y: nextWave.vantage.look.y, z: nextWave.vantage.look.z };
    CAM_V.set(S.baseCam.x, S.baseCam.y, S.baseCam.z);
    LOOK_V.set(S.baseLook.x, S.baseLook.y, S.baseLook.z);
    if(S.wave?.mode==='chase'&&S.driverLane){CAM_V.x+=S.driverLane;LOOK_V.x+=S.driverLane;}
    if (wideCam) {
      wideCam.up.set(0, 1, 0);
      wideCam.position.copy(CAM_V);
      wideCam.lookAt(LOOK_V);
      wideCam.updateMatrixWorld(true);
    }
  }
  S.banner = {
    text: nextWave.arcadeLayout?.ion?orchardStage(nextWave.arcadeLayout,0):`AREA ${ni + 1} \u00b7 ${(nextWave.scenarioLabel || 'watch').toUpperCase()}`,
    sub: nextWave.arcadeLayout?.ion?nextWave.arcadeLayout.areas[0].name:`${nextWave.modeLabel || 'SNIPER'} \u00b7 ${nextWave.locationTitle || ''} \u00b7 ${nextWave.vantage.name} \u00b7 ${nextWave.objectiveShort || ''}`,
    t: 0, life: 2.6, kind: 'good',
  };
  setPhase('playing');
  startRoundCallout();
  updateHud();
  // a sharpshooter can clear the group during the turn-in - settle at arrival
  finishWaveIfClear();
  sfxBolt();
}

function endRun() {
  if (!S.accBonusDone) {
    const clean = Math.max(0, Math.min(100, S.shots ? (S.hits / S.shots) * 100 : 0));
    S.accBonus = S.shots ? Math.round(clean * 8 * (S.routeMult || 1)) : 0;
    S.score += S.accBonus;
    S.accBonusDone = true;
  }
  if (!practice && !S.contract?.testMode && S.score > S.best) {
    S.best = S.score;
    try { localStorage.setItem('silent-vesper-best', String(S.best)); } catch (e) { /* ignore */ }
  }
  if (ui.bestLine) ui.bestLine.textContent = String(S.best);
  const acc = S.shots ? Math.max(0, Math.min(100, Math.round((S.hits / S.shots) * 100))) : 0;
  const rank = rankForScore(S.score);
  let eyebrow, title;
  if (S.strikes >= MAX_HP) { eyebrow = 'no health left'; title = 'the watch is broken'; }
  else if (glasshouse && S.cleared) { eyebrow='mission complete'; title=glasshouse.clearTitle||'Glasshouse secured'; }
  else if (S.cleared >= STAGE_COUNT) { eyebrow = 'watch complete'; title = 'the avenue is quiet until morning'; }
  else { eyebrow = 'the night got away'; title = 'dawn came early'; }
  if(S.operation&&S.transitionAction!=='retry'&&S.strikes<MAX_HP&&!decision(S.operation)&&S.cleared>S.historyLegs.length){
    const saved=readSave();
    if(saved?.seed===S.seedStr&&saved.dest===S.operation)try{localStorage.removeItem(saveKey)}catch{}
    eyebrow='Operation complete';
  }
  ui.overEyebrow.textContent = eyebrow;
  ui.overTitle.textContent = title;
  if (ui.overStory) {
    const ord = S.runOrder && S.runOrder.length ? S.runOrder : runStageOrder(S.seed);
    const lastDef = STAGES[ord[Math.min(STAGE_COUNT, ord.length) - 1]] || STAGES[STAGES.length - 1];
    ui.overStory.textContent = S.strikes >= MAX_HP
      ? 'The gunmen got the upper hand tonight. The family is still out there, and the avenue is still waiting.'
      : (lastDef.storyOut || '');
  }
  if(glasshouse && ui.overStory)ui.overStory.textContent=S.cleared>(S.historyLegs?.length||0)?(glasshouse.clearStory||'The offices are secure.'):'Return to the watch and try again.';
  const rows = [
    ['rank', `${rank.rank} \u00b7 ${rank.comment}`],
    ['score', String(S.score)],
    ['stages cleared', `${S.cleared} / ${S.operation?3:glasshouse?1:STAGE_COUNT}`],
    ['accuracy', `${acc}%  (${S.hits} / ${S.shots})`],
    ['accuracy bonus', `+${S.accBonus || 0}`],
    ['headshots', String(S.heads)],
    ['hostages rescued', String(S.rescues)],
    ['charges defused', String(S.bombs)],
    ['time bonus', String(S.timeBonus || 0)],
    ['longest shot', S.bestShot ? `${Math.round(S.bestShot)} m` : 'none'],
    ['best watch', String(S.best)],
  ];
  ui.report.textContent = '';
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    ui.report.append(dt, dd);
  }
  S.copyText = `silent vesper - seed ${S.seedStr} - rank ${rank.rank} - score ${S.score} - ${S.cleared}/${S.operation?3:STAGE_COUNT} stages - ${acc}% accuracy - ${S.heads} headshots - ${S.rescues} hostages rescued - ${S.bombs} charges defused - longest ${Math.round(S.bestShot || 0)} m - best ${S.best}`;
  ui.overLine.textContent = `seed ${S.seedStr} \u00b7 ${S.cleared === STAGE_COUNT && S.strikes < MAX_HP ? 'the avenue is quiet until morning' : 'the avenue keeps its secrets'}`;
  if(S.operation)ui.overLine.textContent='Operation Nightfall · '+[S.liftExit==='intercept'?'B3':S.liftExit?'ION Sky':'Newton',...S.historyLegs.slice(1),S.operation].join(' → ');
  ui.copyBtn.textContent = 'copy report';
  setPhase('over');
}

function togglePause(force) {
  if (S.phase === 'playing') {
    S.pausedFrom = 'playing';
    setPhase('paused');
    stopMusic();
  } else if (S.phase === 'paused' && force !== true) {
    setPhase(S.pausedFrom || 'playing');
    startMusic();
    requestStagePointerLock();
    if (canvasEl && canvasEl.focus) canvasEl.focus({ preventScroll: true });
  }
}

function pickedStage() {
  const el = document.getElementById('stage-select');
  const v = el ? parseInt(el.value, 10) : 0;
  return Number.isNaN(v) ? 0 : clamp(v, 0, STAGE_COUNT - 1);
}

// Leave the current run from the Escape pause screen and return to the start
// screen without reloading the page (models and built scenes stay loaded).
function returnToMenu() {
  if (!S.ready) { setPhase('intro'); return; }
  stopMusic();
  releasePeekInputs();
  S.pausedFrom = null;
  cancelSharedStage();
  S.rail = null;
  S.routeContracts = null;
  S.transition = 0;
  S.transitionAction = null;
  S.resolveGate = false; S.resolveWait = 0;
  cancelRailPrep();
  S.mouseAim = null;
  clearAreaProps();
  S.peekVis = 0;
  S.wasPeeking = false;
  if (S.playerCover) S.playerCover.visible = false;
  previewStage(pickedStage());
  setPhase('intro');
  updateHud();
}

function addPopup(x, y, text, kind, life) {
  S.popups.push({ x, y, text, kind, t: 0, life: life || 1.2 });
}

function spawnImpactFx(point, kind) {
  if (!scene) return;
  const ringMat = new THREE.MeshBasicMaterial({
    color: kind === 'good' ? 0xffb15c : 0xff6a8a,
    transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending,
    depthWrite: false, side: THREE.DoubleSide, toneMapped: false,

  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.2, 18), ringMat);
  ring.position.copy(point);
  const onGround = point.y < 0.4;
  if (onGround) {
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
  }
  ring.scale.setScalar(0.5);
  scene.add(ring);
  S.effects.push({ mesh: ring, mat: ringMat, t: 0, life: 0.62, grow: 3.2 });

  const fMat = new THREE.MeshBasicMaterial({
    color: 0xffe6a8, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), fMat);
  flash.position.copy(point);
  scene.add(flash);
  S.effects.push({ mesh: flash, mat: fMat, t: 0, life: 0.3, grow: 1.8 });
}

function addEnemyTracer(from,to,blocked,critical=false) {
  if(!scene)return;
  const d=to.clone().sub(from),length=d.length();
  if(length<0.02)return;
  const mat=new THREE.MeshBasicMaterial({color:critical?0xff243e:0xffbb72,transparent:true,opacity:0.95,
    depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending});
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(critical?.023:.015,critical?.039:.025,1,5),mat);
  mesh.position.copy(from);mesh.scale.y=0.001;mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  scene.add(mesh);
  S.tracers.push({mesh,mat,from:from.clone(),dir:d,length,t:0,life:critical?.24:.19});
}
const sniperLasers=new Map();
function removeSniperLaser(ch,laser){
  laser.mesh.removeFromParent();laser.mesh.geometry.dispose();laser.mesh.material.dispose();
  laser.dot.removeFromParent();laser.dot.geometry.dispose();laser.dot.material.dispose();
  ch.laserAim=null;sniperLasers.delete(ch);
}
function stepSniperLasers(dt){
  if(!scene||!wideCam)return;
  const active=new Set();
  for(const ch of S.chars){
    const isRocket=rocketAim(ch);
    const isSniper=ch.role==='sniper'||ch.sniperChief;
    if(S.phase!=='playing'||S.rail||S.road?.moving||(!isSniper&&!isRocket)||!ch.isTarget||ch.down||ch.escaped||ch.pendingChase||ch.pendingRoof||!isAimingAtPlayer(ch))continue;
    if(isSniper&&!isRocket&&(ch.aimT??0)>DANGER_MARKER_LEAD)continue;
    active.add(ch);
    let l=sniperLasers.get(ch);
    if(!l){
      const color=isRocket?0x30ff79:0xff1735;
      const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:isRocket?.78:.85,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending});
      const mesh=new THREE.Mesh(new THREE.CylinderGeometry(isRocket?.012:.009,isRocket?.024:.018,1,6),mat);
      const dot=new THREE.Mesh(new THREE.SphereGeometry(isRocket?.026:.018,8,6),mat.clone());
      scene.add(mesh,dot);l={mesh,dot,start:Math.max(.15,ch.aimT),side:(ch.tag%2?1:-1),progress:0,rocket:isRocket};sniperLasers.set(ch,l);
    }
    const from=ch.machineLauncher?.hp>0&&ch.machineAttack==='rocket'?ch.machineLauncher.muzzle.getWorldPosition(new THREE.Vector3()):ch.rig?.weaponRig?.muzzleWorld(new THREE.Vector3())||new THREE.Vector3(ch.x,(ch.y||0)+1.5,ch.z);
    let target,progress=0;
    if(l.rocket){
      // Green lock-on beam: straight from the launcher at the player, visible
      // for the whole yellow-mark lock and pulsing harder as launch nears.
      const f=wideCam.getWorldDirection(new THREE.Vector3()).normalize();
      target=wideCam.position.clone().addScaledVector(f,1.4);
      progress=clamp(1-(ch.aimT??0)/l.start,0,1);
      // Only the live green targeting beam owns this timer. No queued
      // tones survive cancellation, pod destruction or the launch itself.
      l.beepWait=(l.beepWait||0)-dt;
      if(l.beepWait<=0&&ch.aimT>0){
        tone(720+540*progress,.085,'sine',.68);
        l.beepWait=.53-.41*progress;
      }
      const pulse=.78+.22*Math.sin((S.clock||0)*16);
      l.mesh.material.opacity=Math.min(1,(.60+progress*.30)*pulse);
      l.dot.material.opacity=Math.min(1,.68+progress*.32);
    }else{
      progress=Math.max(l.progress,clamp(1-ch.aimT/l.start,0,1));l.progress=progress;
      const f=wideCam.getWorldDirection(new THREE.Vector3()).normalize();
      const right=new THREE.Vector3(1,0,0).applyQuaternion(wideCam.quaternion);
      const up=new THREE.Vector3(0,1,0).applyQuaternion(wideCam.quaternion);
      const sweep=(1-progress)**1.25;
      const depth=1.4;
      target=wideCam.position.clone().addScaledVector(f,depth)
        .addScaledVector(right,l.side*sweep*depth*Math.tan(wideCam.fov*Math.PI/360)*wideCam.aspect*.84)
        .addScaledVector(up,sweep*.30);
    }
    ch.laserAim=target;
    const ray=target.clone().sub(from),distance=ray.length();
    const block=(!l.rocket&&distance>.01)?rayCastBoxes(S.losBoxes||[],from,ray.clone().normalize(),distance):null;
    const end=block?from.clone().addScaledVector(ray.normalize(),block.t):target;
    const delta=end.clone().sub(from),len=delta.length();
    l.mesh.position.copy(from).addScaledVector(delta,.5);l.mesh.scale.y=Math.max(.001,len);
    if(len>.001)l.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    l.dot.position.copy(end);
    l.dot.scale.setScalar(l.rocket?(1+.35*Math.sin((S.clock||0)*16+.6)):(.8+progress*.65));
  }
  for(const [ch,l] of sniperLasers)if(!active.has(ch))removeSniperLaser(ch,l);
}
function clearEnemyTracers() {
  for(const [ch,l] of sniperLasers)removeSniperLaser(ch,l);
  for(const tr of S.tracers){if(tr.mesh){tr.mesh.removeFromParent();tr.mesh.geometry.dispose();tr.mat.dispose();}}
  S.tracers=[];
}
function enemyWeaponSpec(ch) {
  const cur = ch && ch.rig && ch.rig.weaponRig && ch.rig.weaponRig.current;
  return (cur && cur.spec) || null;
}
// Muzzle, tracer endpoint and cover state for one hostile round, shared by the
// real shot and the cosmetic support fire during an aim clock.
function enemyShotGeometry(ch) {
  const rp = charHitXZ(ch);
  const muzzle=ch.mountedMuzzle?.clone()||(ch.rig && ch.rig.weaponRig && ch.rig.weaponRig.muzzleWorld(new THREE.Vector3()))
    || new THREE.Vector3(rp.x,(ch.y||0)+ch.height*0.77,rp.z);
  let blocked=!playerPeeking();
  const forward=wideCam.getWorldDirection(new THREE.Vector3()).normalize();
  // Near-camera endpoint is in the player's body/cover space, independent
  // of cursor location. The actual near plane clips the visible trajectory.
  const body=wideCam.position.clone().addScaledVector(forward,0.6);
  body.y-=0.20;
  let endpoint=body;
  if(S.playerCover && (blocked||ch.shotgunner&&S.playerCover.userData.stagedCover)) {
    S.playerCover.updateMatrixWorld(true);
    const ray=body.clone().sub(muzzle), dist=ray.length();
    const rc=new THREE.Raycaster(muzzle,ray.normalize(),0,dist+0.1);
    const hits=rc.intersectObject(S.playerCover,true);
    if(hits.length){endpoint=hits[0].point;blocked=true;}
    else if(blocked)endpoint=body.clone().addScaledVector(forward,1.7);
  }
  return { muzzle, endpoint, blocked };
}
function spawnMuzzleFlash(point,critical=false) {
  if (!scene) return;
  const mat = new THREE.MeshBasicMaterial({ color: critical?0xff3048:0xffd890, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(critical?.11:.07, 6, 5), mat);
  mesh.position.copy(point);
  scene.add(mesh);
  S.effects.push({ mesh, mat, t: 0, life: 0.08, grow: 1.4 });
}
// Supporting fire while an aim clock runs (non-sniper modes): tracer, muzzle
// flash, recoil and the weapon's report, no damage. The round that actually
// hurts still lands from enemyShoot() when the timer reaches zero.
function cycleLimit(ch){
 if(!['vcop','sniper'].includes(S.wave?.mode)||!ch.isTarget||rocketAim(ch))return 0;
 return shotLimit(ch,enemyWeaponKind(enemyWeaponSpec(ch)));
}
function firedRound(ch){
 if(ch.shieldHP>0)return;
 if(!countShot(ch,ch.shieldHP===0?10:cycleLimit(ch)))return;
 if(ch.shotgunner){
   const layout=S.wave.arcadeLayout;
   // Use a reachable physical post. Never crouch on the approach path.
   const posts=layout.enemySpots.filter(p=>p.scene===ch.roadGroup&&Math.abs((p.y||0)-ch.y)<.35&&
     !S.chars.some(o=>o!==ch&&!o.down&&!o.escaped&&o.roadGroup===ch.roadGroup&&Math.hypot(o.coverX-p.x,o.coverZ-p.z)<.8));
   const distance=p=>Math.hypot(p.x-ch.x,p.z-ch.z);
   for(const p of posts.sort((a,b)=>distance(a)-distance(b))){
     if(!planVcopVaultPath(layout,ch,p,vcopNavExtras())?.[1])continue;
     if(!startCoverRun(ch,p.x,p.y,p.z,4.4))continue;
     Object.assign(ch,{rounds:0,returning:true,hasCover:true,rushPath:null,rushClose:false,coverGroup:p.group,peekX:p.peekX??p.x,peekZ:p.peekZ??p.z});
     setCoverMeta(ch);return;
   }
 }else if(ch.hasCover){
   duckIntoCover(ch,.82);
   if(!ch.popUp)ch.rounds=0;
 }
}
function enemySuppressShot(ch) {
  const { muzzle, endpoint, blocked } = enemyShotGeometry(ch);
  panicCiviliansAt(muzzle.x,muzzle.z,9.5);
  addEnemyTracer(muzzle, endpoint, blocked);
  spawnMuzzleFlash(muzzle);
  firedRound(ch);
  ch.kick = Math.max(ch.kick || 0, 0.8);
  sfxEnemyShot(enemyWeaponKind(enemyWeaponSpec(ch)));
}
// Non-sniper enemies keep shooting at the player while aiming: assault rifles
// in 2-3 round bursts, pistols semi-auto single shots. Sniper sections use the
// same cosmetic support fire during the DANGER clock; only the zero-timer
// shot from stepAims() can actually hurt the player.
function stepSuppressFire(dt) {
  const w = S.wave;
  if (!w) return;
  if (S.rail || (S.road && S.road.moving)) return;
  for (const ch of S.chars) {
    if(ch.pendingChase||ch.sniperChief||ch.role==='sniper'||rocketAim(ch)||ch.staggerT>0)continue;
    const mode = enemyFireMode(enemyWeaponSpec(ch));
    if (mode === 'sniper') continue;
    const aiming = ch.isTarget && !ch.down && !ch.escaped && !ch.hidden && ch.role !== 'contract' && !ch.car && isAimingAtPlayer(ch);
    if (!aiming) { ch.fireT = 0; ch.burstLeft = 0; continue; }
    ch.fireT = (ch.fireT || 0) - dt;
    if (ch.fireT > 0) continue;
    if(ch.shotgunner){
      if(ch.aimT>.8){enemySuppressShot(ch);}
      ch.fireT=1.08;
    }else if(ch.tactic==='support'&&mode!=='semi'){
      if(!ch.burstLeft)ch.burstLeft=3;
      enemySuppressShot(ch);
      ch.burstLeft--;ch.fireT=ch.burstLeft ? .12 : .86;
    }else if(ch.mountedGunner||ch.mechanicalBoss||ch.rival==='guard'){enemySuppressShot(ch);ch.fireT=.13+Math.random()*.05;}
    else if (mode === 'semi') {
      enemySuppressShot(ch);
      ch.fireT = 0.30 + Math.random() * 0.18;
    } else {
      if (!(ch.burstLeft > 0)) ch.burstLeft = 2 + (Math.random() < 0.5 ? 1 : 0);
      enemySuppressShot(ch);
      ch.burstLeft -= 1;
      ch.fireT = ch.burstLeft > 0 ? 0.085 + Math.random() * 0.03 : 0.5 + Math.random() * 0.45;
    }
  }
}
let rocketSerial=0;
function clearIncomingRockets(){for(const r of S.rockets||[])r.mesh?.removeFromParent();S.rockets=[];}
function rocketAim(ch){return isRocketActor(ch)||(ch.mechanicalBoss&&ch.machineAttack==='rocket'&&ch.machineLauncher?.hp>0);}
function launchIncomingRocket(ch,final=false){
 const muzzle=ch.machineLauncher?.hp>0&&ch.machineAttack==='rocket'?ch.machineLauncher.muzzle.getWorldPosition(new THREE.Vector3()):enemyShotGeometry(ch).muzzle;
 const target=wideCam.position.clone().addScaledVector(wideCam.getWorldDirection(new THREE.Vector3()),1.2);
 if(!rocketCommander(ch)&&!ch.mechanicalBoss&&!(ch.rocketTrooper&&['sniper','chase'].includes(S.wave?.mode))){
   spawnMuzzleFlash(muzzle,true);addEnemyTracer(muzzle,target,false,true);startCombatPanic();
   rocketImpact(target);return true;
 }
 // Commit the whole salvo at trigger time. Pending shots remain in the
 // wave-clear check and survive a shooter hit, retreat or vehicle loss.
 const shots=final?[{delay:0,lane:0}]:ch.rpgBoss&&ch.hp<=ch.maxHp/2?barragePattern(0):ch.rocketChaseBoss?barragePattern(S.chasePhase):ch.mechanicalBoss&&!ch.machineSlot?barragePattern(ch.battleStage||0):[{delay:0,lane:0}];
 for(const shot of shots){
 const r=Object.assign(makeRocket(muzzle,target,++rocketSerial,3.0),shot,{launcherId:ch.id,pod:ch.machineLauncher?.id});
 const group=new THREE.Group(),body=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.52,5,12),new THREE.MeshStandardMaterial({color:0x85919b,metalness:.5,roughness:.45}));
 const core=new THREE.Mesh(new THREE.SphereGeometry(.16,12,8),new THREE.MeshBasicMaterial({color:0xffa63f,toneMapped:false}));
 const halo=new THREE.Mesh(new THREE.SphereGeometry(.31,12,8),new THREE.MeshBasicMaterial({color:0xff5c20,transparent:true,opacity:.38,depthWrite:false,toneMapped:false}));
 core.position.y=halo.position.y=-.40;group.add(body,core,halo);group.position.copy(muzzle);r.mesh=group;
 group.visible=!r.delay;scene.add(group);(S.rockets||= []).push(r);
 if(!r.delay){spawnMuzzleFlash(muzzle,true);noiseBurst(.8,.19,150,90);}
 }
 startCombatPanic();
 return true;
}
function rocketImpact(point,label='ROCKET IMPACT −1 HP'){spawnBlastFx(point);sfxExplosion();if(!practice&&!S.contract?.testMode)S.strikes=Math.min(MAX_HP,S.strikes+1);S.streak=0;S.hurt=1;addPopup(S.cssW*.5,S.cssH*.35,label,'bad',1.4);updateHud();if(S.strikes>=MAX_HP)endRun();}
function stepIncomingRockets(dt){
 if(!S.rockets?.length)return;
 for(const r of S.rockets){
  if(r.down)continue;
  let flightDt=dt;
  if(r.delay>0){
    r.delay-=dt;if(r.delay>0)continue;
    flightDt=-r.delay;r.delay=0;
    const shooter=S.chars.find(c=>c.id===r.launcherId&&!c.down&&!c.escaped);
    if(shooter)r.mesh.position.copy(shooter.machineMesh?.userData.launchers.find(p=>p.id===r.pod&&p.hp>0)?.muzzle.getWorldPosition(new THREE.Vector3())||enemyShotGeometry(shooter).muzzle);
    r.from={x:r.mesh.position.x,y:r.mesh.position.y,z:r.mesh.position.z};
    r.mesh.visible=true;spawnMuzzleFlash(r.mesh.position,true);noiseBurst(.8,.19,150,90);
  }
  const old=r.mesh.position.clone(),dest=wideCam.position.clone().addScaledVector(wideCam.getWorldDirection(new THREE.Vector3()),1.15);
  if(S.wave.mountedGun){
    const a=.095*flightDt,{x,z}=r.from;
    r.from.x=x*Math.cos(a)+z*Math.sin(a);r.from.z=z*Math.cos(a)-x*Math.sin(a);
  }
  const impact=stepRocket(r,flightDt,dest);r.mesh.position.set(r.x,r.y,r.z);
  const d=r.mesh.position.clone().sub(old);if(d.lengthSq()>.000001)r.mesh.quaternion.setFromUnitVectors(UP_V,d.normalize());
  if(impact){r.down=true;rocketImpact(r.mesh.position.clone());if(S.phase!=='playing')break;}
 }
 S.rockets=S.rockets.filter(r=>{if(!r.down)return true;r.mesh.removeFromParent();r.mesh.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});return false;});
 finishWaveIfClear();
}
function enemyShoot(ch) {
  if (S.phase !== 'playing' || !ch.aimSlot || ch.down || ch.escaped || ch.hidden || ch.openingHidden) return;
  if (ch.hasCover && ch.coverState === 'cover' && !ch.popUp) return;
  if (ch.role === 'boss' && (ch.bossBattle||ch.ionBoss) && (ch.bossRetreating || ch.bossMove || ch.coverState === 'run')) return;
  if (!enemySeesPlayer(ch)||ch.staggerT>0) return false;
  if(rocketAim(ch))return launchIncomingRocket(ch);
  startCombatPanic();
  const rp = charHitXZ(ch);
  panicCiviliansAt(rp.x, rp.z, 9.5,ch.y);
  ch.kick = 1;
  sfxEnemyShot(enemyWeaponKind(enemyWeaponSpec(ch)));
  const { muzzle, endpoint, blocked } = enemyShotGeometry(ch);
  const sc = worldToScreen(muzzle);
  const critical=S.wave?.mode==='vcop'||S.wave?.mode==='chase';
  spawnMuzzleFlash(muzzle,critical);
  addEnemyTracer(muzzle, endpoint, blocked,critical);
  if (blocked) {
    // Rounds into your cover chew the cover. Next aim starts only after the
    // target's random aimWait beat (regular 1-5s, boss 1-2s).
    ch.waitPeek = false;
    if (ch.role === 'boss' && ch.bossBattle) {
      ch.aimT = ch.bossShootTime || BOSS_SHOOT_TIME;
      ch.aimWait = nextAimDelay(ch);
    } else {
      ch.aimT = Math.max(1.0, ch.aimAgain || AIM_AGAIN);
      ch.aimWait = nextAimDelay(ch);
    }
    if(!critical)addPopup(sc.x, sc.y - 14, 'COVER BLOCKED THE SHOT', 'good', 1.25);
    spawnImpactFx(endpoint, 'armor');
    return true;
  }
  if(!practice&&!S.contract?.testMode)S.strikes++;
  S.streak = 0;
  S.hurt = 1;
  addPopup(sc.x, sc.y - 14, critical?'-1 HP':ch.shotgunner?'SHIELD GUARD!  -1 HP':'YOU WERE SHOT  -1 HP', 'bad', 1.7);
  spawnImpactFx(muzzle, 'bad');
  if (S.strikes >= MAX_HP) {
    S.strikes = MAX_HP;
    S.banner = { text: 'YOU WERE SHOT', sub: `${ch.role === 'boss' ? 'the boss' : ch.role === 'subboss' ? 'the sub-boss' : 'a gunman'} fired before you dropped them`, t: 0, life: 1.6, kind: 'bad' };
    updateHud();
    endRun();
    return true;
  }
  S.banner = { text: 'YOU WERE SHOT', sub: 'a target fired first -1 HP - drop the blinking one next time', t: 0, life: 1.5, kind: 'bad' };
  updateHud();
  return true;
}

// A body hit on an armoured target does not kill it: it breaks armour and
// immediately turns its aim clock on the shooter (the boss starts aiming back).
function enrageArmoured(ch) {
  if (!ch || ch.down || ch.role === 'contract') return;
  const lead = (ch.role === 'boss' ? 1.5 : 2.2) * AIM_TIME_MULT;
  const prev = Number.isFinite(ch.aimT) ? ch.aimT : lead;
  ch.aimT = Math.min(prev, lead);
  ch.inDanger = false;
  S.dangerKey = '';
  const sc = worldToScreen(_v.set(ch.x, (ch.y || 0) + ch.height + 0.25, ch.z));
  addPopup(sc.x, sc.y - 26, ch.role === 'boss' ? 'BOSS ENRAGED - TAKING AIM' : 'ARMOUR BROKEN - TAKING AIM', 'bad', 2.0);
  S.banner = {
    text: ch.role === 'boss' ? 'BOSS ENRAGED' : 'ARMOUR BROKEN',
    sub: 'you did not headshot - it is aiming at you now',
    t: 0, life: 2.0, kind: 'bad',
  };
}

function medkitHitDistance(shot) {
  const m = S.wave && S.wave.medkit;
  if (!m || S.medkitDone || m.taken) return null;
  const cam=shot.cam||CAM_V;const ox = cam.x - m.x, oy = cam.y - m.y, oz = cam.z - m.z;
  const mq = ox * shot.dir.x + oy * shot.dir.y + oz * shot.dir.z;
  const cq = ox * ox + oy * oy + oz * oz - m.r * m.r;
  const disc = mq * mq - cq;
  if (disc < 0) return null;
  const t = -mq - Math.sqrt(disc);
  return t > 1 ? t : null;
}

function collectMedkit() {
  const wave = S.wave;
  if (!wave || !wave.medkit || S.medkitDone || wave.medkit.taken) return;
  S.medkitDone = true;
  wave.medkit.taken = true;
  S.medkitActive = false;
  removeMedkit(true);
  const healed = S.strikes > 0;
  const m = wave.medkit;
  let sub;
  let pts = 0;
  if (healed) {
    S.strikes--;
    sub = '+1 HP restored';
  } else {
    // full health: the medkit pays a standard kill's worth of points
    const range = Math.hypot(m.x - CAM_V.x, m.y - CAM_V.y, m.z - CAM_V.z);
    const rangeBonus = Math.round(range / 2);
    const scenarioMult = S.wave && S.wave.scenarioMult ? S.wave.scenarioMult : 1;
    pts = Math.round((120 + rangeBonus) * comboMult() * S.routeMult * scenarioMult);
    S.score += pts;
    sub = `full health \u00b7 kill-value bonus +${pts} pts`;
  }
  const sc = worldToScreen(_v.set(m.x, m.y + 0.35, m.z));
  addPopup(sc.x, sc.y - 18, healed ? 'MEDKIT  +1 HP' : `MEDKIT KILL-VALUE  +${pts}`, 'good', 2.2);
  S.banner = { text: healed ? 'HEALTH RECOVERED' : 'MEDKIT BONUS', sub, t: 0, life: 1.7, kind: 'good' };
  S.mark = 1; S.markKind = 'good';
  sfxRescue();
  updateHud();
  if (S.phase === 'playing') finishWaveIfClear();
}

// ---------- firing (unlimited shots, mode-sized mag + auto reload) ----------
// Hit-test position mirrors the rendered cover slide: while peeking/ducking
// the rig moves between coverX/peekX as coverK animates, so tests use the same
// interpolated point instead of the teleported target position.
function charHitXZ(ch) { return { x: ch.x, z: ch.z }; }
export function captureHitVolumes(p) {
  const rig=p.rig,b=rig?.bones;
  if(!b?.head||!b?.pelvis)return null;
  // Opening hold suppresses AI, not hit detection. Actual cover meshes block shots.
  if(!rig.root.visible||p.pendingChase||p.pendingRoof||p.escaped||p.vcopReserve&&!p.vcopReleased||p.shotgunner&&!p.sceneReady&&!p.vcopEntering||p.carGunner&&p.hidden)return [];
  rig.root.updateMatrixWorld(true);
  const h=p.height||1.8,points=new Map(),volumes=[];
  const at=(n)=>{if(!b[n])return null;if(!points.has(n))points.set(n,b[n].getWorldPosition(new THREE.Vector3()));return points.get(n);};
  const add=(a,z,r,zone='body',part='torso')=>{if(a&&z)volumes.push({a,b:z,r:r*h,zone,part});};
  const seg=(n,m,r)=>add(at(n),at(m),r,'body',n==='pelvis'&&m.startsWith('thigh')?m:n);
  const head=at('head'),q=b.head.getWorldQuaternion(new THREE.Quaternion());
  const up=new THREE.Vector3(0,1,0).applyQuaternion(q);
  add(head.clone().addScaledVector(up,-.025*h),head.clone().addScaledVector(up,.065*h),.071,'head');
  seg('pelvis','spine_02',.105);
  seg('spine_02','neck_01',.105);
  add(at('upperarm_l'),at('upperarm_r'),.075,'body','shoulders');
  seg('neck_01','head',.048);
  for(const side of ['l','r']){
    seg('upperarm_'+side,'lowerarm_'+side,.051);
    seg('lowerarm_'+side,'hand_'+side,.041);
    const hand=at('hand_'+side);
    if(hand)add(hand,hand,.047,'body','hand_'+side);
    seg('pelvis','thigh_'+side,.075);
    seg('thigh_'+side,'calf_'+side,.065);
    seg('calf_'+side,'foot_'+side,.050);
    seg('foot_'+side,'ball_'+side,.044);
  }
  return volumes;
}
function liveHitPose(p) {
  const hp=charHitXZ(p);
  return Object.assign({},p,hp,{hidden:p.hidden||p.roofSheltered,hitVolumes:captureHitVolumes(p)});
}
function aimLineHitsPerson(ch) {
  if (!ch) return false;
  const hp = charHitXZ(ch);
  const s = (hp.x-CAM_V.x)*S.dir.x + ((ch.y||0)+(ch.height||1.8)*.55-CAM_V.y)*S.dir.y + (hp.z-CAM_V.z)*S.dir.z;
  if (s < .5 || s > 800) return false;
  const volumes=captureHitVolumes(ch);
  if(volumes)return !!posedPersonHit(volumes,CAM_V,S.dir);
  const pt = bulletAt(CAM_V, S.dir, S.right, s, S.wind);
  return !!hitTestPerson(Object.assign({}, ch, hp), pt);
}
function updateContractMarkDwell(dt) {
  if(S.rail||S.road?.moving)return;
  for(const ch of S.chars){
    if(ch.officeGuest||ch.pendingRoof||ch.role!=='contract'||ch.down||ch.escaped||ch.markRevealed)continue;
    const on=S.phase==='playing'&&(markProximity(CAM_V,S.dir,ch,.34)||aimLineHitsPerson(ch));
    ch.markT=on?(ch.markT||0)+dt:0;
    if(ch.markT>=.65)ch.markRevealed=true;
  }
}

function snapshotShotPoses() {
  const snap = new Map();
  for (const ch of S.chars) {
    const hp = charHitXZ(ch);
    snap.set(ch, {
      x: hp.x, y: ch.y || 0, z: hp.z, height: ch.height,
      hidden: !!ch.hidden||!!ch.roofSheltered, coverHittable: !!ch.coverHittable, coverTop: ch.coverTop || 0,
      coverFront: Number.isFinite(ch.coverFront) ? ch.coverFront : 0.95,
      coverK: clamp(ch.coverK || 0, 0, 1),
      plate:guardPose(ch),peekHit: ch.peekHit, hitVolumes: captureHitVolumes(ch),
      down: !!ch.down, dying: !!ch.dying, escaped: !!ch.escaped,
      mechanicalBoss:!!ch.mechanicalBoss,machineParts:ch.machineParts?.map(p=>({min:[...p.min],max:[...p.max],inverse:[...p.inverse],localMin:[...p.localMin],localMax:[...p.localMax],weak:p.weak,partId:p.partId})),
      pendingChase: !!ch.pendingChase,chaseRetreating:!!ch.chaseRetreating, driverHit: ch.driverHit, carBounds:ch.carBounds, faceY:ch.faceY, car: !!ch.car, role: ch.role, wheels: ch.wheels ? ch.wheels.map(w=>({...w})) : null,
    });
  }
  return snap;
}

function fire() {
  if (S.phase !== 'playing' || S.reloadT > 0 || S.fireCooldown>0.00001) return;
  // You can only shoot while peeking out from cover in the active area.
  if (!playerPeeking()) return;
  if (S.mag <= 0) { ensureAudio(); sfxEmpty(); return; }
  // Virtua Cop sections fire at click speed: a previous tracer never blocks the
  // next click. Sniper sections keep the one-round-in-flight lock.
  const arcade = !!S.arcadeView;
  const weapon=S.weapon, spec=PLAYER_WEAPONS[weapon], immediate=arcade||S.wave.airSniper||weapon!=='rifle';
  if(S.wave?.mode==='sniper'&&weapon!=='rifle')return;
  if (S.shot&&(!S.shot.resolved||!immediate)) return;
  ensureAudio();
  const firstShot = !S.waveShot;
  S.waveShot = true;
  // Freeze where everyone is at trigger-pull for this round. Gunfire (and the
  // contract sprint) starts only after the first round resolves, so a hit
  // drops the contract immediately instead of letting him run out of it.
  const snap = snapshotShotPoses();
  if(firstShot)beginWaveGunfire();
  startCombatPanic();
  if(!spec.special||!(practice||S.contract?.testMode))S.mag--;if(spec.special)S.reserves[weapon]=S.mag;else S.standardMags[weapon]=S.mag;
  S.fireCooldown=(S.wave.airSniper ? .24 : spec.interval)+((weapon==='smg'||weapon==='machinegun')&&S.autoFire?Math.min(0,S.fireCooldown):0);
  S.shots++;S.sniperImpact=null;
  const dir = aimDir().clone();
  const right = new THREE.Vector3().crossVectors(dir, UP_V).normalize();
  const depth = aimDepth();
  const travel = clamp(depth / SHOT_SPEED, 0.07, 1.0);
  const endPt = bulletAt(CAM_V, dir, right, Math.min(depth, 95), S.wind);
  // Scope areas project the trail through the lens; Virtua Cop areas draw it
  // across the full wide view from the crosshair to the impact point.
  S.dir.copy(dir);
  syncScopeCamera();
  const lens = aimPoint();
  let endScreen;
  if (S.arcadeView) {
    _v2.copy(endPt).project(wideCam);
    endScreen = { x: (_v2.x * 0.5 + 0.5) * S.cssW, y: (-_v2.y * 0.5 + 0.5) * S.cssH };
  } else {
    _v2.copy(endPt).project(scopeCam);
    endScreen = { x: lens.x + _v2.x * S.lensR, y: lens.y - _v2.y * S.lensR };
  }
  const sniperReaction = !arcade && !!(S.wave && S.wave.mode === 'sniper' && !S.wave.bossBattle);
  S.shot = { t: 0, travel, dir, right, cam: CAM_V.clone(), resolved: false, endScreen, origin: lens, lensR: S.lensR, arcade: !!S.arcadeView, snap, firstShot, sniperReaction, weapon, damage:S.wave.airSniper?3:spec.damage };
  if(spec.pellets){const up=new THREE.Vector3().crossVectors(right,dir).normalize();S.shot.rays=pelletPattern(Math.random()*TAU).map(([x,y])=>dir.clone().addScaledVector(right,x*.024).addScaledVector(up,y*.024).normalize());}
  // scope recoil: kick after the round is on its way; rapid shots stack heat
  recoilKick(S.recoil, S.zoom, S.recoilHeat, spec.recoil??1);
  S.recoilHeat = Math.min(RECOIL.heatMax, S.recoilHeat + RECOIL.heatStep*(spec.recoil??1));
  // eject a brass casing from the scope lens (pure 2D arcade juice)
  const sAng = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.1;
  const shellR = S.arcadeView ? 14 : S.lensR;
  S.shells.push({
    x: lens.x + Math.cos(sAng) * shellR * 0.22, y: lens.y + Math.sin(sAng) * shellR * 0.22,
    vx: Math.cos(sAng) * (90 + Math.random() * 80) + 46, vy: Math.sin(sAng) * (90 + Math.random() * 60) - 26,
    rot: Math.random() * 6, spin: (Math.random() - 0.5) * 20, t: 0, life: 0.72,
  });
  S.flash = REDUCED ? 0.3 : 1;
  S.mark = 0;
  playPlayerReport(weapon==='dmr'?'rifle':weapon);
  updateHud();
  if (immediate) {
    // Resolve on the click itself so rapid clicks become immediate shots rather
    // than a queue waiting on travel or tracer decay; S.shot stays as the visual.
    S.shot.resolved = true;
    resolveShot();
    if(shotStillPlaying(firstShot,sniperReaction)){
      if(sniperReaction)sniperReactionOnShot();
    }
  }
  if(spec.special&&!S.reserves[weapon]&&S.weapon===weapon)selectWeapon('pistol',true);
}
function shotStillPlaying(first,reaction){return S.phase==='playing'&&(first||reaction);}

function finishWaveIfClear() {
  if(S.road&&S.wave?.arcadeLayout?.scenes?.[S.road.idx]?.exitOnly&&(S.road.readyT||0)<1.25)return false;
  if (!S.wave || S.phase !== 'playing') return false;
  if (S.rail) return false;
  if (S.contract?.gallery) {
    // Let the whole area play before handing off: VCOP areas traverse every
    // road stop to the last view and settle there; other modes hold a readable
    // dwell (longer for a moving chase).
    if (S.road) {
      const lastStop = Math.max(0, S.road.stops.length - 1);
      if (S.road.moving || S.road.idx < lastStop || (S.road.readyT || 0) < 0.9) return false;
    } else {
      const dwell = S.wave?.mode === 'chase' ? 4.5 : 3.2;
      if ((S.waveT || 0) < dwell) return false;
    }
  } else {
    // A staged VCOP backup is released once its section's starters have fallen,
    // even if a kill path missed the usual trigger.
    if (S.wave.mode === 'vcop' && S.road && S.chars.some(c=>c.isTarget&&c.roadGroup===S.road.idx&&c.vcopReserve&&!c.vcopReleased&&!c.down&&!c.escaped)) queueVcopReserveRelease(S.road.idx);
    // Every area clears the same way: wipe every armed target in the scene. Check
    // the live board, not just the counter, so backup still due to arrive
    // (VCOP reserves, chase reserves, roof reinforcements) can never be skipped.
    if (S.chars.some((c) => c.isTarget && !c.down && !c.escaped)||S.rockets?.some(r=>!r.down)) return false;
    // Escaped/unreachable reinforcements are resolved, not kills. The live board
    // above is authoritative; never require a kill for an actor that has left.
    if (S.road && (S.road.moving || S.road.idx < S.road.stops.length - 1)) return false;
    if (S.wave.bomb && !S.bombDone) return false;
  }
  const train=scene.userData.trainMotion;
  if(train&&train.phase!=='stopped'){
    train.stop();
    return false;
  }
  S.roundCallout = null;
  const lastWave = S.waveIdx + 1 >= S.contract.waves.length;
  // Level clears are click-gated: the stats card holds the screen while the
  // next area streams in underneath, and the click starts the rail once it
  // is ready. TIME UP retries keep the timed auto-advance instead.
  S.transition = 0;
  S.resolveGate = true;
  if (!lastWave) {
    S.transitionAction = 'wave';
    S.banner = {
      text: `LEVEL ${S.waveIdx + 1} CLEAR`,
      sub: S.contract?.gallery ? `${S.score} pts \u00b7 next area` : `${S.score} pts \u00b7 click to move to the next area`,
      t: 0, life: 1.4, kind: 'good',
    };
  } else {
    S.cleared++;
    const tb = Math.round(Math.max(0, S.timeLeft) * STAGE_TIME_BONUS * S.routeMult);
    S.score += tb;
    S.timeBonus = (S.timeBonus || 0) + tb;
    S.transitionAction = 'stage';
    // Preload every offered route's first area under the stats card so the
    // click-to-continue gate can wait for a fully loaded next stage.
    S.pendingStage = S.contractIdx + 1;
    const hasNextStage = !glasshouse && !S.contract?.testMode && S.pendingStage < STAGE_COUNT;
    S.routeOptions = hasNextStage
      ? routeChoices(S.seed, S.pendingStage, S.wave?.mode)
      : [];
    if (hasNextStage) queueRoutePreloads();
    else { S.routeContracts = null; S.routePending = null; }
    S.banner = {
      text: `${S.contract.tag} CLEAR`,
      sub: S.contract?.gallery ? `+${tb} time bonus \u00b7 ${S.score} pts \u00b7 gallery loop` : `+${tb} time bonus \u00b7 ${S.score} pts \u00b7 click to choose the route`,
      t: 0, life: 1.7, kind: 'good',
    };
  }
  setPhase('resolved');
  updateHud();
  return true;
}

const pendingHostageEscapes=new Set();
function freeLinkedHostage(h){
 if(h.suiteGuest){h.holderId=null;h.hostageCrouch=1;h.pose='stand';return;}
 if(h.down||h.escaped||h.escaping||pendingHostageEscapes.has(h))return;h.holderId=null;h.hostageCrouch=0;h.pose='run';h.escaping=false;pendingHostageEscapes.add(h);}
function pumpHostageEscapes(){const h=pendingHostageEscapes.values().next().value;if(!h)return;pendingHostageEscapes.delete(h);if(h.down||h.escaped)return;
 const plan=civilianEscapePlan(h,CAM_V.x,CAM_V.z);if(plan.path&&plan.path.length>=2&&plan.mode!=='platform'){h.escaping=true;h.escapeSpeed=4.1;h.escapePath=pathMove(plan.path,1);h.escapePath.dur=h.escapePath.len/h.escapeSpeed;const last=plan.path.at(-1);h.escapeX=last.x;h.escapeZ=last.z;}
 else{h.pose='stand';h.activity='look';h.escaping=false;}
}
function tryRescueHostage() {
  if (!S.wave || !S.wave.hostageCount || S.waveRescued) return false;
  const hostages = S.chars.filter((c) => c.role === 'hostage' && !c.down);
  if (!hostages.length) return false;
  if (S.chars.some((c) => c.captor && !c.down)) return false;
  S.waveRescued = true;
  const scenarioMult = S.wave.scenarioMult || 1;
  const bonus = Math.round(500 * hostages.length * S.routeMult * scenarioMult);
  S.score += bonus;
  S.waveRescues += hostages.length;
  S.rescues += hostages.length;
  S.timeLeft = Math.min(S.timeMax * 2, S.timeLeft + 5);
  for(const h of hostages)freeLinkedHostage(h);
  const lead = hostages[0];
  const sc = worldToScreen(_v.set(lead.x, (lead.y || 0) + lead.height + 0.45, lead.z));
  addPopup(sc.x, sc.y - 34, `HOSTAGE SECURED  +${bonus}  +5.0s`, 'good', 2.5);
  S.banner = { text: 'HOSTAGE SECURED', sub: `captors down - the hostage is safe \u00b7 +${bonus} pts \u00b7 +5.0s`, t: 0, life: 2.0, kind: 'good' };
  S.mark = 1; S.markKind = 'good';
  sfxRescue();
  updateHud();
  return true;
}

function bombHitDistance(shot) {
  const b = S.wave && S.wave.bomb;
  if (!b || S.bombDone) return null;
  // Cover the whole device + tall beacon, not just a small ball at the base,
  // so shooting any glowing part of the charge registers.
  const rad = Math.max(0.95, b.r || 0.85);
  let best = null;
  for (const dy of [0, 0.7, 1.4, 2.1]) {
    const cam=shot.cam||CAM_V;const ox = cam.x - b.x, oy = cam.y - ((b.y || 0.42) + dy), oz = cam.z - b.z;
    const bq = ox * shot.dir.x + oy * shot.dir.y + oz * shot.dir.z;
    const cq = ox * ox + oy * oy + oz * oz - rad * rad;
    const disc = bq * bq - cq;
    if (disc < 0) continue;
    const t = -bq - Math.sqrt(disc);
    if (t > 1 && (best == null || t < best)) best = t;
  }
  return best;
}

function defuseBomb() {
  const wave = S.wave;
  if (!wave || !wave.bomb || S.bombDone) return;
  S.bombDone = true;
  wave.bomb.done = true;
  S.waveBombs++;
  S.bombs++;
  S.bombActive = false;
  if (S.bombGlowMat) S.bombGlowMat.color.setHex(0x6bf0d0);
  if (S.bombGroup) {
    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.03, 6, 24),
      new THREE.MeshBasicMaterial({ color: 0x6bf0d0, toneMapped: false })
    );
    ring2.rotation.x = Math.PI / 2; ring2.position.y = 0.62;
    S.bombGroup.add(ring2);
  }
  const b = wave.bomb;
  const sc = worldToScreen(_v.set(b.x, b.y + 0.45, b.z));
  const pts = Math.round(400 * S.routeMult * (wave.scenarioMult || 1));
  S.score += pts;
  S.timeLeft = Math.min(S.timeMax * 2, S.timeLeft + 4);
  addPopup(sc.x, sc.y - 18, `CHARGE DEFUSED  +${pts}  +4.0s`, 'good', 2.2);
  S.banner = { text: 'CHARGE DEFUSED', sub: `the charge is dead \u00b7 +${pts} pts \u00b7 +4.0s`, t: 0, life: 1.8, kind: 'good' };
  S.mark = 1; S.markKind = 'good';
  sfxDefuse();
  updateHud();
  if (S.phase === 'playing') finishWaveIfClear();
}

function takeCoverFromFire(ch, chance) {
  if (rocketCommander(ch)||ch?.shotgunner||ch?.mechanicalBoss||ch?.shieldId||ch?.vaultPhase!=null) return false;
  if (!ch || ch.down || ch.escaped || ch.role === 'contract' || ch.role === 'car') return false;
  if (ch.carGunner) {
    if(ch.mountedGunner)return false;
    if (ch.hidden || (ch.duckT || 0) > 0) return false;
    if (chance != null && Math.random() >= chance) return false;
    ch.duckT = 1.15 + Math.random() * 0.85;
    ch.hidden = true; ch.inDanger = false; ch.aimT = 0; ch.gunLean = 0; releaseAimSlot(ch);
    if (ch.rig) ch.rig.root.visible = false;
    return true;
  }
  if (!ch.hasCover || ch.runT > 0 || ch.hidden) return false;
  if (ch.role === 'boss' && ch.bossBattle) return false;
  if (chance != null && Math.random() >= chance) return false;
  const vcop = !!(S.wave && S.wave.mode === 'vcop');
  if (vcop && (ch.vcopEntering || !ch.sceneReady || typeof ch.roadGroup !== 'number'
      || ch.roadGroup !== (S.road ? S.road.idx : 0))) return false;
  ch.reactT = 0;
  if(vcop&&!ch.upperPost&&Math.random()<.65){ch.relocateT=0;beginCoverMove(ch,true,S.road?.idx??0);return true;}
  if(ch.upperPost){if(elevatedVcopGuard(ch)&&(S.clock<(ch.upperExposeUntil??-Infinity)||Math.random()<.85))return false;duckIntoCover(ch,.34);return true;}
  const dist=Math.hypot(ch.x-ch.coverX,ch.z-ch.coverZ);
  if(dist<1.5) duckIntoCover(ch,0.12+Math.random()*0.16);
  else if(!startCoverRun(ch,ch.coverX,ch.coverY,ch.coverZ,5.3)) duckIntoCover(ch,0.15);
  return true;
}

function alertNearMiss(shot, exclude, maxT = Infinity) {
  const covered = [];
  const alerted = [];
  const prox = 3.0;
  const origin=shot.cam||CAM_V;
  const sniper=S.wave.mode==="sniper",limit=sniper?maxT:Math.min(maxT,95);
  for(const c of S.chars){
    if(c.role!=='civilian'||c.down||c.escaped||c.escaping||c.panicKind||c.pendingRoof||!Number.isFinite(limit))continue;
    const cy=(c.y||0)+(c.height||1.8)*.55;
    const t=clamp((c.x-origin.x)*shot.dir.x+(cy-origin.y)*shot.dir.y+(c.z-origin.z)*shot.dir.z,0,limit);
    const p=bulletAt(origin,shot.dir,shot.right,sniper?limit:t,S.wind);
    if(Math.hypot(c.x-p.x,cy-p.y,c.z-p.z)<=3)startCivilianFlee(c,p.x,p.z,4);
  }
  for (const ch of S.chars) {
    if (!ch.isTarget || ch.down || ch.escaped || ch.hidden || ch.role === 'contract' || ch.car) continue;
    if (rocketCommander(ch)||exclude && exclude.has(ch)) continue;
    const cy = (ch.y || 0) + (ch.height || 1.8) * 0.55;
    const vx = ch.x - CAM_V.x, vy = cy - CAM_V.y, vz = ch.z - CAM_V.z;
    const along = vx * shot.dir.x + vy * shot.dir.y + vz * shot.dir.z;
    if (along < 4) continue;
    if (along >= maxT) continue; // an obstacle stopped the round before it got here
    const px = CAM_V.x + shot.dir.x * along, py = CAM_V.y + shot.dir.y * along, pz = CAM_V.z + shot.dir.z * along;
    if (Math.hypot(ch.x - px, cy - py, ch.z - pz) > prox) continue;
    if (takeCoverFromFire(ch, VCOP_HIT_COVER_CHANCE)) covered.push(ch);
    else {
      const cap = S.wave?.mode==='chase'?chaseAimSeconds(DANGER_LEAD+0.45):DANGER_LEAD+0.45;
      ch.aimT = Math.min(Number.isFinite(ch.aimT) ? ch.aimT : cap, cap);
      alerted.push(ch);
    }
  }
  return covered.concat(alerted);
}

// Take a target's gunner out of the game when the car is wrecked. This keeps a
// chase from ever stranding one occupant as an unkillable leftover target.
function wreckCarCrew(car) {
  if (!car || !car.car) return;
  for (const g of S.chars) {
    if (!g.carGunner || g.carOwner !== car.id || g.down || g.escaped) continue;
    const side = (g.gunnerSide || 1) >= 0 ? 1 : -1;
    awardAmmo(g);
    g.deathRoadZ=car.roadParamZ??car.z;g.deathLane=(car.roadLane??car.x)+side*1.05;
    g.down = true; g.dying = false; g.dyingT = 0; g.hidden = false; g.detached = true; g.kick = 1;
    g.x = (car.x || g.x) + side * 0.62; g.y = 0.05; g.z = (car.z || g.z) + 0.55;
    if (g.rig) {
      g.rig.root.visible = true;
      setAnim(g.rig,'Death');
      g.rig.root.position.set(g.x, g.y, g.z);
    }
    S.targetsDown = Math.min(S.targetsTotal || 0, (S.targetsDown || 0) + 1);
    if (g.rocketTrooper) explodeRocketTrooper(g);
  }
}

// A gunner shot out of a moving pursuit car drops free and stays put on the
// road rather than gluing to the car.
function detachDeadGunner(g) {
  if (!g || !g.carGunner || g.detached) return;
  const side = (g.gunnerSide || 1) >= 0 ? 1 : -1;
  const owner=S.chars.find(c=>c.id===g.carOwner);
  if(owner){g.deathRoadZ=owner.roadParamZ??owner.z;g.deathLane=(owner.roadLane??owner.x)+side*1.05;}
  g.detached = true;
  g.hidden = false;
  g.x += side * 0.36; g.z += 0.3; g.y = 0.05;
  if (g.rig) {
    g.rig.root.visible = true;
    g.rig.root.position.set(g.x, g.y, g.z);
  }
}

function traceShot(shot) {
  // Cover props stop the round: nothing behind the first obstacle can be hit.
  const shotCam=shot.cam||CAM_V;
  // Test the rendered cover pieces themselves: gaps below desks, narrow
  // vehicle roofs, and open sides of crates are no longer solid phantom walls.
  const coverMeshes=S.impactCovers||[];
  let blockT=Infinity;
  if(coverMeshes.length){
    if(!shot.coverPrepared){for(const g of coverMeshes)g.updateWorldMatrix(true,true);shot.coverPrepared=true;}
    const rc=new THREE.Raycaster(shotCam,shot.dir,.5,800);
    const impact=rc.intersectObjects(coverMeshes,true).find(h=>h.object.visible&&!(h.object.material?.transparent&&h.object.material.opacity<.3));
    if(impact)blockT=impact.distance;
    if(S.wave.watch||S.wave.ionSweep){
      const wall=rayCastBoxes(S.losBoxes.filter(b=>!b.fleet),shotCam,shot.dir,800);
      if(wall)blockT=Math.min(blockT,wall.t);
    }
  }else{
    const blockHit=rayCastBoxes(S.losBoxes||[],shotCam,shot.dir,800);
    if(blockHit)blockT=blockHit.t;
  }
  const scan=streetScan();
  if(scene.userData.windowBlock)blockT=Math.min(blockT,scene.userData.windowBlock(shotCam,shot.dir));
  if(scan)blockT=Math.min(blockT,scan.shellDistance(shotCam,shot.dir));
  if(S.wave.sgFlight==='TROOF'&&S.accessWalls?.length){
    const wall=rayCastBoxes(S.accessWalls,shotCam,shot.dir,800);
    if(wall)blockT=Math.min(blockT,wall.t);
  }
  const snap = shot.snap || null;
  let hits = findAllHits(shotCam, shot.dir, shot.right, S.wind, S.chars, snap ? (p) => snap.get(p) || p : null).filter(h=>h.s<blockT);
  if (snap) {
    // A sprinting target can be hit either at the trigger-pull pose or at the
    // live pose the round reaches during its short flight; test both for
    // armed targets/contract. Bystanders keep the trigger-pull test only.
    const seen = new Set(hits.map((h) => h.p));
    const poses=shot.livePoses||(shot.livePoses=new Map(S.chars.filter(p=>p.isTarget).map(p=>[p,liveHitPose(p)])));
    for (const h of findAllHits(shotCam, shot.dir, shot.right, S.wind, S.chars, p=>poses.get(p)||p)) {
      if (seen.has(h.p) || !h.p.isTarget || h.s>=blockT) continue;
      hits.push(h);
      seen.add(h.p);
    }
    hits.sort((a, b) => a.s - b.s);
  }
  // A penetration shot on one floor must never clear a later landing.
  if((S.wave.arcadeLayout?.ascent||S.wave.roofLanding)&&S.road)hits=hits.filter(h=>!h.p.isTarget||h.p.roadGroup===S.road.idx);
  hits=hits.filter(h=>!h.p.roofSheltered&&(!h.partId||h.p.machineMesh?.userData.launchers.some(l=>l.id===h.partId&&l.hp>0)));
  // Incoming rockets and flight support are shootable even though they are not
  // part of the mission's mandatory actor count.
  for(const r of S.rockets||[]){const t=rocketHit(r,shotCam,shot.dir);if(t!=null&&t<blockT)hits.push({p:r,s:t,point:shotCam.clone().addScaledVector(shot.dir,t),head:false,zone:'rocket'});}
  for(const h of S.rappelHelis||[]){
   if(h.down)continue;
   const ray=new THREE.Raycaster(shotCam,shot.dir,.5,blockT),pilot=h.pilot?.bones.head?.getWorldPosition(new THREE.Vector3())||h.g.localToWorld(new THREE.Vector3(.34,1.68,-1.3)),pt=ray.ray.intersectSphere(new THREE.Sphere(pilot,.27),new THREE.Vector3());
   const hull=ray.intersectObject(h.g,true).find(a=>a.object.visible);
   const pd=pt?pt.distanceTo(shotCam):Infinity;
   if(pd<blockT&&(!hull||pd<hull.distance+.8))hits.push({p:h,s:pd,point:pt,head:true,zone:'pilot'});
   else if(hull)hits.push({p:h,s:hull.distance,point:hull.point,head:false,zone:'airframe'});
  }
  hits.sort((a,b)=>a.s-b.s);
  if (Number.isFinite(blockT)) hits = hits.filter((h) => h.s < blockT);
  if (S.wave && S.wave.mode === 'vcop') {
    for(const p of S.chars){
      if(!p.shieldHP||p.down)continue;
      const matrix=shot.snap?.get(p)?.plate;
      if(!matrix)continue;
      const hit=plateHit(matrix,shotCam,shot.dir);
      if(!hit||hit.s>=blockT)continue;
      hits=hits.filter(h=>h.s<hit.s&&h.p!==p);
      hits.push({...hit,p});
      blockT=hit.s;
    }
    // Crosshair stage: a raider in front shields anyone lined up behind him,
    // so rounds meant for a gunman never clip a bystander standing behind him.
    let armedFront = false;
    hits = hits.filter((h) => {
      const p = h.p;
      if (p.isTarget && p.role !== 'contract') { armedFront = true; return true; }
      if (armedFront && (p.role === 'civilian' || p.role === 'hostage')) return false;
      return true;
    });
  }
  return {hits,blockT};
}
function resolveShot(){
  const shot=S.shot;if(!shot)return;
  const shotCam=shot.cam||CAM_V;
  let {hits,blockT}=traceShot(shot);
  scene.userData.windowHit?.(shotCam,shot.dir,blockT);
  if(shot.rays){
    const grouped=new Map(), props=new Set();
    shot.pelletEnds=[];
    let med=false,bomb=false,minBlock=Infinity;
    for(const dir of shot.rays){
      const ray={...shot,dir,right:new THREE.Vector3().crossVectors(dir,UP_V).normalize()};
      const tr=traceShot(ray);minBlock=Math.min(minBlock,tr.blockT);
      const h=tr.hits[0],m=medkitHitDistance(ray),b=bombHitDistance(ray),bar=nearestBarrelShot(ray);
      const near=Math.min(tr.blockT,h?.s??Infinity,m??Infinity,b??Infinity,bar?.t??Infinity);
      const end=bulletAt(shotCam,dir,ray.right,Number.isFinite(near)?Math.min(near,95):Math.min(95,Math.max(12,shot.travel*SHOT_SPEED)),S.wind);
      shot.pelletEnds.push(end);
      if(near===Infinity)continue;
      if(m!=null&&near===m){med=true;continue;}
      if(b!=null&&near===b){bomb=true;continue;}
      if(bar&&near===bar.t){props.add(bar.b);continue;}
      if(!h||near!==h.s)continue;
      const key=h.zone==="plate"?h.p.guardPlate:h.p.car||h.p.mechanicalBoss||h.p.role==='rappelHelicopter'?h.p.id+":"+h.zone+":"+(h.wheelIndex??h.partId??""):h.p;
      const previous=grouped.get(key);
      const damage=projectileDamage(shot.damage,h.head&&!h.p.car);
      if(previous){previous.damage+=damage;previous.head||=h.head;previous.projectiles++;}
      else grouped.set(key,{...h,damage,projectiles:1});
    }
    if(med)collectMedkit();if(bomb)defuseBomb();for(const b of props)detonateBarrel(b);
    hits=[...grouped.values()].filter(h=>!h.p.down||h.p.dying).sort((a,b)=>a.s-b.s);blockT=minBlock;
    if(!hits.length&&(med||bomb||props.size)){updateHud();return;}
  }else if(shot.damage!=null)hits.forEach(h=>h.damage=projectileDamage(shot.damage,h.head&&!h.p.car));
  const hitSet = new Set(hits.map((h) => h.p));
  alertNearMiss(shot, hitSet, Math.min(blockT,hits[0]?.s??Infinity));
  let medT = shot.rays?null:medkitHitDistance(shot);
  let bombT = shot.rays?null:bombHitDistance(shot);
  let barrelHit = shot.rays?null:nearestBarrelShot(shot);
  if (medT != null && medT >= blockT) medT = null;
  if (bombT != null && bombT >= blockT) bombT = null;
  if (barrelHit && barrelHit.t >= blockT) barrelHit = null;
  if (medT != null && (!hits.length || medT < hits[0].s) && (bombT == null || medT < bombT) && (!barrelHit || medT < barrelHit.t)) { collectMedkit(); return; }
  if (bombT != null && (!hits.length || bombT < hits[0].s) && (!barrelHit || bombT < barrelHit.t)) { defuseBomb(); return; }
  if (barrelHit) detonateBarrel(barrelHit.b);
  if (!hits.length) {
    if (barrelHit) { updateHud(); return; }
    S.streak = 0;
    S.comboHits = 0; S.comboId = null; S.comboT = 0;
    if (Number.isFinite(blockT)) {
      // The round thudded into cover; nothing behind it reacts.
      const bp = bulletAt(shotCam, shot.dir, shot.right, blockT, S.wind);
      spawnImpactFx(bp, 'miss');
      const bsc = worldToScreen(bp);
      addPopup(bsc.x, bsc.y - 12, 'COVER BLOCKED', 'miss', 0.9);
      
      updateHud();
      return;
    }
    {
      const sgP = shot.dir.y < -0.01 ? groundImpactDistance(CAM_V, shot.dir) : null;
      const ptP = sgP ? bulletAt(CAM_V, shot.dir, shot.right, sgP, S.wind) : null;
      if (!(S.wave && S.wave.mode === 'sniper')) panicCiviliansAt(ptP ? ptP.x : CAM_V.x + shot.dir.x * 14, ptP ? ptP.z : CAM_V.z + shot.dir.z * 14, 9.5);
    }
    const ap = aimPoint();
    if (shot.dir.y < -0.01 && !S.wave?.sweep) {
      const sg = groundImpactDistance(CAM_V, shot.dir);
      if (sg) {
        const pt = bulletAt(CAM_V, shot.dir, shot.right, sg, S.wind);
        pt.y = 0.03;
        spawnImpactFx(pt, 'miss');
        const sc = worldToScreen(pt);
        addPopup(sc.x, sc.y, 'miss', 'miss', 0.95);
      } else {
        addPopup(ap.x, ap.y - 18, 'miss', 'miss', 0.95);
      }
    } else {
      addPopup(ap.x, ap.y - 18, 'miss', 'miss', 0.95);
    }
    
    updateHud();
    return;
  }

  // ---- bullet penetration: round passes through every target in line ----
  // Process all hits front to back. Civilians/hostages cost 1 health, but armed
  // targets in line still take the round — just like Silent Scope's signature
  // penetration mechanic.
  let hitAnyTarget = false;
  let hitCivilian = false;
  let penetrateCount = 0;

  for (const hit of hits) {
    const ch = hit.p;
    if(ch.chaseRetreating||ch.pendingChase)continue;
    if(hit.zone==='plate'){
      const n=breakPlate(ch,hit.damage??1),sc=worldToScreen(hit.point);
      spawnImpactFx(hit.point,'miss');
      addPopup(sc.x,sc.y,n?'SHIELD '+n+'/10':'SHIELD BROKEN','good',.6);
      S.hits++;hitAnyTarget=true;
      if(shot.rays)continue; // Other pellets can land outside the plate.
      break;
    }
    if(ch.role==='rocketProjectile'){
      if(ch.down)continue;
      const destroyed=damageRocket(ch,hit.damage??1);
      S.hits++;hitAnyTarget=true;S.mark=1;S.markKind='good';
      const sc=worldToScreen(hit.point);
      if(destroyed){spawnBlastFx(hit.point);sfxExplosion();S.score+=100;addPopup(sc.x,sc.y,'ROCKET INTERCEPTED +100','good',1.2);}
      else{spawnImpactFx(hit.point,'good');addPopup(sc.x,sc.y,'ROCKET · '+ch.hp+' HP','good',.75);}
      continue;
    }
    if(ch.role==='rappelHelicopter'){
      if(ch.down)continue;
      const pilot=hit.zone==='pilot',key=pilot?'pilotHp':'hp';ch[key]=Math.max(0,ch[key]-(hit.damage??1));
      S.hits++;hitAnyTarget=true;S.mark=1;S.markKind='good';spawnImpactFx(hit.point,'good');
      const sc=worldToScreen(hit.point);
      if(ch[key]===0){ch.down=true;ch.t=3;if(ch.pilot)ch.pilot.root.rotation.z=.60;S.score+=150;addPopup(sc.x,sc.y,pilot?'PILOT DISABLED +150':'HELICOPTER DISABLED +150','good',1.25);if(ch.ch.rappel)ch.ch.rappel.duration=Math.max(ch.ch.rappel.elapsed+.45,ch.ch.rappel.duration-.4);}
      else addPopup(sc.x,sc.y,(pilot?'PILOT':'AIRFRAME')+' · '+ch[key]+' HP','good',.8);
      continue;
    }
    const baseY = ch.y || 0;
    if(!ch.down&&!ch.mechanicalBoss&&!rocketCommander(ch))addHitStagger(ch,hit.projectiles||1);
    const sc = worldToScreen(_v.set(ch.x, baseY + ch.height + 0.25, ch.z));

    // A downed Virtua Cop raider is still shootable while falling: extra
    // rounds stack overkill points without counting as another takedown.
    if (ch.dying) {
      S.comboHits = (S.comboId === ch.id && S.comboT > 0) ? S.comboHits + 1 : 1;
      S.comboId = ch.id;
      S.comboT = 2.6;
      ch.overkill = (ch.overkill || 0) + 1;
      S.hits++;
      S.streak++;
      hitAnyTarget = true;
      penetrateCount++;
      ch.kick = 1;
      ch.flinch = 1;
      ch.flinchSide = (S.comboHits % 2 === 0) ? 1 : -1;
      S.mark = 1; S.markKind = 'good';
      spawnImpactFx(hit.point, 'good');
      const overPts = Math.round((35 + 15 * Math.min(6, ch.overkill)) * comboMult() * S.routeMult);
      S.score += overPts;
      addPopup(sc.x, sc.y - 14, `OVERKILL x${ch.overkill}  +${overPts}`, 'good', 0.9);
      
      continue;
    }

    // ---- civilians / hostage: lose 1 HP, shot stops here ----
    if (ch.role === 'civilian' || ch.role === 'hostage') {
      if (hitCivilian) continue; // already penalised this shot
      ch.down = true;
      S.streak = 0;
      S.comboHits = 0; S.comboId = null; S.comboT = 0;
      if(!practice&&!S.contract?.testMode)S.strikes++;
      spawnImpactFx(hit.point, 'bad');
      const label = ch.role === 'hostage' ? 'HOSTAGE HIT' : 'CIVILIAN HIT';
      addPopup(sc.x, sc.y - 14, label + '  -1 HP', 'bad', 1.5);
      S.mark = 1; S.markKind = 'bad';
      S.flash = Math.max(S.flash, 0.4);
      sfxBad();
      S.civilianHit=true;hitCivilian = true;
      panicCiviliansAt(ch.x, ch.z, 11,ch.y);
      if (S.strikes >= MAX_HP) {
        S.strikes = MAX_HP;
        S.banner = { text: label, sub: 'that was your last health', t: 0, life: 1.5, kind: 'bad' };
        updateHud();
        endRun();
        return;
      }
      if (ch.role === 'hostage') {
        if (!(S.wave && S.wave.mode === 'vcop')) {
          resetWave('HOSTAGE HIT', 'the hostage is down -1 HP');
          return;
        }
        // Virtua Cop: no retry/respawn - the hostage stays down for this section.
        S.banner = { text: 'HOSTAGE HIT', sub: 'the hostage is down -1 HP', t: 0, life: 1.3, kind: 'bad' };
        updateHud();
        continue;
      }
      S.banner = { text: 'CIVILIAN HIT', sub: '-1 HP - watch your backdrop', t: 0, life: 1.3, kind: 'bad' };
      updateHud();
      continue;
    }

    if(ch.mechanicalBoss){
      if(hit.partId){
        const launcher=ch.machineMesh.userData.launchers.find(p=>p.id===hit.partId);
        if(!launcher||launcher.hp<=0)continue;
        ch.bossHit=true;
        const disabled=launcherDamage(launcher,hit.damage??1);
        S.hits++;hitAnyTarget=true;S.mark=1;S.markKind='good';spawnImpactFx(hit.point,'good');
        if(disabled){launcher.group.visible=false;spawnBlastFx(hit.point);sfxExplosion();S.score+=150;S.timeLeft=Math.min(S.timeMax*2,S.timeLeft+2);if(ch.machineLauncher===launcher){ch.machineAttack='gun';ch.machineLauncher=null;releaseAimSlot(ch);ch.aimWait=.7;ch.machineCycle=(ch.machineCycle||0)+1;}addPopup(sc.x,sc.y-14,'POD DISABLED +150 · +2s','good',1.2);}
        else addPopup(sc.x,sc.y-14,'LAUNCHER · '+launcher.hp+' HP','good',.8);
        continue;
      }
      ch.bossHit=true;
      const before=ch.hp;ch.hp=Math.max(0,ch.hp-(hit.damage??(hit.head?2:1)));
      // A vehicle keeps its lock under automatic fire. Destroying the pod
      // cancels the wind-up, but never missiles already committed.
      ch.battleStage=battlePhase(ch);
      if(hit.head&&ch.lastSensorStage!==ch.battleStage){
        ch.lastSensorStage=ch.battleStage;S.score+=100;
        if(ch.machineAttack==='gun'&&ch.aimSlot){releaseAimSlot(ch);ch.aimWait=1;ch.kick=1;}
      }
      if(ch.hp>0&&battlePhase({...ch,hp:before})!==ch.battleStage){
        S.banner={text:'PHASE '+(ch.battleStage+1)+' / 3',sub:ch.battleStage===1?'Closing range · watch the pods':'Final attack · rapid fire',t:0,life:1.4,kind:'bad'};
      }
      S.hits++;S.streak++;hitAnyTarget=true;penetrateCount++;S.mark=1;S.markKind='good';
      spawnImpactFx(hit.point,hit.head?'good':'armor');
      if(ch.hp>0){addPopup(sc.x,sc.y-14,(hit.head?'SENSOR HIT · ':'HULL HIT · ')+ch.hp+' HP','good',.85);}
      else{ch.down=true;releaseAimSlot(ch);ch.wreckT=0;S.targetsDown++;S.score+=600;S.timeLeft=Math.min(S.timeMax*2,S.timeLeft+8);spawnBlastFx(hit.point);sfxExplosion();addPopup(sc.x,sc.y-14,'MACHINE DISABLED · +600','good',1.6);}
      continue;
    }
    if(hostageHeadOnly(ch,S.wave?.mode,hit.head,S.chars)){
      spawnImpactFx(hit.point,'armor');addPopup(sc.x,sc.y-14,'HOSTAGE SHIELD · HEADSHOT REQUIRED','bad',1.15);continue;
    }
    // ---- armed targets: bullet passes through all of them ----
    if(S.wave.mode==='sniper'&&!S.sniperImpact&&!ch.car&&!ch.down)recordSniperImpact(ch,hit,shot);
    if(S.wave.mode==='sniper'&&ch.role==='boss')ch.bossHit=true;
    if(ch.sniperLayers){
      const message=stripSniperLayer(ch,hit.head);
      if(message){
        hitAnyTarget=true;penetrateCount++;S.hits++;S.streak++;
        ch.kick=1;ch.flinch=1;S.mark=1;S.markKind='good';
        spawnImpactFx(hit.point,'armor');addPopup(sc.x,sc.y-14,message,'good',1.1);
        if(ch.bossBattle&&!ch.rpgBoss){ch.inDanger=false;beginBossCoverShift(ch)}
        else if(ch.hasCover&&!ch.rpgBoss)takeCoverFromFire(ch,VCOP_HIT_COVER_CHANCE);
        continue;
      }
      ch.hp=0;
    }
    // Stage-final VCOP bosses use the existing health pool, always
    // aiming; every hit cancels the shot, resets aim and forces a cover shift.
    // Headshots deal 2 damage.
    if(ch.rpgBoss){
      if(commanderHit(ch,hit.head,hit.damage)){
        S.hits++;S.streak++;hitAnyTarget=true;penetrateCount++;ch.flinch=1;ch.kick=1;S.mark=1;S.markKind='good';
        spawnImpactFx(hit.point,'armor');
        addPopup(sc.x,sc.y-14,ch.commanderArmor?'COMMANDER ARMOUR · '+ch.commanderArmor:'ARMOUR BROKEN · FINISH HIM','good',1);
        continue;
      }
      ch.hp=0;
    }
    const bossCh = !!(ch.role === 'boss' && ch.bossBattle&&!rocketCommander(ch));
    if (bossCh && !ch.sniperLayers) {
      if (ch.bossRetreating) continue;
      if(ch.plate>0){
        const damage=hit.damage??(hit.head?2:1);
        hit.damage=Math.max(0,damage-ch.plate);
        ch.plate=Math.max(0,ch.plate-damage);
        if(!hit.damage){spawnImpactFx(hit.point,'armor');hitAnyTarget=true;S.hits++;
        addPopup(sc.x,sc.y-14,ch.plate?'PLATE '+ch.plate:'PLATE BROKEN','good',.7);continue;}
      }
      const modeNow = S.wave && S.wave.mode === 'vcop' ? 'vcop' : 'sniper';
      const dmg = hit.damage ?? (hit.head ? (ch.bossHeadshotDamage || 2) : 1);
      if (ch.maxHp == null) ch.maxHp = modeNow === 'vcop' ? 30 : 10;
      if (ch.hp == null) ch.hp = ch.maxHp;
      ch.hp = Math.max(0, ch.hp - dmg);
      ch.kick = 1;
      ch.flinch = 1;
      ch.flinchSide = (ch.flinchSide || 1) * -1;
      S.mark = 1; S.markKind = 'good';
      hitAnyTarget = true;
      penetrateCount++;
      spawnImpactFx(hit.point, 'good');
      if (ch.hp > 0) {
        S.hits++;
        S.streak++;
        const mult = comboMult();
        const hitPts = Math.round((40 + (hit.head ? 40 : 0)) * mult * S.routeMult);
        S.score += hitPts;
        // Flankers react to body hits, other rivals move on a headshot from
        // the next cover run, so rapid hits never chain moves while running
        // or hiding. A hit while already staggered shaves only 0.1s off the
        // active cover/run timer instead of resetting or cancelling it.
        ch.inDanger = false;
        const shifted = (hit.head||ch.rival==='flank'||(!ch.rival))&&beginBossCoverShift(ch);
        if (!shifted) {
          const shave = .2;
          if (ch.coverState === 'cover' && !ch.popUp) {
            ch.popT = Math.max(0.05, (ch.popT || 0) + shave);
          } else if (ch.bossMove) {
            ch.bossMove.delay = Math.max(ch.bossMove.delay||0,.2);
          } else {
            ch.aimT = Math.max(0.05, ch.aimT ?? ch.bossShootTime ?? BOSS_SHOOT_TIME);
          }
          if (modeNow === 'vcop') ch.vcopAimOn = false;
        }
        const tag = `BOSS ${hit.head ? 'HEAD HIT x2' : 'HIT'}  +${hitPts}  ${ch.hp}/${ch.maxHp} HP`;
        addPopup(sc.x, sc.y - 14, tag, 'good', 1.4);
        addPopup(sc.x, Math.max(26, sc.y - 40), shifted ? `AIM CANCELLED - COVER SWITCH (${ch.bossShootTime.toFixed(1)}s)` : 'BOSS STAGGERED +0.2s', 'bad', shifted ? 1.2 : 0.9);
        
        continue;
      }
      if (modeNow === 'vcop') {
        const r = S.road;
        const nextIdx = r ? r.idx + 1 : 0;
        const hasNextPhase = !!(r && nextIdx < r.stops.length
          && nextIdx < (ch.bossPhaseTotal || 1)
          && ch.bossPhaseSets && ch.bossPhaseSets[nextIdx] && ch.bossPhaseSets[nextIdx].length);
        if (hasNextPhase) {
          ch.hp = 0;
          ch.armor = 0;
          ch.bossMove = null;
          ch.inDanger = false;
          ch.vcopAimOn = false;
          S.hits++;
          S.streak++;
          const mult = comboMult();
          const phasePts = Math.round((120 + (hit.head ? 60 : 0)) * mult * S.routeMult);
          S.score += phasePts;
          S.timeLeft = Math.min(S.timeMax * 2, S.timeLeft + 10);
          if (startVcopBossRetreat(ch)) {
            addPopup(sc.x, sc.y - 14, `BOSS PHASE DOWN  +${phasePts}  +10.0s`, 'good', 1.7);
            addPopup(sc.x, Math.max(26, sc.y - 42), 'HE FELL BACK - CLEAR THIS ROOM TO FOLLOW', 'bad', 1.8);
            
            updateHud();
            continue;
          }
        }
      }
      ch.hp = 0;
      ch.armor = 0;
      ch.bossMove = null;
    }
    // ---- pursuit cars: body armour, cabin/driver weak point, tyre kills ----
    // Phase armour is separate from lifetime body/driver/gunner health.
    const convoy=S.wave.mode==='chase'&&(ch.car?ch:(ch.mountedGunner||ch.rocketChaseBoss)?S.chars.find(c=>c.id===ch.carOwner):null);
    const guard=phaseGuard(convoy,S.chasePhase||0,ch.car?hit.zone:'commander',hit.damage??1);
    if(guard){
      if(ch.car)ch.carHp=guard.remaining;else ch.hp=guard.remaining;
      S.hits++;S.streak++;hitAnyTarget=true;penetrateCount++;S.mark=1;S.markKind='good';
      spawnImpactFx(hit.point,'armor');
      if(guard.broken){
        beginConvoyRetreat(S,convoy);S.timeLeft=Math.min(S.timeMax*2,S.timeLeft+12);
        S.banner={text:'ARMOUR BREACHED',sub:'Commander pulling back · clear the escort',t:0,life:2,kind:'good'};
      }else addPopup(sc.x,sc.y-14,'ARMOUR '+guard.remaining+'/'+guard.max,'good',.7);
      updateHud();continue;
    }
    if (ch.car) {
      const wheel = !ch.bossVehicle && hit.zone === 'wheel';
      const driver = !ch.bossVehicle && hit.zone === 'driver';
      const part=damageChaseHealth(ch,hit);
      if(part.partBroken&&(wheel||driver))damageChasePart(ch,hit);
      ch.kick = 1; ch.flinch = 1; ch.inDanger = false;
      S.mark = 1; S.markKind = 'good';
      hitAnyTarget = true; penetrateCount++;
      spawnImpactFx(hit.point, wheel ? 'good' : 'armor');
      if (ch.carHp > 0) {
        S.hits++; S.streak++;
        S.score += Math.round((wheel ? 45 : driver ? 60 : 20) * comboMult() * S.routeMult);
        addPopup(sc.x, sc.y - 14, `${wheel?'TYRE':driver?'DRIVER':'CAR'} HIT  ${Math.ceil(part.remaining??0)}/${part.max??4}`, 'good', 1.3);
        if (Math.random() < VCOP_HIT_COVER_CHANCE) {
          for (const g of S.chars) {
            if (g.carGunner && g.carOwner === ch.id && !g.down && !g.escaped) {
              if (!g.mountedGunner && takeCoverFromFire(g, null)) addPopup(sc.x, Math.max(26, sc.y - 34), 'GUNNER DUCKS - COVER', 'bad', 1.15);
              break;
            }
          }
        }
        
        continue;
      }
      ch.carHp = 0;
      addPopup(sc.x, sc.y - 14, wheel ? 'WHEEL OUT - CAR CRASHING' : driver ? 'DRIVER DOWN - CAR WRECKED' : 'CAR DESTROYED - WRECKED', 'good', 1.65);
      ch.crashKind=wheel?'wheel':driver?'driver':'body';
      if(ch.crashKind==='body'){spawnBlastFx(new THREE.Vector3(ch.x,(ch.y||0)+.85,ch.z));sfxExplosion();}
      else {spawnImpactFx(hit.point,'armor');noiseBurst(wheel?.55:.85,.12,wheel?430:180,90);}
    }
    // Virtua Cop raiders have health and take several hits: every hit on the
    // same raider before the combo cools builds a combo, and a non-lethal hit
    // staggers his aim instead of dropping him.
    const vcopHit = !!(S.wave && ((S.wave.mode === 'vcop' && ch.role !== 'contract' && !bossCh)||(S.wave.mode==='chase'&&(ch.mountedGunner||ch.rocketChaseBoss))));
    let vcopCombo = 0;
    if (vcopHit) {
      const hp = ch.hp == null ? 1 : ch.hp;
      S.comboHits = (S.comboId === ch.id && S.comboT > 0) ? S.comboHits + 1 : 1;
      S.comboId = ch.id;
      S.comboT = 2.6;
      if(ch.armorMax){
        const impact=strikeVcop(ch,hit.damage??1,hit.head);
        if(impact==='withdraw'||impact==='retreat'){
          const pts=impact==='withdraw'?150:10;
          hitAnyTarget=true;S.hits++;S.score+=pts;S.mark=1;
          addPopup(sc.x,sc.y-16,(pts===150?'FALLING BACK +':'RETREAT +')+pts,'good',.85);
          if(impact==='withdraw')withdrawCommander(ch);
          continue;
        }
      }else ch.hp = hp - (hit.damage??1);
      ch.kick = 1;
      ch.flinch = 1;
      ch.flinchSide = (S.comboHits % 2 === 0) ? 1 : -1;
      S.mark = 1; S.markKind = 'good';
      hitAnyTarget = true;
      penetrateCount++;
      if (ch.hp > 0) {
        S.hits++;
        S.streak++;
        spawnImpactFx(hit.point, 'good');
        const wake=alertDefender(ch,S.road);
        const coverBreak = !ch.bossMove && !wake && !ch.shotgunner && takeCoverFromFire(ch, ch.rocketChaseBoss?null:VCOP_HIT_COVER_CHANCE);
        if (!coverBreak&&!rocketCommander(ch)) {
          // All VCOP raiders use the 0.1s stagger timer shave.
          addPopup(sc.x, Math.max(26, sc.y - 36), 'STAGGERED', 'bad', 0.9);
        }
        const mult = comboMult();
        const hitPts = Math.round((20 + S.comboHits * 10) * mult * S.routeMult);
        S.score += hitPts;
        const tag = `HIT${S.comboHits > 1 ? `  COMBO x${S.comboHits}` : ''}  +${hitPts}  ${ch.hp} HP LEFT`;
        addPopup(sc.x, sc.y - 14, tag, 'good', 1.25);
        if (coverBreak) addPopup(sc.x, Math.max(26, sc.y - 36), 'BREAKING FOR COVER', 'bad', 1.2);
        
        continue;
      }
      ch.hp = 0;
      ch.dying = true;
      ch.dyingT = DYING_WINDOW;
      ch.overkill = 0;
      vcopCombo = S.comboHits;
    } else if (!ch.sniperLayers && !bossCh && !ch.rpgBoss && (ch.armor > 0 || ch.role === 'boss' || ch.role === 'subboss') && !hit.head) {
      const broke = ch.armor > 0;
      if (broke) ch.armor--;
      spawnImpactFx(hit.point, 'armor');
      addPopup(sc.x, sc.y - 14, broke ? 'ARMOUR BROKEN - HEADSHOT TO DROP' : 'HEADSHOT ONLY - GO FOR THE HEAD', 'bad', 1.8);
      S.mark = 1; S.markKind = 'bad';
      S.streak = 0;
      
      enrageArmoured(ch);
      if (ch.hasCover) takeCoverFromFire(ch, VCOP_HIT_COVER_CHANCE);
      if (!(S.wave && S.wave.mode === 'sniper')) panicCiviliansAt(ch.x, ch.z, 9);
      continue;
    } else if (!bossCh && ch.rocketTrooper && !ch.car) {
      // Rocket troopers are one-hit in sniper, three HP in driving levels; headshots hit for 2.
      ch.hp = Math.max(0, (ch.hp ?? 1) - (hit.damage ?? (hit.head ? 2 : 1)));
      if (ch.hp > 0) {
        S.hits++; S.streak++; hitAnyTarget = true; penetrateCount++;
        ch.kick = 1; ch.flinch = 1; S.mark = 1; S.markKind = 'good';
        spawnImpactFx(hit.point, 'good');
        addPopup(sc.x, sc.y - 14, `ROCKET TROOPER  ${ch.hp} HP LEFT`, 'good', 1.15);
        continue;
      }
    }
    if(!ch.sniperLayers&&!bossCh&&!isRocketActor(ch)&&!ch.car&&!vcopHit&&(hit.damage!=null||ch.hp!=null)){
      ch.hp=(ch.hp??1)-(hit.damage??1);
      if(ch.hp>0){S.hits++;S.streak++;hitAnyTarget=true;penetrateCount++;ch.kick=1;ch.flinch=1;S.mark=1;S.markKind='good';spawnImpactFx(hit.point,'good');addPopup(sc.x,sc.y-14,ch.hp+' HP LEFT','good',1);continue;}
    }
    if(ch.rpgBoss&&!ch.finalLaunched){ch.finalLaunched=true;launchIncomingRocket(ch,true);}
    ch.down = true; ch.dying = true; ch.dyingT = DYING_WINDOW; ch.deathFrozen = false; ch.coverMotion = null; ch.runPath = null;
    if (ch.role === 'contract') {
      // Stop the sprint in the same frame and drop at the hit spot.
      ch.contractRun = false;
      ch.contractRx = 0; ch.contractRz = 0;
      ch.walk = null; ch.off = 0; ch.panicT = 0; ch.panicKind = null;
      if (ch.rig) {
        placeRig(ch);
        ch.rig.root.visible = true;
        setAnim(ch.rig, 'Death');
      }
    }
    if (typeof onAllyDown === 'function') onAllyDown(ch);
    panicCiviliansAt(ch.x, ch.z, 10,ch.y);
    spawnImpactFx(hit.point, 'good');
    S.hits++;
    S.targetsDown++;
    if (ch.captor) S.captorsDown++;
    if (ch.car) wreckCarCrew(ch);
    if (ch.carGunner) detachDeadGunner(ch);
    const range = Math.hypot(ch.x - CAM_V.x, baseY + 1.0 - CAM_V.y, ch.z - CAM_V.z);
    S.bestShot = Math.max(S.bestShot, range);
    S.streak++;
    if (hit.head) S.heads++;
    penetrateCount++;
    hitAnyTarget = true;
    const mult = comboMult();
    const isContract = ch.role === 'contract';
    const isSniper = ch.role === 'sniper';
    // Virtua Cop area payoff: dropping a raider while it is aiming at you
    // (same DANGER window) pays a close-call bonus.
    const closeCall = !!(S.wave && S.wave.mode === 'vcop' && !isContract && isAimingAtPlayer(ch));
    const basePts = ch.role === 'boss' ? 350 : ch.role === 'subboss' ? 220 : isContract ? 450 : isSniper ? 280 : ch.captor ? 160 : 120;

    const rangeBonus = Math.round(range / 2);
    const headMult = hit.head ? 2 : 1;
    // penetration bonus: each extra target through adds +25% to that hit's payout
    const penMult = penetrateCount > 1 ? 1 + (penetrateCount - 1) * 0.25 : 1;
    const scenarioMult = S.wave && S.wave.scenarioMult ? S.wave.scenarioMult : 1;
    const vcopComboMult = vcopCombo > 1 ? 1 + (vcopCombo - 1) * 0.25 : 1;
    const pts = Math.round((basePts + rangeBonus) * headMult * mult * S.routeMult * penMult * scenarioMult * vcopComboMult * (closeCall ? 1.5 : 1));
    S.score += pts;
    const bonusT = 10.0;
    S.timeLeft = Math.min(S.timeMax * 2, S.timeLeft + bonusT);
    const zone = ch.car
      ? (hit.zone === 'wheel' ? 'WHEEL DOWN' : hit.zone === 'driver' ? 'DRIVER DOWN' : 'CAR DESTROYED')
      : hit.head ? 'HEADSHOT' : 'BODY HIT';
    const penTag = penetrateCount > 1 ? ` \u00b7 PEN x${penetrateCount}` : '';
    const tag = `${zone}  +${pts}  +${bonusT.toFixed(1)}s`
      + (mult > 1 ? `  x${mult.toFixed(2)}` : '')
      + penTag
      + (vcopCombo > 1 ? `  COMBO x${vcopCombo}` : '')
      + (closeCall ? '  CLOSE CALL x1.5' : '')
      + (S.targetsTotal > 1 ? `  (${S.targetsDown}/${S.targetsTotal})` : '');
    addPopup(sc.x, sc.y - 14 - (penetrateCount - 1) * 22, tag, 'good', 1.6);
    if (closeCall) addPopup(sc.x, Math.max(26, sc.y - 62 - (penetrateCount - 1) * 22), 'CLOSE CALL  x1.5', 'good', 1.8);
    if (isContract) addPopup(sc.x, Math.max(26, sc.y - 40 - (penetrateCount - 1) * 22), `CONTRACT ELIMINATED \u00b7 ${ch.name || 'target'}`, 'good', 2.1);
    if (isSniper) addPopup(sc.x, Math.max(26, sc.y - 40 - (penetrateCount - 1) * 22), 'SNIPER DOWN', 'good', 2.0);
    if (bossCh) addPopup(sc.x, Math.max(26, sc.y - 62 - (penetrateCount - 1) * 22), 'BOSS DOWN', 'good', 2.2);
    S.mark = 1; S.markKind = 'good';
    
    if (!ch.car) playDieSnd();
    if(ch.vest&&ch.vestMesh)ch.vestMesh.visible=false;
    if(ch.vest)detonateBarrel({x:ch.x,y:ch.y,z:ch.z,roadGroup:ch.roadGroup,radius:3.4,vest:true});
    if (ch.rocketTrooper) explodeRocketTrooper(ch);
  }

  if (S.wave && S.wave.hostageCount) tryRescueHostage();
  // A civilian hit costs health, but it must never swallow a cleared area: the
  // same shot can drop a civilian and the last target in line (for example the
  // contract), and finishWaveIfClear() is the only thing that advances the area.
  if (!finishWaveIfClear()) updateHud();
}

// ---------- input ----------
function setZoom(z) {
  if (S.arcadeView) return; // Virtua Cop sections are fixed-view crosshair play
  const nz = clamp(z, ZOOM_MIN, ZOOM_MAX);
  if (Math.abs(nz - S.zoom) < 0.001) return;
  S.zoom = nz;
  sfxTick();
}

function playDieSnd() {
  if (!dieSnd || S.muted) return;
  try {
    if (!dieSnd._boosted) dieSnd.volume = 1.0;
    dieSnd.currentTime = 0;
    dieSnd.play().catch(() => {});
  } catch (e) { /* ignore */ }
}

function setBrief(open) {
  briefOpen = !!open;
  if (ui.hudBrief) ui.hudBrief.hidden = !briefOpen;
  if (ui.briefBtn) {
    ui.briefBtn.setAttribute('aria-expanded', briefOpen ? 'true' : 'false');
    ui.briefBtn.textContent = briefOpen ? 'brief \u25be' : 'brief \u25b8';
  }
}
function toggleBrief() { setBrief(!briefOpen); }

function lockLandscapeFullscreen() {
  try {
    const coarse = S.touchMode || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
    if (!on || !coarse) return;
    if (screen.orientation && screen.orientation.lock) {
      const p = screen.orientation.lock('landscape');
      if (p && p.catch) p.catch(() => {});
    }
  } catch (e) { /* ignore */ }
}
function syncFullscreenLabels() {
  const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (ui.fsBtn) ui.fsBtn.textContent = on ? 'exit full' : 'full screen';
  if (ui.fsHudBtn) ui.fsHudBtn.textContent = on ? 'exit full' : 'full screen';
  if (on) lockLandscapeFullscreen();
  else { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ } }
  kickResize(160);
  setTimeout(resize, 360);
}
function toggleFullscreen() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ }
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      return;
    }
    const el = stageEl;
    if (!el) return;
    const go = () => {
      lockLandscapeFullscreen();
      kickResize(0);
      setTimeout(resize, 140);
      setTimeout(resize, 420);
    };
    if (el.requestFullscreen) {
      let p;
      try { p = el.requestFullscreen({ navigationUI: 'hide' }); }
      catch (e) { p = el.requestFullscreen(); }
      if (p && p.then) p.then(go).catch(() => { try { const q = el.requestFullscreen(); if (q && q.then) q.then(go).catch(() => {}); } catch (e) { /* ignore */ } });
      else go();
    } else if (el.webkitRequestFullscreen) { el.webkitRequestFullscreen(); go(); }
  } catch (e) { /* ignore */ }
}

function toggleMute() {
  S.muted = !S.muted;
  if (music) music.muted = S.muted;
  for(const report of Object.values(playerReports))for(const a of report.voices)a.muted=S.muted;
  if (dieSnd) dieSnd.muted = S.muted;

  for (const k in enemyShotPools) for (const a of enemyShotPools[k]) a.muted = S.muted;
  for(const a of explosionVoices)a.muted=S.muted;
  if (master) master.gain.value = S.muted ? 0 : 0.225;
  if (S.muted) stopMusic();
  else if (S.phase === 'playing' || S.phase === 'resolved') startMusic();
  if (ui.muteBtn) {
    ui.muteBtn.textContent = S.muted ? 'sound off' : 'sound on';
    ui.muteBtn.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
  }
}

function bindAimSettings(){
  const difficultyControls=Array.from(document.querySelectorAll('[data-difficulty]'));
  try{S.difficulty=normalizeDifficulty(localStorage.getItem('silent-vesper-difficulty'));}catch(e){S.difficulty='normal';}
  const syncDifficulty=()=>{for(const el of difficultyControls)el.value=S.difficulty;};
  for(const el of difficultyControls)el.addEventListener('change',()=>{
    S.difficulty=normalizeDifficulty(el.value);syncDifficulty();
    // Revoke existing grants immediately on a difficulty change. The next
    // frame gives the boss priority and recalculates the budget.
    for(const c of S.chars)releaseAimSlot(c);
    try{localStorage.setItem('silent-vesper-difficulty',S.difficulty);}catch(e){}
  });
  syncDifficulty();
  const controls=Array.from(document.querySelectorAll('[data-touch-offset]'));
  const labels=Array.from(document.querySelectorAll('[data-touch-offset-value]'));
  try{S.touchScopeOffset=touchOffset(localStorage.getItem('silent-vesper-touch-offset-em'));}catch(e){S.touchScopeOffset=TOUCH_OFFSET_DEFAULT;}
  const sync=()=>{
    for(const el of controls)el.value=String(S.touchScopeOffset);
    for(const el of labels)el.textContent=S.touchScopeOffset+' em';
  };
  for(const el of controls)el.addEventListener('input',()=>{
    S.touchScopeOffset=touchOffset(el.value);sync();
    try{localStorage.setItem('silent-vesper-touch-offset-em',String(S.touchScopeOffset));}catch(e){}
  });
  sync();
  document.getElementById('pause-hud-btn')?.addEventListener('click',()=>togglePause());
}
// Mouse capture: lock the pointer to the stage while playing so the crosshair
// cannot drift out of the window or land on the desktop mid-firefight.
function requestStagePointerLock() {
  if (!stageEl || S.touchMode || S.touchStick?.active) return;
  if (typeof stageEl.requestPointerLock !== 'function') return;
  if (document.pointerLockElement === stageEl) return;
  try {
    const req = stageEl.requestPointerLock();
    if (req && typeof req.catch === 'function') req.catch(() => {});
  } catch (e) { /* pointer lock unavailable */ }
}
function releaseStagePointerLock() {
  if (document.pointerLockElement && typeof document.exitPointerLock === 'function') {
    try { document.exitPointerLock(); } catch (e) { /* ignore */ }
  }
}
function bindEvents() {
  const isTouchPointer = (e) => e.pointerType === 'touch' || e.pointerType === 'pen';
  const interactiveTarget = (e) => {
    const t = e && e.target;
    return !!(t && t.closest && t.closest('button, .hud, .overlay, .pad'));
  };
  const enableTouch = () => {
    S.touchMode = true;
    if (stageEl) stageEl.classList.add('touch-mode');
  };
  if (S.touchMode && stageEl) stageEl.classList.add('touch-mode');
  let prevTouch,prevMouse;
  stageEl.addEventListener('pointerleave',()=>{prevMouse=null});
  document.addEventListener('pointerlockchange',()=>{prevMouse=null});
  const point = (e, forceTouch) => {
    const r = stageEl.getBoundingClientRect();
    const touch = forceTouch === true || isTouchPointer(e);
    if(touch){
      const em=parseFloat(getComputedStyle(stageEl).fontSize)||16;
      const aim=touchAimPoint(e.clientX,e.clientY,r,em,S.touchScopeOffset);
      if(S.wave?.mode==='sniper'){
        // Keep the chosen offset over the action and taper it at the lower edge.
        const y=e.clientY-r.top,offset=Math.min(r.height*.32,em*S.touchScopeOffset);
        const k=clamp((r.height-y)/(.23*r.height),0,1);
        aim.y=clamp(y-offset*k,2,r.height-2);
      }
      Object.assign(S.pointer,dragAim(S.pointer,aim,prevTouch,r,zoomGain(S.zoom,ZOOM_DEFAULT,S.arcadeView)));
      prevTouch=aim;
    }else{
      const locked=document.pointerLockElement===stageEl;
      Object.assign(S.pointer,desktopAim(S.pointer,e,r,locked,S.zoom,ZOOM_DEFAULT,S.arcadeView,prevMouse));
      prevMouse=locked?null:{x:e.clientX-r.left,y:e.clientY-r.top};
    }
  };
  function pressTouch(id, pos) {
    if (S.phase !== 'playing') return;
    if(canFlank()){
      const rect=stageEl.getBoundingClientRect();
      if(switchAtEdge(pos.clientX-rect.left,rect.width))return;
    }
    const action = touchPress(S.touchStick,id);
    if (action === 'aim') {
      prevTouch=null;point(pos,true);
      ensureAudio();
      S.touchStick.active=true; S.peekingTouch=true;
      syncPeekButtons();
    } else if (action === 'fire') beginTrigger(id);
  }
  function releaseTouch(id) {
    endTrigger(id);
    if (!touchRelease(S.touchStick,id)) return;
    S.touchStick.active=false; S.peekingTouch=false;
    syncPeekButtons();
  }
  document.addEventListener('mousemove', e=>{if(S.phase==='playing'&&document.pointerLockElement===stageEl&&!S.touchStick.active)point(e);});
  stageEl.addEventListener('pointermove', (e) => {
    if (S.phase !== 'playing') return;
    if (isTouchPointer(e)) {
      if (e.pointerId !== S.touchStick.primaryId) return;
      point(e,true);
      if(e.cancelable)e.preventDefault();
    } else if (!S.touchStick.active && document.pointerLockElement!==stageEl && !interactiveTarget(e)) point(e);
  });
  stageEl.addEventListener('pointerdown', (e) => {
    if (interactiveTarget(e)) return;
    if (S.phase === 'resolved' && S.resolveGate) {
      e.preventDefault();
      advanceResolvedOnInput();
      return;
    }
    if (S.phase !== 'playing') return;
    if (canvasEl && canvasEl.focus) canvasEl.focus({preventScroll:true});
    if (isTouchPointer(e)) {
      enableTouch();
      e.preventDefault();
      pressTouch(e.pointerId,e);
      try { stageEl.setPointerCapture(e.pointerId); } catch (_) {}
      return;
    }
    const locked=document.pointerLockElement===stageEl;
    if(!locked)point(e);
    if(e.button===0&&switchAtEdge(S.pointer.x,S.cssW)){e.preventDefault();return;}
    if(!locked)requestStagePointerLock();
    if(e.button===0) beginTrigger('mouse');
  });
  const onPointerLockChange = () => {
    const locked = document.pointerLockElement === stageEl;
    S.pointerLocked = locked;
    if (stageEl) stageEl.classList.toggle('pointer-locked', locked);
    if (!locked) S.mouseAim = null;
  };
  document.addEventListener('pointerlockchange', onPointerLockChange);
  document.addEventListener('pointerlockerror', onPointerLockChange);
  window.addEventListener('pointerup',e=>{if(e.button===0)endTrigger('mouse');});
  const endTouch = (e) => {
    // Releasing the shooting finger must not release the peek finger.
    releaseTouch(e.pointerId);
    try { if(stageEl.hasPointerCapture(e.pointerId)) stageEl.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) stageEl.addEventListener(ev,endTouch);
  if (!window.PointerEvent) {
    stageEl.addEventListener('touchstart',e=>{
      if(interactiveTarget(e)||S.phase!=='playing')return;
      enableTouch();
      if(e.cancelable)e.preventDefault();
      for(const t of e.changedTouches)pressTouch(t.identifier,t);
    },{passive:false});
    stageEl.addEventListener('touchmove',e=>{
      if(!S.touchStick.active||S.phase!=='playing')return;
      const t=Array.from(e.touches).find(t=>t.identifier===S.touchStick.primaryId);
      if(t)point(t,true);
      if(e.cancelable)e.preventDefault();
    },{passive:false});
    for(const event of ['touchend','touchcancel']) stageEl.addEventListener(event,e=>{
      for(const t of e.changedTouches)releaseTouch(t.identifier);
    });
  }
  stageEl.addEventListener('contextmenu', (e) => e.preventDefault());
  stageEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (S.phase === 'paused' || S.phase === 'loading') return;
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    setZoom(S.zoom * Math.exp(-dy * 0.0011));
  }, { passive: false });

  const isTypingTarget = (e) => {
    const t = e && e.target;
    return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable));
  };
  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if(e.target?.matches?.('[data-touch-offset], [data-difficulty]')&&k!=='Escape')return;
    const space = k === ' ' || k === 'Spacebar' || e.code === 'Space';
    // Keep Space inside the game for the whole session, including route /
    // transition screens: a held peek must never scroll the page or activate
    // a focused HUD button. Only real form fields keep native Space behaviour.
    if (space && !isTypingTarget(e)) e.preventDefault();
    if (S.phase === 'resolved' && S.resolveGate && (k === 'Enter' || space)) {
      advanceResolvedOnInput();
      e.preventDefault();
      return;
    }
    if (S.phase === 'route') {
      if (/^[1-2]$/.test(k)) { chooseRoute(S.routeOptions?.[Number(k)-1]); e.preventDefault(); }
      else if (k === 'Enter' && !e.target?.closest?.('[data-entry-route],button')) { chooseRoute(S.routeOptions?.[0]); e.preventDefault(); }
      return;
    }
    if (k === 't' || k === 'T') { toggleBrief(); e.preventDefault(); return; }
    if (space) {
      if (S.phase === 'playing') {
        ensureAudio();
        requestStagePointerLock();
        S.peekKey = true;
        syncPeekButtons();
      }
      return;
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      S.keys[k] = true;
      if (S.phase === 'playing') e.preventDefault();
      return;
    }
    if(S.phase==='playing'&&S.wave?.mode!=='sniper'&&['1','2','3','4'].includes(k)){selectWeapon(['pistol','smg','shotgun','dmr'][Number(k)-1]);e.preventDefault();return;}
    if (k === 'Enter' || k === 'f' || k === 'F') {
      if (S.phase === 'playing') { beginTrigger('key'); e.preventDefault(); }
      return;
    }
    if (k === '+' || k === '=') { setZoom(S.zoom * 1.12); return; }
    if (k === '-' || k === '_') { setZoom(S.zoom / 1.12); return; }
    if (k === 'p' || k === 'P' || k === 'Escape') {
      if (S.phase === 'playing' || S.phase === 'paused') { togglePause(); e.preventDefault(); }
      return;
    }
    if (k === 'm' || k === 'M') { ensureAudio(); toggleMute(); }
  });
  window.addEventListener('keyup', (e) => {
    if(['Enter','f','F'].includes(e.key))endTrigger('key');
    if (S.keys[e.key] !== undefined) S.keys[e.key] = false;
    if (e.key === ' ' || e.key === 'Spacebar' || e.code === 'Space') {
      if (!isTypingTarget(e)) e.preventDefault();
      S.peekKey = false;
      syncPeekButtons();
    }
  });
  window.addEventListener('blur', () => {
    S.keys = Object.create(null);
    releasePeekInputs();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && S.phase === 'playing') togglePause();
  });
  const onViewportChange = () => { kickResize(140); setTimeout(()=>{
    resize();
    if(S.touchMode&&S.watchView&&S.phase==='playing'&&!document.fullscreenElement)
      stageEl.scrollIntoView({block:'center',behavior:'instant'});
  },380); };
  window.addEventListener('resize', onViewportChange);
  window.addEventListener('orientationchange', onViewportChange);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', onViewportChange);
  try { if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', onViewportChange); } catch (e) { /* ignore */ }
  if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(stageEl);

  // clicks and moves inside the HUD must not aim or fire the rifle
  if (ui.hudLeft) {
    for (const evt of ['pointerdown', 'pointermove', 'click', 'dblclick', 'contextmenu']) {
      ui.hudLeft.addEventListener(evt, (e) => e.stopPropagation());
    }
  }
  if (ui.briefBtn) ui.briefBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleBrief(); });
  if (ui.fsBtn) ui.fsBtn.addEventListener('click', () => { ensureAudio(); toggleFullscreen(); });
  if (ui.fsHudBtn) ui.fsHudBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFullscreen(); });
  if (ui.fsFireBtn) {
    ui.fsFireBtn.addEventListener('pointerup',()=>endTrigger('pad'));
    ui.fsFireBtn.addEventListener('pointercancel',()=>endTrigger('pad'));
    // A second thumb on FIRE must never leak pointer/touch events to the stage
    // aim handlers; isolate every event phase on the button itself.
    for (const evt of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'touchend', 'click', 'contextmenu']) {
      ui.fsFireBtn.addEventListener(evt, (e) => e.stopPropagation(), { passive: false });
    }
    ui.fsFireBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ensureAudio();
      beginTrigger('pad');
    });
    ui.fsFireBtn.addEventListener('click', (e) => { e.preventDefault(); });
    ui.fsFireBtn.addEventListener('touchstart', (e) => {
      if (window.PointerEvent) return;
      e.preventDefault();
      ensureAudio();
      fire();
    }, { passive: false });
  }
  document.addEventListener('fullscreenchange', syncFullscreenLabels);
  document.addEventListener('webkitfullscreenchange', syncFullscreenLabels);

  document.querySelectorAll('[data-weapon]').forEach(b=>b.addEventListener('click',()=>{selectWeapon(b.dataset.weapon);b.blur();}));
  const pickedStage = () => {
    const v = ui.stageSelect ? parseInt(ui.stageSelect.value, 10) : 0;
    return Number.isNaN(v) ? 0 : clamp(v, 0, STAGE_COUNT - 1);
  };
  ui.startBtn.addEventListener('click', () => {
    if (!S.ready || S.phase === 'loading') return;
    ensureAudio();
    startSelectedStage(pickedStage());
    requestStagePointerLock();
  });
  for (const btn of document.querySelectorAll('[data-test-seed]')) {
    btn.addEventListener('click', () => {
      if (!S.ready) return;
      ensureAudio();
      const code = String(btn.dataset.testSeed || '').toUpperCase();
      S.seedStr = code;
      S.seed = hashSeed(code);
      for (const el of ui.seedShows) el.textContent = code;
      try { const url=new URL(location.href);url.searchParams.set('seed',code);history.replaceState(null,'',url); } catch (e) { /* ignore */ }
      syncStageSelect(code, 0);
      beginRun(code, 0);
      requestStagePointerLock();
    });
  }
  ui.againBtn.addEventListener('click', () => {
    if (!S.ready) return;
    const old = S.seedStr;
    let ns = randomSeed();
    while (ns === old) ns = randomSeed();
    const keep = pickedStage();
    S.seedStr = ns;
    for (const el of ui.seedShows) el.textContent = ns;
    S.seed = hashSeed(ns);
    syncStageSelect(ns, keep);
    beginRun(ns, keep);
    requestStagePointerLock();
  });
  ui.resumeBtn.addEventListener('click', () => togglePause());
  if (ui.menuBtn) ui.menuBtn.addEventListener('click', () => returnToMenu());
  if (ui.routeMenuBtn) ui.routeMenuBtn.addEventListener('click', () => returnToMenu());
  for(const button of document.querySelectorAll('[data-entry-route]'))button.addEventListener('click',()=>chooseRoute(button.dataset.entryRoute));
  ui.copyBtn.addEventListener('click', () => {
    const text = S.copyText || '';
    const done = () => { ui.copyBtn.textContent = 'copied'; };
    const fail = () => { ui.copyBtn.textContent = 'copy failed'; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fail);
    } else {
      fail();
    }
  });
  const firePad = (e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    if (canvasEl && canvasEl.focus) canvasEl.focus({ preventScroll: true });
    ensureAudio();
    fire();
  };
  if (window.PointerEvent) {
    ui.fireBtn.addEventListener('pointerdown', firePad);
    ui.fireBtn.addEventListener('click', (e) => e.preventDefault());
  } else {
    ui.fireBtn.addEventListener('click', firePad);
  }
  // Hold-to-peek buttons for touch / fullscreen; pointer capture keeps the
  // hold alive if the thumb drifts off the button.
  for (const btn of [ui.peekBtn, ui.fsPeekBtn]) {
    if (!btn) continue;
    for (const evt of ['pointermove', 'pointerup', 'pointercancel', 'click', 'contextmenu', 'touchmove']) {
      btn.addEventListener(evt, (e) => e.stopPropagation(), { passive: false });
    }
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      ensureAudio();
      if (canvasEl && canvasEl.focus) canvasEl.focus({ preventScroll: true });
      S.peekHold = true;
      syncPeekButtons();
      try { btn.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    const endPeek = (e) => {
      e.preventDefault();
      e.stopPropagation();
      S.peekHold = false;
      syncPeekButtons();
    };
    btn.addEventListener('pointerup', endPeek);
    btn.addEventListener('pointercancel', endPeek);
    btn.addEventListener('lostpointercapture', () => { S.peekHold = false; syncPeekButtons(); });
    btn.addEventListener('click', (e) => e.preventDefault());
    btn.addEventListener('touchstart', (e) => {
      if (window.PointerEvent) return;
      e.preventDefault(); e.stopPropagation();
      ensureAudio(); S.peekHold = true; syncPeekButtons();
    }, { passive: false });
    const endTouchPeek = (e) => {
      if (window.PointerEvent) return;
      e.preventDefault(); e.stopPropagation();
      S.peekHold = false; syncPeekButtons();
    };
    btn.addEventListener('touchend', endTouchPeek);
    btn.addEventListener('touchcancel', endTouchPeek);
  }
  if (ui.zoomInBtn) ui.zoomInBtn.addEventListener('click', () => { ensureAudio(); setZoom(S.zoom * 1.15); });
  if (ui.zoomOutBtn) ui.zoomOutBtn.addEventListener('click', () => { ensureAudio(); setZoom(S.zoom / 1.15); });
  ui.muteBtn.addEventListener('click', () => { ensureAudio(); toggleMute(); });
}

// ---------- HUD ----------
// Top-left carries ONLY the contract kill: a swatch-led description of the
// hidden contract target for this area (nothing else clutters the corner).
function renderTargets() {
  if (!ui.contractLine || !S.wave) return;
  const wave = S.wave;
  if(wave.airConvoy||wave.airSniper||wave.roadGunship||wave.mechanicalEncounter){
    ui.contractLine.textContent=wave.airConvoy?'AIR INTERCEPT · CONVOY':wave.airSniper?'AIR INTERCEPT · RIFLE':wave.roadGunship?'TAIL GUNSHIP':wave.bossName;
    if(!wave.airSniper){
      const machine=S.chars.find(c=>c.mechanicalBoss&&!c.machineSlot);
      if(machine&&!machine.down&&(S.wave.mode!=='sniper'||machine.bossHit))ui.contractLine.textContent+=' · '+(battlePhase(machine)+1)+'/3 · '+machine.hp+' HP';
    }
    return;
  }
  if (wave.mode === 'chase') {
    ui.contractLine.innerHTML = '<span class="ttext">CAR CHASE &middot; DRIVERS / TYRES / BACKUP</span>';
    return;
  }
  if(S.rail?.mode==="garage"){ui.contractLine.textContent="B3 · Meet your driver";return;}
  if(wave.arcadeLayout?.ion){
    ui.contractLine.textContent=wave.arcadeLayout.areas[S.road?.idx||0].name;
    return;
  }
  const office=wave.riverEvent&&S.relief?.index===0&&S.chars.find(c=>c.officeGuest&&c.isTarget);
  if(!office&&S.reliefTitle&&!S.relief.street){
    if(wave.riverEvent&&S.relief.index===2){
      ui.contractLine.textContent=S.reliefTitle+' · '+(
       S.waveRescued?'Hostage safe':'Hostage · captor headshot only');
      return;
    }
    ui.contractLine.textContent=S.reliefTitle+' · '+(S.relief.stages[S.relief.index]?.lanes?'SUV reinforcements':wave.hotelStages?'Suite reinforcements':'Rooftop reinforcements');
    return;
  }
  const targets=office?[office]:(wave.targetsInfo||[]).filter(t=>t.contract);
  if(!targets.length){ui.contractLine.innerHTML='<span class="ttext dim">no contract this area &mdash; clear the zone</span>';return;}
  ui.contractLine.innerHTML=targets.map(t=>{
    const ch=S.chars.find(c=>c.tag===t.tag);
    const title=ch?.escaped?'contract escaped':(!ch||ch.down)?'contract eliminated':t.name;
    // Imported missions can carry a label from before the rig was fitted.
    const appearance=describeAppearance(ch?.rig?.fittedCast || ch?.cast || t.cast);
    const chip=(hex,name)=>hex?`<i class="swatch" title="${name}" aria-label="${name}" style="background:${hex}"></i>`:'';
    const clothes=appearance.label.slice(appearance.gender.length+3+(appearance.hair?appearance.hair.length+2:0));
    return `<span class="contract-entry"><span class="ttext">${title} · ${appearance.gender}</span>
      ${appearance.hair?`<span class="ttext clue">${chip(appearance.hairHex,'Hair colour')}${appearance.hair}</span>`:''}
      <span class="ttext clue">${chip(appearance.clothingHex,'Clothing colour')}${clothes}</span><span class="tplace">${t.place}</span></span>`;
  }).join('');

}

function previewStage(idx) {
  const i = clamp(idx || 0, 0, STAGE_COUNT - 1);
  const order = S.runOrder && S.runOrder.length ? S.runOrder : runStageOrder(S.seed);
  const poolIdx = order[i];
  const def = STAGES[poolIdx];
  if (!def || !ui.contractNum) return;
  const road = stageRoute(S.seed, poolIdx, def.location, 'a').titles.join(' \u2192 ');
  ui.contractNum.textContent = `chapter ${i + 1} / ${STAGE_COUNT} \u00b7 ${road}`;
  if (ui.scenarioLine) ui.scenarioLine.textContent = `stage ${i + 1} \u00b7 ${def.title} \u00b7 ${def.place}`;
  if (ui.contractLine) ui.contractLine.innerHTML = `<span class="ttext dim">${def.title} &middot; ${def.place.split(' \u00b7 ')[0]}</span>`;
}

function syncStageSelect(seed, keepIdx) {
  const order = runStageOrder(seed);
  S.runOrder = order;
  const idx = clamp(keepIdx || 0, 0, STAGE_COUNT - 1);
  if (!ui.stageSelect) return;
  if (testScenarioForSeed(seed)) {
    ui.stageSelect.innerHTML = '<option value="0">test scenario (1 area)</option>';
    ui.stageSelect.value = '0';
    ui.stageSelect.disabled = true;
    if (ui.contractNum) ui.contractNum.textContent = 'test scenario \u00b7 1 level only';
    if (ui.contractLine) ui.contractLine.innerHTML = '<span class="ttext">single-area test seed</span>';
    return;
  }
  ui.stageSelect.disabled = false;
  let html = '';
  for (let i = 0; i < STAGE_COUNT; i++) {
    const d = STAGES[order[i]];
    html += `<option value="${i}">chapter ${i + 1} \u00b7 ${d.title} \u2014 ${d.place.split(' \u00b7 ')[0]}</option>`;
  }
  ui.stageSelect.innerHTML = html;
  ui.stageSelect.value = String(idx);
  previewStage(idx);
}

function galleryHudLine() {
  const c = S.contract;
  if (!c?.gallery || !c.waves?.length) return '';
  const railIdx = S.rail && Number.isInteger(S.rail.nextIdx) ? S.rail.nextIdx : null;
  const idx = clamp(railIdx != null ? railIdx : S.waveIdx, 0, c.waves.length - 1);
  const wave = c.waves[idx];
  const biome = String(wave?.locationTitle || wave?.location || 'area').toUpperCase();
  const place = String(wave?.vantage?.name || '').toUpperCase();
  if (S.rail?.fromWave && railIdx != null) {
    const fromBiome = String(S.rail.fromWave.locationTitle || S.rail.fromWave.location || 'area').toUpperCase();
    let line = `TRANSITION \u00b7 ${String(transferKind(S.rail.fromWave, wave)).toUpperCase()} \u00b7 ${fromBiome} \u2192 ${biome}`;
    if (place) line += ` \u00b7 ${place}`;
    return line;
  }
  let line = `GALLERY \u00b7 ${biome}`;
  if (place) line += ` \u00b7 ${place}`;
  const nextWave = c.waves[idx + 1];
  line += nextWave ? ` \u00b7 NEXT ${String(transferKind(wave, nextWave)).toUpperCase()}` : ' \u00b7 LOOP';
  return line;
}

function updateHud() {
  if (!ui.score) return;
  const c = S.contract;
  const waves = c ? c.waves.length : WAVES_PER_STAGE;
  const w = S.wave;
  const gallery = !!c?.gallery;
  const atIdx = clamp(S.rail && Number.isInteger(S.rail.nextIdx) ? S.rail.nextIdx : S.waveIdx, 0, Math.max(0, waves - 1));
  const vantage = w && w.vantage ? w.vantage.name : S.vantageName;
  const rng = w && w.rangeMin != null ? `${w.rangeMin}-${w.rangeMax}` : (c ? `${c.rangeMin}-${c.rangeMax}` : '');
  const modeW = S.rail && c ? c.waves[S.rail.nextIdx] : w;
  const modeTag = modeW && modeW.modeShort ? ` \u00b7 ${modeW.modeShort}` : '';
  ui.contractNum.textContent = gallery
    ? `transition gallery \u00b7 area ${atIdx + 1} / ${waves}`
    : c
      ? `chapter ${S.contractIdx + 1} / ${STAGE_COUNT} \u00b7 level ${(S.rail ? S.rail.nextIdx : S.waveIdx) + 1} / ${waves}${modeTag}`
      : `chapter 1 / ${STAGE_COUNT}`;
  if(S.operation)ui.contractNum.textContent='Nightfall · '+((S.historyLegs?.length||0)+1)+'/3 · '+(atIdx+1)+'/'+waves+modeTag;
  if (ui.scenarioLine) {
    ui.scenarioLine.hidden = !gallery;
    ui.scenarioLine.textContent = gallery ? galleryHudLine()
      : (c ? `${c.title}${w ? ' \u00b7 ' + w.vantage.name : ''} \u00b7 ${rng} m` : '');
  }
  renderTargets();
  if (ui.scenarioNote) {
    const note = S.wave ? S.wave.note : '';
    const hasContractWave = !!(S.wave && S.wave.targetsInfo && S.wave.targetsInfo.some((t) => t.contract));
    ui.scenarioNote.hidden = !note || hasContractWave;
    if (note && !hasContractWave) ui.scenarioNote.textContent = note;
  }
  ui.score.textContent = String(S.score);
  if (ui.combo) ui.combo.textContent = S.streak > 1 ? `x${comboMult().toFixed(2)}` : '';
  syncWeaponMenu();
  const numericRounds=specialWeapon()||currentMagSize()>12;
  let ammoHtml = numericRounds?(S.mag===Infinity?'∞':String(S.mag)):'';
  for (let i = 0; i < (numericRounds?0:currentMagSize()); i++) ammoHtml += `<i class="mk round${i < S.mag ? '' : ' spent'}"></i>`;
  ui.ammo.innerHTML = ammoHtml;
  if (ui.ammo.classList) ui.ammo.classList.toggle('reloading', S.reloadT > 0);
  let strikeHtml = '';
  for (let i = 0; i < MAX_HP; i++) strikeHtml += `<i class="mk strike${i < MAX_HP - S.strikes ? '' : ' spent'}"></i>`;
  ui.strikes.innerHTML = strikeHtml;
  if (ui.railStrip && c) {
    const at = S.rail ? S.rail.nextIdx : S.waveIdx;
    let h = '<span class="rail-k">areas</span>';
    for (let i = 0; i < waves; i++) {
      const cls = i < at ? 'done' : (i === at ? 'now' : '');
      h += `<i class="rail-node ${cls}"></i>`;
    }
    const nw = S.rail ? c.waves[S.rail.nextIdx] : (S.waveIdx + 1 < waves ? c.waves[S.waveIdx + 1] : null);
    const nextName = S.rail?.mode==="garage"?"B3 · Car park":w?.ionExit&&!S.rail?"choose lift exit":nw ? nw.vantage.name : decision(S.operation)?'choose route':'mission clear';
    h += `<span class="rail-next">${S.rail ? '\u2192 ' + nextName : 'next ' + nextName}</span>`;
    ui.railStrip.innerHTML = h;
  }
  updateTimeBar();
  updateReloadMeter();
}

function updateReloadMeter() {
  if (!ui.reloadMeter) return;
  const on = !!(S.wave && S.reloadT > 0 && (S.phase === 'playing' || S.phase === 'resolved'));
  ui.reloadMeter.classList.toggle('on', on);
  if (!on) return;
  const pct = clamp((1 - S.reloadT / RELOAD_TIME) * 100, 0, 100);
  const peeking = playerPeeking();
  ui.reloadMeter.classList.toggle('peeking', peeking);
  if (ui.reloadFill) ui.reloadFill.style.width = pct.toFixed(1) + '%';
  if (ui.reloadLabel) ui.reloadLabel.textContent = peeking
    ? `RELOADING ${Math.round(pct)}% - CANNOT FIRE YET`
    : `RELOADING ${Math.round(pct)}%`;
}

function updateTimeBar() {
  if (!ui.timebar) return;
  const total = S.timeMax || 96;
  const pct = clamp((S.timeLeft / total) * 100, 0, 100);
  ui.timebar.style.width = pct.toFixed(1) + '%';
  ui.timebar.classList.toggle('low', S.timeLeft < 15 && S.phase === 'playing');
  if (ui.timeNum) ui.timeNum.textContent = String(Math.max(0, Math.ceil(S.timeLeft)));
  if (ui.objectiveLine && S.wave) {
    let obj = '';
    const hostageLost = !!(S.wave.hostageCount && !S.waveRescued && !S.chars.some((c) => c.role === 'hostage' && !c.down && !c.escaped));
    if (S.wave.hostageCount) {
      const left = S.chars.filter((c) => c.captor && !c.down).length;
      obj = S.waveRescued ? 'HOSTAGE SAFE' : (hostageLost ? 'HOSTAGE LOST' : `RESCUE \u00b7 ${left} captor${left === 1 ? '' : 's'} left \u00b7 EXECUTE ${Math.ceil(S.hostageT)}s`);
    }
    if (S.wave.bomb) obj = (obj ? obj + ' \u00b7 ' : '') + (S.bombDone ? 'CHARGE CLEAR' : `CHARGE ${Math.ceil(S.bombT)}s`);
    if (S.wave.targetsInfo && S.wave.targetsInfo.some((t) => t.sniper)) {
      const aliveSnipers = S.chars.filter((c) => c.role === 'sniper' && !c.down && !c.escaped).length;
      if (aliveSnipers) obj = (obj ? obj + ' \u00b7 ' : '') + `SNIPER \u00d7${aliveSnipers}`;
    }
    const chief=S.chars.find(c=>c.sniperChief&&!c.bossBattle&&!c.pendingRoof&&!c.down&&!c.escaped);
    if(chief?.bossHit&&chief.sniperLayers)obj+=(obj?' · ':'')+'SNIPER COMMANDER · ARMOUR '+chief.sniperLayers.body+'/2';
    if (S.wave.bossBattle) {
      const boss = S.chars.find((c) => c.role === 'boss' && c.bossBattle && !c.down);
      if (boss&&(S.wave.mode!=='sniper'||boss.bossHit)) {
        if(boss.plate>0)obj='PLATE '+boss.plate+' · '+obj;
        if(boss.sniperLayers?.shared)obj+=' · ARMOUR '+boss.sniperLayers.body+'/2';
        else if(boss.sniperLayers)obj+=' · BODY '+boss.sniperLayers.body+' · HELMET '+boss.sniperLayers.helmet;
        else obj = (obj ? obj + ' \u00b7 ' : '') + `BOSS ${boss.hp == null ? boss.maxHp : boss.hp}/${boss.maxHp || (S.wave.mode === 'vcop' ? 30 : 10)} HP`;
        if(boss.mechanicalBoss)obj+=' · PHASE '+(battlePhase(boss)+1)+'/3';
        if (boss.bossPhaseTotal > 1) obj += ` \u00b7 PHASE ${Math.min(boss.bossPhaseTotal, (boss.bossPhaseIndex || 0) + 1)}/${boss.bossPhaseTotal}`;
      }
    }
    if (S.wave.mode && S.wave.mode !== 'sniper') {
      const rival=S.chars.find(c=>c.rival&&!c.ionBoss&&!c.down);
      const hint = S.wave.airConvoy||S.wave.airSniper||S.wave.roadGunship?S.wave.objectiveShort:rival?S.wave.bossName+' · '+rivals.find(r=>r.style===rival.rival).tell:S.wave.mountedGun?(S.wave.airborne.reverse?'AIR ESCAPE':'AIR PURSUIT')+' · HOLD FIRE · RELOAD IN COVER':S.wave.mechanicalEncounter?'TAP EDGES TO MOVE · CYAN ×2 · BREAK RED PODS':`VIRTUA COP \u00b7 section ${(S.road ? S.road.idx : 0) + 1}/${S.road ? S.road.stops.length : 3} \u00b7 crosshair \u00b7 close calls x1.5`;
      obj = obj ? hint + ' \u00b7 ' + obj : hint;
    }
    if(S.wave.arcadeLayout?.ion){
      const i=S.road?.idx||0;
      ui.contractNum.textContent=orchardStage(S.wave.arcadeLayout,i).replace('ION   ','ION Orchard · ').replace('MRT   ','Orchard MRT · ');
      ui.contractLine.textContent=S.wave.arcadeLayout.areas[i].name;
      obj=S.road?.push?'Moving up':S.road?.moving?S.wave.arcadeLayout.transitions[i]?.label:'Spare civilians · '+S.chars.filter(c=>c.isTarget&&!c.down&&!c.escaped&&c.roadGroup===i).length+' remaining';
    }
    if((S.operation==='haji'||S.operation==='chinatown')&&!S.civilianHit&&!S.road?.moving&&!S.road?.push)
      obj=obj.replace('Spare civilians','Protect civilians (+15s)');
    ui.objectiveLine.textContent = obj;
    if (ui.objectiveLine.classList) {
      ui.objectiveLine.classList.toggle('danger', !!(S.wave.bomb && !S.bombDone && S.bombT <= 12) || !!(S.wave.hostageCount && !S.waveRescued && (S.hostageT <= 10 || hostageLost)));
      ui.objectiveLine.classList.toggle('safe', !!((S.waveRescued && S.wave.hostageCount) || S.bombDone));
    }
  }
}

// ---------- resize ----------
let resizeKick = 0;
function kickResize(extraDelay) {
  resize();
  clearTimeout(resizeKick);
  resizeKick = setTimeout(() => {
    resize();
    if (extraDelay) setTimeout(resize, extraDelay);
  }, 80);
}
function resize() {
  if (!stageEl || !rendererW) return;
  const r = stageEl.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  // Keep the idle lens on the same part of the playfield after rotation.
  if(S.touchMode&&S.watchView&&!S.touchStick?.active&&S.cssW>1&&S.cssH>1){
    S.pointer.x*=r.width/S.cssW;
    S.pointer.y*=r.height/S.cssH;
  }
  S.cssW = Math.max(1, r.width);
  S.cssH = Math.max(1, r.height);
  S.stageEm=parseFloat(getComputedStyle(stageEl).fontSize)||16;
  S.dpr = dpr;
  const qc = qualityCaps(S.quality, S.touchMode);
  S.pointer.x = clamp(S.pointer.x, 2, Math.max(2, S.cssW - 2));
  S.pointer.y = clamp(S.pointer.y, 2, Math.max(2, S.cssH - 2));
  S.lensR = S.touchMode
    ? clamp(Math.min(S.cssW, S.cssH) * 0.30, 48, 200)
    : clamp(Math.min(S.cssW, S.cssH) * 0.36, 62, 240);

  canvasEl.width = Math.round(S.cssW * dpr);
  canvasEl.height = Math.round(S.cssH * dpr);

  rendererW.setPixelRatio(Math.min(window.devicePixelRatio || 1, qc.pixelRatio.world));
  rendererW.setSize(S.cssW, S.cssH, false);
  wideCam.aspect = S.cssW / S.cssH;
  applyWideFov();
  wideCam.updateProjectionMatrix();
  wideCam.updateMatrixWorld(true);

  const size = Math.round(S.lensR * 2);
  rendererL.setPixelRatio(Math.min(window.devicePixelRatio || 1, qc.pixelRatio.lens));
  rendererL.setSize(size, size, false);
  if (composerW) {
    composerW.setPixelRatio(Math.min(window.devicePixelRatio || 1, qc.pixelRatio.composerW));
    composerW.setSize(S.cssW, S.cssH);
  }
  if (composerL) {
    composerL.setPixelRatio(Math.min(window.devicePixelRatio || 1, qc.pixelRatio.composerL));
    composerL.setSize(size, size);
  }
  lensEl.style.width = size + 'px';
  lensEl.style.height = size + 'px';
  scopeCam.aspect = 1;
  scopeCam.updateProjectionMatrix();
}

// ---------- update ----------
const trafficFrustum=new THREE.Frustum(),trafficMatrix=new THREE.Matrix4(),trafficSphere=new THREE.Sphere(new THREE.Vector3(),3.6);
function trafficInView(p){
 trafficFrustum.setFromProjectionMatrix(trafficMatrix.multiplyMatrices(wideCam.projectionMatrix,wideCam.matrixWorldInverse));
 trafficSphere.center.set(p.x,(p.y||0)+.9,p.z);
 return trafficFrustum.intersectsSphere(trafficSphere);
}
function update(dt) {
  S.clock += dt;
  if(scene&&S.wave?.mode==="vcop")stepPlates(scene,S.chars,dt);
  S.fireCooldown=Math.max(-.1,S.fireCooldown-dt);
  syncWeaponMenu();

  if (S.phase === 'intro' || S.phase === 'over' || S.phase === 'route') {

    const t = S.clock;
    S.pointer.x = S.cssW * 0.5 + Math.sin(t * 0.13) * S.cssW * 0.15;
    S.pointer.y = S.cssH * 0.58 + Math.cos(t * 0.1) * S.cssH * 0.055;
  } else if (S.phase === 'playing') {
    const zoomSens = zoomGain(S.zoom,ZOOM_DEFAULT,S.arcadeView);
    const nudge = S.cssW * 0.3 * zoomSens * dt;
    if (S.keys.ArrowLeft) S.pointer.x -= nudge;
    if (S.keys.ArrowRight) S.pointer.x += nudge;
    if (S.keys.ArrowUp) S.pointer.y -= nudge;
    if (S.keys.ArrowDown) S.pointer.y += nudge;
    S.pointer.x = clamp(S.pointer.x, 2, S.cssW - 2);
    S.pointer.y = clamp(S.pointer.y, 2, S.cssH - 2);
  }

  const previousSector=S.reliefTitle;
  updateRelief(S,dt,spawnVcopHeli,DANGER_LEAD,fleetVehicle);
  if(previousSector!==S.reliefTitle)renderTargets();
  let roll = 0;
  if (S.rail) {
    const r = S.rail;
    r.t += dt;
    const k = clamp(r.t / r.dur, 0, 1);
    let camPos, yawDir;
    if(r.mode==='flyIn'){
      const p=aerialPose(S.wave.airborne,0),u=(1-k)**2;
      camPos=new THREE.Vector3(p.cam.x+43*u,p.cam.y+23*u,p.cam.z+61*u);
      yawDir=new THREE.Vector3(p.look.x,p.look.y,p.look.z).sub(camPos).normalize();
      roll=.045*Math.sin(k*Math.PI);r.fade=1-THREE.MathUtils.smoothstep(k,0,.14);
      S.waveT=0;
    }else if(r.mode==='cut'){
      const street=r.cinematic==='crossway';
      r.fade=THREE.MathUtils.smoothstep(k,.19,.44)*(1-THREE.MathUtils.smoothstep(k,.58,.87));
      if(k>=.5&&!r.switched){
        S.waveIdx=r.nextIdx;loadWave(S.contract.waves[r.nextIdx],{keepClock:false});
        S.rail=r;r.switched=true;
        if(startApproach(r))return;
      }
      camPos=(r.switched?r.toCam:r.start).clone();
      yawDir=r.switched?r.toLook.clone().sub(r.toCam):r.dir;
      if(r.cinematic==='pagoda'){
        // Walk to the native stairwell, cut below the pavement, descend to B1.
        if(!r.switched){
          const u=THREE.MathUtils.smoothstep(k,0,.48);
          camPos.addScaledVector(r.dir,7*u);
          camPos.y=r.start.y+.45*THREE.MathUtils.smoothstep(u,.58,.75);
          yawDir=r.dir.clone();yawDir.y-=.48*u;
        }else{
          const u=THREE.MathUtils.smoothstep(k,.5,1);
          camPos.z+=8.5*(1-u);camPos.y+=Math.max(0,7.5-8.5*u)*.48;
          yawDir.normalize();yawDir.y-=.35*(1-u);
        }
        r.fade=THREE.MathUtils.smoothstep(k,.385,.48)*(1-THREE.MathUtils.smoothstep(k,.52,.61));
      }
      if(street&&r.switched)camPos.y-=1.3*(1-THREE.MathUtils.smoothstep(k,.5,1));
    }else if(r.mode==='pickup'){
      const ease=(a,b)=>THREE.MathUtils.smoothstep(k,a,b);
      const land=ease(0,.46),board=ease(.44,.73),lift=ease(.74,1);
      const h=r.heli;
      h.position.set(-7+(1-land)*22,66.04+13*(1-land)+28*lift,(scene.userData.padZ??149.4)-16*(1-land)-21*lift);
      if(r.crossPickup)h.position.set(-5+(1-land)*17,10.4+12*(1-land)+25*lift,44-16*(1-land)-16*lift);
      h.rotation.z=.08*Math.sin(land*Math.PI);h.rotation.x=-.12*lift;
      if(h.userData.rotor)h.userData.rotor.rotation.y+=dt*34;
      if(h.userData.tailRotor)h.userData.tailRotor.rotation.x+=dt*49;
      const door=h.getObjectByName('door_RL');
      if(door)door.position.z=.42-.98*ease(.32,.46);
      const shade=scene.userData.padShade;
      if(shade)shade.material.opacity=.55*land*(1-lift);
      const seat=h.position.clone().add(new THREE.Vector3(-.27,1.65,0));
      camPos=r.start.clone().lerp(seat,board);
      const face=h.position.clone().add(new THREE.Vector3(0,1.45,0)).sub(camPos).normalize();
      yawDir=r.dir.clone().lerp(face,ease(0,.23)).lerp(new THREE.Vector3(-1,-.16,0),ease(.54,.72)).normalize();
      r.fade=ease(.79,.875)*(1-ease(.91,1));
      if(k>=.89&&!r.switched){
        h.removeFromParent();S.waveIdx=r.nextIdx;
        loadWave(S.contract.waves[r.nextIdx],{keepClock:false});
        S.rail=r;r.switched=true;
        if(startApproach(r))return;
      }
      if(r.switched){
        camPos=r.toCam.clone();yawDir=r.toLook.clone().sub(camPos).normalize();
      }
    }else if(r.mode==='garage'){
      const lift=Math.min(1,k/.56),walk=THREE.MathUtils.smoothstep(k,.435,.986);
      const deck=r.deck;
      if(lift<.54){
        r.doors(lift,true);
        camPos=r.start.clone().lerp(new THREE.Vector3(0,37.62,208.5),Math.min(1,lift/.345));
        yawDir=new THREE.Vector3(0,0,1);
      }else{
        deck.doors(lift,true);
        if(deck.car.userData.openDoor)deck.car.userData.openDoor.rotation.y=1.12*(1-THREE.MathUtils.smoothstep(walk,.97,1));
        camPos=deck.path.getPointAt(walk).add(deck.root.position);
        yawDir=new THREE.Vector3(0,-.36*Math.sin(Math.PI*Math.min(1,walk*1.5)),1);
        yawDir.x=.88*THREE.MathUtils.smoothstep(walk,.64,.92)*(1-THREE.MathUtils.smoothstep(walk,.92,1));
        if(k>=.97&&streamJob&&!streamJob.done)r.t=r.dur*.97;
        if(k>=1){
          S.waveIdx=r.nextIdx;loadWave(S.contract.waves[r.nextIdx],{keepClock:true});
          S.rail=r;S.chaseLaunch=2.4;S.boardingTime=.8;
          camPos=r.toCam.clone();yawDir=r.toLook.clone().sub(camPos);
        }
      }
    }else if(r.mode==='skyLift'){
      if(k>=.54&&!r.switched){
        S.waveIdx=r.nextIdx;loadWave(S.contract.waves[r.nextIdx],{keepClock:true});
        S.rail=r;r.switched=true;r.doors=glasshouse.cabin(scene,-16,66.13,149,-1);
      }
      r.doors(k);
      if(!r.switched){
        const t=clamp(k/.345,0,1);
        camPos=r.start.clone().lerp(new THREE.Vector3(0,37.62,208.5),t);
        camPos.x*=1-clamp(t*4,0,1);
        yawDir=new THREE.Vector3(0,0,1);
      }else{
        const t=clamp((k-.79)/.21,0,1);
        camPos=new THREE.Vector3(-16,67.75,149).lerp(r.toCam,t);
        yawDir=new THREE.Vector3(0,0,-1).lerp(r.toLook.clone().sub(r.toCam).normalize(),t);
      }
    }else if(r.mode==='intro'){
      camPos=r.toCam.clone();yawDir=r.toLook.clone().sub(camPos).normalize();
      r.fade=0;
    }else if(r.mode==='stream'){
      // One continuous rail through the shared host scene; the destination is
      // already visible through the open connector before we cross into it.
      const pose=r.stage.sample(k);
      if(pose.leg==='destination'&&!r.switched)activateSharedDestination(r);
      camPos=pose.cam;yawDir=pose.look.clone().sub(camPos);
      r.fade=0;
    }else{
      const pose=arrivalPose(r.set,r.braking?Math.min(k,.48):k);
      camPos=pose.cam;yawDir=pose.look.clone().sub(camPos);
      // One continuous shot: no fade to black at either end of the leg.
      r.fade=0;
    }
    CAM_V.copy(camPos);
    LOOK_V.copy(CAM_V).add(yawDir);
    S.camRoll = roll;
    if (wideCam) {
      wideCam.up.set(Math.sin(roll), Math.cos(roll), 0);
      wideCam.position.copy(CAM_V);
      wideCam.lookAt(LOOK_V);
      wideCam.updateMatrixWorld(true);
    }
    if(r.braking&&k>=.48){
      S.chaseElapsed=r.set.carStop.clock;
      scene.userData.chaseClock=S.chaseElapsed;
      for(const u of worldRef?.updaters||[])u(0,S.chaseElapsed);
      commitSharedTransition(r.desc,r.nextIdx,r.opts,r.fromWave,S.contract.waves[r.nextIdx],r.oldCam,r.oldLook,r.set,false);
      S.rail.parkedStop=r.set.carStop;
    }else if(k>=1){
      if(r.mode==='departure')beginArrival(r.nextIdx,r.opts,r.fromWave,r.oldCam,r.oldLook,r.toCam,r.toLook,!!r.set?.portal,r.arrivalSet||null);
      else if(r.mode==='stream'){if(!r.switched)activateSharedDestination(r);finishRail();}
      else finishRail();
    }
  } else if (S.wave?.airborne) {
    const p=aerialPose(S.wave.airborne,S.waveT||0);
    CAM_V.set(p.cam.x,p.cam.y,p.cam.z);LOOK_V.set(p.look.x,p.look.y,p.look.z);
    S.camRoll=0;
    if(wideCam){wideCam.up.set(0,1,0);wideCam.position.copy(CAM_V);wideCam.lookAt(LOOK_V);wideCam.updateMatrixWorld(true);}
  } else if (S.road && S.wave && S.wave.mode === 'vcop') {
    const rc = stepRoadCamera(dt);
    if (rc) {
      CAM_V.copy(rc.cam);
      LOOK_V.copy(rc.look);
      S.camRoll = rc.roll || 0;
      if (wideCam) {
        wideCam.up.set(Math.sin(S.camRoll), Math.cos(S.camRoll), 0);
        wideCam.position.copy(CAM_V);
        wideCam.lookAt(LOOK_V);
        wideCam.updateMatrixWorld(true);
      }
    }
  } else {
    if (S.hover && S.wave?.mode !== 'sniper') {
      const t = S.clock, h = S.hover;
      CAM_V.set(
        S.baseCam.x + Math.sin(t * h.speed) * h.ax,
        S.baseCam.y + Math.sin(t * h.speed * 1.9 + 0.7) * h.ay,
        S.baseCam.z + Math.cos(t * h.speed * 0.8) * h.az
      );
    } else {
      CAM_V.set(S.baseCam.x, S.baseCam.y, S.baseCam.z);
    }
    LOOK_V.set(S.baseLook.x, S.baseLook.y, S.baseLook.z);
    if(S.wave?.mode==='chase'&&S.driverLane){CAM_V.x+=S.driverLane;LOOK_V.x+=S.driverLane;}
    if(['ifv','heliv'].includes(S.wave?.mechanicalEncounter)){
      const enemy=S.chars.find(c=>c.mechanicalBoss);
      const shift=enemy?.phaseBlend||0;
      const lane=S.flank?S.flank*5.8:2.2*Math.sin(shift*Math.PI*.75);
      if(S.phase==='playing')S.flankX+=clamp(lane-S.flankX,-dt*12,dt*12);
      CAM_V.x+=S.flankX;
      CAM_V.y+=.65*shift+Math.abs(S.flankX)*.08;
      LOOK_V.y-=S.wave.mechanicalEncounter==='heliv'?shift*.65:0;
    }
    // visible on-rail push-in along the sight line over the wave (ease-out)
    if (S.phase === 'playing' && S.wave && S.wave.mode!=='chase' && S.wave.mode!=='sniper') {
      const dk = clamp(S.waveT / Math.max(1, S.wave.time), 0, 1);
      const drift = RAIL_WAVE_DRIFT * (1 - Math.pow(1 - dk, 2));
      const fx = LOOK_V.x - CAM_V.x, fy = LOOK_V.y - CAM_V.y, fz = LOOK_V.z - CAM_V.z;
      const fl = Math.hypot(fx, fy, fz) || 1;
      CAM_V.x += (fx / fl) * drift;
      CAM_V.y += (fy / fl) * drift;
      CAM_V.z += (fz / fl) * drift;
    }
    S.camRoll = 0;
    if (wideCam) {
      wideCam.up.set(0, 1, 0);
      wideCam.position.copy(CAM_V);
      wideCam.lookAt(LOOK_V);
      wideCam.updateMatrixWorld(true);
    }
  }
  if(!S.playerCover?.userData.parapet)positionPlayerCoverProp();
  // Player cover: holding Space / peek leans the camera out from the real
  // foreground prop; releasing tucks back in and reloads if rounds were spent.
  const peekNow = playerPeeking();
  if ((S.phase === 'playing' || S.phase === 'resolved') && S.wasPeeking && !peekNow
      && S.reloadT <= 0 && S.mag < currentMagSize()) startReload();
  S.wasPeeking = peekNow;
  const peekTarget = peekNow ? 1 : 0;
  S.peekVis += (peekTarget - S.peekVis) * Math.min(1, dt * (peekTarget ? 12 : 9));
  if (Math.abs(peekTarget - S.peekVis) < 0.002) S.peekVis = peekTarget;
  const coverShown = !!(S.wave && !S.rail && !(S.road && S.road.moving)
    && (S.phase === 'playing' || S.phase === 'resolved'));
  if(coverShown&&wideCam&&S.wave.mode==='vcop'){
    const delta=combatView().fov-wideCam.fov;
    if(Math.abs(delta)>.001){
      wideCam.fov+=delta*(Math.abs(delta)<.03?1:1-Math.exp(-dt*16));
      wideCam.updateProjectionMatrix();
    }
  }
  if(coverShown && S.wave.mode==='chase'&&!S.wave.airSniper&&!S.wave.airConvoy){
    CAM_V.x+=(S.wave.roadGunship?1.08:.77)*S.peekVis;CAM_V.y+=.14*S.peekVis;
    LOOK_V.x+=.22*S.peekVis;LOOK_V.y+=.10*S.peekVis;
    if(wideCam){wideCam.position.copy(CAM_V);wideCam.lookAt(LOOK_V);wideCam.updateMatrixWorld(true);}
  } else if (coverShown && !S.wave.mountedGun && (!S.wave.airSniper || S.wave.mode==='sniper') && S.peekVis > 0.001) {
    const fx = LOOK_V.x - CAM_V.x, fz = LOOK_V.z - CAM_V.z;
    const fl = Math.hypot(fx, fz) || 1;
    const rx = -fz / fl, rz = fx / fl;
    const amp = S.peekKind === 'pillar' ? PEEK_PILLAR_SHIFT : PEEK_BARRICADE_SHIFT;
    // Half the former full-peek displacement, with no backwards step
    // at the beginning or end of the sniper lean.
    const sniper=S.wave.mode==='sniper';
    const lat = S.peekSide * amp * (sniper ? .5*.68*S.peekVis : S.peekVis-.32);
    const rise = (S.peekKind === 'pillar' ? 0.22 : 0.32) * (sniper ? .5*.8*S.peekVis : S.peekVis-.2);
    // Lean over the fixed north lip before turning down the right-hand side.
    // The roof slab begins at z=140.8. A purely lateral lean crosses it.
    if(S.wave.ionSweep&&!S.wave.sweep){
      const over=.94*S.peekVis;
      CAM_V.z-=over;LOOK_V.z-=over;
    }
    CAM_V.x += rx * lat; CAM_V.z += rz * lat; CAM_V.y += rise;
    LOOK_V.x += rx * lat; LOOK_V.z += rz * lat; LOOK_V.y += rise;
    if (wideCam) {
      wideCam.position.copy(CAM_V);
      wideCam.lookAt(LOOK_V);
      wideCam.updateMatrixWorld(true);
    }
  }
  // Reserve room below the action for the finger. The camera was reset
  // above, so this pitch never accumulates between frames.
  if(coverShown&&S.touchMode&&S.wave.mode==='sniper'&&wideCam&&(S.wave.location==='glasshouse'||S.wave.sgFlight==='TROOF')){
    const margin=Math.min(S.watchView==="meridian"?.066:.095,.42*S.touchScopeOffset*(S.stageEm||16)/S.cssH);
    wideCam.rotateX(-Math.atan(2*margin*Math.tan(wideCam.fov*Math.PI/360)));
    wideCam.updateMatrixWorld(true);
  }
  if(S.playerCover?.userData.parapet)positionPlayerCoverProp();
  // recoil spring + heat cooldown
  stepRecoil(S.recoil, dt);
  S.recoilHeat = Math.max(0, S.recoilHeat - dt * RECOIL.heatDecay);
  const maxKick = Math.min(S.cssW, S.cssH) * 0.22;
  const kickLen = Math.hypot(S.recoil.x, S.recoil.y);
  if (kickLen > maxKick) {
    const f = maxKick / kickLen;
    S.recoil.x *= f; S.recoil.y *= f;
    S.recoil.vx *= 0.4; S.recoil.vy *= 0.4;
  }
  S.dir.copy(aimDir()).normalize();
  S.right.crossVectors(S.dir, UP_V).normalize();
  updateContractMarkDwell(dt);
  syncScopeCamera();
  S.rangeNow = computeRange();

  S.flash = Math.max(0, S.flash - dt * 7);
  S.hurt = Math.max(0, S.hurt - dt * 1.9);
  if (S.comboT > 0) {
    S.comboT = Math.max(0, S.comboT - dt);
    if (S.comboT === 0) { S.comboHits = 0; S.comboId = null; }
  }
  S.mark = Math.max(0, S.mark - dt * 3.4);
  if (S.banner) S.banner.t += dt;
  if (S.roundCallout) {
    S.roundCallout.t += dt;
    if (S.roundCallout.t >= S.roundCallout.life) S.roundCallout = null;
  }
  if (S.weatherInfo && S.weatherInfo.lightning && S.phase === 'playing') {
    S.lightningT -= dt;
    if (S.lightningT <= 0) {
      S.lightning = 1;
      S.lightningT = 5 + Math.random() * 7;
    }
  }
  S.lightning = Math.max(0, S.lightning - dt * 3.8);
  if (S.flashLight) S.flashLight.intensity = S.lightning * 2.6;
  if (scene && scene.fog && S.fogColorBase) {
    const l = S.lightning;
    scene.fog.color.setRGB(
      Math.min(1, S.fogColorBase.r + 0.18 * l),
      Math.min(1, S.fogColorBase.g + 0.22 * l),
      Math.min(1, S.fogColorBase.b + 0.28 * l)
    );
  }
  if (S.rainMesh && S.rainMesh.visible && S.weatherInfo && S.rainMesh.material) {
    S.rainMesh.material.opacity = S.weatherInfo.opacity * (1 + S.lightning * 1.8);
  }

  if (S.reloadT > 0) {
    S.reloadT -= dt;
    if (S.reloadT <= 0) {
      S.reloadT = 0;
      S.mag = currentMagSize();
      if(S.wave?.mode==='sniper')sfxBolt();
      updateHud();
    }
  }
  updateReloadMeter();

  if (worldRef && S.phase !== 'resolved') {
    if (!REDUCED) {
      for (const m of worldRef.decor) {
        m.rotation.y += dt * 0.28;
        m.rotation.x += dt * 0.11;
      }
      if(S.wave?.mode!=='chase')for (const u of worldRef.updaters || []) u(dt, S.clock);
    }
  }

  if (S.medkitGroup && S.medkitActive && !S.medkitDone) {
    S.medkitGroup.rotation.y += dt * 1.1;
    S.medkitGroup.position.y = S.medkitBaseY + Math.sin(S.clock * 2.4) * 0.08;
  }
  for (const [key,g] of Object.entries(S.walkGroups)) {
    if (S.chars.some(c => c.walk === key && !c.down && !c.escaped && c.isTarget && isAimingAtPlayer(c))) continue;
    const walkers=S.chars.filter(c=>c.walk===key&&!c.down&&!c.escaped);
    const civilianLane=walkers.length>0&&walkers.every(isAmbientCivilian);
    if(civilianLane){
      const lead=walkers[0],suite=key.startsWith('suite-');
      if(!g.pace){
        const k=lead.phase||0;
        g.pace=g.speed*(.94+.14*Math.sin(k*4.7));
        g.velocity=0;g.pause=(.5+.5*Math.cos(k*3.1))*(suite?2.7:1.2);
        g.bearing=lead.rigYaw??lead.faceY??0;
      }
      g.pause=Math.max(0,(g.pause||0)-dt);
      const heading=g.axis==='x'?g.dir*Math.PI/2:g.dir>0?0:Math.PI;
      // Turn toward the window during a pause and lead the next stride with the gaze.
      const goal=g.pause>.72?(suite?0:g.bearing):heading;
      g.bearing=wrapAngle(g.bearing+clamp(wrapAngle(goal-g.bearing),-3.6*dt,3.6*dt));
      for(const c of walkers)c.faceY=g.bearing;
      if(g.pause||Math.abs(wrapAngle(heading-g.bearing))>.23)continue;
      const left=Math.max(0,g.dir>0?g.max-g.pos:g.pos-g.min);
      const pace=g.pace*(1+.047*Math.sin(S.clock*2.1+(lead.phase||0)));
      g.velocity=Math.min(g.velocity+dt*1.75,pace,Math.sqrt(3.4*left));
      const advance=Math.min(left,dt*g.velocity);
      g.pos+=g.dir*advance;
      if(left-advance<.004){
        g.pos=g.dir>0?g.max:g.min;g.dir*=-1;g.velocity=0;
        g.pause=suite?1.4+Math.random()*3.4:.75+Math.random()*1.9;
        for(const c of walkers)c.activity=['look','phone','pause','talk'][Math.floor(Math.random()*4)];
      }
      continue;
    }
    if (g.pause>0){g.pause=Math.max(0,g.pause-dt);continue;}
    g.pos += g.speed * g.dir * dt;
    // Every lane takes a beat at its ends; armed patrols get a shorter, varied
    // pause so they do not march in lockstep.
    const lanePause=()=>key.startsWith('office-')?3+Math.random()*3:g.habits?habitTime(g.habits.hide):civilianLane?0.9+Math.random()*1.1:0.55+Math.random()*1.25;
    if (g.pos < g.min) { g.pos = g.min; g.dir = 1; g.pause=lanePause(); }
    if (g.pos > g.max) { g.pos = g.max; g.dir = -1; g.pause=lanePause(); }
  }

  if (S.phase === 'playing') {
    stepScheduledFlee();
    if(!S.rail){stepRoofReinforcements(dt);stepRoofLandingWave(dt);}
    stepAreaMode(dt);
  }
  if(S.wave?.mode==='chase'&&S.phase==='playing'){
      const rail=S.rail,k=rail?clamp(rail.t/rail.dur,0,1):1;
      let motion=rail?(rail.mode==='departure'?(rail.set?.carStop?carStopProgress(k).speed:1):rail.mode==='stream'?0:rail.set?.boarding?pullAway(k).speed:1):1;
      if(!rail&&(S.chaseLaunch||0)>0){
        // Ease the road up to speed after stepping into the parked car.
        const q=clamp(1-(S.chaseLaunch||0)/2.4,0,1);
        const merge=q*q*(3-2*q);
        motion*=merge;
        if(scene.userData.mergeRoad)scene.userData.mergeRoad.position.x=-7.15*(1-merge);
        S.chaseLaunch=Math.max(0,S.chaseLaunch-dt);
      }
      if(S.boardingTime!=null){
        S.boardingTime=rail?.set?.boarding?k:S.boardingTime+dt/6.5;
        if(S.boardingTime>=1.2)S.boardingTime=null;
      }
      S.chaseElapsed=rail?.set?.carStop?.clock??((S.chaseElapsed||0)+dt*motion);if(scene)scene.userData.chaseClock=S.chaseElapsed;if(S.phase==='playing'){stepChase(S,dt*motion,trafficInView);driveTraffic(S,dt*motion,fleetVehicle,chaseRoadPose,trafficInView);}for(const u of worldRef?.updaters||[])u(dt*motion,S.chaseElapsed);
  }
  for (const p of S.chars) {
    if (p.flinch > 0) p.flinch = Math.max(0, p.flinch - dt * 5);
    p.staggerT=Math.max(0,(p.staggerT||0)-dt);
    if(!p.down)for(const {o,i} of p.rig?.hitExpressions||[])o.morphTargetInfluences[i]=clamp(Math.max(p.flinch||0,p.staggerT>0?.48:0),0,1);
    if ((p.y || 0) < 0 && !p.surveyedRoof) p.y = 0;
    if(p.mechanicalBoss){updateMachine(p,S.wave,S.waveT||0,dt,CAM_V);continue;}
    if (p.car) {
      if(p.pendingChase)continue;
      if (!p.down) { /* stepChase already updates transforms and hit volumes */ }
      else {
        p.crashT = (p.crashT || 0) + dt;
        // Cars skip the skeletal death loop. End their own clear-screen gate.
        if(p.crashT>=.9){p.dying=false;p.dyingT=0;p.deathFrozen=true;}
        if (p.carMesh) {
          const side=p.crashSide||1;
          const t=p.crashT,kind=p.crashKind||'body';
          if(kind==='wheel'){
            p.carMesh.position.set(p.x+side*Math.min(17,t*t*3.7),(p.y||0)-.11*Math.min(1,t*3)+.04*Math.sin(t*22),p.z-t*7.8);
            p.carMesh.rotation.set(.05*Math.sin(t*13),(p.faceY||0)+side*Math.min(1.25,t*.65),side*Math.min(.25,t*.14));
            if(t<2.1&&(p.sparkT??0)<=0){const w=p.carMesh.userData.wheels.find(w=>w.damaged);if(w)spawnImpactFx(w.pivot.getWorldPosition(new THREE.Vector3()),'armor');p.sparkT=.13;}
          }else if(kind==='driver'){
            p.carMesh.position.set(p.x+side*Math.min(12,t*t*1.35),p.y||0,p.z-t*5.5);
            p.carMesh.rotation.set(.035*Math.sin(t*5),(p.faceY||0)+side*Math.min(.65,t*.24),side*Math.min(.10,t*.05));
            const d=p.carMesh.userData.driver;if(d)d.root.rotation.z=side*Math.min(.8,.2+t*.85);
          }else{
            p.carMesh.position.set(p.x+side*Math.min(18,t*t*4.2),(p.y||0)+Math.max(0,Math.sin(Math.min(1,t/1.35)*Math.PI))*1.3,p.z-t*7.0);
            p.carMesh.rotation.set(-Math.min(.45,t*.38),(p.faceY||0)+side*t*1.5,side*Math.min(1.45,t*.8));
          }
          p.sparkT=Math.max(0,(p.sparkT||0)-dt);
          for(const w of p.carMesh.userData.wheels)if(!w.damaged)w.spin.rotation.x-=dt*40;
          if(t>3.2)p.carMesh.visible=false;
        }
      }
      continue;
    }
    if (!p.motionPos) p.motionPos = {x:p.rig ? p.rig.root.position.x : p.x,z:p.rig ? p.rig.root.position.z : p.z};
    if (!p.down && p.coverMotion) stepCoverTransition(p,dt);
    if(p.role==='boss'&&!p.down&&p.rig?.rifle&&!p.mountedGunner)p.rig.rifle.visible=true;
    if (p.bossRetreatMove && !p.down) {
      // VCOP boss chase: while the rail camera sweeps after him, the boss
      // follows a walkable route around covers toward his next-section cover.
      const rm = p.bossRetreatMove;
      rm.t += dt;
      const k = clamp(rm.t / Math.max(0.01, rm.dur), 0, 1);
      const e = k; // full-speed sprint from room to room
      const dir = stepAlongPath(p, rm, e) || { dx: rm.x1 - rm.x0, dz: rm.z1 - rm.z0 };
      p.faceY = Math.atan2(dir.dx, dir.dz);
      if (p.rig) {
        animateCharacterMotion(p,dt);
        p.rig.root.position.set(p.x, p.y || 0, p.z);
        p.rig.root.rotation.x = 0;
        p.rig.root.rotation.z = 0;
        easeRigYaw(p, dt);
        if (p.rig.rifle) poseArmedArms(p.rig, dt, 0, p.kick);
        if(p.shotgunner)poseGuard(p,solveArm);
      sideVault(p);
      }
      if (k >= 1) {
        const last = rm.pts[rm.pts.length - 1];
        p.x = last.x; p.y = last.y || 0; p.z = last.z;
        p.bossRetreatMove = null;
        if(p.ionBoss){p.escaped=true;p.rig.root.visible=false;queueVcopReserveRelease(p.roadGroup);continue;}
        if (p.role === 'boss' && p.bossBattle && p.bossRetreating) {
          p.coverState = 'cover'; p.popUp = false; p.coverK = 1;
          p.y = Number.isFinite(p.coverY) ? p.coverY : (p.y || 0);
          p.hidden = true; p.sceneReady = false; p.popT = 1e9;
          if (p.rig && p.rig.root) {
            p.rig.root.visible = true;
            p.rig.root.position.set(p.x, p.y, p.z);
            setAnim(p.rig, 'Idle');
          }
        }
      }
      continue;
    }
    if (p.bossMove && !p.down) {
      const bm = p.bossMove;
      if(bm.delay>0)bm.delay=Math.max(0,bm.delay-dt);else bm.t+=dt;
      const k = clamp(bm.t / Math.max(0.01, bm.dur), 0, 1);
      const heading=stepAlongPath(p,bm,k);
      p.faceY=heading?Math.atan2(heading.dx,heading.dz):p.faceY;
      if (k >= 1) {
        const last = bm.pts[bm.pts.length - 1];
        p.x = last.x; p.y = last.y || 0; p.z = last.z;
        p.bossMove = null;
        // Reach the new cover, hide behind it for the boss hold bonus, then
        // stepAreaMode pops him back out with a fresh aim clock.
        duckIntoCover(p, 0.36 + Math.random() * 0.24);
      }
    }
    if (p.down) {
      if(p.vest){if(p.vestMesh)p.vestMesh.visible=false;if(p.escaped){p.rig.root.visible=false;continue;}}
      if(p.vaultPhase!=null){
        const L=S.wave?.arcadeLayout, floor=L&&vcopFloorAt(L,p.x,p.z,0);
        p.vaultFallY=floor?.y??0;
        const box=L&&vcopObstacleBoxes(L,vcopNavExtras()).find(o=>o.vaultTop&&Math.abs(o.y-p.vaultFallY)<.15&&Math.abs((p.x-o.x)*Math.cos(o.rot||0)-(p.z-o.z)*Math.sin(o.rot||0))<o.hw&&Math.abs((p.x-o.x)*Math.sin(o.rot||0)+(p.z-o.z)*Math.cos(o.rot||0))<o.hd);
        if(box)p.vaultFallY+=box.vaultTop;
        p.vaultPhase=null;
      }
      if(p.vaultFallY!=null)p.y=Math.max(p.vaultFallY,p.y-5*dt);
      if(S.wave?.mode==='chase'&&p.carGunner&&p.detached){
        if(p.corpseRoadZ==null){p.corpseRoadZ=Number.isFinite(p.deathRoadZ)?p.deathRoadZ:p.z;p.corpseLane=Number.isFinite(p.deathLane)?p.deathLane:p.x;p.corpseAge=0;}
        p.corpseAge+=dt;p.corpseRoadZ+=(S.wave.forwardChase?1:-1)*27.5*dt;
        const pose=S.wave.sgFlight&&window.sgLane?window.sgLane(p.corpseRoadZ,S.chaseElapsed,p.corpseLane):chaseRoadPose(p.corpseRoadZ,S.chaseElapsed||S.waveT,p.corpseLane,!!S.wave.forwardChase);
        p.x=pose.x;p.y=.025;p.z=pose.z;
        if(p.corpseAge>4||p.corpseRoadZ>85||p.corpseRoadZ<-140){if(p.rig)p.rig.root.visible=false;continue;}
      }
      if(p.rappel){p.rappelFallY=p.rappel.floor;p.rappel=null;p.rappelFallV=0;}
      if(p.rappelFallY!=null&&p.y>p.rappelFallY){p.rappelFallV=(p.rappelFallV||0)+9.8*dt;p.y=Math.max(p.rappelFallY,p.y-p.rappelFallV*dt);}
      p.peekHit=null;
      if (!p.dying && !p.deathFrozen) { p.dying = true; p.dyingT = DYING_WINDOW; }
      if (p.dying) {
        p.dyingT = Math.max(0, (p.dyingT || 0) - dt);
        if (p.dyingT <= 0) { p.dying = false; p.deathFrozen = true; }
      }
      if (p.rig && p.rig.root) {
        p.rig.root.position.set(p.x, p.y || 0, p.z);
        if (p.flinch > 0) {
          // Overkill rounds keep jolting the body while it drops.
          const f = Math.min(1, p.flinch);
          const fx = Math.sin(p.faceY || 0), fz = Math.cos(p.faceY || 0);
          p.rig.root.position.x -= fx * 0.17 * f;
          p.rig.root.position.z -= fz * 0.17 * f;
          p.rig.root.position.y += 0.045 * f;
          p.rig.root.rotation.x = -0.26 * f;
          p.rig.root.rotation.z = (p.flinchSide || 1) * 0.17 * f;
        } else {
          p.rig.root.rotation.x = 0;
          p.rig.root.rotation.z = 0;
        }
      }
      if (p.rig && !p.deathFrozen) {restorePeekPose(p.rig);if(p.rig.animName!=='Death')setAnim(p.rig,'Death');if(p.dying)p.rig.mixer.update(dt);}
      if (p.rig && p.rig.rifle) p.rig.rifle.visible = false;
      continue;
    }
    if(S.wave?.arcadeLayout?.street&&p.role==='civilian'&&S.road&&!p.escaped&&!p.panicKind&&p.rig){
      p.rig.root.visible=p.arcadeScene===S.road.idx||(S.road.moving&&p.arcadeScene===S.road.toIdx);
      if(!p.rig.root.visible)continue;
    }
    if (p.escaped || p.pendingChase || p.pendingRoof || (p.shotgunner&&!p.sceneReady&&!p.vcopEntering)) {if(p.rig)p.rig.root.visible=false;continue;}
    if(p.role==='contract'&&!p.down&&p.contractShelter)stepContractShelter(p,dt);
    if (p.role === 'contract' && p.contractRun && !p.down) {
      const sp = p.contractSpeed || 5.6;
      const step = sp * CHAR_SCALE * dt;
      if(p.contractPath) {
        p.contractPath.t += dt;
        const motion=stepAlongPath(p,p.contractPath,clamp(p.contractPath.t/p.contractPath.dur,0,1));
        if(motion){p.contractRx=motion.dx;p.contractRz=motion.dz;}
      } else { p.x += (p.contractRx || 0) * step; p.z += (p.contractRz || 0) * step; }
      p.faceY = Math.atan2(p.contractRx || 0, p.contractRz || 0);
      p.walk = null; p.off = 0; p.panicT = 0;
      _v2.set(p.x, (p.y || 0) + 1, p.z).project(wideCam);
      const gone = _v2.z < -1 || _v2.z > 1 || Math.abs(_v2.x) > 1.12 || Math.abs(_v2.y) > 1.12;
      p.contractRunT = (p.contractRunT || 0) + dt;
      // A round already in flight was aimed while the target was visible;
      // let it resolve against the trigger-pull snapshot before despawning.
      const pathDone=!p.contractPath||p.contractPath.t>=p.contractPath.dur;
      if (pathDone && (!S.shot || S.shot.resolved)) {
        despawnContractRunner(p);
        continue;
      }
    }
    if (p.escaping) {
      const ex = p.escapeX - p.x, ez = p.escapeZ - p.z;
      const ed = p.escapePath ? p.escapePath.len*(1-clamp(p.escapePath.t/p.escapePath.dur,0,1)) : Math.hypot(ex, ez);
      if (ed < 0.45) {
        p.escaping = false;
        p.escaped = true;
        if (p.rig) p.rig.root.visible = false;
        continue;
      }
      const escSpeed = p.escapeSpeed || 4.8;
      const step = Math.min(ed, escSpeed * CHAR_SCALE * dt);
      if(p.escapePath) { p.escapePath.t+=dt; stepAlongPath(p,p.escapePath,clamp(p.escapePath.t/p.escapePath.dur,0,1)); }
      else { p.x += (ex / ed) * step; p.z += (ez / ed) * step; }
      p.faceY = Math.atan2(ex, ez);
      if (p.rig) {
        animateCharacterMotion(p,dt);
        p.rig.root.position.set(p.x, p.y || 0, p.z);
        easeRigYaw(p, dt);
      }
      continue;
    }
    if (p.panicT > 0) {
      if(p.fleeDelay>0){p.fleeDelay-=dt;continue}
      // civilian panic: follow the planned door/stairs/lane path; nobody cowers
      p.panicT = Math.max(0, p.panicT - dt);
      if (p.panicKind !== 'flee') p.panicKind = 'flee';
      const path = Array.isArray(p.fleePath) && p.fleePath.length ? p.fleePath : null;
      if (path) {
        if (!(p.fleePathI >= 1)) p.fleePathI = 1;
        p.escapePace=Math.min(p.fleeSpeed||6.2,(p.escapePace??p.ped?.speed??0)+dt*10);
        let move = p.escapePace * CHAR_SCALE * dt;
        let guard = 0;
        while (move > 0 && guard++ < 8) {
          const wp = path[p.fleePathI];
          if (!wp) break;
          const dx = wp.x - p.x, dy = (wp.y || 0) - (p.y || 0), dz = wp.z - p.z;
          const dd = Math.hypot(dx, dz, dy);
          if (dd <= 0.08) { p.fleePathI++; continue; }
          const st = Math.min(move, dd);
          p.x += (dx / dd) * st; p.z += (dz / dd) * st; p.y = (p.y || 0) + (dy / dd) * st;
          p.faceY = Math.atan2(dx, dz);
          move -= st;
          if (st >= dd - 1e-4) p.fleePathI++;
        }
      } else {
        const dx = p.fleeX - p.x, dz = p.fleeZ - p.z;
        const dd = Math.hypot(dx, dz);
        if (dd > 0.2 && p.panicT > 0) {
          const sp = p.fleeSpeed || 6.2;
          const step = Math.min(dd, sp * CHAR_SCALE * dt);
          p.x += (dx / dd) * step; p.z += (dz / dd) * step;
          p.faceY = Math.atan2(dx, dz);
        }
      }
      const lay = S.wave && S.wave.arcadeLayout;
      let gone = !!(path && p.fleePathI >= path.length);
      if (!gone && !path) {
        if (p.fleeMode === 'door') gone = Math.hypot(p.fleeX - p.x, p.fleeZ - p.z) < 0.85;
        else if (p.fleeMode === 'edge' && lay) gone = Math.abs(p.x) >= (lay.sidewalkEdge || 10.2) + 0.3;
        else {
          _v2.set(p.x, (p.y || 0) + 1.0, p.z).project(wideCam);
          if (_v2.z < -1 || _v2.z > 1 || Math.abs(_v2.x) > 1.08 || Math.abs(_v2.y) > 1.08) gone = true;
        }
      }
      if(gone && p.fleeMode==='platform'){p.panicT=0;p.panicKind=null;p.fleePath=null;p.loiterWait=4;continue;}
      if (gone) {
        p.escaped = true;
        p.panicT = 0;
        p.panicKind = null;
        p.fleePath = null;
        if (p.rig) p.rig.root.visible = false;
        continue;
      }
      if (p.rig) {
        animateCharacterMotion(p,dt);
        p.rig.root.position.set(p.x, p.y || 0, p.z);
        easeRigYaw(p, dt, 20);
      }
      if (p.panicT <= 0) {
        p.panicKind = null;
        p.panicT = 0;
        p.fleePath = null;
        if (p.rig) setAnim(p.rig, 'Idle');
      }
      continue;
    }
    if(p.rappel&&p.rig){
      const r=p.rappel,rig=p.rig;
      restorePeekPose(rig);setAnim(rig,'Idle');
      rig.mixer.update(dt);
      rig.root.position.set(p.x,p.y||0,p.z);
      rig.root.rotation.y=r.yaw;
      rig.root.rotation.x=-.12*(1-r.landing);
      rig.root.rotation.z=.05*Math.sin(r.progress*Math.PI*4)*(1-r.landing);
      // Feet bend on touchdown, then the regular cover animation takes over.
      if(r.landing>0)applyCoverCrouch(p,r.landing*.5);
      poseRappelGrip(rig,r,p.height,r.progress,r.landing);
      p.motionPos={x:p.x,z:p.z};
      continue;
    }
    stepCivilianLoiter(p,dt);
    if(p.ped?.street)fadePedestrian(p);
    if (p.walk && !p.runT && !p.bossMove && !p.coverMotion) {
      const g = S.walkGroups[p.walk];
      if (g) {
        if (g.axis === 'x') { p.x = g.pos + (p.off || 0); p.z = g.fixedZ + (p.lateral || 0); }
        else { p.z = g.pos + (p.off || 0); p.x = g.fixedX + (p.lateral || 0); }
      }
    }
    if(p.carGunner&&!p.mountedGunner&&p.rig&&!p.down)setAnim(p.rig,'SitDown',{freeze:true});
    if (p.rig && !p.bossMove && p.pose === 'sit' && !p.walk && !p.contractRun && !p.coverMotion && !(p.runT > 0)) setAnim(p.rig,'SitDown',{freeze:true});
    const movingNow = animateCharacterMotion(p,dt);
    if (!movingNow && p.rig && p.rig.animName !== 'SitDown') setAnim(p.rig,idleAnimName(p),{rate:sniperHabit(p)?.rate||1});
    // armoured gunmen shoulder the rifle at the scope when taking aim, then
    // fire; a crouched or hidden enemy lowers the rifle and stops aiming
    let aimingNow = false;
    if (p.rig && p.rig.rifle) {
      const aiming = (!movingNow || p.shotgunner&&p.rushClose) && isAimingAtPlayer(p) && !(p.staggerT>0) && !p.hidden && p.role !== 'contract' && p.isTarget;
      aimingNow = aiming;
      if (aiming&&!p.holdingHostage) p.faceY = facePlayerY(p);
      // V5 rigs drive mount, arms and recoil through WeaponRig; the legacy
      // placeholder mount only runs if a non-V5 rig is ever returned.
      if (!p.rig.weaponRig && p.rig.aimQ) {
        p.rig.aimBlend = clamp(p.rig.aimBlend + (aiming ? 1 : -1) * dt * 5.5, 0, 1);
        p.rig.rifle.quaternion.copy(p.rig.slungQ).slerp(p.rig.aimQ, p.rig.aimBlend);
        p.rig.rifle.position.copy(p.rig.slungP).lerp(p.rig.aimP, p.rig.aimBlend);
      }
      p.kick = Math.max(0, (p.kick || 0) - dt * 5.5);
      if (!p.rig.weaponRig && p.kick > 0) p.rig.rifle.position.z -= p.kick * 0.12;
    }
    if (p.rig) {
      const rp = charHitXZ(p);
      const rigX = rp.x;
      const rigZ = rp.z;
      const crouchY = p.y || 0;
      if (p.isTarget && !p.holdingHostage && p.role !== 'contract' && !p.down && !movingNow && !p.coverMotion
          && !(sniperUnalerted() && !(p.role === 'boss' && p.bossBattle))) p.faceY = facePlayerY(p);
      p.rig.root.position.set(rigX, crouchY, rigZ);
      easeRigYaw(p, dt, isAmbientCivilian(p)?8:movingNow?24:11);
      p.rig.root.scale.setScalar(CHAR_SCALE);
      // Hit flinch: struck raiders reel back and tilt before settling, so every
      // non-lethal round on a multi-HP raider visibly registers.
      if (p.flinch > 0) {
        const f = Math.min(1, p.flinch);
        const fx = Math.sin(p.faceY || 0), fz = Math.cos(p.faceY || 0);
        p.rig.root.position.x -= fx * 0.17 * f;
        p.rig.root.position.z -= fz * 0.17 * f;
        p.rig.root.position.y += 0.045 * f;
        p.rig.root.rotation.x = -0.26 * f;
        p.rig.root.rotation.z = (p.flinchSide || 1) * 0.17 * f;
      } else {
        p.rig.root.rotation.x = 0;
        p.rig.root.rotation.z = 0;
      }
      // Crouched / behind-cover raiders stay physically in the scene (no
      // wholesale mesh hiding) — a pillar or low cover does the concealing.
      const crouchK = p.carGunner ? 0 : (p.hasCover && p.popCycle && p.coverState === 'cover' && !isPillarCover(p))
        ? clamp(p.coverK || 0, 0, 1) : 0;
      applyCoverCrouch(p,Math.max(crouchK,p.contractShelter?.crouch||0,p.holderId&&!p.escaping?p.hostageCrouch||0:0));
      if(p.galleryTask?.desk&&p.pose==='sit'&&!p.panicKind){
        const bones=p.rig.bones,t=S.waveT*p.galleryTask.rate+p.galleryTask.offset;
        for(const side of ['l','r']){
          const sign=side==='l'?1:-1;
          const tap=Math.sin(t*.93)>-.45?.015*Math.sin(14*t+sign):0;
          const palm=new THREE.Vector3(p.x+sign*.14,p.y+.948+tap,p.z-.49);
          solveArm(bones['upperarm_'+side],bones['lowerarm_'+side],bones['hand_'+side],palm,new THREE.Vector3(sign,-1,.3));
        }
      }
      applyPeekPose(p);
      // Seated window shooters pivot around the real rear bench, not a
      // standing root beside the vehicle. The final hit volumes follow bones.
      if(p.passenger||p.carGunner&&!p.mountedGunner&&p.seatAnchor&&!p.detached){
        const root=p.rig.root,pelvis=p.rig.bones.pelvis;
        root.rotation.set(0,p.seatYaw,p.seatTilt||0,'YXZ');
        if(pelvis){root.updateMatrixWorld(true);root.position.add((p.passenger?new THREE.Vector3(p.x,p.y+.81,p.z):p.seatAnchor.clone()).sub(pelvis.getWorldPosition(new THREE.Vector3())));root.updateMatrixWorld(true);}
      }
      if (p.rig.rifle) {
        if(p.mountedGunner)p.rig.rifle.visible=true;
        const pump=p.rig.weaponRig.current?.root.getObjectByName('PumpSlide');
        if(pump){p.pumpTime=Math.max(0,(p.pumpTime||0)-dt);pump.position.x=.26-.12*Math.sin(Math.PI*(p.pumpTime/.5));}
        if(p.shotgunner)p.rig.weaponRig.guard=p.shieldHP>0;
        poseArmedArms(p.rig, dt, p.shieldHP>0?1:aimingNow, p.kick, p.laserAim||wideCam.position);
        if(p.mountedGunner)p.rig.rifle.visible=false;
      }
      if(p.shotgunner)poseGuard(p,solveArm);
      sideVault(p);
      if(p.carGunner&&!p.hidden&&p.rig.bones.head&&p.rig.bones.spine_03){
        p.rig.root.updateMatrixWorld(true);
        const h=p.rig.bones.head.getWorldPosition(new THREE.Vector3()),t=p.rig.bones.spine_03.getWorldPosition(new THREE.Vector3());
        p.peekHit={head:h,torso:t,headR:.20,bodyR:.26,coverX:p.x,coverZ:p.z,coverY:p.y||0,coverTop:0,coverFront:0,coverWidth:0};
      }
    }
  }

  for(const h of S.chars.filter(c=>c.holderId&&!c.down&&!c.escaped&&!c.escaping)){
    const holder=S.chars.find(c=>c.id===h.holderId);
    if(h.pendingRoof)continue;
    if(holder&&!holder.down&&!holder.escaped){poseHostageGrip(holder.rig,h.rig);}
    else if(holder){freeLinkedHostage(h);}
  }

  if(S.phase!=='playing')for(const [ch,l] of sniperLasers)removeSniperLaser(ch,l);
  for (const e of S.effects) e.t += dt;
  S.effects = S.effects.filter((e) => {
    if (e.t >= e.life) {
      if (scene) scene.remove(e.mesh);
      if (e.mat) e.mat.dispose();
      return false;
    }
    const k = e.t / e.life;
    if (e.grow) e.mesh.scale.setScalar(0.5 + k * e.grow);
    if (e.mat) e.mat.opacity = 0.9 * (1 - k);
    return true;
  });
  for (const p of S.popups) p.t += dt;
  S.popups = S.popups.filter((p) => p.t < p.life);
  S.tracers=S.tracers.filter(tr=>{
    tr.t+=dt;
    if(tr.t>=tr.life){tr.mesh.removeFromParent();tr.mesh.geometry.dispose();tr.mat.dispose();return false;}
    const f=clamp(tr.t/tr.life,0,1), front=Math.min(1,f*4),back=Math.max(0,front-0.38-f*0.22);
    tr.mesh.scale.y=Math.max(0.001,(front-back)*tr.length);
    tr.mesh.position.copy(tr.from).addScaledVector(tr.dir,(front+back)*0.5*tr.length);
    tr.mat.opacity=1-f*f;
    return true;
  });
  for (const sh of S.shells) {
    sh.t += dt;
    sh.vy += 640 * dt;
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
    sh.rot += sh.spin * dt;
  }
  S.shells = S.shells.filter((sh) => sh.t < sh.life && sh.y < S.cssH + 40);

  if(S.triggerHeld!=null&&(S.weapon==='smg'||S.weapon==='machinegun')&&S.fireCooldown<=.00001&&playerPeeking()){S.autoFire=true;fire();S.autoFire=false;}
  if (S.shot) {
    const shot = S.shot;
    shot.t += dt;
    if (!shot.resolved && shot.t >= shot.travel) {
      shot.resolved = true;
      resolveShot();
      // First gunfire resolves before the contract bolts: a hit drops him on
      // the spot, a miss starts the sprint.
      if (shot.sniperReaction && S.phase === 'playing') sniperReactionOnShot();
    }
    if (shot.t > shot.travel + 0.45) S.shot = null;
  }

  if (S.phase === 'playing' && !S.rail) {
    S.waveT += dt;
    scene.userData.trainMotion?.tick(dt);
    if(S.contractLeaveT>0){S.contractLeaveT=Math.max(0,S.contractLeaveT-dt);if(S.contractLeaveT===0)for(const c of S.chars)if(c.role==='contract'&&!c.down&&!c.escaped)startContractFlee(c);}
    stepBarrels();
    stepVcopHelis(dt);stepIncomingRockets(dt);if(S.phase!=='playing')return;
    // Recheck after asynchronous reserve exits and after the final rail stop.
    if (S.phase === 'playing' && !S.shot) finishWaveIfClear();
    // safety net: if every captor is down but the rescue did not fire on the
    // killing shot (e.g. the round also clipped a bystander), free the hostage now
    if (S.wave && S.wave.hostageCount && !S.waveRescued) tryRescueHostage();
    // captors count down to executing the hostage; drop them before it ends
    if (S.wave && S.wave.hostageCount && !S.waveRescued
        && S.chars.some((c) => c.role === 'hostage' && c.holderId && !c.down && !c.escaped && !c.escaping)) {
      S.hostageT = Math.max(0, S.hostageT - dt);
      if (S.hostageT <= 10 && !S.hostageWarned && S.hostageT > 0) {
        S.hostageWarned = true;
        const hg = S.chars.find((c) => c.role === 'hostage' && !c.down);
        if (hg) {
          const sc = worldToScreen(_v.set(hg.x, (hg.y || 0) + hg.height + 0.5, hg.z));
          addPopup(sc.x, sc.y - 20, 'CAPTORS ARE ABOUT TO EXECUTE - 10s', 'bad', 2.2);
        }
        S.banner = { text: 'EXECUTION IN 10s', sub: 'drop every captor before the countdown ends', t: 0, life: 2.0, kind: 'bad' };
      }
      if (S.hostageT <= 0) {
        if(!practice&&!S.contract?.testMode)S.strikes++;
        S.streak = 0;
        sfxBad();
        if (S.strikes >= MAX_HP) {
          S.strikes = MAX_HP;
          S.banner = { text: 'HOSTAGE EXECUTED', sub: 'the captors ran out of patience', t: 0, life: 1.6, kind: 'bad' };
          updateHud();
          endRun();
        } else {
          if(S.wave.mode==='vcop'){for(const h of S.chars.filter(c=>c.role==='hostage'&&c.holderId&&!c.down)){h.down=true;h.holderId=null;}S.banner={text:'HOSTAGE LOST',sub:'Continue clearing the stage',t:0,life:1.5,kind:'bad'};updateHud();}
          else resetWave('HOSTAGE EXECUTED', 'the captors ran out of patience -1 HP, free them faster');
        }
        return;
      }
    }
    if (S.bombActive && !S.bombDone) {
      S.bombT = Math.max(0, S.bombT - dt);
      if (S.bombGlowMat) {
        const total = S.wave && S.wave.bomb ? S.wave.bomb.timer : 1;
        const pulse = 0.55 + 0.45 * Math.sin(S.clock * (6 + (1 - S.bombT / Math.max(1, total)) * 10));
        S.bombGlowMat.color.setRGB(1, 0.16 + 0.24 * pulse, 0.26 + 0.16 * pulse);
      }
      if (S.bombGroup) S.bombGroup.rotation.y = Math.sin(S.clock * 0.8) * 0.05;
      if (S.bombT <= 0) {
        S.bombActive = false;
        if(!practice&&!S.contract?.testMode)S.strikes++;
        S.streak = 0;
        S.hurt = 1;
        sfxBad();
        const b = S.wave.bomb;
        spawnImpactFx(new THREE.Vector3(b.x, b.y, b.z), 'bad');
        const sc = worldToScreen(_v.set(b.x, b.y + 0.4, b.z));
        addPopup(sc.x, sc.y - 18, 'CHARGE DETONATED  -1 HP', 'bad', 1.8);
        if (S.strikes >= MAX_HP) {
          S.strikes = MAX_HP;
          S.banner = { text: 'CHARGE DETONATED', sub: 'the charge went off - that was your last health', t: 0, life: 1.7, kind: 'bad' };
          updateHud();
          endRun();
        } else {
          resetWave('CHARGE DETONATED', 'the planted charge went off -1 HP');
        }
        return;
      }
      updateTimeBar();
    }
    // All three modes, both chase directions and every specialist share
    // difficulty-based slots. A boss preempts a regular; no queued actor can fire.
    syncWaitPeek();
    if(S.phase!=='playing')return;
    S.aimHandoff = stepAimHandoff(S.aimHandoff,dt);
    for (const c of S.chars) if (c.aimWait > 0) c.aimWait = Math.max(0, c.aimWait - dt);
    const aimChars = assignAimSlots(dt);
    if(S.wave?.mode==='vcop'&&aimChars.length)startCombatPanic();
    for(const c of aimChars){
      if(c.feintReady&&c.aimT>1&&c.aimT<(c.warningSpan||c.bossShootTime)-.38){
        c.feintReady=false;
        if(beginBossCoverShift(c))releaseAimSlot(c);
      }
    }
    const fired = stepAims(aimChars.filter(c=>c.aimSlot), dt);
    for (const ch of fired) {
      if (S.phase !== 'playing') break;
      if (!ch.aimSlot || !eligibleAim(ch,aimContext())) {
        ch.aimT= S.wave?.mode==='chase'?chaseAimSeconds(1):1;
        releaseAimSlot(ch);
        continue;
      }
      // Fire while the grant is still held, then release it so another
      // queued regular can begin aiming next frame. Pump and boss resets
      // preserve their specific weapon/phase cadence.
      const shotFired=enemyShoot(ch);
      if(shotFired)S.aimHandoff=recordAimHandoff(S.aimHandoff,S.wave?.mode);
      if(ch.shotgunner){
        
        ch.aimT=SHOTGUN_COOLDOWN;
        ch.aimWait=0;ch.fireT=.66;
      }else{
        if(ch.rpgBoss){ch.aimT=ch.aimAgain=rocketLockSeconds(ch,'sniper');ch.aimWait=.35;if(shotFired&&ch.hasCover&&!beginBossCoverShift(ch))duckIntoCover(ch,.4);}
        else if(ch.mechanicalBoss){if(shotFired)ch.machineCycle=(ch.machineCycle||0)+1;ch.aimT=ch.aimAgain=ch.bossShootTime;ch.aimWait=ch.machineEncounter==='pursuit'?.55:.85;}
        else if(ch.ionBoss){
          resetVcopAim(ch,true);
          if(shotFired){
            ch.salvos++;
            if(ch.rival==='pair'&&ch.salvos%2)ch.aimWait=.22;
            else if(!beginBossCoverShift(ch))duckIntoCover(ch,.8);
          }
        }
        else if(ch.role==='boss'&&ch.bossBattle){
          resetBossAim(ch);
          if(shotFired&&ch.rival){
            ch.salvos++;
            const action=rivalAction(ch);
            if(!ch.sniperLayers&&ch.rival==='guard'&&ch.salvos%3===0&&ch.plate<=0&&!ch.replated){
              ch.plate=2;ch.replated=true;duckIntoCover(ch,1.25);continue;
            }
            if(ch.rival==='pair'&&action==='duck'&&ch.bossPhaseIndex>0&&beginBossCoverShift(ch))continue;
            if(action==='follow'){ch.aimWait=.18;ch.aimT=S.wave?.mode==='vcop'?VCOP_BOSS_AIM:1.45-.12*(ch.bossPhaseIndex||0);}
            if(action==='shift'&&!beginBossCoverShift(ch)&&ch.hasCover)duckIntoCover(ch,.55);
            if(action==='duck'&&ch.hasCover)duckIntoCover(ch,.55);
          }
        }
        else if(S.wave?.mode==='vcop'){
          resetVcopAim(ch,true);
          if(shotFired&&!cycleLimit(ch)&&ch.hasCover&&!elevatedVcopGuard(ch))duckIntoCover(ch,.25+Math.random()*.3);
        }
        else{
          ch.aimWait=nextAimDelay(ch);
          ch.aimT=ch.aimAgain||(S.wave?.mode==='chase'?chaseAimSeconds(AIM_AGAIN):AIM_AGAIN);
          if(S.wave?.mode==='chase'){
            ch.chaseAimSpan=ch.aimT;
            if(shotFired&&!ch.mountedGunner)ch.duckT=Math.max(ch.duckT||0,ch.rocketChaseBoss?.42:1.0);
          }
        }
      }
      if(shotFired&&ch.hasCover&&(ch.carPost||ch.roofPost))duckIntoCover(ch,.8+Math.random()*.5);
      else if(shotFired)firedRound(ch);
      if(ch.shotgunner&&shotFired&&!ch.returning){ch.warningSpan=ch.aimT;continue;}
      releaseAimSlot(ch);
    }
    stepSuppressFire(dt);
    
    stepSniperLasers(dt);
    if (S.phase === 'playing') {
      let dangerKey = '';
      let anyDanger = false;
      let dangerSoon = 99;
      for (const c of S.chars) {
        if (!c.isTarget || c.down || c.escaped || c.hidden || c.role === 'contract') { c.inDanger = false; continue; }
        const d = isAimingAtPlayer(c);
        c.inDanger = d;
        if (d) { anyDanger = true; dangerKey += c.tag + ','; dangerSoon = Math.min(dangerSoon, c.aimT == null ? 99 : c.aimT); }
      }
      S.danger = anyDanger;
      S.dangerSoon = dangerSoon;
      if (dangerKey !== S.dangerKey) { S.dangerKey = dangerKey; renderTargets(); }
      if(!['braking','opening'].includes(scene.userData.trainMotion?.phase))S.timeLeft -= dt;
      updateTimeBar();
      if (S.timeLeft <= 0) {
        S.timeLeft = 0;
        if(!practice&&!S.contract?.testMode)S.strikes++;
        S.streak = 0;
        sfxBad();
        if (S.strikes >= MAX_HP) {
          S.strikes = MAX_HP;
          S.banner = { text: 'TIME UP', sub: 'the mission clock ran out', t: 0, life: 1.5, kind: 'bad' };
          updateHud();
          endRun();
        } else {
          S.timeLeft = Math.max(35, Math.round(S.timeMax * 0.45));
          resetWave('TIME UP', 'the mission clock ran out -1 HP, clock topped up');
        }
      }
    }
  } else if (S.phase === 'resolved') {
    if (!S.rail) {
      if (S.resolveWait) S.resolveWait = Math.max(0, S.resolveWait - dt);
      if (S.contract?.gallery) {
        galleryHold += dt;
        if (galleryHold >= 1.0) {
          if (S.transitionAction === 'stage') {
            galleryHold = 0;
            S.transitionAction = null; S.resolveGate = false;
            beginRun(S.seedStr, 0);
            return;
          }
          if ((!streamJob || streamJob.done) && S.railPrep && S.railPrep.done && !(S.chars && S.chars.some(c => c.dying))) {
            galleryHold = 0;
            advanceAfterResolve();
            return;
          }
        }
      }
      // Click-gated clears hold the stats card until the player advances;
      // timed actions (the TIME UP retry) keep the auto-countdown.
      if (!S.resolveGate) {
        S.transition -= dt;
        if (S.transition <= 0) advanceAfterResolve();
      }
    }
  }
}

// ---------- 2D scope overlay ----------
function drawReticle(g, lx, ly, R) {
  const col = 'rgba(238,230,198,0.9)';
  const dim = 'rgba(238,230,198,0.55)';
  g.save();
  g.translate(lx, ly);
  g.strokeStyle = dim;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-R, 0); g.lineTo(-4, 0);
  g.moveTo(4, 0); g.lineTo(R, 0);
  g.moveTo(0, -R); g.lineTo(0, -4);
  g.moveTo(0, 4); g.lineTo(0, R);
  g.stroke();
  g.strokeStyle = col;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-R, 0); g.lineTo(-R * 0.6, 0);
  g.moveTo(R * 0.6, 0); g.lineTo(R, 0);
  g.moveTo(0, R * 0.6); g.lineTo(0, R);
  g.stroke();
  g.fillStyle = dim;
  const step = R * 0.105;
  for (let i = 1; i <= 5; i++) {
    const d = step * i;
    if (d > R * 0.55) break;
    g.beginPath();
    g.arc(0, d, 1.7, 0, TAU);
    g.fill();
    if (d <= R * 0.4) {
      g.beginPath();
      g.arc(d, 0, 1.4, 0, TAU);
      g.arc(-d, 0, 1.4, 0, TAU);
      g.fill();
    }
  }
  g.fillStyle = 'rgba(255,122,90,0.95)';
  g.beginPath();
  g.arc(0, 0, 2, 0, TAU);
  g.fill();
  g.restore();
}

// Arcade warning sits at the actual weapon, not over the face. A tiny
// amber cue identifies active aim, changing to a red diamond and glow as
// the shot approaches. The damaging tracer itself is red.
function projectCombatMarker(position,w,h){
  if(dmrScope()){
    const v=position.clone().project(scopeCam);
    if(v.z>-1&&v.z<1&&Math.hypot(v.x,v.y)<1){
      const a=aimPoint();
      return position.set(2*(a.x+v.x*S.lensR)/w-1,1-2*(a.y-v.y*S.lensR)/h,v.z);
    }
  }
  return position.project(wideCam);
}
function drawArcadeThreat(g,ch,w,h){
  const p=rocketAim(ch)&&ch.machineLauncher?ch.machineLauncher.muzzle.getWorldPosition(new THREE.Vector3()):ch.mountedMuzzle?.clone()||ch.rig?.weaponRig?.muzzleWorld(new THREE.Vector3());
  const rp=charHitXZ(ch),v=projectCombatMarker(p||new THREE.Vector3(rp.x,(ch.y||0)+ch.height*.74,rp.z),w,h);
  if(v.z<=-1||v.z>=1)return;
  const x=(v.x*.5+.5)*w,y=(-v.y*.5+.5)*h;
  if(x<3||x>w-3||y<3||y>h-3)return;
  drawThreatAt(g,ch,x,y,h);
}
function drawThreatAt(g,ch,x,y,h){
  const {urgent,intensity,pulse}=arcadeThreatVisual(ch.aimT,aimDisplaySpan(ch));
  const scale=Math.max(.82,Math.min(1.4,h/700));
  const r=(urgent?14+intensity*8:8+6*clamp(1-(ch.aimT-1)/Math.max(.01,aimDisplaySpan(ch)-1),0,1))*scale,flash=REDUCED?.9:.38+.62*pulse;
  const color=warningRGB(ch.aimT,aimDisplaySpan(ch),rocketAim(ch));
  g.save();g.translate(x,y);
  g.shadowColor='rgba('+color+',.9)';g.shadowBlur=urgent?15+intensity*10:5;
  g.strokeStyle='rgba('+color+','+(urgent?flash:.68)+')';g.lineWidth=urgent?3.2:1.8;
  // Four open corners leave the actual weapon unobscured.
  for(let i=0;i<4;i++){g.save();g.rotate(i*Math.PI/2+Math.PI/4);g.beginPath();g.moveTo(-r*.55,-r);g.lineTo(0,-r);g.lineTo(r*.55,-r);g.stroke();g.restore();}
  if(urgent){g.fillStyle='rgba('+color+','+(.10+.23*flash)+')';g.beginPath();g.arc(0,0,r*.68,0,TAU);g.fill();g.fillStyle='rgba(255,232,205,'+flash+')';g.beginPath();g.arc(0,0,2.5,0,TAU);g.fill();}
  g.restore();
}

function drawContractReveal(g, x, y, s, ch) {
  g.save();

  g.translate(x, y - 10 * s); // tucked right above the head, not floating
  g.strokeStyle = 'rgba(255,214,110,0.95)';
  g.fillStyle = 'rgba(22,15,4,0.82)';
  g.lineWidth = 2;
  // diamond marker
  g.beginPath();
  g.moveTo(0, -7 * s); g.lineTo(5 * s, 0); g.lineTo(0, 7 * s); g.lineTo(-5 * s, 0); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,220,120,1)';
  g.font = 'bold ' + (7 * s) + 'px ui-monospace, "Courier New", monospace';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('◆', 0, 0);
  g.font = '600 ' + (6.5 * s) + 'px ui-monospace, "Courier New", monospace';
  g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 6;
  g.fillText('CONTRACT', 0, -13 * s);
  g.restore();
}

function drawHostageMarker(g, x, y, s, safe) {
  g.save();
  g.translate(x, y - 34 * s);
  const col = safe ? 'rgba(130,255,196,0.95)' : 'rgba(112,224,255,0.95)';
  const pulse = 0.72 + 0.28 * Math.sin(S.clock * 5);
  g.strokeStyle = safe ? col : `rgba(112,224,255,${pulse})`;
  g.fillStyle = 'rgba(6,16,26,0.82)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, -8 * s); g.lineTo(7 * s, 0); g.lineTo(0, 8 * s); g.lineTo(-7 * s, 0); g.closePath();
  g.fill(); g.stroke();
  g.font = `700 ${7 * s}px ui-monospace, "Courier New", monospace`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 6;
  g.fillStyle = col;
  g.fillText(safe ? 'SAFE' : 'HOSTAGE', 0, -18 * s);
  g.beginPath(); g.arc(0, 0, 15 * s, 0, TAU); g.stroke();
  g.restore();
}

function drawBombMarker(g, x, y, s, secs, done) {
  g.save();
  g.translate(x, y - 26 * s);
  const pulse = 0.62 + 0.38 * Math.sin(S.clock * (done ? 3 : 11));
  const col = done ? 'rgba(130,255,196,0.95)' : `rgba(255,76,92,${0.6 + 0.4 * pulse})`;
  g.strokeStyle = col;
  g.fillStyle = 'rgba(20,6,10,0.82)';
  g.lineWidth = 2;
  const b = 11 * s;
  g.beginPath();
  g.moveTo(0, -b); g.lineTo(b, 0); g.lineTo(0, b); g.lineTo(-b, 0); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = col;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${8 * s}px ui-monospace, "Courier New", monospace`;
  g.fillText(done ? 'CLEAR' : `${Math.ceil(secs)}s`, 0, 0);
  g.font = `700 ${7 * s}px ui-monospace, "Courier New", monospace`;
  g.fillText('CHARGE', 0, -19 * s);
  g.restore();
}

function drawMedkitMarker(g, x, y, s) {
  g.save();
  g.translate(x, y - 26 * s);
  const pulse = 0.72 + 0.28 * Math.sin(S.clock * 5);
  const col = `rgba(96,255,170,${pulse})`;
  g.strokeStyle = col;
  g.fillStyle = 'rgba(4,18,12,0.84)';
  g.lineWidth = 2;
  const b = 12 * s;
  g.beginPath();
  g.moveTo(0, -b); g.lineTo(b, 0); g.lineTo(0, b); g.lineTo(-b, 0); g.closePath();
  g.fill(); g.stroke();
  g.strokeStyle = '#9dffc9';
  g.lineWidth = 3.2 * s;
  g.beginPath();
  g.moveTo(-5 * s, 0); g.lineTo(5 * s, 0);
  g.moveTo(0, -5 * s); g.lineTo(0, 5 * s);
  g.stroke();
  g.fillStyle = '#c2ffdd';
  g.font = `700 ${7 * s}px ui-monospace, "Courier New", monospace`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('MEDKIT', 0, -19 * s);
  g.restore();
}

function drawDangerArrow(g,lx,ly,R,ang,secs,bounds,span,rocket){
  const {urgent,intensity,pulse}=arcadeThreatVisual(secs,span);
  const ax=Math.cos(ang),ay=Math.sin(ang),rad=R+22;
  const x=clamp(lx+ax*rad,20,bounds.w-20),y=clamp(ly+ay*rad,20,bounds.h-20);
  const flash=urgent?(REDUCED?.9:.30+.70*pulse):.95;
  g.save();g.translate(x,y);g.rotate(ang);
  const color=warningRGB(secs,span,rocket);
  g.shadowColor='rgb('+color+')';g.shadowBlur=urgent?10+intensity*12:4;
  g.fillStyle='rgba('+color+','+flash+')';
  g.strokeStyle=rocket?'#d9ffe4':urgent?`rgba(255,219,218,${flash})`:'#fff0a3';g.lineWidth=1.8;
  g.beginPath();g.moveTo(18,0);g.lineTo(-10,-11);g.lineTo(-4,0);g.lineTo(-10,11);g.closePath();g.fill();g.stroke();g.restore();
}

function drawArcadeCrosshair(g, x, y) {
  const pulse = 0.82 + 0.18 * Math.sin(S.clock * 6.5);
  const gap = 7, len = 15;
  const arms = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  g.save();
  g.lineCap = 'butt';
  g.strokeStyle = 'rgba(4,6,14,0.86)';
  g.lineWidth = 5;
  for (const [dx, dy] of arms) {
    g.beginPath();
    g.moveTo(x + dx * gap, y + dy * gap);
    g.lineTo(x + dx * (gap + len), y + dy * (gap + len));
    g.stroke();
  }
  g.strokeStyle = `rgba(255,244,214,${pulse})`;
  g.lineWidth = 2;
  for (const [dx, dy] of arms) {
    g.beginPath();
    g.moveTo(x + dx * gap, y + dy * gap);
    g.lineTo(x + dx * (gap + len), y + dy * (gap + len));
    g.stroke();
  }
  g.strokeStyle = 'rgba(255,255,255,0.14)';
  g.lineWidth = 1;
  g.beginPath(); g.arc(x, y, 27, 0, TAU); g.stroke();
  g.fillStyle = 'rgba(4,6,14,0.92)';
  g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill();
  g.fillStyle = `rgba(255,86,96,${0.86 + 0.14 * pulse})`;
  g.beginPath(); g.arc(x, y, 1.9, 0, TAU); g.fill();
  if (S.mark > 0) {
    const a = S.mark;
    g.strokeStyle = S.markKind === 'good' ? `rgba(160,236,186,${a})` : `rgba(255,122,122,${a})`;
    g.lineWidth = 2.5;
    const d = 12;
    g.beginPath();
    g.moveTo(x - d, y - d); g.lineTo(x - d * 0.45, y - d * 0.45);
    g.moveTo(x + d, y - d); g.lineTo(x + d * 0.45, y - d * 0.45);
    g.moveTo(x - d, y + d); g.lineTo(x - d * 0.45, y + d * 0.45);
    g.moveTo(x + d, y + d); g.lineTo(x + d * 0.45, y + d * 0.45);
    g.stroke();
  }
  g.restore();
}

function drawRoundCallout(g, w, h) {
  const c = S.roundCallout;
  if (!c) return;
  const life = c.life || 3.4;
  if (c.t >= life) return;
  const a = clamp(Math.min(1, c.t / 0.26) * Math.min(1, (life - c.t) / 0.55), 0, 1);
  if (a <= 0) return;
  const enter = 1 - Math.pow(1 - clamp(c.t / 0.32, 0, 1), 3);
  const size = clamp(Math.min(w * 0.098, h * 0.165), 32, 128) * (0.92 + 0.08 * enter);
  const kick = clamp(size * 0.16, 10, 17);
  const sub = clamp(size * 0.175, 10, 18);
  const cx = w / 2;
  const cy = h * 0.43;
  g.save();
  g.globalAlpha = a;
  const band = g.createLinearGradient(0, cy - size, 0, cy + size * 0.96);
  band.addColorStop(0, 'rgba(4,6,12,0)');
  band.addColorStop(0.24, 'rgba(4,6,12,0.68)');
  band.addColorStop(0.76, 'rgba(4,6,12,0.68)');
  band.addColorStop(1, 'rgba(4,6,12,0)');
  g.fillStyle = band;
  g.fillRect(0, cy - size, w, size * 1.96);

  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';

  g.font = `800 ${kick}px ui-monospace, "Courier New", monospace`;
  g.fillStyle = '#ffc27a';
  g.shadowColor = 'rgba(0,0,0,0.95)';
  g.shadowBlur = 8;
  g.fillText(String(c.kicker || '').toUpperCase(), cx, cy - size * 0.9);

  g.font = `900 ${size}px ui-monospace, "Courier New", monospace`;
  g.lineWidth = Math.max(4, size * 0.07);
  g.strokeStyle = 'rgba(8,5,2,0.94)';
  g.shadowColor = 'rgba(0,0,0,0.9)';
  g.shadowBlur = size * 0.15;
  g.strokeText(c.text, cx, cy);

  const fg = g.createLinearGradient(0, cy - size * 0.5, 0, cy + size * 0.5);
  fg.addColorStop(0, '#fff4d2');
  fg.addColorStop(0.52, '#ffd486');
  fg.addColorStop(1, '#e99a46');
  g.fillStyle = fg;
  g.shadowColor = 'rgba(255,150,58,0.78)';
  g.shadowBlur = size * 0.25;
  g.fillText(c.text, cx, cy);

  g.shadowColor = 'rgba(0,0,0,0.95)';
  g.shadowBlur = 8;
  g.font = `700 ${sub}px ui-monospace, "Courier New", monospace`;
  g.fillStyle = '#fff0d6';
  g.fillText(String(c.sub || '').toUpperCase(), cx, cy + size * 0.82);
  g.restore();
}

// End-of-level stats card: holds the screen while the next area streams in.
// Shown only for click-gated level clears; a click (advanceResolvedOnInput)
// starts the transition once the load is ready.
function drawResolveCard(g, w, h) {
  const stageClear = S.transitionAction === 'stage';
  const opts = S.routeOptions || [];
  const routeJobs = S.routeContracts || {};
  const routePreloadActive = stageClear && !!S.routePending && opts.length > 0;
  const routeLoadPending = routePreloadActive && !routeJobs[S.routePending]?.done;
  const settling = !stageClear && !!(S.chars && S.chars.some(c => c.dying));
  const hasNextWave = !!S.contract?.waves[S.waveIdx + 1];
  const loadPending = stageClear ? routeLoadPending
    : !!(settling || (streamJob && !streamJob.done) || (hasNextWave && (!S.railPrep || !S.railPrep.done)));
  const waveLoadPct = () => {
    if (settling) return 0;
    if (streamJob && !streamJob.done) return (streamJob.progress || 0) * 0.7;
    const rp = S.railPrep;
    if (rp && !rp.done) return 0.7 + 0.3 * Math.min(1, (rp.steps || 0) / 3);
    return 1;
  };
  const loadPct = stageClear
    ? (routePreloadActive ? opts.reduce((a, r) => a + (routeJobs[r]?.done ? 1 : (routeJobs[r]?.progress || 0)), 0) / opts.length : 1)
    : waveLoadPct();
  const waitFlash = (S.resolveWait || 0) > 0 && Math.floor(S.resolveWait * 6) % 2 === 0;
  const acc = S.shots ? Math.max(0, Math.min(100, Math.round((S.hits / S.shots) * 100))) : 0;
  const rows = [
    ['score', String(S.score)],
    ['accuracy', `${acc}%  (${S.hits}/${S.shots})`],
    ['headshots', String(S.heads || 0)],
    ['hostages', String(S.rescues || 0)],
    ['streak', String(S.streak || 0)],
  ];
  if (stageClear) {
    rows.splice(2, 0, ['time bonus', String(S.timeBonus || 0)]);
    rows.push(['strikes', `${S.strikes} / ${MAX_HP}`]);
  }
  const title = stageClear ? `${S.contract?.tag || 'STAGE'} CLEAR` : `LEVEL ${S.waveIdx + 1} CLEAR`;
  let foot = stageClear
    ? (routePreloadActive
        ? (routeLoadPending
            ? `${Math.round(loadPct * 100)}% · ROUTES PREPARING · CLICK TO CHOOSE`
            : 'ROUTES READY · CLICK TO CHOOSE')
        : (opts.length ? 'CLICK / ENTER TO CHOOSE ROUTE' : 'CLICK / ENTER TO CONTINUE'))
    : loadPending
      ? (waitFlash
          ? `${Math.round(loadPct * 100)}% · LOADING…`
          : `${Math.round(loadPct * 100)}% · NEXT AREA LOADING…`)
      : 'CLICK TO CONTINUE';
  if(stageClear&&decision(S.operation))foot='CLICK / ENTER TO CHOOSE ROUTE';
  if (S.contract?.gallery) {
    const total = S.contract.waves?.length || 1;
    foot = stageClear ? 'GALLERY LOOPING…' : `AUTO ADVANCE \u00b7 AREA ${Math.min(total, S.waveIdx + 1)} / ${total}`;
  }
  const fs = Math.min(w * 0.030, 26);
  const lh = fs * 1.55;
  const cardW = Math.min(w * 0.46, fs * 16);
  const cardH = rows.length * lh + fs * 3.6;
  const cx = w / 2, top = h * 0.40 - cardH / 2;
  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(6,10,17,0.86)';
  g.strokeStyle = 'rgba(157,214,235,0.35)';
  g.lineWidth = 1.5;
  g.beginPath();
  if (g.roundRect) g.roundRect(cx - cardW / 2, top, cardW, cardH, 10); else g.rect(cx - cardW / 2, top, cardW, cardH);
  g.fill(); g.stroke();
  g.font = `800 ${Math.round(fs * 0.95)}px ui-monospace, monospace`;
  g.fillStyle = '#9fe8ff';
  g.fillText(title, cx, top + fs * 1.15);
  g.strokeStyle = 'rgba(157,214,235,0.25)';
  g.beginPath(); g.moveTo(cx - cardW / 2 + 14, top + fs * 1.8); g.lineTo(cx + cardW / 2 - 14, top + fs * 1.8); g.stroke();
  g.font = `600 ${Math.round(fs * 0.8)}px ui-monospace, monospace`;
  const colL = cx - cardW * 0.36, colR = cx + cardW * 0.36;
  rows.forEach(([label, val], i) => {
    const y = top + fs * 2.5 + i * lh;
    g.textAlign = 'left'; g.fillStyle = '#b3c6cd'; g.fillText(label.toUpperCase(), colL, y);
    g.textAlign = 'right'; g.fillStyle = '#ffe9b8'; g.fillText(val, colR, y);
  });
  // loading bar sits between the last stat row and the footer; on stage
  // clears it is informational only — the click is ready immediately
  if (loadPending || (routePreloadActive && loadPct < 1)) {
    const bw = cardW * 0.72, bx = cx - bw / 2, by = top + cardH - fs * 1.9;
    g.fillStyle = 'rgba(157,214,235,0.16)';
    g.fillRect(bx, by, bw, fs * 0.4);
    g.fillStyle = '#86dceb';
    g.fillRect(bx, by, bw * Math.max(0.02, Math.min(1, loadPct)), fs * 0.4);
  }
  g.textAlign = 'center';
  g.font = `700 ${Math.round(fs * 0.78)}px ui-monospace, monospace`;
  g.fillStyle = loadPending && !stageClear ? 'rgba(179,198,205,0.75)' : '#ffd166';
  g.fillText(foot, cx, top + cardH - fs * 0.85);
  g.restore();
}

function drawFx() {
  if (!fx) return;
  const w = S.cssW, h = S.cssH;
  const g = fx;
  g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  if(canFlank()){
    g.save();
    g.lineWidth=3;g.lineJoin='round';
    for(const side of [-1,1]){
      const x=side<0?22:w-22,active=side===S.flank;
      const dir=active?-side:side;
      g.strokeStyle=active?'#ffd166':'#bdfaff';
      g.shadowColor='#09101b';g.shadowBlur=5;
      g.beginPath();g.moveTo(x-dir*5,h/2-11);g.lineTo(x+dir*5,h/2);g.lineTo(x-dir*5,h/2+11);g.stroke();
    }
    g.restore();
  }
  if (S.resolveGate && S.phase === 'resolved' && !S.rail) {
    drawResolveCard(g, w, h);
    // Every clear card is an interstitial: the sniper scope never overlays it.
    return;
  }
  if(S.rail){
    const r=S.rail,fade=clamp(r.fade||0,0,1);
    if(r.previousFrame&&fade>0){g.save();g.globalAlpha=fade;g.drawImage(r.previousFrame,0,0,w,h);g.restore();}
    else if(fade>0){g.fillStyle='rgba(4,8,15,'+fade+')';g.fillRect(0,0,w,h);}
    if(r.mode==='arrival'||r.mode==='departure'||r.mode==='stream'){
      g.fillStyle='rgba(8,13,20,.82)';g.fillRect(0,0,w,h*.035);g.fillRect(0,h*.895,w,h*.105);
      g.textAlign='center';g.textBaseline='middle';
      g.font='700 '+Math.min(23,w*.043)+'px ui-monospace, monospace';g.fillStyle='#d9f3fa';g.fillText(r.title,w/2,h*.925);
      g.font=Math.min(14,w*.029)+'px system-ui, sans-serif';g.fillStyle='#b3c6cd';g.fillText(r.sub,w/2,h*.965);
    }
    return;
  }
  if(S.road?.moving&&S.road.obstructed){const k=clamp(S.road.t/S.road.dur,0,1);g.fillStyle='rgba(5,9,16,'+Math.min(1,Math.sin(k*Math.PI)*1.8)+')';g.fillRect(0,0,w,h);return;}
  const ap = aimPoint();
  const lx = ap.x, ly = ap.y;
  const R = S.lensR;

  if (S.arcadeView&&!dmrScope()) {
    drawArcadeCrosshair(g, lx, ly);
  } else {
    g.save();
    g.beginPath();
    g.rect(0, 0, w, h);
    g.arc(lx, ly, R, 0, TAU, true);
    g.fillStyle = dmrScope()||S.watchView==='gallery'||S.watchView==='street'?'rgba(3,5,11,0.35)':'rgba(3,5,11,0.72)';
    g.fill('evenodd');
    g.restore();

    const ring = g.createRadialGradient(lx, ly, R * 0.95, lx, ly, R * 1.18);
    ring.addColorStop(0, 'rgba(0,0,0,0)');
    ring.addColorStop(0.5, 'rgba(0,0,0,0.42)');
    ring.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ring;
    g.beginPath();
    g.arc(lx, ly, R * 1.18, 0, TAU);
    g.fill();

    g.save();
    g.beginPath();
    g.arc(lx, ly, R, 0, TAU);
    g.clip();
    const vg = g.createRadialGradient(lx, ly, R * 0.62, lx, ly, R);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    g.fillStyle = vg;
    g.fillRect(lx - R, ly - R, R * 2, R * 2);
    drawReticle(g, lx, ly, R);
    if (S.mark > 0) {
      const a = S.mark;
      g.strokeStyle = S.markKind === 'good' ? `rgba(160,236,186,${a})` : `rgba(255,122,122,${a})`;
      g.lineWidth = 2.5;
      const d = 11;
      g.beginPath();
      g.moveTo(lx - d, ly - d); g.lineTo(lx - d * 0.45, ly - d * 0.45);
      g.moveTo(lx + d, ly - d); g.lineTo(lx + d * 0.45, ly - d * 0.45);
      g.moveTo(lx - d, ly + d); g.lineTo(lx - d * 0.45, ly + d * 0.45);
      g.moveTo(lx + d, ly + d); g.lineTo(lx + d * 0.45, ly + d * 0.45);
      g.stroke();
    }
    g.restore();

    g.lineWidth = 7;
    g.strokeStyle = 'rgba(2,3,6,0.95)';
    g.beginPath(); g.arc(lx, ly, R + 3, 0, TAU); g.stroke();
    g.lineWidth = 1.2;
    g.strokeStyle = 'rgba(150,170,200,0.42)';
    g.beginPath(); g.arc(lx, ly, R + 0.6, 0, TAU); g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = 'rgba(255,255,255,0.10)';
    g.beginPath(); g.arc(lx, ly, R - 3, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
    if (S.wave?.mode === 'sniper' && S.phase === 'playing') drawSniperScopeHud(g, w, h, lx, ly, R);
  }

  // Scope arrows point to threats outside the lens.
  if (!S.arcadeView && S.wave && (S.phase === 'playing' || S.phase === 'paused' || S.phase === 'resolved')) {
    for (const ch of S.chars) {
      if (!ch.isTarget || ch.down || ch.escaped || ch.hidden || ch.role === 'contract' || !isAimingAtPlayer(ch)) continue;
      const rp = charHitXZ(ch);
      const cy = (ch.y || 0) + (ch.height || 1.8) * 0.55;
      _v2.set(rp.x, cy, rp.z).project(scopeCam);
      const scopeFront = _v2.z > -1 && _v2.z < 1;
      const sdx = scopeFront ? _v2.x * R : 0;
      const sdy = scopeFront ? -_v2.y * R : 0;
      const scopeDist = Math.hypot(sdx, sdy);
      if (scopeFront && scopeDist < R - 2) continue; // already in the scope
      let dx, dy;
      _v2.set(rp.x, cy, rp.z).project(wideCam);
      if (_v2.z > -1 && _v2.z < 1) {
        dx = (_v2.x * 0.5 + 0.5) * w - lx;
        dy = (-_v2.y * 0.5 + 0.5) * h - ly;
      } else if (scopeFront) {
        dx = sdx; dy = sdy;
      } else {
        continue;
      }
      const ang = Math.hypot(dx, dy) > 1 ? Math.atan2(dy, dx) : -Math.PI / 2;
      drawDangerArrow(g, lx, ly, R, ang, ch.aimT, { w, h },aimDisplaySpan(ch),rocketAim(ch));
    }
  }

  for(const r of S.rockets||[]){
    if(r.delay>0||r.down)continue;
    const p=new THREE.Vector3(r.x,r.y,r.z);
    let q=p.clone().project(wideCam),x=(q.x*.5+.5)*w,y=(-q.y*.5+.5)*h;
    if(!S.arcadeView){const a=p.clone().project(scopeCam);if(a.z>-1&&a.z<1&&Math.hypot(a.x,a.y)<.95){x=lx+a.x*R;y=ly-a.y*R;}}
    if(q.z<=-1||q.z>=1)continue;
    x=clamp(x,23,w-23);y=clamp(y,36,h-24);
    g.save();g.strokeStyle='rgba(48,255,121,'+(.6+.4*Math.sin(S.clock*18)**2)+')';g.lineWidth=2.6;g.beginPath();g.arc(x,y,13,0,TAU);g.stroke();g.fillStyle='#87ffad';g.textAlign='center';g.font='bold 12px monospace';g.fillText('ROCKET '+Math.ceil(r.hp),x,y-19);g.restore();
  }

  // VCOP raiders and stage-final bosses show one continuous health bar above
  // their heads; the amber fill drains as rounds land and turns red in the last third.
  const hasBossBar = !!S.wave && S.chars.some(c=>c.role==='boss'&&(c.bossBattle||c.sniperChief)&&!c.pendingRoof&&!c.down);
  const hasRocketBars = !!(S.wave && S.chars.some((c) => (isRocketActor(c)||c.mountedGunner) && c.isTarget && !c.down && !c.escaped && c.maxHp > 0));
  if (S.wave && (S.wave.mode === 'vcop' || hasBossBar || hasRocketBars) && (S.phase === 'playing' || S.phase === 'paused' || S.phase === 'resolved')) {
    for (const ch of S.chars) {
      if (!ch.isTarget || ch.down || ch.escaped || ch.hidden || ch.role === 'contract') continue;
      if(S.wave.mode==='sniper'&&(ch.role!=='boss'||!ch.bossHit||ch.pendingRoof||!(ch.rig?.root.visible||ch.machineMesh?.visible)))continue;
      if (!(ch.maxHp > 0)) continue;
      const rp = charHitXZ(ch);
      projectCombatMarker(_v2.set(rp.x, (ch.y || 0) + ch.height + 0.34, rp.z),w,h);
      if (_v2.z <= -1 || _v2.z >= 1) continue;
      const sx = (_v2.x * 0.5 + 0.5) * w;
      const sy = (-_v2.y * 0.5 + 0.5) * h;
      if (sx < 20 || sx > w - 20 || sy < 18 || sy > h - 10) continue;
      const barW = ch.role === 'boss' ? 64 : 42, barH = 5;
      const x0 = Math.round(sx - barW / 2), y0 = Math.round(sy);
      if(ch.sniperLayers){
        const segments=ch.sniperLayers.shared?2:3;
        for(let i=0;i<segments;i++){
          g.fillStyle=(i===2?ch.sniperLayers.helmet:i<ch.sniperLayers.body)?(i===2?'#91daf5':'#ffd166'):'#383f46';
          g.fillRect(x0+i*barW/segments,y0,barW/segments-2,barH);
        }
        continue;
      }
      const frac = clamp((ch.hp == null ? 1 : ch.hp) / Math.max(1, ch.maxHp), 0, 1);
      g.fillStyle = 'rgba(6,4,14,0.78)';
      g.fillRect(x0 - 1, y0 - 1, barW + 2, barH + 2);
      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.fillRect(x0, y0, barW, barH);
      g.fillStyle = frac > 0.34 ? '#ffd166' : '#ff5a6a';
      g.fillRect(x0, y0, Math.max(frac > 0 ? 1 : 0, Math.round(barW * frac)), barH);
      if(ch.armorMax&&ch.armor>0){
        g.fillStyle='#c2ced9';g.fillRect(x0,y0,Math.ceil(barW*ch.armor/ch.armorMax),barH-1);
        g.fillStyle='#556576';for(let j=1;j<ch.armor;j++)g.fillRect(x0+Math.floor(j*barW/ch.armorMax),y0,1,barH-1);
      }
      if(ch.ionBoss){g.font='bold 11px monospace';g.textAlign='center';g.fillStyle='#fff';g.fillText('COMMANDER',sx,y0-4);}
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.fillRect(x0, y0, Math.round(barW * frac), 1);
    }
  }

  // Project the same weapon warning into the active view.
  if (S.wave && (S.phase === 'playing' || S.phase === 'paused' || S.phase === 'resolved')) {
    for (const ch of S.chars) {
      if (!ch.isTarget || ch.down || ch.escaped || ch.hidden || ch.role === 'contract') continue;
      // Enemies stay unmarked until they shoulder the rifle and start aiming;
      // the aim circle with its countdown appears only then.
      const danger = isAimingAtPlayer(ch);
      if (!danger) continue;
      if(S.arcadeView){drawArcadeThreat(g,ch,w,h);continue;}
      const rp=charHitXZ(ch);
      const weapon=ch.rig?.weaponRig?.muzzleWorld(new THREE.Vector3())||new THREE.Vector3(rp.x,(ch.y||0)+ch.height*.74,rp.z);
      const v=weapon.project(scopeCam);
      if(v.z>-1&&v.z<1&&Math.hypot(v.x*R,v.y*R)<R-5)drawThreatAt(g,ch,lx+v.x*R,ly-v.y*R,h);

    }
    for (const ch of S.chars) {
      if (ch.pendingRoof || ch.role !== 'contract' || ch.down || ch.escaped) continue;
      if (!ch.markRevealed) continue;
      const hy = (ch.y || 0) + ch.height + 0.04;
      const rp = charHitXZ(ch);
      _v2.set(rp.x, hy, rp.z).project(wideCam);
      let shown = false;
      if (_v2.z > -1 && _v2.z < 1) {
        const sx = (_v2.x * 0.5 + 0.5) * w;
        const sy = (-_v2.y * 0.5 + 0.5) * h;
        const inLens = Math.hypot(sx - lx, sy - ly) < R + 10;
        if (!inLens && sx > 16 && sx < w - 16 && sy > 28 && sy < h - 10) {
          drawContractReveal(g, sx, sy, 1, ch);
          shown = true;
        }
      }
      if (!shown) {
        _v2.set(rp.x, hy, rp.z).project(scopeCam);
        if (_v2.z > -1 && _v2.z < 1) {
          const dx = _v2.x * R;
          const dy = -_v2.y * R;
          if (Math.hypot(dx, dy) < R - 4) drawContractReveal(g, lx + dx, ly + dy, 1.25, ch);
        }
      }
    }
    for (const ch of S.chars) {
      if (ch.pendingRoof || ch.role !== 'hostage' || ch.down || ch.escaped) continue;
      const hy = (ch.y || 0) + ch.height + 0.18;
      const rp = charHitXZ(ch);
      let shown = false;
      _v2.set(rp.x, hy, rp.z).project(wideCam);
      if (_v2.z > -1 && _v2.z < 1) {
        const sx = (_v2.x * 0.5 + 0.5) * w;
        const sy = (-_v2.y * 0.5 + 0.5) * h;
        const inLens = !S.arcadeView && Math.hypot(sx - lx, sy - ly) < R + 10;
        if (!inLens && sx > 20 && sx < w - 20 && sy > 34 && sy < h - 12) {
          drawHostageMarker(g, sx, sy, 1, S.waveRescued);
          shown = true;
        }
      }
      if (!S.arcadeView && !shown) {
        _v2.set(rp.x, hy, rp.z).project(scopeCam);
        if (_v2.z > -1 && _v2.z < 1) {
          const dx = _v2.x * R;
          const dy = -_v2.y * R;
          if (Math.hypot(dx, dy) < R - 16) drawHostageMarker(g, lx + dx, ly + dy, 1.25, S.waveRescued);
        }
      }
    }
    if (S.wave.bomb) {
      const bp = S.wave.bomb;
      let shown = false;
      _v2.set(bp.x, bp.y + 0.65, bp.z).project(wideCam);
      if (_v2.z > -1 && _v2.z < 1) {
        const sx = (_v2.x * 0.5 + 0.5) * w;
        const sy = (-_v2.y * 0.5 + 0.5) * h;
        const inLens = !S.arcadeView && Math.hypot(sx - lx, sy - ly) < R + 10;
        if (!inLens && sx > 20 && sx < w - 20 && sy > 34 && sy < h - 12) {
          drawBombMarker(g, sx, sy, 1, S.bombT, S.bombDone);
          shown = true;
        }
      }
      if (!S.arcadeView && !shown) {
        _v2.set(bp.x, bp.y + 0.65, bp.z).project(scopeCam);
        if (_v2.z > -1 && _v2.z < 1) {
          const dx = _v2.x * R;
          const dy = -_v2.y * R;
          if (Math.hypot(dx, dy) < R - 12) drawBombMarker(g, lx + dx, ly + dy, 1.25, S.bombT, S.bombDone);
        }
      }
    }
    if (S.wave.medkit && !S.medkitDone && !S.wave.medkit.taken) {
      const mk = S.wave.medkit;
      let shown = false;
      _v2.set(mk.x, mk.y, mk.z).project(wideCam);
      if (_v2.z > -1 && _v2.z < 1) {
        const sx = (_v2.x * 0.5 + 0.5) * w;
        const sy = (-_v2.y * 0.5 + 0.5) * h;
        const inLens = !S.arcadeView && Math.hypot(sx - lx, sy - ly) < R + 10;
        if (!inLens && sx > 20 && sx < w - 20 && sy > 34 && sy < h - 12) {
          drawMedkitMarker(g, sx, sy, 1);
          shown = true;
        }
      }
      if (!S.arcadeView && !shown) {
        _v2.set(mk.x, mk.y, mk.z).project(scopeCam);
        if (_v2.z > -1 && _v2.z < 1) {
          const dx = _v2.x * R;
          const dy = -_v2.y * R;
          if (Math.hypot(dx, dy) < R - 12) drawMedkitMarker(g, lx + dx, ly + dy, 1.25);
        }
      }
    }
  }

  // Local aim rings and red sniper lasers replace the obstructive banner.
  if(S.shot?.pelletEnds?.length && S.shot.arcade){
    const shot=S.shot,age=shot.t,life=.24,alpha=clamp(1-age/life,0,1);
    if(alpha>0){
      g.save();g.globalCompositeOperation='lighter';
      const mx=w*.55,my=h*.94; // visible muzzle origin below crosshair
      for(const point of shot.pelletEnds){
        const v=point.clone().project(wideCam);
        if(v.z>1||v.z<-1)continue;
        const x=(v.x*.5+.5)*w,y=(-v.y*.5+.5)*h;
        const f=clamp(age/.095,0,1),tail=Math.max(0,f-.28);
        g.strokeStyle='rgba(255,198,116,'+(alpha*.72)+')';g.lineWidth=1.45;
        g.beginPath();g.moveTo(mx+(x-mx)*tail,my+(y-my)*tail);g.lineTo(mx+(x-mx)*f,my+(y-my)*f);g.stroke();
        if(f>.9){g.fillStyle='rgba(255,238,190,'+alpha+')';g.beginPath();g.arc(x,y,2.4,0,TAU);g.fill();}
      }
      g.restore();
    }
  } else if (S.shot && S.shot.endScreen) {
    const p = clamp(S.shot.t / S.shot.travel, 0, 1);
    const ox = S.shot.origin ? S.shot.origin.x : lx;
    const oy = S.shot.origin ? S.shot.origin.y : ly;
    g.save();
    g.globalCompositeOperation = 'lighter';
    let x0, y0, x1, y1;
    if (S.shot.arcade) {
      // full-screen crosshair tracer from the crosshair to the impact point
      x0 = ox; y0 = oy;
      x1 = S.shot.endScreen.x; y1 = S.shot.endScreen.y;
    } else {
      // scope: trail starts at the lens centre and stays clipped inside the lens
      x0 = lx; y0 = ly;
      x1 = S.shot.endScreen.x + (lx - ox); y1 = S.shot.endScreen.y + (ly - oy);
      g.beginPath();
      g.arc(x0, y0, S.shot.lensR || R, 0, TAU);
      g.clip();
    }
    const cx = x0 + (x1 - x0) * p;
    const cy = y0 + (y1 - y0) * p;
    const grad = g.createLinearGradient(x0, y0, cx, cy);
    grad.addColorStop(0, S.shot.arcade ? 'rgba(255,220,150,0.15)' : 'rgba(255,220,150,0)');
    grad.addColorStop(0.7, 'rgba(255,220,150,0.35)');
    grad.addColorStop(1, 'rgba(255,240,200,0.9)');
    g.strokeStyle = grad;
    g.lineWidth = S.shot.arcade ? 2.4 : 2;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(cx, cy);
    g.stroke();
    if (S.shot.arcade && p > 0.86) {
      g.fillStyle = `rgba(255,236,190,${(1 - p) * 4})`;
      g.beginPath(); g.arc(x1, y1, 4 + (p - 0.86) * 40, 0, TAU); g.fill();
    }
    g.restore();
  }

  // Enemy tracers are real 3D streaks; casings remain a HUD effect.
  for (const sh of S.shells) {
    const a = clamp(1 - Math.pow(sh.t / sh.life, 2), 0, 1);
    g.save();
    g.translate(sh.x, sh.y);
    g.rotate(sh.rot);
    g.globalAlpha = a;
    g.fillStyle = '#e8bd6a';
    g.fillRect(-4, -1.5, 8, 3);
    g.fillStyle = 'rgba(255,245,215,0.8)';
    g.fillRect(2, -1.5, 2, 3);
    g.restore();
  }

  g.save();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const p of S.popups) {
    const k = p.t / p.life;
    const a = clamp(1 - k * k, 0, 1);
    const px = clamp(p.x, 70, w - 70);
    const py = clamp(p.y - k * 22, 30, h - 20);
    const size = p.kind === 'good' ? 16 : 13;
    g.font = `700 ${size}px ui-monospace, "Courier New", monospace`;
    g.fillStyle = p.kind === 'good'
      ? `rgba(160,236,186,${a})`
      : (p.kind === 'bad' ? `rgba(255,122,122,${a})` : `rgba(232,224,196,${a})`);
    g.shadowColor = 'rgba(0,0,0,0.9)';
    g.shadowBlur = 6;
    g.fillText(p.text, px, py);
  }
  g.restore();

  if (S.banner && S.banner.t < S.banner.life) {
    const b = S.banner;
    const k = b.t / b.life;
    const a = clamp(Math.min(1, k * 8) * Math.min(1, (1 - k) * 4), 0, 1);
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 26px ui-monospace, "Courier New", monospace';
    g.fillStyle = b.kind === 'good' ? `rgba(160,236,186,${a})` : `rgba(255,122,122,${a})`;
    g.shadowColor = 'rgba(0,0,0,0.9)';
    g.shadowBlur = 10;
    g.fillText(b.text, w / 2, h * 0.2);
    g.font = '600 13px ui-monospace, "Courier New", monospace';
    g.fillStyle = `rgba(236,229,205,${a})`;
    g.fillText(b.sub, w / 2, h * 0.2 + 26);
    g.restore();
  }
  drawRoundCallout(g, w, h);

  if (S.flash > 0) {
    g.fillStyle = `rgba(255,220,170,${S.flash * 0.15})`;
    g.fillRect(0, 0, w, h);
  }
  if (S.lightning > 0) {
    g.fillStyle = `rgba(185,215,255,${S.lightning * 0.2})`;
    g.fillRect(0, 0, w, h);
  }
  if (S.hurt > 0) {
    const a = S.hurt;
    const hv = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
    hv.addColorStop(0, 'rgba(255,30,50,0)');
    hv.addColorStop(1, `rgba(255,30,50,${0.5 * a})`);
    g.fillStyle = hv;
    g.fillRect(0, 0, w, h);
  }

  const kickPx = Math.hypot(S.recoil.x, S.recoil.y);
  const magLine = specialWeapon()?PLAYER_WEAPONS[S.weapon].label.toUpperCase()+' '+(S.mag===Infinity?'∞':S.mag) : S.reloadT > 0 ? 'MAG -- RELOADING IN COVER' : S.mag <= 0 ? 'MAG EMPTY - TAKE COVER' : `MAG ${S.mag}/${currentMagSize()}`;
  const lines = [
    `RNG ${S.rangeNow ? Math.round(S.rangeNow) + ' m' : '---'}`,
    dmrScope()?'DMR · 2×':S.arcadeView ? 'CROSSHAIR \u00b7 NO SCOPE' : `ZOOM ${S.zoom.toFixed(1)}x`,
    magLine,
  ];
  if (kickPx > 2) lines.push(`RECOIL ${Math.min(99, Math.round(kickPx / 2.4))}%`);
  if (S.wave && !S.rail) {
    const sideWord = S.peekSide >= 0 ? 'right' : 'left';
    const kindWord = S.playerCoverLabel || (S.peekKind === 'car' ? 'car' : 'barricade');
    if (playerPeeking()) lines.push(`PEEKING \u00b7 ${kindWord} ${sideWord}`);
    else if (S.phase === 'playing') lines.push(`IN COVER \u00b7 ${S.touchMode ? 'hold SCREEN' : 'hold SPACE'} \u00b7 ${kindWord} ${sideWord}`);
  }
  g.save();
  g.font = '600 12px ui-monospace, "Courier New", monospace';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0,0,0,0.92)';
  g.shadowBlur = 5;
  let ty = h - 14 - (lines.length - 1) * 16;
  for (const line of lines) {
    const warn = line.indexOf('RELOADING') >= 0 || line.indexOf('COVER') >= 0 || line.indexOf('PEEK') >= 0 || line.indexOf('RECOIL') >= 0;
    g.fillStyle = warn ? 'rgba(255,190,120,0.92)' : 'rgba(236,229,205,0.86)';
    g.fillText(line, 16, ty);
    ty += 16;
  }
  g.restore();
}

// ---------- render loop ----------
function render() {
  const showScope = dmrScope() || S.phase === 'playing' && !S.rail && !S.arcadeView;
  if(lensEl){
    lensEl.style.display=showScope||S.wave?.mode==='vcop'?'block':'none';
    lensEl.style.opacity=showScope?'1':'0';
  }
  if (rendererW && scene) {
    scene.userData.renderBay?.(wideCam);
    scene.userData.renderOrchard?.(scene,wideCam,S.chaseElapsed||0);
    if (composerW) composerW.render();
    else rendererW.render(scene, wideCam);
    // Capture once while WebGL's drawing buffer is valid. Match the exit
    // movement to the destination without dipping to black between maps.
    const rail=S.rail;
    if(rail?.mode==='departure'&&!rail.outgoing&&rail.dur-rail.t<=.08){
      const canvas=document.createElement('canvas');canvas.width=Math.min(1280,rendererW.domElement.width);
      canvas.height=Math.round(canvas.width*rendererW.domElement.height/rendererW.domElement.width);
      canvas.getContext('2d').drawImage(rendererW.domElement,0,0,canvas.width,canvas.height);
      rail.outgoing=canvas;
    }
  }
  // The lens has a separate GL context, targets and postprocessing passes.
  // Draw it offscreen after streaming settles, before dismissing the loader.
  const warmLens=standardLoadout()&&(S.warmup?.frames>=3||S.rail&&S.rail.t>=S.rail.dur*.92&&!S.rail.lensReady);
  if(warmLens){
    syncScopeCamera(true);
    // The entry animation has not updated S.dir yet. Prime the whole visible
    // district first, then the actual magnified pass in the lens GL context.
    scopeCam.position.copy(wideCam.position);
    scopeCam.quaternion.copy(wideCam.quaternion);
    if(S.warmup?.frames===3||S.rail&&!S.warmup){
      scopeCam.fov=wideCam.fov;scopeCam.aspect=wideCam.aspect;
      scopeCam.updateProjectionMatrix();
    }
    scopeCam.updateMatrixWorld(true);
    if(S.rail&&!S.warmup)S.rail.lensReady=true;
  }
  if ((showScope||warmLens) && rendererL && scene) {
    // Exclude the near-camera laser endpoint from the magnified view.
    for(const l of sniperLasers.values())l.mesh.visible=l.dot.visible=false;
    scene.userData.renderInsertionScope?.(scopeCam);
    if (composerL) composerL.render();
    else rendererL.render(scene, scopeCam);
    for(const l of sniperLasers.values())l.mesh.visible=l.dot.visible=true;
  }
  if (showScope && lensEl) {
    const R = S.lensR;
    const a = aimPoint();
    lensEl.style.transform = `translate3d(${(a.x - R).toFixed(1)}px, ${(a.y - R).toFixed(1)}px, 0)`;
  }
  drawFx();
}

function frame(ts) {
  if (!S.ready) return;
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  // Do not compile and redraw a full 3-D preview behind the start menu.
  if (S.phase === 'loading') {
    if(S.warmup){
      const warm=S.warmup;
      try{
        render();
        const meter=document.getElementById('boot-progress');
        if(meter)meter.value=99;
        const open=window.__open,stream=(scene.userData.renderOrchard||scene.userData.renderBay)&&open?.stream;
        if(stream){
          warm.eager??=stream.eager;
          stream.eager=true;
          const {px,pz}=open.g,{queue,inflight,landmarks}=stream.stats;
          if(!stream.ready(px,pz)||queue||inflight||landmarks!==warm.landmarks){
            warm.frames=0;warm.landmarks=landmarks;
            warm.started??=performance.now();
            if(performance.now()-warm.started>120000){stream.eager=warm.eager;throw Error('SGWorld district load timeout');}
          }
        }
        if(pendingResources||document.fonts?.status==='loading'){
          warm.frames=0;warm.started??=performance.now();
          if(performance.now()-warm.started>120000){if(stream)stream.eager=warm.eager;throw Error('Scene resources timed out');}
        }
        if(++warm.frames>=5){
          if(stream)stream.eager=warm.eager;
          rendererW.getContext().finish();
          if(standardLoadout())rendererL?.getContext().finish();
          if(meter)meter.value=100;
          S.warmup=null;lastTs=0;setPhase(warm.resume);
          ui.startBtn.disabled=false;ui.startBtn.textContent='begin the watch';bootStatus('');
        }
      }catch(e){showBootFailure('Could not prepare the gameplay view.',e);return}
    }else pumpStagePreload(performance.now());
    requestAnimationFrame(frame);
    return;
  }
  if (!scene && S.phase === 'intro') {
    requestAnimationFrame(frame);
    return;
  }
  const frameStarted=performance.now();
  const incoming=S.rail?.nextIdx??(S.phase==='resolved'&&S.transitionAction==='wave'?S.waveIdx+1:-1);
  const handoff=S.contract?.waves[incoming]?.cinematic==='insertion'&&S.contract.waves[incoming-1]?.airConvoy;
  try {
    if (S.phase !== 'paused') update(dt);
    render();
    pumpAreaStream(frameStarted);
  } catch (err) {
    // A failed cut or fly-in must not discard a completed convoy.
    if(handoff&&S.contract.recoveredInsertion!==incoming){
      S.contract.recoveredInsertion=incoming;
      console.warn('Skipping failed convoy transition',err);
      try{
        releasePeekInputs();cancelRailPrep();S.rail=null;S.transitionAction=null;
        commitSafeRailFallback(incoming,{keepClock:false});
        requestAnimationFrame(frame);return;
      }catch(retry){console.error('Direct insertion failed',retry);}
    }
    showBootFailure('The game stopped while rendering. Reload to try again.', err);
    return;
  }
  requestAnimationFrame(frame);
}

// ---------- boot ----------
function bootStatus(message) {
  const el = document.getElementById('boot-status');
  if (el) el.textContent = message;
  if(!message){const meter=document.getElementById('boot-progress');if(meter)meter.hidden=true}
}
function showBootFailure(message, err) {
  console.error(message, err);
  S.ready = false;
  setPhase('intro');
  bootStatus(message + (err && err.message ? ' (' + err.message + ')' : ''));
  const button = ui.startBtn || document.getElementById('start-btn');
  if (button) {
    button.textContent = 'reload game';
    button.disabled = false;
    button.onclick = () => location.reload();
  }
}
function startSelectedStage(index,initial=false) {
  setPhase('loading');
  ui.startBtn.disabled = true;
  const progress=document.getElementById('boot-progress');
  if(progress){progress.hidden=false;progress.value=initial?85:0}
  ui.startBtn.textContent=initial?'loading 85%':'preparing 0%';
  bootStatus('Preparing the stage and its areas…');
  cancelSharedStage();
  streamJob = null;
  S.rail = null;
  stagePreload = null;
  releasePreparedOutside(null);
  const stageIndex = clamp(index, 0, STAGE_COUNT - 1);
  S.operation=glasshouse?sectorFor(new URLSearchParams(location.search)):null;
  const saved=S.operation&&readSave();
  if(decision(S.operation)?.options.some(o=>o[3]==='river')){
    for(const file of ['mission.js?v=1','sweep-rooms.js?v=sv205','ion-gallery.js?v=sv186']){
      const hint=document.createElement('link');hint.rel='prefetch';hint.as='script';
      hint.href=new URL('orchard/'+file,document.baseURI);document.head.append(hint);
    }
  }
  const resume=saved&&saved.dest===S.operation&&saved.seed===S.seedStr;
  if(resume){S.difficulty=saved.difficulty;for(const el of document.querySelectorAll('[data-difficulty]'))el.value=S.difficulty;}
  if(S.operation&&S.operation!=='ion'&&!resume&&!testing)S.operation=null;
  const contract = glasshouse ? glasshouse.contract(S.difficulty) : testScenarioForSeed(S.seedStr)
    ? makeTestContract(S.seedStr, 'a', S.difficulty)
    : makeStageContract(S.seed, stageIndex, 'a', S.difficulty);
  if(resume&&saved.bonus===15)contract.waves[0].time+=15;
  for(const w of contract.waves){stageCommander(w);prepareEscorts(w);prepareMezzanines(w);}
  if (contract.gallery) {
    try {
      beginRun(S.seedStr, stageIndex, contract);
      ui.startBtn.disabled = false;
      ui.startBtn.textContent = 'begin the watch';
      bootStatus('');
    } catch (err) { showBootFailure('Could not prepare this area.', err); }
    return;
  }
  stagePreload = { initial,index: stageIndex, contract, done: false, progress: 0, work: null };
}
let glasshouse = null;
async function init() {
  stageEl = document.getElementById('stage');
  canvasEl = document.getElementById('game');
  lensEl = document.getElementById('lens');
  fx = canvasEl.getContext('2d');
  try {
    S.touchMode = !!((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0);
  } catch (e) { S.touchMode = false; }
  S.quality = detectQualityTier({ touch: S.touchMode });
  if (stageEl && S.touchMode) {stageEl.classList.add('touch-mode');stageEl.closest('.stage-wrap')?.classList.add('touch-only-controls');}
  ui = {
    contractNum: document.getElementById('contract-num'),
    contractLine: document.getElementById('contract-line'),
    scenarioLine: document.getElementById('scenario-line'),
    objectiveLine: document.getElementById('objective-line'),
    targetList: document.getElementById('target-list'),
    scenarioNote: document.getElementById('scenario-note'),
    score: document.getElementById('score'),
    combo: document.getElementById('combo'),
    ammo: document.getElementById('ammo'),
    strikes: document.getElementById('strikes'),
    timebar: document.getElementById('timebar'),
    timeNum: document.getElementById('time-num'),
    railStrip: document.getElementById('rail-strip'),
    hudLeft: document.getElementById('hud-left'),
    briefBtn: document.getElementById('brief-btn'),
    hudBrief: document.getElementById('hud-brief'),
    fsBtn: document.getElementById('fullscreen-btn'),

    fsHudBtn: document.getElementById('fs-hud-btn'),
    overlay: document.getElementById('overlay'),
    startScreen: document.getElementById('start-screen'),
    overScreen: document.getElementById('over-screen'),
    pauseScreen: document.getElementById('pause-screen'),
    routeScreen: document.getElementById('route-screen'),
    startBtn: document.getElementById('start-btn'),
    againBtn: document.getElementById('again-btn'),
    copyBtn: document.getElementById('copy-btn'),
    resumeBtn: document.getElementById('resume-btn'),
    menuBtn: document.getElementById('menu-btn'),
    routeMenuBtn: document.getElementById('route-menu-btn'),
    routeEyebrow: document.getElementById('route-eyebrow'),
    routeTitle: document.getElementById('route-title'),
    routeStory: document.getElementById('route-story'),
    routeLine: document.getElementById('route-line'),
    fireBtn: document.getElementById('fire-btn'),
    peekBtn: document.getElementById('peek-btn'),
    fsFireBtn: document.getElementById('fs-fire-btn'),
    fsPeekBtn: document.getElementById('fs-peek-btn'),
    stageSelect: document.getElementById('stage-select'),
    zoomInBtn: document.getElementById('zoom-in-btn'),
    zoomOutBtn: document.getElementById('zoom-out-btn'),
    muteBtn: document.getElementById('mute-btn'),
    bestLine: document.getElementById('best-line'),
    overEyebrow: document.getElementById('over-eyebrow'),
    overTitle: document.getElementById('over-title'),
    overStory: document.getElementById('over-story'),
    report: document.getElementById('report'),
    overLine: document.getElementById('over-line'),
    reloadMeter: document.getElementById('reload-meter'),
    reloadFill: document.getElementById('reload-fill'),
    reloadLabel: document.getElementById('reload-label'),
    seedShows: document.querySelectorAll('.seed-show'),
  };

  music = new Audio('assets/audio/city.ogg');
  music.loop = true;
  music.preload = 'auto';
  music.volume = 0.16;
  // Auto-started missions can begin before the browser grants playback.
  const resumeScore=()=>{
    if(music.paused&&!S.muted&&['playing','resolved','rail'].includes(S.phase))startMusic();
  };
  for(const event of ['pointerdown','keydown','touchend'])
    window.addEventListener(event,resumeScore,{capture:true,passive:true});
  for(const [kind,report] of Object.entries(playerReports)){
    const url=['shotgun','smg','machinegun'].includes(kind)?report.file:URL.createObjectURL(new Blob([reportWav(reportSamples(kind))],{type:'audio/wav'}));
    for(let i=0;i<3;i++){const a=new Audio(url);a.preload='auto';a.volume=.55;report.voices.push(a);}
  }
  dieSnd = new Audio('assets/audio/oof.mp3');
  dieSnd.preload = 'auto';
  dieSnd.volume = 0.72;
  reloadSnd = new Audio('assets/audio/reload.ogg');
  reloadSnd.preload = 'auto';
  reloadSnd.volume = 0.8;
  const fillEnemyGunPool = (kind, file, count) => {
    for (let i = 0; i < count; i++) {
      const a = new Audio(file);
      a.preload = 'auto';
      a.volume = 0.8;
      enemyShotPools[kind].push(a);
    }
  };
  fillEnemyGunPool('assault', 'assets/audio/enemy-shot.mp3', 3);
  fillEnemyGunPool('pistol', 'assets/audio/enemy-pistol.mp3', 3);
  fillEnemyGunPool('heavy', 'assets/audio/enemy-heavy.mp3', 2);
  fillEnemyGunPool('sniper', 'assets/audio/enemy-sniper.mp3', 2);
  fillEnemyGunPool('shotgun','assets/audio/shotgun-report.wav',2);
  for(let i=0;i<3;i++){const a=new Audio('assets/audio/explosion.wav');a.preload='auto';explosionVoices.push(a);}
  for (let i = 0; i < 3; i++) {
    const a = new Audio('assets/audio/handgun-click.mp3');
    a.preload = 'auto';
    a.volume = 0.82;
    emptyVoices.push(a);
  }
  setBrief(false);
  syncFullscreenLabels();

  let seedStr = '';
  let autoPlay = false;
  let startAt = 0;
  try {
    const params = new URLSearchParams(location.search);
    seedStr = (params.get('seed') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
    autoPlay = params.get('play') === '1';
    const st = parseInt(params.get('stage') || '1', 10);
    if (!Number.isNaN(st)) startAt = clamp(st - 1, 0, STAGE_COUNT - 1);
  } catch (e) { /* ignore */ }
  if (!seedStr) seedStr = randomSeed();
  S.seedStr = seedStr;
  S.seed = hashSeed(seedStr);
  for (const el of ui.seedShows) el.textContent = seedStr;
  try { S.best = Number(localStorage.getItem('silent-vesper-best') || 0) || 0; } catch (e) { S.best = 0; }
  ui.bestLine.textContent = String(S.best);

  try {
    const qc = qualityCaps(S.quality, S.touchMode);
    const shadowType = qc.shadowType === 'soft' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    const worldCanvas = document.getElementById('world');
    rendererW = new THREE.WebGLRenderer({ canvas: worldCanvas, antialias: qc.antialias, alpha: !!window.vesperCombat, powerPreference: 'high-performance' });
    rendererW.localClippingEnabled = true;
    rendererW.toneMapping = THREE.ACESFilmicToneMapping;
    rendererW.toneMappingExposure = 1.1;
    rendererW.outputColorSpace = THREE.SRGBColorSpace;
    rendererW.shadowMap.enabled = qc.shadows;
    rendererW.shadowMap.type = shadowType;

    rendererL = new THREE.WebGLRenderer({ canvas: lensEl, antialias: qc.antialias, alpha: false, powerPreference: 'high-performance' });
    rendererL.localClippingEnabled = true;
    rendererL.toneMapping = THREE.ACESFilmicToneMapping;
    rendererL.toneMappingExposure = 1.1;
    rendererL.outputColorSpace = THREE.SRGBColorSpace;
    rendererL.shadowMap.enabled = qc.shadows;
    rendererL.shadowMap.type = shadowType;
  } catch (err) {
    showBootFailure('WebGL is unavailable. Enable browser graphics acceleration or try another browser.', err);
    return;
  }

  for (const canvas of [rendererW.domElement, rendererL.domElement]) {
    canvas.addEventListener('webglcontextlost', () => showBootFailure('The graphics context was lost. Reload to retry.'));
  }

  wideCam = new THREE.PerspectiveCamera(FOV_WIDE, 16 / 9, 0.5, 1200);
  scopeCam = new THREE.PerspectiveCamera(15, 1, 0.5, 1200);

  // Bloom on desktop; direct rendering on touch devices avoids allocating
  // two extra sets of large HDR render targets on mobile GPUs.
  try {
    if (S.touchMode || window.vesperCombat) throw new Error('direct rendering');
    if (!qualityCaps(S.quality, S.touchMode).bloom) throw new Error('light quality tier: direct rendering');
    renderPassW = new RenderPass(new THREE.Scene(), wideCam);
    composerW = new EffectComposer(rendererW);
    composerW.addPass(renderPassW);
    bloomW = new UnrealBloomPass(new THREE.Vector2(S.cssW || 1280, S.cssH || 720), 0.55, 0.5, 0.68);
    composerW.addPass(bloomW);
    composerW.addPass(new OutputPass());

    renderPassL = new RenderPass(new THREE.Scene(), scopeCam);
    composerL = new EffectComposer(rendererL);
    composerL.addPass(renderPassL);
    bloomL = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.46, 0.72);
    composerL.addPass(bloomL);
    composerL.addPass(new OutputPass());
  } catch (err) {
    if (!S.touchMode && S.quality !== 'light') console.warn('post-processing unavailable, rendering directly', err);
    composerW = null; composerL = null; renderPassW = null; renderPassL = null; bloomW = null; bloomL = null;
  }

  const mission=document.body.dataset.mission==='glasshouse';
  const instant=autoPlay||mission;
  const progress=document.getElementById('boot-progress');
  window.stopBootCount?.();
  const loading=(value,text)=>{
    if(progress){progress.hidden=false;progress.value=value}
    ui.startBtn.textContent='loading '+Math.floor(value)+'%';
    bootStatus(text);
  };
  loading(8,'Loading cast and equipment…');
  const missionReady=mission?import('./glasshouse.js?v=2').then(m=>{glasshouse=m}):Promise.resolve();
  WORLD_SCENES = {};
  VCOP_SCENES = {};
  CHASE_SCENE = null; CHASE_SCENES={};
  // Districts are built only when entered, not all at startup.
  scene = null;

  bindAimSettings();
  bindEvents();
  resize();

  ui.startBtn.disabled = true;

  updateOverlay();

  if (ui.stageSelect) {
    ui.stageSelect.value = String(startAt);
    ui.stageSelect.addEventListener('change', () => {
      previewStage(clamp(parseInt(ui.stageSelect.value, 10) || 0, 0, STAGE_COUNT - 1));
    });
  }

  bootStatus('Loading character assets…');
  const environmentArtReady=Promise.all([loadEnvironmentArt(),Promise.race([loadVehicleArt(rendererW),new Promise(resolve=>setTimeout(resolve,6500))])]);
  // A blocked or lost asset request must not leave a disabled button forever.
  let watchdog;
  let loadingCast = true;
  try {
    await Promise.race([
      loadModels((done, total) => {
        if (!loadingCast) return;
        loading(8+70*done/total,done===total?'Finishing environment…':'Cast and equipment · '+done+' / '+total);
      }),
      new Promise((_, reject) => { watchdog = setTimeout(() => reject(new Error('Asset loading timed out; check your connection')), 120000); }),
    ]);
    loading(78,'Finishing environment…');
    await Promise.all([environmentArtReady,missionReady]);
    syncStageSelect(S.seedStr,startAt);
    loading(instant?85:100,'Ready');
    S.ready = true;
    S.waveIdx = 0;
    if(!instant){
      setPhase('intro');ui.startBtn.disabled=false;
      ui.startBtn.textContent='begin the watch';bootStatus('');
    }
    // The modular pursuit car requires no additional download.
    await loadChaseModel().catch(err=>console.warn(err));
    requestAnimationFrame(frame);
    if (instant) startSelectedStage(startAt,true);
  } catch (err) {
    showBootFailure('Could not load the cast.', err);
  } finally {
    loadingCast = false;
    clearTimeout(watchdog);
  }

}

// Read-only telemetry for transition measurement harnesses. Returns plain data
// only; nothing in the game reads it back.
export function debugSnapshot() {
  const sc = scene;
  const bg = sc?.background;
  const bgHex = bg == null ? null : (bg.isColor ? bg.getHex() : -1);
  const fog = sc?.fog;
  let lightSum = 0, lightVisibleN = 0, lightHiddenSum = 0;
  const domes = {};
  sc?.traverse(o => {
    if (o.isLight) { if (o.visible) { lightSum += o.intensity; lightVisibleN++; } else lightHiddenSum += o.intensity; }
    if (o.name === '360-degree-background' || o.name === 'flight-sky' || o.name === 'transition-background-blend') domes[o.name] = o.visible;
  });
  const w = S.wave || {};
  const cover = S.playerCover;
  return {
    clock: +S.clock?.toFixed?.(3),
    phase: S.phase,
    waveIdx: S.waveIdx,
    wave: { mode: w.mode, location: w.location, title: w.locationTitle, vantage: w.vantage?.name, airborne: !!w.airborne, roofLanding: !!w.roofLanding, roofExtraction: !!w.roofExtraction, airSniper: !!w.airSniper, mech: w.mechanicalEncounter || null },
    cam: [CAM_V.x, CAM_V.y, CAM_V.z].map(n => +n.toFixed(3)),
    look: [LOOK_V.x, LOOK_V.y, LOOK_V.z].map(n => +n.toFixed(3)),
    baseCam: S.baseCam ? [S.baseCam.x, S.baseCam.y, S.baseCam.z].map(n => +n.toFixed(3)) : null,
    rail: S.rail ? {
      mode: S.rail.mode, t: +(S.rail.t || 0).toFixed(3), dur: +(S.rail.dur || 0).toFixed(3), nextIdx: S.rail.nextIdx,
      kind: S.rail.set?.kind || S.rail.stage?.kind || null, title: S.rail.title || null,
      fade: typeof S.rail.fade === 'number' ? +S.rail.fade.toFixed(3) : null,
      shared: !!(S.rail.stage || S.rail.set?.shared), switched: !!S.rail.switched,
    } : null,
    scene: { name: sc?.name || '', bg: bgHex, fog: fog ? [fog.color.getHex(), fog.near ?? fog.density ?? 0, fog.far ?? 0] : null, envI: sc?.environmentIntensity ?? null, lightSum: +lightSum.toFixed(2), lightVisibleN, lightHiddenSum: +lightHiddenSum.toFixed(2), domes, children: sc?.children?.length || 0 },
    cover: cover ? { visible: cover.visible, pos: [cover.position.x, cover.position.y, cover.position.z].map(n => +n.toFixed(2)), staged: !!cover.userData?.stagedCover, label: cover.userData?.label || null, peekKind: cover.userData?.peekKind || null } : null,
    peekVis: +(S.peekVis || 0).toFixed(3),
    fadeOverlay: document.getElementById('fade')?.style?.opacity ?? null,
  };
}

// Deterministic fast-forward for measurement harnesses: advances the real
// update/pump code without waiting for slow (software) GPU frames. Returns the
// snapshot after the last step, or the error string if update threw.
export function debugStep(dt = 1 / 30, n = 1, renderEach = false) {
  const d = Math.max(0.001, Math.min(0.05, Number(dt) || 1 / 30));
  const count = Math.max(1, Math.min(600, n | 0));
  for (let i = 0; i < count; i++) {
    try {
      update(d);
      pumpAreaStream(performance.now());
      if (renderEach) render();
    } catch (e) {
      return { error: String(e?.stack || e) };
    }
  }
  return debugSnapshot();
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && !globalThis.__SV_TEST__) {
  init().catch(err => showBootFailure('Game startup failed.', err));
}

function movementHeading(r,t){
 if(!r.streetAim)return sampleHeading(r.heading,t);
 const {a,d}=r.streetAim,u=clamp((t-(Math.abs(d)>.75?.32:0))/(Math.abs(d)>.75?.68:1),0,1),k=u*u*(3-2*u);
 return {yaw:a+d*k,pitch:sampleHeading(r.heading,0).pitch*(1-k)+sampleHeading(r.heading,1).pitch*k};
}
