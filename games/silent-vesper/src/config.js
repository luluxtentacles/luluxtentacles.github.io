/* silent vesper - a 3D vaporwave arcade sniper in three.js (r170, MIT).
   Structured after Konami's Silent Scope: five story stages across five city
   districts (avenue, hotel rooftop, tower atrium, dry docks, bridge); each stage
   is three waves of armed gunmen, a sub-boss and a boss, and the nest shifts to a
   new vantage after every wave (fifteen vantages). Unlimited shots from a
   five-round magazine with auto-reload; lives (strikes), long wave clocks,
   enemies with their own aim clocks and DANGER indicators before they fire back,
   headshots drop armoured bosses in one, and a low/high road choice between stages.
   The docks and bridge skylines are seeded procedural city blocks adapted from
   Midnight Metropolis (MIT, github.com/omarjazaa/Midnight-metropolis).
   Characters are the Quaternius Ultimate Animated Character Pack (CC0), six
   web GLB models recoloured per person and animated by Three.js mixers. */
import * as THREE from 'three';

// ---------- constants ----------
export const WAVES_PER_STAGE = 3;
export const MAX_STRIKES = 3;
export const MAG_SIZE = 5;
export const RELOAD_TIME = 0.95;
export const ZOOM_MIN = 1.8, ZOOM_MAX = 7.0, ZOOM_DEFAULT = 3.0;
export const WORLD_SCALE = 1;      // authored in real metres; vantages sit 80-160m out
export const CHAR_SCALE = 1;      // characters stay human-scale in the real-metre world
export const SHOT_SPEED = 600;   // metres per second — fast but visible for penetration effect
export const GRAVITY = 0;        // flat arcade trajectory: no bullet drop
export const WIND_F = 0;       // no wind drift: bullets fly dead straight
export const CONTRACT_NAMES = ['the Courier', 'the Fixer', 'the Accountant', 'the Lookout', 'the Boatswain', 'the Page', 'the Bagger', 'the Driver', 'the Clerk', 'the Night Porter'];
export const AIM_FIRST = { enemy: 10, subboss: 12, boss: 14 }; // seconds before a target's first shot
export const AIM_AGAIN = 5.5;   // re-aim after a target fires
export const DANGER_LEAD = 4.0;  // seconds of flashing DANGER warning before a shot
export const TIME_SCALE = 4;    // wave clocks run 4x the original budget
export const FOV_WIDE = 30;
export const TAU = Math.PI * 2;
export const CAM_V = new THREE.Vector3(0, 15.5, 27);
export const LOOK_V = new THREE.Vector3(0, 1.2, -9);
export const UP_V = new THREE.Vector3(0, 1, 0);

// ---------- cast ----------
export const CAST = [
  { id: 'a', hair: 'sandy',  hairHex: '#c9985c', jacket: 'purple',   jacketHex: '#7454d6', pants: '#2a2440', skin: '#e3b58e', model: 'Casual_Male.glb',   height: 1.80, garment: 'shirt' },
  { id: 'b', hair: 'blonde', hairHex: '#ecd28a', jacket: 'blue',     jacketHex: '#2e6ad8', pants: '#1c2644', skin: '#f0c9a5', model: 'Casual_Female.glb', height: 1.70, garment: 'shirt' },
  { id: 'c', hair: 'brown',  hairHex: '#5a3a24', jacket: 'charcoal', jacketHex: '#3a3844', pants: '#191923', skin: '#b98b66', model: 'Suit_Male.glb',     height: 1.82, garment: 'suit', shirtHex: '#e8e2d2', tieHex: '#241c2a' },
  { id: 'd', hair: 'blonde', hairHex: '#ecd28a', jacket: 'brown',    jacketHex: '#8a5a30', pants: '#3a2a1e', skin: '#d8a27a', model: 'Casual2_Female.glb', height: 1.70, garment: 'shirt' },
  { id: 'e', hair: 'brown',  hairHex: '#5a3a24', jacket: 'rust',     jacketHex: '#c25a28', pants: '#2b2420', skin: '#a87552', model: 'Casual2_Male.glb',  height: 1.78, garment: 'shirt' },
  { id: 'f', hair: 'pink',   hairHex: '#ff5fa2', jacket: 'yellow',   jacketHex: '#e8c23a', pants: '#332a48', skin: '#f0c6a0', model: 'Casual_Female.glb', height: 1.67, garment: 'shirt' },
  { id: 'g', hair: 'black',  hairHex: '#1c1620', jacket: 'lime',     jacketHex: '#9ad65a', pants: '#1d1f2b', skin: '#7a4f36', model: 'Casual3_Male.glb',  height: 1.83, garment: 'shirt' },
  { id: 'h', hair: 'green',  hairHex: '#4fe08a', jacket: 'amber',    jacketHex: '#e89a3c', pants: '#22303a', skin: '#d8a27a', model: 'Casual2_Male.glb',  height: 1.74, garment: 'shirt' },
];

export const ENEMY_CASTS = [
  { id: 'e1', hair: 'black',  hairHex: '#18141c', jacket: 'crimson',  jacketHex: '#a0283a', pants: '#15131c', skin: '#b98b66', model: 'Casual3_Male.glb', height: 1.82, garment: 'shirt' },
  { id: 'e2', hair: 'brown',  hairHex: '#3e2a1e', jacket: 'charcoal', jacketHex: '#2f2d3b', pants: '#1a1620', skin: '#a87552', model: 'Casual2_Male.glb', height: 1.79, garment: 'shirt' },
  { id: 'e3', hair: 'black',  hairHex: '#16141a', jacket: 'navy',     jacketHex: '#2b3f7c', pants: '#161a26', skin: '#d8a27a', model: 'Casual_Male.glb',   height: 1.84, garment: 'shirt' },
  { id: 'e4', hair: 'blonde', hairHex: '#e2c57a', jacket: 'burgundy', jacketHex: '#7a2238', pants: '#20141c', skin: '#e6bd97', model: 'Casual3_Male.glb', height: 1.78, garment: 'shirt' },
  { id: 'e5', hair: 'grey',   hairHex: '#b9bcc6', jacket: 'black',    jacketHex: '#22202a', pants: '#141218', skin: '#c99770', model: 'Casual2_Male.glb', height: 1.86, garment: 'shirt' },
  { id: 'e6', hair: 'brown',  hairHex: '#4a3222', jacket: 'olive',    jacketHex: '#55622f', pants: '#1c2018', skin: '#8a5a3c', model: 'Casual_Male.glb',   height: 1.80, garment: 'shirt' },
];

export const SUBBOSS_CAST = {
  id: 'sub', hair: 'black', hairHex: '#141018', jacket: 'black', jacketHex: '#2c2634',
  pants: '#16131c', skin: '#c99770', model: 'Suit_Male.glb', height: 1.88, garment: 'suit',
  shirtHex: '#8f8b9c', tieHex: '#7a1f2c',
};

export const BOSS_CASTS = [
  { id: 'broker', name: 'the Broker', hair: 'silver', hairHex: '#d6d9de', jacket: 'crimson', jacketHex: '#b31e3a', pants: '#17141c', skin: '#d8a27a', model: 'Suit_Male.glb', height: 1.91, garment: 'suit', shirtHex: '#201c26', tieHex: '#e6c15a' },
  { id: 'warden', name: 'the Warden', hair: 'ash',    hairHex: '#8e93a0', jacket: 'violet',  jacketHex: '#6b45c9', pants: '#17141c', skin: '#c99770', model: 'Suit_Male.glb', height: 1.93, garment: 'suit', shirtHex: '#1c1a26', tieHex: '#c9c9d6' },
  { id: 'monica', name: 'Monica',     hair: 'black',  hairHex: '#141018', jacket: 'gold',    jacketHex: '#d9a52e', pants: '#17141c', skin: '#e6b58e', model: 'Suit_Male.glb', height: 1.86, garment: 'suit', shirtHex: '#231d2a', tieHex: '#3a0f18' },
  { id: 'mako',   name: 'Captain Mako', hair: 'red',  hairHex: '#c94a3a', jacket: 'cobalt',  jacketHex: '#2f4f9e', pants: '#17141c', skin: '#c99770', model: 'Suit_Male.glb', height: 1.92, garment: 'suit', shirtHex: '#1c1a26', tieHex: '#e6c15a' },
  { id: 'baron',  name: 'the Baron',  hair: 'white',  hairHex: '#ece9e1', jacket: 'emerald', jacketHex: '#1f7a55', pants: '#17141c', skin: '#d8a27a', model: 'Suit_Male.glb', height: 1.94, garment: 'suit', shirtHex: '#1c1a26', tieHex: '#b31e3a' },
];

export const HOSTAGE_CAST = {
  id: 'hostage', hair: 'brown', hairHex: '#4a3222', jacket: 'grey', jacketHex: '#9a9aa6',
  pants: '#3c3c48', skin: '#e6bd97', model: 'Casual2_Female.glb', height: 1.66, garment: 'shirt',
};
export const HOSTAGE_CASTS = [
  HOSTAGE_CAST,
  { id: 'hostage2', hair: 'red', hairHex: '#c95a3a', jacket: 'teal', jacketHex: '#3f8f9c', pants: '#2a3440', skin: '#e6b58e', model: 'Casual_Female.glb', height: 1.64, garment: 'shirt' },
];

export const SCENARIO_INFO = {
  contract: { label: 'hidden contract', short: 'Find and eliminate the hidden contract', bonus: 'x1.00' },
  rescue: { label: 'hostage rescue', short: 'Drop the captors without hitting the hostage', bonus: '+500 rescue' },
  bomb: { label: 'bomb disarm', short: 'Defuse the planted charge before its countdown ends', bonus: '+400 defuse' },
  boss: { label: 'boss takedown', short: 'Take down the armoured boss with a clean headshot', bonus: 'boss bounty' },
  assault: { label: 'open assault', short: 'Clear every armed target', bonus: 'x1.15' },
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
  { id: 'balc-r2', group: 'balcony', place: 'elevated', x: 10.28, y: 8.8, z: -45.0, faceY: -Math.PI / 2 },
  { id: 'win-l1', group: 'window', place: 'elevated', x: -9.9, y: 5.4, z: -15.5, faceY: Math.PI / 2 },
  { id: 'win-r1', group: 'window', place: 'elevated', x: 9.9, y: 5.4, z: -9.4, faceY: -Math.PI / 2 },
  { id: 'win-r2', group: 'window', place: 'elevated', x: 9.9, y: 10.6, z: -24.8, faceY: -Math.PI / 2 },
  { id: 'win-l2', group: 'window', place: 'elevated', x: -9.9, y: 10.6, z: -44.6, faceY: Math.PI / 2 },
  { id: 'bridge-1', group: 'bridge', place: 'elevated', x: -3.4, y: 9.43, z: -30.5, faceY: 0 },
  { id: 'bridge-2', group: 'bridge', place: 'elevated', x: 2.8, y: 9.43, z: -30.5, faceY: 0 },
];
const AVENUE_PAIRS = [
  { id: 'pair-corner', group: 'corner', x: -7.1, y: 0, z: 11.9, faceY: 0.12 },
  { id: 'pair-arcade', group: 'arcade', x: 5.3, y: 0, z: 0.4, faceY: -0.1 },
  { id: 'pair-hotel', group: 'hotel', x: -6.9, y: 0, z: -24.0, faceY: 0.1 },
  { id: 'pair-plaza', group: 'plaza', x: 2.9, y: 0, z: -36.4, faceY: -0.1 },
  { id: 'pair-market', group: 'market', x: -5.9, y: 0, z: -51.2, faceY: 0.1 },
];
const AVENUE_ROUTES = [
  { id: 'lane-cross', axis: 'x', z: -11.6, min: -5.5, max: 5.5 },
  { id: 'lane-front', axis: 'x', z: 2.0, min: -5.5, max: 5.5 },
  { id: 'lane-centre', axis: 'z', x: 0.0, min: -24, max: -10 },
  { id: 'lane-plaza', axis: 'x', z: -33.0, min: -5.5, max: 5.5 },
  { id: 'lane-market', axis: 'x', z: -49.5, min: -5.5, max: 5.5 },
];

const ROOFTOP_SPOTS = [
  { id: 'roof-pool-w', group: 'pool', place: 'floor', x: -6.7, y: 0, z: -3.2, faceY: 1.2 },
  { id: 'roof-pool-e', group: 'pool', place: 'floor', x: 4.4, y: 0, z: -3.4, faceY: -1.2 },
  { id: 'roof-pool-s', group: 'pool', place: 'floor', x: -1.2, y: 0, z: 0.5, faceY: 0.1 },
  { id: 'roof-pool-n', group: 'pool', place: 'floor', x: -1.0, y: 0, z: -7.0, faceY: 0.05 },
  { id: 'roof-bar-1', group: 'bar', place: 'floor', x: -9.4, y: 0, z: -3.8, faceY: 0.55 },
  { id: 'roof-bar-2', group: 'bar', place: 'floor', x: -11.3, y: 0, z: -2.6, faceY: 0.75 },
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
  { id: 'tower-gal-c', group: 'gallery', place: 'elevated', x: 0.0, y: 8.0, z: -12.5, faceY: 0.05 },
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
  { id: 'dock-front-r', group: 'quay', place: 'street', x: 11.4, y: 0, z: 5.4, faceY: -0.5 },
  { id: 'dock-lane-l', group: 'lane', place: 'street', x: -10.2, y: 0, z: 4.0, faceY: 0.4 },
  { id: 'dock-lane-lm', group: 'lane', place: 'street', x: -13.0, y: 0, z: 2.0, faceY: 0.7 },
  { id: 'dock-lane-c', group: 'lane', place: 'street', x: 0.4, y: 0, z: 3.0, faceY: 0.0 },
  { id: 'dock-lane-r', group: 'lane', place: 'street', x: 4.6, y: 0, z: 3.3, faceY: -0.25 },
  { id: 'dock-lane-rr', group: 'lane', place: 'street', x: 13.0, y: 0, z: 4.4, faceY: -0.7 },
  { id: 'dock-rear-l', group: 'rear', place: 'street', x: -3.6, y: 0, z: -11.2, faceY: 0.15 },
  { id: 'dock-rear-c', group: 'rear', place: 'street', x: 1.4, y: 0, z: -11.6, faceY: 0.0 },
  { id: 'dock-rear-r', group: 'rear', place: 'street', x: 5.0, y: 0, z: -11.0, faceY: -0.15 },
  { id: 'dock-ledge', group: 'dock', place: 'elevated', x: -11.0, y: 1.2, z: -12.3, faceY: 0.35 },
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

// Each stage moves the nest across the city after every wave, the way Silent Scope
// cuts to a fresh vantage after a run of kills. Spot/pair/route ids below were probed
// for on-screen projection and line of sight from each camera.
export const GROUP_LABELS = {
  avenue: { corner: 'the corner', arcade: 'the arcade front', cross: 'the crosswalk', hotel: 'the hotel steps', plaza: 'the plaza', market: 'the market row', balcony: 'a balcony', window: 'a lit window', bridge: 'the skybridge', walk: 'on the move' },
  rooftop: { pool: 'the pool', bar: 'the bar', cabana: 'the cabanas', lounge: 'the lounge', rear: 'the rear walk', elevator: 'the glass elevator', vip: 'the VIP terrace', walk: 'on the move' },
  tower: { floor: 'the floor', desk: 'the executive desk', elevator: 'the elevator', console: 'the console bar', stair: 'the stair', mezzanine: 'the mezzanine', gallery: 'the upper gallery', walk: 'on the move' },
  docks: { quay: 'the quay', lane: 'the loading lane', rear: 'the warehouse wall', dock: 'the loading dock', container: 'a container stack', walk: 'on the move' },
  bridge: { front: 'the bridge mouth', walkway: 'the sidewalk', lane: 'the roadway', deep: 'mid-bridge', far: 'the far span', elevated: 'the stalled van', perch: 'a truss perch', walk: 'on the move' },
};

export const LOCATIONS = {
  avenue: {
    title: 'Neon Mile', cam: { x: 0, y: 20, z: 105 }, look: { x: 0, y: 1.2, z: -18 },
    spots: AVENUE_SPOTS, pairs: AVENUE_PAIRS, routes: AVENUE_ROUTES,
    vantages: [
      { name: 'the corner roof', cam: { x: 0, y: 20, z: 105 }, look: { x: 0, y: 1.2, z: -18 },
        spots: ['arcade-l', 'arcade-r', 'cross-1', 'cross-2', 'hotel-l', 'hotel-r', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'market-r', 'balc-l1', 'balc-r1', 'balc-l2', 'balc-r2', 'win-l1', 'win-r1', 'win-r2', 'bridge-1', 'bridge-2'],
        pairs: ['pair-arcade', 'pair-hotel', 'pair-plaza', 'pair-market'],
        routes: ['lane-cross', 'lane-front', 'lane-centre', 'lane-plaza', 'lane-market'] },
      { name: 'the arcade roof', cam: { x: -7.5, y: 18, z: 100 }, look: { x: 2.0, y: 1.2, z: -16 },
        spots: ['arcade-r', 'cross-1', 'cross-2', 'hotel-r', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'market-r', 'balc-l1', 'balc-r1', 'balc-l2', 'balc-r2', 'win-r1', 'win-r2', 'bridge-1', 'bridge-2'],
        pairs: ['pair-arcade', 'pair-plaza', 'pair-market'],
        routes: ['lane-cross', 'lane-centre', 'lane-plaza', 'lane-market'] },
      { name: 'the hotel ledge', cam: { x: 7.5, y: 18, z: 96 }, look: { x: -2.0, y: 1.2, z: -18 },
        spots: ['cross-1', 'cross-2', 'hotel-l', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'market-r', 'balc-r1', 'balc-l2', 'balc-r2', 'win-l1', 'win-r1', 'win-l2', 'bridge-1', 'bridge-2'],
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
        routes: ['lane-pool-east', 'lane-rear', 'lane-pool-south'] },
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
        spots: ['dock-quay-l', 'dock-quay-c', 'dock-quay-r', 'dock-front-r', 'dock-lane-l', 'dock-lane-lm', 'dock-lane-c', 'dock-lane-r', 'dock-lane-rr', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r', 'dock-top-lr', 'dock-top-rr', 'dock-top-lm', 'dock-top-rm'],
        pairs: ['dock-pair-1', 'dock-pair-2', 'dock-pair-3'],
        routes: ['lane-quay-front', 'lane-quay-mid', 'lane-yard', 'lane-rear'] },
      { name: 'the pilot boat', cam: { x: -9, y: 11, z: 78 }, look: { x: 2.5, y: 1.2, z: -7 },
        spots: ['dock-quay-r', 'dock-front-r', 'dock-lane-c', 'dock-lane-r', 'dock-lane-rr', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r', 'dock-top-lr', 'dock-top-rr', 'dock-top-lm', 'dock-top-rm'],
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
        spots: ['bridge-front-l', 'bridge-front-c', 'bridge-front-r', 'bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-l', 'bridge-end-r', 'bridge-gate', 'bridge-van', 'bridge-perch-l', 'bridge-perch-r'],
        pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
        routes: ['laneb-front', 'laneb-deep', 'laneb-far'] },
      { name: 'the west walk', cam: { x: -4.0, y: 7.8, z: 82 }, look: { x: 1.4, y: 1.5, z: -10 },
        spots: ['bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-l', 'bridge-end-r', 'bridge-gate', 'bridge-van', 'bridge-perch-r'],
        pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
        routes: ['laneb-deep', 'laneb-far'] },
      { name: 'the east walk', cam: { x: 4.0, y: 7.8, z: 82 }, look: { x: -1.4, y: 1.5, z: -10 },
        spots: ['bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-l', 'bridge-end-r', 'bridge-gate', 'bridge-van', 'bridge-perch-l'],
        pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
        routes: ['laneb-mid', 'laneb-deep', 'laneb-far'] },
    ],
  },
};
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
  }
}

// ---------- story stages ----------
export const STAGES = [
  {
    id: 'ambush', location: 'avenue', tag: 'STAGE 1', title: 'the ambush', place: 'Neon Mile',
    storyIn: '03:00. The Mayor\'s convoy was hit on the Neon Mile. Armed gunmen are moving through the crowd with the First Family. Clear the street, wave by wave, and leave the civilians alone.',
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
    storyOut: 'The Baron is down on the bridge and the ransom is recovered. From the Neon Mile to the harbour, the whole city is quiet until morning.',
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 22, hostage: false, contract: true, scenario: 'contract', time: 96 },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 18, hostage: true, captors: 2, contract: false, scenario: 'rescue', time: 104 },
      { gunmen: 4, boss: 1, subboss: 0, civilians: 17, hostage: false, bomb: true, bombTime: 38, contract: false, scenario: 'bomb', time: 112 },
    ],
    note: 'targets carry rifles. commuters are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
];
export const STAGE_COUNT = STAGES.length;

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
  return `${cast.hair} hair, ${cast.jacket} ${cast.garment || 'shirt'}`;
}

export function rankForScore(score) {
  if (score >= 25000) return { rank: 'S', comment: 'a legend of the avenue' };
  if (score >= 17500) return { rank: 'A', comment: 'clean work' };
  if (score >= 11600) return { rank: 'B', comment: 'not bad at all' };
  if (score >= 6300) return { rank: 'C', comment: 'a little rusty' };
  return { rank: 'D', comment: 'the avenue won tonight' };
}
