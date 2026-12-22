// Original, tiled surface library: weathered concrete, brushed steel,
// roadway aggregate, ceramic panels, wood grain and upholstery. DataTexture
// assets are generated once without network/decode overhead or extra draws.
import * as THREE from 'three';
import {artSurface} from './art-images.js?v=sv152';
const tiles=new Map(),materials=new WeakMap();
function hash(x,y){let n=Math.imul(x+19,73856093)^Math.imul(y+41,19349663);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function surface(kind){
 if(tiles.has(kind))return tiles.get(kind);
 const size=128,a=new Uint8Array(size*size*4),b=new Uint8Array(a.length);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const grain=hash(x,y)-.5, blotch=hash(x>>3,y>>3)-.5;
   const streak=hash(x>>2, y>>5)-.5, mottling=hash(x>>4,y>>4)-.5;
   let v=218+grain*24+blotch*22+mottling*24+streak*12,height=128+grain*27;
   if(kind==='asphalt'){v=197+grain*65+blotch*22;height=128+grain*85;}
   if(kind==='steel'){const line=Math.sin(y*3.1)*5;v=233+grain*12+line;height=128+line;}
   if(kind==='panel'){const seam=x%64<2||y%64<2;v=seam?120:224+grain*15+blotch*17+(hash(x>>6,y>>6)-.5)*23;height=seam?78:135+grain*10;}
   if(kind==='masonry'){const row=y>>4,j=(x+(row%2)*32)%64,seam=y%16<2||j<2;v=seam?137:211+grain*22+blotch*19+(hash((x+(row%2)*32)>>6,row)-.5)*55;height=seam?65:145+grain*20;}
   if(kind==='concrete'){const pit=hash(x,y)<.025;v-=pit?28:0;v+=12*Math.sin(x*.05+y*.018);height-=pit?25:0;}
   if(kind==='wood'){let line=Math.sin(y*.54+Math.sin(x*.08)*.65)*12;v=221+line+grain*16;height=135+line;}
   if(kind==='fabric'){const weave=(x%4<2?5:-5)+(y%4<2?-5:5);v=223+weave+grain*18;height=128+weave*3;}
   const i=(y*size+x)*4;for(let j=0;j<3;j++){a[i+j]=v;b[i+j]=height;}a[i+3]=b[i+3]=255;
 }
 const create=(data,color)=>{const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t;};
 const out={map:create(a,true),bump:create(b,false)};tiles.set(kind,out);return out;
}
export function tileMaterial(original,kind,repeat=1){
 let cache=materials.get(original);if(!cache){cache=new Map();materials.set(original,cache);}
 const key=kind+':'+repeat;if(cache.has(key))return cache.get(key);
 const base=artSurface(kind)||surface(kind),m=original.clone();
 m.map=base.map.clone();m.bumpMap=base.bump.clone();m.map.repeat.setScalar(repeat);m.bumpMap.repeat.setScalar(repeat);m.map.needsUpdate=m.bumpMap.needsUpdate=true;
 m.bumpScale=kind==='asphalt'?.045:kind==='panel'?.024:kind==='masonry'?.035:kind==='concrete'?.025:kind==='carpaint'?.003:kind==='leather'?.012:.009;
 if(kind==='asphalt'){m.roughness=Math.max(.58,m.roughness);m.metalness=Math.min(.12,m.metalness);}
 if(['concrete','panel','masonry','plaster','pavers','garage'].includes(kind)){const c=m.color,gray=(c.r+c.g+c.b)/3;c.lerp(new THREE.Color().setRGB(gray,gray,gray),.24);}
 cache.set(key,m);return m;
}
// Apply only to previously untextured environment solids, preserve art atlases,
// signage, transparency and all collision geometry. Quantised tiling keeps
// material variations bounded.
export function finishEnvironment(root){
 const work=finishEnvironmentSteps(root);while(!work.next().done){}
}
export function* finishEnvironmentSteps(root){
 const nodes=[];root.traverse(o=>nodes.push(o));
 let i=0;
 for(const o of nodes){
  if(i++%32===0)yield;
  if(o.isHemisphereLight){o.color.lerp(new THREE.Color(0xc4d6e5),.48);o.groundColor.lerp(new THREE.Color(0x414048),.55);}
  if(o.isPointLight&&o.intensity>25){o.intensity*=.64;o.color.lerp(new THREE.Color(0xf4e2cf),.20);}
  if(!o.isMesh||!o.geometry?.attributes?.uv||Array.isArray(o.material))continue;
  const m=o.material;if(!m?.isMeshStandardMaterial||m.map||m.transparent||m.emissiveIntensity>0.65&&m.emissive?.getHex()!==0)continue;
  const p=o.geometry.parameters||{},w=Math.abs((p.width||1)*o.scale.x),h=Math.abs((p.height||1)*o.scale.y),d=Math.abs((p.depth||1)*o.scale.z);
  if(Math.max(w,h,d)<.3)continue;
  let kind=o.userData.surfaceKind||m.userData?.surfaceKind||'concrete';
  if(!o.userData.surfaceKind&&!m.userData?.surfaceKind){
  if(m.metalness>.38)kind='painted';
  if(m.roughness>.83&&Math.max(w,h,d)<2.5)kind='fabric';
  if(m.color.r>m.color.g*1.6&&m.color.g>m.color.b*1.15&&m.metalness<.2)kind='wood';
  if((h<.4&&w>4&&d>4)||(o.geometry.type==='PlaneGeometry'&&Math.abs(o.rotation.x)>1&&w>4&&h>4))kind=m.color.getHex()<0x42494d?'asphalt':'pavers';
  if(h>2&&Math.min(w,d)<.6)kind=m.color.r>m.color.b*1.15?'masonry':'plaster';
  }
  const extent=Math.max(w,h,d),repeat=extent>80?24:extent>40?16:extent>20?8:extent>8?4:extent>3?2:1;
  o.material=tileMaterial(m,kind,repeat);
  // Metric UVs on every face, including long walls and vertical stair risers.
  if(o.geometry.type==='BoxGeometry'&&!o.isInstancedMesh&&o.geometry.attributes.uv.count===24){
    const geo=o.geometry=o.geometry.clone(),uv=geo.attributes.uv;
    const tile=['asphalt','pavers','garage'].includes(kind)?3.6:kind==='masonry'?2.5:2;
    for(let face=0;face<6;face++){
      const u=face<2?d:w,v=face===2||face===3?d:h;
      for(let k=0;k<4;k++){const i=4*face+k;uv.setXY(i,uv.getX(i)*u/(tile*repeat),uv.getY(i)*v/(tile*repeat));}
    }
    uv.needsUpdate=true;
  }else if(o.geometry.type==='PlaneGeometry'&&w>4&&h>4){
    const uv=(o.geometry=o.geometry.clone()).attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/(repeat*3.6),uv.getY(i)*h/(repeat*3.6));
    uv.needsUpdate=true;
  }

 }
}
// Detailed cover crate with inset panels, edge bands, handles and label.
let steel,trim,amber;
function initProps(){if(steel)return;steel=new THREE.MeshStandardMaterial({color:0x68717a,metalness:.65,roughness:.5});trim=new THREE.MeshStandardMaterial({color:0x23282c,metalness:.3,roughness:.76});amber=new THREE.MeshStandardMaterial({color:0xc09a53,roughness:.6});}
export function cargoCrate(color,w,h,d){
 initProps();
 const g=new THREE.Group(),base=new THREE.MeshStandardMaterial({color,roughness:.78,metalness:.18});
 const add=(ww,hh,dd,x,y,z,m)=>{const a=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,dd),m);a.position.set(x,y,z);g.add(a);};
 add(w*.96,h*.94,d*.95,0,h*.5,0,base);
 for(const s of [-1,1]){
   add(w,.075,d,0,s>0?h-.038:.038,0,steel);
   for(const z of [-d*.48,d*.48]){add(.075,h,.075,s*w*.46,h*.5,z,trim);}
   add(w*.32,.075,.04,0,h*.60,s*d*.49,trim);
   for(const x of [-w*.36,w*.36])add(.10,h*.76,.045,x,h*.5,s*d*.49,steel);
 }
 add(w*.26,.105,.025,w*.22,h*.7,d*.51,amber);return g;
}
export function ventilationUnit(w=1.1,h=.7,d=.35){
 initProps();
 const g=new THREE.Group(),body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),steel);g.add(body);
 for(let i=0;i<7;i++){const slat=new THREE.Mesh(new THREE.BoxGeometry(w*.84,.035,.06),trim);slat.position.set(0,-h*.35+i*h*.116,d*.5+.018);g.add(slat);}
 return g;
}

// Separate overlapping, genuinely coplanar vertical box faces without moving
// their colliders or the opposite side of the wall.
export function separateCoplanarWalls(root){
 root.updateMatrixWorld(true);
 const buckets=new Map(),q=new THREE.Quaternion(),center=new THREE.Vector3(),scale=new THREE.Vector3();
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||o.geometry?.type!=='BoxGeometry')return;
  const p=o.geometry.parameters;if(!p||p.height<.7)return;
  o.matrixWorld.decompose(center,q,scale);
  const h=p.height*Math.abs(scale.y);
  if(h<.7)return;
  const changed=[];
  for(const [face,n,len,other] of [[0,[1,0,0],p.width*scale.x,p.depth*scale.z],[1,[-1,0,0],p.width*scale.x,p.depth*scale.z],[4,[0,0,1],p.depth*scale.z,p.width*scale.x],[5,[0,0,-1],p.depth*scale.z,p.width*scale.x]]){
    const norm=new THREE.Vector3(...n).applyQuaternion(q);
    const axis=Math.abs(norm.x)>.9999?'x':Math.abs(norm.z)>.9999?'z':null;if(!axis)continue;
    const perp=axis==='x'?'z':'x', plane=center[axis]+norm[axis]*len*.5;
    const key=axis+':'+Math.sign(norm[axis])+':'+Math.round(plane*500);
    const bounds={a:center[perp]-Math.abs(other)*.5,b:center[perp]+Math.abs(other)*.5,c:center.y-h*.5,d:center.y+h*.5,depth:0};
    const entries=buckets.get(key)||[];
    for(const v of entries)if(Math.min(v.b,bounds.b)-Math.max(v.a,bounds.a)>.03&&Math.min(v.d,bounds.d)-Math.max(v.c,bounds.c)>.03)bounds.depth=Math.max(bounds.depth,v.depth+1);
    entries.push(bounds);buckets.set(key,entries);
    if(bounds.depth)changed.push({face,n,offset:.008*Math.min(8,bounds.depth)/Math.max(.01,Math.abs(axis==='x'?(face<2?scale.x:scale.z):(face<2?scale.x:scale.z)))});
  }
  if(changed.length){o.geometry=o.geometry.clone();const a=o.geometry.attributes.position;for(const {face,n,offset} of changed)for(let i=face*4;i<face*4+4;i++)a.setXYZ(i,a.getX(i)+n[0]*offset,a.getY(i),a.getZ(i)+n[2]*offset);a.needsUpdate=true;o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();}
 });
}
