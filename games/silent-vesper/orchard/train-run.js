// Each advance captures the second pair of cases and leaves the middle aisle open.
export function configureTrain(train){
 const L=train.arcadeLayout;
 L.nsLine=true;
 train.vantage.name=L.name='NS21 → NS22 · Southbound';
 train.chars=train.chars.filter(c=>c.role!=='civilian');
 train.targets=train.chars.flatMap((c,i)=>c.isTarget?[i]:[]);
 L.civSpots=[];L.spots=L.enemySpots.slice();
 L.transitions.forEach((t,i)=>t.label='Car '+(i+2)+' · Orchard');
 L.scenes.forEach((sc,i)=>{
  L.areas[i].name='NS22 Orchard · Car '+(i+1);
  const z=L.rooms[i].center.z,side=sc.seatSide;
  // The old exit at z=0 was directly inside the captured stack.
  if(i>0){
   const portal=L.rooms[i].portal;
   for(const point of [portal.inside,portal.threshold,portal.end])point.z=z+(side>0?1.46:1.94);
  }
  const posts=L.enemySpots.filter(c=>c.scene===i);
  const crew=train.chars.filter(c=>c.arcadeScene===i&&c.isTarget);
  // Put the rusher in the opening group and the marksman at the far end.
  const rank=c=>c.shotgunner?-1:c.sniper||c.role==='sniper'?1:0;
  crew.sort((a,b)=>rank(a)-rank(b)).forEach((c,j)=>{
   const p=posts[j];
   Object.assign(c,{x:p.x,z:p.z,homeX:p.x,homeZ:p.z,peekX:p.x,peekZ:p.z,peekSide:p.peekSide,place:'ammo cases'});
  });
  const near=L.covers.filter(c=>c.scene===i&&Math.abs(c.z-z)<1);
  const stack=near.find(c=>Math.sign(c.x)===side);
  stack.shared=true;
  for(const p of posts){p.shared=p.z>z-3;p.place='ammo cases'}
  sc.advance={cam:{x:side*1.18,y:1.59,z:stack.z+1.47},look:{x:0,y:1.35,z:z-9.6}};
 });
}
