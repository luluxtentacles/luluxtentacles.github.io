import * as T from 'three';
import {fixture} from './finishes.js?v=stone1';

// Keep existing artwork and decals. Give untextured architectural boxes
// metre-scaled UVs once, before the scene's static geometry is collected.
export function finishCabins(scene,layout){
 const cars=[],skins=new Map();
 scene.traverse(o=>{
  if(o.userData.nsCar!=null)cars.push(o);
  const m=o.material,g=o.geometry;
  if(!m?.isMeshStandardMaterial||m.map||m.transparent||g?.type!=='BoxGeometry'||m.emissive.getHex())return;
  const {width:w,height:h,depth:d}=g.parameters;
  const floor=m.userData.silentVesperRoomFloor;
  const kind=floor?'terrazzo':m.metalness>.24?'steel':w>3&&d>3&&h<.3?'ceiling':'wall';
  const color=floor?0xb5b9b8:m.color.getHex(),key=kind+color;
  if(!skins.has(key)){
   const mat=fixture(color,kind);
   mat.onBeforeCompile=()=>{};mat.customProgramCacheKey=()=> 'cabin-metric';
   mat.bumpMap=mat.map;mat.bumpScale=kind==='steel'?.0006:.002;
   skins.set(key,mat);
  }
  o.material=skins.get(key);
  const {uv,normal}=g.attributes,tile={steel:1.3,wall:2.4,ceiling:2.4,terrazzo:4.5}[kind];
  for(let i=0;i<uv.count;i++){
   uv.setXY(i,uv.getX(i)*(normal.getX(i)?d:w)/tile,uv.getY(i)*(normal.getY(i)?d:h)/tile);
  }
 });
 for(const car of cars)detailCar(car,layout.rooms[car.userData.nsCar]);
}

function detailCar(car,room){
 const steel=fixture(0xbcc8cf,'steel'),rubber=fixture(0x283544,'rubber');
 const lamp=new T.MeshBasicMaterial({color:0xe6faff});
 const trim=fixture(0xb7c6ca,'wall');
 const seat=new T.MeshStandardMaterial({color:0x3076ab,roughness:.32});
 const priority=seat.clone();priority.color.set(0xad5562);
 const cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(.022,.022,1,12);
 const strap=new T.TorusGeometry(.082,.015,7,18);
 const profile=new T.Shape();
 profile.moveTo(0,.46);profile.quadraticCurveTo(.01,.51,.12,.47);
 profile.lineTo(.37,.44);profile.quadraticCurveTo(.47,.45,.46,.56);
 profile.lineTo(.51,.96);profile.quadraticCurveTo(.54,1.04,.57,.98);
 profile.lineTo(.54,.43);profile.lineTo(.04,.40);profile.closePath();
 const mould=new T.ExtrudeGeometry(profile,{depth:.54,bevelSize:.012,bevelThickness:.012,bevelSegments:3,curveSegments:5});
 mould.translate(0,0,-.27);
 const groups=new Map(),o=new T.Object3D();
 function part(geo,m,x,y,z,w=1,h=1,d=1,ry=0,rz=0){
  const key=geo.uuid+m.uuid;
  if(!groups.has(key))groups.set(key,{geo,m,items:[]});
  o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.scale.set(w,h,d);o.updateMatrix();
  groups.get(key).items.push(o.matrix.clone());
 }
 for(const s of [-1,1]){
  part(cube,trim,2.41*s,2.65,0,.68,.085,20.6,0,-s*.66);
  for(let i=-6;i<=6;i++){
   if(s===1)part(cube,steel,0,2.89,i*1.56,4.2,.03,.026);
   part(cube,lamp,s*1.88,2.825,i*1.56,.18,.04,1.44);
   for(let j=0;j<5;j++)part(cube,rubber,s*(.23+j*.055),2.874,i*1.56,.022,.02,1.38);
  }
  for(const z of [-5.2,0,5.2]){
   if(s===room.portal.side&&Math.abs(z-room.portal.threshold.z+room.center.z)<1)continue;
   for(let k=-2;k<=2;k++){
    part(mould,k===-2?priority:seat,s*2.08,0,z+k*.6,1,1,1,s<0?Math.PI:0);
    part(strap,steel,s*1.48,2.04,z+k*.6);
    part(cube,rubber,s*1.48,2.19,z+k*.6,.038,.15,.03);
   }
   for(const e of [-1,1]){
    part(pole,steel,s*2.02,1.43,z+e*1.52,1,2.86,1);
    part(cube,steel,s*2.36,.79,z+e*1.53,.6,.048,.046);
   }
  }
  for(const z of [-7.8,-2.6,2.6,7.8]){
   if(s===room.portal.side&&Math.abs(z-room.portal.threshold.z+room.center.z)<2)continue;
   part(cube,rubber,s*2.54,1.11,z,.048,2.22,.034);
   part(cube,steel,s*2.49,.018,z,.36,.035,1.94);
   for(const e of [-1,1]){
    part(cube,rubber,s*2.5,1.12,z+e*.96,.1,2.24,.06);
    part(cube,lamp,s*2.48,2.27,z+e*.52,.055,.036,.75);
   }
  }
 }
 for(const {geo,m,items} of groups.values()){
  const batch=new T.InstancedMesh(geo,m,items.length);
  items.forEach((x,i)=>batch.setMatrixAt(i,x));car.add(batch);
 }
}
