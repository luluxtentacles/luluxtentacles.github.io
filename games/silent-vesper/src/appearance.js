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
// Visible outer garment and its swatch, keyed by the bound Rocketbox asset.
const outfits={
  Business_Female_01: ['black suit, white blouse', '#26242a'],
  Business_Female_02: ['burgundy suit, cream turtleneck', '#813e36'],
  Business_Female_03: ['tan suit, brown blouse', '#896a55'],
  Business_Female_04: ['charcoal pinstripe suit', '#373537'],
  Business_Male_01: ['black suit, red tie', '#211f20'],
  Business_Male_02: ['navy suit, dark tie', '#32394a'],
  Business_Male_03: ['charcoal suit, green tie', '#323030'],
  Business_Male_05: ['black suit, purple shirt', '#242127'],
  Business_Male_06: ['white button-up shirt', '#eeeae2'],
  Business_Male_07: ['white shirt, grey tie', '#dedbd7'],
  Female_Adult_01: ['pink collared shirt', '#df898c'],
  Female_Adult_02: ['cream sweater, pale blue collar', '#ddd8bc'],
  Female_Adult_03: ['purple sleeveless top', '#a04685'],
  Female_Adult_04: ['brown zip jacket', '#633b2b'],
  Female_Adult_05: ['pale pink blazer', '#eba69b'],
  Female_Adult_07: ['dark brown blazer, red top', '#402c23'],
  Female_Adult_08: ['grey graphic T-shirt', '#858277'],
  Female_Adult_09: ['taupe cardigan, white shirt', '#786955'],
  Female_Adult_11: ['dark brown belted dress', '#432d24'],
  Female_Adult_12: ['black hoodie, green trim', '#262424'],
  Female_Adult_13: ['charcoal vest over black top', '#46423c'],
  Female_Adult_14: ['beige wrap cardigan', '#988c79'],
  Female_Adult_15: ['blue button-up blouse', '#485474'],
  Female_Adult_17: ['green scoop-neck T-shirt', '#58aa6c'],
  Female_Party_01: ['white tank top, turquoise trim', '#e8e6df'],
  Female_Party_02: ['dark patterned blouse', '#492f36'],
  Gardener_Male_01: ['brown work jacket', '#503c29'],
  Male_Adult_01: ['cream striped polo', '#dbceba'],
  Male_Adult_02: ['beige V-neck sweater', '#bfa789'],
  Male_Adult_03: ['checked brown blazer, red shirt', '#5f5449'],
  Male_Adult_04: ['black jacket, teal T-shirt', '#2c2c29'],
  Male_Adult_05: ['tan utility vest, green sleeves', '#c9a573'],
  Male_Adult_06: ['red long-sleeved shirt', '#b23730'],
  Male_Adult_07: ['charcoal blazer, rust shirt', '#484540'],
  Male_Adult_08: ['light blue collared shirt', '#90b1cc'],
  Male_Adult_09: ['black graphic T-shirt', '#29282b'],
  Male_Adult_10: ['red track jacket, white stripes', '#912d27'],
  Male_Adult_11: ['black short-sleeved shirt', '#252621'],
  Male_Adult_12: ['blue denim jacket, white shirt', '#405065'],
  Male_Adult_13: ['black and white argyle vest', '#444342'],
  Male_Adult_14: ['grey button-up shirt', '#838070'],
  Male_Adult_15: ['cream tunic', '#eee4cf'],
  Male_Adult_16: ['blue patterned T-shirt', '#405d79'],
  Male_Adult_20: ['dark brown hoodie', '#40271f'],
  Medical_Female_02: ['white lab coat, blue shirt', '#f1eee7'],
  Medical_Female_03: ['blue uniform, reflective stripes', '#264699'],
  Medical_Male_01: ['white lab coat, white shirt', '#f2eee4'],
  Medical_Male_03: ['white lab coat, grey tie', '#edece6'],
  Military_Female_01: ['camouflage vest and helmet', '#79765e'],
  Military_Male_02: ['camouflage uniform and cap', '#777762'],
  Military_Male_03: ['camouflage vest and helmet', '#767563'],
  Pilot_Female_01: ['white pilot shirt and peaked cap', '#eeeae2'],
  Police_Male_04: ['black uniform, red beret', '#222125'],
  Police_Male_06: ['black police vest, white sleeves', '#222226'],
  Police_Male_07: ['navy police vest, white sleeves', '#2b3041'],
  Sports_Female_02: ['grey tank top', '#a39e97'],
  Sports_Male_01: ['shirtless, dark swim shorts', '#252332'],
  Sports_Male_03: ['black and white striped jersey', '#383638'],
};
export function describeAppearance(cast) {
  const look = { ...(CIVILIAN_LOOKS[cast.id] || {}), ...(cast.wardrobe || {}) };
  const female = cast.fullBody && cast.rocketbox ? /(^|_)Female_/.test(cast.rocketbox) : look.body ? look.body.startsWith('f_') : /female/i.test(cast.model || '');
  const gender = female ? 'Woman' : 'Man';
  const garment = ({ street: female ? 'T-shirt' : 'street jacket', blouse: 'blouse', suit: 'suit',
    double:'double-breasted suit', heavy:'armoured uniform', assassin:'tactical jacket', sports: 'sportswear', tee: 'T-shirt', worker: 'workwear', buttonup: 'button-up shirt' })[look.outfit] || cast.garment || 'shirt';
  const head=cast.hair58?[cast.hair58+" hair",cast.tint58||({brown:"#52362c",grey:"#aaa",blonde:"#d5b885",black:"#211e20",dark:"#272223"})[cast.baseHair]]:headHair[cast.rocketbox];
  if(cast.fullBody&&outfits[cast.rocketbox]){
    const [garmentName,colour]=outfits[cast.rocketbox];
    const outfit=cast.field?cast.field+' uniform':cast.fabric||garmentName;
    const hair=cast.rocketbox==='Business_Male_07'?'bald':/^(Military_|Pilot_|Police_Male_04|Male_Adult_15)/.test(cast.rocketbox)?'':head?.[0]||'';
    return {gender,hair,garment:outfit,hairHex:hair&&hair!=='bald'?head?.[1]:null,clothingHex:cast.fieldHex||cast.fabricHex||colour,label:gender+' · '+[hair,outfit].filter(Boolean).join(', ')};
  }
  if(head)return {gender,hair:head[0],hairHex:head[1],garment,clothingHex:look.clothingTint||cast.jacketHex,
    label:gender+' · '+head[0]+', '+cast.jacket+' '+garment};
  const choice=options(cast.id),cut=choice.style?.toLowerCase()||HAIR_NAMES[look.hair]||look.hair;
  const hair = cut==='bald'?'bald':(choice.dye?.toLowerCase()||cast.hair)+' '+(cut||'hair');
  return { gender, hair, garment, hairHex: cut === 'bald' ? null : (dyes[choice.dye]||look.hairTint || cast.hairHex),
    clothingHex: look.clothingTint || cast.jacketHex, label: gender + ' · ' + hair + ', ' + cast.jacket + ' ' + garment };
}
