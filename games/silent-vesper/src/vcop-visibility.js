import * as T from 'three';

// Static geometry snapshot: broad-phase bounds make the exact mesh ray cheap.
// Never include actors, first-person cover (it fades during peeking) or effects.
export function* sightGeometrySteps(root){
  root.updateMatrixWorld(true);
  const entries=[],stack=[root];let visited=0;
  while(stack.length){
    const o=stack.pop();if(!o.visible)continue;
    for(const child of o.children||[])stack.push(child);
    if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&o.geometry&&!o.material?.transparent&&
      !(Array.isArray(o.material)&&o.material.some(m=>m.transparent))){
      let ignored=false;for(let p=o;p;p=p.parent)if(p.userData.stagedCover||p.userData.sightIgnore){ignored=true;break;}
      if(!ignored&&!o.material?.isMeshBasicMaterial){const b=new T.Box3().setFromObject(o),s=b.getSize(new T.Vector3());if(s.y>=.08&&Math.min(s.x,s.z)>=.025&&s.x+s.z>=.14)entries.push({mesh:o,b});}
    }
    if(++visited%64===0)yield;
  }
  return entries;
}
export function sightGeometry(root){const work=sightGeometrySteps(root);let n;do{n=work.next();}while(!n.done);return n.value;}
export function sightClear(entries,from,to){
  const a=new T.Vector3().copy(from),d=new T.Vector3().copy(to).sub(a),len=d.length();
  if(len<.2)return true;
  d.divideScalar(len);
  const ray=new T.Raycaster(a,d,.075,len-.075);
  const candidates=entries.filter(e=>ray.ray.intersectsBox(e.b)).map(e=>e.mesh);
  return !ray.intersectObjects(candidates,false).length;
}
export function groundSightlines(layout,index,entries){
  const sc=layout.scenes[index],a=new T.Vector3().copy(sc.cam);
  const right=new T.Vector3().copy(sc.look).sub(a).cross(new T.Vector3(0,1,0)).normalize();
  const lines=[];
  for(const p of layout.enemySpots.filter(p=>p.scene===index)){
    for(const dx of [-.65,0,.65]){
      const b=new T.Vector3(p.peekX??p.x,p.y+1.53,p.peekZ??p.z).addScaledVector(right,dx);
      for(const side of [-1,0,1]){
        const eye=a.clone().addScaledVector(right,side*1.35);
        if(sightClear(entries,eye,b))lines.push([eye,b]);
      }
    }
  }
  return lines;
}
