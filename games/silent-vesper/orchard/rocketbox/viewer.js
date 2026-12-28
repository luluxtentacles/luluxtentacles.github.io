const models={"Business_Female_04": 1, "Female_Adult_08": 1, "Female_Adult_12": 1, "Business_Female_01": 1, "Male_Adult_01": 1, "Male_Adult_08": 1, "Business_Male_02": 1, "Business_Male_05": 1};
import * as T from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const renderer=new T.WebGLRenderer({antialias:true,canvas:document.querySelector('canvas'),preserveDrawingBuffer:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(20,1,.01,40),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
scene.background=new T.Color(0x23313c);
const key=new T.DirectionalLight(0xffeadb,2),rim=new T.DirectionalLight(0xc5eaff,2.1);
key.position.set(-3,4,5);rim.position.set(4,4,-3);scene.add(key,rim,new T.HemisphereLight(0xf5f9ff,0xc9bcad,1.85));
let obj,point,dist,turn=0,zoom=1;
function render(){
 const c=renderer.domElement,w=c.clientWidth,h=c.clientHeight;
 if(c.width!==w||c.height!==h)renderer.setSize(w,h,false);
 cam.aspect=w/h;cam.updateProjectionMatrix();
 const r=dist/zoom*Math.max(1,h/w);
 cam.position.set(point.x+Math.sin(turn)*r,point.y,point.z+Math.cos(turn)*r);cam.lookAt(point);renderer.render(scene,cam)
}
async function show(src){
 if(obj){scene.remove(obj);obj.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const v of Object.values(o.material))if(v?.isTexture)v.dispose();o.material.dispose()}})}
 obj=(await loader.loadAsync(src)).scene;scene.add(obj);obj.updateMatrixWorld(true);
 const l=obj.getObjectByName('Bip01_LEye').getWorldPosition(new T.Vector3()),r=obj.getObjectByName('Bip01_REye').getWorldPosition(new T.Vector3());
 point=l.clone().lerp(r,.5);dist=l.distanceTo(r)*16;point.y-=dist*.023;render();
}
window.show=show;
const get=id=>document.getElementById(id),pick=get('model'),canvas=renderer.domElement;
for(const id of Object.keys(models))pick.add(new Option(id.replaceAll('_',' '),id));
let busy=false,drag;
function update(){
 if(!obj||busy)return;
 zoom=+get('zoom').value/100;
 obj.traverse(m=>{
 if(!m.morphTargetDictionary)return;
 for(const [name,i] of Object.entries(m.morphTargetDictionary)){
 const control=name.includes('MouthSmile')?'smile':name.includes('EyeBlink')?'blink':name.includes('BrowInnerUp')?'brow':null;
 if(control)m.morphTargetInfluences[i]=+get(control).value/100
 }});
 render();
}
function reset(){turn=0;for(const id of ['smile','blink','brow'])get(id).value=0;get('zoom').value=100;update()}
pick.onchange=async()=>{
 busy=true;pick.disabled=true;get('msg').textContent='Loading…';
 try{
 await show('./'+pick.value+'.high.glb');
 busy=false;reset();get('msg').textContent=pick.value;
 }catch(e){get('msg').textContent=e.message;console.error(e)}finally{pick.disabled=false}
};
get('reset').onclick=reset;
for(const [id,a] of Object.entries({front:0,angle:.75,profile:1.57}))get(id).onclick=()=>{turn=a;update()};
document.querySelectorAll('input').forEach(e=>e.oninput=update);
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(drag!=null){turn-=(e.clientX-drag)*.012;drag=e.clientX;update()}};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
new ResizeObserver(update).observe(canvas);pick.onchange()
