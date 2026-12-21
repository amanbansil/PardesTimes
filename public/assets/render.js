import {openPDF,paint} from './pdf.js';
const loading=document.querySelector('#loading');
const main=document.querySelector('#rd-main');
const container=document.querySelector('#rd-pages');
const url=document.querySelector('.rd-download').href;
async function read() {
  const pdf=await openPDF({url,rangeChunkSize:512*1024});
  const first=await pdf.getPage(1);
  const base=first.getViewport({scale:1});
  const near=new Set();
  let running=false;
  async function renderVisible(){
    if(running) return;
    running=true;
    try {
      for(const sheet of near){
        const width=Math.min(2200,Math.max(980,Math.ceil(sheet.clientWidth*Math.min(2,devicePixelRatio))));
        if(Number(sheet.dataset.width)>=width) continue;
        const n=Number(sheet.parentNode.dataset.page);
        try {
          const page=await pdf.getPage(n);
          const canvas=await paint(page,width);
          page.cleanup();
          if(!near.has(sheet)) continue;
          canvas.setAttribute('aria-label','Page '+n);
          canvas.setAttribute('role','img');
          sheet.style.aspectRatio=canvas.width+'/'+canvas.height;
          sheet.querySelector('canvas')?.remove();
          sheet.append(canvas);
          sheet.dataset.width=width;
        }catch{
          sheet.classList.add('is-missing');
        }
      }
    } finally {running=false;}
  }
  const seen=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting) near.add(target);
      else {
        near.delete(target);
        target.querySelector('canvas')?.remove();
        delete target.dataset.width;
      }
    }
    renderVisible();
  },{rootMargin:'850px 0px'});
  for(let i=1;i<=pdf.numPages;i++){
    const figure=document.createElement('figure');
    figure.className='rd-page';
    figure.id='page-'+i;
    figure.dataset.page=i;
    figure.innerHTML=`<div class="rd-sheet"><span class="rd-wait">Loading page ${i}…</span><a class="rd-fallback" href="${url}">Open the PDF instead</a></div><figcaption>Page ${i} of ${pdf.numPages} <span lang="pa">· ਸਫ਼ਾ ${i}</span></figcaption>`;
    const sheet=figure.firstElementChild;
    sheet.style.aspectRatio=base.width+'/'+base.height;
    container.append(figure);
    seen.observe(sheet);
  }
  loading.remove();
  document.querySelector('#total').textContent=pdf.numPages;
  document.querySelector('#rd-counter').hidden=false;
  const controls=document.createElement('script');
  controls.src='/assets/reader.js';
  document.body.append(controls);
  new ResizeObserver(renderVisible).observe(container);
  if(/^#page-\d+$/.test(location.hash)) document.querySelector(location.hash)?.scrollIntoView();
}
read().catch(()=>{loading.firstChild.textContent='Unable to display the pages here. ';});
