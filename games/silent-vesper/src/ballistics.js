// ---------- ballistics (pure) ----------
import * as THREE from 'three';
import { SHOT_SPEED, GRAVITY, WIND_F } from './config.js?v=sv176';

export function bulletAt(cam, dir, right, s, wind) {
  // Dead-straight arcade round: no gravity, no wind drift.
  return new THREE.Vector3(
    cam.x + dir.x * s,
    cam.y + dir.y * s,
    cam.z + dir.z * s
  );
}

export function groundImpactDistance(cam, dir) {
  if (dir.y >= -0.02) return null;
  let s = -cam.y / dir.y;
  for (let i = 0; i < 4; i++) {
    const t = s / SHOT_SPEED;
    const drop = 0.5 * GRAVITY * t * t;
    s = (cam.y - drop) / (-dir.y);
  }
  return s;
}

// Effective cover lip at the target's depth from the camera's eye. A barrier
// 0.95m in front of a distant raider projects its top lower on the raider's
// own vertical plane when the camera is above it (especially sniper roofs),
// so clipping at the physical cover height would block exposed bodies.
export function effectiveCoverTop(person, cam) {
  const baseY = person.y || 0;
  const coverH = person.coverTop > 0 ? person.coverTop : 0;
  if (!coverH || !cam) return coverH;
  const d = Math.max(0, Number.isFinite(person.coverFront) ? person.coverFront : 0.95);
  const D = Math.hypot((person.x || 0) - cam.x, (person.z || 0) - cam.z);
  if (D <= d + 0.25) return coverH;
  const k = D / (D - d);
  const apparentY = cam.y + (baseY + coverH - cam.y) * k;
  return Math.max(0, apparentY - baseY);
}

// Pursuit cars can be wrecked by wheels, body shots or the cabin/driver zone.
export function hitTestPerson(person, point, occluderTop) {
  const dx = point.x - person.x;
  const dz = point.z - person.z;
  const rr = Math.hypot(dx, dz);
  const baseY = person.y || 0;
  if(person.car||person.role==='car'){
    for(const w of person.wheels||[])if(!w.damaged&&Math.hypot(point.x-w.x,point.y-w.y,point.z-w.z)<=(w.r||.37))return 'wheel';
    const d=person.driverHit;
    if(d&&Math.hypot(point.x-d.x,point.y-d.y,point.z-d.z)<=(d.r||.25))return 'driver';
    const a=person.faceY||0,c=Math.cos(a),sn=Math.sin(a),lx=dx*c-dz*sn,lz=dx*sn+dz*c;
    const b=person.carBounds||{hw:.95,hd:2.15,lo:.32,hi:.96};const cabin=b.cabin||{hw:b.hw*.83,z0:-.9,z1:1.35,lo:b.hi,hi:b.hi+.57};
    const yy=point.y-baseY;return (Math.abs(lx)<=b.hw&&Math.abs(lz)<=b.hd&&yy>=b.lo&&yy<=b.hi)||(Math.abs(lx)<=cabin.hw&&lz>=cabin.z0&&lz<=cabin.z1&&yy>=cabin.lo&&yy<=cabin.hi)?'car':null;
  }
  const h = person.height || 1.8;
  const tucked = !!(person.hidden && person.coverHittable);
  if (tucked) {
    // Physically crouched behind low cover: anything below the cover lip is
    // shielded, but every revealed part of the body above it is hittable.
    // coverK blends from 0 (still upright, mid duck/pop) to 1 (fully tucked),
    // so a body caught while taking cover is not treated as a head-only target.
    const coverH = person.coverTop > 0 ? person.coverTop : 0;
    const shieldH = occluderTop == null ? coverH : Math.max(0, occluderTop);
    if (!coverH || point.y < baseY + shieldH) return null;
    const k = Math.max(0, Math.min(1, person.coverK == null ? 1 : person.coverK));
    const drop = Math.max(0.72 * (h / 1.8), h - coverH - 0.06) * k;
    const headY = baseY + h * 0.85 - drop;
    const headRx = 0.19 * h;
    const headRy = 0.17 * h;
    const dy = point.y - headY;
    if ((rr * rr) / (headRx * headRx) + (dy * dy) / (headRy * headRy) <= 1) return 'head';
    // Shoulders/torso/arms poking above the cover line also count as body hits.
    const bodyLo = Math.max(baseY + shieldH, baseY + h * 0.015 - drop);
    const bodyHi = baseY + h * 0.79 - drop;
    const bodyR = 0.17 * h;
    if (point.y >= bodyLo && point.y <= bodyHi && rr <= bodyR) return 'body';
    return null;
  }
  // Standing body/head hitboxes measured on the Quaternius rig.
  const headY = baseY + h * 0.85;
  const headRx = 0.19 * h;
  const headRy = 0.17 * h;
  const dyH = point.y - headY;
  if ((rr * rr) / (headRx * headRx) + (dyH * dyH) / (headRy * headRy) <= 1) return 'head';
  const bodyR = 0.15 * h;
  if (point.y > baseY + h * 0.015 && point.y < baseY + h * 0.79 && rr <= bodyR) return 'body';
  return null;
}

// Partial peeks expose only their posed upper body. Test the actual bone
// positions and reject a shot whose ray crosses the cover face.
export function peekCoverBlocks(cover, point, cam) {
  const dx=cover.coverX-cam.x,dz=cover.coverZ-cam.z,D=Math.hypot(dx,dz);
  if(D<cover.coverFront+0.1)return false;
  const ux=dx/D,uz=dz/D;
  const px=point.x-cam.x,pz=point.z-cam.z,depth=px*ux+pz*uz;
  if(depth<=D-cover.coverFront)return false;
  const t=(D-cover.coverFront)/depth;
  const lateral=(px*(-uz)+pz*ux)*t;
  const h=cam.y+(point.y-cam.y)*t-cover.coverY;
  return Math.abs(lateral)<cover.coverWidth && h>=0 && h<cover.coverTop;
}
export function partialPeekHit(peek,cam,dir) {
  const candidates=[];
  for(const [zone,center,radius] of [['head',peek.head,peek.headR],['body',peek.torso,peek.bodyR]]) {
    const x=center.x-cam.x,y=center.y-cam.y,z=center.z-cam.z;
    const along=x*dir.x+y*dir.y+z*dir.z;
    if(along<0.5||along>800)continue;
    const point={x:cam.x+dir.x*along,y:cam.y+dir.y*along,z:cam.z+dir.z*along};
    if(Math.hypot(point.x-center.x,point.y-center.y,point.z-center.z)>radius)continue;
    if(peekCoverBlocks(peek,point,cam))continue;
    const entry=rayCapsule(cam,dir,center,center,radius);
    if(entry!=null)candidates.push({zone,s:entry,point:bulletAt(cam,dir,null,entry,0)});
  }
  return candidates.sort((a,b)=>a.s-b.s)[0] || null;
}

// Cover props are boxes rotated about Y: { x, y, z, rot, hw, hd, h }, where y
// is the floor the prop sits on, hw/hd are half-extents along its local X/Z
// axes and h its height. Cast origin + dir * t (dir normalised) against them
// and return the nearest entry { t, box }, or null.
export function rayCastBoxes(boxes, origin, dir, maxT = 800) {
  if (!boxes || !boxes.length) return null;
  let best = null;
  for (const b of boxes) {
    const c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0);
    const rx = origin.x - b.x, rz = origin.z - b.z;
    const ox = rx * c - rz * s, oz = rx * s + rz * c, oy = origin.y - (b.y || 0);
    const ldx = dir.x * c - dir.z * s, ldz = dir.x * s + dir.z * c, ldy = dir.y;
    let t0 = 0, t1 = maxT, miss = false;
    for (const [o, d, lo, hi] of [[ox, ldx, -b.hw, b.hw], [oy, ldy, 0, b.h], [oz, ldz, -b.hd, b.hd]]) {
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) { miss = true; break; }
        continue;
      }
      let a = (lo - o) / d, z = (hi - o) / d;
      if (a > z) { const tmp = a; a = z; z = tmp; }
      if (a > t0) t0 = a;
      if (z < t1) t1 = z;
      if (t0 > t1) { miss = true; break; }
    }
    if (miss || t0 < 0 || t0 > maxT) continue;
    if (!best || t0 < best.t) best = { t: t0, box: b };
  }
  return best;
}

// True when a cover prop blocks the segment from a to b (enemy line of sight).
export function boxesBlockSegment(boxes, a, b) {
  if (!boxes || !boxes.length) return false;
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.05) return false;
  const dir = { x: dx / len, y: dy / len, z: dz / len };
  const hit = rayCastBoxes(boxes, a, dir, len);
  return !!hit && hit.t < len - 0.05;
}

function raySphere(cam,dir,sph,r){
 const x=sph.x-cam.x,y=sph.y-cam.y,z=sph.z-cam.z;
 const t=x*dir.x+y*dir.y+z*dir.z,disc=r*r-(x*x+y*y+z*z-t*t);
 return disc>=0&&t>0.5?t-Math.sqrt(disc):null;
}
// Exact ray entry into a rounded bone segment. Unlike projection onto the
// actor's centre plane, this follows limbs that extend out to either side.
export function rayCapsule(cam,dir,a,b,r){
  const abx=b.x-a.x,aby=b.y-a.y,abz=b.z-a.z;
  const ox=cam.x-a.x,oy=cam.y-a.y,oz=cam.z-a.z;
  const len2=abx*abx+aby*aby+abz*abz, hits=[];
  for(const c of [a,b]){
    const x=c.x-cam.x,y=c.y-cam.y,z=c.z-cam.z;
    const t=x*dir.x+y*dir.y+z*dir.z,disc=r*r-(x*x+y*y+z*z-t*t);
    if(disc>=0){const q=t-Math.sqrt(disc);if(q>=.5)hits.push(q);}
  }
  if(len2>1e-9){
    const bard=abx*dir.x+aby*dir.y+abz*dir.z,baoa=abx*ox+aby*oy+abz*oz;
    const A=len2-bard*bard,B=len2*(dir.x*ox+dir.y*oy+dir.z*oz)-baoa*bard;
    const C=len2*(ox*ox+oy*oy+oz*oz-r*r)-baoa*baoa,dis=B*B-A*C;
    if(A>1e-10&&dis>=0){const q=(-B-Math.sqrt(dis))/A,h=baoa+q*bard;if(q>=.5&&h>=0&&h<=len2)hits.push(q);}
  }
  const t=Math.min(...hits);return t<=800?t:null;
}
export function posedPersonHit(volumes,cam,dir){
  let best=null;
  for(const {a,b,r,zone,part} of volumes||[]){
    const s=rayCapsule(cam,dir,a,b,r);
    if(s!=null&&(!best||s<best.s))best={zone,s,part,point:bulletAt(cam,dir,null,s,0)};
  }
  return best;
}
export function vehicleRayHit(car,cam,dir){
 if(car.hidden||car.pendingChase||car.chaseRetreating)return null;
 const parts=[];
 for(const [i,w] of (car.wheels||[]).entries()){
   if(w.damaged)continue;const s=raySphere(cam,dir,w,w.r||.37);if(s!=null)parts.push({zone:'wheel',s,wheelIndex:w.index??i});
 }
 if(car.driverHit){const s=raySphere(cam,dir,car.driverHit,car.driverHit.r||.25);if(s!=null)parts.push({zone:'driver',s});}
 const b=car.carBounds||{hw:.95,hd:2.13,lo:.32,hi:.98};const body=rayCastBoxes([{x:car.x,y:(car.y||0)+b.lo,z:car.z,hw:b.hw,hd:b.hd,h:b.hi-b.lo,rot:car.faceY||0}],cam,dir);
 if(body)parts.push({zone:'car',s:body.t});
 const cabin=b.cabin||{hw:b.hw*.83,z0:-.9,z1:1.35,lo:b.hi,hi:b.hi+.57};
 const a=car.faceY||0,mid=(cabin.z0+cabin.z1)*.5;
 const glass=rayCastBoxes([{x:car.x+Math.sin(a)*mid,y:(car.y||0)+cabin.lo,z:car.z+Math.cos(a)*mid,hw:cabin.hw,hd:(cabin.z1-cabin.z0)*.5,h:cabin.hi-cabin.lo,rot:a}],cam,dir);
 if(glass)parts.push({zone:'car',s:glass.t,glass:true});
 // A wheel protrudes into a fender, and the driver is visible through glass.
 // Prefer a visible wheel/driver to an overlapping hull approximation.
 parts.sort((a,b)=>a.s-b.s);
 const first=parts[0],part=first&&first.zone==='car'?parts.find(p=>p.zone!=='car'&&p.s-first.s<(first.glass?1.65:.45))||first:first;
 return part?{...part,point:bulletAt(cam,dir,null,part.s,0)}:null;
}
// Ray part tests on the animated mechanical model's current world bounds.
export function machineRayHit(p,cam,dir){
 if(p.down||p.hidden)return null;
 const hits=[];
 for(const part of p.machineParts||[]){
  let lo=.5,hi=800;
  const m=part.inverse,minimum=m?part.localMin:part.min,maximum=m?part.localMax:part.max;
  // Transform the ray, not the box: rotated panels retain tight local bounds.
  for(let i=0;i<3;i++){
   const key=['x','y','z'][i],v=m?m[i]*dir.x+m[i+4]*dir.y+m[i+8]*dir.z:dir[key],o=m?m[i]*cam.x+m[i+4]*cam.y+m[i+8]*cam.z+m[i+12]:cam[key];
   if(Math.abs(v)<1e-8){if(o<minimum[i]||o>maximum[i]){lo=Infinity;break;}continue;}
   const a=(minimum[i]-o)/v,b=(maximum[i]-o)/v;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }
  if(lo<=hi)hits.push({zone:part.partId?'launcher':part.weak?'sensor':'machine',s:lo,weak:part.weak,partId:part.partId});
 }
 hits.sort((a,b)=>a.s-b.s);const first=hits[0],weak=first&&!first.partId&&hits.find(h=>h.weak&&h.s-first.s<.36),h=weak||first;
 return h?{...h,point:bulletAt(cam,dir,null,h.s,0),head:h.weak}:null;
}
export function findAllHits(cam, dir, right, wind, people, poseOf) {
  const hits = [];
  for (const p of people) {
    const pose = poseOf ? poseOf(p) : p;
    if (!pose || pose.pendingChase || pose.chaseRetreating) continue;
    if ((pose.down && !pose.dying) || pose.escaped) continue;
    if(pose.mechanicalBoss){const hit=machineRayHit(pose,cam,dir);if(hit)hits.push({p,...hit});continue;}
    if(pose.car||pose.role==='car'){const hit=vehicleRayHit(pose,cam,dir);if(hit)hits.push({p,...hit,head:false});continue;}
    // A real rig supplies a complete posed silhouette (even when tucked).
    // Only actual cover geometry decides whether the shot reaches the limb.
    if (Array.isArray(pose.hitVolumes)) {
      const h=posedPersonHit(pose.hitVolumes,cam,dir);
      if(h)hits.push({p,...h,head:h.zone==='head'});
      continue;
    }
    if (pose.peekHit && (!pose.hidden || pose.coverHittable)) {
      const h=partialPeekHit(pose.peekHit,cam,dir);
      if(h)hits.push({p,...h,head:h.zone==='head'});
      continue;
    }
    if (pose.hidden && !pose.coverHittable) continue;
    // Project the target centre onto the shot ray instead of assuming the
    // camera always looks down world -Z: VCOP rooms turn sideways and the rail
    // camera looks along +/-X in those layouts.
    const cy = (pose.y || 0) + (pose.height || 1.8) * 0.55;
    const s = (pose.x - cam.x) * dir.x + (cy - cam.y) * dir.y + (pose.z - cam.z) * dir.z;
    if (s < 0.5 || s > 800) continue; // 4.5x world: targets up to ~400m away
    const pt = bulletAt(cam, dir, right, s, wind);
    const shieldTop = pose.hidden && pose.coverHittable ? effectiveCoverTop(pose, cam) : undefined;
    const zone = hitTestPerson(pose, pt, shieldTop);
    if (zone) hits.push({ p, s, zone, head: zone === 'head', point: pt });
  }
  hits.sort((a, b) => a.s - b.s);
  return hits;
}
