// In-place, foot-plant driven walk/run cycles for the fitted humanoid rigs.
// Bake IK to clips once per body; NPCs share the clips and need no per-frame IK.
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js';

const TAU = Math.PI * 2;
const smooth = t => t*t*(3-2*t);
const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const pos = b => b.getWorldPosition(v());
const quat = b => b.getWorldQuaternion(new THREE.Quaternion());
function worldQ(b,q) {
  b.quaternion.copy(quat(b.parent).invert().multiply(q)).normalize();
  b.updateMatrixWorld(true);
}
function rotateWorld(b,axis,angle) {
  if (b) worldQ(b,quat(b).premultiply(new THREE.Quaternion().setFromAxisAngle(axis,angle)));
}
function aimBone(b,child,target) {
  const origin=pos(b), old=pos(child).sub(origin).normalize(), next=target.clone().sub(origin).normalize();
  worldQ(b,quat(b).premultiply(new THREE.Quaternion().setFromUnitVectors(old,next)));
}
function legIK(hip,knee,ankle,target,footQ,L1,L2) {
  const H=pos(hip), delta=target.clone().sub(H);
  const distance=THREE.MathUtils.clamp(delta.length(),Math.abs(L1-L2)+0.001,L1+L2-0.004);
  const axis=delta.normalize();
  // The knee points forward (+Z), not toward the opposite leg or backwards.
  const pole=v(0,0,1).addScaledVector(axis,-axis.z).normalize();
  const along=(L1*L1-L2*L2+distance*distance)/(2*distance);
  const bend=Math.sqrt(Math.max(0,L1*L1-along*along));
  const K=H.clone().addScaledVector(axis,along).addScaledVector(pole,bend);
  const A=H.clone().addScaledVector(axis,distance);
  aimBone(hip,knee,K);
  aimBone(knee,ankle,A);
  worldQ(ankle,footQ);
}
export function gaitFoot(phase, stance, stride, lift) {
  const p=((phase%1)+1)%1;
  if(p<stance) return {z:stride*(0.5-p/stance),lift:0,pitch:-0.17*Math.max(0,1-p/(stance*0.2))+0.26*Math.max(0,(p/stance-0.8)/0.2)};
  const s=(p-stance)/(1-stance);
  return {z:stride*(smooth(s)-0.5),lift:lift*Math.pow(Math.sin(Math.PI*s),1.35),pitch:0.26*(1-s)-0.17*s};
}
export function buildGaitClips(root,idle) {
  const copy=cloneSkeleton(root), mix=new THREE.AnimationMixer(copy);
  const action=mix.clipAction(idle);action.play();mix.setTime(0);
  copy.updateMatrixWorld(true);
  const b={};copy.traverse(o=>{if(o.isBone)b[o.name]=o});
  if(!['pelvis','thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r','ball_l','ball_r'].every(n=>b[n])) return null;
  const base=Object.fromEntries(Object.entries(b).map(([n,o])=>[n,{p:o.position.clone(),q:o.quaternion.clone()}]));
  const pelvis0=pos(b.pelvis);
  const legs=['l','r'].map(side=>{
    const hip=b['thigh_'+side],knee=b['calf_'+side],ankle=b['foot_'+side],toe=b['ball_'+side];
    return {side,hip,knee,ankle,toe,L1:pos(hip).distanceTo(pos(knee)),L2:pos(knee).distanceTo(pos(ankle)),
      foot:pos(ankle),footQ:quat(ankle),toeOffset:pos(toe).sub(pos(ankle))};
  });
  const length=legs.reduce((sum,l)=>sum+l.L1+l.L2,0)/2;
  const clips={}, speeds={};
  for(const name of ['Stroll','Walk','Run']) {
    const run=name==='Run',slow=name==='Stroll';
    const duration=run?.72:slow?1.27:1.08,stance=run?.40:slow?.65:.62;
    const stride=length*(run?1.03:slow?.52:.76), lift=length*(run?0.39:slow?.06:.095);
    const names=Object.keys(b), quats=Object.fromEntries(names.map(n=>[n,[]])), pelvis=[];
    const times=[];
    for(let i=0;i<=48;i++) {
      const t=i/48, phase=t*TAU;times.push(t*duration);
      for(const n of names){b[n].position.copy(base[n].p);b[n].quaternion.copy(base[n].q)}
      copy.updateMatrixWorld(true);
      // Keep the pelvis low enough for genuine knee flexion, then transfer
      // weight over the supporting leg. The running cycle includes flight.
      const bob=length*(run?.044:slow?.013:.018)*Math.cos(phase*2-Math.PI);
      const drop=length*(run?.125:slow?.036:.062);
      const P=pelvis0.clone().add(v(length*(run?.012:slow?.033:.026)*Math.sin(phase-.26),-drop+bob,run?length*0.028:0));
      b.pelvis.position.copy(b.pelvis.parent.worldToLocal(P));
      rotateWorld(b.pelvis,v(0,1,0),Math.cos(phase-.35)*(run?.085:slow?.055:.076));
      rotateWorld(b.pelvis,v(0,0,1),Math.sin(phase)*0.045);
      rotateWorld(b.spine_01,v(1,0,0),run?0.24:0.04);
      rotateWorld(b.spine_02,v(0,1,0),-Math.cos(phase-.45)*(run?.16:slow?.105:.146));
      rotateWorld(b.spine_03,v(0,0,1),-Math.sin(phase)*0.055);
      rotateWorld(b.head,v(1,0,0),run?-.16:-.03+.012*Math.sin(phase*2-.3));
      if(!run)rotateWorld(b.head,v(0,1,0),.051*Math.cos(phase-.55));
      for(const l of legs) {
        const f=gaitFoot(t+(l.side==='r'?0.5:0),stance,stride,lift);
        const target=l.foot.clone();
        // Natural narrow track width, not the wide-legged parade stance.
        target.x*=run?.7:.59;target.z=length*.045+f.z;
        if(!run){
          const step=(t+(l.side==='r'?.5:0))%1;
          const swing=Math.max(0,(step-stance)/(1-stance));
          f.pitch*=slow?.48:.75;
          f.lift*=1+.24*Math.cos(swing*Math.PI);
          target.x+=Math.sign(l.foot.x)*.012*Math.sin(Math.PI*swing);
        }target.y+=f.lift;
        const pitch=new THREE.Quaternion().setFromAxisAngle(v(1,0,0),f.pitch);
        const toeHeightChange=l.toeOffset.clone().applyQuaternion(pitch).y-l.toeOffset.y;
        target.y-=Math.min(0,toeHeightChange); // toes cannot sink at push-off
        legIK(l.hip,l.knee,l.ankle,target,l.footQ.clone().premultiply(pitch),l.L1,l.L2);
        // Start from the shoulder, independent of any asymmetric idle gesture.
        const side=l.side,sign=Math.sign(l.foot.x),clav=b['clavicle_'+side];
        const upper=b['upperarm_'+side],elbow=b['lowerarm_'+side],hand=b['hand_'+side];
        const arm=phase+(side==='r'?Math.PI:0), drive=Math.cos(arm-.34);
        const amplitude=run?.68:slow?.17:.31;
        if(clav){
          rotateWorld(clav,v(0,1,0),sign*drive*(run?.105:.061));
          rotateWorld(clav,v(0,0,1),sign*(.018*Math.sin(arm*2-.25)-.026));
        }
        const armPitch=(run?.43:.14)+amplitude*drive;
        const spread=(run?.19:.11)+.024*Math.cos(2*arm);
        aimBone(upper,elbow,pos(upper).add(v(sign*spread,-Math.cos(armPitch),-Math.sin(armPitch))));
        const trail=Math.cos(arm-.62);
        const bend=(run?1.28:.32)-(run?.15:.088)*trail;
        const fore=armPitch-bend+.085*(trail-drive);
        aimBone(elbow,hand,pos(elbow).add(v(-sign*(run?.25:.028-.048*trail),-Math.cos(fore),-Math.sin(fore))));
        // Neutralise the idle wrist bend, then add a delayed, low-amplitude follow-through.
        const finger=b['middle_01_'+side]||b['index_01_'+side];
        if(finger)aimBone(hand,finger,pos(hand).add(pos(hand).sub(pos(elbow))));
        rotateWorld(hand,v(1,0,0),.065*Math.sin(arm-.92));
        rotateWorld(hand,v(0,1,0),sign*(.09+.052*Math.cos(arm-.9)));
      }
      for(const n of names)quats[n].push(...b[n].quaternion.toArray());
      pelvis.push(...b.pelvis.position.toArray());
    }
    const tracks=names.map(n=>new THREE.QuaternionKeyframeTrack(n+'.quaternion',times,quats[n]));
    tracks.push(new THREE.VectorKeyframeTrack('pelvis.position',times,pelvis));
    clips[name]=new THREE.AnimationClip(name,duration,tracks);
    speeds[name]=stride/(duration*stance);
  }
  // Lateral side-step cycles: the chest stays square to the front while the
  // feet track along local X, so a raider strafing between covers keeps facing
  // the player instead of turning their back to run.
  for(const [name,dir] of [['StrafeL',1],['StrafeR',-1]]) {
    const duration=0.92, stance=0.58, stride=length*0.56, lift=length*0.16;
    const names=Object.keys(b), quats=Object.fromEntries(names.map(n=>[n,[]])), pelvis=[];
    const times=[];
    for(let i=0;i<=44;i++) {
      const t=i/44, phase=t*TAU;times.push(t*duration);
      for(const n of names){b[n].position.copy(base[n].p);b[n].quaternion.copy(base[n].q)}
      copy.updateMatrixWorld(true);
      const bob=length*0.018*Math.cos(phase*2-Math.PI);
      const drop=length*0.062;
      const P=pelvis0.clone().add(v(dir*length*0.018*Math.sin(phase),-drop+bob,0));
      b.pelvis.position.copy(b.pelvis.parent.worldToLocal(P));
      rotateWorld(b.pelvis,v(0,1,0),dir*Math.sin(phase)*0.055);
      rotateWorld(b.pelvis,v(0,0,1),dir*0.045);
      rotateWorld(b.spine_01,v(1,0,0),0.05);
      rotateWorld(b.spine_02,v(0,1,0),-dir*Math.sin(phase)*0.05);
      rotateWorld(b.head,v(1,0,0),-0.03);
      for(const l of legs) {
        const f=gaitFoot(t+(l.side==='r'?0.5:0),stance,stride,lift);
        const target=l.foot.clone();
        target.x=l.foot.x*0.82+dir*f.z;
        target.z=l.foot.z*0.88+length*0.045;
        target.y+=f.lift;
        const roll=new THREE.Quaternion().setFromAxisAngle(v(0,0,1),dir*f.pitch*0.8);
        const toeHeightChange=l.toeOffset.clone().applyQuaternion(roll).y-l.toeOffset.y;
        target.y-=Math.min(0,toeHeightChange);
        legIK(l.hip,l.knee,l.ankle,target,l.footQ.clone().premultiply(roll),l.L1,l.L2);
      }
      for(const n of names)quats[n].push(...b[n].quaternion.toArray());
      pelvis.push(...b.pelvis.position.toArray());
    }
    const tracks=names.map(n=>new THREE.QuaternionKeyframeTrack(n+'.quaternion',times,quats[n]));
    tracks.push(new THREE.VectorKeyframeTrack('pelvis.position',times,pelvis));
    clips[name]=new THREE.AnimationClip(name,duration,tracks);
    speeds[name]=stride/(duration*stance);
  }
  // Unarmed NPCs have three distinct natural idle performances. They
  // retain a grounded stance and use differently phased upper-body gestures.
  for(const [name,duration,kind] of [['IdleLook',5.3,0],['IdleTalk',4.5,1],['IdleCheck',6.1,2]]) {
    const names=Object.keys(b),qs=Object.fromEntries(names.map(n=>[n,[]])),pp=[],ts=[];
    for(let i=0;i<=32;i++) {
      const t=i/32,ph=t*TAU,gesture=Math.pow(Math.sin(Math.PI*t),4);
      ts.push(t*duration);
      for(const n of names){b[n].position.copy(base[n].p);b[n].quaternion.copy(base[n].q)}
      copy.updateMatrixWorld(true);
      const P=pelvis0.clone().add(v(Math.sin(ph)*length*0.024,-length*(0.02+0.008*Math.sin(ph*2)),0));
      b.pelvis.position.copy(b.pelvis.parent.worldToLocal(P));b.pelvis.updateMatrixWorld(true);
      for(const l of legs)legIK(l.hip,l.knee,l.ankle,l.foot,l.footQ,l.L1,l.L2);
      rotateWorld(b.spine_02,v(0,1,0),0.12*Math.sin(ph));
      rotateWorld(b.spine_01,v(1,0,0),0.026*Math.sin(ph*2));
      if(kind===0){
        rotateWorld(b.head,v(0,1,0),0.44*Math.sin(ph));
        rotateWorld(b.neck_01,v(0,0,1),0.08*Math.sin(ph*2));
      } else if(kind===1){
        rotateWorld(b.upperarm_r,v(1,0,0),-0.38*gesture);
        rotateWorld(b.lowerarm_r,v(1,0,0),-0.86*gesture);
        rotateWorld(b.hand_r,v(0,1,0),0.22*Math.sin(ph*2)*gesture);
        rotateWorld(b.head,v(0,1,0),-0.22*gesture);
      } else {
        rotateWorld(b.upperarm_l,v(1,0,0),-0.33*gesture);
        rotateWorld(b.lowerarm_l,v(1,0,0),-0.95*gesture);
        rotateWorld(b.head,v(1,0,0),0.30*gesture);
        rotateWorld(b.neck_01,v(1,0,0),0.10*gesture);
      }
      for(const n of names)qs[n].push(...b[n].quaternion.toArray());
      pp.push(...b.pelvis.position.toArray());
    }
    const tr=names.map(n=>new THREE.QuaternionKeyframeTrack(n+'.quaternion',ts,qs[n]));
    tr.push(new THREE.VectorKeyframeTrack('pelvis.position',ts,pp));
    clips[name]=new THREE.AnimationClip(name,duration,tr);
  }
  // A non-looping speed-vault pose sampled by navigation progress.
  // One knee leads, the trailing leg tucks and the torso folds forward;
  // legs extend before landing. Root elevation comes from the obstacle path.
  {
    const names=Object.keys(b),qs=Object.fromEntries(names.map(n=>[n,[]])),pp=[],ts=[];
    for(let i=0;i<=40;i++){
      const t=i/40,tuck=Math.pow(Math.sin(Math.PI*t),.85);
      ts.push(t);
      for(const n of names){b[n].position.copy(base[n].p);b[n].quaternion.copy(base[n].q);}
      copy.updateMatrixWorld(true);
      const P=pelvis0.clone().add(v(0,-length*.24*tuck,length*.07*tuck));
      b.pelvis.position.copy(b.pelvis.parent.worldToLocal(P));b.pelvis.updateMatrixWorld(true);
      rotateWorld(b.spine_01,v(1,0,0),.48*tuck);
      rotateWorld(b.head,v(1,0,0),-.22*tuck);
      for(const l of legs){
        const lead=l.side==='l';
        const target=l.foot.clone().add(v(0,length*(lead?.43:.30)*tuck,length*(lead?.40:-.20)*tuck));
        legIK(l.hip,l.knee,l.ankle,target,l.footQ,l.L1,l.L2);
        rotateWorld(b['upperarm_'+l.side],v(1,0,0),-(lead?.65:.35)*tuck);
        rotateWorld(b['lowerarm_'+l.side],v(1,0,0),-.65*tuck);
      }
      for(const n of names)qs[n].push(...b[n].quaternion.toArray());
      pp.push(...b.pelvis.position.toArray());
    }
    clips.Vault=new THREE.AnimationClip('Vault',1,[...names.map(n=>new THREE.QuaternionKeyframeTrack(n+'.quaternion',ts,qs[n])),new THREE.VectorKeyframeTrack('pelvis.position',ts,pp)]);
  }
  // Grounded crouch: the hips sit back and down, knee IK maintains planted
  // feet and the chest tips forward to keep weight over the feet.
  const crouch=[];
  const crouchBones=['pelvis','thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r','spine_01'];
  for(let i=0;i<=20;i++) {
    const k=i/20;
    for(const n of Object.keys(b)){b[n].position.copy(base[n].p);b[n].quaternion.copy(base[n].q)}
    copy.updateMatrixWorld(true);
    const P=pelvis0.clone().add(v(0,-length*0.57*k,-length*0.20*k));
    b.pelvis.position.copy(b.pelvis.parent.worldToLocal(P));
    b.pelvis.updateMatrixWorld(true);
    rotateWorld(b.spine_01,v(1,0,0),0.60*k);
    for(const l of legs)legIK(l.hip,l.knee,l.ankle,l.foot,l.footQ,l.L1,l.L2);
    crouch.push({pelvis:b.pelvis.position.clone(),q:Object.fromEntries(crouchBones.map(n=>[n,b[n].quaternion.clone()]))});
  }
  mix.uncacheRoot(copy);
  return {clips,speeds,crouch};
}
