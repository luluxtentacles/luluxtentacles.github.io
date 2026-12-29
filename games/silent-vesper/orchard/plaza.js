import * as T from 'three';
// SGWorld 4_4, Lucky Plaza 172518492, edge 15→16. Native condoWin
// atlas (style 18): 10–90% across, 22–86% up, 16 cm reveal, 3 panes.
export const frontage={x:-2017.66,z:-1236.48,yaw:-Math.atan2(50.86,95.98),lip:-9.4};
export const pitch=(Math.hypot(95.98,50.86)-.9)/35,step=26/7;
export const bay=i=>((i%8)-4+(i%8>=4?1:0))*pitch;
export const floor=j=>4+(j+2)*step;
export const half=.4*pitch,sill=.22*step,head=.86*step;
const cos=Math.cos(frontage.yaw),sin=Math.sin(frontage.yaw);
const finishes=new Map();
function finish(kind){
 if(!finishes.has(kind)){
  const map=new T.TextureLoader().load(new URL('./sg/scan/hi/'+kind+'.webp',import.meta.url).href);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
  finishes.set(kind,new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.006,roughness:kind==='granite'?.43:.81,side:T.DoubleSide}));
 }
 return finishes.get(kind);
}
// Replace only the two triangles of the upper wall. Retain the worker's
// packed style, seed, paint and UV coordinates on every remaining strip.
export function cutPlaza(mesh){
 const g=mesh.geometry,a=g?.attributes;
 if(!a?.aDim||!g.index||mesh.userData.plazaCuts)return;
 const ox=mesh.position.x-frontage.x,oz=mesh.position.z-frontage.z;
 if(Math.abs(ox+110.59)>.05||Math.abs(oz+93.73)>.05)return;
 const idx=g.index.array,out=[],corners=new Set();
 function match(i){
  const x=a.position.getX(i)+ox,z=a.position.getZ(i)+oz;
  return a.aDim.array[4*i]===35&&a.aDim.array[4*i+1]===7&&
   Math.abs(sin*x+cos*z)<.01&&Math.abs(Math.abs(cos*x-sin*z)-54.31)<.02;
 }
 for(let j=0;j<idx.length;j+=3){
  const tri=[idx[j],idx[j+1],idx[j+2]];
  if(tri.every(match))tri.forEach(i=>corners.add(i));else out.push(...tri);
 }
 if(corners.size!==4||out.length!==idx.length-6)return;
 const src=[...corners][0],attrs=Object.values(a),extra=new Map(attrs.map(v=>[v,[]]));
 const groups=[out,[],[],[]];
 function vertex(x,y,z,u,v,nx,ny,nz){
  const i=a.position.count+extra.get(a.position).length/3;
  for(const attr of attrs){
   const buf=extra.get(attr),k=src*attr.itemSize;
   if(attr===a.position)buf.push(x*cos+z*sin-ox,y,z*cos-x*sin-oz);
   else if(attr===a.uv)buf.push(u,v);
   else if(attr===a.normal){
    const scale=attr.normalized?127:1;
    buf.push(Math.round((nx*cos+nz*sin)*scale),ny*scale,Math.round((nz*cos-nx*sin)*scale));
    if(attr.itemSize===4)buf.push(attr.array[k+3]);
   }else for(let j=0;j<attr.itemSize;j++)buf.push(attr.array[k+j]);
  }
  return i;
 }
 // All interior triangles use the shell's own vertex/index buffers.
 function quad(mat,x,y,z,w,h,d,normal){
  const ids=[],tile=mat===2?3:2.4;
  for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
   const X=x+w*u,Y=y+h*v,Z=z+d*(w?v:u);
   ids.push(vertex(X,Y,Z,mat?u*(w||d)/tile:X/pitch+17.5,mat?v*(h||d)/tile:(Y-4)/step,...normal));
  }
  const [i,j,k,l]=ids;groups[mat].push(i,j,k,i,k,l);
 }
 const front=[0,0,1],up=[0,1,0],end=Math.hypot(95.98,50.86)/2;
 const strip=(x,y,w,h)=>quad(0,x,y,0,w,h,0,front);
 strip(-end,4,2*end,floor(0)-4);
 for(let j=0;j<5;j++){
  const y=floor(j);
  strip(-end,y,2*end,sill);
  let left=-end;
  for(let i=0;i<8;i++){
   const x=bay(i),lo=x-half,hi=x+half;
   strip(left,y+sill,lo-left,head-sill);left=hi;
   for(const side of [-1,1]){
    quad(1,x+side*half,y+sill,-.16,0,head-sill,.16,[-side,0,0]);
    // Partitions end at the common rear corridor.
    quad(1,x+side*pitch/2-side*.025,y,-4.85,0,step,4.85,[-side,0,0]);
   }
   quad(2,lo,y+sill,-.16,2*half,0,.16,up);
   quad(1,lo,y+head,-.16,2*half,0,.16,[0,-1,0]);
  }
  strip(left,y+sill,end-left,head-sill);
  strip(-end,y+head,2*end,step-head);
  const span=9*pitch;
  quad(2,-span/2,y,-7.6,span,0,7.6,up);
  quad(3,-span/2,y+step-.13,-7.6,span,0,7.6,[0,-1,0]);
  quad(1,-span/2,y,-7.6,span,step,0,front);
  for(const side of [-1,1])quad(1,side*span/2,y,-7.6,0,step,2.75,[-side,0,0]);
 }
 strip(-end,floor(5),2*end,30.6-floor(5));
 for(const attr of attrs){
  const buf=new attr.array.constructor(attr.array.length+extra.get(attr).length);
  buf.set(attr.array);buf.set(extra.get(attr),attr.array.length);
  attr.array=buf;attr.count=buf.length/attr.itemSize;attr.needsUpdate=true;
 }
 g.clearGroups();
 const indices=[];
 groups.forEach((group,i)=>{g.addGroup(indices.length,group.length,i);for(const id of group)indices.push(id)});
 g.setIndex(indices);
 mesh.material=[mesh.material,finish('plaster'),finish('granite'),finish('plaster2')];
 mesh.userData.plazaCuts=40;
}
