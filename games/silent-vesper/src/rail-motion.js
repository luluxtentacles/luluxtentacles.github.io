// Keep all heading samples in a single continuous angular coordinate system.
// A centered window filters tiny navigation zigzags and anticipates corners.
const TAU=2*Math.PI;
const unwrap=(a,b)=>a+Math.round((b-a)/TAU)*TAU;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export function railHeading(points,cum,fromDir,toDir){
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
  const angles=tangents.map((a,i)=>{
    const t=i/n,f=smooth(t/.23),g=smooth((t-.70)/.30);
    return (first+(a-first)*f)*(1-g)+end*g;
  });
  const grades=angles.map((_,i)=>{
    const d=i/n*len,a=sample(d-1.2),b=sample(d+3.6);
    return Math.max(-.23,Math.min(.18,Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z))*.54));
  });
  return {angles,pitch0,pitch1,grades};
}
export function sampleHeading(rail,t){
  const f=Math.min(1,Math.max(0,t))*(rail.angles.length-1),i=Math.min(rail.angles.length-2,Math.floor(f)),u=f-i;
  const yaw=rail.angles[i]+(rail.angles[i+1]-rail.angles[i])*u;
  const grade=rail.grades?rail.grades[i]*(1-u)+rail.grades[i+1]*u:0;
  const pitch=grade*smooth(t/.18)*(1-smooth((t-.74)/.26))+rail.pitch0*(1-smooth(t/.23))+rail.pitch1*smooth((t-.70)/.30);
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
 const speed=kind.includes('escalator')?3.15:climb?4.15:7.15;
 return Math.max(.75,length/(speed*.84));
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
