import {normalize,historical,key} from '../../lib/editions.js';
import {fits,limit,usage,exclusive,sweepCovers} from '../../lib/quota.mjs';
const fail=(status,message)=>new Response(message,{status});
const duplicate=()=>fail(409,'An edition already exists for this date. Nothing was replaced.');
const full=()=>fail(507,'This edition would exceed the 9 GB safety limit. Nothing was published. Please contact the site administrator.');
export async function onRequest({request,env}){
  const bucket=env.NEWSPAPERS;
  const url=new URL(request.url);
  const file=normalize(url.searchParams.get('file'));
  if(!file || file!==url.searchParams.get('file') || +file.slice(0,4)<2008 || +file.slice(0,4)>new Date().getUTCFullYear()+1)
    return fail(400,'Check the date. Choose an edition from 2008 through next year.');
  if(historical.has(file)||await bucket.head(key(file))) return duplicate();
  if(request.method==='GET'){
    const used=await usage(bucket);
    if(!fits(used,Number(url.searchParams.get('bytes')))) return full();
    return Response.json({used,limit});
  }
  if(request.method!=='POST') return fail(405,'Unsupported request.');
  const size=Number(request.headers.get('Content-Length'));
  const cover=Number(request.headers.get('X-Cover-Bytes'));
  if(!Number.isSafeInteger(cover)||cover<4||cover>1500000||!Number.isSafeInteger(size)||size<cover+5||size-cover>60*1024*1024)
    return fail(413,'Choose a PDF up to 60 MB.');
  return exclusive(bucket,async()=>{
    if(await bucket.head(key(file))) return duplicate();
    await sweepCovers(bucket);
    if(!fits(await usage(bucket),size)) return full();
    const id=crypto.randomUUID();
    const temp='pending/'+id;
    const coverKey='covers/'+id;
    try {
      const staged=await bucket.put(temp,request.body);
      if(staged.size!==size) return fail(400,'Incomplete upload.');
      const start=await bucket.get(temp,{range:{offset:0,length:cover+5}});
      const bytes=new Uint8Array(await start.arrayBuffer());
      const end=await bucket.get(temp,{range:{suffix:Math.min(4096,size-cover)}});
      if(bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||new TextDecoder().decode(bytes.subarray(cover))!=='%PDF-'||!(await end.text()).includes('%%EOF'))
        return fail(400,'This PDF or its cover is incomplete.');
      await bucket.put(coverKey,bytes.subarray(0,cover),{customMetadata:{file},httpMetadata:{contentType:'image/jpeg'}});
      const pdf=await bucket.get(temp,{range:{offset:cover,length:size-cover}});
      const saved=await bucket.put(key(file),pdf.body,{onlyIf:{etagDoesNotMatch:'*'},customMetadata:{cover:id},httpMetadata:{contentType:'application/pdf'}});
      if(!saved){await bucket.delete(coverKey);return duplicate();}
      return new Response('Published',{status:201});
    } finally {await bucket.delete(temp);}
  });
}
