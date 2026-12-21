const fs=require('node:fs');
const assert=require('node:assert/strict');
const origin=process.argv[2]||'https://preview.pardestimes.pages.dev';
const archive=require('../lib/archive.json');
(async()=>{
 const html=await (await fetch(origin)).text();
 assert.equal((html.match(/class="ed-cover"/g)||[]).length,414);
 assert.ok(!html.includes('{{'));
 console.log('Homepage has all 414 editions');
 for(const path of ['/admin/','/admin/publish']) assert.equal((await fetch(origin+path)).status,401);
 console.log('Anonymous publishing blocked');
 for(const item of [archive[0],archive.at(-1), ...archive.filter(e=>e.original.includes(' ')||e.original.includes('..')),archive.find(e=>e.bytes>46000000)]){
  const name=encodeURIComponent(item.original);
  const pdf=await fetch(origin+'/newspaper/'+name,{headers:{Range:'bytes=0-4'}});
  assert.equal(pdf.status,206,item.name+' '+pdf.status);
  assert.equal(await pdf.text(),'%PDF-');
  assert.equal(pdf.headers.get('content-range'),'bytes 0-4/'+item.bytes);
  const page=await fetch(origin+'/read.php?f='+name);
  assert.ok((await page.text()).includes('newspaper/'+item.name));
  const cover=await fetch(origin+'/cover.php?f='+name);
  assert.match(cover.headers.get('content-type'),/image\/jpeg/);
  console.log(item.original,'OK');
 }
 const res=await fetch(origin+'/api/tv');
 console.log('Live videos from feed:',(await res.json()).length);
})().catch(e=>{console.error(e);process.exitCode=1});
