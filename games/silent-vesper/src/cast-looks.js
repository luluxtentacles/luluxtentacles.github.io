import { CIVILIAN_LOOKS, civilianPatternFor } from './appearance.js?v=sv107';
import { CAST, ENEMY_CASTS, SUBBOSS_CAST, SUBBOSS_CAST_FEMALE, SNIPER_CAST, SNIPER_CAST_FEMALE, BOSS_CASTS, HOSTAGE_CASTS, clamp } from './config.js?v=sv174';

// Explicit per-cast looks (manifest IDs only). A cast may override any field
// with cast.wardrobe = { body, outfit, hair, weapon, tone, hairTint, clothingTint }.
const LOOKS = {
  ...CIVILIAN_LOOKS,
  // raiders
  e1: { body: 'm_urban', outfit: 'infantry', hair: 'short03', weapon: 'rifle_carbine' },
  e2: { body: 'm_urban', outfit: 'infantry', hair: 'short01', weapon: 'rifle_field' },
  e3: { body: 'm_veteran', outfit: 'infantry', hair: 'short04', weapon: 'rifle_carbine' },
  e4: { body: 'm_veteran', outfit: 'infantry', hair: 'short03', weapon: 'rifle_field' },
  e5: { body: 'm_urban', outfit: 'infantry', hair: 'short02', weapon: 'rifle_field' },
  e6: { body: 'm_heavy', outfit: 'infantry', hair: 'short04', weapon: 'rifle_field' },
  e7: { body: 'm_heavy', outfit: 'infantry', hair: 'short02', weapon: 'rifle_carbine' },
  e8: { body: 'f_athletic', outfit: 'infantry', hair: 'long01', weapon: 'rifle_field' },
  e9: { body: 'f_professional', outfit: 'infantry', hair: 'braid01', weapon: 'rifle_carbine' },
  e10: { body: 'f_urban', outfit: 'infantry', hair: 'bob02', weapon: 'rifle_carbine' },
  e11: { body: 'f_athletic', outfit: 'infantry', hair: 'ponytail01', weapon: 'rifle_field' },
  e12: { body: 'f_professional', outfit: 'infantry', hair: 'short02', weapon: 'rifle_carbine' },
  e13: { body: 'f_urban', outfit: 'infantry', hair: 'bob01', weapon: 'rifle_field' },
  e14: { body: 'f_athletic', outfit: 'infantry', hair: 'braid01', weapon: 'rifle_carbine' },
  'sub-f': { body: 'f_professional', outfit: 'assassin', hair: 'bob02', weapon: 'pistol_tactical' },
  'sniper-f': { body: 'f_athletic', outfit: 'sniper', hair: 'ponytail01', weapon: 'sniper_marksman' },
  sub: { body: 'm_veteran', outfit: 'assassin', hair: 'short04', weapon: 'pistol_tactical' },
  sniper: { body: 'm_veteran', outfit: 'sniper', hair: 'jujube_newsboy_cap', weapon: 'sniper_marksman' },
  // hostages
  hostage: { body: 'f_professional', outfit: 'blouse', hair: 'bob01' },
  hostage2: { body: 'f_urban', outfit: 'street', hair: 'ponytail01' },
  hostage3: { body: 'f_athletic', outfit: 'blouse', hair: 'bob02' },
};

export const ROLES = [
  ...CAST.map((cast) => ({ cast, role: 'civilian' })),
  ...ENEMY_CASTS.map((cast) => ({ cast, role: 'enemy' })),
  { cast: SUBBOSS_CAST, role: 'subboss' },
  { cast: SUBBOSS_CAST_FEMALE, role: 'subboss' },
  { cast: SNIPER_CAST, role: 'sniper' },
  { cast: SNIPER_CAST_FEMALE, role: 'sniper' },
  ...BOSS_CASTS.map((cast) => ({ cast, role: 'boss' })),
  ...HOSTAGE_CASTS.map((cast) => ({ cast, role: 'hostage' })),
];
const COLORED_ROLES = new Set(['civilian', 'hostage', 'contract','boss','subboss']);
export const ARMED_ROLES = new Set(['enemy', 'boss', 'subboss', 'sniper']);
const UNIFORM_FALLBACK = {
  enemy: 'infantry', boss: 'suit', subboss: 'assassin', sniper: 'sniper',
};

function hexLum(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return 0.6;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function toneFromSkin(hex) {
  return clamp((0.82 - hexLum(hex)) / 0.55, 0, 1);
}
export function lookFor(cast, role) {
  const w = cast.wardrobe || {};
  const female = /Female/i.test(cast.model || '');
  const base = LOOKS[cast.id] || {
    body: female ? 'f_urban' : 'm_urban',
    outfit: UNIFORM_FALLBACK[role] || 'street',
    hair: female ? 'ponytail01' : 'short02',
    weapon: ARMED_ROLES.has(role) ? 'rifle_carbine' : null,
  };
  return {
    body: w.body || base.body,
    outfit: w.outfit || base.outfit,
    hair: w.hair || base.hair,
    hairShape: w.hairShape || base.hairShape,
    face: w.face || cast.id,
    pattern: civilianPatternFor(cast),
    weapon: w.weapon !== undefined ? w.weapon : (base.weapon || null),
    tone: w.tone !== undefined ? clamp(Number(w.tone) || 0, 0, 1) : toneFromSkin(cast.skin),
    hairTint: w.hairTint || cast.hairHex || '#ffffff',
    clothingTint: w.clothingTint || (COLORED_ROLES.has(role) ? (cast.jacketHex || '#ffffff') : '#ffffff'),
  };
}

// Validate against the pack that was actually downloaded, not the developer's
// local asset pack. Retain the requested body and choose compatible garments
// or hair whenever a new or older deployed pack lacks a requested variant.
export function fittedLook(look, manifest, role) {
  const bodies = manifest.bodies || [];
  const sex = look.body?.startsWith('f_') ? 'female' : 'male';
  const body = bodies.find(b => b.id === look.body) ||
    bodies.find(b => b.sex === sex && b.outfits?.length && b.hair?.length);
  if (!body) throw new Error('No fitted body available for ' + look.body);
  const outfits = body.outfits.map(o => o.id);
  const aliases = { double: 'suit', buttonup: 'street', blouse: 'street', sports: 'street', worker: 'street', tee: 'street' };
  const outfit = [look.outfit, aliases[look.outfit], UNIFORM_FALLBACK[role], 'street', 'suit', outfits[0]]
    .find(id => outfits.includes(id));
  if (!outfit) throw new Error('No fitted outfits for ' + body.id);
  const hairStyle = look.hair?.replace(/\d+$/, '');
  const hair = [look.hair, body.hair.find(id => hairStyle && id.startsWith(hairStyle) && id !== 'bald'),
    sex === 'female' ? 'bob01' : 'short02', 'short01', body.hair.find(id => id !== 'bald'), 'bald']
    .find(id => body.hair.includes(id));
  if (!hair) throw new Error('No fitted hairstyles for ' + body.id);
  return { ...look, body: body.id, outfit, hair };
}
