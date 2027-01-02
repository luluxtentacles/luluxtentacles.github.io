// Native SGWorld roof heights sampled along visible parapets from the gallery.
export const gallery=[
 {title:'Lucky Plaza',look:[0,31.7,-10],spots:[[-11,30.6,-10],[0,30.6,-10],[11,30.6,-10]]},
 {title:'Tong Building',look:[98,78,-8],spots:[[90,77,-8.3],[95,77,-8.3],[100,77,-8],[105,77,-8]]},
 {title:'Tang Plaza',look:[-108,25.8,-12],spots:[[-130,24.75,-11.5],[-115,24.75,-11.5],[-90,24.75,-12],[-80,24.75,-12]]}
];
// Longitudinal distance follows the lane. Lucky Plaza's frontage runs along X.
const motorStage=(title,stops,cross=false)=>{
 const lanes=stops.map(([side,stop],i)=>({side,stop,delay:i*1.35,cross}));
 return {title,lanes,look:cross?[0,1,13]:null,spots:lanes.flatMap(l=>[-1,1].map(s=>roadPoint(l,s*.58,-2.8)))};
};
function roadPoint(l,offset,forward){
 return l.cross?[l.stop+forward,0,l.side+offset]:[l.side+offset,0,l.stop+forward];
}
const road=[motorStage('Orchard Road · 1 / 2',[[-3.6,-33],[3.6,-15],[0,-26]]),
 motorStage('Orchard Road · 2 / 2',[[3.6,-42],[-3.6,-50],[0,-56]])];
gallery.unshift(motorStage('Lucky Plaza · Roadside',[ [11,9],[15,0],[11,-10] ],true));
function drive(S,r,stage,duration){
 let done=true;
 for(const [i,{car,box,lane}] of r.convoy.entries()){
  const elapsed=r.t-lane.delay-(lane.cross?1.7:0);
  if(elapsed<0){done=false;continue}
  if(!car.visible){car.visible=true;S.losBoxes.push(box);(S.impactCovers??=[]).push(car)}
  const t=Math.min(1,elapsed/duration),axis=lane.cross?'x':'z',old=box[axis];
  car.position[axis]=box[axis]=lane.stop-(lane.stop+(lane.cross?64:102))*(1-t)**2;
  for(const wheel of car.userData.wheels)wheel.spin.rotation.x-=(box[axis]-old)/wheel.radius;
  if(t<1)done=false;
  for(const c of r.crew.filter(c=>(c.slot>>1)===i)){
   if(c.down||c.escaped||c.deployed)continue;
   const side=c.slot%2?1:-1,exit=elapsed-duration-(c.slot%2)*.27;
   c.pendingRoof=c.hidden=false;c.roofEntering=true;c.rig.root.visible=true;
   if(exit<0){
    const [x,y,z]=roadPoint(lane,.39*side,box[axis]-lane.stop+.42);
    Object.assign(c,{passenger:true,pose:'sit',seatYaw:lane.cross?Math.PI/2:0,x,y,z});
    done=false;continue;
   }
   if(c.passenger){c.passenger=false;c.pose=null;c.motionPos=null;c.aimT=c.aimAgain=3;}
   // Outer passengers can leave the lane for a real kerbside emplacement.
   const post=lane.cross?null:[[[ -6,0,-39],[5,0,-20]],[[7,0,-47],[-7,0,-55]]][r.index][i];
   const alt=post&&Math.sign(lane.side)===side&&!S.chars.some(o=>o!==c&&!o.down&&!o.escaped&&Math.hypot(o.x-post[0],o.z-post[2])<1.25);
   const dest=lane.cross?[lane.stop+side*1.65,0,lane.side-1.42]:alt?post:stage.spots[c.slot];
   const [x,y,z]=dest;
   const u=Math.min(1,exit/(lane.cross&&side>0?2.65:alt?Math.hypot(x-lane.side,z-lane.stop)/5+.4:1.32));
   const out=smooth(u/.23);
   let [dx,,dz]=roadPoint(lane,side*(.39+1.07*out),.42-3.22*smooth((u-.23)/.51));
   if(lane.cross){
    dx=lane.stop+.42-3.22*smooth((u-.23)/.32);
    dz=lane.side+side*(.39+1.07*out);
    if(side>0)dz-=2.88*smooth((u-.55)/.19);
    if(side<0)dx=lane.stop+.42-2.07*smooth((u-.23)/.51);
   }
   const blend=smooth((u-(alt?.23:.74))/(alt?.77:.26));
   c.x=dx+(x-dx)*blend;c.z=dz+(z-dz)*blend;c.y=y;
   if(u<1){done=false;continue}
   const [px,,pz]=roadPoint(lane,side*1.74,-2.8);
   Object.assign(c,{carPost:true,hasCover:true,popCycle:true,coverX:x,coverY:y,coverZ:z,
    peekSide:side,peekX:lane.cross?lane.stop+side*3.36:alt?x-side*1.5:px,peekZ:lane.cross?lane.side-.2:alt?z:pz,coverState:'cover',coverK:1,
    popUp:false,hidden:true,popT:.58+c.slot*.19,coverStyle:alt?'barrier':'car',reactT:0,
    roofEntering:false,deployed:true,aimWait:.65+c.slot*.24,faceY:Math.atan2(S.baseCam.x-x,S.baseCam.z-z)});
  }
 }
 return done;
}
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
// SGWorld roof heights relative to the 152 m Meridian origin.
export const ionRoofs=[
 // West fascia sampled from the streamed shell at z=90..108.
 {title:'Southeast tower',look:[198,-53.6,99],edge:[-1,-.245],
  temporary:true,spots:[93,104].map(z=>[200.37-.245*(z-90),-54.96,z])},
 {title:'Orchard plaza',streetPost:true,temporary:true,edge:[-1,0],
  look:[116,-150.4,88],spots:[[112,-151.9,84],[120,-151.9,92]]},
 {title:'North terrace',temporary:true,edge:[-1,0],
  look:[148,-69.6,28],spots:[[144,-71,36],[152,-71,20]]}
];
// Anchor the wall on the surveyed spot, with the crouched rig just inland.
// Shift sideways for a clear shot even from below a tall roofline.
export function roofPost(c,cam){
 if(c.rim){
  const {nx,nz,width}=c.rim,x=c.x-nx*.5,z=c.z-nz*.5;
  return {x,z,width,height:1.12,tall:false,side:1,peekX:x,peekZ:z,yaw:Math.atan2(nx,nz)};
 }
 if(c.opening){
  const {nx,nz,w}=c.opening;
  const x=c.x-.42*nz,z=c.z+.42*nx;
  return {x,z,tall:false,side:1,width:w,height:1.02,peekX:x,peekZ:z,yaw:Math.atan2(nz,-nx)};
 }
 // The mesh stays in the building frame. Only the actor uses the eye ray.
 const [ax,az]=c.edge||[0,1],len=Math.hypot(ax,az),nx=ax/len,nz=az/len;
 const dx=cam.x-c.x,dz=cam.z-c.z,d=Math.hypot(dx,dz)||1;
 const yaw=Math.atan2(nx,nz),tall=c.streetPost||(c.slot+c.relief)%2===1;
 const width=tall?1.08:1.98,height=c.streetPost?2.55:tall?2.1:1.41;
 const incidence=Math.abs(dx*nx+dz*nz)/d;
 const back=.53/Math.max(.52,incidence);
 const x=c.x-dx/d*back,z=c.z-dz/d*back;
 // Allow room for the panel thickness and shoulders at an oblique angle.
 const tangent=(dx*nz-dz*nx)/d;
 const side=tangent<0?-1:1;
 const shift=tall?side*(width/2+.33+.19*Math.abs(tangent)/Math.max(.35,incidence)):0;
 return {x,z,tall,side,width,height,yaw,peekX:x+nz*shift,peekZ:z-nx*shift};
}
export function reliefPlan(wave){
 if(wave.mode!=='sniper'||wave.airborne||wave.mechanicalEncounter||wave.sgFlight)return null;
 const guards=wave.sweepCast||wave.chars.filter(c=>c.isTarget&&['sniper','enemy'].includes(c.role)&&!c.captor&&!c.rocketTrooper);
 if(!guards.length)return null;
 let stages=wave.hotelStages|| (wave.ionSweep?(wave.sweep||ionRoofs):wave.watch==='street'?road:wave.watch==='gallery'?gallery:null);
 if(!stages&&['avenue','rooftop','bridge','docks','skyline'].includes(wave.location)){
  const spots=guards.filter(c=>!c.walk&&c.z<wave.vantage.cam.z-6).slice(0,2).map(c=>[c.x,c.y||0,c.z]);
  if(spots.length)stages=[{title:'Air support',spots}];
 }
 if(!stages)return null;
 const actors=[];
 for(const [j,stage] of stages.entries())stage.spots.forEach(([x,y,z],i)=>{
  const base=guards[(i+j)%guards.length],tag=10000+actors.length;
  if(!stage.lanes&&(wave.ionSweep||wave.hotelStages||stages===gallery)){
   actors.push({...base,id:'roof-'+tag,surveyedRoof:true,temporary:stage.temporary,streetPost:stage.streetPost,edge:stage.edge,opening:stage.openings?.[i],rim:stage.rims?.[i],tag,x,y,z,homeX:x,homeZ:z,peekX:x,peekZ:z,walk:null,pose:'stand',
    name:'Rooftop sniper',role:'sniper',sniper:true,weapon:'sniper_marksman',bossBattle:false,
    hp:1,armor:0,relief:j,slot:i,faceY:Math.atan2((wave.vantage?.cam.x??0)-x,(wave.vantage?.cam.z??44)-z)});
   return;
  }
  actors.push({...base,tag,id:'reserve-'+tag,role:stage.lanes?'enemy':'sniper',name:'Reinforcement',isTarget:true,
   x,y,z,homeX:x,homeZ:z,walk:null,off:0,lateral:0,hp:1,armor:0,armourClass:null,
   relief:j,slot:i,spotGroup:'reinforcement',faceY:0});
 });
 if(wave.sweep)promote(actors.at(-1));
 else if(wave.ionSweep)for(const [j,s] of stages.entries())promote(actors.filter(c=>c.relief===j).at(-1));
 if(stages===gallery||stages===road)promote(actors.at(-1));
 // Keep assignments identical between rig warm-up and mission activation.
 if(wave.riverEvent){
  const {guest,people,origin,holder,low}=wave.riverEvent;
  const guard=actors[6+holder];
  people.forEach(({bay,person},i)=>{
   const x=bay.z-origin[2],y=bay.y-origin[1],z=origin[0]-bay.x;
   actors.push({...actors[0],id:'office-'+i,tag:11020+i,opening:bay,x,y,z,homeX:x,homeZ:z,
    officeGuest:true,isTarget:i===0,role:i?'civilian':'contract',cast:person.cast,height:person.height,
    name:i?'Office worker':'Office contact',phase:i*1.37,weapon:null,sniper:false,armourClass:null});
  });
  Object.assign(guard,{captor:true,holdingHostage:true,shieldId:'suite-guest'});
  actors.push({...guard,id:guard.shieldId,tag:11000,name:'Office hostage',cast:guest.cast,height:guest.height,
   holderId:guard.id,holdingHostage:false,shieldId:null,captor:false,role:'hostage',suiteGuest:true,
   isTarget:false,weapon:null,sniper:false,armourClass:null,hostageCrouch:low?.52:.29});
 }
 return {actors,stages,index:-1,t:0,street:stages===road,roofs:!!wave.ionSweep||wave.hotelStages||stages===gallery};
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
  for(const c of r.crew||[])if(c.officeGuest&&!c.isTarget){c.escaped=true;c.rig.root.visible=false;}
  r.index++;r.running=true;r.t=0;
  r.look={...S.baseLook};
  r.crew=S.chars.filter(c=>c.relief===r.index);
  const stage=r.stages[r.index];
  S.reliefTitle=stage.title;
  if(S.wave?.riverEvent&&r.index===2){S.wave.hostageCount=1;S.hostageT=45;}
  S.roundCallout={text:S.wave?.hotelStages?'SUITES':stage.lanes?'BACKUP':stage.streetPost?'STREET':'ROOFTOP',kicker:r.street?'INCOMING':S.wave?.sweep&&r.index===0?'FIRST CONTACT':'SECTOR CLEAR',sub:stage.title+(r.index===r.stages.length-1&&(r.roofs||r.street)?' · SNIPER COMMANDER':''),t:0,life:1.65};
  if(S.wave?.riverEvent&&r.index!==1)Object.assign(S.roundCallout,r.index===0?
   {text:'CONTRACT',sub:'Match the office contact to the description'}:
   {text:'HOSTAGE',sub:'Spare the hostage · captor headshot only'});
  S.timeLeft=Math.min(S.timeMax*2,S.timeLeft+18);
  if(stage.lanes){
   r.alert=0;
   r.convoy=stage.lanes.map((lane,i)=>{
    const car=fleetVehicle({},i?0x303835:0x384859,0);
    car.rotation.y=lane.cross?-Math.PI/2:Math.PI;car.visible=false;
    const x=lane.cross?-64:lane.side,z=lane.cross?lane.side:-102;
    car.position.set(x,.04,z);S.crowdGroup.add(car);
    const box={fleet:true,x,y:0,z,hw:lane.cross?2.3:1.05,h:1.65,hd:lane.cross?1.05:2.3};
    return {car,box,lane};
   });
  }
 }
 const stage=r.stages[r.index],duration=stage.lanes?4.6:r.index===3?4.5:r.index===2?2.75:2.1;
 r.t+=dt;
 if(stage.look){
  const k=smooth((r.t-.25)/((stage.lanes?1.7:duration)-.25));
  slide(S.baseLook,r.look,stage.look,k);
  // Follow a constant angular sweep on the long turn between towers.
  const cam=S.baseCam,from=Math.atan2(r.look.x-cam.x,cam.z-r.look.z);
  const to=Math.atan2(stage.look[0]-cam.x,cam.z-stage.look[2]);
  S.baseLook.x=cam.x+(cam.z-S.baseLook.z)*Math.tan(from+(to-from)*k);
 }
 if(stage.lanes){
  if(drive(S,r,stage,duration)){r.running=false;S.sniperAwake=!!S.waveShot;}
  return;
 }
 if(r.t<duration)return;
 let complete=true;
 for(const c of r.crew){
  if(c.down||c.escaped||c.deployed)continue;
  const elapsed=r.t-duration-(r.roofs?0:c.slot*.38);
  if(elapsed<0){complete=false;continue}
  const [x,y,z]=stage.spots[c.slot];
  if(c.pendingRoof){
   c.pendingRoof=c.hidden=false;c.roofEntering=true;c.rig.root.visible=true;
   c.faceY=c.rigYaw=Math.atan2(S.baseCam.x-x,S.baseCam.z-z);
   c.aimSlot=false;c.aimWait=1;c.aimT=c.aimAgain=lead;
   if(r.roofs){
    const post=S.wave?.hotelStages?{x,z}:c.roofPost||roofPost(c,S.baseCam);
    if(S.wave?.hotelStages||c.captor||c.suiteGuest||c.officeGuest||S.wave?.riverEvent&&c.rim){
     const gap=c.captor?.32:0;
     const px=post.x-gap*(c.opening?.nz||0),pz=post.z+gap*(c.opening?.nx||0);
     Object.assign(c,{x:px,y:c.officeGuest?c.y:y,z:pz,coverX:px,coverY:c.officeGuest?c.y:y,coverZ:pz,homeX:px,homeZ:pz,
      peekX:px,peekZ:pz,roofPost:post,roofEntering:false,deployed:true,hidden:false,
      popCycle:false,popUp:true,hasCover:false,coverState:'exposed',coverK:0,aimWait:1.8});
     continue;
    }
    Object.assign(c,{x:post.x,y,z:post.z,coverX:post.x,coverY:y,coverZ:post.z,
     peekX:post.peekX,peekZ:post.peekZ,roofPost:post,coverStyle:'barrier',coverTop:post.height,hasCover:true,
     popCycle:true,coverState:'cover',coverK:1,popUp:false,hidden:true,reactT:0,
     popT:.35+c.slot*.37,roofEntering:false,deployed:true,aimWait:.9+c.slot*.24});
    if(S.wave?.sweep&&!S.waveShot)Object.assign(c,{popUp:true,hidden:false,coverK:0,coverState:"exposed",popT:3});
    continue;
   }
   if(!r.street){
    c.entryY=y+9;c.runDur=2.3;
    c.rappel={x:x+.24*Math.sin(c.faceY),z:z+.24*Math.cos(c.faceY),yaw:c.faceY,floor:y,start:c.entryY,duration:c.runDur,elapsed:0,progress:0,landing:0};
    spawnHeli(c);
   }
  }
  const u=Math.min(1,elapsed/2.3);
  c.y=y+9*(1-smooth(u));c.rappel.elapsed=elapsed;c.rappel.progress=u;c.rappel.landing=smooth((u-.79)/.21);
  if(u<1){complete=false;continue}
  c.rappel=null;c.roofEntering=false;c.deployed=true;c.aimWait=.65+c.slot*.24;
  c.rig.root.rotation.z=0;
 }
 if(complete){r.running=false;S.sniperAwake=!!S.waveShot;}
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
