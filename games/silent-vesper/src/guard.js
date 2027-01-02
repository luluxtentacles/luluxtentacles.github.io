import * as T from 'three';
let plate;
function makePlate(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;
 const c=canvas.getContext('2d');
 c.fillStyle='#273137';c.fillRect(0,0,256,512);
 for(let i=0;i<7500;i++){
  c.fillStyle=i%2?'#ffffff10':'#00000024';c.fillRect(i*17%256,i*i*37%509,1+i%4,1);
 }
 c.strokeStyle='#718087';c.lineWidth=3;c.strokeRect(9,9,238,494);
 c.fillStyle='#101619';c.fillRect(30,44,196,78);
 c.fillStyle='#577582';c.fillRect(41,56,174,54);
 c.fillStyle='#bbd5df';c.fillRect(41,56,174,4);
 c.font='bold 35px monospace';c.textAlign='center';c.fillStyle='#e1e4dd';c.fillText('GUARD',128,229);
 for(let x of [19,237])for(let y=20;y<500;y+=59){c.fillStyle='#a0a4a4';c.beginPath();c.arc(x,y,3,0,7);c.fill()}
 for(let x=27;x<230;x+=32){c.fillStyle='#dda645';c.beginPath();c.moveTo(x,451);c.lineTo(x+17,451);c.lineTo(x+7,474);c.lineTo(x-10,474);c.fill()}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const rim=new T.MeshStandardMaterial({color:0x171e23});
 return new T.Mesh(new T.BoxGeometry(.76,1.52,.055),[rim,rim,rim,rim,new T.MeshStandardMaterial({map}),rim]);
}
export function poseGuard(p,solve){
 const {root,bones:b}=p.rig;
 if(!p.guardPlate){
  plate??=makePlate();
  p.guardPlate=plate.clone();root.add(p.guardPlate);
 }
 const m=p.guardPlate;
 m.visible=p.shieldHP>0&&!p.down&&!p.dying&&p.vaultPhase==null;
 if(!m.visible)return;
 const scale=(p.height||1.78)/1.78;
 m.scale.setScalar(scale);m.position.set(.065*scale,1.07*scale,.35*scale);
 const grip=root.localToWorld(new T.Vector3(.19,1.12,.26).multiplyScalar(scale));
 solve(b.upperarm_l,b.lowerarm_l,b.hand_l,grip,new T.Vector3(0,-1,0));
}
export function guardPose(p){
 const m=p.guardPlate;
 if(!m?.visible||!p.rig.root.visible||!p.shieldHP||p.down)return;
 m.updateWorldMatrix(true,false);
 return m.matrixWorld.clone();
}
const bounds=new T.Box3(new T.Vector3(-.38,-.76,-.0275),new T.Vector3(.38,.76,.0275));
export function plateHit(matrix,origin,dir){
 const ray=new T.Ray(origin.clone(),dir.clone()).applyMatrix4(matrix.clone().invert());
 const point=ray.intersectBox(bounds,new T.Vector3());
 if(point){point.applyMatrix4(matrix);return {point,s:origin.distanceTo(point),zone:'plate',head:false}}
}
export function breakPlate(p,damage=1){
 p.shieldHP=Math.max(0,p.shieldHP-damage);
 if(!p.shieldHP&&p.guardPlate)p.guardPlate.visible=false;
 return p.shieldHP;
}

// Emit once even when a death animation bypasses the normal pose update.
const bursts=new WeakMap();
const shardShape=new T.TetrahedronGeometry(1),steel=new T.MeshStandardMaterial({color:0x53636a,roughness:.68});
export function stepPlates(scene,actors,dt){
 let active=bursts.get(scene);
 for(const p of actors||[]){
  const m=p.guardPlate;
  if(!m||p.fractured||!(p.down||p.dying||p.shieldHP<=0))continue;
  p.fractured=true;p.shieldHP=0;m.visible=false;
  m.updateWorldMatrix(true,false);
  const pieces=new T.InstancedMesh(shardShape,steel,24),states=[];
  pieces.frustumCulled=false;
  for(let j=0;j<24;j++){
   const pos=new T.Vector3((j%4-1.5)*.18,(Math.floor(j/4)-2.5)*.245,0).applyMatrix4(m.matrixWorld);
   const v=new T.Vector3((Math.random()-.5)*3,Math.random()*2.1,(Math.random()-.5)*3);
   states.push({pos,v});
  }
  scene.add(pieces);
  if(!active)bursts.set(scene,active=[]);
  active.push({pieces,states,t:0,floor:(p.y||0)+.04});
 }
 if(!active?.length)return;
 const tmp=new T.Object3D();
 for(let i=active.length-1;i>=0;i--){
  const a=active[i];a.t+=dt;
  if(a.t>=1.1){a.pieces.removeFromParent();a.pieces.dispose();active.splice(i,1);continue}
  a.states.forEach(({pos,v},j)=>{
   v.y-=dt*10;pos.addScaledVector(v,dt);
   if(pos.y<a.floor){pos.y=a.floor;v.y*=-.24;v.x*=.65;v.z*=.65}
   tmp.position.copy(pos);tmp.rotation.set(j+a.t*6,j*3+a.t*5,2*j);
   tmp.scale.set(.14,.19,.036).multiplyScalar(Math.min(1,(1.1-a.t)*4));
   tmp.updateMatrix();a.pieces.setMatrixAt(j,tmp.matrix);
  });
  a.pieces.instanceMatrix.needsUpdate=true;
 }
}
