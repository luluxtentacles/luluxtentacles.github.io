import {configureTrain} from '../orchard/train-run.js?v=sv185';
import {rivals} from './battle.js?v=sv108';
import {makeMachineWave} from './mechanical-encounters.js?v=sv108';
// ---------- contracts: stages of waves (pure, seeded) ----------
import {
  CAST, ENEMY_CASTS, SUBBOSS_CAST, SUBBOSS_CAST_FEMALE, SNIPER_CAST, SNIPER_CAST_FEMALE, BOSS_CASTS, HOSTAGE_CASTS, CONTRACT_NAMES, BOSS_HP,
  GROUP_LABELS, LOCATIONS, STAGES, STAGE_COUNT, WAVES_PER_STAGE, AIM_FIRST, AIM_AGAIN, AIM_TIME_MULT, SNIPER_LOOK_DROP, SCENARIO_INFO, WEATHER_INFO, VCOP_LAYOUT,
  clamp, mulberry32, round1, shuffle, runStageOrder, stageRoute, targetLabel, hashSeed,
} from './config.js?v=sv176';
import {assignEnemyArmour,rocketTrooperHp} from './enemy-armour.js?v=sv107';
import {hostagePairPose} from './npc-behaviour.js?v=sv107';
import {EXPANSION_SPECS} from './expansion-layouts.js?v=sv107';
import { rooftopFlight, aerialPose } from './aerial-flight.js?v=sv108';
import {metroLine} from './metro-line.js?v=sv176';
import { generateVcopLayout } from './vcop-gen.js?v=sv131';
import { CHASE_CAM, CHASE_LOOK } from './chase-stage.js?v=sv107';
import { SHOTGUN_RUSHER_HP, SNIPER_HABITS, splitSniperPatrols } from './engagement.js?v=sv107';
import {avenuePedestrianSpot} from './sniper-nav.js?v=sv107';
import { vcopFloorAt } from './vcop-nav.js?v=sv107';

import {chaseDurability,convoyGroup} from './chase-damage.js?v=sv107';
import {difficultyRules, normalizeDifficulty, ENTRY_ROUTES, reorderForEntry} from './difficulty.js?v=sv119';

// Balance each encounter rather than exhausting an all-male prefix of the
// cast list. The first gender and the actors are seeded independently of
// spawn/weapon/geometry generation so this does not change mission placement.
export function soldierOrder(seed) {
  const rng = mulberry32(seed >>> 0);
  const female = shuffle(ENEMY_CASTS.filter(c=>/female/i.test(c.model)),rng);
  const male = shuffle(ENEMY_CASTS.filter(c=>!/female/i.test(c.model)),rng);
  const firstFemale = rng() < 0.5;
  return Array.from({length: Math.max(female.length,male.length)},(_,i)=>
    firstFemale ? [female[i],male[i]] : [male[i],female[i]]
  ).flat().filter(Boolean);
}
function makeWave(def, loc, locId, stageIndex, waveIdx, wcfg, r, vp, mode, difficulty) {
  const rules = difficultyRules(difficulty);
  const castSeed = hashSeed(locId+':'+stageIndex+':'+waveIdx+':'+vp.cam.x+':'+vp.cam.z);
  const roster = soldierOrder(castSeed);
  const sniperCast = castSeed & 1 ? SNIPER_CAST_FEMALE : SNIPER_CAST;
  const subbossCast = castSeed & 2 ? SUBBOSS_CAST_FEMALE : SUBBOSS_CAST;
  const chars = [];
  const walkGroups = {};
  const usedSpots = new Set();
  const usedGroups = new Set();
  let wseq = 0;
  const areaMode = mode || 'sniper';
  const isChase = areaMode === 'chase';
  const isVcop = areaMode === 'vcop';
  const bossBattle = !!wcfg.bossBattle && !isChase;
  if (isChase) {
    wcfg = Object.assign({}, wcfg, {
      gunmen: 0, sniper: 0, contract: false, boss: false, bossBattle: false, subboss: false,
      hostage: false, captors: 0, bomb: false, civilians: 0, scenario: 'chase', time:Math.max(120,wcfg.time||0),
    });
  }
  // Virtua Cop areas are loud crosshair firefights: no hidden contract and no
  // sniper duel, plus two extra raiders on top of the wave count. Hostage /
  // charge / boss scenarios still ride on top of the arcade mode. Sniper areas
  // keep the hidden contract and sniper duel. Population is difficulty-only.
  wcfg = Object.assign({}, wcfg, {
    contract: areaMode === 'sniper' && !!wcfg.contract,
    sniper: areaMode === 'sniper' ? (wcfg.sniper || 0) : 0,
  });
  const gunmanExtra = bossBattle ? 0 : (isVcop ? 2 : rules.extraGuards);
  const vSpots = loc.spots.filter((s) => vp.spots.indexOf(s.id) >= 0);
  const vPairs = loc.pairs.filter((p) => vp.pairs.indexOf(p.id) >= 0);
  const vRoutes = loc.routes.filter((rt) => vp.routes.indexOf(rt.id) >= 0);
  const labels = Object.assign({}, GROUP_LABELS[locId] || {}, (vp && vp.labels) || {});
  const armedPool = (vp && vp.armedSpots && vp.armedSpots.length) ? vSpots.filter((s) => vp.armedSpots.indexOf(s.id) >= 0) : vSpots;
  const civPool = ((vp && vp.civSpots && vp.civSpots.length) ? vSpots.filter((s) => vp.civSpots.indexOf(s.id) >= 0) : vSpots).map(s=>areaMode==='sniper'&&locId==='avenue'?avenuePedestrianSpot(s):s);
  const ARMED_GAP = 2.8;   // metres civilians keep away from armed targets
  const CROWD_GAP = 1.4;   // metres between crowd members
  const isArmedRole = (role) => role === 'enemy' || role === 'boss' || role === 'subboss' || role === 'sniper';

  function segDistance(px, pz, axis, fixed, min, max) {
    if (axis === 'x') {
      const cx = clamp(px, min, max);
      return Math.hypot(px - cx, pz - fixed);
    }
    const cz = clamp(pz, min, max);
    return Math.hypot(px - fixed, pz - cz);
  }
  function routeNearPoint(route, px, pz, margin) {
    return segDistance(px, pz, route.axis, route.axis === 'x' ? route.z : route.x, route.min, route.max) < margin;
  }
  function pairClearOfRoutes(p) {
    return vRoutes.every((rt) => !routeNearPoint(rt, p.x, p.z, 2.2));
  }
  function routesCross(a, b) {
    if (a.axis === b.axis) return false;
    const rx = a.axis === 'x' ? a : b;
    const rz = a.axis === 'z' ? a : b;
    const ix = rz.x != null ? rz.x : 0;
    const iz = rx.z != null ? rx.z : 0;
    return ix >= rx.min && ix <= rx.max && iz >= rz.min && iz <= rz.max;
  }
  function distToArmed(x, z, y) {
    let best = Infinity;
    for (const ch of chars) {
      if (!isArmedRole(ch.role)) continue;
      if (Math.abs((ch.y || 0) - (y || 0)) > 2.2) continue;
      if (ch.walk) {
        const g = walkGroups[ch.walk];
        if (!g) continue;
        const fixed = g.axis === 'x' ? g.fixedZ + (g.lateral || 0) : g.fixedX + (g.lateral || 0);
        const d = segDistance(x, z, g.axis, fixed, g.min, g.max);
        if (d < best) best = d;
      } else {
        const d = Math.hypot(x - ch.x, z - ch.z);
        if (d < best) best = d;
      }
    }
    return best;
  }
  function farFromChars(spot, minGap) {
    const gap = minGap != null ? minGap : CROWD_GAP;
    if (bomb && Math.abs((spot.y || 0) - bomb.y) < 2.2 && Math.hypot(spot.x - bomb.x, spot.z - bomb.z) < Math.max(1.25, gap)) return false;
    for (const ch of chars) {
      if (Math.abs((ch.y || 0) - (spot.y || 0)) > 2.2) continue;
      if (Math.hypot(ch.x - spot.x, ch.z - spot.z) < gap) return false;
      if (ch.walk) {
        const g = walkGroups[ch.walk];
        if (g) {
          const fixed = g.axis === 'x' ? g.fixedZ + (g.lateral || 0) : g.fixedX + (g.lateral || 0);
          if (segDistance(spot.x, spot.z, g.axis, fixed, g.min, g.max) < gap) return false;
        }
      }
    }
    return true;
  }
  function spotClearOfArmed(spot) {
    return farFromChars(spot, CROWD_GAP) && distToArmed(spot.x, spot.z, spot.y) >= ARMED_GAP;
  }
  function routeUsedByAnyone(route) {
    return chars.some((ch) => ch.walk && walkGroups[ch.walk] && walkGroups[ch.walk].routeId === route.id);
  }
  function routeClearOfArmed(route, lateral) {
    const fixed = route.axis === 'x' ? route.z + lateral : route.x + lateral;
    if (bomb) {
      for (let k = 0; k <= 5; k++) {
        const t = k / 5;
        const px = route.axis === 'x' ? route.min + (route.max - route.min) * t : fixed;
        const pz = route.axis === 'x' ? fixed : route.min + (route.max - route.min) * t;
        if (Math.hypot(px - bomb.x, pz - bomb.z) < 1.3) return false;
      }
    }
    for (const ch of chars) {
      if (Math.abs(ch.y || 0) > 2.2) continue;
      if (ch.role === 'civilian') continue;
      if (ch.walk) {
        const g = walkGroups[ch.walk];
        if (!g) continue;
        const gf = g.axis === 'x' ? g.fixedZ + (g.lateral || 0) : g.fixedX + (g.lateral || 0);
        for (let k = 0; k <= 4; k++) {
          const t = k / 4;
          const px = route.axis === 'x' ? route.min + (route.max - route.min) * t : fixed;
          const pz = route.axis === 'x' ? fixed : route.min + (route.max - route.min) * t;
          if (segDistance(px, pz, g.axis, gf, g.min, g.max) < ARMED_GAP) return false;
        }
      } else {
        const ex = route.axis === 'x' ? clamp(ch.x, route.min, route.max) : fixed;
        const ez = route.axis === 'x' ? fixed : clamp(ch.z, route.min, route.max);
        if (Math.hypot(ch.x - ex, ch.z - ez) < ARMED_GAP) return false;
      }
    }
    return true;
  }
  function takeSpots(count, filter, spread, pool) {
    const src = pool || vSpots;
    const cands = src.filter((s) => !usedSpots.has(s.id) && farFromChars(s, CROWD_GAP) && (!filter || filter(s)));
    shuffle(cands, r);
    const out = [];
    if (spread !== false) {
      for (const s of cands) {
        if (out.length >= count) break;
        if (!usedGroups.has(s.group)) { out.push(s); usedGroups.add(s.group); usedSpots.add(s.id); }
      }
    }
    for (const s of cands) {
      if (out.length >= count) break;
      if (!out.includes(s)) { out.push(s); usedGroups.add(s.group); usedSpots.add(s.id); }
    }
    return out;
  }
  function addChar(cast, extra) {
    const h = clamp((cast.height || 1.78) + (r() - 0.5) * 0.06, 1.6, 1.95);
    const ch = Object.assign({
      id:'actor-'+chars.length, cast, height: h, x: 0, y: 0, z: 0, homeX: 0, homeZ: 0,
      faceY: (r() - 0.5) * 0.7, phase: r() * 10,
      walk: null, off: 0, place: 'floor', role: 'civilian', spotGroup: 'floor',
      isTarget: false, pose: 'stand', armor: 0,
    }, extra || {});
    chars.push(ch);
    return ch;
  }
  function spotChar(cast, spot, extra) {
    return addChar(cast, Object.assign({
      x: spot.x, y: spot.y, z: spot.z, homeX: spot.x, homeZ: spot.z,
      faceY: spot.faceY + (r() - 0.5) * 0.3, place: spot.place, spotGroup: spot.group,
      arcadeScene: spot.scene, peekX: spot.peekX, peekZ: spot.peekZ, peekSide: spot.peekSide,
    }, extra || {}));
  }
  function walkChar(cast, route, opts) {
    const o = opts || {};
    const gid = o.group || ('g' + (wseq++));
    if (!walkGroups[gid]) {
      const speed = o.speed || (0.72 + r() * 0.6);
      const dir = o.dir || (r() < 0.5 ? -1 : 1);
      const reach = o.reach || 0;
      const min = route.min + reach;
      const max = route.max - reach;
      walkGroups[gid] = {
        axis: route.axis, routeId: route.id, speed, min, max, dir,
        pos: min + r() * Math.max(0, max - min),
        fixedX: route.x != null ? route.x : 0,
        fixedZ: route.z != null ? route.z : 0,
        lateral: (r() - 0.5) * 0.44,
      };
    }
    const g = walkGroups[gid];
    const off = o.off || 0;
    const lat = g.lateral || 0;
    const x = route.axis === 'x' ? g.pos + off : g.fixedX + lat;
    const z = route.axis === 'x' ? g.fixedZ + lat : g.pos + off;
    const faceY = route.axis === 'x' ? (g.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (g.dir > 0 ? 0 : Math.PI);
    return addChar(cast, Object.assign({
      x, y: areaMode==='sniper'&&locId==='avenue'?.06:0, z, homeX: x, homeZ: z, faceY,
      walk: gid, off, lateral: lat, place: 'floor', spotGroup: 'walk',
    }, o.extra || {}));
  }
  function randomRoute() {
    return vRoutes[Math.floor(r() * vRoutes.length)];
  }
  if (isChase) {
    const rockets=vp.rocketCommander??!vp.forwardChase, forward=!!vp.forwardChase, lanes = [-3.5,3.5,0,-5.5,5.5];
    const padY=vp.floorY||0, camZ=vp.cam?.z??24;
    const carCount=(vp.baseCarCount??(forward?6:8))+rules.extraCars;
    for(let i=0;i<carCount;i++){
      const bossVehicle=i===0, group=convoyGroup(i,carCount), reserve=group>0||i>=2;
      const x=bossVehicle?0:lanes[forward?(i-1)%lanes.length:i%lanes.length];
      const z=camZ-(bossVehicle?23:12+(i%3)*6);
      const crewCount=i===0?2:1+((castSeed+i)%3===0?1:0);
      const driverCast=roster[(i*3+2)%roster.length];
      chars.push({id:'chase'+i,cast:driverCast,height:1.25,x,y:padY,z,baseY:padY,
        homeX:x,homeZ:z,faceY:forward?0:Math.PI,walk:null,off:0,place:'on the highway',
        role:'car',isTarget:true,pose:'stand',armor:0,spotGroup:'chase',
        name:bossVehicle?(!rockets?'convoy commander vehicle':'rocket commander vehicle'):'pursuit car',car:true,bossVehicle,rocketBossVehicle:bossVehicle&&rockets,
        carMaxHp:chaseDurability(bossVehicle).body,driverMaxHp:chaseDurability(bossVehicle).driver,driverHp:chaseDurability(bossVehicle).driver,vehicleKind:bossVehicle?'pickup':undefined,
        chaseReserve:reserve,chasePhaseGroup:group,chaseDelay:4+(i%3)*3,
        chaseLane:x,chaseZ:z,chasePhase:i*1.73,chaseWob:.55+i*.11});
      for(let j=0;j<crewCount;j++){
        const mountedGunner=!rockets&&bossVehicle&&j===0,rocketChaseBoss=rockets&&bossVehicle&&j===0;
        const gcast=(mountedGunner||rocketChaseBoss)?BOSS_CASTS[castSeed%BOSS_CASTS.length]:roster[(i*3+j)%roster.length];
        chars.push({id:'gunner'+i+'-'+j,cast:gcast,height:1.78,x:x+(j?-.8:.8),y:padY+.22,z:z+.12,
          baseY:padY+.22,aimAgain:mountedGunner?4.2:8.5,homeX:x,homeZ:z,faceY:0,walk:null,off:0,
          place:mountedGunner?'on the convoy utility truck':'at a car window',role:rocketChaseBoss?'boss':'enemy',isTarget:true,tag:'chaseGunner',
          name:rocketChaseBoss?'rocket commander':mountedGunner?'convoy commander':'window gunner',pose:'stand',armor:0,spotGroup:'chase',
          weapon:rocketChaseBoss?'rocket_arcade':mountedGunner?'rifle_tactical':undefined,carGunner:true,mountedGunner,rocketChaseBoss,hp:(mountedGunner||rocketChaseBoss)?chaseDurability(true).commander:undefined,maxHp:(mountedGunner||rocketChaseBoss)?chaseDurability(true).commander:undefined,
          chaseReserve:reserve,chasePhaseGroup:group,carOwner:'chase'+i,gunnerSide:rocketChaseBoss?1:!forward&&bossVehicle?-1:j?1:-1,chasePhase:2.1+i*1.73+j*2.24,hidden:false});
      }
    }
  }

  let gunmen = isChase ? 0 : (bossBattle ? 0 : wcfg.gunmen + gunmanExtra);
  let vcopBossCoverSets = null;
  const wantHostage = !!wcfg.hostage && !isChase && (!isVcop || (!bossBattle && !!vp.arcadeLayout?.rooms?.[0]?.enclosed));
  const captorCount = wantHostage ? Math.max(1, Math.min(3, wcfg.captors || 2)) : 0;
  // Virtua Cop sections are dense: fill five cover spots per camera area
  // (with spare spots left for cover-to-cover sprints), on top of any captors.
  if (!bossBattle && isVcop && vp && vp.arcadeLayout && Array.isArray(vp.arcadeLayout.enemySpots)) {
    const per = (vp.arcadeLayout.scenes||[0,1,2]).map((_,si) => vp.arcadeLayout.enemySpots.filter((sp) => sp.scene === si).length);
    const wantCover = per.reduce((a, n) => a + Math.min(9, n), 0);
    const heavies = (wcfg.boss ? 1 : 0) + (wcfg.subboss ? 1 : 0);
    gunmen = Math.max(0, wantCover - heavies + captorCount);
  }
  // Boss battles keep regular enemies on the field: three raiders per VCOP
  // room (leaving three cover spots per room for the boss's own cover set),
  // and four guards around a sniper boss.
  if (bossBattle) {
    if (isVcop && vp && vp.arcadeLayout && Array.isArray(vp.arcadeLayout.enemySpots)) {
      const spots = vp.arcadeLayout.enemySpots;
      gunmen = [0, 1, 2].reduce((sum, si) => {
        const roomSpots = spots.filter((s) => s.scene === si).length;
        return sum + Math.min(9, Math.max(0, roomSpots - 3));
      }, 0);
    } else if (areaMode === 'sniper') {
      gunmen = 4 + rules.extraGuards;
    }
  }
  const objectivePairs = vPairs.length?vPairs:isVcop&&wantHostage?civPool.filter(s=>s.scene===0).map(s=>({...s,group:s.group||'hostage'})):[];
  const clearPairs = objectivePairs.filter(pairClearOfRoutes);
  const pairPool = clearPairs.length ? clearPairs : objectivePairs;
  const hostagePair = wantHostage ? (pairPool[Math.floor(r() * pairPool.length)] || vPairs[0]) : null;
  const freePairs = pairPool.filter((p) => p !== hostagePair && (!hostagePair || Math.hypot(p.x - hostagePair.x, p.z - hostagePair.z) > 2.4));
  const bombPool = freePairs.length ? freePairs : pairPool.filter((p) => p !== hostagePair);
  const bombPair = wcfg.bomb ? (bombPool[Math.floor(r() * bombPool.length)] || freePairs[0] || vPairs[0]) : null;
  const bomb = bombPair ? {
    x: bombPair.x, y: (bombPair.y || 0) + 0.42, z: bombPair.z, r: 0.85,
    scene: typeof bombPair.scene === 'number' ? bombPair.scene : 0,
    timer: wcfg.bombTime || 42, done: false, spotGroup: bombPair.group,
  } : null;
  // Shootable health drop: a floating medkit on a free pair, clear of the
  // hostage pair / charge and kept off the armed lanes. If every pair is in use,
  // fall back to any pair, and finally to a free spot after the crowd is placed.
  let medPairPool = pairPool.filter((p) => p !== hostagePair && p !== bombPair
    && (!hostagePair || Math.hypot(p.x - hostagePair.x, p.z - hostagePair.z) > 1.8)
    && (!bombPair || Math.hypot(p.x - bombPair.x, p.z - bombPair.z) > 1.8));
  if (!medPairPool.length) medPairPool = pairPool.filter((p) => p !== hostagePair && p !== bombPair);
  if (!medPairPool.length) medPairPool = vPairs.filter((p) => p !== hostagePair && p !== bombPair);
  const medPair = medPairPool.length ? medPairPool[Math.floor(r() * medPairPool.length)] : null;
  let medkit = medPair ? {
    x: medPair.x, y: (medPair.y || 0) + 1.15, z: medPair.z, r: 0.62, taken: false, spotGroup: medPair.group,
  } : null;
  const clearArmedRoutes = vRoutes.filter((rt) => (!bomb || !routeNearPoint(rt, bomb.x, bomb.z, 2.0)) && (!hostagePair || !routeNearPoint(rt, hostagePair.x, hostagePair.z, 2.0)) && (!medkit || !routeNearPoint(rt, medkit.x, medkit.z, 1.6)));
  const routeBase = clearArmedRoutes.length ? clearArmedRoutes : vRoutes;
  // Do not mix crossing lanes in one wave: perpendicular routes meet at an
  // intersection, which is where spaced cohorts would walk through each other.
  const nonCrossing = [];
  for (const rt of routeBase) {
    if (nonCrossing.some((used) => routesCross(used, rt))) continue;
    nonCrossing.push(rt);
  }
  const patrolRoutes = nonCrossing.length ? nonCrossing : routeBase;
  // Keep at least one authored lane free for the moving contract and other
  // pedestrians; armed guards retain the other non-crossing lanes.
  const armedRoutes = wcfg.contract && patrolRoutes.length>1 ? patrolRoutes.slice(0,-1) : patrolRoutes;
  let castCursor = 0;
  const nextEnemyCast = () => roster[(castCursor++) % roster.length];

  // Hitman-style contract: a named, unarmed target disguised among the civilians,
  // with a lookalike decoy (same hair, different outfit) in the crowd.
  const lookPairs = [['b', 'd'], ['d', 'o'], ['c', 'e'], ['e', 'p'], ['o', 'b'], ['q', 'r'], ['r', 'q'], ['a', 's'], ['s', 'a']];
  const lp = lookPairs[Math.floor(r() * lookPairs.length)];
  const contractCast = CAST.find((c) => c.id === lp[0]);
  const decoyCast = CAST.find((c) => c.id === lp[1]);
  let contractName = CONTRACT_NAMES[(stageIndex * 3 + waveIdx) % CONTRACT_NAMES.length];

  // Linked hostage shield with an optional flanking captor. Both are
  // anchored in the actual first-stage sightline, rather than side by side.
  const hostages = [];
  if (hostagePair) {
    const nCap=captorCount,kind=isVcop&&castSeed%2?'low-shield':'shield',pose=hostagePairPose(hostagePair,vp.cam,kind);
    let holder;
    for(let i=0;i<nCap;i++){
      const p=i===0?pose.holder:{x:hostagePair.x+Math.cos(pose.holder.faceY)*(i%2?1:-1)*1.12,y:hostagePair.y||0,z:hostagePair.z-Math.sin(pose.holder.faceY)*(i%2?1:-1)*1.12,faceY:pose.holder.faceY};
      const c=addChar(nextEnemyCast(),{...p,homeX:p.x,homeZ:p.z,role:'enemy',isTarget:true,captor:true,name:i===0?'hostage taker':'captor',spotGroup:hostagePair.group,arcadeScene:hostagePair.scene??0,weapon:'pistol_service'});
      if(!i){holder=c;c.holdingHostage=true;c.height=Math.max(c.height,1.83);}
    }
    gunmen=Math.max(0,gunmen-nCap);
    const hCast=HOSTAGE_CASTS[(stageIndex+waveIdx)%HOSTAGE_CASTS.length];
    const hostage=addChar(hCast,{...pose.hostage,homeX:pose.hostage.x,homeZ:pose.hostage.z,role:'hostage',pose:'stand',hostage:true,spotGroup:hostagePair.group,arcadeScene:hostagePair.scene??0,holderId:holder.id,hostageCrouch:pose.crouch,hostageKind:kind});
    holder.shieldId=hostage.id;
    hostages.push(hostage);
  }

  // Armed walkers share a lane group so cohorts stay spaced instead of
  // spawning inside each other; extra walkers get deterministic offsets.
  let sniperCount = Math.max(0, wcfg.sniper || 0);
  for (let i = 0; i < sniperCount; i++) {
    const sp = takeSpots(1, (s) => s.place === 'elevated', true)[0] || takeSpots(1, null, true)[0];
    if (sp) spotChar(sniperCast, sp, { role: 'sniper', isTarget: true, sniper: true, name: 'sniper', armoured: false });
  }
  const armedWalkerCount = (wcfg.boss ? 1 : 0) + (wcfg.subboss ? 1 : 0) + Math.max(0, gunmen);
  const perArmedRoute = armedRoutes.length ? Math.ceil(armedWalkerCount / armedRoutes.length) : 0;
  const routeSlots = new Map();
  function nextArmedRoute() {
    if (!armedRoutes.length) return null;
    let best = armedRoutes[0], bestN = Infinity;
    for (const rt of armedRoutes) {
      const n = routeSlots.get(rt.id) || 0;
      if (n < bestN) { bestN = n; best = rt; }
    }
    const idx = bestN;
    routeSlots.set(best.id, idx + 1);
    const spread = Math.max(1, Math.min(perArmedRoute, 4));
    return { route: best, off: (idx - (spread - 1) / 2) * 1.65 };
  }

  // Sniper contract target goes in before the armed sentries so it always gets
  // a clean visible spot away from the armed lanes; later placements keep clear.
  let contractStyle=wcfg.contractStyle || ['single','dual','meeting'][(castSeed>>>0)%3];
  if (wcfg.contract) {
    const firstName=contractName, secondName=CONTRACT_NAMES[(stageIndex*3+waveIdx+3)%CONTRACT_NAMES.length];
    const secondCast=CAST.filter(c=>c.id!==contractCast.id&&c.id!==decoyCast.id)[(castSeed>>>0)%(CAST.length-2)];
    if(contractStyle==='meeting'){
      const p=vPairs.find(p=>pairClearOfRoutes(p)&&farFromChars(p,2.6));
      if(p){
        const a=addChar(contractCast,{x:p.x-.86,y:p.y||0,z:p.z,homeX:p.x-.86,homeZ:p.z,faceY:Math.PI/2,role:'contract',isTarget:true,contract:true,name:firstName,activity:'talk',spotGroup:p.group});
        const b=addChar(secondCast,{x:p.x+.86,y:p.y||0,z:p.z,homeX:p.x+.86,homeZ:p.z,faceY:-Math.PI/2,role:'contract',isTarget:true,contract:true,name:secondName,activity:'talk',spotGroup:p.group});
        a.socialPartner=b.id;b.socialPartner=a.id;
      }else contractStyle='dual';
    }
    if(!chars.some(c=>c.role==='contract')){
    const laneClear = (s, m) => armedRoutes.every((rt) => !routeNearPoint(rt, s.x, s.z, m));
    // Prefer a clear pedestrian lane. Never share an armed patrol route.
    const safeRoute = vRoutes.find(rt=>!armedRoutes.includes(rt) && !armedRoutes.some(a=>routesCross(a,rt))
      && !routeUsedByAnyone(rt) && routeClearOfArmed(rt,0));
    if(safeRoute) walkChar(contractCast,safeRoute,{speed:0.85+r()*0.35,extra:{role:'contract',isTarget:true,contract:true,name:contractName}});
    else {
      const cs=takeSpots(1,s=>(s.y||0)<0.55&&spotClearOfArmed(s)&&laneClear(s,ARMED_GAP-0.3),true,civPool)[0]
        || takeSpots(1,s=>spotClearOfArmed(s)&&laneClear(s,ARMED_GAP-0.3),true,civPool)[0]
        || takeSpots(1,s=>farFromChars(s,1.4)&&laneClear(s,1.8),true,civPool)[0]
        || takeSpots(1,null,true,civPool)[0];
      if(cs)spotChar(contractCast,cs,{role:'contract',isTarget:true,contract:true,name:contractName});
      else {
        const rt=vRoutes.find(rt=>!routeUsedByAnyone(rt)&&routeClearOfArmed(rt,0));
        if(rt)walkChar(contractCast,rt,{extra:{role:'contract',isTarget:true,contract:true,name:contractName}});
      }
    }
    if(contractStyle==='dual'){
      const cs=takeSpots(1,s=>spotClearOfArmed(s)&&laneClear(s,2),true,civPool)[0]||takeSpots(1,s=>spotClearOfArmed(s),true,civPool)[0];
      if(cs)spotChar(secondCast,cs,{role:'contract',isTarget:true,contract:true,name:secondName});
      else contractStyle='single';
    }
    }
    contractName=chars.filter(c=>c.role==='contract').map(c=>c.name).join(' & ');
  }

  // Armed targets are a mixture of lane roamers and posted sentries; a posted
  // sentry stands on a visible spot away from the walking lanes and props.
  const canPostAt = (s) => farFromChars(s, 2.0)
    && (!bomb || Math.hypot(s.x - bomb.x, s.z - bomb.z) > 2.0)
    && (!medkit || Math.hypot(s.x - medkit.x, s.z - medkit.z) > 1.6)
    && armedRoutes.every((rt) => !routeNearPoint(rt, s.x, s.z, 1.6));
  // Relaxed fallback keeps gunmen posted when the strict spot filter runs dry.
  const relaxedPostAt = (s) => farFromChars(s, 1.6)
    && (!bomb || Math.hypot(s.x - bomb.x, s.z - bomb.z) > 1.6)
    && (!medkit || Math.hypot(s.x - medkit.x, s.z - medkit.z) > 1.6);
  // Virtua Cop areas: every armed target takes a real cover spot, rotating
  // through the three camera sections so each section has gunmen to pop up.
  const sectionCount=vp?.arcadeLayout?.scenes?.length||3;
  let arcadeSceneCursor = 0;
  function pickArmedSpot() {
    if (vp && vp.arcade) {
      for (let attempt = 0; attempt < armedPool.length + 2; attempt++) {
        const want = arcadeSceneCursor % sectionCount;
        arcadeSceneCursor = (arcadeSceneCursor + 1) % sectionCount;
        const sameSection = armedPool.filter(s => (s.scene == null || s.scene === want) && !usedSpots.has(s.id));
        // A reserved boss cover can make the crowd-gap test too strict.
        // Preserve 3 defenders per room before spilling into a later room.
        const hit = sameSection.find(s => farFromChars(s, CROWD_GAP))
          || sameSection.find(s => farFromChars(s, 0.65));
        if (hit) { usedSpots.add(hit.id); usedGroups.add(hit.group); return hit; }
      }
      return takeSpots(1, null, true, armedPool)[0] || null;
    }
    return takeSpots(1, canPostAt, true, armedPool)[0]
      || takeSpots(1, relaxedPostAt, true, armedPool)[0]
      || takeSpots(1, null, true, armedPool)[0]
      || null;
  }

  // boss / sub-boss: sometimes hold a posted spot, sometimes roam the lanes
  // (always posted behind a cover spot in a Virtua Cop area)
  let bossCast = null;
  const rivalPool=areaMode==='vcop'?rivals:rivals.filter(r=>r.style!=='ricochet');
  const rival=rivalPool[(vp.rivalIndex??castSeed)%rivalPool.length];
  if (wcfg.boss) {
    const bossRng=mulberry32(castSeed^0x61f891d3);
    const female=bossRng()<.5;const pool=BOSS_CASTS.filter(c=>/female/i.test(c.model)===female);bossCast=pool[Math.floor(bossRng()*pool.length)];
    if (bossBattle) {
      const bossMode = areaMode === 'vcop' ? 'vcop' : 'sniper';
      const bossHp = BOSS_HP[bossMode] || BOSS_HP.sniper;
      let bossCovers = [];
      if (isVcop && vp && vp.arcadeLayout && Array.isArray(vp.arcadeLayout.enemySpots)) {
        const allSpots = vp.arcadeLayout.enemySpots;
        // Three boss covers per rail section. The rest of each room's cover
        // spots stay free for the regular raiders defending that room.
        vcopBossCoverSets = [0, 1, 2].map((scene) => {
          const sceneSpots = allSpots.filter((s) => s.scene === scene);
          const band = vp.arcadeLayout.floorBands && vp.arcadeLayout.floorBands[scene];
          const bzLo = band ? Math.min(band[0], band[1]) - 0.15 : -Infinity;
          const bzHi = band ? Math.max(band[0], band[1]) + 0.15 : Infinity;
          const onFloor = sceneSpots.filter((s) => {
            const px = Number.isFinite(s.peekX) ? s.peekX : s.x;
            const pz = Number.isFinite(s.peekZ) ? s.peekZ : s.z;
            if (pz < bzLo || pz > bzHi) return false;
            const f = vcopFloorAt(vp.arcadeLayout, px, pz, 0);
            return !!f && Math.abs((s.y || 0) - f.y) <= 0.5;
          });
          const pool = onFloor.length ? onFloor : sceneSpots;
          const picked = shuffle(pool.slice(), r).slice(0, Math.min(3, pool.length));
          for (const s of picked) { usedSpots.add(s.id); usedGroups.add(s.group); }
          return picked.map((s) => ({
            x: s.x, y: s.y || 0, z: s.z,
            peekX: Number.isFinite(s.peekX) ? s.peekX : s.x,
            peekZ: Number.isFinite(s.peekZ) ? s.peekZ : s.z,
            peekSide: s.peekSide || 1, group: s.group, scene: s.scene,
          }));
        });
        bossCovers = vcopBossCoverSets[0] || [];
      } else {
        const picks = takeSpots(5, (s) => farFromChars(s, 1.6) && (!medkit || Math.hypot(s.x - medkit.x, s.z - medkit.z) > 1.6), true, armedPool);
        bossCovers = picks.map((s) => ({ x: s.x, y: s.y || 0, z: s.z, group: s.group }));
      }
      const sp0 = bossCovers[0] || null;
      if (sp0) {
        spotChar(bossCast, { x: sp0.x, y: sp0.y, z: sp0.z, scene: sp0.scene, faceY: Math.atan2(vp.cam.x - sp0.x, vp.cam.z - sp0.z), place: labels[sp0.group] || 'in cover', group: sp0.group }, {
          role: 'boss', isTarget: true, armor: 0, boss: true, bossBattle: true, bossMode,
          rival:rival.style,weapon:rival.weapon,armourClass:rival.style==='guard'?'heavy':undefined,bossCovers, bossCoverIdx: 0, hp: bossHp, maxHp: bossHp,
        });
      } else {
        let sp = null;
        if (areaMode !== 'sniper') sp = pickArmedSpot();
        else if (r() < 0.5) sp = takeSpots(1, canPostAt, true, armedPool)[0];
        if (sp) spotChar(bossCast, sp, { role: 'boss', isTarget: true, armor: 1, boss: true });
        else {
          const slot = nextArmedRoute();
          if (slot) walkChar(bossCast, slot.route, { group: 'armed-' + slot.route.id, speed: 0.56, off: slot.off, extra: { role: 'boss', isTarget: true, armor: 1, boss: true } });
          else { const sp2 = takeSpots(1, null, true)[0]; if (sp2) spotChar(bossCast, sp2, { role: 'boss', isTarget: true, armor: 1, boss: true }); }
        }
      }
    } else {
      let sp = null;
      if (areaMode !== 'sniper') sp = pickArmedSpot();
      else if (r() < 0.5) sp = takeSpots(1, canPostAt, true, armedPool)[0];
      if (sp) spotChar(bossCast, sp, { role: 'boss', isTarget: true, armor: 1, boss: true });
      else {
        const slot = nextArmedRoute();
        if (slot) walkChar(bossCast, slot.route, { group: 'armed-' + slot.route.id, speed: 0.56, off: slot.off, extra: { role: 'boss', isTarget: true, armor: 1, boss: true } });
        else { const sp2 = takeSpots(1, null, true)[0]; if (sp2) spotChar(bossCast, sp2, { role: 'boss', isTarget: true, armor: 1, boss: true }); }
      }
    }
  }
  if (wcfg.subboss) {
    let sp = null;
    if (areaMode !== 'sniper') sp = pickArmedSpot();
    else if (r() < 0.5) sp = takeSpots(1, canPostAt, true, armedPool)[0];
    if (sp) spotChar(subbossCast, sp, { role: 'subboss', isTarget: true, armor: 1 });
    else {
      const slot = nextArmedRoute();
      if (slot) walkChar(subbossCast, slot.route, { group: 'armed-' + slot.route.id, speed: 0.64, off: slot.off, extra: { role: 'subboss', isTarget: true, armor: 1 } });
      else { const sp2 = takeSpots(1, null, true)[0]; if (sp2) spotChar(subbossCast, sp2, { role: 'subboss', isTarget: true, armor: 1 }); }
    }
  }

  // gunmen first, so the contract target and civilians can keep clear of their
  // lanes: a seeded mix of posted sentries and lane walkers (all posted on a
  // cover spot in a Virtua Cop area; sniper area soldiers get cover props in game)
  for (let i = 0; i < gunmen; i++) {
    const cast = nextEnemyCast();
    let sp = null;
    if (areaMode !== 'sniper') sp = pickArmedSpot();
    else if (r() < 0.42 || (armedRoutes.length && armedRoutes.every(rt=>routeSlots.has(rt.id)))) sp = takeSpots(1, canPostAt, true, armedPool)[0];
    if (sp) { spotChar(cast, sp, { role: 'enemy', isTarget: true }); continue; }
    const slot = nextArmedRoute();
    if (slot) {
      walkChar(cast, slot.route, { group: 'armed-' + slot.route.id, speed: 0.7 + r() * 0.55, off: slot.off, extra: { role: 'enemy', isTarget: true } });
    } else {
      const sp2 = takeSpots(1, (s) => farFromChars(s, 2.2), true)[0];
      if (sp2) spotChar(cast, sp2, { role: 'enemy', isTarget: true });
    }
  }

  // civilians (never targets): a mix of standing bystanders and walkers on
  // lanes clear of every armed target and armed lane, so stray aim doesn't clip
  // a bystander. Walkers use their own unused lane and never cross another lane.
  function freeCivilianRoute() {
    const taken = vRoutes.filter((rt2) => routeUsedByAnyone(rt2));
    const cands = vRoutes.filter((rt) => !routeUsedByAnyone(rt) && !taken.some((t) => routesCross(t, rt)) && routeClearOfArmed(rt, 0.2));
    if (!cands.length) return null;
    return cands[Math.floor(r() * cands.length)];
  }
  const civCount = vp?.arcadeLayout?.train?0:vp?.arcadeLayout?.ion ? vp.arcadeLayout.civSpots.length : isChase ? 0 : (isVcop ? Math.min(10, Math.max(6, Math.round(wcfg.civilians * 0.75))) : (wcfg.civilians>0?wcfg.civilians+6:0));
  const restCasts = shuffle(CAST.filter((c) => c.id !== contractCast.id && c.id !== decoyCast.id), r);
  for (let i = 0; i < civCount; i++) {
    const cast = i === 0 ? decoyCast : restCasts[(i - 1) % restCasts.length];
    if(vp?.arcadeLayout?.ion){
      const spot=vp.arcadeLayout.civSpots[i];
      spotChar(cast,spot,{role:'civilian',shopEscape:spot.escape,activity:i%2?'look':'phone'});
      continue;
    }
    const wantsWalk = (i % 2 === 0) || r() < 0.55;
    if (wantsWalk) {
      const safeRoute = freeCivilianRoute();
      if (safeRoute) { walkChar(cast, safeRoute, { speed: 0.78 + r() * 0.45, extra: { role: 'civilian' } }); continue; }
    }
    let sp = takeSpots(1, spotClearOfArmed, true, civPool)[0];
    if (!sp) sp = takeSpots(1, (s) => farFromChars(s, 1.1) && distToArmed(s.x, s.z, s.y) >= 2.3, true, civPool)[0];
    if (sp) { spotChar(cast, sp, { role: 'civilian' }); continue; }
    const safeRoute = freeCivilianRoute();
    if (safeRoute) walkChar(cast, safeRoute, { speed: 0.78 + r() * 0.45, extra: { role: 'civilian' } });
  }
  if(areaMode==='sniper'){
    const ambient=chars.filter(c=>c.role==='civilian'&&!c.walk&&(c.y||0)<.3);
    for(const c of ambient){
      if(c.activity)continue;
      const partner=ambient.find(o=>o!==c&&!o.activity&&Math.abs(o.y-c.y)<.2&&Math.hypot(o.x-c.x,o.z-c.z)>1.2&&Math.hypot(o.x-c.x,o.z-c.z)<3.3);
      if(partner){c.activity=partner.activity='talk';c.socialPartner=partner.id;partner.socialPartner=c.id;c.faceY=Math.atan2(partner.x-c.x,partner.z-c.z);partner.faceY=Math.atan2(c.x-partner.x,c.z-partner.z);}
      else c.activity=(ambient.indexOf(c)%3===0?'phone':'look');
    }
    if(locId==='concourse'){
      for(const c of ambient.filter(o=>Math.abs(o.x)>6&&o.z>5&&!o.socialPartner)){
        c.activity='cafe';c.pose='sit';c.faceY=Math.sign(c.x)*Math.PI/2;
      }
    }
    if(locId==='avenue'){
      const seated=ambient.filter(c=>!c.socialPartner&&Math.abs(c.x)>7.4&&Math.abs(c.x)<10.3).slice(0,2);
      for(const c of seated){c.activity='cafe';c.pose='sit';c.faceY=Math.sign(c.x)*Math.PI/2;}
    }
  }
  // last-resort medkit: a leftover visible spot when hostage + bomb consumed
  // every pair in a two-pair vantage
  if (!medkit) {
    const fs = takeSpots(1, (s) => farFromChars(s, 1.2) && distToArmed(s.x, s.z, s.y) >= 2.0, true)[0]
      || takeSpots(1, (s) => farFromChars(s, 0.8), true)[0]
      || takeSpots(1, null, true)[0];
    if (fs) medkit = { x: fs.x, y: (fs.y || 0) + 1.15, z: fs.z, r: 0.62, taken: false, spotGroup: fs.group };
  }

  // Seeded weapon variation without changing the encounter's spawn positions.
  const weaponChoices=['rifle_carbine','rifle_field','rifle_tactical','pistol_compact','pistol_service','pistol_tactical'];
  const regular=chars.filter(c=>c.role==='enemy'&&!c.captor);
  regular.forEach((c,i)=>{c.weapon=weaponChoices[(castSeed+i*5)%weaponChoices.length];});

  if(isVcop&&!bossBattle){
    const groups=new Map();
    for(const c of regular){if(!c.walk&&Number.isFinite(c.arcadeScene)){const a=groups.get(c.arcadeScene)||[];a.push(c);groups.set(c.arcadeScene,a);}}
    for(const [g,a] of groups)if(a.length>=2){const c=a[(castSeed+g)%a.length];c.shotgunner=true;c.weapon='shotgun_pump';c.name='shotgun rusher';c.hp=SHOTGUN_RUSHER_HP;c.maxHp=SHOTGUN_RUSHER_HP;}
  }
  // A sniper is a weapon/AI role, independent of the mission camera mode.
  // Keep the original total and avoid converting a shotgun rusher or captor.
  const candidates=regular.filter(c=>!c.shotgunner&&!c.mountedGunner);
  const byScene=new Map();
  for(const c of candidates){
    const key=isVcop?(c.arcadeScene??0):isChase?(c.chaseReserve?1:0):0;
    const list=byScene.get(key)||[];list.push(c);byScene.set(key,list);
  }
  for(const [key,list] of byScene){
    const already=chars.some(c=>c.role==='sniper'&& (isVcop?(c.arcadeScene??0)===key:isChase?(c.chaseReserve?1:0)===key:true));
    if(!already&&list.length>=1&&(list.length>=2||isVcop&&regular.some(c=>c.shotgunner&&c.arcadeScene===key))){
      const c=list[(castSeed+key)%list.length];c.role='sniper';c.sniper=true;c.name=c.carGunner?'pursuit sniper':'sniper';
    }
  }
  sniperCount=chars.filter(c=>c.role==='sniper').length;
  for(const c of chars.filter(c=>c.role==='sniper'))c.weapon=['sniper_marksman','sniper_urban','sniper_heavy'][castSeed%3];
  if(areaMode==='sniper'){
    // Sniper sections field the full enemy mix - sidearm, assault, heavy and
    // a marksman - and never a shotgun rusher.
    const armed=chars.filter(c=>c.isTarget&&(c.role==='enemy'||c.role==='sniper'));
    const kinds=['pistol','assault','heavy'];
    const pistols=['pistol_compact','pistol_service','pistol_tactical'];
    const rifles=['rifle_carbine','rifle_field'];
    const off=castSeed>>>0;
    let n=0;
    for(const c of armed){
      if(c.role==='sniper')continue;
      const kind=kinds[(off+n++)%kinds.length];
      c.weapon=kind==='pistol'?pistols[(off+n)%pistols.length]:kind==='assault'?rifles[(off+n)%rifles.length]:'rifle_tactical';
    }
    const habits=Object.keys(SNIPER_HABITS);
    let i=0;
    for(const c of chars){
      if(!c.isTarget||c.role==='contract'||c.captor||(c.role==='boss'&&c.bossBattle))continue;
      c.sniperHabit=habits[((castSeed>>>0)+i++)%habits.length];
    }
    splitSniperPatrols(chars,walkGroups);
  }
  // Regular rocket troopers: 3 HP each and a barrel-style blast on death.
  // One seeded trooper per ground encounter; helicopter airstrike waves keep
  // the rocket commander as their only launcher.
  const rocketPool=chars.filter(c=>c.role==='enemy'&&c.isTarget&&!c.captor&&!c.shotgunner&&!c.mountedGunner);
  if(areaMode!=='vcop'&&rocketPool.length&&wcfg.scenario!=='airstrike'&&(!isChase||!chars.some(c=>c.rocketChaseBoss))){
    const snipers=areaMode==='sniper'?rocketPool.filter(c=>c.weapon==='rifle_tactical'):[];
    const reserves=rocketPool.filter(c=>!c.chaseReserve);
    const base=snipers.length?snipers:reserves.length?reserves:rocketPool;
    const h=((castSeed>>>0)^Math.imul(waveIdx+1,0x45d9f3b))>>>0;
    const groups=isVcop?[...new Set(base.map(c=>c.arcadeScene??0))].map(g=>base.filter(c=>(c.arcadeScene??0)===g)):[base];
    for(const pool of groups){const trooper=pool[h%pool.length],hp=rocketTrooperHp(areaMode);
      trooper.rocketTrooper=true;trooper.weapon='rocket_arcade';trooper.name='rocket trooper';trooper.hp=hp;trooper.maxHp=hp;}

  }
  chars.forEach((ch,i)=>assignEnemyArmour(ch,areaMode,castSeed,i));
  const targets = [];
  chars.forEach((ch, i) => { if (ch.isTarget) targets.push(i); });
  // dossier order: gunmen, snipers, sub-boss, boss, then the hidden contract
  const roleOrder = { enemy: 0, sniper: 1, subboss: 2, boss: 3, contract: 4 };
  const ordered = targets
    .map((ti) => ({ ch: chars[ti], i: ti }))
    .sort((a, b) => (roleOrder[a.ch.role] - roleOrder[b.ch.role]) || (a.i - b.i));
  const targetsInfo = ordered.map((x, k) => {
    const tagNo = k + 1;
    x.ch.tag = tagNo;
    return {
      tag: tagNo,
      key: x.ch.role,
      cast: x.ch.cast,
      name: x.ch.name || '',
      captor: !!x.ch.captor,
      rocketTrooper: !!x.ch.rocketTrooper,
      sniper: x.ch.role === 'sniper',
      boss: x.ch.role === 'boss',
      contract: x.ch.role === 'contract',
      label: targetLabel(x.ch.cast),
      place: labels[x.ch.spotGroup] || 'on the move',
      short: x.ch.rocketTrooper ? 'rocket trooper' : x.ch.role === 'boss' ? 'boss' : x.ch.role === 'subboss' ? 'sub-boss' : x.ch.role === 'contract' ? 'contract' : x.ch.role === 'sniper' ? 'sniper' : x.ch.role === 'car' ? (x.ch.bossVehicle?'convoy boss':'pursuit car') : x.ch.carGunner ? 'window gunner' : x.ch.shotgunner ? 'shotgun rusher' : x.ch.captor ? 'captor' : 'gunman',
    };
  });

  let scenario = wcfg.scenario || (wantHostage ? 'rescue' : wcfg.bomb ? 'bomb' : wcfg.boss ? 'boss' : wcfg.contract ? 'contract' : 'assault');
  if (areaMode !== 'sniper' && (scenario === 'contract' || scenario === 'duel' || scenario === 'rescue'&&!wantHostage)) scenario = 'assault';
  const sinfo = SCENARIO_INFO[scenario] || SCENARIO_INFO.assault;
  const sniperWipe = areaMode === 'sniper' && !bossBattle;
  const scenarioMult = (scenario === 'assault' || scenario === 'airstrike' || scenario === 'duel') ? 1.2 : scenario === 'bomb' ? 1.1 : 1;
  let objectiveShort = sinfo.short;
  if (scenario === 'rescue') objectiveShort = `Free the hostage - aim above the shield and drop ${captorCount} captor${captorCount === 1 ? '' : 's'} and wipe every armed enemy`;
  else if (scenario === 'bomb') objectiveShort = `Defuse the charge - ${bomb ? bomb.timer : 42}s on the clock`;
  else if (scenario === 'duel') objectiveShort = `Take down the enemy sniper${sniperCount === 1 ? '' : 's'} - watch the DANGER ring`;
  else if (scenario === 'airstrike') objectiveShort = `Clear the rooftop from the helicopter - ${wcfg.gunmen + gunmanExtra} armed targets`;
  else if (scenario === 'boss' && bossCast) objectiveShort = bossBattle
    ? `BOSS BATTLE - take down ${rival.name} (${BOSS_HP[areaMode === 'vcop' ? 'vcop' : 'sniper']} HP, headshots x2)`
    : `Take down ${bossCast.name || 'the boss'}${bomb ? ' and defuse the charge' : ''} - protect the crowd`;
  else if (scenario === 'contract' && contractName) objectiveShort = `Contract kill - drop ${contractName} and wipe every armed enemy`;
  const modeLabel = areaMode === 'vcop' ? 'VIRTUA COP' : areaMode === 'chase' ? 'CAR CHASE' : 'SNIPER';
  if (areaMode === 'vcop') objectiveShort = `VIRTUA COP - hold the crosshair: ${objectiveShort}`;
  else if (areaMode === 'chase') objectiveShort = (vp.forwardChase?'INTERCEPT':'ESCAPE')+' · '+(chars.some(c=>c.rocketChaseBoss)?'Shoot down rocket barrages':'Evade the mounted gun')+' across three phases';
  const objectives = [];
  if (areaMode === 'vcop') objectives.push({ kind: 'mode', text: 'Virtua Cop street - raiders pop from cover and sprint between spots; ducking resets their aim; close calls pay x1.5' });
  if (areaMode === 'chase') objectives.push({ kind: 'mode', text: objectiveShort+'. '+'Boss 15 HP / truck 30 HP. Only escort drivers and tyres are vulnerable. Hold Space to lean out.' });
  if (sniperWipe) objectives.push({ kind: 'mode', text: 'Wipe-out rule - every armed target in the area must be down to clear it; civilians stay out of your sights' });
  if (wantHostage) objectives.push({ kind: 'rescue', text: `Hostage rescue - drop ${captorCount} captors` });
  if (bomb) objectives.push({ kind: 'bomb', text: `Disarm the charge - ${bomb.timer}s` });
  if (sniperCount) objectives.push({ kind: 'sniper', text: `Enemy sniper${sniperCount === 1 ? '' : 's'} - take down first` });
  if (wcfg.contract) objectives.push({ kind: 'contract', text: `Contract kill - ${contractName} (every armed enemy must also drop)` });
  if (wcfg.boss && bossCast) objectives.push({ kind: 'boss', text: bossBattle ? `Boss battle - ${rival.name} (${BOSS_HP[areaMode === 'vcop' ? 'vcop' : 'sniper']} HP) - ${rival.tell}. Headshots deal double damage.` : `Boss - ${bossCast.name || 'target'}` });
  if (wcfg.subboss) objectives.push({ kind: 'subboss', text: 'Armoured sub-boss - headshot' });

  const note = def.note
    + (sniperWipe ? ' Wipe every armed enemy in the area to clear it - the area ends only when every target is down.' : '')
    + (wcfg.contract ? ` Contract kill: find and drop ${contractName}; identify the assigned targets; they seek cover after your first shot and attempt to escape 30 seconds later.` : '')
    + (wantHostage ? ` the hostage is held in front of a captor; use a precise headshot in sniper levels; captors are counting down, so drop every captor before the timer runs out.` : '')
    + (bomb ? ' a planted charge is ticking down - put a round through the pulsing device before the timer ends.' : '')
    + (medkit ? ' a green medkit floats in the scene - shoot it to recover a strike.' : '')
    + (wcfg.contract ? ' a high-value target is hiding among the civilians - find them by description.' : '')
    + (bossBattle ? ' Boss battle: the boss never stops aiming, every hit cancels the shot and forces a cover change, and headshots deal double damage.' : '')
    + (areaMode === 'vcop'
      ? ' Virtua Cop street: the camera rides three neon sections; gunmen pop up from behind pillars, cars, crates, skips and barriers, duck under fire and sprint to new cover when allies drop. Raiders take turns aiming according to your difficulty; taking cover resets the fuse, and dropping one while it is aiming pays a close-call bonus. Civilians bolt for the pavement edge or a doorway as soon as shooting starts.'
      : areaMode === 'chase'
        ? ' '+objectiveShort+'.'+' Escort cars have 10 HP and drivers have 5 HP; up to two shooters ride in each vehicle.'
        : ' Every gunman uses cover: they stand behind low cover pieces, and when a soldier drops they duck or run back to cover. Only the active aiming enemies can fire; other gunmen wait their turn. Civilians near gunfire run for cover or off the edge.');
  return {
    chars, walkGroups, targets, targetsInfo, time: wcfg.time + (isChase ? rules.extraCars*12 : rules.extraGuards*3), note, difficulty:normalizeDifficulty(difficulty),
    bossCoverSets: vcopBossCoverSets,
    mode: areaMode, modeLabel, modeShort: areaMode, forwardChase: !!vp.forwardChase,
    bossBattle, bossName: bossCast ? (bossBattle?rival.name:bossCast.name||'boss') : null,
    scenario, scenarioLabel: sinfo.label, scenarioMult, objective: sinfo.short, objectiveShort,
    objectives, hostageCount: hostages.length, hostageGroup: hostagePair ? hostagePair.group : null,
    hostageTime: wantHostage ? (wcfg.hostageTime || 32) : 0,
    bomb, bombTimer: bomb ? bomb.timer : 0, medkit,
    contract: !!wcfg.contract, contractStyle,
    sniperVariant: wcfg.sniperVariant || null,
    vantage: { name: vp.name, cam: vp.cam, look: vp.look, roadStops: vp.roadStops || null, road: !!vp.road, roadLooks: vp.roadLooks || null, roadCtrl: vp.roadCtrl || null, roadTransitions: vp.roadTransitions || null, roadAreas: vp.roadAreas || null, roadFloors: vp.roadFloors || null, arcade: !!vp.arcade, arcadeLayout: vp.arcadeLayout || null },
  };
}

// Two linked encounters on one real map. Air clearance removes all roof
// hostiles; the ground sweep begins on the cleared helipad and follows the
// actual downstairs corridors into the lower wings.
export function makeRoofOperation(seed,stageIndex,difficulty='normal'){
  const roofTheme=stageIndex%2?'harbour':'communications',locId='skyline';
  const layout=generateVcopLayout({seed,stageIndex,waveIndex:7,style:'rooms',rooftop:true,roofTheme,locId,minCovers:8});
  const room=layout.rooms[0];
  const rng=mulberry32((seed^0x4189d32f^Math.imul(stageIndex+1,97))>>>0);
  const def={...STAGES[0],title:roofTheme==='harbour'?'Harbour relay insertion':'Glassline tower insertion',location:locId};
  // Keep a clear lane from the stairs to the landing pad. Pair both sets
  // of actors with the same physical cover and keep every anchor outdoors.
  // Keep every firing position ahead of the stairwell's front plane,
  // including the lateral limits of the helicopter orbit.
  // Frame the entire rooftop from the landing-side edge, in room-local coordinates.
  const rc=Math.cos(room.yaw),rs=Math.sin(room.yaw);
  const roofPoint=(x,z)=>({x:room.center.x+x*rc+z*rs,z:room.center.z-x*rs+z*rc});
  const landing=layout.scenes[0];
  Object.assign(landing.cam,roofPoint(0,room.halfD-0.85));
  Object.assign(landing.look,roofPoint(0,-1.8));
  const flight=rooftopFlight(layout),initial=aerialPose(flight,0);
  const bays=[[-4.2,-2.5],[4.2,-2.5],[-1.65,-1.7],[1.65,-1.7],[-4.0,0.1],[4.0,0.1],[-2.0,2.1],[2.0,2.1]];
  const props=layout.covers.filter(s=>s.scene===0);
  layout.enemySpots.filter(s=>s.scene===0).forEach((spot,i)=>{
    const [x,z]=bays[i%bays.length],cv=props[i];
    const cover=roofPoint(x,z),enemy=roofPoint(x,z-1.22);
    Object.assign(cv,{...cover,rot:room.yaw,kind:'crates'});
    Object.assign(spot,{...enemy,peekX:enemy.x,peekZ:enemy.z,peekSide:-Math.sign(x),group:cv.group,faceY:Math.atan2(landing.cam.x-enemy.x,landing.cam.z-enemy.z)});
  });
  // Pair each defender with the room's actual prop on the line from the camera.
  // Use one anchor for initial placement, reserve destinations and return moves.
  for(const [i,scene] of layout.scenes.entries()){
    const covers=layout.covers.filter(c=>c.scene===i);
    const spots=layout.enemySpots.filter(p=>p.scene===i);
    spots.forEach((p,j)=>{
      const c=covers[j];if(!c)return;
      const column=c.kind==='pillar'||c.kind==='foundation';
      if(!column){c.kind='barrier';c.group='vc-barrier';c.insertionWall=true;c.wallHeight=i===0?1.34:1.28;}
      const dx=c.x-scene.cam.x,dz=c.z-scene.cam.z,d=Math.hypot(dx,dz)||1;
      const back=column?1.04:.84,x=c.x+back*dx/d,z=c.z+back*dz/d;
      if(!column)c.rot=Math.atan2(-dx,-dz);
      Object.assign(p,{x,z,peekX:x,peekZ:z,faceY:Math.atan2(-dx,-dz),group:c.group});
    });
  }
  layout.spots=layout.enemySpots.concat(layout.civSpots);
  const roofSpots=layout.enemySpots.filter(s=>s.scene===0).map(s=>({...s,place:'on the rooftop'}));
  // Additional marked standing areas, away from the helipad and existing
  // cover footprints, for high difficulty. Same XZ coordinates as the roof.
  const c=Math.cos(room.yaw),ss=Math.sin(room.yaw),fy=room.floorY;
  for(const x of [-5.4,5.4]){
    const wall=roofPoint(x,2.7),rot=Math.atan2(landing.cam.x-wall.x,landing.cam.z-wall.z);
    layout.covers.push({...wall,scene:0,y:fy,rot,kind:'barrier',group:'vc-barrier',insertionWall:true,wallHeight:1.34});
    roofSpots.push({x:wall.x-.84*Math.sin(rot),z:wall.z-.84*Math.cos(rot),y:fy,id:'pad-'+x,
      group:'vc-barrier',place:'helipad flank',scene:0,faceY:rot});
  }
  const airLoc={...LOCATIONS.skyline,spots:roofSpots,pairs:[],routes:[],title:def.title};
  const airVp={name:'the circling helicopter',...initial,spots:roofSpots.map(s=>s.id),armedSpots:roofSpots.map(s=>s.id),pairs:[],routes:[],labels:{},floorY:fy};
  const air=makeWave(def,airLoc,locId,stageIndex,7,{gunmen:3,sniper:1,boss:false,hostage:false,contract:false,bomb:false,civilians:0,scenario:'airstrike',time:170},rng,airVp,'sniper',difficulty);
  const candidates=roofSpots.slice(0,Math.max(5,layout.enemySpots.filter(s=>s.scene===0).length));
  const safe=p=>Math.abs((p.x-room.center.x)*c-(p.z-room.center.z)*ss)>2.7||(p.x-room.center.x)*ss+(p.z-room.center.z)*c>-room.halfD+4.2;
  // Prefer covers outside the stairwell; preserve all five backup actors.
  const reserve=[...shuffle(candidates.filter(safe),rng),...shuffle(candidates.filter(p=>!safe(p)),rng)].slice(0,5);
  const entry={x:room.center.x+(-room.halfD+1.1)*ss,z:room.center.z+(-room.halfD+1.1)*c,y:fy};
  const roofDoor={x:room.center.x+(-room.halfD+4.35)*ss,z:room.center.z+(-room.halfD+4.35)*c,y:fy};
  reserve.forEach((spot,i)=>{
    const boss=i===reserve.length-1,cast=boss?BOSS_CASTS[(seed>>>0)%BOSS_CASTS.length]:soldierOrder(seed)[i];
    const ch={...spot,id:'roof-reserve-'+i,cast,height:cast.height||1.78,homeX:spot.x,homeZ:spot.z,phase:rng()*10,role:boss?'boss':'enemy',isTarget:true,roofReserve:true,roofReserveOrder:i,roofEntry:entry,roofDoor,weapon:boss?'rocket_arcade':i%2?'rifle_field':'pistol_service',rpgBoss:boss,hp:boss?10:undefined,maxHp:boss?10:undefined,aimAgain:boss?4.25:undefined,name:boss?'rocket commander':'rooftop reinforcement',tag:air.targetsInfo.length+1,spotGroup:spot.group,pose:'stand',armor:0};
    if(boss){
      const anchors=layout.enemySpots.filter(s=>s.scene===0).map(s=>({...s}));
      anchors.sort((a,b)=>Math.hypot(a.x-spot.x,a.z-spot.z)-Math.hypot(b.x-spot.x,b.z-spot.z));
      ch.bossCovers=anchors.slice(0,Math.max(3,anchors.length)).map(({x,y,z,group,peekX,peekZ,peekSide})=>({x,y,z,group,peekX,peekZ,peekSide}));
      if(ch.bossCovers.length){const a=ch.bossCovers[0];ch.homeX=a.x;ch.homeZ=a.z;ch.coverGroup=a.group;}
    }
    air.targets.push(air.chars.length);assignEnemyArmour(ch,'sniper',seed,i);
    air.chars.push(ch);
    air.targetsInfo.push({tag:ch.tag,key:ch.role,cast,name:ch.name,boss,contract:false,label:targetLabel(cast),place:'on the rooftop',short:ch.name});
  });
  // The landing fight: keep the roof cover spots in the ground wave so that
  // after the helicopter clearing there is a roof crew that comes up from the
  // roof-access entrance before the rail descends into the tower.
  const groundLayout={...layout,enemySpots:layout.enemySpots.slice(),civSpots:layout.civSpots.filter(s=>s.scene>0)};
  groundLayout.spots=groundLayout.enemySpots.concat(groundLayout.civSpots);
  groundLayout.pairs=layout.pairs.filter(p=>p.scene>0);
  const groundLoc={...LOCATIONS.skyline,spots:groundLayout.spots,pairs:groundLayout.pairs,routes:[],title:def.title};
  const vp={name:'the roof landing and lower tower floors',cam:layout.scenes[0].cam,look:layout.scenes[0].look,
    spots:groundLayout.spots.map(s=>s.id),armedSpots:groundLayout.enemySpots.map(s=>s.id),civSpots:groundLayout.civSpots.map(s=>s.id),
    pairs:groundLayout.pairs.map(p=>p.id),routes:[],labels:layout.labels,roadStops:layout.scenes.map(s=>s.cam),
    roadLooks:layout.scenes.map(s=>s.look),roadCtrl:layout.railCtrl,road:true,arcade:true,arcadeLayout:groundLayout,floorY:fy,
    roadTransitions:layout.transitions,roadAreas:layout.areas,roadFloors:layout.floors};
  const ground=makeWave(def,groundLoc,locId,stageIndex,8,{gunmen:5,sniper:0,boss:false,hostage:false,contract:false,bomb:false,civilians:8,scenario:'assault',time:100},rng,vp,'vcop',difficulty);
  const finish=(w,mode,vp)=>{
    w.location=locId;w.locationTitle=def.title;w.vantageOrderIndex=0;w.weather='clear';w.weatherLabel='clear';w.weatherRain=false;
    w.missionLayout=layout;w.linkedRoof=layout.id;w.mode=mode;w.arcade=mode==='vcop';w.arcadeLayout=mode==='vcop'?groundLayout:null;
    w.rangeMin=Math.round(Math.min(...w.chars.map(ch=>Math.hypot(ch.x-vp.cam.x,ch.y+1-vp.cam.y,ch.z-vp.cam.z))));
    w.rangeMax=Math.round(Math.max(...w.chars.map(ch=>Math.hypot(ch.x-vp.cam.x,ch.y+1-vp.cam.y,ch.z-vp.cam.z))));
  };
  finish(air,'sniper',airVp);finish(ground,'vcop',vp);
  air.airborne=flight;air.modeLabel='HELICOPTER SNIPER';air.scenarioLabel='roof clearance';air.objectiveShort='Clear both waves; shoot down the commander’s rockets (2 HP)';
  ground.roofLanding=true;ground.modeLabel='ROOFTOP INSERTION';ground.scenarioLabel='tower descent';ground.objectiveShort='Fight off the roof-access wave, then sweep the lower floors';
  return [air,ground];
}

// Ground-to-air journeys must clear a playable stair-and-roof route before boarding.
export function makeExtractionWave(seed,difficulty='normal'){
  const arc=generateVcopLayout({seed,stageIndex:5,waveIndex:9,style:'rooms',rooftop:true,roofExtraction:true,locId:'skyline',minCovers:12});
  const loc={...LOCATIONS.skyline,spots:arc.enemySpots,pairs:[],routes:[]};
  const vp={name:'service stairs and extraction roof',...arc.scenes[0],arcade:true,arcadeLayout:arc,road:true,roadStops:arc.scenes.map(s=>s.cam),roadLooks:arc.scenes.map(s=>s.look),roadCtrl:arc.railCtrl,roadTransitions:arc.transitions,roadAreas:arc.areas,roadFloors:arc.floors,floorY:arc.floors[0],spots:arc.enemySpots.map(s=>s.id),armedSpots:arc.enemySpots.map(s=>s.id),civSpots:[],pairs:[],routes:[],labels:arc.labels};
  const w=makeWave(STAGES[0],loc,'skyline',5,9,{gunmen:5,civilians:0,scenario:'assault',time:120},mulberry32(seed),vp,'vcop',difficulty);
  return Object.assign(w,{arcade:true,arcadeLayout:arc,location:'skyline',locationTitle:'Glassline extraction',vantageOrderIndex:0,roofExtraction:true,modeLabel:'ROOF EXTRACTION',scenarioLabel:'secure the helipad',objectiveShort:'Clear the stair landings and rooftop before boarding',weather:'clear',weatherLabel:'Clear',weatherRain:false,rangeMin:3,rangeMax:60});
}
export function routeAirTransfers(waves,seed,difficulty){
  for(let i=1;i<waves.length;i++){
    const from=waves[i-1],to=waves[i];
    if(to.airborne&&!from.airborne&&!from.roofExtraction&&!from.roofOverwatch){
      const roof=makeExtractionWave((seed^Math.imul(i+1,0x74c5a31))>>>0,difficulty);
      waves.splice(i++,0,roof);
      // Seeded alternate: secure the roof, then take a sniper overwatch
      // position before the scheduled flight. No second stair sweep.
      const overwatch=seed===((hashSeed('TROOFSNIPER')^0x7e57c0de)>>>0) || mulberry32((seed^Math.imul(i+1,0x51c3a7))>>>0)()<.5;
      if(overwatch){
        const sniper=makeTestContract('TCONTRR','a',difficulty).waves[0];
        sniper.roofOverwatch=true;
        sniper.modeLabel='ROOFTOP SNIPER';
        sniper.objectiveShort='Clear the distant targets before helicopter pickup';
        waves.splice(i++,0,sniper);
      }
    }else if(from.airborne&&!to.airborne&&!to.roofLanding){
      const ground=makeRoofOperation((seed^Math.imul(i+1,0x51e9))>>>0,3,difficulty)[1];
      ground.airExitRappel=true;
      waves.splice(i++,0,ground);
    }
  }
  return waves;
}

function makeLineWave(seed,difficulty){
  const arc=metroLine(seed),locId='metro',loc={...LOCATIONS.metro,spots:arc.spots,pairs:[],routes:[]};
  const vp={name:arc.name,...arc.scenes[0],arcade:true,arcadeLayout:arc,road:true,roadStops:arc.scenes.map(s=>s.cam),roadLooks:arc.scenes.map(s=>s.look),roadCtrl:arc.railCtrl,roadTransitions:arc.transitions,roadAreas:arc.areas,roadFloors:arc.floors,floorY:0,spots:arc.spots.map(s=>s.id),armedSpots:arc.enemySpots.map(s=>s.id),civSpots:arc.civSpots.map(s=>s.id),pairs:[],routes:[],labels:arc.labels};
  const w=makeWave(STAGES[0],loc,locId,4,1,{gunmen:5,civilians:8,scenario:'assault',time:100},mulberry32(seed),vp,'vcop',difficulty);
  w.arcadeLayout=arc;
  configureTrain(w);
  return Object.assign(w,{arcade:true,arcadeLayout:arc,location:locId,locationTitle:'Night Line',vantageOrderIndex:0,weather:'clear',weatherLabel:'Clear',weatherRain:false,rangeMin:3,rangeMax:66});
}
// Independent stream so route choices and difficulty never reroll the events.
// Space flights out and keep Night Line paired with the station approach.
export function campaignEvents(seed){
  const rng=mulberry32((seed^0x782a55bd)>>>0);
  const flights=shuffle(['roofHarbour','roofTower','airConvoy','pursuit'],rng);
  const ground=shuffle(['ifv','heliv','roadGunship',null,null],rng);
  return [flights[0],ground[0],flights[1],ground[1],'metro',
          flights[2],ground[2],ground[3],flights[3],ground[4]];
}

export function makeStageContract(seed, index, route, difficulty = 'normal') {
  const rules = difficultyRules(difficulty);
  const si = clamp(index, 0, STAGE_COUNT - 1);
  const order = runStageOrder(seed);
  const poolIndex = order[si];
  const def = STAGES[poolIndex];
  // Entry choices never modify the original seeded stage.
  const r = mulberry32((seed ^ Math.imul(si + 1, 0x9e3779b1)) >>> 0);
  // Every stage runs four areas: one normal Virtua Cop fight, one sniper area
  // and one car chase in seeded order, then a boss finale that alternates
  // between VCOP and sniper bosses across the stage rotation.
  const mobileModes = shuffle(['vcop', 'sniper', 'chase'], r);
  const finalMode = si % 2 ? 'sniper' : 'vcop';
  const modeOrder = [...mobileModes, finalMode];

  const wind = 0;   // arcade rounds fly dead straight: no wind drift

  // One mission = a big four-area route: the home district plus three other
  // districts, all different scenes. Each area uses a seeded vantage of its own
  // district; the camera turns and walks automatically to the next area.
  const routeInfo = stageRoute(seed, poolIndex, def.location, 'a');
  const routeLocs = routeInfo.locations;
  const weatherShift = Math.floor(r() * 3);
  // Guarantee variety within every stage: one of the two Virtua Cop areas is
  // an outdoor street, the other an indoor room-to-room run, in seeded order.
  const vcopStyles = r()<.5 ? ['street','rooms'] : ['rooms','street'];
  let vcopSlot = 0;
  const waveCount = Math.max(WAVES_PER_STAGE, modeOrder.length);
  const waves = Array.from({ length: waveCount }, (_, wi) => {
    const isBossWave = wi === waveCount - 1;
    // Non-boss areas only draw from the stage's ordinary wave templates; the
    // final area uses the last template and then becomes that mode's boss.
    const templateCount = Math.max(1, def.waves.length - 1);
    const baseCfg = isBossWave ? def.waves[def.waves.length - 1] : def.waves[wi % templateCount];
    let wcfg = Object.assign({}, baseCfg);
    // The final area of every stage is a boss battle in that area's mode.
    if (isBossWave) {
      wcfg = Object.assign({}, wcfg, {
        boss: true, bossBattle: true, subboss: false, contract: false, hostage: false,
        captors: 0, bomb: false, bombTime: 0, sniper: 0, gunmen: 0,
        civilians: Math.min(wcfg.civilians || 0, 14), scenario: 'boss',
      });
    }
    const waveLocId = routeLocs[wi % routeLocs.length];
    let waveLoc = LOCATIONS[waveLocId] || LOCATIONS.avenue;
    const waveMode = modeOrder[wi % modeOrder.length];
    let sniperVariant = null;
    if (waveMode === 'sniper' && !isBossWave) {
      // Sniper areas alternate between the two headline jobs - a contract kill
      // or a hostage rescue - and every armed enemy in the scene must be wiped
      // either way; there is no contract-only clear.
      const variants = ['contract', 'hostage'];
      sniperVariant = variants[si % variants.length];
      const baseCiv = Math.min(28, Math.max(14, Number(wcfg.civilians) || 16));
      const baseTime = Math.max(Number(wcfg.time) || 60, 82);
      if (sniperVariant === 'contract') {
        wcfg = Object.assign({}, wcfg, {
          contract: true, gunmen: Math.max(4, Number(wcfg.gunmen) || 4),
          sniper: 0, boss: false, bossBattle: false,
          subboss: 0, bomb: false, hostage: false, captors: 0,
          civilians: baseCiv, scenario: 'contract', time: baseTime,
        });
      } else {
        wcfg = Object.assign({}, wcfg, {
          contract: false, gunmen: Math.max(4, Number(wcfg.gunmen) || 4),
          sniper: 0, boss: false, bossBattle: false,
          subboss: 0, bomb: false, hostage: true, captors: 2,
          civilians: baseCiv, scenario: 'rescue', time: baseTime,
        });
      }
      wcfg.sniperVariant = sniperVariant;
    }
    let vpIdx = -1, vp;
    if (waveMode === 'chase') {
      const forward=route==='intercept'||(route!=='escape'&&!!(si%2));
      vp = {
        name: forward?'the convoy pursuit':'the pursuit road', forwardChase:forward, rocketCommander:((seed^si)&1)!==0, baseCarCount:si%2?6:8, cam: { ...CHASE_CAM }, look: { ...CHASE_LOOK },
        spots: [], armedSpots: [], civSpots: [], pairs: [], routes: [], labels: {},
        roadStops: null, roadLooks: null, roadCtrl: null,
        road: false, arcade: false, arcadeLayout: null, floorY: 0,
        roadTransitions: null, roadAreas: null, roadFloors: null,
      };
      waveLoc = Object.assign({}, waveLoc, { spots: [], pairs: [], routes: [] });
    } else if (waveMode === 'vcop') {
      const style = vcopStyles[vcopSlot++ % vcopStyles.length];
      const arc = generateVcopLayout({
        seed, stageIndex: si, waveIndex: wi, route: 'a', style, locId: si===4&&!isBossWave?'metro':waveLocId, roomTheme:si!==4&&style==='rooms'&&!isBossWave&&!EXPANSION_SPECS[waveLocId]?(['mall','office','clinic','foodhall','theatre',undefined][si%6]):undefined, minCovers:12,
      });
      vp = {
        name: arc.name, cam: arc.scenes[0].cam, look: arc.scenes[0].look,
        spots: arc.spots.map((s) => s.id),
        armedSpots: arc.enemySpots.map((s) => s.id),
        civSpots: arc.civSpots.map((s) => s.id),
        pairs: arc.pairs.map((p) => p.id),
        routes: [], labels: arc.labels,
        roadStops: arc.scenes.map((sc) => sc.cam),
        roadLooks: arc.scenes.map((sc) => sc.look),
        roadCtrl: arc.railCtrl,
        road: true, arcade: true, arcadeLayout: arc,
        floorY: Array.isArray(arc.floors) ? arc.floors[0] : 0,
        roadTransitions: (arc.transitions || null),
        roadAreas: (arc.areas || null),
        roadFloors: (arc.floors || null),
      };
      waveLoc = Object.assign({}, waveLoc, { spots: arc.spots, pairs: arc.pairs, routes: [] });
    } else {
      vpIdx = Math.floor(r() * waveLoc.vantages.length);
      const baseVp = waveLoc.vantages[vpIdx];
      // Drop the sniper aim point slightly: world targets rise in the frame,
      // leaving clear space above mobile thumbs and the bottom edge.
      vp = Object.assign({}, baseVp, {
        look: { x: baseVp.look.x, y: baseVp.look.y - SNIPER_LOOK_DROP, z: baseVp.look.z },
      });
    }
    if(waveMode==='vcop'&&!isBossWave&&vp.arcadeLayout?.rooms?.[0]?.enclosed&&((seed+si+wi)%3===0)){wcfg.hostage=true;wcfg.captors=2;wcfg.scenario='rescue';wcfg.bomb=false;wcfg.hostageTime=45;}
    const w = makeWave(def, waveLoc, waveLocId, poolIndex, wi, wcfg, r, vp, waveMode, difficulty);
    if (sniperVariant) w.sniperVariant = sniperVariant;
    w.arcade = !!(vp && vp.arcade);
    w.arcadeLayout = (vp && vp.arcadeLayout) || null;
    const cam = vp.cam;
    let wmin = Infinity, wmax = 0;
    for (const ch of w.chars) {
      const d = Math.hypot(ch.x - cam.x, (ch.y + (ch.height || 1.8) * 0.55) - cam.y, ch.z - cam.z);
      if (d < wmin) wmin = d;
      if (d > wmax) wmax = d;
    }
    w.location = waveLocId;
    w.locationTitle = waveLoc.title;
    w.vantageOrderIndex = vpIdx;
    w.stageAreaLabel = `area ${wi + 1}`;
    w.weather = (def.weathers && def.weathers[(wi + weatherShift) % def.weathers.length]) || wcfg.weather || 'clear';
    const winfo = WEATHER_INFO[w.weather] || WEATHER_INFO.clear;
    w.weatherLabel = winfo.label;
    w.weatherRain = !!winfo.rain;
    w.rangeMin = Math.round(wmin);
    w.rangeMax = Math.round(wmax);
    return w;
  });

  reorderForEntry(waves,route);
  const event=campaignEvents(seed)[si];
  // Let the player see the first flight immediately after the opening level.
  const insertAt=si===0?1:1+Math.floor(r()*3);
  if(event==='roofHarbour'||event==='roofTower'){
    const pair=makeRoofOperation(seed,event==='roofHarbour'?3:6,difficulty);
    waves.splice(insertAt,0,...pair);
    waves.forEach(w=>w.time+=95);
  }
  // Night Line is a fixed mid-campaign detour after the station approach.
  if(si===4){
    const at=waves.findIndex(w=>w.mode==='vcop'&&!w.bossBattle);
    if(at>=0){
      const train=makeLineWave(seed,difficulty);
      train.locationTitle='Night Line';train.time=100;
      waves.splice(at+1,0,train);waves[0].time+=100;
      waves.forEach((w,i)=>w.stageAreaLabel='area '+(i+1));
    }
  }
  const highway={airConvoy:'TAIRROAD',roadGunship:'TCARSKY'}[event];
  if(highway || ['ifv','heliv','pursuit'].includes(event)){
    const extra=highway ? makeTestContract(highway,'a',difficulty).waves[0]
      : makeMachineWave(event,normalizeDifficulty(difficulty),!!(seed&1));
    waves.splice(insertAt,0,extra);
    waves[0].time+=extra.time;
  }
  const beforeAirRouting=waves.length;
  routeAirTransfers(waves,seed,difficulty);
  waves[0].time+=(waves.length-beforeAirRouting)*120;
  waves.forEach((w,i)=>w.stageAreaLabel='area '+(i+1));
  let rmin = Infinity, rmax = 0;
  for (const w of waves) {
    rmin = Math.min(rmin, w.rangeMin);
    rmax = Math.max(rmax, w.rangeMax);
  }

  return {
    stage: si, id: def.id, title: def.title, tag: 'STAGE ' + (si + 1), location: def.location,
    place: def.place, storyIn: def.storyIn, storyOut: def.storyOut, def,
    routeLocations: waves.map(w=>w.location), routeTitles: waves.map(w=>w.locationTitle),
    routeVantages: waves.map((w) => w.vantage.name), routeVantageOrder: waves.map((w) => w.vantageOrderIndex),
    modeOrder: waves.map(w=>w.mode), modes: waves.map((w) => w.mode),
    wind, waves, route: ENTRY_ROUTES.includes(route) ? route : 'a', difficulty: normalizeDifficulty(difficulty),
    rangeMin: Math.round(rmin), rangeMax: Math.round(rmax),
  };
}

export function makeAllContracts(seed) {
  const out = [];
  for (let i = 0; i < STAGE_COUNT; i++) out.push(makeStageContract(seed, i, 'a'));
  return out;
}

// ---------- single-scenario test seeds ----------
// Special seed codes generate ONE stage with ONE focused area so a scenario can
// be tested from the start button without a stage picker. Seed codes are also
// exposed as quick-test buttons on the start screen.
const TEST_SCENARIOS = {
  TIFV:{label:'Test: Bastion tracked carrier',machine:'ifv',mode:'vcop',locId:'skyline'},
  THELIV:{label:'Test: helicopter VCOP duel',machine:'heliv',mode:'vcop',locId:'skyline'},
  TAIRTAIL:{label:'Test: aerial escape',machine:'pursuit',reverse:true,mode:'vcop',locId:'skyline'},
  THELICHASE:{label:'Test: helicopter gunship pursuit',machine:'pursuit',mode:'vcop',locId:'skyline'},
  THOSTGI:{label:'Test: indoor hostage shield',mode:'vcop',style:'rooms',locId:'tower',rescue:true},
  TSKYPORTI:{label:'Test: Cinder Skyport indoors',mode:'vcop',style:'rooms',locId:'skyport'},
  TSKYPORTO:{label:'Test: Cinder Skyport outdoors',mode:'vcop',style:'street',locId:'skyport'},
  TSKYPORTS:{label:'Test: Cinder Skyport sniper',mode:'sniper',locId:'skyport'},
  TGARDENI:{label:'Test: Verdant Arcology indoors',mode:'vcop',style:'rooms',locId:'glassgarden'},
  TGARDENO:{label:'Test: Verdant Arcology outdoors',mode:'vcop',style:'street',locId:'glassgarden'},
  TGARDENS:{label:'Test: Verdant Arcology sniper',mode:'sniper',locId:'glassgarden'},
  TARCHIVEI:{label:'Test: Marrow Civic Archive indoors',mode:'vcop',style:'rooms',locId:'archive'},
  TARCHIVEO:{label:'Test: Marrow Civic Archive outdoors',mode:'vcop',style:'street',locId:'archive'},
  TARCHIVES:{label:'Test: Marrow Civic Archive sniper',mode:'sniper',locId:'archive'},
  TESTATEI:{label:'Test: Lantern Heights indoors',mode:'vcop',style:'rooms',locId:'estate'},
  TESTATEO:{label:'Test: Lantern Heights outdoors',mode:'vcop',style:'street',locId:'estate'},
  TESTATES:{label:'Test: Lantern Heights sniper',mode:'sniper',locId:'estate'},
  TESCALATOR:{label:'Test: escalator mall',mode:'vcop',style:'rooms',roomTheme:'mall',connectorStyle:'escalator',locId:'tower'},
  TCLINIC:{label:'Test: clinic service wing',mode:'vcop',style:'rooms',roomTheme:'clinic',locId:'tower'},
  TFOOD:{label:'Test: food hall',mode:'vcop',style:'rooms',roomTheme:'foodhall',locId:'tower'},
  TTHEATRE:{label:'Test: cinema concourse',mode:'vcop',style:'rooms',roomTheme:'theatre',locId:'tower'},
  TCARHELI:{label:'Test: pursuit to helicopter',sequence:['TCHASER','TROOF'],locId:'skyline'},
  TAIRSNIPER:{label:'Test: helicopter to avenue overwatch',sequence:['TROOF','TCONTR'],locId:'avenue'},
  TEXITSTREET:{label:'Test: building to side street',sequence:['TOFFICE','TVCOPO'],locId:'avenue'},
  TSTREETENTRY:{label:'Test: street to office',sequence:['TVCOPO','TOFFICE'],locId:'tower'},
  TUPSTAIRS:{label:'Test: office to rooftop overwatch',sequence:['TOFFICE','TCONTRR'],locId:'tower'},
  TROOFSNIPER:{label:'Test: rooftop sniper to helicopter',sequence:['TOFFICE','THELICHASE'],locId:'skyline'},
  TROOFESCAPE:{label:'Test: office to rooftop helicopter extraction',sequence:['TOFFICE','THELICHASE'],locId:'skyline'},
  THELICAR:{label:'Test: helicopter to getaway car',sequence:['TROOF','TCHASER'],locId:'avenue'},
  TELEVATOR:{label:'Test: elevator insertion',sequence:['TCONTR','TOFFICE'],locId:'tower'},
  TBOARD:{label:'Test: board pursuit car',sequence:['TOFFICE','TCHASEF'],locId:'tower'},
  TDISEMBARK:{label:'Test: leave pursuit car',sequence:['TCHASER','TOFFICE'],locId:'tower'},
  TTRAIN:{label:'Night Line express',mode:'vcop',locId:'metro',train:true},
  TPLATFORM:{label:'Station approach',mode:'vcop',locId:'metro',style:'rooms'},
  TLINE:{label:'Night Line to the offices',sequence:['TPLATFORM','TTRAIN','TOFFICE'],locId:'metro'},
  TLINEOUT:{label:'Night Line to the street',sequence:['TPLATFORM','TTRAIN','TVCOPO'],locId:'metro'},
  TDECK:{label:'Test: parking deck to Meridian Crossing',mode:'sniper',locId:'concourse',contract:true},
  TDECKRUN:{label:'Test: Meridian Crossing pursuit',sequence:['TCHASER','TMALL','TDECK'],locId:'concourse'},
  TMALL:{label:'Test: shopping mall',mode:'vcop',style:'rooms',roomTheme:'mall',locId:'tower'},
  TOFFICE:{label:'Test: office complex',mode:'vcop',style:'rooms',roomTheme:'office',locId:'tower'},
  TMEET:{label:'Test: contract meeting',mode:'sniper',locId:'avenue',contract:true,contractStyle:'meeting'},
  TDUAL:{label:'Test: two contracts',mode:'sniper',locId:'avenue',contract:true,contractStyle:'dual'},
  TROOF:{label:'Test: helicopter insertion and tower descent',mode:'sniper',locId:'skyline',roof:true},
  TAIRROAD:{label:'Test: helicopter over convoy',mode:'chase',locId:'avenue',forward:true,rockets:true,duel:'air'},
  TCARSKY:{label:'Test: gunship on our tail',mode:'chase',locId:'avenue',forward:false,duel:'road'},
  TPAIR:{label:'Test: Double Six',mode:'vcop',style:'rooms',locId:'tower',boss:true,rival:1},
  TGUARD:{label:'Test: Ironwall',mode:'vcop',style:'street',locId:'avenue',boss:true,rival:2},
  TRICOCHET:{label:'Test: Ricochet',mode:'vcop',style:'rooms',locId:'tower',boss:true,rival:3},
  TFLANK:{label:'Test: Switchback',mode:'vcop',style:'rooms',locId:'tower',boss:true,rival:0},
  TFRPG:{label:'Test: hunt rocket truck',mode:'chase',locId:'avenue',forward:true,rockets:true},
  TRGUN:{label:'Test: escape gun truck',mode:'chase',locId:'avenue',forward:false,rockets:false},
  TCHASEF:{label:'Test: convoy pursuit',mode:'chase',locId:'avenue',forward:true},
  TCHASER:{label:'Test: rear pursuit',mode:'chase',locId:'avenue',forward:false},
  TCANAL:{label:'Test: Aster Canal sniper',mode:'sniper',locId:'canal',contract:true},
  TIRON:{label:'Ironwake overlook',mode:'sniper',locId:'foundry'},
  TTHAI:{label:'Royal Thai Embassy sniper',mode:'sniper',locId:'thaiembassy',contract:true},
  TCITY:{label:'City to subway',sequence:['TVCOPO','TPLATFORM','TTRAIN','TOFFICE','TCHASER'],locId:'metro'},
  TTRANS:{label:'Test: all transitions loop',sequence:['TLINEOUT','TCARHELI','TSTREETENTRY','TBOARD','TELEVATOR','TUPSTAIRS'],locId:'avenue'},
  TFOUNDRY:{label:'Test: Ironwake Foundry rooms',mode:'vcop',style:'rooms',locId:'foundry'},
  TDATAHUB:{label:'Test: Glasswire Exchange sniper',mode:'sniper',locId:'datahub',contract:true},
  TTERMINAL:{label:'Test: Northline Terminal rooms',mode:'vcop',style:'rooms',locId:'terminal'},

  TVCOP: { label: 'Test: VCOP indoor rooms', mode: 'vcop', style: 'rooms', locId: 'tower' },
  TVCOPO: { label: 'Test: VCOP outdoor street', mode: 'vcop', style: 'street', locId: 'avenue' },
  TVBOSS: { label: 'Test: VCOP boss indoor rooms', mode: 'vcop', style: 'rooms', locId: 'tower', boss: true },
  TVBOSSO: { label: 'Test: VCOP boss outdoor street', mode: 'vcop', style: 'street', locId: 'avenue', boss: true },
  TSBOSS: { label: 'Test: sniper boss avenue', mode: 'sniper', locId: 'avenue', boss: true },
  TSBOSSR: { label: 'Test: sniper boss rooftop', mode: 'sniper', locId: 'rooftop', boss: true },
  TCONTR: { label: 'Test: sniper contract avenue', mode: 'sniper', locId: 'avenue', contract: true },
  TCONTRR: { label: 'Test: sniper contract rooftop', mode: 'sniper', locId: 'rooftop', contract: true },
  THOSTG: { label: 'Test: sniper rescue avenue', mode: 'sniper', locId: 'avenue', rescue: true },
  THOSTGR: { label: 'Test: sniper rescue rooftop', mode: 'sniper', locId: 'rooftop', rescue: true },
};
export function testScenarioForSeed(seedStr) {
  const code = String(seedStr || '').trim().toUpperCase();
  return TEST_SCENARIOS[code] ? code : null;
}
export const TEST_SEED_CODES = Object.keys(TEST_SCENARIOS);
export function makeTestContract(seedStr, route, difficulty = 'normal') {
  const code = testScenarioForSeed(seedStr);
  const sc = code ? TEST_SCENARIOS[code] : null;
  if (!sc) return makeStageContract(hashSeed(String(seedStr || '')), 0, route, difficulty);
  const seed = ((hashSeed(seedStr) ^ 0x7e57c0de) >>> 0) || 1;
  const r = mulberry32(seed);
  if(sc.machine){
    const w=makeMachineWave(sc.machine,normalizeDifficulty(difficulty),!!sc.reverse);w.stageAreaLabel='test level';
    return {stage:0,id:'test-'+code.toLowerCase(),title:sc.label,tag:'TEST',location:w.location,place:w.locationTitle,storyIn:'Mechanical threat ahead.',storyOut:'Encounter cleared.',def:STAGES[0],routeLocations:[w.location],routeTitles:[w.locationTitle],routeVantages:[w.vantage.name],routeVantageOrder:[0],modeOrder:[w.mode],modes:[w.mode],wind:0,waves:[w],route,difficulty:normalizeDifficulty(difficulty),rangeMin:w.rangeMin,rangeMax:w.rangeMax,testMode:true,testCode:code};
  }
  if(sc.sequence){
    const parts=sc.sequence.map(seed=>makeTestContract(seed,route,difficulty)),a=parts[0];
    const waves=parts.flatMap(p=>p.waves);routeAirTransfers(waves,seed,difficulty);waves[0].time=120*waves.length;if(code==='TELEVATOR')waves[1].arrivalKind='elevator';
    const gallery = code === 'TTRANS';
    if (gallery) {
      for (const w of waves) {
        w.chars = [];
        w.bomb = null;
        w.hostageCount = 0;
        w.walkGroups = {};
      }
    }
    waves.forEach((w,i)=>w.stageAreaLabel=gallery?('transition '+(i+1)):('area '+(i+1)));
    return {...a,id:'test-'+code.toLowerCase(),title:sc.label,waves,gallery,routeVantageOrder:waves.map(()=>0),routeLocations:waves.map(w=>w.location),routeTitles:waves.map(w=>w.locationTitle),routeVantages:waves.map(w=>w.vantage.name),modeOrder:waves.map(w=>w.mode),modes:waves.map(w=>w.mode),testCode:code};
  }
  if(sc.roof){
    const waves=makeRoofOperation(seed,code==='TROOF'?2:3,difficulty);
    waves.forEach((w,i)=>w.stageAreaLabel='area '+(i+1));waves[0].time=190;
    return {stage:0,id:'test-roof',title:sc.label,tag:'TEST',location:'skyline',place:'Glassline rooftop',storyIn:'Approach the building by helicopter.',storyOut:'The lower offices are secure.',def:STAGES[0],routeLocations:waves.map(w=>w.location),routeTitles:waves.map(w=>w.locationTitle),routeVantages:waves.map(w=>w.vantage.name),routeVantageOrder:[0,0],modeOrder:waves.map(w=>w.mode),modes:waves.map(w=>w.mode),wind:0,waves,route,difficulty:normalizeDifficulty(difficulty),rangeMin:Math.min(...waves.map(w=>w.rangeMin)),rangeMax:Math.max(...waves.map(w=>w.rangeMax)),testMode:true,testCode:code};
  }
  const locId = sc.locId;
  const waveLoc = LOCATIONS[locId] || LOCATIONS.avenue;
  const mode = sc.mode;
  let vp;
  let wcfg;
  if(mode==='chase'){
    vp={name:sc.forward?'the convoy pursuit':'the pursuit road',forwardChase:!!sc.forward,rocketCommander:sc.rockets,cam:{...CHASE_CAM},look:{...CHASE_LOOK},spots:[],armedSpots:[],civSpots:[],pairs:[],routes:[],labels:{},floorY:0};
    wcfg={gunmen:0,boss:false,civilians:0,scenario:'chase',time:120,weather:'clear'};
  }else if (mode === 'vcop') {
    const arc = sc.train?metroLine(seed):generateVcopLayout({
      seed, stageIndex: 0, waveIndex: 0, route: route === 'b' ? 'b' : 'a',
      style: sc.style || 'rooms', roomTheme:sc.roomTheme, connectorStyle:sc.connectorStyle, locId, minCovers:12,
    });
    vp = {
      name: arc.name, cam: arc.scenes[0].cam, look: arc.scenes[0].look,
      spots: arc.spots.map((s) => s.id),
      armedSpots: arc.enemySpots.map((s) => s.id),
      civSpots: arc.civSpots.map((s) => s.id),
      pairs: arc.pairs.map((p) => p.id),
      routes: [], labels: arc.labels,
      roadStops: arc.scenes.map((s) => s.cam), roadLooks: arc.scenes.map((s) => s.look),
      roadCtrl: arc.railCtrl, road: true, arcade: true, arcadeLayout: arc,
      floorY: Array.isArray(arc.floors) ? arc.floors[0] : 0,
      roadTransitions: arc.transitions || null, roadAreas: arc.areas || null, roadFloors: arc.floors || null,
    };
    wcfg = sc.boss
      ? { boss: true, bossBattle: true, subboss: false, contract: false, hostage: false, captors: 0, bomb: false, sniper: 0, gunmen: 0, civilians: 5, scenario: 'boss', time: 120, weather: 'clear' }
      : { boss: false, bossBattle: false, subboss: false, contract: false, hostage: false, captors: 0, bomb: false, sniper: 0, gunmen: 5, civilians: 8, scenario: 'assault', time: 90, weather: 'clear' };
  } else {
    const baseVp = waveLoc.vantages[0];
    vp = Object.assign({}, baseVp, {
      look: { x: baseVp.look.x, y: baseVp.look.y - SNIPER_LOOK_DROP, z: baseVp.look.z },
    });
    wcfg = sc.boss
      ? { boss: true, bossBattle: true, subboss: false, contract: false, hostage: false, captors: 0, bomb: false, sniper: 0, gunmen: 0, civilians: 5, scenario: 'boss', time: 120, weather: 'clear' }
      : sc.rescue
        ? { boss: false, bossBattle: false, subboss: false, contract: false, hostage: true, captors: 2, bomb: false, sniper: 0, gunmen: 4, civilians: 14, scenario: 'rescue', time: 90, weather: 'clear' }
        : { boss: false, bossBattle: false, subboss: false, contract: true, hostage: false, captors: 0, bomb: false, sniper: 0, gunmen: 4, civilians: 12, scenario: 'contract', time: 90, weather: 'clear' };
  }
  if(sc.contractStyle)wcfg.contractStyle=sc.contractStyle;
  const def = Object.assign({}, STAGES[0], {
    title: sc.label, place: waveLoc.title, location: locId,
    aside: 'Single-scenario test seed: clear this one area to finish the run.',
    storyIn: 'A controlled test scenario.', storyOut: 'Scenario verified.',
    note: 'Single-scenario test seed: no other stages or areas follow.',
  });
  const wLoc = mode === 'vcop'
    ? Object.assign({}, waveLoc, { spots: vp.arcadeLayout.spots, pairs: vp.arcadeLayout.pairs, routes: [] })
    : waveLoc;
  if(sc.rescue&&mode==='vcop'){wcfg.hostage=true;wcfg.captors=2;wcfg.scenario='rescue';wcfg.hostageTime=45;}
  vp.rivalIndex=sc.rival;
  const w = makeWave(def, wLoc, locId, 0, 0, wcfg, r, vp, mode, difficulty);
  w.arcade = !!(vp && vp.arcade);
  w.arcadeLayout = (vp && vp.arcadeLayout) || null;
  if(w.arcadeLayout?.train)configureTrain(w);
  w.location = locId;
  w.locationTitle = waveLoc.title;
  w.vantageOrderIndex = 0;
  w.stageAreaLabel = 'test area';
  if(sc.duel)highwayDuel(w,sc.duel,difficulty);
  w.weather = 'clear';
  w.weatherLabel = WEATHER_INFO.clear.label;
  w.weatherRain = false;
  const cam = vp.cam;
  let wmin = Infinity, wmax = 0;
  for (const ch of w.chars) {
    const d = Math.hypot(ch.x - cam.x, (ch.y + (ch.height || 1.8) * 0.55) - cam.y, ch.z - cam.z);
    if (d < wmin) wmin = d;
    if (d > wmax) wmax = d;
  }
  w.rangeMin = Math.round(wmin); w.rangeMax = Math.round(wmax);
  if (sc.contract) w.sniperVariant = 'contract';
  if (sc.rescue) w.sniperVariant = 'hostage';
  return {
    stage: 0, id: 'test-' + code.toLowerCase(), title: sc.label, tag: 'TEST',
    location: locId, place: waveLoc.title, storyIn: def.storyIn, storyOut: def.storyOut, def,
    routeLocations: [locId], routeTitles: [waveLoc.title], routeVantages: [vp.name], routeVantageOrder: [0],
    modeOrder: [mode], modes: [mode], wind: 0, waves: [w], route: route === 'b' ? 'b' : 'a',
    rangeMin: Math.round(wmin), rangeMax: Math.round(wmax), testMode: true, testCode: code,
  };
}

// ---------- enemy aim / shoot-back (pure, testable) ----------
export function initialAimT(role, tag, slot) {
  const base = role === 'car' ? 4.0 : (AIM_FIRST[role] || AIM_FIRST.enemy);
  return (base + 1.2 + (slot || 0) * 3.4 + Math.random() * 2.0) * AIM_TIME_MULT;
}

// Steps every living target's aim clock; returns the targets that just fired.
// A target becomes a DANGER telegraph once aimT drops to DANGER_LEAD or below.
export function stepAims(chars, dt) {
  const fired = [];
  for (const c of chars) {
    // Sniper aim clocks run even while the gunman is hidden behind cover:
    // ducking never pauses or resets the countdown. An enemy whose clock runs
    // out in cover is popped up by the game before it fires. Virtua Cop raiders
    // do not tick behind cover: the game resets their fuse when they duck.
    if (!c.isTarget || c.down || c.escaped || c.role === 'contract' || c.staggerT>0) continue;
    if (!Number.isFinite(c.aimT)) c.aimT = AIM_AGAIN;
    c.aimT -= dt;
    if (c.aimT <= 0) {
      fired.push(c);
      c.aimT = (c.aimAgain || AIM_AGAIN) * (0.7 + Math.random() * 0.7);
    }
  }
  return fired;
}

function highwayDuel(w,type,difficulty){
 if(type==='air'){
  w.airConvoy=true;
  w.airborne={kind:'convoy',center:{x:0,y:1,z:-6}};
  w.vantage.cam={x:5,y:13,z:29};w.vantage.look={...w.airborne.center};
  w.modeLabel='AIR INTERCEPT';w.time=200;
  w.objectiveShort='Destroy the gun trucks and intercept the rocket convoy';
  // Keep the rocket commander as the sole phase owner. Give one escort
  // in each formation its own turret, crew and ordinary vehicle health.
  const equipped=new Set();
  for(const truck of w.chars.filter(c=>c.car&&!c.bossVehicle)){
   if(equipped.has(truck.chasePhaseGroup))continue;
   const gunner=w.chars.find(g=>g.carOwner===truck.id&&g.carGunner&&!g.rocketTrooper);
   if(!gunner)continue;
   equipped.add(truck.chasePhaseGroup);
   Object.assign(truck,{gunTruck:true,vehicleKind:'pickup',name:'Machine gun truck'});
   Object.assign(gunner,{mountedGunner:true,role:'enemy',sniper:false,weapon:'rifle_carbine',
    aimAgain:4.2,name:'Truck gunner',place:'on the gun truck'});
  }
  w.chars.forEach(c=>{if(c.car)c.chaseZ-=6;});
 }else{
  const flight=makeMachineWave('heliv',difficulty),boss=flight.chars[0];
  boss.machineEncounter='road';boss.hp=boss.maxHp=54;
  w.roadGunship=true;w.time=110;
  w.chars=[boss];w.targets=[0];w.targetsInfo=[flight.targetsInfo[0]];
  w.bossBattle=true;w.bossName=boss.name;
  w.modeLabel='HIGHWAY AMBUSH';
  w.objectiveShort='Rear window · disable the gunship pursuing your car';
  w.vantage.look={x:0,y:6,z:-9};
 }
 w.objective=w.note=w.objectiveShort;w.objectives=[{kind:'mode',text:w.objectiveShort}];
}
