import * as THREE from 'three';
import {EXPANSION_SPECS} from './expansion-layouts.js?v=sv100';
import {makeCityKit} from './city-kit.js?v=sv100';
import {tileMaterial,cargoCrate} from './scene-art.js?v=sv100';
import {facadeTexture} from './art-images.js?v=sv100';
import {createUrbanVehicle} from './vehicle-art.js?v=sv100';
export function buildExpansionDistrict(scene,id){
 const spec=EXPANSION_SPECS[id],kit=makeCityKit(19213+id.length*327,id==='canal'?'docks':'tower');
 const material=(color,roughness=.76,metalness=.15)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const stone=tileMaterial(material(spec.color),'concrete',4),metal=tileMaterial(material(0x4b555c,.48,.55),'steel',2),floor=tileMaterial(material(0x81868a),'pavers',12),dark=tileMaterial(material(0x424c52),'panel',2);
 const glow=new THREE.MeshBasicMaterial({color:spec.accent,toneMapped:false});
 const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o;};
 const image=(type,w,h,x,y,z,angle=0)=>{const map=facadeTexture(type),m=new THREE.MeshStandardMaterial({map,color:map?0xffffff:0x626c70,roughness:.72,side:THREE.DoubleSide});const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=angle;scene.add(o);return o;};
 const sign=(value,x,y,z,w=5)=>box(w,.68,.08,x,y,z,kit.marqueeMat(value,spec.accent,false));
 scene.background=new THREE.Color(0x101926);scene.fog=new THREE.FogExp2(0x192532,.0036);
 scene.add(new THREE.HemisphereLight(0xddebf7,0x655e5a,1.62));const key=new THREE.DirectionalLight(0xe8d6cb,2.1);key.position.set(-24,42,30);scene.add(key);
 box(26,.5,116,0,-.25,35,floor);
 // Gallery, stairs and continuous handrails above the rear plaza.
 box(25,.4,4.4,0,3.3,-13.7,stone);box(25,.11,.12,0,4.49,-11.53,metal);
 for(let x=-12;x<=12;x+=1.15)box(.055,.91,.055,x,4,-11.53,metal);
 for(const side of [-1,1]){
   for(let i=0;i<14;i++)box(1.8,(i+1)*.25,.62,side*11.8,(i+1)*.125,-3.05-i*.62,stone);
   for(let z=-8;z<16;z+=6){box(.20,4.6,.20,side*10.4,2.3,z,metal);box(.8,.11,.38,side*10.05,4.6,z,glow);}
 }
 box(28,8,.6,0,4,-16.4,stone);
 for(let i=-2;i<=2;i++){
   image(id==='datahub'?'server':id==='foundry'?'vent':id==='terminal'?'ticket':'service',3.8,3.1,i*4.9,1.75,-16.07);
   image(id==='canal'?'balcony':'officewindow',3.8,3.1,i*4.9,5.55,-16.06);
 }
 sign(spec.title.toUpperCase(),0,7.85,-15.9,13);
 if(id==='canal'){
   const water=material(0x294d54,.23,.55);
   for(const s of [-1,1]){box(15,.12,112,s*20.6,-.72,32,water);box(.35,.8,112,s*13.0,.4,32,stone);
    for(let z=-15;z<38;z+=7){box(.12,1.1,.12,s*13.15,.97,z,metal);box(.11,.09,6.8,s*13.15,1.5,z+3.4,metal);}
    for(let z=-30;z<45;z+=10){box(9,13,9,s*33,6.5,z,kit.facade(1,9,13));image('closedshop',6.5,3.6,s*28.45,1.9,z,s>0?-Math.PI/2:Math.PI/2);}
   }
 }else if(id==='foundry'){
   for(const s of [-1,1])for(let z=-10;z<=24;z+=10){
    const tank=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,6.8,28),metal);tank.position.set(s*15,3.4,z);scene.add(tank);
    box(1.5,.18,4.8,s*15,6.86,z,dark);box(.45,8,.45,s*19,4,z,metal);
    const prop=cargoCrate(0x8e7455,1.7,1.4,1.8);prop.position.set(s*13.5,0,z+3);scene.add(prop);
   }
   box(31,.75,1.1,0,8.2,-10,metal);
 }else if(id==='datahub'){
   for(const s of [-1,1])for(let z=-12;z<35;z+=6){
    box(4.5,9,5.8,s*15.25,4.5,z,kit.facade(7,6,12));
    image('server',4.7,3.25,s*12.94,2.0,z,s>0?-Math.PI/2:Math.PI/2);
    box(.11,.11,5.6,s*12.88,3.8,z,glow);
   }
   for(let z=-10;z<15;z+=7)box(26,.30,.28,0,7.9,z,metal);
 }else{
   for(const s of [-1,1]){
    box(5,.5,105,s*16.2,-.6,28,stone);
    for(const x of [s*15.6,s*17.0])box(.078,.12,104,x,-.29,28,metal);
    for(let z=-18;z<38;z+=10){
     box(2.8,2.95,9.6,s*16.3,1.18,z,metal);
     image('officewindow',8.6,1.35,s*14.85,1.55,z,s>0?-Math.PI/2:Math.PI/2);
     box(.06,.13,9.5,s*14.89,.75,z,glow);box(3.0,.14,9.65,s*16.3,2.73,z,dark);
    }
    image('ticket',2.3,2.35,s*12.65,1.45,-2,s>0?-Math.PI/2:Math.PI/2);
   }
   for(let z=-14;z<25;z+=7)box(36,.40,.32,0,6.7,z,metal);
 }
 // Real urban silhouettes and lit storefronts behind the playable gallery.
 for(let x=-55;x<=55;x+=11){const h=20+((x+60)*17%31);box(10,h,12,x,h*.5,-37,kit.facade(Math.abs(x)%10,10,h));}
 const v=createUrbanVehicle({variant:Object.keys(EXPANSION_SPECS).indexOf(id),color:0x65737b});v.position.set(-12.3,0,18);v.rotation.y=.14;scene.add(v);
 return {decor:[],updaters:[],rain:null};
}
