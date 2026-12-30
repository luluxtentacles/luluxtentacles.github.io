// Masks use the original Rocketbox body UVs. Never tint the complete material:
// hands, collars, ties, metalwork and shoes share the same texture.
const patterns={
 Male_Adult_06:['red',99,'long-sleeved shirt'],
 Male_Adult_10:['red',77,'track jacket, white stripes'],
 Female_Adult_03:['purple',92,'sleeveless top'],
 Female_Adult_17:['green',134,'scoop-neck T-shirt'],
 Business_Male_01:['suit',24,'suit, red tie'],
 Business_Female_01:['suit',33,'suit, white blouse']
};
const dyes=[null,['navy','#344c76'],['burgundy','#813146'],['teal','#226960'],['charcoal','#41444d']];
const cache=new WeakMap();
function mask(type,x,y,r,g,b){
 switch(type){
 case 'red':return (y<.83&&(y>.45||x>.32&&x<.68)&&r>g*1.65&&r>b*1.5);
 case 'green':return y<.82&&g>r*1.15&&g>b*1.06;
 case 'purple':return y<.85&&b>g*1.28&&r>g*1.28;
 case 'suit':return y<.84&&Math.max(r,g,b)<93&&Math.max(r,g,b)-Math.min(r,g,b)<21;
 }
}
function material(src,pattern,index){
 if(!cache.has(src))cache.set(src,new Map());
 const variants=cache.get(src);
 if(variants.has(index))return variants.get(index);
 const [type,mid]=pattern,tex=src.map,img=tex.image;
 const canvas=document.createElement('canvas'),w=canvas.width=img.width,h=canvas.height=img.height;
 const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
 const pixels=ctx.getImageData(0,0,w,h),p=pixels.data;
 const rgb=dyes[index][1].slice(1).match(/../g).map(s=>parseInt(s,16));
 for(let i=0;i<p.length;i+=4){
  const r=p[i],g=p[i+1],b=p[i+2];
  if(!mask(type,(i/4%w)/w,Math.floor(i/4/w)/h,r,g,b))continue;
  const shade=Math.min(1.85,(.3*r+.59*g+.11*b)/mid);
  for(let j=0;j<3;j++)p[i+j]=rgb[j]*shade;
 }
 ctx.putImageData(pixels,0,0);
 const m=src.clone();m.map=tex.clone();m.map.source=new tex.source.constructor(canvas);
 m.map.needsUpdate=true;variants.set(index,m);return m;
}
export function dress(rig,key){
 const cast=rig?.fittedCast,pattern=patterns[cast?.rocketbox];
 if(!pattern||!cast.fullBody||cast.field)return rig;
 let hash=0;for(const ch of key)hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;
 const index=hash%dyes.length;if(!index)return rig;
 rig.model.traverse(o=>{
  if(!o.isMesh||!o.name.startsWith('Rocketbox_')||!o.material?.map||!o.material.name.endsWith('_body'))return;
  o.material=material(o.material,pattern,index);
  rig.fittedCast={...cast,fabric:dyes[index][0]+' '+pattern[2],fabricHex:dyes[index][1]};
 });
 return rig;
}
