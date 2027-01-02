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
 await page.goto(base+'scan.html?section=ion&flight=mall');
 const result=await page.evaluate(async key=>{
  const T=await import('three');
 const {generateVcopLayout,selectLeg}=await import('./orchard/layout.js?v=sv212');
 const {buildVcopStageSteps}=await import('./orchard/station.js?v=sv213');
 const {prepareMezzanines}=await import('./src/ion-command.js?v=sv213');
 selectLeg('ascent');
 const L=generateVcopLayout({locId:'metro',seed:11}),scene=new T.Scene();
 const w={arcadeLayout:L,chars:[{role:'enemy',isTarget:true}]};
 prepareMezzanines(w);
 for(const step of buildVcopStageSteps(scene,{},L)){}
 scene.updateMatrixWorld(true);
 const fail=[];let samples=0;
 for(const c of w.chars.slice(1)){
  const {lane}=c.upperEntry,sc=L.scenes[c.arcadeScene];
  for(const view of [sc,sc.advance])for(const sign of [-1,1])for(const h of [1.42,1.62]){
   const a=new T.Vector3().copy(view.cam),b=new T.Vector3().copy(lane);b.y+=h;
   a.y+=.32;a[c.arcadeScene===5?'z':'x']+=sign*.85;
   const hit=new T.Raycaster(a,b.clone().sub(a).normalize(),.04,a.distanceTo(b)-.01).intersectObjects(scene.children,true)[0];
   samples++;
   if(hit)fail.push([c.id,h,hit.point.toArray(),hit.object.name]);
  }
 }
 if(samples!==48)throw Error('Missing mezzanine entries');
 return {samples,fail:fail.length?fail:null};
 },key);
 console.log(key,JSON.stringify(result));if(result.fail)process.exitCode=1;
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const key of ['ion'])await run(browser,key)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
