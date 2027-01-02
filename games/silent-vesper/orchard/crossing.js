// SGWorld block 11_5, PARKROYAL 47134224 and the native Beach Road bridge_span.
// Distances are along the deck, whose original rails leave 2.7 m clear.
export function crossing(L){
 const [ox,oz]=L.street.points[0],dx=-Math.sin(.607),dz=-Math.cos(.607);
 const deck=d=>[946.9+d*dx,-840.11+d*dz];
 const legs=[
  [[876,-790],[942,-839],0,'PARKROYAL · Beach Road'],
  [deck(-14.8),deck(14.8),5.61,'Pedestrian bridge'],
  [[850.59,-782.03],[792,-856],0,'Haji Lane']
 ];
 Object.assign(L,{crossing:true,fronts:[],areas:[],scenes:[],enemySpots:[],civSpots:[],covers:[],transitions:[],
  street:{...L.street,stages:legs.map(l=>l[3])},bounds:{xMin:-16,xMax:185,zMin:-35,zMax:98},zNear:98,zFar:-35});
 for(const [leg,[[x,z],[bx,bz],y,label]] of legs.entries()){
  const len=Math.hypot(bx-x,bz-z),fx=(bx-x)/len,fz=(bz-z)/len,bridge=leg===1;
  for(let j=0;j<3;j++){
   const i=leg*3+j,span=len/3,at=(u,d,h=0)=>({x:x-ox+fx*(span*j+d)-fz*u,z:z-oz+fz*(span*j+d)+fx*u,y:y+h});
   const width=bridge?2.68:leg?5:7,side=j%2?-1:1,name=label+' · '+['Approach','Advance','Exit'][j];
   const sc={dx:fx,dz:fz,span,width,clearance:[width/2,width/2],floor:y,cam:at(0,0,1.62),look:at(0,12,1.4),
    entries:[-.35,.35,0].map(u=>({...at(u,span-.3),kind:'back'}))};
   L.floors[i]=y;L.scenes.push(sc);L.areas.push({name,scene:i,floorY:y,theme:'plaza'});
   if(!bridge)for(const s of [-1,1])L.civSpots.push({...at(s*2,11),scene:i,id:'guest-'+i+'-'+s,place:name,group:'visitor',faceY:0,escape:[at(s*2,4),at(s*2,-2)]});
   const posts=bridge?[[side*.46,7]]:[[side*1.25,7],[-side*1.55,11],[side*1.55,16],[-side*.65,20]];
   posts.forEach(([u,d],slot)=>{
    const p=at(u,d+.68),group='vc-barrier';
    L.covers.push({...at(u,d),scene:i,slot,shared:slot===0,kind:'barrier',group,rot:Math.atan2(-fx,-fz)});
    L.enemySpots.push({...p,scene:i,shared:slot===0,id:'cross-'+i+'-'+slot,faceY:Math.atan2(-fx,-fz),peekSide:-Math.sign(u),peekX:p.x,peekZ:p.z,group,place:name});
   });
   if(i<8)L.transitions.push({from:i,to:i+1,kind:'walk',label:j===2?legs[leg+1][3]:label,straight:j!==2,transfer:j===2,
    exit:at(0,span-1),corner:at(0,span),entry:at(0,span),y0:y,y1:j===2?legs[leg+1][2]:y,route:[at(0,span-.5,1.62)]});
  }
 }
 L.spots=L.enemySpots.concat(L.civSpots);L.railCtrl=L.transitions.map(t=>t.corner);
 return L;
}
