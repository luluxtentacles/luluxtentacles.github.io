import {roofShell} from './continuity.js?v=sv107';
import {streetSightScreens} from './vcop-connectors.js?v=sv107';
// Boss navigation for Virtua Cop stages (pure layout math, no THREE):
// walkable floor bands and transition corridors, cover-prop obstacle boxes,
// and A* path planning so the retreating boss walks around scenery instead of
// straight through it.

const KIND_BOX = {
  car: [1.02, 2.35], crates: [1.22, 0.55], barrier: [1.18, 0.28],
  dumpster: [1.05, 0.58], pillar: [0.7, 0.58], adstand: [0.75, 0.32],
  planter: [0.86, 0.45], foundation: [0.75, 0.58], desk: [1.06, 0.5],
  counter: [1.24, 0.42], sofa: [1.06, 0.5], shelf: [0.92, 0.3],
};

// Heights match the rendered low props in vcop-stage.js. Unknown or tall
// geometry remains a solid obstacle; no vaults over cars, pillars or walls.
const VAULT_TOP = {barrier:.92,crates:.92,desk:.78,counter:1.02,sofa:.91,dumpster:1.0,planter:1.02};

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Layout geometry (rooms, floorBands, transitions) is authored in the local
// room-chain frame; indoor chains are rotated by layout.yaw onto the world X
// axis, so navigation converts world points into that frame and back.
export function vcopWorldToLocal(layout, x, z) {
  const yaw = layout && Number.isFinite(layout.yaw) ? layout.yaw : 0;
  if (!yaw) return { x, z };
  const c = Math.cos(-yaw), s = Math.sin(-yaw);
  return { x: x * c + z * s, z: -x * s + z * c };
}
export function vcopLocalToWorld(layout, x, z) {
  const yaw = layout && Number.isFinite(layout.yaw) ? layout.yaw : 0;
  if (!yaw) return { x, z };
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { x: x * c + z * s, z: -x * s + z * c };
}

function halfBox(kind) {
  const b = KIND_BOX[kind] || KIND_BOX.crates;
  return { hw: b[0], hd: b[1] };
}

export function wingBox(c){
  if(!c.wallLength)return null;
  const d=c.wallSide*(.54+c.wallLength/2),rot=c.rot||0;
  return {x:c.x+Math.cos(rot)*d,z:c.z-Math.sin(rot)*d,y:c.y||0,rot,hw:c.wallLength/2,hd:.18,h:3.6};
}
export function vcopObstacleBoxes(layout, extra) {
  const out = streetSightScreens(layout).map(({x,z,rot,hw,hd})=>({x,z,rot,hw,hd}));
  out.push(...roofShell(layout).slice(0,4));
  for (const c of (layout && layout.covers) || []) {
    if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) continue;
    const wing=wingBox(c);if(wing)out.push(wing);
    const hb = halfBox(c.kind);
    out.push({ x: c.x, z: c.z, rot: c.rot || 0, hw: hb.hw, hd: hb.hd, y:c.y||0, vaultTop:c.wallHeight??VAULT_TOP[c.kind] });
  }
  for (const e of extra || []) {
    if (!e || !Number.isFinite(e.x) || !Number.isFinite(e.z)) continue;
    out.push({
      x: e.x, z: e.z, rot: e.rot || 0,
      y:e.y||0, vaultTop:e.vaultTop,
      hw: Number.isFinite(e.hw) ? e.hw : 0.78,
      hd: Number.isFinite(e.hd) ? e.hd : 0.36,
    });
  }
  return out;
}

function inBox(o, x, z, r) {
  const dx = x - o.x, dz = z - o.z;
  const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) <= o.hw + r && Math.abs(lz) <= o.hd + r;
}

function layoutMaxX(layout, r) {
  const indoor = !!(layout && layout.kind === 'rooms');
  if (layout && Number.isFinite(layout.worldXMax)) {
    return Math.max(0.5, layout.worldXMax - (r || 0));
  }
  const wall = indoor ? (layout.roomHalf || 7.4) - 0.24 : (layout.sidewalkEdge || 10.2);
  return Math.max(0.5, wall - 0.05 - (r || 0));
}

// Returns { y, zone, transition } for a walkable stage point, or null if the
// point is outside the floor bands / transition corridors or against a wall.
// `r` keeps that much clearance from walls, door frames and corridor sides.
export function vcopFloorAt(layout, x, z, r = 0) {
  if(layout?.street){
    for(const [zone,s] of layout.scenes.entries()){
      const a=x-s.cam.x,b=z-s.cam.z,d=a*s.dx+b*s.dz;
      const u=b*s.dx-a*s.dz;
      if(d>=-3&&d<=s.span+.5&&Math.abs(u)<=s.clearance[u<0?0:1]-r)return {y:s.floor||0,zone,transition:false};
    }
    for(const {p,y,scene,w} of layout.fronts){
      if(y)continue;
      const nx=Math.sin(p.yaw),nz=Math.cos(p.yaw),a=x-p.x,b=z-p.z;
      if(Math.abs(a*nz-b*nx)<w/2-r&&a*nx+b*nz>=-2.5+r&&a*nx+b*nz<1.5)return {y:0,zone:scene,transition:false};
    }
    return null;
  }
  if(layout?.bay){
    for(let i=0;i<layout.scenes.length;i++){
      const {cam,east}=layout.scenes[i],u=east?z-cam.z:x-cam.x,d=east?x-cam.x:cam.z-z;
      if(Math.abs(u)<=(layout.helix&&i<3?3:9)-r&&d>=-4&&d<22)return {y:0,zone:i,transition:false};
    }
    if(layout.helix)return null;
    if(Math.abs(x)<=9-r&&z>=-234&&z<=6)return {y:0,zone:0,transition:true};
    return null;
  }
  if(layout?.ascent){
    for(const s of layout.shops){
      const c=layout.scenes[s.scene].cam,e=s.scene===5,u=s.side*(e?z-c.z:x-c.x);
      if(u>=5&&u<=s.door+3-r&&Math.abs((e?c.x-x:z-c.z)-s.depth)<1.6-r)return {y:layout.floors[s.scene],zone:s.scene,transition:false};
    }
    const f=vcopFloorAt(layout.navBase,x,z,r);
    return f&&!f.transition?{...f,zone:7-f.zone}:f;
  }
  if (!layout) return null;
  const floors = Array.isArray(layout.floors) ? layout.floors : [0, 0, 0];
  if (layout.chain && Array.isArray(layout.rooms)) {
    const indoor = layout.kind === 'rooms';
    const doorHalf = layout.doorHalf || 2.3;
    for (let s = 0; s < layout.rooms.length; s++) {
      const rm = layout.rooms[s];
      if (!rm || !rm.center) continue;
      const dx = x - rm.center.x, dz = z - rm.center.z;
      const c = Math.cos(rm.yaw || 0), sn = Math.sin(rm.yaw || 0);
      const lx = dx * c - dz * sn, lz = dx * sn + dz * c;
      const rh = Number.isFinite(rm.walkHalfW) ? rm.walkHalfW : (layout.roomHalf || 7.4);
      const fy = Number.isFinite(floors[s]) ? floors[s] : (rm.floorY || 0);
      if(rm.portal){
        const px=(rm.enclosed??indoor)?rh:(layout.sidewalkEdge||10.2),side=rm.portal.side;
        if(lx*side>=px-.8&&lx*side<=px+rm.portal.depth-.10-r&&Math.abs(lz)<=rm.portal.width*.5-r)return {y:fy,zone:s,transition:false,portal:true};
      }
      if (rm.enclosed ?? indoor) {
        if (Math.abs(lx) <= rh - 0.14 - r && Math.abs(lz) <= rm.halfD - 0.06 - r) {
          return { y: fy, zone: s, transition: false };
        }
        // doorways through the local back (+z) and front (-z) walls; the
        // connector arm overlaps through the wall and owns the ramp outside
        if (Math.abs(lx) <= Math.max(0.2, doorHalf - r - 0.02) && Math.abs(lz) <= rm.halfD - 0.02) {
          return { y: fy, zone: s, transition: false };
        }
      } else if (Math.abs(lx) <= rh - 0.05 - r && Math.abs(lz) <= rm.halfD + 0.15) {
        return { y: fy, zone: s, transition: false };
      }
    }
    const trs = Array.isArray(layout.transitions) ? layout.transitions : [];
    for (let i = 0; i < trs.length; i++) {
      const tr = trs[i];
      if (!tr || !tr.exit || !tr.corner || !tr.entry) continue;
      const hw = Math.max(0.25, (tr.halfW || 2.2) - r);
      const span = Math.max(0.001, (tr.armA || 0) + (tr.armB || 0));
      const y0 = tr.y0 || 0, y1 = tr.y1 || 0;
      const yC = y0 + (y1 - y0) * ((tr.armA || 0) / span);
      const arm = (a, b, ya, yb) => {
        const axisX = Math.abs(b.x - a.x) >= Math.abs(b.z - a.z);
        const along = axisX ? x : z, across = axisX ? z : x;
        const aAlong = axisX ? a.x : a.z, bAlong = axisX ? b.x : b.z;
        const aAcross = axisX ? a.z : a.x;
        const lo = Math.min(aAlong, bAlong) - 0.9, hi = Math.max(aAlong, bAlong) + 0.9;
        if (along < lo || along > hi || Math.abs(across - aAcross) > hw) return null;
        const t = clamp01((along - aAlong) / ((bAlong - aAlong) || 1));
        return { y: ya + (yb - ya) * t };
      };
      const f1 = tr.straight ? arm(tr.exit, tr.entry, y0, y1) : arm(tr.exit, tr.corner, y0, yC);
      if (f1) return { y: f1.y, zone: 3 + i, transition: true };
      if (tr.straight) continue;
      const f2 = arm(tr.corner, tr.entry, yC, y1);
      if (f2) return { y: f2.y, zone: 3 + i, transition: true };
    }
    return null;
  }
  if (layout.lateralRooms && Array.isArray(layout.rooms)) {
    const rms = layout.rooms, dxs = layout.roomDx || [], rh = layout.roomHalf || 7.4;
    const walk = Math.max(0.5, rh - 0.12 - (r || 0));
    for (let s = 0; s < rms.length; s++) {
      const ox = Number.isFinite(dxs[s]) ? dxs[s] : 0;
      const rm = rms[s], z0 = Math.min(rm.z0, rm.z1), z1 = Math.max(rm.z0, rm.z1);
      if (x >= ox - walk && x <= ox + walk && z >= z0 + 0.2 + r && z <= z1 - 0.2 - r) {
        return { y: floors[s] || rm.floorY || 0, zone: s, transition: false };
      }
    }
    const trs = Array.isArray(layout.transitions) ? layout.transitions : [];
    for (let i = 0; i < trs.length; i++) {
      const tr = trs[i];
      if (tr.axis === 'z') {
        const lo = Math.min(tr.z0, tr.z1) - 1.0, hi = Math.max(tr.z0, tr.z1) + 1.0;
        const xc = tr.x, hw = Math.max(0.3, (tr.halfW || 2.2) - r);
        if (z >= lo && z <= hi && Math.abs(x - xc) <= hw) {
          const t = clamp01((z - tr.z0) / ((tr.z1 - tr.z0) || 1));
          return { y: (tr.y0 || 0) + ((tr.y1 || 0) - (tr.y0 || 0)) * t, zone: 3 + i, transition: true };
        }
        continue;
      }
      if (!Number.isFinite(tr.x) || !Number.isFinite(tr.x1)) continue;
      const lo = Math.min(tr.x, tr.x1) - 1.0, hi = Math.max(tr.x, tr.x1) + 1.0;
      const zc = tr.z0, hw = Math.max(0.3, (tr.halfW || 2.2) - r);
      if (x >= lo && x <= hi && Math.abs(z - zc) <= hw) {
        const t = clamp01((x - tr.x) / ((tr.x1 - tr.x) || 1));
        return { y: (tr.y0 || 0) + ((tr.y1 || 0) - (tr.y0 || 0)) * t, zone: 3 + i, transition: true };
      }
    }
    return null;
  }
  if(layout.shops){
    for(const shop of layout.shops){
      const c=layout.scenes[shop.scene].cam,east=layout.folded&&shop.scene===2;
      const u=shop.side*(east?z-c.z:x-c.x);
      if(u<5||u>shop.door+3-r)continue;
      const d=(east?x-c.x:c.z-z)-shop.depth;
      if(Math.abs(d)<1.6-r)return {y:layout.floors[shop.scene],zone:shop.scene,transition:false};
    }
  }
  if(layout.folded){
    if(z>=76.5&&z<=106.5&&Math.abs(x-65.5)<12.6-r)return {y:12,zone:4,transition:false};
    // Project each wing back onto its authored longitudinal floor bands.
    if(Math.abs(x)<=7.5&&Math.abs(z-152.5)<=7.5)return {y:30,zone:1,transition:false};
    if(Math.abs(x-65.5)<=7&&Math.abs(z-152.5)<=7)return {y:18,zone:3,transition:false};
    if(x>7.5&&x<19.5&&Math.abs(z-152.5)<=1.34-r)return {y:30-(x-7.5)*.5,zone:9,transition:true};
    if(x>=7.5&&x<=58.5){[x,z]=[z-152.5,152.5-x]}
    else if(x>58.5&&z<=145.5){x-=65.5;z-=65.5}
    else if(z<160)return null;
  }
  const lp = vcopWorldToLocal(layout, x, z);
  x = lp.x; z = lp.z;
  const indoor = layout.kind === 'rooms';
  if(layout.ion&&!layout.mrtOnly){
    for(const tr of layout.transitions){
      if(!tr.bend)continue;
      const depth=tr.landing?15:14,d=(tr.landing?tr.z0-12:tr.z1)-z;
      if(d<=0||d>=depth)continue;
      if(Math.abs(x)>8.65-r||Math.min(d,depth-d)<r&&Math.abs(x)>4.65-r)return null;
      if(Math.min(d,depth-d)>4.4-r&&x*tr.bend<4.45+r)return null;
      return {y:tr.landing?(tr.y0+tr.y1)/2:tr.y1,zone:tr.landing?floors.length+tr.from:tr.to,transition:tr.landing};
    }
  }
  const maxX = indoor
    ? Math.max(0.5, (layout.roomHalf || 7.4) - 0.29 - (r || 0))
    : layoutMaxX(layout, r);
  if (Math.abs(x) > maxX) return null;
  const bands = Array.isArray(layout.floorBands) ? layout.floorBands : null;
  const trs = Array.isArray(layout.transitions) ? layout.transitions : [];
  if (bands && bands.length === floors.length) {
    for (let s = 0; s < bands.length; s++) {
      const z0 = Math.min(bands[s][0], bands[s][1]);
      const z1 = Math.max(bands[s][0], bands[s][1]);
      if (z >= z0 - 1e-3 && z <= z1 + 1e-3) {
        // Wall plane at each band/transition boundary: only the doorway span
        // (corridor half width minus clearance) opens through it.
        for (const tr of trs) {
          if (!tr) continue;
          // At street level a ground-to-ground transition has no wall plane.
          if (!indoor && tr.y0 === 0 && tr.y1 === 0) continue;
          const bz = tr.from === s ? tr.z0 : (tr.to === s ? tr.z1 : null);
          if (bz == null) continue;
          if (Math.abs(z - bz) < r + 0.02 && Math.abs(x - (tr.x || 0)) > (tr.halfW || 2.2) - r - 0.02) return null;
        }
        return { y: floors[s] || 0, zone: s, transition: false };
      }
    }
    for (let i = 0; i < trs.length; i++) {
      const tr = trs[i];
      const z0 = Math.min(tr.z0, tr.z1), z1 = Math.max(tr.z0, tr.z1);
      if (z >= z0 - 1e-3 && z <= z1 + 1e-3) {
        const hw = Math.max(0.3, (tr.halfW || 2.2) - r);
        if (Math.abs(x - (tr.x || 0)) <= hw) {
          let t = clamp01((z - tr.z0) / ((tr.z1 - tr.z0) || 1));
          if(tr.landing){const span=z1-z0,d=t*span;t=layout.folded?Math.max(0,d-span+12)/12:(Math.min(12,d)+Math.max(0,d-span+12))/24;}
          return {
            y: (tr.y0 || 0) + ((tr.y1 || 0) - (tr.y0 || 0)) * t,
            zone: bands.length + i, transition: true,
          };
        }
        // Street level runs under/next to a raised transition; the base street
        // is walkable on the ground side of any ground-level stair/deck.
        if (!indoor && (tr.y0 === 0 || tr.y1 === 0)) {
          return { y: 0, zone: 10 + i, transition: true };
        }
        return null;
      }
    }
    return null;
  }
  // Legacy flat layouts (no procedural floor bands): one continuous floor.
  const zfar = (layout.zFar != null ? layout.zFar : -36) + 0.8;
  const znear = (layout.zNear != null ? layout.zNear : 42) - 0.8;
  if (z >= zfar && z <= znear) return { y: floors[0] || 0, zone: 0, transition: false };
  return null;
}

export function vcopPointBlocked(layout, x, z, boxes, r) {
  if (!vcopFloorAt(layout, x, z, r)) return true;
  for (const o of boxes) if (inBox(o, x, z, r)) return true;
  return false;
}

function segmentClear(layout, boxes, a, b, r) {
  const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / 0.075));
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const x = a.x + dx * t, z = a.z + dz * t;
    const f = vcopFloorAt(layout, x, z, r);
    if (!f) return false;
    for (const o of boxes) if (inBox(o, x, z, r)) return false;
    if (Math.abs((a.y + dy * t) - f.y) > 0.22) return false;
  }
  return true;
}

// Endpoint connector: checks floor/height continuity with reduced wall
// clearance, since the boss starts and ends tucked right behind a cover.
function floorLineClear(layout, a, b, r, boxes) {
  const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y;
  const dist = Math.hypot(dx, dz);
  const steps = Math.max(1, Math.ceil(dist / 0.075));
  const cr = Math.min(0.18, r * 0.5);
  for (let k = 0; k <= steps; k++) {
    const t = k / steps;
    const x = a.x + dx * t, z = a.z + dz * t;
    const f = vcopFloorAt(layout, x, z, cr);
    if (!f) return false;
    // The nearest free cell may be on the other side of a thin wall.
    // Allow a start exactly against cover to move away from it, never through it.
    if(boxes.some(box=>inBox(box,x,z,.08)&&!inBox(box,a.x,a.z,.08)))return false;
    if (Math.abs((a.y + dy * t) - f.y) > 0.4) return false;
  }
  return true;
}

function reconstruct(came, idx, nz, xMin, zMin, step) {
  const path = [];
  let cur = idx;
  while (cur >= 0) {
    const ix = Math.floor(cur / nz), iz = cur % nz;
    path.push({ x: xMin + ix * step, z: zMin + iz * step });
    cur = came[cur];
  }
  path.reverse();
  return path;
}

const navGrids=new WeakMap();
function findPathWith(layout, boxes, start, goal, r, step) {
  let xMin, xMax, zMin, zMax;
  if (layout && layout.bounds) {
    xMin = layout.bounds.xMin + r; xMax = layout.bounds.xMax - r;
    zMin = layout.bounds.zMin + r; zMax = layout.bounds.zMax - r;
  } else {
    const maxX = layoutMaxX(layout, r);
    xMin = layout && Number.isFinite(layout.worldXMin) ? layout.worldXMin + r : -maxX;
    xMax = layout && Number.isFinite(layout.worldXMax) ? layout.worldXMax - r : maxX;
    const pad = 2.6;
    const roomZs = layout && layout.lateralRooms && Array.isArray(layout.rooms)
      ? layout.rooms.flatMap((rm) => [rm.z0, rm.z1]) : [];
    zMin = Math.min(start.z, goal.z, ...roomZs) - pad;
    zMax = Math.max(start.z, goal.z, ...roomZs) + pad;
  }
  const nx = Math.max(2, Math.floor((xMax - xMin) / step) + 1);
  const nz = Math.max(2, Math.floor((zMax - zMin) / step) + 1);
  const total = nx * nz;
  // Static floor + cover grid is identical across repeated boss shifts.
  // Include obstacle contents rather than array identity to avoid stale grids.
  let cache=navGrids.get(layout);
  if(!cache){cache=new Map();navGrids.set(layout,cache);}
  const key=[r,step,xMin,zMin,nx,nz,...boxes.flatMap(b=>[b.x,b.z,b.rot,b.hw,b.hd])].join(':');
  let cellY=cache.get(key);
  if(!cellY){
  cellY = new Float32Array(total).fill(NaN);
  for (let ix = 0; ix < nx; ix++) {
    const x = xMin + ix * step;
    for (let iz = 0; iz < nz; iz++) {
      const z = zMin + iz * step;
      const f = vcopFloorAt(layout, x, z, r);
      if (!f) continue;
      let blocked = false;
      for (const o of boxes) if (inBox(o, x, z, r)) { blocked = true; break; }
      if (!blocked) cellY[ix * nz + iz] = f.y;
    }
  }
    if(cache.size>=10)cache.delete(cache.keys().next().value);
    cache.set(key,cellY);
  }
  const nearestFree = (p, nearY) => {
    let best = -1, bestD = Infinity;
    const minX=Math.max(0,Math.floor((p.x-3-xMin)/step)), maxX=Math.min(nx-1,Math.ceil((p.x+3-xMin)/step));
    const minZ=Math.max(0,Math.floor((p.z-3-zMin)/step)), maxZ=Math.min(nz-1,Math.ceil((p.z+3-zMin)/step));
    const candidates=[];
    for(let ix=minX;ix<=maxX;ix++)for(let iz=minZ;iz<=maxZ;iz++){
      const idx=ix*nz+iz,fy=cellY[idx];if(Number.isNaN(fy)||Math.abs(fy-nearY)>.9)continue;
      const x=xMin+ix*step,z=zMin+iz*step,d=(x-p.x)**2+(z-p.z)**2;
      if(d<=9)candidates.push({idx,x,z,fy,d});
    }
    candidates.sort((a,b)=>a.d-b.d);
    for(const c of candidates)if(floorLineClear(layout,{x:p.x,y:nearY,z:p.z},{x:c.x,y:c.fy,z:c.z},r,boxes))return c.idx;
    return -1;
  };
  const sIdx = nearestFree(start, start.y || 0), gIdx = nearestFree(goal, goal.y || 0);
  if (sIdx < 0 || gIdx < 0) return null;
  if (sIdx === gIdx) return [{ x: xMin+Math.floor(sIdx/nz)*step, z: zMin+(sIdx%nz)*step }];

  const gScore = new Float32Array(total).fill(Infinity);
  const came = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const heap = [];
  const gx = Math.floor(gIdx / nz), gz = gIdx % nz;
  const push = (idx, f) => {
    heap.push({ idx, f });
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].f <= heap[i].f) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, rr = l + 1;
        let m = i;
        if (l < heap.length && heap[l].f < heap[m].f) m = l;
        if (rr < heap.length && heap[rr].f < heap[m].f) m = rr;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  const sIx = Math.floor(sIdx / nz), sIz = sIdx % nz;
  gScore[sIdx] = 0;
  push(sIdx, (Math.abs(sIx - gx) + Math.abs(sIz - gz)) * step);
  const DIRS = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  while (heap.length) {
    const { idx } = pop();
    if (closed[idx]) continue;
    closed[idx] = 1;
    if (idx === gIdx) break;
    const ix = Math.floor(idx / nz), iz = idx % nz;
    const y0 = cellY[idx];
    for (const [dx, dz] of DIRS) {
      const jx = ix + dx, jz = iz + dz;
      if (jx < 0 || jx >= nx || jz < 0 || jz >= nz) continue;
      const j = jx * nz + jz;
      const y1 = cellY[j];
      if (Number.isNaN(y1) || closed[j]) continue;
      if (Math.abs(y1 - y0) > step * 0.62 + 0.06) continue;
      if (dx && dz && (Number.isNaN(cellY[(ix+dx)*nz+iz]) || Number.isNaN(cellY[ix*nz+iz+dz]))) continue;
      const ng = gScore[idx] + step * Math.hypot(dx,dz);
      if (ng < gScore[j]) {
        gScore[j] = ng;
        came[j] = idx;
        push(j, ng + (Math.abs(jx - gx) + Math.abs(jz - gz)) * step);
      }
    }
  }
  if (!closed[gIdx]) return null;
  return reconstruct(came, gIdx, nz, xMin, zMin, step);
}

// Plan a walkable path from start to goal for a VCOP boss. Returns an array of
// {x,y,z} points (starting at start and ending at goal) or null if unreachable.
export function planVcopPath(layout, start, goal, extraObstacles) {
  if (!layout || !start || !goal) return null;
  if (![start.x, start.z, goal.x, goal.z].every(Number.isFinite)) return null;
  const boxes = vcopObstacleBoxes(layout, extraObstacles);
  if (segmentClear(layout,boxes,start,goal,0.28)) return [{...start},{...goal}];
  let cells = null, usedR = 0.4;
  for (const [r, step] of [[0.4, 0.3], [0.3, 0.25], [0.2, 0.22], [0.12, 0.2], [0.05, 0.18], [0.0, 0.16]]) {
    cells = findPathWith(layout, boxes, start, goal, r, step);
    if (cells) { usedR = r; break; }
  }
  if (!cells) return null;
  const startF = vcopFloorAt(layout, start.x, start.z, 0);
  const goalF = vcopFloorAt(layout, goal.x, goal.z, 0);
  const raw = [{ x: start.x, y: Number.isFinite(start.y) ? start.y : (startF ? startF.y : 0), z: start.z }];
  for (const c of cells) {
    const f = vcopFloorAt(layout, c.x, c.z, usedR);
    if (!f) continue;
    raw.push({ x: c.x, y: f.y, z: c.z });
  }
  raw.push({ x: goal.x, y: Number.isFinite(goal.y) ? goal.y : (goalF ? goalF.y : 0), z: goal.z });
  const dedup = [];
  for (const p of raw) {
    const last = dedup[dedup.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.z - last.z) > 0.04) dedup.push(p);
  }
  if (dedup.length < 2) return dedup;
  // Smooth the interior A* chain; the raw endpoint legs are allowed to sit
  // inside their own cover's clearance ring (that is where the boss stands).
  const inner = dedup.length > 2 ? dedup.slice(1, -1) : [];
  const smoothInner = [];
  if (inner.length) {
    smoothInner.push(inner[0]);
    let i = 0;
    while (i < inner.length - 1) {
      let j = -1;
      for (let cand = inner.length - 1; cand > i; cand--) {
        if (segmentClear(layout, boxes, inner[i], inner[cand], usedR)) { j = cand; break; }
      }
      if (j < 0) {
        for (let k = i + 1; k < inner.length; k++) smoothInner.push(inner[k]);
        break;
      }
      smoothInner.push(inner[j]);
      i = j;
    }
  }
  if (!smoothInner.length) return [dedup[0], dedup[dedup.length - 1]];
  return [dedup[0], ...smoothInner, dedup[dedup.length - 1]];
}


// Intersect the segment with an oriented obstacle, expanded by body radius.
function crossing(o,a,b,r){
  const c=Math.cos(o.rot||0),s=Math.sin(o.rot||0);
  const x=a.x-o.x,z=a.z-o.z,dx=b.x-a.x,dz=b.z-a.z;
  let lo=0,hi=1;
  for(const [p,d,h] of [[x*c-z*s,dx*c-dz*s,o.hw+r],[x*s+z*c,dx*s+dz*c,o.hd+r]]){
    if(Math.abs(d)<1e-8){if(Math.abs(p)>h)return null;continue;}
    const u=(-h-p)/d,v=(h-p)/d;
    lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
    if(lo>hi)return null;
  }
  return {lo,hi};
}
const smooth=t=>{t=clamp01(t);return t*t*(3-2*t);};
// Vault edges explicitly clear the entire collision envelope. The takeoff
// and landing must be free, on the same floor, and away from other props.
export function vaultSegment(layout,boxes,a,b){
  const len=Math.hypot(b.x-a.x,b.z-a.z);
  if(len<1.5||Math.abs((a.y||0)-(b.y||0))>.08)return null;
  const y=a.y||0,r=.28,spans=[];
  for(const o of boxes){
    const hit=crossing(o,a,b,r);
    if(!hit)continue;
    if(!o.vaultTop||o.vaultTop>1.05||Math.abs((o.y||0)-y)>.12)return null;
    // Crossing the short side is a vault; running along a counter is not.
    if((hit.hi-hit.lo)*len>1.85)return null;
    // A soldier already tucked near a barrier can plant and launch
    // with a shorter approach; starting inside the collision box is forbidden.
    if(hit.lo*len<.34||(1-hit.hi)*len<.34)return null;
    const start=Math.max(0,hit.lo-.72/len),end=Math.min(1,hit.hi+.72/len);
    const t=(hit.lo+hit.hi)/2,c=Math.cos(o.rot||0),s=Math.sin(o.rot||0);
    const x=a.x+(b.x-a.x)*t-o.x,z=a.z+(b.z-a.z)*t-o.z;
    const u=Math.max(-o.hw+.18,Math.min(o.hw-.18,x*c-z*s+.25*Math.sign((b.z-a.z)*c+(b.x-a.x)*s)));
    spans.push({...hit,start,end,top:o.vaultTop+.12,plant:{x:o.x+c*u,y:y+o.vaultTop,z:o.z-s*u}});
  }
  if(!spans.length)return null;
  spans.sort((a,b)=>a.start-b.start);
  if(spans.some((v,i)=>i&&v.start<spans[i-1].end+.22/len))return null;
  // Check the whole shortcut against doors, floor boundaries and stairs.
  const f0=vcopFloorAt(layout,a.x,a.z,r);
  if(!f0||f0.transition)return null;
  const at=t=>({x:a.x+(b.x-a.x)*t,y,z:a.z+(b.z-a.z)*t});
  for(let i=0,n=Math.ceil(len/.075);i<=n;i++){
    const p=at(i/n),f=vcopFloorAt(layout,p.x,p.z,r);
    if(!f||f.transition||f.zone!==f0.zone||Math.abs(f.y-y)>.08)return null;
  }
  const out=[{...a}];
  for(const v of spans){
    const ts=[v.start,v.lo,v.hi,v.end];
    for(let i=1;i<20;i++)ts.push(v.start+(v.end-v.start)*i/20);
    ts.sort((a,b)=>a-b);
    for(const t of ts){
      const p=at(t), lift=t<v.lo?smooth((t-v.start)/(v.lo-v.start)):t>v.hi?smooth((v.end-t)/(v.end-v.hi)):1;
      p.plant=v.plant;p.y+=v.top*lift;
      p.vault=(t-v.start)/(v.end-v.start);
      if(!out.length||Math.hypot(p.x-out.at(-1).x,p.z-out.at(-1).z)>.00001)out.push(p);
      else if(out.length===1)out[0]=p;
    }
  }
  if(Math.hypot(b.x-out.at(-1).x,b.z-out.at(-1).z)>.00001)out.push({...b});
  return out;
}
export function planVcopVaultPath(layout,start,goal,extra=[]){
  const boxes=vcopObstacleBoxes(layout,extra);
  const direct=vaultSegment(layout,boxes,start,goal);
  if(direct)return direct;
  const walk=planVcopPath(layout,start,goal,extra);
  if(!walk||walk.length<3)return walk;
  // Preserve the ordinary path through doors. Replace only same-room detours
  // with collision-checked vaults, and only when they save some distance.
  const result=[walk[0]];
  for(let i=0;i<walk.length-1;){
    let shortcut=null,jump=i+1;
    let distance=0;
    const lengths=[];
    for(let j=i+1;j<walk.length;j++){distance+=Math.hypot(walk[j].x-walk[j-1].x,walk[j].z-walk[j-1].z);lengths[j]=distance;}
    for(let j=Math.min(walk.length-1,i+12);j>i+1;j--){
      const d=Math.hypot(walk[j].x-walk[i].x,walk[j].z-walk[i].z);
      if(d+.35>=lengths[j]||d>16)continue;
      shortcut=vaultSegment(layout,boxes,walk[i],walk[j]);
      if(shortcut){jump=j;break;}
    }
    result.push(...(shortcut?shortcut.slice(1):[walk[jump]]));i=jump;
  }
  return result;
}

// Camera navigation follows the actual current connector even when another
// block happens to be within the A* search bounds. The floor and obstacle
// checks still apply to the combat areas on either side.
export function planVcopRailPath(layout,start,goal,tr,extras=[],allowVault=false){
  const plan=allowVault?planVcopVaultPath:planVcopPath;
  if(!tr?.exit||!tr?.corner||!tr?.entry)return plan(layout,start,goal,extras);
  const y0=tr.y0||0,y1=tr.y1||0;
  const yC=y0+(y1-y0)*(tr.armA||0)/Math.max(.001,(tr.armA||0)+(tr.armB||0));
  const anchors=[start,{...tr.exit,y:y0},...(!tr.straight?[{...tr.corner,y:yC}]:[]),{...tr.entry,y:y1},goal];
  const path=[];
  for(let i=1;i<anchors.length;i++){
    // Follow the open side of the dining pavilion or atrium boutique.
    if(layout.folded&&i===2&&path.length){
      path.push(...tr.via,anchors[i],...tr.after);
      if(tr.after.length)anchors[i]=tr.after.at(-1);
      continue;
    }
    if(tr.bend&&path.length&&i===(tr.landing?2:3)){
      const y=tr.landing?yC:y1,z=tr.landing?tr.z0-12:tr.z1;
      const width=tr.landing?15:14,x=tr.bend*6.5;
      if(tr.landing)path.push({x:0,y,z});
      for(const [u,d] of [[0,2.4],[x,2.4],[x,width-2.4],[0,width-2.4],[0,width]])
        path.push({x:u,y,z:z-d});
      path.push(anchors[i]);continue;
    }
    if(i===2&&tr.landing&&path.length){
      path.push({x:0,z:tr.z0-12,y:yC},{x:0,z:tr.z0-15,y:yC},anchors[i]);continue;
    }
    const leg=plan(layout,anchors[i-1],anchors[i],extras);
    if(!leg||leg.length<2)return plan(layout,start,goal,extras);
    path.push(...(i===1?leg:leg.slice(1)));
  }
  return path;
}
