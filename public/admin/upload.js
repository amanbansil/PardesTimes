import {openPDF,paint} from '/assets/pdf.js';
const $ = id=>document.getElementById(id);
const picker=$('file'),drop=$('drop'),date=$('date'),publish=$('publish');
let file,cover,revision=0,editing=0,busy=false,endpoint;
function say(message,error=false){
  $('status').className=error?'error':'';
  $('status').textContent=message;
}
async function check(){
  publish.disabled=true;
  const version=++editing;
  $('usage').textContent='';
  const result=editionDate(file.name,date.value);
  if(result.error) return say(result.error,true);
  date.value=result.iso;
  if(!cover) return;
  const label=new Date(result.iso).toLocaleDateString('en-US',{dateStyle:'full',timeZone:'UTC'});
  say('Checking '+label+'…');
  try {
    const path='/admin/publish?file='+result.name;
    const res=await fetch(path+'&bytes='+(file.size+cover.size),{cache:'no-store'});
    if(!res.ok) throw new Error(await res.text());
    const data=await res.json();
    if(version!==editing) return;
    endpoint=path;
    $('usage').textContent=(data.used/1e9).toFixed(2)+' GB used of the 9 GB safety limit.';
    say(label+'\nCheck that this date matches the front page.');
    publish.disabled=false;
  }catch(e){if(version===editing) say(e.message,true);}
}
async function select(files){
  if(busy) return;
  const current=++revision;
  editing++;
  cover=null; date.value=''; publish.disabled=true;
  $('usage').textContent='';
  $('proof').replaceChildren();
  $('open').hidden=true;
  $('correction').hidden=true;
  file=files.length===1?files[0]:null;
  $('name').textContent=file?.name||'or drop it here';
  if(!file||!/[.]pdf$/i.test(file.name)) return say('Choose one PDF at a time.',true);
  if(file.size>60*1024*1024) return say('Choose a PDF up to 60 MB.',true);
  say('Checking your PDF…');
  let doc;
  try {
    doc=await openPDF({data:await file.arrayBuffer(),stopAtErrors:true});
    const canvas=await paint(await doc.getPage(1),960);
    const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));
    if(!jpeg||jpeg.size>1500000) throw new Error();
    if(current!==revision) return;
    cover=jpeg;
    $('proof').append(canvas);
    $('correction').hidden=false;
    await check();
  }catch{if(current===revision) say('Cannot read this PDF. Choose a complete, unlocked newspaper PDF.',true);}
  finally {await doc?.destroy();}
}
drop.onclick=e=>{if(!busy&&e.target!==picker) {picker.value='';picker.click();}};
picker.onchange=()=>select(picker.files);
date.onchange=()=>{if(date.value) check();else {editing++;publish.disabled=true;say('Choose an issue date.',true);}};
drop.ondragover=e=>{e.preventDefault();drop.classList.add('over');};
drop.ondragleave=()=>drop.classList.remove('over');
drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');select(e.dataTransfer.files);};
publish.onclick=async()=>{
  if(busy||publish.disabled) return;
  busy=true; date.disabled=publish.disabled=$('choose').disabled=true;
  say('Publishing… Keep this page open.');
  try {
    const res=await fetch(endpoint,{method:'POST',headers:{'X-Cover-Bytes':String(cover.size)},body:new Blob([cover,file])});
    if(res.status!==201) throw new Error(await res.text());
    say('Published. The edition is now in the archive.');
    $('open').hidden=false;
    $('correction').hidden=true;
  }catch(e){say(e.message+' Select the file again to check whether it was published.',true);}
  finally{busy=false;date.disabled=$('choose').disabled=false;}
};
