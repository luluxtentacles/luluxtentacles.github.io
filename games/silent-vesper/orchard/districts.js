import {windowStage} from './sweep-walls.js?v=sv202';
import {blocks} from './blocks.js?v=sv200';
export const streets=blocks;
const q=new URLSearchParams(globalThis.location?.search);
export const street=q.get('section')==='bay'?streets[q.get('route')]:null;
const origin=q.get('sweep')==='point'?[-891.2,178,731.8]:[-918,85,718.5];
// Endpoints are edges of the streamed SGWorld triangles, in metres.
// Offset into the same face along its tangent. Never orient trim to the camera.
function edge(a,b){
 const len=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;
 const sign=(origin[0]-a[0])*(-tz)+(origin[2]-a[1])*tx>0?1:-1;
 return (d,y,inset=0)=>[a[0]+tx*d+sign*tz*inset,y,a[1]+tz*d-sign*tx*inset,-tz*sign,tx*sign];
}
function sector(title,rows,roof=false){
 const spots=rows.map(([x,y,z])=>[z-origin[2],y-origin[1],origin[0]-x]);
 const look=spots[1].slice();look[1]+=1.35;
 const openings=rows.map(([x,y,z,nx,nz])=>roof?null:{x,y,z,nx,nz,w:2.83,h:3.35});
 const rims=rows.map(([,,,nx,nz])=>roof?{nx:nz,nz:-nx,width:title==='West terrace'?1.68:3.55}:null);
 return {title,spots,look,openings,rims};
}
const pickering=edge([-748.5,771.14],[-732.39,742]);
const point=edge([-793.57,869.04],[-786.73,857.53]);
const north=[
 windowStage('canal','Canal offices',3,[[[17,18],[4,5]],[[20,21],[4,5]],[[23,24],[4,5]]],origin),
 sector('West terrace',[
  edge([-837.11,691.83],[-836.63,693.98])(1,62.2,.32),
  edge([-838.2,695.52],[-838.13,697.57])(1,62.2,.32),
  edge([-833.69,699.45],[-833.69,701.17])(.87,62.2,.32)],true),
 windowStage('corner','Corner suites',4,[[[13,14],[6,7]],[[16],[6,7]],[[18,19],[6,7]]],origin)
];
const south=[
 sector('Upper Pickering',[9,12.52,16.04].map(d=>pickering(d,89,.39)),true),
 windowStage('gallery','Window gallery',0,[[[0,1],[18,19,20]],[[2,3],[19,20,21]],[[4,5],[18,19,20]]],origin),
 sector('Chinatown Point',[3,6.52,10.04].map(d=>point(d,123.6,.36)),true)
];
export const sweep=q.get('section')==='ion'&&q.get('roof')==='1'?
 ({river:{riverEvent:true,peekSide:1,name:'River Watch',origin,stages:north},point:{name:'Chinatown Heights',origin,stages:south}}[q.get('sweep')]||null):null;
