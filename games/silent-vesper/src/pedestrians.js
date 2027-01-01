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
   if(L.bay&&!L.helix&&!L.street){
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
  if(street){
   const p=c.ped;
   p.rest=i%8===1 || i%8===6;
   p.pauseIn=i%3===0?3+8*k:Infinity;
   if(p.rest){
    c.x=c.homeX=p.a.x=side*11.98;
    c.faceY=c.rigYaw=-side*(1.1+k);
    c.activity=['phone','look','pause'][i%3];
   }
   fadePedestrian(c);
  }
  c.motionPos=point(c);
  if(c.rig){c.rig.root.position.set(c.x,c.y,c.z);c.rig.root.rotation.y=c.faceY}
 }
}
export function stepPedestrian(c,dt,chars){
 const p=c.ped;
 if(p.street){
  if(p.rest)return;
  p.pauseIn-=dt;
  if(p.pauseIn<=0){
   p.wait=2+Math.random()*4;p.pauseIn=12+Math.random()*15;
   c.activity=Math.random()<.5?'look':'phone';p.speed=0;
  }else if(p.wait<=0)c.activity=null;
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
  if(p.street){
   // Re-enter the same lane while fully faded. Reset stride history too.
   const start=p.dir>0?0:p.len;
   if(chars.some(o=>o!==c&&!o.escaped&&Math.abs(o.x-c.x)<.55&&Math.abs(o.z-(p.a.z+start))<2))return;
   p.pos=start;c.z=p.a.z+start;c.motionPos=point(c);return;
  }
  p.dir*=-1;p.speed=0;p.wait=.4+Math.random()*1.3;

 }
}
export function pavementEscape(c,gz){
 const sign=c.z>=gz?1:-1;
 return {mode:'edge',path:[point(c),{x:c.x,y:c.y,z:sign>0?40:-80}]};
}

// Clone only while fading. The cast reuses materials between rigs.
export function fadePedestrian(c){
 const p=c.ped;
 if(!p?.street||!c.rig)return;
 const t=clamp(Math.min(c.z+62,3-c.z)/4,0,1);
 const alpha=t*t*(3-2*t);
 if(alpha===1){
  if(p.fade){
   for(const [mesh,original,list] of p.fade){
    mesh.material=original;for(const m of list)m.dispose();
   }
   p.fade=null;
  }
  return;
 }
 if(!p.fade){
  p.fade=[];
  c.rig.root.traverse(mesh=>{
   if(!mesh.isMesh||!mesh.material||!mesh.visible)return;
   const original=mesh.material;
   const list=[original].flat().map(m=>{
    const copy=m.clone();copy.transparent=true;copy.depthWrite=false;
    copy.alphaTest=0;return copy;
   });
   p.fade.push([mesh,original,list]);mesh.material=Array.isArray(original)?list:list[0];
  });
 }
 for(const [,original,list] of p.fade)list.forEach((m,i)=>m.opacity=alpha*(Array.isArray(original)?original[i]:original).opacity);
}
