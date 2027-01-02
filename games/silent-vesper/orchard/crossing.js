// SGWorld 6_9. Native stair origins and bearings, two flights per side.
export const exitStair={x:-964.7,z:1007.39,yaw:-.706};
export function crossing(L){
 const [ox,oz]=L.street.points[0];
 const stairs=(x,z,a)=>[[11.5,0],[11.1,0],[6.9,2.8],[5.7,2.8],[1.5,5.61],[.3,5.61]].map(([d,y])=>({
  x:x-ox+d*Math.sin(a),z:z-oz+d*Math.cos(a),y:y+1.62
 }));
 const up=stairs(-990.03,973.16,2.431),down=stairs(exitStair.x,exitStair.z,exitStair.yaw).reverse();
 // The centre landing jogs 2.59 m between parallel spans. Keep each
 // combat view along the local rail axis, including the exit approach.
 const spanPoint=(x,z,d)=>[x+d*Math.sin(.86),z+d*Math.cos(.86)];
 const first=d=>spanPoint(-983.9,980.14,d),second=d=>spanPoint(-968.57,996.75,d);
 const decks=[[first(-7.2),first(10.5)],[second(-11.95),second(0)],[second(0),second(11.95)]];
 const legs=[
  [[-936,923],[-977,972],0,'Eu Tong Sen Street'],
  [first(-7.2),second(11.95),5.61,'New Bridge Road · Overpass'],
  [[-981.5,1012.9],[-1019.65,1056.36],0,'New Bridge Road']
 ];
 Object.assign(L,{crossing:true,fronts:[],areas:[],scenes:[],enemySpots:[],civSpots:[],covers:[],transitions:[],
  street:{...L.street,stages:legs.map(l=>l[3])},bounds:{xMin:-185,xMax:15,zMin:-90,zMax:85},zNear:85,zFar:-90});
 for(const [leg,[a,b,y,label]] of legs.entries()){
  const bridge=leg===1;
  for(let j=0;j<3;j++){
   const [[x,z],[bx,bz]]=bridge?decks[j]:[a,b];
   const len=Math.hypot(bx-x,bz-z),fx=(bx-x)/len,fz=(bz-z)/len;
   const i=leg*3+j,span=bridge?len:len/3,start=bridge?0:span*j,at=(u,d,h=0)=>({x:x-ox+fx*(start+d)-fz*u,z:z-oz+fz*(start+d)+fx*u,y:y+h});
   const width=bridge?2.68:leg?5:7,side=j%2?-1:1,name=label+' · '+['Approach','Advance','Exit'][j];
   const sc={dx:fx,dz:fz,span,width,clearance:[width/2,width/2],floor:y,cam:at(0,0,1.62),look:at(0,12,1.4),
    entries:[-.35,.35,0].map(u=>({...at(u,span-.3),kind:'back'}))};
   L.floors[i]=y;L.scenes.push(sc);L.areas.push({name,scene:i,floorY:y,theme:'plaza'});
   if(!bridge)for(const s of [-1,1])L.civSpots.push({...at(s*2,11),scene:i,id:'guest-'+i+'-'+s,place:name,group:'visitor',faceY:0,escape:[at(s*2,4),at(s*2,-2)]});
   const posts=bridge?[[.69,8]]:[[side*1.25,7],[-side*1.55,11],[side*1.55,14.6],[-side*.65,Math.min(span-1,20)]];
   posts.forEach(([u,d],slot)=>{
    const p=at(u,d+.68),group='vc-barrier';
    L.covers.push({...at(u,d),scene:i,slot,shared:slot===0,kind:'barrier',group,rot:Math.atan2(-fx,-fz)});
    L.enemySpots.push({...p,scene:i,shared:slot===0,id:'cross-'+i+'-'+slot,faceY:Math.atan2(-fx,-fz),peekSide:-Math.sign(u),peekX:p.x,peekZ:p.z,group,place:name});
   });
   if(i<8)L.transitions.push({from:i,to:i+1,kind:bridge||i===2?'footbridge':'walk',label:j===2?legs[leg+1][3]:label,straight:j!==2,deckPath:bridge||i===2,stairs:j===2,
    exit:at(0,span-1),corner:at(0,span),entry:at(0,span),y0:y,y1:j===2?legs[leg+1][2]:y,route:i===2?[at(-1.5,2.15,1.62),at(0,5,1.62),at(0,10,1.62),at(3.5,13,1.62),...up,{x:-990.57-ox,z:974.4-oz,y:7.23}]:bridge&&i!==5?[
     at(-.55,1.5,1.62),at(-.55,3,1.62),at(-.55,7,1.62),at(-.55,9,1.62),at(0,span,1.62)
    ]:i===5?[
     at(-.55,1.5,1.62),at(-.55,3,1.62),at(-.55,7,1.62),at(-.55,9,1.62),at(0,span,1.62),{x:-963.9-ox,z:1008.1-oz,y:7.23},...down]:[at(0,span-.5,1.62)]});
  }
 }
 L.spots=L.enemySpots.concat(L.civSpots);L.railCtrl=L.transitions.map(t=>t.corner);
 return L;
}
