// Native SGWorld roof heights sampled along visible parapets from the gallery.
const gallery=[
 {title:'Lucky Plaza',look:[0,31.7,-10],spots:[[-11,30.6,-10],[0,30.6,-10],[11,30.6,-10]]},
 {title:'Tong Building',look:[98,78,-8],spots:[[90,77,-8.3],[95,77,-8.3],[100,77,-8],[105,77,-8]]},
 {title:'Tang Plaza',look:[-108,25.8,-12],spots:[[-130,24.75,-11.5],[-115,24.75,-11.5],[-90,24.75,-12],[-80,24.75,-12]]}
];
const road=[[-24,-32],[-43,-52]].map((stops,index)=>{
 const lanes=stops.map((z,i)=>({x:i?2.15:-2.15,z,delay:i*1.45}));
 return {title:'Orchard Road · '+(index+1)+' / 2',lanes,
  spots:lanes.flatMap(({x,z})=>[[x-.59,0,z-2.72],[x+.59,0,z-2.72]])};
});
function promote(c){
 Object.assign(c,{role:'boss',sniperChief:true,name:'Sniper commander',weapon:'sniper_heavy',armor:2});
}
// Use an authored guard slot and the original costume, including on levels
// without reinforcement routes. Leave hostage holders and contracts intact.
export function ensureSniperBoss(w){
 if(w.mode!=='sniper'||w.mechanicalEncounter||w.watch==='street'||w.watch==='gallery')return;
 const boss=w.chars.find(c=>c.isTarget&&c.role==='boss'&&!c.rpgBoss&&!c.rocketTrooper&&!c.mechanicalBoss);
 if(boss){boss.sniperChief=true;boss.weapon='sniper_heavy';return;}
 const available=w.chars.filter(c=>c.isTarget&&!c.captor&&!c.rocketTrooper&&['sniper','enemy','subboss'].includes(c.role));
 const c=available.find(c=>c.role==='sniper')||available.at(-1);
 if(c)promote(c);
}
export function reliefPlan(wave){
 if(wave.mode!=='sniper'||wave.airborne||wave.mechanicalEncounter||wave.sgFlight)return null;
 const guards=wave.chars.filter(c=>c.isTarget&&['sniper','enemy'].includes(c.role)&&!c.captor&&!c.rocketTrooper);
 if(!guards.length)return null;
 let stages=wave.watch==='street'?road:wave.watch==='gallery'?gallery:null;
 if(!stages&&['avenue','rooftop','bridge','docks','skyline'].includes(wave.location)){
  const spots=guards.filter(c=>!c.walk&&c.z<wave.vantage.cam.z-6).slice(0,2).map(c=>[c.x,c.y||0,c.z]);
  if(spots.length)stages=[{title:'Air support',spots}];
 }
 if(!stages)return null;
 const actors=[];
 for(const [j,stage] of stages.entries())stage.spots.forEach(([x,y,z],i)=>{
  const base=guards[(i+j)%guards.length],tag=10000+actors.length;
  actors.push({...base,tag,id:'reserve-'+tag,role:stages===road?'enemy':'sniper',name:'Reinforcement',isTarget:true,
   x,y,z,homeX:x,homeZ:z,walk:null,off:0,lateral:0,hp:1,armor:0,armourClass:null,
   relief:j,slot:i,spotGroup:'reinforcement',faceY:0});
 });
 if(stages===gallery||stages===road)promote(actors.at(-1));
 return {actors,stages,index:-1,t:0,street:stages===road,roofs:stages===gallery};
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function slide(out,from,to,k){
 for(const [i,axis] of ['x','y','z'].entries())out[axis]=from[axis]+(to[i]-from[axis])*k;
}
export function updateRelief(S,dt,spawnHeli,lead,fleetVehicle){
 const r=S.relief;
 if(!r||S.phase!=='playing'||S.rail)return;
 if(!r.running){
  if(r.index+1>=r.stages.length)return;
  if(r.street){
   if(!S.waveShot||r.index>=0&&r.crew.some(c=>!c.down&&!c.escaped))return;
   r.alert=(r.alert||0)+dt;
   if(r.alert+1e-8<3)return;
  }else if(S.chars.some(c=>c.isTarget&&!c.down&&!c.escaped&&!c.pendingRoof))return;
  r.index++;r.running=true;r.t=0;
  r.look={...S.baseLook};
  r.crew=S.chars.filter(c=>c.relief===r.index);
  const stage=r.stages[r.index];
  S.reliefTitle=stage.title;
  S.roundCallout={text:r.street?'BACKUP':'ROOFTOP',kicker:r.street?'INCOMING':'SECTOR CLEAR',sub:stage.title+(r.index===r.stages.length-1&&(r.roofs||r.street)?' · SNIPER COMMANDER':''),t:0,life:1.65};
  S.timeLeft=Math.min(S.timeMax*2,S.timeLeft+18);
  if(r.street){
   r.alert=0;
   r.convoy=stage.lanes.map(({x,z,delay},i)=>{
    const car=fleetVehicle({},i?0x303835:0x384859,0);
    car.rotation.y=Math.PI;car.position.set(x,.04,-102);car.visible=false;
    S.crowdGroup.add(car);
    const box={x,y:0,z:-102,hw:1.05,h:1.65,hd:2.3};
    return {car,box,z,delay};
   });
  }
 }
 const stage=r.stages[r.index],duration=r.street?4.6:r.index===2?4.5:r.index===1?2.75:2.1;
 r.t+=dt;
 if(stage.look){
  const k=smooth((r.t-.25)/(duration-.25));
  slide(S.baseLook,r.look,stage.look,k);
  // Follow a constant angular sweep on the long turn between towers.
  const cam=S.baseCam,from=Math.atan2(r.look.x-cam.x,cam.z-r.look.z);
  const to=Math.atan2(stage.look[0]-cam.x,cam.z-stage.look[2]);
  S.baseLook.x=cam.x+(cam.z-S.baseLook.z)*Math.tan(from+(to-from)*k);
 }
 if(r.street){
  for(const {car,box,z,delay} of r.convoy){
   if(r.t<delay)continue;
   if(!car.visible){car.visible=true;S.losBoxes.push(box);(S.impactCovers??=[]).push(car)}
   const t=Math.min(1,(r.t-delay)/duration),prev=box.z;
   car.position.z=box.z=z-(102+z)*(1-t)**2;
   for(const wheel of car.userData.wheels)wheel.spin.rotation.x-=(box.z-prev)/wheel.radius;
  }
 }
 if(r.t<duration)return;
 let complete=true;
 for(const c of r.crew){
  if(c.down||c.escaped||c.deployed)continue;
  const lane=r.street?stage.lanes[c.slot>>1]:null;
  const elapsed=r.t-duration-(lane?lane.delay+(c.slot%2)*.24:r.roofs?0:c.slot*.38);
  if(elapsed<0){complete=false;continue}
  const [x,y,z]=stage.spots[c.slot];
  if(c.pendingRoof){
   c.pendingRoof=c.hidden=false;c.roofEntering=true;c.rig.root.visible=true;
   c.faceY=c.rigYaw=Math.atan2(S.baseCam.x-x,S.baseCam.z-z);
   c.aimSlot=false;c.aimWait=1;c.aimT=c.aimAgain=lead;
   if(r.roofs){
    c.y=y;c.roofEntering=false;c.deployed=true;c.aimWait=.9+c.slot*.24;
    continue;
   }
   if(!r.street){
    c.entryY=y+9;c.runDur=2.3;
    c.rappel={x:x+.24*Math.sin(c.faceY),z:z+.24*Math.cos(c.faceY),yaw:c.faceY,floor:y,start:c.entryY,duration:c.runDur,elapsed:0,progress:0,landing:0};
    spawnHeli(c);
   }
  }
  const u=Math.min(1,elapsed/(r.street?.98:2.3));
  if(r.street){
   const side=Math.sign(x-lane.x);
   // Move along the door, round the rear bumper, then tuck behind the SUV.
   c.x=lane.x+side*(1.42-.83*smooth((u-.72)/.28));
   c.z=lane.z+.32-3.04*smooth(u/.72);
   if(u>=1)Object.assign(c,{carPost:true,hasCover:true,popCycle:true,coverX:x,coverY:y,coverZ:z,
    peekSide:side,peekX:lane.x+side*1.72,peekZ:z,coverState:'cover',coverK:1,
    popUp:false,hidden:true,popT:.58+c.slot*.19,coverStyle:'car',reactT:0});
  }else{
   c.y=y+9*(1-smooth(u));c.rappel.elapsed=elapsed;c.rappel.progress=u;c.rappel.landing=smooth((u-.79)/.21);
  }
  if(u<1){complete=false;continue}
  c.rappel=null;c.roofEntering=false;c.deployed=true;c.aimWait=.65+c.slot*.24;
  c.rig.root.rotation.z=0;
 }
 if(complete){r.running=false;S.sniperAwake=true;}
}
// Keep the pair between the two pavement streams. Both share one clock,
// so pausing and resuming cannot desynchronise the conversation.
let last=-1;
export function nextMeeting(){
 const n=(last+1+Math.floor(Math.random()*(last<0?6:5)))%6;
 last=n;
 return {x:n%2?10.62:-10.62,z:[-8,-18,-29,-9,-19,-30][n],task:['talk','phone','look'][n%3]};
}
export function meetBroker(chars,plan={x:-10.62,z:-8,task:'talk'}){
 const broker=chars.find(c=>c.role==='contract');
 const guest=chars.find(c=>c.role==='civilian'&&c.x*plan.x>0)||chars.find(c=>c.role==='civilian');
 if(!broker)return;
 if(!guest||plan.task!=='talk'){
  Object.assign(broker,{meeting:-1,plan,ped:null,walk:null,pose:'stand',off:0,lateral:0});
  stepMeeting(broker,0);broker.rigYaw=broker.faceY;broker.homeX=broker.x;broker.homeZ=broker.z;return;
 }
 for(const [c,side] of [[broker,-1],[guest,1]]){
  Object.assign(c,{meeting:side,plan,ped:null,walk:null,pose:'stand',off:0,lateral:0,stairPatrol:null});
  stepMeeting(c,0);c.rigYaw=c.faceY;c.homeX=c.x;c.homeZ=c.z;
 }
}
export function stepMeeting(c,time){
 const s=c.meeting;
 const approach=Math.min(1,time/4),leave=Math.max(0,time-10);
 c.y=.15;
 const {x,z,task}=c.plan;
 if(task!=='talk'){
  const t=time%24,wait=task==='phone'?6:2;
  c.x=x;c.z=z-1.25*Math.max(0,Math.min(t-wait,12-wait,24-t));
  c.activity=t<wait?task:t<12?null:t<12+wait?'look':null;
  c.faceY=c.activity?-Math.sign(x)*1.1:t<12?Math.PI:0;
  return;
 }
 c.x=x+s*(.46+.13*smooth(leave));
 c.z=z+s*(.55+5*(1-approach));
 if(time<4){
  c.faceY=s<0?0:Math.PI;c.activity=null;
 }else if(time<10){
  c.faceY=Math.atan2(-s*.92,-s*1.1);
  c.activity=(time<7)===(s<0)?'talk':'pause';
 }else{
  // Leave in company, turning back within the visible pavement.
  const span=53+z,d=leave*1.28%(2*span);
  c.z-=d<span?d:2*span-d;c.faceY=d<span?Math.PI:0;c.activity=null;
 }
 if(c.ped)c.ped.pos=c.z-c.ped.a.z;
}
