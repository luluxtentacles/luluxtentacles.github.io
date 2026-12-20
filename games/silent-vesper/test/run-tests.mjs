import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const root=new URL('../',import.meta.url);
let failures=0;
for(const folder of ['tests','test'])for(const file of readdirSync(new URL(folder+'/',root)).filter(f=>f.endsWith('.test.mjs')).sort()){
 const path=folder+'/'+file;
 console.log('\n--- '+path+' ---');
 const result=spawnSync(process.execPath,['--no-warnings',path],{cwd:root,stdio:'inherit'});
 if(result.status!==0)failures++;
}
console.log(failures?failures+' suites failed':'All regression suites passed.');
process.exitCode=failures?1:0;
