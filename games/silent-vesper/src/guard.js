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
export function breakPlate(p){
 p.shieldHP=Math.max(0,p.shieldHP-1);
 if(!p.shieldHP&&p.guardPlate)p.guardPlate.visible=false;
 return p.shieldHP;
}
