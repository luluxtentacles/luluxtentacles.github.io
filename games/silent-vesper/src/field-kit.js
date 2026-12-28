import {palettes} from './urban-cast.js?v=natural1';
export const styles=palettes.map(row=>row[0]);
export const soldiers={Military_Female_01:0,Military_Male_02:1,Military_Male_03:2};
export function choice(id,model){
 try{
  const value=localStorage.getItem('vesper.field.'+id);
  if(value!==null&&/^[0-6]$/.test(value))return Number(value);
 }catch{}
 return /^e[0-9]+$/.test(id)?(Number(id.slice(1))-1)%styles.length:soldiers[model];
}
const sources=new WeakMap(),cache=new WeakMap();
function noise(x,y){
 let h=Math.imul(x,374761393)+Math.imul(y,668265263);
 h=Math.imul(h^(h>>>13),1274126177);
 return ((h^(h>>>16))>>>0)/4294967296;
}
function paint(src,index){
 if(index===styles.length)return src;
 if(!cache.has(src))cache.set(src,new Map());
 const variants=cache.get(src);
 if(variants.has(index))return variants.get(index);
 const mat=src.clone(),map=src.map;
 const canvas=document.createElement('canvas'),w=canvas.width=map.image.width,h=canvas.height=map.image.height;
 const ctx=canvas.getContext('2d');ctx.drawImage(map.image,0,0);
 const pixels=ctx.getImageData(0,0,w,h),d=pixels.data;
 const [,top,legs,plate]=palettes[index];
 const kit=src.name.endsWith('_equipment'),cap=src.name.endsWith('_helmet');
 const digital=[0,1,3,4,5].includes(index);
 for(let i=0;i<d.length;i+=4){
  const x=i/4%w,y=Math.floor(i/4/w),u=x/w,v=y/h;
  const r=d[i],g=d[i+1],b=d[i+2];
  // Leave exposed skin, badges and the original boot soles intact.
  if((r>g+16&&g>b+5)||Math.max(r,g,b)-Math.min(r,g,b)>55||(!kit&&!cap&&v>.89))continue;
  const lum=(r*.27+g*.62+b*.11)/115;
  const armour=kit||(!cap&&u>.315&&u<.68&&v<.55);
  const tint=armour?plate:cap?top:v>.54?legs:top;
  const a=x>>2,c=y>>2;
  const field=noise(a>>3,c>>3)*.43+noise(a>>2,c>>2)*.31+noise(a,c)*.26;
  const patch=field<.33?-.27:field<.48?-.11:field<.65?.08:.29;
  const light=.27+.76*lum+(armour||!digital?0:patch);
  for(let j=0;j<3;j++)d[i+j]=((tint>>>(16-8*j))&255)*light+22*(lum-1);
 }
 ctx.putImageData(pixels,0,0);
 mat.map=map.clone();mat.map.source=new map.source.constructor(canvas);mat.map.flipY=false;mat.map.needsUpdate=true;
 sources.set(mat,src);variants.set(index,mat);return mat;
}
export function fieldKit(root,cast,index){
 if(!Object.hasOwn(soldiers,cast.rocketbox))return;
 root.traverse(o=>{
  if(!o.isMesh||!o.name.startsWith('Rocketbox_'))return;
  const src=sources.get(o.material)||o.material;
  if(src.map&&/_(body|helmet|equipment)$/.test(src.name))o.material=paint(src,index);
 });
 cast.field=styles[index];
 cast.fieldHex=cast.field?'#'+palettes[index][1].toString(16).padStart(6,'0'):null;
}
