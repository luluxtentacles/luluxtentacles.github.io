import * as THREE from 'three';
// CC0 models are optional: a decoder/CDN failure must not stop the cast loading.
const models=new Map(),clips=new Map();
let cloneRig=null;
export async function loadVehicleArt(renderer){
 if(!renderer||typeof document==='undefined')return false;
 try{
  const [{GLTFLoader},{KTX2Loader},{MeshoptDecoder},{clone}]=await Promise.all([
   import('three/addons/loaders/GLTFLoader.js'),import('three/addons/loaders/KTX2Loader.js'),import('three/addons/libs/meshopt_decoder.module.js'),import('three/addons/utils/SkeletonUtils.js')]);
  cloneRig=clone;
  const ktx=new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(renderer);
  const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(['city-taxi','light-helicopter','warden'].map(async name=>{
   try{const gltf=await loader.loadAsync(new URL('../assets/environment/'+name+'.glb',import.meta.url).href);models.set(name,gltf.scene);clips.set(name,gltf.animations);}
   catch(e){console.warn('Optional CC0 vehicle unavailable:',name,e);}
  }));
  ktx.dispose();return true;
 }catch(e){console.warn('Optional vehicle decoder unavailable',e);return false;}
}
export function vehicleMesh(name,color,open=false){
 const template=models.get(name);if(!template)return null;
 const root=new THREE.Group(),model=template.clone(true);
 root.add(model);model.rotation.y=Math.PI; // game vehicles face -Z
 model.traverse(o=>{
  if(o.name==='roof_sign'||o.name==='lace_covers'||(open&&(/glass_rear_[LR]/.test(o.name)||/door_R[LR]$/.test(o.name)&&name==='light-helicopter')))o.visible=false;
  if(!o.isMesh)return;
  const copy=m=>{
   const n=m.clone();
   if(/^(paint_body|skin|paint_navy)$/.test(m.name)){n.color.set(color);if(n.map)n.map=null;n.roughness=.56;}
   if(/glass/.test(m.name)){n.transparent=true;n.opacity=.23;n.depthWrite=false;n.transmission=0;}
   return n;
  };
  o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);o.castShadow=true;o.receiveShadow=true;
 });
 if(name==='city-taxi'){
  root.userData.wheels=[];
  for(const code of ['FL','FR','RL','RR']){
   const spin=model.getObjectByName('wheel_'+code),pivot=code[0]==='F'?model.getObjectByName('steer_'+code):spin;
   if(!spin||!pivot)continue;
   const tyre=spin.children.find(o=>o.isMesh)||spin;
   root.userData.wheels.push({pivot,spin,tyre,front:code[0]==='F',side:code[1]==='L'?-1:1,radius:.305,damaged:false});
  }
  root.userData.driverSeat=new THREE.Vector3(-.37,1.25,-.43);
 }else{
  root.userData.rotor=model.getObjectByName('main_rotor');root.userData.tailRotor=model.getObjectByName('tail_rotor');
 }
 return root;
}

// Quaternius CC0 articulated model: clone independent joint transforms and
// derive the collision volumes from its actual skinned geometry.
export function wardenModel(){
 const template=models.get('warden');if(!template||!cloneRig)return null;
 const model=cloneRig(template),mixer=new THREE.AnimationMixer(model),animations=clips.get('warden')||[];
 const walk=animations.find(c=>c.name==='Walk_Holding'),idle=animations.find(c=>c.name==='Idle');
 const action=mixer.clipAction(walk||idle);action.play();mixer.update(.06);
 model.updateMatrixWorld(true);return {model,mixer,action};
}
