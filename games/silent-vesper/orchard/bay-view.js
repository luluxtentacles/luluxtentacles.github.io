import * as T from 'three';
const view=document.createElement('canvas');
view.id='view';
view.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
document.getElementById('stage').prepend(view);
window.vesperCombat=true;
window.vesperStop='03501';
await import('./sg/assets/open-DUDOBUkd.js?v=sg2');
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
const ink=0x1b3442,cream=0xffedcc,brass=0xe9a944,sea=0x147b80,red=0xbe4739;
export function* buildBay(scene,L){
 scene.fog=new T.FogExp2(0xbcd7df,.0035);
 scene.background=null;scene.userData.renderBay=renderBay;
 scene.add(new T.HemisphereLight(0xfff9ee,0xc2dae9,1.7));
 const sun=new T.DirectionalLight(0xffe6be,1.9);sun.position.set(-70,90,35);scene.add(sun);
 const cube=new T.BoxGeometry(),o=new T.Object3D();
 const shadow=paint(128,128,g=>{const r=g.createRadialGradient(64,64,1,64,64,64);r.addColorStop(0,'#0f1c28c0');r.addColorStop(1,'#0f1c2800');g.fillStyle=r;g.fillRect(0,0,128,128)});
 const shades=[];
 function shade(x,z,w,d){o.position.set(x,.031,z);o.rotation.set(-Math.PI/2,0,0);o.scale.set(w,d,1);o.updateMatrix();shades.push(o.matrix.clone())}
 scene.userData.sharedCounters=[];
 for(const c of L.covers){
  const g=new T.Group();g.position.set(c.x,c.y,c.z);g.rotation.y=c.rot;scene.add(g);
  const panel=(w,h,d,y,color,x=0)=>{const m=new T.Mesh(cube,new T.MeshLambertMaterial({color}));m.scale.set(w,h,d);m.position.set(x,y,0);g.add(m)};
  if(c.kind==='pillar'){
   panel(1.1,3.3,1.1,1.65,ink);panel(1.15,.15,1.15,3.28,brass);panel(1.13,.13,1.13,1.14,cream);
   panel(.77,1.65,1.13,2.24,sea);
  }else{
   const district=Math.floor(c.scene/3);
   panel(2.08,.89,.59,.45,[0xe6ddc4,0x87523a,sea][district]);panel(2.16,.075,.66,.928,district===1?cream:ink);
   for(let j=-2;j<=2;j++)panel(.16,.36,.615,.56,district===0?red:brass,j*.39);
  }
  if(c.shared){g.userData.sharedCounter=true;scene.userData.sharedCounters[c.scene]=g}
  shade(c.x,c.z,3.7,2.4);
 }
 const ground=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false,opacity:.68}),shades.length);
 shades.forEach((m,i)=>ground.setMatrixAt(i,m));scene.add(ground);
 return {decor:[],updaters:[]};
}
