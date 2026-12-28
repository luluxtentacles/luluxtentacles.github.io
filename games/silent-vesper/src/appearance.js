import {options,dyes} from './style-options.js';
// Shared render/dossier facts. Wardrobe IDs, not the legacy model filenames,
// define the visible garment and hair. No THREE dependency.
export const CIVILIAN_LOOKS = {
  a: { body: 'm_urban', outfit: 'street', hair: 'short01' },
  b: { body: 'f_urban', outfit: 'street', hair: 'long01' },
  c: { body: 'm_veteran', outfit: 'suit', hair: 'short04' },
  d: { body: 'f_professional', outfit: 'blouse', hair: 'bob01' },
  e: { body: 'm_urban', outfit: 'worker', hair: 'short02' },
  f: { body: 'f_athletic', outfit: 'sports', hair: 'ponytail01' },
  g: { body: 'm_urban', outfit: 'tee', hair: 'bald' },
  h: { body: 'm_urban', outfit: 'buttonup', hair: 'short02' },
  i: { body: 'f_professional', outfit: 'suit', hair: 'braid01' },
  j: { body: 'f_urban', outfit: 'blouse', hair: 'bob02' },
  k: { body: 'm_urban', outfit: 'worker', hair: 'short03' },
  l: { body: 'f_urban', outfit: 'blouse', hair: 'long01', hairShape: 'waves' },
  m: { body: 'f_professional', outfit: 'street', hair: 'ponytail01', hairShape: 'low-tail' },
  n: { body: 'f_athletic', outfit: 'street', hair: 'short01' },
  o: { body: 'f_urban', outfit: 'suit', hair: 'bob02', hairShape: 'angled-bob' },
  p: { body: 'm_urban', outfit: 'buttonup', hair: 'short04' },
  q: { body: 'm_veteran', outfit: 'street', hair: 'short01' },
  r: { body: 'm_heavy', outfit: 'tee', hair: 'short03' },
  s: { body: 'm_urban', outfit: 'suit', hair: 'short02' },
};
export const CIVILIAN_PATTERNS={a:'twill',b:'ribbed',c:'pinstripe',d:'floral',e:'basket',f:'sport',g:'microdot',h:'check',i:'windowpane',j:'microdot',k:'twill',l:'floral',m:'ribbed',n:'sport',o:'herringbone',p:'windowpane',q:'basket',r:'ribbed',s:'pinstripe'};
export const civilianPatternFor=cast=>CIVILIAN_PATTERNS[cast.id]||null;
const HAIR_NAMES = { short01: 'short hair', short02: 'short hair', short03: 'short hair', short04: 'short hair',
  bob01: 'bob', bob02: 'bob', ponytail01: 'ponytail', braid01: 'braid', long01: 'long hair' };
const headHair={
 Male_Adult_01:['brown side part','#49312a'],Male_Adult_08:['dark cropped hair','#352620'],
 Business_Male_02:['black short hair','#201d1a'],Business_Male_05:['black buzz cut','#282323'],
 Female_Adult_12:['brown fringe','#472d22'],Female_Adult_08:['brown shoulder-length hair','#443027'],
 Business_Female_04:['dark tied-back hair','#34231e'],Business_Female_01:['black swept-back hair','#221f1e']
};
export function describeAppearance(cast) {
  const look = { ...(CIVILIAN_LOOKS[cast.id] || {}), ...(cast.wardrobe || {}) };
  const female = look.body ? look.body.startsWith('f_') : /female/i.test(cast.model || '');
  const gender = female ? 'Woman' : 'Man';
  const garment = ({ street: female ? 'T-shirt' : 'street jacket', blouse: 'blouse', suit: 'suit',
    double:'double-breasted suit', heavy:'armoured uniform', assassin:'tactical jacket', sports: 'sportswear', tee: 'T-shirt', worker: 'workwear', buttonup: 'button-up shirt' })[look.outfit] || cast.garment || 'shirt';
  const head=cast.hair58?[cast.hair58+" hair",cast.tint58||({brown:"#52362c",grey:"#aaa",blonde:"#d5b885",black:"#211e20",dark:"#272223"})[cast.baseHair]]:headHair[cast.rocketbox];
  if(head)return {gender,hair:head[0],hairHex:head[1],garment,clothingHex:look.clothingTint||cast.jacketHex,
    label:gender+' · '+head[0]+', '+cast.jacket+' '+garment};
  const choice=options(cast.id),cut=choice.style?.toLowerCase()||HAIR_NAMES[look.hair]||look.hair;
  const hair = cut==='bald'?'bald':(choice.dye?.toLowerCase()||cast.hair)+' '+(cut||'hair');
  return { gender, hair, garment, hairHex: cut === 'bald' ? null : (dyes[choice.dye]||look.hairTint || cast.hairHex),
    clothingHex: look.clothingTint || cast.jacketHex, label: gender + ' · ' + hair + ', ' + cast.jacket + ' ' + garment };
}
