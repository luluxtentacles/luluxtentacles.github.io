// Vesper keeps its animation skeleton. Bind the Rocketbox vertices to the
// corresponding V5 joints, preserving the source's per-mesh quantisation.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {fieldKit,choice} from './field-kit.js?v=ion1';
import {roster,shades} from './roster58.js';
import {paintHair,savedDye} from './hair58.js?v=body1';
const expanded=true;
const gallery=location.pathname.endsWith('/cast.html')&&new URLSearchParams(location.search).get('gallery')==='1';
export function duty(id){
 // Duty assignments are separate from the source gallery slots.
 if(gallery)return roster[id];
 if(id==='l')return roster.e8;
 if(id==='s')return roster.e1;
 if(/^e[0-9]+$/.test(id)){
  const n=Number(id.slice(1));
  return n>=8?roster.l:n%2?roster.s:roster.sub;
 }
 if(['sub-f','sniper-f','warden','monica','pilot','lotus','matron','inspector'].includes(id))return roster.l;
 if(['baron','conductor','curator','magician'].includes(id))return roster.sub;
 return roster[id];
}
export const models={
 city0:'Male_Adult_01',city1:'Female_Adult_12',city2:'Male_Adult_08',
 city3:'Business_Female_04',city4:'Business_Male_02',city5:'Business_Female_01',
 city6:'Business_Male_05',city9:'Female_Adult_08'
};
export function enabled(){
 return new URLSearchParams(location.search).get('rocketbox')!=='0';
}
const assets=new Map();
function load(label){
 if(!assets.has(label))assets.set(label,loader.loadAsync(new URL(expanded?'../orchard/bodies/'+label+'.glb':'../orchard/rocketbox/'+label+'.high.glb',import.meta.url).href));
 return assets.get(label);
}
export function trimSkin(mesh,height){
 if(!height){mesh.geometry.computeBoundingBox();height=mesh.geometry.boundingBox.max.y}
 const geo=mesh.geometry.clone(),pos=geo.attributes.position,idx=geo.index;
 const keep=[];
 for(let i=0;i<(idx?.count??pos.count);i+=3){
  const a=idx?idx.getX(i):i,b=idx?idx.getX(i+1):i+1,c=idx?idx.getX(i+2):i+2;
  if(Math.max(pos.getY(a),pos.getY(b),pos.getY(c))<height*.872)keep.push(a,b,c);
 }
 // Tuck the old neck inside the new head's neck at the join.
 for(let i=0;i<pos.count;i++){
  const w=1-.38*T.MathUtils.smoothstep(pos.getY(i)/height,.835,.87);
  pos.setX(i,pos.getX(i)*w);pos.setZ(i,pos.getZ(i)*w);
 }
 geo.setIndex(keep);
 mesh.geometry=geo;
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
export async function fitRocketbox(person,cast,height,body){
 const id=cast.id;
 const pool=body.startsWith('f_')?[1,3,5,9]:[0,2,4,6];
 const hash=Array.from(id).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
 const label=expanded?duty(id):models[id]||models['city'+pool[hash%4]];
 if(!label||!enabled())return;
 try{
  const {scene}=await load(label);
  const root=person.root;
  root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  const byName=n=>root.getObjectByName(n);
  const source=n=>scene.getObjectByName('Bip01_'+n);
  const scale=height*.92/at(source('LEye')).y;
  const base=new T.Matrix4().makeScale(scale,scale,scale);
  base.setPosition(0,0,at(byName('head')).z-at(source('Head')).z*scale);
  const offsets={};
  // Adjust arm and leg chains to the game's resting pose.
  if(expanded)for(const side of ['L','R']){
   const suff='_'+side.toLowerCase();
   for(const chain of [['UpperArm','Forearm','Hand'],['Thigh','Calf','Foot','Toe0']]){
    for(let j=0;j<chain.length;j++){
     const n=chain[j],next=chain[j+1],k=limbs[n]+suff;
     const a=at(source(side+'_'+n)),b=at(byName(k));
     const q=new T.Quaternion();
     if(next)q.setFromUnitVectors(at(source(side+'_'+next)).sub(a).normalize(),at(byName(limbs[next]+suff)).sub(b).normalize());
     if(n==='Hand'){
      const knuckle=source(side+'_Finger2');
      if(knuckle)q.setFromUnitVectors(at(knuckle).sub(a).normalize(),b.clone().sub(at(byName('lowerarm'+suff))).normalize());
     }
     offsets[k]=new T.Matrix4().compose(b,q,new T.Vector3(scale,scale,scale)).multiply(new T.Matrix4().makeTranslation(-a.x,-a.y,-a.z));
    }
   }
  }
  const parts=[];
  scene.traverse(o=>{
   if(!o.isSkinnedMesh||(!expanded&&!/_(head|opacity)$/.test(o.material.name)))return;
   const bones=[],inv=[];
   o.skeleton.bones.forEach((joint,i)=>{
    const k=key(joint.name),v=byName(k);
    bones.push(v);
    // Finger joints share a hand driver. Curl each digit about its own knuckle
    // in source space, keeping the wrist and thumb independent.
    let bind=offsets[k]||base;
    const digit=expanded&&joint.name.match(/^Bip01_([LR])_Finger([1-4])([12]?)$/);
    if(digit){
     const [,side,num,segment]=digit;
     const pivot=at(source(side+'_Finger'+num));
     const angle=(side==='L'?-1:1)*(.12+.036*Number(num)+.07*Number(segment));
     const curl=new T.Matrix4().makeTranslation(...pivot.toArray())
       .multiply(new T.Matrix4().makeRotationZ(angle))
       .multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));
     bind=bind.clone().multiply(curl);
    }
    inv.push(v.matrixWorld.clone().invert().multiply(bind).multiply(joint.matrixWorld).multiply(o.skeleton.boneInverses[i]));
   });
   const mesh=o.clone(false);
   mesh.name='Rocketbox_'+o.name;
   mesh.bind(new T.Skeleton(bones,inv),o.bindMatrix.clone());
   mesh.frustumCulled=false;
   parts.push(mesh);
  });
  if(!parts.length)throw Error('Empty model');
  const old=[];root.traverse(o=>{if(expanded){if(o.isMesh)old.push(o);return}
    if(o.name.startsWith('SkinBody'))trimSkin(o,height);
    else if(o.isMesh&&/^(Hair_|Eyes_|Eyebrows_|Eyelashes_)/.test(o.name))old.push(o)});
  old.forEach(o=>o.removeFromParent());root.add(...parts);
  root.userData.rocketbox=label;
  cast.rocketbox=label;
  if(expanded){
   root.userData.fullBody=true;
   cast.fullBody=true;
   fieldKit(root,cast,choice(id,label));
   cast.baseHair=shades[label];
   if(!location.pathname.endsWith("/cast.html"))paintHair(root,cast,savedDye(id));
  }
 }catch(e){console.warn('Using original Vesper character',id,e)}
}
