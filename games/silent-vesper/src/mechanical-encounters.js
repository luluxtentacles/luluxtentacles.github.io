// Original mechanical boss archetypes. All damage numbers and attributes are
// fictional game-balance parameters, not specifications of real vehicles.
export const MACHINE_TYPES={
 ifv:{name:'Bastion BMP-style carrier',hp:54,height:3.1,aim:4.4,mode:'vcop',label:'freight checkpoint'},
 heliv:{name:'Nightjar helicopter',hp:48,height:3.4,aim:4.7,mode:'vcop',label:'plaza air duel'},
 pursuit:{name:'Valkyrie gunship',hp:126,height:3.4,aim:3.5,mode:'vcop',label:'aerial pursuit'},
};
export const machineType=kind=>kind==='heliv'||kind==='pursuit'?'heli':kind;
export function airPursuitPose(t,reverse=false){
 const a=t*.095, radius=112,x=Math.sin(a)*radius,z=Math.cos(a)*radius;
 const direction=reverse?-1:1,fx=direction*Math.cos(a),fz=-direction*Math.sin(a),rx=-Math.sin(a),rz=-Math.cos(a);
 const cam={x,y:37+Math.sin(t*.62)*.4,z};
 const look={x:x+fx*23+rx*31,y:cam.y-.8,z:z+fz*23+rz*31};
 return {cam,look,fx,fz,rx,rz};
}
export function battlePhase(c){
 return c.machineSlot?0:Math.max(0,Math.min(2,3-Math.ceil(3*c.hp/c.maxHp)));
}
export function machinePose(c,t,wave){
 const stage=battlePhase(c),blend=c.phaseBlend??stage;
 const high=blend>1;
 const s=c.machineSlot||0,phase=s*1.7,kind=wave.mechanicalEncounter;
 if(wave.roadGunship){
   const x=Math.sin(t*.53)*5,z=-13+blend*5+Math.cos(t*.39)*2;
   return {x,y:6.1-blend*.85+Math.sin(t*.8),z,yaw:Math.atan2(.54-x,24-z),roll:.13*Math.sin(t*.53),stride:t};
 }
 if(kind==='pursuit'){
  const flight=airPursuitPose(t,wave.airborne?.reverse);
  // Put escorts on alternating wings. The leader drops closer on each pass.
  const lane=s?Math.ceil(s/2)*(s%2?-1:1):0;
  const ahead=22+lane*7+Math.sin(t*.38+phase)*(s?2:3+blend)-blend*2;
  const side=32-lane*4+Math.sin(t*.48+phase)*3-blend*3;
  const x=flight.cam.x+flight.fx*ahead+flight.rx*side,z=flight.cam.z+flight.fz*ahead+flight.rz*side;
  return {x,y:flight.cam.y-2.4+(s?Math.sign(lane)*2.6:0)+Math.sin(t*.72+phase)*1.1,z,yaw:Math.atan2(flight.cam.x-x,flight.cam.z-z),roll:Math.sin(t*.7+phase)*.12,stride:t*2};
 }
 const cam=wave.vantage.cam,heli=machineType(kind)==='heli';
 const x=(s? s%2? -1:1:0)*(s?8:0)+Math.sin(t*.43+phase+blend*1.1)*(heli?6.4+blend:3.1+blend*.5);
 const z=(heli?-19+blend*4:-4+blend*4)-s*3+Math.cos(t*.31+phase)*(heli?3:1.5);
 const y=heli?9-blend*1.7+Math.sin(t*.84+phase)*1.25:0;
 return {x,y,z,yaw:Math.atan2(cam.x-x,cam.z-z),roll:heli?Math.sin(t*.79+phase)*.12:0,stride:t*(high?3.5:2.3)};
}
export function machineDamage(hp,damage,weakpoint){
 return Math.max(0,hp-Math.max(.25,damage)*(weakpoint?2:1));
}
export function makeMachineWave(kind,difficulty='normal',reverse=false){
 const spec=MACHINE_TYPES[kind],mode=spec.mode,flight=kind==='pursuit'?{kind:'pursuit',reverse,center:{x:0,y:37,z:0}}:null;
 const cam=flight?airPursuitPose(0,reverse).cam:{x:0,y:1.8,z:17.5};
 const look=flight?airPursuitPose(0,reverse).look:{x:0,y:machineType(kind)==='heli'?8.4:2.1,z:machineType(kind)==='heli'?-17:0};
 const escorts=kind==='pursuit'?2+(difficulty==='insane'?2:difficulty==='hard'?1:0):0;
 const chars=Array.from({length:1+escorts},(_,i)=>{
  const hp=i?18:spec.hp,actor={id:'machine-'+i,role:i?'enemy':'boss',name:i?'Nightjar escort':spec.name,isTarget:true,bossBattle:!i,mechanicalBoss:true,machineKind:machineType(kind),machineEncounter:kind,machineSlot:i,cast:{id:'machine-'+i,name:i?'Nightjar escort':spec.name,model:'mechanical'},height:spec.height,hp,maxHp:hp,bossShootTime:spec.aim+(i?.8:0),aimAgain:spec.aim+(i?.8:0),aimT:spec.aim+(i?.8:0),armor:0,phase:i*2,faceY:0};
  const p=machinePose(actor,0,{mechanicalEncounter:kind,airborne:flight,vantage:{cam,look}});return {...actor,...p,homeX:p.x,homeZ:p.z,faceY:p.yaw};
 });
 return {mechanicalEncounter:kind,mountedGun:kind==='pursuit',airborne:flight,chars,walkGroups:{},targets:chars.map((c,i)=>i),targetsInfo:chars.map((c,i)=>({tag:i+1,key:c.role,cast:c.cast,name:c.name,boss:!i,short:c.name,label:c.name,place:spec.label})),mode,modeLabel:kind==='pursuit'?'HELICOPTER PURSUIT':mode==='sniper'?'SNIPER · AIR DUEL':'VCOP · '+spec.name.toUpperCase(),modeShort:mode,arcade:mode==='vcop',bossBattle:true,bossName:spec.name,scenario:'boss',scenarioLabel:spec.label,scenarioMult:1.2,objective:'Break three armour stages',objectiveShort:'Destroy the '+spec.name+' — glowing sensor panels take double damage',objectives:[{kind:'mode',text:'Hit cyan sensors for double damage. Destroy red pods or shoot down incoming rockets.'}],note:'Red launcher pods have independent HP; cyan sensors deal double damage. Rockets ignore cover.',hostageCount:0,hostageTime:0,bomb:null,medkit:null,contract:false,time:kind==='pursuit'?132:90,rangeMin:20,rangeMax:80,difficulty,location:'skyline',locationTitle:spec.label,weather:'clear',weatherLabel:'clear',weatherRain:false,vantage:{name:spec.label,cam,look,arcade:mode==='vcop',road:false,roadStops:null},vantageOrderIndex:0};
}
