// Camera-relative encounter placement. Use the entire character silhouette,
// including the gun and a little movement allowance, not just its feet.
export function rushViews(cam, look, side, amp, rise, fov, aspect) {
  const dx=look.x-cam.x,dy=look.y-cam.y,dz=look.z-cam.z;
  const h=Math.hypot(dx,dz)||1, n=Math.hypot(h,dy)||1;
  const f={x:dx/n,y:dy/n,z:dz/n},r={x:-dz/h,y:0,z:dx/h};
  const u={x:-f.y*r.z,y:f.x*r.z-f.z*r.x,z:f.y*r.x};
  const tan=Math.tan(fov*Math.PI/360);
  return {f,r,u,tan,aspect:Math.max(.25,aspect),views:[0,.32,1].map(k=>{
    const lat=k===0?0:side*amp*(k-.32), y=k===0?0:rise*(k-.2);
    return {x:cam.x+r.x*lat,y:cam.y+y,z:cam.z+r.z*lat};
  })};
}
export function rushInFrame(frame, actor, margin=.86) {
  const {f,r,u,tan,aspect,views}=frame;
  for(const v of views)for(const h of [.12,1.02,actor.height||1.8])for(const lateral of [-.48,.48]){
    const dx=actor.x+r.x*lateral-v.x, dy=(actor.y||0)+h-v.y,dz=actor.z+r.z*lateral-v.z;
    const depth=dx*f.x+dy*f.y+dz*f.z;
    if(depth<=.65||Math.abs(dx*r.x+dz*r.z)>depth*tan*aspect*margin||Math.abs(dx*u.x+dy*u.y+dz*u.z)>depth*tan*margin)return false;
  }
  return true;
}
export function rushDestinations(cam, frame) {
  const h=Math.hypot(frame.f.x,frame.f.z)||1;
  const points=[];
  // Narrow portrait devices require a little more distance than desktop.
  for(const d of [4.35,4.95,5.55,6.25,7.1,8.1])for(const l of [0,.55,-.55,1.1,-1.1,1.65,-1.65])points.push({x:cam.x+frame.f.x/h*d+frame.r.x*l,z:cam.z+frame.f.z/h*d+frame.r.z*l});
  return points;
}
