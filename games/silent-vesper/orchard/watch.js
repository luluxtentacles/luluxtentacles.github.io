import * as T from 'three';
import {fixture} from './finishes.js?v=stone1';

const query=new URLSearchParams(location.search);
export const watch=import.meta.url.includes('crossway=1')?'street':query.get('section')==='ion'&&['street','gallery'].includes(query.get('flight'))?query.get('flight'):null;
const street=watch==='street';
export const name=street?'Orchard Road · Crosswalk':'Lucky Plaza · Gallery';
export const goal=street?'Identify the Broker and clear the roadblock. Protect the pedestrians.':'Find the Director among the gallery staff and clear the raiders on all floors.';
const streetSpots=[[-6,0,-6],[5,0,-20],[-6,0,-39],[7,0,-47],[-7,0,-55],[6,0,-60],[4,0,-9]];
import {bay,pitch,floor,step,half,sill,head,frontage} from './plaza.js?v=sv180';
export function prepare(c){
 const w=c.waves[street?0:1],cam=street?{x:0,y:12,z:53}:{x:0,y:20,z:44};
 for(const t of w.targetsInfo)t.place=street?"Orchard crossing":"gallery offices";
 Object.assign(w,{watch,locationTitle:name,stageAreaLabel:name,objective:goal,objectiveShort:street?'Identify the Broker':'Identify the Director',objectives:[goal],note:goal,time:145,rangeMin:50,rangeMax:125});
 w.vantage={name,cam,look:{x:0,y:street?1:20,z:street?-23:-11}};
 let enemy=0,guest=0;
 const seats=[1,30,18,11,23,34,6,26],taken=new Set([12,14]);
 for(const a of w.chars)if(a.isTarget)taken.add(a.role==='contract'?13:seats[enemy++]);
 enemy=0;
 for(const a of w.chars){
  let x,y,z;
  if(street){
   if(a.role==='contract')[x,y,z]=[-10.6,.15,-14];
   else if(a.isTarget)[x,y,z]=streetSpots[enemy++];
   else {const i=guest++;x=(i%2?1:-1)*(9.6+(i%3)*.65);y=.15;z=-3-Math.floor(i/2)*4.3;}
  }else{
   let i;
   if(a.isTarget)i=a.role==='contract'?13:seats[enemy++];
   else{while(taken.has(guest))guest++;i=guest++}
   if(a.role==='civilian'){
    const col=i%8,row=Math.floor(i/8),hasPC=(col*3+row*7+col*row)%5<3;
    a.galleryTask={i,desk:hasPC&&i%3!==0,offset:Math.random()*27,rate:.76+Math.random()*.52};
    a.pose=a.galleryTask.desk?'sit':'stand';
   }
   z=-10.75;x=bay(i)*(cam.z-z)/(cam.z-frontage.lip);y=floor(Math.floor(i/8));
  }
  Object.assign(a,{x,y,z,homeX:x,homeZ:z,faceY:Math.atan2(cam.x-x,cam.z-z),place:street?'crosswalk':'gallery',spotGroup:street?'road':'window'});
  if(a.galleryTask){officeRoutine(a,0);a.homeX=a.x;a.homeZ=a.z}
  if(a.role==='civilian'){a.walk=null;a.off=0;a.lateral=0}
  if(street&&a.isTarget){
   a.off=a.lateral=0;
   if(a.role==='contract'){a.walk=null;continue}
   a.walk='crossing-'+enemy;
   w.walkGroups[a.walk]={axis:'x',fixedZ:z,pos:x,min:x-1.36,max:x+1.36,dir:x>0?-1:1,speed:1.05};
  }else if(a.walk){
   Object.assign(w.walkGroups[a.walk],{axis:'x',fixedZ:z,min:x-.26,max:x+.26,pos:x});
   a.off=a.lateral=0;
  }
 }
 return Object.assign(c,{title:name,place:name,location:w.location,storyIn:goal,storyOut:'Sector secured.',rangeMin:w.rangeMin,rangeMax:w.rangeMax,waves:[w],routeVantageOrder:[0],routeLocations:[w.location],routeTitles:[name],routeVantages:[name],modeOrder:['sniper'],modes:['sniper']});
}
export function officeRoutine(c,time){
 const {i,desk,offset,rate}=c.galleryTask,t=time*rate+offset;
 if(desk){
  c.x=bay(i)+(i%2?1:-1)*.87;c.z=-11.64;c.faceY=Math.PI+.22*Math.sin(t*.72);
  c.pose='sit';return;
 }
 const actions=['look','pause','phone','pause','talk','look','phone'];
 c.activity=actions[(i+Math.floor(t/4.7))%actions.length];
 c.faceY=.95*Math.sin(t*.53+i);
 if(i%4===0){
  c.z=-10.8+.64*Math.sin(t*.91);c.faceY=Math.cos(t*.91)>0?0:Math.PI;
 }
}
const stops=[-12,-22,-32,-42,-52];
export function watchShelter(c,occupied){
 const {x,y,z}=c,start={x,y,z};
 if(street){
  const s=Math.sign(x)||1;
  const options=stops.map(v=>({x:s*8.25,y,z:v-.87})).filter(p=>p.z!==c.lastStop)
    .sort((a,b)=>Math.abs(z-a.z)-Math.abs(z-b.z));
  const home=options.find(p=>!occupied(p))||options[0];
  c.lastStop=home.z;
  return {path:[start,{x:s*10.14,y,z},{x:s*10.14,y,z:home.z},home],peek:{x:s*9.55}};
 }
 const i=c.lastBay===undefined?5:({5:4,4:6,6:5})[c.lastBay];
 const prev=c.lastBay??5;c.lastBay=i;
 const aisle=k=>bay(k)-(k%2?1:-1)*.26;
 const home={x:bay(i)+1.35,y,z:-10.04};
 const path=prev===i?[start,home]:[start,{x:aisle(prev),y,z:-10.7},{x:aisle(prev),y,z:-14.95},{x:aisle(i),y,z:-14.95},{x:aisle(i),y,z:-10.7},home];
 return {path,peek:{x:bay(i)*((44-home.z)/(44-frontage.lip))}};
}
export function parapet(){
 const g=new T.Group();g.userData.parapet=true;
 function part(x,y,z,w,h,d,kind,color){
  const o=new T.Mesh(new T.BoxGeometry(w,h,d),fixture(color,kind));
  o.position.set(x,y,z);g.add(o);
 }
 part(0,-.38,0,6,.7,.14,'wall',0x817f77);
 part(0,-.039,.078,6,.024,.022,'rubber',0x151b23);
 for(let i=-3;i<=3;i++){
  part(i*.86,-.016,0,.855,.032,.204,'steel',0x939ea7);
  part(i*.86,-.036,.098,.855,.036,.013,'steel',0x455265);
  for(const s of [-1,1])part(i*.86+s*.38,.001,.052,.016,.003,.016,'steel',0x303c44);
 }
 return g;
}
export function escapePath(c,exit){
 const {x,y,z}=c;
 if(street)return [{x,y,z},{x:Math.sign(x)*10.3,y,z},{x:Math.sign(x)*10.3,y,z:exit?-80:-6}];
 if(exit&&z>-14.8){
  const k=Array.from({length:8},(_,i)=>i).sort((a,b)=>Math.abs(bay(a)-x)-Math.abs(bay(b)-x))[0];
  const lane=bay(k)-(k%2?1:-1)*.26;
  return [{x,y,z},{x:lane,y,z},{x:lane,y,z:-14.9},{x:Math.sign(x||1)*14,y,z:-14.9}];
 }
 return [{x,y,z},{x,y,z:-14.8},{x:exit?Math.sign(x||1)*14:x-.6,y,z:-14.8}];
}
export function buildWatch(scene){
 const parts=[],obj=new T.Object3D(),steel=0x334452,cream=0xe3dace,bronze=0xb98c56;
 const boxes=scene.userData.suiteBoxes=[];
 function box(x,y,z,w,h,d,color,solid=false){
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();parts.push([obj.matrix.clone(),color]);
  if(solid)boxes.push({x,y:y-h/2,z,hw:w/2,h,hd:d/2});
 }
 function sign(text,x,y,z,w,h,c){
  const a=document.createElement('canvas');a.width=768;a.height=96;
  const g=a.getContext('2d');g.fillStyle=c;g.fillRect(0,0,768,96);
  g.fillStyle='#fff4dc';g.font='bold 58px sans-serif';g.textAlign='center';g.fillText(text,384,69,710);
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));mesh.position.set(x,y,z);scene.add(mesh);
 }
 if(street){
  for(const s of [-1,1]){

   for(const z of stops){
    box(s*8.05,.62,z,1.38,1.18,.55,0x666f62,true);
    box(s*8.05,1.23,z,1.41,.07,.58,steel);
    for(const dx of [-.61,.61])box(s*8.05+dx,.62,z+.29,.06,1.17,.04,bronze);
   }
   box(s*8.8,.11,-30,.22,.15,69,cream);
   for(let j=0;j<31;j++)box(s*8.8,.195,3-j*2.2,.23,.015,1.1,steel);
   for(const z of [-1,-16,-41,-59]){
    box(s*9.12,1.34,z,.09,2.55,.09,steel);
    box(s*9.12,2.48,z,.43,.93,.32,steel);
    for(let k=0;k<3;k++)box(s*9.12,2.75-k*.27,z+.17,.2,.19,.04,k===0?0xff4d36:0x152634);
   }
  }
  for(let i=-9;i<=9;i++)box(i*.86,.046,-12,.45,.015,3.3,0xf3eada);
  for(const [i,[x,,z]] of streetSpots.entries()){
   box(x,.47,z+1.03,2.3,.91,.54,0x797f65,true);
   for(let j=-2;j<=2;j++)box(x+j*.45,.48,z+1.31,.032,.88,.035,steel);
   box(x,.91,z+1.04,2.28,.08,.57,0xb0a383);
  }

  sign('ORCHARD ROAD   →',-10,3.2,-16,5,.7,'#156958');
 }else{
  // Architecture belongs to the native shell. Only glass and movable
  // furnishings are separate. Collision follows the same atlas apertures.
  const lip=frontage.lip,pane=2*half/3,depth=lip-.16;
  const glass=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshPhongMaterial({
   color:0x87aeb0,specular:0xcdefff,transparent:true,opacity:.19,depthWrite:false
  }),120);
  glass.name='Lucky Plaza glazing';scene.add(glass);
  const broken=new Set();
  scene.userData.windowHit=(origin,dir,limit=Infinity)=>{
   if(dir.z>=0)return;
   const t=(depth-origin.z)/dir.z;
   if(t<=0||t>=limit)return;
   const x=origin.x+t*dir.x,y=origin.y+t*dir.y,j=Math.floor((y-floor(0))/step);
   if(j<0||j>=5||y<=floor(j)+sill||y>=floor(j)+head)return;
   const i=Array.from({length:8},(_,k)=>k).find(k=>Math.abs(x-bay(k))<half);
   if(i===undefined)return;
   const u=x-bay(i)+half,k=Math.floor(u/pane);
   if(Math.abs(u-(k+.5)*pane)>pane/2-.018)return;
   const id=(j*8+i)*3+k;
   if(broken.has(id))return;
   broken.add(id);glass.setMatrixAt(id,new T.Matrix4().makeScale(0,0,0));
   glass.instanceMatrix.needsUpdate=true;
  };
  const solid=(x,y,z,hw,h,hd)=>boxes.push({x,y,z,hw,h,hd});
  solid(0,0,lip,54.31,floor(0),.08);
  solid(0,floor(5),lip,54.31,30.6-floor(5),.08);
  solid(0,floor(0),-17,4.5*pitch,5*step,.05);
  for(let j=0;j<5;j++){
   const y=floor(j);
   solid(0,y-.13,-13.2,4.5*pitch,.13,3.8);
   solid(0,y,lip-.08,54.31,sill,.08);
   solid(0,y+head,lip-.08,54.31,step-head,.08);
   let left=-54.31;
   for(let i=0;i<8;i++){
    const x=bay(i),shade=[0x38576b,0x95765e,0x4f776f,0x946152][(i+j)%4];
    solid((left+x-half)/2,y+sill,lip-.08,(x-half-left)/2,head-sill,.08);
    left=x+half;
    for(const side of [-1,1])solid(x+side*pitch/2,y,lip-2.425,.025,step,2.425);
    for(let k=0;k<3;k++){
     obj.position.set(x+(k-1)*pane,y+(head+sill)/2,depth);
     obj.scale.set(pane-.036,head-sill,1);obj.updateMatrix();
     glass.setMatrixAt((j*8+i)*3+k,obj.matrix);
    }
    for(let k=0;k<=3;k++)box(x-half+k*pane,y+(head+sill)/2,depth,.036,head-sill,.048,steel,true);
    for(const h of [sill,head])box(x,y+h,depth,2*half,.04,.048,steel,true);
    box(x,y+step-.18,-12,1.5,.055,.28,0xffefcf);
    const variant=(i*3+j*7+i*j)%5;
    const desk=x+(i%2?1:-1)*.87;
    box(desk,y+.84,-12.5,1.23,.09,.83,0x9c7753);
    for(const dx of [-.54,.54])box(desk+dx,y+.4,-12.5,.08,.8,.73,steel);
    if(variant<3){
    box(desk,y+.91,-12.18,.48,.035,.155,steel);
    box(desk,y+.48,-11.64,.52,.09,.5,shade);
    box(desk,y+.8,-11.4,.47,.59,.075,shade);
    box(desk,y+.24,-11.64,.072,.46,.072,steel);
    box(desk,y+.04,-11.64,.48,.06,.4,steel);
    box(desk,y+.98,-12.5,.075,.22,.1,steel);
    box(desk,y+1.24,-12.5,.74,.49,.08,steel);
    box(desk,y+1.24,-12.45,.65,.41,.02,0x87ced7);
    }else{
     for(let k=0;k<6;k++)box(desk-.48+k*.15,y+1.08,-12.5,.13,.35+(k%3)*.06,.3,[cream,shade,steel][k%3]);
    }
    if(variant===1||variant===3){
     for(let k=0;k<5;k++){
      box(x,y+.5+k*.54,-16,2.92,.06,.48,0x664638);
      for(let h=0;h<9;h++)box(x-1.24+h*.31,y+.74+k*.54,-16,.25,.34+.05*((k+h)%3),.32,[shade,cream,bronze,steel][(k+h+i)%4]);
     }
    }else for(let k=0;k<3;k++){
     box(x+k-1,y+2.1,-16.4,.86,1.4,.09,cream);
     box(x+k-1,y+2.1,-16.32,.71,.52+(i+j+k)%3*.29,.1,k===1?bronze:shade);
    }
   }
   solid((left+54.31)/2,y+sill,lip-.08,(54.31-left)/2,head-sill,.08);
  }

 }
 const batches=new Map();
 for(const [matrix,color] of parts){
  const size=new T.Vector3().setFromMatrixScale(matrix);
  const kind=color===0xffefcf||color===0x87ced7?'light':
   color===steel||color===bronze?'steel':
   color===0x9c7753||color===0x664638?'wood':
   street&&size.z>60?'slab':street?'concrete':
   size.z>6&&size.y<1?'granite':'plaster';
  if(!batches.has(kind))batches.set(kind,[]);
  batches.get(kind).push([matrix,color]);
 }
 const geo=new T.BoxGeometry();
 for(const [kind,items] of batches){
  const mat=kind==='light'?new T.MeshBasicMaterial():fixture(0xffffff,['wood','steel'].includes(kind)?kind:'wall');
  if(['slab','concrete','granite','plaster'].includes(kind)){
   const map=new T.TextureLoader().load(new URL('./sg/scan/hi/'+kind+'.webp',import.meta.url).href);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
   mat.map=map;mat.bumpMap=map;mat.bumpScale=.006;
   const fit=mat.onBeforeCompile;mat.onBeforeCompile=s=>{fit(s);s.vertexShader=s.vertexShader.replace('vMapUv=uv*metric/tileSize;','vMapUv=uv*metric/tileSize; vBumpMapUv=vMapUv;')};
  }
  const mesh=new T.InstancedMesh(geo,mat,items.length);
  mesh.name='Watch · '+kind;
  items.forEach(([matrix,color],i)=>{
   mesh.setMatrixAt(i,matrix);
   mesh.setColorAt(i,new T.Color(color).multiplyScalar(kind==='light'?1:1.4));
  });
  scene.add(mesh);
 }
 return {decor:[],updaters:[]};
}
