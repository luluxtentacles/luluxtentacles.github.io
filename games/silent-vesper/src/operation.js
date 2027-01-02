// Campaign destinations are fixed here. Never navigate to an arbitrary saved URL.
export const testing=new URLSearchParams(globalThis.location?.search).get('storyTest')==='1';
export const practiceKey='vesper-practice-1';
export const saveKey=testing?practiceKey:'vesper-operation-1';
export function cutToEntry(contract,start){
 const waves=contract.waves;
 const idx=start==='train'?1:start==='mall'?2:start==='roof'?3:
   start==='convoy'?waves.findIndex(w=>w.sgFlight==='TAIRROAD'):
   start==='insert'?waves.findIndex(w=>w.sgFlight==='TROOF'):
   start==='street'?waves.findIndex(w=>w.crossway):
   start==='drive'?waves.findIndex(w=>w.garageExit):0;
 if(idx<=0||!waves[idx])return;
 waves.splice(0,idx);
 const first=waves[0];
 Object.assign(first,{skyLift:false,garageExit:false,cinematic:null,sgPickup:false,crossPickup:false});
 Object.assign(contract,{location:first.location,rangeMin:first.rangeMin,rangeMax:first.rangeMax});
}
export const sectors={
 ion:['Newton → ION','section=ion'],
 chinatown:['Chinatown','section=bay&route=chinatown'],
 haji:['Haji Lane','section=bay&route=haji'],
 point:['Chinatown Heights','section=ion&roof=1&sweep=point'],
 river:['River Watch','section=ion&roof=1&sweep=river']
};
export function sectorFor(query){
 if(query.get('campaign')!=='1'||query.has('flight'))return null;
 return Object.entries(sectors).find(([,v])=>['section','route','roof','sweep'].every(k=>query.get(k)===new URLSearchParams(v[1]).get(k)))?.[0]||null;
}
export function decision(id){
 switch(id){
 case 'lift':return {title:'Choose your exit',place:'ION Orchard · Level 4 secured',story:'The lift is ready.',options:[
  ['overwatch','↑ ION Sky · Roof','Rooftop sniper → helicopter convoy'],
  ['intercept','↓ B3 · Car park','City pursuit → Orchard Crosswalk']]};
 case 'ion':return {title:'Follow a lead',place:'Tower secured',story:'Two messages survived the office wipe. Pick the lead you want to follow.',options:[
  ['sweep','Chinatown','Trace the financier along New Bridge Road.','chinatown'],
  ['intercept','Haji Lane','Follow the courier through Kampong Glam.','haji']]};
 case 'chinatown':case 'haji':return {title:'Choose your final assignment',place:sectors[id][0]+' secured',story:'The witness and the rooftop team are both in motion.',options:[
  ['overwatch','River Watch','Identify the contact and rescue the hostage.','river'],
  ['sweep','Chinatown Heights','Clear three sectors in a rooftop sniper sweep.','point']]};
 default:return null;
 }
}
const counters=['score','shots','hits','heads','rescues','bombs','bestShot','timeBonus','strikes','cleared'];
const count=n=>Number.isFinite(n)&&n>=0?n:0;
export function checkpoint(state,dest){
 const leg=state.operation;
 if(!decision(leg)?.options.some(o=>o[3]===dest))throw Error('Invalid campaign link');
 return {dest,seed:state.seedStr,difficulty:state.difficulty,exit:state.liftExit,
   history:[...(state.historyLegs||[]),leg],bonus:leg!=='ion'&&!state.civilianHit?15:0,
   stats:Object.fromEntries(counters.map(k=>[k,count(state[k])])),
   reserves:{dmr:count(state.reserves.dmr),smg:count(state.reserves.smg),shotgun:count(state.reserves.shotgun)}};
}
export function destination(save,practice=testing){
 if(!save||!Object.hasOwn(sectors,save.dest)||!Array.isArray(save.history)||!save.stats||!save.reserves||
    !/^[A-Z0-9]{1,16}$/.test(save.seed)||!['easy','normal','hard','insane'].includes(save.difficulty))return null;
 const path=[...save.history,save.dest];
 if(path[0]!=='ion'||path.length<2||path.length>3||
    path.slice(1).some((id,i)=>!decision(path[i])?.options.some(o=>o[3]===id)))return null;
 return 'orchard/mission.html?'+sectors[save.dest][1]+'&campaign=1&seed='+save.seed+(practice?'&storyTest=1':'');
}
export function readSave(key=saveKey){
 try{const save=JSON.parse(localStorage.getItem(key));return destination(save)?save:null}catch{return null}
}
export function restore(state,save){
 state.historyLegs=[];state.liftExit=null;state.civilianHit=false;
 if(!destination(save)||save.dest!==state.operation||state.seedStr!==save.seed)return;
 for(const key of counters)state[key]=count(save.stats[key]);
 state.reserves={dmr:count(save.reserves.dmr),smg:count(save.reserves.smg),shotgun:count(save.reserves.shotgun)};
 state.historyLegs=save.history.slice();state.liftExit=save.exit;
}
// Only throttle new aim grants. Never truncate a warning or slow an active salvo.
export function pace(d,section,advanced,dt,damage){
 if(!d||d.section!==section||d.advanced!==advanced)
   d={section,advanced,age:0,damage,recovery:0};
 if(damage>d.damage)d.recovery=1.45;
 d.damage=damage;d.age+=dt;d.recovery=Math.max(0,d.recovery-dt);
 const cycle=10+section%3,beat=d.age%cycle;
 d.rest=d.recovery>0||beat>cycle-1.45;
 d.opening=d.age<(advanced?1.8:3.4);
 return d;
}
