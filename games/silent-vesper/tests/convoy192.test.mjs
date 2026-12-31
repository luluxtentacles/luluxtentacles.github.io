import test from 'node:test';
import assert from 'node:assert/strict';
import {driveTraffic,separation} from '../src/road-traffic.js';
import {stageCommander} from '../src/ion-command.js';

for(const air of [false,true])test('traffic stays separated and recycles outside view '+(air?'in flight':'on road'),()=>{
 const cars=[];
 const S={wave:{mode:'chase',forwardChase:true,airConvoy:air,airborne:air},chars:[],baseCam:{z:air?29:24},crowdGroup:{add:c=>cars.push(c)}};
 const make=()=>({userData:{bounds:{hw:1,hd:2.3},wheels:[]},rotation:{},position:{set(x,y,z){Object.assign(this,{x,y,z})}}});
 const visible=p=>p.z>-65&&p.z<30&&Math.abs(p.x)<12;
 for(let frame=0;frame<2700;frame++){
  S.chaseElapsed=frame/30;
  const before=cars.map(c=>({...c.position}));
  driveTraffic(S,1/30,make,(z,t,x)=>({x,z,yaw:0}),frame?visible:()=>false);
  assert.equal(cars.length,7);
  const poses=[];
  for(const [i,c] of cars.entries()){
   if(!c.visible)continue;
   const p={...c.position,yaw:c.rotation.y,w:1,d:2.3};
   assert.ok(Number.isFinite(p.x+p.z));
   if(before[i]&&Math.abs(p.z-before[i].z)>25)assert.ok(!visible(p)&&!visible(before[i]));
   for(const other of poses)assert.equal(separation(p,other),null);
   poses.push(p);
  }
 }
});
test('all ION tactics use fitted weapon IDs',()=>{
 for(const [i,id] of ['sniper_heavy','rifle_carbine','pistol_service'].entries()){
  const w={arcadeLayout:{scenes:[{}],ascent:true,enemySpots:[],floors:[0]},chars:[{isTarget:true,arcadeScene:0}]};
  stageCommander(w,()=>i/3);
  assert.equal(w.chars[0].weapon,id);
 }
});

test('rear pursuit maintains headway through recycling and driver evades traffic',()=>{
 const S={wave:{mode:'chase',forwardChase:false},chars:[],driverLane:0,baseCam:{z:24},crowdGroup:{add(){}}};
 const make=()=>({userData:{bounds:{hw:1,hd:2.3},wheels:[]},rotation:{},position:{set(x,y,z){Object.assign(this,{x,y,z})}}});
 let max=0;
 for(let i=0;i<1800;i++){
  S.chaseElapsed=i/30;
  driveTraffic(S,1/30,make,(z,t,x)=>({x:x*.76,z,yaw:0}),p=>p.z<20);
  const positions=S.traffic.map(c=>c.z).sort((a,b)=>a-b);
  for(let j=1;j<positions.length;j++)assert.ok(positions[j]-positions[j-1]>23.99);
  max=Math.max(max,Math.abs(S.driverLane));
 }
 assert.ok(max>3);
});
