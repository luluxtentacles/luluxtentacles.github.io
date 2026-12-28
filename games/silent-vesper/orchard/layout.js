import {generateVcopLayout as standard} from '../src/vcop-gen.js?v=sv131-original';
export function generateVcopLayout(opts){
 const section=new URLSearchParams(location.search).get('section'),ion=section==='ion';
 if(opts.locId!=='metro'||!ion&&section!=='station')return standard(opts);
 const floors=ion?[12,6,0]:[6,6,0],scenes=(ion?[5,38.5,80]:[37.8,51,80]).map((p,i)=>({cam:{x:0,y:floors[i]+1.62,z:50-p},look:{x:0,y:floors[i]+1.32,z:38-p}}));
 const covers=[],enemySpots=[],civSpots=[],areas=[],transitions=[];
 const points=ion?[[[12,-3],[13,3.5],[17,-1.6],[19,2]],[[45,3.2],[46,-2.3],[51,1.65],[51,-4.2]],[[88,-2],[89,2.5],[93,-1.1],[94,1.6]]]:[[[44,-3],[46,2.3],[45,-1.3],[44,3.9]],[[58,2.9],[61,-3.6],[63,1.6],[58,-1.55]],[[87,-2.3],[90,2.6],[94,-1.8],[94,1.4],[89,-.92]]];
 points.forEach((list,scene)=>{
 const y=floors[scene];areas.push({scene,name:(ion?['ION Orchard','Ticket hall','Island platform']:['Ticket hall','Fare gates','Island platform'])[scene],floorY:y,theme:'subway'});
 for(const [p,x] of list){
 const z=50-p;
 covers.push({x,y,z:z+.58,scene,kind:'barrier',group:'vc-barrier',rot:0});
 enemySpots.push({x,y,z,scene,id:'post-'+enemySpots.length,group:'vc-barrier',place:'station barrier',faceY:Math.atan2(-x,scenes[scene].cam.z-z),peekX:x,peekZ:z,peekSide:-Math.sign(x)});
 }
 });
 for(const [i,a,b] of [ion?[0,24,36]:[0,47,50],[1,66,78]]){
 const y0=floors[i],y1=floors[i+1],exit={x:0,y:y0,z:50-a},entry={x:0,y:y1,z:50-b};
 transitions.push({from:i,to:i+1,exit,entry,corner:{x:0,z:50-(a+b)/2,y:(y0+y1)/2},x:0,label:i?'Platform stairs':ion?'Orchard MRT':'Fare gates',straight:true,armA:(b-a)/2,armB:(b-a)/2,halfW:1.34,y0,y1,z0:exit.z,z1:entry.z,kind:i||ion?'stairs':'corridor',route:[exit,entry].map(v=>({...v,y:v.y+1.62}))})
 }
 if(ion)for(const [scene,p,x] of [[0,15,5.45],[0,19,-5.4],[1,50,5.5],[2,91,-5.2]]){
  civSpots.push({id:'traveller-'+civSpots.length,scene,x,y:floors[scene],z:50-p,group:'visitor',place:'public walkway',faceY:-Math.sign(x)*1.3});
 }
 return {ion,name:ion?'ION Orchard':'Orchard MRT',id:ion?'ion-concourse':'orchard-station',kind:'rooms',theme:'subway',seed:opts.seed,yaw:0,scenes,areas,covers,enemySpots,civSpots,spots:[...enemySpots,...civSpots],labels:{'vc-barrier':'station barrier'},pairs:[],routes:[],transitions,railCtrl:transitions.map(t=>t.corner),floors,floorBands:ion?[[26,52],[-16,14],[-94,-28]]:[[3,14],[-16,0],[-94,-28]],roomHalf:6.4,roadHalf:6,sidewalkEdge:6,zNear:ion?52:14,zFar:-94,bounds:{xMin:-6,xMax:6,zMin:-94,zMax:ion?52:14}}
}

