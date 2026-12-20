import {makeCityKit} from './city-kit.js?v=sv104';
import {finishEnvironment,tileMaterial} from './scene-art.js?v=sv104';
// Dedicated car-chase stage. The player is in the back seat of their own car
// looking back down an endless streaming neon highway at pursuing cars.
// Every prop wraps individually beyond the fog line; nothing is group-reset.
import * as THREE from 'three';

export const CHASE_CAM = { x: 0.54, y: 1.31, z: 24 };
export const CHASE_LOOK = { x: 0.54, y: 1.12, z: -24 };
// Camera-relative sweeping highway bends, shared with vehicles and scenery.
// Authored long straights and alternating sweeping corners. Positions are
// distance along the road, not Cartesian Z, so lanes remain perpendicular
// and cars, markings, barriers and architecture all follow the same route.
const headings=[0,0,.76,.76,.03,-.76,-.76,0];
const step=58, period=headings.length*step;
function routeHeading(s){
  const q=((s%period)+period)%period/step,i=Math.floor(q),u=q-i;
  const ease=u*u*(3-2*u);
  return headings[i]+(headings[(i+1)%headings.length]-headings[i])*ease;
}
let frameTime=NaN,centerCache=new Map();
function roadCenter(z,t,forward=false){
  if(t!==frameTime){frameTime=t;centerCache=new Map();}
  const key=(forward?"f":"r")+z,sign=forward?1:-1; if(centerCache.has(key))return centerCache.get(key);
  const d=24-z,s=t*27.5,base=routeHeading(s);
  const count=Math.max(1,Math.ceil(Math.abs(d)/5)),ds=d/count;
  let x=0,wz=24;
  for(let i=0;i<count;i++){
    const a=Math.max(-.94,Math.min(.94,routeHeading(s+sign*(i+.5)*ds)-base));
    x+=Math.sin(a)*ds;wz-=Math.cos(a)*ds;
  }
  const yaw=-Math.max(-.94,Math.min(.94,routeHeading(s+sign*d)-base));
  const p={x,z:wz,yaw};centerCache.set(key,p);return p;
}
export function chaseRoadPose(z,t,lane=0,forward=false){
  const p=roadCenter(z,t,forward);
  return {x:p.x+Math.cos(p.yaw)*lane,z:p.z-Math.sin(p.yaw)*lane,yaw:p.yaw};
}
export const CHASE_SPEED=27.5;
export function streamRoadZ(z,clock,forward,span=390,min=-248){
 const d=(forward?1:-1)*clock*CHASE_SPEED;
 return min+((z+d-min)%span+span)%span;
}
// Road surface UV travels at the same speed as stationary scenery.
export const roadTextureV=(z,clock,forward,tileLength=3)=>((24-z)+(forward?1:-1)*clock*CHASE_SPEED)/tileLength;
export function chaseRoadOffset(z,t){return roadCenter(z,t).x;}
export function chaseRoadYaw(z,t){return roadCenter(z,t).yaw;}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEON = [0xff4fd8, 0x4fe6ff, 0xffc857, 0x9d7bff, 0xff6a5a, 0x6bf0d0];

export function buildChaseStage(scene,{forward=false}={}) {
  const rand = rng(0x5a17c0de);
  const kit=makeCityKit(0x5a17c0de,'avenue');
  scene.background = new THREE.Color(0x04060e);
  scene.fog = new THREE.Fog(0x070c19, 26, 176);
  scene.add(new THREE.HemisphereLight(0x8cc8ff, 0x120c18, 1.08));
  const key = new THREE.DirectionalLight(0xbfe4ff, 1.5);
  key.position.set(-10, 20, 14);
  scene.add(key);

  const roadMat = tileMaterial(new THREE.MeshStandardMaterial({ color: 0x50575b, roughness: 0.86, metalness: 0.08 }), 'asphalt', 1);
  const shoulderMat=tileMaterial(new THREE.MeshStandardMaterial({color:0x687176,roughness:.91}),'concrete',1);
  const outerMat=tileMaterial(new THREE.MeshStandardMaterial({color:0x48545b,roughness:.91}),'pavers',1);
  const kerbMat = new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.8, metalness: 0.18 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x394860, roughness: 0.4, metalness: 0.7 });
  const stripWhite = new THREE.MeshBasicMaterial({ color: 0xd9ecff, toneMapped: false });
  const stripAmber = new THREE.MeshBasicMaterial({ color: 0xffc857, toneMapped: false });
  const stripCyan = new THREE.MeshBasicMaterial({ color: 0x4fe6ff, toneMapped: false });

  const box = (parent, w, h, d, x, y, z, mat) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // A continuous quad ribbon, with shared vertices at every joint: no cracks
  // or overlapping slabs when the road takes a bend.
  const roadStrips=[], zs=[];
  for(let z=130;z>=-260;z-=5)zs.push(z);
  function strip(left,right,y,mat,textureScale=0){
    const pos=new Float32Array(zs.length*6),idx=[];
    for(let i=0;i<zs.length-1;i++){const j=i*2;idx.push(j,j+1,j+2,j+1,j+3,j+2);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setIndex(idx);
    const uv=new Float32Array(zs.length*4);for(let i=0;i<zs.length;i++){uv[i*4]=0;uv[i*4+1]=i/3;uv[i*4+2]=1;uv[i*4+3]=i/3;}geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    const mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.name=textureScale?'streamed-road-surface':'road-edge';scene.add(mesh);
    const rec={left,right,y,geo,pos,uv,textureScale};roadStrips.push(rec);return rec;
  }
  strip(-10.8,10.8,-.02,roadMat,3);
  strip(-55,-12.1,-.14,outerMat,4);strip(12.1,55,-.14,outerMat,4);
  strip(-12.1,-10.8,.02,shoulderMat,2.3);strip(10.8,12.1,.02,shoulderMat,2.3);
  for(const side of [-1,1]){
    strip(side*11.4-.28,side*11.4+.28,.10,kerbMat);
    strip(side*8.1-.045,side*8.1+.045,.018,stripAmber);
    strip(side*10.55-.07,side*10.55+.07,.77,railMat);
  }
  const posts=[];
  for(let z=130;z>=-250;z-=5)for(const side of [-1,1]){
    const m=box(scene,.12,.76,.12,0,.38,0,railMat);posts.push({m,z,lane:side*10.55});
  }
  function updateRoad(clock){
    for(const rec of roadStrips){
      for(let i=0;i<zs.length;i++)for(let k=0;k<2;k++){
        const p=chaseRoadPose(zs[i],clock,k?rec.right:rec.left,forward),j=(i*2+k)*3;
        rec.pos[j]=p.x;rec.pos[j+1]=rec.y;rec.pos[j+2]=p.z;
      }
      rec.geo.attributes.position.needsUpdate=true;rec.geo.computeVertexNormals();
      if(rec.textureScale){
        for(let i=0;i<zs.length;i++){rec.uv[i*4]=0;rec.uv[i*4+2]=(rec.right-rec.left)/rec.textureScale;rec.uv[i*4+1]=rec.uv[i*4+3]=roadTextureV(zs[i],clock,forward,rec.textureScale);}
        rec.geo.attributes.uv.needsUpdate=true;
      }
    }
    for(const {m,z,lane} of posts){const p=chaseRoadPose(streamRoadZ(z,clock,forward,390,-260),clock,lane,forward);m.position.set(p.x,.38,p.z);m.rotation.y=p.yaw;}
  }
  updateRoad(0);
  // Far skyline silhouettes, static behind the fog.
  for (let i = 0; i < 14; i++) {
    const sx = i % 2 ? 1 : -1;
    const w = 12 + rand() * 16, h = 24 + rand() * 38;
    box(scene, w, h, 9, sx * (24 + rand() * 26), h * 0.5 - 1, -195 - rand() * 55,
      new THREE.MeshBasicMaterial({ color: 0x0a1222 }));
  }

  const streamers = [];
  const MIN_Z = -248;
  function addStreamer(obj, speed, span, z, onWrap) {
    obj.position.z = z;
    scene.add(obj);
    streamers.push({ obj, span, onWrap, baseX:obj.position.x, startZ:z, roadZ:z, cycle:null });
  }
  // Lane dashes: individual meshes wrap out of sight, so the rhythm never snaps.
  const dashGeo = new THREE.BoxGeometry(0.14, 0.026, 3.1);
  for (const lane of [-6.05, -2.0, 2.0, 6.05]) {
    for (let z = 130; z > MIN_Z; z -= 6.4) {
      const m = new THREE.Mesh(dashGeo, stripWhite);
      m.position.set(lane, 0.025, z);
      addStreamer(m, 27.5 + (lane % 2) * 0.04, 390, z);
    }
  }

  // Physical repairs, access covers, drains and reflector studs share the
  // same route coordinate as everything else, providing close-range parallax.
  const repairMat=tileMaterial(new THREE.MeshStandardMaterial({color:0x3f4749,roughness:.92}),'asphalt',1);
  const hatchMat=new THREE.MeshStandardMaterial({color:0x444849,metalness:.55,roughness:.55});
  const patchGeo=new THREE.BoxGeometry(2.1,.012,3.4),hatchGeo=new THREE.CylinderGeometry(.38,.38,.022,16);
  const studGeo=new THREE.BoxGeometry(.14,.032,.22);
  for(let i=0;i<30;i++){
    const z=-246+i*12.6,lane=[-4.1,0,4.1][i%3];
    const patch=new THREE.Mesh(patchGeo,repairMat);patch.position.set(lane,.001,z);patch.rotation.y=(i%3-1)*.07;addStreamer(patch,CHASE_SPEED,378,z);
    if(i%2===0){const hatch=new THREE.Mesh(hatchGeo,hatchMat);hatch.position.set(lane,.013,z+2.4);addStreamer(hatch,CHASE_SPEED,378,z+2.4);}
    for(const side of [-1,1]){
      const stud=new THREE.Mesh(studGeo,stripAmber);stud.position.set(side*8.15,.033,z);addStreamer(stud,CHASE_SPEED,378,z);
      const drain=box(new THREE.Group(),.58,.035,.8,0,0,0,hatchMat);drain.position.set(side*10.93,.055,z+4);addStreamer(drain,CHASE_SPEED,378,z+4);
    }
  }

  const lampGeo = new THREE.BoxGeometry(1, 1, 1);
  const lampMats = NEON.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  function makeLamp(side, z) {
    const g = new THREE.Group();
    box(g, 0.12, 6.2, 0.12, side * 11.7, 3.1, 0, railMat);
    box(g, 1.3, 0.1, 0.12, side * 11.15, 6.12, 0, railMat);
    const head = box(g, 0.55, 0.13, 0.3, side * 10.55, 6.06, 0, lampMats[0]);
    g.userData.side = side;
    g.userData.head = head;
    return g;
  }
  for (const side of [-1, 1]) {
    for (let z = 118 - (side > 0 ? 7 : 0); z > MIN_Z; z -= 23) {
      const g = makeLamp(side, z);
      addStreamer(g, 25.2 + (side > 0 ? 0.35 : 0), 396, z, (o) => {
        o.userData.head.material = lampMats[Math.floor(rand() * lampMats.length)];
        o.userData.head.scale.y = 0.11 + rand() * 0.07;
      });
    }
  }

  // Buildings: a reusable unit-box body + neon ribs whose dimensions/colours are
  // re-rolled every time that building exits the fog behind the camera.
  const bodyGeo = new THREE.BoxGeometry(1, 1, 1);
  const buildingBodyMat = new THREE.MeshStandardMaterial({ color: 0x0b111e, roughness: 0.78, metalness: 0.22 });
  const stripMats = NEON.map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  function makeBuilding(side, z) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, kit.facade(kit.pickFacade(.5),12,28));
    g.add(body);
    const ribs = [];
    for (let i = 0; i < 3; i++) {
      const rib = new THREE.Mesh(bodyGeo,railMat.clone());
      g.add(rib);
      ribs.push(rib);
    }
    const windows = [];
    for (let i = 0; i < 5; i++) {
      const win = new THREE.Mesh(bodyGeo,kerbMat.clone());
      g.add(win);
      windows.push(win);
    }
    g.userData = { side, body, ribs, windows };
    respawnBuilding(g);
    return g;
  }
  function respawnBuilding(g) {
    const u = g.userData, side = u.side;
    const w = 6.2 + rand() * 4.2;
    const h = 11 + rand() * 21;
    const d = 12 + rand() * 9;
    const x = 15.4 + rand() * 3.6;
    g.position.x = side * x;
    u.body.scale.set(w, h, d);
    u.body.position.set(0, h * 0.5, 0);
    // Keep the shared facade atlas rather than recolouring every window.
    const faceX = -side * (w * 0.5 + 0.04);
    u.ribs.forEach((rib, i) => {
      rib.scale.set(.26,h*.99,.33);
      rib.position.set(faceX,h*.50,(i-1)*d*.43);
      rib.material.color.setHex(i===1?0x62696c:0x41494e);
    });
    u.windows.forEach((win, i) => {
      win.scale.set(.35,.21,d*.93);
      win.position.set(faceX - side * 0.02, 3.0 + (i / 4) * (h - 6.2) + rand() * 0.5, (i % 2 ? 1 : -1) * 1.2);
      win.material.color.setHex(i%2?0x696e70:0x4b5053);
    });
  }
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const g = makeBuilding(side, 0);
    // Evenly staggered widths of street, each with its own jitter and lane speed.
    const z = -246 + ((i >> 1) + rand() * 0.75) * 30;
    addStreamer(g, 18.4 + (i % 5) * 0.55, 456, z, (o) => respawnBuilding(o));
  }

  // Overhead gantries, also individually wrapped and recoloured on the far side.
  function makeGantry(z) {
    const g = new THREE.Group();
    box(g, 22.4, 0.32, 0.34, 0, 8.9, 0, railMat);
    box(g, 0.3, 8.9, 0.34, -11.2, 4.45, 0, railMat);
    box(g, 0.3, 8.9, 0.34, 11.2, 4.45, 0, railMat);
    const glow = box(g, 9.4, 0.1, 0.2, 0, 8.68, -0.1, stripMats[0]);
    box(g, 3.6, 1.1, 0.18, 0, 8.05, 0, new THREE.MeshStandardMaterial({ color: 0x111a2c, roughness: 0.72 }));
    g.userData.glow = glow;
    g.userData.dim = 0.62;
    return g;
  }
  for (let i = 0; i < 5; i++) {
    const g = makeGantry(0);
    const z = 88 - i * 78 + rand() * 22;
    addStreamer(g, 27.5, 456, z, (o) => {
      o.userData.glow.material = stripMats[Math.floor(rand() * stripMats.length)];
      o.userData.glow.scale.x = 0.62 + rand() * 0.28;
    });
  }

  const updater = (dt,t=0) => {
    // The same signed bend is used for geometry and vehicle coordinates.
    const clock=scene.userData.chaseClock??t;
    updateRoad(clock);
    for (const rec of streamers) {
      const raw=rec.startZ+(forward?1:-1)*clock*CHASE_SPEED,cycle=Math.floor((raw-MIN_Z)/rec.span);
      rec.roadZ=streamRoadZ(rec.startZ,clock,forward,rec.span,MIN_Z);
      if(rec.cycle!==null&&cycle!==rec.cycle&&rec.onWrap){rec.obj.position.x=rec.baseX;rec.onWrap(rec.obj);rec.baseX=rec.obj.position.x;}
      rec.cycle=cycle;
      const p=chaseRoadPose(rec.roadZ,clock,rec.baseX,forward);rec.obj.position.x=p.x;rec.obj.position.z=p.z;rec.obj.rotation.y=p.yaw;
    }
  };
  finishEnvironment(scene);
  // Populate all world objects before the first rendered frame.
  updater(0,0);
  scene.userData.roadStreamers=streamers;
  return { decor: [], updaters: [updater], rain: null };
}
