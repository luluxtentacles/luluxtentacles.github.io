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
const outfits={
 "Male_Adult_01": "cream striped shirt",
 "Female_Adult_01": "pink polo",
 "Male_Adult_02": "beige sweater",
 "Female_Adult_02": "cream blouse",
 "Male_Adult_03": "grey jacket",
 "Female_Adult_03": "purple top",
 "Male_Adult_04": "brown jacket",
 "Female_Adult_04": "brown jacket",
 "Male_Adult_05": "tan vest",
 "Female_Adult_05": "pink blazer",
 "Male_Adult_06": "red shirt",
 "Female_Adult_07": "brown top",
 "Male_Adult_07": "charcoal jacket",
 "Female_Adult_08": "grey tank",
 "Male_Adult_08": "blue shirt",
 "Female_Adult_09": "taupe jacket",
 "Male_Adult_09": "grey shirt",
 "Female_Adult_11": "brown dress",
 "Male_Adult_10": "red jacket",
 "Female_Adult_12": "dark jacket",
 "Male_Adult_11": "black shirt",
 "Male_Adult_12": "denim jacket",
 "Male_Adult_13": "dark jacket",
 "Male_Adult_14": "grey shirt",
 "Male_Adult_15": "white tunic",
 "Male_Adult_16": "blue shirt",
 "Male_Adult_20": "black shirt",
 "Female_Adult_13": "teal top",
 "Female_Adult_14": "grey jacket",
 "Female_Adult_15": "dark blazer",
 "Medical_Female_03": "blue scrubs",
 "Female_Adult_17": "green shirt",
 "Female_Party_01": "pink top",
 "Female_Party_02": "black dress",
 "Business_Male_01": "black suit",
 "Business_Female_01": "navy suit",
 "Business_Male_02": "navy suit",
 "Business_Female_02": "burgundy suit",
 "Business_Male_03": "grey suit",
 "Business_Female_03": "brown suit",
 "Business_Male_05": "dark suit",
 "Business_Male_06": "white shirt",
 "Business_Female_04": "black suit",
 "Medical_Female_02": "white coat",
 "Business_Male_07": "white shirt",
 "Military_Female_01": "camouflage uniform",
 "Pilot_Female_01": "white uniform",
 "Sports_Female_02": "grey tank",
 "Gardener_Male_01": "brown jacket",
 "Medical_Male_01": "white coat",
 "Medical_Male_03": "white coat",
 "Military_Male_02": "camouflage uniform",
 "Military_Male_03": "camouflage uniform",
 "Police_Male_04": "navy uniform",
 "Police_Male_06": "black vest",
 "Police_Male_07": "black vest",
 "Sports_Male_01": "black swimwear",
 "Sports_Male_03": "striped jersey"
};
const swatch={cream:'#dbd1be',pink:'#cc8091',beige:'#b0987e',grey:'#858589',purple:'#974679',brown:'#644737',tan:'#a08455',red:'#ae3635',charcoal:'#484446',blue:'#628bc2',taupe:'#837366',dark:'#403a3a',black:'#252329',denim:'#445573',white:'#eeeeea',teal:'#266a74',green:'#68906b',navy:'#243148',burgundy:'#773f42',camouflage:'#6f735c',striped:'#738371'};
export function describeAppearance(cast) {
  const look = { ...(CIVILIAN_LOOKS[cast.id] || {}), ...(cast.wardrobe || {}) };
  const female = look.body ? look.body.startsWith('f_') : /female/i.test(cast.model || '');
  const gender = female ? 'Woman' : 'Man';
  const garment = ({ street: female ? 'T-shirt' : 'street jacket', blouse: 'blouse', suit: 'suit',
    double:'double-breasted suit', heavy:'armoured uniform', assassin:'tactical jacket', sports: 'sportswear', tee: 'T-shirt', worker: 'workwear', buttonup: 'button-up shirt' })[look.outfit] || cast.garment || 'shirt';
  const head=cast.hair58?[cast.hair58+" hair",cast.tint58||({brown:"#52362c",grey:"#aaa",blonde:"#d5b885",black:"#211e20",dark:"#272223"})[cast.baseHair]]:headHair[cast.rocketbox];
  if(cast.fullBody&&outfits[cast.rocketbox]){
    const outfit=cast.field?cast.field+' uniform':outfits[cast.rocketbox],hair=head?.[0]||'';
    return {gender,hair,garment:outfit,hairHex:head?.[1],clothingHex:cast.fieldHex||swatch[outfit.split(' ')[0]],label:gender+' · '+[hair,outfit].filter(Boolean).join(', ')};
  }
  if(head)return {gender,hair:head[0],hairHex:head[1],garment,clothingHex:look.clothingTint||cast.jacketHex,
    label:gender+' · '+head[0]+', '+cast.jacket+' '+garment};
  const choice=options(cast.id),cut=choice.style?.toLowerCase()||HAIR_NAMES[look.hair]||look.hair;
  const hair = cut==='bald'?'bald':(choice.dye?.toLowerCase()||cast.hair)+' '+(cut||'hair');
  return { gender, hair, garment, hairHex: cut === 'bald' ? null : (dyes[choice.dye]||look.hairTint || cast.hairHex),
    clothingHex: look.clothingTint || cast.jacketHex, label: gender + ' · ' + hair + ', ' + cast.jacket + ' ' + garment };
}
