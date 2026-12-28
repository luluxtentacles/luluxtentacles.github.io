// Vesper keeps its animation skeleton. Bind the Rocketbox vertices to the
// corresponding V5 joints, preserving the source's per-mesh quantisation.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
export const models={
 city0:'Male_Adult_01',city1:'Female_Adult_12',city2:'Male_Adult_08',
 city3:'Business_Female_04',city4:'Business_Male_02',city5:'Business_Female_01',
 city6:'Business_Male_05',city9:'Female_Adult_08'
};
export function enabled(){
 const arg=new URLSearchParams(location.search).get('rocketbox');
 if(arg!==null)return arg==='1';
 try{return localStorage.getItem('vesper.rocketbox')==='1'}catch{return false}
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const axes={Pelvis:'pelvis',Spine:'spine_01',Spine1:'spine_02',Spine2:'spine_03',Neck:'neck_01',Head:'head'};
const limbs={Thigh:'thigh',Calf:'calf',Foot:'foot',Toe0:'ball',Clavicle:'clavicle',UpperArm:'upperarm',Forearm:'lowerarm',Hand:'hand'};
function key(name){
 const n=name.replace(/^Bip01_?/,'');
 if(axes[n])return axes[n];
 const part=n.match(/^([LR])_(.+)/);
 if(part)return (limbs[part[2]]||'hand')+'_'+part[1].toLowerCase();
 return 'head';
}
const at=o=>o.getWorldPosition(new T.Vector3());
export async function fitRocketbox(person,id,height){
 const label=models[id];
 if(!label||!enabled())return;
 try{
  const {scene}=await loader.loadAsync(new URL('../orchard/rocketbox/'+label+'.high.glb',import.meta.url).href);
  const root=person.root;
  root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  const byName=n=>root.getObjectByName(n);
  const source=n=>scene.getObjectByName('Bip01_'+n);
  const scale=height*.92/at(source('LEye')).y;
  const base=new T.Matrix4().makeScale(scale,scale,scale);
  base.setPosition(0,0,at(byName('head')).z-at(source('Head')).z*scale);
  const offsets={};
  // Adjust arm and leg chains to the game's resting pose.
  for(const side of ['L','R']){
   const suff='_'+side.toLowerCase();
   for(const chain of [['UpperArm','Forearm','Hand'],['Thigh','Calf','Foot','Toe0']]){
    for(let j=0;j<chain.length;j++){
     const n=chain[j],next=chain[j+1],k=limbs[n]+suff;
     const a=at(source(side+'_'+n)),b=at(byName(k));
     const q=new T.Quaternion();
     if(next)q.setFromUnitVectors(at(source(side+'_'+next)).sub(a).normalize(),at(byName(limbs[next]+suff)).sub(b).normalize());
     offsets[k]=new T.Matrix4().compose(b,q,new T.Vector3(scale,scale,scale)).multiply(new T.Matrix4().makeTranslation(-a.x,-a.y,-a.z));
    }
   }
  }
  const parts=[];
  scene.traverse(o=>{
   if(!o.isSkinnedMesh)return;
   const bones=[],inv=[];
   o.skeleton.bones.forEach((joint,i)=>{
    const k=key(joint.name),v=byName(k);
    bones.push(v);
    inv.push(v.matrixWorld.clone().invert().multiply(offsets[k]||base).multiply(joint.matrixWorld).multiply(o.skeleton.boneInverses[i]));
   });
   const mesh=o.clone(false);
   mesh.name='Rocketbox_'+o.name;
   mesh.bind(new T.Skeleton(bones,inv),o.bindMatrix.clone());
   mesh.frustumCulled=false;
   parts.push(mesh);
  });
  if(!parts.length)throw Error('Empty model');
  const old=[];root.traverse(o=>{if(o.isMesh)old.push(o)});
  old.forEach(o=>o.removeFromParent());root.add(...parts);
  root.userData.rocketbox=label;
 }catch(e){console.warn('Using original Vesper civilian',id,e)}
}
