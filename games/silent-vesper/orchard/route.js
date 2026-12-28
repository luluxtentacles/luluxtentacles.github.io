import {makeTestContract} from '../src/contracts.js?v=sv169';
const section=new URLSearchParams(location.search).get('section'),mrtOnly=section==='station',ion=section==='ion'||mrtOnly;
const other=ion?null:await import('./mission.js?v=1');
export const build=other?.build,officePath=other?.officePath,furnishing=other?.furnishing;
export const clearTitle=ion?'Orchard secured':null;
export const clearStory=ion?'The mall and MRT platform are clear.':null;
const title=mrtOnly?'Orchard MRT':'ION Orchard → Orchard MRT';
const objective=mrtOnly?'Descend from Orchard Xchange to the island platform.':'Push through L4 and L3, the retail arcade and atrium, then B4 Food Opera, then follow the link through Orchard Xchange to the NS22 platform.';
if(ion){
 document.querySelector('.hud-contract-k').textContent='location';
 document.title='Silent Vesper · '+title;
 document.querySelector('#start-screen h2').textContent=title;
 document.querySelector('#start-screen .eyebrow').textContent='Singapore / VCOP';
 document.querySelector('.start-blurb').textContent=objective;
}
export function contract(difficulty){
 if(!ion)return other.contract(difficulty);
 const c=makeTestContract('TPLATFORM','a',difficulty);
 Object.assign(c,{testMode:false,title,place:title,storyIn:objective,storyOut:clearStory});
 const w=c.waves[0];
 Object.assign(w,{locationTitle:title,stageAreaLabel:mrtOnly?'MRT 1 / 3':'ION 1 / 3',objective,objectiveShort:'Clear ION and Orchard MRT',objectives:[objective],note:objective,time:mrtOnly?155:390});
 return c;
}
