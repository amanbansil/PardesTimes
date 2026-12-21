import home from './home.html';
import reader from './reader.html';
import ed from './ed.html';
import previous from './previous.html';
import {historical,normalize,editions} from './editions.js';

const paMonths='ਜਨਵਰੀ ਫ਼ਰਵਰੀ ਮਾਰਚ ਅਪ੍ਰੈਲ ਮਈ ਜੂਨ ਜੁਲਾਈ ਅਗਸਤ ਸਤੰਬਰ ਅਕਤੂਬਰ ਨਵੰਬਰ ਦਸੰਬਰ'.split(' ');
const days='Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
const paDays='ਐਤਵਾਰ ਸੋਮਵਾਰ ਮੰਗਲਵਾਰ ਬੁੱਧਵਾਰ ਵੀਰਵਾਰ ਸ਼ੁੱਕਰਵਾਰ ਸ਼ਨੀਵਾਰ'.split(' ');
const months='January February March April May June July August September October November December'.split(' ');
const fill=(template,data)=>template.replace(/{{(\w+)}}/g,(_,k)=>data[k]??'');
function describe({iso,name,bytes}) {
  const [year,month,date]=iso.split('-').map(Number);
  const day=new Date(iso).getUTCDay();
  return {year,month,file:name,weekday:days[day],weekdayPa:paDays[day],
    date:months[month-1]+' '+date+', '+year,short:months[month-1].slice(0,3)+' '+date,
    pa:date+' '+paMonths[month-1]+' '+year,size:(bytes/1048576).toFixed(1)+' MB',
    cover:(historical.has(name)?'covers/':'front/')+name.slice(0,-4)+'.jpg'};
}
const historyData = new Map([...historical.values()].map(e=>[e.name,describe(e)]));
function calendar(list) {
  const groups=new Map();
  for(const item of list) {
    if(!groups.has(item.year)) groups.set(item.year,[]);
    groups.get(item.year).push(item);
  }
  const years=[...groups.keys()];
  let nav='',panels='',decade;
  for(const [i,y] of years.entries()){
    const items=groups.get(y);
    const active=i===0?' is-active':'';
    const newDecade=Math.floor(y/10)*10;
    if(decade!==newDecade){
      decade=newDecade;
      nav+=(i?'</div></div>':'')+`<div class="decade"><span class="decade-label">${decade}s</span><div class="decade-years">`;
    }
    nav+=`<a class="yr${active}" href="#year-${y}" data-year="${y}" ${i?'':'aria-current="true"'}><span class="yr-num">${y}</span><span class="yr-count">${items.length} editions</span></a>`;
    const step=(year,older)=>year?`<a class="btn btn-step" href="#year-${year}" data-year="${year}"><span class="btn-text"><span>${older?'‹ ':''}${year}${older?'':' ›'}</span><small lang="pa">${older?'ਪਿਛਲਾ ਸਾਲ':'ਅਗਲਾ ਸਾਲ'}</small></span></a>`:'';
    panels+=`<section class="year-panel${active}" id="year-${y}" data-year="${y}" aria-label="${y} editions"><div class="year-head"><h3 class="year-title">${y}</h3><p class="year-meta">${items.length} editions</p><div class="year-step">${step(years[i+1],true)}${step(years[i-1],false)}</div></div><div class="months">`;
    for(let m=i===years.length-1?items.at(-1).month:1; m<=(i?12:items[0].month);m++){
      const subset=items.filter(e=>e.month===m).reverse();
      const cards=subset.map(e=>fill(ed,{...e,badge:e===list[0]?'<span class="ed-new">New</span>':''})).join('');
      panels+=`<article class="month ${['is-empty','has-1','','has-3'][Math.min(3,subset.length)]}"><header class="month-head"><h4 class="month-name">${months[m-1]}</h4><span class="month-pa" lang="pa">${paMonths[m-1]}</span></header>${cards?'<div class="month-eds">'+cards+'</div>':'<p class="month-none">No edition this month<span lang="pa">ਇਸ ਮਹੀਨੇ ਕੋਈ ਅੰਕ ਨਹੀਂ</span></p>'}</article>`;
    }
    panels+='</div></section>';
  }
  return nav+'</div></div></div>'+panels;
}
function renderPage(body,hostname){
  return new Response(body,{headers:{'Content-Type':'text/html; charset=utf-8','X-Robots-Tag':['pardestimes.com','www.pardestimes.com'].includes(hostname)?'index, follow':'noindex','Cache-Control':'no-store','Referrer-Policy':'strict-origin-when-cross-origin'}});
}
export async function page({request,env},reading=false){
  const url=new URL(request.url);
  const html=body=>renderPage(body,url.hostname);
  const list=(await editions(env.NEWSPAPERS)).map(e=>historyData.get(e.name)||describe(e));
  if(reading){
    const file=normalize(url.searchParams.get('f'));
    const i=list.findIndex(e=>e.file===file);
    if(i<0) return new Response('Edition not found',{status:404});
    const link=(e,next)=>e?`<a class="rd-btn rd-edition ${next?'rd-edition-next':''}" href="read.php?f=${e.file}"><span class="rd-label"><span>${next?'Next':'Previous'} edition · ${e.date}</span><small lang="pa">${next?'ਅਗਲਾ ਅੰਕ':'ਪਿਛਲਾ ਅੰਕ'}</small></span></a>`:'';
    return html(fill(reader,{...list[i],neighbors:link(list[i+1],false)+link(list[i-1],true)}));
  }
  const top=list[0], now=new Date();
  return html(fill(home,{...top,origin:url.origin,year:now.getUTCFullYear(),count:list.length,
    today:now.toLocaleDateString('en-US',{timeZone:'America/Los_Angeles',dateStyle:'full'}),
    share:'https://wa.me/?text='+encodeURIComponent('ਪਰਦੇਸ ਟਾਇਮਜ਼ · Pardes Times — '+top.date+'\n'+url.origin+'/newspaper/'+top.file),
    previous:list.slice(1,5).map(e=>fill(previous,e)).join(''),archive:calendar(list)}));
}
