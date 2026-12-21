// Use decimal GB, counting every object (including incomplete uploads).
export const limit=9_000_000_000;
export const mutex='control/publishing.lock';
export async function usage(bucket) {
  let cursor, total=0;
  do {
    const page=await bucket.list({cursor,limit:1000});
    for(const item of page.objects) total+=item.size;
    cursor=page.truncated?page.cursor:undefined;
  } while(cursor);
  return total;
}
export function fits(used,bytes) {
  // The staged request and final PDF + cover coexist until cleanup.
  return Number.isSafeInteger(bytes) && bytes>0 && used+2*bytes<=limit;
}
export async function exclusive(bucket,action) {
  const acquired=await bucket.put(mutex,new Uint8Array(0),{onlyIf:{etagDoesNotMatch:'*'}});
  if(!acquired) return new Response('Another upload is in progress. Try again shortly.',{status:423});
  try { return await action(); }
  finally { await bucket.delete(mutex); }
}

// A crash after writing a cover but before committing the PDF can leave an orphan.
// Run under the publishing lock. Never delete a cover associated with a published PDF.
export async function sweepCovers(bucket,now=Date.now()){
  const published=new Set();
  let cursor;
  do{
    const page=await bucket.list({prefix:'published/',cursor});
    for(const item of page.objects) published.add(item.key);
    cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
  do{
    const page=await bucket.list({prefix:'covers/',include:['customMetadata'],cursor});
    for(const item of page.objects){
      const name=item.customMetadata?.file;
      if(!/^\d{4}\.\d{2}\.\d{2}\.pdf$/.test(name) || !/^covers\/[a-f0-9-]{36}$/.test(item.key)) continue;
      if(!(now-Number(item.uploaded)>86400000)) continue;
      if(!published.has('published/'+name) && !await bucket.head('published/'+name)) await bucket.delete(item.key);
    }
    cursor=page.truncated?page.cursor:undefined;
  }while(cursor);
}
