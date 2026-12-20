// Solid architectural screens, shared by the world mesh, ray tests and nav.
// A street scene is a block, not an isolated strip floating against the next
// block. End façades narrow the opening to the actual connection; on a bend
// tall masonry screens wrap the inner corner even on a raised pedestrian link.
export function streetSightScreens(layout) {
  if(!layout?.chain||layout.kind!=='street')return [];
  const boxes=[];
  const rooms=layout.rooms||[], transitions=layout.transitions||[];
  const add=(x,z,y,hw,hd,h,rot,kind)=>boxes.push({x,z,y,hw,hd,h,rot,kind});
  for(let i=0;i<rooms.length;i++){
    const rm=rooms[i];
    if(rm.enclosed)continue;
    const {x,z}=rm.center,y=rm.floorY||0, yaw=rm.yaw||0;
    const c=Math.cos(yaw),s=Math.sin(yaw), w=rm.geoHalfW||rm.halfW||15;
    function local(lx,lz,hw,hd,h,kind){
      add(x+lx*c+lz*s,z-lx*s+lz*c,y,hw,hd,h,yaw,kind);
    }
    for(const sign of [-1,1]){
      const tr=sign<0?transitions[i]:transitions[i-1];
      const edge=sign*(rm.halfD+.33);
      if(!tr&&!(i===0&&sign===1)){local(0,edge,w,.36,9.5,'end-facade');continue;}
      const opening=(tr?.halfW||2.8)+.18;
      const wing=(w-opening)/2;
      if(wing>0)for(const side of [-1,1])
        local(side*(opening+wing),edge,wing,.36,9.5,'gateway-wing');
    }
  }
  for(const tr of transitions){
    if(tr.straight||!tr.dirOut||!tr.dirIn||tr.enclosed)continue;
    const C=tr.corner, out=tr.dirOut, inn=tr.dirIn, hw=tr.halfW||2.8;
    const y=Math.min(tr.y0||0,tr.y1||0)-.2, h=9+Math.abs((tr.y1||0)-(tr.y0||0));
    // Extend the side screens all the way to the inside corner of the
    // corridor, leaving its full width clear for the camera and actors.
    const wall=(a,b,offset,kind)=>{
      const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(len<.1)return;
      add((a.x+b.x)/2+offset.x,(a.z+b.z)/2+offset.z,y,
        len/2,.28,h,Math.atan2(-dz,dx),kind);
    };
    const side=hw+.30;
    // First leg runs toward the corner; inner edge faces the next leg.
    const pre={x:C.x-out.x*hw,z:C.z-out.z*hw};
    const post={x:C.x+inn.x*hw,z:C.z+inn.z*hw};
    wall(tr.exit,pre,{x:inn.x*side,z:inn.z*side},'corner-screen');
    wall(post,tr.entry,{x:-out.x*side,z:-out.z*side},'corner-screen');
    // Outer corner wall is the front of a service/building core, not a low
    // wall through which the next street can be seen.
    const outer={x:C.x+out.x*side,z:C.z+out.z*side};
    add(outer.x,outer.z,y,hw+.3,.30,h,Math.atan2(-inn.z,inn.x),'corner-core');
  }
  return boxes;
}
