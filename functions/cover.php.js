import {historical,normalize} from '../lib/editions.js';
export function onRequestGet({request}) {
  const url=new URL(request.url);
  const name=normalize(url.searchParams.get('f'));
  if(!name) return new Response(null,{status:404});
  const path=(historical.has(name)?'/covers/':'/front/')+name.slice(0,-4)+'.jpg';
  return Response.redirect(url.origin+path,302);
}
