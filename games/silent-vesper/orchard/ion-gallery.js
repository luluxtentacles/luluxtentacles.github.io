import {floorMaterial} from './finishes.js?v=stone1';
import * as T from 'three';
// Same retail atlas and local +X axis as the Orchard district's ION entrance.
const atlas=await new T.TextureLoader().loadAsync(new URL('./interior.png',import.meta.url).href);
atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
// Keep the central aisle open from the promenade to the rear merchandise.
function boutique(box,x,z,s,w,i){
 const at=(u,y,d,a,b,c,m)=>box(x+u,y,z+s*d,a,b,c,m);
 const wood=[0x8a5542,0x243e45,0x653444,0x473631][i%4],gold=0xd3a86d;
 at(0,-.065,2,w,.13,4.4,0xdacfc2);
 at(0,3.05,2,w,.16,4.4,wood);
 for(const side of [-1,1]){
  at(side*(w/2-.055),1.5,2,.11,3,4.3,wood);
  at(side*(w/2-.12),1.5,.01,.1,3,.16,gold);
  at(side*w*.29,2.94,2,.14,.055,3.8,0xfff3cb);
  // Side displays face the approaching player along the arcade.
  for(const h of [1.4,2.02,2.64]){
   at(side*(w/2-.34),h,1.85,.55,.055,3.44,gold);
   at(side*(w/2-.34),h-.046,1.85,.5,.025,3.4,0xffefc1);
   for(let k=0;k<6;k++){
    const tone=[0xf2cfab,0x698b88,0xba664b,0x252733,0xe4e1d2][(i+k+Math.round(h*2))%5];
    at(side*(w/2-.36),h+.18,.45+k*.54,.35,.31,.41,tone);
    at(side*(w/2-.54),h+.21,.45+k*.54,.022,.045,.38,gold);
   }
  }
  const u=side*(w/2-.65);
  at(u,.4,1.35,1,.8,1.95,wood);
  at(u,.84,1.35,1.05,.09,2,gold);
  for(let j=0;j<4;j++)at(u,1.03,.73+j*.4,.5,.32,.28,[0xe9d7a8,0x8d3a36,0x4b696d,0xfff5d2][(i+j)%4]);
 }
 for(let j=0;j<3;j++){
  at(0,.45+j*.65,3.54,w-.25,.065,.52,wood);
  at(0,.49+j*.65,3.27,w-.25,.025,.03,0xffeaba);
  for(let k=-4;k<=4;k++)at(k*w*.095,.64+j*.65,3.52,w*.067,.31,.25,[gold,0x6e9094,0xb76642,0x292a2f,0xede4ce][(k+j+i+5)%5]);
 }
}
export function gallery(root,box,sign,level,ascent){
 const brass=0xc39a60,stone=0xeee5d6,trim=0x382c2b,light=0xfff3da,ink=0x171e26;
 let seed=27;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 const floor=new T.Mesh(new T.PlaneGeometry(27,18),floorMaterial('marble',27,18*root.scale.z));floor.rotation.x=-Math.PI/2;floor.position.x=10.5;root.add(floor);
 box(10.5,7.6,0,27,.22,18,stone);if(level===4)box(-3,3.8,0,.2,7.6,18,trim);
 else for(const s of [-1,1])box(-3,3.8,s*6.91,.2,7.6,4.18,trim);
 // Brushed brass ceiling tracks, recessed luminaires and return air grilles.
 for(let i=0;i<9;i++){
  const x=-1.5+3*i;
  for(const s of [-1,1]){
   box(x,7.43,s*3.4,2.99,.11,.35,trim);
   box(x,7.362,s*3.4,2.62,.024,.21,light);
   box(x,7.41,s*3.66,2.99,.12,.044,brass);
   box(x,7.42,s*1.55,1.38,.1,.55,brass);
   for(let j=-3;j<=3;j++)box(x,7.35,s*1.55+j*.063,1.31,.045,.029,trim);
  }
 }
 const sheets=Array.from({length:4},(_,i)=>{const m=atlas.clone();m.repeat.set(1,.249);m.offset.y=.75-i*.25;m.needsUpdate=true;return new T.MeshBasicMaterial({map:m})});
 if(level===4){art(root,box,sign);return}
 const names=level===2?['SILHOUETTE','LUMEN','MUSE','THREAD']:['ATELIER','MERIDIAN','FORM   /   08','GALLERIA'];
 function shop(x,y,z,side,i,width){
  const window=new T.Mesh(new T.PlaneGeometry(width,2.95),sheets[i]);
  // Open the upper design shop directly onto the mezzanine.
  if(y&&x===(ascent?7.125:20.625)){
   box(x,3.9,z+side*2,width,.15,4.3,stone);
   for(const k of [-1,1]){
    box(x+k*3.22,5.5,z+side*2,.13,3.2,4.1,trim);
    box(x+k*2.55,4.41,z+side*1.7,1.1,.9,2.9,trim);
    for(let j=0;j<4;j++)box(x+k*2.55,5.04,z+side*(.8+j*.55),.65,.36,.4,j%2?brass:stone);
    box(x+k*1.34,5.47,z,.09,3.1,.12,brass);
   }
   window.position.set(x,5.48,z+side*4);window.rotation.y=side>0?Math.PI:0;root.add(window);
   box(x,7.02,z,width,.5,.24,trim);
   box(x,6.69,z-side*.14,width,.09,.22,light);
   for(const k of [-1,1])box(x+k*1.3,5.45,z-side*.08,.065,2.68,.06,light);
   sign(x,7.02,z-side*.15,4,.42,names[i],'#251e19',side);
   box(x,4.34,side*5.99,4,.71,.12,trim);
   return;
  }
  if(!y)boutique(box,x,z,side,width,i);
  window.position.set(x,y+1.52,z+(y?0:side*4));window.rotation.y=side>0?Math.PI:0;root.add(window);
  const edge=z-side*.16;
  box(x,y+3.36,z,width,.79,.29,trim);box(x,y+3,edge,width,.038,.07,light);
  if(y)box(x,y+.09,edge,width,.18,.15,brass);
  sign(x,y+3.4,z-side*.17,width*.69,.56,names[i],'#241f20',side);
  if(y)for(let j=-2;j<=2;j++)box(x+j*width/4,y+1.54,edge,.046,2.95,.055,brass);
 }
 for(const side of [-1,1]){
  const s=side;
  for(let i=0;i<4;i++){
   const x=.375+i*6.75;
   // Keep the live shop entrances. Open the adjoining bay to a deep side arcade.
   if(i===(ascent?2:1)){
    const depth=13.5;
    const pavement=new T.Mesh(new T.PlaneGeometry(6.73,depth),floorMaterial('marble',6.73,depth*root.scale.z));
    pavement.rotation.x=-Math.PI/2;pavement.position.set(x,0,s*(9+depth/2));root.add(pavement);
    box(x,3.72,s*15.7,6.74,.17,13.6,stone);
    for(const side of [-1,1])for(let j=0;j<3;j++){
     const z=s*(11.22+j*4.47),cx=x+side*3.3;
     const panel=new T.Mesh(new T.PlaneGeometry(4.38,2.81),sheets[(j+level+(side>0?1:0))%4]);
     panel.position.set(cx,1.46,z);panel.rotation.y=-side*Math.PI/2;root.add(panel);
     box(cx,3.27,z,.13,.76,4.48,trim);
     box(cx-side*.08,2.91,z,.06,.05,4.39,light);
     box(cx,1.48,z-s*2.21,.12,2.96,.1,brass);
     box(x+side*1.95,3.57,z,.18,.06,4.08,light);
    }
    shop(x,0,s*22.46,s,level%4,6.73);
    sign(x,3.32,s*8.85,4.7,.54,level===1?'Galleria     /     West wing':'Fashion     /     East wing','#302722',s);
   }else shop(x,0,s*8.8,s,(i+(s===1?2:0)+(level===2?1:0))%4,6.73);
   shop(x,3.85,s*8.8,s,(i+1)%4,6.73);
   
   box(x+3.33,3.7,s*8.36,.38,7.45,.8,stone);
   box(x+3.33,1.86,s*7.93,.11,3.71,.09,brass);
   for(const j of [-1,1])box(x+1.3*j,3.64,s*6.8,.4,.06,.4,light);
  }
  // Mezzanine, brass balustrade and twin inlaid wayfinding strips.
  box(10.5,3.84,s*7.44,27,.27,3,stone);
  for(const y of [3.7,3.97,4.96])box(10.5,y,s*5.95,27,.065,.1,y===3.7?light:brass);
  for(let i=0;i<46;i++)box(-3+i*.6,4.46,s*5.95,.038,1,.038,brass);
  for(const z of [4.95,5.18])box(10.5,.009,s*z,27,.014,.06,brass);
  for(const x of [2.4,21.8]){
   box(x,.31,s*6.43,2,.62,1.08,trim);box(x,.63,s*6.43,2.05,.06,1.12,brass);
   for(let i=0;i<22;i++)box(x+rand()*1.6,.84+rand()*.31,s*6.43+rand()*.7-.35,.19,.3+rand()*.38,.2,[0x296247,0x679752,0x436b43][i%3],rand()-.5);
  }
  box(24,2,s*6.9,.22,4,4.2,trim);
  shopEnd(s);
 }
 function shopEnd(s){
  const m=new T.Mesh(new T.PlaneGeometry(4.05,2.92),sheets[s===1?0:1]);m.rotation.y=-Math.PI/2;m.position.set(23.87,1.55,s*6.9);root.add(m);
  sign(23.85,3.41,s*6.9,3.9,.53,s===1?'ATELIER':'MERIDIAN','#241f20');
 }
 for(let i=0;i<29;i++){
  const x=-2.5+i*.94;
  box(x,7.22,0,.1,.44,11.6,brass);
  for(const s of [-1,1])box(x,6.89,s*(4+.6*Math.cos(x*.6)),.96,.09,.28,light);
 }
 for(const x of level===1?[11,18]:[])for(const radius of [1.3,2.2]){
  const ring=new T.Mesh(new T.TorusGeometry(radius,.055,8,56),new T.MeshBasicMaterial({color:0xffedbe}));ring.position.set(x,5.26+radius*.24,0);ring.rotation.x=Math.PI/2;root.add(ring);
  for(const s of [-1,1])box(x,6.47,s*radius,.023,1.86,.023,brass);
 }
 if(level===2){
  for(const s of [-1,1]){
   for(const x of [5,22]){
    box(x,2.6,5.74*s,.58,5.2,.58,trim);
    for(const j of [-1,1])box(x+.27*j,2.61,5.42*s,.04,5.1,.04,light);
   }
  }
  for(let i=0;i<34;i++){
   const x=1+i*.66,y=6.2+Math.sin(i*.28)*.5;
   box(x,y,0,.61,.12,9.6,i%4===0?light:0x875546);
   for(const s of [-1,1])box(x,(y+7.3)/2,4.25*s,.02,7.3-y,.02,trim);
  }
 }
 box(24,5.32,0,.26,4.46,18,ink);
 for(const y of [3.11,6.94])box(23.82,y,0,.08,.06,18,brass);
 sign(23.83,5.31,0,11,1.82,level===1?'I O N    O R C H A R D':'L 2     /     F A S H I O N','#121c26');
 sign(23.77,3.62,0,8,.8,level===1?'↓   B4    /    FOOD OPERA':'↓   Level 1    /    ION²    •    Orchard Road','#992239');
 for(const s of [-1,1]){box(23.7,1.55,s*4.83,.51,3.1,.26,brass);box(23.31,1.55,s*4.83,.07,3.08,.09,light)}
}

// Original works for the Level 4 exhibition.
function art(root,box,sign){
 const white=0xeae9e3,black=0x242323;
 for(const s of [-1,1]){
  // Open the upper exhibition bays onto the main hall.
  box(10,1.86,s*7,28,3.72,.24,white);
  box(10,5.65,s*12.1,28,3.9,.24,black);
  box(10,3.86,s*8.92,28,.23,6.16,white);
  box(10,3.87,s*5.85,28,.22,.07,black);
  box(10,4.91,s*5.85,28,.055,.065,0xc39a60);
  for(let j=0;j<=56;j++)box(-4+j*.5,4.44,s*5.85,.035,.94,.04,black);
  for(let j=0;j<5;j++){
   const u=-1.2+j*5.5;
   box(u,5.68,s*11.6,5.3,3.38,.16,white);
   box(u,7.12,s*10.8,4.8,.06,.3,0xfff1d7);
   box(u,5.72,s*11.45,3.1,1.93,.12,[0x24556b,0xcc9141,0x934333][j%3]);
   box(u+.66,5.62,s*11.36,.7,1.29,.055,0xf6dfae);
   box(u-2.68,5.64,s*10.1,.18,3.32,3.5,black);
  }
  box(24,2,s*6,.2,4,2.45,white);
  for(let i=0;i<5;i++){
   const x=.6+i*5;
   box(x,2,s*6.82,.08,4,.08,black);
   box(x,7.1,0,.11,.12,14,black);
   box(x,7,s*3,.28,.21,5.8,0xfff8e9);
   const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;
   const ctx=canvas.getContext('2d'),inks=['#122d40','#fcdd8e','#db5842','#347f80','#f6f1de'];
   for(let j=0;j<7;j++){
    ctx.fillStyle=inks[(i+j+(s>0?1:2))%5];
    ctx.beginPath();ctx.arc(102+155*Math.cos(i+j),158+140*Math.sin(j+i*s),650/(j+1),0,2*Math.PI);ctx.fill();
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const frame=new T.Mesh(new T.PlaneGeometry(3,2.25),new T.MeshBasicMaterial({map}));
   frame.position.set(x+2.2,1.85,6.72*s);frame.rotation.y=s>0?Math.PI:0;root.add(frame);
  }
  for(const x of [9,19]){
   box(x,.53,4.95*s,1.26,1.06,1.26,white);
   const work=new T.Mesh(new T.TorusKnotGeometry(.52,.13,80,10),new T.MeshStandardMaterial({color:s>0?0xd49652:0x249391,metalness:.38,roughness:.29}));
   work.rotation.set(.4,x*.31,.9);work.position.set(x,1.92,s*4.95);root.add(work);
  }
 }
 box(10,7.51,0,28,.14,14,white);box(24,3.63,0,.3,1.4,14,white);
 sign(23.8,3.62,0,8.7,1.22,'I O N   A R T     /     L 4','#163443');
 sign(22,2.91,0,4.7,.48,'↓  Level 3   •   Design','#252629');
}
export function xchange(root,box,sign){
 box(16.5,4.1,0,15,.24,14.4,0x393438);
 for(const s of [-1,1]){
  for(let i=0;i<3;i++){
   const x=11.5+5*i;
   const map=atlas.clone();map.offset.y=i===1?.75:0;map.repeat.set(1,.248);map.needsUpdate=true;
   const m=new T.Mesh(new T.PlaneGeometry(5,2.9),new T.MeshBasicMaterial({map}));
   boutique(box,x,7*s,s,5,i);m.position.set(x,1.45,s*11);m.rotation.y=s>0?Math.PI:0;root.add(m);
   box(x,3.41,s*7,5,1,.2,0x612434);
   sign(x,3.27,s*6.86,4.84,.65,['KOPI','MARKET','BAKERY'][i],'#702638',s);
   box(x-2.4,1.94,s*6.85,.19,3.88,.24,0xbfa6a0);
  }
  for(let i=0;i<15;i++)box(9.5+i,3.86,s*2.2,.88,.08,.25,0xeafaff);
  box(16.5,.012,s*1.42,15,.02,.26,0xf5c349);
  box(24,1.95,s*5.9,.2,3.9,2.2,0x986a69);
 }
 box(24,3.47,0,.2,1.06,14.4,0x522637);
 sign(23.8,3.47,0,9,.86,'Orchard Xchange     /     B1','#652439');
 sign(20,2.93,0,5,.51,'↓   NS22  •  TE14     Ticket halls','#152530');
}
