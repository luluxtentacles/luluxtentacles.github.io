// Rear-wall galleries leave the floor grid, centre exit and player rail free.
// Coordinates are room-local. +Z points back toward the approaching player.
import * as T from 'three';
import {sightGeometry,sightClear,groundSightlines} from './vcop-visibility.js?v=sv124';

export function buildUpperPosts(scene,layout){
  const posts=[];
  scene.userData.upperPosts=posts;
  if(!layout.chain||layout.train||layout.rooftop)return posts;
  scene.updateMatrixWorld(true);
  const solids=[];
  scene.traverseVisible(m=>{
    if(m.isMesh&&!m.isInstancedMesh&&!m.material?.transparent&&!m.userData.stagedCover)
      solids.push(m);
  });
  const ray=new T.Raycaster();
  function clear(a,b){
    const d=b.clone().sub(a);
    ray.near=.2;ray.far=d.length()-.08;ray.set(a,d.normalize());
    return !ray.intersectObjects(solids,false).length;
  }
  const baseGeometry=sightGeometry(scene);
  for(const [i,r] of (layout.rooms||[]).entries()){
    const sc=layout.scenes[i];
    if(!sc||!r.center||r.halfD<6)continue;
    const cam=new T.Vector3().copy(sc.cam);
    const forward=new T.Vector3().copy(sc.look).sub(cam).normalize();
    const right=forward.clone().cross(new T.Vector3(0,1,0)).normalize();
    const inside=r.enclosed??layout.kind==='rooms';
    const style=((layout.seed>>>3)+i)%3;
    const rise=inside?2.18:[2.85,3.45,3.1][style];
    const pref=((layout.seed+i)&1)?1:-1;
    const groundLines=groundSightlines(layout,i,baseGeometry);
    for(const side of [pref,-pref]){
      const group=new T.Group();
      group.name=inside?'Operations gallery':style===1?'Signal bridge':'Fire escape';
      group.rotation.y=r.yaw||0;
      group.position.set(r.center.x,r.floorY+rise,r.center.z);
      const local=(x,y,z)=>group.localToWorld(new T.Vector3(x,y,z));
      const x=side*(inside?4.37:4.95), z=-r.halfD+1.25;
      const at=dx=>local(x+dx,0,z);
      const lanes=[at(-.61),at(.61)].filter(p=>{
        const eye=p.clone();eye.y+=1.39;
        const delta=eye.clone().sub(cam),depth=delta.dot(forward);
        return depth>7 && Math.abs(delta.dot(right))+.55<depth*.46 &&
          delta.y+1<depth*.42 && clear(cam,eye) &&
          clear(cam.clone().addScaledVector(right,.45),eye)&&clear(cam.clone().addScaledVector(right,-.45),eye);
      });
      if(!lanes.length)continue;
      const panels=[],boxes=[];
      const metal=new T.MeshStandardMaterial({color:inside?0x485365:0x394452,roughness:.56,metalness:.42});
      const dark=new T.MeshStandardMaterial({color:0x182334,roughness:.74});
      const trim=new T.MeshStandardMaterial({color:[0xc57836,0x478894,0xb7bbc0][style]});
      const lamp=new T.MeshBasicMaterial({color:[0xffc486,0x93efff,0xc7dbff][style]});
      function part(mat,u,v,w,a,b,c,solid=false){
        const mesh=new T.Mesh(new T.BoxGeometry(a,b,c),mat);
        mesh.position.set(x+u,v,z+w);group.add(mesh);
        if(solid){
          panels.push(mesh);
          const p=local(x+u,v-b/2,z+w);
          boxes.push({...p,rot:r.yaw,hw:a/2,h:b,hd:c/2});
        }
        return mesh;
      }
      part(metal,0,-.075,0,3.94,.15,2.15,true);
      part(dark,0,1,-.96,3.85,2,.12,true);
      part(metal,0,2.03,0,3.95,.09,2.13);
      part(lamp,0,1.96,-.24,2.45,.035,.09);
      part(trim,0,-.08,1.09,3.95,.09,.05);
      part(dark,0,.425,.74,3.82,.85,.12,true);
      part(trim,0,.86,.74,3.86,.045,.15);
      for(let j=-2;j<=2;j++)part(metal,j*.75,.43,.82,.7,.65,.045);
      for(const s of [-1,1]){
        part(metal,s*1.87,1,.75,.1,2,.14,true);
        part(trim,s*1.85,1.8,.84,.14,.12,.06);
        part(metal,s*1.31,1,-.85,.88,1.94,.09);
        part(lamp,s*1.31,1.53,-.79,.59,.05,.035);
        if(!inside){
          part(dark,s*1.79,-rise/2,-1.04,.19,rise,.22,true);
          part(metal,s*1.79,-.45,-.37,.1,.14,1.36).rotation.x=-.54;
          for(let j=0;j<4;j++)part(trim,s*1.87,.16+j*.24,0,.065,.055,1.45);
        }
      }
      if(!inside){
        // An access ladder on the outer end, behind the combat floor.
        for(const u of [1.23,1.72])part(metal,side*u,-rise/2,-.78,.055,rise,.055);
        for(let h=.25;h<rise;h+=.32)part(trim,side*1.475,-h,-.78,.52,.045,.05);
      }else{
        for(let j=0;j<7;j++)part(metal,-.73+j*.24,1,-.875,.12,1.81,.05);
      }
      scene.add(group);
      const geometry=sightGeometry(group);
      // Do not sacrifice any previously exposed ground-level firing lane.
      if(groundLines.some(([a,b])=>!sightClear(geometry,a,b))||
         lanes.some(p=>!sightClear(geometry,cam,p.clone().add(new T.Vector3(0,1.48,0))))){
        group.removeFromParent();group.traverse(o=>{o.geometry?.dispose();});continue;
      }
      (scene.userData.impactCovers??=[]).push(...panels);
      posts[i]={lanes,boxes,side,style,group};
      break;
    }
  }
  return posts;
}

export function postDefender(ch,post){
  const p=post.lanes[0];
  Object.assign(ch,{x:p.x,y:p.y,z:p.z,coverX:p.x,coverY:p.y,coverZ:p.z,
    peekX:p.x,peekZ:p.z,upperPost:post,laneIndex:0,coverGroup:'vc-gallery',
    coverStyle:'vc-gallery',coverTop:.86,coverFront:.74,coverHittable:true,
    name:ch.sniper?'Gallery marksman':'Gallery sentry'});
  ch.rig?.root?.position.copy(p);
}

export function postPeek(ch){
  const lanes=ch.upperPost.lanes;
  // Alternate firing slits after dropping back under the parapet.
  const p=lanes[ch.laneIndex++%lanes.length];
  ch.peekX=p.x;ch.peekZ=p.z;ch.peekK=0;ch.peekLeanTarget=0;
  ch.peekStyle='over';
}

// Select from the existing roster before reserves are staged. No new aim slots.
export function stageTeam(crew,post,count,view){
  if(!crew.length||!count)return;
  const distance=c=>Math.hypot(c.x-view.x,c.z-view.z);
  if(post&&count>=2){
    const watch=crew.find(c=>c.sniper) || crew[1];
    crew.splice(crew.indexOf(watch),1);
    crew.splice(1,0,watch);
    postDefender(watch,post);
    if(post.partner&&count>=3&&crew[2])postDefender(crew[2],post.partner);
  }
  const anchor=crew[0],dx=anchor.x-view.x,dz=anchor.z-view.z;
  const flank=c=>dx*(c.z-view.z)-dz*(c.x-view.x);
  // Make the next release approach across the line of fire, then send support.
  const reserves=crew.slice(count).sort((a,b)=>Math.abs(flank(b))-Math.abs(flank(a)));
  if(reserves.length>1){
    const opposite=reserves.findIndex(c=>flank(c)*flank(reserves[0])<0);
    if(opposite>1)reserves.splice(1,0,reserves.splice(opposite,1)[0]);
  }
  crew.splice(count,reserves.length,...reserves);
  crew.forEach((c,i)=>{
    c.tactic=c.upperPost?(c.sniper?'marksman':'sentry'):i===count?'flanker':i>count?'support':i===0?'point':'guard';
    c.entryBeat=c.upperPost ? (post.style===0 ? .18 : 1.08) : i===0 ? (post?.style===0 ? .9 : .14) : 1.55+.2*i;
    if(i===0&&distance(c)>12)c.entryBeat+=.22;
  });
}

// A running flanker favours the next useful angle, while supporting rifles
// stay deeper. Distance still penalises excessive travel.
export function coverBias(c,p,view){
  if(!view||!['flanker','support','point'].includes(c.tactic))return 0;
  const dx=c.x-view.x,dz=c.z-view.z,r=Math.max(1,Math.hypot(dx,dz));
  const advance=r-Math.hypot(p.x-view.x,p.z-view.z);
  const cross=Math.abs(dx*(p.z-view.z)-dz*(p.x-view.x))/r;
  if(c.tactic==='flanker')return -Math.min(5,cross)*1.25;
  if(c.tactic==='support')return Math.max(0,advance)*1.25;
  return -Math.min(3,advance)*.85;
}

export function signalEntry(scene,c,layout){
  const portal=layout?.rooms?.[c.roadGroup]?.portal;
  if(!portal||c.entryKind!=='service'||Math.hypot(c.x-portal.end.x,c.z-portal.end.z)>1)return;
  const {threshold:t,inside:a}=portal;
  const group=new T.Group();
  group.position.set(t.x,t.y+2.7,t.z);
  group.rotation.y=Math.atan2(a.x-t.x,a.z-t.z);
  const lamp=new T.MeshBasicMaterial({color:0x5efaff});
  const lens=new T.BoxGeometry(.26,.075,.08);
  for(let i=-2;i<=2;i++){
    const bulb=new T.Mesh(lens,lamp);
    bulb.position.set(i*.31,0,.27);
    group.add(bulb);
  }
  scene.add(group);
  c.signal={group,lamp,lens,remaining:.52};
}

export function stepSignal(c,dt){
  const s=c.signal;
  if(!s)return;
  s.remaining-=dt;
  s.group.children.forEach((m,i)=>{m.visible=s.remaining<.52-i*.065;});
  if(s.remaining<=0||c.down||c.escaped){
    s.group.removeFromParent();s.lamp.dispose();s.lens.dispose();c.signal=null;
  }
}
