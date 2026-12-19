// Original in-game pump-action prop. Dimensions are visual, not mechanical.
import * as THREE from 'three';
export const PUMP_SPEC={id:'shotgun_pump',category:'shotgun',hands:2,primaryGrip:'Grip_R',supportGrip:'Grip_L',muzzle:'Muzzle',aimReference:'Sight'};
export function createPumpWeapon(){
  const root=new THREE.Group(), steel=new THREE.MeshStandardMaterial({color:0x292e34,metalness:.78,roughness:.33}), charcoal=new THREE.MeshStandardMaterial({color:0x171b20,roughness:.72}), polymer=new THREE.MeshStandardMaterial({color:0x54483c,roughness:.64});
  const box=(parent,w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;};
  const tube=(r,len,x,y,mat)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,12),mat);m.rotation.z=Math.PI/2;m.position.set(x,y,0);root.add(m);};
  box(root,.225,.095,.052,.02,.09,0,steel);box(root,.19,.058,.044,-.19,.052,0,polymer);
  const stock=box(root,.18,.14,.058,-.29,.005,0,polymer);stock.rotation.z=-.19;
  box(root,.035,.145,.065,-.386,.005,0,charcoal);const grip=box(root,.075,.115,.048,-.07,-.025,0,charcoal);grip.rotation.z=-.28;
  box(root,.09,.017,.055,.012,-.022,0,steel);tube(.019,.57,.36,.11,steel);tube(.022,.43,.29,.059,steel);
  const pump=new THREE.Group();pump.name='PumpSlide';pump.position.set(.26,.045,0);root.add(pump);
  box(pump,.175,.075,.068,0,0,0,polymer);
  for(let i=0;i<7;i++)box(pump,.012,.077,.071,-.075+i*.024,0,0,charcoal);
  box(root,.025,.022,.028,.61,.137,0,steel);
  for(const [name,x,y,z,parent] of [['Grip_R',-.075,-.025,0,root],['Grip_L',.01,-.024,0,pump],['Muzzle',.65,.11,0,root],['Sight',-.04,.155,0,root]]){
    const a=new THREE.Object3D();a.name=name;a.position.set(x,y,z);parent.add(a);
  }
  return {spec:PUMP_SPEC,root};
}
