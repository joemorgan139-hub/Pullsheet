/* ===== Read a supplier's quote PDF into Compare supplier quotes (build 14h). Only reads the PDF the supplier sent you; you check every price before it is used. ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
const ST={i:0,rows:[],file:''};
/* text lines from a PDF with real text (scans are not read) */
async function pdfLines(f){await ensurePdf();const doc=await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:new Uint8Array(await f.arrayBuffer())}).promise;const out=[];
 for(let p=1;p<=Math.min(doc.numPages,30);p++){const pg=await doc.getPage(p),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();
  const it=tc.items.filter(t=>t.str&&t.str.trim()).map(t=>{const m=pdfjsLib.Util.transform(vp.transform,t.transform);return{s:t.str,x:m[4],y:m[5],h:Math.hypot(m[2],m[3])||8}}).sort((a,b)=>a.y-b.y||a.x-b.x);
  const L=[];it.forEach(t=>{const l=L.find(l=>Math.abs(l.y-t.y)<Math.max(2.5,t.h*.45));if(l){l.t.push(t)}else L.push({y:t.y,t:[t]})});
  L.forEach(l=>{l.t.sort((a,b)=>a.x-b.x);out.push(l.t.map(t=>t.s).join(' ').replace(/\s+/g,' ').trim())})}
 return out.filter(Boolean)}
const norm=s=>String(s||'').toLowerCase().replace(/(\d)\s*-\s*(\d\/\d)/g,'$1-$2').replace(/["”]/g,' in ').replace(/[^a-z0-9\/.#-]+/g,' ').trim();
const SYN={connector:['conn','connector','con'],coupling:['cplg','coupling','coup','cpl'],strap:['strap','strp'],emt:['emt'],thhn:['thhn','thwn','thhn/thwn'],box:['box','bx'],cover:['cover','cvr','ring','mud'],receptacle:['recept','receptacle','rcpt','duplex'],switch:['switch','sw'],ground:['ground','grnd','gnd'],copper:['cu','copper'],stranded:['str','stranded'],solid:['sol','solid']};
function toks(s){return norm(s).split(/\s+/).filter(w=>w&&!['and','with','the','for','of','in','each','ea','ft'].includes(w))}
const syn=w=>{for(const k in SYN)if(SYN[k].includes(w))return k;return w};
const SIZE=/^(#?\d+(?:\/\d+)?(?:-\d\/\d)?|\d+\/0|\d+-\d\/\d|\d\/\d|\d+)$/;
function score(name,line){const a=toks(name).map(syn),b=new Set(toks(line).map(syn));if(!a.length)return 0;let hit=0,need=0,sizeMiss=false;
 a.forEach(w=>{const sz=SIZE.test(w);const wt=sz?2:1;need+=wt;if(b.has(w)||b.has(w.replace(/^#/,''))||b.has('#'+w))hit+=wt;else if(sz)sizeMiss=true});return sizeMiss?0:hit/need}
const NUM=/\$?\s?\d{1,3}(?:,\d{3})*\.\d{2,4}\b|\$\s?\d+(?:\.\d+)?/g;
function prices(line){return (line.match(NUM)||[]).map(x=>+x.replace(/[$,\s]/g,'')).filter(v=>v>0)}
function per(line){const m=line.match(/\d\.\d{2,4}\s*(?:\/\s*)?\b(C|M|E|CFT|MFT|EA|FT)\b/i)||line.match(/\b(?:per|\/)\s*(C|M|100|1000|E|EA|FT)\b/i);if(!m)return 1;const u=m[1].toUpperCase();return u==='C'||u==='CFT'||u==='100'?100:u==='M'||u==='MFT'||u==='1000'?1000:1}
function unitPrice(line,l){const P=prices(line);if(!P.length)return null;let u=P.length>=2?P[P.length-2]:P[0];
 const qm=line.match(/^\s*(\d+(?:,\d{3})*(?:\.\d+)?)\b/);const q=qm?+qm[1].replace(/,/g,''):0;const div=per(line);
 if(P.length>=2&&q){const ext=P[P.length-1];for(const c of P.slice(0,-1)){if(Math.abs(c*q/div-ext)<=Math.max(.02,ext*.01)){u=c;break}}}
 const base=u/div;const c=l.r&&l.r.c;const pack=c&&+c.p>0?+c.p:1;return{v:Math.round(base*pack*10000)/10000,div,raw:u}}
function match(lines){const L=psQuote&&typeof orLines==='function'?orLines().filter(l=>l.on&&l.q>0):[];
 return L.map(l=>{let best=null,bs=0;lines.forEach(t=>{if(!prices(t).length)return;const s=score(l.name,t);if(s>bs){bs=s;best=t}});const up=best&&bs>=.6?unitPrice(best,l):null;
  return{l,line:bs>=.6?best:'',s:bs,p:up?up.v:'',div:up?up.div:1,use:!!up}})}
function render(d){const q=psQuote.Q(),nm=q.s[ST.i]||('Supplier '+(ST.i+1)),n=ST.rows.filter(r=>r.use).length;
 d.innerHTML='<h2 style="margin:0 0 4px">Read quote from '+e(nm)+'</h2><p class="sub" style="margin:0 0 8px">'+e(ST.file)+': '+ST.rows.filter(r=>r.line).length+' of '+ST.rows.length+' lines found. Check each price against the quote. Prices are per order unit (the same as the comparison). Per C (100) and per M (1000) prices are changed to your unit.</p>'+
  '<div class="tbw" style="max-height:56vh;overflow:auto"><table class="tb" style="min-width:0"><tr><th>Use</th><th>Material</th><th>Found on the quote</th><th style="text-align:right">Price</th></tr>'+
  ST.rows.map((r,i)=>'<tr><td><input type="checkbox" data-qiu="'+i+'"'+(r.use?' checked':'')+' style="width:22px;height:22px"></td><td>'+e(r.l.name)+'<div class="sub">'+fmt(r.l.q,r.l.q%1?2:0)+' '+e(r.l.u)+'</div></td><td class="sub" style="max-width:380px">'+(r.line?e(r.line)+(r.div>1?' <b>(per '+(r.div===100?'C':'M')+')</b>':''):'<i>Not found</i>')+'</td><td style="text-align:right"><input type="number" inputmode="decimal" min="0" step="any" data-qip="'+i+'" value="'+e(r.p)+'" style="width:96px;min-height:40px"></td></tr>').join('')+'</table></div>'+
  '<div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px"><button data-qi="x">Cancel</button><span class="sp"></span><button data-qi="ok" class="on">Use '+n+' price'+(n===1?'':'s')+'</button></div>'}
async function start(i){const q=psQuote.Q();if(!q.s[i]){msg('Type the supplier name first.',true);return}
 const inp=document.createElement('input');inp.type='file';inp.accept='application/pdf,.pdf';inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;const m=$$('qcM');if(m)m.textContent='Reading '+f.name+'…';
  let lines=[];try{lines=await pdfLines(f)}catch(err){if(m)m.textContent='Could not read that PDF: '+err.message;return}
  if(!lines.some(t=>prices(t).length)){if(m)m.textContent='No prices found. This only works on PDFs with real text, not scans or photos. Type the prices instead.';return}
  ST.i=i;ST.file=f.name;ST.rows=match(lines);let d=$$('qiDlg');if(!d){d=document.createElement('dialog');d.id='qiDlg';d.style.width='min(980px,97vw)';document.body.appendChild(d);
   d.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.qiu!==undefined){ST.rows[+t.dataset.qiu].use=t.checked;render(d)}if(t.dataset.qip!==undefined){const r=ST.rows[+t.dataset.qip];r.p=t.value;r.use=t.value!=='';render(d)}});
   d.addEventListener('click',ev=>{const b=ev.target.closest('[data-qi]');if(!b)return;if(b.dataset.qi==='x'){d.close();return}
    const q=psQuote.Q();let n=0;ST.rows.forEach(r=>{if(r.use&&r.p!==''&&+r.p>=0){(q.p[r.l.k]=q.p[r.l.k]||{})[ST.i]=String(+r.p);n++}});if(!q.d[ST.i])q.d[ST.i]=today();pmSave();d.close();
    const qd=$$('qcDlg');if(qd&&qd.open){qd.close();psQuote.open()}msg(n+' price'+(n===1?'':'s')+' from '+esc(q.s[ST.i])+'\'s quote added. Check the comparison.')})}
  render(d);d.showModal()};inp.click()}
/* add a "Read their quote (PDF)" button under each supplier in the comparison */
function addBtns(){const d=$$('qcDlg');if(!d)return;d.querySelectorAll('[data-qa="ask"]').forEach(a=>{if(a.nextElementSibling&&a.nextElementSibling.dataset&&a.nextElementSibling.dataset.qimp!==undefined)return;const b=document.createElement('button');b.dataset.qimp=a.dataset.i;b.textContent='Read their quote (PDF)';b.style.cssText='width:100%;margin-top:4px;min-height:40px';a.after(b)})}
new MutationObserver(()=>addBtns()).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-qimp]');if(b)start(+b.dataset.qimp)});
window.psQImport={pdfLines,match,score,unitPrice,prices,per,ST};
})();
