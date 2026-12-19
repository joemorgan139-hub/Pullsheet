"""Build the single Pullsheet page from src/. Usage: python3 build.py src out.html"""
import re,sys
src=sys.argv[1];out=sys.argv[2]
t=open(src+'/index.template.html',encoding='utf-8',newline='').read()
def put(m):return open(src+'/'+m.group(1),encoding='utf-8',newline='').read()
h=re.sub(r'<!--@inline ([^>]+?)-->',put,t)
# Scripts after the storage loader wait for saved data to load from IndexedDB (000-storage-idb.js runs them)
if '<!--@defer-after-->' in h:
    a,b=h.split('<!--@defer-after-->',1)
    h=a+b.replace('<script>','<script type="text/x-ps-defer">')
open(out,'w',encoding='utf-8',newline='').write(h);print('built',out,len(h.encode()))
