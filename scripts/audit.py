"""Only read the local backup and check the transfer receipts and covers."""
from pathlib import Path
import hashlib,json,subprocess
base=Path('backup-hostinger')
entries=json.loads(Path('lib/archive.json').read_text())
assert len({e['iso'] for e in entries})==len(entries)==414
total=pages=0
for entry in entries:
 name=entry['name']
 pdf=base/'newspaper'/name
 assert pdf.stat().st_size==entry['bytes'],name
 assert hashlib.sha256(pdf.read_bytes()).hexdigest()==(base/(name+'.verified')).read_text(),name
 cover=Path('public/covers')/(name[:-4]+'.jpg')
 assert cover.read_bytes().startswith(b'\xff\xd8\xff'),name
 info=subprocess.run(['pdfinfo',str(pdf)],capture_output=True,check=True).stdout.decode(errors='replace')
 count=int(next(x for x in info.splitlines() if x.startswith('Pages:')).split()[1])
 assert count>0,name
 total+=entry['bytes']
 pages+=count
print(f'Checked {len(entries)} PDF receipts and covers, {pages} pages, {total} bytes')
