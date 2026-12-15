// ---------- contracts: stages of waves (pure, seeded) ----------
import {
  CAST, ENEMY_CASTS, SUBBOSS_CAST, BOSS_CASTS, HOSTAGE_CAST, CONTRACT_NAMES,
  GROUP_LABELS, LOCATIONS, STAGES, STAGE_COUNT, AIM_FIRST, AIM_AGAIN,
  clamp, mulberry32, round1, shuffle, targetLabel,
} from './config.js';

function makeWave(def, loc, locId, stageIndex, waveIdx, wcfg, r, routeB, vp) {
  const chars = [];
  const walkGroups = {};
  const usedSpots = new Set();
  const usedGroups = new Set();
  let wseq = 0;
  const gunmanExtra = routeB ? 1 : 0;
  const vSpots = loc.spots.filter((s) => vp.spots.indexOf(s.id) >= 0);
  const vPairs = loc.pairs.filter((p) => vp.pairs.indexOf(p.id) >= 0);
  const vRoutes = loc.routes.filter((rt) => vp.routes.indexOf(rt.id) >= 0);
  const labels = GROUP_LABELS[locId] || {};

  function farFromChars(spot) {
    for (const ch of chars) {
      if (Math.abs((ch.y || 0) - (spot.y || 0)) > 1.2) continue;
      if (Math.hypot(ch.x - spot.x, ch.z - spot.z) < 1.5) return false;
    }
    return true;
  }
  function takeSpots(count, filter, spread) {
    const cands = vSpots.filter((s) => !usedSpots.has(s.id) && farFromChars(s) && (!filter || filter(s)));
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
      cast, height: h, x: 0, y: 0, z: 0, homeX: 0, homeZ: 0,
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
        axis: route.axis, speed, min, max, dir,
        pos: min + r() * Math.max(0, max - min),
        fixedX: route.x != null ? route.x : 0,
        fixedZ: route.z != null ? route.z : 0,
      };
    }
    const g = walkGroups[gid];
    const off = o.off || 0;
    const x = route.axis === 'x' ? g.pos + off : g.fixedX;
    const z = route.axis === 'z' ? g.pos + off : g.fixedZ;
    const faceY = route.axis === 'x' ? (g.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (g.dir > 0 ? 0 : Math.PI);
    return addChar(cast, Object.assign({
      x, y: 0, z, homeX: x, homeZ: z, faceY,
      walk: gid, off, place: 'floor', spotGroup: 'walk',
    }, o.extra || {}));
  }
  function randomRoute() {
    return vRoutes[Math.floor(r() * vRoutes.length)];
  }

  let gunmen = wcfg.gunmen + gunmanExtra;
  const hostagePair = wcfg.hostage ? (vPairs[Math.floor(r() * vPairs.length)] || vPairs[0]) : null;
  let castCursor = hostagePair ? 1 : 0;
  const nextEnemyCast = () => ENEMY_CASTS[(castCursor++) % ENEMY_CASTS.length];

  // Hitman-style contract: a named, unarmed target disguised among the civilians,
  // with a lookalike decoy (same hair, different outfit) in the crowd.
  const lookPairs = [['b', 'd'], ['d', 'b'], ['c', 'e'], ['e', 'c']];
  const lp = lookPairs[Math.floor(r() * lookPairs.length)];
  const contractCast = CAST.find((c) => c.id === lp[0]);
  const decoyCast = CAST.find((c) => c.id === lp[1]);
  const contractName = CONTRACT_NAMES[(stageIndex * 3 + waveIdx) % CONTRACT_NAMES.length];

  // hostage + captor first so nothing else lands on them
  if (hostagePair) {
    addChar(ENEMY_CASTS[0], {
      x: hostagePair.x - 0.5, y: hostagePair.y || 0, z: hostagePair.z,
      homeX: hostagePair.x - 0.5, homeZ: hostagePair.z,
      faceY: (hostagePair.faceY || 0) + 0.12, role: 'enemy', isTarget: true, spotGroup: hostagePair.group,
    });
    gunmen = Math.max(0, gunmen - 1);
    addChar(HOSTAGE_CAST, {
      x: hostagePair.x + 0.5, y: hostagePair.y || 0, z: hostagePair.z,
      homeX: hostagePair.x + 0.5, homeZ: hostagePair.z,
      faceY: hostagePair.faceY || 0, role: 'hostage', pose: 'sit', spotGroup: hostagePair.group,
    });
  }

  // boss / sub-boss stalk the lanes too (slower, armoured, headshot to drop)
  let bossCast = null;
  if (wcfg.boss) {
    bossCast = BOSS_CASTS[stageIndex % BOSS_CASTS.length];
    if (vRoutes.length > 0) walkChar(bossCast, vRoutes[0], { speed: 0.56, extra: { role: 'boss', isTarget: true, armor: 1, boss: true } });
    else { const sp = takeSpots(1, null, true)[0]; if (sp) spotChar(bossCast, sp, { role: 'boss', isTarget: true, armor: 1, boss: true }); }
  }
  if (wcfg.subboss) {
    if (vRoutes.length > 0) walkChar(SUBBOSS_CAST, vRoutes[Math.min(1, vRoutes.length - 1)], { speed: 0.64, extra: { role: 'subboss', isTarget: true, armor: 1 } });
    else { const sp = takeSpots(1, null, true)[0]; if (sp) spotChar(SUBBOSS_CAST, sp, { role: 'subboss', isTarget: true, armor: 1 }); }
  }

  // the contract target stands/wanders among the civilians (unarmed, no guard marker)
  if (wcfg.contract) {
    const cs = takeSpots(1, null, true)[0];
    if (cs) spotChar(contractCast, cs, { role: 'contract', isTarget: true, contract: true, name: contractName });
    else walkChar(contractCast, randomRoute(), { extra: { role: 'contract', isTarget: true, contract: true, name: contractName } });
  }

  // gunmen: all of them move, stalking the validated lanes; every gunman gets a distinct cast
  for (let i = 0; i < gunmen; i++) {
    const cast = nextEnemyCast();
    if (vRoutes.length > 0) {
      walkChar(cast, vRoutes[i % vRoutes.length], { speed: 0.7 + r() * 0.55, extra: { role: 'enemy', isTarget: true } });
    } else {
      const sp = takeSpots(1, null, true)[0];
      if (sp) spotChar(cast, sp, { role: 'enemy', isTarget: true });
    }
  }

  // civilians (never targets): the first walker is the lookalike decoy
  const civCount = wcfg.civilians;
  const restCasts = shuffle(CAST.filter((c) => c.id !== contractCast.id && c.id !== decoyCast.id), r);
  for (let i = 0; i < civCount; i++) {
    const cast = i === 0 ? decoyCast : restCasts[(i - 1) % restCasts.length];
    if (i === 0 && vRoutes.length > 0) {
      walkChar(cast, randomRoute(), { extra: { role: 'civilian' } });
    } else {
      const sp = takeSpots(1, null, true)[0];
      if (sp) spotChar(cast, sp, { role: 'civilian' });
      else walkChar(cast, randomRoute(), { extra: { role: 'civilian' } });
    }
  }

  // ---------- street traffic: cars and their drivers ----------
  const cars = [];
  const roadLoc = locId === 'avenue' || locId === 'docks' || locId === 'bridge';
  const xRoutes = vRoutes.filter((rt) => rt.axis === 'x');
  const CAR_COLORS = [0xb3243a, 0x2d5c9e, 0x3a3a48, 0xc9a227, 0x2e7d5b, 0x6a3fa0];
  function addCar(driverCast, opts) {
    const o = opts || {};
    if (!xRoutes.length) return null;
    const rt = xRoutes[Math.floor(r() * xRoutes.length)];
    const dir = r() < 0.5 ? 1 : -1;
    const span = rt.max - rt.min;
    let x = rt.min + r() * span;
    const laneZ = rt.z + (dir > 0 ? -1.9 : 1.9);
    for (let tries = 0; tries < 4; tries++) {
      const clash = cars.some((c) => Math.abs(c.z - laneZ) < 2.5 && Math.abs(c.x - x) < 7);
      if (!clash) break;
      x = rt.min + ((x - rt.min + span * 0.37) % span);
    }
    const car = {
      id: 'car' + cars.length,
      color: o.color != null ? o.color : CAR_COLORS[Math.floor(r() * CAR_COLORS.length)],
      x, z: laneZ, min: rt.min, max: rt.max, dir,
      speed: o.speed || (3.8 + r() * 1.8),
    };
    cars.push(car);
    addChar(driverCast, {
      x: car.x, z: car.z, y: 0.32, homeX: car.x, homeZ: car.z,
      faceY: dir > 0 ? Math.PI / 2 : -Math.PI / 2,
      role: o.role || 'civilian', isTarget: !!o.isTarget,
      pose: 'sit', car: car.id, spotGroup: 'traffic', place: 'in a car',
    });
    return car;
  }
  if (roadLoc && xRoutes.length) {
    const trafficN = 2 + (waveIdx % 2);
    for (let i = 0; i < trafficN; i++) addCar(CAST[(stageIndex * 2 + i + 1) % CAST.length], { role: 'civilian' });
    if (waveIdx >= 1) {
      addCar(ENEMY_CASTS[(stageIndex + waveIdx) % ENEMY_CASTS.length], {
        role: 'wheelman', isTarget: true, speed: 4.8,
      });
    }
  }

  const targets = [];
  chars.forEach((ch, i) => { if (ch.isTarget) targets.push(i); });
  // dossier order: gunmen, getaway driver, sub-boss, boss, then the hidden contract
  const roleOrder = { enemy: 0, wheelman: 1, subboss: 2, boss: 3, contract: 4 };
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
      boss: x.ch.role === 'boss',
      contract: x.ch.role === 'contract',
      label: targetLabel(x.ch.cast),
      place: labels[x.ch.spotGroup] || (x.ch.car ? 'in a car' : 'on the move'),
      short: x.ch.role === 'boss' ? 'boss' : x.ch.role === 'subboss' ? 'sub-boss' : x.ch.role === 'wheelman' ? 'getaway driver' : x.ch.role === 'contract' ? 'contract' : 'gunman',
    };
  });

  const hasWheelman = chars.some((c) => c.role === 'wheelman');
  const note = def.note + (wcfg.hostage ? ' the kneeling hostage must not be hit.' : '')
    + (wcfg.contract ? ' a high-value target is hiding among the civilians - find them by description.' : '')
    + (hasWheelman ? ' an armed getaway driver is circling in traffic - drop him before he fires.' : '');
  return {
    chars, walkGroups, cars, targets, targetsInfo, time: wcfg.time, note,
    vantage: { name: vp.name, cam: vp.cam, look: vp.look },
  };
}

export function makeStageContract(seed, index, route) {
  const si = clamp(index, 0, STAGE_COUNT - 1);
  const def = STAGES[si];
  const loc = LOCATIONS[def.location];
  const routeB = route === 'b';
  const r = mulberry32(((seed ^ Math.imul(si + 1, 0x9e3779b1)) ^ (routeB ? 0x5bd1e995 : 0)) >>> 0);

  const windMag = 0.5 + r() * (1.5 + si * 0.6 + (routeB ? 0.8 : 0));
  const wind = round1((r() < 0.5 ? -1 : 1) * windMag);

  // a new vantage across the city for every wave; which nest opens the stage
  // is drawn from the run seed, so the route through the city is randomised per seed
  const order = Math.floor(r() * loc.vantages.length);
  const waves = def.waves.map((wcfg, wi) => {
    const vp = loc.vantages[(wi + order) % loc.vantages.length];
    const w = makeWave(def, loc, def.location, si, wi, wcfg, r, routeB, vp);
    const cam = vp.cam;
    let wmin = Infinity, wmax = 0;
    for (const ch of w.chars) {
      const d = Math.hypot(ch.x - cam.x, (ch.y + 1.0) - cam.y, ch.z - cam.z);
      if (d < wmin) wmin = d;
      if (d > wmax) wmax = d;
    }
    w.rangeMin = Math.round(wmin);
    w.rangeMax = Math.round(wmax);
    return w;
  });

  let rmin = Infinity, rmax = 0;
  for (const w of waves) {
    rmin = Math.min(rmin, w.rangeMin);
    rmax = Math.max(rmax, w.rangeMax);
  }

  return {
    stage: si, id: def.id, title: def.title, tag: def.tag, location: def.location,
    place: def.place, storyIn: def.storyIn, storyOut: def.storyOut, def,
    wind, waves, route: routeB ? 'b' : 'a',
    rangeMin: Math.round(rmin), rangeMax: Math.round(rmax),
  };
}

export function makeAllContracts(seed) {
  const out = [];
  for (let i = 0; i < STAGE_COUNT; i++) out.push(makeStageContract(seed, i, 'a'));
  return out;
}

// ---------- enemy aim / shoot-back (pure, testable) ----------
export function initialAimT(role, tag) {
  const base = AIM_FIRST[role] || AIM_FIRST.enemy;
  return base + 1.2 + Math.max(0, (tag || 1) - 1) * 0.9;
}

// Steps every living target's aim clock; returns the targets that just fired.
// A target becomes a DANGER telegraph once aimT drops to DANGER_LEAD or below.
export function stepAims(chars, dt) {
  const fired = [];
  for (const c of chars) {
    if (!c.isTarget || c.down || c.role === 'contract') continue;
    if (!Number.isFinite(c.aimT)) c.aimT = AIM_AGAIN;
    c.aimT -= dt;
    if (c.aimT <= 0) {
      fired.push(c);
      c.aimT = AIM_AGAIN;
    }
  }
  return fired;
}
