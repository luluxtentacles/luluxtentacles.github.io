export const palette={Black:'#211d20',Espresso:'#402924',Chestnut:'#774633',Copper:'#ac5434',Blonde:'#d9b579',Silver:'#bab9b7'};
// These heads have no separate dyeable hair area or an overlapping headpiece.
export function canDye(id){
 return !['Business_Male_07','Medical_Male_03','Male_Adult_03','Male_Adult_13','Male_Adult_14','Male_Adult_15','Military_Male_02','Police_Male_04','Military_Male_03','Male_Adult_11'].includes(id);
}
export function savedDye(id){
 try{const v=localStorage.getItem('vesper.hair58.'+id);if(Object.hasOwn(palette,v))return v}catch{}
 return '';
}
const sources=new WeakMap();
function dyeMap(tex,opacity,hex,shade){
 const canvas=document.createElement('canvas'),w=canvas.width=tex.image.width,h=canvas.height=tex.image.height;
 const ctx=canvas.getContext('2d');ctx.drawImage(tex.image,0,0);
 const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
 const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16));
 const light=shade==='blonde'||shade==='grey';
 const clamp=x=>Math.max(0,Math.min(1,x));
 // The head atlas has a central face, ears at either side and a separate mouth/iris island.
 for(let i=0;i<d.length;i+=4){
  const x=(i/4%w)*112/w,y=Math.floor(i/4/w)*112/h,u=Math.abs(x-56);
  const l=.27*d[i]+.62*d[i+1]+.11*d[i+2];
  let a=1;
  if(!opacity){
   const edge=u<14?14.5:u<21?14.5+(u-14)*.9:u<27?21+(u-21)*1.8:u<34?31+(u-27)*.65:51;
   a=clamp((edge-y)/2);
   if(y>72&&x>46)a=clamp((y-95+Math.abs(x-56)*.32)/3);
   if(!light)a*=clamp((124-l)/47);
   if(y>9&&d[i]-d[i+1]>26&&d[i+1]-d[i+2]<22)a*=.12;
  }
  if(a===0)continue;
  const lum=Math.min(1.65,.22+l/(light?218:75));
  for(let j=0;j<3;j++)d[i+j]+=a*(rgb[j]*lum-d[i+j]);
 }
 ctx.putImageData(pixels,0,0);
 const map=tex.clone();map.source=new tex.source.constructor(canvas);map.flipY=false;map.needsUpdate=true;
 return map;
}
export function paintHair(root,cast,name){
 if(!canDye(cast.rocketbox))name="";
 const hex=palette[name];
 cast.hair58=name||cast.baseHair;cast.tint58=hex;
 root.traverse(o=>{
  if(!o.isMesh||!o.name.startsWith('Rocketbox_'))return;
  const prev=o.material,src=sources.get(prev)||prev;
  if(!/_(head|opacity)$/.test(src.name))return;
  if(!src.map||prev.userData.dye===name)return;
  if(prev.userData.previewDye){prev.map.dispose();prev.dispose()}
  o.material=src;
  if(!hex)return;
  const mat=src.clone();sources.set(mat,src);
  mat.map=dyeMap(src.map,src.name.endsWith('_opacity'),hex,cast.baseHair);
  mat.userData.dye=name;mat.userData.previewDye=location.pathname.endsWith('/cast.html');o.material=mat;
 });
}
