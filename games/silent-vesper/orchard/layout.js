import {generateVcopLayout as standard} from '../src/vcop-gen.js?v=sv131-original';
export function generateVcopLayout(opts){
 if(opts.locId!=='metro'||new URLSearchParams(location.search).get('section')!=='station')return standard(opts);
 const floors=[6,6,0],scenes=[37.8,51,80].map((p,i)=>({cam:{x:0,y:floors[i]+1.62,z:50-p},look:{x:0,y:floors[i]+1.32,z:38-p}}));
 const covers=[],enemySpots=[],civSpots=[],areas=[],transitions=[];
 const points=[[[44,-3],[46,2.3],[45,-1.3],[44,3.9]],[[58,2.9],[61,-3.6],[63,1.6],[58,-1.55]],[[87,-2.3],[90,2.6],[94,-1.8],[94,1.4],[89,-.92]]];
 points.forEach((list,scene)=>{
 const y=floors[scene];areas.push({scene,name:['Ticket hall','Fare gates','Island platform'][scene],floorY:y,theme:'subway'});
 for(const [p,x] of list){
 const z=50-p;
 covers.push({x,y,z:z+.58,scene,kind:'barrier',group:'vc-barrier',rot:0});
 enemySpots.push({x,y,z,scene,id:'post-'+enemySpots.length,group:'vc-barrier',place:'station barrier',faceY:Math.atan2(-x,scenes[scene].cam.z-z),peekX:x,peekZ:z,peekSide:-Math.sign(x)});
 }
 });
 for(const [i,a,b] of [[0,47,50],[1,66,78]]){
 const y0=floors[i],y1=floors[i+1],exit={x:0,y:y0,z:50-a},entry={x:0,y:y1,z:50-b};
 transitions.push({from:i,to:i+1,exit,entry,corner:{x:0,z:50-(a+b)/2,y:(y0+y1)/2},x:0,label:i?'Platform stairs':'Fare gates',straight:true,armA:(b-a)/2,armB:(b-a)/2,halfW:1.34,y0,y1,z0:exit.z,z1:entry.z,kind:i?'stairs':'corridor',route:[exit,entry].map(v=>({...v,y:v.y+1.62}))})
 }
 return {name:'Orchard MRT',id:'orchard-station',kind:'rooms',theme:'subway',seed:opts.seed,yaw:0,scenes,areas,covers,enemySpots,civSpots,spots:enemySpots,labels:{'vc-barrier':'station barrier'},pairs:[],routes:[],transitions,railCtrl:transitions.map(t=>t.corner),floors,floorBands:[[3,14],[-16,0],[-94,-28]],roomHalf:6.4,roadHalf:6,sidewalkEdge:6,zNear:14,zFar:-94,bounds:{xMin:-6,xMax:6,zMin:-94,zMax:14}}
}
