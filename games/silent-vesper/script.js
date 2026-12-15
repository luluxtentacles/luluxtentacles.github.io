/* silent vesper - a 3D vaporwave arcade sniper in three.js (r170, MIT).
   Stage flow in the spirit of Konami's Silent Scope: five escalating jobs,
   route choices between stages, an armoured boss who only drops to a headshot,
   lives (strikes), a clock and a streak multiplier.
   Characters are the Quaternius Ultimate Animated Character Pack (CC0), six
   web GLB models recoloured per cast member and animated by Three.js mixers.
   The avenue, balconies, window alcoves, skybridge and set pieces are built
   at runtime from primitives and canvas textures. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

// ---------- constants ----------
export const STAGE_COUNT = 5;
export const MAX_STRIKES = 3;
export const ZOOM_MIN = 1.6, ZOOM_MAX = 4.6, ZOOM_DEFAULT = 2.4;
export const SHOT_SPEED = 240;   // metres per second
export const GRAVITY = 18;       // effective drop, m/s^2
export const WIND_F = 0.5;       // drift metres per (m/s wind * second in flight)
const FOV_WIDE = 46;
const CAM_POS = Object.freeze({ x: 0, y: 15.5, z: 27 });
const CAM_LOOK = Object.freeze({ x: 0, y: 1.2, z: -9 });
const TAU = Math.PI * 2;
const CAM_V = new THREE.Vector3(CAM_POS.x, CAM_POS.y, CAM_POS.z);
const LOOK_V = new THREE.Vector3(CAM_LOOK.x, CAM_LOOK.y, CAM_LOOK.z);
const UP_V = new THREE.Vector3(0, 1, 0);

export const STAGE_DEFS = [
  { id: 'crowd',   title: 'one face in the crowd', situation: 'A single target is hidden among the walkers spread across the avenue.' },
  { id: 'pair',    title: 'two of a kind',         situation: 'Two walkers in the same clothes, in different places. Drop both.' },
  { id: 'hostage', title: 'the standoff',          situation: 'A captor holds a kneeling hostage. Do not hit the hostage.' },
  { id: 'convoy',  title: 'the escort',            situation: 'The target walks between two dark-suited bodyguards. Leave the guards.' },
  { id: 'tower',   title: 'the boss in the tower', situation: 'The armoured boss is up among balconies, office windows and the skybridge. One headshot drops him.' },
];

// eight walkers, unique hair + jacket pair each. model = trimmed Quaternius CC0 GLB.
export const CAST = [
  { id: 'a', hair: 'sandy',  hairHex: '#c9985c', jacket: 'purple',   jacketHex: '#7454d6', pants: '#2a2440', skin: '#e3b58e', model: 'Casual_Male.glb',     height: 1.80 },
  { id: 'b', hair: 'blonde', hairHex: '#ecd28a', jacket: 'blue',     jacketHex: '#2e6ad8', pants: '#1c2644', skin: '#f0c9a5', model: 'Casual_Female.glb',   height: 1.70 },
  { id: 'c', hair: 'brown',  hairHex: '#5a3a24', jacket: 'charcoal', jacketHex: '#3a3844', pants: '#191923', skin: '#b98b66', model: 'Suit_Male.glb',       height: 1.82, shirtHex: '#e8e2d2', tieHex: '#241c2a' },
  { id: 'd', hair: 'blonde', hairHex: '#ecd28a', jacket: 'brown',    jacketHex: '#8a5a30', pants: '#3a2a1e', skin: '#d8a27a', model: 'Casual2_Female.glb',  height: 1.70 },
  { id: 'e', hair: 'brown',  hairHex: '#5a3a24', jacket: 'rust',     jacketHex: '#c25a28', pants: '#2b2420', skin: '#a87552', model: 'Casual2_Male.glb',    height: 1.78 },
  { id: 'f', hair: 'pink',   hairHex: '#ff5fa2', jacket: 'yellow',   jacketHex: '#e8c23a', pants: '#332a48', skin: '#f0c6a0', model: 'Casual_Female.glb',   height: 1.67 },
  { id: 'g', hair: 'black',  hairHex: '#1c1620', jacket: 'lime',     jacketHex: '#9ad65a', pants: '#1d1f2b', skin: '#7a4f36', model: 'Casual3_Male.glb',    height: 1.83 },
  { id: 'h', hair: 'green',  hairHex: '#4fe08a', jacket: 'amber',    jacketHex: '#e89a3c', pants: '#22303a', skin: '#d8a27a', model: 'Casual2_Male.glb',    height: 1.74 },
];

export const GUARD_CAST = {
  id: 'guard', hair: 'black', hairHex: '#15121a', jacket: 'black', jacketHex: '#22212e',
  pants: '#16151e', skin: '#c99770', model: 'Suit_Male.glb', height: 1.88,
  shirtHex: '#e6e2d6', tieHex: '#3a0f18',
};

export const HOSTAGE_CAST = {
  id: 'hostage', hair: 'brown', hairHex: '#4a3222', jacket: 'grey', jacketHex: '#9a9aa6',
  pants: '#3c3c48', skin: '#e6bd97', model: 'Casual2_Female.glb', height: 1.66,
};

// spawn spots across six street locations and three high ones
export const SPOTS = [
  { id: 'corner-l', group: 'corner', place: 'street', x: -7.9, y: 0, z: 11.0, faceY: 0.55 },
  { id: 'corner-r', group: 'corner', place: 'street', x: 7.8, y: 0, z: 12.4, faceY: -0.55 },
  { id: 'arcade-l', group: 'arcade', place: 'street', x: -8.1, y: 0, z: -0.8, faceY: 0.5 },
  { id: 'arcade-r', group: 'arcade', place: 'street', x: 7.9, y: 0, z: 0.6, faceY: -0.6 },
  { id: 'cross-1', group: 'cross', place: 'street', x: -2.2, y: 0, z: -11.4, faceY: 0.25 },
  { id: 'cross-2', group: 'cross', place: 'street', x: 2.4, y: 0, z: -12.6, faceY: -0.3 },
  { id: 'hotel-l', group: 'hotel', place: 'street', x: -8.0, y: 0, z: -23.6, faceY: 0.55 },
  { id: 'hotel-r', group: 'hotel', place: 'street', x: 8.0, y: 0, z: -25.6, faceY: -0.45 },
  { id: 'plaza-1', group: 'plaza', place: 'street', x: -4.1, y: 0, z: -35.3, faceY: 0.35 },
  { id: 'plaza-2', group: 'plaza', place: 'street', x: 4.3, y: 0, z: -40.9, faceY: -0.4 },
  { id: 'plaza-3', group: 'plaza', place: 'street', x: 0.3, y: 0, z: -33.1, faceY: 0.1 },
  { id: 'market-l', group: 'market', place: 'street', x: -7.6, y: 0, z: -50.2, faceY: 0.55 },
  { id: 'market-r', group: 'market', place: 'street', x: 7.6, y: 0, z: -53.4, faceY: -0.5 },
  { id: 'balc-l1', group: 'balcony', place: 'balcony', x: -10.28, y: 4.6, z: -6.5, faceY: Math.PI / 2 },
  { id: 'balc-r1', group: 'balcony', place: 'balcony', x: 10.28, y: 4.6, z: -18.5, faceY: -Math.PI / 2 },
  { id: 'balc-l2', group: 'balcony', place: 'balcony', x: -10.28, y: 8.8, z: -33.2, faceY: Math.PI / 2 },
  { id: 'balc-r2', group: 'balcony', place: 'balcony', x: 10.28, y: 8.8, z: -45.0, faceY: -Math.PI / 2 },
  { id: 'win-l1', group: 'window', place: 'window', x: -10.42, y: 5.4, z: -15.5, faceY: Math.PI / 2 },
  { id: 'win-r1', group: 'window', place: 'window', x: 10.42, y: 5.4, z: -9.4, faceY: -Math.PI / 2 },
  { id: 'win-r2', group: 'window', place: 'window', x: 10.42, y: 10.6, z: -24.8, faceY: -Math.PI / 2 },
  { id: 'win-l2', group: 'window', place: 'window', x: -10.42, y: 10.6, z: -44.6, faceY: Math.PI / 2 },
  { id: 'bridge-1', group: 'bridge', place: 'bridge', x: -3.4, y: 9.43, z: -30.5, faceY: 0 },
  { id: 'bridge-2', group: 'bridge', place: 'bridge', x: 2.8, y: 9.43, z: -30.5, faceY: 0 },
];

export const PAIR_SPOTS = [
  { id: 'pair-corner', group: 'corner', place: 'street', x: -7.1, y: 0, z: 11.9, faceY: 0.12 },
  { id: 'pair-arcade', group: 'arcade', place: 'street', x: 5.3, y: 0, z: 0.4, faceY: -0.1 },
  { id: 'pair-hotel', group: 'hotel', place: 'street', x: -6.9, y: 0, z: -24.0, faceY: 0.1 },
  { id: 'pair-plaza', group: 'plaza', place: 'street', x: 2.9, y: 0, z: -36.4, faceY: -0.1 },
  { id: 'pair-market', group: 'market', place: 'street', x: -5.9, y: 0, z: -51.2, faceY: 0.1 },
];

export const WALK_ROUTES = [
  { id: 'cross', axis: 'x', z: -11.6, min: -7.2, max: 7.2 },
  { id: 'left', axis: 'z', x: -9.0, min: -42, max: 8 },
  { id: 'right', axis: 'z', x: 9.0, min: -46, max: 6 },
  { id: 'plaza', axis: 'x', z: -32.0, min: -7.0, max: 7.0 },
  { id: 'market', axis: 'x', z: -51.4, min: -6.8, max: 6.8 },
];

const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- small helpers ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function round1(v) { return Math.round(v * 10) / 10; }

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(arr, r) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}
function randomSeed() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return s;
}

export function targetLabel(cast) {
  return `${cast.hair} hair, ${cast.jacket} jacket`;
}

export function rankForScore(score) {
  if (score >= 4600) return { rank: 'S', comment: 'a legend of the avenue' };
  if (score >= 3300) return { rank: 'A', comment: 'clean work' };
  if (score >= 2100) return { rank: 'B', comment: 'not bad at all' };
  if (score >= 1100) return { rank: 'C', comment: 'a little rusty' };
  return { rank: 'D', comment: 'the avenue won tonight' };
}

// ---------- contracts (pure, seeded) ----------
function pickRoute(r, filter) {
  const list = WALK_ROUTES.filter(filter || (() => true));
  return list[Math.floor(r() * list.length)];
}

export function makeStageContract(seed, index, route) {
  const def = STAGE_DEFS[clamp(index, 0, STAGE_COUNT - 1)];
  const routeB = route === 'b';
  const r = mulberry32(((seed ^ Math.imul(index + 1, 0x9e3779b1)) ^ (routeB ? 0x5bd1e995 : 0)) >>> 0);

  const windMag = 0.5 + r() * (1.6 + index * 0.65 + (routeB ? 0.8 : 0));
  const wind = round1((r() < 0.5 ? -1 : 1) * windMag);

  const order = shuffle(CAST.map((_, i) => i), r);
  let oi = 0;
  function nextCast(filter) {
    for (let tries = 0; tries < order.length; tries++) {
      const c = CAST[order[oi % order.length]];
      oi++;
      if (!filter || filter(c)) return c;
    }
    return CAST[order[0]];
  }

  const chars = [];
  const targets = [];
  const walkGroups = {};
  const usedGroups = new Set();
  const usedSpots = new Set();
  let wseq = 0;

  function takeSpots(count, filter, spread) {
    const cands = SPOTS.filter((s) => !usedSpots.has(s.id) && (!filter || filter(s)));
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

  function baseChar(cast, extra) {
    const h = clamp((cast.height || 1.78) + (r() - 0.5) * 0.06, 1.6, 1.95);
    return Object.assign({
      cast, height: h, x: 0, y: 0, z: 0, homeX: 0, homeZ: 0,
      faceY: (r() - 0.5) * 0.7, phase: r() * 10,
      walk: null, off: 0, place: 'street', role: 'bystander',
      isTarget: false, pose: 'stand', armor: 0,
    }, extra || {});
  }
  function add(cast, extra) { const ch = baseChar(cast, extra); chars.push(ch); return ch; }
  function spotChar(cast, spot, extra) {
    return add(cast, Object.assign({
      x: spot.x, y: spot.y, z: spot.z, homeX: spot.x, homeZ: spot.z,
      faceY: spot.faceY + (r() - 0.5) * 0.3, place: spot.place,
    }, extra || {}));
  }
  function walkChar(cast, route, opts) {
    const o = opts || {};
    const gid = o.group || ('g' + (wseq++));
    if (!walkGroups[gid]) {
      const speed = o.speed || (0.72 + r() * 0.62);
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
    return add(cast, Object.assign({
      x, y: 0, z, homeX: x, homeZ: z, faceY,
      walk: gid, off, place: 'street',
    }, o.extra || {}));
  }
  function markTarget(ch, opts) {
    ch.isTarget = true;
    ch.role = 'target';
    if (opts && opts.armor) ch.armor = opts.armor;
    if (opts && opts.boss) ch.boss = true;
    targets.push(chars.indexOf(ch));
    return ch;
  }

  let note = '';
  let timeFailText = 'THE TARGET GOT AWAY';
  let boss = false;

  if (def.id === 'crowd') {
    const tCast = nextCast();
    if (r() < 0.3) {
      markTarget(walkChar(tCast, pickRoute(r, (rt) => rt.id === 'left' || rt.id === 'right' || rt.id === 'cross')));
    } else {
      const spots = takeSpots(1, (s) => routeB ? true : s.place === 'street', false);
      markTarget(spotChar(tCast, spots[0] || SPOTS[0]));
    }
    const bs = takeSpots(routeB ? 6 : 5, null, true);
    for (const s of bs) spotChar(nextCast(), s);
    walkChar(nextCast(), pickRoute(r, (rt) => rt.id === 'left' || rt.id === 'right'));
  } else if (def.id === 'pair') {
    const tCast = nextCast();
    const spots = takeSpots(2, (s) => routeB ? true : s.place === 'street', true);
    markTarget(spotChar(tCast, spots[0] || SPOTS[0]));
    if (r() < 0.55 && spots[1]) {
      markTarget(spotChar(tCast, spots[1]));
    } else {
      markTarget(walkChar(tCast, pickRoute(r, (rt) => rt.id !== 'market'), { speed: 0.86 + r() * 0.25 }));
    }
    const bs = takeSpots(routeB ? 5 : 4, null, true);
    for (const s of bs) spotChar(nextCast(), s);
    walkChar(nextCast(), pickRoute(r, (rt) => rt.id === 'left' || rt.id === 'right'));
  } else if (def.id === 'hostage') {
    const locs = ['pair-corner', 'pair-arcade', 'pair-hotel', 'pair-plaza', 'pair-market'];
    const locId = locs[Math.floor(r() * locs.length)];
    const loc = PAIR_SPOTS.find((s) => s.id === locId) || PAIR_SPOTS[0];
    const tCast = nextCast();
    const hCast = nextCast();
    markTarget(add(tCast, {
      x: loc.x - 0.42, y: 0, z: loc.z, homeX: loc.x - 0.42, homeZ: loc.z,
      faceY: loc.faceY + 0.15, place: 'street',
    }));
    add(hCast, {
      x: loc.x + 0.42, y: 0, z: loc.z, homeX: loc.x + 0.42, homeZ: loc.z,
      faceY: loc.faceY, place: 'street', pose: 'sit', role: 'hostage',
    });
    add(nextCast(), {
      x: loc.x - 1.35, y: 0, z: loc.z + 0.95, homeX: loc.x - 1.35, homeZ: loc.z + 0.95,
      faceY: loc.faceY - 0.4, place: 'street',
    });
    const bs = takeSpots(3, (s) => s.group !== loc.group, true);
    for (const s of bs) spotChar(nextCast(), s);
    walkChar(nextCast(), pickRoute(r, (rt) => rt.id === 'left' || rt.id === 'right'));
    note = 'hostage kneeling on the ground. do not hit the hostage.';
    timeFailText = 'THEY TOOK THE HOSTAGE';
  } else if (def.id === 'convoy') {
    const route = pickRoute(r, (rt) => rt.id === 'cross' || rt.id === 'left' || rt.id === 'right');
    const speed = 0.8 + r() * 0.24;
    const dir = r() < 0.5 ? -1 : 1;
    const tCast = nextCast((c) => c.jacket !== 'charcoal');
    const target = walkChar(tCast, route, { speed, dir, off: 0, reach: 0.95 });
    markTarget(target);
    const gid = target.walk;
    walkChar(GUARD_CAST, route, { speed, dir, group: gid, off: -0.95, reach: 0.95, extra: { role: 'guard', faceY: target.faceY } });
    walkChar(GUARD_CAST, route, { speed, dir, group: gid, off: 0.95, reach: 0.95, extra: { role: 'guard', faceY: target.faceY } });
    const bs = takeSpots(routeB ? 4 : 3, null, true);
    for (const s of bs) spotChar(nextCast(), s);
    walkChar(nextCast(), pickRoute(r, (rt) => rt.id !== route.id && (rt.id === 'right' || rt.id === 'plaza' || rt.id === 'market')));
    note = 'two bodyguards in dark suits flank the target. do not hit the guards.';
    timeFailText = 'THE TARGET GOT AWAY';
  } else if (def.id === 'tower') {
    boss = true;
    const bCast = nextCast();
    const spots = takeSpots(routeB ? 2 : 1, (s) => s.place !== 'street', true);
    const bossChar = spotChar(bCast, spots[0] || SPOTS[13]);
    markTarget(bossChar, { armor: 1, boss: true });
    if (routeB && spots[1]) markTarget(spotChar(nextCast(), spots[1]));
    const elevMore = takeSpots(3, (s) => s.place !== 'street', true);
    for (const s of elevMore) spotChar(nextCast(), s);
    const lowMore = takeSpots(2, (s) => s.place === 'street', true);
    for (const s of lowMore) spotChar(nextCast(), s);
    walkChar(nextCast(), pickRoute(r, (rt) => rt.id === 'left' || rt.id === 'right' || rt.id === 'plaza'));
    note = routeB
      ? 'two targets up on the high floors. the armoured boss only drops to a clean headshot.'
      : 'the boss is armoured: a clean headshot drops him in one, body shots only stagger him.';
    timeFailText = 'THE BOSS GOT AWAY';
  }

  const targetGroups = [];
  for (const ti of targets) {
    const ch = chars[ti];
    let grp = targetGroups.find((g) => g.cast.id === ch.cast.id);
    if (!grp) { grp = { cast: ch.cast, total: 0, boss: false }; targetGroups.push(grp); }
    grp.total++;
    if (ch.boss) grp.boss = true;
  }

  const ranges = chars.map((ch) => Math.hypot(ch.x - CAM_POS.x, (ch.y + 1.0) - CAM_POS.y, ch.z - CAM_POS.z));
  const ammo = 3 + Math.max(0, targets.length - 1) + (boss ? 1 : 0);
  const time = 24 + Math.max(0, targets.length - 1) * 5 + (boss ? 4 : 0);

  return {
    stage: index, scenario: def.id, title: def.title, situation: def.situation, note,
    wind, chars, walkGroups, targets, targetGroups,
    time, ammo, ammoTotal: ammo, timeFailText,
    rangeMin: Math.round(Math.min(...ranges)), rangeMax: Math.round(Math.max(...ranges)),
    route: routeB ? 'b' : 'a',
  };
}

export function makeAllContracts(seed) {
  const out = [];
  for (let i = 0; i < STAGE_COUNT; i++) out.push(makeStageContract(seed, i, 'a'));
  return out;
}

// ---------- ballistics (pure, testable) ----------
export function bulletAt(cam, dir, right, s, wind) {
  const t = s / SHOT_SPEED;
  const drop = 0.5 * GRAVITY * t * t;
  const drift = wind * t * WIND_F;
  return new THREE.Vector3(
    cam.x + dir.x * s + right.x * drift,
    cam.y + dir.y * s - drop,
    cam.z + dir.z * s + right.z * drift
  );
}

export function groundImpactDistance(cam, dir) {
  if (dir.y >= -0.02) return null;
  let s = -cam.y / dir.y;
  for (let i = 0; i < 4; i++) {
    const t = s / SHOT_SPEED;
    const drop = 0.5 * GRAVITY * t * t;
    s = (cam.y - drop) / (-dir.y);
  }
  return s;
}

export function hitTestPerson(person, point) {
  const dx = point.x - person.x;
  const dz = point.z - person.z;
  const rr = Math.hypot(dx, dz);
  const baseY = person.y || 0;
  const h = person.height || 1.8;
  const headY = baseY + h * 0.935;
  if (Math.abs(point.y - headY) <= 0.21 && rr <= 0.22) return 'head';
  if (point.y > baseY + 0.03 && point.y < baseY + h * 0.87 && rr <= 0.35) return 'body';
  return null;
}

export function findNearestHit(cam, dir, right, wind, people) {
  if (Math.abs(dir.z) < 0.05) return null;
  let best = null;
  for (const p of people) {
    if (p.down) continue;
    const s = (p.z - cam.z) / dir.z;
    if (s < 3 || s > 160) continue;
    const pt = bulletAt(cam, dir, right, s, wind);
    const zone = hitTestPerson(p, pt);
    if (zone && (!best || s < best.s)) {
      best = { p, s, zone, head: zone === 'head', point: pt };
    }
  }
  return best;
}

// ---------- textures ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function makeSkyTexture() {
  return canvasTex(768, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#05021a');
    sky.addColorStop(0.3, '#160a44');
    sky.addColorStop(0.52, '#451a78');
    sky.addColorStop(0.68, '#b12f8f');
    sky.addColorStop(0.79, '#ff6a6f');
    sky.addColorStop(0.86, '#ffc27a');
    sky.addColorStop(0.905, '#2a1048');
    sky.addColorStop(1, '#10061f');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const fx = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const fy = Math.abs(Math.sin(i * 78.233) * 12345.6789) % 1;
      if (fy > 0.55) continue;
      g.fillStyle = `rgba(235,225,255,${(0.2 + fx * 0.55).toFixed(2)})`;
      const sz = fx > 0.9 ? 2 : 1;
      g.fillRect(fx * w, fy * h * 0.62, sz, sz);
    }
    const cx = w * 0.5, cy = h * 0.54, R = h * 0.175;
    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.clip();
    const sg = g.createLinearGradient(0, cy - R, 0, cy + R);
    sg.addColorStop(0, '#fff38a');
    sg.addColorStop(0.45, '#ffb25e');
    sg.addColorStop(0.8, '#ff5a9e');
    sg.addColorStop(1, '#c936c9');
    g.fillStyle = sg;
    g.fillRect(cx - R, cy - R, R * 2, R * 2);
    g.fillStyle = '#2d1256';
    for (let i = 0; i < 6; i++) {
      const yy = cy + R * (0.08 + i * 0.16);
      g.fillRect(cx - R, yy, R * 2, R * (0.025 + i * 0.012));
    }
    g.restore();
    const glow = g.createLinearGradient(0, h * 0.83, 0, h * 0.95);
    glow.addColorStop(0, 'rgba(255,120,190,0)');
    glow.addColorStop(0.4, 'rgba(255,120,190,0.32)');
    glow.addColorStop(1, 'rgba(255,120,190,0)');
    g.fillStyle = glow;
    g.fillRect(0, h * 0.83, w, h * 0.12);
  });
}

function makeFacadeMaps(variant) {
  const pal = [
    ['#ff6ad5', '#4fe3ff', '#ffd166'],
    ['#b388ff', '#ff7ab8', '#6bf0d0'],
    ['#ffb15c', '#57d8ff', '#ff5fa2'],
    ['#7c6cff', '#ffcf5c', '#3ee6c4'],
  ][variant % 4];
  const wall = ['#150a2c', '#1a0d34', '#120a26', '#1c0f38'][variant % 4];
  const cols = 5, rows = 12;
  const lit = (r, c) => Math.sin(variant * 91.7 + r * 13.3 + c * 7.1) > 0.12;
  const map = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = wall;
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.28)';
    for (let r = 0; r < rows; r++) g.fillRect(0, 6 + r * 42, w, 2);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = 14 + c * 46, y = 8 + r * 41;
        g.fillStyle = lit(r, c) ? '#ffe0b0' : '#22164a';
        g.fillRect(x, y, 31, 32);
        g.fillStyle = 'rgba(18,10,40,0.45)';
        g.fillRect(x, y + 24, 31, 3);
      }
    }
  });
  const emissiveMap = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = '#000000';
    g.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!lit(r, c)) continue;
        const x = 14 + c * 46, y = 8 + r * 41;
        g.fillStyle = pal[(r * 7 + c * 3 + variant) % pal.length];
        g.fillRect(x, y, 31, 32);
        g.fillStyle = 'rgba(0,0,0,0.45)';
        g.fillRect(x, y + 24, 31, 3);
      }
    }
  });
  return { map, emissiveMap };
}

function makeSignTexture(text, color) {
  return canvasTex(512, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 72px "Trebuchet MS", Arial, sans-serif';
    g.shadowColor = color;
    g.shadowBlur = 26;
    g.strokeStyle = color;
    g.lineWidth = 4;
    g.strokeRect(10, 12, w - 20, h - 24);
    g.fillStyle = color;
    g.fillText(text, w / 2, h / 2 + 4);
    g.shadowBlur = 8;
    g.fillStyle = '#fff6ff';
    g.globalAlpha = 0.72;
    g.fillText(text, w / 2, h / 2 + 4);
    g.globalAlpha = 1;
    g.shadowBlur = 0;
  });
}

// ---------- the 3D avenue ----------
export function buildWorld(scene) {
  const out = { decor: [] };
  scene.background = new THREE.Color(0x080314);
  scene.fog = new THREE.Fog(0x1a0936, 40, 165);

  // lights
  scene.add(new THREE.HemisphereLight(0x9a6bff, 0x1a0a2e, 1.15));
  const sun = new THREE.DirectionalLight(0xffd0b0, 2.3);
  sun.position.set(12, 28, 8);
  sun.target.position.set(0, 0, -16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 42;
  sun.shadow.camera.bottom = -26;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 90;
  sun.shadow.bias = -0.0008;
  scene.add(sun);
  scene.add(sun.target);

  const pl1 = new THREE.PointLight(0xff4fd8, 90, 38, 2);
  pl1.position.set(-7, 5, 6);
  scene.add(pl1);
  const pl2 = new THREE.PointLight(0x3fe8ff, 90, 38, 2);
  pl2.position.set(7, 5, -12);
  scene.add(pl2);
  const pl3 = new THREE.PointLight(0xffb15c, 90, 40, 2);
  pl3.position.set(-6, 5, -30);
  scene.add(pl3);
  const pl4 = new THREE.PointLight(0xff6ad5, 90, 40, 2);
  pl4.position.set(6, 5, -48);
  scene.add(pl4);

  // sky backdrop + horizon grid
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 210),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false })
  );
  sky.position.set(0, 88, -188);
  scene.add(sky);
  const grid = new THREE.GridHelper(300, 60, 0xff4fd8, 0x3f1a7a);
  grid.position.set(0, -0.1, -120);
  scene.add(grid);

  // ground
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x0d0820, roughness: 0.32, metalness: 0.55 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 96), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -24);
  road.receiveShadow = true;
  scene.add(road);
  const walkMat = new THREE.MeshStandardMaterial({ color: 0x1b1233, roughness: 0.72, metalness: 0.15 });
  for (const side of [-1, 1]) {
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 96), walkMat);
    walk.rotation.x = -Math.PI / 2;
    walk.position.set(side * 8.8, 0.06, -24);
    walk.receiveShadow = true;
    scene.add(walk);
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.09, 96),
      new THREE.MeshBasicMaterial({ color: side < 0 ? 0x3fe8ff : 0xff4fd8, toneMapped: false })
    );
    strip.position.set(side * 6.5, 0.07, -24);
    scene.add(strip);
  }

  // lane dashes + crosswalk
  const laneMat = new THREE.MeshBasicMaterial({ color: 0xff4fb0, transparent: true, opacity: 0.6, toneMapped: false });
  for (let z = 20; z > -68; z -= 6.5) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.4), laneMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.015, z);
    scene.add(dash);
  }
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xb9a6ff, transparent: true, opacity: 0.5, toneMapped: false });
  for (let i = 0; i < 8; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 3.0), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-4.9 + i * 1.4, 0.016, -12);
    scene.add(stripe);
  }

  // buildings (taller now, with denser window maps)
  const facades = [0, 1, 2, 3].map((v) => {
    const t = makeFacadeMaps(v);
    return new THREE.MeshStandardMaterial({
      map: t.map, emissiveMap: t.emissiveMap, emissive: 0xffffff,
      emissiveIntensity: 0.78, roughness: 0.78, metalness: 0.05,
    });
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0b0718, roughness: 0.85, metalness: 0.1 });
  const signs = ['VESPER', 'HOTEL', 'ARCADE', '24H', 'LOVE', 'DREAM', 'NITE', 'PLAZA', 'ORBIT', 'MOTEL'];
  const signCols = ['#ff5fd2', '#4fe6ff', '#ffd166', '#b388ff', '#ff8a7a', '#6bf0d0'];
  const heights = [18, 30, 15, 26, 34, 16, 28, 22];
  let signI = 0;
  for (const side of [-1, 1]) {
    for (let b = 0; b < 8; b++) {
      const zc = 18 - b * 11.6;
      const h = heights[(b + (side > 0 ? 3 : 0)) % heights.length];
      const facMat = facades[(b + (side > 0 ? 2 : 0)) % facades.length];
      const box = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10.9), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
      box.position.set(side * 16, h / 2, zc);
      box.receiveShadow = true;
      scene.add(box);
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 10.7),
        new THREE.MeshBasicMaterial({ color: signCols[(b + signI) % signCols.length], toneMapped: false })
      );
      cap.position.set(side * 10.94, h + 0.05, zc);
      scene.add(cap);
      if (b % 2 === 0 || b === 3) {
        const text = signs[signI % signs.length];
        const color = signCols[(signI + 1) % signCols.length];
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(6.6, 1.65),
          new THREE.MeshBasicMaterial({
            map: makeSignTexture(text, color), transparent: true,
            blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
            side: THREE.DoubleSide, fog: false,
          })
        );
        sign.position.set(side * 10.92, 6.0 + (b % 3) * 1.6, zc + (side > 0 ? -1.1 : 1.1) * (b % 2 ? 1 : 0.2));
        sign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        scene.add(sign);
        signI++;
      }
    }
  }

  // distant skyline silhouettes
  const farMat = new THREE.MeshBasicMaterial({ color: 0x120a2a });
  for (let i = 0; i < 20; i++) {
    const fx = (i - 9.5) * 9.5;
    const fh = 10 + ((i * 37) % 26);
    const b = new THREE.Mesh(new THREE.BoxGeometry(6.5, fh, 6), farMat);
    b.position.set(fx, fh / 2, -94 - (i % 3) * 7);
    scene.add(b);
  }

  // shared small materials
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x1c1230, roughness: 0.8, metalness: 0.1 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x0e6b5c, roughness: 0.7, metalness: 0.05,
    emissive: 0x17d2b0, emissiveIntensity: 0.35,
  });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x241a3e, roughness: 0.5, metalness: 0.6 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe3a8, toneMapped: false });
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x1a1232, roughness: 0.7, metalness: 0.2 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x231a3e, roughness: 0.45, metalness: 0.55 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1a1030, roughness: 0.6, metalness: 0.3 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });

  // palms
  function addPalm(x, z, scale) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 5.4, 6), trunkMat);
    trunk.position.y = 2.7;
    trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 4), leafMat);
      leaf.scale.set(1, 1, 0.22);
      leaf.position.set(Math.cos(i * TAU / 6) * 0.85, 5.3, Math.sin(i * TAU / 6) * 0.85);
      leaf.rotation.z = Math.cos(i * TAU / 6) * 0.95;
      leaf.rotation.x = -Math.sin(i * TAU / 6) * 0.95;
      leaf.castShadow = true;
      g.add(leaf);
    }
    g.position.set(x, 0.06, z);
    g.scale.setScalar(scale);
    scene.add(g);
  }
  for (const z of [15, 2, -11, -24, -37, -50, -61]) {
    addPalm(-8.7, z, 1 + (Math.abs(z) % 3) * 0.08);
    addPalm(8.7, z - 5.5, 0.92 + (Math.abs(z) % 4) * 0.05);
  }

  // street lamps
  for (const side of [-1, 1]) {
    for (let z = 14; z > -66; z -= 12) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 4.8, 6), poleMat);
      pole.position.y = 2.4;
      g.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), poleMat);
      arm.position.set(-side * 0.45, 4.75, 0);
      g.add(arm);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bulbMat);
      bulb.position.set(-side * 0.85, 4.68, 0);
      g.add(bulb);
      g.position.set(side * 8.95, 0.06, z);
      scene.add(g);
    }
  }

  // parked cars
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0b0912, roughness: 0.9, metalness: 0.1 });
  function addCar(x, z, colorHex, glowHex) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.32, metalness: 0.65 });
    const glassCarMat = new THREE.MeshStandardMaterial({ color: 0x0c1024, roughness: 0.15, metalness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5, 4.3), bodyMat);
    body.position.y = 0.56;
    body.castShadow = true;
    g.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.4, 2.0), glassCarMat);
    cabin.position.set(0, 0.98, -0.15);
    cabin.castShadow = true;
    g.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 1.5), bodyMat);
    roof.position.set(0, 1.2, -0.15);
    g.add(roof);
    for (const sx of [-0.94, 0.94]) {
      for (const sz of [-1.35, 1.35]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12), tireMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(sx, 0.32, sz);
        g.add(wheel);
      }
    }
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.04), new THREE.MeshBasicMaterial({ color: 0xfff2c8, toneMapped: false }));
    head.position.set(0, 0.62, -2.16);
    g.add(head);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.04), new THREE.MeshBasicMaterial({ color: 0xff2e6e, toneMapped: false }));
    tail.position.set(0, 0.62, 2.16);
    g.add(tail);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 5.2),
      new THREE.MeshBasicMaterial({ color: glowHex, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.02;
    g.add(glow);
    g.position.set(x, 0, z);
    scene.add(g);
  }
  addCar(6.4, 4.6, 0x8a5cd6, 0xb388ff);
  addCar(-6.4, -6.8, 0x36c8e6, 0x3fe8ff);
  addCar(6.4, -21.4, 0xe8c23a, 0xffd166);
  addCar(-6.4, -33.1, 0xe94f9e, 0xff4fd8);
  addCar(6.4, -48.2, 0x36c8e6, 0x3fe8ff);

  // set piece: bus stop (left corner)
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.45), slabMat);
  bench.position.set(-9.0, 0.5, 12.4);
  scene.add(bench);
  for (const dz of [-0.7, 0.7]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), railMat);
    leg.position.set(-9.0, 0.25, 12.4 + dz);
    scene.add(leg);
  }
  const busPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.0, 8), railMat);
  busPole.position.set(-9.7, 1.5, 12.9);
  scene.add(busPole);
  const busSign = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.55), new THREE.MeshBasicMaterial({ color: 0x58d7ff, toneMapped: false }));
  busSign.position.set(-9.7, 2.6, 12.9);
  scene.add(busSign);

  // set piece: hotel entrance (left, z -23.6)
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.2), new THREE.MeshStandardMaterial({ color: 0x7a1a3a, roughness: 0.9, metalness: 0 }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(-8.5, 0.02, -23.6);
  scene.add(carpet);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 3.0), new THREE.MeshStandardMaterial({ color: 0xb0205a, roughness: 0.6, metalness: 0.1 }));
  awning.position.set(-10.2, 3.3, -23.6);
  scene.add(awning);
  const hotelDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.3, 1.7), new THREE.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }));
  hotelDoor.position.set(-10.95, 1.2, -23.6);
  scene.add(hotelDoor);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xc9a04a, roughness: 0.3, metalness: 0.8 });
  for (const dz of [-1.4, 1.4]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.75, 8), goldMat);
    bol.position.set(-9.2, 0.4, -23.6 + dz);
    scene.add(bol);
  }

  // set piece: arcade entrance (right, z 0.4)
  const arcDoor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.2, 2.0), new THREE.MeshBasicMaterial({ color: 0xff5fd2, toneMapped: false }));
  arcDoor.position.set(10.95, 1.15, 0.4);
  scene.add(arcDoor);
  const arcNeon = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 2.4), new THREE.MeshBasicMaterial({ color: 0x3fe8ff, toneMapped: false }));
  arcNeon.position.set(10.93, 2.5, 0.4);
  scene.add(arcNeon);
  for (const dz of [-1.15, 1.15]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.6, 0.16), railMat);
    pil.position.set(10.85, 1.3, 0.4 + dz);
    scene.add(pil);
  }

  // set piece: fountain plaza (z -38)
  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, 0.35, 28), slabMat);
  plazaBase.position.set(0, 0.175, -38);
  plazaBase.receiveShadow = true;
  scene.add(plazaBase);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.15, 0.08, 28),
    new THREE.MeshBasicMaterial({ color: 0x39d8ff, transparent: true, opacity: 0.72, toneMapped: false })
  );
  water.position.set(0, 0.39, -38);
  scene.add(water);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 1.25, 14), slabMat);
  ped.position.set(0, 0.62, -38);
  scene.add(ped);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.42, 0.2, 18), slabMat);
  bowl.position.set(0, 1.3, -38);
  scene.add(bowl);
  const jet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.09, 1.1, 10),
    new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.65, toneMapped: false })
  );
  jet.position.set(0, 1.25, -38);
  scene.add(jet);

  // set piece: market stalls (left z -50.2, right z -53.4)
  function addStall(sign, z, colorHex) {
    const g = new THREE.Group();
    const canopyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.72, metalness: 0.05 });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 3.0), canopyMat);
    canopy.position.set(sign * 9.95, 2.7, 0);
    g.add(canopy);
    const valance = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 3.0), canopyMat);
    valance.position.set(sign * 8.95, 2.52, 0);
    g.add(valance);
    for (const dz of [-1.4, 1.4]) {
      for (const dx of [-0.95, 0.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.7, 6), railMat);
        post.position.set(sign * 9.95 + dx, 1.35, dz);
        g.add(post);
      }
    }
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 2.7), slabMat);
    counter.position.set(sign * 10.15, 0.43, 0);
    g.add(counter);
    for (let i = 0; i < 3; i++) {
      const lant = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd166 : 0xff7ab8, toneMapped: false }));
      lant.position.set(sign * 9.7, 2.4, -0.95 + i * 0.95);
      g.add(lant);
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.42), new THREE.MeshStandardMaterial({ color: 0x3a2a52, roughness: 0.8 }));
      crate.position.set(sign * 10.12, 0.98, -0.9 + i * 0.9);
      g.add(crate);
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xff5fa2 : 0xffb84d, toneMapped: false }));
      fruit.position.set(sign * 10.12, 1.18, -0.9 + i * 0.9);
      g.add(fruit);
    }
    g.position.set(0, 0, z);
    scene.add(g);
  }
  addStall(-1, -50.2, 0xc8447a);
  addStall(1, -53.4, 0x2f8fa8);

  // set piece: skybridge (across the avenue at z -30.5)
  const bridgeFloor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.22, 2.0), slabMat);
  bridgeFloor.position.set(0, 9.31, -30.5);
  bridgeFloor.receiveShadow = true;
  scene.add(bridgeFloor);
  const bridgeRoof = new THREE.Mesh(new THREE.BoxGeometry(22, 0.16, 2.0), frameMat);
  bridgeRoof.position.set(0, 11.68, -30.5);
  scene.add(bridgeRoof);
  const bridgeGlass = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.15), glassMat);
  bridgeGlass.position.set(0, 10.5, -29.49);
  scene.add(bridgeGlass);
  for (let x = -11; x <= 11.01; x += 2.2) {
    const mull = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.15, 0.09), railMat);
    mull.position.set(x, 10.5, -29.47);
    scene.add(mull);
  }
  const bRailTop = new THREE.Mesh(new THREE.BoxGeometry(22, 0.07, 0.07), railMat);
  bRailTop.position.set(0, 11.45, -29.47);
  scene.add(bRailTop);
  const bRailLow = new THREE.Mesh(new THREE.BoxGeometry(22, 0.07, 0.07), railMat);
  bRailLow.position.set(0, 9.56, -29.47);
  scene.add(bRailLow);
  const bLight = new THREE.Mesh(new THREE.BoxGeometry(20, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0xffe0b0, toneMapped: false }));
  bLight.position.set(0, 11.58, -30.5);
  scene.add(bLight);
  const bNeon = new THREE.Mesh(new THREE.BoxGeometry(22, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: 0x3fe8ff, toneMapped: false }));
  bNeon.position.set(0, 9.43, -29.44);
  scene.add(bNeon);

  // balconies and window alcoves, driven by SPOTS
  for (const sp of SPOTS) {
    const sign = Math.sign(sp.x);
    if (sp.place === 'balcony') {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.12, 2.5), slabMat);
      slab.position.set(sign * 10.3, sp.y - 0.06, sp.z);
      slab.receiveShadow = true;
      scene.add(slab);
      const barTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.5), railMat);
      barTop.position.set(sign * 9.56, sp.y + 0.86, sp.z);
      scene.add(barTop);
      const barMid = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 2.5), railMat);
      barMid.position.set(sign * 9.56, sp.y + 0.45, sp.z);
      scene.add(barMid);
      for (const dz of [-1.2, 1.2]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.05), railMat);
        post.position.set(sign * 9.56, sp.y + 0.43, sp.z + dz);
        scene.add(post);
        const side = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.05), railMat);
        side.position.set(sign * 10.3, sp.y + 0.86, sp.z + dz);
        scene.add(side);
      }
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.72, 2.36), glassMat);
      panel.position.set(sign * 9.57, sp.y + 0.46, sp.z);
      scene.add(panel);
      const neon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.4), new THREE.MeshBasicMaterial({ color: sign < 0 ? 0x3fe8ff : 0xff4fd8, toneMapped: false }));
      neon.position.set(sign * 9.56, sp.y - 0.13, sp.z);
      scene.add(neon);
    } else if (sp.place === 'window') {
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.3, 2.3), new THREE.MeshBasicMaterial({ color: 0xffd9a8, toneMapped: false }));
      glow.position.set(sign * 10.94, sp.y + 1.12, sp.z);
      scene.add(glow);
      for (const dz of [-1.2, 1.2]) {
        const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.72, 2.3, 0.1), frameMat);
        sideWall.position.set(sign * 10.6, sp.y + 1.12, sp.z + dz);
        scene.add(sideWall);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 2.5), frameMat);
      top.position.set(sign * 10.6, sp.y + 2.26, sp.z);
      scene.add(top);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 2.5), slabMat);
      sill.position.set(sign * 10.42, sp.y - 0.06, sp.z);
      sill.receiveShadow = true;
      scene.add(sill);
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.025, 2.08, 2.26), glassMat);
      pane.position.set(sign * 10.1, sp.y + 1.12, sp.z);
      scene.add(pane);
    }
  }

  // floating wireframe decor
  const wire1 = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.6, 0),
    new THREE.MeshBasicMaterial({ color: 0xff5fd2, wireframe: true, transparent: true, opacity: 0.55, toneMapped: false })
  );
  wire1.position.set(-17, 18, -56);
  scene.add(wire1);
  const wire2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.8, 6, 10),
    new THREE.MeshBasicMaterial({ color: 0x4fe6ff, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false })
  );
  wire2.position.set(18, 16, -50);
  scene.add(wire2);
  out.decor.push(wire1, wire2);

  return out;
}

// ---------- 3D character models (Quaternius CC0 GLBs) ----------
const MODEL_TEMPLATES = {};
const MAT_SHARED = new Map();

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

function loadModels() {
  const loader = new GLTFLoader();
  const files = Array.from(new Set([...CAST, GUARD_CAST, HOSTAGE_CAST].map((c) => c.model)));
  return Promise.all(files.map((f) => loader.loadAsync('assets/people/' + f).then((gltf) => {
    const box = new THREE.Box3().setFromObject(gltf.scene);
    const h = Math.max(1, box.max.y - box.min.y);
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

function createPersonRig(cast, height) {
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
  return { root, model, mixer, actions, animName: null };
}

function setAnim(rig, name, opts) {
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

// ---------- state ----------
const S = {
  phase: 'loading',
  ready: false,
  seedStr: '',
  seed: 0,
  contract: null,
  contractIdx: 0,
  stage: 0,
  pendingStage: 0,
  route: 'a',
  routeMult: 1,
  chars: [],
  walkGroups: {},
  targetsTotal: 0,
  targetsDown: 0,
  timeLeft: 0,
  ammo: 0,
  ammoTotal: 3,
  score: 0,
  strikes: 0,
  cleared: 0,
  shots: 0,
  hits: 0,
  bestShot: 0,
  streak: 0,
  wind: 0,
  zoom: ZOOM_DEFAULT,
  pointer: { x: 0, y: 0 },
  dir: new THREE.Vector3(0, -0.2, -1).normalize(),
  right: new THREE.Vector3(1, 0, 0),
  keys: Object.create(null),
  clock: 0,
  shot: null,
  effects: [],
  popups: [],
  banner: null,
  flash: 0,
  mark: 0,
  markKind: 'good',
  transition: 0,
  transitionAction: null,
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
};

// ---------- runtime objects ----------
let stageEl, canvasEl, lensEl, fx;
let rendererW, rendererL, scene, wideCam, scopeCam, worldRef;
let ui = {};
let music = null, shotSnd = null;
let AC = null, master = null;
let lastTs = 0;

const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();

// ---------- audio ----------
function ensureAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume().catch(() => {}); return AC; }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    AC = new Ctor();
    master = AC.createGain();
    master.gain.value = S.muted ? 0 : 0.45;
    master.connect(AC.destination);
  } catch (e) { AC = null; }
  return AC;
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
function sfxGood(head) {
  tone(660, 0.16, 'triangle', 0.18);
  tone(990, 0.22, 'triangle', 0.14, null, 0.07);
  if (head) tone(1320, 0.24, 'triangle', 0.12, null, 0.15);
}
function sfxBad() {
  tone(190, 0.32, 'sawtooth', 0.13, 90);
  tone(140, 0.4, 'sawtooth', 0.1, 70, 0.06);
}
function sfxMiss() { tone(240, 0.09, 'square', 0.05, 140); }
function sfxBolt() {
  tone(320, 0.045, 'square', 0.045);
  tone(220, 0.05, 'square', 0.04, null, 0.06);
  tone(420, 0.04, 'square', 0.035, null, 0.12);
}
function startMusic() {
  if (S.muted || !music) return;
  try { music.play().catch(() => {}); } catch (e) { /* ignore */ }
}
function stopMusic() {
  if (!music) return;
  try { music.pause(); } catch (e) { /* ignore */ }
}

// ---------- aiming helpers ----------
export function pointerDir(px, py, cssW, cssH, camera) {
  const nx = (px / cssW) * 2 - 1;
  const ny = 1 - (py / cssH) * 2;
  return new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(CAM_V).normalize();
}

function aimDir() {
  if (S.cssW < 4 || S.cssH < 4 || !wideCam) return _v.copy(S.dir);
  return pointerDir(S.pointer.x, S.pointer.y, S.cssW, S.cssH, wideCam);
}

function worldToScreen(v) {
  _v2.copy(v).project(wideCam);
  return {
    x: (_v2.x * 0.5 + 0.5) * S.cssW,
    y: (-_v2.y * 0.5 + 0.5) * S.cssH,
  };
}

function syncScopeCamera() {
  if (!scopeCam) return;
  const spanFrac = (2 * S.lensR) / S.cssH;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(FOV_WIDE / 2)) * spanFrac / S.zoom;
  scopeCam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.01, tanHalf)));
  scopeCam.aspect = 1;
  scopeCam.position.copy(CAM_V);
  scopeCam.up.set(0, 1, 0);
  scopeCam.lookAt(_v.copy(CAM_V).add(S.dir));
  scopeCam.updateProjectionMatrix();
  scopeCam.updateMatrixWorld(true);
}

function computeRange() {
  let best = null;
  for (const p of S.chars) {
    if (p.down) continue;
    const dx = p.x - CAM_V.x, dy = (p.y || 0) + 1.0 - CAM_V.y, dz = p.z - CAM_V.z;
    const s = dx * S.dir.x + dy * S.dir.y + dz * S.dir.z;
    if (s < 2) continue;
    _v.set(dx, dy, dz).addScaledVector(S.dir, -s);
    if (_v.length() < 0.95 && (!best || s < best.s)) best = { s, range: Math.hypot(dx, dy, dz) };
  }
  if (best) return best.range;
  if (S.dir.y < -0.02) {
    const sg = groundImpactDistance(CAM_V, S.dir);
    if (sg && sg < 170) return sg;
  }
  return null;
}

function aimDepth() {
  let best = null;
  for (const p of S.chars) {
    if (p.down) continue;
    const dx = p.x - CAM_V.x, dy = (p.y || 0) + 1.0 - CAM_V.y, dz = p.z - CAM_V.z;
    const s = dx * S.dir.x + dy * S.dir.y + dz * S.dir.z;
    if (s < 2) continue;
    _v.set(dx, dy, dz).addScaledVector(S.dir, -s);
    if (_v.length() < 1.1 && (!best || s < best.s)) best = { s };
  }
  if (best) return best.s;
  if (S.dir.y < -0.02) {
    const sg = groundImpactDistance(CAM_V, S.dir);
    if (sg && sg < 120) return sg;
  }
  return 40;
}

// ---------- game flow ----------
function loadContract(c) {
  S.contract = c;
  S.contractIdx = c.stage;
  S.stage = c.stage;

  if (S.crowdGroup) scene.remove(S.crowdGroup);
  S.crowdGroup = new THREE.Group();
  scene.add(S.crowdGroup);

  S.walkGroups = {};
  for (const k of Object.keys(c.walkGroups || {})) S.walkGroups[k] = Object.assign({}, c.walkGroups[k]);

  S.chars = c.chars.map((ch) => {
    const rig = createPersonRig(ch.cast, ch.height);
    if (rig) {
      rig.root.position.set(ch.x, ch.y || 0, ch.z);
      rig.root.rotation.y = ch.faceY;
      S.crowdGroup.add(rig.root);
      if (ch.walk) setAnim(rig, 'Walk', { speed: (c.walkGroups[ch.walk] || {}).speed || 0.9 });
      else if (ch.pose === 'sit') setAnim(rig, 'SitDown', { freeze: true });
      else setAnim(rig, 'Idle');
    }
    return Object.assign({}, ch, { rig, down: false, dirX: ch.dirX, dirZ: ch.dirZ });
  });
  S.targetsTotal = c.targets.length;
  S.targetsDown = 0;
  S.wind = c.wind;
  S.timeLeft = c.time;
  S.ammo = c.ammo;
  S.ammoTotal = c.ammo;
  S.shot = null;
  for (const e of S.effects) scene.remove(e.mesh);
  S.effects = [];
  S.popups = [];
  S.banner = null;

  const sp = worldToScreen(_v.set(0, 1.4, -14));
  S.pointer.x = clamp(S.cssW > 40 ? sp.x : 400, 40, Math.max(40, S.cssW - 40));
  S.pointer.y = clamp(S.cssH > 40 ? sp.y : 220, 40, Math.max(40, S.cssH - 40));
  updateHud();
}

function setPhase(p) {
  S.phase = p;
  if (stageEl) stageEl.dataset.phase = p;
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

function startStage(i) {
  const c = makeStageContract(S.seed, i, S.route);
  loadContract(c);
  setPhase('playing');
  startMusic();
  sfxBolt();
  if (canvasEl) canvasEl.focus({ preventScroll: true });
}

function beginRun(seedStr, startAt) {
  ensureAudio();
  S.seedStr = String(seedStr).toUpperCase();
  S.seed = hashSeed(S.seedStr);
  S.score = 0; S.strikes = 0; S.cleared = 0; S.shots = 0; S.hits = 0; S.bestShot = 0;
  S.streak = 0;
  S.route = 'a';
  S.routeMult = 1;
  S.zoom = ZOOM_DEFAULT;
  S.flash = 0; S.mark = 0;
  S.popups = [];
  S.transition = 0; S.transitionAction = null;
  for (const el of ui.seedShows) el.textContent = S.seedStr;
  try { history.replaceState(null, '', `?seed=${S.seedStr}`); } catch (e) { /* ignore */ }
  startStage(clamp(startAt || 0, 0, STAGE_COUNT - 1));
}

function comboMult() {
  return Math.min(2, 1 + Math.max(0, S.streak - 1) * 0.25);
}

function openRouteChoice() {
  const nextDef = STAGE_DEFS[S.pendingStage];
  ui.routeEyebrow.textContent = `stage ${S.contractIdx + 1} clear`;
  ui.routeTitle.textContent = 'the night deepens';
  ui.routeLine.textContent = `${S.score} pts so far. choose the road for stage ${S.pendingStage + 1}: ${nextDef.title}.`;
  if (ui.routeABtn) ui.routeABtn.innerHTML = '<span>low road</span><small>street level &middot; x1.00</small>';
  if (ui.routeBBtn) ui.routeBBtn.innerHTML = '<span>high road</span><small>upper floors &middot; x1.35 &middot; tougher</small>';
  setPhase('route');
}

function chooseRoute(route) {
  if (S.phase !== 'route') return;
  ensureAudio();
  S.route = route === 'b' ? 'b' : 'a';
  S.routeMult = route === 'b' ? 1.35 : 1;
  if (S.streak > 0) sfxTick();
  startStage(S.pendingStage);
}

function failContract(reason, skipPopup) {
  if (S.phase !== 'playing') return;
  S.strikes++;
  S.streak = 0;
  S.transition = 1.8;
  S.transitionAction = 'fail';
  sfxBad();
  let label;
  if (reason === 'time expired') label = S.contract ? S.contract.timeFailText : 'OUT OF TIME';
  else if (reason === 'out of rounds') label = 'OUT OF ROUNDS';
  else if (reason === 'hostage') label = 'YOU HIT THE HOSTAGE';
  else if (reason === 'guard') label = 'YOU HIT A GUARD';
  else label = 'CIVILIAN DOWN';
  if (!skipPopup) addPopup(S.pointer.x, S.pointer.y - 24, label, 'bad', 1.7);
  S.banner = { text: 'STAGE FAILED', sub: label, t: 0, life: 1.8, kind: 'bad' };
  setPhase('resolved');
  updateHud();
}

function advanceAfterResolve() {
  const act = S.transitionAction;
  S.transitionAction = null;
  if (S.strikes >= MAX_STRIKES) { endRun(); return; }
  const next = S.contractIdx + 1;
  if (next >= STAGE_COUNT) { endRun(); return; }
  if (act === 'next') {
    S.pendingStage = next;
    openRouteChoice();
  } else {
    startStage(next);
  }
}

function endRun() {
  if (S.score > S.best) {
    S.best = S.score;
    try { localStorage.setItem('silent-vesper-best', String(S.best)); } catch (e) { /* ignore */ }
  }
  if (ui.bestLine) ui.bestLine.textContent = String(S.best);
  const acc = S.shots ? Math.round((S.hits / S.shots) * 100) : 0;
  const rank = rankForScore(S.score);
  let eyebrow, title;
  if (S.strikes >= MAX_STRIKES) { eyebrow = 'three strikes'; title = 'the watch is broken'; }
  else if (S.cleared >= STAGE_COUNT) { eyebrow = 'watch complete'; title = 'five stages closed'; }
  else { eyebrow = 'the night got away'; title = 'dawn came early'; }
  ui.overEyebrow.textContent = eyebrow;
  ui.overTitle.textContent = title;
  const rows = [
    ['rank', `${rank.rank} \u00b7 ${rank.comment}`],
    ['score', String(S.score)],
    ['stages cleared', `${S.cleared} / ${STAGE_COUNT}`],
    ['accuracy', `${acc}%  (${S.hits} / ${S.shots})`],
    ['longest shot', S.bestShot ? `${Math.round(S.bestShot)} m` : 'none'],
    ['best watch', String(S.best)],
  ];
  ui.report.textContent = '';
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    ui.report.append(dt, dd);
  }
  S.copyText = `silent vesper - seed ${S.seedStr} - rank ${rank.rank} - score ${S.score} - ${S.cleared}/${STAGE_COUNT} stages - ${acc}% accuracy - longest ${Math.round(S.bestShot || 0)} m - best ${S.best}`;
  ui.overLine.textContent = `seed ${S.seedStr} \u00b7 ${S.cleared === STAGE_COUNT && S.strikes < MAX_STRIKES ? 'the avenue is quiet until morning' : 'the avenue keeps its secrets'}`;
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
    if (canvasEl) canvasEl.focus({ preventScroll: true });
  }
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

// ---------- firing ----------
function fire() {
  if (S.phase !== 'playing' || S.shot || S.ammo <= 0) return;
  ensureAudio();
  S.ammo--;
  S.shots++;
  const dir = aimDir().clone();
  const right = new THREE.Vector3().crossVectors(dir, UP_V).normalize();
  const depth = aimDepth();
  const travel = clamp(depth / SHOT_SPEED, 0.07, 1.0);
  const endPt = bulletAt(CAM_V, dir, right, Math.min(depth, 95), S.wind);
  const endScreen = worldToScreen(endPt);
  S.shot = { t: 0, travel, dir, right, resolved: false, endScreen };
  S.flash = REDUCED ? 0.3 : 1;
  S.mark = 0;
  try { if (shotSnd && !S.muted) { shotSnd.currentTime = 0; shotSnd.play().catch(() => {}); } } catch (e) { /* ignore */ }
  updateHud();
}

function resolveShot() {
  const shot = S.shot;
  if (!shot) return;
  const hit = findNearestHit(CAM_V, shot.dir, shot.right, S.wind, S.chars);
  if (!hit) {
    S.streak = 0;
    if (shot.dir.y < -0.01) {
      const sg = groundImpactDistance(CAM_V, shot.dir);
      if (sg) {
        const pt = bulletAt(CAM_V, shot.dir, shot.right, sg, S.wind);
        pt.y = 0.03;
        spawnImpactFx(pt, 'miss');
        const sc = worldToScreen(pt);
        addPopup(sc.x, sc.y, 'miss', 'miss', 0.95);
      } else {
        addPopup(S.pointer.x, S.pointer.y - 18, 'miss', 'miss', 0.95);
      }
    } else {
      addPopup(S.pointer.x, S.pointer.y - 18, 'miss', 'miss', 0.95);
    }
    sfxMiss();
    if (S.ammo <= 0) failContract('out of rounds');
    else updateHud();
    return;
  }
  const ch = hit.p;
  const baseY = ch.y || 0;
  const sc = worldToScreen(_v.set(ch.x, baseY + ch.height + 0.25, ch.z));

  if (ch.isTarget) {
    if (ch.armor > 0 && !hit.head) {
      ch.armor--;
      spawnImpactFx(hit.point, 'armor');
      addPopup(sc.x, sc.y - 14, 'ARMOURED - GO FOR THE HEAD', 'bad', 1.5);
      S.mark = 1; S.markKind = 'bad';
      sfxMiss();
      updateHud();
      if (S.ammo <= 0) failContract('out of rounds');
      return;
    }
    ch.down = true;
    spawnImpactFx(hit.point, 'good');
    S.hits++;
    S.targetsDown++;
    const range = Math.hypot(ch.x - CAM_V.x, baseY + 1.0 - CAM_V.y, ch.z - CAM_V.z);
    S.bestShot = Math.max(S.bestShot, range);
    S.streak++;
    const mult = comboMult();
    const timeBonus = Math.round(S.timeLeft * 8);
    const rangeBonus = Math.round(range / 2);
    const basePts = 150 + timeBonus + rangeBonus + (hit.head ? 75 : 0);
    const pts = Math.round(basePts * mult * S.routeMult);
    S.score += pts;
    const tag = (hit.head ? 'HEADSHOT' : 'TARGET DOWN')
      + (S.targetsTotal > 1 ? `  ${S.targetsDown}/${S.targetsTotal}` : '')
      + `  +${pts}`
      + (mult > 1 ? `  x${mult.toFixed(2)}` : '');
    addPopup(sc.x, sc.y - 14, tag, 'good', 1.6);
    S.mark = 1; S.markKind = 'good';
    sfxGood(hit.head);
    if (S.targetsDown >= S.targetsTotal) {
      S.cleared++;
      S.transition = 1.6;
      S.transitionAction = 'next';
      S.banner = {
        text: `STAGE ${S.contractIdx + 1} CLEAR`,
        sub: `${S.score} pts \u00b7 ${Math.max(0, Math.ceil(S.timeLeft))}s left`,
        t: 0, life: 1.6, kind: 'good',
      };
      setPhase('resolved');
    }
    updateHud();
    return;
  }

  ch.down = true;
  S.streak = 0;
  const why = ch.role === 'hostage' ? 'hostage' : ch.role === 'guard' ? 'guard' : 'civilian';
  const label = why === 'hostage' ? 'HOSTAGE HIT' : why === 'guard' ? 'GUARD HIT' : 'CIVILIAN DOWN';
  spawnImpactFx(hit.point, 'bad');
  addPopup(sc.x, sc.y - 14, label, 'bad', 1.6);
  S.mark = 1; S.markKind = 'bad';
  failContract(why, true);
}

// ---------- input ----------
function setZoom(z) {
  const nz = clamp(z, ZOOM_MIN, ZOOM_MAX);
  if (Math.abs(nz - S.zoom) < 0.001) return;
  S.zoom = nz;
  sfxTick();
}

function toggleMute() {
  S.muted = !S.muted;
  if (music) music.muted = S.muted;
  if (shotSnd) shotSnd.muted = S.muted;
  if (master) master.gain.value = S.muted ? 0 : 0.45;
  if (S.muted) stopMusic();
  else if (S.phase === 'playing' || S.phase === 'resolved') startMusic();
  if (ui.muteBtn) {
    ui.muteBtn.textContent = S.muted ? 'sound off' : 'sound on';
    ui.muteBtn.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
  }
}

function bindEvents() {
  const point = (e) => {
    const r = stageEl.getBoundingClientRect();
    S.pointer.x = clamp(e.clientX - r.left, 2, r.width - 2);
    S.pointer.y = clamp(e.clientY - r.top, 2, r.height - 2);
  };
  stageEl.addEventListener('pointermove', (e) => {
    if (S.phase === 'playing') point(e);
  });
  stageEl.addEventListener('pointerdown', (e) => {
    if (canvasEl && canvasEl.focus) canvasEl.focus({ preventScroll: true });
    if (S.phase !== 'playing' && S.phase !== 'resolved') return;
    point(e);
    if (e.pointerType === 'touch') return;
    if (e.button === 0) fire();
  });
  stageEl.addEventListener('contextmenu', (e) => e.preventDefault());
  stageEl.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (S.phase === 'paused' || S.phase === 'loading') return;
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    setZoom(S.zoom * Math.exp(-dy * 0.0011));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    const k = e.key;
    if (S.phase === 'route') {
      if (k === 'Enter' || k === '1') { chooseRoute('a'); e.preventDefault(); }
      else if (k === '2' || k === 'b' || k === 'B') { chooseRoute('b'); e.preventDefault(); }
      return;
    }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      S.keys[k] = true;
      if (S.phase === 'playing') e.preventDefault();
      return;
    }
    if (k === 'Enter' || k === 'f' || k === 'F') {
      if (S.phase === 'playing') { fire(); e.preventDefault(); }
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
    if (S.keys[e.key] !== undefined) S.keys[e.key] = false;
  });
  window.addEventListener('blur', () => { S.keys = Object.create(null); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && S.phase === 'playing') togglePause();
  });
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stageEl);

  ui.startBtn.addEventListener('click', () => { if (S.ready) beginRun(S.seedStr, 0); });
  ui.againBtn.addEventListener('click', () => {
    if (!S.ready) return;
    const old = S.seedStr;
    let ns = randomSeed();
    while (ns === old) ns = randomSeed();
    S.seedStr = ns;
    for (const el of ui.seedShows) el.textContent = ns;
    beginRun(ns, 0);
  });
  ui.resumeBtn.addEventListener('click', () => togglePause());
  if (ui.routeABtn) ui.routeABtn.addEventListener('click', () => chooseRoute('a'));
  if (ui.routeBBtn) ui.routeBBtn.addEventListener('click', () => chooseRoute('b'));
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
  ui.fireBtn.addEventListener('click', () => { if (canvasEl && canvasEl.focus) canvasEl.focus({ preventScroll: true }); ensureAudio(); fire(); });
  if (ui.zoomInBtn) ui.zoomInBtn.addEventListener('click', () => { ensureAudio(); setZoom(S.zoom * 1.15); });
  if (ui.zoomOutBtn) ui.zoomOutBtn.addEventListener('click', () => { ensureAudio(); setZoom(S.zoom / 1.15); });
  ui.muteBtn.addEventListener('click', () => { ensureAudio(); toggleMute(); });
}

// ---------- HUD ----------
function renderTargets() {
  if (!ui.targetList || !S.contract) return;
  let html = '';
  for (const grp of S.contract.targetGroups) {
    let remaining = 0;
    for (const ch of S.chars) {
      if (ch.isTarget && ch.cast.id === grp.cast.id && !ch.down) remaining++;
    }
    const done = remaining === 0;
    const count = grp.total > 1 ? `<span class="tcount">${grp.total}\u00d7</span>` : '';
    const bossTag = grp.boss ? '<span class="ttag">armoured \u00b7 headshot</span>' : '';
    const left = grp.total > 1 && !done ? `<span class="tleft">${remaining} left</span>` : '';
    html += `<li class="target-chip${done ? ' done' : ''}">${count}`
      + `<i class="swatch" style="background:${grp.cast.hairHex}"></i>`
      + `<i class="swatch" style="background:${grp.cast.jacketHex}"></i>`
      + `<span class="ttext">${grp.cast.hair} hair, ${grp.cast.jacket} jacket</span>${bossTag}${left}</li>`;
  }
  ui.targetList.innerHTML = html;
}

function updateHud() {
  if (!ui.score) return;
  const c = S.contract;
  ui.contractNum.textContent = c
    ? `stage ${S.contractIdx + 1} / ${STAGE_COUNT} \u00b7 ${c.rangeMin}-${c.rangeMax} m`
    : `stage 1 / ${STAGE_COUNT}`;
  if (ui.scenarioLine) ui.scenarioLine.textContent = c ? c.title : '';
  renderTargets();
  if (ui.scenarioNote) {
    ui.scenarioNote.hidden = !(c && c.note);
    if (c && c.note) ui.scenarioNote.textContent = c.note;
  }
  ui.score.textContent = String(S.score);
  if (ui.combo) ui.combo.textContent = S.streak > 1 ? `x${comboMult().toFixed(2)}` : '';
  let ammoHtml = '';
  const total = S.ammoTotal || 3;
  for (let i = 0; i < total; i++) ammoHtml += `<i class="mk round${i < S.ammo ? '' : ' spent'}"></i>`;
  ui.ammo.innerHTML = ammoHtml;
  let strikeHtml = '';
  for (let i = 0; i < MAX_STRIKES; i++) strikeHtml += `<i class="mk strike${i < S.strikes ? ' spent' : ''}"></i>`;
  ui.strikes.innerHTML = strikeHtml;
  updateTimeBar();
}

function updateTimeBar() {
  if (!ui.timebar) return;
  const total = S.contract ? S.contract.time : 24;
  const pct = clamp((S.timeLeft / total) * 100, 0, 100);
  ui.timebar.style.width = pct.toFixed(1) + '%';
  ui.timebar.classList.toggle('low', S.timeLeft < 6 && S.phase === 'playing');
}

// ---------- resize ----------
function resize() {
  if (!stageEl || !rendererW) return;
  const r = stageEl.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  S.cssW = Math.max(1, r.width);
  S.cssH = Math.max(1, r.height);
  S.dpr = dpr;
  S.lensR = clamp(Math.min(S.cssW, S.cssH) * 0.36, 62, 240);

  canvasEl.width = Math.round(S.cssW * dpr);
  canvasEl.height = Math.round(S.cssH * dpr);

  rendererW.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  rendererW.setSize(S.cssW, S.cssH, false);
  wideCam.aspect = S.cssW / S.cssH;
  wideCam.updateProjectionMatrix();
  wideCam.updateMatrixWorld(true);

  const size = Math.round(S.lensR * 2);
  rendererL.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  rendererL.setSize(size, size, false);
  lensEl.style.width = size + 'px';
  lensEl.style.height = size + 'px';
  scopeCam.aspect = 1;
  scopeCam.updateProjectionMatrix();
}

// ---------- update ----------
function update(dt) {
  S.clock += dt;

  if (S.phase === 'intro' || S.phase === 'over' || S.phase === 'route') {
    const t = S.clock;
    S.pointer.x = S.cssW * 0.5 + Math.sin(t * 0.13) * S.cssW * 0.15;
    S.pointer.y = S.cssH * 0.58 + Math.cos(t * 0.1) * S.cssH * 0.055;
  } else if (S.phase === 'playing') {
    const nudge = S.cssW * 0.3 * dt;
    if (S.keys.ArrowLeft) S.pointer.x -= nudge;
    if (S.keys.ArrowRight) S.pointer.x += nudge;
    if (S.keys.ArrowUp) S.pointer.y -= nudge;
    if (S.keys.ArrowDown) S.pointer.y += nudge;
    S.pointer.x = clamp(S.pointer.x, 2, S.cssW - 2);
    S.pointer.y = clamp(S.pointer.y, 2, S.cssH - 2);
  }

  // dead-steady aim: exactly under the pointer
  S.dir.copy(aimDir()).normalize();
  S.right.crossVectors(S.dir, UP_V).normalize();
  syncScopeCamera();
  S.rangeNow = computeRange();

  S.flash = Math.max(0, S.flash - dt * 7);
  S.mark = Math.max(0, S.mark - dt * 3.4);
  if (S.banner) S.banner.t += dt;

  if (worldRef && !REDUCED) {
    for (const m of worldRef.decor) {
      m.rotation.y += dt * 0.28;
      m.rotation.x += dt * 0.11;
    }
  }

  // walkers: advance each group once, then place every member
  for (const g of Object.values(S.walkGroups)) {
    g.pos += g.speed * g.dir * dt;
    if (g.pos < g.min) { g.pos = g.min; g.dir = 1; }
    if (g.pos > g.max) { g.pos = g.max; g.dir = -1; }
  }

  for (const p of S.chars) {
    if (p.rig) p.rig.mixer.update(dt);
    if (p.down) {
      if (p.rig && p.rig.animName !== 'Death') setAnim(p.rig, 'Death');
      continue;
    }
    if (p.walk) {
      const g = S.walkGroups[p.walk];
      if (!g) continue;
      if (g.axis === 'x') {
        p.x = g.pos + (p.off || 0);
        p.z = g.fixedZ;
        p.faceY = g.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        p.z = g.pos + (p.off || 0);
        p.x = g.fixedX;
        p.faceY = g.dir > 0 ? 0 : Math.PI;
      }
      if (p.rig) {
        setAnim(p.rig, 'Walk', { speed: g.speed });
        const wa = p.rig.actions.Walk;
        if (wa) wa.timeScale = clamp(g.speed / 0.95, 0.55, 1.7);
      }
    } else if (p.rig) {
      if (p.pose === 'sit') setAnim(p.rig, 'SitDown', { freeze: true });
      else setAnim(p.rig, 'Idle');
    }
    if (p.rig) {
      p.rig.root.position.set(p.x, p.y || 0, p.z);
      p.rig.root.rotation.y = p.faceY;
    }
  }

  // effects fade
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

  if (S.shot) {
    S.shot.t += dt;
    if (!S.shot.resolved && S.shot.t >= S.shot.travel) {
      S.shot.resolved = true;
      resolveShot();
    }
    if (S.shot.t > S.shot.travel + 0.45) S.shot = null;
  }

  if (S.phase === 'playing') {
    S.timeLeft -= dt;
    updateTimeBar();
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      failContract('time expired');
    }
  } else if (S.phase === 'resolved') {
    S.transition -= dt;
    if (S.transition <= 0) advanceAfterResolve();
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

function drawFx() {
  if (!fx) return;
  const w = S.cssW, h = S.cssH;
  const g = fx;
  g.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const lx = S.pointer.x, ly = S.pointer.y;
  const R = S.lensR;

  g.save();
  g.beginPath();
  g.rect(0, 0, w, h);
  g.arc(lx, ly, R, 0, TAU, true);
  g.fillStyle = 'rgba(3,5,11,0.72)';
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

  if (S.shot && S.shot.endScreen) {
    const p = clamp(S.shot.t / S.shot.travel, 0, 1);
    const x0 = w * 0.87, y0 = h * 1.03;
    const x1 = S.shot.endScreen.x, y1 = S.shot.endScreen.y;
    const cx = x0 + (x1 - x0) * p;
    const cy = y0 + (y1 - y0) * p;
    g.save();
    g.globalCompositeOperation = 'lighter';
    const grad = g.createLinearGradient(x0, y0, cx, cy);
    grad.addColorStop(0, 'rgba(255,220,150,0)');
    grad.addColorStop(0.7, 'rgba(255,220,150,0.35)');
    grad.addColorStop(1, 'rgba(255,240,200,0.9)');
    g.strokeStyle = grad;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(cx, cy);
    g.stroke();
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

  if (S.flash > 0) {
    g.fillStyle = `rgba(255,220,170,${S.flash * 0.15})`;
    g.fillRect(0, 0, w, h);
  }

  const arrow = S.wind >= 0 ? '\u2192' : '\u2190';
  const lines = [
    `RNG ${S.rangeNow ? Math.round(S.rangeNow) + ' m' : '---'}`,
    `WIND ${Math.abs(S.wind).toFixed(1)} m/s ${arrow}`,
    `ZOOM ${S.zoom.toFixed(1)}x`,
  ];
  g.save();
  g.font = '600 12px ui-monospace, "Courier New", monospace';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0,0,0,0.92)';
  g.shadowBlur = 5;
  let ty = h - 14 - (lines.length - 1) * 16;
  for (const line of lines) {
    g.fillStyle = 'rgba(236,229,205,0.86)';
    g.fillText(line, 16, ty);
    ty += 16;
  }
  g.restore();
}

// ---------- render loop ----------
function render() {
  if (rendererW) rendererW.render(scene, wideCam);
  if (rendererL) rendererL.render(scene, scopeCam);
  if (lensEl) {
    const R = S.lensR;
    lensEl.style.transform = `translate3d(${(S.pointer.x - R).toFixed(1)}px, ${(S.pointer.y - R).toFixed(1)}px, 0)`;
  }
  drawFx();
}

function frame(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  if (S.phase !== 'paused' && S.phase !== 'loading') update(dt);
  render();
  requestAnimationFrame(frame);
}

// ---------- boot ----------
function init() {
  stageEl = document.getElementById('stage');
  canvasEl = document.getElementById('game');
  lensEl = document.getElementById('lens');
  fx = canvasEl.getContext('2d');
  ui = {
    contractNum: document.getElementById('contract-num'),
    scenarioLine: document.getElementById('scenario-line'),
    targetList: document.getElementById('target-list'),
    scenarioNote: document.getElementById('scenario-note'),
    score: document.getElementById('score'),
    combo: document.getElementById('combo'),
    ammo: document.getElementById('ammo'),
    strikes: document.getElementById('strikes'),
    timebar: document.getElementById('timebar'),
    overlay: document.getElementById('overlay'),
    startScreen: document.getElementById('start-screen'),
    overScreen: document.getElementById('over-screen'),
    pauseScreen: document.getElementById('pause-screen'),
    routeScreen: document.getElementById('route-screen'),
    startBtn: document.getElementById('start-btn'),
    againBtn: document.getElementById('again-btn'),
    copyBtn: document.getElementById('copy-btn'),
    resumeBtn: document.getElementById('resume-btn'),
    routeABtn: document.getElementById('route-a-btn'),
    routeBBtn: document.getElementById('route-b-btn'),
    routeEyebrow: document.getElementById('route-eyebrow'),
    routeTitle: document.getElementById('route-title'),
    routeLine: document.getElementById('route-line'),
    fireBtn: document.getElementById('fire-btn'),
    zoomInBtn: document.getElementById('zoom-in-btn'),
    zoomOutBtn: document.getElementById('zoom-out-btn'),
    muteBtn: document.getElementById('mute-btn'),
    bestLine: document.getElementById('best-line'),
    overEyebrow: document.getElementById('over-eyebrow'),
    overTitle: document.getElementById('over-title'),
    report: document.getElementById('report'),
    overLine: document.getElementById('over-line'),
    seedShows: document.querySelectorAll('.seed-show'),
  };

  music = new Audio('assets/audio/city.ogg');
  music.loop = true;
  music.preload = 'auto';
  music.volume = 0.34;
  shotSnd = new Audio('assets/audio/shot.ogg');
  shotSnd.preload = 'auto';
  shotSnd.volume = 0.85;

  let seedStr = '';
  let autoPlay = false;
  let startAt = 0;
  try {
    const params = new URLSearchParams(location.search);
    seedStr = (params.get('seed') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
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
    const worldCanvas = document.getElementById('world');
    rendererW = new THREE.WebGLRenderer({ canvas: worldCanvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    rendererW.toneMapping = THREE.ACESFilmicToneMapping;
    rendererW.toneMappingExposure = 1.1;
    rendererW.outputColorSpace = THREE.SRGBColorSpace;
    rendererW.shadowMap.enabled = true;
    rendererW.shadowMap.type = THREE.PCFSoftShadowMap;

    rendererL = new THREE.WebGLRenderer({ canvas: lensEl, antialias: true, alpha: false, powerPreference: 'high-performance' });
    rendererL.toneMapping = THREE.ACESFilmicToneMapping;
    rendererL.toneMappingExposure = 1.1;
    rendererL.outputColorSpace = THREE.SRGBColorSpace;
    rendererL.shadowMap.enabled = true;
    rendererL.shadowMap.type = THREE.PCFSoftShadowMap;
  } catch (err) {
    console.error('WebGL unavailable', err);
    ui.startBtn.disabled = true;
    ui.startBtn.textContent = 'WebGL unavailable';
    return;
  }

  scene = new THREE.Scene();
  wideCam = new THREE.PerspectiveCamera(FOV_WIDE, 16 / 9, 0.5, 440);
  wideCam.position.copy(CAM_V);
  wideCam.lookAt(LOOK_V);
  wideCam.updateMatrixWorld(true);
  scopeCam = new THREE.PerspectiveCamera(15, 1, 0.5, 440);
  scopeCam.position.copy(CAM_V);
  scopeCam.lookAt(LOOK_V);
  scopeCam.updateMatrixWorld(true);

  worldRef = buildWorld(scene);
  bindEvents();
  resize();

  const first = makeStageContract(S.seed, 0, 'a');
  S.contract = first;
  // HUD preview while the cast downloads
  ui.contractNum.textContent = `stage 1 / ${STAGE_COUNT} \u00b7 ${first.rangeMin}-${first.rangeMax} m`;
  ui.scenarioLine.textContent = first.title;
  ui.startBtn.disabled = true;
  ui.startBtn.textContent = 'loading the cast...';
  updateOverlay();

  loadModels().then(() => {
    S.ready = true;
    loadContract(first);
    setPhase('intro');
    updateHud();
    ui.startBtn.disabled = false;
    ui.startBtn.textContent = 'begin the watch';
    requestAnimationFrame(frame);
    if (autoPlay) beginRun(S.seedStr, startAt);
  }).catch((err) => {
    console.error('character models failed to load', err);
    S.ready = false;
    ui.startBtn.disabled = true;
    ui.startBtn.textContent = 'could not load the cast';
    setPhase('intro');
    requestAnimationFrame(frame);
  });
}

if (typeof window !== 'undefined' && typeof document !== 'undefined' && !globalThis.__SV_TEST__) {
  init();
}
