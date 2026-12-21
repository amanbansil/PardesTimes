export async function onRequestGet({request,waitUntil}) {
  const cache=caches.default;
  const key=new URL('/api/tv',request.url).href;
  const existing=await cache.match(key);
  if(existing) return existing;
  try {
    const feed=await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=UC2GDsPpaquDMPEhqBwvIvHQ',{signal:AbortSignal.timeout(4500)});
    if(!feed.ok) throw Error();
    const videos=[];
    for(const entry of (await feed.text()).split('<entry>').slice(1,7)){
      const id=entry.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/)?.[1];
      const title=entry.match(/<title>([^<]+)<\/title>/)?.[1];
      const date=entry.match(/<published>(\d{4}-\d{2}-\d{2})/)?.[1];
      if(id && title && date) videos.push({id,title,date});
    }
    if(videos.length!==6) throw Error();
    const response=Response.json(videos,{headers:{'Cache-Control':'public,max-age=10800'}});
    waitUntil(cache.put(key,response.clone()));
    return response;
  } catch {
    const fallback=Response.json([],{headers:{'Cache-Control':'public,max-age=600'}});
    waitUntil(cache.put(key,fallback.clone()));
    return fallback;
  }
}
