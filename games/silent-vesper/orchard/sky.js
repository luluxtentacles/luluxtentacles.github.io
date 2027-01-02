import {exitStair} from './crossing.js?v=sv210';
import {openFront,roofTrim} from './facade.js?v=sv201';
export {roofTrim};
import {sweep,street} from './districts.js?v=sv203';
import {cutAccess} from './roof-cut.js?v=sv190';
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
 scene.background=new T.Color(0xc6dce5);
 scene.fog=new T.FogExp2(0xc6dce5,.0023);
 scene.userData.suiteBoxes=[];
 const rooms=watch||sweep?null:suites(scene);if(rooms){rooms.rotation.y=Math.PI;rooms.position.set(-120.25,0,340);}
 scene.add(new T.HemisphereLight(0xfff6df,0x8a9fbe,1.85));
 const sun=new T.DirectionalLight(0xffefd3,2.1);sun.position.set(-40,85,34);scene.add(sun);
 if(sweep){
  suitesForSweep.buildSuites(scene,sweep);
  return {decor:[],updaters:[]};
 }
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
 box(-16,65.8,149.4,32,.66,17.2,0x808c95);
 const padZ=scene.userData.padZ=149.4;
 const ring=new T.Mesh(new T.RingGeometry(4.85,5.05,72),new T.MeshBasicMaterial({color:0xf4d378}));
 ring.rotation.x=-Math.PI/2;ring.position.set(-7,66.15,padZ);scene.add(ring);
 for(const x of [-8.2,-5.8])box(x,66.15,padZ,.43,.025,3.9,0xe9e6cc);
 box(-7,66.15,padZ,2.4,.025,.48,0xe9e6cc);
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),rad=ctx.createRadialGradient(64,64,0,64,64,64);
 rad.addColorStop(0,'#121820');rad.addColorStop(1,'#12182000');ctx.fillStyle=rad;ctx.fillRect(0,0,128,128);
 const shade=new T.Mesh(new T.PlaneGeometry(5,9),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,opacity:0,depthWrite:false}));
 shade.rotation.x=-Math.PI/2;shade.position.set(-7,66.18,padZ);shade.raycast=()=>{};scene.add(shade);scene.userData.padShade=shade;
 // The near-camera parapet is already part of the player's cover.
 // Leave the right-hand sightline clear when looking along the roof edge.
 for(const x of [-31,-1])box(x,66.6,149.5,.45,1,17,stone);
 const batch=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),parts.length);
 parts.forEach(([m,c],i)=>{batch.setMatrixAt(i,m);batch.setColorAt(i,new T.Color(c))});
 scene.add(batch);return {decor:[],updaters:[]};
}

// Through-car lift. Swap levels only while the two sets of doors are shut.
import {fixture} from './finishes.js?v=stone1';
export function cabin(scene,x,y,z,dir){
 const group=new T.Group();scene.add(group);group.position.set(x,y,z);group.rotation.y=dir<0?Math.PI:0;
 const geo=new T.BoxGeometry(),doors=[],displays=[];
 const flat=color=>new T.MeshBasicMaterial({color});
 const bronze=fixture(0xe3b47b,'steel'),wood=fixture(0x704c3e,'wood'),stone=fixture(0xf9eee1,'marble');
 const shadow=flat(0x191b20),light=flat(0xffedc3),trim=flat(0xb39465);
 function panel(x,y,z,w,h,d,mat,parent=group){
  const m=new T.Mesh(geo,mat);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;
 }
 // Brushed lift leaves with soft strip reflections and etched sunburst.
 const a=document.createElement('canvas');a.width=512;a.height=1024;
 const g=a.getContext('2d'),grad=g.createLinearGradient(0,0,512,38);
 ['#463e38','#998573','#e6d2b7','#907d6c','#60534c','#cdb99a','#726458'].forEach((v,i)=>grad.addColorStop(i/6,v));
 g.fillStyle=grad;g.fillRect(0,0,512,1024);
 for(let i=0;i<1024;i++){g.fillStyle=i%2?'#fff1dc12':'#22161011';g.fillRect((i*73)%295-230,i,490,1)}
 g.strokeStyle='#fff2d682';g.lineWidth=1.4;
 for(let j=0;j<19;j++){g.beginPath();g.ellipse(512,525,76+21*j,94+24*j,0,0,2*Math.PI);g.stroke()}
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 const leaf=new T.MeshBasicMaterial({map});
 const mirrored=map.clone();mirrored.repeat.x=-1;mirrored.offset.x=1;
 const otherLeaf=new T.MeshBasicMaterial({map:mirrored});
 for(const s of [-1,1]){
  panel(s*1.67,1.56,0,.14,3.12,3.6,shadow);
  for(let i=-2;i<=2;i++){
   panel(s*1.59,1.53,.662*i,.05,2.81,.645,i===0?wood:stone);
   panel(s*1.56,1.53,.662*i-.322,.016,2.81,.012,trim);
  }
  for(const h of [.13,2.91])panel(s*1.56,h,0,.08,.07,3.5,bronze);
  panel(s*1.48,1,0,.065,.066,3.08,bronze);
  for(const k of [-1,1])panel(s*1.53,1,k*1.36,.12,.05,.045,bronze);
  panel(s*.81,2.975,0,.18,.048,3.46,light);
  for(const side of [-1,1]){
   const door=new T.Group();group.add(door);door.position.z=s*1.7;
   panel(side*2.49,1.48,s*1.83,1.77,2.96,.13,stone);
   panel(side*1.66,1.48,s*1.91,.07,2.96,.04,bronze);
   panel(0,1.4,0,1.61,2.8,.09,side>0?leaf:otherLeaf,door);
   panel(-side*.8,1.4,0,.016,2.8,.095,shadow,door);
   panel(0,.074,0,1.61,.119,.102,bronze,door);
   doors.push({door,side,s});
   panel(side*1.55,1.4,s*1.57,.15,2.8,.15,bronze);
   panel(side*1.466,1.4,s*1.48,.023,2.77,.034,light);
  }
  panel(0,2.88,s*1.62,3.32,.32,.34,shadow);
  panel(0,2.715,s*1.6,3.25,.02,.32,trim);
  for(let i=0;i<4;i++)panel(0,.008,s*1.7+i*.032-.05,3.18,.015,.017,bronze);
  const screen=document.createElement('canvas');screen.width=1024;screen.height=128;
  const tex=new T.CanvasTexture(screen);tex.colorSpace=T.SRGBColorSpace;
  const display=new T.Mesh(new T.PlaneGeometry(1.91,.239),new T.MeshBasicMaterial({map:tex}));
  display.position.set(0,2.87,s*1.62-.176);display.rotation.y=Math.PI;group.add(display);
  if(s===1){
   const repeater=display.clone();repeater.scale.setScalar(.58);
   doors.at(-1).door.add(repeater);
   repeater.position.set(-.09,1.94,-.055);
  }
  displays.push({ctx:screen.getContext('2d'),tex});
 }
 panel(0,3.1,0,3.4,.2,3.6,shadow);
 panel(0,2.99,0,1.32,.04,3.4,wood);
 panel(0,-.055,0,3.4,.08,3.6,shadow);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)panel(i*1.055,-.01,j*1.08,1.05,.02,1.075,stone);
 panel(-1.55,1.5,.96,.062,.8,.26,shadow);
 for(let i=0;i<4;i++)panel(-1.514,1.27+i*.14,.96,.018,.077,.077,i===3?light:bronze);
 let last='';
 return (k,down=false)=>{
  for(const {door,s,side} of doors)door.position.x=side*(.81+1.61*T.MathUtils.clamp(s<0?(.45-k)*10:(k-.69)*10,0,1));
  const level=down?(k>=.69?"B3":String(4-Math.floor(7*T.MathUtils.clamp((k-.4)/.29,0,1)))):k>=.69?'SKY':String(4+Math.floor(25*T.MathUtils.clamp((k-.4)/.29,0,1)));
  if(last===level)return;last=level;
  for(const {ctx,tex} of displays){
   ctx.fillStyle='#141619';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#ffdf9c';
   ctx.font='50px sans-serif';ctx.fillText(down?"I O N   /   P A R K":"I O N    /    S K Y",40,82);
   ctx.font='bold 78px sans-serif';ctx.fillText((down?"↓  ":level==="SKY"?"":"↑  ")+level,720,93);
   tex.needsUpdate=true;
  }
 };
}
// Match the lift roof to SGWorld's ION roof datum. Replace both overlapping
// shells through the chunk workers' landmark exclusion list for this mission.
const suitesForSweep=sweep?await import("./sweep-rooms.js?v=sv205"):null;
const params=new URLSearchParams(location.search);
let roofView,nativeView,streetParent;
export function streetView(x,z){return nativeView(new T.Vector3(x,0,z),new T.Quaternion())}
if(params.get('section')==='ion'||street){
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
    // SGWorld boxes take a base elevation. End below the occupied suite floors.
    b.box(0,0,0,36,127,17,wall);
    for(let i=0;i<=36;i++)b.box(0,1+i*3.5,0,36.5,.24,17.5,trim);
    for(const side of [-1,1])b.box(side*17,0,0,2,127,18,trim);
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
 streetParent=window.__open.stream.group.parent;
 g.crowd.mesh.visible=g.fleet.mesh.visible=false;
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

 nativeView=(anchor,rot,insertion=false)=>{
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
   // Two tree trunks intersect the new stair and its lower turn. Move
   // these instances onto the adjacent planting strip in every LOD batch.
   if(street?.name==='Chinatown'&&a?.isInterleavedBufferAttribute&&o.geometry.attributes.iB&&versions.get(a)!==a.data.version){
    for(let i=0;i<o.geometry.instanceCount;i++){
     const x=a.getX(i),z=a.getZ(i);
     if(Math.hypot(x+965.66,z-1008.19)<.15||Math.hypot(x+973.86,z-1017.77)<.15){
      a.setX(i,x+3.1);a.setZ(i,z+2.7);a.data.needsUpdate=true;
     }
    }
    versions.set(a,a.data.version);
   }
   if(!street&&!sweep&&!insertion&&a?.isInterleavedBufferAttribute&&o.geometry.attributes.iB&&versions.get(a)!==a.data.version){
    for(let i=0;i<o.geometry.instanceCount;i++){
     tree.set(a.getX(i),a.getY(i),a.getZ(i)).sub(anchor).applyQuaternion(frameRoot.quaternion);
     const x=Math.abs(tree.x),z=tree.z;
     if(watch==='gallery'?z>-10&&z<52&&(x<26-z*.28||tree.x<0&&z<44&&Math.abs(tree.x+1.86*(44-z))<12+.51*(44-z)):z>-66&&z<56&&x<16)a.setY(i,-100);
    }
    a.data.needsUpdate=true;versions.set(a,a.data.version);
   }
   // SGWorld fades overhead props for a bus chase camera. A pedestrian
   // standing on this structure needs the native deck and stairs at all times.
   // SGWorld recycles the instance buffer each frame. Pivot the mapped
   // exit flight onto the southwest landing before uploading that buffer.
   if(street?.name==='Chinatown'&&o.name==='props:stairs'&&o.isInstancedMesh){
    const a=o.instanceMatrix.array;
    for(let i=0;i<o.count;i++){
     const j=i*16;
     if(Math.abs(a[j+12]+957.39)>.03||Math.abs(a[j+14]-1009.04)>.03)continue;
     const {x,z,yaw}=exitStair;
     o.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z));
     o.instanceMatrix.needsUpdate=true;
    }
   }
   if(street?.name==='Chinatown'&&['props:bridge','props:stairs'].includes(o.name)&&!o.userData.walkable){
    const source=o.material,m=source.clone(),deck=o.name==='props:bridge';
    m.customProgramCacheKey=()=>source.customProgramCacheKey()+'-walk-'+deck;
    m.onBeforeCompile=(shader,renderer)=>{
     source.onBeforeCompile(shader,renderer);
     if(shader.uniforms.uCut)shader.uniforms.uCut={value:0};
     // The intersecting span and spur stair both carry their own rails.
     // Open one continuous corridor in the original instance coordinates.
     shader.vertexShader='varying vec3 deckPos;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\ndeckPos=(instanceMatrix*vec4(transformed,1.)).xyz;');
     shader.fragmentShader=`varying vec3 deckPos;
      float walkDist(vec2 a,vec2 b){
       vec2 d=b-a;
       return length(deckPos.xz-a-d*clamp(dot(deckPos.xz-a,d)/dot(d,d),0.,1.));
      }
     `+shader.fragmentShader.replace('void main() {',`void main() {
      if(deckPos.y>5.61 && (
       walkDist(vec2(-990.03,973.16),vec2(-990.57,974.40))<1.02 ||
       walkDist(vec2(-990.57,974.40),vec2(-975.94,986.99))<1.05 ||
       walkDist(vec2(-975.94,986.99),vec2(-977.63,988.95))<1.08 ||
       walkDist(vec2(-977.63,988.95),vec2(-959.51,1004.55))<1.05 ||
       walkDist(vec2(-959.51,1004.55),vec2(-963.9,1008.10))<1.05 ||
       walkDist(vec2(-963.9,1008.10),vec2(-965.68,1008.53))<1.04)) discard;`);
    };
    o.material=m;o.userData.walkable=true;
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
  return (scene,cam)=>{
   frameRoot.quaternion.copy(rot).invert();
   frameRoot.position.copy(anchor).negate().applyQuaternion(frameRoot.quaternion);
   if(frameRoot.parent!==scene)scene.add(frameRoot);
   if(street)scene.userData.streetShell=frameRoot;
   if(world.parent!==frameRoot)frameRoot.add(world);
   camera.position.copy(cam.position).applyQuaternion(rot).add(anchor);
   camera.quaternion.copy(rot).multiply(cam.quaternion);
   camera.updateMatrixWorld();camera.getWorldDirection(dir);
   g.px=camera.position.x;g.pz=camera.position.z;
   stream.update(.016,g,g.px,g.pz,Math.atan2(dir.x,dir.z));
   world.traverse(adapt);
   for(const child of world.children)if(!seen.has(child)){
    seen.add(child);
    if(insertion)child.traverse(cutAccess);
    else if(sweep)child.traverse(scene.userData.fitWindows);
    else if(street){
     const holes=scene.userData.fronts||[];
     child.traverse(o=>openFront(o,holes));
     if(street)scene.userData.shellRevision=(scene.userData.shellRevision||0)+1;
    }
    else if(watch==='gallery')cutPlaza(child);
   }
  };
 };
 // One shared depth buffer for the roof, its occupants and both cameras.
 if(sweep){anchor.set(...sweep.origin);rot.setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2)}
 else if(!watch)anchor.add(new T.Vector3(0,0,18).applyQuaternion(rot));
 roofView=nativeView(anchor,rot);
}

// Use one moving reference frame for the camera and all convoy vehicles.
function convoyFrame(world,originZ,reverse){
 const heading=d=>yaw(d)+(reverse?Math.PI:0);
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
  const s=meter(t),d=s+(reverse?-1:1)*(originZ-z),a=heading(d);
  const v=at(d).sub(at(s)).add(new T.Vector3(lane*.76,0,0).applyAxisAngle(axis,a)).applyAxisAngle(axis,-heading(s));
  return {x:v.x,z:v.z+originZ,y:v.y,yaw:Math.atan2(Math.sin(a-heading(s)),Math.cos(a-heading(s)))};
 };
 // Rotate around the player's seat, not the world origin 24 m ahead.
 return t=>{
  const s=meter(t),angle=heading(s);
  const base=at(s).sub(new T.Vector3(0,0,originZ).applyAxisAngle(axis,angle));
  return {base,angle};
 };
}
export function mountFlight(scene,wave){
 if(wave.sgFlight!=='TROOF'&&streetParent)streetParent.add(window.__open.stream.group);
 if(scene.userData.airMounted)return;
 scene.userData.airMounted=true;
 scene.getObjectByName('night-sky')?.removeFromParent();
 const {camera,renderer,world}=window.__open;
 const convoy=wave.airConvoy||['TCHASEF','TCHASER'].includes(wave.sgFlight),insert=wave.sgFlight==='TROOF';
 if(!insert)for(const child of scene.children)if(!child.isLight)child.visible=false;
 scene.fog=null;
 const frame=convoy?convoyFrame(world,wave.airConvoy?0:wave.vantage.cam.z,wave.sgFlight==='TCHASER'):null;

 // Orchard 333, roof at 90 m. The slab rests directly on the native roof.
 const seat=new T.Vector3(-1762,90.2,-1005);
 const axis=new T.Vector3(0,1,0),rotation=new T.Quaternion();
 const base=insert?seat.sub(new T.Vector3(0,wave.missionLayout.rooms[0].floorY,0)):new T.Vector3(-2224,165,-1220);
 if(insert){
  scene.background=new T.Color(0xbad4e3);
  scene.fog=new T.FogExp2(0xbad4e3,.002);
  scene.userData.renderOrchard=nativeView(base,rotation.setFromAxisAngle(axis,1.07),true);
  return;
 }
 if(frame&&!wave.airConvoy){
  const origin=new T.Vector3(),renderStreet=nativeView(origin,rotation);
  scene.background=new T.Color(0xc6dce5);
  scene.fog=new T.FogExp2(0xc6dce5,.0035);
  scene.userData.renderOrchard=(sc,cam,t)=>{
   const pose=frame(t);
   origin.copy(pose.base);rotation.setFromAxisAngle(axis,pose.angle);
   renderStreet(sc,cam);
  };
  return;
 }
 const map=new T.CanvasTexture(renderer.domElement);
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
 let last=performance.now();
 function draw(sc,cam,t,lens=false){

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


}

// Local metres measured from the through-lift. The short half-flight drops
// from the lift landing to the parking deck and the open rear passenger door.
export function parkingDeck(scene,car,fleetVehicle){
 const root=new T.Group();scene.add(root);root.position.set(0,-60,0);
 const concrete=fixture(0xb7babc,'wall'),floor=fixture(0x858b8f,'terrazzo'),steel=fixture(0xa2a8ae,'steel');
 const paint=c=>new T.MeshBasicMaterial({color:c});
 const white=paint(0xeee6ca),amber=paint(0xffb538),dark=paint(0x232f35),light=paint(0xeaffff);
 const geo=new T.BoxGeometry();
 function box(x,y,z,w,h,d,m){
  const b=new T.Mesh(geo,m);b.scale.set(w,h,d);b.position.set(x,y,z);root.add(b);return b;
 }
 box(0,-1.66,10,38,.32,30,floor);box(0,3.34,10,38,.28,30,concrete);
 box(0,.8,24,38,5,.3,concrete);box(0,-.75,1,5,1.5,3,concrete);
 for(let i=0;i<10;i++){
  box(0,-.15*i-.09,2.65+i*.32,3.6,.18,.32,concrete);
  box(0,-.15*i+.005,2.79+i*.32,3.6,.01,.035,amber);
 }
 for(const s of [-1,1]){
  box(s*1.72,.32,4.08,.065,.07,3.6,steel).rotation.x=.438;
  for(let i=0;i<3;i++)box(s*1.72,.49-i*.7,2.58+i*1.52,.055,1.02,.055,steel);
  box(s*18,.8,10,.25,5,30,concrete);
  for(let i=0;i<5;i++){
   box(s*7,-1.48,6+i*3,5.6,.025,.09,white);
   box(s*3.45,2.83,5+i*4,2.6,.08,.26,light);
  }
 }
 for(let i=-2;i<=2;i++)for(const z of [7,16,21]){
  const x=i*7+3.5;
  box(x,.85,z,.76,4.7,.76,concrete);
  box(x,-.32,z,.78,.77,.78,amber);
  box(x,-.8,z,.8,.18,.8,dark);
 }
 for(let i=0;i<5;i++)box(0,-1.47,13+i*2,.1,.02,1,white);
 for(const x of [-2,-1.83,2])box(x,2.95,11,.1,.1,24,steel);
 const cv=document.createElement('canvas');cv.width=1024;cv.height=192;
 const ctx=cv.getContext('2d');ctx.fillStyle='#113542';ctx.fillRect(0,0,1024,192);
 ctx.font='bold 88px sans-serif';ctx.fillStyle='#ffd27d';ctx.fillText('B3',40,126);
 ctx.fillStyle='white';ctx.fillText('PICK UP    ↑',332,126);
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(4,.75),new T.MeshBasicMaterial({map}));
 sign.rotation.y=Math.PI;sign.position.set(0,2.33,7);root.add(sign);
 for(const [i,side] of [-1,1,-1,1].entries()){
  const parked=fleetVehicle({},[0xb8b5b0,0x395267,0x9e4840,0x777b81][i],1);
  parked.position.set(side*7,-1.49,7.5+3*i);parked.rotation.y=side*Math.PI/2;root.add(parked);
 }
 root.add(car);car.position.set(1.15,-1.5,10);car.rotation.y=Math.PI;
 const doors=cabin(root,0,0,0,1);
 const path=new T.CatmullRomCurve3([[0,1.62,0],[0,1.62,2.45],[0,.12,5.84],[-.47,.12,8.36],[-.43,.07,9.33],[.68,-.26,9.42]].map(p=>new T.Vector3(...p)));
 return {root,doors,path,car};
}

// Mount the road frame only after the driver has stopped using SGWorld.
export function bindCrossway(scene){
 if(scene.userData.crossway)return;
 const pts=window.__open.world.edges[3851].pts;
 const anchor=new T.Vector3().fromArray(pts);
 const along=new T.Vector3().fromArray(pts,pts.length-3).sub(anchor).normalize();
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(-along.x,-along.z));
 scene.userData.renderOrchard=nativeView(anchor.addScaledVector(along,81),q);
 scene.userData.crossway=true;
}
export function crossScene(scene,build){
 scene.fog=new T.FogExp2(0xc6dce5,.0023);
 scene.add(new T.HemisphereLight(0xfff6df,0x8a9fbe,1.85));
 const sun=new T.DirectionalLight(0xffefd3,2.1);sun.position.set(-40,85,34);scene.add(sun);
 return build(scene);
}

