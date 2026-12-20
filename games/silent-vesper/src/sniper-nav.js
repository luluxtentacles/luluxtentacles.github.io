// Coordinates shared by the avenue world mesh and its pedestrian network.
export const AVENUE_STAIR = Object.freeze({ x:8.15, steps:54, run:18.1, rise:9.25, start:-11.95, bridgeY:9.42, bridgeZ:-30.5 });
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
