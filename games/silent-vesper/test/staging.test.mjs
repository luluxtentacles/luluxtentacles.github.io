import assert from 'node:assert/strict';
import {register} from 'node:module';
register('./real-three-loader.mjs',import.meta.url);
// Canvas rasterization is a browser responsibility; build full real Three.js
// geometry and textures here using a no-op 2D canvas adapter.
globalThis.document={createElement:()=>{
 const cv={width:1,height:1};
 const pixels=(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h});
 const g=new Proxy({canvas:cv,createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:s=>({width:String(s).length*8}),getImageData:(x,y,w,h)=>pixels(w,h),createImageData:pixels},{get:(o,k)=>k in o?o[k]:()=>{}});
 cv.getContext=()=>g;return cv;
}};
const THREE=await import('three');
const {makeTestContract,makeStageContract}=await import('../src/contracts.js');
const {buildLocation}=await import('../src/world-builders.js');
const {buildVcopStage}=await import('../src/vcop-stage.js');
const {poseHostageGrip}=await import('../src/weapons.js');
const {wingBox,planVcopRailPath}=await import('../src/vcop-nav.js');
const {generateVcopLayout}=await import('../src/vcop-gen.js');
const {firstRailObstruction}=await import('../src/rail-clearance.js');
const {buildDeparture,buildDestinationArrival}=await import('../src/destination-arrival.js');
const {rocketCommander}=await import('../src/aim-budget.js');
const {MACHINE_TYPES}=await import('../src/mechanical-encounters.js');
assert.deepEqual(Object.keys(MACHINE_TYPES),['ifv','heliv','pursuit']);
assert(rocketCommander({rpgBoss:true})&&rocketCommander({rocketChaseBoss:true}));
assert(!rocketCommander({rocketTrooper:true})&&!rocketCommander({mechanicalBoss:true}));
const V=THREE.Vector3,position=b=>b.getWorldPosition(new V());
function rig(sign,yaw){
 const root=new THREE.Group(),bones={};root.rotation.y=yaw;
 function bone(name,parent,x,y){const b=new THREE.Bone();parent.add(b);b.position.set(x,y,0);bones[name]=b;return b;}
 bone('neck_01',root,0,1.5);
 for(const k of ['l','r']){
  const u=bone('upperarm_'+k,root,(k==='l'?sign:-sign)*.19,1.4);
  const l=bone('lowerarm_'+k,u,0,-.3);bone('hand_'+k,l,0,-.26);
 }
 return {root,bones};
}
for(const sign of [-1,1])for(const yaw of [0,1,3.1]){
 const h=rig(sign,yaw),holder=rig(sign,0);holder.root.position.z=-.3;
 for(let i=0;i<30;i++)poseHostageGrip(holder,h);
 const b=h.bones;
 assert(position(b.hand_l).distanceTo(position(b.hand_r))>.56);
 for(const k of ['l','r']){
  assert(position(b['hand_'+k]).y>1.46);
  assert(position(b['lowerarm_'+k]).y<1.4);
 }
}
const [car,office]=makeTestContract('TDISEMBARK','a').waves;
const cam=new V().copy(car.vantage.cam),look=new V().copy(car.vantage.look);
const road=new THREE.Scene(),dep=buildDeparture(road,car,office,cam,look);
assert.equal(firstRailObstruction(road,dep.points),null);
const scene=new THREE.Scene();buildVcopStage(scene,office.location,office.arcadeLayout);
const arrival=buildDestinationArrival(scene,car,office,cam,look);
assert.equal(firstRailObstruction(scene,arrival.points),null);
let wings=0;
for(const style of ['street','rooms'])for(let seed=1;seed<=12;seed++){
 const layout=generateVcopLayout({seed,style,locId:'metro'});
 for(const c of layout.covers)if(c.wallLength){
  const b=wingBox(c);assert(b.hw>0&&b.h>3);wings++;
 }
 if(seed>2)continue;
 const world=new THREE.Scene();buildVcopStage(world,'metro',layout);
 for(const [i,tr] of layout.transitions.entries()){
  const path=planVcopRailPath(layout,{...layout.scenes[i].cam,y:tr.y0},{...layout.scenes[i+1].cam,y:tr.y1},tr);
  assert(path?.length);
  assert.equal(firstRailObstruction(world,path.map(p=>[p.x,p.y+1.62,p.z])),null,style+seed+' leg '+i);
 }
}
assert(wings>10);console.log('Checked hostage handedness, car entry, underground rails and '+wings+' wall corners.');
const run=makeTestContract('TDECKRUN','a');
assert.deepEqual(run.waves.map(w=>w.mode),['chase','vcop','sniper']);
const deck=run.waves[2];assert.equal(deck.location,'concourse');
const mall=new THREE.Scene();buildLocation(mall,deck.location);
assert(mall.getObjectByName('continuous-city-foundation'));
assert(mall.getObjectByName('continuous-city-foundation').geometry.parameters.width>=2400);
assert(deck.chars.some(c=>c.role==='contract'));
const {roundTransferPath}=await import('../src/mission-transit.js');
const {railHeading,sampleHeading}=await import('../src/rail-motion.js');
const pts=roundTransferPath([[0,4,0],[0,4,-7],[8,1,-7],[15,1,-7]],1.25).map(p=>new V(...p));
const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum.at(-1)+pts[i].distanceTo(pts[i-1]));
const rail=railHeading(pts,cum,new V(0,0,-1),new V(1,0,0));
assert(sampleHeading(rail,.5).pitch<-.05);
assert(Math.abs(sampleHeading(rail,1).pitch)<1e-5);
console.log('Meridian Crossing, three-level route and camera grade passed.');
const {arrivalPose}=await import('../src/destination-arrival.js');
const {buildChaseStage}=await import('../src/chase-stage.js');
const {buildMachineArena}=await import('../src/machine-art.js');
const {transferEndpoint}=await import('../src/mission-transit.js');
const maps=['TCHASER','TROOF','TOFFICE','TVCOPO','TCONTRR','TDECK','TIFV','THELICHASE','TCHASEF','TCONTR','TTRAIN','TPLATFORM'].map(key=>{
 const wave=makeTestContract(key,'a').waves[0],scene=new THREE.Scene();
 if(wave.mechanicalEncounter)buildMachineArena(scene,wave.mechanicalEncounter);
 else if(wave.mode==='chase')buildChaseStage(scene,{forward:wave.forwardChase});
 else if(wave.arcadeLayout||wave.missionLayout)buildVcopStage(scene,wave.location,wave.arcadeLayout||wave.missionLayout);
 else buildLocation(scene,wave.location);
 return {key,wave,scene};
});
let blocked=[],kinds=new Set();
for(const a of maps)for(const b of maps){
 const view=a.wave.arcadeLayout?.scenes.at(-1)||a.wave.vantage;
 const cam=new V().copy(view.cam),look=new V().copy(view.look);
 for(const departing of [true,false]){
   const scene=departing?a.scene:b.scene;
   const set=(departing?buildDeparture:buildDestinationArrival)(scene,a.wave,b.wave,cam,look);
   kinds.add(set.kind);
   const hit=firstRailObstruction(scene,set.points,[set.heli,set.flightCabin,set.parkedHeli]);
   if(hit)blocked.push([a.key,b.key,departing?'out':'in',hit.point.toArray().map(n=>+n.toFixed(1))]);
   if(departing&&a.key==='TOFFICE'&&b.key==='TDECK')assert.equal(set.root.userData.flightSteps,18);
   for(let i=0;i<=40;i++){
     const p=arrivalPose(set,i/40);assert(p.cam.distanceTo(p.look)>.95);
   }
   set.root.removeFromParent();
 }
}
assert.deepEqual(blocked,[]);console.log(maps.length**2,"route pairs checked across",kinds.size,"transfer types.");
assert.equal(kinds.size,24);
for(const code of ['TLINE','TLINEOUT']){
 const [platform,line,next]=makeTestContract(code,'a').waves;
 assert.equal(platform.arcadeLayout.rooms.at(-1).theme,'subway');
 assert.equal(line.arcadeLayout.rooms.length,3);
 assert.equal(line.arcadeLayout.train,true);
 assert.equal(next.arcadeLayout.kind,code==='TLINE'?'rooms':'street');
 const layout=line.arcadeLayout;
 const world=new THREE.Scene();const art=buildVcopStage(world,'metro',layout);
 for(const fn of art.updaters)fn(.016,2);
 const extra=layout.scenes.map(({cam})=>({x:cam.x,z:cam.z-2.15,hw:.98,hd:.34,rot:0}));
 for(let i=0;i<3;i++){
   assert(line.chars.some(c=>c.isTarget&&c.arcadeScene===i));
   if(i===2)break;
   const path=planVcopRailPath(layout,{...layout.scenes[i].cam,y:0},{...layout.scenes[i+1].cam,y:0},layout.transitions[i],extra);
   assert(path?.length,'train aisle '+i);
   assert.equal(firstRailObstruction(world,path.map(p=>[p.x,1.59,p.z])),null);
 }
}

{
const {pullAway}=await import('../src/rail-motion.js');
const {addressAt}=await import('../src/city-blocks.js');
const [street,station,train,office,rear]=makeTestContract('TCITY','a').waves;
assert(train.arcadeLayout.train);
const fromStreet=buildDestinationArrival(new THREE.Scene(),street,station,new V(),new V(0,0,-1));
const plan=fromStreet.root.userData.floorPlan;
assert.equal(fromStreet.root.userData.flightSteps,20);
assert.equal(addressAt(plan,plan.base-3.3),'B1');
assert.equal(addressAt(plan,plan.base+3.4),'L2');
assert.equal(addressAt(plan,plan.base+10),'ROOF');
const board=buildDestinationArrival(new THREE.Scene(),office,rear,new V(),new V(0,0,-1));
assert(board.boarding&&board.dur>=4&&board.dur<5);
assert.equal(pullAway(.29).speed,0);
assert.equal(pullAway(.32).gap,168);
assert.equal(pullAway(1).speed,1);
assert.equal(pullAway(1.2).gap,0);
assert(arrivalPose(board,1).cam.distanceTo(new V().copy(rear.vantage.cam))<.001);
for(let i=0;i<120;i++){
 const a=pullAway(i/100),b=pullAway((i+1)/100);
 assert(a.speed<=b.speed&&a.gap>=b.gap&&a.offset>=b.offset);
}
for(const key of ['TCHASEF','TCHASER']){
 const scene=new THREE.Scene(),stage=buildChaseStage(scene,{forward:key==='TCHASEF'});
 const rows=scene.children.filter(o=>o.name==='City cross street');
 assert.equal(rows.length,15);
 const ids=rows.map(r=>r.userData.address);
 for(const t of [2,12,30,121,3600]){
   stage.updaters[0](.02,t);
   assert.equal(new Set(rows.map(r=>r.userData.address)).size,15);
   for(const row of rows)for(const mesh of row.children)assert(mesh.count<=mesh.instanceMatrix.count);
 }
 assert(rows.every((r,i)=>r.userData.address!==ids[i]));
}
for(const key of ['TVCOPO','TCONTR','TDECK']){
 const city=maps.find(m=>m.key===key).scene.getObjectByName('Vesper district');
 assert(city.userData.parcels.length>300);
 assert(city.userData.parcels.every(p=>p.floors>0&&p.entrance));
}
console.log('Street parcels, Central station floors, pull-away timing and bidirectional highway buffers passed.');
}
