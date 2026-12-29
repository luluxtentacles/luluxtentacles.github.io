// SGWorld 4_4 / 172518492, Lucky Plaza. All 25 vertices of the source
// footprint in metres relative to the midpoint of its Orchard Road frontage.
const ring=[54.568, -46.48, 47.682, -54.499, -14.145, -74.769, -14.08, -71.827, -22.959, -71.604, -23.04, -75.964, -44.143, -82.685, -55.403, -82.683, -55.596, -49.239, -54.822, -49.231, -53.412, -48.428, -52.593, -47.096, -52.538, -45.541, -53.823, -43.309, -54.043, -42.401, -54.311, -0.0, 54.311, -0.0, 54.521, -37.107, 54.346, -37.886, 53.964, -38.521, 51.87, -40.252, 51.399, -41.847, 51.773, -43.403, 52.833, -44.542, 54.561, -45.062];
export const frontage={x:-2017.66,z:-1236.48,yaw:-Math.atan2(50.86,95.98),lip:-9.4};
export function plaza(landmark,material,W){
 const inset=ring.slice();
 // Recess the centre of edge 15, leaving both wings and the roof intact.
 inset.splice(32,0,-20,0,-20,-8,20,-8,20,0);
 function build(b){
  const wall=material(0xb5ac9b,W.CURT,{cw:2.4,ch:3.85,a:.72,b:.19});
  const edge=material(0xd7cfbb,W.METAL),base=material(0x3c5058,W.CURT,{cw:2,ch:3.2,a:.85,b:.12});
  b.at(0,0,frontage.yaw,()=>{
   b.prism(ring,0,3.18,base,edge);
   b.prism(inset,3.18,23.76,wall,edge);
   b.prism(ring,23.76,30.6,wall,edge);
   for(const y of [3,23.8,30.2])b.band(ring,y,.28,.12,edge);
   for(const side of [-1,1])for(let i=0;i<5;i++)b.box(side*37.1,7.24+i*4,-.1,34.2,.32,.2,edge);
  });
 }
 return landmark('lucky-plaza','Lucky Plaza',frontage.x,frontage.z,118,[172518492],build,build);
}
