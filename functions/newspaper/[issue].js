import {normalize,key} from '../../lib/editions.js';
export async function onRequest({request,env,params}) {
  const headers=new Headers({'X-Robots-Tag':'noindex','X-Content-Type-Options':'nosniff'});
  if(!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers});
  let name;
  try { name=normalize(decodeURIComponent(params.issue)); } catch {}
  if(!name) return new Response(null,{status:404,headers});
  const bucket=env.NEWSPAPERS, path=key(name);
  const head=request.method==='HEAD';
  const range=request.headers.get('Range');
  const options={};
  if(!head && range && /^bytes=\d+-\d*$/.test(range)) {
    const [start,end]=range.slice(6).split('-').map(Number);
    const meta=await bucket.head(path);
    if(!meta) return new Response(null,{status:404});
    const last=range.endsWith('-') ? meta.size-1 : Math.min(end,meta.size-1);
    if(start>last) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+meta.size}});
    options.range={offset:start,length:last-start+1};
  }
  const file=head ? await bucket.head(path) : await bucket.get(path,options);
  if(!file) return new Response(null,{status:404,headers});
  headers.set('Content-Type','application/pdf');
  headers.set('Accept-Ranges','bytes');
  headers.set('Cache-Control','public, max-age=86400');
  headers.set('Content-Length',String(options.range?.length ?? file.size));
  headers.set('ETag',file.httpEtag);
  if(options.range) {
    const {offset,length}=options.range;
    headers.set('Content-Range',`bytes ${offset}-${offset+length-1}/${file.size}`);
  }
  return new Response(head?null:file.body,{status:options.range?206:200,headers});
}
