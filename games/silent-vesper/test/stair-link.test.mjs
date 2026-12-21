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
const {makeTestContract}=await import('../src/contracts.js');
const {buildLocation}=await import('../src/world-builders.js');
const {buildVcopStage}=await import('../src/vcop-stage.js');
const {firstRailObstruction}=await import('../src/rail-clearance.js');
const {buildDeparture,buildDestinationArrival,arrivalPose}=await import('../src/destination-arrival.js');
const {isContinuousClimb}=await import('../src/stairwell.js?v=sv127');
const {makeExtractionWave}=await import('../src/contracts.js');
const V=p=>new THREE.Vector3(p.x,p.y,p.z);
const stage=w=>{const s=new THREE.Scene();buildVcopStage(s,w.location,w.arcadeLayout);s.updateMatrixWorld(true);return s;};
let tried=0;const problems=[];
for(const code of ['TOFFICE','TVCOPO','TVCOP'])for(let seed=1;seed<=8;seed++){
 let from;try{from=makeTestContract(code,'a').waves[0];}catch{continue;}
 const to=makeExtractionWave(seed*97);
 if(!isContinuousClimb(from,to))continue;
 tried++;
 const oldScene=stage(from),newScene=stage(to),sc=from.arcadeLayout.scenes.at(-1);
 const out=buildDeparture(oldScene,from,to,V(sc.cam),V(sc.look));
 const into=buildDestinationArrival(newScene,from,to,V(sc.cam),V(sc.look));
 assert(out.continuous&&into.continuous);
 // Same height, pitch and relative heading either side of the swap.
 const a=arrivalPose(out,1),b=arrivalPose(into,0);
 const da=a.look.clone().sub(a.cam),db=b.look.clone().sub(b.cam);
 assert(Math.abs(da.y-db.y)<.01,'pitch jumps at swap');
 const rel=(set,p)=>set.root.worldToLocal(p.clone());
 assert(rel(into,b.cam).distanceTo(new THREE.Vector3(0,3.15,-4.08))<.01);
 assert(rel(out,a.cam).distanceTo(new THREE.Vector3(0,3.15,-4.08))<.01);
 for(const [name,set,scene] of [['out',out,oldScene],['in',into,newScene]]){
  const doors=[...(set.root.userData.exitLeaves||[])].map(d=>d.leaf);
  const hit=firstRailObstruction(scene,set.points,doors);
  
  if(hit)problems.push(`${code}/${seed} ${name} segment ${hit.segment}/${set.points.length-1} at ${hit.point.toArray().map(n=>n.toFixed(1))}`);
 }
}
console.log({tried,problems});
assert(tried>0);assert.deepEqual(problems,[]);
console.log('Stairwell climbs connect both areas with a matching swap point and clear path.');
