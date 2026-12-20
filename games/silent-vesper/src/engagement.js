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
  for(const d of [2.35,2.75,3.15,3.65,4.25,4.95,5.55,6.25,7.1,8.1])for(const l of [0,.55,-.55,1.1,-1.1,1.65,-1.65])points.push({x:cam.x+frame.f.x/h*d+frame.r.x*l,z:cam.z+frame.f.z/h*d+frame.r.z*l});
  return points;
}

export const SHOTGUN_RUSHER_HP=5;
export const SHOTGUN_COOLDOWN=2.0;
// Encounter logic uses a selected, visible approach point, not a premature
// range check. An arrival is immediately ready unless the pump is cycling.
export function rushArrived(actor,goal,tolerance=.16){
  return !!goal&&Math.hypot(actor.x-goal.x,(actor.y||0)-(goal.y||0),actor.z-goal.z)<=tolerance;
}

// Distinct habits are seeded per encounter; no shared idle/peek timer.
export const SNIPER_HABITS = Object.freeze({
  sentry: {idle:'IdleLook', rate:.82, wait:[2.4,4.8], hide:[1.0,1.7], show:[2.6,4.0], peek:'high', speed:.83, fuse:1.08},
  patrol: {idle:'IdleCheck', rate:1.04, wait:[1.1,3.0], hide:[.4,.9], show:[2.1,3.3], peek:'lean', speed:1.15, fuse:.94},
  cautious: {idle:'IdleCheck', rate:.69, wait:[2.8,5.2], hide:[1.6,2.8], show:[1.4,2.6], peek:'low', speed:.65, fuse:1.24},
  aggressive: {idle:'Idle', rate:1.15, wait:[.45,1.9], hide:[.24,.65], show:[3.3,4.7], peek:'lean', speed:1.32, fuse:.72},
  lookout: {idle:'IdleTalk', rate:.91, wait:[1.8,3.5], hide:[.65,1.25], show:[2.7,3.7], peek:'high', speed:.94, fuse:1.0},
});
export function sniperHabit(actor){return SNIPER_HABITS[actor?.sniperHabit]||null;}
export function habitTime(range, rand=Math.random){return range[0]+(range[1]-range[0])*rand();}
// Split a shared lane into personal patrols, preserving spawn positions and
// a gap between adjacent walkers. Longer empty lanes allow longer routes.
export function splitSniperPatrols(chars, groups) {
  for(const [key,g] of Object.entries(groups)){
    const members=chars.filter(c=>c.walk===key&&c.isTarget&&c.role!=='contract'&&!(c.role==='boss'&&c.bossBattle))
      .sort((a,b)=>(a.off||0)-(b.off||0));
    if(!members.length)continue;
    const positions=members.map(c=>g.pos+(c.off||0));
    for(let i=0;i<members.length;i++){
      const c=members[i], pos=positions[i], h=sniperHabit(c)||SNIPER_HABITS.patrol;
      const min=Math.min(pos,Math.max(g.min+(c.off||0),i? (positions[i-1]+pos)/2+.35:-Infinity));
      const max=Math.max(pos,Math.min(g.max+(c.off||0),i<members.length-1?(positions[i+1]+pos)/2-.35:Infinity));
      const name=key+':solo:'+i;
      groups[name]={...g,pos,min,max,speed:g.speed*h.speed,dir:i%2?-g.dir:g.dir,
        pause:((c.phase||0)*.7+i*.47)%1.9,habits:h,person:true};
      c.walk=name;c.off=0;
    }
    if(!chars.some(c=>c.walk===key))delete groups[key];
  }
}
// Controlled descent: ease into motion, a constant-speed middle, decelerate
// into the landing. The distance curve never reverses or steps at touchdown.
export function rappelProgress(t){
  t=Math.max(0,Math.min(1,t));
  const ramp=.18, norm=1-ramp;
  if(t<ramp)return t*t/(2*ramp*norm);
  if(t>1-ramp)return 1-(1-t)*(1-t)/(2*ramp*norm);
  return (t-ramp*.5)/norm;
}

export const HIT_STAGGER_SECONDS=.2;
export function addHitStagger(actor,projectiles=1){
  actor.staggerT=(actor.staggerT||0)+HIT_STAGGER_SECONDS*Math.max(1,projectiles);
  return actor.staggerT;
}
export function markProximity(origin,dir,actor,extra=.34){
  const x=actor.x-origin.x,z=actor.z-origin.z,base=actor.y||0,h=actor.height||1.8;
  for(const f of [.22,.42,.62,.82,.96]){
    const y=base+h*f-origin.y,t=x*dir.x+y*dir.y+z*dir.z;
    if(t>.5&&t<800&&Math.hypot(x-t*dir.x,y-t*dir.y,z-t*dir.z)<extra+.25)return true;
  }
  return false;
}
