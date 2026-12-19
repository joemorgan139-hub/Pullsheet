import re
s=open('/tmp/merge/p79.html').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]);s=s.replace(a,b)
lay=open('/tmp/ce/lay.js').read()
rep("function bankCL(bk,r){",lay+"\nfunction bankCL(bk,r){")
rep(" const offs=bankOffsets(bk,A,M.length),O=offs.map(v=>offsetPath(CL.p,v)),n=CL.p.length,R0=Math.max(...M.map(m=>radOf(m))),out={};",
    " const LO=bk.lay&&window.psCE?layOffsets(bk,A,M):null,offs=LO?LO.offs:bankOffsets(bk,A,M.length),O=offs.map(v=>offsetPath(CL.p,v)),n=CL.p.length,R0=Math.max(...M.map(m=>radOf(m))),out={};")
rep(" M.forEach((m,i)=>{const R=Rc.map((x,k)=>x-O[i].dr[k]);out[m.id]=Object.assign(bendPath(O[i].pts,R),{E:CL.E,bank:bk.id})});return out}",
    " const Rm=M.map((m,i)=>Rc.map((x,k)=>x-O[i].dr[k])),K=LO?layKick(bk,A,M,LO.lay,O,Rm):null;\n M.forEach((m,i)=>{const kk=K&&K.list&&K.list[i],use=kk&&!kk.skip&&kk.dl;out[m.id]=Object.assign(bendPath(use?kk.pts:O[i].pts,use?kk.R:Rm[i]),{E:CL.E,bank:bk.id,kick:kk||null})});return out}")
# creation card
rep("let KD={face:'top',n:'4',size:'3/4\"',t:'EMT',cc:'',rows:'1',ph:'4\"',po:'4\"'};","let KD={face:'top',n:'4',size:'3/4\"',t:'EMT',cc:'',rows:'1',ph:'4\"',po:'4\"',lay:{mode:'locknut',gap:.25,strut:'free',align:'center'}};")
rep("fld('Type',sel('k.t',KD.t,Object.keys(CT).map(k=>[k,CT[k].n])))+fld('Center to center',tin('k.cc',cc))+'</div>'+",
    "fld('Type',sel('k.t',KD.t,Object.keys(CT).map(k=>[k,CT[k].n])))+'</div>'+layFields('k',KD.lay,cc)+")
rep(" else if(parts[0]==='k'){KD[parts[1]]=v;if(parts[1]==='size')KD.cc='';changed=false}",
    " else if(parts[0]==='k'){if(/^l/.test(parts[1]))laySet(KD.lay,parts[1],v);else KD[parts[1]]=v;if(parts[1]==='size')KD.cc='';changed=false;if(parts[1]==='lmode')side()}")
rep("const bk={id:uid(),a:o.id,face:KD.face,cc,rows:+KD.rows||1,rcc:cc,sh:0,pts:[],rt:'direct',b:null};",
    "const bk={id:uid(),a:o.id,face:KD.face,cc,rows:+KD.rows||1,rcc:cc,sh:0,pts:[],rt:'direct',b:null,lay:JSON.parse(JSON.stringify(KD.lay))};")
# existing group card
rep("+' They run side by side '+IN(bk.cc)+'\" on center.</p>'+\n   '<div class=\"r3row\">'+fld('Out of the',sel('g.face',bk.face,FACES))+fld('Center to center',tin('g.cc',IN(bk.cc)+'\"'))+fld('Rows',sel('g.rows',String(bk.rows||1),[['1','1 row'],['2','2 rows'],['3','3 rows']]))+'</div>'+",
    "+(bk.lay?'':' They run side by side '+IN(bk.cc)+'\" on center.')+'</p>'+(A?layText(bk,A,M):'')+\n   '<div class=\"r3row\">'+fld('Out of the',sel('g.face',bk.face,FACES))+fld('Rows',sel('g.rows',String(bk.rows||1),[['1','1 row'],['2','2 rows'],['3','3 rows']]))+'</div>'+layFields('g',bk.lay||{mode:'custom'},IN(bk.cc)+'\"')+")
rep(" else if(parts[0]==='g'){const run=r.runs.find(x=>x.id===SEL),bk=bankOf(run,r);if(!bk)return;const f=parts[1];if(",
    " else if(parts[0]==='g'){const run=r.runs.find(x=>x.id===SEL),bk=bankOf(run,r);if(!bk)return;const f=parts[1];if(/^l/.test(f)){if(!bk.lay)bk.lay={mode:'custom',strut:'free',align:'center'};if(!laySet(bk.lay,f,v))changed=false}else if(")
# locknut clearance check (installation clearance, not an NEC rule)
rep("if(d<need-.01)add('chk',o,'—','Runs '+(a.i+1)+' and '+(b.i+1)+' are '+IN(d)+'\" apart on center at the '+f+'. Check the knockouts, locknuts and connectors fit ('+IN(need)+'\" or more is safer).')}})})}",
    "if(d<need-.01)add('chk',o,'—','Runs '+(a.i+1)+' and '+(b.i+1)+' are '+IN(d)+'\" apart on center at the '+f+'. Check the knockouts, locknuts and connectors fit ('+IN(need)+'\" or more is safer).');else if(window.psCE){const ln=(psCE.locknut(a.run.size||'3/4\"')+psCE.locknut(b.run.size||'3/4\"'))/2;if(d<ln-.01)add('chk',o,'Clearance','Runs '+(a.i+1)+' and '+(b.i+1)+' are '+IN(d)+'\" on center at the '+f+'; their locknuts need '+IN(ln)+'\". Measured '+IN(d)+'\", required '+IN(ln)+'\". Spread them (Spacing: Locknuts clear) or use a smaller gap fitting.')}}})})}")
rep("dbg('build 2026-12-14n-ipadupdate');","dbg('build 2026-12-19test-conduit1');")
# test copy: Office mode by default everywhere, a TEST COPY tag, and an honest update message
rep("return m==='field'||m==='office'?m:(isPad()?'field':'office')","return m==='field'||m==='office'?m:(isPad()&&!window.PS_TEST?'field':'office')")
rep("same:'You are on the newest build'","test:'This is the test copy. It does not update itself: Claude sends a new test copy when there are changes.',same:'You are on the newest build'")
rep("<script>\nconst $=s=>document.querySelector(s);","<script>window.PS_TEST=1;</script>\n<div id=\"psTestTag\" style=\"position:fixed;left:8px;bottom:8px;z-index:99999;background:#c1121f;color:#fff;font:700 11px/1 system-ui,sans-serif;padding:5px 8px;border-radius:8px;opacity:.85;pointer-events:none\">TEST COPY</div>\n<script>\nconst $=s=>document.querySelector(s);")
eng=open('/home/user/ce/psce.js').read()
i=s.rfind("</body>\n</html>");s=s[:i]+"<script>\n"+eng+"\n</script>\n</body>\n</html>"
open('/tmp/merge/d80.html','w').write(s);print('ok')
