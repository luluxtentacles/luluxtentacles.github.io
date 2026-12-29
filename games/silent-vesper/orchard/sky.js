import {frontage,cutPlaza} from './plaza.js?v=sv178';
import {watch,buildWatch} from './watch.js?v=sv178';
import * as T from 'three';
export function suites(scene){
 const root=new T.Group();scene.add(root);
 const geo=new T.BoxGeometry(),obj=new T.Object3D(),items=[],people=[],panes=[];
 const ink=0x222838,linen=0xfff4df,oak=0x805338;
 function put(list,x,y,z,w,h,d,c,r=0){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(r,0,0);obj.updateMatrix();list.push([obj.matrix.clone(),c]);
 }
 for(let row=0;row<10;row++)for(let col=0;col<9;col++){
  const id=row*9+col,x=-134.25+col*3.5,y=(row<5?22:58)+(row%5)*3.5+.61,z=351;
  const c=[0x296c71,0x984836,0x405378,0x96713f,0x466152][(id*7+row)%5],s=(id+row)%2?1:-1;
  const b=(u,v,t,w,h,d,k)=>put(items,x+u,y+v,z+t,w,h,d,k);
  b(0,1.42,5.81,3.5,2.97,.2,[0xf4d7ad,0xbec4b9,0xc79f7e][(row+col)%3]);
  b(0,0,3,3.5,.08,6,0x91725e);b(0,2.83,3,3.5,.1,6,0xc6b9a8);
  b(-1.75,1.4,3,.13,2.95,6,0xcbba9e);
  b(0,1.44,.06,.051,2.9,.08,ink);b(0,.435,.13,3.46,.87,.12,0x425969);b(0,.32,.06,3.5,.08,.08,ink);
  b(0,2.68,.15,3.5,.22,.2,oak);
  for(const side of [-1,1])for(let k=0;k<4+(id%3);k++)b(side*(1.63-.067*k),1.32,.24+k%2*.05,.077,2.62,.09,k%2?0xbba990:0xeee0c5);
  put(panes,x,y+1.4,z,3.5,2.8,.02,0x7ec0df);
  if(row%3===1)b(-.74,.25,1.96,.5,.48,.48,oak);
  b(0,.053,2.8,2.6,.02,3.7,c);
  b(.65*s,1.89,5.64,1.55,1,.09,oak);b(.65*s,1.89,5.58,1.41,.87,.04,linen);
  b(.65*s,1.92,5.54,1.2,.55,.03,c);b(.39*s,2,5.51,.29,.28,.03,0xfbb958);
  if((id+row)%3){
   b(.68*s,.59,5.37,1.86,1.12,.19,oak);
   b(.68*s,.26,4.26,1.78,.42,2.17,oak);b(.68*s,.53,4.26,1.74,.25,2.14,linen);
   b(.68*s,.67,3.55,1.76,.04,.53,c);
   for(const q of [-.42,.42])b(.68*s+q,.74,4.98,.73,.18,.43,0xfffaf5);
  }else{
   b(0,.45,4.85,2.68,.75,.87,c);b(0,.87,5.21,2.7,.56,.24,c);
   for(const q of [-1,1])b(q,.95,4.9,.43,.4,.26,linen);
   b(0,.45,3.56,1.45,.09,.69,oak);b(0,.23,3.56,.55,.4,.42,ink);
  }
  b(-1.31*s,.39,2.35,.68,.7,1.5,oak);b(-1.31*s,.77,2.35,.75,.07,1.6,0xcc9567);
  b(-1.32*s,1.06,2.54,.55,.46,.05,ink);b(-1.32*s,1.06,2.5,.49,.39,.04,0x71a8c4);
  b(-1.21*s,1.53,4.22,.045,2.97,.05,oak);b(-1.21*s,1.6,4.22,.56,.46,.54,0xffda88);
  b(0,2.75,2.5,1.1,.045,.32,0xffedc3);
  if(id%3!==1)people.push({id,x,y,z,s,action:(row+col)%4,target:[21,50,77].includes(id),live:true});
 }
 function batch(list,mat){
  const m=new T.InstancedMesh(geo,mat,list.length);
  list.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c))});root.add(m);return m;
 }
 const rooms=batch(items,new T.MeshLambertMaterial({fog:false,emissive:0x2a1b12}));
 const glass=batch(panes,new T.MeshBasicMaterial({transparent:true,opacity:.075,depthWrite:false}));

 for(let i=0;i<10;i++){
 const y=(i<5?22:58)+(i%5)*3.5+.61;
 for(let k=0;k<9;k++){
  const x=-14+3.5*k;
  scene.userData.suiteBoxes.push({x,y,z:-11.13,hw:1.73,h:.87,hd:.06},{x,y,z:-11.06,hw:.026,h:2.9,hd:.04},{x:x+1.75,y,z:-14,hw:.065,h:2.92,hd:3});
 }
 scene.userData.suiteBoxes.push({x:0,y:y-.56,z:-14,hw:16,h:.56,hd:4})
 }
 const m=new T.Matrix4(),gone=new Set();
 scene.userData.windowHit=(origin,dir)=>{
 const t=(-11-origin.z)/dir.z;if(!(t>0))return;
 const x=origin.x+t*dir.x,y=origin.y+t*dir.y,k=Math.round((14-x)/3.5);
 if(k<0||k>8)return;
 for(let row=0;row<10;row++){
 const dy=y-((row<5?22:58)+row%5*3.5+.61),idx=row*9+k;
 if(dy<.87||dy>2.8||gone.has(idx))continue;
 gone.add(idx);glass.setMatrixAt(idx,m.makeScale(0,0,0));glass.instanceMatrix.needsUpdate=true
 }
 };
 return root
}

// Fictional Orchard skyline. Suite bands match the actor and glass hit grids.
export function skyline(scene){
 scene.userData.renderOrchard=roofView;
 scene.fog=new T.FogExp2(0xc6dce5,.0023);
 scene.userData.suiteBoxes=[];
 const rooms=watch?null:suites(scene);if(rooms){rooms.rotation.y=Math.PI;rooms.position.set(-120.25,0,340);}
 scene.add(new T.HemisphereLight(0xfff6df,0x8a9fbe,1.85));
 const sun=new T.DirectionalLight(0xffefd3,2.1);sun.position.set(-40,85,34);scene.add(sun);
 if(watch)return buildWatch(scene);
 const b=new T.Object3D(),parts=[],geo=new T.BoxGeometry();
 function box(x,y,z,w,h,d,color){
  b.position.set(x,y,z);b.scale.set(w,h,d);b.updateMatrix();parts.push([b.matrix.clone(),color]);
 }
 const stone=0xe3dccb,slate=0x253d50,glass=0x487287,trim=0x889eab;

 // Setback service core, projecting floor plates and vertical fins.
 box(0,27,-23,35,102,12,slate);
 for(const [y,h] of [[-2,46],[48,14]]){
  box(0,y,-14,32,h,6,glass);
  for(let j=0;j<h;j+=3.5)box(0,y-h/2+j,-10.94,32,.26,.28,trim);
  for(let yy=y-h/2+1.7;yy<y+h/2;yy+=3.5){
   for(let j=-7;j<=7;j++){
    box(j*2,yy,-10.87,1.82,2.78,.1,[0x426377,0x365165,0x7093a2,0x52677a,0x395569][Math.abs(j*13+Math.floor(yy)*7)%5]);
    box(j*2,yy+1.3,-10.72,1.92,.15,.29,trim);
   }
  }
  for(let x=-16;x<=16;x+=2)box(x,y,-10.84,.11,h,.28,slate);
 }
 for(const s of [-1,1]){
  box(17*s,25,-16,2.5,102,12,stone);
  for(let j=0;j<5;j++)box(s*(16+j*.48),25,-9.8,.17,102,.91,trim);
  box(s*19,16,-19,2.5,85,13,glass);
 }
 for(const base of [22,58])for(let j=0;j<=5;j++){
  box(0,base+j*3.5+.32,-14,32,.55,7.1,stone);
  box(0,base+j*3.5+.13,-10.41,32,.13,.18,slate);
 }
 for(const y of [40,55.3,76]){
  box(0,y,-16,39,.52,17,stone);
  for(let j=-8;j<=8;j++){
   box(j*2,y+.54,-8.5,1.92,.57,1.3,slate);
   box(j*2,y+.98,-8.5,1.83,.52+.3*Math.sin(j*5),1.09,j%2?0x527538:0x355c43);
   if(j%4===0){box(j*2,y+1.6,-9,.22,2.7,.22,0x664633);const tree=new T.Mesh(new T.DodecahedronGeometry(1.23,1),new T.MeshLambertMaterial({color:0x3e7748}));tree.position.set(j*2,y+3,-9);tree.scale.y=.79;scene.add(tree)}
  }
 }
 box(0,78,-19,22,4,11,trim);
 for(let x=-12;x<=12;x++)box(x,78,-13,.24,4.4,.54,slate);
 box(0,80.4,-18,27,.55,13,stone);
 box(-16,65.8,148,32,.66,20,0x808c95);
 const ring=new T.Mesh(new T.RingGeometry(4.85,5.05,72),new T.MeshBasicMaterial({color:0xf4d378}));
 ring.rotation.x=-Math.PI/2;ring.position.set(-7,66.15,144);scene.add(ring);
 for(const x of [-8.2,-5.8])box(x,66.15,144,.43,.025,3.9,0xe9e6cc);
 box(-7,66.15,144,2.4,.025,.48,0xe9e6cc);
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),rad=ctx.createRadialGradient(64,64,0,64,64,64);
 rad.addColorStop(0,'#121820');rad.addColorStop(1,'#12182000');ctx.fillStyle=rad;ctx.fillRect(0,0,128,128);
 const shade=new T.Mesh(new T.PlaneGeometry(5,9),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false}));
 shade.rotation.x=-Math.PI/2;shade.position.set(-7,66.18,144);shade.raycast=()=>{};scene.add(shade);scene.userData.padShade=shade;
 box(-16,66.39,138,32,.55,.48,slate);
 for(let i=-31;i<0;i+=2)box(i,66.7,138,1.98,.11,.58,trim);
 for(const x of [-31,-1])box(x,66.6,148,.45,1,20,stone);
 const batch=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),parts.length);
 parts.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,new T.Color(c))});
 scene.add(batch);return {decor:[],updaters:[]};
}

// Through-car lift. Swap levels only while the two sets of doors are shut.
export function cabin(scene,x,y,z,dir){
 const group=new T.Group();scene.add(group);group.position.set(x,y,z);group.rotation.y=dir<0?Math.PI:0;
 function panel(x,y,z,w,h,d,color){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color}));
  m.position.set(x,y,z);group.add(m);return m;
 }
 const doors=[];
 for(const s of [-1,1]){
  panel(s*1.67,1.56,0,.14,3.12,3.6,0x536071);
  panel(s*1.56,1,0,.09,.07,3.6,0xbba277);
  panel(s*.78,2.98,0,.23,.04,3.5,0xffefcf);
  for(const side of [-1,1]){
   const door=panel(side*.81,1.4,s*1.7,1.64,2.8,.09,side<0?0x455265:0x546174);
   doors.push({door,side,s});
  }
 }
 panel(0,3.1,0,3.4,.2,3.6,0x202d3a);panel(0,-.04,0,3.4,.08,3.6,0x384557);
 panel(0,2.86,1.59,3.4,.34,.15,0x15242c);
 const lamps=Array.from({length:13},(_,i)=>panel((i-6)*.17,2.85,1.49,.115,.09,.02,0xffcb68));
 return k=>{
  for(const {door,s,side} of doors)door.position.x=side*(.81+1.61*T.MathUtils.clamp(s<0?( .45-k)*10:(k-.69)*10,0,1));
  lamps.forEach((m,i)=>m.visible=i<=Math.floor((k-.4)*42));
 };
}

// Match the lift roof to SGWorld's ION roof datum. Replace both overlapping
// shells through the chunk workers' landmark exclusion list for this mission.
const params=new URLSearchParams(location.search);
let roofView;
if(params.get('section')==='ion'){
 // Frame the road from its directed SGWorld centreline, in metres.

 const yaw=Math.atan2(172,59)+Math.atan2(16,166);
 const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
 const view=document.createElement('canvas');view.id='view';view.hidden=true;
 document.body.append(view);
 window.vesperCombat=true;
 window.vesperStop='09023';

 window.vesperRoof=(landmark,material,W)=>{
  function build(b){
   const wall=material(0x385269,W.CURT,{cw:1.9,ch:3.5,a:.85,b:.1}),trim=material(0xb9c3c7,W.METAL);
   b.at(0,0,yaw,()=>{
    b.box(0,63.5,0,36,127,17,wall);
    for(let i=0;i<=36;i++)b.box(0,1+i*3.5,0,36.5,.24,17.5,trim);
    for(const side of [-1,1])b.box(side*17,63.5,0,2,127,18,trim);
    b.box(0,9,0,39,18,29,wall);
   });
  }
  return landmark('meridian','Meridian Tower',-2396,-1279,115,[172518510,172518508],build,build);
 };
 // Leave block 4_4 building 41890074 in SGWorld's native building batch.
 await import('./sg/assets/open-DUDOBUkd.js?v=drive1');
 const until=performance.now()+90000;
 while(!window.__ready){
  if(performance.now()>until)throw Error('Orchard streaming timed out');
  await new Promise(r=>setTimeout(r,60));
 }
 const {fly,g,camera,renderer}=window.__open;
 fly.dispose();renderer.setPixelRatio(1);renderer.setSize(1152,648,false);
 g.crowd.mesh.visible=g.fleet.mesh.visible=false;
 // Reproject the same SGWorld frame through the two Vesper cameras.
 // The distant plane is behind every interactive object and never raycast.
 const frame=document.createElement('canvas');frame.width=1152;frame.height=648;
 const ctx=frame.getContext('2d'),bg=new T.CanvasTexture(frame);
 bg.colorSpace=T.SRGBColorSpace;bg.anisotropy=4;
 const anchor=new T.Vector3(-2396,152,-1279);
 if(watch==='gallery'){
  rot.setFromAxisAngle(new T.Vector3(0,1,0),frontage.yaw);
  anchor.set(frontage.x,0,frontage.z).sub(new T.Vector3(0,0,frontage.lip).applyQuaternion(rot));
 }else if(watch==='street'){
  const pts=window.__open.world.edges[3851].pts;
  const start=new T.Vector3().fromArray(pts),along=new T.Vector3().fromArray(pts,pts.length-3).sub(start).normalize();
  const angle=Math.atan2(-along.x,-along.z);
  rot.setFromAxisAngle(new T.Vector3(0,1,0),angle);
  anchor.copy(start).addScaledVector(along,81);

 }

 if(watch){
  // Only the stream manager uses SG coordinates. Both Vesper cameras render
  // the native geometry directly, sharing depth with actors and furniture.
  const stream=window.__open.stream,world=stream.group;
  const frameRoot=new T.Group(),dir=new T.Vector3();
  frameRoot.name='SGWorld native streets';
  frameRoot.quaternion.copy(rot).invert();
  frameRoot.position.copy(anchor).negate().applyQuaternion(frameRoot.quaternion);
  frameRoot.add(world);frameRoot.userData.sightIgnore=true;
  const seen=new WeakSet(),adapted=new WeakSet();
  const versions=new WeakMap(),tree=new T.Vector3();
  const paving={walk:'slab',plaza:'granite',kerb:'concrete',road:'asphalt',lanes:'asphalt',grass:'grass'};
  const surfaces=new Map(),surfaced=new WeakSet();
  function adapt(o){
   // SGWorld r188 writes road marking distances as native Float16Array.
   // Vesper r170 expects the same binary16 bits in a Uint16Array.
   // Adapt each streamed paint mesh once, before either camera uploads it.
   const edge=o.geometry?.attributes.aEdge;
   if(edge&&typeof Float16Array!=='undefined'&&edge.array instanceof Float16Array){
    const {buffer,byteOffset,length}=edge.array;
    const bits=new Uint16Array(buffer,byteOffset,length);
    o.geometry.setAttribute('aEdge',new T.Float16BufferAttribute(bits,edge.itemSize,edge.normalized));
   }
   // The native ground shader depends on render targets owned by a
   // different WebGL context. Keep its indexed mesh and use the hi scans.
   if(o.parent?.name.startsWith('ground ')&&paving[o.name]&&!surfaced.has(o)){
    surfaced.add(o);
    const kind=paving[o.name],span=kind==='asphalt'?5:kind==='slab'?1.8:3;
    if(!surfaces.has(kind)){
     const map=new T.TextureLoader().load(new URL('./sg/scan/hi/'+kind+'.webp',import.meta.url).href);
     map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
     surfaces.set(kind,new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.006,roughness:.86,color:kind==='asphalt'?0x868686:0xffffff}));
    }
    const pos=o.geometry.attributes.position,uv=new Float32Array(pos.count*2);
    for(let i=0;i<pos.count;i++){
     uv[2*i]=(pos.getX(i)+o.position.x)/span;
     uv[2*i+1]=(pos.getZ(i)+o.position.z+pos.getY(i))/span;
    }
    o.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    o.material=surfaces.get(kind);
    return;
   }
   // Thin obstructing crowns in the shared instance buffer, including the
   // depth-only pass. Repeat when SGWorld streams or re-sorts a batch.
   const a=o.geometry?.attributes.iA;
   if(a?.isInterleavedBufferAttribute&&o.geometry.attributes.iB&&versions.get(a)!==a.data.version){
    for(let i=0;i<o.geometry.instanceCount;i++){
     tree.set(a.getX(i),a.getY(i),a.getZ(i)).sub(anchor).applyQuaternion(frameRoot.quaternion);
     const x=Math.abs(tree.x),z=tree.z;
     if(watch==='gallery'?z>-10&&z<52&&x<26-z*.28:z>-66&&z<56&&x<16)a.setY(i,-100);
    }
    a.data.needsUpdate=true;versions.set(a,a.data.version);
   }
   const m=o.material;
   if(!m||Array.isArray(m)||adapted.has(m))return;
   adapted.add(m);
   const key=m.customProgramCacheKey(),compile=m.onBeforeCompile;
   if(!key.startsWith('flora')&&!key.startsWith('sg-shell')&&!key.startsWith('ground-'))return;
   // SGWorld ships r188. Keep its surface shaders, but use Vesper's
   // lighting chunk and physical material fields on r170.
   m.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    if(key.startsWith('sg-shell')){
     const lights=T.ShaderChunk.lights_fragment_begin.replace(/getDirectionalLightInfo\([^;]*\);/g,'$& directLight.color *= F.sun;');
     shader.fragmentShader=shader.fragmentShader.replace(/#include <lights_physical_fragment>[\s\S]*?#include <lights_fragment_maps>/,
      '#include <lights_physical_fragment>\n'+lights+'\n#include <lights_fragment_maps>');
    }
    shader.fragmentShader=shader.fragmentShader.replace(/NUM_SUN_LIGHTS|NUM_LIGHT_PROBE_GRIDS|NUM_SUN_LIGHT_SHADOWS/g,'0').replaceAll('material.specularColorBlended*=gSheen;','');
    if(key.startsWith('flora')){
     shader.vertexShader=shader.vertexShader.replace('vec3 toC=cameraPosition-iA.xyz','vec3 toC=uEye-iA.xyz');
    }
   };
   m.customProgramCacheKey=()=>key+'-vesper178';
  }
  roofView=(scene,cam)=>{
   if(frameRoot.parent!==scene)scene.add(frameRoot);
   camera.position.copy(cam.position).applyQuaternion(rot).add(anchor);
   camera.quaternion.copy(rot).multiply(cam.quaternion);
   camera.updateMatrixWorld();camera.getWorldDirection(dir);
   g.px=camera.position.x;g.pz=camera.position.z;
   stream.update(.016,g,g.px,g.pz,Math.atan2(dir.x,dir.z));
   world.traverse(adapt);
   for(const child of world.children)if(!seen.has(child)){
    seen.add(child);
    if(watch==='gallery')cutPlaza(child);
   }
  };
 }else{
 const back=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:bg,fog:false,toneMapped:false,depthWrite:false}));
 back.renderOrder=-10000;back.raycast=()=>{};back.userData.sightIgnore=true;
 let next=0,aspect=0,fov=0;
 const base=new T.Vector3(),orient=new T.Quaternion();
 roofView=(scene,cam)=>{
  if(back.parent!==scene){scene.add(back);next=0}
  const now=performance.now();
  if(now<next&&aspect===cam.aspect&&cam.fov<=fov-2&&orient.angleTo(cam.quaternion)<.04&&base.distanceTo(cam.position)<2)return;
  base.copy(cam.position);orient.copy(cam.quaternion);
  camera.position.copy(base);if(!watch)camera.position.z+=18;
  camera.position.applyQuaternion(rot).add(anchor);
  camera.quaternion.copy(rot).multiply(orient);
  fov=cam.fov+8;aspect=cam.aspect;
  camera.fov=fov;camera.aspect=aspect;camera.zoom=cam.zoom;camera.updateProjectionMatrix();
  window.drawBay(1/30);
  ctx.drawImage(view,0,0,frame.width,frame.height);bg.needsUpdate=true;
  const dist=480,h=2*dist*Math.tan(fov*Math.PI/360)/cam.zoom;
  back.scale.set(h*aspect,h,1);back.quaternion.copy(orient);
  back.position.set(0,0,-dist).applyQuaternion(orient).add(base);
  const stats=window.__open.stream.stats;
  next=now+(stats.queue||stats.inflight?450:12000);
 }
 };
}

// Use one moving reference frame for the camera and all convoy vehicles.
function convoyFrame(world,originZ){
 const route=world.routes.find(r=>String(r.id)==='106');
 const points=[],ds=[];let len=0;
 route.pathEdges.forEach((id,index)=>{
  const path=world.edges[id].pts;
  for(let j=0;j<path.length;j+=3){
   const i=route.pathDirs[index]>0?j:path.length-j-3;
   const p=new T.Vector3(path[i],path[i+1],path[i+2]);
   const distance=points.length?points.at(-1).distanceTo(p):0;
   if(points.length&&distance<.01)continue;
   len+=distance;points.push(p);ds.push(len);
  }
 });
 function at(d){
  let l=0,r=ds.length-1;
  while(l+1<r){const m=(l+r)>>1;if(ds[m]<d)l=m;else r=m}
  return points[l].clone().lerp(points[r],(d-ds[l])/(ds[r]-ds[l]||1));
 }
 const yaw=d=>{const v=at(d+7).sub(at(d-7));return Math.atan2(-v.x,-v.z)};
 const axis=new T.Vector3(0,1,0);
 // Keep the chase inside the authored road even with bonus time.
 const meter=t=>180+Math.min(17*t,(len-310)*.78)+(len-310)*.22*Math.tanh(Math.max(0,17*t-(len-310)*.78)/((len-310)*.22));
 window.sgLane=(z,t,lane)=>{
  const s=meter(t),d=s+originZ-z,a=yaw(d);
  const v=at(d).sub(at(s)).add(new T.Vector3(lane*.76,0,0).applyAxisAngle(axis,a)).applyAxisAngle(axis,-yaw(s));
  return {x:v.x,z:v.z+originZ,y:v.y,yaw:Math.atan2(Math.sin(a-yaw(s)),Math.cos(a-yaw(s)))};
 };
 // Rotate around the player's seat, not the world origin 24 m ahead.
 return t=>{
  const s=meter(t),angle=yaw(s);
  const base=at(s).sub(new T.Vector3(0,0,originZ).applyAxisAngle(axis,angle));
  return {base,angle};
 };
}
export function mountFlight(scene,wave){
 if(scene.userData.airMounted)return;
 scene.userData.airMounted=true;
 scene.getObjectByName('night-sky')?.removeFromParent();
 const {camera,renderer,world}=window.__open;
 const convoy=wave.airConvoy||wave.sgFlight==='TCHASEF',insert=wave.sgFlight==='TROOF';
 if(!insert)for(const child of scene.children)if(!child.isLight)child.visible=false;
 scene.fog=null;
 const frame=convoy?convoyFrame(world,wave.sgFlight==='TCHASEF'?wave.vantage.cam.z:0):null;

 // Orchard 333, roof at 90 m. The slab rests directly on the native roof.
 const seat=new T.Vector3(-1762,90.2,-1005);
 const axis=new T.Vector3(0,1,0),rotation=new T.Quaternion();
 const base=insert?seat.sub(new T.Vector3(0,wave.missionLayout.rooms[0].floorY,0)):new T.Vector3(-2224,165,-1220);
 // The city colour pass has no shared depth buffer. Restore the mapped
 // roof depth in both game cameras, leaving a cutout for the stairwell.
 let depth;
 if(insert){
  const outline=[[28.71,-31.53],[-68.19,-31.23],[-68.04,-15.5],[-66.68,17.89],[-66.42,18.8],[-66.27,19.01],[-7.42,17.14],[30.26,21.76]];
  const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
  const opening=new T.Path();
  opening.moveTo(-2.25,6);opening.lineTo(2.25,6);opening.lineTo(2.25,12);opening.lineTo(-2.25,12);opening.closePath();
  shape.holes.push(opening);
  depth=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide}));
  depth.rotation.x=-Math.PI/2;depth.position.y=wave.missionLayout.rooms[0].floorY-.2;
  depth.renderOrder=-10000;depth.raycast=()=>{};depth.userData.sightIgnore=true;scene.add(depth);
 }
 const map=new T.CanvasTexture(renderer.domElement);
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 let last=performance.now();
 function draw(sc,cam,t,lens=false){
  if(depth)depth.visible=cam.position.y>depth.position.y&&cam.position.z>-9.4;
  const f=frame?.(t);
  rotation.setFromAxisAngle(axis,insert?1.07:f?.angle||0);
  camera.position.copy(cam.position).applyQuaternion(rotation).add(f?.base||base);
  camera.quaternion.copy(rotation).multiply(cam.quaternion);
  camera.fov=cam.fov;camera.aspect=cam.aspect;camera.zoom=cam.zoom;camera.updateProjectionMatrix();
  // Match even an asymmetric projection, retaining SGWorld's far clip distance.
  for(const i of [0,5,8,9])camera.projectionMatrix.elements[i]=cam.projectionMatrix.elements[i];
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  const now=performance.now();window.drawBay(lens?0:Math.min(.05,(now-last)/1000));
  if(!lens)last=now;
  sc.background=map;map.needsUpdate=true;
 }
 scene.userData.renderOrchard=draw;
 if(insert&&wave.airborne)scene.userData.renderInsertionScope=cam=>draw(scene,cam,0,true);
}
