import * as T from 'three';

// The visual cover test must include instanced stacks and the streamed shell.
// Index once per loaded mesh, after opening the doors. A small local subset
// avoids testing an entire 400 m chunk for each lean option.
const local=new WeakMap();
function shell(o,cam){
 const g=o.geometry,a=g.attributes.position;
 const key=[Math.round(cam.x/16),Math.round(cam.z/16)];
 let map=local.get(g);if(!map)local.set(g,map=new Map());
 const id=key.join(',');
 if(map.has(id))return map.get(id);
 const centre=new T.Vector3(key[0]*16,cam.y,key[1]*16).applyMatrix4(o.matrixWorld.clone().invert());
 const bins=new Map(),src=g.index.array;
 for(let i=0;i<src.length;i+=3){
  const u=src[i],v=src[i+1],w=src[i+2];
  if(Math.min(a.getY(u),a.getY(v),a.getY(w))>14)continue;
  const x=a.getX(u),z=a.getZ(u);
  if(Math.min(x,a.getX(v),a.getX(w))>centre.x+55||Math.max(x,a.getX(v),a.getX(w))<centre.x-55||
     Math.min(z,a.getZ(v),a.getZ(w))>centre.z+55||Math.max(z,a.getZ(v),a.getZ(w))<centre.z-55)continue;
  const bin=Math.floor((x+a.getX(v)+a.getX(w))/18)*65536+Math.floor((z+a.getZ(v)+a.getZ(w))/18);
  if(!bins.has(bin))bins.set(bin,[]);
  bins.get(bin).push(u,v,w);
 }
 // Native vertex buffers span whole blocks. Use the bounds of each
 // indexed subset, and retain the parent transform on detached test meshes.
 const pieces=[],material=new T.MeshBasicMaterial({side:T.DoubleSide}),pt=new T.Vector3();
 for(const indices of bins.values()){
  const cut=new T.BufferGeometry();cut.setAttribute('position',a);cut.setIndex(indices);
  const bounds=cut.boundingBox=new T.Box3();
  for(const i of indices)bounds.expandByPoint(pt.fromBufferAttribute(a,i));
  cut.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
  const m=new T.Mesh(cut,material);
  m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);m.matrixWorld.copy(o.matrixWorld);
  m.name='SGWorld shell';pieces.push(m);
 }
 map.set(id,pieces);return pieces;
}
export function scanScene(scene,cam){
 const ray=new T.Raycaster(),list=[];
 const add=m=>{
  if(!m.isMesh||!m.visible||m.material?.transparent&&m.material.opacity<.3)return;
  const b=new T.Box3().setFromObject(m);
  if(b.distanceToPoint(cam)<48)list.push({m,b});
 };
 for(const root of scene.userData.impactCovers||[]){
  root.updateWorldMatrix(true,true);root.traverseVisible(add);
 }
 const native=scene.userData.streetShell;
 if(native){
  native.updateWorldMatrix(true,true);
  native.traverseVisible(o=>{
   if(o.isMesh&&(o.geometry?.attributes.aDim||o.geometry?.attributes.aX)&&o.geometry.index)shell(o,cam).forEach(add);
  });
 }
 const cast=(origin,point)=>{
  const d=new T.Vector3().subVectors(point,origin),len=d.length();
  ray.set(origin,d.normalize());ray.near=.05;ray.far=len-.025;
  for(const {m,b} of list){
   if(ray.ray.intersectsBox(b)&&ray.intersectObject(m,false).length)return m.name||m.parent?.name||m.parent?.parent?.name||"cover";
  }
  return null;
 };
 cast.shellDistance=(origin,dir)=>{
  ray.set(origin,dir);ray.near=.05;ray.far=48;
  let distance=Infinity;
  for(const {m,b} of list)if(m.name==='SGWorld shell'&&ray.ray.intersectsBox(b)){
   const h=ray.intersectObject(m,false)[0];
   if(h)distance=Math.min(distance,h.distance);
  }
  return distance;
 };
 return cast;
}
export function visibleSample(cast,camera,p){
 const v=new T.Vector3().copy(p).project(camera);
 return Math.abs(v.x)<.965&&Math.abs(v.y)<.94&&Math.abs(v.z)<1&&!cast(camera.position,p);
}

export function encounterFov(frame,base,L,i,advanced){
  let tan=Math.tan(base*Math.PI/360);
  // Fit the encounter once per landing so ducking or killing a guard never
  // changes zoom under the crosshair. Include shoulders and balcony height.
  if(L?.ion||L?.train){
    const fit=p=>{
      if(!p)return;
      for(const eye of frame.views){
        const x=(p.peekX??p.x)-eye.x,z=(p.peekZ??p.z)-eye.z;
        for(const y of [p.y+.65-eye.y,p.y+2-eye.y]){
          const depth=x*frame.f.x+y*frame.f.y+z*frame.f.z;
          if(depth<2)continue;
          const width=Math.abs(x*frame.r.x+z*frame.r.z)+.57;
          const height=Math.abs(x*frame.u.x+y*frame.u.y+z*frame.u.z);
          tan=Math.max(tan,width/(depth*frame.aspect*.9),height/(depth*.88));
        }
      }
    };
    for(const p of L.enemySpots)if(p.scene===i&&!(p.shared&&advanced))fit(p);
    if(L.street){fit(L.scenes[i].upper);fit(L.scenes[i].partner);}
    if(advanced)fit(L.scenes[i].balcony?.lane);
  }
  return Math.max(base,Math.min(360/Math.PI*Math.atan(tan),360/Math.PI*Math.atan(1.28/frame.aspect),132));
}
