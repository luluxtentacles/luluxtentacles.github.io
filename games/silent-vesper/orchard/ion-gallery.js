import * as T from 'three';
// Same retail atlas and local +X axis as the Orchard district's ION entrance.
const atlas=await new T.TextureLoader().loadAsync(new URL('./interior.png',import.meta.url).href);
atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
export function gallery(root,box,sign){
 const brass=0xc39a60,stone=0xeee5d6,trim=0x382c2b,light=0xfff3da,ink=0x171e26;
 const tile=document.createElement('canvas');tile.width=tile.height=512;
 const g=tile.getContext('2d');g.fillStyle='#aca396';g.fillRect(0,0,512,512);
 for(let i=0;i<16;i++){
  const x=i%4*128,y=Math.floor(i/4)*128;
  g.fillStyle=['#dfd9ce','#e9e3d8','#dcd5cb','#efe9de'][(i*7+Math.floor(i/4))%4];g.fillRect(x,y,127,127);
 }
 let seed=27;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<150;i++){
  let x=rand()*512,y=rand()*512;g.strokeStyle='rgba(138,126,110,.075)';g.beginPath();g.moveTo(x,y);
  for(let j=0;j<9;j++){x+=rand()*12;y-=rand()*9;g.lineTo(x,y)}g.stroke()
 }
 const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(6,4);map.anisotropy=8;
 const floor=new T.Mesh(new T.PlaneGeometry(27,18),new T.MeshBasicMaterial({map}));floor.rotation.x=-Math.PI/2;floor.position.x=10.5;root.add(floor);
 box(10.5,7.6,0,27,.22,18,stone);box(-3,3.8,0,.2,7.6,18,trim);
 const sheets=Array.from({length:4},(_,i)=>{const m=atlas.clone();m.repeat.set(1,.249);m.offset.y=.75-i*.25;m.needsUpdate=true;return new T.MeshBasicMaterial({map:m})});
 const names=['ATELIER','MERIDIAN','FORM   /   08','GALLERIA'];
 function shop(x,y,z,side,i,width){
  const window=new T.Mesh(new T.PlaneGeometry(width,2.95),sheets[i]);
  window.position.set(x,y+1.52,z);window.rotation.y=side>0?Math.PI:0;root.add(window);
  const edge=z-side*.16;
  box(x,y+3.36,z,width,.79,.29,trim);box(x,y+3,edge,width,.038,.07,light);
  box(x,y+.09,edge,width,.18,.15,brass);
  sign(x,y+3.4,z-side*.17,width*.69,.56,names[i],'#241f20',side);
  for(let j=-2;j<=2;j++)box(x+j*width/4,y+1.54,edge,.046,2.95,.055,brass);
 }
 for(const side of [-1,1]){
  const s=side;
  for(let i=0;i<4;i++){
   const x=.375+i*6.75;
   shop(x,0,s*8.8,s,(i+(s===1?2:0))%4,6.73);
   shop(x,3.85,s*8.8,s,(i+1)%4,6.73);
   for(const y of [.55,1.74,2.91])box(x,y,s*8.56,6.45,.018,.024,0xa48d69);
   box(x+3.33,3.7,s*8.36,.38,7.45,.8,stone);
   box(x+3.33,1.86,s*7.93,.11,3.71,.09,brass);
   for(const j of [-1,1])box(x+1.3*j,3.64,s*6.8,.4,.06,.4,light);
  }
  // Mezzanine, brass balustrade and twin inlaid wayfinding strips.
  box(10.5,3.84,s*7.44,27,.27,3,stone);
  for(const y of [3.7,3.97,4.96])box(10.5,y,s*5.95,27,.065,.1,y===3.7?light:brass);
  for(let i=0;i<46;i++)box(-3+i*.6,4.46,s*5.95,.038,1,.038,brass);
  for(const z of [4.95,5.18])box(10.5,.009,s*z,27,.014,.06,brass);
  for(const x of [7.4,15.4,21.8]){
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
 for(const x of [11,18])for(const radius of [1.3,2.2]){
  const ring=new T.Mesh(new T.TorusGeometry(radius,.055,8,56),new T.MeshBasicMaterial({color:0xffedbe}));ring.position.set(x,5.26+radius*.24,0);ring.rotation.x=Math.PI/2;root.add(ring);
  for(const s of [-1,1])box(x,6.47,s*radius,.023,1.86,.023,brass);
 }
 box(24,5.32,0,.26,4.46,18,ink);
 for(const y of [3.11,6.94])box(23.82,y,0,.08,.06,18,brass);
 sign(23.83,5.31,0,11,1.82,'I O N    O R C H A R D','#121c26');
 sign(23.77,3.62,0,8,.8,'↓   Orchard MRT    /    NS22    •    TE14','#992239');
 for(const s of [-1,1]){box(23.7,1.55,s*4.83,.51,3.1,.26,brass);box(23.31,1.55,s*4.83,.07,3.08,.09,light)}
}
