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
const {buildVcopStage}=await import('../src/vcop-stage.js');
const {generateVcopLayout}=await import('../src/vcop-gen.js');

const {makeTestContract,makeStageContract,makeRoofOperation,makeExtractionWave}=await import('../src/contracts.js');
const {buildDeparture,buildDestinationArrival,arrivalPose}=await import('../src/destination-arrival.js');
const {transferKind}=await import('../src/mission-transit.js');
const {firstRailObstruction}=await import('../src/rail-clearance.js');
const {planVcopRailPath}=await import('../src/vcop-nav.js');
const {sightGeometry,sightClear,groundSightlines}=await import('../src/vcop-visibility.js');
const {buildUpperPosts}=await import('../src/upper-posts.js');
const V=p=>new THREE.Vector3().copy(p);
for(const code of ['TCARHELI','TROOFESCAPE']){
 const ws=makeTestContract(code,'a').waves,idx=ws.findIndex(w=>w.airborne);
 assert(idx>=2);
 // The staged roof is the last platformed wave before the flight; TCARHELI
 // leaves from the sniper insertion, TROOFESCAPE from the extraction sweep.
 const roof=ws.slice(0,idx).reverse().find(w=>w.arcadeLayout);
 assert(roof&&roof.roofExtraction);
 const roofIdx=ws.indexOf(roof),L=roof.arcadeLayout;
 assert.deepEqual(L.floors,[0,4.2,8.4]);
 assert(L.rooms[0].enclosed&&L.rooms[1].enclosed&&!L.rooms[2].enclosed);
 assert(L.transitions.every(t=>t.kind==='stairs-up'));
 assert(roof.chars.some(c=>c.arcadeScene===2&&c.isTarget));
 const world=new THREE.Scene();buildVcopStage(world,roof.location,L);
 for(const [i,tr] of L.transitions.entries()){
   const path=planVcopRailPath(L,{...L.scenes[i].cam,y:tr.y0},{...L.scenes[i+1].cam,y:tr.y1},tr);
   assert(path?.length);
   const hit=firstRailObstruction(world,path.map(p=>[p.x,p.y+1.62,p.z]));
   assert.equal(hit,null,code+' stairs '+i);
 }
 const old=V(L.scenes.at(-1).cam),look=V(L.scenes.at(-1).look);
 const dep=buildDeparture(world,roof,ws[idx],old,look);
 assert.equal(transferKind(roof,ws[idx]),'roof-heli');
 assert(dep.parkedHeli);
 assert(arrivalPose(dep,0).cam.distanceTo(old)<.01);
 assert(arrivalPose(dep,1).cam.y>old.y+6);
 const before=ws[Math.max(0,roofIdx-1)],bdep=buildDeparture(new THREE.Scene(),before,roof,V(before.arcadeLayout?.scenes.at(-1)?.cam||before.vantage.cam),V(before.arcadeLayout?.scenes.at(-1)?.look||before.vantage.look));
 assert(!bdep.parkedHeli);
}
for(const seed of [1,11,79]){
 const [air,ground]=makeRoofOperation(seed,2);
 const world=new THREE.Scene();buildVcopStage(world,ground.location,ground.arcadeLayout);
 const set=buildDestinationArrival(world,air,ground,V(air.vantage.cam),V(air.vantage.look));
 assert(set.root.userData.rappelRope);
 assert(arrivalPose(set,0).cam.distanceTo(V(air.vantage.cam))<.01);
 const high=arrivalPose(set,.32).cam,low=arrivalPose(set,.72).cam;
 assert(high.y-low.y>8);assert(Math.hypot(high.x-low.x,high.z-low.z)<.01);
 assert(arrivalPose(set,1).cam.distanceTo(V(ground.vantage.cam))<.01);
 assert(!set.heli.visible&&!set.root.userData.rappelRope.visible);
}
let lanes=0,posts=0;
for(const style of ['rooms','street'])for(const seed of [1,7,23,41]){
 const L=generateVcopLayout({seed,style,minCovers:12});
 const scene=new THREE.Scene();buildVcopStage(scene,'avenue',L);
 const before=sightGeometry(scene);
 const lines=L.scenes.map((_,i)=>groundSightlines(L,i,before));
 const galleries=buildUpperPosts(scene,L);
 const after=sightGeometry(scene);
 for(const [i,line] of lines.entries())for(const [a,b] of line){assert(sightClear(after,a,b),style+' ground '+i);lanes++;}
 for(const [i,p] of galleries.entries())if(p){
   posts++;
   for(const lane of p.lanes)assert(sightClear(after,L.scenes[i].cam,lane.clone().add(new THREE.Vector3(0,1.48,0))));
   const tr=L.transitions[i];
   if(tr){
    const route=planVcopRailPath(L,{...L.scenes[i].cam,y:tr.y0},{...L.scenes[i+1].cam,y:tr.y1},tr);
    assert.equal(firstRailObstruction(scene,route.map(p=>[p.x,p.y+1.62,p.z])),null);
   }
 }
}
console.log('Verified',lanes,'ground firing lines and',posts,'elevated galleries; rooftop stairs, extraction and rappel routes.');
for(const seed of [1,23,79])for(let i=0;i<10;i++){
 const waves=makeStageContract(seed,i,'a').waves;
 for(let j=1;j<waves.length;j++){
  if(waves[j].airborne&&!waves[j-1].airborne)assert(waves[j-1].roofExtraction||waves[j-1].mode==='sniper','an air launch follows the extraction sweep or a sniper stage');
  if(waves[j-1].airborne&&!waves[j].airborne)assert(waves[j].roofLanding);
 }
}
const {readFileSync}=await import('node:fs');
const game=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
assert.match(game,/aimTargets\.filter\(c=>c\.vest\)/);
assert.match(game,/ch\.shotgunner \? SHOTGUN_RUSHER_HP/);
assert.match(game,/if\(p\.vest\)\{if\(p\.vestMesh\)p\.vestMesh\.visible=false/);
