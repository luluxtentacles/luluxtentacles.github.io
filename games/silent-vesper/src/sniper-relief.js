
// Coordinates are in the active SGWorld frontage frame. The two parapets
// belong to Lucky Plaza 172518492 and Tong Building 46515798 (block 4_4).
const gallery=[
 {title:'Lucky Plaza',cam:[0,35,47],look:[0,31.7,-11],spots:[[-11,30.6,-11],[0,30.6,-11],[11,30.6,-11]]},
 {title:'Tong Building',cam:[20,45,46],look:[100,78,-8.6],spots:[[91,77,-8.6],[100,77,-8.6],[109,77,-8.6]]}
];
const road=[{title:'Orchard Road',cam:[1,10,46],look:[0,1,-28],spots:[[-3,0,-28],[3,0,-28]]}];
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
  actors.push({...base,tag,id:'reserve-'+tag,role:'sniper',name:'Reinforcement',isTarget:true,
   x,y,z,homeX:x,homeZ:z,walk:null,off:0,lateral:0,hp:1,armor:0,armourClass:null,
   relief:j,slot:i,spotGroup:'reinforcement',faceY:0});
 });
 return {actors,stages,index:-1,t:0,street:wave.watch==='street'};
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
function slide(out,from,to,k){
 for(const [i,axis] of ['x','y','z'].entries())out[axis]=from[axis]+(to[i]-from[axis])*k;
}
export function updateRelief(S,dt,spawnHeli,lead,fleetVehicle){
 const r=S.relief;
 if(!r||S.phase!=='playing'||S.rail)return;
 if(!r.running){
  if(r.index+1>=r.stages.length||S.chars.some(c=>c.isTarget&&!c.down&&!c.escaped&&!c.pendingRoof))return;
  r.index++;r.running=true;r.t=0;
  r.cam={...S.baseCam};r.look={...S.baseLook};
  r.crew=S.chars.filter(c=>c.relief===r.index);
  const stage=r.stages[r.index];
  S.reliefTitle=stage.title;
  S.roundCallout={text:r.street?'BACKUP':'RELOCATE',kicker:'SECTOR CLEAR',sub:stage.title,t:0,life:1.65};
  S.timeLeft=Math.min(S.timeMax*2,S.timeLeft+18);
  if(r.street){
   r.car=fleetVehicle({},0x384859,0);r.car.position.set(0,.04,-102);
   S.crowdGroup.add(r.car);
   r.box={x:0,y:0,z:-102,hw:1.05,h:1.65,hd:2.3};S.losBoxes.push(r.box);
  }
 }
 const stage=r.stages[r.index],duration=r.street?3.6:r.index===1?2.75:2.1;
 r.t+=dt;
 const k=smooth((r.t-.35)/(duration-.35));
 if(stage.cam){
  slide(S.baseCam,r.cam,stage.cam,k);slide(S.baseLook,r.look,stage.look,k);
  S.baseCam.y+=Math.sin(k*Math.PI)*1.6;
 }
 if(r.street){
  const t=Math.min(1,r.t/duration);
  r.car.position.z=r.box.z=-28-74*(1-t)**2;
  r.car.position.x=r.box.x=-1.65*(1-smooth((r.car.position.z+45)/16));
 }
 if(r.t<duration)return;
 let complete=true;
 for(const c of r.crew){
  if(c.down||c.escaped||c.deployed)continue;
  const elapsed=r.t-duration-c.slot*.38;
  if(elapsed<0){complete=false;continue}
  const [x,y,z]=stage.spots[c.slot];
  if(c.pendingRoof){
   c.pendingRoof=c.hidden=false;c.roofEntering=true;c.rig.root.visible=true;
   c.faceY=c.rigYaw=Math.atan2(S.baseCam.x-x,S.baseCam.z-z);
   c.aimSlot=false;c.aimWait=1;c.aimT=c.aimAgain=lead;
   if(!r.street){
    c.entryY=y+9;c.runDur=2.3;
    c.rappel={x:x+.24*Math.sin(c.faceY),z:z+.24*Math.cos(c.faceY),yaw:c.faceY,floor:y,start:c.entryY,duration:c.runDur,elapsed:0,progress:0,landing:0};
    spawnHeli(c);
   }
  }
  const u=Math.min(1,elapsed/(r.street?.98:2.3));
  if(r.street){
   c.x=Math.sign(x)*(1.08+1.92*smooth(u));c.z=z+1.1*Math.sin(Math.PI*u);
  }else{
   c.y=y+9*(1-smooth(u));c.rappel.elapsed=elapsed;c.rappel.progress=u;c.rappel.landing=smooth((u-.79)/.21);
  }
  if(u<1){complete=false;continue}
  c.rappel=null;c.roofEntering=false;c.deployed=true;c.aimWait=.65+c.slot*.24;
  c.rig.root.rotation.z=0;
 }
 if(complete){r.running=false;S.sniperAwake=true;}
}
