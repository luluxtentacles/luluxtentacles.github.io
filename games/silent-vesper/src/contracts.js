// ---------- contracts: stages of waves (pure, seeded) ----------
import {
  CAST, ENEMY_CASTS, SUBBOSS_CAST, BOSS_CASTS, HOSTAGE_CAST, CONTRACT_NAMES,
  GROUP_LABELS, LOCATIONS, STAGES, STAGE_COUNT, AIM_FIRST, AIM_AGAIN,
  clamp, mulberry32, round1, shuffle, targetLabel,
} from './config.js?v=sv14';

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
  const ARMED_GAP = 2.8;   // metres civilians keep away from armed targets
  const CROWD_GAP = 1.4;   // metres between crowd members
  const isArmedRole = (role) => role === 'enemy' || role === 'boss' || role === 'subboss';

  function segDistance(px, pz, axis, fixed, min, max) {
    if (axis === 'x') {
      const cx = clamp(px, min, max);
      return Math.hypot(px - cx, pz - fixed);
    }
    const cz = clamp(pz, min, max);
    return Math.hypot(px - fixed, pz - cz);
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
  function takeSpots(count, filter, spread) {
    const cands = vSpots.filter((s) => !usedSpots.has(s.id) && farFromChars(s, CROWD_GAP) && (!filter || filter(s)));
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
      x, y: 0, z, homeX: x, homeZ: z, faceY,
      walk: gid, off, lateral: lat, place: 'floor', spotGroup: 'walk',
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

  // gunmen first, so the contract target and civilians can keep clear of their lanes
  for (let i = 0; i < gunmen; i++) {
    const cast = nextEnemyCast();
    if (vRoutes.length > 0) {
      walkChar(cast, vRoutes[i % vRoutes.length], { speed: 0.7 + r() * 0.55, extra: { role: 'enemy', isTarget: true } });
    } else {
      const sp = takeSpots(1, (s) => farFromChars(s, 2.2), true)[0];
      if (sp) spotChar(cast, sp, { role: 'enemy', isTarget: true });
    }
  }

  // the contract target stands/wanders among the civilians, clear of armed lanes
  if (wcfg.contract) {
    const cs = takeSpots(1, spotClearOfArmed, true)[0];
    if (cs) spotChar(contractCast, cs, { role: 'contract', isTarget: true, contract: true, name: contractName });
    else {
      const safeRoute = vRoutes.find((rt) => !routeUsedByAnyone(rt) && routeClearOfArmed(rt, 0));
      if (safeRoute) walkChar(contractCast, safeRoute, { extra: { role: 'contract', isTarget: true, contract: true, name: contractName } });
    }
  }

  // civilians (never targets): only on spots (or an unused safe lane) far enough
  // from every armed target and armed lane, so stray aim doesn't clip a bystander.
  const civCount = wcfg.civilians;
  const restCasts = shuffle(CAST.filter((c) => c.id !== contractCast.id && c.id !== decoyCast.id), r);
  for (let i = 0; i < civCount; i++) {
    const cast = i === 0 ? decoyCast : restCasts[(i - 1) % restCasts.length];
    let sp = takeSpots(1, spotClearOfArmed, true)[0];
    if (!sp) sp = takeSpots(1, (s) => farFromChars(s, 1.1) && distToArmed(s.x, s.z, s.y) >= 2.3, true)[0];
    if (sp) { spotChar(cast, sp, { role: 'civilian' }); continue; }
    if (i === 0) {
      const safeRoute = vRoutes.find((rt) => !routeUsedByAnyone(rt) && routeClearOfArmed(rt, 0.2));
      if (safeRoute) walkChar(cast, safeRoute, { extra: { role: 'civilian' } });
    }
  }

  const targets = [];
  chars.forEach((ch, i) => { if (ch.isTarget) targets.push(i); });
  // dossier order: gunmen, sub-boss, boss, then the hidden contract
  const roleOrder = { enemy: 0, subboss: 1, boss: 2, contract: 3 };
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
      place: labels[x.ch.spotGroup] || 'on the move',
      short: x.ch.role === 'boss' ? 'boss' : x.ch.role === 'subboss' ? 'sub-boss' : x.ch.role === 'contract' ? 'contract' : 'gunman',
    };
  });

  const note = def.note + (wcfg.hostage ? ' the kneeling hostage must not be hit.' : '')
    + (wcfg.contract ? ' a high-value target is hiding among the civilians - find them by description.' : '');
  return {
    chars, walkGroups, targets, targetsInfo, time: wcfg.time, note,
    vantage: { name: vp.name, cam: vp.cam, look: vp.look },
  };
}

export function makeStageContract(seed, index, route) {
  const si = clamp(index, 0, STAGE_COUNT - 1);
  const def = STAGES[si];
  const loc = LOCATIONS[def.location];
  const routeB = route === 'b';
  const r = mulberry32(((seed ^ Math.imul(si + 1, 0x9e3779b1)) ^ (routeB ? 0x5bd1e995 : 0)) >>> 0);

  const wind = 0;   // arcade rounds fly dead straight: no wind drift

  // a new vantage across the city for every wave; which nest opens the stage
  // is drawn from the run seed, so the route through the city is randomised per seed
  const order = Math.floor(r() * loc.vantages.length);
  const waves = def.waves.map((wcfg, wi) => {
    const vp = loc.vantages[(wi + order) % loc.vantages.length];
    const w = makeWave(def, loc, def.location, si, wi, wcfg, r, routeB, vp);
    const cam = vp.cam;
    let wmin = Infinity, wmax = 0;
    for (const ch of w.chars) {
      const d = Math.hypot(ch.x - cam.x, (ch.y + (ch.height || 1.8) * 0.55) - cam.y, ch.z - cam.z);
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
export function initialAimT(role, tag, slot) {
  const base = AIM_FIRST[role] || AIM_FIRST.enemy;
  return base + 1.2 + (slot || 0) * 3.4 + Math.random() * 2.0;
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
      c.aimT = AIM_AGAIN * (0.7 + Math.random() * 0.7);
    }
  }
  return fired;
}
