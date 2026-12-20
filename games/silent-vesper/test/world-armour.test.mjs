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
const {buildChaseStage,streamRoadZ,roadTextureV}=await import('../src/chase-stage.js');
const {armourClassForHp,rocketTrooperHp}=await import('../src/enemy-armour.js');
const {CIVILIAN_PATTERNS}=await import('../src/appearance.js');
const {fabricPattern}=await import('../src/clothing-textures.js');
const {LOCATIONS}=await import('../src/config.js');
function finiteScene(sc){
 sc.updateMatrixWorld(true);
 sc.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),o.name||o.type));
}
for(const [code,id] of [['SKYPORT','skyport'],['GARDEN','glassgarden'],['ARCHIVE','archive'],['ESTATE','estate']]){
 for(const k of ['I','O','S']){
  const w=makeTestContract('T'+code+k,'a').waves[0];assert.equal(w.location,id);
  assert.equal(w.mode,k==='S'?'sniper':'vcop');
  const sc=new THREE.Scene();
  if(k==='S'){
   buildLocation(sc,id);
   assert(sc.getObjectByName('360-degree-background'));
   assert(sc.getObjectByName('continuous-city-foundation'));
  }else{
   assert.equal(w.arcadeLayout.theme,id);
   assert.equal(w.arcadeLayout.rooms.length,3);
   buildVcopStage(sc,id,w.arcadeLayout);
  }
  finiteScene(sc);
 }
}
for(const id of ['rooftop','skyline','avenue','tower','docks','bridge','bazaar','metro']){
 const sc=new THREE.Scene();buildLocation(sc,id);finiteScene(sc);
 const ground=sc.getObjectByName('continuous-city-foundation');assert(ground,id);
 const bounds=new THREE.Box3().setFromObject(ground);const size=bounds.getSize(new THREE.Vector3());
 assert(size.x>=600&&size.z>=400,id);
 assert(sc.getObjectByName('360-degree-background'),id);
 if(id==='skyline'||id==='rooftop')assert(size.x>=1000&&size.z>=1000);
}
const roof=makeTestContract('TROOF','a').waves[0],roofScene=new THREE.Scene();
buildVcopStage(roofScene,roof.location,roof.missionLayout);finiteScene(roofScene);
assert(roofScene.getObjectByName('continuous-city-foundation'));
for(const forward of [false,true]){
 const sc=new THREE.Scene(),ref=buildChaseStage(sc,{forward});
 const road=sc.getObjectByName('streamed-road-surface');assert(road.material.map);
 const rec=sc.userData.roadStreamers.find(r=>r.roadZ>-90&&r.roadZ<0);assert(rec);
 const start=rec.roadZ,uv=road.geometry.attributes.uv.getY(0);
 sc.userData.chaseClock=1;ref.updaters[0](1,1);
 assert(Math.abs(road.geometry.attributes.uv.getY(0)-uv)>8);
 assert.equal(rec.roadZ,streamRoadZ(rec.startZ,1,forward,rec.span));
 assert(Math.abs(rec.roadZ-start)>20);
 assert(Math.abs(roadTextureV(start,0,forward)-roadTextureV(start+(forward?1:-1)*27.5,1,forward))<1e-8);
 sc.userData.chaseClock=0;ref.updaters[0](0,0);assert.equal(rec.roadZ,start);finiteScene(sc);
}
let tiers=new Set(),rockets=0;
for(let seed=1;seed<=12;seed++)for(let i=0;i<10;i++)for(const w of makeStageContract(seed,i,'a').waves)for(const c of w.chars){
 if(c.rocketTrooper){assert.equal(c.hp,rocketTrooperHp(w.mode));assert.equal(c.maxHp,c.hp);rockets++;}
 if(c.armourClass){assert.equal(c.armourClass,armourClassForHp(c.maxHp??c.hp??1));if(w.mode==='vcop')tiers.add(c.armourClass);}
}
assert.equal(tiers.size,3);assert(rockets>0);
const patterns=new Set(Object.values(CIVILIAN_PATTERNS));assert.equal(patterns.size,10);
for(const id of patterns){const samples=[];for(let a=0;a<41;a++)for(let b=0;b<23;b++)samples.push(fabricPattern(id,a/41,b/23));assert(Math.max(...samples)-Math.min(...samples)>.095,id);}
assert(LOCATIONS.skyport&&LOCATIONS.glassgarden&&LOCATIONS.archive&&LOCATIONS.estate);
console.log('12 new location builds, eight legacy backgrounds, helicopter foundation, moving chase surfaces, all armour tiers and ten fabric patterns passed.');
