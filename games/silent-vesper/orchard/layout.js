import {bayLayout} from './bay.js?v=sv211';
let leg;export function selectLeg(v){leg=v}
import {generateVcopLayout as standard} from '../src/vcop-gen.js?v=sv131-original';
export function generateVcopLayout(opts){
 const section=new URLSearchParams(location.search).get('section'),mrtOnly=leg==='chinatown'||leg==='newton'||section==='station',ion=section==='ion'||mrtOnly;
 if(section==='bay'&&leg!=='chinatown'&&opts.locId==='metro')return bayLayout(opts.seed);
 if(opts.locId!=='metro'||!ion&&section!=='station')return standard(opts);
 const offset=mrtOnly?3:0;
 const floors=[30,24,18,12,6,0].slice(offset);
 const stops=[-142,-76,-23,10,38.5,80].slice(offset);
 const scenes=stops.map((p,i)=>({cam:{x:0,y:floors[i]+1.62,z:50-p},look:{x:0,y:floors[i]+1.32,z:38-p}}));
 const covers=[],enemySpots=[],civSpots=[],areas=[],transitions=[];
 const points=[
  [[-109,-2.6],[-108,3],[-104,-4],[-102,1.4]],
  [[-55,2.8],[-54,-3.7],[-50,-1.4],[-47,4.1]],
  [[-16,-3],[-15,3.5],[-11,-1.6],[-9,2]],
  [[16,-2.4],[17,2.8],[21,-1.3],[22,3.7]],
  [[45,3.2],[46,-2.3],[51,1.65],[51,-4.2]],
  [[88,-2],[89,2.5],[93,-1.1],[94,1.6]]
 ].slice(offset);
 points.forEach((list,scene)=>{
 const y=floors[scene];areas.push({scene,name:['L4 · ION Art','L2 · Retail gallery','L1 · Atrium','B1 · Orchard Xchange','B2 · NS22 fare gates','B3 · Island platform'][scene+offset],floorY:y,theme:'subway'});
 for(const [p,x] of list){
 const z=50-p+([26,14][scene+offset]||0);
 covers.push({x,y,z:z+.58,scene,kind:'barrier',group:'vc-barrier',rot:0});
 enemySpots.push({x,y,z,scene,id:'post-'+enemySpots.length,group:'vc-barrier',place:'station barrier',faceY:Math.atan2(-x,scenes[scene].cam.z-z),peekX:x,peekZ:z,peekSide:-Math.sign(x)});
 }
 });
 for(const [stage,a,b] of [[0,-122,-83],[1,-56,-44],[2,-3,9],[3,24,36],[4,66,78]].slice(offset)){
 const i=stage-offset;
 const y0=floors[i],y1=floors[i+1],exit={x:0,y:y0,z:50-a},entry={x:0,y:y1,z:50-b};
 transitions.push({from:i,to:i+1,exit,entry,corner:{x:0,z:50-(a+b)/2,y:(y0+y1)/2},x:0,landing:stage===0,bend:stage===0?1:stage===1?-1:0,label:['Express to L2','To ground floor','B4 Food Opera','To NS22','Platform stairs'][stage],straight:true,armA:(b-a)/2,armB:(b-a)/2,halfW:1.34,y0,y1,z0:exit.z,z1:entry.z,kind:'stairs',route:(stage===0?[exit,{x:0,y:30,z:160},{x:0,y:30,z:145},entry]:[exit,entry]).map(v=>({...v,y:v.y+1.62}))})
 }
 for(const [stage,p,x] of [[0,-105,5.6],[1,-49,-5.4],[2,-10,-5.4],[3,20,-5],[4,50,5.5],[5,91,-5.2]]){
  if(stage<offset)continue;
  const scene=stage-offset;
  civSpots.push({id:'traveller-'+civSpots.length,scene,x,y:floors[scene],z:50-p+([26,14][stage]||0),group:'visitor',place:'public walkway',faceY:-Math.sign(x)*1.3});
 }
 // Fold the authored floor strips at the centre of each landing.
 if(!mrtOnly){
  function place(p,i){
   const {x,z}=p;
   if(i===1){p.x=152.5-z;p.z=152.5+x}
   if(i>=2){p.x+=65.5;p.z+=65.5}
   return p
  }
  scenes.forEach(({cam,look},i)=>{place(cam,i);place(look,i)});
  for(const p of [...covers,...enemySpots,...civSpots]){
   p.stripX=p.x;p.stripZ=p.z;place(p,p.scene);
   if(p.peekX!=null){p.peekX=p.x;p.peekZ=p.z}
   if(p.scene===1){if(p.rot!=null)p.rot=-Math.PI/2;if(p.faceY!=null)p.faceY-=Math.PI/2}
  }
  transitions.forEach((t,i)=>{
   place(t.exit,i);place(t.entry,i===0?1:i);
   t.kind='escalator';t.bend=0;
   t.via=i===0?[{x:0,y:30,z:160},{x:0,y:30,z:152.5},{x:7.5,y:30,z:152.5}]:[];
   t.after=i===1?[{x:65.5,y:18,z:152.5},{x:65.5,y:18,z:145.5}]:[];
   t.corner=t.via[1]||t.after[0]||place(t.corner,i);
   t.route=[t.exit,...t.via,t.entry,...t.after].map(p=>({...p,y:p.y+1.62}));
  });
 }
 // Positions relative to the camera on each floor. L2 faces east.
 const shops=[];
 function local(scene,u,d){
  const c=scenes[scene].cam,east=scene+offset===1;
  return {x:c.x+(east?d:u),y:floors[scene],z:c.z+(east?u:-d)};
 }
 for(let scene=0;scene<scenes.length;scene++){
  const stage=scene+offset,retail=stage>=1&&stage<=3,b1=stage===3;
  if(retail){
   const door=b1?7:10.15,depth=b1?11.5:16.625;
   for(const side of [-1,1]){
    const u=side*(b1?door-1.8:7),pos=local(scene,u,depth+.6);
    const post={...pos,scene,group:'vc-barrier',peekX:pos.x,peekZ:pos.z,peekSide:-side};
    const counter=local(scene,u,depth+.02);
    covers.push({...counter,scene,stripX:u,stripZ:50-stops[scene]-depth-.02,kind:'barrier',rot:stage===1?-Math.PI/2:0,group:post.group});
    shops.push({scene,side,post,origin:local(scene,side*(door+2.65),depth+.6),door,depth});
    const d=b1?10.4:9.875;
    civSpots.push({...local(scene,side*(door+1.35),d),scene,id:'shopper-'+scene+'-'+side,group:'visitor',place:'shop',faceY:stage===1?(side===1?Math.PI:0):-side*Math.PI/2,
      escape:[local(scene,side*(door-.6),d),local(scene,side*(b1?4.7:5.4),d-1.6),local(scene,side*(b1?4.7:5.4),d-4),local(scene,side*4.6,1)]});
   }
  }
  for(const p of civSpots.filter(c=>c.scene===scene&&!c.escape)){
   const side=Math.sign(stage===1?p.z-scenes[scene].cam.z:p.x-scenes[scene].cam.x);
   const lane=[5.93,5.25,5.25,4.5,5.6,4.8][stage];
   const d=[10,7,7,5,9,10][stage];
   Object.assign(p,local(scene,lane*side,d));
   p.escape=[local(scene,lane*side,3),local(scene,lane*side,1)];
  }
 }
 const floorBands=[[172,199],[106,133],[53,94],[26,41],[-16,14],[-94,-28]].slice(offset);
 if(!mrtOnly){
  // Reserve 36 m between the atrium descent and Xchange for Food Opera.
  const shift=p=>{p.z-=36};
  for(const {cam,look} of scenes.slice(3)){shift(cam);shift(look)}
  for(const p of [...enemySpots,...covers,...shops,...civSpots])if(p.scene>=3){
   p.scene++;
   if(p.post){p.post.scene++;shift(p.post);p.post.peekZ-=36;shift(p.origin)}
   else{shift(p);if(p.peekZ!=null)p.peekZ-=36;p.escape?.forEach(shift)}
  }
  for(const t of transitions.slice(3)){
   t.from++;t.to++;t.z0-=36;t.z1-=36;
   [t.exit,t.entry,t.corner,...t.route].forEach(shift);
  }
  for(const band of floorBands.slice(3)){band[0]-=36;band[1]-=36}
  floorBands.splice(3,0,[11,41]);
  floors.splice(3,0,12);
  areas.slice(3).forEach(a=>a.scene++);
  areas.splice(3,0,{scene:3,name:'B4 · Food Opera',floorY:12,theme:'dining'});
  scenes.splice(3,0,{cam:{x:65.5,y:13.62,z:103.5},look:{x:65.5,y:13.35,z:90}});
  const exit=local(3,0,29),entry=local(3,0,35);
  transitions.splice(3,0,{from:3,to:4,exit,entry,corner:local(3,0,32),kind:'walk',label:'Orchard Xchange',straight:true,halfW:3,y0:12,y1:12,z0:11,z1:5,via:[],after:[],route:[exit,entry].map(p=>({...p,y:13.62}))});
  for(const [u,d] of [[-3.2,9],[3.3,10],[-6.5,15],[6.6,16]]){
   const p=local(3,u,d);
   enemySpots.push({...p,scene:3,id:'dining-'+u,group:'vc-barrier',place:'service island',faceY:Math.atan2(-u,d),peekX:p.x,peekZ:p.z,peekSide:-Math.sign(u)});
   covers.push({...local(3,u,d-.58),stripX:u,stripZ:40-d+.58,scene:3,kind:'barrier',group:'vc-barrier',rot:0});
  }
  for(const side of [-1,1]){
   const p=local(3,side*9,18);
   shops.push({scene:3,side,door:13,depth:18,origin:local(3,side*14.4,18),post:{...p,scene:3,peekX:p.x,peekZ:p.z,peekSide:-side,group:'vc-barrier'}});
   covers.push({...local(3,side*9.45,17.42),stripX:side*9.45,stripZ:22.58,scene:3,kind:'barrier',rot:0,group:'vc-barrier'});
   for(const d of [11,19])civSpots.push({...local(3,side*8,d),scene:3,id:'diner-'+side+'-'+d,place:'dining room',group:'visitor',faceY:-side*1.57,escape:[local(3,side*7.9,d-1),local(3,side*7.9,3),local(3,side*6,1)]});
  }
 }
 if(!mrtOnly){
  // Split the upper transfer at the design gallery. Keep authored strip
  // coordinates for the renderer, and renumber all gameplay references.
  for(const p of [...covers,...enemySpots,...civSpots,...shops,...areas]){
   if(p.scene===0){
    if(p.y!=null){p.y+=6;p.z+=12}
    if(p.stripZ!=null)p.stripZ+=12;
    if(p.peekZ!=null)p.peekZ+=12;
    for(const q of p.escape||[]){q.y+=6;q.z+=12}
   }else{p.scene++;if(p.post)p.post.scene++}
  }
  for(const p of [scenes[0].cam,scenes[0].look]){p.y+=6;p.z+=12}
  floors[0]=36;floors.splice(1,0,30);
  floorBands.splice(0,1,[184,211],[145,172]);
  scenes.splice(1,0,{cam:{x:0,y:31.62,z:170},look:{x:0,y:31.3,z:157}});
  areas.splice(1,0,{scene:1,name:'L3 · Design gallery',floorY:30,theme:'gallery'});
  for(const t of transitions){t.from++;t.to++}
  const turn=transitions[0];
  Object.assign(turn,{exit:{x:0,y:30,z:152.5},z0:152.5,landing:false,via:[{x:7.5,y:30,z:152.5}],label:'L2 retail arcade'});
  turn.route=[turn.exit,...turn.via,turn.entry].map(p=>({...p,y:p.y+1.62}));
  const exit={x:0,y:36,z:184},entry={x:0,y:30,z:172};
  transitions.unshift({from:0,to:1,exit,entry,corner:{x:0,y:33,z:178},kind:'escalator',label:'L3 design gallery',straight:true,halfW:1.34,y0:36,y1:30,z0:184,z1:172,via:[],after:[],route:[exit,entry].map(p=>({...p,y:p.y+1.62}))});
  for(const [x,z] of [[-2.65,162],[3,161],[-4.3,166.8],[3.5,166]]){
   enemySpots.push({x,y:30,z,scene:1,id:'design-'+x,group:'vc-barrier',place:'display case',faceY:Math.atan2(-x,170-z),peekX:x,peekZ:z,peekSide:-Math.sign(x)});
   covers.push({x,y:30,z:z+.58,scene:1,kind:'barrier',rot:0,group:'vc-barrier'});
  }
  for(const s of [-1,1])civSpots.push({x:5.55*s,y:30,z:158,scene:1,id:'design-guest-'+s,group:'visitor',place:'design gallery',faceY:-s*1.57,escape:[{x:5.5*s,y:30,z:164},{x:5*s,y:30,z:169}]});
 }
 // One short, covered advance per encounter, without a new area number.
 scenes.forEach((sc,i)=>{
  const east=!mrtOnly&&i===2,side=i%2?1:-1;
  const point=(u,d,y=floors[i])=>({x:sc.cam.x+(east?d:u),y,z:sc.cam.z+(east?u:-d)});
  const post=enemySpots.find(p=>p.scene===i),wall=covers.find(p=>p.scene===i);
  // The point defender and player occupy opposite faces of the same counter.
  const depth=(!mrtOnly&&i===4)?7.6:6.55;
  const u=side*1.35,guard=point(u,depth+.58);
  Object.assign(post,guard,{peekX:guard.x,peekZ:guard.z,peekSide:-side,faceY:Math.atan2(sc.cam.x-guard.x,sc.cam.z-guard.z),shared:true});
  Object.assign(wall,point(u,depth),{shared:true});
  sc.advance={cam:point(u,depth-2.15,sc.cam.y),look:point(0,depth+10,sc.look.y)};
  if(!mrtOnly&&(i===2||i===3)){
   const y=floors[i]+3.975;
   sc.advance.look.y+=1.75;
   sc.balcony={origin:point(side*12.35,16.625,y),lane:point(side*7.22,17.15,y)};
  }
 });
 const L={shops,folded:!mrtOnly,ion,mrtOnly,name:!mrtOnly?'ION Orchard':'Orchard MRT',id:!mrtOnly?'ion-concourse':'orchard-station',kind:'rooms',theme:'subway',seed:opts.seed,yaw:0,scenes,areas,covers,enemySpots,civSpots,spots:[...enemySpots,...civSpots],labels:{'vc-barrier':'station barrier'},pairs:[],routes:[],transitions,railCtrl:transitions.map(t=>t.corner),floors,floorBands,roomHalf:6.4,roadHalf:6,sidewalkEdge:6,zNear:mrtOnly?41:211,zFar:-94,bounds:{xMin:-12,xMax:mrtOnly?12:82,zMin:mrtOnly?-94:-65,zMax:mrtOnly?41:211}}
 if(leg==='chinatown'){
  Object.assign(L,{chinatown:true,id:'chinatown-station',name:'Chinatown MRT'});
  areas.forEach((a,i)=>a.name=['Exit A · Pagoda Street','Chinatown · Ticket hall','NE4 · Island platform'][i]);
  transitions.forEach((t,i)=>t.label=areas[i+1].name);
  return reinforce(L);
 }
 if(leg==='newton'){
  Object.assign(L,{newton:true,id:'newton',name:'Newton MRT'});
  areas.forEach((a,i)=>a.name=['Newton · Entrance A','B1 · Newton ticket hall','B2 · Platform B'][i]);
  transitions.forEach((t,i)=>t.label=areas[i+1].name);
 }
 if(leg==='ascent')return stageAscent(reinforce(ascend(L)));
 return L.newton?reinforce(L):L;
}

// Keep the original floor projection for collision queries. Reverse the
// encounters about each wing's centre, including peek and evacuation points.
function stageAscent(L){
 // Restage L3 Design gallery for the climb: the L2 escalator drops the player
 // on the landing at z=152.5 and the gallery runs straight ahead (z 160..172).
 // The fight and its temporary barriers live inside the gallery, not across the
 // escalator mouth.
 const sc=L.scenes[6];
 if(sc&&L.areas[6]&&/Design/.test(L.areas[6].name)){
  // Stop at the turn, before the gallery. The first team is visible on
  // the landing and the captured post gates the next escalator.
  sc.cam={x:0,y:31.62,z:152.5};
  sc.landingFight=true;
  sc.look={x:0,y:30+1.3,z:170};
  sc.advance={cam:{x:0,y:30+1.62,z:156.9},look:{x:0,y:30+1.3,z:172.5}};
  const sharedCover=L.covers.find(c=>c.scene===6&&c.shared&&c.kind==='barrier');
  const sharedPost=L.enemySpots.find(p=>p.scene===6&&p.shared);
  if(sharedPost)Object.assign(sharedPost,{x:0,y:30,z:159.63,peekX:0,peekZ:159.63,peekSide:1,faceY:Math.PI});
  if(sharedCover)Object.assign(sharedCover,{x:0,y:30,z:159.05,rot:0});
  const bCovers=L.covers.filter(c=>c.scene===6&&!c.shared&&c.kind==='barrier');
  const bPosts=L.enemySpots.filter(p=>p.scene===6&&!p.shared&&p.group==='vc-barrier');
  const stalls=[[-2.95,161.8],[2.95,163.7],[-2.4,169.1]];
  bPosts.forEach((p,j)=>{
   const [x,z]=stalls[j]||stalls[stalls.length-1];
   Object.assign(p,{x,y:30,z:z+.58,peekX:x,peekZ:z+.58,peekSide:-Math.sign(x)||1,faceY:Math.atan2(sc.cam.x-x,sc.cam.z-(z+.58))});
   const c=bCovers[j];if(c)Object.assign(c,{x,y:30,z,rot:0});
  });
  const pilCovers=L.covers.filter(c=>c.scene===6&&c.kind==='pillar');
  const pilPosts=L.enemySpots.filter(p=>p.scene===6&&p.group==='vc-pillar');
  pilPosts.forEach((p,j)=>{
   const s=p.x<0?-1:1,x=s*4.3,z=167.2;
   Object.assign(p,{x,y:30,z:z+1.0,peekX:x-s*1.08,peekZ:z+.95,peekSide:-s,faceY:Math.atan2(sc.cam.x-x,sc.cam.z-(z+1))});
   const c=pilCovers.find(c=>Math.sign(c.x)===s)||pilCovers[j];
   if(c)Object.assign(c,{x,y:30,z,rot:0});
  });
  const old=L.civSpots.filter(c=>c.scene===6);
  const guests=[[-5.25,162.6],[-5.25,165.8],[5.25,162.6],[5.25,165.8]];
  guests.forEach(([x,z],j)=>{
   const s=Math.sign(x),y=30;
   const escape=[{x:5.25*s,y,z:162.2},{x:5.4*s,y,z:159.2},{x:5.4*s,y,z:153},{x:4.8*s,y,z:148.5}];
   if(j<old.length)Object.assign(old[j],{x,y,z,scene:6,group:'visitor',place:'design gallery',faceY:-s*1.57,escape});
   else{const spot={id:'design-guest-extra-'+j,x,y,z,scene:6,group:'visitor',place:'design gallery',faceY:-s*1.57,escape};L.civSpots.push(spot);L.spots.push(spot);}
  });
 }
 // More foot traffic across the Orchard climb.
 const extra=[
  [0,59.6,-8.2,[[59.6,-19],[59.6,-22.5]]],
  [0,70.6,-19.0,[[70.6,-22.5],[70.6,-25.5]]],
  [1,59.9,31.2,[[59.8,27.6],[59.8,25.8]]],
  [1,71.6,40.2,[[71.9,36],[71.9,30],[71.7,27.2]]],
  [2,58.5,59.5,[[58.5,63],[58.5,68],[60,72]]],
  [2,72.5,60.5,[[72.5,65],[72.5,70]]],
  [3,60.0,92.5,[[59.5,89],[59.5,83.5],[62.5,79.5]]],
  [3,71.6,92.5,[[71.6,88.5],[71.6,83.5],[68.5,79.5]]],
  [4,58.6,121.5,[[58.6,126],[58.6,131]]],
  [4,72.6,122.5,[[72.6,127.5],[72.6,132]]],
  [5,33.2,139.2,[[35.4,142],[37.2,147],[40,147],[44.5,147.8]]],
  [5,33.2,165.8,[[35.4,163],[37.2,158],[40,158],[44.5,157.2]]],
  [7,-5.9,190.5,[[-5.9,187.2],[-5.6,185.4]]],
  [7,4.9,189.5,[[5.4,186.8],[5.2,185.2]]],
 ];
 for(const [scene,x,z,es] of extra){
  const cam=L.scenes[scene]?.cam;if(!cam)continue;
  const y=L.floors[scene];
  const spot={id:'visitor-'+scene+'-'+Math.round(-z*10),scene,x,y,z,group:'visitor',place:'public walkway',faceY:Math.atan2(cam.x-x,cam.z-z),escape:es.map(([ex,ez])=>({x:ex,y,z:ez}))};
  L.civSpots.push(spot);L.spots.push(spot);
 }
 return L;
}

function ascend(L){
 const navBase={...L,shops:[],transitions:L.transitions};
 const starts=[185.5,147,45.5,120,77.5,57.5,26.5,-24];
 L.scenes.forEach((sc,i)=>{
  const axis=i===2?'x':'z',sum=sc.cam[axis]+starts[i];
  const flip=p=>{p[axis]=sum-p[axis]};
  for(const p of [sc.cam,sc.look,sc.advance.cam,sc.advance.look,...Object.values(sc.balcony||{})])flip(p);
  if(sc.balcony){
   // Centre both entries on the second shop bay.
   sc.balcony.origin[axis]=sc.cam[axis]+(i===2?-15.875:15.375);
   sc.balcony.lane[axis]=sc.balcony.origin[axis];
  }
  const post=p=>{
   flip(p);p.scene=7-i;
   if(p.peekX!=null){p.peekX=p.x;p.peekZ=p.z;p.faceY=Math.atan2(sc.cam.x-p.x,sc.cam.z-p.z)}
   p.escape?.forEach(flip);
  };
  for(const p of [...L.spots,...L.covers])if(p.scene===i&&!p.reversed){post(p);p.reversed=true}
  for(const s of L.shops)if(s.scene===i&&!s.reversed){
   s.scene=7-i;s.reversed=true;flip(s.origin);post(s.post);
   if(i===4){s.depth=9.5;s.post.z=s.origin.z=87;s.post.peekZ=87;
    const shopCover=L.covers.find(p=>p.scene===3&&p.y===12&&Math.abs(p.x-s.post.x)<1.4);
    if(shopCover)shopCover.z=86.42}
  }
 });
 const areas=L.areas.slice().reverse().map((a,scene)=>({...a,scene}));
 const transitions=L.transitions.slice().reverse().map((t,i)=>{
  const [exit,...via]=[...t.via,t.entry,...t.after].reverse(),entry=t.exit;
  return {...t,from:i,to:i+1,exit,via,entry,after:[],label:areas[i+1].name,
   y0:exit.y,y1:entry.y,z0:exit.z,z1:entry.z,route:t.route.slice().reverse()};
 });
 return {...L,navBase,ascent:true,id:'orchard-up',areas,transitions,railCtrl:transitions.map(t=>t.corner),
  scenes:L.scenes.slice().reverse(),floors:L.floors.slice().reverse()};
}

// Local forward distance is independent of which way a wing is rotated.
function reinforce(L){
 L.scenes.forEach(({cam},i)=>{
  const east=L.ascent&&i===5,dir=L.ascent?1:-1;
  const point=(u,d)=>({x:cam.x+(east?-d:u),z:cam.z+(east?u:d*dir),y:L.floors[i]});
  const short=L.ascent?i===2:i===0;
  const walls=L.covers.filter(c=>c.scene===i&&!c.shared);
  // Hold a clear buffer beyond the captured counter, including on the return leg.
  const posts=L.enemySpots.filter(p=>p.scene===i&&!p.shared);
  posts.forEach((p,j)=>{
   const wall=walls.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<.7);
   if(!wall)return;
   const u=[-2.25,1.6,3.25][j],d=short?[9.6,10.7,9.5][j]:[10.6,14,10][j];
   Object.assign(p,point(u,d));Object.assign(wall,point(u,d-.58));
   Object.assign(p,{peekX:p.x,peekZ:p.z,peekSide:-Math.sign(u),faceY:Math.atan2(cam.x-p.x,cam.z-p.z)});
  });
  for(const s of [-1,1]){
   const u=s*4.65,d=short?11.7:13.1;
   const a=point(u,d),b=point(u,d+1),peek=point(u-s*1.08,d+.95);
   const p={...b,id:'pier-'+i+'-'+s,scene:i,group:'vc-pillar',place:'column',faceY:Math.atan2(cam.x-b.x,cam.z-b.z),peekX:peek.x,peekZ:peek.z,peekSide:-s};
   L.covers.push({...a,scene:i,kind:'pillar',group:p.group,rot:0});
   L.enemySpots.push(p);L.spots.push(p);
  }
 });
 return L;
}
