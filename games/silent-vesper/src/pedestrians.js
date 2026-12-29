// Local routes use the same metre scale as SGWorld. A walker always has
// a lane, an individual pace and a valid escape on its current floor.
const point=c=>({x:c.x,y:c.y||0,z:c.z});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function assignPedestrians(wave,chars){
 const L=wave.arcadeLayout;
 let index=0;
 for(const c of chars){
  if(c.role!=='civilian')continue;
  const i=index++,side=Math.sign(c.x)||1;
  let a=point(c),b,street=false;
  if(wave.watch==='street'){
   street=true;
   const lane=(i>>1)%2;
   c.x=side*(lane?11.24:9.95);
   a={x:c.x,y:.15,z:-62};b={...a,z:3};
   c.y=.15;
  }else if(wave.watch==='gallery'){
   a.x=c.homeX-1.02;b={...a,x:c.homeX+.85};
  }else if(L?.train){
   const room=L.rooms[c.arcadeScene];if(!room)continue;
   c.x=side*.69;
   a=point(c);b={...a,z:Math.min(room.center.z+8.1,c.z+2.7)};
  }else if(L?.ion&&c.shopEscape?.length){
   if(L.bay&&!L.helix){
    c.x=side*6.62;c.y=.14;
    const z=L.scenes[c.arcadeScene].cam.z;
    c.shopEscape=[{x:c.x,y:c.y,z:z+4}];a=point(c);
   }
   const goal=c.shopEscape[0];
   const t=Math.min(.85,5/Math.max(.01,Math.hypot(goal.x-a.x,goal.z-a.z)));
   b={x:a.x+(goal.x-a.x)*t,y:a.y,z:a.z+(goal.z-a.z)*t};
  }else continue;
  const len=Math.hypot(b.x-a.x,b.z-a.z);
  if(len<.1)continue;
  const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  const dir=street?((i>>1)%2?1:-1):1;
  c.walk=null;c.off=c.lateral=0;c.activity=null;c.pose='stand';
  c.homeX=c.x;c.homeZ=c.z;
  const k=(i*.618+.13)%1;
  c.ped={a,dx,dz,len,dir,street,pos:clamp((c.x-a.x)*dx+(c.z-a.z)*dz,0,len),
    pace:(wave.watch==='gallery'||c.place==='shop'?.86:1)+k*.54,speed:0,wait:k*.35};
  c.faceY=c.rigYaw=Math.atan2(dx*dir,dz*dir);
  c.motionPos=point(c);
  if(c.rig){c.rig.root.position.set(c.x,c.y,c.z);c.rig.root.rotation.y=c.faceY}
 }
}
export function stepPedestrian(c,dt,chars){
 const p=c.ped;
 if(p.street&&Math.abs(c.x-p.a.x)>.001){
  const gap=p.a.x-c.x;
  c.faceY=Math.sign(gap)*Math.PI/2;c.x+=clamp(gap,-dt*p.pace,dt*p.pace);return;
 }
 if(p.wait>0){p.wait-=dt;return}
 const heading=Math.atan2(p.dx*p.dir,p.dz*p.dir);
 const delta=Math.atan2(Math.sin(heading-c.faceY),Math.cos(heading-c.faceY));
 c.faceY+=clamp(delta,-4*dt,4*dt);
 if(Math.abs(delta)>.2)return;
 let want=p.pace;
 // Give slower walkers space before taking the next stride.
 for(const o of chars){
  if(o===c||!o.ped||o.down||o.escaped||Math.abs(o.y-c.y)>.55)continue;
  const x=o.x-c.x,z=o.z-c.z,d=(x*p.dx+z*p.dz)*p.dir;
  if(d>0&&d<1.55&&Math.abs(x*p.dz-z*p.dx)<.55)want=Math.min(want,Math.max(0,(d-.58)*1.7));
 }
 p.speed+=clamp(want-p.speed,-3.2*dt,1.9*dt);
 p.pos=clamp(p.pos+p.speed*dt*p.dir,0,p.len);
 c.x=p.a.x+p.dx*p.pos;c.z=p.a.z+p.dz*p.pos;
 if(p.dir>0?p.pos>=p.len:p.pos<=0){
  p.dir*=-1;p.speed=0;p.wait=.4+Math.random()*1.3;
  if(p.street){
   // Change direction in the opposing pedestrian lane, within the kerbs.
   p.a.x=Math.sign(c.x)*(p.dir>0?11.24:9.95);
  }
 }
}
export function pavementEscape(c,gz){
 const sign=c.z>=gz?1:-1;
 return {mode:'edge',path:[point(c),{x:c.x,y:c.y,z:sign>0?40:-80}]};
}
