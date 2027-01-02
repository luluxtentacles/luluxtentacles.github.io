// Run with a local HTTP server at the game root and Playwright installed.
// Optional BASE_URL, CHROMIUM and THREE_DIR let CI use an offline mirror.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const base=process.env.BASE_URL||'http://localhost:8080/';
async function run(browser,key){
 const page=await browser.newPage({viewport:{width:300,height:170}});
 page.on('pageerror',e=>{console.error(key,e.message);process.exitCode=1});
 if(process.env.THREE_DIR)await page.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:path.join(process.env.THREE_DIR,r.request().url().split('0.170.0/')[1]),contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
 const map=fs.readFileSync(path.join(__dirname,'../orchard/mission.html'),'utf8').match(/<script type="importmap">[\s\S]*?<\/script>/)[0];
 await page.route('**/scan.html*',r=>r.fulfill({body:map+'<div id="stage"></div>',contentType:'text/html'}));
 await page.goto(base+'scan.html?section=bay&route='+key);
 const result=await page.evaluate(async()=>{
  const T=await import('three');
  const {bayLayout}=await import('./orchard/bay.js?v=sv210'),L=bayLayout(1);
  const {buildDistrict}=await import('./orchard/street-scene.js?v=sv210');
  const {rushViews}=await import('./src/engagement.js');
  const {scanScene,visibleSample,encounterFov}=await import('./src/peek-scan.js?v=sv204');
  const scene=new T.Scene();
  const build=L.street?buildDistrict:(await import('./orchard/bay-view.js?v=sv204')).buildBay;
  for(const _ of build(scene,L)){}
  const columns=[],drops=new Set();
  const camera=new T.PerspectiveCamera(50,16/9,.05,800),fail=[],report=[];
  const vec=p=>new T.Vector3(p.x,p.y,p.z);
  for(const [i,s] of L.scenes.entries()){
   camera.position.copy(s.cam);camera.lookAt(vec(s.look));
   for(let j=0;j<(L.street?(i?7:85):(i?2:16));j++){
    if(L.street)scene.userData.renderOrchard(scene,camera);else scene.userData.renderBay(camera);
    await new Promise(r=>setTimeout(r,25));
   }
   const test=scanScene(scene,camera.position);
   if(s.upper?.roof){
    if(s.drop)fail.push("simultaneous drop and roof "+i);
    const u=s.upper,ray=new T.Raycaster(vec(u).add(new T.Vector3(0,3,0)),new T.Vector3(0,-1,0),0,20);
    const meshes=[];scene.userData.streetShell.traverseVisible(o=>{if(o.geometry?.attributes.aDim)meshes.push(o)});
    const ground=ray.intersectObjects(meshes,false)[0]?.point.y;
    if(!(Math.abs(u.y-ground)<.05))fail.push('roof '+i+' '+ground);
   }
   const {dx= s.east?1:0,dz= s.east?0:-1}=s;
   const cam=s.cam,found=[],m=new Map(),V=new T.Vector3();
   scene.userData.streetShell.traverseVisible(o=>{
    const g=o.geometry,a=g?.attributes,p=a?.position;
    if(!o.isMesh||!g.index||!(a.aDim||a.aX))return;
    const idx=g.index.array;
    for(let k=0;k<idx.length;k+=3){
     let j=idx[k],l=idx[k+1],h=idx[k+2];
     const ys=[p.getY(j),p.getY(l),p.getY(h)];

     if((Math.min(...ys)>.6||Math.max(...ys)<1.8))continue;
     const pts=[j,l,h].map(q=>{
      V.fromBufferAttribute(p,q).applyMatrix4(o.matrixWorld).sub(cam);
      return [V.x*dx+V.z*dz,V.z*dx-V.x*dz];
     });
     let ds=pts.map(x=>x[0]),us=pts.map(x=>x[1]);
     const d=(Math.min(...ds)+Math.max(...ds))/2,u=(Math.min(...us)+Math.max(...us))/2;
     if(d< -2||d>(s.span||25)+2||Math.abs(u)>12)continue;
     const len=Math.hypot(Math.max(...ds)-Math.min(...ds),Math.max(...us)-Math.min(...us));
     if(len>.22&&len<1.18)m.set(d.toFixed(2)+' '+u.toFixed(2),[d,u,len]);
    }
   });
   const pts=[...m.values()];
   for(const [d,u,l] of pts){
    let near=pts.filter(([a,b])=>Math.hypot(a-d,b-u)<.77);
    if(near.length<3||found.some(([a,b])=>Math.hypot(a-d,b-u)<1))continue;
    const mean=i=>near.reduce((s,p)=>s+p[i],0)/near.length;
    found.push([mean(0),mean(1),near.length]);
   }
   columns.push(...found);
   if(s.column){
    const behind=vec(s.cam),through=vec(s.column);through.y=behind.y;
    if(!test(behind,through.lerp(behind,-.5)))fail.push('missing player column '+i);
   }
   const posts=L.enemySpots.filter(p=>p.scene===i);
   if(L.crossing&&s.floor>5){
    const decks=[],flights=[],mat=new T.Matrix4();
    scene.userData.streetShell.traverseVisible(o=>{
     if(o.name==='props:stairs'&&o.isInstancedMesh){
      for(let n=0;n<o.count;n++){
       o.getMatrixAt(n,mat);
       flights.push(mat.clone().premultiply(o.matrixWorld).invert());
      }
     }
     if(o.name!=='props:bridge'||!o.isInstancedMesh||!o.userData.walkable)return;
     for(let n=0;n<o.count;n++){
      if(o.geometry.attributes.iP.getZ(n)!==0)continue; // exclude support columns
      o.getMatrixAt(n,mat);
      decks.push(mat.clone().premultiply(o.matrixWorld).invert());
     }
    });
    // Check the two sloping runs in the actual streamed stair instance.
    if(i===3||i===5){
     const route=L.transitions[i===3?2:5].route;
     for(let j=1;j<route.length;j++){
      const a=route[j-1],b=route[j];
      if(Math.abs(a.y-b.y)<1)continue;
      if(!flights.some(m=>[a,b].every(p=>{
       const q=vec(p).applyMatrix4(m);
       return Math.abs(q.x)<.1&&q.z>1.4&&q.z<11.2;
      })))fail.push('camera off stair '+i+' segment '+j);
     }
    }
    for(const p of [s.cam,...posts,...L.covers.filter(c=>c.scene===i)]){
     if(!decks.some(m=>{
      const q=vec(p).applyMatrix4(m);
      return Math.abs(q.x)<=1.35&&Math.abs(q.z)<=2.01;
     }))fail.push('unsupported bridge position '+i+' '+(p.id||p.kind||'camera'));
    }
   }
   if(s.upper)posts.push({...s.upper,id:'upper-'+i});
   const right=new T.Vector3(-dz,0,dx);
   for(const stop of [s,s.advance].filter(Boolean))for(const side of (s.seatSide?[s.seatSide]:[-1,1]))for(const aspect of [16/9,844/390,390/844]){
    camera.aspect=aspect;
    const pillar=stop===s&&(s.column||L.helix&&i>=6);
    const frame=rushViews(stop.cam,stop.look,side,pillar?1.25:1.35,pillar?.22:.32,50,aspect);
    const base=aspect>=16/9?50:Math.min(88,Math.atan(Math.tan(25*Math.PI/180)*16/9/aspect)*360/Math.PI);
    camera.fov=encounterFov(frame,base,L,i,stop!==s);camera.updateProjectionMatrix();
    camera.position.copy(frame.views[2]);camera.lookAt(vec(frame.f).add(camera.position));camera.updateMatrixWorld();
    if(s.drop){
     const d=s.drop;
     if([1.36,1.61].every(y=>visibleSample(test,camera,new T.Vector3(d.x,y,d.z)))&&
      !test(new T.Vector3(d.x,d.top,d.z),new T.Vector3(d.x,.2,d.z)))drops.add(i);
    }
    for(const p of posts){
     if(p.shared&&stop!==s)continue;
     const options=p.group==='vc-pillar'?[-1,1,-.82,.82]:[0];
     const heights=p.roof?[1.31,1.44,1.58,1.68]:[1.61,1.36];
     const ok=options.some(k=>(p.roof?[-.12,0,.12]:[0]).every(off=>heights.every(y=>{
      const q=vec(p).addScaledVector(right,k+off);q.y+=y;
      if(!visibleSample(test,camera,q))return false;
      const dir=q.clone().sub(camera.position),distance=dir.length();
      return test.shellDistance(camera.position,dir.normalize())>=distance-.025;
     })));
     report.push(ok);
     if(!ok)fail.push(p.id+(stop===s?'':' push')+' '+side+' '+aspect.toFixed(1)+' '+[1.61,1.36].map(y=>test(camera.position,vec(p).add(new T.Vector3(0,y,0)))||'frame').join('/'));
    }
   }
  }
  if(!scene.userData.streetShell?.children.length)throw Error('No SGWorld geometry');
  return {columns:columns.length,drops:[...drops],samples:report.length,fail:[...new Set(fail)]};
 });
 console.log(key,JSON.stringify(result));if(result.fail.length)process.exitCode=1;
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{for(const key of process.argv.length>2?process.argv.slice(2):['haji','purvis','chinatown','quay','esplanade','bay','helix'])await run(browser,key)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
