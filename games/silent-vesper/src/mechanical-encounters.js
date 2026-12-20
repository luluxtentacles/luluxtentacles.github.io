// Original mechanical boss archetypes. All damage numbers and attributes are
// fictional game-balance parameters, not specifications of real vehicles.
export const MACHINE_TYPES={
 mech:{name:'Warden Mk IV',hp:26,height:5.3,aim:3.8,mode:'vcop',label:'industrial plaza'},
 ifv:{name:'Bastion BMP-style carrier',hp:22,height:3.1,aim:4.4,mode:'vcop',label:'freight checkpoint'},
 helis:{name:'Nightjar helicopter',hp:18,height:3.4,aim:4.6,mode:'sniper',label:'high-rise air duel'},
 heliv:{name:'Nightjar helicopter',hp:26,height:3.4,aim:4.7,mode:'vcop',label:'plaza air duel'},
 pursuit:{name:'Valkyrie gunship',hp:40,height:3.4,aim:3.5,mode:'vcop',label:'aerial pursuit'},
};
export const machineType=kind=>kind==='helis'||kind==='heliv'||kind==='pursuit'?'heli':kind;
export function airPursuitPose(t){
 const a=t*.095, radius=112,x=Math.sin(a)*radius,z=Math.cos(a)*radius;
 const fx=Math.cos(a),fz=-Math.sin(a),rx=fz,rz=-fx;
 const cam={x,y:37+Math.sin(t*.62)*.4,z};
 const look={x:x+fx*23+rx*31,y:cam.y-.8,z:z+fz*23+rz*31};
 return {cam,look,fx,fz,rx,rz};
}
export function machinePose(c,t,wave){
 const high=(c.hp??c.maxHp??1)<(c.maxHp||1)*.5;
 const s=c.machineSlot||0,phase=s*1.7,kind=wave.mechanicalEncounter;
 if(kind==='pursuit'){
  const flight=airPursuitPose(t),ahead=24+s*8+Math.sin(t*.38+phase)*3,side=30+(s-1)*7+Math.sin(t*.48+phase)*3;
  const x=flight.cam.x+flight.fx*ahead+flight.rx*side,z=flight.cam.z+flight.fz*ahead+flight.rz*side;
  return {x,y:flight.cam.y-1.8+Math.sin(t*.72+phase)*1.1,z,yaw:Math.atan2(flight.cam.x-x,flight.cam.z-z),roll:Math.sin(t*.7+phase)*.12,stride:t*2};
 }
 const cam=wave.vantage.cam,heli=machineType(kind)==='heli';
 const x=(s? s%2? -1:1:0)*(s?8:0)+Math.sin(t*(high?.64:.43)+phase)*(heli?6.4:kind==='ifv'?3.1:2.6);
 const z=(heli?-17:0)-s*3+Math.cos(t*.31+phase)*(heli?3:1.5);
 const y=heli?(kind==='helis'?11:7)+Math.sin(t*.84+phase)*1.25:0;
 return {x,y,z,yaw:Math.atan2(cam.x-x,cam.z-z),roll:heli?Math.sin(t*.79+phase)*.12:0,stride:t*(high?3.5:2.3)};
}
export function machineDamage(hp,damage,weakpoint){
 return Math.max(0,hp-Math.max(.25,damage)*(weakpoint?2:1));
}
export function makeMachineWave(kind,difficulty='normal'){
 const spec=MACHINE_TYPES[kind],mode=spec.mode,flight=kind==='pursuit'?{kind:'pursuit',center:{x:0,y:37,z:0}}:null;
 const cam=flight?airPursuitPose(0).cam:kind==='helis'?{x:0,y:12.5,z:49}:{x:0,y:1.8,z:17.5};
 const look=flight?airPursuitPose(0).look:{x:0,y:machineType(kind)==='heli'?kind==='helis'?12:8.4:2.1,z:machineType(kind)==='heli'?-17:0};
 const escorts=kind==='pursuit'?2+(difficulty==='insane'?2:difficulty==='hard'?1:0):0;
 const chars=Array.from({length:1+escorts},(_,i)=>{
  const hp=i?8:spec.hp,actor={id:'machine-'+i,role:i?'enemy':'boss',name:i?'Nightjar escort':spec.name,isTarget:true,bossBattle:!i,mechanicalBoss:true,machineKind:machineType(kind),machineEncounter:kind,machineSlot:i,cast:{id:'machine-'+i,name:i?'Nightjar escort':spec.name,model:'mechanical'},height:spec.height,hp,maxHp:hp,bossShootTime:spec.aim+(i?.8:0),aimAgain:spec.aim+(i?.8:0),aimT:spec.aim+(i?.8:0),armor:0,phase:i*2,faceY:0};
  const p=machinePose(actor,0,{mechanicalEncounter:kind,vantage:{cam,look}});return {...actor,...p,homeX:p.x,homeZ:p.z,faceY:p.yaw};
 });
 return {mechanicalEncounter:kind,mountedGun:kind==='pursuit',airborne:flight,chars,walkGroups:{},targets:chars.map((c,i)=>i),targetsInfo:chars.map((c,i)=>({tag:i+1,key:c.role,cast:c.cast,name:c.name,boss:!i,short:c.name,label:c.name,place:spec.label})),mode,modeLabel:kind==='pursuit'?'HELICOPTER PURSUIT':mode==='sniper'?'SNIPER · AIR DUEL':'VCOP · '+spec.name.toUpperCase(),modeShort:mode,arcade:mode==='vcop',bossBattle:true,bossName:spec.name,scenario:'boss',scenarioLabel:spec.label,scenarioMult:1.2,objective:'Destroy the machine',objectiveShort:'Destroy the '+spec.name+' — glowing sensor panels take double damage',objectives:[{kind:'mode',text:'Destroy red launcher pods, intercept incoming rockets, and hit cyan sensors.'}],note:'Red launcher pods have independent HP; cyan sensors deal double damage. Incoming rockets have 2 HP and ignore cover.',hostageCount:0,hostageTime:0,bomb:null,medkit:null,contract:false,time:kind==='pursuit'?105:68,rangeMin:20,rangeMax:80,difficulty,location:'skyline',locationTitle:spec.label,weather:'clear',weatherLabel:'clear',weatherRain:false,vantage:{name:spec.label,cam,look,arcade:mode==='vcop',road:false,roadStops:null},vantageOrderIndex:0};
}
