const {chromium}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const local='http://127.0.0.1:8799',origin=process.argv[2]||local;
assert.ok([local,'https://preview.pardestimes.pages.dev','https://pardestimes.pages.dev','https://pardestimes.com'].includes(origin));
const password=fs.readFileSync('backup-hostinger/Publisher login.txt','utf8').split('Password: ')[1].trim();
const issue='backup-hostinger/newspaper/2026.12.18.pdf';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
 const page=await browser.newPage({httpCredentials:{username:'publisher',password,origin},viewport:{width:390,height:850}});
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>console.log(e.message.slice(0,160)));
 page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin)) console.log(r.status(),r.url().slice(0,110));});
 await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
 await page.goto(origin+'/admin/');
 const status=page.locator('#status');
 await page.setInputFiles('#file',issue);
 await status.filter({hasText:'already exists'}).waitFor();
 console.log('duplicate refused');
 if(origin===local&&!process.env.SKIP_UPLOAD){
   await page.setInputFiles('#file',{name:'2026.02.30.pdf',mimeType:'application/pdf',buffer:fs.readFileSync(issue)});
   await status.filter({hasText:'does not exist'}).waitFor();
   await page.fill('#date','2026-12-30');
   await page.click('#publish',{timeout:6000});
   await page.waitForFunction(()=>!document.querySelector('#choose').disabled);
   console.log(await status.innerText());
   assert.match(await status.innerText(),/Published/);
 }
 await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
 console.log('editions',await page.locator('.ed').count(),await page.locator('#hero-title').innerText());
 await page.waitForFunction(()=>document.querySelector('.hero-cover img').naturalWidth>0);
 await page.screenshot({path:'backup-hostinger/mobile.png'});
 await page.click('.yr[data-year="2019"]');
 assert.equal(await page.locator('.year-panel.is-active').getAttribute('id'),'year-2019');
 await page.locator('.hero-cover').click();
 await page.waitForSelector('.rd-sheet canvas');
 await page.setViewportSize({width:1200,height:900});
 await page.click('[data-zoom="1"]');
 console.log('pages',await page.locator('.rd-page').count(),'zoom',await page.locator('#rd-zoom-level').innerText());
 await page.screenshot({path:'backup-hostinger/reader.png'});
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
