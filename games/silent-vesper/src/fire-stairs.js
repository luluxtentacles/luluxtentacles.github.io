// Positive z points through the entrance. The third bay is the exit corridor.
// One storey only: roof and tower access rides the enclosed lift.
export function firePlan(rise) {
  if(Math.abs(rise)>3.4)throw new Error('firePlan: taller climbs use the lift');
  const floors=1;
  const n=Math.max(4,Math.round(Math.abs(rise)/floors/.34));
  const a=2,b=a+n*.30,gap=b+4,dy=rise/(2*floors),route=[],parts=[];
  const point=(x,y,z)=>route.push({x,y,z});
  const slab=(x,y,z,w,d)=>parts.push([w,.14,d,x,y-.07,z,'floor']);
  const lo=Math.min(0,rise),hi=Math.max(0,rise)+3.2;
  for(const [z,y] of [[.06,0],[gap-.06,rise]]){
    for(const side of [-1,1])parts.push([1.4,hi-lo,.1,side*1.85,(hi+lo)/2,z,"wall"]);
    if(y>lo)parts.push([2.3,y-lo,.1,0,(lo+y)/2,z,"wall"]);
    parts.push([2.3,hi-y-2.75,.1,0,(hi+y+2.75)/2,z,"wall"]);
  }
  point(0,0,0);
  for(let i=0;i<floors;i++){
    const y=i*2*dy;
    slab(-.85,y,1.02,3.4,1.96);
    point(0,y,1);point(-1.7,y,1);point(-1.7,y,a);
    for(let j=0;j<2;j++){
      const x=j?0:-1.7,sign=j?-1:1,start=j?b:a;
      for(let k=0;k<n;k++){
        const h=y+dy*(j+(k+1)/n),z=start+sign*(k+.5)*.3;
        parts.push([1.7,.21,.3,x,h-.105,z,'floor'],[1.66,.02,.045,x,h+.01,z-sign*.125,'trim']);
      }
      point(x,y+(j+1)*dy,j?a:b);
      if(!j){
        slab(-.85,y+dy,b+.98,3.4,1.96);
        point(x,y+dy,b+1);point(0,y+dy,b+1);point(0,y+dy,b);
      }
    }
    parts.push([.12,Math.abs(2*dy),b-a,-.85,y+dy,(a+b)/2,'wall']);
  }
  slab(-.85,rise,1.02,3.4,1.96);
  slab(1.7,rise,gap/2,1.7,gap-.08);
  slab(0,rise,b+2.96,1.7,2);
  parts.push([.12,Math.abs(rise)+3.2,b,.85,rise/2+1.6,2+b/2,"wall"],[3.4,Math.abs(rise)+3.2,.08,-.85,rise/2+1.6,b+2,"wall"]);
  point(0,rise,1);point(1.7,rise,1);point(1.7,rise,gap-1);
  point(0,rise,gap-1);point(0,rise,gap);
  return {gap,rise,route,parts};
}
