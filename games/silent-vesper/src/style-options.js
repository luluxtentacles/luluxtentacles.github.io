// Fitted hair modules and optional bind-space styling, available on all six rigs.
export const styles={
 'Crop':['short01','plain'],'Side part':['short02','plain'],'Fringe':['short03','plain'],'Buzz':['short04','plain'],
 'Raised quiff':['short02','quiff'],'Brushed back':['short01','brush'],'Textured crest':['short02','crest'],
 'Straight bob':['bob02','plain'],'Slant bob':['bob01','slant'],'Layered bob':['bob01','plain'],
 'Straight long':['long01','plain'],'Long waves':['long01','waves'],'Soft curls':['long01','curl'],
 'Shoulder cut':['long01','shoulder'],'Flared ends':['long01','flare'],
 'Ponytail':['ponytail01','plain'],'High ponytail':['ponytail01','high-tail'],
 'Low ponytail':['ponytail01','low-tail'],'Side ponytail':['ponytail01','sidepony'],
 'High knot':['short01','knot'],'Twin buns':['short01','twins'],'Half-up knot':['long01','half'],
 'Braid':['braid01','plain'],'Side braid':['braid01','side-braid'],'Bald':['bald','plain']
};
export const dyes={Black:'#221d1c',Espresso:'#372923',Brown:'#694634',Auburn:'#843e29',Copper:'#ae5833',Blonde:'#e0bd7d',Silver:'#b6b5b2'};
export const irises={Umber:'#402824',Chestnut:'#754934',Hazel:'#80703f',Olive:'#65744e',Jade:'#508777',Slate:'#657788',Blue:'#527a9d'};
export const presets={
 Eyes:[0,{Almond:[0,4,25],Round:[8,68,0],Narrow:[-5,-53,8],Upturned:[12,6,69],Downturned:[10,15,-49],'Wide set':[66,7,5],'Close set':[-54,12,14]}],
 Nose:[3,{Soft:[-43,-14,24],Straight:[20,-28,-10],Broad:[4,64,17],Raised:[-5,0,65],Defined:[55,-16,-18]}],
 Lips:[8,{Fine:[-5,-55],Full:[14,74],Wide:[70,4],Petite:[-60,4],Bow:[-23,52]}],
 Chin:[11,{Round:[16,-15,-38],Square:[65,20,5],Tapered:[-58,12,18],Strong:[21,56,27]}]
};
export function options(id){
 try{
  const {style,dye,iris}=JSON.parse(localStorage.getItem('vesper.style.'+id))||{};
  return {style:Object.hasOwn(styles,style)?style:'',dye:Object.hasOwn(dyes,dye)?dye:'',iris:Object.hasOwn(irises,iris)?iris:''}
 }catch{return {style:'',dye:'',iris:''}}
}
export function styled(base,s){
 const look={...base};
 if(s.style)[look.hair,look.hairShape]=styles[s.style];
 if(s.dye)look.hairTint=dyes[s.dye];
 look.iris=irises[s.iris];
 return look
}
