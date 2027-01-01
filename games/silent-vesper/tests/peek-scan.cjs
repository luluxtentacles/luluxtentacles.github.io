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
 await page.goto(base+'scan.html?section=bay&route='+key);
 const result=await page.evaluate(async()=>{
  const T=await import('three');
  const {bayLayout}=await import('./orchard/bay.js?v=sv201'),L=bayLayout(1);
  const {buildDistrict}=await import('./orchard/street-scene.js?v=sv201');
  const {rushViews}=await import('./src/engagement.js');
  const {scanScene,visibleSample,encounterFov}=await import('./src/peek-scan.js?v=sv201');
  const scene=new T.Scene();for(const _ of buildDistrict(scene,L)){}
  const camera=new T.PerspectiveCamera(50,16/9,.05,800),fail=[],report=[];
  const vec=p=>new T.Vector3(p.x,p.y,p.z);
  for(const [i,s] of L.scenes.entries()){
   camera.position.copy(s.cam);camera.lookAt(vec(s.look));
   for(let j=0;j<(i?7:85);j++){
    scene.userData.renderOrchard(scene,camera);
    await new Promise(r=>setTimeout(r,25));
   }
   const test=scanScene(scene,camera.position);
   const posts=L.enemySpots.filter(p=>p.scene===i);
   if(s.upper)posts.push({...s.upper,id:'upper-'+i});
   const right=new T.Vector3(-s.dz,0,s.dx);
   for(const stop of [s,s.advance].filter(Boolean))for(const side of [-1,1])for(const aspect of [16/9,844/390,390/844]){
    camera.aspect=aspect;
    const frame=rushViews(stop.cam,stop.look,side,1.35,.32,50,aspect);
    const base=aspect>=16/9?50:Math.min(88,Math.atan(Math.tan(25*Math.PI/180)*16/9/aspect)*360/Math.PI);
    camera.fov=encounterFov(frame,base,L,i,stop!==s);camera.updateProjectionMatrix();
    const shift=right.clone().multiplyScalar(side*.918);shift.y=.256;
    camera.position.copy(stop.cam).add(shift);camera.lookAt(vec(stop.look).add(shift));camera.updateMatrixWorld();
    for(const p of posts){
     if(p.shared&&stop!==s)continue;
     const options=p.group==='vc-pillar'?[-1,1,-.82,.82]:[0];
     const ok=options.some(k=>[1.54,1.38].every(y=>{
      const q=vec(p).addScaledVector(right,k);q.y+=y;
      return visibleSample(test,camera,q);
     }));
     report.push(ok);
     if(!ok)fail.push(p.id+(stop===s?'':' push')+' '+side+' '+[1.54,1.38].map(y=>test(camera.position,vec(p).add(new T.Vector3(0,y,0)))||'frame').join('/'));
    }
   }
  }
  if(!scene.userData.streetShell?.children[0]?.children.length)throw Error('No SGWorld geometry');
  return {samples:report.length,fail:[...new Set(fail)]};
 });
 console.log(key,JSON.stringify(result));if(result.fail.length)process.exitCode=1;
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const key of process.argv.length>2?process.argv.slice(2):['haji','purvis','chinatown','quay','esplanade'])await run(browser,key)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
