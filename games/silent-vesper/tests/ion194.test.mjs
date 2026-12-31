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
 assert.deepEqual(relief.stages.map(s=>s.title),['Southeast tower']);
 for(const [j,size] of [6].entries()){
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
  assert.equal(team.filter(c=>c.roofPost.tall).length,3);
  assert.ok(team.every(c=>Math.hypot(c.x-cam.x,c.y-cam.y,c.z-cam.z)>200));
  for(const c of team){
   assert.ok(c.hasCover&&c.hidden&&c.coverK===1&&!c.popUp);
   const step=Math.hypot(c.peekX-c.coverX,c.peekZ-c.coverZ);
   if(c.roofPost.tall)assert.ok(c.coverTop>2&&step>.39&&step<.45);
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
