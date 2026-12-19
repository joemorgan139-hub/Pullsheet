"""Split the single-file Pullsheet page into source files. build.py puts it back together byte for byte."""
import re,os,sys,json
src=sys.argv[1];out=sys.argv[2]
s=open(src,encoding='utf-8',newline='').read()
os.makedirs(out+'/scripts',exist_ok=True);os.makedirs(out+'/styles',exist_ok=True)
tpl=[];i=0;n=0;names=set();man=[]
pat=re.compile(r'<(script|style)(\s[^>]*)?>',re.I)
def nm(body,kind):
    m=re.search(r'/\*\s*=+\s*([^=*]{3,60}?)\s*[=*]',body[:400]) or re.search(r'/\*\s*([^*\n]{3,50})',body[:300])
    t=(m.group(1) if m else ('three' if 'THREE' in body[:3000] else 'block')).lower()
    if 'pdf-lib' in body[:400].lower() or 'psPdfLibLoad' in body[:300]:t='vendor pdf-lib'
    if body.lstrip().startswith('/**') and 'three.js' in body[:2000].lower():t='vendor three'
    t=re.sub(r'[^a-z0-9]+','-',t).strip('-')[:40] or 'block'
    return t
while True:
    m=pat.search(s,i)
    if not m:break
    tag=m.group(1).lower();attrs=m.group(2) or ''
    if tag=='script' and re.search(r'\bsrc=',attrs):
        i=m.end();continue
    end=s.find('</'+tag+'>',m.end())
    assert end>0
    body=s[m.end():end]
    if len(body)<200:
        i=end;continue
    n+=1;base='%03d-%s'%(n,nm(body,tag));ext='.js' if tag=='script' else '.css'
    path=('scripts/' if tag=='script' else 'styles/')+base+ext
    open(out+'/'+path,'w',encoding='utf-8',newline='').write(body)
    tpl.append(s[len(''.join(tpl)) if False else 0:0])
    man.append({'path':path,'start':m.end(),'end':end})
    i=end
# template = page with each body replaced by a marker
parts=[];last=0
for e in man:
    parts.append(s[last:e['start']]);parts.append('<!--@inline '+e['path']+'-->');last=e['end']
parts.append(s[last:])
open(out+'/index.template.html','w',encoding='utf-8',newline='').write(''.join(parts))
json.dump([e['path'] for e in man],open(out+'/manifest.json','w'),indent=1)
print(n,'blocks')
