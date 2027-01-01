// Run with a local HTTP server at the game root and Playwright installed.
// Optional BASE_URL, CHROMIUM and THREE_DIR let CI use an offline mirror.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const base=process.env.BASE_URL||'http://localhost:8080/';
async function run(browser,key){
 const page=await browser.newPage();
 page.on('pageerror',e=>{console.error(key,e.message);process.exitCode=1});
 if(process.env.THREE_DIR)await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(process.env.THREE_DIR,r.request().url().split('0.170.0/')[1]),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
 const map=fs.readFileSync(path.join(__dirname,'../orchard/mission.html'),'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
 await page.route('**/scan.html*',r=>r.fulfill({body:map,contentType:'text/html'}));
 await page.goto(base+'scan.html?section=ion&roof=1&sweep='+key);
 const result=await page.evaluate(async key=>{
  const T=await import('three'),{sweep}=await import('./orchard/districts.js?v=sv203');
  const {skyline}=await import('./orchard/sky.js?v=sv205');
  const {grids}=await import('./orchard/sweep-walls.js?v=sv202');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,16/9,.5,1200);
  skyline(scene);camera.position.set(0,1.75,0);camera.lookAt(...sweep.stages[0].look);
  for(let i=0;i<100;i++){
   scene.userData.renderOrchard(scene,camera);
   await new Promise(r=>setTimeout(r,28));
  }
  scene.updateMatrixWorld(true);
  const solids=[...scene.userData.windowRooms],cuts=new Set(),fail=[];
  window.__open.stream.group.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh)return;
   solids.push(o);
   for(const id of o.geometry.userData.windowGrid||[])cuts.add(id);
  });
  const [ox,oy,oz]=sweep.origin;
  let samples=0;
  for(const s of sweep.stages){
   if(!s.candidates){
    const right=new T.Vector3(-s.look[2],0,s.look[0]).normalize();
    for(const [i,[x,y,z]] of s.spots.entries()){
     const rim=s.rims[i];
     const support=new T.Raycaster(new T.Vector3(x-rim.nx*.5,y+.3,z-rim.nz*.5),new T.Vector3(0,-1,0),0,.35);
     if(!support.intersectObjects(solids,false).length)fail.push(['unsupported',s.title,i]);
     for(const shift of (sweep.peekSide?[0,.5,1]:[-1,-.5,0,.5,1]))for(const h of [1.36,1.61]){
      const eye=new T.Vector3(0,1.75+.128*Math.abs(shift),0).addScaledVector(right,.459*shift);
      const dir=new T.Vector3(x-rim.nx*.5,y+h,z-rim.nz*.5).sub(eye),len=dir.length();
      const hit=new T.Raycaster(eye,dir.normalize(),.5,len-.02).intersectObjects(solids,false)[0];
      samples++;
      if(hit||len>200||scene.userData.windowBlock(eye,dir)<len-.02)fail.push([s.title,i,shift,h,len,hit?.distance]);
     }
    }
    continue;
   }
   const name=s.openings[0].name;
   grids[name].forEach(f=>{if(!cuts.has(name+'-'+f.face))fail.push('missing '+name+f.face)});
   for(const b of s.candidates.flat()){
    const foot=new T.Vector3(b.z-oz-.42*b.nz,b.y-oy+.2,ox-b.x+.42*b.nx);
    if(!new T.Raycaster(foot,new T.Vector3(0,-1,0),0,.22).intersectObjects(scene.userData.windowRooms,false).length)fail.push(['missing floor',name,b.i,b.j]);
   }
   for(const middle of s.candidates[1]){
    const right=new T.Vector3(middle.x-ox,0,middle.z-oz).normalize();
    for(const b of s.candidates.flat())for(const shift of (key==='point'?[-1,-.5,0,.5,1]:[0,.5,1])){
     const eye=new T.Vector3(0,1.75+.128*Math.abs(shift),0).addScaledVector(right,.459*shift);
     for(const [y,depth] of (name==="corner"?[[1.36,.42],[1.61,.42],[1.61,.74]]:[[1.36,.42],[1.61,.42]])){
      const pt=new T.Vector3(b.z-oz-depth*b.nz,b.y-oy+y,ox-b.x+depth*b.nx);
      const dir=pt.sub(eye),len=dir.length();
      const ray=new T.Raycaster(eye,dir.normalize(),.5,len-.02);
      const hit=ray.intersectObjects(solids,false)[0]; samples++;
      if(hit||len>200||scene.userData.windowBlock(eye,dir)<len-.02)fail.push([name,b.i,b.j,middle.i,shift,y,hit?.distance.toFixed(2)]);
     }
    }
   }
  }
  return {samples,cuts:cuts.size,fail:fail.length,examples:fail.slice(0,8)};
 },key);
 console.log(key,JSON.stringify(result));if(result.fail)process.exitCode=1;
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const key of ['river','point'])await run(browser,key)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
