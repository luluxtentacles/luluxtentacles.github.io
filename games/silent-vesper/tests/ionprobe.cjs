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
 await page.goto(base+'scan.html?section=ion&roof=1');
 const result=await page.evaluate(async key=>{
  const T=await import('three');
  const {skyline}=await import('./orchard/sky.js?v=sv213');
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,16/9,.5,1200);
  skyline(scene);camera.position.set(-16,67.75,141);camera.lookAt(198,-53.6,99);
  for(let i=0;i<100;i++){
   scene.userData.renderOrchard(scene,camera);
   await new Promise(r=>setTimeout(r,28));
  }
  scene.updateMatrixWorld(true);
 const solids=[];scene.traverseVisible(o=>{if(o.isMesh&&(!o.isInstancedMesh||o.parent===scene)&&o.geometry.attributes.position)solids.push(o)});
 const ray=(a,b)=>{const d=b.clone().sub(a);return new T.Raycaster(a,d.normalize(),.03,a.distanceTo(b)-.01).intersectObjects(solids,false)[0]};
 const {roofPost,ionRoofs}=await import('./src/sniper-relief.js?v=sv213');
 const {fieldBarrier}=await import('./src/ammo-cover.js?v=sv213');
 const eye=camera.position,fail=[];let samples=0;
 for(const [relief,stage] of ionRoofs.entries())for(let kind=0;kind<3;kind++){
 const start=solids.length;
 const posts=stage.spots.map(([x,y,z],slot)=>{
  const post=roofPost({x,y,z,slot,relief,streetPost:stage.streetPost,edge:stage.edge},eye);
  const trim=fieldBarrier(post,kind);trim.position.set(x,y+trim.position.y,z);trim.rotation.y=post.yaw;scene.add(trim);
  trim.updateMatrixWorld(true);trim.traverse(o=>{if(o.isMesh)solids.push(o)});
  return post;
 });

 for(const [i,p] of posts.entries()){
  const y=stage.spots[i][1];
  for(const [x,z] of [[p.x,p.z],[p.peekX,p.peekZ]]){
   if(!ray(new T.Vector3(x,y+.3,z),new T.Vector3(x,y-.2,z)))fail.push([relief,kind,'unsupported',i]);
  }
  for(const side of [-1,1])for(const k of [.6,.8,1]){
   const a=eye.clone().add(new T.Vector3(.09*side*k,.128*k,(.45*side-.94)*k));
   for(const h of [1.4,1.6]){
    samples++;
    const hit=ray(a,new T.Vector3(p.peekX,y+h,p.peekZ));
    if(hit)fail.push([relief,kind,i,side,k,h,hit.distance,hit.object.name]);
   }
   if(!ray(a,new T.Vector3(p.x,y+.92,p.z)))fail.push([relief,kind,'exposed in cover',i,side,k]);
  }
 }
 solids.length=start;
 }
 return {fail:fail.length?fail:null,samples};
 },key);
 console.log(key,JSON.stringify(result));if(result.fail)process.exitCode=1;
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const key of ['ion'])await run(browser,key)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
