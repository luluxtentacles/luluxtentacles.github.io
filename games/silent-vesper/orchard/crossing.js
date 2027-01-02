// SGWorld 6_9. Keep the Mosque Street survey and cross at street level.
export function crossing(L){
 const [ox,oz]=L.street.points[0];
 const local=(x,z,y=0)=>({x:x-ox,z:z-oz,y});
 for(const k of ['fronts','enemySpots','civSpots','covers'])L[k]=L[k].filter(p=>p.scene<3);
 L.scenes.length=L.areas.length=3;L.transitions.length=2;
 L.street={...L.street,stages:['Mosque Street','New Bridge Road','Chinatown MRT']};
 L.crossing=true;
 // The first and second deck positions use separate native spans.
 const holds=[[-932,945],[-944,959],[-956,973],[-968,987]];
 for(let j=0;j<3;j++){
  const i=j+3,[x,z]=holds[j],span=Math.hypot(12,14),dx=-12/span,dz=14/span;
  const at=(u,d,y=0)=>local(x+dx*d-dz*u,z+dz*d+dx*u,y);
  const name=['New Bridge Road · Corner','Overpass · Approach','Pagoda Street · Crossing'][j];
  const s={dx,dz,width:14,span,floor:0,clearance:[10,10],cam:at(-1.6,0,1.62),look:at(0,15,3.1),
   entries:[-2,2,0].map(u=>({...at(u,span-.3),kind:'back'}))};
  if(j){
   const [cx,cz,angle]=j===1?[-963.21,968.90,-3.07]:[-973.104,992.847,.86];
   const sign=Math.sign((x-cx)*Math.cos(angle)-(z-cz)*Math.sin(angle));
   s.upper={...local(cx+sign*1.05*Math.cos(angle),cz-sign*1.05*Math.sin(angle),5.61),side:sign,overpass:true};
   const [bx,bz,rot]=j===1?[-964.317,973.020,2.448]:[-970.081,995.449,.86];
   const side=Math.sign((x-bx)*Math.cos(rot)-(z-bz)*Math.sin(rot));
   s.partner={...local(bx+side*Math.cos(rot),bz-side*Math.sin(rot),5.61),side,overpass:true};
  }
  L.scenes.push(s);L.areas.push({scene:i,name,floorY:0,theme:'plaza'});
  [[-1.6,7],[2.8,10],[-3,13],[.6,16]].forEach(([u,d],slot)=>{
   const p=at(u,d+.7),meta={scene:i,shared:!slot,group:'vc-barrier'};
   L.covers.push({...at(u,d),...meta,slot,kind:'barrier',rot:Math.atan2(-dx,-dz)});
   L.enemySpots.push({...p,...meta,id:'road-'+i+'-'+slot,faceY:Math.atan2(-dx,-dz),peekSide:-Math.sign(u),peekX:p.x,peekZ:p.z,place:name});
  });
 }
 // The last stop has no wave. Face the mapped MRT entrance from the pavement.
 const gate=local(-944.93,1008.37,1.65),cam=local(-952,1002.4,1.62);
 L.scenes.push({cam,look:gate,dx:.76,dz:.65,span:10,clearance:[6,6],width:10,entries:[],exitOnly:true,floor:0});
 L.areas.push({scene:6,name:'Chinatown MRT · Exit A',floorY:0,theme:'plaza'});
 L.floors=L.scenes.map(()=>0);
 for(let i=2;i<6;i++){
  const s=L.scenes[i],next=L.scenes[i+1];
  const route=i===5?[local(-962,978,1.62),local(-967,985,1.62),local(-970,991,1.62),local(-960,999,1.62)]:
   i===2?[local(-923,949,1.62),local(-928,946,1.62)]:[{x:s.cam.x+s.dx*3-s.dz*1.55,z:s.cam.z+s.dz*3+s.dx*1.55,y:1.62},{x:s.cam.x+s.dx*11-s.dz*1.55,z:s.cam.z+s.dz*11+s.dx*1.55,y:1.62}];
  L.transitions.push({from:i,to:i+1,kind:'walk',label:L.areas[i+1].name,straight:i===3||i===4,exit:route[0],corner:route.at(-1),entry:next.cam,y0:0,y1:0,route,streetPath:i>=3});
 }
 L.spots=L.enemySpots.concat(L.civSpots);L.railCtrl=L.transitions.map(t=>t.corner);
 return L;
}
