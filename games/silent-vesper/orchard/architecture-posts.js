// SGWorld shell survey. Columns are measured from the start of each leg,
// in metres along and across the street. Do not draw a second pillar.
const columns={
 haji:{0:[16.5,4.29],1:[49.3,-4.13],2:[76.2,4.2],6:[18.2,-5.2],7:[47.2,-5.4],8:[78.4,-5.3]},
 purvis:{7:[51.4,-5.8,.8]}
};
// Exact points and outward normals on upper storeys. The ground-floor
// colonnade is set back on some blocks, so it cannot define these planes.
const purvis=[
 [334.347,-396.3699,.6163,-.7875,7.55],
 [317.3325,-420.9633,-.5982,.8014,7.55],
 null,[279.2017,-420.0211,-.7972,-.6037,7.55],
 [263.9204,-399.8546,-.7968,-.6042,7.55],
 null,[252.0811,-363.7573,.5799,-.8147,7.55],
 [283.6407,-355.1943,-.5963,.8028,7.55],
 [302.3685,-324.2038,.589,-.8081,7.55]
];
export function architecturePosts(key,i,f,L,sc){
 const column=columns[key]?.[i];
 if(key==='purvis'&&purvis[i]){
  const [x,z,nx,nz,y]=purvis[i],[ox,oz]=L.street.points[0];
  const p={x:x-ox,z:z-oz,y,yaw:Math.atan2(nx,nz)};
  const balcony=[0,3,6,8].includes(i);
  const side=Math.sign((p.z-sc.cam.z)*f.dx-(p.x-sc.cam.x)*f.dz);
  L.fronts.push({p,x,z,y,nx,nz,w:3.5,h:3.18,scene:i,balcony});
  const reach=balcony?1.17:.055;
  // Use the near bay, clear of the returning side rail at oblique angles.
  const along=balcony?.62*Math.sign((sc.cam.x-p.x)*nz-(sc.cam.z-p.z)*nx):0;
  sc.upper={x:p.x+nx*reach+along*nz,z:p.z+nz*reach-along*nx,y,side,yaw:p.yaw,balcony};
  sc.look.y=3.46;if(sc.advance)sc.advance.look.y=3.46;
 }
 if(!column)return;
 const [t,u,w=.5]=column,d=t-i%3*f.span;
 return {u,d,w};
}
