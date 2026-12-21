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
const {buildUpperPosts,postDefender,postPeek}=await import('../src/upper-posts.js');
const {boxesBlockSegment}=await import('../src/ballistics.js');
for(const style of ['rooms','street']){
 let built=0,both=0;
 for(const seed of [1,7,23,41]){
  const L=generateVcopLayout({seed,style,minCovers:12});
  const scene=new THREE.Scene();
  buildVcopStage(scene,'avenue',L);
  const posts=buildUpperPosts(scene,L);
  scene.updateMatrixWorld(true);
  posts.forEach((post,i)=>{
   built++;both+=post.lanes.length===2;
   const c={};postDefender(c,post);
   for(const p of post.lanes){
    postPeek(c);assert.equal(c.peekX,p.x);assert.equal(c.peekZ,p.z);
    assert(p.y-L.rooms[i].floorY>2);
    const a=new THREE.Vector3().copy(L.scenes[i].cam);
    const b=p.clone();b.y+=1.48;
    const ray=new THREE.Raycaster(a,b.clone().sub(a).normalize(),.1,a.distanceTo(b));
    assert.equal(ray.intersectObjects(scene.userData.impactCovers,true).length,0);
    assert(!boxesBlockSegment(post.boxes,a,b));
    b.y-=.8;assert(boxesBlockSegment(post.boxes,a,b));
   }
  });
 }
 console.log(style,built,both);
 assert(built>=6);
}
const {stageTeam}=await import('../src/upper-posts.js');
for(const size of [2,3,4]){
 const crew=Array.from({length:7},(_,i)=>({x:i%2?3:-3,y:0,z:-i-4,sniper:i===6}));
 const post={lanes:[new THREE.Vector3(3,3,-12)],style:1};
 stageTeam(crew,post,size,{x:0,z:0});
 assert.equal(crew.length,7);
 assert.equal(crew[1].tactic,'marksman');
 assert.equal(crew[size].tactic,'flanker');
 assert.equal(crew[size+1].tactic,'support');
 assert.equal(crew.filter(c=>c.y>0).length,1);
 assert(crew[0].entryBeat<crew[1].entryBeat);
}
const {makeTestContract}=await import('../src/contracts.js');
const {readFileSync}=await import('node:fs');
const {runInNewContext}=await import('node:vm');
const {firstRailObstruction}=await import('../src/rail-clearance.js');
const {planVcopRailPath}=await import('../src/vcop-nav.js');
const {signalEntry,stepSignal,coverBias}=await import('../src/upper-posts.js');
const src=readFileSync(new URL('../src/game.js',import.meta.url),'utf8');
const init=src.slice(src.indexOf('const crewByGroup ='),src.indexOf('activateRoadGroup(0);',src.indexOf('const crewByGroup =')));
assert(init.includes('stageTeam'));
for(const seed of ['TVCOP','TVCOPO','TOFFICE']){
 const wave=makeTestContract(seed,'a').waves[0],L=wave.arcadeLayout;
 const scene=new THREE.Scene();
 buildVcopStage(scene,wave.location,L);
 buildUpperPosts(scene,L);
 const aimTargets=wave.chars.filter(c=>c.isTarget&&!['contract','car'].includes(c.role));
 for(const c of aimTargets){c.roadGroup=c.arcadeScene??0;c.popCycle=!c.shotgunner&&!c.captor&&!c.walk;}
 runInNewContext(init,{stageTeam,scene,S:{chars:wave.chars},aimTargets,wave,stops:wave.vantage.roadStops,stageVcopReserve(){},coverHideDelay:(_,s)=>s});
 const upper=aimTargets.filter(c=>c.upperPost);
 console.log(seed,upper.length,'elevated');
 assert(upper.length>0);
 assert(upper.every(c=>!c.vcopReserve&&!c.shotgunner&&!c.captor));
 for(const [i,tr] of L.transitions.entries()){
  const path=planVcopRailPath(L,{...L.scenes[i].cam,y:tr.y0},{...L.scenes[i+1].cam,y:tr.y1},tr);
  const clearance=new THREE.Scene();
  for(const p of scene.userData.upperPosts)if(p)clearance.add(p.group.clone());
  assert.equal(firstRailObstruction(clearance,path.map(p=>[p.x,p.y+1.62,p.z])),null);
 }
 const c={roadGroup:0,entryKind:'service',...L.rooms[0].portal.end};
 signalEntry(scene,c,L);assert(c.signal);stepSignal(c,.6);assert(!c.signal);
}
assert(coverBias({x:0,z:-8,tactic:'flanker'},{x:4,z:-8},{x:0,z:0})<0);
