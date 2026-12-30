// A single odometer for all three cars. Door travel and braking must also
// progress in reduced-motion mode, even when scenery updates are skipped.
export function trainMotion(){
 const run={doors:[],lamps:[],distance:0,speed:0,phase:'boarding',time:0};
 function sync(){
  const t=Math.min(1,run.time/.74),k=t*t*(3-2*t);
  for(const {leaf,car,side,z} of run.doors){
   const open=car===0&&run.phase==='boarding'?1:
    car===0&&run.phase==='closing'?1-k:
    car===2&&run.phase==='opening'?k:car===2&&run.phase==='stopped'?1:0;
   leaf.position.z=z+side*(.5+1.02*open);
   leaf.visible=open<1;
  }
  for(const {lamp,offset} of run.lamps){
   lamp.position.z=(offset+run.distance)%21-10.5;
   lamp.visible=run.speed>0;
  }
 }
 function set(phase){run.phase=phase;run.time=0;sync()}
 run.reset=()=>{run.speed=run.distance=0;set('boarding')};
 run.stop=()=>{
  if(['closing','boarding','moving'].includes(run.phase))set('braking');
 };
 run.tick=dt=>{
  run.time+=dt;
  if(run.phase==='boarding')set('closing');
  else if(run.phase==='closing'&&run.time>=.74)set('moving');
  else if(run.phase==='moving')run.speed=Math.min(13,run.speed+dt*6);
  else if(run.phase==='braking'){
   run.speed=Math.max(0,run.speed-dt*9);
   if(!run.speed)set('opening');
  }else if(run.phase==='opening'&&run.time>=.74)set('stopped');
  run.distance+=run.speed*dt;
  sync();
 };
 return run;
}
