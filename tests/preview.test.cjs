const test = require('node:test');
const assert = require('node:assert/strict');
const {buildSync}=require('esbuild');
function route(path){
 const code=buildSync({entryPoints:[path],bundle:true,format:'esm',write:false}).outputFiles[0].text;
 return import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
}
test('PDF route rejects writes and preserves all historical links',async()=>{
  const {onRequest}=await route('functions/newspaper/[issue].js');
  for(const {original,name} of require('../lib/archive.json')){
    const run=method=>onRequest({request:new Request('https://example.org/',{method}),params:{issue:encodeURIComponent(original)},env:{NEWSPAPERS:{
      get:async path=>{assert.equal(path,'newspaper/'+name);return {size:4,body:'%PDF',httpEtag:'"test"'}}
    }}});
    assert.equal((await run('POST')).status,405);
    assert.equal(await (await run('GET')).text(),'%PDF');
  }
});
test('9 GB includes temporary copy, cover, and all pages of object listings',async()=>{
 const {fits,limit,usage}=await import('../lib/quota.mjs');
 const used=await usage({list:async({cursor})=>cursor?{objects:[{size:100}]}:{objects:[{size:limit-300}],truncated:true,cursor:'next'}});
 assert.equal(fits(used,100),true);
 assert.equal(fits(used,101),false);
 assert.equal(fits(used,0),false);
});
test('busy publisher cannot start another upload and exceptions release the lock',async()=>{
 const {exclusive}=await import('../lib/quota.mjs');
 let locked=false;
 const bucket={put:async(k,v,opt)=>{assert.equal(opt.onlyIf.etagDoesNotMatch,'*');if(locked)return null;return locked=true;},delete:async()=>{locked=false}};
 await assert.rejects(exclusive(bucket,async()=>{
   const concurrent=await exclusive(bucket,()=>assert.fail());
   assert.equal(concurrent.status,423);
   throw Error('interrupted');
 }),/interrupted/);
 assert.equal(locked,false);
});
test('over-limit POST is rejected before the PDF or cover is written',async()=>{
 const {onRequest}=await route('functions/admin/publish.js');
 const writes=[];
 const bucket={head:async()=>null,put:async k=>writes.push(k),delete:async()=>{},list:async()=>({objects:[{size:8999999999}]})};
 const request=new Request('https://example.org/admin/publish?file=2026.12.31.pdf',{method:'POST',headers:{'Content-Length':'1000','X-Cover-Bytes':'50'}});
 assert.equal((await onRequest({request,env:{NEWSPAPERS:bucket}})).status,507);
 assert.deepEqual(writes,['control/publishing.lock']);
});
test('sweep removes only old orphaned publisher covers',async()=>{
 const {sweepCovers}=await import('../lib/quota.mjs');
 const deleted=[];
 const objects=[1,2,3,4].map(i=>({key:'covers/'+String(i).repeat(36),uploaded:new Date(i===2?100000000:0),customMetadata:{file:'2026.01.0'+i+'.pdf'}}));
 objects[3].key='newspaper/2026.01.04.pdf';
 await sweepCovers({list:async()=>({objects}),head:async key=>key.endsWith('01.pdf')?{}:null,delete:async k=>deleted.push(k)},100000001);
 assert.deepEqual(deleted,[objects[2].key]);
});
test('publisher rejects anonymous and cross-origin submissions',async()=>{
 const {onRequest}=await route('functions/admin/_middleware.js');
 const env={PUBLISHER_HASH:require('node:crypto').createHash('sha256').update('test:fixture').digest('hex')};
 const attempt=headers=>onRequest({request:new Request('https://example.org/admin/publish',{method:'POST',headers}),env,next:()=>new Response('ok')});
 assert.equal((await attempt({})).status,401);
 const Authorization='Basic '+btoa('test:fixture');
 assert.equal((await attempt({Authorization,Origin:'https://elsewhere.test'})).status,403);
 assert.equal((await attempt({Authorization,Origin:'https://example.org'})).status,200);
});
