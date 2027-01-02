import {street} from './districts.js?v=sv204';
import {buildDistrict} from './street-scene.js?v=sv212';
import {columns} from './station-kit.js?v=sv185';
import {finishCabins} from './cabin-detail.js?v=sv185';
import {contacts,architecture,floorMaterial,fixture,dressTrain} from './finishes.js?v=stone1';
import {cabin} from './sky.js?v=sv177';
import {buildVcopStageSteps as standard,buildTemporaryBarrier} from '../src/vcop-stage.js?v=sv186';
const bayView=!street&&new URLSearchParams(location.search).get('section')==='bay'?await import('./bay-view.js?v=sv204'):null;
const mall=street?.name==='Chinatown'||['ion','station'].includes(new URLSearchParams(location.search).get('section'))?await import('./ion-gallery.js?v=sv213'):null;
import * as T from 'three';
export function* buildVcopStageSteps(scene,loc,layout){
 if(layout.street)return yield* buildDistrict(scene,layout);
 if(layout.bay)return yield* bayView.buildBay(scene,layout);
 if(layout.ascent){
  scene.userData.skyDoors=cabin(scene,0,36,208.5,1);scene.userData.skyDoors(0);
 }
 if(layout.train||layout.sgFlight){
  const ref=yield* standard(scene,loc,layout);
  if(layout.nsLine)dressTrain(scene);
  if(layout.nsLine||layout.rooftop)contacts(scene,layout.covers);
  if(layout.nsLine||layout.rooftop)finishCabins(scene,layout);
  return ref;
 }
 const root=new T.Group();root.position.z=12;scene.add(root);
 const steel=0x83969e,ink=0x182b37,ice=0xd3deda,red=0xb92639,gold=0xffbf41,light=0xf3ffff;
 const geo=new T.BoxGeometry(),dummy=new T.Object3D(),pieces=[];
 function box(x,y,z,w,h,d,c,tilt=0){
  dummy.position.set(x,y,z);dummy.rotation.z=tilt;dummy.scale.set(w,h,d);dummy.updateMatrix();
  pieces.push([dummy.matrix.clone(),c]);
 }
 function sign(x,y,z,w,h,title,bg='#102634',side=0){
  if(layout.chinatown){
   title=title.replace(/ORCHARD   •   22/g,'CHINATOWN   •   4').replace(/Orchard Xchange/g,'Exit A    Pagoda Street').replace(/NS22/g,'NE4').replace(/TE14/g,'DT19').replace(/Orchard/gi,'Chinatown').replace(/North South Line/g,'North East Line').replace(/Marina South Pier/g,'HarbourFront').replace(/Jurong East/g,'Punggol Coast').replace(/Somerset/g,'Outram Park').replace(/Newton/g,'Clarke Quay').replace(/Exit 7/g,'Exit A').replace(/ION\s*\/\s*ART/g,'NE4   Chinatown');
   if(/^#(98|a6|b0|82|78|65)/i.test(bg))bg='#74268b';
  }
  if(layout.newton)title=title.replace('Newton','Novena').replace('Orchard Xchange     /     B1','Entrance A  /  Newton').replace('Orchard','Newton').replace('Somerset','Orchard').replace('NS22','NS21').replace('TE14','DT11').replace('Exit 7','Exit A').replace('ION   /   ART','DT11   NEWTON').replace('ORCHARD   •   22','NEWTON   •   21');
  if(layout.ascent&&!side){x+=.46;if(title.startsWith('↓'))title='↑    '+(x>60?'B2   Ticket hall':x>30?'Orchard Xchange':x>15?'Food Opera':x>0?'ION Orchard   /   L1':x>-40?'L2   Retail':x>-85?'L3   Design':'L4   ION Art');
   if(title.includes('B4    /    Orchard MRT'))title='ION Orchard    /    L1   ↑';
   if(title.includes('NS22    Platforms'))title='↑   Exit 7    /    ION Orchard'}
  const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
  const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);
  g.fillStyle='white';g.textAlign='center';g.textBaseline='middle';g.font='bold '+c.height*.58+'px Arial';g.fillText(title,512,c.height*.52,961);
  const shade=g.createLinearGradient(0,0,0,c.height);
  shade.addColorStop(0,'#ffffff30');shade.addColorStop(.46,'#ffffff02');shade.addColorStop(1,'#00000036');
  g.fillStyle=shade;g.fillRect(0,0,c.width,c.height);
  g.strokeStyle='#cdd8db8c';g.lineWidth=3;g.strokeRect(3,3,c.width-6,c.height-6);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  m.rotation.y=side?side>0?Math.PI:0:layout.ascent?Math.PI/2:-Math.PI/2;m.position.set(x,y,z);root.add(m);
 }
 function floor(a,b,y,r){
  const finish=y<0||layout.newton||layout.chinatown?'terrazzo':'marble';
  const m=new T.Mesh(new T.PlaneGeometry(b-a,2*r),floorMaterial(finish,b-a,2*r));m.rotation.x=-Math.PI/2;m.position.set((a+b)/2,y,0);root.add(m);
 }
 if(layout.ion){
  if(!layout.mrtOnly){
  for(const [dx,dy,level] of [[-158,24,4],[-80,12,2],[-27,6,1]]){
   const group=new T.Group();group.position.set(dx,dy,0);root.add(group);
   const width=level===4?1.3:1.15;
   group.scale.z=width;
   mall.gallery(group,(x,y,z,w,h,d,...args)=>box(x+dx,y+dy,z*width,w,h,d*width,...args),(x,y,z,...args)=>sign(x+dx,y+dy,z*width,...args),level,layout.ascent);
   yield;
  }
  }
  if(layout.chinatown){
   // Pagoda Street access. Local +X meets the concourse at x=9.
   for(let j=0;j<24;j++){
    const x=1.5+(j+.5)*.3125,y=(23-j)*.15;
    box(x,y-.09,0,.313,.18,5.6,0x929994);
    box(x+.135,y+.004,0,.038,.009,5.6,0xe6c34d);
    if(j%4===0)box(x,y+3.12,0,.16,.045,3.8,light);
    for(const s of [-1,1]){
     box(x,y+1.38,s*2.86,.3125,3.85,.16,0xcbd4d0);
     box(x,y+.43,s*2.77,.3125,.24,.035,0x692681);
    }
   }
   box(5.25,5.09,0,8.45,.18,5.8,0x555957,-Math.atan(.48));
   for(const s of [-1,1])box(5.25,2.69,s*2.6,8.31,.065,.065,steel,-Math.atan(.48));
  }
  floor(9,24,0,7.2);mall.xchange(root,box,sign);
  if(layout.newton){
   for(const s of [-1,1]){
    for(let i=0;i<8;i++)box(9.8+i*1.86,3.88,5.9*s,.13,.36,2.4,0xb68355);
    sign(14,3.35,6.8*s,4.8,.68,s>0?'DT11   Downtown Line':'NS21   North South Line',s>0?'#13549c':'#ab2237',s);
   }
   box(12,3.34,0,.16,1,6.8,ink);
   sign(11.9,3.34,0,6.6,.85,'NS21   DT11     N E W T O N','#152530');
  }
  yield;
 }
 const flights=[];
 const stairs=layout.ion?[[-134,24,'L3   /   Design'],[-95,18,'L2   /   Fashion'],[-56,12,'L1   /   Orchard Road'],[-3,6,'B4   /   Food Opera'],[24,0,'NS22   /   Ticket hall'],[66,-6,'NS22   /   Platforms A & B']]:[[24,0,'NS22   Orchard'],[66,-6,'North South Line']];
 for(const [a,y,destination] of stairs){
  if(layout.mrtOnly&&a<24)continue;
  // Vault over the stair opening, with recessed linear lights.
  box(a+6,y+1.46,0,13.43,.16,9.82,0xa4a8a6,-Math.atan(.5));
  for(let j=0;j<6;j++){
   box(a+1+j*2,y+3.78-j,0,.17,.06,9.45,light,-Math.atan(.5));
  }
  for(const side of [-1,1]){
   box(a+6,y+1.34,side*2.6,13.42,.035,.14,light,-Math.atan(.5));
   // Full-height lining follows the pitch. Vertical bays keep both ends
   // plumb at the floor openings and seal the low end of the flight.
   for(let i=0;i<12;i++){
    const x=a+i+.5,h=y-(i+.5)*.5;
    box(x,h+1.96,side*4.89,1,5.46,.18,0xece8e1);
    box(x-.49,h+1.9,side*4.787,.019,5.26,.026,steel);
   }
   for(const [h,c] of [[.24,ink],[1.05,steel],[3.56,light]])
    box(a+6,y-3+h,side*4.765,13.41,.085,.055,c,-Math.atan(.5));
  }
  box(a+12,y+.4,0,.12,2.6,9.8,ink);
  // Three moving belts, smoked glass and rubber handrails.
  const slope=-Math.atan(.5),length=Math.hypot(12,6);
  box(a+6,y-3.52,0,length,.5,9.6,ink,slope);
  for(const z of [-2.6,-.89,.89,2.6]){
   const pane=new T.Mesh(new T.BoxGeometry(length,1.02,.045),new T.MeshPhongMaterial({color:0x92dae1,transparent:true,opacity:.36,depthWrite:false}));
   pane.position.set(a+6,y-2.5,z);pane.rotation.z=slope;root.add(pane);
   box(a+6,y-2.98,z,length,.25,.16,steel,slope);
   box(a+6,y-2.84,z,length,.04,.17,light,slope);
   box(a+6,y-1.94,z,length,.1,.14,0x14191e,slope);
   for(const k of [0,12]){
    const cap=new T.Mesh(new T.TorusGeometry(.48,.054,8,24,Math.PI),new T.MeshBasicMaterial({color:0x161b21}));
    cap.rotation.z=slope+(k?-1:1)*Math.PI/2;cap.position.set(a+k,y-k*.5+.52,z);root.add(cap);
   }
  }
  const belt=new T.Group();belt.position.set(a,y,0);root.add(belt);
  const tread=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),3*32*4);belt.add(tread);
  tread.frustumCulled=false;
  for(let i=0;i<tread.count;i++)tread.setColorAt(i,new T.Color([0x515960,0xffbf32,0x242b31,0xabb3b6][i%4]));
  flights.push(phase=>{
   let index=0;
   function piece(x,y,z,w,h,d){dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,h,d);dummy.updateMatrix();tread.setMatrixAt(index++,dummy.matrix)}
   for(let lane=-1;lane<=1;lane++)for(let j=0;j<32;j++){
    const x=(j+(lane===1?1-phase:phase))*.375,h=-x*.5,z=lane*1.74;
    piece(x,h-.115,z,.374,.23,1.53);
    piece(x+.163,h+.006,z,.038,.014,1.53);
    piece(x+.19,h-.11,z,.012,.18,1.49);
    piece(x-.126,h+.004,z,.01,.01,1.48);
   }
   tread.instanceMatrix.needsUpdate=true;
  });
  if(a<24)for(let j=0;j<18;j++){
   const x=(j+.5)*2/3;
   const color=new T.Color().setHSL((.59+j*.035)%1,.9,.69);
   // Translucent-looking luminous panels in a pale metal grid.
   box(a+x,y+4.2-x*.5,0,.735,.085,8.8,color,slope);
   for(const side of [-1,1]){
    box(a+x,y+3.89-x*.5,4.52*side,.735,.72,.055,color,slope);
    box(a+x,y+3.86-x*.5,4.48*side,.046,.76,.06,ice,slope);
   }
   box(a+x,y+4.12-x*.5,0,.045,.08,8.86,ice,slope);
   if(!j)for(let k=-5;k<=5;k++)box(a+6,y+1.09,k*.84,length,.065,.045,ice,slope);
  }
  box(a+6,y-6.1,0,12,.2,9.6,ink);
  if(a===66){box(66,-9.1,0,.08,6,9.6,ink);box(75,-5.95,0,6,.18,9.7,ink);box(69,-1.9,0,6,.2,9.7,ink);box(72,-4,0,.15,4,9.7,steel);}
  else box(a,y-3.1,0,.04,6,9.6,ink);
  box(a+12,y-.92,0,.1,2,9.6,steel);
  sign(a+11.92,y-1.36,0,6,.78,'↓    '+destination,'#a51d36');
 }
 const piers=columns(root,layout.newton);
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
    for(const z of [2,5]){
     box(x,y+4.10,s*z,2.93,.09,.48,steel);
     box(x,y+4.02,s*z,2.75,.09,.31,light);
     for(const e of [-1,1])box(x,y+4.02,s*z+.18*e,2.81,.11,.036,ink);
    }
    box(x,y+4.11,s*3.5,1.05,.08,.77,steel);
    for(let j=-4;j<=4;j++)box(x,y+4.055,s*3.5+j*.072,.93,.04,.035,ink);
    if(platform&&s===-1&&((layout.newton&&x===88.5)||(layout.ascent&&x===103.5))){
     if(layout.ascent)box(x,y-.08,s*7.88,2.08,.16,1.78,steel);
     box(x,y+3.55,s*r,3,.94,.18,red);
     sign(x,y+3.55,s*6.85,2.85,.45,layout.newton?'B   •   Somerset':'NS22   Orchard','#982139',s);
     box(x,y+.015,s*6.15,2.98,.025,.32,gold);continue;
    }
    box(x,y+1.98,s*r,3,4,.18,platform?ink:0xece8e1);
    box(x,y+2,s*(r-.13),.09,4,.12,steel);
    if(platform){
     // Screen-door guide rails, status lamps and foot-level kick plates.
     for(const q of [-1,1]){
      box(x+q*1.427,y+1.66,s*6.765,.062,3.06,.105,steel);
      box(x+q*.036,y+1.61,s*6.749,.045,2.83,.055,steel);
      box(x+q*.71,y+.665,s*6.737,1.31,.034,.054,ice);
      for(let j=0;j<7;j++)box(x+q*(.16+j*.178),y+1.56,s*6.73,.086,.035,.018,ice);
      box(x+q*.63,y+3.04,s*6.74,1.16,.08,.12,steel);
      box(x+q*.63,y+3.04,s*6.661,.29,.039,.045,light);
     }
     for(let j=-2;j<=2;j++)box(x+j*.49,y+.044,s*5.82,.31,.009,.056,ice);
     box(x,y+1.66,s*6.86,2.82,2.96,.07,0x244352);
     for(const q of [-1,1]){
      box(x+q*.704,y+1.58,s*6.81,1.34,2.73,.055,0x132534);
      box(x+q*.704,y+2.35,s*6.77,1.32,.06,.03,0x49606b);
      box(x+q*.704,y+.4,s*6.77,1.34,.48,.05,steel);
     }
     box(x,y+1.32,s*6.74,2.93,.13,.04,red);
     box(x,y+3.24,s*6.77,2.98,.09,.1,red);
     for(const e of [-1,1]){
      box(x+e*.99,y+.038,s*5.38,.068,.012,1.08,0xe35054);
      box(x+e*.74,y+.038,s*4.85,.56,.012,.063,0xe35054);
     }
     box(x,y+.041,s*5.19,.092,.014,.64,0x399a79);
     for(let k=0;k<6;k++)box(x,y+.041,s*(4.74+k*.045),.058+k*.054,.014,.046,0x399a79);
     box(x,y+.02,s*6.15,2.98,.026,.32,gold);
     sign(x,y+3.64,s*6.78,2.8,.42,'NS22   Orchard   •   '+(s>0?'A':'B'),'#a62037',s);
    }else{
     box(x,y+2.6,s*9.84,3,.22,.1,red);
     if(x%6<3)sign(x,y+1.55,s*9.83,2.4,1.55,s>0?'ION   /   ART':'ORCHARD   •   22','#17636a',s);
    }
   }
   for(let x=a+6;x<b;x+=12){
    const z=s*(platform?3.7:6.4);
    piers.add(x-(layout.folded?29.5:0),y,z+(layout.folded?65.5:0));
    // One waiting bay on the non-boarding side, clear of the gate line.
    if(platform&&s===1&&(x===96||x===120)){
     const mid=x+1.56;
     box(mid,y+.34,z,1.71,.085,.23,ink);
     for(const e of [-1,1]){
      box(mid+e*.62,y+.16,z,.105,.32,.35,steel);
      box(mid+e*.62,y+.026,z,.23,.05,.46,ink);
     }
     for(let i=-1;i<=1;i++){
      for(let j=-3;j<=3;j++)box(mid+i*.56,y+.436-.003*j*j,z+j*.066,.54,.059,.059,steel);
      box(mid+i*.56,y+.62,z-.23,.505,.31,.056,steel);
     }
    }
   }
  }
 }
 for(const x of [43,56,89,100,116,132]){
  for(const s of [-1,1])box(x,x<66?-2.31:-8.31,s*2,.045,.91,.045,steel);
  sign(x,x<66?-2.89:-8.89,0,5.6,.65,x===43?'↑   Fare gates      •      Exit 7':x===56?'↑   NS22    Platforms A & B':'←  B   Marina South Pier     |     A   Jurong East  →');
 }
 for(let i=-5;i<=5;i++){
  const z=(i+.5)*1.62,gate=layout.ion?55:49;
  for(const end of [-1,1]){
   box(gate+end*.69,-4.9,z,.4,.062,.34,ink);
   box(gate+end*.69,-4.864,z,.23,.012,.15,0x48bace);
   box(gate+end*.9,-4.92,z,.05,.04,.36,0x25ffab);
   box(gate+end*.94,-5.78,z,.18,.12,.438,ink);
  }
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
 contacts(scene,layout.covers);
 scene.userData.sharedCounters=[];
 for(const cover of layout.covers){
  if(cover.kind==="pillar"){
   const h=cover.y===18||cover.y===24?7.5:4.1;
   for(const [w,height,y,color] of [[1.1,h,h/2,cover.y<13?0x788b94:0xdbcbb7],[1.2,.19,.1,ink],[1.13,.07,2.25,gold],[1.13,.12,2.36,cover.y<13?red:ink]]){
    const m=new T.Mesh(geo,fixture(color,height>1?"wall":"steel"));m.position.set(cover.x,cover.y+y,cover.z);m.scale.set(w,height,w);scene.add(m);
   }continue;
  }
  if(cover.shared||layout.ascent){
   const g=buildTemporaryBarrier();
   g.position.set(cover.x,cover.y,cover.z);g.rotation.y=cover.rot||0;scene.add(g);
   if(cover.shared){g.userData.sharedCounter=true;scene.userData.sharedCounters[cover.scene]=g;}
   continue;
  }
  const x=50-(cover.stripZ??cover.z),y=cover.y-12,z=cover.stripX??cover.x;
  if(layout.folded&&cover.scene===4)continue;
  if(layout.ion&&!layout.mrtOnly&&cover.scene<4){
   const i=cover.scene===0?0:cover.scene-1;
   box(x,y+.46,z,.65,.92,1.35,[0xd5d3ca,0x402e2b,0x493933][i]);
   box(x,y+.51,z,.68,.68,1.3,[0xeeeae4,0x815944,0xb28b57][i]);
   box(x,y+.92,z,.76,.07,1.44,0xf6eada);
   if(i===1)for(let j=-6;j<=6;j++)box(x-.35,y+.48,z+j*.095,.04,.72,.026,0x392821);
   sign(x-.385,y+.52,z,.86,.26,cover.scene===1?'DESIGN':['ION ART','L 2','I O N'][i]);continue;
  }
  {
   const g=buildTemporaryBarrier();
   g.position.set(cover.x,cover.y,cover.z);g.rotation.y=cover.rot||0;scene.add(g);
  }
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
 let clock=0;
 scene.userData.rideSteps=dt=>{clock=(clock+dt*1.8)%1;for(const fn of flights)fn(layout.ascent?1-clock:clock)};
 scene.userData.rideSteps(0);
 if(layout.folded){
  const east=new T.Matrix4().makeRotationY(-Math.PI/2).setPosition(-102.5,0,102.5);
  const north=new T.Matrix4().makeTranslation(-65.5,0,65.5);
  const underground=new T.Matrix4().makeTranslation(-29.5,0,65.5);
  const frame=x=>x<-102.5?null:x<-37?east:x>9.1?underground:north;
  for(const [m] of pieces){const f=frame(m.elements[12]);if(f)m.premultiply(f)}
  for(const obj of root.children){const f=frame(obj.position.x);if(f)obj.applyMatrix4(f)}
  // L3 design exhibition between the two escalators.
  floor(-122,-110,18,12);
  box(-116,23,0,12,.25,24,ice);
  for(const s of [-1,1]){
   box(-116,20.5,12*s,12,5,.18,ink);
   for(const edge of [-122,-110])box(edge,20.5,9.45*s,.16,5,5.1,ice);
   for(const depth of [7.8,10.3])box(-116,22.73,depth*s,11.8,.09,.24,light);
   for(const x of [-121.5,-110.5])box(x,20.5,7.8*s,.64,5,.64,0xd9bfc0);
   for(let j=0;j<6;j++){
    box(-121+j*2,20.4,11.86*s,1.83,3.3,.16,[0x12675f,0xc18742,0xa44533][j%3]);
    box(-121+j*2,22.8,3*s,1.6,.12,4,light);
   }
  }
  if(!layout.ascent)sign(-111,21.7,0,7,.72,'D E S I G N    /    L3','#22433c');
  if(layout.ascent)sign(-110.1,21.62,0,7,.64,'L3     /     DESIGN GALLERY','#22433c');
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const x=-119+j*4,z=side*6.3;
   box(x,18.49,z,1.25,.98,1.05,ice);
   box(x,19,z,1.29,.06,1.1,gold);
   const sculpture=new T.Mesh(new T.TorusKnotGeometry(.42,.1,64,8,2+j,3+j),new T.MeshStandardMaterial({color:[0xd39945,0x22a79e,0xbd4a35][j],metalness:.46,roughness:.32}));
   sculpture.position.set(x,19.85,z);root.add(sculpture);
  }
  const px=pieces.length,ox=root.children.length;
  diningHall(root,box,sign,floor,layout.ascent);
  for(const [m] of pieces.slice(px))m.premultiply(north);
  for(const obj of root.children.slice(ox))obj.applyMatrix4(north);
  // Square landings with perpendicular openings, illuminated curved fascias.
  for(const [cx,cz,y,r,dir] of [[-102.5,0,18,7.5,1],[-102.5,65.5,6,7,-1]]){
   floor(cx-r,cx+r,y,r);root.children.at(-1).position.z=cz;
   box(cx,y+5.2,cz,2*r,.2,2*r,ice);
   const wall=dir>0?0x503531:0x183844;
   for(const s of [-1,1]){
    const full=s===dir;
    for(const h of full?[0]:[-1,1]){
     const span=full?2*r:r-4.8,q=h*(r+4.8)/2;
     box(cx+s*r,y+2.6,cz+q,.16,5.2,span,wall);
     box(cx+q,y+2.6,cz-s*r,span,5.2,.16,wall);
    }
   }
   for(let j=-6;j<=6;j++){
    box(cx+dir*(r-.13),y+2.54,cz+j,.05,5,.055,gold);
    box(cx+j,y+2.54,cz-dir*(r-.13),.055,5,.05,gold);
   }
   if(dir>0)sign(cx+r-.2,y+2.3,cz,7,1.1,'L3    /    DESIGN      →      L2','#261b21');
   else sign(cx,y+2.3,cz+r-.2,7,1.1,'←     L1    /    ION Orchard','#16333f',1);
   for(const radius of [3.6,4,5.8]){
    const halo=new T.Mesh(new T.TorusGeometry(radius,.085,8,64),new T.MeshBasicMaterial({color:0xffe6ac}));
    halo.rotation.x=Math.PI/2;halo.position.set(cx,y+4.84,cz);root.add(halo);
   }
   for(let j=-2;j<=2;j++){
    const u=cx+dir*(r-1),v=cz+j*2;
    box(u,y+.39,v,1,.78,1.9,0xdfd1bc);
    for(let k=0;k<7;k++)box(u,y+.91+.08*(k%3),v+.24*(k-3),.78,.44,.3,k%2?0x54834a:0x315e48);
   }
  }
 }
 piers.build();
 architecture(root,pieces);
 root.rotation.y=Math.PI/2;root.position.set(0,12,50);
 scene.add(new T.HemisphereLight(0xffffff,0xabbcce,1.65));const sun=new T.DirectionalLight(0xfff4df,1.7);sun.position.set(4,8,6);scene.add(sun);
 return {decor:[],updaters:[]};
}


function diningHall(root,box,sign,floor,ascent){
 const green=0x163c36,cream=0xf3e7ca,wood=0x925730,brass=0xc7a15c,black=0x242521;
 floor(9,39,0,16);floor(39,45,0,4.8);
 box(24,6.2,0,30,.24,32,cream);
 box(42,4,0,6,.2,9.6,green);
 for(const s of [-1,1]){
  box(42,2,s*4.8,6,4,.14,green);
  for(const x of [9,39])box(x,3,s*10.4,.14,6,11.2,green);
  box(24,3,s*16,30,6,.18,green);
  const names=s>0?['KOPI','LAKSA','SATAY','BEEF NOODLES','NASI PADANG']:['DIM SUM','ROJAK','FISH SOUP','CHICKEN RICE','PRAWN MEE'];
  for(let i=0;i<5;i++){
   const x=12+6*i;
   box(x,3.1,s*12.9,5.95,1,.28,i%2?0x862e27:green);
   sign(x,3.1,s*12.71,5.5,.68,names[i],'#153d34',s);
   box(x,2.55,s*12.8,5.9,.08,.22,0xfff2bb);
   for(let k=-2;k<=2;k++){
    box(x+k,2,s*15.5,.94,.85,.1,cream);
    for(let j=0;j<4;j++)box(x+k,2.24-j*.145,s*15.42,.65,.055,.05,j===0?0xb23621:black);
   }
   const n=i===3?3.6:5.9,mid=i===3?x+1.1:x;
   box(mid,.53,s*13,n,1.06,.9,wood);
   box(mid,1.08,s*13,n,.08,1.1,cream);
   for(let j=-1;j<=1;j++)box(mid+j,1.26,s*12.9,.71,.31,.54,0x9ca7a5);
   box(x-3,2.8,s*12.7,.22,5.6,.24,brass);
  }
  for(const x of [14,18,22,32,36])for(const u of [9.8]){
   const z=s*u;
   box(x,.76,z,2.3,.1,1.12,wood);
   for(const j of [-1,1]){
    box(x+j*.85,.37,z,.13,.74,.7,black);
    for(const k of [-1,1]){
     box(x+j*.6,.44,z+k*.88,.51,.09,.48,wood);
     box(x+j*.6,.66,z+k*1.09,.5,.57,.075,green);
     for(const h of [-1,1])box(x+j*.6+h*.18,.22,z+k*.88,.06,.44,.36,black);
    }
   }
   box(x,.92,z,.18,.23,.18,cream);
  }
  for(const x of [12,20,ascent?26:28,36]){
   box(x,3,8.9*s,.32,6,.32,green);
   box(x,5.75,8.9*s,1.05,.42,1.05,brass);
   for(let j=0;j<15;j++)box(x+Math.sin(j)*.54,4.8+.4*Math.cos(j*3),s*8.9+Math.cos(j)*.49,.43,.79,.4,j%2?0x376e41:0x639445);
  }
  sign(38.8,2.36,8.9*s,7.5,1.1,s>0?'HAWKER KITCHEN':'KOPI  &  TOAST','#854324');
 }
 if(!ascent)for(const [x,z] of [[19.42,3.3],[24.42,-6.5],[25.42,6.6],[27.42,-9],[27.42,9]]){
  box(x,.46,z,.66,.92,1.48,green);box(x,.95,z,.77,.09,1.56,cream);
  for(let j=-4;j<=4;j++)box(x-.34,.46,z+j*.15,.04,.79,.033,brass);
 }
 for(let x=11;x<39;x+=4){
  box(x,5.95,0,.18,.26,32,green);
  for(const z of [-11,-6,0,6,11]){
   box(x,5.3,z,.045,1.55,.045,black);
   box(x,4.57,z,.93,.21,.93,brass);box(x,4.39,z,.72,.19,.72,0xfff4d5);
  }
 }
 box(34,3.88,0,.38,1.6,12.6,brass);
 sign(33.78,3.88,0,12.4,1.43,'F O O D    O P E R A','#123832');
 sign(38.8,2.85,0,7.9,.65,'B4    /    Orchard MRT   ↑','#901d35');
}
