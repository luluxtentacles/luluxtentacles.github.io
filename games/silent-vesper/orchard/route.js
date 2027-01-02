import {testing,cutToEntry} from '../src/operation.js?v=sv209';
import {street,sweep} from './districts.js?v=sv205';
import * as cross from './watch.js?v=sv190&crossway=1';
import {crossScene} from './sky.js?v=sv179';
export {bindCrossway} from './sky.js?v=sv179';
export const buildCrossway=scene=>crossScene(scene,cross.buildWatch);
export const crossShelter=cross.watchShelter,crossEscape=cross.escapePath;
import {watch,prepare,escapePath,name,goal} from './watch.js?v=sv178';
import {skyline,cabin} from './sky.js?v=sv179';export {roofTrim} from './sky.js?v=sv179';export {cabin};export {mountFlight} from './sky.js?v=sv179';
import {selectLeg} from './layout.js?v=sv212';
import {makeTestContract} from '../src/contracts.js?v=sv176';
const section=new URLSearchParams(location.search).get('section'),bay=section==='bay',mrtOnly=bay||section==='station',ion=section==='ion'||mrtOnly;
const helix=bay&&new URLSearchParams(location.search).get('route')==='helix';
const other=mrtOnly?null:await import('./mission.js?v=1');
export const build=ion?skyline:other?.build,officePath=watch?escapePath:other?.officePath,furnishing=other?.furnishing;
export const clearTitle=sweep?'Skyline secured':watch?'Sector secured':street?street.name+' secured':bay?'Bay secured':ion?'Orchard secured':null;
const trainTest=section==='ion'&&paramsFlight()==='train';
const flightCode=section==='ion'&&new URLSearchParams(location.search).get('campaign')!=='1'?
 new Map([['duel','THELICHASE'],['convoy','TAIRROAD']]).get(paramsFlight()):null;
const insertion=section==='ion'&&paramsFlight()==='insert'&&new URLSearchParams(location.search).get('campaign')!=='1';
function paramsFlight(){return new URLSearchParams(location.search).get('flight')}
const driving=section==='ion'&&new URLSearchParams(location.search).get('flight')==='drive';
export const clearStory=sweep?'All three sectors are clear.':watch?'The Orchard watch is complete.':driving?'Orchard corridor secure.':helix?'The Shoppes are secure.':bay?'The evacuation convoy can pass.':mrtOnly?'Orchard MRT is clear.':ion?'Orchard 333 secured. Extraction complete.':null;
const mallTest=section==='ion'&&paramsFlight()==='mall';
const preview=ion&&!mrtOnly&&new URLSearchParams(location.search).get('roof')==='1';
const title=sweep?sweep.name:street?street.name+' · '+street.street:mallTest?'Orchard MRT → ION Art':flightCode==='TAIRROAD'?'Orchard · Convoy intercept':flightCode==='THELICHASE'?'Orchard · Air battle':trainTest?'NS21 Newton → NS22 Orchard':insertion?'Orchard 333 · Helicopter insertion':watch?name:driving?'Orchard · City pursuit':helix?'Helix Bridge → The Shoppes':bay?'Marina Bay · Roadblock':preview?'ION Sky · Meridian Tower':mrtOnly?'Orchard MRT':'Silent Vesper · Singapore';
const chinatown=street?.name==='Chinatown'&&!new URLSearchParams(location.search).has('classic');
const objective=chinatown?'Clear Mosque Street, cross New Bridge Road and enter Chinatown MRT.':sweep?.peekSide?'Identify the office contract. Clear the terrace. Rescue the hostage in the suites.':sweep?'Scan windows and rooflines. Watch for the commander in the final sector.':street?'Advance through '+street.stages.join(' → ')+'. Protect pedestrians and take captured cover.':mallTest?'Ascend from the platform through Food Opera to Level 4.':flightCode==='TAIRROAD'?'Intercept the convoy from the helicopter.':flightCode==='THELICHASE'?'Defend the helicopter and destroy the pursuing gunship.':trainTest?'Secure all three MRT cars.':insertion?'Clear the roof from the helicopter, land and fight down through the tower.':watch?goal:driving?'Engage the convoy on Route 106. Watch for a pursuit from behind.':helix?'Cross the Helix, turn through the plaza and clear the atrium. Watch the shop entrances and protect civilians.':bay?'Push north along Bayfront Avenue and clear three roadblocks for the convoy. Protect the bystanders.':preview?'Identify the contract and protect the guests at Meridian Tower.':mrtOnly?'Descend from Orchard Xchange to the island platform.':'Board at Newton, clear three carriages and exit at Orchard. Fight through Food Opera to ION Art on Level 4 and choose the rooftop or car park.';
if(ion){
 document.querySelector('.hud-contract-k').textContent='location';
 document.title='Silent Vesper · '+title;
 document.querySelector('#start-screen h2').textContent=title;
 document.querySelector('#start-screen .eyebrow').textContent=sweep?'Singapore / Sniper':'Singapore / VCOP';
 document.querySelector('.start-blurb').textContent=objective;
}
export function contract(difficulty){
 if(!ion){
  const hotel=other.contract(difficulty);
  for(const w of hotel.waves){
   w.hotelStages=[0,5].map((start,j)=>{
    const spots=[];
    for(const row of [start+1,start+3,start+2]){
     const y=(row<5?22:58)+row%5*3.5+.655;
     for(const col of [[2,3,1],[6,7,5],[4,3,5]][spots.length]){
      const x=(col-4)*3.5+.69;
      if(w.chars.some(c=>Math.abs(c.y-y)<1&&Math.abs(c.x-x)<2))continue;
      spots.push([x,y,-12.05]);break;
     }
    }
    return {title:j?'Sky suites':'Garden suites',look:spots[0],spots};
   }).filter(s=>s.spots.length);
  }
  return hotel;
 }
 if(sweep){
  const c=other.contract(difficulty),w=c.waves[2];
  const cast=w.chars.filter(a=>a.isTarget&&!a.captor&&!a.rocketTrooper&&['sniper','enemy'].includes(a.role));
  const [x,y,z]=sweep.stages[0].look;
  if(sweep.riverEvent){
   const guests=w.chars.filter(a=>a.role==='civilian'||a.role==='contract');
   const office=sweep.stages[0];
   const bays=office.candidates.flat().filter(b=>!office.openings.includes(b));
   const draw=pool=>pool.splice(Math.floor(Math.random()*pool.length),1)[0];
   const client=draw(guests)||cast[0];
   const pool=guests.filter(c=>c.cast.id!==client.cast.id);
   const people=Array.from({length:7},(_,i)=>({bay:draw(bays),person:i?draw(pool)||guests[i%guests.length]||cast[0]:client}));
   w.riverEvent={guest:guests[0]||cast[0],people,origin:sweep.origin,
    holder:Math.floor(Math.random()*2),low:Math.random()<.5};
  }
  Object.assign(w,{ionSweep:true,sweepPeekSide:sweep.peekSide,skyLift:false,sweep:sweep.stages,sweepCast:cast,chars:[],
   locationTitle:title,stageAreaLabel:title,time:145,objective,objectiveShort:objective,objectives:[objective],note:objective,
   targets:Array.from({length:9+Number(!!w.riverEvent)},(_,i)=>i),targetsInfo:[],hostageCount:0,bomb:null,medkit:null,
   vantage:{...w.vantage,name:title,cam:{x:0,y:1.75,z:0},look:{x,y,z}}});
  Object.assign(c,{title,place:title,waves:[w],location:w.location,storyIn:objective,storyOut:'Sectors clear.'});
  indexWaves(c);c.routeVantageOrder=[2];return c;
 }
 if(watch)return prepare(other.contract(difficulty));
 if(mallTest){
  selectLeg('ascent');
  const c=makeTestContract('TPLATFORM','a',difficulty);
  selectLeg(null);
  Object.assign(c.waves[0],{locationTitle:title,objective,objectiveShort:objective,objectives:[objective]});
  const roof=other.contract(difficulty).waves[2];
  Object.assign(roof,{ionSweep:true,skyLift:true,locationTitle:'ION Sky · Meridian Tower',stageAreaLabel:'Rooftop',vantage:{...roof.vantage,look:{x:0,y:48.5,z:-12},name:'ION Sky'}});
  c.waves[0].ionExit=true;
  const air=flightWaves('TAIRROAD',difficulty),finale=flightWaves('TROOF',difficulty);
  air[0].sgPickup=true;finale[0].cinematic='insertion';
  c.waves.push(roof,...air,...finale);
  return Object.assign(c,{title,place:title,storyIn:objective,storyOut:'ION Art secured.',routeLocations:c.waves.map(w=>w.location),routeVantageOrder:c.waves.map(w=>w===roof?2:0),routeTitles:c.waves.map(w=>w.locationTitle),routeVantages:c.waves.map(w=>w.vantage.name),modeOrder:c.waves.map(w=>w.mode),modes:c.waves.map(w=>w.mode)});
 }
 if(flightCode){
  const c=makeTestContract(flightCode,'a',difficulty);
  for(const w of c.waves)Object.assign(w,{sgFlight:flightCode,sgPickup:false,stageAreaLabel:title,locationTitle:title,objective,objectives:[objective],note:objective});
  if(flightCode==='TAIRROAD'){
   const finale=flightWaves('TROOF',difficulty);
   finale[0].cinematic='insertion';
   c.waves.push(...finale);
   indexWaves(c);
  }
  return Object.assign(c,{testMode:false,title,place:title,storyIn:objective,storyOut:'Airspace secured.'});
 }
 if(trainTest){
  const c=makeTestContract('TTRAIN','a',difficulty);

  return Object.assign(c,{testMode:false,title,place:title,storyIn:objective,storyOut:'Train secured.'});
 }
 if(insertion){
  const c=makeTestContract('TROOF','a',difficulty);
  for(const [i,w] of c.waves.entries()){
   Object.assign(w,{sgFlight:'TROOF',sgPickup:false,stageAreaLabel:i?'Landing':'Insertion',locationTitle:title});
   w.missionLayout.sgFlight=true;
   if(w.arcadeLayout)w.arcadeLayout.sgFlight=true;
  }
  return Object.assign(c,{testMode:false,title,place:title,storyIn:objective,storyOut:'Tower secured.'});
 }
 if(driving){
  const direction=pursuit(),c=makeTestContract(direction,'a',difficulty);
  const objective=direction==='TCHASER'?'Lose the pursuing vehicles on Route 106.':'Intercept the convoy on Route 106.';
  for(const w of c.waves)Object.assign(w,{sgFlight:direction,stageAreaLabel:'City pursuit',locationTitle:title,objective,objectiveShort:direction==='TCHASER'?'Escape pursuit':'Stop the convoy',objectives:[objective],note:objective});
  return Object.assign(c,{testMode:false,title,place:title,storyIn:objective,storyOut:clearStory});
 }
 selectLeg(mrtOnly?'station':'newton');
 const c=makeTestContract('TPLATFORM','a',difficulty);
 Object.assign(c,{testMode:false,title,place:title,storyIn:objective,storyOut:clearStory});
 const w=c.waves[0];
 Object.assign(w,{locationTitle:title,stageAreaLabel:bay?'Stage 1 / 3':mrtOnly?'MRT 1 / 3':'Newton 1 / 3',objective,objectiveShort:street?'Clear '+street.street:helix?'Reach the atrium':bay?'Clear Bayfront Avenue':mrtOnly?'Clear Orchard MRT':'Board at Newton',objectives:[objective],note:objective,time:bay?510:mrtOnly?155:960});
 if(chinatown){
  selectLeg('chinatown');
  const underground=makeTestContract('TPLATFORM','a',difficulty).waves[0];
  selectLeg(null);
  const goal='Reach the North East Line platform';
  Object.assign(underground,{locationTitle:'Chinatown MRT',stageAreaLabel:'Chinatown MRT',objective:goal,objectiveShort:goal,objectives:[goal],note:goal,time:180});
  underground.vantage={...underground.vantage,name:'Exit A · Chinatown MRT'};
  c.waves.push(underground);indexWaves(c);
 }
 if(!mrtOnly){
  connect(c,difficulty);
  if(testing){
   const start=new URLSearchParams(location.search).get('start');
   if(start==='drive'||start==='street')chooseGarage(c,3,difficulty);
   cutToEntry(c,start);
   const first=c.waves[0];
   if(start){
    indexWaves(c);
    c.routeVantageOrder=c.waves.map(w=>w.ionSweep?2:0);
    c.title=first.locationTitle;
    c.storyIn=first.objectiveShort||first.locationTitle;
   }
  }
 }
 return c;
}
function connect(c,difficulty){
 const first=c.waves[0];
 first.locationTitle='Newton MRT';
 selectLeg('ascent');
 const last=makeTestContract('TPLATFORM','a',difficulty).waves[0];
 selectLeg(null);
 last.ionExit=true;
 const train=makeTestContract('TTRAIN','a',difficulty).waves[0];

 for(const [w,name,goal] of [[train,'North South Line','Clear three cars to Orchard'],[last,'Orchard MRT → ION','Reach ION Art on L4']]){
  Object.assign(w,{locationTitle:name,stageAreaLabel:name,objective:goal,objectiveShort:goal,objectives:[goal],note:goal});
 }
 const roof=other.contract(difficulty).waves[2];
 Object.assign(roof,{ionSweep:true,skyLift:true,locationTitle:'ION Sky · Meridian Tower',stageAreaLabel:'Rooftop',vantage:{...roof.vantage,look:{x:0,y:48.5,z:-12},name:'ION Sky'}});
 const air=flightWaves('TAIRROAD',difficulty);
 air[0].sgPickup=true;
 const finale=flightWaves('TROOF',difficulty);
 finale[0].cinematic='insertion';
 const waves=preview?[roof,...air,...finale]:[first,train,last,roof,...air,...finale];
 if(preview){roof.skyLift=false;c.location=roof.location;c.rangeMin=roof.rangeMin;c.rangeMax=roof.rangeMax}
 Object.assign(c,{waves,routeVantageOrder:waves.map(w=>w===roof?2:0),routeLocations:waves.map(w=>w.location),routeTitles:waves.map(w=>w.locationTitle),routeVantages:waves.map(w=>w.vantage.name),modeOrder:waves.map(w=>w.mode),modes:waves.map(w=>w.mode)});
}

export {officeRoutine,watchShelter,parapet} from './watch.js?v=sv178';

export {parkingDeck} from './sky.js?v=sv179';
function pursuit(){
 const choice=new URLSearchParams(location.search).get('pursuit');
 return (choice==='escape'||choice!=='chase'&&Math.random()<.5)?'TCHASER':'TCHASEF';
}
export function chooseGarage(c,index,difficulty){
 const direction=pursuit(),next=makeTestContract(direction,'a',difficulty).waves;
 for(const [i,w] of next.entries())Object.assign(w,{garageExit:i===0,sgFlight:direction,locationTitle:'Orchard · City pursuit',stageAreaLabel:'City pursuit',objectiveShort:direction==='TCHASER'?'Escape pursuit':'Stop the convoy'});
 const street=cross.prepare(other.contract(difficulty)).waves[0];
 Object.assign(street,{crossway:true,cinematic:'crossway'});
 const finale=flightWaves('TROOF',difficulty);
 finale[0].sgPickup=true;finale[0].crossPickup=true;
 c.waves.splice(index,Infinity,...next,street,...finale);
 indexWaves(c);
}
function indexWaves(c){
 for(const [key,fn] of Object.entries({routeLocations:w=>w.location,routeTitles:w=>w.locationTitle,routeVantages:w=>w.vantage.name,modeOrder:w=>w.mode,modes:w=>w.mode,routeVantageOrder:()=>0}))c[key]=c.waves.map(fn);
}

function flightWaves(code,difficulty){
 const waves=makeTestContract(code,'a',difficulty).waves;
 for(const [i,w] of waves.entries()){
  const label=code==='TAIRROAD'?'Helicopter convoy chase':code==='THELICHASE'?'Helicopter gunship':i?'Office breach':'Rooftop insertion';
  Object.assign(w,{sgFlight:code,sgPickup:false,locationTitle:label,stageAreaLabel:label});
  for(const l of [w.missionLayout,w.arcadeLayout])if(l)l.sgFlight=true;
 }
 return waves;
}

