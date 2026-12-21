async function valid(header,expected){
  if(!expected || !header?.startsWith('Basic ')) return false;
  let raw;
  try {raw=atob(header.slice(6));} catch{return false;}
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
  const hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  return hash===expected;
}
export async function onRequest({request,env,next}){
  const headers={'Cache-Control':'private, no-store','X-Frame-Options':'DENY','X-Robots-Tag':'noindex'};
  if(!await valid(request.headers.get('Authorization'),env.PUBLISHER_HASH)){
    return new Response('Publisher sign-in required.',{status:401,headers:{...headers,'WWW-Authenticate':'Basic realm="Pardes Times publisher"'}});
  }
  if(!['GET','HEAD'].includes(request.method) && request.headers.get('Origin')!==new URL(request.url).origin)
    return new Response('Invalid origin.',{status:403,headers});
  const response=await next();
  const out=new Response(response.body,response);
  for(const [name,value] of Object.entries(headers)) out.headers.set(name,value);
  out.headers.delete('Access-Control-Allow-Origin');
  return out;
}
