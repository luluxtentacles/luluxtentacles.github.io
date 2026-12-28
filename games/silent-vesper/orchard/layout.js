import {generateVcopLayout as standard} from '../src/vcop-gen.js?v=sv131-original';
export function generateVcopLayout(opts){
 const section=new URLSearchParams(location.search).get('section'),mrtOnly=section==='station',ion=section==='ion'||mrtOnly;
 if(opts.locId!=='metro'||!ion&&section!=='station')return standard(opts);
 const offset=mrtOnly?3:0;
 const floors=[36,24,18,12,6,0].slice(offset);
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
 transitions.push({from:i,to:i+1,exit,entry,corner:{x:0,z:50-(a+b)/2,y:(y0+y1)/2},x:0,landing:stage===0,bend:stage===0?1:stage===1?-1:0,label:['Via L3','To ground floor','Exit 7 link','To NS22','Platform stairs'][stage],straight:true,armA:(b-a)/2,armB:(b-a)/2,halfW:1.34,y0,y1,z0:exit.z,z1:entry.z,kind:'stairs',route:(stage===0?[exit,{x:0,y:30,z:160},{x:0,y:30,z:145},entry]:[exit,entry]).map(v=>({...v,y:v.y+1.62}))})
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
 return {folded:!mrtOnly,ion,mrtOnly,name:!mrtOnly?'ION Orchard':'Orchard MRT',id:!mrtOnly?'ion-concourse':'orchard-station',kind:'rooms',theme:'subway',seed:opts.seed,yaw:0,scenes,areas,covers,enemySpots,civSpots,spots:[...enemySpots,...civSpots],labels:{'vc-barrier':'station barrier'},pairs:[],routes:[],transitions,railCtrl:transitions.map(t=>t.corner),floors,floorBands:[[172,199],[106,133],[53,94],[26,41],[-16,14],[-94,-28]].slice(offset),roomHalf:6.4,roadHalf:6,sidewalkEdge:6,zNear:mrtOnly?41:199,zFar:-94,bounds:{xMin:-6,xMax:mrtOnly?6:72,zMin:mrtOnly?-94:-29,zMax:mrtOnly?41:199}}
}

