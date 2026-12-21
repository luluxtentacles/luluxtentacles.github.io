import * as THREE from 'three';
// CC0 models are optional: a decoder/CDN failure must not stop the cast loading.
const models=new Map();

export async function loadVehicleArt(renderer){
 if(!renderer||typeof document==='undefined')return false;
 try{
  const [{GLTFLoader},{KTX2Loader},{MeshoptDecoder}]=await Promise.all([
   import('three/addons/loaders/GLTFLoader.js'),import('three/addons/loaders/KTX2Loader.js'),import('three/addons/libs/meshopt_decoder.module.js')]);
  
  const ktx=new KTX2Loader().setTranscoderPath('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/basis/').detectSupport(renderer);
  const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(['city-taxi','light-helicopter'].map(async name=>{
   try{const gltf=await loader.loadAsync(new URL('../assets/environment/'+name+'.glb',import.meta.url).href);models.set(name,gltf.scene);}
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
   if(/^(paint_body|skin|paint_navy)$/.test(m.name)){n.color.set(color);if(n.map&&name!=='light-helicopter')n.map=null;n.roughness=.56;}
   if(name==='light-helicopter')n.side=THREE.DoubleSide;
   if(/glass/.test(m.name)){
    if(name==='light-helicopter'){n.transparent=false;n.opacity=1;n.depthWrite=true;n.color.set(0x304653);n.roughness=.22;}
    else{n.transparent=true;n.opacity=.23;n.depthWrite=false;}
    n.transmission=0;
   }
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
