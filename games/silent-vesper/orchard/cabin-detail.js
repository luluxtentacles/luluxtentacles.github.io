import * as T from 'three';
import {fixture} from './finishes.js?v=stone1';

// Keep existing artwork and decals. Give untextured architectural boxes
// metre-scaled UVs once, before the scene's static geometry is collected.
export function finishCabins(scene,layout){
 const skins=new Map();
 scene.traverse(o=>{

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

}

