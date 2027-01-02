import test from 'node:test';
import assert from 'node:assert/strict';
import {reliefPlan,updateRelief} from '../src/sniper-relief.js';
import {driveTraffic} from '../src/road-traffic.js';

test('ION roof turns keep the Meridian eye and activate one team at a time',()=>{
 const cam={x:-16,y:67.75,z:141};
 const wave={ionSweep:true,mode:'sniper',location:'glasshouse',vantage:{cam},chars:[{isTarget:true,role:'enemy'}]};
 const relief=reliefPlan(wave);
 const S={wave,relief,baseCam:{...cam},baseLook:{x:0,y:48.5,z:-12},phase:'playing',timeLeft:30,timeMax:90,
  chars:relief.actors.map(c=>({...c,pendingRoof:true,rig:{root:{}}}))};
 assert.deepEqual(relief.stages.map(s=>s.title),['Southeast tower','Orchard plaza','North terrace']);
 for(const [j,size] of [2,2,2].entries()){
  for(let i=0;i<100;i++){
   updateRelief(S,.05,null,1);
   assert.ok(S.chars.filter(c=>c.pendingRoof).every(c=>!c.rig.root.visible));
   if(relief.running)assert.ok(relief.crew.every(c=>c.pendingRoof));
  }
  assert.deepEqual(S.baseCam,cam);
  assert.equal(relief.index,j);
  assert.ok(Math.abs(S.baseLook.x-relief.stages[j].look[0])<1e-5);
  const team=S.chars.filter(c=>!c.down&&!c.pendingRoof);
  assert.equal(team.length,size);
  assert.equal(team.filter(c=>c.roofPost.tall).length,j===1?2:1);
  assert.ok(team.every(c=>Math.hypot(c.x-cam.x,c.y-cam.y,c.z-cam.z)>200));
  for(const c of team){
   assert.ok(c.hasCover&&c.hidden&&c.coverK===1&&!c.popUp);
   const step=Math.hypot(c.peekX-c.coverX,c.peekZ-c.coverZ);
   if(c.roofPost.tall)assert.ok(c.coverTop>2&&step>c.roofPost.width/2+.25&&step<1.4);
   else assert.ok(c.coverTop<1.65&&step===0);
  }
  assert.equal(team.filter(c=>c.sniperChief).length,1);
  team.forEach(c=>c.down=true);
 }
});
test('traffic fade keeps original vehicle shader and glass opacity',()=>{
 const body={opacity:1,onBeforeCompile(){}},glass={opacity:.24,transparent:true};
 const make=()=>({traverse(fn){fn({isMesh:true,material:[body,glass]})},userData:{bounds:{hw:1,hd:2},wheels:[]},rotation:{},position:{set(){}}});
 const S={wave:{mode:'chase',forwardChase:true},chars:[],driverLane:0,baseCam:{z:24},crowdGroup:{add(){}}};
 driveTraffic(S,0,make,(z,t,x)=>({x,z,yaw:0}));
 assert.equal(S.traffic[0].paint.get(body),1);
 assert.equal(S.traffic[0].paint.get(glass),.24);
 assert.equal(body.alphaHash,true);
 assert.equal(glass.alphaHash,undefined);
});
import {roofPost,ionRoofs} from '../src/sniper-relief.js';
import {prepareEscorts} from '../src/ion-command.js';
test('ION vents follow the roof edge while cover follows the sightline',()=>{
 const stage=ionRoofs[0];
 for(const [slot,[x,y,z]] of stage.spots.entries()){
  const c={slot,x,y,z,relief:0,edge:stage.edge};
  const a=roofPost(c,{x:-16,y:67.75,z:141}),b=roofPost(c,{x:-16,y:67.75,z:60});
  assert.equal(a.yaw,b.yaw);
  assert.notEqual(a.z,b.z);
  assert.ok(Math.abs((a.x-x)*(141-z)-(a.z-z)*(-16-x))<1e-9);
 }
});
test('Two dedicated VCOP escorts per retreat, none for final, idempotent preparation',()=>{
 const w={mode:'vcop',arcadeLayout:{scenes:[{},{},{}],transitions:[0,1].map(i=>({exit:{x:i},entry:{x:i+1}}))},
 chars:[{role:'enemy',isTarget:true},...[0,1,2].map(i=>({ionBoss:true,role:'boss',final:i===2,arcadeScene:i}))]};
 prepareEscorts(w);prepareEscorts(w);
 const guards=w.chars.filter(c=>c.escortFor!=null);
 assert.deepEqual(guards.map(c=>c.escortFor),[0,0,1,1]);
 assert.equal(new Set(guards.map(c=>c.id)).size,4);
});
