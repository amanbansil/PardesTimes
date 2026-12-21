import archive from './archive.json';

export const historical = new Map(archive.flatMap(e=>[[e.original,e],[e.name,e]]));
export function normalize(file) {
  if(historical.has(file)) return historical.get(file).name;
  if(!/^\d{4}\.\d{2}\.\d{2}\.pdf$/.test(file)) return null;
  const iso = file.slice(0,10).replaceAll('.','-');
  const day = new Date(iso+'T00:00:00Z');
  return Number.isFinite(+day) && day.toISOString().startsWith(iso) ? file : null;
}
export function key(file) {
  return (historical.has(file)?'newspaper/':'published/') + file;
}
export async function editions(bucket) {
  const all = [...archive];
  let cursor;
  do {
    const batch = await bucket.list({prefix:'published/',cursor});
    for(const obj of batch.objects) {
      const name=normalize(obj.key.slice(10));
      if(name && !historical.has(name)) all.push({name,iso:name.slice(0,10).replaceAll('.','-'),bytes:obj.size});
    }
    cursor=batch.truncated ? batch.cursor : undefined;
  } while(cursor);
  return all.sort((a,b)=>a.iso>b.iso?-1:a.iso<b.iso?1:0);
}
