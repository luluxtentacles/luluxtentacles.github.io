import * as T from 'three';
import {fixture} from './finishes.js?v=stone1';
import {grids,openWindowWalls,wallDistance} from './sweep-walls.js?v=sv202';

// All visible and unoccupied bays use the same geometry and lighting rules.
// Batch by material instead of creating a draw call for each desk or window.
export function buildSuites(scene,sweep){
 const faces=[...new Set(sweep.stages.flatMap(s=>s.openings.filter(Boolean).map(b=>b.name)))].flatMap(name=>grids[name]);
 scene.userData.fitWindows=mesh=>openWindowWalls(mesh,faces);
 scene.userData.windowBlock=(eye,dir)=>wallDistance(faces,sweep.origin,eye,dir);
 const cube=new T.BoxGeometry(),obj=new T.Object3D(),parts=new Map(),glass=[];
 const materials={wall:fixture(0xffffff,'wall'),wood:fixture(0xffffff,'wood'),metal:fixture(0xffffff,'steel')};
 const [ox,oy,oz]=sweep.origin;
 for(const f of faces)for(const b of f.bays){
  const seed=(b.i*137+b.j*67+f.face*19)%131;
  const depth=b.depth,h=b.h+.98,w=b.w;
  const yaw=Math.atan2(b.nz,-b.nx),mat=new T.Matrix4().makeRotationY(yaw);
  mat.setPosition(b.z-oz,b.y-oy,ox-b.x);
  function box(type,color,x,y,z,W,H,D){
   obj.position.set(x,y,z);obj.scale.set(W,H,D);obj.updateMatrix();
   const m=mat.clone().multiply(obj.matrix);
   if(type==='glass'){glass.push({m,color});return}
   if(!parts.has(type))parts.set(type,[]);
   parts.get(type).push({m,color});
  }
  const wall=[0x58636a,0x46505a,0x686960,0x515b60,0x384450][seed%5];
  const shade=[0x364149,0x515858,0x444948,0x465159][seed%4];
  box('wall',wall,0,h/2,-depth,w,h,.06);
  box('wall',shade,0,-.035,-depth/2,w,.07,depth);
  box('wall',0x818789,0,h+.035,-depth/2,w,.07,depth);
  box('metal',0x454d51,0,.49,-.055,w,.98,.09);
  for(const side of [-1,1]){
   box('wall',shade,side*(w/2-.022),h/2,-depth/2,.044,h,depth);
   box('metal',0x434b50,side*(w/2-.042),.98+b.h/2,-.038,.054,b.h,.07);
  }
  box('metal',0x626869,0,1,-.045,w,.04,.09);
  box('glass',[0x819ca8,0x7795a4,0x728690,0x96a3a7][seed%4],0,.98+b.h/2,-.013,w-.06,b.h-.04,.012);
  // Blind height and furnishing are independent of the cast.
  if(seed%3!==0){
   const drop=.12+seed%5*.053;
   box('metal',0x939894,0,h-drop/2,-.09,w-.09,drop,.045);
  }
  if(depth>1.3){
   const side=seed%2?1:-1;
   box('wood',0x6d6456,0,.79,-depth*.6,w*.76,.09,.63);
   for(const x of [-.31,.31])box('metal',0x40464b,x*w,.38,-depth*.6,.065,.76,.5);
   if(seed%4){
    box('metal',0x1a2329,side*.15*w,1.11,-depth*.61,.61,.42,.08);
    box('metal',0x475c65,side*.15*w,1.11,-depth*.61+.044,.53,.34,.02);
   }
   box('wood',shade,-side*w*.3,.81,-depth+.32,.54,1.62,.44);
   for(let i=0;i<3;i++)box('metal',0x313c40,-side*w*.3,.5+i*.44,-depth+.55,.46,.035,.025);
  }
 }
 // The River terrace slab meets the tower face along the measured
 // (-917.29,719.98) to (-940.32,700.98) edge. Keep it below the camera.
 if(sweep.riverEvent){
  const deck=new T.Mesh(cube,fixture(0x898984,'wall'));
  deck.rotation.y=Math.atan2(-23.03,-19);
  deck.scale.set(4.2,.22,2.32);
  deck.position.set(.18,-.11,-.19);
  scene.add(deck);
 }
 const solids=[];
 function batch(material,items){
  const mesh=new T.InstancedMesh(cube,material,items.length);
  items.forEach(({m,color},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(color))});
  scene.add(mesh);return mesh;
 }
 for(const [type,items] of parts)solids.push(batch(materials[type],items));
 const panes=batch(new T.MeshBasicMaterial({transparent:true,opacity:.19,depthWrite:false}),glass);
 scene.userData.windowRooms=solids;
 const ray=new T.Raycaster(),gone=new T.Matrix4().makeScale(0,0,0);
 scene.userData.windowHit=(origin,dir,limit)=>{
  ray.set(origin,dir);ray.far=limit;
  const hit=ray.intersectObject(panes,false)[0];
  if(hit){panes.setMatrixAt(hit.instanceId,gone);panes.instanceMatrix.needsUpdate=true}
 };
}
