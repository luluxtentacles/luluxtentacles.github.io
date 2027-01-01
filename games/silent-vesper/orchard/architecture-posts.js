// SGWorld shell survey. Columns are measured from the start of each leg,
// in metres along and across the street. Do not draw a second pillar.
const columns={
 haji:{0:[15.72,-4.11],1:[49.3,-4.13],2:[76.2,4.2],6:[18.2,-5.2],7:[47.2,-5.4],8:[78.4,-5.3]},
 chinatown:{0:[16.6,-6.1],1:[45.3,-5.6],2:[78.84,5.6],7:[44.44,-5.4],8:[71.48,5.3]},
 purvis:{7:[51.4,-5.8,.8]}
};
// Exact points and outward normals on upper storeys. The ground-floor
// colonnade is set back on some blocks, so it cannot define these planes.
const purvis=[
 [335.12, -395.765, 0.6163, -0.7875, 7.7, 3.811, 3.071],
 [317.052, -421.1727, -0.5982, 0.8014, 7.8667, 2.4, 3.431],
 null,[279.6705, -420.6401, -0.7972, -0.6037, 9.2151, 2.511, 3.263],
 [263.4525, -399.2375, -0.7968, -0.6042, 9.2151, 1.304, 3.263],
 null,[251.9829, -363.8272, 0.5799, -0.8147, 7.48, 2.282, 2.888],
 [284.0144, -354.9167, -0.5963, 0.8028, 7.8, 2.062, 3.154],
 [302.2831, -324.2661, 0.589, -0.8081, 7.48, 2.719, 2.888]
];
export function architecturePosts(key,i,f,L,sc){
 const column=columns[key]?.[i];
 if(key==='purvis'&&purvis[i]){
  const [x,z,nx,nz,y,w,h]=purvis[i],[ox,oz]=L.street.points[0];
  const p={x:x-ox,z:z-oz,y,yaw:Math.atan2(nx,nz)};
  const balcony=[0,1,3,6,8].includes(i);
  const side=Math.sign((p.z-sc.cam.z)*f.dx-(p.x-sc.cam.x)*f.dz);
  L.fronts.push({p,x,z,y,nx,nz,w,h,scene:i,balcony});
  const reach=balcony?1.02:.055;
  // Use the near bay, clear of the returning side rail at oblique angles.
  const along=balcony?Math.min(w*.23,.55)*Math.sign((sc.cam.x-p.x)*nz-(sc.cam.z-p.z)*nx):0;
  sc.upper={x:p.x+nx*reach+along*nz,z:p.z+nz*reach-along*nx,y,side,yaw:p.yaw,balcony};
  sc.look.y=3.46;if(sc.advance)sc.advance.look.y=4.45;
 }
 if(!column)return;
 const [t,u,w=.5]=column,d=t-i%3*f.span;
 return {u,d,w};
}

// Local chain distances and side offsets measured in the streamed arcade.
const stops={
 haji:{0:[4.53,4.28],1:[1.4,-4.1],2:[2.57,4.2],7:[2.3,-5.3],8:[1.7,-5.5]},
 chinatown:{0:[2.3,5.4],2:[.1,5.3],7:[3.2,5.5],8:[2.2,5.3]}
};
// Roof edges, measured in the same frame. Last field is the surface elevation.
const ledges={
 haji:{0:[27.45,-3.53,8.95],6:[25.41,-4.63,8.793],7:[20.41,-4.85,5.853],8:[25.41,7.28,7.003]},
 chinatown:{0:[25.32,-5.28,7.945],1:[20.32,-4.81,7.948],6:[23.14,5.02,8.081],7:[23.14,-4.96,8.063],8:[22.14,-5.16,8.044]}
};
export function streetAnchors(key,i,f,sc){
 const post=stops[key]?.[i],roof=ledges[key]?.[i];
 if(post){
  const [d,u]=post,side=-Math.sign(u);
  sc.seatSide=side;sc.column=f.at(u,d);
  sc.cam=f.at(u+side*.38,d-1.14,1.62);
  sc.look={...f.at(u*.36,15),y:sc.look.y};
 }
 if(roof){
  const [d,u,y]=roof,side=Math.sign(u);
  const yaw=Math.atan2(side*f.dz,-side*f.dx);
  if((key==="haji"?[0,7,8]:[1,6,8]).includes(i)){
   sc.upper=null;
   sc.drop={...f.at(u-side*1.12,d,0),top:y,edge:f.at(u,d,y)};
   return;
  }
  sc.upper={...f.at(u+side*.53,d,y),yaw,roof:true,side};
  sc.look.y=3.6;
  if(sc.advance)sc.advance.look.y=3.6;
 }
}
