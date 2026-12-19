import { register } from 'node:module';
import assert from 'node:assert/strict';
register('./three-loader.mjs', import.meta.url);
const {touchAimPoint,touchPress,touchRelease}=await import('../src/touch-controls.js?v=sv75');
const {describeAppearance,CIVILIAN_LOOKS}=await import('../src/appearance.js?v=sv75');
const {CAST,ENEMY_CASTS,targetLabel}=await import('../src/config.js?v=sv75');
const {soldierOrder}=await import('../src/contracts.js?v=sv75');
const {generateVcopLayout}=await import('../src/vcop-gen.js?v=sv75');
const {planVcopPath,vcopFloorAt}=await import('../src/vcop-nav.js?v=sv75');
const state={primaryId:null}, rect={left:20,top:30,width:300,height:200};
assert.equal(touchPress(state,1),'aim');
assert.deepEqual(touchAimPoint(100,114,rect,16),{x:80,y:68});
assert.equal(touchPress(state,2),'fire');
assert.equal(state.primaryId,1);
assert.equal(touchRelease(state,2),false);
assert.equal(touchRelease(state,1),true);
assert.equal(touchPress(state,3),'aim');
assert.equal(touchPress(state,3),'ignore');
assert.equal(touchRelease(state,3),true);
assert.equal(ENEMY_CASTS.filter(c=>/female/i.test(c.model)).length,7);
assert.equal(ENEMY_CASTS.filter(c=>!/female/i.test(c.model)).length,7);
for(let seed=0;seed<12;seed++){
 const order=soldierOrder(seed);
 assert.equal(new Set(order.map(c=>c.id)).size,14);
 assert.equal(order.slice(0,4).filter(c=>/female/i.test(c.model)).length,2);
}
for(const cast of CAST) {
 assert.ok(CIVILIAN_LOOKS[cast.id]);
 assert.ok(targetLabel(cast).includes(describeAppearance(cast).gender));
}
assert.equal(describeAppearance(CAST.find(c=>c.id==='g')).hairHex,null);
assert.ok(targetLabel(CAST.find(c=>c.id==='a')).includes('street jacket'));
assert.ok(targetLabel(CAST.find(c=>c.id==='b')).includes('long hair'));
for(const style of ['rooms','street']){
 const layout=generateVcopLayout({seed:19,style,locId:'metro'});
 assert.deepEqual(layout.floors,[4.4,2.2,0]);
 assert.deepEqual(layout.areas.slice(1).map(a=>a.theme),['parking','subway']);
 assert.ok(layout.rooms[1].enclosed && layout.rooms[2].enclosed);
 const from=layout.scenes[0].cam, to=layout.scenes[2].cam;
 const path=planVcopPath(layout,{x:from.x,y:layout.floors[0],z:from.z},{x:to.x,y:layout.floors[2],z:to.z},[]);
 assert.ok(path && path.length > 2,style+' underground route');
 for(const p of path)assert.ok(vcopFloorAt(layout,p.x,p.z,0),style+' on-floor route');
}
console.log('ALL POLISH TESTS PASSED');
