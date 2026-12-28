const mall=['ion','station'].includes(new URLSearchParams(location.search).get('section'))?await import('./ion-gallery.js?v=six1'):null;
import * as T from 'three';
export function* buildVcopStageSteps(scene,loc,layout){
 const root=new T.Group();root.position.z=12;scene.add(root);
 const steel=0x83969e,ink=0x182b37,ice=0xd3deda,red=0xb92639,gold=0xffbf41,light=0xf3ffff;
 const geo=new T.BoxGeometry(),dummy=new T.Object3D(),pieces=[];
 function box(x,y,z,w,h,d,c,tilt=0){
  dummy.position.set(x,y,z);dummy.rotation.z=tilt;dummy.scale.set(w,h,d);dummy.updateMatrix();
  pieces.push([dummy.matrix.clone(),c]);
 }
 function sign(x,y,z,w,h,title,bg='#102634',side=0){
  const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
  const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
  g.fillStyle='white';g.textAlign='center';g.textBaseline='middle';g.font='bold '+c.height*.58+'px Arial';g.fillText(title,512,c.height*.52,961);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  m.rotation.y=side?side>0?Math.PI:0:-Math.PI/2;m.position.set(x,y,z);root.add(m);
 }
 function floor(a,b,y,r){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d');g.fillStyle='#65757c';g.fillRect(0,0,512,512);
  for(let i=0;i<64;i++){g.fillStyle=['#acb9bc','#afbbbe','#a6b5b9','#b0bcc2'][(i*17+i*i*7+Math.floor(i/7))%4];g.fillRect(i%8*64,Math.floor(i/8)*64,63,63)}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set((b-a)/6,r/3);map.anisotropy=8;
  const m=new T.Mesh(new T.PlaneGeometry(b-a,2*r),new T.MeshBasicMaterial({map}));m.rotation.x=-Math.PI/2;m.position.set((a+b)/2,y,0);root.add(m);
 }
 if(layout.ion){
  if(!layout.mrtOnly){
  for(const [dx,dy,level] of [[-146,24,4],[-80,12,2],[-27,6,1]]){
   const group=new T.Group();group.position.set(dx,dy,0);root.add(group);
   mall.gallery(group,(x,y,...args)=>box(x+dx,y+dy,...args),(x,y,...args)=>sign(x+dx,y+dy,...args),level);
   yield;
  }
  // Offset cross galleries. The central shop screens the next flight.
  for(const [a,b,y,s] of [[-110,-95,18,1],[-44,-30,6,-1]]){
   const mid=(a+b)/2,n=b-a,wood=s>0?0x673d29:0x243343;
   floor(a,b,y,9);
   box(mid,y+4.51,0,n,.2,18,0xece4d5);
   for(const side of [-1,1]){
    box(mid,y+2.2,side*9,n,4.4,.15,wood);
    for(const end of [a,b])box(end,y+2.2,side*6.9,.13,4.4,4.2,wood);
    for(let i=-6;i<=6;i++)box(mid+i,y+2.2,side*8.85,.045,4.4,.09,gold);
    for(const d of [2.4,n-2.4])box(a+d,y+4.32,side*3.8,.1,.07,7.5,light);
   }
   box(mid,y+2.2,-2.5*s,n-9,4.4,13,wood);
   box(mid,y+3.2,-2.5*s,n-8.8,.09,13.2,gold);
   sign(a+4.39,y+2,-.6*s,6,.86,s>0?'L3   /   DINING    →':'←    L1   /   ATRIUM','#21202a');
   sign(mid,y+3.62,4.12*s,4.4,.6,s>0?'S A F F R O N':'M A I S O N','#392e29',-s);
   sign(mid,y+2.6,s*8.73,5,.7,s>0?'FASHION   /   L2   →':'←   ORCHARD   /   MRT','#192330',s);
   for(let i=-2;i<=2;i++){
    box(mid+i,y+1.64,s*4.08,.93,2.86,.08,0x162534);
    for(let j=0;j<3;j++){
     box(mid+i,y+.62+j*.75,s*4.23,.94,.045,.33,gold);
     box(mid+i,y+.81+j*.75,s*4.22,.46,.34,.25,[0xc08049,0x97bdb7,0xf4e2c5][(i+j+3)%3]);
    }
   }
   for(const v of [5,8])box(mid,y+4.29,s*v,n,.06,.12,light);
  }
  }
  floor(9,24,0,7.2);mall.xchange(root,box,sign);yield;
 }
 const stairs=layout.ion?[[-122,24,'L3   /   Dining'],[-95,18,'L2   /   Fashion'],[-56,12,'L1   /   Orchard Road'],[-3,6,'Exit 7   /   Orchard Xchange'],[24,0,'NS22   /   Ticket hall'],[66,-6,'NS22   /   Platforms A & B']]:[[24,0,'NS22   Orchard'],[66,-6,'North South Line']];
 for(const [a,y,destination] of stairs){
  if(layout.mrtOnly&&a<24)continue;
  // Vault over the stair opening, with recessed linear lights.
  box(a+6,y+1.46,0,13.43,.16,9.82,0xa4a8a6,-Math.atan(.5));
  for(let j=0;j<6;j++){
   box(a+1+j*2,y+3.78-j,0,.17,.06,9.45,light,-Math.atan(.5));
  }
  for(const side of [-1,1]){
   box(a+6,y+1.34,side*2.6,13.42,.035,.14,light,-Math.atan(.5));
   box(a+6,y+1.2,side*4.89,12,6.6,.18,steel);
  }
  box(a+12,y+.4,0,.12,2.6,9.8,ink);
  for(let i=0;i<36;i++){
   box(a+(i+.5)/3,y-i/6-.095,0,1/3,.19,9.6,steel);
   box(a+i/3+.025,y-i/6+.004,0,.05,.014,9.6,ink);
  }
  for(const s of [-1,1]){
   box(a+6,y-3.45,4.86*s,12,6.9,.16,ice);
   for(const z of [1.55,4.65]){
    box(a+6,y-2.6,z*s,13.42,1.1,.14,steel,-Math.atan(.5));
    box(a+6,y-2,z*s,13.42,.11,.21,ink,-Math.atan(.5));
    box(a+6,y-2.13,z*s,13.42,.045,.16,light,-Math.atan(.5));
   }
   for(let j=0;j<36;j++)box(a+(j+.5)/3,y-j/6+.008,s*3.1,.045,.02,2.92,gold);
  }
  box(a+6,y-6.1,0,12,.2,9.6,ink);
  if(a===66){box(66,-9.1,0,.08,6,9.6,ink);box(75,-5.95,0,6,.18,9.7,ink);box(69,-1.9,0,6,.2,9.7,ink);box(72,-4,0,.15,4,9.7,steel);}
  else box(a,y-3.1,0,.04,6,9.6,ink);
  box(a+12,y-.92,0,.1,2,9.6,steel);
  sign(a+11.92,y-1.36,0,6,.78,'↓    '+destination,'#a51d36');
 }
 for(const [a,b,y,r] of [[36,66,-6,10],[78,144,-12,7]]){
  const mid=(a+b)/2,n=b-a,platform=y===-12;
  floor(a,b,y,r);
  box(mid,y+4.32,0,n,.24,r*2,ink);
  if(platform)box(b+.11,y+2.1,0,.22,4.2,r*2,steel);else for(const s of [-1,1])box(b+.11,y+2.1,7.4*s,.22,4.2,5.2,steel);
  for(const s of [-1,1]){
   box(a,y+2.1,s*(r+4.8)/2,.1,4.2,r-4.8,steel);
   box(mid,y+.012,s*1.25,n,.02,.28,gold);
   for(let k=0;k<4;k++)box(mid,y+.025,s*(1.15+k*.065),n,.012,.019,0xc59122);
   for(let z=1;z<r;z+=2)box(mid,y+4.09,s*z,n,.12,.085,steel);
   for(let x=a+1.5;x<b;x+=3){
    for(const z of [2,5])box(x,y+4.02,s*z,2.75,.09,.31,light);
    box(x,y+1.98,s*r,3,4,.18,platform?ink:ice);
    box(x,y+2,s*(r-.13),.09,4,.12,steel);
    if(platform){
     box(x,y+1.66,s*6.86,2.82,2.96,.07,0x244352);
     for(const q of [-1,1]){
      box(x+q*.704,y+1.58,s*6.81,1.34,2.73,.055,0x132534);
      box(x+q*.704,y+2.35,s*6.77,1.32,.06,.03,0x49606b);
      box(x+q*.704,y+.4,s*6.77,1.34,.48,.05,steel);
     }
     box(x,y+1.32,s*6.74,2.93,.13,.04,red);
     box(x,y+3.24,s*6.77,2.98,.09,.1,red);
     box(x,y+.02,s*6.15,2.98,.026,.32,gold);
     sign(x,y+3.64,s*6.78,2.8,.42,'NS22   Orchard   •   '+(s>0?'A':'B'),'#a62037',s);
    }else{
     box(x,y+2.6,s*9.84,3,.22,.1,red);
     if(x%6<3)sign(x,y+1.55,s*9.83,2.4,1.55,s>0?'ION   /   ART':'ORCHARD   •   22','#17636a',s);
    }
   }
   for(let x=a+6;x<b;x+=12){
    const z=s*(platform?3.7:6.4);
    box(x,y+2,z,.86,4,.86,platform?0x372e35:0xd9bfc0);
    for(const h of [.18,2.5,3.78])box(x,y+h,z,.9,.23,.9,h===2.5?red:steel);
    box(x,y+.27,z,1.35,.54,1.35,steel);
    box(x+2,y+.45,z,2.6,.12,.63,ice);
    for(const l of [1,3])box(x+l,y+.21,z,.11,.42,.48,ink);
   }
  }
 }
 for(const x of [43,56,89,100,116,132]){
  for(const s of [-1,1])box(x,x<66?-2.31:-8.31,s*2,.045,.91,.045,steel);
  sign(x,x<66?-2.89:-8.89,0,5.6,.65,x===43?'↑   Fare gates      •      Exit 7':x===56?'↑   NS22    Platforms A & B':'←  B   Marina South Pier     |     A   Jurong East  →');
 }
 for(let i=-5;i<=5;i++){
  const z=(i+.5)*1.62,gate=layout.ion?55:49;
  box(gate,-5.5,z,2,1,.42,steel);box(gate,-4.97,z,2,.1,.44,ink);
  box(gate-1.02,-5.28,z,.05,.19,.23,0x25ffab);
  if(i!==0&&i!==-1)box(gate,-5.32,z-Math.sign(i)*.49,.09,.56,.58,0x477c86);
 }
 for(let i=0;i<4;i++){
  box(40+i*1.4,-4.85,-9,1.32,2.3,1.1,steel);box(40+i*1.4,-4.55,-8.43,1,.73,.08,ink);
  box(40+i*1.4,-4.55,-8.37,.8,.55,.04,0x48bace);
 }
 sign(42,-3.25,-8.4,5,.56,'Tickets   /   Top up','#13615e',-1);
 sign(143.86,-9.65,0,7,1,'NS22    Orchard','#b02237');
 for(const cover of layout.covers){
  const x=50-cover.z,y=cover.y-12,z=cover.x;
  if(layout.ion&&!layout.mrtOnly&&cover.scene<3){
   const i=cover.scene;
   box(x,y+.46,z,.65,.92,1.35,[0xd5d3ca,0x402e2b,0x493933][i]);
   box(x,y+.51,z,.68,.68,1.3,[0xeeeae4,0x815944,0xb28b57][i]);
   box(x,y+.92,z,.76,.07,1.44,0xf6eada);
   if(i===1)for(let j=-6;j<=6;j++)box(x-.35,y+.48,z+j*.095,.04,.72,.026,0x392821);
   sign(x-.385,y+.52,z,.86,.26,['ION ART','L 2','I O N'][i]);continue;
  }
  box(x,y+.46,z,.57,.92,1.32,ink);box(x,y+.49,z,.59,.72,1.35,steel);
  box(x,y+.79,z,.62,.055,1.37,gold);
 }
 if(layout.ion){
  box(49,-4.75,8,5,2.5,3,0x5e3940);
  box(49,-4.4,6.47,4.9,1.41,.09,0x214458);
  for(const x of [47,48,49,50,51])box(x,-4.4,6.39,.065,1.5,.08,steel);
  sign(49,-3.32,6.42,5,.54,'Passenger Service   /   NS22','#781634',1);
  sign(46.45,-3.32,8,2.9,.52,'Passenger Service','#781634');
  for(const s of [-1,1]){
   for(const x of [83,101,119,137]){
    sign(x,-8.45,s*6.67,4.9,.54,s>0?'A    Jurong East   →   Newton':'B    Marina South Pier   →   Somerset','#82273a',s);
   }
  }
 }
 const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),pieces.length);
 pieces.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});root.add(mesh);
 root.rotation.y=Math.PI/2;root.position.set(0,12,50);
 scene.add(new T.HemisphereLight(0xffffff,0xabbcce,1.65));const sun=new T.DirectionalLight(0xfff4df,1.7);sun.position.set(4,8,6);scene.add(sun);
 return {decor:[],updaters:[]};
}

