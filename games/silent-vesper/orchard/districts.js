import {blocks} from './blocks.js?v=sv200';
export const streets=blocks;
const q=new URLSearchParams(globalThis.location?.search);
export const street=q.get('section')==='bay'?streets[q.get('route')]:null;
const origin=q.get('sweep')==='point'?[-891.2,178,731.8]:[-918,178,720];
function sector(title,rows){
 const spots=rows.map(([x,y,z])=>[z-origin[2],y-origin[1],origin[0]-x]);
 const look=spots[1].slice();look[1]+=1.35;
 const openings=rows.map(([x,y,z,nx,nz])=>nx==null?null:{x,y,z,nx,nz,w:2.65,h:3.65});
 return {title,spots,look,openings};
}
const north=[
 sector('Canal offices',[[-809.814,28,660.032,-.478,.879],[-807.541,24.4,661.268,-.478,.879],[-805.214,28,662.533,-.478,.879]]),
 sector('West terrace',[[-831.3,62.2,691.9],[-831.8,62.2,695.4],[-830.5,62.2,699.2]]),
 sector('Corner suites',[[-824.839,55,706.907,-.849,-.528],[-810.789,60,720,-.868,.496],[-813.982,52,727.274,-.799,-.601]])
];
const south=[
 sector('Upper Pickering',[[-731,89,754.6],[-732,89,759],[-733,89,763]]),
 sector('Window gallery',[[-793.258,100,840.576,-.85,-.527],[-796.092,104,845.145,-.85,-.527],[-798.992,96,849.821,-.85,-.527]]),
 sector('Chinatown Point',[[-790.4,123.6,865.7],[-786.9,123.6,860],[-783,123.6,861]])
];
export const sweep=q.get('section')==='ion'&&q.get('roof')==='1'?
 ({river:{name:'River Watch',origin,stages:north},point:{name:'Chinatown Heights',origin,stages:south}}[q.get('sweep')]||null):null;
