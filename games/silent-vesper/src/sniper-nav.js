// Coordinates shared by the avenue world mesh and its pedestrian network.
export const AVENUE_STAIR = Object.freeze({ x:8.15, steps:54, run:18.1, rise:9.25, start:-11.95, bridgeY:9.42, bridgeZ:-30.5 });
export const avenueWalkable=p=>Math.abs(p.x)>=6.7&&Math.abs(p.x)<=10.0;
export function avenuePedestrianSpot(p){
 if((p.y||0)>.55)return p;
 const side=Math.sign(p.x||1),stairs=p.z<=-11.5&&p.z>=-31;
 return {...p,x:side*(stairs?6.95:Math.max(7.1,Math.min(9.3,Math.abs(p.x)||8.5))),y:.06};
}
const copy=p=>({x:p.x,y:p.y||0,z:p.z});
export function avenueStairPath(side=1) {
  const a=AVENUE_STAIR,x=Math.sign(side||1)*a.x;
  return [{x,y:0.14,z:a.start+.4},...Array.from({length:a.steps},(_,i)=>({
    x,y:a.rise*(i+1)/a.steps,z:a.start-a.run*(i+.5)/a.steps
  })),{x,y:a.bridgeY,z:a.bridgeZ}];
}
export const onAvenueBridge=p=>Math.abs((p.y||0)-AVENUE_STAIR.bridgeY)<.26 &&
  Math.abs(p.z-AVENUE_STAIR.bridgeZ)<.75&&Math.abs(p.x)<=10.6;
export function sniperNavPath(location,from,to) {
  const a=copy(from),b=copy(to);
  if(location==='avenue'){
    const atop=onAvenueBridge(a),btop=onAvenueBridge(b);
    if(atop&&btop)return [a,b];
    if(atop||btop){
      const ground=atop?b:a;
      if(ground.y>.3)return null;
      const side=Math.sign(ground.x|| (atop?a.x:b.x)||1);
      const steps=avenueStairPath(side);
      // Only approach the stairs from the sidewalk at their real bottom.
      const bottom=steps[0];
      if(Math.abs(ground.x-bottom.x)>2.5 || Math.abs(ground.z-bottom.z)>3.5)return null;
      return atop?[a,...steps.slice().reverse(),b]:[a,...steps,b];
    }
  }
  if(Math.abs(a.y-b.y)>.3)return null;
  // Isolated balcony/window platforms are not automatically connected.
  if(a.y>.55&&Math.hypot(a.x-b.x,a.z-b.z)>1.0)return null;
  return [a,b];
}
export function bridgeEscape(location,p) {
  if(location!=='avenue')return null;
  const steps=avenueStairPath(Math.sign(p.x||1)),end=steps[0];
  let index=steps.length-1;
  if(!onAvenueBridge(p)){
    if(Math.abs(Math.abs(p.x)-AVENUE_STAIR.x)>.7||p.z>AVENUE_STAIR.start+.5||p.z<AVENUE_STAIR.start-AVENUE_STAIR.run-.4)return null;
    const height=AVENUE_STAIR.rise*Math.max(0,Math.min(1,(AVENUE_STAIR.start-p.z)/AVENUE_STAIR.run));
    if(Math.abs((p.y||0)-height)>.35)return null;
    index=steps.findLastIndex(n=>n.z>=p.z&&n.y<=(p.y||0)+.12);
    if(index<0)index=0;
  }
  return [copy(p),...steps.slice(0,index+1).reverse(),{x:end.x,y:end.y,z:end.z+2.7}];
}

// Select real pedestrian-lane access points. Roof/office exits reuse their
// authored elevator; urban routes end in a short service alcove.
export function sniperExitPortals(location,routes){
 if(location==='avenue')return [-1,1].flatMap(side=>[-5,-58].map(z=>({
  lane:{x:side*7.2,y:.06,z},end:{x:side*9.65,y:.06,z},dx:side,dz:0,avenue:true
 })));
 if(location==='rooftop')return [{lane:{x:7,y:0,z:7.4},end:{x:11.4,y:0,z:7.2},existing:true,dx:1,dz:0}];
 if(location==='tower')return [{lane:{x:-8,y:0,z:.8},end:{x:-13.55,y:0,z:.2},existing:true,dx:-1,dz:0}];
 const xs=routes.filter(r=>r.axis==='x');
 const selected=xs.length>1?[xs[0],xs.at(-1)]:xs.length?xs:routes.slice(0,2);
 return selected.map((r,i)=>{
  const sign=i%2?1:-1,pos=sign<0?r.min:r.max;
  const lane=r.axis==='x'?{x:pos,y:0,z:r.z}:{x:r.x,y:0,z:pos};
  const dx=r.axis==='x'?sign:0,dz=r.axis==='z'?sign:0;
  const length=location==='avenue'?2.1:1.1;
  return {lane,end:{x:lane.x+dx*length,y:0,z:lane.z+dz*length},dx,dz};
 });
}
export function sniperExitPath(actor,portals,gx,gz){
 if(!portals.length)return [];
 const start=copy(actor);
 const cost=p=>Math.hypot(start.x-p.lane.x,start.z-p.lane.z)-.18*Math.hypot(p.end.x-gx,p.end.z-gz);
 const same=portals.filter(p=>!p.avenue||Math.sign(p.lane.x)===Math.sign(start.x||1));
 const p=[...(same.length?same:portals)].sort((a,b)=>cost(a)-cost(b))[0];
 if(p.avenue){const x=Math.sign(p.lane.x)*7.0;return [start,{x,y:.06,z:start.z},{x,y:.06,z:p.lane.z},copy(p.lane),copy(p.end)];}
 return [start,copy(p.lane),copy(p.end)];
}
