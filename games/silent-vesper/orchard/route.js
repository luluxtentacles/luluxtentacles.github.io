import {makeTestContract} from '../src/contracts.js?v=sv169';
const ion=new URLSearchParams(location.search).get('section')==='ion';
const other=ion?null:await import('./mission.js?v=1');
export const build=other?.build,officePath=other?.officePath,furnishing=other?.furnishing;
export const clearTitle=ion?'Orchard secured':null;
export const clearStory=ion?'The mall and MRT platform are clear.':null;
const title='ION Orchard → Orchard MRT';
const objective='Clear the shopping gallery, descend to the fare gates and secure the platform.';
if(ion){
 document.querySelector('.hud-contract-k').textContent='location';
 document.title='Silent Vesper · '+title;
 document.querySelector('#start-screen h2').textContent='ION Orchard';
 document.querySelector('#start-screen .eyebrow').textContent='Singapore / VCOP';
 document.querySelector('.start-blurb').textContent=objective;
}
export function contract(difficulty){
 if(!ion)return other.contract(difficulty);
 const c=makeTestContract('TPLATFORM','a',difficulty);
 Object.assign(c,{testMode:false,title,place:title,storyIn:objective,storyOut:clearStory});
 const w=c.waves[0];
 Object.assign(w,{locationTitle:title,stageAreaLabel:'ION • MRT',objective,objectiveShort:'Clear ION and Orchard MRT',objectives:[objective],note:objective,time:165});
 return c;
}
