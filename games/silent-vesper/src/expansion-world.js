import {createPersonRig,updateLocomotion} from './characters.js?v=sv120';
import {CAST} from './config.js?v=sv107';
import {frontage} from './city-blocks.js?v=sv107';
import * as THREE from 'three';
import {EXPANSION_SPECS} from './expansion-layouts.js?v=sv107';
import {makeCityKit} from './city-kit.js?v=sv107';
import {tileMaterial,cargoCrate} from './scene-art.js?v=sv107';
import {facadeTexture} from './art-images.js?v=sv152';
import {addUrbanGround} from './urban-ground.js?v=sv107';
import {createUrbanVehicle} from './vehicle-art.js?v=sv161';
export function buildExpansionDistrict(scene,id){
 const spec=EXPANSION_SPECS[id],span=spec.span||1,kit=makeCityKit(19213+id.length*327,id==='canal'?'docks':'tower');
 const material=(color,roughness=.76,metalness=.15)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
 const stone=tileMaterial(material(spec.color),'concrete',4),metal=tileMaterial(material(0x4b555c,.48,.55),'steel',2),floor=tileMaterial(material(0x81868a),'pavers',12),dark=tileMaterial(material(0x424c52),'panel',2);
 const glow=new THREE.MeshBasicMaterial({color:spec.accent,toneMapped:false});
 const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o;};
 const image=(type,w,h,x,y,z,angle=0)=>{const map=facadeTexture(type),m=new THREE.MeshStandardMaterial({map,color:map?0xffffff:0x626c70,roughness:.72,side:THREE.DoubleSide});const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=angle;scene.add(o);return o;};
 const sign=(value,x,y,z,w=5)=>box(w,.68,.08,x,y,z,kit.marqueeMat(value,spec.accent,false));
 scene.background=new THREE.Color(0x101926);scene.fog=new THREE.FogExp2(0x192532,.0036);
 scene.add(new THREE.HemisphereLight(0xddebf7,0x655e5a,1.62));const key=new THREE.DirectionalLight(0xe8d6cb,2.1);key.position.set(-24,42,30);scene.add(key);
 addUrbanGround(scene,{y:id==='canal'?-.94:-.55,extent:760,detailExtent:420,spacing:30,centerZ:-25});
 if(id==='concourse'){
   // The car park and arcade share a street but have independent floor plates.
   // Keep the plaza and both entrance stairs clear of all trees and columns.
   const brass=material(0xa08153,.39,.58),wood=material(0x925c3e),water=material(0x285862,.17,.42);
   const warm=new THREE.MeshBasicMaterial({color:0xffdb9a});
   box(54,.5,44,0,-.25,-1,floor);
   box(82,.36,26,0,-.36,34,tileMaterial(material(0x363e45),'asphalt',9));
   box(66,.5,50,0,-.25,72,stone);
   for(let k=-8;k<=8;k++)if(Math.abs(k)!==2)box(2.6,.02,.12,k*4.6,-.17,34,stone);
   // A pedestrian spine flanked by two reflecting pools leads to the shops.
   box(15.5,.36,26,0,-.18,34,floor);
   for(let i=-4;i<=4;i++)box(.045,.012,25.8,i*1.5,.008,34,brass);
   for(const z of [24,44])box(15.5,.014,.14,0,.014,z,brass);
   for(const side of [-1,1]){
     for(let i=0;i<4;i++){
       const y=i*3.47;
       box(36,.28,21,0,y-.18,84,stone);
       box(.56,3.47,.58,side*16,y+1.7,75,stone);
       box(17,.12,.28,side*8.5,y+.78,73.7,metal);
       const car=createUrbanVehicle({variant:i+1,color:i%2?0x344451:0x886053});car.position.set(side*(11+i),y,77);scene.add(car);
     }
     box(.52,13.88,20,side*17.7,6.94,84,stone);
   }
   box(36,.28,21,0,13.74,84,stone);
   for(let i=-5;i<=5;i++)box(.09,.018,5.2,i*3.08,13.894,77,brass);
   for(const side of [-1,1]){
     const car=createUrbanVehicle({variant:side>0?1:3,color:0x4d6269});car.position.set(side*13.7,13.88,77);scene.add(car);
     for(const z of [-8,1,10,18]){
       const x=side*16;
       box(6,.48,7,x,.24,z,stone);box(5.7,.08,6.7,x,.52,z,material(0x405844));
       box(.28,2.8,.29,x,1.94,z,wood);
       for(let j=0;j<5;j++){
         const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),material([0x306752,0x478161,0x739158][j%3]));
         crown.position.set(x+Math.sin(j*2.4)*1.1,3.25+j*.32,z+Math.cos(j*2.4));crown.scale.set(1.55,1.33,1.7);scene.add(crown);
       }
       for(let j=0;j<4;j++)box(.12,.07,3.8,side*(12.45+j*.14),.49,z,wood);
       for(const dz of [-1.5,1.5])box(.52,.46,.12,side*12.65,.23,z+dz,metal);
     }
     box(4,.18,23,side*10,.10,34,water);
     for(const x of [7.9,12.1])box(.24,.37,23.2,side*x,.02,34,stone);
     for(const z of [25,33,41]){box(.17,4,.18,side*13,1.9,z,metal);box(.62,.2,.62,side*13,4,z,warm);}
     for(let j=0;j<4;j++){
       const z=-10+j*8;
       box(8,11.4,7.94,side*24,5.7,z,kit.facade(j+1,8,11.4));
       for(let k=0;k<2;k++){
         image(['retail','cafe','closedshop','officewindow'][(k+j)%4],7.4,3.3,side*19.92,2+k*4.25,z,-side*Math.PI/2);
         box(2.1,.21,8,side*19,3.98+k*4.25,z,brass);
         box(.09,.08,7.6,side*17.9,3.93+k*4.25,z,warm);
       }
     }
   }
   box(46,12,7,0,6,-20,kit.facade(5,46,12));
   for(let j=-3;j<=3;j++){
     const x=j*5.9;
     for(let k=0;k<3;k++){
       const y=k*3.5;
       image(['cafe','retail','officewindow','closedshop'][(j+k+4)%4],5.7,3.18,x,y+1.66,-16.41);
       box(.16,3.5,.55,x-2.9,y+1.75,-16.12,brass);
       box(5.9,.16,.86,x,y+3.39,-16.1,metal);
       box(5.6,.065,.08,x,y+3.24,-15.7,warm);
     }
   }
   box(26,.26,4.8,0,3.37,-13.75,stone);
   for(const s of [-1,1])for(let i=0;i<14;i++)box(1.8,(i+1)*.25,.61,s*11.7,(i+1)*.125,-3.2-i*.61,stone);
   box(26,.07,.08,0,4.32,-11.37,brass);
   for(let i=-12;i<=12;i+=2)box(.055,.84,.055,i,3.92,-11.37,metal);
   sign('MERIDIAN   /   CROSSING',0,11.3,-16.3,14);
   for(const side of [-1,1])for(let j=0;j<6;j++){
     const h=[17,34,12,53,28,40][j];box(12,h,13,side*(34+j*2),h/2,-14+j*15,kit.facade(j+1,12,h));
   }
   kit.addSkyline(scene,{zNear:-42,zFar:-190,xNear:8,xFar:95,perSide:15,minH:15,maxH:97,center:true,centerCount:6});
   return {decor:[],updaters:[],rain:null};
 }
 const updaters=[];
 if(id==='canal')box(26*span,.5,116,0,-.25,35,floor);
 else{
   const light=new THREE.DirectionalLight(0xffe0b9,1.6);light.position.set(4,15,22);scene.add(light);
   // Replace the blank apron below the scope with a cross avenue.
   box(26*span,.5,51,0,-.25,2.5,floor);
   box(26*span,.5,43,0,-.25,71.5,floor);
   const road=tileMaterial(material(0x474f58),'asphalt',8),paint=new THREE.MeshBasicMaterial({color:0xc4bda6});
   box(184,.24,22,0,-.26,39,road);
   // A pedestrian apron keeps the shop row connected to the mission.
   for(const side of [-1,1]){
     for(let i=0;i<4;i++){
       const x=side*(4+i*2.15);
       box(.08,.018,11,x,.016,22.35,metal);
       box(.80,.018,2.6,x,.018,25.8,paint);
     }
     box(1.55,.46,7,side*7,.23,21,stone);
     box(1.37,.21,6.78,side*7,.55,21,material(0x476454));
     box(1.3,.05,.07,side*7,.36,24.53,glow);
     for(const z of [17.8,24.2]){
       box(.21,.83,.21,side*5.6,.41,z,metal);
       box(.23,.12,.23,side*5.6,.75,z,glow);
     }
     const pool=new THREE.PointLight(0xffcd97,34,17,1.7);
     pool.position.set(side*8,4.2,21);scene.add(pool);
   }
   for(let x=-90;x<=90;x+=6)for(const z of [34,44])box(3,.012,.12,x,-.126,z,paint);
   for(const side of [-1,1]){
     for(const x of [-12,12]){
       const z=39+side*9.9;
       box(.13,5.4,.13,x,2.7,z,metal);
       box(.18,.18,1.5,x,5.36,z-side*.7,metal);
       box(.38,.08,.84,x,5.25,z-side*1.1,glow);
       box(.38,.92,.32,x,2.8,z-side*.18,dark);
       box(.18,.18,.05,x,3.02,z+.04,new THREE.MeshBasicMaterial({color:0x5de5ac}));
     }
     box(184,.018,.13,0,-.124,39+side*.17,glow);
     box(184,.22,1.9,0,-.115,39+side*10,stone);
     for(let i=-8;i<=8;i++)box(3,.018,.52,side*9,-.122,39+i,paint);
     for(let j=0;j<3;j++){
       const car=createUrbanVehicle({variant:[1,0,3][j],color:[0x596875,0xb2aa9b,0x683f39][j]});
       car.rotation.y=-side*Math.PI/2;scene.add(car);
       const move=(_,t)=>{
         const distance=t*10+j*56+(side>0?13:31);
         car.position.set(side*((distance%168+168)%168-84),-.13,39+side*(j%2?2.6:7));
         for(const wheel of car.userData.wheels||[])if(wheel.spin)wheel.spin.rotation.x=-distance/(wheel.radius||.34);
       };
       move(0,0);updaters.push(move);
     }
     // Parallel footways run past the shops, outside the combat plaza.
     for(let k=0;k<3;k++){
       const cast=CAST[(k+(side>0?4:0))%CAST.length],rig=createPersonRig(cast,cast.height||1.74);
       if(!rig)continue;
       const direction=k===1?-side:side,speed=1.12+k*.17;
       rig.root.rotation.y=direction*Math.PI/2;scene.add(rig.root);
       const walk=(dt,t)=>{
         rig.root.position.set(direction*((t*speed+k*36+76)%120-60),0,39+side*(9.55+(k%2)*.8));
         updateLocomotion(rig,speed,dt,true);
       };
       walk(0,0);updaters.push(walk);
     }
     for(let i=0;i<3;i++){
       const x=side*(19+i*11);
       box(10,8,13,x,3.9,19,frontage((i+(side>0?2:1))%4,10,8));
       const warm=new THREE.MeshBasicMaterial({color:side>0?0xe1a26b:0x78cec9});
       for(const k of [-4.36,-2,0,2,4.36])box(.11,3,.16,x+k,1.5,25.66,metal);
       box(10,.3,13.4,x,8.03,19,dark);
       for(let j=0;j<=i;j++)box(1.2,.74,1.4,x-3+j*1.5,8.49,23,stone);
       const brand=(side>0?['ORBIT','LUMEN','ATLAS']:['KITE','MISO','SAITO'])[i];
       box(6.6,1.1,.22,x,4.24,25.66,dark);
       box(5.7,.92,.05,x,4.24,25.81,kit.marqueeMat(brand,side>0?0xffbd84:0x75d6e9,false));
       for(const s of [-1,1])box(.12,.78,.08,x+s*3.07,4.24,25.81,warm);
       image((side===1?['retail','cafe','closedshop']:['cafe','retail','ticket'])[i],8,3,x,1.6,25.55);
       box(10,.27,2,x,3.33,26,metal);box(9,.08,.12,x,3.21,27,warm);
       box(4,1.1,3,x,8.4,19,metal);
     }
   }
 }
 // Every vantage stands on a real observation building, not midair.
 box(25*span,14,13,0,6.75,82,kit.facade(2,25*span,14));
 box(25*span,.22,13.2,0,13.77,82,stone);
 for(const side of [-1,1])box(.18,.9,12,side*12.2*span,14.32,82,metal);
 // Gallery, stairs and continuous handrails above the rear plaza.
 box(25*span,.4,4.4,0,3.3,-13.7,stone);box(25*span,.11,.12,0,4.49,-11.53,metal);
 for(let x=-12*span;x<=12*span;x+=1.15)box(.055,.91,.055,x,4,-11.53,metal);
 for(const side of [-1,1]){
   for(let i=0;i<14;i++)box(1.8,(i+1)*.25,.62,side*11.8*span,(i+1)*.125,-3.05-i*.62,stone);
   for(let z=-8;z<16;z+=6){box(.20,4.6,.20,side*10.4,2.3,z,metal);box(.8,.11,.38,side*10.05,4.6,z,glow);}
 }
 box(28*span,8,.6,0,4,-16.4,stone);
 for(let i=-2;i<=2;i++){
   image(id==='datahub'?'server':id==='foundry'?'vent':id==='terminal'?'ticket':'service',3.8*span,3.1,i*4.9*span,1.75,-16.07);
   image(id==='canal'?'balcony':'officewindow',3.8*span,3.1,i*4.9*span,5.55,-16.06);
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
 }else if(id==='terminal'){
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
 else if(id==='skyport'){
   // A cargo apron, jet bridge, terminal facade and parked aircraft.
   const tarmac=tileMaterial(material(0x4e575b),'asphalt',6);
   box(94,.42,92,0,-.24,-47,tarmac);
   for(const side of [-1,1]){
     box(9.5,.32,42,side*16,-.12,9,tarmac);
     for(let z=-9;z<31;z+=5.2){box(.15,.018,2.6,side*17.2,.06,z,glow);box(3.9,.018,.14,side*16.0,.06,z+1,metal);}
     box(8.6,8.2,22,side*21,4.1,-5,kit.facade(3,9,8));
     for(let z=-13;z<5;z+=5.5)image('shutter',4.7,4.9,side*16.65,2.52,z,side>0?-Math.PI/2:Math.PI/2);
     box(7.8,.32,3.3,side*19,7.6,10,metal);
     for(let i=0;i<3;i++){const crate=cargoCrate(0x706858,1.7,1.35,1.6);crate.position.set(side*16.5,0,6+i*3.2);scene.add(crate);}
   }
   const aircraft=material(0xb7c4c9,.36,.45),wing=material(0x687b85,.4,.50),glass=material(0x192d3b,.28,.55);
   const fuselage=new THREE.Mesh(new THREE.CylinderGeometry(1.9,1.9,25,24),aircraft);fuselage.rotation.x=Math.PI/2;fuselage.position.set(17,3,-36);scene.add(fuselage);
   const nose=new THREE.Mesh(new THREE.SphereGeometry(1,24,14),aircraft);nose.scale.set(1.9,1.9,3.6);nose.position.set(17,3,-23.5);scene.add(nose);
   for(const side of [-1,1]){const w=box(14,.22,6.0,17+side*7,2.4,-38,wing);w.rotation.y=side*.20;box(2.9,1.8,3,17+side*5.5,1.65,-36,wing);}
   box(.42,6.4,4.2,17,6,-47,aircraft);box(8.7,.18,2.8,17,4.3,-46,wing);
   for(let i=0;i<6;i++)box(.08,.68,1.3,15.08,3.45,-32-i*2.2,glass);
   sign('CINDER  /  AIR FREIGHT',0,8.8,-15.9,11);
 }else if(id==='glassgarden'){
   // Glass pavilion structural ribs with plants outside all combat lanes.
   const glass=new THREE.MeshStandardMaterial({color:0xa3cacc,metalness:.12,roughness:.23,transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide});
   const foliage=[material(0x4d7761,.94),material(0x6e8d51,.94),material(0x365b50,.98)];
   for(const side of [-1,1]){
     box(4.9,.32,33,side*15.2,-.12,3,stone);
     box(3.7,.65,29,side*15.2,.29,3,stone);
     for(let z=-10;z<18;z+=3.5){
       const x=side*15.2;
       box(.16,3.0,.16,x,1.99,z,metal);
       for(let k=0;k<3;k++){const f=new THREE.Mesh(new THREE.SphereGeometry(1,8,5),foliage[(k+Math.round(z))%3<0?0:(k+Math.round(z))%3]);f.scale.set(.62,.72,.57);f.position.set(x+(k-1)*.7,1.2+k*.43,z);scene.add(f);}
       box(.11,6.2,.12,side*12.55,3.1,z,metal);box(.12,6.2,.12,side*17.7,3.1,z,metal);
       box(5.2,.09,.12,side*15.15,6.15,z,metal);
       box(.055,4.7,3.36,side*17.76,3.6,z+1.72,glass);
     }
     box(5.5,.07,33,side*15.15,6.23,3,glass);
     box(.65,.15,33,side*12.75,.10,3,material(0x396e70,.35,.25));
   }
   for(const x of [-10,10])box(.21,7.2,.2,x,3.6,-15.2,metal);
   box(24,.24,.24,0,7.1,-15.3,metal);
   sign('VERDANT  /  GROWTH LAB',0,8.83,-15.9,11);
 }else if(id==='archive'){
   // Stone colonnade, steps, reading-room windows, sculpture gardens.
   const limestone=tileMaterial(material(0xb0a391),'masonry',3),bronze=material(0x696156,.39,.55);
   box(33,.28,3.4,0,.10,-17.8,limestone);
   for(let i=-5;i<=5;i++){
     const x=i*2.85;
     box(.92,.35,.92,x,.22,-15.38,limestone);
     const c=new THREE.Mesh(new THREE.CylinderGeometry(.35,.45,7.0,12),limestone);c.position.set(x,3.85,-15.38);scene.add(c);
     box(.8,.25,.8,x,7.4,-15.38,limestone);
   }
   box(32.5,.65,2.5,0,7.95,-15.6,limestone);
   for(const side of [-1,1]){
     box(6.3,.25,27,side*17,-.12,0,limestone);
     for(let z=-7;z<17;z+=7.5){
       box(2.4,.58,2.4,side*16.7,.29,z,limestone);const art=new THREE.Mesh(new THREE.TorusKnotGeometry(.74,.21,40,8),bronze);art.rotation.x=.5;art.position.set(side*16.7,1.5,z);scene.add(art);
       box(.14,3.2,.14,side*19,1.6,z,metal);box(.55,.18,.42,side*19,3.2,z,glow);
     }
   }
   sign('MARROW  /  CIVIC ARCHIVE',0,8.65,-15.9,13);
 }else if(id==='estate'){
   // Terraced apartments with balcony frames, lobby canopies and gardens.
   const brick=tileMaterial(material(0x82766e),'masonry',3),rail=material(0x43535b,.55,.65);
   for(const side of [-1,1]){
     for(let i=0;i<3;i++){
       const z=-7+i*12.7,h=13+i*3,x=side*19;
       box(9,h,11.6,x,h/2,z,kit.facade(1,11.6,h));
       box(9.2,.22,11.8,x,h+.11,z,stone);
       for(let y=3.6;y<h-1;y+=3.2){
         box(2.0,.19,9.5,side*13.65,y-.095,z,brick);
         box(.10,.9,9.5,side*12.7,y+.45,z,rail);
         for(let zz=-4.3;zz<=4.3;zz+=2.85)image('balcony',2.5,2.0,side*14.42,y+1.18,z+zz,side>0?-Math.PI/2:Math.PI/2);
       }
       box(2.3,.20,4.8,side*13.8,2.75,z,metal);
       image('cafe',4.6,2.2,side*14.45,1.4,z,side>0?-Math.PI/2:Math.PI/2);
     }
     for(let z=-5;z<21;z+=8){box(1.4,.64,2.6,side*13.1,.32,z,stone);box(1.25,.24,2.4,side*13.1,.70,z,material(0x47674f,.95));}
   }
   sign('LANTERN  /  RESIDENCES',0,8.8,-15.9,12);
 }
 // Real urban silhouettes and lit storefronts behind the playable gallery.
 for(let x=-44;x<=44;x+=11){const h=12+((x+60)*17%31);box(10,h,12,x,h*.5,-37,kit.facade(Math.abs(x)%10,10,h));}
 if(id==='foundry'){
   for(const s of [-1,1]){
     box(14,11,28,s*28,5.45,-2,kit.facade(1,14,11));
     for(let i=0;i<4;i++){
       box(.55,7,.55,s*21,3.45,11-i*6,metal);
       box(1.7,.15,4,s*20.6,6.8,11-i*6,glow);
     }
     for(const h of [3,4])box(14,.32,.4,s*22,h,-9,metal);
   }
 }
 const v=createUrbanVehicle({variant:Object.keys(EXPANSION_SPECS).indexOf(id),color:0x65737b});v.position.set(-12.3*span,0,18);v.rotation.y=.14;scene.add(v);
 return {decor:[],updaters,rain:null};
}
