import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./three-loader.mjs',import.meta.url);
const {routeChoices,reorderForEntry,entryMode}=await import('../src/difficulty.js');
const {AVENUE_STAIR,avenueStairPath,bridgeEscape,onAvenueBridge,sniperNavPath}=await import('../src/sniper-nav.js');
const mode=m=>({mode:m});
const {metroLine,nearestTrainSideExit}=await import('../src/metro-line.js');
const {transferKind}=await import('../src/mission-transit.js');
for(const seed of [1,2,17]){
 const layout=metroLine(seed);
 for(const [i,stop] of layout.scenes.entries()){
  const exit=nearestTrainSideExit(layout,stop.cam);
  assert.ok(exit,'every carriage has a platform-side exit');
  assert.equal(exit.room.scene,i,'exit belongs to camera carriage');
  assert.equal(exit.portal.side,i%2?1:-1,'uses authored side door');
  assert.equal(exit.portal.end.x,exit.portal.side*4.55,'camera clears train shell');
  assert.equal(exit.portal.depth,2.1,'navigation reaches outside shell');
 }
 const street={mode:'vcop',arcadeLayout:{rooms:[{enclosed:false}]}};
 assert.equal(transferKind({mode:'vcop',arcadeLayout:layout},street),'exit-side-street');
}
console.log('Night Line carriage-side exit selection and station-to-street routing passed.');
const {roadsideCarExitPlan}=await import('../src/rail-motion.js?v=sv171');
for(const direction of [{x:0,z:-1},{x:0,z:1}]){
 const start={x:0,y:1.31,z:0};
 const plan=roadsideCarExitPlan(start,direction);
 const screenRight=direction.z<0?1:-1;
 assert.equal(Math.sign(plan.park[0]-start.x),screenRight,'park on the open, screen-right side of the car');
 assert.ok(plan.points[2][2]*direction.z>plan.points[1][2]*direction.z,'step forward after exiting the car');
 assert.ok(plan.points.at(-1)[0]*screenRight>plan.park[0]*screenRight,'building approach stays on the same pavement side');
 assert.ok(plan.points.at(-1)[0]*screenRight>12,'entrance threshold sits outside the carriageway');
 assert.ok(Math.abs(plan.points.at(-1)[2]-plan.points.at(-2)[2])<3,'final approach does not make a sudden backwards turn');
}
console.log('Both chase directions use the screen-right car door and a forward, off-road building approach.');
const {selectAimSlots}=await import('../src/aim-budget.js?v=sv171');
const freshTarget={isTarget:true,role:'enemy',aimWait:0,down:false,escaped:false,hidden:false,openingHidden:false,car:false};
const aimContext={mode:'chase',difficulty:'normal',handoffWait:1.8,transition:false,awake:true,canSee:()=>true};
assert.equal(selectAimSlots([freshTarget],aimContext,.016).length,0,'fresh enemies cannot aim during area handoff grace');
aimContext.handoffWait=0;
assert.equal(selectAimSlots([freshTarget],aimContext,.016).length,1,'enemies resume normal aiming after handoff grace');
console.log('New-area enemy aim grace blocks instant first-frame damage.');
for(const from of ['vcop','sniper','chase'])for(let stage=0;stage<10;stage++){
 const options=routeChoices(39,stage,from);
 assert.equal(options.length,2);assert.notEqual(entryMode(options[0]),entryMode(options[1]));
 for(const route of options){
  const ordered=reorderForEntry([mode('vcop'),mode('chase'),mode('sniper'),{mode:'vcop',bossBattle:true}],route);
  assert.equal(ordered[0].mode,entryMode(route));assert.ok(ordered[3].bossBattle);
  const order=['vcop','chase','sniper'].filter(m=>m!==entryMode(route));
  assert.deepEqual(ordered.slice(1,3).map(w=>w.mode),order);
 }
}
for(const side of [-1,1]){
 const path=avenueStairPath(side),bottom=path[0],top=path.at(-1);
 assert.equal(path.length,AVENUE_STAIR.steps+2);assert.ok(onAvenueBridge(top));
 assert.ok(path.every(p=>p.x===side*AVENUE_STAIR.x));
 for(let i=1;i<path.length;i++){assert.ok(path[i].y>=path[i-1].y);assert.ok(path[i].y-path[i-1].y<.19);}
 const down=bridgeEscape('avenue',{x:0,y:top.y,z:top.z});
 assert.ok(down.length>54);assert.ok(down.at(-1).y<.2);
 const midway=bridgeEscape('avenue',path[28]);assert.ok(midway.length>10&&midway.length<54);
 const nav=sniperNavPath('avenue',bottom,top);assert.ok(nav.length>54);
 assert.equal(sniperNavPath('avenue',{x:10,y:8.8,z:-44},bottom),null);
}
console.log('Two-route rotation and shared real stair navigation tests passed.');
const {arcadeThreatVisual}=await import('../src/aim-budget.js?v=sv105');
for(const span of [.8,2,4,6]){
 const lead=1;
 assert.equal(arcadeThreatVisual(span,span).urgent,span<=lead);
 assert.equal(arcadeThreatVisual(lead,span).urgent,true);
 assert.equal(arcadeThreatVisual(lead+.001,span).urgent,false);
 assert.equal(arcadeThreatVisual(.2,span).urgent,true);
 assert.equal(arcadeThreatVisual(0,span).intensity,1);
}
console.log('Arcade gun-muzzle warning timing passed.');
