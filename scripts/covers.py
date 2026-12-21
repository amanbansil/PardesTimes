from pathlib import Path
import json,subprocess,time
root=Path("backup-hostinger")
pending=json.loads((root/"archive.json").read_text())
Path("public/covers").mkdir(exist_ok=True)
while pending:
 for issue in pending.copy():
  name=issue["name"]
  dest=Path('public/covers')/name[:-4]
  if not (root/(name+'.verified')).exists():continue
  if not Path(str(dest)+'.jpg').exists():
   subprocess.run(['pdftoppm','-f','1','-l','1','-singlefile','-scale-to','1200' if issue['iso']=='2026-12-18' else '450','-jpeg','-jpegopt','quality=84',str(root/'newspaper'/name),str(dest)],check=True)
  pending.remove(issue)
 if pending:time.sleep(5)
