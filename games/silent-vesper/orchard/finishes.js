import {stationMap} from './station-kit.js?v=sv185';
import * as T from 'three';

// Derived from SGWorld scans. Physical repeat lengths are in metres.
const span={marble:4,wall:2.4,terrazzo:4.5,wood:1.6,ceiling:2.4,steel:1.3,glass:3,rubber:1.8,tactile:.32};
const loader=new T.TextureLoader(),maps={};
await Promise.all(Object.keys(span).map(async k=>{
 const path=k==='tactile'?'./sg/scan/hi/tactile.webp':'./finishes/'+k+'.webp';
 const t=await loader.loadAsync(new URL(path,import.meta.url).href);
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;
 maps[k]=t;
}));

function surface(k,color=0xffffff){
 if(k==='porcelain'||k==='smoke'){
  span[k]=k==='porcelain'?2.4:2.8;
  maps[k]??=stationMap(k);
 }
 const glossy=k==='smoke'||k==='porcelain'||k==='glass'||k==='steel';
 return new T.MeshStandardMaterial({map:maps[k],color,roughness:glossy?.29:k==='marble'?.37:.68,metalness:k==='steel'?.27:.035});
}
export function floorMaterial(k,w,d){
 const mat=surface(k);
 const tex=maps[k].clone();tex.repeat.set(w/span[k],d/span[k]);tex.needsUpdate=true;
 mat.map=tex;mat.bumpMap=tex;mat.bumpScale=k==='marble'?.0018:.003;
 // A soft edge falloff and recessed light pools in floor space.
 mat.onBeforeCompile=s=>{
  s.uniforms.halfSpan={value:new T.Vector2(w/2,d/2)};
  s.vertexShader='varying vec2 vLocal;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvLocal = uv;');
  s.fragmentShader='varying vec2 vLocal;uniform vec2 halfSpan;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 p=(vLocal*2.-1.)*halfSpan;
   float edge=halfSpan.y-abs(p.y);
   vec2 bulb=abs(fract(p/vec2(3.,4.)+.5)-.5);
   float lightPool=exp(-dot(bulb,bulb)*8.);
   float band=1.-smoothstep(.025,.04,abs(edge-.81));
   diffuseColor.rgb*= (.76+.23*lightPool)*(.68+.32*smoothstep(.0,1.6,edge))*(1.-.44*band);
  `);
 };
 mat.customProgramCacheKey=()=> 'indoor-floor-1';
 return mat;
}

// Scale UVs independently on each box face. Instance transforms include
// rotations for escalators and corners, so lengths stay constant during turns.
function fitted(k,color){
 const m=surface(k,color);
 m.onBeforeCompile=s=>{
  s.uniforms.tileSize={value:span[k]};
  s.vertexShader='uniform float tileSize;\n'+s.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   #ifdef USE_INSTANCING
    mat3 axis=mat3(instanceMatrix);
   #else
    mat3 axis=mat3(modelMatrix);
   #endif
   vec3 dims=vec3(length(axis[0]),length(axis[1]),length(axis[2]));
   vec2 metric=abs(normal.y)>.5?dims.xz:(abs(normal.x)>.5?dims.zy:dims.xy);
   vMapUv=uv*metric/tileSize;
   #ifdef USE_BUMPMAP
    vBumpMapUv=vMapUv;
   #endif
  `);
 };
 if(k!=='glass'){m.bumpMap=maps[k];m.bumpScale=k==='steel'?.0008:.0025}
 m.customProgramCacheKey=()=> 'indoor-face-2';
 return m;
}
export function fixture(color,kind){return fitted(kind,color)}
const timber=new Set([0x8a5542,0x653444,0x473631,0x925730,0x614234,0x382c2b,0xb68355,0x675045,0x95633c,0x886047]);
const metal=new Set([0x83969e,0xc39a60,0xd3a86d,0xc7a15c,0xb48c51,0x645446,0xa4a8a6,0xb69861]);
function finish(c,w,h,d){
 if(c===0x132534)return "smoke";
 if(c===0xece8e1)return "porcelain";
 if(c===0x244352||c===0x49717e||c===0x395460||c===0x304951)return 'glass';
 if(c===0xffffff||c===0xf3ffff||c===0xfff3da||c===0xfff3cb||c===0xffefc1||c===0xfff2bb)return 'light';
 if((c===0xffbf41||c===0xf5c349)&&d<.4&&h<.04&&w>2)return 'tactile';
 if(timber.has(c))return 'wood';
 if(metal.has(c))return 'steel';
 if(h<.4&&d>3&&w>3)return 'ceiling';
 if(h>1.1&&Math.max(w,d)>.45)return 'wall';
 return 'base';
}
export function architecture(parent,parts){
 const groups=new Map(),v=new T.Vector3();
 for(const [m,c] of parts){
  v.setFromMatrixScale(m);
  const kind=finish(c,v.x,v.y,v.z);
  if(!groups.has(kind))groups.set(kind,[]);
  groups.get(kind).push([m,c]);
 }
 const geo=new T.BoxGeometry();
 for(const [kind,rows] of groups){
  const material=kind==='base'?fitted('steel',0xffffff):kind==='light'?new T.MeshBasicMaterial():fitted(kind,0xffffff);
  const batch=new T.InstancedMesh(geo,material,rows.length);batch.name='architecture-'+kind;
  rows.forEach(([matrix,c],i)=>{
   const color=new T.Color(['tactile','smoke','porcelain'].includes(kind)?0xffffff:c);
   if(kind==='glass')color.lerp(new T.Color(0x7b9bb0),.22);
   if(kind==='wood')color.multiplyScalar(1.42);
   batch.setMatrixAt(i,matrix);batch.setColorAt(i,color);
  });
  parent.add(batch);
 }
}
export function dressTrain(scene){
 const painted=new Set();
 scene.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||!m?.isMeshStandardMaterial||m.map||painted.has(m))return;
  const c=m.color.getHex();
  if(m.userData.silentVesperRoomFloor){
   const t=maps.rubber.clone();t.repeat.set(3.2,11.67);t.needsUpdate=true;
   m.map=t;m.color.set(0xe4edfa);m.bumpMap=t;m.bumpScale=.002;
  }else if(c===0xa6b3b5||c===0x152535){
   m.map=maps.steel;
  }else return;
  painted.add(m);m.needsUpdate=true;
 });
}

// Soft contact shadows for cover, one draw call per floor assembly.
export function contacts(root,covers){
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),p=g.createImageData(128,128);
 for(let i=0;i<128*128;i++){
  const x=Math.abs(i%128-63.5)/64,y=Math.abs((i>>7)-63.5)/64;
  const d=Math.hypot(Math.max(0,x-.44),Math.max(0,y-.36));
  p.data.set([34,24,19,Math.round(142*Math.exp(-d*d*19))],i*4);
 }
 g.putImageData(p,0,0);
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,covers.length),o=new T.Object3D();
 covers.forEach(({x,y,z,rot,kind},i)=>{
  o.position.set(x,y+.034,z);o.rotation.set(-Math.PI/2,rot||0,0,'YXZ');
  if(kind==='pillar')o.scale.set(2.15,2.44,1);else o.scale.set(3.75,1.74,1);
  o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
 });
 mesh.raycast=()=>{};mesh.userData.sightIgnore=true;root.add(mesh);
}
