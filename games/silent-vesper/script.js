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
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

// ---------- constants ----------
export const WAVES_PER_STAGE = 3;
export const MAX_STRIKES = 3;
export const MAG_SIZE = 5;
const RELOAD_TIME = 0.95;
export const ZOOM_MIN = 1.6, ZOOM_MAX = 4.6, ZOOM_DEFAULT = 2.4;
export const WORLD_SCALE = 5;      // scale factor for the world — makes all distances 5x so targets are 100m+
export const SHOT_SPEED = 240;   // metres per second
export const GRAVITY = 0;        // flat arcade trajectory: no bullet drop
export const WIND_F = 0.5;       // drift metres per (m/s wind * second in flight)
export const CONTRACT_NAMES = ['the Courier', 'the Fixer', 'the Accountant', 'the Lookout', 'the Boatswain', 'the Page', 'the Bagger', 'the Driver', 'the Clerk', 'the Night Porter'];
export const AIM_FIRST = { enemy: 10, subboss: 12, boss: 14 }; // seconds before a target's first shot
export const AIM_AGAIN = 5.5;   // re-aim after a target fires
export const DANGER_LEAD = 4.0;  // seconds of flashing DANGER warning before a shot
export const TIME_SCALE = 4;    // wave clocks run 4x the original budget
const FOV_WIDE = 46;
const TAU = Math.PI * 2;
const CAM_V = new THREE.Vector3(0, 15.5, 27);
const LOOK_V = new THREE.Vector3(0, 1.2, -9);
const UP_V = new THREE.Vector3(0, 1, 0);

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

// ---------- location layouts ----------
const AVENUE_SPOTS = [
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
  { id: 'win-l1', group: 'window', place: 'elevated', x: -10.42, y: 5.4, z: -15.5, faceY: Math.PI / 2 },
  { id: 'win-r1', group: 'window', place: 'elevated', x: 10.42, y: 5.4, z: -9.4, faceY: -Math.PI / 2 },
  { id: 'win-r2', group: 'window', place: 'elevated', x: 10.42, y: 10.6, z: -24.8, faceY: -Math.PI / 2 },
  { id: 'win-l2', group: 'window', place: 'elevated', x: -10.42, y: 10.6, z: -44.6, faceY: Math.PI / 2 },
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
    title: 'Neon Mile', cam: { x: 0, y: 15.5, z: 27 }, look: { x: 0, y: 1.2, z: -9 },
    spots: AVENUE_SPOTS, pairs: AVENUE_PAIRS, routes: AVENUE_ROUTES,
    vantages: [
      { name: 'the corner roof', cam: { x: 0, y: 15.5, z: 27 }, look: { x: 0, y: 1.2, z: -9 },
        spots: ['arcade-l', 'arcade-r', 'cross-1', 'cross-2', 'hotel-l', 'hotel-r', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'market-r', 'balc-l1', 'balc-r1', 'balc-l2', 'balc-r2', 'win-l1', 'win-r1', 'win-r2', 'bridge-1', 'bridge-2'],
        pairs: ['pair-arcade', 'pair-hotel', 'pair-plaza', 'pair-market'],
        routes: ['lane-cross', 'lane-front', 'lane-centre', 'lane-plaza', 'lane-market'] },
      { name: 'the arcade roof', cam: { x: -7.5, y: 13.8, z: 12.5 }, look: { x: 2.0, y: 1.2, z: -17 },
        spots: ['arcade-r', 'cross-1', 'cross-2', 'hotel-r', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'market-r', 'balc-l1', 'balc-r1', 'balc-l2', 'balc-r2', 'win-r1', 'win-r2', 'bridge-1', 'bridge-2'],
        pairs: ['pair-arcade', 'pair-plaza', 'pair-market'],
        routes: ['lane-cross', 'lane-centre', 'lane-plaza', 'lane-market'] },
      { name: 'the hotel ledge', cam: { x: 8.0, y: 13.8, z: 2.5 }, look: { x: -2.0, y: 1.2, z: -30 },
        spots: ['cross-1', 'cross-2', 'hotel-l', 'plaza-1', 'plaza-2', 'plaza-3', 'market-l', 'market-r', 'balc-r1', 'balc-l2', 'balc-r2', 'win-l1', 'win-r1', 'win-l2', 'bridge-1', 'bridge-2'],
        pairs: ['pair-hotel', 'pair-plaza', 'pair-market'],
        routes: ['lane-plaza', 'lane-market'] },
    ],
  },
  rooftop: {
    title: 'Hotel Vesper roof', cam: { x: 0, y: 12.5, z: 24 }, look: { x: 0, y: 1.2, z: -5 },
    spots: ROOFTOP_SPOTS, pairs: ROOFTOP_PAIRS, routes: ROOFTOP_ROUTES,
    vantages: [
      { name: 'the north tower', cam: { x: 0, y: 12.5, z: 24 }, look: { x: 0, y: 1.2, z: -5 },
        spots: ['roof-pool-w', 'roof-pool-e', 'roof-pool-s', 'roof-pool-n', 'roof-bar-1', 'roof-bar-2', 'roof-cab-1', 'roof-cab-2', 'roof-cab-3', 'roof-lounge-1', 'roof-lounge-2', 'roof-lounge-3', 'roof-rear-1', 'roof-rear-2', 'roof-rear-3', 'roof-elev', 'roof-vip-1', 'roof-vip-2'],
        pairs: ['roof-pair-pool', 'roof-pair-bar', 'roof-pair-lounge'],
        routes: ['lane-front', 'lane-pool-east', 'lane-rear', 'lane-pool-south'] },
      { name: 'the west stack', cam: { x: -6.5, y: 11.5, z: 17.5 }, look: { x: 1.5, y: 1.2, z: -5.5 },
        spots: ['roof-pool-w', 'roof-pool-e', 'roof-pool-s', 'roof-pool-n', 'roof-bar-1', 'roof-bar-2', 'roof-cab-1', 'roof-cab-2', 'roof-cab-3', 'roof-lounge-1', 'roof-lounge-2', 'roof-lounge-3', 'roof-rear-1', 'roof-rear-2', 'roof-rear-3', 'roof-vip-1', 'roof-vip-2'],
        pairs: ['roof-pair-pool', 'roof-pair-bar', 'roof-pair-lounge'],
        routes: ['lane-pool-east', 'lane-rear', 'lane-pool-south'] },
      { name: 'the east stack', cam: { x: 6.5, y: 11.5, z: 17.5 }, look: { x: -1.5, y: 1.2, z: -5.5 },
        spots: ['roof-pool-w', 'roof-pool-e', 'roof-pool-s', 'roof-pool-n', 'roof-bar-1', 'roof-bar-2', 'roof-cab-1', 'roof-cab-2', 'roof-cab-3', 'roof-lounge-1', 'roof-lounge-2', 'roof-lounge-3', 'roof-rear-1', 'roof-rear-2', 'roof-rear-3', 'roof-vip-1', 'roof-vip-2'],
        pairs: ['roof-pair-pool', 'roof-pair-bar', 'roof-pair-lounge'],
        routes: ['lane-pool-east', 'lane-rear', 'lane-pool-south'] },
    ],
  },
  tower: {
    title: 'Vesper Tower atrium', cam: { x: 0, y: 12.5, z: 26 }, look: { x: 0, y: 3.0, z: -7 },
    spots: TOWER_SPOTS, pairs: TOWER_PAIRS, routes: TOWER_ROUTES,
    vantages: [
      { name: 'the front gallery', cam: { x: 0, y: 12.5, z: 26 }, look: { x: 0, y: 3.0, z: -7 },
        spots: ['tower-floor-l', 'tower-floor-c', 'tower-floor-r', 'tower-front-r', 'tower-desk-side', 'tower-desk-back', 'tower-elev', 'tower-console', 'tower-stair', 'tower-mezz-l', 'tower-mezz-c', 'tower-mezz-r', 'tower-gal-l', 'tower-gal-r'],
        pairs: ['tower-pair-1', 'tower-pair-2', 'tower-pair-3'],
        routes: ['lane-front', 'lane-mid'] },
      { name: 'the west gallery', cam: { x: -7.0, y: 11.2, z: 23.5 }, look: { x: 2.0, y: 3.0, z: -8.0 },
        spots: ['tower-floor-l', 'tower-floor-c', 'tower-floor-r', 'tower-front-r', 'tower-desk-side', 'tower-desk-back', 'tower-elev', 'tower-console', 'tower-stair', 'tower-mezz-l', 'tower-mezz-c', 'tower-mezz-r', 'tower-gal-l', 'tower-gal-c', 'tower-gal-r'],
        pairs: ['tower-pair-1', 'tower-pair-2', 'tower-pair-3'],
        routes: ['lane-front', 'lane-mid'] },
      { name: 'the east gallery', cam: { x: 7.0, y: 11.2, z: 23.5 }, look: { x: -2.0, y: 3.0, z: -8.0 },
        spots: ['tower-floor-l', 'tower-floor-c', 'tower-floor-r', 'tower-front-r', 'tower-desk-side', 'tower-desk-back', 'tower-elev', 'tower-console', 'tower-stair', 'tower-mezz-l', 'tower-mezz-c', 'tower-mezz-r', 'tower-gal-l', 'tower-gal-c', 'tower-gal-r'],
        pairs: ['tower-pair-1', 'tower-pair-2', 'tower-pair-3'],
        routes: ['lane-front', 'lane-mid'] },
    ],
  },
  docks: {
    title: 'Vesper Docks', cam: { x: 0, y: 14, z: 26 }, look: { x: 0, y: 1.5, z: -6 },
    spots: DOCK_SPOTS, pairs: DOCK_PAIRS, routes: DOCK_ROUTES,
    vantages: [
      { name: "the harbour master's roof", cam: { x: 0, y: 14, z: 26 }, look: { x: 0, y: 1.5, z: -6 },
        spots: ['dock-quay-l', 'dock-quay-c', 'dock-quay-r', 'dock-front-r', 'dock-lane-l', 'dock-lane-lm', 'dock-lane-c', 'dock-lane-r', 'dock-lane-rr', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r', 'dock-top-lr', 'dock-top-rr', 'dock-top-lm', 'dock-top-rm'],
        pairs: ['dock-pair-1', 'dock-pair-2', 'dock-pair-3'],
        routes: ['lane-quay-front', 'lane-quay-mid', 'lane-yard', 'lane-rear'] },
      { name: 'the pilot boat', cam: { x: -9, y: 13, z: 16 }, look: { x: 2.5, y: 1.2, z: -7 },
        spots: ['dock-quay-r', 'dock-front-r', 'dock-lane-c', 'dock-lane-r', 'dock-lane-rr', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r', 'dock-top-lr', 'dock-top-rr', 'dock-top-lm', 'dock-top-rm'],
        pairs: ['dock-pair-2', 'dock-pair-3'],
        routes: ['lane-yard', 'lane-rear'] },
      { name: 'the crane gantry', cam: { x: 9, y: 12.5, z: 17 }, look: { x: -2.5, y: 1.2, z: -7 },
        spots: ['dock-quay-l', 'dock-quay-c', 'dock-lane-l', 'dock-lane-lm', 'dock-lane-c', 'dock-lane-r', 'dock-rear-l', 'dock-rear-c', 'dock-rear-r', 'dock-top-lr', 'dock-top-rr', 'dock-top-lm', 'dock-top-rm'],
        pairs: ['dock-pair-1', 'dock-pair-2', 'dock-pair-3'],
        routes: ['lane-yard', 'lane-rear'] },
    ],
  },
  bridge: {
    title: 'Vesper Bridge', cam: { x: 0, y: 12.5, z: 26 }, look: { x: 0, y: 1.5, z: -8 },
    spots: BRIDGE_SPOTS, pairs: BRIDGE_PAIRS, routes: BRIDGE_ROUTES,
    vantages: [
      { name: 'the bridge house', cam: { x: 0, y: 12.5, z: 26 }, look: { x: 0, y: 1.5, z: -8 },
        spots: ['bridge-front-l', 'bridge-front-c', 'bridge-front-r', 'bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-l', 'bridge-end-r', 'bridge-gate', 'bridge-van', 'bridge-perch-l', 'bridge-perch-r'],
        pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
        routes: ['laneb-front', 'laneb-deep', 'laneb-far'] },
      { name: 'the west walk', cam: { x: -4.2, y: 11.8, z: 17 }, look: { x: 1.4, y: 1.5, z: -12 },
        spots: ['bridge-walk-l', 'bridge-walk-r', 'bridge-lane-l', 'bridge-lane-r', 'bridge-deep-l', 'bridge-deep-c', 'bridge-deep-r', 'bridge-end-l', 'bridge-end-r', 'bridge-gate', 'bridge-van', 'bridge-perch-r'],
        pairs: ['bridge-pair-1', 'bridge-pair-2', 'bridge-pair-3'],
        routes: ['laneb-deep', 'laneb-far'] },
      { name: 'the east walk', cam: { x: 4.2, y: 11.8, z: 17 }, look: { x: -1.4, y: 1.5, z: -12 },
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
      { gunmen: 3, boss: 0, subboss: 0, civilians: 8, hostage: false, time: 96, contract: true },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 6, hostage: false, time: 104, contract: false },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 7, hostage: false, time: 112, contract: true },
    ],
    note: 'targets carry rifles. bystanders are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'standoff', location: 'rooftop', tag: 'STAGE 2', title: 'the rooftop standoff', place: 'Hotel Vesper roof',
    storyIn: 'Hotel Vesper, rooftop garden. The Warden is holding the Mayor\'s wife hostage beside the pool. Take down his men, then the Warden, and keep the kneeling hostage out of your sights.',
    storyOut: 'The Warden falls and the Mayor\'s wife is freed. The mastermind, Monica, has barricaded herself at the top of Vesper Tower with the Mayor.',
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 7, hostage: true, time: 96, contract: true },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 5, hostage: true, time: 104, contract: false },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 6, hostage: true, time: 112, contract: true },
    ],
    note: 'targets carry rifles. do not hit bystanders or the kneeling hostage. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'tower', location: 'tower', tag: 'STAGE 3', title: 'the last floor', place: 'Vesper Tower atrium',
    storyIn: 'The penthouse atrium of Vesper Tower. Monica\'s guards hold the floor, the mezzanine and the gallery. Work up through the atrium, take her down, and stop the Baron before he slips away.',
    storyOut: 'Monica is down and the Mayor walks free. But the Baron, the money behind the kidnapping, is already running for the harbour with the ransom.',
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 8, hostage: false, time: 96, contract: false },
      { gunmen: 3, boss: 0, subboss: 1, civilians: 7, hostage: false, time: 104, contract: true },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 6, hostage: false, time: 112, contract: true },
    ],
    note: 'targets carry rifles. residents are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'docks', location: 'docks', tag: 'STAGE 4', title: 'the dry docks', place: 'Vesper Docks',
    storyIn: 'Vesper Docks, Pier 9. The Baron\'s crew is loading the ransom onto a freighter and his captain, Mako, holds the container yard. Clear the quay, wave by wave, and stop the shipment.',
    storyOut: 'Mako\'s crew is down and the freighter is pinned to the quay. The Baron slips out along the old bridge with the last of the money.',
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 9, hostage: false, time: 96, contract: true },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 7, hostage: false, time: 104, contract: false },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 8, hostage: false, time: 112, contract: true },
    ],
    note: 'targets carry rifles. dockhands are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
  {
    id: 'crossing', location: 'bridge', tag: 'STAGE 5', title: 'the crossing', place: 'Vesper Bridge',
    storyIn: 'The Baron is in a convoy crossing the Vesper Bridge. Every lane is covered. Cut through his outriders, take the Baron down in his armoured suit, and end the night on the bridge.',
    storyOut: 'The Baron is down on the bridge and the ransom is recovered. From the Neon Mile to the harbour, the whole city is quiet until morning.',
    waves: [
      { gunmen: 4, boss: 0, subboss: 0, civilians: 8, hostage: false, time: 96, contract: false },
      { gunmen: 4, boss: 0, subboss: 1, civilians: 7, hostage: false, time: 104, contract: true },
      { gunmen: 3, boss: 1, subboss: 0, civilians: 6, hostage: false, time: 112, contract: true },
    ],
    note: 'targets carry rifles. commuters are off limits. a flashing DANGER marker means that target is about to fire - drop them first. armoured bosses drop to a headshot.',
  },
];
export const STAGE_COUNT = STAGES.length;

const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- helpers ----------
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
  return `${cast.hair} hair, ${cast.jacket} ${cast.garment || 'shirt'}`;
}

export function rankForScore(score) {
  if (score >= 25000) return { rank: 'S', comment: 'a legend of the avenue' };
  if (score >= 17500) return { rank: 'A', comment: 'clean work' };
  if (score >= 11600) return { rank: 'B', comment: 'not bad at all' };
  if (score >= 6300) return { rank: 'C', comment: 'a little rusty' };
  return { rank: 'D', comment: 'the avenue won tonight' };
}

// ---------- contracts: stages of waves (pure, seeded) ----------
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

// ---------- ballistics (pure) ----------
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

export function findAllHits(cam, dir, right, wind, people) {
  if (Math.abs(dir.z) < 0.05) return [];
  const hits = [];
  for (const p of people) {
    if (p.down) continue;
    const s = (p.z - cam.z) / dir.z;
    if (s < 3 || s > 800) continue; // 4.5x world: targets up to ~400m away
    const pt = bulletAt(cam, dir, right, s, wind);
    const zone = hitTestPerson(p, pt);
    if (zone) hits.push({ p, s, zone, head: zone === 'head', point: pt });
  }
  hits.sort((a, b) => a.s - b.s);
  return hits;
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

// ---------- scene helper mats ----------
function matStd(hex, rough = 0.75, metal = 0.05, em = 0x000000, ei = 0) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal, emissive: em, emissiveIntensity: ei });
}
function matBasic(hex, opts) {
  return new THREE.MeshBasicMaterial(Object.assign({ color: hex, toneMapped: false }, opts || {}));
}
function box(scene, w, h, d, x, y, z, mat, opts) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (!opts || opts.cast !== false) m.castShadow = false;
  if (opts && opts.recv) m.receiveShadow = true;
  scene.add(m);
  return m;
}
function sphere(scene, r, x, y, z, mat, ws = 10, hs = 8) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat);
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}

// ---------- avenue location ----------
export function buildAvenue(scene) {
  const out = { decor: [] };
  scene.background = new THREE.Color(0x080314);
  scene.fog = new THREE.Fog(0x1a0936, 40, 165);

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

  const pl1 = new THREE.PointLight(0xff4fd8, 90, 38, 2); pl1.position.set(-7, 5, 6); scene.add(pl1);
  const pl2 = new THREE.PointLight(0x3fe8ff, 90, 38, 2); pl2.position.set(7, 5, -12); scene.add(pl2);
  const pl3 = new THREE.PointLight(0xffb15c, 90, 40, 2); pl3.position.set(-6, 5, -30); scene.add(pl3);
  const pl4 = new THREE.PointLight(0xff6ad5, 90, 40, 2); pl4.position.set(6, 5, -48); scene.add(pl4);

  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 210),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false })
  );
  sky.position.set(0, 88, -188);
  scene.add(sky);
  const grid = new THREE.GridHelper(300, 60, 0xff4fd8, 0x3f1a7a);
  grid.position.set(0, -0.1, -120);
  scene.add(grid);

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
    const strip = box(scene, 0.09, 0.09, 96, side * 6.5, 0.07, -24, matBasic(side < 0 ? 0x3fe8ff : 0xff4fd8));
    strip.castShadow = false;
  }

  const laneMat = matBasic(0xff4fb0, { transparent: true, opacity: 0.6 });
  for (let z = 20; z > -68; z -= 6.5) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.4), laneMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.015, z);
    scene.add(dash);
  }
  const zebraMat = matBasic(0xb9a6ff, { transparent: true, opacity: 0.5 });
  for (let i = 0; i < 8; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 3.0), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(-4.9 + i * 1.4, 0.016, -12);
    scene.add(stripe);
  }

  const facades = [0, 1, 2, 3].map((v) => {
    const t = makeFacadeMaps(v);
    return new THREE.MeshStandardMaterial({
      map: t.map, emissiveMap: t.emissiveMap, emissive: 0xffffff,
      emissiveIntensity: 0.78, roughness: 0.78, metalness: 0.05,
    });
  });
  const roofMat = matStd(0x0b0718, 0.85, 0.1);
  const signs = ['VESPER', 'HOTEL', 'ARCADE', '24H', 'LOVE', 'DREAM', 'NITE', 'PLAZA', 'ORBIT', 'MOTEL'];
  const signCols = ['#ff5fd2', '#4fe6ff', '#ffd166', '#b388ff', '#ff8a7a', '#6bf0d0'];
  const heights = [18, 30, 15, 26, 34, 16, 28, 22];
  let signI = 0;
  for (const side of [-1, 1]) {
    for (let b = 0; b < 8; b++) {
      const zc = 18 - b * 11.6;
      const h = heights[(b + (side > 0 ? 3 : 0)) % heights.length];
      const facMat = facades[(b + (side > 0 ? 2 : 0)) % facades.length];
      const bx = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10.9), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
      bx.position.set(side * 16, h / 2, zc);
      bx.receiveShadow = true;
      scene.add(bx);
      box(scene, 0.1, 0.1, 10.7, side * 10.94, h + 0.05, zc, matBasic(signCols[(b + signI) % signCols.length]));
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

  const farMat = matBasic(0x120a2a);
  for (let i = 0; i < 20; i++) {
    const fx = (i - 9.5) * 9.5;
    const fh = 10 + ((i * 37) % 26);
    box(scene, 6.5, fh, 6, fx, fh / 2, -94 - (i % 3) * 7, farMat);
  }

  const trunkMat = matStd(0x1c1230, 0.8, 0.1);
  const leafMat = matStd(0x0e6b5c, 0.7, 0.05, 0x17d2b0, 0.35);
  const poleMat = matStd(0x241a3e, 0.5, 0.6);
  const bulbMat = matBasic(0xffe3a8);
  const slabMat = matStd(0x1a1232, 0.7, 0.2);
  const railMat = matStd(0x231a3e, 0.45, 0.55);
  const frameMat = matStd(0x1a1030, 0.6, 0.3);
  const glassMat = matBasic(0x7fd8ff, { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });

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

  const tireMat = matStd(0x0b0912, 0.9, 0.1);
  function addCar(x, z, colorHex, glowHex) {
    const g = new THREE.Group();
    const bodyMat = matStd(colorHex, 0.32, 0.65);
    const glassCarMat = matStd(0x0c1024, 0.15, 0.85);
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
    box(g, 1.5, 0.1, 0.04, 0, 0.62, -2.16, matBasic(0xfff2c8));
    box(g, 1.5, 0.09, 0.04, 0, 0.62, 2.16, matBasic(0xff2e6e));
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

  // bus stop
  box(scene, 1.9, 0.1, 0.45, -9.0, 0.5, 12.4, slabMat);
  for (const dz of [-0.7, 0.7]) box(scene, 0.08, 0.5, 0.08, -9.0, 0.25, 12.4 + dz, railMat);
  const busPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.0, 8), railMat);
  busPole.position.set(-9.7, 1.5, 12.9);
  scene.add(busPole);
  box(scene, 0.06, 0.7, 0.55, -9.7, 2.6, 12.9, matBasic(0x58d7ff));

  // hotel entrance
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.2), matStd(0x7a1a3a, 0.9, 0));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(-8.5, 0.02, -23.6);
  scene.add(carpet);
  box(scene, 1.7, 0.12, 3.0, -10.2, 3.3, -23.6, matStd(0xb0205a, 0.6, 0.1));
  box(scene, 0.08, 2.3, 1.7, -10.95, 1.2, -23.6, matBasic(0xffd9a0));
  for (const dz of [-1.4, 1.4]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.75, 8), matStd(0xc9a04a, 0.3, 0.8));
    bol.position.set(-9.2, 0.4, -23.6 + dz);
    scene.add(bol);
  }
  // arcade entrance
  box(scene, 0.08, 2.2, 2.0, 10.95, 1.15, 0.4, matBasic(0xff5fd2));
  box(scene, 0.09, 0.09, 2.4, 10.93, 2.5, 0.4, matBasic(0x3fe8ff));
  for (const dz of [-1.15, 1.15]) box(scene, 0.2, 2.6, 0.16, 10.85, 1.3, 0.4 + dz, railMat);

  // fountain plaza
  const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.55, 0.35, 28), slabMat);
  plazaBase.position.set(0, 0.175, -38);
  scene.add(plazaBase);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.08, 28), matBasic(0x39d8ff, { transparent: true, opacity: 0.72 }));
  water.position.set(0, 0.39, -38);
  scene.add(water);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 1.25, 14), slabMat);
  ped.position.set(0, 0.62, -38);
  scene.add(ped);
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.42, 0.2, 18), slabMat);
  bowl.position.set(0, 1.3, -38);
  scene.add(bowl);
  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.1, 10), matBasic(0x9ff0ff, { transparent: true, opacity: 0.65 }));
  jet.position.set(0, 1.25, -38);
  scene.add(jet);

  // market stalls
  function addStall(sign, z, colorHex) {
    const g = new THREE.Group();
    const canopyMat = matStd(colorHex, 0.72, 0.05);
    box(g, 2.0, 0.1, 3.0, sign * 9.95, 2.7, 0, canopyMat);
    box(g, 0.05, 0.32, 3.0, sign * 8.95, 2.52, 0, canopyMat);
    for (const dz of [-1.4, 1.4]) for (const dx of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.7, 6), railMat);
      post.position.set(sign * 9.95 + dx, 1.35, dz);
      g.add(post);
    }
    box(g, 1.1, 0.85, 2.7, sign * 10.15, 0.43, 0, slabMat);
    for (let i = 0; i < 3; i++) {
      sphere(g, 0.09, sign * 9.7, 2.4, -0.95 + i * 0.95, matBasic(i % 2 ? 0xffd166 : 0xff7ab8), 8, 6);
      box(g, 0.42, 0.24, 0.42, sign * 10.12, 0.98, -0.9 + i * 0.9, matStd(0x3a2a52, 0.8));
      sphere(g, 0.14, sign * 10.12, 1.18, -0.9 + i * 0.9, matBasic(i === 1 ? 0xff5fa2 : 0xffb84d), 8, 6);
    }
    g.position.set(0, 0, z);
    scene.add(g);
  }
  addStall(-1, -50.2, 0xc8447a);
  addStall(1, -53.4, 0x2f8fa8);

  // skybridge
  box(scene, 22, 0.22, 2.0, 0, 9.31, -30.5, slabMat, { recv: true });
  box(scene, 22, 0.16, 2.0, 0, 11.68, -30.5, frameMat);
  const bridgeGlass = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.15), glassMat);
  bridgeGlass.position.set(0, 10.5, -29.49);
  scene.add(bridgeGlass);
  for (let x = -11; x <= 11.01; x += 2.2) box(scene, 0.09, 2.15, 0.09, x, 10.5, -29.47, railMat);
  box(scene, 22, 0.07, 0.07, 0, 11.45, -29.47, railMat);
  box(scene, 22, 0.07, 0.07, 0, 9.56, -29.47, railMat);
  box(scene, 20, 0.05, 0.3, 0, 11.58, -30.5, matBasic(0xffe0b0));
  box(scene, 22, 0.05, 0.06, 0, 9.43, -29.44, matBasic(0x3fe8ff));

  // balconies and window alcoves
  for (const sp of AVENUE_SPOTS) {
    if (sp.place !== 'elevated') continue;
    const sign = Math.sign(sp.x);
    if (sp.group === 'balcony') {
      box(scene, 1.55, 0.12, 2.5, sign * 10.3, sp.y - 0.06, sp.z, slabMat, { recv: true });
      box(scene, 0.05, 0.05, 2.5, sign * 9.56, sp.y + 0.86, sp.z, railMat);
      box(scene, 0.04, 0.04, 2.5, sign * 9.56, sp.y + 0.45, sp.z, railMat);
      for (const dz of [-1.2, 1.2]) {
        box(scene, 0.05, 0.86, 0.05, sign * 9.56, sp.y + 0.43, sp.z + dz, railMat);
        box(scene, 1.5, 0.05, 0.05, sign * 10.3, sp.y + 0.86, sp.z + dz, railMat);
      }
      box(scene, 0.025, 0.72, 2.36, sign * 9.57, sp.y + 0.46, sp.z, glassMat);
      box(scene, 0.05, 0.05, 2.4, sign * 9.56, sp.y - 0.13, sp.z, matBasic(sign < 0 ? 0x3fe8ff : 0xff4fd8));
    } else if (sp.group === 'window') {
      box(scene, 0.06, 2.3, 2.3, sign * 10.94, sp.y + 1.12, sp.z, matBasic(0xffd9a8));
      for (const dz of [-1.2, 1.2]) box(scene, 0.72, 2.3, 0.1, sign * 10.6, sp.y + 1.12, sp.z + dz, frameMat);
      box(scene, 0.76, 0.12, 2.5, sign * 10.6, sp.y + 2.26, sp.z, frameMat);
      box(scene, 1.05, 0.12, 2.5, sign * 10.42, sp.y - 0.06, sp.z, slabMat, { recv: true });
      box(scene, 0.025, 2.08, 2.26, sign * 10.1, sp.y + 1.12, sp.z, glassMat);
    }
  }

  const wire1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), new THREE.MeshBasicMaterial({ color: 0xff5fd2, wireframe: true, transparent: true, opacity: 0.55, toneMapped: false }));
  wire1.position.set(-17, 18, -56);
  scene.add(wire1);
  const wire2 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.8, 6, 10), new THREE.MeshBasicMaterial({ color: 0x4fe6ff, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false }));
  wire2.position.set(18, 16, -50);
  scene.add(wire2);
  out.decor.push(wire1, wire2);
  return out;
}

// ---------- rooftop pool garden location ----------
export function buildRooftop(scene) {
  const out = { decor: [] };
  scene.background = new THREE.Color(0x0a0620);
  scene.fog = new THREE.Fog(0x25123f, 45, 190);
  scene.add(new THREE.HemisphereLight(0xb088ff, 0x241238, 1.2));
  const sun = new THREE.DirectionalLight(0xffd0b0, 2.2);
  sun.position.set(10, 24, 12);
  sun.target.position.set(0, 0, -4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -22; sun.shadow.camera.right = 22; sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -18; sun.shadow.camera.near = 2; sun.shadow.camera.far = 70; sun.shadow.bias = -0.0008;
  scene.add(sun); scene.add(sun.target);
  const p1 = new THREE.PointLight(0x3fe8ff, 90, 32, 2); p1.position.set(-2, 3.8, -3.6); scene.add(p1);
  const p2 = new THREE.PointLight(0xff4fd8, 90, 32, 2); p2.position.set(9, 3.6, 0); scene.add(p2);
  const p3 = new THREE.PointLight(0xffb15c, 80, 26, 2); p3.position.set(-9.5, 3.0, -6.5); scene.add(p3);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(340, 170), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 56, -112); scene.add(sky);
  const farMat = matBasic(0x130b28);
  for (let i = 0; i < 18; i++) {
    const fx = (i - 8.5) * 9.5;
    const fh = 12 + ((i * 43) % 26);
    box(scene, 6.6, fh, 6, fx, fh / 2 - 12, -74 - (i % 3) * 6, farMat);
  }

  // deck
  box(scene, 26.4, 0.3, 21.8, 0, -0.15, -1.3, matStd(0x1a1233, 0.6, 0.15), { recv: true });
  box(scene, 26.4, 0.06, 0.08, 0, 0.05, 9.48, matBasic(0x3fe8ff));
  box(scene, 26.4, 0.95, 0.05, 0, 0.5, 9.52, matBasic(0x7fd8ff, { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  box(scene, 26.4, 0.07, 0.09, 0, 1.0, 9.52, matStd(0x2a2046, 0.4, 0.6));

  // back wall with lit facade
  const fac = makeFacadeMaps(1);
  const facMat = new THREE.MeshStandardMaterial({ map: fac.map, emissiveMap: fac.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.78, metalness: 0.05 });
  const roofMat = matStd(0x0b0718, 0.85, 0.1);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(26.4, 11, 0.9), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
  wall.position.set(0, 5.5, -12.75);
  wall.receiveShadow = true;
  scene.add(wall);
  box(scene, 3.6, 3.0, 0.1, 3.2, 1.6, -12.25, matBasic(0xffd9a0));
  for (const dx of [-1.9, 1.9]) box(scene, 0.22, 3.2, 0.24, 3.2 + dx, 1.65, -12.2, matStd(0x1a1030, 0.5, 0.4));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.15), new THREE.MeshBasicMaterial({
    map: makeSignTexture('HOTEL VESPER', '#ff5fd2'), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  sign.position.set(-2.2, 5.5, -12.2);
  scene.add(sign);

  // pool
  box(scene, 9.6, 0.14, 6.0, -1.2, 0.02, -3.4, matStd(0x24183e, 0.45, 0.35), { recv: true });
  box(scene, 8.6, 0.05, 5.0, -1.2, 0.1, -3.4, matBasic(0x35d6ff, { transparent: true, opacity: 0.78 }));
  box(scene, 8.8, 0.03, 0.06, -1.2, 0.11, -3.4, matBasic(0x9ff2ff, { transparent: true, opacity: 0.4 }));
  box(scene, 9.3, 0.05, 0.07, -1.2, 0.1, -0.44, matBasic(0x9ff0ff));
  box(scene, 9.3, 0.05, 0.07, -1.2, 0.1, -6.36, matBasic(0x9ff0ff));
  for (const [lx, lz] of [[-5.7, -5.9], [-5.7, -5.55]]) box(scene, 0.06, 0.95, 0.06, lx, 0.45, lz, matStd(0x9fb0cc, 0.3, 0.8));
  box(scene, 0.06, 0.06, 0.6, -5.7, 0.92, -5.72, matStd(0x9fb0cc, 0.3, 0.8));

  // bar
  const barMat = matStd(0x2b1c4a, 0.5, 0.3);
  box(scene, 4.2, 1.0, 1.2, -9.5, 0.5, -6.5, barMat);
  box(scene, 4.6, 0.1, 1.5, -9.5, 1.05, -6.5, matStd(0x3b2860, 0.4, 0.4));
  box(scene, 4.0, 0.08, 0.06, -9.5, 0.12, -5.88, matBasic(0xff5fd2));
  box(scene, 4.0, 2.4, 0.5, -9.5, 1.2, -8.0, matStd(0x1b1236, 0.6, 0.2));
  for (let i = 0; i < 8; i++) {
    box(scene, 0.12, 0.34 + (i % 3) * 0.08, 0.12, -11.2 + i * 0.48, 1.1, -7.72, matBasic([0xffd166, 0x6bf0d0, 0xff7ab8, 0x8ab4ff][i % 4]));
  }
  for (const [sx, sz] of [[-10.4, -5.3], [-9.1, -5.3], [-7.8, -5.3]]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 10), matStd(0x2a2044, 0.5, 0.4));
    st.position.set(sx, 0.28, sz);
    st.castShadow = true;
    scene.add(st);
  }

  // cabanas on the right
  const cabMats = [0xc8447a, 0x2f8fa8, 0xb8862c];
  [-4.1, -0.3, 3.5].forEach((cz, i) => {
    const cm = matStd(cabMats[i], 0.7, 0.05);
    box(scene, 3.0, 0.1, 2.4, 11.2, 2.35, cz, cm);
    box(scene, 0.08, 2.3, 2.4, 9.72, 1.2, cz, matStd(0x231a3e, 0.5, 0.4));
    box(scene, 0.08, 2.3, 2.4, 12.68, 1.2, cz, matStd(0x231a3e, 0.5, 0.4));
    box(scene, 1.1, 0.28, 2.0, 11.4, 0.24, cz, matStd(0x2a2044, 0.6, 0.2));
    box(scene, 1.0, 0.16, 0.7, 11.4, 0.52, cz - 0.6, matStd(0x35285a, 0.7, 0.1));
    box(scene, 2.9, 0.05, 0.06, 11.2, 2.25, cz + 1.2, matBasic(i === 1 ? 0x3fe8ff : 0xff5fd2));
  });

  // VIP deck (elevated, left rear)
  box(scene, 5.8, 0.75, 3.0, -10.2, 1.125, -10.75, matStd(0x1b1234, 0.6, 0.2), { recv: true });
  box(scene, 5.8, 0.06, 0.08, -10.2, 1.53, -9.22, matBasic(0xff5fd2));
  for (const dx of [-13.0, -10.2, -7.4]) box(scene, 0.06, 0.95, 0.06, dx, 1.98, -9.24, matStd(0x231a3e, 0.5, 0.4));
  box(scene, 5.7, 0.06, 0.07, -10.2, 2.45, -9.24, matStd(0x2a2046, 0.4, 0.6));
  box(scene, 5.6, 0.85, 0.03, -10.2, 1.98, -9.24, matBasic(0x7fd8ff, { transparent: true, opacity: 0.1, depthWrite: false }));

  // skylights
  for (const sx of [1.4, 4.0, 6.6]) {
    box(scene, 2.0, 0.2, 1.35, sx, 0.1, -10.1, matStd(0x1a1030, 0.5, 0.4));
    box(scene, 1.8, 0.08, 1.15, sx, 0.22, -10.1, matBasic(0xffd9a0));
  }

  // glass elevator
  const elevTube = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.4, 16, 1, true), matBasic(0x7fd8ff, { transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
  elevTube.position.set(11.9, 1.7, 7.2);
  scene.add(elevTube);
  const elevCore = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 3.2, 10), matBasic(0x9ff0ff));
  elevCore.position.set(11.9, 1.7, 7.2);
  scene.add(elevCore);

  // potted palms
  const potMat = matStd(0x2a1f48, 0.6, 0.2);
  const trunkMat = matStd(0x1c1230, 0.8, 0.1);
  const leafMat = matStd(0x0e6b5c, 0.7, 0.05, 0x17d2b0, 0.35);
  function potPalm(px, pz, sc) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.5, 10), potMat);
    pot.position.set(px, 0.25, pz);
    pot.castShadow = true;
    scene.add(pot);
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 3.6, 6), trunkMat);
    trunk.position.y = 1.8;
    g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.8, 4), leafMat);
      leaf.scale.set(1, 1, 0.22);
      leaf.position.set(Math.cos(i * TAU / 6) * 0.58, 3.55, Math.sin(i * TAU / 6) * 0.58);
      leaf.rotation.z = Math.cos(i * TAU / 6) * 0.95;
      leaf.rotation.x = -Math.sin(i * TAU / 6) * 0.95;
      g.add(leaf);
    }
    g.position.set(px, 0.45, pz);
    g.scale.setScalar(sc);
    scene.add(g);
  }
  potPalm(-12.3, 6.4, 0.68);
  potPalm(12.3, 8.7, 0.66);
  potPalm(-6.8, -8.9, 0.6);

  // string lights
  for (let i = 0; i < 15; i++) {
    sphere(scene, 0.08, -11.5 + i * 1.65, 3.4 + Math.sin(i * 0.7) * 0.25, 8.95, matBasic(i % 2 ? 0xffd166 : 0xff7ab8), 8, 6);
  }
  // neon tiles by the lounge
  for (let i = 0; i < 6; i++) {
    box(scene, 0.9, 0.03, 0.9, -6.8 + (i % 3) * 1.5, 0.03, 2.6 + Math.floor(i / 3) * 1.5, matBasic(i % 2 ? 0xff4fd8 : 0x3fe8ff, { transparent: true, opacity: 0.35 }));
  }
  const w1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), new THREE.MeshBasicMaterial({ color: 0xff5fd2, wireframe: true, transparent: true, opacity: 0.5, toneMapped: false }));
  w1.position.set(-18, 20, -54);
  scene.add(w1);
  out.decor.push(w1);
  return out;
}

// ---------- tower penthouse atrium location ----------
export function buildTower(scene) {
  const out = { decor: [] };
  scene.background = new THREE.Color(0x07041a);
  scene.fog = new THREE.Fog(0x1b0e36, 60, 230);
  scene.add(new THREE.HemisphereLight(0xa88cff, 0x1c1236, 1.15));
  const key = new THREE.DirectionalLight(0xffd6c2, 2.2);
  key.position.set(8, 22, 16);
  key.target.position.set(0, 2.5, -6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -22; key.shadow.camera.right = 22; key.shadow.camera.top = 26; key.shadow.camera.bottom = -16; key.shadow.camera.near = 2; key.shadow.camera.far = 80; key.shadow.bias = -0.0008;
  scene.add(key); scene.add(key.target);
  const lp1 = new THREE.PointLight(0xff4fd8, 110, 42, 2); lp1.position.set(0, 9, -2); scene.add(lp1);
  const lp2 = new THREE.PointLight(0x3fe8ff, 90, 38, 2); lp2.position.set(-10, 4, -6); scene.add(lp2);
  const lp3 = new THREE.PointLight(0xffb15c, 80, 30, 2); lp3.position.set(9, 4, 1); scene.add(lp3);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(120, 70), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 12, -26);
  scene.add(sky);
  const farMat = matBasic(0x120a28);
  for (let i = 0; i < 14; i++) {
    const fx = (i - 6.5) * 8.5;
    const fh = 8 + ((i * 31) % 22);
    box(scene, 6, fh, 4, fx, fh / 2 - 4, -22 - (i % 2) * 3, farMat);
  }

  // floor + ceiling
  box(scene, 28, 0.4, 24.5, 0, -0.2, -2, matStd(0x0f0a20, 0.35, 0.5), { recv: true });
  box(scene, 20, 0.02, 0.08, 0, 0.02, -3.4, matBasic(0xff4fd8, { transparent: true, opacity: 0.5 }));
  box(scene, 0.08, 0.02, 14, 0, 0.02, 2.5, matBasic(0x3fe8ff, { transparent: true, opacity: 0.45 }));
  box(scene, 28.6, 0.3, 25.2, 0, 12.15, -2, matStd(0x100a22, 0.8, 0.1));

  // glass wall mullions (back wall at z -14)
  const frameMat = matStd(0x211740, 0.4, 0.6);
  for (let x = -14; x <= 14.01; x += 3.5) box(scene, 0.14, 11.6, 0.16, x, 5.8, -14.0, frameMat);
  box(scene, 28, 0.16, 0.2, 0, 0.3, -14.0, frameMat);
  box(scene, 28, 0.1, 0.2, 0, 11.5, -14.0, frameMat);

  // mezzanine (y=4)
  box(scene, 28, 0.3, 4.6, 0, 3.85, -11.7, matStd(0x171030, 0.5, 0.35), { recv: true });
  box(scene, 28, 0.06, 0.08, 0, 4.02, -9.42, matBasic(0xff5fd2));
  for (let x = -13; x <= 13.01; x += 2.6) box(scene, 0.06, 0.95, 0.06, x, 4.48, -9.42, matStd(0x2a2046, 0.4, 0.6));
  box(scene, 28, 0.07, 0.08, 0, 4.96, -9.42, matStd(0x2a2046, 0.4, 0.6));

  // upper gallery (y=8)
  box(scene, 28, 0.3, 3.2, 0, 7.85, -12.6, matStd(0x171030, 0.5, 0.35), { recv: true });
  box(scene, 28, 0.06, 0.08, 0, 8.02, -10.98, matBasic(0x3fe8ff));
  for (let x = -13; x <= 13.01; x += 2.6) box(scene, 0.06, 0.9, 0.06, x, 8.46, -10.98, matStd(0x2a2046, 0.4, 0.6));
  box(scene, 28, 0.07, 0.08, 0, 8.92, -10.98, matStd(0x2a2046, 0.4, 0.6));

  // columns
  const colMat = matStd(0x231a44, 0.45, 0.55);
  for (const cx of [-12.4, -4.2, 4.2, 12.4]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 12, 10), colMat);
    col.position.set(cx, 6, -8.2);
    col.castShadow = true;
    scene.add(col);
  }

  // stair (right): from z -9.4 (y 4) down to z -3.8 (y 0)
  for (let i = 0; i < 10; i++) {
    const topY = 4 - i * 0.4;
    box(scene, 2.4, 0.4, 0.58, 10.1, topY - 0.2, -9.4 + i * 0.56 + 0.29, matStd(0x1b1336, 0.55, 0.3));
    box(scene, 2.4, 0.04, 0.06, 10.1, topY + 0.02, -9.4 + i * 0.56 + 0.56, matBasic(0xff5fd2, { transparent: true, opacity: 0.4 }));
  }
  box(scene, 0.06, 0.06, 5.2, 8.88, 2.95, -6.7, matStd(0x2a2046, 0.4, 0.6));
  for (const dz of [-8.9, -6.7, -4.5]) box(scene, 0.06, 0.95, 0.06, 8.88, 2.5, dz, matStd(0x2a2046, 0.4, 0.6));

  // executive desk
  box(scene, 3.2, 1.0, 1.3, -1.6, 0.5, -5.8, matStd(0x281b4a, 0.4, 0.4));
  box(scene, 3.4, 0.08, 1.5, -1.6, 1.02, -5.8, matStd(0x3b2860, 0.35, 0.5));
  box(scene, 1.2, 0.6, 0.06, -1.6, 1.42, -5.8, matBasic(0x6bf0d0, { transparent: true, opacity: 0.75 }));
  box(scene, 0.06, 0.42, 0.06, -1.6, 1.2, -5.8, matStd(0x1a1030, 0.4, 0.5));

  // elevator door (left wall)
  box(scene, 0.1, 2.6, 2.0, -13.95, 1.35, 0.2, matBasic(0xffd9a0));
  box(scene, 0.14, 2.9, 0.22, -13.9, 1.5, -0.9, matStd(0x241a44, 0.4, 0.5));
  box(scene, 0.14, 2.9, 0.22, -13.9, 1.5, 1.3, matStd(0x241a44, 0.4, 0.5));
  box(scene, 0.14, 0.22, 2.5, -13.9, 2.95, 0.2, matStd(0x241a44, 0.4, 0.5));

  // console bar (right)
  box(scene, 3.0, 1.0, 1.2, 11.6, 0.5, 1.6, matStd(0x281b4a, 0.45, 0.35));
  box(scene, 3.2, 0.08, 1.4, 11.6, 1.02, 1.6, matStd(0x3b2860, 0.35, 0.5));
  for (let i = 0; i < 5; i++) box(scene, 0.4, 0.28, 0.05, 10.5 + i * 0.52, 1.24, 1.0, matBasic([0x6bf0d0, 0xff7ab8, 0xffd166][i % 3], { transparent: true, opacity: 0.7 }));

  // chandelier rings
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.1, 8, 40), matBasic(0xff5fd2));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 9.2, -2.2);
  scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 30), matBasic(0x6bf0d0));
  ring2.rotation.x = Math.PI / 2;
  ring2.position.set(0, 9.9, -2.2);
  scene.add(ring2);
  for (const ang of [0, 1.05, 2.1, 3.15, 4.2, 5.25]) box(scene, 0.03, 1.2, 0.03, Math.cos(ang) * 2.6, 9.8, -2.2 + Math.sin(ang) * 2.6, matStd(0x2a2046, 0.4, 0.6));

  // back sign
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.95), new THREE.MeshBasicMaterial({
    map: makeSignTexture('VESPER TOWER', '#4fe6ff'), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  sign.position.set(0, 6.25, -13.85);
  scene.add(sign);

  // planters
  const potMat = matStd(0x281c4a, 0.6, 0.2);
  for (const [px, pz] of [[-12.3, 7.2], [12.4, 7.4], [-12.6, -8.6], [12.6, -8.4]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.38, 0.62, 10), potMat);
    pot.position.set(px, 0.31, pz);
    pot.castShadow = true;
    scene.add(pot);
    const fronds = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.5, 7), matStd(0x0f6a5c, 0.7, 0.05, 0x17d2b0, 0.3));
    fronds.position.set(px, 1.55, pz);
    fronds.castShadow = true;
    scene.add(fronds);
  }

  // sofas (front)
  for (const [sx, sz] of [[-7.6, 4.6], [-2.0, 5.4], [2.6, 6.2]]) {
    box(scene, 2.0, 0.5, 0.85, sx, 0.28, sz, matStd(0x2c1f52, 0.7, 0.1));
    box(scene, 2.0, 0.4, 0.18, sx, 0.62, sz - 0.34, matStd(0x372866, 0.7, 0.1));
  }

  const w1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 0), new THREE.MeshBasicMaterial({ color: 0x4fe6ff, wireframe: true, transparent: true, opacity: 0.4, toneMapped: false }));
  w1.position.set(12, 20, -50);
  scene.add(w1);
  out.decor.push(w1);
  return out;
}

// Seeded procedural skyscraper-window texture: a grid of warm rooms, dark glass and
// neon accent windows; some towers get a glass curtain-wall treatment (tall panes).
// Approach adapted from Midnight Metropolis textures.js (MIT).
function makeSkylineFacade(seed) {
  const rr = mulberry32((seed >>> 0) || 7);
  const cols = 6 + ((rr() * 10) | 0), rows = 16 + ((rr() * 16) | 0), cs = 8;
  const W = cols * cs, H = rows * cs;
  const cm = document.createElement('canvas'); cm.width = W; cm.height = H;
  const ce = document.createElement('canvas'); ce.width = W; ce.height = H;
  const gm = cm.getContext('2d'), ge = ce.getContext('2d');
  const facade = ['#171a21', '#131722', '#191b1e', '#10141c', '#1b1d23', '#0f1219'][(rr() * 6) | 0];
  const warm = ['#ffd9a0', '#ffe8c2', '#ffc987', '#fff4dd', '#f5ede0'];
  const accent = ['#4bd8ff', '#ff4bd8', '#ff5c4b', '#8a5cff', '#4bffb0'];
  gm.fillStyle = facade; gm.fillRect(0, 0, W, H);
  ge.fillStyle = '#000000'; ge.fillRect(0, 0, W, H);
  const litP = 0.24 + rr() * 0.34;
  const accentP = rr() * 0.3;
  const curtain = rr() < 0.35;
  const cellH = curtain ? Math.round(cs * 2.6) : cs;
  for (let y = 0; y < rows; y++) {
    const rowLit = rr() < litP;
    for (let x = 0; x < cols; x++) {
      const lit = rr() < (rowLit ? 0.86 : 0.2);
      if (!lit) continue;
      const px = x * cs + (curtain ? 1 : 1.5);
      const py = y * cellH + (curtain ? 1 : 2);
      const pw = curtain ? cs - 2 : cs - 3;
      const ph = curtain ? cs * 2.6 - 2 : cs - 3.5;
      if (py + ph > H) continue;
      const hex = rr() < accentP ? accent[(rr() * accent.length) | 0] : warm[(rr() * warm.length) | 0];
      const dim = 0.45 + rr() * 0.55;
      gm.save(); gm.globalAlpha = dim; gm.fillStyle = hex; gm.fillRect(px, py, pw, ph); gm.restore();
      ge.save(); ge.globalAlpha = dim; ge.fillStyle = hex; ge.fillRect(px, py, pw, ph); ge.restore();
    }
  }
  for (let y = 0; y <= rows; y++) {
    const yy = y * cellH;
    if (yy >= H) break;
    gm.fillStyle = 'rgba(0,0,0,0.4)'; gm.fillRect(0, yy, W, 1);
    ge.fillStyle = 'rgba(0,0,0,0.5)'; ge.fillRect(0, yy, W, 1);
  }
  const map = new THREE.CanvasTexture(cm);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const emissiveMap = new THREE.CanvasTexture(ce);
  emissiveMap.colorSpace = THREE.SRGBColorSpace; emissiveMap.anisotropy = 4;
  return { map, emissiveMap };
}

// Seeded procedural city skyline: blocks with lit facades, stepped-tier towers, rooftop
// beacons and neon signs. Approach adapted from Midnight Metropolis (MIT,
// github.com/omarjazaa/Midnight-metropolis) and mrdoob's classic procedural city demo.
function addCityBackdrop(scene, seed, opts) {
  const o = Object.assign({ zNear: -40, zFar: -104, xHalf: 60, cell: 12, minH: 9, maxH: 46, signChance: 0.16 }, opts || {});
  const r = mulberry32((seed >>> 0) || 1);
  // skyscraper windows: seeded per-building window grids (warm rooms + neon accent
  // panes, occasional glass curtain-wall towers) - approach from Midnight Metropolis
  const fMats = Array.from({ length: 10 }, (_, i) => {
    const t = makeSkylineFacade((seed >>> 0) ^ Math.imul(i + 1, 0x9e3779b1));
    return new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.05, roughness: 0.78, metalness: 0.08 });
  });
  const roof = matStd(0x0a0718, 0.85, 0.1);
  const spireMat = matStd(0x11141b, 0.7, 0.6);
  const beacons = [0xff4fd8, 0x3fe8ff, 0xffd166];
  const words = ['VESPER', 'DOCKS', 'PIER 9', 'HARBOR', 'NITE', 'ORBIT', '24H', 'BRIDGE', 'CITY'];
  for (let z = o.zNear; z >= o.zFar; z -= o.cell) {
    for (let x = -o.xHalf; x <= o.xHalf; x += o.cell) {
      if (r() < 0.24) continue;
      const w = o.cell * (0.52 + r() * 0.34);
      const d = o.cell * (0.52 + r() * 0.34);
      const h = o.minH + Math.pow(r(), 1.45) * (o.maxH - o.minH);
      const fm = fMats[(r() * fMats.length) | 0];
      const bx = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [fm, fm, roof, roof, fm, fm]);
      bx.position.set(x + (r() - 0.5) * 4.5, h / 2, z + (r() - 0.5) * 4);
      scene.add(bx);
      let top = h;
      if (h > o.minH + (o.maxH - o.minH) * 0.55 && r() < 0.55) {
        const spH = 3 + r() * 6;
        const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, spH, 5), spireMat);
        sp.position.set(bx.position.x, top + spH / 2, bx.position.z);
        scene.add(sp);
        top += spH;
        sphere(scene, 0.28, bx.position.x, top + 0.3, bx.position.z, matBasic(beacons[(r() * 3) | 0]), 6, 5);
      }
      if (r() < o.signChance && h > 14) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.55), new THREE.MeshBasicMaterial({
          map: makeSignTexture(words[(r() * words.length) | 0], ['#ff5fd2', '#4fe6ff', '#ffd166', '#b388ff'][(r() * 4) | 0]),
          transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
        }));
        sign.position.set(bx.position.x, Math.min(h - 2, 8 + r() * 16), z + d / 2 + 0.06);
        scene.add(sign);
      }
    }
  }
}

// ---------- district 4: Vesper Docks ----------
export function buildDocks(scene) {
  const out = { decor: [] };
  scene.background = new THREE.Color(0x05081a);
  scene.fog = new THREE.Fog(0x101a38, 46, 190);
  scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x141a2e, 1.15));
  const key = new THREE.DirectionalLight(0xffd8b8, 2.1);
  key.position.set(-10, 24, 14);
  key.target.position.set(0, 0, -5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -24; key.shadow.camera.right = 24; key.shadow.camera.top = 24; key.shadow.camera.bottom = -18;
  key.shadow.camera.near = 2; key.shadow.camera.far = 80; key.shadow.bias = -0.0008;
  scene.add(key); scene.add(key.target);
  const l1 = new THREE.PointLight(0x3fe8ff, 80, 34, 2); l1.position.set(-8, 4, -4); scene.add(l1);
  const l2 = new THREE.PointLight(0xffa64d, 90, 36, 2); l2.position.set(7, 4.5, 2); scene.add(l2);
  const l3 = new THREE.PointLight(0xff5fd2, 70, 30, 2); l3.position.set(0, 5, -11); scene.add(l3);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(380, 190), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 62, -124); scene.add(sky);
  addCityBackdrop(scene, 0x51d0c0, { zNear: -38, zFar: -108, xHalf: 62, cell: 12, minH: 8, maxH: 42, signChance: 0.2 });

  // harbour water + neon reflections
  const water = new THREE.Mesh(new THREE.PlaneGeometry(300, 210), matStd(0x06101f, 0.18, 0.7));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.55, 25);
  scene.add(water);
  for (let i = 0; i < 14; i++) {
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5 + (i % 3) * 0.25, 16 + (i % 4) * 5), matBasic(i % 2 ? 0x2aa8c8 : 0xc845a8, { transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.rotation.x = -Math.PI / 2;
    gl.position.set(-22 + i * 3.3, -0.5, 22 + (i % 3) * 4);
    scene.add(gl);
  }

  // quay deck, top at y=0
  box(scene, 28.4, 0.5, 24.6, 0, -0.25, -2, matStd(0x161a2c, 0.55, 0.25), { recv: true });
  box(scene, 28.4, 0.08, 0.1, 0, 0.04, 10.24, matBasic(0x3fe8ff));
  for (let i = 0; i < 7; i++) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.6, 10), matStd(0x222838, 0.5, 0.5));
    bol.position.set(-12 + i * 4, 0.3, 9.9);
    bol.castShadow = true;
    scene.add(bol);
  }

  // warehouse back wall
  const fac = makeFacadeMaps(2);
  const facMat = new THREE.MeshStandardMaterial({ map: fac.map, emissiveMap: fac.emissiveMap, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.82, metalness: 0.05 });
  const roofMat = matStd(0x0a0718, 0.85, 0.1);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(28.4, 12, 1.0), [facMat, facMat, roofMat, roofMat, facMat, facMat]);
  wall.position.set(0, 6, -14.8);
  wall.receiveShadow = true;
  scene.add(wall);
  for (const dx of [-8, 0, 8]) {
    box(scene, 4.2, 3.2, 0.12, dx, 1.6, -14.24, matBasic(0xffd9a0));
    for (const ox of [-2.15, 2.15]) box(scene, 0.2, 3.4, 0.2, dx + ox, 1.7, -14.2, matStd(0x1a2032, 0.5, 0.4));
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 2.2), new THREE.MeshBasicMaterial({
    map: makeSignTexture('VESPER DOCKS', '#4fe6ff'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  sign.position.set(0, 7.6, -14.2);
  scene.add(sign);

  // loading dock platform, top y=1.2
  box(scene, 4.4, 1.2, 3.0, -11.0, 0.6, -12.75, matStd(0x222a40, 0.6, 0.2), { recv: true });
  box(scene, 4.4, 0.06, 0.08, -11.0, 1.22, -11.24, matBasic(0xffb15c));

  // shipping containers (2.5 x 2.6 x 6.0; alongZ switches the footprint)
  const contCols = [0x2f8fa8, 0xb85a3a, 0x6b45c9, 0x2f7a5a, 0xc89a2e];
  function container(cx, cy, cz, alongZ, col) {
    const w = alongZ ? 2.5 : 6.0, d = alongZ ? 6.0 : 2.5;
    box(scene, w, 2.6, d, cx, cy + 1.3, cz, matStd(col, 0.62, 0.22));
    box(scene, w * 0.94, 0.08, 0.06, cx, cy + 2.58, cz + d / 2 + 0.03, matStd(0x0d1220, 0.6, 0.3));
    box(scene, w * 0.9, 0.06, d * 0.06, cx, cy + 1.4, cz + d / 2 + 0.04, matBasic(0x9ff0ff, { transparent: true, opacity: 0.35 }));
  }
  // left rear stack (two bases + one on top, top y=5.2)
  container(-10.8, 0, -8.3, true, contCols[0]);
  container(-7.9, 0, -8.3, true, contCols[1]);
  container(-9.35, 2.6, -8.3, true, contCols[2]);
  // right rear stack
  container(7.9, 0, -8.3, true, contCols[3]);
  container(10.8, 0, -8.3, true, contCols[4]);
  container(9.35, 2.6, -8.3, true, contCols[1]);
  // mid singles along x (top y=2.6)
  container(-9.6, 0, -1.2, false, contCols[4]);
  container(9.6, 0, 1.0, false, contCols[2]);

  // crates in the right front corner
  box(scene, 1.2, 1.2, 1.2, 12.2, 0.6, 8.4, matStd(0x4a3a2a, 0.8, 0.05));
  box(scene, 1.0, 0.9, 1.0, 12.1, 1.65, 8.4, matStd(0x2f5a7a, 0.7, 0.1));

  // crane on the right rear
  const craneMat = matStd(0x2a3450, 0.45, 0.6);
  for (const [ox, oz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) {
    box(scene, 0.12, 11.2, 0.12, 12.8 + ox, 5.6, -4.8 + oz, craneMat);
  }
  for (const y of [3.0, 6.0, 9.0]) {
    box(scene, 0.95, 0.1, 0.1, 12.8, y, -5.15, craneMat);
    box(scene, 0.1, 0.1, 0.95, 12.45, y, -4.8, craneMat);
  }
  box(scene, 1.1, 0.9, 1.1, 12.8, 10.4, -4.8, matStd(0x1b2238, 0.5, 0.4));
  box(scene, 0.8, 0.32, 0.06, 12.8, 10.45, -4.22, matBasic(0xffc46b));
  box(scene, 8.5, 0.45, 0.5, 8.6, 11.3, -4.8, matStd(0x232a44, 0.45, 0.6));
  box(scene, 8.4, 0.07, 0.09, 8.6, 11.04, -4.8, matBasic(0xff5fd2));
  box(scene, 0.05, 4.4, 0.05, 5.0, 8.9, -4.8, matStd(0x11141c, 0.4, 0.7));
  box(scene, 0.5, 0.5, 0.5, 5.0, 6.6, -4.8, matStd(0x2a3450, 0.4, 0.7));

  // lamp posts
  const poleMat = matStd(0x232a46, 0.45, 0.55);
  for (const [lx, lz, col] of [[-13.2, 6.9, 0xffc46b], [13.2, 6.9, 0xff7ab8], [-13.2, 1.0, 0xffc46b], [12.9, 3.0, 0x3fe8ff]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 5.0, 6), poleMat);
    pole.position.set(lx, 2.5, lz);
    scene.add(pole);
    sphere(scene, 0.15, lx, 5.05, lz, matBasic(col), 8, 6);
  }

  // puddles
  for (const [px, pz, pw, pd] of [[-2.0, 5.9, 3.2, 1.2], [4.2, -6.8, 2.4, 1.0], [-4.0, 1.2, 2.0, 0.8]]) {
    const pud = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), matBasic(0x3a86c8, { transparent: true, opacity: 0.18, depthWrite: false }));
    pud.rotation.x = -Math.PI / 2;
    pud.position.set(px, 0.02, pz);
    scene.add(pud);
  }

  // moored boat on the water to the left
  box(scene, 2.6, 0.5, 7.5, -19, -0.4, 4, matStd(0x131a2c, 0.5, 0.3));
  box(scene, 2.0, 1.1, 2.6, -19, 0.5, 3.2, matStd(0x1a2236, 0.5, 0.3));
  box(scene, 1.8, 0.35, 0.08, -19, 0.75, 4.54, matBasic(0x3fe8ff));

  const w1 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.6, 6, 9), new THREE.MeshBasicMaterial({ color: 0x4fe6ff, wireframe: true, transparent: true, opacity: 0.45, toneMapped: false }));
  w1.position.set(-16, 19, -48);
  scene.add(w1);
  out.decor.push(w1);
  return out;
}

// ---------- district 5: Vesper Bridge ----------
export function buildBridge(scene) {
  const out = { decor: [] };
  scene.background = new THREE.Color(0x050618);
  scene.fog = new THREE.Fog(0x151232, 52, 200);
  scene.add(new THREE.HemisphereLight(0x9d8cff, 0x17122c, 1.15));
  const key = new THREE.DirectionalLight(0xffd2c2, 2.0);
  key.position.set(8, 24, 12);
  key.target.position.set(0, 1.5, -12);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -16; key.shadow.camera.right = 16; key.shadow.camera.top = 26; key.shadow.camera.bottom = -14;
  key.shadow.camera.near = 2; key.shadow.camera.far = 90; key.shadow.bias = -0.0008;
  scene.add(key); scene.add(key.target);
  const p1 = new THREE.PointLight(0xff4fd8, 80, 34, 2); p1.position.set(-4, 5, 2); scene.add(p1);
  const p2 = new THREE.PointLight(0x3fe8ff, 80, 34, 2); p2.position.set(4, 5, -8); scene.add(p2);
  const p3 = new THREE.PointLight(0xffb15c, 80, 36, 2); p3.position.set(0, 5, -20); scene.add(p3);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshBasicMaterial({ map: makeSkyTexture(), fog: false, depthWrite: false, toneMapped: false }));
  sky.position.set(0, 66, -136); scene.add(sky);
  addCityBackdrop(scene, 0xb21d6e, { zNear: -44, zFar: -112, xHalf: 64, cell: 12, minH: 8, maxH: 44, signChance: 0.2 });

  // river below + neon streaks on both sides
  const water = new THREE.Mesh(new THREE.PlaneGeometry(320, 240), matStd(0x050f20, 0.16, 0.75));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.75, 0);
  scene.add(water);
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.8 + (i % 3) * 0.35, 18 + (i % 4) * 5), matBasic(side > 0 ? 0x2aa8c8 : 0xc845a8, { transparent: true, opacity: 0.15, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.rotation.x = -Math.PI / 2;
    gl.position.set(side * (9 + (i % 4) * 2.2), -0.72, -8 + ((i * 3.2) % 18));
    scene.add(gl);
  }

  // bridge deck, top y=0, x -5.4..5.4, z -36..11
  box(scene, 10.8, 0.6, 47, 0, -0.3, -12.5, matStd(0x121527, 0.42, 0.45), { recv: true });
  for (const side of [-1, 1]) {
    box(scene, 1.5, 0.14, 47, side * 4.55, 0.07, -12.5, matStd(0x1c2140, 0.7, 0.15), { recv: true });
    box(scene, 0.12, 1.0, 47, side * 5.25, 0.55, -12.5, matStd(0x232a4a, 0.45, 0.55));
    box(scene, 0.08, 0.06, 47, side * 5.25, 1.1, -12.5, matBasic(side < 0 ? 0xff4fd8 : 0x3fe8ff));
    for (const pz of [-5, -19]) box(scene, 1.0, 6, 1.4, side * 3.5, -3.2, pz, matStd(0x141a30, 0.6, 0.3));
  }

  // road markings
  const dashMat = matBasic(0xffc46b, { transparent: true, opacity: 0.55 });
  for (let z = 8; z > -35; z -= 5.2) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.2), dashMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(0, 0.015, z);
    scene.add(d);
  }
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 47), matBasic(0x9fa8c8, { transparent: true, opacity: 0.4 }));
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(side * 3.55, 0.018, -12.5);
    scene.add(edge);
  }
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.0), matBasic(0xb9c8ff, { transparent: true, opacity: 0.35 }));
    s.rotation.x = -Math.PI / 2;
    s.position.set(-2.5 + i * 1.0, 0.02, 9.4);
    scene.add(s);
  }

  // neon truss portals at z = 2, -8, -18, -28
  const steel = matStd(0x1d2542, 0.45, 0.6);
  for (const pz of [2, -8, -18, -28]) {
    for (const side of [-1, 1]) box(scene, 0.5, 10.4, 0.5, side * 5.6, 5.2, pz, steel);
    box(scene, 12.2, 0.6, 0.55, 0, 10.2, pz, steel);
    box(scene, 10.6, 0.08, 0.09, 0, 9.86, pz, matBasic(pz === -8 ? 0x3fe8ff : 0xff4fd8));
    for (const side of [-1, 1]) box(scene, 1.6, 0.12, 0.12, side * 4.9, 9.1, pz, steel);
  }

  // maintenance perches on the z=-8 portal, platform top y=3.2
  for (const side of [-1, 1]) {
    box(scene, 2.0, 0.2, 2.4, side * 6.4, 3.1, -7.0, matStd(0x1b223c, 0.55, 0.35), { recv: true });
    box(scene, 0.06, 0.8, 2.4, side * 7.38, 3.6, -7.0, steel);
    box(scene, 2.0, 0.06, 0.06, side * 6.4, 3.26, -5.82, matBasic(side < 0 ? 0xff4fd8 : 0x3fe8ff));
  }

  // stalled van on the left roadway edge, roof top y=2.8
  box(scene, 2.2, 2.2, 4.6, -4.4, 1.4, -2.0, matStd(0x26304a, 0.45, 0.45));
  box(scene, 2.0, 0.3, 4.2, -4.4, 2.65, -2.0, matStd(0x1c2238, 0.4, 0.5));
  box(scene, 1.9, 0.55, 0.06, -4.4, 1.85, 0.32, matStd(0x0c1024, 0.15, 0.85));
  box(scene, 1.8, 0.09, 0.07, -4.4, 1.1, 0.36, matBasic(0xffd9a0));
  box(scene, 1.8, 0.09, 0.07, -4.4, 1.1, -4.36, matBasic(0xff2e6e));
  for (const dz of [-3.5, -1.6, 1.6, 3.5]) {
    for (const dx of [-0.95, 0.95]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 10), matStd(0x0b0912, 0.9, 0.1));
      wh.rotation.z = Math.PI / 2;
      wh.position.set(-4.4 + dx, 0.32, -2.0 + dz);
      scene.add(wh);
    }
  }

  // overhead toll gantry + bridge sign at z=-31
  for (const side of [-1, 1]) box(scene, 0.6, 10.4, 0.6, side * 5.9, 5.2, -31, steel);
  box(scene, 12.4, 0.7, 0.6, 0, 9.9, -31, steel);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 2.0), new THREE.MeshBasicMaterial({
    map: makeSignTexture('VESPER BRIDGE', '#ff5fd2'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false,
  }));
  sign.position.set(0, 8.45, -30.64);
  scene.add(sign);

  // lamp posts along the sidewalks
  const poleMat = matStd(0x232a46, 0.45, 0.55);
  for (const z of [5.0, -13.0, -23.5]) {
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 4.6, 6), poleMat);
      pole.position.set(side * 5.75, 2.3, z);
      scene.add(pole);
      sphere(scene, 0.13, side * 5.75, 4.55, z, matBasic(side < 0 ? 0xffc46b : 0xff7ab8), 8, 6);
    }
  }

  const w1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 0), new THREE.MeshBasicMaterial({ color: 0xff5fd2, wireframe: true, transparent: true, opacity: 0.45, toneMapped: false }));
  w1.position.set(16, 22, -56);
  scene.add(w1);
  out.decor.push(w1);
  return out;
}

export function buildWorld(scene) {
  return buildAvenue(scene);
}

export function buildLocation(scene, id) {
  let ref;
  if (id === 'rooftop') ref = buildRooftop(scene);
  else if (id === 'tower') ref = buildTower(scene);
  else if (id === 'docks') ref = buildDocks(scene);
  else if (id === 'bridge') ref = buildBridge(scene);
  else ref = buildAvenue(scene);

  // Scale all geometry 4.5x so spots/cameras (already scaled by scaleAllLocations)
  // line up with a world that matches 100m+ engagement distances.
  const S = 4.5;
  for (const child of scene.children) {
    if (child.isLight || child.isFog) continue; // lights work at any distance
    child.position.multiplyScalar(S);
    child.scale.multiplyScalar(S);
  }
  // Expand fog to match the bigger world
  if (scene.fog) { scene.fog.near *= S; scene.fog.far *= S; }
  return ref;
}

// ---------- 3D character models (Quaternius CC0 GLBs) ----------
const MODEL_TEMPLATES = {};
const MAT_SHARED = new Map();
const GEO_BOX = new Map();

function geoBox(w, h, d) {
  const k = `${w}|${h}|${d}`;
  if (!GEO_BOX.has(k)) GEO_BOX.set(k, new THREE.BoxGeometry(w, h, d));
  return GEO_BOX.get(k);
}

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
  const all = [...CAST, ...ENEMY_CASTS, SUBBOSS_CAST, ...BOSS_CASTS, HOSTAGE_CAST];
  const files = Array.from(new Set(all.map((c) => c.model)));
  return Promise.all(files.map((f) => loader.loadAsync('assets/people/' + f).then((gltf) => {
    const box3 = new THREE.Box3().setFromObject(gltf.scene);
    const h = Math.max(1, box3.max.y - box3.min.y);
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

function attachRifle(rig, height) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x1a1c26, roughness: 0.32, metalness: 0.72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0e1016, roughness: 0.5, metalness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a2c1c, roughness: 0.72, metalness: 0.08 });
  const red = new THREE.MeshBasicMaterial({ color: 0xff3b4e, toneMapped: false });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe3b58e, roughness: 0.8, metalness: 0.05 });
  const g = new THREE.Group();
  function part(w, h, d, mat, x, y, z, rz) {
    const m = new THREE.Mesh(geoBox(w, h, d), mat);
    m.position.set(x, y, z);
    if (rz) m.rotation.z = rz;
    m.castShadow = true;
    g.add(m);
    return m;
  }
  // one long rifle carried across the chest, stock -> receiver -> long barrel,
  // a scope and two red bands so the hostile reads from any distance
  part(0.34, 0.12, 0.065, wood, -0.4, -0.03, 0);
  part(0.36, 0.14, 0.08, steel, 0.0, 0.0, 0);
  part(0.58, 0.06, 0.06, dark, 0.46, 0.03, 0);
  part(0.1, 0.085, 0.085, steel, 0.78, 0.03, 0);
  part(0.1, 0.24, 0.06, dark, 0.07, -0.16, 0, -0.22);
  part(0.32, 0.075, 0.075, dark, 0.05, 0.15, 0);
  part(0.07, 0.16, 0.085, red, -0.16, 0.0, 0);
  part(0.07, 0.16, 0.085, red, 0.2, 0.0, 0);
  // add hands gripping the rifle - left hand on foregrip, right hand on pistol grip
  part(0.12, 0.15, 0.1, skin, 0.35, -0.08, 0); // left hand (front grip)
  part(0.1, 0.12, 0.09, skin, -0.25, -0.1, 0); // right hand (rear grip)
  g.scale.setScalar(1.08);
  g.position.set(0.04, height * 0.61, 0.27);
  g.rotation.set(0.12, -0.18, 0.72);
  rig.root.add(g);
  rig.rifle = g;
  rig.slungQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, -0.18, 0.72));
  rig.aimQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.04, -1.46, 0.08));
  rig.slungP = new THREE.Vector3(0.04, height * 0.61, 0.27);
  rig.aimP = new THREE.Vector3(0.18, height * 0.72, 0.3);
  rig.aimBlend = 0;
}

function createPersonRig(cast, height, opts) {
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
  const rig = { root, model, mixer, actions, animName: null };
  if (opts && opts.armed) attachRifle(rig, height);
  return rig;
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
  waveIdx: 0,
  wave: null,
  location: 'avenue',
  pendingStage: 0,
  route: 'a',
  routeMult: 1,
  chars: [],
  walkGroups: {},
  targetsTotal: 0,
  targetsDown: 0,
  timeLeft: 0,
  timeMax: 96,
  mag: MAG_SIZE,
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
  hurt: 0,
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
  vantageName: '',
  dangerKey: '',
};

// ---------- runtime objects ----------
let stageEl, canvasEl, lensEl, fx;
let rendererW, rendererL, scene = null, wideCam, scopeCam, worldRef;
let WORLD_SCENES = {};
let ui = {};
let music = null, shotSnd = null, dieSnd = null;
let briefOpen = false;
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
function sfxDanger() {
  tone(1320, 0.07, 'square', 0.05);
  tone(1320, 0.07, 'square', 0.05, null, 0.12);
}
function sfxEnemyShot() {
  tone(150, 0.22, 'sawtooth', 0.15, 70);
  tone(900, 0.05, 'square', 0.05, 300);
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
  return new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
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
    if (sg && sg < 180) return sg;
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
    if (sg && sg < 130) return sg;
  }
  return 40;
}

function applyLocation(locId, wave) {
  const L = LOCATIONS[locId] || LOCATIONS.avenue;
  const cam = wave && wave.vantage ? wave.vantage.cam : L.cam;
  const look = wave && wave.vantage ? wave.vantage.look : L.look;
  CAM_V.set(cam.x, cam.y, cam.z);
  LOOK_V.set(look.x, look.y, look.z);
  wideCam.position.copy(CAM_V);
  wideCam.lookAt(LOOK_V);
  wideCam.updateMatrixWorld(true);
  scopeCam.position.copy(CAM_V);
  scopeCam.lookAt(LOOK_V);
  scopeCam.updateMatrixWorld(true);
  const entry = WORLD_SCENES[locId] || WORLD_SCENES.avenue;
  scene = entry.scene;
  worldRef = { decor: entry.decor };
  S.location = locId;
  S.vantageName = wave && wave.vantage ? wave.vantage.name : (L.vantages && L.vantages[0] ? L.vantages[0].name : '');
}

// ---------- game flow ----------
function loadWave(wave) {
  if (!scene) return;
  if (S.crowdGroup) scene.remove(S.crowdGroup);
  applyLocation(S.contract.location, wave);
  S.crowdGroup = new THREE.Group();
  scene.add(S.crowdGroup);

  S.walkGroups = {};
  for (const k of Object.keys(wave.walkGroups || {})) S.walkGroups[k] = Object.assign({}, wave.walkGroups[k]);

  S.chars = wave.chars.map((ch) => {
    const armed = ch.role === 'enemy' || ch.role === 'boss' || ch.role === 'subboss';
    const rig = createPersonRig(ch.cast, ch.height, { armed });
    if (rig) {
      rig.root.position.set(ch.x, ch.y || 0, ch.z);
      rig.root.rotation.y = ch.faceY;
      S.crowdGroup.add(rig.root);
      if (ch.walk) setAnim(rig, 'Walk', { speed: (wave.walkGroups[ch.walk] || {}).speed || 0.9 });
      else if (ch.pose === 'sit') setAnim(rig, 'SitDown', { freeze: true });
      else setAnim(rig, 'Idle');
    }
    return Object.assign({}, ch, { rig, down: false, aimT: 0, inDanger: false, kick: 0 });
  });
  for (const ch of S.chars) {
    if (ch.role === 'contract') ch.aimT = 1e9;
    else if (ch.isTarget) ch.aimT = initialAimT(ch.role, ch.tag);
  }
  S.wave = wave;
  S.targetsTotal = wave.targets.length;
  S.targetsDown = 0;
  S.timeLeft = wave.time;
  S.timeMax = wave.time;
  S.mag = MAG_SIZE;
  S.reloadT = 0;
  S.shot = null;
  S.hurt = 0;
  S.dangerKey = '';
  S.danger = false;
  for (const e of S.effects) for (const sc of Object.values(WORLD_SCENES)) sc.scene.remove(e.mesh);
  S.effects = [];
  S.popups = [];
  S.banner = null;
  S.pointer.x = S.cssW * 0.5;
  S.pointer.y = S.cssH * 0.52;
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
  S.contract = c;
  S.contractIdx = i;
  S.stage = i;
  S.waveIdx = 0;
  S.wind = c.wind;
  loadWave(c.waves[0]);
  setPhase('playing');
  startMusic();
  sfxBolt();
  if (canvasEl && canvasEl.focus) canvasEl.focus({ preventScroll: true });
}

function beginRun(seedStr, startAt) {
  ensureAudio();
  S.seedStr = String(seedStr).toUpperCase();
  S.seed = hashSeed(S.seedStr);
  S.score = 0; S.strikes = 0; S.cleared = 0; S.shots = 0; S.hits = 0; S.heads = 0; S.bestShot = 0;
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
  const cur = S.contract;
  const nextDef = STAGES[S.pendingStage];
  ui.routeEyebrow.textContent = `stage ${S.contractIdx + 1} clear \u00b7 ${S.score} pts`;
  ui.routeTitle.textContent = `next: ${nextDef.tag.toLowerCase()} \u00b7 ${nextDef.place}`;
  if (ui.routeStory) ui.routeStory.textContent = `${cur.storyOut} ${nextDef.storyIn}`;
  ui.routeLine.textContent = `choose the road for ${nextDef.title}:`;
  if (ui.routeABtn) ui.routeABtn.innerHTML = '<span>low road</span><small>standard route &middot; x1.00</small>';
  if (ui.routeBBtn) ui.routeBBtn.innerHTML = '<span>high road</span><small>extra gunman each wave &middot; x1.35</small>';
  updateHud();
  setPhase('route');
}

function chooseRoute(route) {
  if (S.phase !== 'route') return;
  ensureAudio();
  S.route = route === 'b' ? 'b' : 'a';
  S.routeMult = route === 'b' ? 1.35 : 1;
  startStage(S.pendingStage);
}

function resetWave(title, sub) {
  S.banner = { text: title, sub, t: 0, life: 1.7, kind: 'bad' };
  S.transition = 1.6;
  S.transitionAction = 'retry';
  setPhase('resolved');
  updateHud();
}

function advanceAfterResolve() {
  const act = S.transitionAction;
  S.transitionAction = null;
  if (act === 'retry') {
    if (S.strikes >= MAX_STRIKES) { endRun(); return; }
    loadWave(S.contract.waves[S.waveIdx]);
    setPhase('playing');
    sfxBolt();
    return;
  }
  if (act === 'wave') {
    S.waveIdx++;
    if (S.waveIdx >= S.contract.waves.length) { endRun(); return; }
    const nextWave = S.contract.waves[S.waveIdx];
    loadWave(nextWave);
    S.banner = {
      text: 'VANTAGE SHIFT',
      sub: `${nextWave.vantage.name} \u00b7 wave ${S.waveIdx + 1} of ${S.contract.waves.length}`,
      t: 0, life: 2.2, kind: 'good',
    };
    setPhase('playing');
    sfxBolt();
    return;
  }
  if (act === 'stage') {
    const next = S.contractIdx + 1;
    if (next >= STAGE_COUNT) { endRun(); return; }
    S.pendingStage = next;
    openRouteChoice();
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
  else if (S.cleared >= STAGE_COUNT) { eyebrow = 'watch complete'; title = 'the avenue is quiet until morning'; }
  else { eyebrow = 'the night got away'; title = 'dawn came early'; }
  ui.overEyebrow.textContent = eyebrow;
  ui.overTitle.textContent = title;
  if (ui.overStory) {
    ui.overStory.textContent = S.strikes >= MAX_STRIKES
      ? 'The gunmen got the upper hand tonight. The family is still out there, and the avenue is still waiting.'
      : (STAGES[STAGES.length - 1].storyOut || '');
  }
  const rows = [
    ['rank', `${rank.rank} \u00b7 ${rank.comment}`],
    ['score', String(S.score)],
    ['stages cleared', `${S.cleared} / ${STAGE_COUNT}`],
    ['accuracy', `${acc}%  (${S.hits} / ${S.shots})`],
    ['headshots', String(S.heads)],
    ['longest shot', S.bestShot ? `${Math.round(S.bestShot)} m` : 'none'],
    ['best watch', String(S.best)],
  ];
  ui.report.textContent = '';
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    ui.report.append(dt, dd);
  }
  S.copyText = `silent vesper - seed ${S.seedStr} - rank ${rank.rank} - score ${S.score} - ${S.cleared}/${STAGE_COUNT} stages - ${acc}% accuracy - ${S.heads} headshots - longest ${Math.round(S.bestShot || 0)} m - best ${S.best}`;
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
    if (canvasEl && canvasEl.focus) canvasEl.focus({ preventScroll: true });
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

function enemyShoot(ch) {
  if (S.phase !== 'playing' || ch.down) return;
  S.strikes++;
  S.streak = 0;
  S.hurt = 1;
  ch.kick = 1;
  sfxEnemyShot();
  sfxBad();
  const sc = worldToScreen(_v.set(ch.x, (ch.y || 0) + ch.height + 0.25, ch.z));
  addPopup(sc.x, sc.y - 14, 'DANGER! YOU WERE SHOT  - STRIKE', 'bad', 1.7);
  spawnImpactFx(new THREE.Vector3(ch.x, (ch.y || 0) + ch.height * 0.72, ch.z + 0.22), 'bad');
  if (S.strikes >= MAX_STRIKES) {
    S.strikes = MAX_STRIKES;
    S.banner = { text: 'YOU WERE SHOT', sub: `${ch.role === 'boss' ? 'the boss' : ch.role === 'subboss' ? 'the sub-boss' : 'a gunman'} fired before you dropped them`, t: 0, life: 1.6, kind: 'bad' };
    updateHud();
    endRun();
    return;
  }
  S.banner = { text: 'YOU WERE SHOT', sub: 'a target fired first - strike - drop the blinking one next time', t: 0, life: 1.5, kind: 'bad' };
  updateHud();
}

// ---------- firing (unlimited shots, 5-round mag + auto reload) ----------
function fire() {
  if (S.phase !== 'playing' || S.shot || S.reloadT > 0 || S.mag <= 0) return;
  ensureAudio();
  S.mag--;
  S.shots++;
  if (S.mag <= 0) S.reloadT = RELOAD_TIME;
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
  const hits = findAllHits(CAM_V, shot.dir, shot.right, S.wind, S.chars);
  if (!hits.length) {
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
    updateHud();
    return;
  }

  // ---- bullet penetration: round passes through every target in line ----
  // Process all hits front to back. Civilians/hostages still cost a strike and
  // end the shot (you cannot shoot through a person without consequence), but
  // armed targets in line all take the round — just like Silent Scope's
  // signature penetration mechanic.
  let hitAnyTarget = false;
  let hitCivilian = false;
  let penetrateCount = 0;

  for (const hit of hits) {
    const ch = hit.p;
    const baseY = ch.y || 0;
    const sc = worldToScreen(_v.set(ch.x, baseY + ch.height + 0.25, ch.z));

    // ---- civilians / hostage: one strike, shot stops here ----
    if (ch.role === 'civilian' || ch.role === 'hostage') {
      if (hitCivilian) continue; // already penalised this shot
      ch.down = true;
      S.streak = 0;
      S.strikes++;
      spawnImpactFx(hit.point, 'bad');
      const label = ch.role === 'hostage' ? 'HOSTAGE HIT' : 'CIVILIAN HIT';
      addPopup(sc.x, sc.y - 14, label + '  - STRIKE', 'bad', 1.5);
      S.mark = 1; S.markKind = 'bad';
      S.flash = Math.max(S.flash, 0.4);
      sfxBad();
      hitCivilian = true;
      if (S.strikes >= MAX_STRIKES) {
        S.strikes = MAX_STRIKES;
        S.banner = { text: label, sub: 'that is the third strike', t: 0, life: 1.5, kind: 'bad' };
        updateHud();
        endRun();
        return;
      }
      if (ch.role === 'hostage') {
        resetWave('HOSTAGE HIT', 'the kneeling hostage is down - strike');
        return;
      }
      S.banner = { text: 'CIVILIAN HIT', sub: 'strike - watch your backdrop', t: 0, life: 1.3, kind: 'bad' };
      updateHud();
      continue;
    }

    // ---- armed targets: bullet passes through all of them ----
    if (ch.armor > 0 && !hit.head) {
      ch.armor--;
      spawnImpactFx(hit.point, 'armor');
      addPopup(sc.x, sc.y - 14, 'ARMOURED - GO FOR THE HEAD', 'bad', 1.5);
      S.mark = 1; S.markKind = 'bad';
      sfxMiss();
      S.streak = 0;
      continue;
    }
    ch.down = true;
    spawnImpactFx(hit.point, 'good');
    S.hits++;
    S.targetsDown++;
    const range = Math.hypot(ch.x - CAM_V.x, baseY + 1.0 - CAM_V.y, ch.z - CAM_V.z);
    S.bestShot = Math.max(S.bestShot, range);
    S.streak++;
    if (hit.head) S.heads++;
    penetrateCount++;
    hitAnyTarget = true;
    const mult = comboMult();
    const isContract = ch.role === 'contract';
    const basePts = ch.role === 'boss' ? 350 : ch.role === 'subboss' ? 220 : isContract ? 450 : 120;
    const rangeBonus = Math.round(range / 2);
    const headMult = hit.head ? 2 : 1;
    // penetration bonus: each extra target through adds +25% to that hit's payout
    const penMult = penetrateCount > 1 ? 1 + (penetrateCount - 1) * 0.25 : 1;
    const pts = Math.round((basePts + rangeBonus) * headMult * mult * S.routeMult * penMult);
    S.score += pts;
    const bonusT = isContract ? 4.0 : 2.0;
    S.timeLeft = Math.min(S.timeMax + 12, S.timeLeft + bonusT);
    const zone = hit.head ? 'HEADSHOT' : 'BODY HIT';
    const penTag = penetrateCount > 1 ? ` \u00b7 PEN x${penetrateCount}` : '';
    const tag = `${zone}  +${pts}  +${bonusT.toFixed(1)}s`
      + (mult > 1 ? `  x${mult.toFixed(2)}` : '')
      + penTag
      + (S.targetsTotal > 1 ? `  (${S.targetsDown}/${S.targetsTotal})` : '');
    addPopup(sc.x, sc.y - 14 - (penetrateCount - 1) * 22, tag, 'good', 1.6);
    if (isContract) addPopup(sc.x, Math.max(26, sc.y - 40 - (penetrateCount - 1) * 22), `CONTRACT ELIMINATED \u00b7 ${ch.name || 'target'}`, 'good', 2.1);
    S.mark = 1; S.markKind = 'good';
    sfxGood(hit.head);
    playDieSnd();
  }

  if (hitCivilian) { updateHud(); return; }

  if (S.targetsDown >= S.targetsTotal) {
    const lastWave = S.waveIdx + 1 >= S.contract.waves.length;
    if (!lastWave) {
      S.transition = 1.4;
      S.transitionAction = 'wave';
      S.banner = {
        text: `WAVE ${S.waveIdx + 1} CLEAR`,
        sub: `${S.score} pts \u00b7 next wave incoming`,
        t: 0, life: 1.4, kind: 'good',
      };
    } else {
      S.cleared++;
      S.transition = 1.7;
      S.transitionAction = 'stage';
      S.banner = {
        text: `${S.contract.tag} CLEAR`,
        sub: `${S.score} pts \u00b7 ${Math.max(0, Math.ceil(S.timeLeft))}s left`,
        t: 0, life: 1.7, kind: 'good',
      };
    }
    setPhase('resolved');
  }
  updateHud();
}

// ---------- input ----------
function setZoom(z) {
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

function syncFullscreenLabels() {
  const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (ui.fsBtn) ui.fsBtn.textContent = on ? 'exit full' : 'full screen';
  if (ui.fsHudBtn) ui.fsHudBtn.textContent = on ? 'exit full' : 'full screen';
  setTimeout(resize, 0);
}
function toggleFullscreen() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      return;
    }
    const el = stageEl;
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } catch (e) { /* ignore */ }
}

function toggleMute() {
  S.muted = !S.muted;
  if (music) music.muted = S.muted;
  if (shotSnd) shotSnd.muted = S.muted;
  if (dieSnd) dieSnd.muted = S.muted;
  if (master) master.gain.value = S.muted ? 0 : 0.225;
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
    if (k === 't' || k === 'T') { toggleBrief(); e.preventDefault(); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      S.keys[k] = true;
      if (S.phase === 'playing') e.preventDefault();
      return;
    }
    if (k === 'Enter' || k === 'f' || k === 'F') {
      if (S.phase === 'playing') { fire(); e.preventDefault(); }
      return;
    }
    if (k === 'r' || k === 'R') {
      if (S.phase === 'playing' && S.reloadT <= 0 && S.mag < MAG_SIZE) {
        S.reloadT = RELOAD_TIME;
        updateHud();
      }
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

  // clicks and moves inside the HUD must not aim or fire the rifle
  if (ui.hudLeft) {
    for (const evt of ['pointerdown', 'pointermove', 'click', 'dblclick', 'contextmenu']) {
      ui.hudLeft.addEventListener(evt, (e) => e.stopPropagation());
    }
  }
  if (ui.briefBtn) ui.briefBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleBrief(); });
  if (ui.fsBtn) ui.fsBtn.addEventListener('click', () => { ensureAudio(); toggleFullscreen(); });
  if (ui.fsHudBtn) ui.fsHudBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFullscreen(); });
  document.addEventListener('fullscreenchange', syncFullscreenLabels);
  document.addEventListener('webkitfullscreenchange', syncFullscreenLabels);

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
  if (!ui.targetList || !S.wave) return;
  let html = '';
  const list = S.wave.targetsInfo.slice().sort((a, b2) => (a.contract ? 0 : 1) - (b2.contract ? 0 : 1));
  for (const t of list) {
    const ch = S.chars.find((c) => c.tag === t.tag);
    const done = !ch || ch.down;
    const danger = !done && !t.contract && ch.aimT <= DANGER_LEAD;
    const isC = t.key === 'contract';
    const tagLabel = isC ? 'contract' : t.key === 'boss' ? 'boss &middot; armoured' : t.key === 'subboss' ? 'sub-boss &middot; armoured' : 'gunman';
    
    // Contract targets: show vague description, not the name
    const displayLabel = isC 
      ? `unknown target &middot; ${t.label}`  // just appearance, no name
      : (t.name ? t.name + ' &middot; ' : '') + t.label;
    
    html += `<li class="target-chip${done ? ' done' : ''}${danger ? ' danger' : ''}${isC ? ' contract' : ''}">`
      + `<span class="tnum${isC ? ' contract' : ''}">${isC ? '\u25c6' : t.tag}</span>`
      + `<i class="swatch" style="background:${t.cast.hairHex}"></i><i class="swatch" style="background:${t.cast.jacketHex}"></i>`
      + `<span class="ttext">${displayLabel}</span>`
      + `<span class="ttag">${tagLabel}</span>`
      + `<span class="tplace">${t.place}</span>`
      + (danger ? '<span class="tdanger">DANGER</span>' : '')
      + '</li>';
  }
  ui.targetList.innerHTML = html;
}

function updateHud() {
  if (!ui.score) return;
  const c = S.contract;
  const waves = c ? c.waves.length : WAVES_PER_STAGE;
  const w = S.wave;
  const vantage = w && w.vantage ? w.vantage.name : S.vantageName;
  const rng = w && w.rangeMin != null ? `${w.rangeMin}-${w.rangeMax}` : (c ? `${c.rangeMin}-${c.rangeMax}` : '');
  ui.contractNum.textContent = c
    ? `stage ${S.contractIdx + 1} / ${STAGE_COUNT} \u00b7 wave ${S.waveIdx + 1} / ${waves} \u00b7 ${w ? w.targets.length : 0} targets`
    : `stage 1 / ${STAGE_COUNT}`;
  if (ui.scenarioLine) ui.scenarioLine.textContent = c ? `${c.tag.toLowerCase()} \u00b7 ${c.title} \u00b7 ${vantage} \u00b7 ${rng} m` : '';
  renderTargets();
  if (ui.scenarioNote) {
    const note = S.wave ? S.wave.note : '';
    ui.scenarioNote.hidden = !note;
    if (note) ui.scenarioNote.textContent = note;
  }
  ui.score.textContent = String(S.score);
  if (ui.combo) ui.combo.textContent = S.streak > 1 ? `x${comboMult().toFixed(2)}` : '';
  let ammoHtml = '';
  for (let i = 0; i < MAG_SIZE; i++) ammoHtml += `<i class="mk round${i < S.mag ? '' : ' spent'}"></i>`;
  ui.ammo.innerHTML = ammoHtml;
  if (ui.ammo.classList) ui.ammo.classList.toggle('reloading', S.reloadT > 0);
  let strikeHtml = '';
  for (let i = 0; i < MAX_STRIKES; i++) strikeHtml += `<i class="mk strike${i < S.strikes ? ' spent' : ''}"></i>`;
  ui.strikes.innerHTML = strikeHtml;
  updateTimeBar();
}

function updateTimeBar() {
  if (!ui.timebar) return;
  const total = S.timeMax || 96;
  const pct = clamp((S.timeLeft / total) * 100, 0, 100);
  ui.timebar.style.width = pct.toFixed(1) + '%';
  ui.timebar.classList.toggle('low', S.timeLeft < 15 && S.phase === 'playing');
  if (ui.timeNum) ui.timeNum.textContent = String(Math.max(0, Math.ceil(S.timeLeft)));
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

  S.dir.copy(aimDir()).normalize();
  S.right.crossVectors(S.dir, UP_V).normalize();
  syncScopeCamera();
  S.rangeNow = computeRange();

  S.flash = Math.max(0, S.flash - dt * 7);
  S.hurt = Math.max(0, S.hurt - dt * 1.9);
  S.mark = Math.max(0, S.mark - dt * 3.4);
  if (S.banner) S.banner.t += dt;

  if (S.reloadT > 0) {
    S.reloadT -= dt;
    if (S.reloadT <= 0) {
      S.reloadT = 0;
      S.mag = MAG_SIZE;
      sfxBolt();
      updateHud();
    }
  }

  if (worldRef && !REDUCED) {
    for (const m of worldRef.decor) {
      m.rotation.y += dt * 0.28;
      m.rotation.x += dt * 0.11;
    }
  }

  for (const g of Object.values(S.walkGroups)) {
    g.pos += g.speed * g.dir * dt;
    if (g.pos < g.min) { g.pos = g.min; g.dir = 1; }
    if (g.pos > g.max) { g.pos = g.max; g.dir = -1; }
  }

  // NPC collision avoidance: walkers on the same lane slow down when too close
  // to another character ahead of them, so they don't ghost through bodies.
  const AVOID_DIST = 1.8; // minimum separation in world units
  const walkers = S.chars.filter((c) => c.walk && !c.down);
  for (const w of walkers) {
    const wg = S.walkGroups[w.walk];
    if (!wg) continue;
    const wPos = wg.pos + (w.off || 0);
    for (const other of walkers) {
      if (other === w) continue;
      const og = S.walkGroups[other.walk];
      if (!og) continue;
      // only avoid characters on the same lane (same axis, same fixed coord, close z/x)
      if (wg.axis !== og.axis) continue;
      const fixedDiff = wg.axis === 'x'
        ? Math.abs(wg.fixedZ - og.fixedZ)
        : Math.abs(wg.fixedX - og.fixedX);
      if (fixedDiff > 2.0) continue;
      const oPos = og.pos + (other.off || 0);
      const ahead = (oPos - wPos) * wg.dir;
      if (ahead > 0 && ahead < AVOID_DIST) {
        // too close to someone ahead — slow down proportionally
        const slow = ahead / AVOID_DIST;
        wg.pos -= wg.speed * wg.dir * dt * (1 - slow);
      }
    }
  }

  for (const p of S.chars) {
    if (p.rig) p.rig.mixer.update(dt);
    if (p.down) {
      if (p.rig && p.rig.animName !== 'Death') setAnim(p.rig, 'Death');
      if (p.rig && p.rig.rifle) p.rig.rifle.visible = false;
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
    // armoured gunmen shoulder the rifle at the scope when taking aim, then fire
    if (p.rig && p.rig.rifle) {
      const aiming = p.role !== 'contract' && p.isTarget && p.aimT <= DANGER_LEAD;
      if (aiming) p.faceY = 0;
      if (p.rig.aimQ) {
        p.rig.aimBlend = clamp(p.rig.aimBlend + (aiming ? 1 : -1) * dt * 5.5, 0, 1);
        p.rig.rifle.quaternion.copy(p.rig.slungQ).slerp(p.rig.aimQ, p.rig.aimBlend);
        p.rig.rifle.position.copy(p.rig.slungP).lerp(p.rig.aimP, p.rig.aimBlend);
      }
      p.kick = Math.max(0, (p.kick || 0) - dt * 5.5);
      if (p.kick > 0) p.rig.rifle.position.x -= p.kick * 0.1;
    }
    if (p.rig) {
      p.rig.root.position.set(p.x, p.y || 0, p.z);
      p.rig.root.rotation.y = p.faceY;
    }
  }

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
    // enemies take aim on their own clocks; when one fires it costs a strike
    const fired = stepAims(S.chars, dt);
    for (const ch of fired) {
      if (S.phase !== 'playing') break;
      enemyShoot(ch);
    }
    if (S.phase === 'playing') {
      let dangerKey = '';
      let anyDanger = false;
      for (const c of S.chars) {
        if (!c.isTarget || c.down || c.role === 'contract') { c.inDanger = false; continue; }
        const d = c.aimT <= DANGER_LEAD;
        if (d && !c.inDanger) sfxDanger();
        c.inDanger = d;
        if (d) { anyDanger = true; dangerKey += c.tag + ','; }
      }
      S.danger = anyDanger;
      if (dangerKey !== S.dangerKey) { S.dangerKey = dangerKey; renderTargets(); }
      S.timeLeft -= dt;
      updateTimeBar();
      if (S.timeLeft <= 0) {
        S.timeLeft = 0;
        S.strikes++;
        S.streak = 0;
        sfxBad();
        if (S.strikes >= MAX_STRIKES) {
          S.strikes = MAX_STRIKES;
          S.banner = { text: 'TIME UP', sub: 'the wave clock ran out', t: 0, life: 1.5, kind: 'bad' };
          updateHud();
          endRun();
        } else {
          resetWave('TIME UP', 'the wave clock ran out - strike');
        }
      }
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

function drawTargetMarker(g, x, y, tag, danger, frac, scale) {
  const s = scale || 1;
  const pulse = 0.7 + 0.3 * Math.sin(S.clock * 14 + tag);
  const col = danger ? `rgba(255,72,84,${0.65 + 0.35 * pulse})` : 'rgba(255,104,104,0.92)';
  g.save();
  g.translate(x, y);
  // numbered badge above the head, matching the top-left target list
  const bw = 20 * s, bh = 16 * s;
  const top = -bh - 12 * s;
  g.fillStyle = danger ? `rgba(255,52,64,${0.72 + 0.28 * pulse})` : 'rgba(14,10,22,0.88)';
  g.strokeStyle = danger ? 'rgba(255,235,235,0.95)' : 'rgba(255,120,120,0.95)';
  g.lineWidth = 1.4;
  const rr = 4 * s;
  g.beginPath();
  g.moveTo(-bw / 2 + rr, top);
  g.lineTo(bw / 2 - rr, top);
  g.quadraticCurveTo(bw / 2, top, bw / 2, top + rr);
  g.lineTo(bw / 2, -12 * s - rr);
  g.quadraticCurveTo(bw / 2, -12 * s, bw / 2 - rr, -12 * s);
  g.lineTo(-bw / 2 + rr, -12 * s);
  g.quadraticCurveTo(-bw / 2, -12 * s, -bw / 2, -12 * s - rr);
  g.lineTo(-bw / 2, top + rr);
  g.quadraticCurveTo(-bw / 2, top, -bw / 2 + rr, top);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#fff6e8';
  g.font = `700 ${11 * s}px ui-monospace, "Courier New", monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(String(tag), 0, -12 * s - bh / 2);
  // pointer chevron
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(0, -3 * s);
  g.lineTo(-6 * s, -10 * s);
  g.lineTo(6 * s, -10 * s);
  g.closePath();
  g.fill();
  if (danger) {
    // countdown ring that closes as the enemy is about to fire
    const rr2 = 23 * s;
    g.strokeStyle = 'rgba(255,235,235,0.28)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.arc(0, -16 * s, rr2, 0, TAU);
    g.stroke();
    g.strokeStyle = `rgba(255,72,84,${0.7 + 0.3 * pulse})`;
    g.lineWidth = 3.4;
    g.beginPath();
    g.arc(0, -16 * s, rr2, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(frac, 0, 1));
    g.stroke();
    // corner brackets
    const b = 27 * s;
    g.strokeStyle = `rgba(255,80,92,${0.6 + 0.4 * pulse})`;
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(-b, -16 * s - b); g.lineTo(-b, -16 * s - b + 7 * s); g.moveTo(-b, -16 * s - b); g.lineTo(-b + 7 * s, -16 * s - b);
    g.moveTo(b, -16 * s - b); g.lineTo(b, -16 * s - b + 7 * s); g.moveTo(b, -16 * s - b); g.lineTo(b - 7 * s, -16 * s - b);
    g.moveTo(-b, 14 * s); g.lineTo(-b, 14 * s - 7 * s); g.moveTo(-b, 14 * s); g.lineTo(-b + 7 * s, 14 * s);
    g.moveTo(b, 14 * s); g.lineTo(b, 14 * s - 7 * s); g.moveTo(b, 14 * s); g.lineTo(b - 7 * s, 14 * s);
    g.stroke();
    g.fillStyle = `rgba(255,72,84,${0.72 + 0.28 * pulse})`;
    g.font = `800 ${11 * s}px ui-monospace, "Courier New", monospace`;
    g.fillText('DANGER', 0, -16 * s - 27 * s - 5 * s);
  }
  g.restore();
}

function drawContractReveal(g, x, y, s, ch) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = 'rgba(255,214,110,0.95)';
  g.fillStyle = 'rgba(22,15,4,0.82)';
  g.lineWidth = 1.6;
  g.beginPath();
  g.moveTo(0, -14 * s); g.lineTo(10 * s, 0); g.lineTo(0, 14 * s); g.lineTo(-10 * s, 0); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,220,120,1)';
  g.font = '800 ' + (9 * s) + 'px ui-monospace, "Courier New", monospace';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('C', 0, 0.5);
  g.font = '700 ' + (10 * s) + 'px ui-monospace, "Courier New", monospace';
  g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 6;
  g.fillText('CONTRACT \u00b7 ' + (ch.name || 'target'), 0, -22 * s);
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

  // numbered guard indicators in the wide view and inside the scope;
  // the contract target stays hidden in the crowd until your reticle is on them
  if (S.wave && (S.phase === 'playing' || S.phase === 'paused' || S.phase === 'resolved')) {
    for (const ch of S.chars) {
      if (!ch.isTarget || ch.down || ch.role === 'contract') continue;
      const hy = (ch.y || 0) + ch.height + 0.16;
      const danger = ch.aimT <= DANGER_LEAD;
      const frac = clamp(ch.aimT / DANGER_LEAD, 0, 1);
      _v2.set(ch.x, hy, ch.z).project(wideCam);
      if (_v2.z > -1 && _v2.z < 1) {
        const sx = (_v2.x * 0.5 + 0.5) * w;
        const sy = (-_v2.y * 0.5 + 0.5) * h;
        const insideLens = Math.hypot(sx - lx, sy - ly) < R + 10;
        if (!insideLens && sx > 8 && sx < w - 8 && sy > 12 && sy < h - 8) {
          drawTargetMarker(g, sx, sy, ch.tag, danger, frac, 1);
        }
      }
      _v2.set(ch.x, hy, ch.z).project(scopeCam);
      if (_v2.z > -1 && _v2.z < 1) {
        const dx = _v2.x * R;
        const dy = -_v2.y * R;
        if (Math.hypot(dx, dy) < R - 20) {
          drawTargetMarker(g, lx + dx, ly + dy, ch.tag, danger, frac, 1.25);
        }
      }
    }
    for (const ch of S.chars) {
      if (ch.role !== 'contract' || ch.down) continue;
      const hy = (ch.y || 0) + ch.height + 0.16;
      _v2.set(ch.x, hy, ch.z).project(wideCam);
      let shown = false;
      if (_v2.z > -1 && _v2.z < 1) {
        const sx = (_v2.x * 0.5 + 0.5) * w;
        const sy = (-_v2.y * 0.5 + 0.5) * h;
        const inLens = Math.hypot(sx - lx, sy - ly) < R + 10;
        if (!inLens && sx > 16 && sx < w - 16 && sy > 40 && sy < h - 10 && Math.hypot(sx - S.pointer.x, sy - S.pointer.y) < 86) {
          drawContractReveal(g, sx, sy, 1, ch);
          shown = true;
        }
      }
      if (!shown) {
        _v2.set(ch.x, hy, ch.z).project(scopeCam);
        if (_v2.z > -1 && _v2.z < 1) {
          const dx = _v2.x * R;
          const dy = -_v2.y * R;
          if (Math.hypot(dx, dy) < 56) drawContractReveal(g, lx + dx, ly + dy, 1.25, ch);
        }
      }
    }
  }

  // time-crisis style danger warning when a target is about to fire back
  if (S.phase === 'playing') {
    const aiming = S.chars.filter((c) => c.isTarget && !c.down && c.aimT <= DANGER_LEAD);
    if (aiming.length > 0) {
      const pulse = 0.55 + 0.45 * Math.abs(Math.sin(S.clock * 7));
      const bossAiming = aiming.some((c) => c.role === 'boss');
      g.save();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const ty2 = h * 0.135;
      g.fillStyle = `rgba(16,4,8,${0.55 + 0.2 * pulse})`;
      g.fillRect(w / 2 - 182, ty2 - 22, 364, 46);
      g.strokeStyle = `rgba(255,72,84,${0.6 + 0.35 * pulse})`;
      g.lineWidth = 2;
      g.strokeRect(w / 2 - 182, ty2 - 22, 364, 46);
      g.font = '800 28px ui-monospace, "Courier New", monospace';
      g.fillStyle = `rgba(255,82,94,${pulse})`;
      g.shadowColor = 'rgba(0,0,0,0.9)';
      g.shadowBlur = 8;
      g.fillText('DANGER', w / 2, ty2 - 5);
      g.font = '600 11px ui-monospace, "Courier New", monospace';
      g.fillStyle = 'rgba(255,225,215,0.92)';
      g.fillText(bossAiming ? 'boss is taking aim - drop them before the ring closes' : 'a target is taking aim - drop the blinking number first', w / 2, ty2 + 13);
      g.restore();
    }
  }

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
  if (S.hurt > 0) {
    const a = S.hurt;
    const hv = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.7);
    hv.addColorStop(0, 'rgba(255,30,50,0)');
    hv.addColorStop(1, `rgba(255,30,50,${0.5 * a})`);
    g.fillStyle = hv;
    g.fillRect(0, 0, w, h);
  }

  const arrow = S.wind >= 0 ? '\u2192' : '\u2190';
  const magLine = S.reloadT > 0 ? 'MAG -- RELOADING' : `MAG ${S.mag}/${MAG_SIZE}`;
  const lines = [
    `RNG ${S.rangeNow ? Math.round(S.rangeNow) + ' m' : '---'}`,
    `WIND ${Math.abs(S.wind).toFixed(1)} m/s ${arrow}`,
    `ZOOM ${S.zoom.toFixed(1)}x`,
    magLine,
  ];
  g.save();
  g.font = '600 12px ui-monospace, "Courier New", monospace';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.shadowColor = 'rgba(0,0,0,0.92)';
  g.shadowBlur = 5;
  let ty = h - 14 - (lines.length - 1) * 16;
  for (const line of lines) {
    g.fillStyle = line.indexOf('RELOADING') >= 0 ? 'rgba(255,190,120,0.92)' : 'rgba(236,229,205,0.86)';
    g.fillText(line, 16, ty);
    ty += 16;
  }
  g.restore();
}

// ---------- render loop ----------
function render() {
  if (rendererW && scene) rendererW.render(scene, wideCam);
  if (rendererL && scene) rendererL.render(scene, scopeCam);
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
    timeNum: document.getElementById('time-num'),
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
    routeABtn: document.getElementById('route-a-btn'),
    routeBBtn: document.getElementById('route-b-btn'),
    routeEyebrow: document.getElementById('route-eyebrow'),
    routeTitle: document.getElementById('route-title'),
    routeStory: document.getElementById('route-story'),
    routeLine: document.getElementById('route-line'),
    fireBtn: document.getElementById('fire-btn'),
    zoomInBtn: document.getElementById('zoom-in-btn'),
    zoomOutBtn: document.getElementById('zoom-out-btn'),
    muteBtn: document.getElementById('mute-btn'),
    bestLine: document.getElementById('best-line'),
    overEyebrow: document.getElementById('over-eyebrow'),
    overTitle: document.getElementById('over-title'),
    overStory: document.getElementById('over-story'),
    report: document.getElementById('report'),
    overLine: document.getElementById('over-line'),
    seedShows: document.querySelectorAll('.seed-show'),
  };

  music = new Audio('assets/audio/city.ogg');
  music.loop = true;
  music.preload = 'auto';
  music.volume = 0.17;
  shotSnd = new Audio('assets/audio/shot.ogg');
  shotSnd.preload = 'auto';
  shotSnd.volume = 0.85;
  dieSnd = new Audio('assets/audio/oof.mp3');
  dieSnd.preload = 'auto';
  dieSnd.volume = 0.72;
  setBrief(false);
  syncFullscreenLabels();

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

  wideCam = new THREE.PerspectiveCamera(FOV_WIDE, 16 / 9, 0.5, 1200);
  scopeCam = new THREE.PerspectiveCamera(15, 1, 0.5, 1200);

  WORLD_SCENES = {};
  scaleAllLocations(4.5); // scale all positions/routes/cameras so targets are 100m+
  for (const id of Object.keys(LOCATIONS)) {
    const sc = new THREE.Scene();
    const ref = buildLocation(sc, id);
    WORLD_SCENES[id] = { scene: sc, decor: ref.decor };
  }

  bindEvents();
  resize();

  const first = makeStageContract(S.seed, 0, 'a');
  S.contract = first;
  applyLocation(first.location, first.waves[0]);
  ui.contractNum.textContent = `stage 1 / ${STAGE_COUNT} \u00b7 wave 1 / ${WAVES_PER_STAGE} \u00b7 ${first.waves[0].targets.length} targets`;
  ui.scenarioLine.textContent = `${first.tag.toLowerCase()} \u00b7 ${first.title} \u00b7 ${first.waves[0].vantage.name} \u00b7 ${first.waves[0].rangeMin}-${first.waves[0].rangeMax} m`;
  ui.startBtn.disabled = true;
  ui.startBtn.textContent = 'loading the cast...';
  updateOverlay();

  loadModels().then(() => {
    S.ready = true;
    S.waveIdx = 0;
    loadWave(first.waves[0]);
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
