import {NEW_LOCATIONS,NEW_GROUP_LABELS,NEW_STAGES} from './expansion-layouts.js?v=sv107';
import { describeAppearance } from './appearance.js?v=sv107';
/* silent vesper - a 3D vaporwave arcade sniper in three.js (r170, MIT).
   Structured after Konami's Silent Scope: five story stages across five city
   districts (avenue, hotel rooftop, tower atrium, dry docks, bridge); each stage
   is three waves of armed gunmen, a sub-boss and a boss, and the nest shifts to a
   new vantage after every wave (fifteen vantages). Unlimited shots from a
   ten-round vanilla / five-round sniper magazine with auto-reload; lives (strikes), long wave clocks,
   enemies with their own aim clocks and DANGER indicators before they fire back,
   stage-final boss battles with hit-cancelled aim and cover shifts, and an encounter choice between stages.
   The docks and bridge skylines are seeded procedural city blocks adapted from
   Midnight Metropolis (MIT, github.com/omarjazaa/Midnight-metropolis).
   Characters are the Quaternius Ultimate Animated Character Pack (CC0), six
   web GLB models recoloured per person and animated by Three.js mixers. */
import * as THREE from 'three';

// ---------- constants ----------
export const WAVES_PER_STAGE = 4;
export const MAX_HP = 5;
export const MAX_STRIKES = MAX_HP;
export const MAG_SIZE = 10;
export const SNIPER_MAG_SIZE = 5;
export const VCOP_MAG_SIZE = MAG_SIZE;
export function magSizeForMode(mode) { return mode === 'sniper' ? SNIPER_MAG_SIZE : VCOP_MAG_SIZE; }
// Enemy trigger discipline and gunshot class follow the weapon they carry.
export function enemyWeaponKind(spec) {
  const cat = spec && spec.category;
  if (cat === 'shotgun') return 'shotgun';
  if (cat === 'pistol') return 'pistol';
  if (cat === 'sniper') return 'sniper';
  if (spec && (spec.id === 'rifle_tactical' || spec.id === 'rocket_arcade')) return 'heavy';
  return 'assault';
}
export function enemyFireMode(spec) {
  const cat = spec && spec.category;
  if (cat === 'shotgun') return 'pump';
  if (cat === 'pistol') return 'semi';
  if (cat === 'sniper') return 'sniper';
  return 'burst';
}
// Stage-final bosses: sniper 10 HP, Virtua Cop 30 HP; every hit resets their aim
// and forces a cover change, headshots deal 2 damage, and they aim continuously.
export const BOSS_HP = { sniper: 10, vcop: 30 };
export const BOSS_HEADSHOT_DAMAGE = 2;
// Bosses go from popping out of cover to firing within two seconds.
export const BOSS_SHOOT_TIME = 2.0;
// Sniper bosses always give a full 2s post-peek aim tell, regardless of hits.
export const BOSS_POST_PEEK_AIM = 2.0;
// Virtua Cop bosses give a longer 2.5s post-peek aim tell.
export const BOSS_VCOP_POST_PEEK_AIM = 2.5;
// Each boss cover switch shaves 0.5s off its next aim fuse.
export const BOSS_COVER_AIM_LOSS = 0.5;
export const BOSS_MIN_SHOOT_TIME = 0.5;
export const BOSS_RUN_SPEED = 5.6;
// Sniper shots build a rising chance to provoke one exposed target into aiming.
export const SNIPER_REACTION_BASE = 0.35;
export const SNIPER_REACTION_STEP = 0.15;
export const SNIPER_REACTION_CAP = 0.9;
// Virtua Cop raiders break for cover after a hit or nearby drop this often.
export const VCOP_HIT_COVER_CHANCE = 0.25;
// Opening VCOP crew per section; the rest are held off-stage as backup.
export const VCOP_INITIAL_CREW = 2;
export const RELOAD_TIME = 0.95;
export const ZOOM_MIN = 1.8, ZOOM_MAX = 7.0, ZOOM_DEFAULT = 3.0;
export const WORLD_SCALE = 1;      // authored in real metres; vantages sit 80-160m out
export const CHAR_SCALE = 1;      // characters stay human-scale in the real-metre world
export const SHOT_SPEED = 600;   // metres per second — fast but visible for penetration effect
export const GRAVITY = 0;        // flat arcade trajectory: no bullet drop
export const WIND_F = 0;       // no wind drift: bullets fly dead straight
export const CONTRACT_NAMES = ['the Courier', 'the Fixer', 'the Accountant', 'the Lookout', 'the Boatswain', 'the Page', 'the Bagger', 'the Driver', 'the Clerk', 'the Night Porter'];
export const AIM_TIME_MULT = 1.5; // every enemy aiming timer and DANGER warning is stretched by 50%
export const AIM_FIRST = { enemy: 15, subboss: 18, boss: 21, sniper: 18 }; // base seconds before a target's first shot (scaled by AIM_TIME_MULT)
export const AIM_AGAIN = 8.25 * AIM_TIME_MULT;   // re-aim after a target fires (+50%)
export const DANGER_LEAD = 4.0 * AIM_TIME_MULT;  // seconds of the full aim fuse before a shot (+50%)
export const DANGER_MARKER_LEAD = 1.0;           // red danger cue shows only this long before the shot
export const TIME_SCALE = 4;    // wave clocks run 4x the original budget
export const FOV_WIDE = 30;
// Sniper vantages aim a little lower so targets sit above the bottom of the
// frame, comfortably inside the thumb/scope area on phones.
export const SNIPER_LOOK_DROP = 5;
// Virtua Cop sections render without the scope: a normal 50-degree arcade view
// with a crosshair over the full canvas.
export const VCOP_FOV = 50;
// Virtua Cop aim fuses and re-aim run 50% longer than the base arcade tuning.
export const VCOP_AIM_MULT = 1.5;
// Virtua Cop raiders pop up, then fire after a flat 4-second fuse.
export const VCOP_SHOOT_TIME = 4.0;
// Sniper sections: the contract target leaves 20 seconds after the
// "CONTRACT KILL" round callout appears.
export const CONTRACT_LEAVE_TIME = 20;
// ---------- scope recoil ----------
// Every shot kicks the scope off the pointer. Quick follow-up shots land before
// the spring settles, so the offset accumulates and the shooter has to steer
// the reticle back on target (or let the glass settle).
export const RECOIL = {
  kickY: 13, kickX: 4.5,       // immediate displacement (css px) per shot
  velY: 165, velX: 70,         // spring impulse (css px/s)
  heatStep: 0.55, heatMax: 2.4,
  heatDecay: 1.15,             // heat lost per second
  springK: 165, damp: 19,
};
export function recoilKick(state, zoom, heat, strength=1) {
  const h = clamp(heat || 0, 0, RECOIL.heatMax);
  const mult = (1 + h * 0.65)*strength;
  const zf = 0.75 + (zoom || 3) * 0.12;
  state.y -= RECOIL.kickY * mult * zf;
  state.x += (Math.random() - 0.5) * 2 * RECOIL.kickX * mult * zf;
  state.vy -= RECOIL.velY * mult * zf;
  state.vx += (Math.random() - 0.5) * 2 * RECOIL.velX * mult * zf;
}
export function stepRecoil(state, dt) {
  const k = RECOIL.springK, c = RECOIL.damp;
  state.vx += (-k * state.x - c * state.vx) * dt;
  state.vy += (-k * state.y - c * state.vy) * dt;
  state.x += state.vx * dt;
  state.y += state.vy * dt;
}
// ---------- rail shooter mission ----------
export const RUN_STAGES = 10;       // stages drawn per run from the pool below
export const RAIL_TRANSIT_TIME = 3.0;
export const RAIL_INTRO_TIME = 2.6;   // rail-in glide at the start of every stage
export const RAIL_WAVE_DRIFT = 4.0;    // metres of visible on-rails push-in during an area
export const RAIL_BANK = 0.055;        // camera roll (rad) at the peak of a rail move
export const STAGE_TIME_BONUS = 12;    // points per second left when a stage clears
export const TAU = Math.PI * 2;
export const CAM_V = new THREE.Vector3(0, 15.5, 27);
export const LOOK_V = new THREE.Vector3(0, 1.2, -9);
export const UP_V = new THREE.Vector3(0, 1, 0);

// ---------- cast ----------
export const CAST = [
  { id: 'a', hair: 'sandy',  hairHex: '#c9985c', jacket: 'purple',   jacketHex: '#7454d6', pants: '#2a2440', skin: '#e3b58e', model: 'Worker_Male.glb',   height: 1.80, garment: 'shirt' },
  { id: 'b', hair: 'blonde', hairHex: '#ecd28a', jacket: 'blue',     jacketHex: '#2e6ad8', pants: '#1c2644', skin: '#f0c9a5', model: 'Worker_Female.glb', height: 1.70, garment: 'shirt' },
  { id: 'c', hair: 'brown',  hairHex: '#5a3a24', jacket: 'charcoal', jacketHex: '#3a3844', pants: '#191923', skin: '#b98b66', model: 'OldClassy_Male.glb',     height: 1.82, garment: 'suit', shirtHex: '#e8e2d2', tieHex: '#241c2a' },
  { id: 'd', hair: 'blonde', hairHex: '#ecd28a', jacket: 'brown',    jacketHex: '#8a5a30', pants: '#3a2a1e', skin: '#d8a27a', model: 'OldClassy_Female.glb', height: 1.70, garment: 'shirt' },
  { id: 'e', hair: 'brown',  hairHex: '#5a3a24', jacket: 'rust',     jacketHex: '#c25a28', pants: '#2b2420', skin: '#a87552', model: 'Doctor_Male_Young.glb',  height: 1.78, garment: 'shirt' },
  { id: 'f', hair: 'pink',   hairHex: '#ff5fa2', jacket: 'yellow',   jacketHex: '#e8c23a', pants: '#332a48', skin: '#f0c6a0', model: 'Worker_Female.glb', height: 1.67, garment: 'shirt' },
  { id: 'g', hair: 'black',  hairHex: '#1c1620', jacket: 'lime',     jacketHex: '#9ad65a', pants: '#1d1f2b', skin: '#7a4f36', model: 'Casual_Bald.glb',  height: 1.83, garment: 'shirt' },
  { id: 'h', hair: 'green',  hairHex: '#4fe08a', jacket: 'amber',    jacketHex: '#e89a3c', pants: '#22303a', skin: '#d8a27a', model: 'Doctor_Male_Young.glb',  height: 1.74, garment: 'shirt' },
  { id: 'i', hair: 'auburn', hairHex: '#7a3826', jacket: 'ivory',   jacketHex: '#d9d2c3', pants: '#242434', skin: '#e6bd97', model: 'Suit_Female.glb',     height: 1.72, garment: 'suit', shirtHex: '#d8d0c0', tieHex: '#3a1830' },
  { id: 'j', hair: 'teal',   hairHex: '#3b9a96', jacket: 'navy',    jacketHex: '#294c7a', pants: '#1b2235', skin: '#f0c9a5', model: 'Doctor_Female_Young.glb', height: 1.71, garment: 'shirt' },
  { id: 'k', hair: 'white',  hairHex: '#e6e2dc', jacket: 'rust',    jacketHex: '#a34a2e', pants: '#2a2026', skin: '#b98b66', model: 'Worker_Male.glb',     height: 1.82, garment: 'shirt' },
  { id: 'l', hair: 'brunette', hairHex: '#4d291d', jacket: 'rose', jacketHex: '#b94b75', skin: '#e9bd9b', model: 'Worker_Female.glb', height: 1.72 },
  { id: 'm', hair: 'black', hairHex: '#25202a', jacket: 'mint', jacketHex: '#63b9a6', skin: '#c99a79', model: 'Worker_Female.glb', height: 1.68 },
  { id: 'n', hair: 'auburn', hairHex: '#9a4732', jacket: 'cream', jacketHex: '#e4d8b8', skin: '#a87552', model: 'Worker_Female.glb', height: 1.69 },
  { id: 'o', hair: 'blonde', hairHex: '#e6c67b', jacket: 'red', jacketHex: '#b33148', skin: '#edc7a5', model: 'Worker_Female.glb', height: 1.73 },
  { id: 'p', hair: 'brown', hairHex: '#5a3a24', jacket: 'blue', jacketHex: '#4879b9', skin: '#d5a580', model: 'Worker_Male.glb', height: 1.83 },
  { id: 'q', hair: 'black', hairHex: '#25202a', jacket: 'cream', jacketHex: '#d7cbaa', skin: '#ad7955', model: 'Worker_Male.glb', height: 1.80 },
  { id: 'r', hair: 'black', hairHex: '#25202a', jacket: 'red', jacketHex: '#b54850', skin: '#825c47', model: 'Worker_Male.glb', height: 1.85 },
  { id: 's', hair: 'sandy', hairHex: '#c9985c', jacket: 'navy', jacketHex: '#35436a', skin: '#e3b58e', model: 'Worker_Male.glb', height: 1.78 },
];

export const ENEMY_CASTS = [
  { id: 'e1', hair: 'black',  hairHex: '#18141c', jacket: 'crimson',  jacketHex: '#a0283a', pants: '#15131c', skin: '#b98b66', model: 'Casual_Bald.glb', height: 1.82, garment: 'shirt' },
  { id: 'e2', hair: 'brown',  hairHex: '#3e2a1e', jacket: 'charcoal', jacketHex: '#2f2d3b', pants: '#1a1620', skin: '#a87552', model: 'Doctor_Male_Young.glb', height: 1.79, garment: 'shirt' },
  { id: 'e3', hair: 'black',  hairHex: '#16141a', jacket: 'navy',     jacketHex: '#2b3f7c', pants: '#161a26', skin: '#d8a27a', model: 'Worker_Male.glb',   height: 1.84, garment: 'shirt' },
  { id: 'e4', hair: 'blonde', hairHex: '#e2c57a', jacket: 'burgundy', jacketHex: '#7a2238', pants: '#20141c', skin: '#e6bd97', model: 'Casual_Bald.glb', height: 1.78, garment: 'shirt' },
  { id: 'e5', hair: 'grey',   hairHex: '#b9bcc6', jacket: 'black',    jacketHex: '#22202a', pants: '#141218', skin: '#c99770', model: 'Doctor_Male_Young.glb', height: 1.86, garment: 'shirt' },
  { id: 'e6', hair: 'brown',  hairHex: '#4a3222', jacket: 'olive',    jacketHex: '#55622f', pants: '#1c2018', skin: '#8a5a3c', model: 'Worker_Male.glb',   height: 1.80, garment: 'shirt' },
  { id: 'e7', hair: 'black',  hairHex: '#17151a', jacket: 'steel',    jacketHex: '#3f4b5e', pants: '#161c28', skin: '#c99770', model: 'Worker_Male.glb',    height: 1.84, garment: 'shirt' },
  { id: 'e8', hair: 'blonde', hairHex: '#e2c57a', jacket: 'violet',   jacketHex: '#5a3d96', pants: '#171623', skin: '#e6bd97', model: 'Suit_Female.glb',    height: 1.76, garment: 'suit', shirtHex: '#d7d2c8', tieHex: '#6b1226' },
  { id: 'e9', hair: 'brown',  hairHex: '#3e2a1e', jacket: 'forest',   jacketHex: '#2e5b42', pants: '#191d22', skin: '#b98b66', model: 'OldClassy_Female.glb', height: 1.74, garment: 'shirt' },
  { id: 'e10', hair: 'black', hairHex: '#24202a', skin: '#c99770', model: 'Worker_Female.glb', height: 1.73 },
  { id: 'e11', hair: 'auburn', hairHex: '#9a4931', skin: '#e6bd97', model: 'Worker_Female.glb', height: 1.78 },
  { id: 'e12', hair: 'brown', hairHex: '#563525', skin: '#a87552', model: 'Worker_Female.glb', height: 1.71 },
  { id: 'e13', hair: 'silver', hairHex: '#c9cbd3', skin: '#e3b58e', model: 'Worker_Female.glb', height: 1.75 },
  { id: 'e14', hair: 'blonde', hairHex: '#e2c57a', skin: '#d8a27a', model: 'Worker_Female.glb', height: 1.77 },

];

export const SUBBOSS_CAST = {
  id: 'sub', hair: 'black', hairHex: '#141018', jacket: 'black', jacketHex: '#2c2634',
  pants: '#16131c', skin: '#c99770', model: 'OldClassy_Male.glb', height: 1.88, garment: 'suit',
  shirtHex: '#8f8b9c', tieHex: '#7a1f2c',
};

export const SNIPER_CAST = {
  id: 'sniper', hair: 'black', hairHex: '#121018', jacket: 'storm', jacketHex: '#39465a',
  pants: '#141822', skin: '#c99770', model: 'OldClassy_Male.glb', height: 1.85, garment: 'suit',
  shirtHex: '#1a2030', tieHex: '#ff4f6a',
};

export const SUBBOSS_CAST_FEMALE = {
  ...SUBBOSS_CAST, id: 'sub-f', model: 'OldClassy_Female.glb', height: 1.76, hair: 'auburn', hairHex: '#803d2d',
};
export const SNIPER_CAST_FEMALE = {
  ...SNIPER_CAST, id: 'sniper-f', model: 'OldClassy_Female.glb', height: 1.74, hair: 'brown', hairHex: '#513222',
};

export const BOSS_CASTS = [
  { id: 'broker', name: 'the Broker', hair: 'silver', hairHex: '#d6d9de', jacket: 'crimson', jacketHex: '#b31e3a', pants: '#17141c', skin: '#d8a27a', model: 'OldClassy_Male.glb', height: 1.91, garment: 'suit', shirtHex: '#201c26', tieHex: '#e6c15a' , wardrobe: { body: 'm_veteran', outfit: 'suit', hair: 'short04', weapon: 'rifle_tactical' } },
  { id: 'warden', name: 'the Warden', hair: 'ash',    hairHex: '#8e93a0', jacket: 'violet',  jacketHex: '#6b45c9', pants: '#17141c', skin: '#c99770', model: 'OldClassy_Female.glb', height: 1.78, garment: 'suit', shirtHex: '#1c1a26', tieHex: '#c9c9d6' , wardrobe: { body: 'f_athletic', outfit: 'heavy', hair: 'bob02', weapon: 'rifle_tactical' } },
  { id: 'monica', name: 'Monica',     hair: 'black',  hairHex: '#141018', jacket: 'gold',    jacketHex: '#d9a52e', pants: '#17141c', skin: '#e6b58e', model: 'OldClassy_Female.glb', height: 1.86, garment: 'suit', shirtHex: '#231d2a', tieHex: '#3a0f18' , wardrobe: { body: 'f_professional', outfit: 'suit', hair: 'bob01', weapon: 'rifle_tactical' } },
  { id: 'mako',   name: 'Captain Mako', hair: 'red',  hairHex: '#c94a3a', jacket: 'cobalt',  jacketHex: '#2f4f9e', pants: '#17141c', skin: '#c99770', model: 'OldClassy_Male.glb', height: 1.92, garment: 'suit', shirtHex: '#1c1a26', tieHex: '#e6c15a' , wardrobe: { body: 'm_heavy', outfit: 'heavy', hair: 'short03', weapon: 'rifle_tactical' } },
  { id: 'baron',  name: 'the Baron',  hair: 'white',  hairHex: '#ece9e1', jacket: 'emerald', jacketHex: '#1f7a55', pants: '#17141c', skin: '#d8a27a', model: 'OldClassy_Male.glb', height: 1.94, garment: 'suit', shirtHex: '#1c1a26', tieHex: '#b31e3a' , wardrobe: { body: 'm_veteran', outfit: 'suit', hair: 'short02', weapon: 'rifle_tactical' } },
  { id: 'pilot',  name: 'the Pilot',  hair: 'brown',  hairHex: '#4a3222', jacket: 'cobalt', jacketHex: '#2c5fa8', pants: '#141822', skin: '#c99770', model: 'OldClassy_Female.glb', height: 1.78, garment: 'suit', shirtHex: '#1b2538', tieHex: '#ffb15c' , wardrobe: { body: 'f_urban', outfit: 'street', hair: 'ponytail01', weapon: 'rifle_tactical' } },
  { id: 'lotus',  name: 'Madame Lotus', hair: 'silver', hairHex: '#d0d2dc', jacket: 'crimson', jacketHex: '#9b2547', pants: '#17141c', skin: '#e6b58e', model: 'OldClassy_Female.glb', height: 1.88, garment: 'suit', shirtHex: '#211a2a', tieHex: '#ffd166' , wardrobe: { body: 'f_professional', outfit: 'blouse', hair: 'long01', weapon: 'rifle_tactical' } },
  { id: 'conductor', name: 'the Conductor', hair: 'ash', hairHex: '#8e93a0', jacket: 'violet', jacketHex: '#5a3fa8', pants: '#17141c', skin: '#c99770', model: 'OldClassy_Male.glb', height: 1.93, garment: 'suit', shirtHex: '#18162a', tieHex: '#4fe6ff' , wardrobe: { body: 'm_urban', outfit: 'street', hair: 'short03', weapon: 'rifle_tactical' } },
  { id: 'curator', name: 'the Curator', hair: 'silver', hairHex: '#cfd3dc', jacket: 'jade', jacketHex: '#2b7a6a', pants: '#17141c', skin: '#d8a27a', model: 'OldClassy_Male.glb', height: 1.90, garment: 'suit', shirtHex: '#1b2226', tieHex: '#ecb96d' , wardrobe: { body: 'm_heavy', outfit: 'buttonup', hair: 'short01', weapon: 'rifle_tactical' } },
  { id: 'matron', name: 'the Matron', hair: 'black', hairHex: '#19141c', jacket: 'burgundy', jacketHex: '#7c2138', pants: '#17141c', skin: '#e6b58e', model: 'OldClassy_Female.glb', height: 1.87, garment: 'suit', shirtHex: '#201a22', tieHex: '#e8c23a' , wardrobe: { body: 'f_professional', outfit: 'suit', hair: 'braid01', weapon: 'rifle_tactical' } },
  { id: 'magician', name: 'the Magician', hair: 'white', hairHex: '#e6e2d8', jacket: 'indigo', jacketHex: '#3b3a96', pants: '#17141c', skin: '#c99770', model: 'OldClassy_Male.glb', height: 1.92, garment: 'suit', shirtHex: '#1a1830', tieHex: '#ff5fa2' , wardrobe: { body: 'm_veteran', outfit: 'assassin', hair: 'short04', weapon: 'rifle_tactical' } },
  { id: 'inspector', name: 'the Inspector', hair: 'brown', hairHex: '#4a3222', jacket: 'slate', jacketHex: '#465066', pants: '#17141c', skin: '#d8a27a', model: 'OldClassy_Female.glb', height: 1.78, garment: 'suit', shirtHex: '#1d222c', tieHex: '#3fe8ff' , wardrobe: { body: 'f_athletic', outfit: 'suit', hair: 'bob02', weapon: 'rifle_tactical' } },
];

export const HOSTAGE_CAST = {
  id: 'hostage', hair: 'brown', hairHex: '#4a3222', jacket: 'grey', jacketHex: '#9a9aa6',
  pants: '#3c3c48', skin: '#e6bd97', model: 'OldClassy_Female.glb', height: 1.66, garment: 'shirt',
};
export const HOSTAGE_CASTS = [
  HOSTAGE_CAST,
  { id: 'hostage2', hair: 'red', hairHex: '#c95a3a', jacket: 'teal', jacketHex: '#3f8f9c', pants: '#2a3440', skin: '#e6b58e', model: 'Worker_Female.glb', height: 1.64, garment: 'shirt' },
  { id: 'hostage3', hair: 'brown', hairHex: '#4a3222', jacket: 'cream', jacketHex: '#e7dfca', pants: '#32323c', skin: '#d8a27a', model: 'Doctor_Female_Young.glb', height: 1.68, garment: 'shirt' },
];

export const SCENARIO_INFO = {
  contract: { label: 'hidden contract', short: 'Find and eliminate the hidden contract', bonus: 'x1.00' },
  rescue: { label: 'hostage rescue', short: 'Drop the captors without hitting the hostage', bonus: '+500 rescue' },
  bomb: { label: 'bomb disarm', short: 'Defuse the planted charge before its countdown ends', bonus: '+400 defuse' },
  boss: { label: 'boss takedown', short: 'Take down the armoured boss with a clean headshot', bonus: 'boss bounty' },
  assault: { label: 'open assault', short: 'Clear every armed target', bonus: 'x1.15' },
  duel: { label: 'sniper duel', short: 'Find the enemy sniper and take them down first', bonus: 'x1.20' },
  airstrike: { label: 'helicopter raid', short: 'Clear the rooftop gunmen from the helicopter', bonus: 'x1.20' },
};

export const WEATHER_INFO = {
  clear:   { label: 'clear night', rain: false, opacity: 0,    fogNear: 1.05, fogFar: 1.12, lightning: false },
  drizzle: { label: 'drizzle',     rain: true,  opacity: 0.12, fogNear: 0.92, fogFar: 0.96, lightning: false },
  rain:    { label: 'rain',        rain: true,  opacity: 0.19, fogNear: 0.84, fogFar: 0.9,  lightning: false },
  storm:   { label: 'storm',       rain: true,  opacity: 0.26, fogNear: 0.74, fogFar: 0.8,  lightning: true },
};

// ---------- location layouts ----------
export const AVENUE_SPOTS = [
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
  { id: 'balc-l1', group: 'balcony', place: 'elevated', x: -10.28, y: 4.6, z: -6.5, faceY: Math.PI / 2 },
  { id: 'balc-r1', group: 'balcony', place: 'elevated', x: 10.28, y: 4.6, z: -18.5, faceY: -Math.PI / 2 },
  { id: 'balc-l2', group: 'balcony', place: 'elevated', x: -10.28, y: 8.8, z: -33.2, faceY: Math.PI / 2 },
  { id: 'balc-r2', group: 'balcony', place: 'elevated', x: 10.28, y: 8.8, z: -44.75, faceY: -Math.PI / 2 },
  { id: 'win-l1', group: 'window', place: 'elevated', x: -9.9, y: 5.4, z: -15.5, faceY: Math.PI / 2 },
  { id: 'win-r1', group: 'window', place: 'elevated', x: 9.9, y: 5.4, z: -9.4, faceY: -Math.PI / 2 },
  { id: 'win-r2', group: 'window', place: 'elevated', x: 9.9, y: 10.6, z: -24.8, faceY: -Math.PI / 2 },
  { id: 'win-l2', group: 'window', place: 'elevated', x: -9.9, y: 10.6, z: -44.6, faceY: Math.PI / 2 },
  { id: 'bridge-1', group: 'bridge', place: 'elevated', x: -3.4, y: 9.43, z: -30.5, faceY: 0 },
  { id: 'bridge-2', group: 'bridge', place: 'elevated', x: 2.8, y: 9.43, z: -30.5, faceY: 0 },
];
const AVENUE_PAIRS = [
  { id: 'pair-corner', group: 'corner', x: -8.1, y: .06, z: 11.9, faceY: 0.12 },
  { id: 'pair-arcade', group: 'arcade', x: 8.7, y: .06, z: 0.4, faceY: -0.1 },
  { id: 'pair-hotel', group: 'hotel', x: -7.9, y: .06, z: -10.0, faceY: 0.1 },
  { id: 'pair-plaza', group: 'plaza', x: 8.7, y: .06, z: -36.4, faceY: -0.1 },
  { id: 'pair-market', group: 'market', x: -8.7, y: .06, z: -51.2, faceY: 0.1 },
];
const AVENUE_ROUTES = [
  { id: 'lane-cross', axis: 'z', x: -7.15, min: -10.5, max: -3.0 },
  { id: 'lane-front', axis: 'z', x: 8.8, min: -6.0, max: 11.0 },
  { id: 'lane-centre', axis: 'z', x: 6.95, min: -27.0, max: -14.0 },
  { id: 'lane-plaza', axis: 'z', x: -8.7, min: -43.5, max: -34.0 },
  { id: 'lane-market', axis: 'z', x: 8.7, min: -57.0, max: -46.0 },
];

const ROOFTOP_SPOTS = [
  { id: 'roof-pool-w', group: 'pool', place: 'floor', x: -6.7, y: 0, z: -3.2, faceY: 1.2 },
  { id: 'roof-pool-e', group: 'pool', place: 'floor', x: 4.4, y: 0, z: -3.4, faceY: -1.2 },
  { id: 'roof-pool-s', group: 'pool', place: 'floor', x: -1.2, y: 0, z: 0.5, faceY: 0.1 },
  { id: 'roof-pool-n', group: 'pool', place: 'floor', x: -1.0, y: 0, z: -7.0, faceY: 0.05 },
  { id: 'roof-bar-1', group: 'bar', place: 'floor', x: -9.4, y: 0, z: -3.8, faceY: 0.55 },
  { id: 'roof-bar-2', group: 'bar', place: 'floor', x: -11.05, y: 0, z: -2.6, faceY: 0.75 },
  { id: 'roof-cab-1', group: 'cabana', place: 'floor', x: 8.5, y: 0, z: -4.1, faceY: -0.55 },
  { id: 'roof-cab-2', group: 'cabana', place: 'floor', x: 8.6, y: 0, z: -0.3, faceY: -0.6 },
  { id: 'roof-cab-3', group: 'cabana', place: 'floor', x: 8.5, y: 0, z: 3.5, faceY: -0.45 },
  { id: 'roof-lounge-1', group: 'lounge', place: 'floor', x: -6.8, y: 0, z: 4.6, faceY: 0.35 },
  { id: 'roof-lounge-2', group: 'lounge', place: 'floor', x: -2.2, y: 0, z: 6.0, faceY: 0.15 },
  { id: 'roof-lounge-3', group: 'lounge', place: 'floor', x: 2.8, y: 0, z: 6.6, faceY: -0.15 },
  { id: 'roof-rear-1', group: 'rear', place: 'floor', x: 0.0, y: 0, z: -8.4, faceY: 0.1 },
  { id: 'roof-rear-2', group: 'rear', place: 'floor', x: 3.2, y: 0, z: -8.7, faceY: 0.0 },
  { id: 'roof-rear-3', group: 'rear', place: 'floor', x: 6.1, y: 0, z: -8.5, faceY: -0.2 },
  { id: 'roof-elev', group: 'elevator', place: 'floor', x: 11.4, y: 0, z: 6.4, faceY: -0.7 },
  { id: 'roof-vip-1', group: 'vip', place: 'elevated', x: -11.4, y: 1.5, z: -10.7, faceY: 0.5 },
  { id: 'roof-vip-2', group: 'vip', place: 'elevated', x: -9.0, y: 1.5, z: -10.6, faceY: 0.2 },
];
const ROOFTOP_PAIRS = [
  { id: 'roof-pair-pool', group: 'pool', x: -1.2, y: 0, z: 2.2, faceY: 0.08 },
  { id: 'roof-pair-bar', group: 'bar', x: -8.2, y: 0, z: 0.4, faceY: 0.3 },
  { id: 'roof-pair-lounge', group: 'lounge', x: -4.6, y: 0, z: 4.6, faceY: 0.15 },
];
const ROOFTOP_ROUTES = [
  { id: 'lane-front', axis: 'x', z: 7.4, min: -6.5, max: 7.0 },
  { id: 'lane-pool-east', axis: 'z', x: 5.6, min: -6.8, max: 4.0 },
  { id: 'lane-rear', axis: 'x', z: -8.0, min: -4.5, max: 8.0 },
  { id: 'lane-pool-south', axis: 'x', z: 1.3, min: -6.5, max: 4.2 },
];

const TOWER_SPOTS = [
  { id: 'tower-floor-l', group: 'floor', place: 'floor', x: -8.4, y: 0, z: 2.6, faceY: 0.45 },
  { id: 'tower-floor-c', group: 'floor', place: 'floor', x: -1.4, y: 0, z: 1.6, faceY: 0.1 },
  { id: 'tower-floor-r', group: 'floor', place: 'floor', x: 4.4, y: 0, z: 3.0, faceY: -0.25 },
  { id: 'tower-front-r', group: 'floor', place: 'floor', x: 8.0, y: 0, z: 5.0, faceY: -0.5 },
  { id: 'tower-desk-side', group: 'desk', place: 'floor', x: 1.9, y: 0, z: -5.2, faceY: -0.2 },
  { id: 'tower-desk-back', group: 'desk', place: 'floor', x: -1.4, y: 0, z: -7.6, faceY: 0.15 },
  { id: 'tower-elev', group: 'elevator', place: 'floor', x: -12.2, y: 0, z: 0.2, faceY: 0.6 },
  { id: 'tower-console', group: 'console', place: 'floor', x: 9.4, y: 0, z: 3.6, faceY: -0.5 },
  { id: 'tower-stair', group: 'stair', place: 'floor', x: 10.1, y: 2.0, z: -6.29, faceY: -0.45 },
  { id: 'tower-mezz-l', group: 'mezzanine', place: 'elevated', x: -7.6, y: 4.0, z: -11.4, faceY: 0.4 },
  { id: 'tower-mezz-c', group: 'mezzanine', place: 'elevated', x: 0.0, y: 4.0, z: -11.6, faceY: 0.05 },
  { id: 'tower-mezz-r', group: 'mezzanine', place: 'elevated', x: 6.8, y: 4.0, z: -11.4, faceY: -0.35 },
  { id: 'tower-gal-l', group: 'gallery', place: 'elevated', x: -6.2, y: 8.0, z: -12.4, faceY: 0.4 },
  { id: 'tower-gal-c', group: 'gallery', place: 'elevated', x: 0.25, y: 5.0, z: -12.5, faceY: 0.05 },
  { id: 'tower-gal-r', group: 'gallery', place: 'elevated', x: 6.0, y: 8.0, z: -12.4, faceY: -0.35 },
];
const TOWER_PAIRS = [
  { id: 'tower-pair-1', group: 'floor', x: 0.2, y: 0, z: -2.8, faceY: 0.05 },
  { id: 'tower-pair-2', group: 'floor', x: -6.4, y: 0, z: -2.0, faceY: 0.35 },
  { id: 'tower-pair-3', group: 'floor', x: 5.4, y: 0, z: -1.8, faceY: -0.3 },
];
const TOWER_ROUTES = [
  { id: 'lane-front', axis: 'x', z: 0.8, min: -8.0, max: 8.0 },
  { id: 'lane-mid', axis: 'x', z: -3.4, min: -8.0, max: 7.0 },
];

// ---------- district 4: Vesper Docks ----------
const DOCK_SPOTS = [
  { id: 'dock-quay-l', group: 'quay', place: 'street', x: -8.4, y: 0, z: 7.2, faceY: 0.35 },
  { id: 'dock-quay-c', group: 'quay', place: 'street', x: -1.2, y: 0, z: 7.7, faceY: 0.05 },
  { id: 'dock-quay-r', group: 'quay', place: 'street', x: 7.4, y: 0, z: 7.2, faceY: -0.35 },
  { id: 'dock-front-r', group: 'quay', place: 'street', x: 9.6, y: 0, z: 5.4, faceY: -0.5 },
  { id: 'dock-lane-l', group: 'lane', place: 'street', x: -10.2, y: 0, z: 4.0, faceY: 0.4 },
  { id: 'dock-lane-lm', group: 'lane', place: 'street', x: -9.7, y: 0, z: 2.6, faceY: 0.7 },
  { id: 'dock-lane-c', group: 'lane', place: 'street', x: 0.4, y: 0, z: 3.0, faceY: 0.0 },
  { id: 'dock-lane-r', group: 'lane', place: 'street', x: 4.6, y: 0, z: 3.3, faceY: -0.25 },
  { id: 'dock-lane-rr', group: 'lane', place: 'street', x: 9.7, y: 0, z: 4.6, faceY: -0.7 },
  { id: 'dock-rear-l', group: 'rear', place: 'street', x: -3.6, y: 0, z: -11.2, faceY: 0.15 },
  { id: 'dock-rear-c', group: 'rear', place: 'street', x: 1.4, y: 0, z: -11.6, faceY: 0.0 },
  { id: 'dock-rear-r', group: 'rear', place: 'street', x: 5.0, y: 0, z: -11.0, faceY: -0.15 },
  { id: 'dock-ledge', group: 'dock', place: 'elevated', x: -10.2, y: 1.2, z: -12.3, faceY: 0.35 },
  { id: 'dock-top-lr', group: 'container', place: 'elevated', x: -9.35, y: 5.2, z: -8.3, faceY: 0.3 },
  { id: 'dock-top-rr', group: 'container', place: 'elevated', x: 9.35, y: 5.2, z: -8.3, faceY: -0.3 },
  { id: 'dock-top-lm', group: 'container', place: 'elevated', x: -9.6, y: 2.6, z: -1.2, faceY: 0.5 },
  { id: 'dock-top-rm', group: 'container', place: 'elevated', x: 9.6, y: 2.6, z: 1.0, faceY: -0.5 },
];
const DOCK_PAIRS = [
  { id: 'dock-pair-1', group: 'quay', x: -2.6, y: 0, z: 6.1, faceY: 0.05 },
  { id: 'dock-pair-2', group: 'lane', x: 2.8, y: 0, z: 1.8, faceY: -0.1 },
  { id: 'dock-pair-3', group: 'lane', x: 7.0, y: 0, z: 3.3, faceY: -0.3 },
];
const DOCK_ROUTES = [
  { id: 'lane-quay-front', axis: 'x', z: 9.0, min: -7.5, max: 7.5 },
  { id: 'lane-quay-mid', axis: 'x', z: 4.8, min: -8.0, max: 8.0 },
  { id: 'lane-yard', axis: 'x', z: -4.8, min: -4.6, max: 4.6 },
  { id: 'lane-rear', axis: 'x', z: -9.6, min: -4.5, max: 4.8 },
];

// ---------- district 5: Vesper Bridge ----------
const BRIDGE_SPOTS = [
  { id: 'bridge-front-l', group: 'front', place: 'street', x: -3.4, y: 0, z: 7.2, faceY: 0.35 },
  { id: 'bridge-front-c', group: 'front', place: 'street', x: 0.6, y: 0, z: 7.8, faceY: 0.05 },
  { id: 'bridge-front-r', group: 'front', place: 'street', x: 3.6, y: 0, z: 7.0, faceY: -0.35 },
  { id: 'bridge-walk-l', group: 'walkway', place: 'street', x: -4.4, y: 0.14, z: 3.4, faceY: 0.45 },
  { id: 'bridge-walk-r', group: 'walkway', place: 'street', x: 4.4, y: 0.14, z: 2.8, faceY: -0.45 },
  { id: 'bridge-lane-l', group: 'lane', place: 'street', x: -2.2, y: 0, z: 1.4, faceY: 0.25 },
  { id: 'bridge-lane-r', group: 'lane', place: 'street', x: 2.4, y: 0, z: 0.6, faceY: -0.25 },
  { id: 'bridge-deep-l', group: 'deep', place: 'street', x: -2.6, y: 0, z: -11.2, faceY: 0.2 },
  { id: 'bridge-deep-c', group: 'deep', place: 'street', x: -0.9, y: 0, z: -12.0, faceY: 0.0 },
  { id: 'bridge-deep-r', group: 'deep', place: 'street', x: 2.8, y: 0, z: -11.6, faceY: -0.2 },
  { id: 'bridge-end-l', group: 'far', place: 'street', x: -3.2, y: 0, z: -20.5, faceY: 0.2 },
  { id: 'bridge-end-r', group: 'far', place: 'street', x: 3.0, y: 0, z: -21.5, faceY: -0.2 },
  { id: 'bridge-gate', group: 'far', place: 'street', x: 0.4, y: 0, z: -27.8, faceY: 0.0 },
  { id: 'bridge-van', group: 'elevated', place: 'elevated', x: -4.4, y: 2.8, z: -2.0, faceY: -0.4 },
  { id: 'bridge-perch-l', group: 'perch', place: 'elevated', x: -6.4, y: 3.2, z: -7.0, faceY: 0.45 },
  { id: 'bridge-perch-r', group: 'perch', place: 'elevated', x: 6.4, y: 3.2, z: -7.0, faceY: -0.45 },
];
const BRIDGE_PAIRS = [
  { id: 'bridge-pair-1', group: 'lane', x: 1.4, y: 0, z: 3.0, faceY: 0.05 },
  { id: 'bridge-pair-2', group: 'deep', x: -1.6, y: 0, z: -6.2, faceY: 0.1 },
  { id: 'bridge-pair-3', group: 'far', x: 2.8, y: 0, z: -19.0, faceY: -0.1 },
];
const BRIDGE_ROUTES = [
  { id: 'laneb-front', axis: 'x', z: 5.4, min: -3.8, max: 3.8 },
  { id: 'laneb-mid', axis: 'x', z: -5.4, min: -3.6, max: 3.6 },
  { id: 'laneb-deep', axis: 'z', x: 0.8, min: -27.0, max: -10.0 },
  { id: 'laneb-far', axis: 'x', z: -16.2, min: -3.4, max: 3.4 },
];

// ---------- district 6: Vesper Skyline (helicopter) ----------
const SKYLINE_SPOTS = [
  { id: 'sky-deck-l', group: 'deck', place: 'floor', x: -6.2, y: 0, z: 5.4, faceY: 0.35 },
  { id: 'sky-deck-c', group: 'deck', place: 'floor', x: -0.8, y: 0, z: 4.0, faceY: 0.05 },
  { id: 'sky-deck-r', group: 'deck', place: 'floor', x: 5.6, y: 0, z: 5.0, faceY: -0.3 },
  { id: 'sky-pad-l', group: 'helipad', place: 'floor', x: -5.4, y: 0, z: -4.6, faceY: 0.35 },
  { id: 'sky-pad-r', group: 'helipad', place: 'floor', x: 5.4, y: 0, z: -5.2, faceY: -0.35 },
  { id: 'sky-vent-1', group: 'vent', place: 'floor', x: -2.2, y: 0, z: 7.4, faceY: 0.15 },
  { id: 'sky-vent-2', group: 'vent', place: 'floor', x: 3.2, y: 0, z: 8.0, faceY: -0.15 },
  { id: 'sky-ac-l', group: 'roof', place: 'elevated', x: -9.6, y: 2.4, z: -1.6, faceY: 0.45 },
  { id: 'sky-ac-r', group: 'roof', place: 'elevated', x: 9.8, y: 2.6, z: -4.6, faceY: -0.45 },
  { id: 'sky-van', group: 'roof', place: 'elevated', x: -1.6, y: 1.8, z: -9.2, faceY: 0.1 },
  { id: 'sky-bridge-l', group: 'bridge', place: 'elevated', x: -8.8, y: 1.6, z: -10.2, faceY: 0.4 },
  { id: 'sky-bridge-r', group: 'bridge', place: 'elevated', x: 8.6, y: 1.6, z: -10.2, faceY: -0.4 },
];
const SKYLINE_PAIRS = [
  { id: 'sky-pair-1', group: 'deck', x: -3.4, y: 0, z: 5.8, faceY: 0.15 },
  { id: 'sky-pair-2', group: 'helipad', x: 0.8, y: 0, z: -4.8, faceY: 0.05 },
  { id: 'sky-pair-3', group: 'roof', x: 8.0, y: 2.6, z: -1.4, faceY: -0.35 },
];
const SKYLINE_ROUTES = [
  { id: 'sky-lane-front', axis: 'x', z: 6.8, min: -7.2, max: 7.2 },
  { id: 'sky-lane-mid', axis: 'x', z: 1.2, min: -7.2, max: 7.2 },
  { id: 'sky-lane-back', axis: 'x', z: -8.2, min: -6.4, max: 6.4 },
];

// ---------- district 7: Lotus Bazaar ----------
const BAZAAR_SPOTS = [
  { id: 'baz-lantern-l', group: 'lantern', place: 'street', x: -5.8, y: 0, z: 6.0, faceY: 0.4 },
  { id: 'baz-lantern-r', group: 'lantern', place: 'street', x: 5.6, y: 0, z: 6.6, faceY: -0.4 },
  { id: 'baz-noodle-l', group: 'noodle', place: 'street', x: -4.4, y: 0, z: -1.0, faceY: 0.3 },
  { id: 'baz-noodle-r', group: 'noodle', place: 'street', x: 4.6, y: 0, z: -1.6, faceY: -0.3 },
  { id: 'baz-gate-c', group: 'gate', place: 'street', x: 0.2, y: 0, z: -8.4, faceY: 0.05 },
  { id: 'baz-gate-l', group: 'gate', place: 'street', x: -5.6, y: 0, z: -9.2, faceY: 0.35 },
  { id: 'baz-gate-r', group: 'gate', place: 'street', x: 5.6, y: 0, z: -9.4, faceY: -0.35 },
  { id: 'baz-tea-l', group: 'tea', place: 'street', x: -6.2, y: 0, z: -15.6, faceY: 0.35 },
  { id: 'baz-tea-r', group: 'tea', place: 'street', x: 6.0, y: 0, z: -15.2, faceY: -0.35 },
  { id: 'baz-deep-c', group: 'deep', place: 'street', x: -0.4, y: 0, z: -19.55, faceY: 0.05 },
  { id: 'baz-balcony-l', group: 'balcony', place: 'elevated', x: -8.8, y: 3.0, z: -5.2, faceY: 0.5 },
  { id: 'baz-balcony-r', group: 'balcony', place: 'elevated', x: 8.7, y: 3.2, z: -12.6, faceY: -0.5 },
  { id: 'baz-sign-l', group: 'balcony', place: 'elevated', x: -9.0, y: 5.4, z: -11.2, faceY: 0.5 },
  { id: 'baz-stalltop-r', group: 'stall', place: 'elevated', x: 8.2, y: 2.2, z: 1.2, faceY: -0.4 },
];
const BAZAAR_PAIRS = [
  { id: 'baz-pair-1', group: 'lantern', x: -1.4, y: 0, z: 7.0, faceY: 0.1 },
  { id: 'baz-pair-2', group: 'gate', x: 1.6, y: 0, z: -5.5, faceY: -0.05 },
  { id: 'baz-pair-3', group: 'tea', x: -2.2, y: 0, z: -14.2, faceY: 0.1 },
];
const BAZAAR_ROUTES = [
  { id: 'baz-lane-front', axis: 'x', z: 4.0, min: -5.6, max: 5.6 },
  { id: 'baz-lane-mid', axis: 'x', z: -4.2, min: -5.6, max: 5.6 },
  { id: 'baz-lane-back', axis: 'x', z: -12.4, min: -5.6, max: 5.6 },
  { id: 'baz-lane-side', axis: 'z', x: -1.8, min: -18.0, max: -2.0 },
];

// ---------- district 8: Vesper Central station ----------
const METRO_SPOTS = [
  { id: 'met-floor-l', group: 'floor', place: 'floor', x: -5.6, y: 0, z: 4.2, faceY: 0.35 },
  { id: 'met-floor-c', group: 'floor', place: 'floor', x: 0.0, y: 0, z: 3.0, faceY: 0.05 },
  { id: 'met-floor-r', group: 'floor', place: 'floor', x: 5.4, y: 0, z: 4.6, faceY: -0.35 },
  { id: 'met-door-l', group: 'door', place: 'floor', x: -6.2, y: 0, z: -2.8, faceY: 0.35 },
  { id: 'met-door-r', group: 'door', place: 'floor', x: 6.0, y: 0, z: -3.4, faceY: -0.35 },
  { id: 'met-board-c', group: 'board', place: 'floor', x: -0.4, y: 0, z: -8.0, faceY: 0.05 },
  { id: 'met-board-l', group: 'board', place: 'floor', x: -5.0, y: 0, z: -8.6, faceY: 0.3 },
  { id: 'met-board-r', group: 'board', place: 'floor', x: 4.6, y: 0, z: -8.8, faceY: -0.3 },
  { id: 'met-kiosk-l', group: 'kiosk', place: 'elevated', x: -8.2, y: 2.2, z: 1.0, faceY: 0.45 },
  { id: 'met-kiosk-r', group: 'kiosk', place: 'elevated', x: 7.9, y: 2.2, z: -4.8, faceY: -0.45 },
  { id: 'met-train-l', group: 'train', place: 'elevated', x: -10.4, y: 3.0, z: -10.0, faceY: 0.5 },
  { id: 'met-train-r', group: 'train', place: 'elevated', x: 10.4, y: 3.0, z: 2.4, faceY: -0.5 },
];
const METRO_PAIRS = [
  { id: 'met-pair-1', group: 'floor', x: -2.6, y: 0, z: 5.2, faceY: 0.1 },
  { id: 'met-pair-2', group: 'door', x: 1.8, y: 0, z: -2.6, faceY: -0.05 },
  { id: 'met-pair-3', group: 'board', x: 0.6, y: 0, z: -7.4, faceY: 0.05 },
];
const METRO_ROUTES = [
  { id: 'met-lane-front', axis: 'x', z: 5.8, min: -5.4, max: 5.4 },
  { id: 'met-lane-mid', axis: 'x', z: -1.6, min: -5.6, max: 5.6 },
  { id: 'met-lane-back', axis: 'x', z: -7.2, min: -5.2, max: 5.2 },
  { id: 'met-lane-centre', axis: 'z', x: 0.2, min: -9.0, max: 2.4 },
];

// Each stage moves the nest across the city after every wave, the way Silent Scope
// cuts to a fresh vantage after a run of kills. Spot/pair/route ids below were probed
// for on-screen projection and line of sight from each camera.
export const GROUP_LABELS = {
  avenue: { corner: 'the corner', arcade: 'the shophouse arcade', cross: 'the crossing', hotel: 'Raffles Hotel steps', plaza: 'the fountain plaza', market: 'the hawker row', balcony: 'a balcony', window: 'a lit window', bridge: 'the overhead bridge', walk: 'on the move' },
  rooftop: { pool: 'the pool', bar: 'the bar', cabana: 'the cabanas', lounge: 'the lounge', rear: 'the rear walk', elevator: 'the glass elevator', vip: 'the VIP terrace', walk: 'on the move' },
  tower: { floor: 'the floor', desk: 'the executive desk', elevator: 'the elevator', console: 'the console bar', stair: 'the stair', mezzanine: 'the mezzanine', gallery: 'the upper gallery', walk: 'on the move' },
  docks: { quay: 'the quay', lane: 'the loading lane', rear: 'the warehouse wall', dock: 'the loading dock', container: 'a container stack', walk: 'on the move' },
  bridge: { front: 'the bridge mouth', walkway: 'the sidewalk', lane: 'the roadway', deep: 'mid-bridge', far: 'the far span', elevated: 'the stalled van', perch: 'a truss perch', walk: 'on the move' },
  skyline: { deck: 'the heli-deck', helipad: 'the landing pad', vent: 'the vent row', roof: 'a rooftop plant', bridge: 'a skybridge perch', walk: 'on the move' },
  bazaar: { lantern: 'the lantern gate', noodle: 'the noodle row', gate: 'the jade gate', tea: 'the tea stalls', deep: 'the deep bazaar', balcony: 'a balcony', stall: 'a stall roof', walk: 'on the move' },
  metro: { floor: 'the concourse', door: 'the platform doors', board: 'the departure board', kiosk: 'a kiosk roof', train: 'a train roof', walk: 'on the move' },
};

export const LOCATIONS = {
  avenue: {
    title: 'Orchard Road', cam: { x: 0, y: 20, z: 105 }, look: { x: 0, y: 1.2, z: -18 },
    spots: AVENUE_SPOTS, pairs: AVENUE_PAIRS, routes: AVENUE_ROUTES,
    vantages: [
      { name: 'the corner roof', cam: { x: 0, y: 20, z: 105 }, look: { x: 0, y: 1.2, z: -18 },
        spots: ['arcade-l', 'arcade-r', 'cross-1', 'cross-2', 'hotel-l', 'hotel-r', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'market-r', 'balc-l1', 'balc-r1', 'balc-l2', 'balc-r2', 'win-l1', 'win-r1', 'win-r2', 'bridge-1', 'bridge-2'],
        pairs: ['pair-arcade', 'pair-hotel', 'pair-plaza', 'pair-market'],
        routes: ['lane-cross', 'lane-front', 'lane-centre', 'lane-plaza', 'lane-market'] },
      { name: 'the arcade roof', cam: { x: -7.5, y: 18, z: 100 }, look: { x: 2.0, y: 1.2, z: -16 },
        spots: ['arcade-r', 'cross-1', 'cross-2', 'hotel-r', 'plaza-1', 'plaza-2', 'plaza-3', 'market-r', 'balc-l1', 'balc-r1', 'balc-l2', 'balc-r2', 'win-r1', 'win-r2', 'bridge-1', 'bridge-2'],
        pairs: ['pair-arcade', 'pair-plaza'],
        routes: ['lane-cross', 'lane-centre', 'lane-plaza', 'lane-market'] },
      { name: 'the hotel ledge', cam: { x: 7.5, y: 18, z: 96 }, look: { x: -2.0, y: 1.2, z: -18 },
        spots: ['cross-1', 'cross-2', 'hotel-l', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'balc-r1', 'balc-l2', 'balc-r2', 'win-l1', 'win-r1', 'win-l2', 'bridge-1', 'bridge-2'],
        pairs: ['pair-hotel', 'pair-plaza', 'pair-market'],
        routes: ['lane-plaza', 'lane-market'] },
    ],
  },
  rooftop: {
    title: 'Hotel Vesper roof', cam: { x: 0, y: 17, z: 86 }, look: { x: 0, y: 1.2, z: -3 },
    spots: ROOFTOP_SPOTS, pairs: ROOFTOP_PAIRS, routes: ROOFTOP_ROUTES,
    vantages: [
      { name: 'the north tower', cam: { x: 0, y: 17, z: 86 }, look: { x: 0, y: 1.2, z: -3 },
        spots: ['roof-pool-w', 'roof-pool-e', 'roof-pool-s', 'roof-pool-n', 'roof-bar-1', 'roof-bar-2', 'roof-cab-1', 'roof-cab-2', 'roof-cab-3', 'roof-lounge-1', 'roof-lounge-2', 'roof-lounge-3', 'roof-rear-1', 'roof-rear-2', 'roof-rear-3', 'roof-elev', 'roof-vip-1', 'roof-vip-2'],
        pairs: ['roof-pair-pool', 'roof-pair-bar', 'roof-pair-lounge'],
        routes: ['lane-front', 'lane-pool-east', 'lane-rear', 'lane-pool-south'] },
      { name: 'the west stack', cam: { x: -9, y: 16, z: 82 }, look: { x: 1.5, y: 1.2, z: -4 },
        spots: ['roof-pool-w', 'roof-pool-e', 'roof-pool-s', 'roof-pool-n', 'roof-bar-1', 'roof-bar-2', 'roof-cab-1', 'roof-cab-2', 'roof-cab-3', 'roof-lounge-1', 'roof-lounge-2', 'roof-lounge-3', 'roof-rear-1', 'roof-rear-2', 'roof-rear-3', 'roof-vip-1', 'roof-vip-2'],
        pairs: ['roof-pair-pool', 'roof-pair-bar', 'roof-pair-lounge'],
        routes: ['lane-rear', 'lane-pool-south'] },
      { name: 'the east stack', cam: { x: 9, y: 16, z: 82 }, look: { x: -1.5, y: 1.2, z: -4 },
        spots: ['roof-pool-w', 'roof-pool-e', 'roof-pool-s', 'roof-pool-n', 'roof-bar-1', 'roof-bar-2', 'roof-cab-1', 'roof-cab-2', 'roof-cab-3', 'roof-lounge-1', 'roof-lounge-2', 'roof-lounge-3', 'roof-rear-1', 'roof-rear-2', 'roof-rear-3', 'roof-vip-1', 'roof-vip-2'],
        pairs: ['roof-pair-pool', 'roof-pair-bar', 'roof-pair-lounge'],
        routes: ['lane-pool-east', 'lane-rear', 'lane-pool-south'] },
    ],
  },
  tower: {
    title: 'Vesper Tower atrium', cam: { x: 0, y: 7.5, z: 86 }, look: { x: 0, y: 2.5, z: -7 },
    spots: TOWER_SPOTS, pairs: TOWER_PAIRS, routes: TOWER_ROUTES,
    vantages: [
      { name: 'the front gallery', cam: { x: 0, y: 7.5, z: 86 }, look: { x: 0, y: 2.5, z: -7 },
        spots: ['tower-floor-l', 'tower-floor-c', 'tower-floor-r', 'tower-front-r', 'tower-desk-side', 'tower-desk-back', 'tower-elev', 'tower-console', 'tower-stair', 'tower-mezz-l', 'tower-mezz-c', 'tower-mezz-r', 'tower-gal-l', 'tower-gal-r'],
        pairs: ['tower-pair-1', 'tower-pair-2', 'tower-pair-3'],
        routes: ['lane-front', 'lane-mid'] },
      { name: 'the west gallery', cam: { x: -7, y: 7.2, z: 82 }, look: { x: 2.0, y: 2.5, z: -8.0 },
        spots: ['tower-floor-l', 'tower-floor-c', 'tower-floor-r', 'tower-front-r', 'tower-desk-side', 'tower-desk-back', 'tower-elev', 'tower-console', 'tower-stair', 'tower-mezz-l', 'tower-mezz-c', 'tower-mezz-r', 'tower-gal-l', 'tower-gal-c', 'tower-gal-r'],
        pairs: ['tower-pair-1', 'tower-pair-2', 'tower-pair-3'],
        routes: ['lane-front', 'lane-mid'] },
      { name: 'the east gallery', cam: { x: 7, y: 7.2, z: 82 }, look: { x: -2.0, y: 2.5, z: -8.0 },
        spots: ['tower-floor-l', 'tower-floor-c', 'tower-floor-r', 'tower-front-r', 'tower-desk-side', 'tower-desk-back', 'tower-elev', 'tower-console', 'tower-stair', 'tower-mezz-l', 'tower-mezz-c', 'tower-mezz-r', 'tower-gal-l', 'tower-gal-c', 'tower-gal-r'],
        pairs: ['tower-pair-1', 'tower-pair-2', 'tower-pair-3'],
        routes: ['lane-front', 'lane-mid'] },
    ],
  },
  docks: {
    title: 'Vesper Docks', cam: { x: 0, y: 14, z: 86 }, look: { x: 0, y: 1.2, z: -4 },
    spots: DOCK_SPOTS, pairs: DOCK_PAIRS, routes: DOCK_ROUTES,
    vantages: [
      { name: "the harbour master's roof", cam: { x: 0, y: 14, z: 86 }, look: { x: 0, y: 1.2, z: -4 },
        spots: ['dock-quay-l', 'dock-quay-c', 'dock-quay-r', 'dock-front-r', 'dock-lane-l', 'dock-lane-lm', 'dock-lane-c', 'dock-lane-r', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r', 'dock-top-lr', 'dock-top-rr', 'dock-top-lm', 'dock-top-rm'],
        pairs: ['dock-pair-1', 'dock-pair-2', 'dock-pair-3'],
        routes: ['lane-quay-front', 'lane-quay-mid', 'lane-yard', 'lane-rear'] },
      { name: 'the pilot boat', cam: { x: -9, y: 11, z: 78 }, look: { x: 2.5, y: 1.2, z: -7 },
        spots: ['dock-quay-r', 'dock-front-r', 'dock-lane-c', 'dock-lane-r', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r', 'dock-top-lr', 'dock-top-rr', 'dock-top-lm', 'dock-top-rm'],
        pairs: ['dock-pair-2', 'dock-pair-3'],
        routes: ['lane-yard', 'lane-rear'] },
      { name: 'the crane gantry', cam: { x: 9, y: 12, z: 80 }, look: { x: -2.5, y: 1.2, z: -7 },
        spots: ['dock-quay-l', 'dock-quay-c', 'dock-lane-l', 'dock-lane-lm', 'dock-lane-c', 'dock-lane-r', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r', 'dock-top-lr', 'dock-top-rr', 'dock-top-lm', 'dock-top-rm'],
        pairs: ['dock-pair-1', 'dock-pair-2', 'dock-pair-3'],
        routes: ['lane-yard', 'lane-rear'] },
    ],
  },
  bridge: {
    title: 'Vesper Bridge', cam: { x: 0, y: 8.2, z: 88 }, look: { x: 0, y: 1.5, z: -8 },
    spots: BRIDGE_SPOTS, pairs: BRIDGE_PAIRS, routes: BRIDGE_ROUTES,
    vantages: [
      { name: 'the bridge house', cam: { x: 0, y: 8.2, z: 88 }, look: { x: 0, y: 1.5, z: -8 },
        spots: ['bridge-front-l', 'bridge-front-c', 'bridge-front-r', 'bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-l', 'bridge-end-r', 'bridge-gate', 'bridge-van'],
        pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
        routes: ['laneb-front', 'laneb-deep', 'laneb-far'] },
      { name: 'the west walk', cam: { x: -4.0, y: 7.8, z: 82 }, look: { x: 1.4, y: 1.5, z: -10 },
        spots: ['bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-r', 'bridge-gate', 'bridge-van'],
        pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
        routes: ['laneb-deep', 'laneb-far'] },
      { name: 'the east walk', cam: { x: 4.0, y: 7.8, z: 82 }, look: { x: -1.4, y: 1.5, z: -10 },
        spots: ['bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-l', 'bridge-end-r', 'bridge-gate', 'bridge-van'],
        pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
        routes: ['laneb-mid', 'laneb-deep', 'laneb-far'] },
    ],
  },
  skyline: {
    title: 'Vesper Skyline', cam: { x: 0, y: 22, z: 74 }, look: { x: 0, y: 2.0, z: -4 },
    hover: { ax: 0.5, ay: 0.22, az: 0.32, speed: 0.75 },
    spots: SKYLINE_SPOTS, pairs: SKYLINE_PAIRS, routes: SKYLINE_ROUTES,
    vantages: [
      { name: 'the lead helicopter', cam: { x: -2.5, y: 22, z: 74 }, look: { x: 0, y: 2.0, z: -4 },
        spots: SKYLINE_SPOTS.map((s) => s.id), pairs: SKYLINE_PAIRS.map((p) => p.id), routes: SKYLINE_ROUTES.map((r) => r.id) },
      { name: 'the port door', cam: { x: 6.5, y: 20, z: 70 }, look: { x: -1.0, y: 2.0, z: -4 },
        spots: SKYLINE_SPOTS.map((s) => s.id), pairs: SKYLINE_PAIRS.map((p) => p.id), routes: SKYLINE_ROUTES.map((r) => r.id) },
      { name: 'the high orbit', cam: { x: 0, y: 27, z: 80 }, look: { x: 0, y: 1.5, z: -4 },
        spots: SKYLINE_SPOTS.map((s) => s.id), pairs: SKYLINE_PAIRS.map((p) => p.id), routes: SKYLINE_ROUTES.map((r) => r.id) },
    ],
  },
  bazaar: {
    title: 'Lotus Bazaar', cam: { x: 0, y: 12, z: 80 }, look: { x: 0, y: 1.4, z: -4 },
    spots: BAZAAR_SPOTS, pairs: BAZAAR_PAIRS, routes: BAZAAR_ROUTES,
    vantages: [
      { name: 'the lantern gate', cam: { x: 0, y: 12, z: 80 }, look: { x: 0, y: 1.4, z: -4 },
        spots: ['baz-lantern-l', 'baz-lantern-r', 'baz-noodle-l', 'baz-noodle-r', 'baz-gate-c', 'baz-gate-l', 'baz-gate-r', 'baz-tea-l', 'baz-tea-r', 'baz-deep-c', 'baz-balcony-l', 'baz-stalltop-r'], pairs: BAZAAR_PAIRS.map((p) => p.id), routes: BAZAAR_ROUTES.map((r) => r.id) },
      { name: 'the west awning', cam: { x: -6, y: 11, z: 76 }, look: { x: 1.5, y: 1.4, z: -6 },
        spots: ['baz-lantern-l', 'baz-lantern-r', 'baz-noodle-l', 'baz-noodle-r', 'baz-gate-c', 'baz-gate-l', 'baz-gate-r', 'baz-tea-l', 'baz-tea-r', 'baz-deep-c', 'baz-balcony-l', 'baz-stalltop-r'], pairs: BAZAAR_PAIRS.map((p) => p.id), routes: BAZAAR_ROUTES.map((r) => r.id) },
      { name: 'the east awning', cam: { x: 6, y: 11, z: 76 }, look: { x: -1.5, y: 1.4, z: -6 },
        spots: ['baz-lantern-l', 'baz-lantern-r', 'baz-noodle-l', 'baz-noodle-r', 'baz-gate-c', 'baz-gate-l', 'baz-gate-r', 'baz-tea-l', 'baz-tea-r', 'baz-deep-c', 'baz-balcony-l', 'baz-sign-l', 'baz-stalltop-r'], pairs: BAZAAR_PAIRS.map((p) => p.id), routes: BAZAAR_ROUTES.map((r) => r.id) },
    ],
  },
  metro: {
    title: 'Vesper Central', cam: { x: 0, y: 8.5, z: 78 }, look: { x: 0, y: 1.5, z: -6 },
    spots: METRO_SPOTS, pairs: METRO_PAIRS, routes: METRO_ROUTES,
    vantages: [
      { name: 'the main concourse', cam: { x: 0, y: 8.5, z: 78 }, look: { x: 0, y: 1.5, z: -6 },
        spots: METRO_SPOTS.map((s) => s.id), pairs: METRO_PAIRS.map((p) => p.id), routes: METRO_ROUTES.map((r) => r.id) },
      { name: 'the west platform', cam: { x: -5, y: 8.0, z: 74 }, look: { x: 1.0, y: 1.5, z: -5 },
        spots: METRO_SPOTS.map((s) => s.id), pairs: METRO_PAIRS.map((p) => p.id), routes: METRO_ROUTES.map((r) => r.id) },
      { name: 'the east platform', cam: { x: 5, y: 8.0, z: 74 }, look: { x: -1.0, y: 1.5, z: -5 },
        spots: METRO_SPOTS.map((s) => s.id), pairs: METRO_PAIRS.map((p) => p.id), routes: METRO_ROUTES.map((r) => r.id) },
    ],
  },
};

Object.assign(LOCATIONS,NEW_LOCATIONS);
Object.assign(GROUP_LABELS,NEW_GROUP_LABELS);

// ---------- test district: Royal Thai Embassy, Orchard Road ----------
// Built from real OpenStreetMap footprints (src/thai-embassy-osm.js). Origin = the
// Royal Thai Embassy bus stop 09179; the embassy compound lies to the left (-x),
// the vantages look across Orchard Road at the forecourt. testOnly: never drafted
// into campaign routes.
const THAI_EMBASSY_SPOTS = [
  { id: 'thai-gate-1', group: 'gate', place: 'street', x: -24, y: 0, z: 30, faceY: 0.90 },
  { id: 'thai-gate-2', group: 'gate', place: 'street', x: -24, y: 0, z: 40, faceY: 1.07 },
  { id: 'thai-gate-3', group: 'gate', place: 'street', x: -24, y: 0, z: 50, faceY: 1.28 },
  { id: 'thai-mid-1', group: 'mid', place: 'street', x: -36, y: 0, z: 24, faceY: 0.94 },
  { id: 'thai-mid-2', group: 'mid', place: 'street', x: -36, y: 0, z: 36, faceY: 1.11 },
  { id: 'thai-mid-3', group: 'mid', place: 'street', x: -36, y: 0, z: 48, faceY: 1.31 },
  { id: 'thai-mid-4', group: 'mid', place: 'street', x: -36, y: 0, z: 58, faceY: 1.49 },
  { id: 'thai-lawn-1', group: 'lawn', place: 'street', x: -50, y: 0, z: 26, faceY: 1.07 },
  { id: 'thai-lawn-2', group: 'lawn', place: 'street', x: -50, y: 0, z: 40, faceY: 1.25 },
  { id: 'thai-lawn-3', group: 'lawn', place: 'street', x: -50, y: 0, z: 54, faceY: 1.45 },
  { id: 'thai-deep-1', group: 'deep', place: 'street', x: -64, y: 0, z: 30, faceY: 1.19 },
  { id: 'thai-deep-2', group: 'deep', place: 'street', x: -64, y: 0, z: 42, faceY: 1.33 },
  { id: 'thai-deep-3', group: 'deep', place: 'street', x: -64, y: 0, z: 54, faceY: 1.47 },
  { id: 'thai-step-1', group: 'steps', place: 'street', x: -80, y: 0, z: 30, faceY: 1.25 },
  { id: 'thai-step-2', group: 'steps', place: 'street', x: -80, y: 0, z: 40, faceY: 1.35 },
  { id: 'thai-step-3', group: 'steps', place: 'street', x: -80, y: 0, z: 50, faceY: 1.45 },
  { id: 'thai-pillar-l', group: 'pillar', place: 'elevated', x: -13, y: 3.1, z: 34, faceY: 0.80 },
  { id: 'thai-pillar-r', group: 'pillar', place: 'elevated', x: -13, y: 3.1, z: 46, faceY: 1.07 },
  { id: 'thai-guard', group: 'roof', place: 'elevated', x: -18, y: 2.8, z: 60, faceY: 1.51 },
];
const THAI_EMBASSY_PAIRS = [
  { id: 'thai-pair-1', group: 'mid', x: -34, y: 0, z: 33, faceY: 0.2 },
  { id: 'thai-pair-2', group: 'lawn', x: -46, y: 0, z: 46, faceY: -0.15 },
  { id: 'thai-pair-3', group: 'deep', x: -66, y: 0, z: 35, faceY: 0.1 },
];
const THAI_EMBASSY_ROUTES = [
  { id: 'thai-lane-1', axis: 'x', z: 28, min: -86, max: -16 },
  { id: 'thai-lane-2', axis: 'x', z: 40, min: -86, max: -16 },
  { id: 'thai-lane-3', axis: 'x', z: 52, min: -86, max: -16 },
  { id: 'thai-cross-1', axis: 'z', x: -30, min: 20, max: 62 },
  { id: 'thai-cross-2', axis: 'z', x: -52, min: 20, max: 62 },
  { id: 'thai-cross-3', axis: 'z', x: -72, min: 20, max: 62 },
];
const THAI_EMBASSY_VANTAGES = [
  { name: 'the embassy overlook', cam: { x: 22, y: 12.5, z: 52 }, look: { x: -39.4, y: 6.5, z: 43.4 } },
  { name: 'the Far East terrace', cam: { x: 21, y: 15, z: 40 }, look: { x: -40.7, y: 6.5, z: 46.2 } },
  { name: 'the south balcony', cam: { x: 22, y: 13, z: 36 }, look: { x: -39.1, y: 6.5, z: 46.4 } },
].map((v) => ({ ...v, spots: THAI_EMBASSY_SPOTS.map((s) => s.id), pairs: THAI_EMBASSY_PAIRS.map((p) => p.id), routes: THAI_EMBASSY_ROUTES.map((r) => r.id) }));
LOCATIONS.thaiembassy = {
  title: 'Royal Thai Embassy', testOnly: true,
  cam: { ...THAI_EMBASSY_VANTAGES[0].cam }, look: { ...THAI_EMBASSY_VANTAGES[0].look },
  spots: THAI_EMBASSY_SPOTS, pairs: THAI_EMBASSY_PAIRS, routes: THAI_EMBASSY_ROUTES, vantages: THAI_EMBASSY_VANTAGES,
};
GROUP_LABELS.thaiembassy = { gate: 'the embassy gate', mid: 'the forecourt', lawn: 'the front lawn', deep: 'the embassy walk', steps: 'the embassy steps', pillar: 'a gate pillar', roof: 'the guard post roof', walk: 'on the move' };

// Virtua Cop style cover-to-cover road advance: three eye-level camera stops
// down the district's approach road, plus the ground spots/pairs/routes that
// stay on-screen and unblocked from every stop (measured against the built
// scenes by check-sv41).
const LOCATION_ROADS = {
  avenue: {
    name: 'Orchard Road',
    stops: [{ x: 0, y: 1.7, z: 80.4 }, { x: 0, y: 1.7, z: 60.7 }, { x: 0, y: 1.7, z: 41.0 }],
    spots: ['corner-l', 'corner-r', 'arcade-l', 'arcade-r', 'cross-1', 'cross-2', 'hotel-l', 'hotel-r', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'market-r'],
    pairs: ['pair-corner', 'pair-arcade', 'pair-hotel', 'pair-plaza', 'pair-market'],
    routes: ['lane-cross', 'lane-front', 'lane-centre', 'lane-plaza', 'lane-market'],
  },
  rooftop: {
    name: 'the Hotel Vesper roof',
    stops: [{ x: 0, y: 1.7, z: 61.1 }, { x: 0, y: 1.7, z: 43.3 }, { x: 0, y: 1.7, z: 25.5 }],
    spots: ['roof-pool-w', 'roof-pool-e', 'roof-pool-s', 'roof-pool-n', 'roof-bar-1', 'roof-bar-2', 'roof-cab-1', 'roof-cab-2', 'roof-cab-3', 'roof-lounge-1', 'roof-lounge-2', 'roof-lounge-3', 'roof-rear-1', 'roof-rear-2', 'roof-rear-3', 'roof-vip-1', 'roof-vip-2'],
    pairs: ['roof-pair-pool', 'roof-pair-bar', 'roof-pair-lounge'],
    routes: ['lane-front', 'lane-pool-east', 'lane-rear', 'lane-pool-south'],
  },
  tower: {
    name: 'the atrium floor',
    stops: [{ x: 0, y: 1.7, z: 65.5 }, { x: 0, y: 1.7, z: 46.9 }, { x: 0, y: 1.7, z: 28.3 }],
    spots: ['tower-floor-l', 'tower-floor-c', 'tower-floor-r', 'tower-front-r', 'tower-desk-side', 'tower-desk-back', 'tower-elev', 'tower-console', 'tower-stair'],
    pairs: ['tower-pair-1', 'tower-pair-2', 'tower-pair-3'],
    routes: ['lane-front', 'lane-mid'],
  },
  docks: {
    name: 'the quay road',
    stops: [{ x: 0, y: 1.7, z: 68.0 }, { x: 0, y: 1.7, z: 53.6 }, { x: 0, y: 1.7, z: 39.2 }],
    spots: ['dock-quay-l', 'dock-quay-c', 'dock-quay-r', 'dock-front-r', 'dock-lane-l', 'dock-lane-lm', 'dock-lane-c', 'dock-lane-r', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r'],
    pairs: ['dock-pair-1', 'dock-pair-2', 'dock-pair-3'],
    routes: ['lane-quay-front', 'lane-quay-mid', 'lane-yard', 'lane-rear'],
  },
  bridge: {
    name: 'the bridge deck',
    stops: [{ x: 0, y: 1.7, z: 61.1 }, { x: 0, y: 1.7, z: 41.9 }, { x: 0, y: 1.7, z: 22.7 }],
    spots: ['bridge-front-l', 'bridge-front-c', 'bridge-front-r', 'bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-l', 'bridge-end-r', 'bridge-gate'],
    pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
    routes: ['laneb-front', 'laneb-mid', 'laneb-deep', 'laneb-far'],
  },
  skyline: {
    name: 'the helipad deck',
    stops: [{ x: 0, y: 10.0, z: 56.8 }, { x: 0, y: 10.0, z: 41.2 }, { x: 0, y: 10.0, z: 25.6 }],
    spots: ['sky-deck-l', 'sky-deck-c', 'sky-deck-r', 'sky-pad-l', 'sky-pad-r', 'sky-vent-1', 'sky-vent-2', 'sky-van', 'sky-bridge-l', 'sky-bridge-r'],
    pairs: ['sky-pair-1', 'sky-pair-2'],
    routes: ['sky-lane-front', 'sky-lane-mid', 'sky-lane-back'],
  },
  bazaar: {
    name: 'the bazaar lane',
    stops: [{ x: 0, y: 1.7, z: 56.5 }, { x: 0, y: 1.7, z: 39.7 }, { x: 0, y: 1.7, z: 22.9 }],
    spots: ['baz-lantern-l', 'baz-lantern-r', 'baz-noodle-l', 'baz-noodle-r', 'baz-gate-c', 'baz-gate-l', 'baz-gate-r', 'baz-tea-l', 'baz-tea-r', 'baz-deep-c', 'baz-stalltop-r'],
    pairs: ['baz-pair-1', 'baz-pair-2', 'baz-pair-3'],
    routes: ['baz-lane-front', 'baz-lane-mid', 'baz-lane-back', 'baz-lane-side'],
  },
  metro: {
    name: 'the concourse floor',
    stops: [{ x: 0, y: 1.7, z: 54.5 }, { x: 0, y: 1.7, z: 37.7 }, { x: 0, y: 1.7, z: 20.9 }],
    spots: ['met-floor-l', 'met-floor-c', 'met-floor-r', 'met-door-l', 'met-door-r', 'met-board-c', 'met-board-l', 'met-board-r', 'met-kiosk-l', 'met-kiosk-r'],
    pairs: ['met-pair-1', 'met-pair-2', 'met-pair-3'],
    routes: ['met-lane-front', 'met-lane-mid', 'met-lane-back', 'met-lane-centre'],
  },
};
for (const id of Object.keys(LOCATION_ROADS)) {
  if (LOCATIONS[id]) LOCATIONS[id].road = Object.assign({ look: LOCATIONS[id].look }, LOCATION_ROADS[id]);
}

// ---------- Virtua Cop arcade stage layout ----------
// A dedicated street stage, not the sniper districts: a road with storefronts
// on both sides, real cover props (cars, crates, barriers, skips), three rail
// camera scenes, and enemies authored to pop up from behind the cover pieces.
const VCOP_SCENES = [
  { cam: { x: 0.0, y: 1.65, z: 30.0 }, look: { x: 0.0, y: 1.45, z: 8.0 } },
  { cam: { x: 2.4, y: 1.62, z: 12.0 }, look: { x: -1.4, y: 1.45, z: -8.0 } },
  { cam: { x: -2.0, y: 1.62, z: -5.0 }, look: { x: 1.0, y: 1.45, z: -24.0 } },
];
const VCOP_RAIL_CTRL = [
  { x: 1.9, y: 1.9, z: 21.5 },
  { x: -0.6, y: 1.9, z: 3.5 },
];
const VCOP_COVERS = [
  // section 0
  { scene: 0, kind: 'car', x: -3.2, z: 16.2, rot: 0.12, group: 'vc-car' },
  { scene: 0, kind: 'crates', x: 3.1, z: 13.2, rot: -0.15, group: 'vc-crates' },
  { scene: 0, kind: 'barrier', x: 0.4, z: 8.8, rot: 0.05, group: 'vc-barrier' },
  { scene: 0, kind: 'dumpster', x: -4.4, z: 7.2, rot: 0.1, group: 'vc-skip' },
  // section 1
  { scene: 1, kind: 'car', x: -3.3, z: 0.0, rot: 0.1, group: 'vc-car' },
  { scene: 1, kind: 'crates', x: 1.2, z: -3.8, rot: 0.2, group: 'vc-crates' },
  { scene: 1, kind: 'barrier', x: -0.8, z: -8.8, rot: -0.05, group: 'vc-barrier' },
  { scene: 1, kind: 'dumpster', x: 4.0, z: -7.0, rot: -0.15, group: 'vc-skip' },
  // section 2
  { scene: 2, kind: 'car', x: 2.0, z: -14.2, rot: 0.06, group: 'vc-car' },
  { scene: 2, kind: 'crates', x: -3.2, z: -17.8, rot: -0.12, group: 'vc-crates' },
  { scene: 2, kind: 'barrier', x: 3.4, z: -20.4, rot: 0.04, group: 'vc-barrier' },
  { scene: 2, kind: 'dumpster', x: -0.4, z: -23.8, rot: 0.08, group: 'vc-skip' },
];
const VCOP_CIV_POS = [
  { scene: 0, x: -7.9, z: 19.5 }, { scene: 0, x: 7.8, z: 17.0 }, { scene: 0, x: -8.1, z: 12.0 }, { scene: 0, x: 8.2, z: 9.5 }, { scene: 0, x: -7.2, z: 4.2 }, { scene: 0, x: 7.4, z: 2.0 },
  { scene: 1, x: -8.0, z: 2.5 }, { scene: 1, x: 8.1, z: -0.5 }, { scene: 1, x: -7.6, z: -4.5 }, { scene: 1, x: 7.9, z: -6.5 }, { scene: 1, x: -8.2, z: -11.0 }, { scene: 1, x: 7.2, z: -11.5 },
  { scene: 2, x: -6.9, z: -14.6 }, { scene: 2, x: 8.1, z: -15.5 }, { scene: 2, x: -7.5, z: -20.5 }, { scene: 2, x: 7.8, z: -22.0 }, { scene: 2, x: -8.0, z: -26.0 }, { scene: 2, x: 7.6, z: -27.5 },
];
const VCOP_PAIRS = [
  { id: 'vc-pair-1', x: -5.9, z: 19.3, faceY: 0.25, group: 'vc-open' },
  { id: 'vc-pair-2', x: 6.0, z: 18.2, faceY: -0.25, group: 'vc-open' },
  { id: 'vc-pair-3', x: -6.4, z: 14.0, faceY: 0.2, group: 'vc-open' },
];
const VCOP_LABELS = {
  'vc-car': 'behind a car', 'vc-crates': 'behind crates', 'vc-barrier': 'behind a barrier',
  'vc-skip': 'behind a skip', 'vc-sidewalk': 'on the sidewalk', 'vc-open': 'in the open street',
};
function makeVcopLayout() {
  const enemySpots = VCOP_COVERS.map((c, i) => {
    const sc = VCOP_SCENES[c.scene];
    const dx = c.x - sc.cam.x, dz = c.z - sc.cam.z;
    const len = Math.hypot(dx, dz) || 1;
    const back = c.kind === 'car' ? 2.05 : c.kind === 'dumpster' ? 1.55 : 1.45;
    const ex = c.x + (dx / len) * back;
    const ez = c.z + (dz / len) * back;
    return {
      id: `vc-enemy-${i + 1}`, group: c.group, place: VCOP_LABELS[c.group], x: ex, y: 0, z: ez,
      faceY: Math.atan2(sc.cam.x - ex, sc.cam.z - ez), scene: c.scene,
    };
  });
  // Keep civilians out of firing lanes: no sidewalk spot may sit in a straight
  // line behind a gunman's cover spot as seen from that section's camera.
  const civBehindEnemy = (scene, x, z) => {
    const sc = VCOP_SCENES[scene];
    for (const e of enemySpots) {
      if (e.scene !== scene) continue;
      const vx = e.x - sc.cam.x, vz = e.z - sc.cam.z;
      const el = Math.hypot(vx, vz) || 1;
      const ux = vx / el, uz = vz / el;
      const cx = x - sc.cam.x, cz = z - sc.cam.z;
      const along = cx * ux + cz * uz;
      if (along <= el + 0.8) continue;
      const lateral = Math.abs(cx * uz - cz * ux);
      if (lateral < 1.15) return true;
    }
    return false;
  };
  const civSpots = VCOP_CIV_POS.filter((p) => !civBehindEnemy(p.scene, p.x, p.z)).map((p, i) => {
    const sc = VCOP_SCENES[p.scene];
    return {
      id: `vc-civ-${i + 1}`, group: 'vc-sidewalk', place: VCOP_LABELS['vc-sidewalk'],
      x: p.x, y: 0, z: p.z, faceY: Math.atan2(sc.cam.x - p.x, sc.cam.z - p.z), scene: p.scene,
    };
  });
  const pairs = VCOP_PAIRS.map((p) => ({ id: p.id, group: p.group, place: VCOP_LABELS[p.group], x: p.x, y: 0, z: p.z, faceY: p.faceY }));
  return {
    name: 'the arcade street', fov: VCOP_FOV,
    scenes: VCOP_SCENES.map((s) => ({ cam: { ...s.cam }, look: { ...s.look } })),
    railCtrl: VCOP_RAIL_CTRL.map((c) => ({ ...c })),
    covers: VCOP_COVERS.map((c) => ({ ...c })),
    enemySpots, civSpots, spots: enemySpots.concat(civSpots),
    pairs, routes: [], labels: VCOP_LABELS,
    roadHalf: 5.2, sidewalkEdge: 10.2, zNear: 42, zFar: -36,
  };
}
export const VCOP_LAYOUT = makeVcopLayout();
export const SPOTS = AVENUE_SPOTS; // legacy alias

// ---------- world scaling (all locations 4.5x so targets are 100m+) ----------
export function scaleAllLocations(factor) {
  for (const locId of Object.keys(LOCATIONS)) {
    const loc = LOCATIONS[locId];
    for (const s of loc.spots) { s.x *= factor; s.z *= factor; if (s.y) s.y *= factor; }
    for (const p of loc.pairs) { p.x *= factor; p.z *= factor; if (p.y) p.y *= factor; }
    for (const rt of loc.routes) {
      if (rt.x != null) rt.x *= factor;
      if (rt.z != null) rt.z *= factor;
      rt.min *= factor; rt.max *= factor;
    }
    if (loc.cam) { loc.cam.x *= factor; loc.cam.y *= factor; loc.cam.z *= factor; }
    if (loc.look) { loc.look.x *= factor; loc.look.y *= factor; loc.look.z *= factor; }
    for (const v of loc.vantages) {
      v.cam.x *= factor; v.cam.y *= factor; v.cam.z *= factor;
      v.look.x *= factor; v.look.y *= factor; v.look.z *= factor;
    }
    if (loc.road) {
      for (const st of loc.road.stops) { st.x *= factor; st.y *= factor; st.z *= factor; }
    }
  }
}

// ---------- story stages ----------
export const STAGES = [
  {
    id: 'ambush', location: 'avenue', tag: 'STAGE 1', title: 'the ambush', place: 'Orchard Road',
    weathers: ['drizzle', 'clear', 'storm'],
    storyIn: '03:00. The Mayor\'s convoy was hit on Orchard Road. Armed gunmen are moving through the crowd with the First Family. Clear the street, wave by wave, and leave the civilians alone.',
    storyOut: 'The Broker is down and the Mayor\'s daughter is safe. The rest of the kidnappers have holed up on the roof of Hotel Vesper with the Mayor\'s wife.',
    waves: [
      { gunmen: 3, boss: 0, subboss: 0, civilians: 24, hostage: false, contract: true, scenario: 'contract', time: 96 },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 20, hostage: true, captors: 2, contract: false, scenario: 'rescue', time: 104 },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 22, hostage: false, contract: true, scenario: 'boss', time: 112 },
    ],
    note: 'targets carry rifles. bystanders are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'standoff', location: 'rooftop', tag: 'STAGE 2', title: 'the rooftop standoff', place: 'Hotel Vesper roof',
    weathers: ['drizzle', 'rain', 'clear'],
    storyIn: 'Hotel Vesper, rooftop garden. The Warden is holding the Mayor\'s wife hostage beside the pool. Take down his men, then the Warden, and keep the kneeling hostage out of your sights.',
    storyOut: 'The Warden falls and the Mayor\'s wife is freed. The mastermind, Monica, has barricaded herself at the top of Vesper Tower with the Mayor.',
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 18, hostage: true, captors: 2, contract: false, scenario: 'rescue', time: 96 },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 15, hostage: true, captors: 2, contract: true, scenario: 'rescue', time: 104 },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 15, hostage: true, captors: 2, contract: false, scenario: 'boss', time: 112 },
    ],
    note: 'targets carry rifles. do not hit bystanders or the kneeling hostage. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'tower', location: 'tower', tag: 'STAGE 3', title: 'the last floor', place: 'Vesper Tower atrium',
    weathers: ['clear', 'storm', 'rain'],
    storyIn: 'The penthouse atrium of Vesper Tower. Monica\'s guards hold the floor, the mezzanine and the gallery. Work up through the atrium, take her down, and stop the Baron before he slips away.',
    storyOut: 'Monica is down and the Mayor walks free. But the Baron, the money behind the kidnapping, is already running for the harbour with the ransom.',
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 22, hostage: false, contract: true, scenario: 'contract', time: 96 },
      { gunmen: 3, boss: 0, subboss: 1, civilians: 19, hostage: false, bomb: true, bombTime: 42, contract: false, scenario: 'bomb', time: 104 },
      { gunmen: 4, boss: 1, subboss: 0, civilians: 17, hostage: false, contract: true, scenario: 'boss', time: 112 },
    ],
    note: 'targets carry rifles. residents are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'docks', location: 'docks', tag: 'STAGE 4', title: 'the dry docks', place: 'Vesper Docks',
    weathers: ['rain', 'clear', 'storm'],
    storyIn: 'Vesper Docks, Pier 9. The Baron\'s crew is loading the ransom onto a freighter and his captain, Mako, holds the container yard. Clear the quay, wave by wave, and stop the shipment.',
    storyOut: 'Mako\'s crew is down and the freighter is pinned to the quay. The Baron slips out along the old bridge with the last of the money.',
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 26, hostage: true, captors: 2, contract: false, scenario: 'rescue', time: 96 },
      { gunmen: 3, boss: 0, subboss: 1, civilians: 22, hostage: false, bomb: true, bombTime: 40, contract: false, scenario: 'bomb', time: 104 },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 24, hostage: true, captors: 2, contract: false, scenario: 'boss', time: 112 },
    ],
    note: 'targets carry rifles. dockhands are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'crossing', location: 'bridge', tag: 'STAGE 5', title: 'the crossing', place: 'Vesper Bridge',
    storyIn: 'The Baron is in a convoy crossing the Vesper Bridge. Every lane is covered. Cut through his outriders, take the Baron down in his armoured suit, and end the night on the bridge.',
    storyOut: 'The Baron is down on the bridge and the ransom is recovered — but his briefcase and pilot lift off from the harbour rooftop before the smoke clears. The trail runs from the skyline into the Lotus Bazaar and down to the last train at Vesper Central.',
    weathers: ['drizzle', 'storm', 'clear'],
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 22, hostage: false, contract: true, scenario: 'contract', time: 96 },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 18, hostage: true, captors: 2, contract: false, scenario: 'rescue', time: 104 },
      { gunmen: 4, boss: 1, subboss: 0, civilians: 17, hostage: false, bomb: true, bombTime: 38, contract: false, scenario: 'bomb', time: 112 },
    ],
    note: 'targets carry rifles. commuters are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'skyline', location: 'skyline', tag: 'STAGE 6', title: 'the skyline run', place: 'Vesper Skyline · helicopter',
    storyIn: '04:10. The Baron\'s briefcase is escaping across the rooftop district by helicopter. You are in the spotter helicopter above the harbour — hover over the heli-decks, scan the rooftop plants and bring the flight down.',
    storyOut: 'The briefcase is on the ground and the Pilot is down. The money trail dives into the lantern-lit stalls of the Lotus Bazaar.',
    weathers: ['clear', 'rain', 'storm'],
    waves: [
      { gunmen: 5, boss: 0, subboss: 0, sniper: 0, civilians: 22, hostage: false, contract: false, scenario: 'airstrike', time: 98 },
      { gunmen: 4, boss: 0, subboss: 0, sniper: 1, civilians: 18, hostage: false, contract: false, scenario: 'duel', time: 106 },
      { gunmen: 4, boss: 1, subboss: 0, sniper: 0, civilians: 18, hostage: false, contract: true, scenario: 'boss', time: 114 },
    ],
    note: 'airborne nest: follow the scope across the rooftop decks. the sniper takes longer to line up but warns you with a DANGER marker — drop the sniper first.',
  },
  {
    id: 'bazaar', location: 'bazaar', tag: 'STAGE 7', title: 'the lotus bazaar', place: 'Lotus Bazaar',
    storyIn: '04:40. The ransom trail runs through Lotus Bazaar, where Madame Lotus is buying silence with the city\'s last cash. Work through the lanterns and night-market stalls and take her down.',
    storyOut: 'Madame Lotus falls among the lanterns. The last of the money is boarding the midnight train at Vesper Central.',
    weathers: ['rain', 'storm', 'drizzle'],
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 28, hostage: false, contract: true, scenario: 'contract', time: 98 },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 20, hostage: true, captors: 2, contract: false, scenario: 'rescue', time: 106 },
      { gunmen: 4, boss: 1, subboss: 0, civilians: 22, hostage: false, bomb: true, bombTime: 44, contract: false, scenario: 'boss', time: 114 },
    ],
    note: 'lantern light hides faces: read the brief before firing. watch the charge timer while the boss is moving.',
  },
  {
    id: 'metro', location: 'metro', tag: 'STAGE 8', title: 'the last train', place: 'Vesper Central',
    storyIn: '05:15. Vesper Central, the last train. The Conductor is holding the platform with the ransom on board. End the night under the departure board.',
    storyOut: 'The Conductor is down on the platform, the station charge is dead and the ransom is recovered. From Orchard Road to Vesper Central, the city finally exhales.',
    weathers: ['storm', 'rain', 'clear'],
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, sniper: 0, civilians: 22, hostage: true, captors: 2, contract: true, scenario: 'rescue', time: 98 },
      { gunmen: 4, boss: 0, subboss: 1, sniper: 1, civilians: 18, hostage: false, contract: false, scenario: 'duel', time: 106 },
      { gunmen: 5, boss: 1, subboss: 0, sniper: 0, civilians: 16, hostage: false, bomb: true, bombTime: 40, contract: false, scenario: 'boss', time: 116 },
    ],
    note: 'the last platform: protect the hostage, out-duel the train-roof sniper, then stop the Conductor and kill the charge.',
  },
  {
    id: 'violet-hour', location: 'avenue', tag: 'STAGE 9', title: 'the violet hour', place: 'Orchard Road · after the rain',
    storyIn: '03:40. Orchard Road has gone quiet under a second wave of gunmen. Someone is cleaning up the witnesses — hold the street and pull the last of them out of the neon.',
    storyOut: 'The violet hour breaks over an empty avenue. The Curator\'s ledger points across town to a locked ballroom on the top floor.',
    weathers: ['clear', 'rain', 'drizzle'],
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 24, hostage: true, captors: 2, contract: false, scenario: 'rescue', time: 98 },
      { gunmen: 4, boss: 0, subboss: 1, sniper: 1, civilians: 19, hostage: false, contract: false, scenario: 'duel', time: 106 },
      { gunmen: 4, boss: 1, subboss: 0, civilians: 20, hostage: false, bomb: true, bombTime: 40, contract: true, scenario: 'boss', time: 114 },
    ],
    note: 'hold the avenue: free the hostage, drop the balcony sniper and the sub-boss, then take the Curator and kill the charge.',
  },
  {
    id: 'blackout', location: 'rooftop', tag: 'STAGE 10', title: 'blackout on the roof', place: 'Hotel Vesper roof · lights out',
    storyIn: 'A power cut swallows the Hotel Vesper rooftop garden. The pool is dark, the bar is darker, and the Warden\'s second crew is using the blackout to move a charge into place.',
    storyOut: 'The lights stutter back on over a quiet pool. The Matron is down and the charge is cold; a skybridge signal blinks from the tower next door.',
    weathers: ['storm', 'clear', 'rain'],
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 16, hostage: false, bomb: true, bombTime: 38, contract: false, scenario: 'bomb', time: 98 },
      { gunmen: 4, boss: 0, subboss: 1, sniper: 1, civilians: 15, hostage: false, contract: false, scenario: 'duel', time: 106 },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 14, hostage: true, captors: 2, contract: false, scenario: 'boss', time: 114 },
    ],
    note: 'the rooftop is dark: kill the charge, out-duel the sniper and sub-boss, then take the Matron without hitting the hostage.',
  },
  {
    id: 'gala', location: 'tower', tag: 'STAGE 11', title: 'the gala', place: 'Vesper Tower · the gala',
    storyIn: 'The penthouse atrium is dressed for a gala that never started. The Magician\'s people hold the gallery and the mezzanine, with a guest kneeling on the marble and a charge under the bar.',
    storyOut: 'The gala ends in glass and neon. The Magician is down; a ledger on the bar names the Inspector waiting at the last platform.',
    weathers: ['rain', 'storm', 'clear'],
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 22, hostage: true, captors: 2, contract: false, scenario: 'rescue', time: 98 },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 19, hostage: false, contract: true, scenario: 'contract', time: 106 },
      { gunmen: 4, boss: 1, subboss: 0, civilians: 17, hostage: false, bomb: true, bombTime: 42, contract: false, scenario: 'boss', time: 114 },
    ],
    note: 'the gala floor: protect the hostage, find the hidden contract among the guests, then drop the Magician and kill the charge.',
  },
  {
    id: 'last-call', location: 'metro', tag: 'STAGE 12', title: 'last call', place: 'Vesper Central · last call',
    storyIn: 'The departure board has gone blank. The Inspector is sweeping Vesper Central for the last witnesses, and a second charge is ticking somewhere under the platform.',
    storyOut: 'The Inspector falls under the empty departure board. The last train pulls out with nobody on it, and the night finally lets go.',
    weathers: ['drizzle', 'rain', 'storm'],
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 24, hostage: false, contract: true, scenario: 'contract', time: 98 },
      { gunmen: 4, boss: 0, subboss: 1, sniper: 1, civilians: 18, hostage: false, contract: false, scenario: 'duel', time: 106 },
      { gunmen: 4, boss: 1, subboss: 0, civilians: 16, hostage: true, captors: 2, bomb: true, bombTime: 40, contract: false, scenario: 'boss', time: 116 },
    ],
    note: 'last call: find the hidden contract, drop the train-roof sniper, then take the Inspector while protecting the hostage and killing the charge.',
  },
];
// The full mission pool. A run draws RUN_STAGES of these in a seed-shuffled
// order, so the city route and which missions show up change every watch.
STAGES.push(...NEW_STAGES);
export const STAGE_POOL = STAGES;
export const STAGE_COUNT = RUN_STAGES;
export function runStageOrder(seed) {
  const r = mulberry32(((seed >>> 0) ^ 0x51a6e5c3) >>> 0);
  // Draw districts without replacement before picking a mission variant.
  const byDistrict=new Map();
  STAGES.forEach((stage,i)=>{
    if(!byDistrict.has(stage.location))byDistrict.set(stage.location,[]);
    byDistrict.get(stage.location).push(i);
  });
  const idx=shuffle([...byDistrict.values()],r).map(group=>group[Math.floor(r()*group.length)]);
  return idx.slice(0, RUN_STAGES);
}
// Each mission is a four-area route across the city: the stage's home district
// plus three other districts, each with its own scene and vantage. The low and
// high roads take disjoint triples after the home area; the camera turns and
// walks automatically between areas.
export function stageRoute(seed, poolIndex, homeLoc, road) {
  const home = LOCATIONS[homeLoc] ? homeLoc : 'avenue';
  const others = Object.keys(LOCATIONS).filter((id) => id !== home && !LOCATIONS[id].testOnly);
  const r = mulberry32((((seed >>> 0) ^ Math.imul(poolIndex + 1, 0x85ebca6b) ^ 0x2f6e2b1)) >>> 0);
  shuffle(others, r);
  const offset = road === 'b' ? 3 : 0;
  const picks = [0, 1, 2].map((k) => others[(offset + k) % others.length]);
  const locs = [home, ...picks];
  return {
    location: home,
    locations: locs,
    titles: locs.map((id) => LOCATIONS[id].title),
    districts: locs.map((id) => LOCATIONS[id].title),
  };
}

export const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- helpers ----------
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function round1(v) { return Math.round(v * 10) / 10; }
export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(arr, r) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
  }
  return arr;
}
export function randomSeed() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 4; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return s;
}

export function targetLabel(cast) {
  return describeAppearance(cast).label;
}

export function rankForScore(score) {
  if (score >= 25000) return { rank: 'S', comment: 'a legend of the avenue' };
  if (score >= 17500) return { rank: 'A', comment: 'clean work' };
  if (score >= 11600) return { rank: 'B', comment: 'not bad at all' };
  if (score >= 6300) return { rank: 'C', comment: 'a little rusty' };
  return { rank: 'D', comment: 'the avenue won tonight' };
}
