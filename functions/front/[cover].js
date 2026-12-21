import {key,normalize} from '../../lib/editions.js';
export async function onRequestGet({params,env}){
  const file=normalize(params.cover.replace(/\.jpg$/,'.pdf'));
  const item=file && await env.NEWSPAPERS.head(key(file));
  const id=item?.customMetadata?.cover;
  const cover=id && await env.NEWSPAPERS.get('covers/'+id);
  if(!cover) return new Response(null,{status:404});
  return new Response(cover.body,{headers:{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
}
