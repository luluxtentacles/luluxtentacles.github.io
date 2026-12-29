// SGWorld edge 2428, northbound.
const names=['South approach','First cordon','Checkpoint A','Central approach','Median','Checkpoint B','North approach','Convoy lane','Final cordon'];
export function bayLayout(seed){
 const L={id:'quayside',name:'Marina Bay',bay:true,ion:true,seed,kind:'street',theme:'plaza',yaw:0,
  areas:[],scenes:[],covers:[],enemySpots:[],civSpots:[],shops:[],transitions:[],floors:Array(9).fill(0),
  labels:{'vc-barrier':'street cover','vc-pillar':'column'},routes:[],pairs:[],roomHalf:9,roadHalf:7,sidewalkEdge:9,
  zNear:9,zFar:-234,bounds:{xMin:-10,xMax:10,zMin:-234,zMax:9}};
 for(let i=0;i<9;i++){
  const east=false,x=0,z=-26*i;
  const pt=(u,d,y=0)=>({x:x+(east?d:u),y,z:z+(east?u:-d)});
  const side=i%2?1:-1;
  L.scenes.push({cam:pt(0,0,1.62),look:pt(0,14,1.32),east,
    advance:{cam:pt(side*1.35,4.4,1.62),look:pt(0,16,1.35)},
    entries:[pt(-8.25,14),pt(8.25,14),pt(-side*3,21)]});
  L.areas.push({name:names[i],scene:i,floorY:0,theme:'plaza'});
  const posts=[
    [[1.35,6.55],[-2.3,10.6],[3.15,11.2],[1.45,16.2],[-4.65,14.3],[4.8,17.8]],
    [[1.35,6.55],[-3.55,11.8],[2.2,10.3],[-1.6,16.9],[-4.8,15],[4.35,14]],
    [[1.35,6.55],[-2.75,10.3],[3.6,12.3],[.35,14.4],[-4.7,17],[3.25,18.3]]
  ][Math.floor(i/3)];
  posts.forEach(([u,d],j)=>{
   u*=side;const pillar=j===4,shared=j===0,group=pillar?'vc-pillar':'vc-barrier';
   const p=pt(u,d+(pillar?1:.63)),peek=pt(u-(pillar?Math.sign(u)*1.12:0),d+(pillar?1:.63));
   L.covers.push({...pt(u,d),rot:east?-Math.PI/2:0,scene:i,kind:pillar?'pillar':'barrier',shared,group});
   L.enemySpots.push({...p,peekX:peek.x,peekZ:peek.z,peekSide:-Math.sign(u),scene:i,id:'bay-'+i+'-'+j,group,shared,faceY:Math.atan2(x-p.x,z-p.z),place:names[i]});
  });
  for(const s of [-1,1])L.civSpots.push({...pt(s*6.2,9),scene:i,group:'visitor',place:names[i],id:'guest-'+i+'-'+s,faceY:east?(s>0?Math.PI:0):-s*1.57,escape:[pt(s*6.5,6),pt(s*8.5,2),pt(s*10,1)]});
  if(i<8){
   const exit=pt(0,19),entry=pt(0,23),corner=pt(0,21);
   L.transitions.push({from:i,to:i+1,kind:'walk',label:names[i+1],straight:true,exit,entry,corner,y0:0,y1:0,route:[pt(0,19,1.62),pt(0,23,1.62)]});
  }
 }
 L.spots=L.enemySpots.concat(L.civSpots);L.railCtrl=L.transitions.map(t=>t.corner);
 return L;
}
