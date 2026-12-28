import {skyline,cabin} from './sky.js?v=sky22';export {cabin};
import {selectLeg} from './layout.js?v=sky22';
import {makeTestContract} from '../src/contracts.js?v=sv169';
const section=new URLSearchParams(location.search).get('section'),mrtOnly=section==='station',ion=section==='ion'||mrtOnly;
const other=mrtOnly?null:await import('./mission.js?v=1');
export const build=ion?skyline:other?.build,officePath=other?.officePath,furnishing=other?.furnishing;
export const clearTitle=ion?'Orchard secured':null;
export const clearStory=mrtOnly?'Orchard MRT is clear.':ion?'Meridian Tower secured.':null;
const preview=ion&&!mrtOnly&&new URLSearchParams(location.search).get('roof')==='1';
const title=preview?'ION Sky · Meridian Tower':mrtOnly?'Orchard MRT':'Newton → ION Sky';
const objective=preview?'Identify the contract and protect the guests at Meridian Tower.':mrtOnly?'Descend from Orchard Xchange to the island platform.':'Board at Newton, clear three carriages and exit at Orchard. Fight through Food Opera to ION Art on Level 4 and take the lift to the rooftop.';
if(ion){
 document.querySelector('.hud-contract-k').textContent='location';
 document.title='Silent Vesper · '+title;
 document.querySelector('#start-screen h2').textContent=title;
 document.querySelector('#start-screen .eyebrow').textContent='Singapore / VCOP';
 document.querySelector('.start-blurb').textContent=objective;
}
export function contract(difficulty){
 if(!ion)return other.contract(difficulty);
 selectLeg(mrtOnly?'station':'newton');
 const c=makeTestContract('TPLATFORM','a',difficulty);
 Object.assign(c,{testMode:false,title,place:title,storyIn:objective,storyOut:clearStory});
 const w=c.waves[0];
 Object.assign(w,{locationTitle:title,stageAreaLabel:mrtOnly?'MRT 1 / 3':'Newton 1 / 3',objective,objectiveShort:mrtOnly?'Clear Orchard MRT':'Board at Newton',objectives:[objective],note:objective,time:mrtOnly?155:960});
 if(!mrtOnly)connect(c,difficulty);
 return c;
}
function connect(c,difficulty){
 const first=c.waves[0];
 first.locationTitle='Newton MRT';
 selectLeg('ascent');
 const last=makeTestContract('TPLATFORM','a',difficulty).waves[0];
 selectLeg(null);
 const train=makeTestContract('TTRAIN','a',difficulty).waves[0];
 train.arcadeLayout.nsLine=true;
 train.vantage.name=train.arcadeLayout.name='NS21 → NS22 · Southbound';
 train.arcadeLayout.transitions.forEach((t,i)=>t.label='Car '+(i+2)+' · Orchard');
 train.arcadeLayout.areas?.forEach((a,i)=>a.name='NS22 Orchard · Car '+(i+1));
 for(const [w,name,goal] of [[train,'North South Line','Clear three cars to Orchard'],[last,'Orchard MRT → ION','Reach ION Art on L4']]){
  Object.assign(w,{locationTitle:name,stageAreaLabel:name,objective:goal,objectiveShort:goal,objectives:[goal],note:goal});
 }
 const roof=other.contract(difficulty).waves[2];
 Object.assign(roof,{skyLift:true,locationTitle:'ION Sky · Meridian Tower',stageAreaLabel:'Rooftop',vantage:{...roof.vantage,look:{x:0,y:66.5,z:-12},name:'ION Sky'}});
 const waves=preview?[roof]:[first,train,last,roof];
 if(preview){roof.skyLift=false;c.location=roof.location;c.rangeMin=roof.rangeMin;c.rangeMax=roof.rangeMax}
 Object.assign(c,{waves,routeVantageOrder:preview?[2]:[0,0,0,2],routeLocations:waves.map(w=>w.location),routeTitles:waves.map(w=>w.locationTitle),routeVantages:waves.map(w=>w.vantage.name),modeOrder:waves.map(w=>w.mode),modes:waves.map(w=>w.mode)});
}
