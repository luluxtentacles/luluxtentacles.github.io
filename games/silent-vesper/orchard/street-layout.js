import {architecturePosts,streetAnchors} from './architecture-posts.js?v=sv205';
import {blocks,frames} from './blocks.js?v=sv200';
import {samples} from './storefronts.js?v=sv200';

export function fillStreet(L,b){
 const [x0,z0]=b.points[0],xs=b.points.map(p=>p[0]-x0),zs=b.points.map(p=>p[1]-z0);
 const key=Object.keys(blocks).find(k=>blocks[k]===b||blocks[k].name===b.name),survey=samples[key];
 Object.assign(L,{street:b,name:b.name,fronts:[],bounds:{xMin:Math.min(...xs)-15,xMax:Math.max(...xs)+15,zMin:Math.min(...zs)-15,zMax:Math.max(...zs)+15}});
 L.zNear=L.bounds.zMax;L.zFar=L.bounds.zMin;
 for(const [i,f] of frames(b).entries()){
  const {at,dx,dz,span,width,yaw}=f,side=key==='chinatown'&&i<3?1:i%2?1:-1,edge=width/2;
  const name=b.stages[Math.floor(i/3)]+' · '+['Approach','Advance','Exit'][i%3];
  const sc={cam:at(side*.85,0,1.62),look:at(0,14,1.45),dx,dz,span,width,
   advance:i%3===1||key==='chinatown'&&i<3||key==='haji'&&i!==6&&span>23?{cam:at(side*1.35,4.4,1.62),look:at(0,16,1.45)}:null,
   entries:[at(-edge,span-.8),at(edge,span-.8),at(0,span)]};
  L.scenes.push(sc);L.areas.push({name,scene:i,floorY:0,theme:'plaza'});
  const column=architecturePosts(key,i,f,L,sc);
  const doors=[];sc.clearance=[edge+2,edge+2];
  for(const s of [-1,1]){
   const lane=s*(edge+.45);
   L.civSpots.push({...at(lane,Math.min(span*.76,10+s*1.6)),scene:i,id:'guest-'+i+'-'+s,place:name,group:'visitor',faceY:yaw-s*1.57,escape:[at(lane,4),at(lane,-2),at(lane,-6)]});
   const hit=survey[i][s<0?0:1].slice().reverse().find(a=>a&&s*(-dz*a[2]+dx*a[3])<-.7&&(sc.cam.x+x0-a[0])*a[2]+(sc.cam.z+z0-a[1])*a[3]>1.5&&a[5]*span>12);
   if(!hit)continue;
   const [x,z,nx,nz,top,t]=hit,p={x:x-x0,z:z-z0,y:0,yaw:Math.atan2(nx,nz)};
   const h={x,z,nx,nz,y:0,w:3.9,h:3.05,scene:i,p,s};
   L.fronts.push(h);doors.push(h);
   sc.clearance[s<0?0:1]=Math.abs((p.z-sc.cam.z)*dx-(p.x-sc.cam.x)*dz)+.38;
   // Approach from the recessed side of the opening, leaving a clear exit beside the display.
   const sign=Math.sign(dx*nz-dz*nx);
   sc.entries[doors.length-1]={x:p.x-nx*1.25+sign*nz*1.4,z:p.z-nz*1.25-sign*nx*1.4,y:0,kind:'shop'};
   if(!sc.upper&&top>7.4&&t*span>17){
    const roof=key!=="chinatown"&&top<10.4&&top/(span*t)<.36&&i%3!==2;
    const y=roof?top:3.47;
    if(!roof)L.fronts.push({...h,p:{...p,y},y,h:3.65,balcony:key==='chinatown'&&i>=3&&i<=5});
    const inset=roof?.75:key==='quay'?-.175:-.04;
    sc.upper={x:p.x-inset*nx,z:p.z-inset*nz,y,roof,side:s,yaw:p.yaw};
    sc.look.y=roof?2.95:2.05;if(sc.advance)sc.advance.look.y=sc.look.y;
   }
  }
  // Keep a clear shoulder on the road side of each arcade.
  const depth=Math.min(span-1.8,23),w=Math.min(edge-.42,4.7,span<16?2.6:5);
  const posts=[[side*1.35,6.55],[-side*w,Math.max(9.05,depth*.55)],[side*w*.86,depth*.79],[-side*w*.45,depth]];
  if(i%3===1||key==='chinatown'&&i<3)posts.push([-side*(w+.75),depth*.87],[side*(w+.78),depth]);
  posts.forEach(([u,d],j)=>{
   const occludedShop=key==='haji'||key==='chinatown'||key==='purvis';
   const door=!occludedShop&&j===3&&span>16&&doors.at(-1);
   const natural=!!column&&j===1;
   if(natural){u=column.u;d=column.d;const k=u<0?0:1;sc.clearance[k]=Math.max(sc.clearance[k],Math.abs(u)+.85)}
   const stack=natural||(!door&&!column&&j===1&&span>22&&!doors.length),shared=j===0,group=stack?'vc-pillar':'vc-barrier';
   const c=door?{...door.p,x:door.p.x+door.nx*.65,z:door.p.z+door.nz*.65}:at(u,d);
   const p=natural?at(u+u*.36/d,d+.69):door?{x:door.p.x+door.nx*.155,z:door.p.z+door.nz*.155,y:0}:at(u,d+(stack?.93:.65));
   const peek=stack?at(u-Math.sign(u)*1.1,d+.93):p;
   L.covers.push({...c,natural,hw:natural?column.w/2:undefined,scene:i,slot:j,shop:!!door,rot:door?door.p.yaw:yaw,stack,shared,kind:stack?'pillar':'barrier',group});
   L.enemySpots.push({...p,natural,scene:i,shop:!!door,id:'street-'+i+'-'+j,faceY:Math.atan2(sc.cam.x-p.x,sc.cam.z-p.z),peekSide:-Math.sign(u),peekX:peek.x,peekZ:peek.z,shared,group,place:name});
  });
  streetAnchors(key,i,f,sc);
  if((i===3||i===6)&&!sc.column){
   const prev=L.scenes[i-1],bend=Math.sign(prev.dx*dz-prev.dz*dx)||1;
   sc.cam=at((key==='quay'||key==='haji'&&i===6?0:bend*Math.min(edge-1,2.8)),.6,1.62);
   sc.look=at(bend*.55,15,sc.look.y);
  }
  if(i<8)L.transitions.push({from:i,to:i+1,kind:'walk',label:b.stages[Math.floor((i+1)/3)],straight:i%3!==2,exit:at(0,span*.68),corner:at(0,span),entry:at(0,span),y0:0,y1:0,route:[at(0,span*.68,1.62),at(0,span-.6,1.62)]});
 }
 L.spots=L.enemySpots.concat(L.civSpots);L.railCtrl=L.transitions.map(t=>t.corner);
 return L;
}
