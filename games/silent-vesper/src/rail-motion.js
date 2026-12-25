// Keep all heading samples in a single continuous angular coordinate system.
// A centered window filters tiny navigation zigzags and anticipates corners.
const TAU=2*Math.PI;
const unwrap=(a,b)=>a+Math.round((b-a)/TAU)*TAU;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function railHeading(points,cum,fromDir,toDir,opts={}){
  const len=cum.at(-1)||1,n=Math.max(20,Math.ceil(len*2));
  function sample(d){
    d=Math.max(0,Math.min(len,d));
    let i=0;while(i<points.length-2&&d>cum[i+1])i++;
    const a=points[i],b=points[i+1],t=(d-cum[i])/Math.max(.0001,cum[i+1]-cum[i]);
    return {x:a.x+(b.x-a.x)*t,y:(a.y||0)+((b.y||0)-(a.y||0))*t,z:a.z+(b.z-a.z)*t};
  }
  const first=Math.atan2(fromDir.z,fromDir.x),last=Math.atan2(toDir.z,toDir.x);
  const pitch0=Math.atan2(fromDir.y,Math.hypot(fromDir.x,fromDir.z)),pitch1=Math.atan2(toDir.y,Math.hypot(toDir.x,toDir.z));
  let prev=first;
  const tangents=Array.from({length:n+1},(_,i)=>{
    const d=i/n*len,a=sample(d-2.4),b=sample(d+3.2);
    const raw=Math.hypot(b.x-a.x,b.z-a.z)>.01?Math.atan2(b.z-a.z,b.x-a.x):prev;
    prev=unwrap(raw,prev);return prev;
  });
  const end=unwrap(last,tangents.at(-1));
  // Turn out of the source look and into the destination look by DISTANCE
  // walked, not by a share of the whole rail: long approaches keep their
  // heading until the final metres instead of swivelling early (e.g. facing
  // the chase view while still walking up to the car).
  const startDist=Math.max(.4,opts.startDist??2.2),endDist=Math.max(.4,opts.endDist??2.0);
  const startF=Math.max(.02,Math.min(.42,startDist/len));
  const endF=Math.min(.97,Math.max(startF+.03,1-endDist/len));
  const angles=tangents.map((a,i)=>{
    const t=i/n,f=smooth(t/startF),g=smooth((t-endF)/(1-endF));
    return (first+(a-first)*f)*(1-g)+end*g;
  });
  const grades=angles.map((_,i)=>{
    const d=i/n*len,a=sample(d-1.2),b=sample(d+3.6);
    return Math.max(-.23,Math.min(.18,Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z))*.54));
  });
  return {angles,pitch0,pitch1,grades,startF,endF};
}
export function sampleHeading(rail,t){
  const f=Math.min(1,Math.max(0,t))*(rail.angles.length-1),i=Math.min(rail.angles.length-2,Math.floor(f)),u=f-i;
  const yaw=rail.angles[i]+(rail.angles[i+1]-rail.angles[i])*u;
  const startF=rail.startF??.23,endF=rail.endF??.70;
  const grade=rail.grades?rail.grades[i]*(1-u)+rail.grades[i+1]*u:0;
  const pitch=grade*smooth(t/Math.max(.02,startF))*(1-smooth((t-endF)/Math.max(.02,1-endF)))+rail.pitch0*(1-smooth(t/Math.max(.02,startF)))+rail.pitch1*smooth((t-endF)/Math.max(.02,1-endF));
  return {yaw,pitch};
}

// Distance-based rail timing: accelerate, cruise, brake. Unlike quadratic
// easing, most of the walk is at the same speed regardless of path length.
export function railProgress(t,r=.16){
 t=Math.max(0,Math.min(1,t));r=Math.max(.01,Math.min(.49,r));
 if(t<r)return t*t/(2*r*(1-r));
 if(t>1-r)return 1-(1-t)**2/(2*r*(1-r));
 return (t-r/2)/(1-r);
}
export function railTravelDuration(length,kind='',climb=false){
 const speed=kind.includes('escalator')?4.6:climb?6.1:10.2;
 return Math.max(.57,length/(speed*.84));
}
export function carStopProgress(t){
 const q=Math.max(0,Math.min(1,t/.48));
 // Smooth braking, with zero acceleration at both endpoints.
 return {distanceFraction:2*q-2*q**3+q**4,speed:1-smooth(q),merge:smooth(q),walk:Math.max(0,Math.min(1,(t-.48)/.52))};
}
// Board first, then pull out from the shoulder. All motion uses the same
// timeline so the cabin and eye remain aligned while the road accelerates.
export function pullAway(t){
 return {board:smooth(t/.29),offset:5.1*(1-smooth((t-.32)/.62)),speed:smooth((t-.30)/.70),gap:168*(1-smooth((t-.34)/.86))};
}


// Build a car-stop exit on the side the player sees as RIGHT, then continue
// forward along the shoulder before turning gently into the building approach.
// The road direction can reverse; this keeps the exit on the actual open door.
export function roadsideCarExitPlan(start,direction) {
  let fx=Number(direction?.x)||0, fz=Number(direction?.z)||0;
  const length=Math.hypot(fx,fz)||1;
  fx/=length;fz/=length;
  const rx=-fz,rz=fx;
  const park=[
    start.x+rx*6.6+fx*1.0,
    start.y,
    start.z+rz*6.6+fz*1.0,
  ];
  const at=(side,advance,y=1.65)=>[
    park[0]+rx*side+fx*advance,
    y,
    park[2]+rz*side+fz*advance,
  ];
  const points=[
    park,
    at(2.15,0),
    at(2.4,2.0),
    at(2.4,7.2),
    at(4.0,9.6),
    at(6.7,11.0),
  ];
  return {
    park,points,
    right:{x:rx,z:rz},
    forward:{x:fx,z:fz},
    yaw:Math.atan2(-fx,-fz),
    pavementCenter:at(6.0,6.0,0),
    entrance:points.at(-1),
  };
}
