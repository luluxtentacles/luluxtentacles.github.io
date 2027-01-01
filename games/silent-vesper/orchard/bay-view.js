import {architecture,floorMaterial} from './finishes.js?v=stone1';
import {fieldCover} from './field.js?v=flight1';
import * as T from 'three';
const view=document.createElement('canvas');
view.id='view';
view.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
document.getElementById('stage').prepend(view);
window.vesperCombat=true;
window.vesperStop='03501';
window.sgDeck=new URLSearchParams(location.search).get('route')==='helix';
await import('./sg/assets/open-DUDOBUkd.js?v=flight1');
const deadline=performance.now()+90000;
while(!window.__ready){
 if(performance.now()>deadline)throw Error('SGWorld startup timed out');
 await new Promise(resolve=>setTimeout(resolve,50));
}
const {world,fly,camera,renderer,g}=window.__open;
fly.dispose();
g.fleet.mesh.visible=g.crowd.mesh.visible=false;
renderer.setPixelRatio(1);
// Match the carriageway centreline, in metres.
const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.atan2(13.2,349.01));
const origin=new T.Vector3(974.5,world.groundY(974.5,818,0),818);
const helix=new URLSearchParams(location.search).get('route')==='helix';
if(helix){
 rot.setFromAxisAngle(new T.Vector3(0,1,0),Math.atan2(30,-68));
 origin.set(925,.25,730).sub(new T.Vector3(0,0,-66).applyQuaternion(rot));
}
let last=0;
function renderBay(cam){
 const width=Math.min(1440,Math.round(view.clientWidth*Math.min(devicePixelRatio,1.25)));
 if(!width)return;
 const height=Math.round(width/cam.aspect);
 if(view.width!==width||view.height!==height)renderer.setSize(width,height,false);
 camera.position.copy(cam.position).applyQuaternion(rot).add(origin);
 camera.quaternion.copy(rot).multiply(cam.quaternion);
 camera.aspect=cam.aspect;camera.fov=cam.fov;camera.zoom=cam.zoom;
 camera.updateProjectionMatrix();
 const now=performance.now();
 window.drawBay(Math.min(.05,(now-last)/1000));last=now;
}
function paint(w,h,fn){
 const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}

export function* buildBay(scene,L){
 scene.fog=new T.FogExp2(0xbcd7df,.0035);
 scene.background=null;
 // This route renders SGWorld in a second canvas. Share the streamed geometry
 // in rail coordinates for visibility tests without drawing a second city.
 const shell=scene.userData.streetShell=new T.Group(),copies=new Map();
 const inverse=new T.Matrix4().makeRotationFromQuaternion(rot.clone().invert()).multiply(new T.Matrix4().makeTranslation(-origin.x,-origin.y,-origin.z));
 scene.userData.renderBay=cam=>{
  renderBay(cam);
  const present=new Set();
  window.__open.stream.group.traverseVisible(o=>{
   if(!o.isMesh||!o.geometry.attributes.aDim&&!o.geometry.attributes.aX)return;
   present.add(o);
   if(copies.has(o))return;
   const m=new T.Mesh(o.geometry,o.material);m.matrixAutoUpdate=false;m.matrix.multiplyMatrices(inverse,o.matrixWorld);
   copies.set(o,m);shell.add(m);scene.userData.shellRevision=(scene.userData.shellRevision||0)+1;
  });
  for(const [o,m] of copies)if(!present.has(o)){shell.remove(m);copies.delete(o);scene.userData.shellRevision++}
 };
 scene.userData.impactCovers=[];
 scene.add(new T.HemisphereLight(0xfff9ee,0xc2dae9,1.7));
 const sun=new T.DirectionalLight(0xffe6be,1.9);sun.position.set(-70,90,35);scene.add(sun);
 const o=new T.Object3D();
 const shadow=paint(128,128,g=>{const r=g.createRadialGradient(64,64,1,64,64,64);r.addColorStop(0,'#0f1c28c0');r.addColorStop(1,'#0f1c2800');g.fillStyle=r;g.fillRect(0,0,128,128)});
 const shades=[];
 function shade(x,z,w,d){o.position.set(x,.031,z);o.rotation.set(-Math.PI/2,0,0);o.scale.set(w,d,1);o.updateMatrix();shades.push(o.matrix.clone())}
 if(L.helix)buildWalk(scene);
 scene.userData.sharedCounters=[];
 scene.userData.fieldStart=(i,cfg)=>{
  const type=L.helix&&i>=6?'column':i%2?'bags':'cases';
  const root=new T.Group(),mesh=fieldCover(type,1.72,11.9);
  mesh.position.z=2.15;root.add(mesh);
  cfg.label=type==='column'?'atrium column':type==='bags'?'sandbags':'supply cases';
  cfg.cameraKind=type==='column'?'pillar':'barricade';
  return root;
 };
 const variant=0;
 for(const c of L.covers){
  const narrow=L.helix&&c.scene<3;
  const type=c.kind==='pillar'&&!c.stack?'column':(narrow?['cases','bags']:['cases','hesco','bags'])[(variant+c.slot+c.scene)%(narrow?2:3)];
  const g=fieldCover(type,c.stack?1.06:narrow?1.42:2.04,c.scene===4?6.5:11.9);
  if(c.stack){
   const tier=g.clone();tier.position.y=.95;g.add(tier);g.scale.y=1.1;
  }
  if(type==='column'&&c.scene===4){
   const beam=new T.Mesh(new T.BoxGeometry(.62,.27,5.7),new T.MeshLambertMaterial({color:0x9c8977}));
   beam.position.set(0,6.34,c.z+88>0?2.5:-2.5);scene.add(beam);
   beam.position.x=c.x;beam.position.z+=c.z;
  }
  g.position.set(c.x,c.y,c.z);g.rotation.y=c.rot;scene.add(g);
  scene.userData.impactCovers.push(g);
  if(c.shared){g.userData.sharedCounter=true;scene.userData.sharedCounters[c.scene]=g}
  shade(c.x,c.z,3.7,2.4);
 }
 const ground=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity:.68}),shades.length);
 shades.forEach((m,i)=>ground.setMatrixAt(i,m));scene.add(ground);
 return {decor:[],updaters:[]};
}

function buildWalk(scene){
 const stone=0xe0d3bc,gold=0xb48c51,trim=0x22363b,ivory=0xfff6e2;
 const parts=[],o=new T.Object3D();
 function box(x,y,z,w,h,d,color,angle=0){
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=angle;o.updateMatrix();
  parts.push([o.matrix.clone(),color]);
 }
 function sign(x,y,z,w,h,text,angle=0){
  const map=paint(768,112,(g,W,H)=>{
   g.fillStyle='#10272b';g.fillRect(0,0,W,H);g.fillStyle='#ffdfa2';g.textAlign='center';
   g.font='56px Georgia';g.fillText(text,W/2,74,725);g.fillRect(4,103,760,2);
  });
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  m.position.set(x,y,z);m.rotation.y=angle;scene.add(m);
 }
 // The bridge opens onto the court, which doglegs into the arcade.
 function paving(x,z,w,d,name,tint){
  const map=new T.TextureLoader().load(new URL('./sg/scan/hi/'+name+'.webp',import.meta.url).href);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(w/4,d/4);
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  const floor=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshLambertMaterial({map,color:tint}));
  floor.rotation.x=-Math.PI/2;floor.position.set(x,0,z);scene.add(floor);
 }
 paving(22,-85,68,40,'flag',0xfff0d7);
 const aisle=new T.Mesh(new T.PlaneGeometry(24,54),floorMaterial('marble',24,54));
 aisle.rotation.x=-Math.PI/2;aisle.position.set(44,0,-132);scene.add(aisle);
 for(let k=0;k<47;k++){
  const z=-66-k*2;
  box(k<20?22:44,.003,z,k<20?68:24,.006,.045,0xac9981);
 }
 for(let x=-10;x<56;x+=2)box(x,.003,x<32?-85:-112,.045,.006,x<32?40:94,0xb4a38e);
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const x=side*8.7,z=-68-8*i;
   if(side>0&&i>=2)continue;
   box(x,.38,z,2,.76,4,trim);box(x,.96,z,1.9,.48,3.8,0x48673e);
   box(x,2.85,z,.21,5.7,.21,gold);box(x,5.65,z,2,.14,.55,ivory);
  }
  for(let x=9;x<=29;x+=5){
   box(x,3.25,-88+side*8,.38,6.5,.38,stone);
   box(x,6.5,-88+side*5,4.98,.16,6,ivory);
   box(x,6.36,-88+side*2,.1,.1,1,gold);
  }
  box(30,4,-88+side*7,1,8,6,trim);
  box(30,3,-88+side*4,.6,6,.3,gold);
 }
 box(30,8.4,-88,1,7.2,21,trim);
 sign(29.46,5.54,-88,12,1.32,'THE SHOPPES   /   MARINA BAY SANDS',-Math.PI/2);
 sign(0,4,-99,10,1.4,'THE SHOPPES    →');
 for(const x of [-4.9,4.9])box(x,1.72,-99.2,.16,3.44,.16,trim);
 box(0,4,-99.2,10.3,1.6,.22,gold);
 box(43,12,-118,27,.5,82,ivory);
 box(43,6,-77,27,12,.4,trim);
 for(let j=0;j<12;j++){
  const x=30.9+2.2*j;
  box(x,5.9,-76.7,2.1,11.3,.14,j%3?0x49717e:0x395460);
  box(x-1.08,6,-76.54,.09,12,.16,gold);
 }
 for(const y of [.35,5,10.8,12])box(43,y,-76.48,27,.23,.32,stone);
 sign(43,7.8,-76.25,19,2.7,'THE SHOPPES');
 box(43,-2,-77,27,4,1,trim);
 box(44,6,-158,24,12,.4,trim);
 sign(44,4,-157.74,12,1.8,'M A R I N A   •   A T R I U M');
 const brands=['AUREL','MIZU','CÔTE','SABLE','ORO','NOIR','VIA','LUMEN'];
 for(const side of [-1,1]){
  const x=44+side*9;
  for(let i=0;i<8;i++){
   const z=-83-10*i;
   if(side<0&&i<2)continue;
   box(x+side*3,5.9,z,.3,12,10,i%2?trim:0x675045);
   box(x,4.85,z,.5,1.3,10,trim);
   sign(x-side*.28,4.85,z,8,1.14,brands[(i+(side+1)*2)%8],-side*Math.PI/2);
   box(x,3,z+4.8,.65,6,.48,gold);
   for(let k=0;k<4;k++){
    box(x+side*2.5,.6+k*.83,z,.8,.09,9,gold);
    box(x+side*2.08,.57+k*.83,z,.04,.036,8.9,0xfff3da);
    for(let j=0;j<10;j++){
     const tone=[0x95633c,stone,0xa34540,0x549494,0x272327,0xbd8969][(i*3+j+2*k)%6];
     const v=z-4+j*.87,b=.65+k*.83,u=x+side*2.45;
     if((i+k)%3===0){
      for(let l=0;l<3;l++)box(u,b+.06+l*.12,v,.49,.11,.65-l*.03,l===1?ivory:tone);
     }else{
      const h=.3+.06*((j+i)%4);
      box(u,b+h/2,v,.45,h,.51,tone);
      box(u-side*.23,b+h*.75,v,.022,.044,.16,gold);
      for(const dz of [-.1,.1])box(u,b+h+.05,v+dz,.035,.15,.03,trim);
      box(u,b+h+.12,v,.035,.025,.22,trim);
     }
    }
   }
   box(x,5.8,z,3,.35,10,stone);box(x-side*1.4,6.48,z,.1,1,10,0x55797a);
   box(x-side*1.4,7,z,.16,.08,10,gold);
   box(x,9.5,z,1,5,10,0x665646);
   box(x-side*.56,9,z,.18,3,8,0x304951);
  }
 }
 for(let z=-80;z>-158;z-=3){
  box(44,11.3,z,17,.22,.32,gold);
  box(44,11.15,z,10,.12,.17,ivory);
  for(const side of [-1,1])box(44+side*6,.01,z,.16,.02,3,gold);
 }
 architecture(scene,parts);
}
