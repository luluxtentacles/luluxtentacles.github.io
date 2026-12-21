// One enclosed stairwell, built identically on both sides of an area change.
// The maps swap while the camera is halfway up, so there is nothing to hide
// with a fade. Local frame: floor entrance at the origin, climbing toward -z.
import * as THREE from 'three';
export const STAIR={rise:3.06,foot:1.2,run:5.76,length:8.2,eye:1.62};
STAIR.mid={y:STAIR.rise/2,z:-(STAIR.foot+STAIR.run/2)};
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
 const {rise,foot,run,length}=STAIR,top=rise+3.2;
 box(3.6,.18,foot,0,-.09,-foot/2,step);
 for(let i=0;i<18;i++){
  const y=(i+1)*rise/18,z=-foot-(i+.5)*run/18;
  box(3.6,.19,run/18,0,y-.095,z,step);box(3.56,.026,.042,0,y+.008,z+run/36-.02,edge);
 }
 box(3.6,.18,length-foot-run,0,rise-.09,-(length+foot+run)/2,step);
 for(const x of [-1.9,1.9]){
  box(.2,top+.4,length,x,top/2,-length/2,wall);
  for(let z=1;z<length;z+=2)box(.04,.12,1,x*.93,rise*Math.min(1,Math.max(0,(z-foot)/run))+2.3,-z,edge);
 }
 box(3.8,.2,length,0,top+.1,-length/2,dark);
 for(const x of [-1.48,1.48])box(.64,3.2,.2,x,rise+1.6,-length,wall);
 box(3.6,.3,.2,0,rise+3.03,-length,wall);
 const leaves=[-1,1].map(side=>({side,leaf:box(1.16,2.88,.12,side*.58,rise+1.44,-length,door)}));
 return {group:g,leaves};
}

// Areas are cached, so anything hidden to clear the stairwell must be restored.
export function clearStairwellVolume(scene,root){
 scene.updateMatrixWorld(true);
 const inside=new THREE.Box3(new THREE.Vector3(-1.7,.2,-STAIR.length+.2),new THREE.Vector3(1.7,6,-.25));
 const toLocal=root.matrixWorld.clone().invert(),hidden=[];
 scene.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||!o.visible)return;
  for(let p=o;p;p=p.parent)if(p===root)return;
  if(new THREE.Box3().setFromObject(o).applyMatrix4(toLocal).intersectsBox(inside)){o.visible=false;hidden.push(o);}
 });
 root.userData.hidden=hidden;
}
export const restoreStairwellVolume=root=>{for(const o of root?.userData.hidden||[])o.visible=true;};
