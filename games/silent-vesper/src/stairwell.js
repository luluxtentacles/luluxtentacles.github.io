// One enclosed stairwell, built identically on both sides of an area change.
// The maps swap while the camera is halfway up, so there is nothing to hide
// with a fade. Local frame: floor entrance at the origin, climbing toward -z.
import * as THREE from 'three';
import {firePlan} from './fire-stairs.js?v=sv164';
const plan=firePlan(3.06);
export const STAIR={...plan,length:plan.gap,eye:1.62};
export const isContinuousClimb=(from,to)=>{
 const r=from?.arcadeLayout?.rooms?.at(-1);
 return !!(from?.mode==='vcop'&&!from.roofExtraction&&to?.roofExtraction&&r?.enclosed&&!from.arcadeLayout.train);
};
export function buildStairwell(){
 const g=new THREE.Group();g.name='stairwell';
 // Unlit, unfogged materials look the same whichever scene's lights are active.
 const mat=color=>new THREE.MeshBasicMaterial({color,fog:false});
 const wall=mat(0x2c3942),step=mat(0x59636a),edge=mat(0xf0ce95),door=mat(0x46545d),dark=mat(0x1a2229);
 const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;};
 const {rise,length}=STAIR,top=rise+3.2;
 for(const [w,h,d,x,y,z,id] of plan.parts)box(w,h,d,x,y,-z,{wall,floor:step,trim:edge}[id]);
 for(const side of [-1,1])box(.2,top,length,side*2.65,top/2,-length/2,wall);
 box(5.5,.2,length,0,top,-length/2,dark);
 const leaves=[-1,1].map(side=>({side,leaf:box(1.16,2.88,.12,side*.58,rise+1.44,-length,door)}));
 return {group:g,leaves};
}

// Areas are cached, so anything hidden to clear the stairwell must be restored.
export function clearStairwellVolume(scene,root){
 scene.updateMatrixWorld(true);
 const inside=new THREE.Box3(new THREE.Vector3(-2.55,.2,-STAIR.length+.2),new THREE.Vector3(2.55,6,-.25));
 const toLocal=root.matrixWorld.clone().invert(),hidden=[];
 scene.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||!o.visible)return;
  for(let p=o;p;p=p.parent)if(p===root)return;
  if(new THREE.Box3().setFromObject(o).applyMatrix4(toLocal).intersectsBox(inside)){o.visible=false;hidden.push(o);}
 });
 root.userData.hidden=hidden;
}
export const restoreStairwellVolume=root=>{for(const o of root?.userData.hidden||[])o.visible=true;};
