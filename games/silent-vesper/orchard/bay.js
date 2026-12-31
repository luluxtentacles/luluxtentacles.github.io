import {street} from './districts.js?v=sv199';
// SGWorld edge 2428, northbound.
const names=['South approach','First cordon','Checkpoint A','Central approach','Median','Checkpoint B','North approach','Convoy lane','Final cordon'];
export function bayLayout(seed){
 const helix=new URLSearchParams(location.search).get('route')==='helix';
 const labels=street?street.stages.flatMap(stage=>['Approach','Advance','Exit'].map(part=>stage+' · '+part)):helix?['Helix · High span','Viewing bay','South landing','Waterfront steps','Garden court','Shoppes entrance','The arcade','Boutique row','Grand atrium']:names;
 const L={helix,id:'quayside',name:'Marina Bay',bay:true,ion:true,seed,kind:'street',theme:'plaza',yaw:0,
  areas:[],scenes:[],covers:[],enemySpots:[],civSpots:[],shops:[],transitions:[],floors:Array(9).fill(0),
  labels:{'vc-barrier':'street cover','vc-pillar':'column'},routes:[],pairs:[],roomHalf:9,roadHalf:7,sidewalkEdge:9,
  zNear:9,zFar:-234,bounds:{xMin:-10,xMax:10,zMin:-234,zMax:9}};
 if(street)Object.assign(L,{name:street.name,street,roadHalf:street.width/2});
 if(helix)Object.assign(L,{id:'helix',bounds:{xMin:-10,xMax:55,zMin:-157,zMax:9},zFar:-157});
 for(let i=0;i<9;i++){
  const bridge=helix&&i<3,east=helix&&(i===4||i===5);
  const x=street?street.sides[i]:helix?22*Math.max(0,Math.min(2,i-4)):0,z=street?-street.stride*i:helix?-22*(Math.min(4,i)+Math.max(0,i-6)):-26*i;
  const edge=street?street.width/2-.35:bridge?2.55:helix?7.35:8.25;
  const pt=(u,d,y=0)=>({x:x+(east?d:u),y,z:z+(east?u:-d)});
  const side=i%2?1:-1;
  const depth=street?street.stride:22;
  const lane=s=>s*edge-x;
  L.scenes.push({cam:pt(0,0,1.62),look:pt(0,14,1.32),east,
    advance:i%3!==1?null:{cam:pt(side*1.35,4.4,1.62),look:pt(0,16,1.35)},
    entries:street?[pt(lane(-1),depth-1),pt(lane(1),depth-2),pt(-side,depth)]:[pt(-edge,bridge?19:12+i%3),pt(edge,bridge?17:15-i%3),pt(-side*(bridge?1:3),helix?19:21)]});
  L.areas.push({name:labels[i],scene:i,floorY:0,theme:'plaza'});
  const posts=street?[[1.35,6.55],[-.61*edge,depth*.64],[.59*edge,depth*.72],[-.22*edge,depth*.83],[-.8*edge,depth*.89],[.75*edge,depth*.93]]:bridge?[[1.35,6.55],[-1.76,10.2],[1.78,11.9],[-1.72,14.8],[1.89,16.4],[-1.6,18.6]]:
   helix&&i%3===2?[[1.35,6.55],[-3.2,9.8],[2.35,11],[.4,16],[-5,13.2],[4.15,14.1]]:
   [
    [[1.35,6.55],[-2.3,10.6],[3.15,11.2],[1.45,16.2],[-4.65,14.3],[4.8,17.8]],
    [[1.35,6.55],[-3.55,11.8],[2.2,10.3],[-1.6,16.9],[-4.8,15],[4.35,14]],
    [[1.35,6.55],[-2.75,10.3],[3.6,12.3],[.35,14.4],[-4.7,17],[3.25,18.3]]
  ][Math.floor(i/3)];
  posts.forEach(([u,d],j)=>{
   // Short holds use three opening posts and one flank. Leave the lane open.
   if(!L.scenes[i].advance&&(j===3||j===5))return;
   u=u*side-(street&&j?x:0);const stack=!!street&&(j===1||j===5||j===2&&i%3===2),pillar=stack||helix&&(i>=6||i===4)&&j===4,shared=j===0,group=pillar?'vc-pillar':'vc-barrier';
   const p=pt(u,d+(pillar?1:.63)),peek=pt(u-(pillar?Math.sign(u)*1.12:0),d+(pillar?1:.63));
   L.covers.push({...pt(u,d),slot:j,stack,rot:east?-Math.PI/2:0,scene:i,kind:pillar?'pillar':'barrier',shared,group});
   L.enemySpots.push({...p,peekX:peek.x,peekZ:peek.z,peekSide:-Math.sign(u),scene:i,id:'bay-'+i+'-'+j,group,shared,faceY:Math.atan2(x-p.x,z-p.z),place:labels[i]});
  });
  for(const s of [-1,1])L.civSpots.push({...pt(street?lane(s):s*(bridge?2.38:6.2),street?5:9),scene:i,group:'visitor',place:labels[i],id:'guest-'+i+'-'+s,faceY:east?(s>0?Math.PI:0):-s*1.57,escape:street?[pt(lane(s),3),pt(lane(s),-2),pt(lane(s),-6)]:bridge?[pt(s*2.42,5),pt(s*2.42,-3)]:[pt(s*6.5,6),pt(s*8.5,2),pt(s*10,1)]});
  if(i<8){
   if(street){
    const end=street.sides[i+1]-x,corner=pt(0,depth*.66);
    L.transitions.push({from:i,to:i+1,kind:'walk',label:labels[i+1],straight:true,corner,exit:corner,entry:pt(end,depth),y0:0,y1:0,
      route:[pt(0,depth*.66,1.62),pt(end,depth-.5,1.62)]});
    continue;
   }
   const exit=pt(0,19),entry=pt(0,helix?21:23),corner=pt(0,21);
   L.transitions.push({from:i,to:i+1,kind:'walk',label:labels[i+1],straight:!helix||![3,5].includes(i),exit,entry,corner,y0:0,y1:0,route:[pt(0,19,1.62),pt(0,helix?21:23,1.62)]});
  }
 }
 L.spots=L.enemySpots.concat(L.civSpots);L.railCtrl=L.transitions.map(t=>t.corner);
 return L;
}
