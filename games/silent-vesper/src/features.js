// Shared cast identity. Sliders are percentages around the portrait's fitted base.
export const controls=['Eye spacing','Eye size','Eye tilt','Nose depth','Nose width','Nose tip','Ear size','Ear angle','Mouth width','Lip fullness','Cheekbones','Chin width','Chin depth','Chin length'];
const key=id=>'vesper.face.v1.'+id;
export function rollFace(random=Math.random){
 return controls.map(()=>Math.round((random()+random()-1)*95))
}
export function defaultFace(id){
 let state=2166136261;
 for(const c of String(id))state=Math.imul(state^c.charCodeAt(0),16777619);
 return rollFace(()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296))
}
export function faceSettings(id){
 try{
  const v=JSON.parse(localStorage.getItem(key(id)));
  if(Array.isArray(v)&&v.length===controls.length&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=100))return v;
 }catch{}
 return defaultFace(id)
}
export function saveFace(id,v){
 if(v)localStorage.setItem(key(id),JSON.stringify(v));else localStorage.removeItem(key(id))
}
const parts=new WeakMap();
export function registerFace(geo,top,eye,skin,settings,fit){
 const p=geo.attributes.position;
 parts.set(geo,{base:p.array.slice(),top,eye,skin,fit});
 adjust(geo,settings)
}
function adjust(geo,v){
 const part=parts.get(geo);if(!part)return;
 const {base,top,eye,skin,fit}=part,p=geo.attributes.position;
 p.array.set(base);
 if(fit)fit(v);
 const smooth=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const h=(1-y/top)*1000;if(h>145||h<22)continue;
  const u=Math.abs(x/top)*1000,side=Math.sign(x),depth=z/top*1000;
  const w=skin?(1-smooth(Math.abs(h-eye),6,16))*(1-smooth(Math.abs(u-17),10,17))*smooth(depth,47,70):1;
  const dx=u-17;
  x+=side*w*top*.001*(v[0]*.019+dx*v[1]*.001);
  y+=w*top*.001*((eye-h)*v[1]*.001+dx*v[2]*.0012);
  if(skin&&u>33){
   const ear=smooth(u,33,43)*(1-smooth(Math.abs(h-eye-8),17,32))*(1-smooth(depth,44,62))*smooth(depth,-8,12);
   x+=side*ear*top*.001*(v[7]*.035+v[6]*.009);
   y+=ear*top*.001*(eye+8-h)*v[6]*.0016;
   z+=ear*top*.001*((depth-28)*v[6]*.0011-v[7]*.015)
  }
  p.setXYZ(i,x,y,z)
 }
 p.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere()
}
export function previewFace(root,values){
 root.traverse(o=>{if(o.isSkinnedMesh)adjust(o.geometry,values)})
}
