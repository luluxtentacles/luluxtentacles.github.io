import * as THREE from 'three';
// Inspect actual, opaque architecture at eye level. The nav graph handles
// the floor and stairs; these rays prevent visible movement through walls.
export function firstRailObstruction(scene,points,ignore=[]){
 if(!scene||points.length<2)return null;
 scene.updateMatrixWorld(true);
 const walls=[];
 scene.traverseVisible(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.geometry?.type!=='BoxGeometry'||o.material?.transparent)return;
  for(let p=o;p;p=p.parent)if(ignore.includes(p))return;
  const b=new THREE.Box3().setFromObject(o),size=b.getSize(new THREE.Vector3());
  if(size.y<1.30||Math.min(size.x,size.z)<.07||size.x+size.z<.6)return;
  walls.push({o,b});
 });
 for(let i=1;i<points.length;i++){
  const a=points[i-1].isVector3?points[i-1]:new THREE.Vector3(...points[i-1]),b=points[i].isVector3?points[i]:new THREE.Vector3(...points[i]),d=b.clone().sub(a),len=d.length();
  if(len<.025)continue;d.divideScalar(len);
  const bounds=new THREE.Box3().setFromPoints([a,b]).expandByScalar(.07);
  const candidates=walls.filter(w=>w.b.intersectsBox(bounds));
  if(!candidates.length)continue;
  const ray=new THREE.Raycaster(a,d,.025,len-.02);
  const hit=ray.intersectObjects(candidates.map(w=>w.o),false)[0];
  if(hit)return {segment:i,point:hit.point,distance:hit.distance};
  // Both endpoints can be inside a solid room wall (back-face culling).
  const mid=a.clone().lerp(b,.5);
  for(const w of candidates){const local=w.o.worldToLocal(mid.clone());if(!w.o.geometry.boundingBox)w.o.geometry.computeBoundingBox();if(w.o.geometry.boundingBox.clone().expandByScalar(-.025).containsPoint(local))return {segment:i,point:mid,distance:len*.5};}
 }
 return null;
}

// Keep the path up to the hit, then back off so the camera never ends
// with its face against the wall.
export function stopShortOf(points,block,margin=1.2){
 const at=p=>p.isVector3?p.clone():new THREE.Vector3(...p);
 const path=points.slice(0,block.segment).map(at);path.push(block.point.clone());
 let cut=margin;
 while(path.length>1){
  const end=path.at(-1),prev=path.at(-2),len=end.distanceTo(prev);
  if(len>cut){end.lerp(prev,cut/len);break;}
  cut-=len;path.pop();
 }
 if(path.length<2)path.push(path[0].clone());
 return path.map(p=>p.toArray());
}
