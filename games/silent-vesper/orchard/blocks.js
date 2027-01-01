// SGWorld chain vertices in metres, grouped by camera turn.
export const blocks={
 chinatown:{name:'Chinatown',street:'Mosque Street',stages:['Mosque Street','New Bridge Road','Temple Street'],widths:[7,14.1,5],points:[[-844,992.7],[-926.12,947.01],[-1007.28,1041.83],[-932,1086.3]]},
 quay:{name:'Clarke Quay',street:'Clarke Quay',stages:['Quayside','River bend','River Valley Road'],widths:[7,7,10.75],points:[[-815,246.25],[-896.74,184.51],[-832.78,69.26],[-751,132.2]]},
 esplanade:{name:'Esplanade',street:'Esplanade Drive',stages:['Theatre approach','Stamford junction','City Hall'],widths:[14.1,7,14.1],points:[[284.04,274.46],[307.54,204.94],[306.53,158.92],[239,90.5]]},
 haji:{name:'Kampong Glam',street:'Haji Lane',stages:['Haji Lane','Beach Road','Arab Street'],widths:[5,14.1,7],points:[[792, -856],[850.59,-782.03],[880.85,-806.96],[822.04,-880.59]]},
 purvis:{name:'Bugis',street:'Purvis Street',stages:['Purvis Street','North Bridge Road','Seah Street'],widths:[5,14.1,7],points:[[358,-383.6],[281.49,-443.59],[235.86,-384.61],[312,-326.7]]}
};
export function frames(b){
 const [x0,z0]=b.points[0];
 return Array.from({length:9},(_,i)=>{
  const j=Math.floor(i/3),[x,z]=b.points[j],[u,v]=b.points[j+1],len=Math.hypot(u-x,v-z),dx=(u-x)/len,dz=(v-z)/len;
  const start=i%3*len/3,span=len/3;
  const at=(side,d,y=0)=>({x:x-x0+dx*(start+d)-dz*side,z:z-z0+dz*(start+d)+dx*side,y});
  return {at,dx,dz,span,width:b.widths[j],yaw:Math.atan2(-dx,-dz)};
 });
}
