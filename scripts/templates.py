from pathlib import Path
import json,re
home=Path('backup-hostinger/home.html').read_text()
reader=Path('backup-hostinger/reader.html').read_text()
def between(s,a,b):
 return s[s.index(a):s.index(b,s.index(a))]
def cut(s,a,b,token):
 return s.replace(between(s,a,b),'{{'+token+'}}')
previous=between(home,'<a class="prev-card"','</a>')+'</a>'
ed=between(home,'<div class="ed">','</div>')+'</div>'
home=cut(home,'<a class="prev-card"','<a class="prev-card prev-all"','previous')
home=cut(home,'<div class="decade">','</main>','archive').replace('{{archive}}','{{archive}}</div></section>\n')
home=re.sub(r'cover.php\?f=[^"]+', '{{cover}}',home)
home=home.replace('Sunday, December 20, 2026','{{today}}').replace('Friday <span lang="pa">· ਸ਼ੁੱਕਰਵਾਰ','{{weekday}} <span lang="pa">· {{weekdayPa}}').replace('4.9 MB','{{size}}').replace('https://pardestimes.com/{{cover}}','{{origin}}/{{cover}}')
home=re.sub('414 (editions|newspapers)',r'{{count}} \1',home)
home=re.sub('https://wa.me/[^"]+', '{{share}}',home)
home=home.replace('© 2026','© {{year}}')
previous=previous.replace('2026.11.06.pdf','{{file}}').replace('November 6, 2026','{{date}}').replace('Nov 6','{{short}}')
ed=ed.replace('2026.1.19.pdf','{{file}}').replace('January 19, 2026','{{date}}').replace('Jan 19','{{short}}').replace('Monday','{{weekday}}').replace('11.2 MB','{{size}}').replace('</i></span>','</i></span>{{badge}}')
reader=re.sub('<link rel="preload".*','',reader)
reader=reader.split('<main class="rd-main"')[0]+'''<main class="rd-main" id="rd-main">
<p id="loading" class="rd-message">Loading newspaper… <a href="/newspaper/{{file}}">Open the PDF</a></p>
<div class="rd-pages" id="rd-pages"></div>
<nav class="rd-editions" aria-label="Other editions">{{neighbors}}</nav>
</main><div class="rd-counter" id="rd-counter" hidden>Page <b id="rd-current">1</b> of <span id="total"></span></div>
<script type="module" src="/assets/render.js"></script></body></html>'''
def tokens(s):
 return re.sub(r'cover.php\?f=[^"]+', '{{cover}}',s).replace('2026.12.18.pdf','{{file}}').replace('December 18, 2026','{{date}}').replace('18 ਦਸੰਬਰ 2026','{{pa}}')
for name,s in dict(home=home,reader=reader,previous=previous,ed=ed).items():
 Path('lib/'+name+'.html').write_text(tokens(s))
