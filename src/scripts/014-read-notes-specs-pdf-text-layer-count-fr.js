/* ===== Read notes/specs (PDF text layer) + Count from legend (on-device; no internet service) ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
/* ---------- text of the drawing ---------- */
const TX={key:null,pages:{}};
async function pageText(p){if(TX.key!==S.key){TX.key=S.key;TX.pages={}}if(TX.pages[p])return TX.pages[p];if(!S.doc)return TX.pages[p]={items:[],lines:[]};
 const pg=await S.doc.getPage(p),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();
 const items=tc.items.filter(t=>t.str&&t.str.trim()).map(t=>{const [a,b,c,d,x,y]=pdfjsLib.Util.transform(vp.transform,t.transform);const h=Math.hypot(c,d)||Math.abs(d)||8;const vert=Math.abs(b)>Math.abs(a);return{s:t.str,x,y:y-h,w:vert?h:(t.width||t.str.length*h*.5),h:vert?(t.width||h):h,vert}});
 /* group into lines */const hz=items.filter(t=>!t.vert).sort((a,b)=>a.y-b.y||a.x-b.x),lines=[];
 hz.forEach(t=>{const L=lines.find(l=>Math.abs(l.y-t.y)<Math.max(2,t.h*.45)&&t.x>=l.x-t.h&&t.x-(l.x+l.w)<t.h*2.2);if(L){L.it.push(t);L.w=Math.max(L.x+L.w,t.x+t.w)-Math.min(L.x,t.x);L.x=Math.min(L.x,t.x);L.h=Math.max(L.h,t.h)}else lines.push({x:t.x,y:t.y,w:t.w,h:t.h,it:[t]})});
 lines.forEach(l=>{l.it.sort((a,b)=>a.x-b.x);let s='',px=null;l.it.forEach(t=>{if(px!==null&&t.x-px>t.h*.25&&!/\s$/.test(s)&&!/^\s/.test(t.s))s+=' ';s+=t.s;px=t.x+t.w});l.s=s.replace(/\s+/g,' ').trim();l.page=p});
 lines.sort((a,b)=>a.y-b.y||a.x-b.x);return TX.pages[p]={items,lines}}
function notesOf(lines){/* numbered notes with their wrapped lines; heading = nearest line above that says NOTES */
 const out=[],num=/^\(?([0-9]{1,2}|[A-Z])[.)]\s+\S/;const used=new Set();
 const L=lines.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
 lines.forEach(l=>{if(!num.test(l.s)||used.has(l))return;used.add(l);const n={page:l.page,x:l.x,y:l.y,w:l.w,h:l.h,t:l.s};let last=l;
  for(;;){const nx=lines.find(m=>!used.has(m)&&m.y>last.y&&m.y-last.y<last.h*2.2&&Math.abs(m.x-l.x)<l.h*4&&!num.test(m.s)&&!/NOTES?\b/.test(m.s));if(!nx)break;used.add(nx);n.t+=' '+nx.s;n.w=Math.max(n.x+n.w,nx.x+nx.w)-n.x;n.h=nx.y+nx.h-n.y;last=nx}
  const hd=lines.filter(m=>/NOTES?\b/i.test(m.s)&&m.s.length<60&&m.y<l.y&&Math.abs(m.x-l.x)<l.h*12).sort((a,b)=>b.y-a.y)[0];n.head=hd?hd.s:'Notes';out.push(n)});
 return out.filter(n=>n.t.length>8)}
/* highlight on the plan */let HL=null;
const prevAc=window.acDraw;window.acDraw=function(c){if(prevAc)prevAc(c);if(HL&&HL.page===S.page){const z=S.zoom,a=Math.max(0,1-(Date.now()-HL.t)/6000);if(a<=0){HL=null;return}c.save();c.globalAlpha=.25*a+.1;c.fillStyle='#ffd60a';c.fillRect(HL.x-4,HL.y-3,HL.w+8,HL.h+6);c.globalAlpha=Math.min(1,a+.2);c.strokeStyle='#f08c00';c.lineWidth=3/z;c.strokeRect(HL.x-4,HL.y-3,HL.w+8,HL.h+6);c.restore()}};
async function jump(r){if(S.page!==r.page&&typeof go==='function')await go(r.page);HL={page:r.page,x:r.x,y:r.y,w:r.w,h:r.h,t:Date.now()};if(typeof centerOn==='function')centerOn(r.x+r.w/2,r.y+r.h/2);draw();setTimeout(draw,3000);setTimeout(draw,6100)}
let RD={q:'',tab:'notes',busy:false,all:null};
async function readAll(say){const n=S.pages||1,o=[];for(let p=1;p<=n;p++){say('Reading sheet '+p+' of '+n+'…');o.push(await pageText(p));if(p%5===0)await new Promise(r=>setTimeout(r,0))}return o}
function rdRender(d){const A=RD.all||[],lines=[].concat(...A.map(x=>x.lines)),notes=[].concat(...A.map(x=>notesOf(x.lines)));RD.notes=notes;RD.lines=lines;
 const noText=!lines.length;let h='<h2 style="margin:0 0 4px">Notes and specs</h2>';
 if(noText){h+='<p>'+(S.doc?'This sheet has no text in it (it is probably a scan), so Pullsheet cannot read it by itself. Claude can read it for you (paid, your own key).':'This is a picture, not a PDF, so Pullsheet cannot read the text by itself. Open the PDF version if you have it, or let Claude read it (paid, your own key).')+'</p>'}
 else{h+='<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="rdQ" type="search" placeholder="Search all sheets (e.g. GFCI, AFF, #10, mounting height)" value="'+e(RD.q)+'" style="flex:1;min-width:220px;min-height:44px;font-size:16px"><span class="sub">'+(S.pages||1)+' sheet'+((S.pages||1)===1?'':'s')+' · '+notes.length+' numbered note'+(notes.length===1?'':'s')+'</span></div><div id="rdL" style="margin-top:8px;max-height:58vh;overflow:auto"></div>'}
 if(noText&&window.psAI)h+=psAI.notesHtml();
 h+='<div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px;flex-wrap:wrap"><button data-rd="x">Close</button><span class="sp"></span><button data-ai="ask">Ask Claude</button>'+(noText?'':'<button data-rd="csv">Download notes</button>')+'</div>';d.innerHTML=h;rdList(d)}
function hiQ(s,q){const t=e(s);if(!q)return t;const r=new RegExp('('+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','ig');return t.replace(r,'<mark>$1</mark>')}
function rdList(d){const L=$$('rdL');if(!L)return;const q=RD.q.trim();let rows;
 if(q){const ql=q.toLowerCase();const hitN=RD.notes.filter(n=>n.t.toLowerCase().includes(ql)),inN=new Set();hitN.forEach(n=>inN.add(n.page+'|'+Math.round(n.y)));
  const hitL=RD.lines.filter(l=>l.s.toLowerCase().includes(ql)&&!RD.notes.some(n=>n.page===l.page&&l.y>=n.y-1&&l.y<=n.y+n.h+1&&l.x>=n.x-2&&l.x<=n.x+n.w));rows=hitN.map(n=>Object.assign({k:'n'},n)).concat(hitL.map(l=>({k:'l',page:l.page,x:l.x,y:l.y,w:l.w,h:l.h,t:l.s,head:''})))}
 else rows=RD.notes.map(n=>Object.assign({k:'n'},n));
 RD.rows=rows;if(!rows.length){L.innerHTML='<p class="sub">'+(q?'Nothing found for “'+e(q)+'”.':'No numbered notes found. Try searching for a word instead.')+'</p>';return}
 let last='';L.innerHTML=rows.slice(0,400).map((r,i)=>{const hd='Sheet '+r.page+(r.head?' · '+r.head:'');const g=hd!==last?'<div class="sub" style="font-weight:800;margin:10px 0 4px;text-transform:uppercase;letter-spacing:.04em">'+e(hd)+'</div>':'';last=hd;
  return g+'<button data-rdi="'+i+'" style="display:block;width:100%;text-align:left;white-space:normal;line-height:1.4;padding:10px 12px;margin-bottom:6px;min-height:44px;font-weight:400">'+hiQ(r.t,q)+'</button>'}).join('')+(rows.length>400?'<p class="sub">Showing the first 400. Search to narrow it down.</p>':'')}
async function rdOpen(){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}let d=$$('rdDlg');
 if(!d){d=document.createElement('dialog');d.id='rdDlg';d.style.width='min(760px,96vw)';document.body.appendChild(d);
  d.addEventListener('input',ev=>{if(ev.target.id==='rdQ'){RD.q=ev.target.value;rdList(d)}});
  d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-rd],[data-rdi]');if(!b)return;if(b.dataset.rd==='x'){d.close();return}
   if(b.dataset.rd==='csv'){const T=[['Sheet','Heading','Note']].concat(RD.notes.map(n=>[n.page,n.head,n.t]));await dlSave(safeName('Notes '+(S.formName||''))+'.csv',toCsv(T.map(r=>r.map(x=>String(x).replace(/[\t\n]/g,' ')).join('\t')).join('\n')));return}
   if(b.dataset.rdi!==undefined){const r=RD.rows[+b.dataset.rdi];if(r){d.close();await jump(r)}}})}
 d.innerHTML='<h2 style="margin:0">Notes and specs</h2><p id="rdM" class="sub">Reading the sheets…</p>';d.showModal();
 if(!RD.all||RD.key!==S.key){RD.key=S.key;RD.all=await readAll(x=>{const m=$$('rdM');if(m)m.textContent=x})}rdRender(d);const q=$$('rdQ');if(q&&!('ontouchstart' in window))q.focus()}
/* ---------- count from legend ---------- */
async function renderCrop(bx,k){const W=Math.max(1,Math.round(bx.w*k)),H=Math.max(1,Math.round(bx.h*k)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,W,H);
 if(S.doc){const pg=await S.doc.getPage(S.page);const vp=pg.getViewport({scale:k,offsetX:-bx.x*k,offsetY:-bx.y*k});await pg.render({canvasContext:g,viewport:vp}).promise}else g.drawImage(S.img,bx.x,bx.y,bx.w,bx.h,0,0,W,H);
 const d=g.getImageData(0,0,W,H).data,a=new Uint8Array(W*H);for(let i=0,j=0;j<a.length;i+=4,j++)a[j]=255-((d[i]*77+d[i+1]*150+d[i+2]*29)>>8);return{W,H,a,c}}
function comps(B,W,H){const lab=new Int32Array(W*H),out=[];let n=0;const st=[];
 for(let i=0;i<W*H;i++){if(!B[i]||lab[i])continue;n++;let x0=1e9,y0=1e9,x1=-1,y1=-1,cnt=0;st.push(i);lab[i]=n;
  while(st.length){const j=st.pop(),x=j%W,y=(j-x)/W;cnt++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   for(let dy=-2;dy<=2;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-2;dx<=2;dx++){const xx=x+dx;if(xx<0||xx>=W)continue;const q=yy*W+xx;if(B[q]&&!lab[q]){lab[q]=n;st.push(q)}}}}
  out.push({x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,n:cnt})}return out}
async function legendSymbols(bx){/* bx in base units */const k=Math.min(4,Math.max(1,1600/Math.max(bx.w,bx.h)));const R=await renderCrop(bx,k),B=new Uint8Array(R.W*R.H);for(let i=0;i<B.length;i++)B[i]=R.a[i]>90?1:0;
 let txt=[];if(S.doc){const T=await pageText(S.page);txt=T.items.filter(t=>t.x+t.w>bx.x&&t.x<bx.x+bx.w&&t.y+t.h>bx.y&&t.y<bx.y+bx.h);
  const isSym=t=>t.s.trim().length<=3&&txt.some(u=>u!==t&&u.s.trim().length>3&&u.x>t.x+t.w-1&&u.x-(t.x+t.w)<Math.max(t.h*8,30)&&Math.abs((u.y+u.h/2)-(t.y+t.h/2))<Math.max(t.h,u.h)*.7);
  txt=txt.filter(t=>!isSym(t));
  txt.forEach(t=>{const x0=Math.max(0,Math.floor((t.x-bx.x)*k)-2),y0=Math.max(0,Math.floor((t.y-bx.y)*k)-2),x1=Math.min(R.W,Math.ceil((t.x+t.w-bx.x)*k)+2),y1=Math.min(R.H,Math.ceil((t.y+t.h-bx.y)*k)+3);for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)B[y*R.W+x]=0})}
 let C=comps(B,R.W,R.H).filter(c=>Math.max(c.w,c.h)>=6&&c.w<R.W*.45&&c.h<R.H*.45&&!(Math.max(c.w,c.h)/Math.max(1,Math.min(c.w,c.h))>12&&Math.max(c.w,c.h)>40));
 /* merge pieces of one symbol */let ch=true;while(ch){ch=false;for(let i=0;i<C.length&&!ch;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j],gx=Math.max(0,Math.max(a.x,b.x)-Math.min(a.x+a.w,b.x+b.w)),gy=Math.max(0,Math.max(a.y,b.y)-Math.min(a.y+a.h,b.y+b.h)),lim=Math.max(3,.2*Math.min(Math.max(a.w,a.h),Math.max(b.w,b.h)));if(gx<=lim&&gy<=lim){const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);C[i]={x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y,n:a.n+b.n};C.splice(j,1);ch=true;break}}}
 C=C.filter(c=>c.w<R.W*.45&&c.h<R.H*.45&&Math.max(c.w,c.h)>=8);
 /* without a text layer, keep only the leftmost thing on each row (the rest is the label) */
 if(!txt.length){const rows=[];C.sort((a,b)=>a.y-b.y).forEach(c=>{const r=rows.find(r=>c.y<r.y+r.h&&c.y+c.h>r.y);if(r){r.l.push(c);r.y=Math.min(r.y,c.y);r.h=Math.max(r.y+r.h,c.y+c.h)-r.y}else rows.push({y:c.y,h:c.h,l:[c]})});C=rows.map(r=>r.l.sort((a,b)=>a.x-b.x)[0])}
 const syms=C.map(c=>{const b={x:bx.x+c.x/k,y:bx.y+c.y/k,w:c.w/k,h:c.h/k};let name='';
  if(txt.length){const cy=b.y+b.h/2;const row=txt.filter(t=>t.x>=b.x+b.w-1&&t.x-(b.x+b.w)<bx.w*.5&&cy>t.y-t.h*.6&&cy<t.y+t.h*1.6).sort((p,q)=>p.x-q.x);
   if(row.length){const first=row[0];const same=row.filter(t=>Math.abs((t.y+t.h/2)-(first.y+first.h/2))<first.h*.6&&t.x-first.x<bx.w*.6);name=same.map(t=>t.s).join(' ').replace(/\s+/g,' ').trim()}}
  const th=document.createElement('canvas');const pad=4;th.width=Math.min(120,c.w+pad*2);th.height=Math.min(80,c.h+pad*2);const sc=Math.min(1,(th.width-pad*2)/c.w,(th.height-pad*2)/c.h);const tg=th.getContext('2d');tg.fillStyle='#fff';tg.fillRect(0,0,th.width,th.height);tg.drawImage(R.c,c.x,c.y,c.w,c.h,pad,pad,c.w*sc,c.h*sc);
  return{b,name,on:true,img:th.toDataURL()}}).sort((p,q)=>p.b.x-q.b.x>bx.w*.3?1:q.b.x-p.b.x>bx.w*.3?-1:p.b.y-q.b.y);
 syms.forEach((s,i)=>{if(!s.name)s.name='Legend symbol '+(i+1)});return syms}
const LG={box:null,syms:[],res:null};
function lgBox(){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}if(window.psAuto)psAuto.end();if(typeof setTool==='function')setTool('pan');
 const v=$$('view').getBoundingClientRect(),o=document.createElement('div');o.id='acSel';o.style.left=v.left+'px';o.style.top=v.top+'px';o.style.width=v.width+'px';o.style.height=v.height+'px';
 o.innerHTML='<div class="bx" style="display:none"></div><div style="position:absolute;left:50%;top:10px;transform:translateX(-50%);background:var(--panel);color:var(--ink);border-radius:12px;padding:8px 12px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:94%"><span>Drag a box around the <b>symbol legend</b> (symbols and their names).</span><button id="lgCx">Cancel</button></div>';
 document.body.appendChild(o);const bxEl=o.querySelector('.bx');let st=null;o.querySelector('#lgCx').onclick=ev=>{ev.stopPropagation();o.remove()};
 o.addEventListener('pointerdown',ev=>{if(ev.target.closest('button'))return;st={x:ev.clientX,y:ev.clientY};o.setPointerCapture(ev.pointerId);bxEl.style.display='block';ev.preventDefault()});
 o.addEventListener('pointermove',ev=>{if(!st)return;bxEl.style.left=(Math.min(st.x,ev.clientX)-v.left)+'px';bxEl.style.top=(Math.min(st.y,ev.clientY)-v.top)+'px';bxEl.style.width=Math.abs(ev.clientX-st.x)+'px';bxEl.style.height=Math.abs(ev.clientY-st.y)+'px'});
 o.addEventListener('pointerup',async ev=>{if(!st)return;const r=ov.getBoundingClientRect(),bx={x:(Math.min(st.x,ev.clientX)-r.left)/S.zoom,y:(Math.min(st.y,ev.clientY)-r.top)/S.zoom,w:Math.abs(ev.clientX-st.x)/S.zoom,h:Math.abs(ev.clientY-st.y)/S.zoom};st=null;
  if(bx.w*S.zoom<30||bx.h*S.zoom<20){bxEl.style.display='none';return}o.remove();await lgRun(bx)})}
async function lgRun(bx){LG.box=bx;LG.res=null;msg('Reading the legend…');await new Promise(r=>setTimeout(r,20));try{LG.syms=await legendSymbols(bx)}catch(err){if(typeof dbg==='function')dbg('legend failed',err);msg('Could not read the legend: '+(err.message||err),true);return}
 if(!LG.syms.length){msg('No symbols found in that box. Try a box around just the symbol list.',true);return}msg('Found '+LG.syms.length+' symbols in the legend. Check the names, then tap Count.');lgDlg()}
function lgDlg(){let d=$$('lgDlg');if(!d){d=document.createElement('dialog');d.id='lgDlg';d.style.width='min(720px,96vw)';document.body.appendChild(d);
  d.addEventListener('input',ev=>{const t=ev.target;if(t.dataset.lgn!==undefined)LG.syms[+t.dataset.lgn].name=t.value;if(t.dataset.lgo!==undefined)LG.syms[+t.dataset.lgo].on=t.checked;if(t.id==='lgThr'){psAuto.AC.thr=+t.value;lgDraw(d)}});
  d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-lga]');if(!b)return;const a=b.dataset.lga;if(a==='x'){d.close();return}
   if(a==='count')await lgCount(d);if(a==='add')lgAdd(d);if(a==='chk'){const i=+b.dataset.i;d.close();lgCheck(i)}})}
 lgDraw(d);if(!d.open)d.showModal()}
function lgShown(i){const r=LG.res&&LG.res[i];return r?r.filter(c=>c.s>=psAuto.AC.thr):[]}
function lgDraw(d){const R=LG.res;let h='<h2 style="margin:0 0 4px">Count from legend</h2><p class="sub" style="margin:0 0 8px">'+(R?'Counts are for sheet '+S.page+'. Matches inside the legend box are left out. Check a few on the plan before you trust them.':'Fix any names, untick anything that is not a symbol, then tap Count.')+'</p>';
 if(R)h+='<label class="sub" style="display:flex;align-items:center;gap:8px;margin-bottom:6px">Fewer<input id="lgThr" type="range" min="0.5" max="0.95" step="0.01" value="'+psAuto.AC.thr+'" style="direction:rtl;flex:1">More</label>';
 h+='<div style="max-height:56vh;overflow:auto;display:flex;flex-direction:column;gap:6px">'+LG.syms.map((s,i)=>'<div style="display:flex;gap:10px;align-items:center;border:1px solid var(--line);border-radius:10px;padding:6px 8px;'+(s.on?'':'opacity:.5')+'"><input type="checkbox" data-lgo="'+i+'"'+(s.on?' checked':'')+' style="width:22px;height:22px"><img src="'+s.img+'" alt="" style="height:44px;max-width:90px;object-fit:contain;background:#fff;border-radius:6px;border:1px solid var(--line)"><input data-lgn="'+i+'" value="'+e(s.name)+'" style="flex:1;min-height:44px;font-size:16px">'+
  (R?'<b style="min-width:48px;text-align:right;font-size:18px">'+(s.on?lgShown(i).length:'–')+'</b>'+(s.on&&lgShown(i).length?'<button data-lga="chk" data-i="'+i+'" style="min-height:44px">Check</button>':''):'')+'</div>').join('')+'</div>';
 h+='<div id="lgM" class="sub" style="margin-top:8px"></div><div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px;flex-wrap:wrap"><button data-lga="x">Close</button><span class="sp"></span>'+(LG.syms.some(s=>/^Legend symbol \d+$/.test(s.name))?'<button data-ai="lgname">Name them with Claude</button>':'')+'<button data-lga="count"'+(R?'':' class="on"')+'>'+(R?'Count again':'Count them on this sheet')+'</button>'+(R?'<button data-lga="add" class="on">Add all to takeoff</button>':'')+'</div>';d.innerHTML=h}
async function lgCount(d){const m=$$('lgM'),say=x=>{if(m)m.textContent=x};d.querySelectorAll('[data-lga]').forEach(x=>x.disabled=true);const cache={},bx=LG.box,res=[];
 try{for(let i=0;i<LG.syms.length;i++){const s=LG.syms[i];if(!s.on){res.push([]);continue}say('Counting '+s.name+' ('+(i+1)+' of '+LG.syms.length+')…');await new Promise(r=>setTimeout(r,0));
  const k=await psAuto.core(s.b,{quiet:true,cache,rot:false})||[];res.push(k.filter(c=>!(c.x>bx.x&&c.x<bx.x+bx.w&&c.y>bx.y&&c.y<bx.y+bx.h)))}LG.res=res}catch(err){say('Could not finish: '+(err.message||err))}finally{d.querySelectorAll('[data-lga]').forEach(x=>x.disabled=false)}lgDraw(d)}
function itemFor(name){let it=S.items.find(x=>x.type==='count'&&x.name.toLowerCase()===name.toLowerCase());if(!it){it={id:uid(),name,type:'count',system:/light|fixture|lumin|exit|emerg|troffer|\bled\b|downlight|pendant|strip|sconce|wall ?pack|high ?bay/i.test(name)?'Lighting':/smoke|horn|strobe|pull station|fire/i.test(name)?'Fire alarm':/data|tel|cat|camera|card|av\b|tv/i.test(name)?'Low voltage':'Power',color:COLORS[S.items.length%COLORS.length],assemblyId:null};S.items.push(it)}return it}
function lgAdd(d){let n=0,k=0;LG.syms.forEach((s,i)=>{if(!s.on)return;const l=lgShown(i);if(!l.length)return;const it=itemFor(s.name.trim()||'Legend symbol');const have=S.meas.filter(m=>m.item===it.id&&m.page===S.page&&m.type==='count').map(m=>m.pts[0]);
  l.forEach(c=>{if(have.some(p=>Math.hypot(p.x-c.x,p.y-c.y)<c.r))return;S.meas.push({id:uid(),item:it.id,page:S.page,type:'count',pts:[{x:c.x,y:c.y}],qty:1,auto:1});n++});k++});
 save();panel();draw();d.close();msg('Added '+n+' marks to '+k+' item'+(k===1?'':'s')+'. Every mark is on the plan, so look them over. Undo takes them off one at a time.')}
function lgCheck(i){const s=LG.syms[i],l=lgShown(i);if(!l.length)return;const it=itemFor(s.name.trim()||'Legend symbol');save();panel();const AC=psAuto.AC;AC.cands=LG.res[i].map(c=>Object.assign({},c,{off:false}));AC.item=it.id;LG.res[i]=[];if(typeof pickItem==='function')pickItem(it.id);psAuto.bar();draw()}
document.addEventListener('click',ev=>{if(ev.target.closest('#lgB'))lgBox();if(ev.target.closest('#rdB'))rdOpen()});
window.psRead={pageText,notesOf,rdOpen,rdRender,legendSymbols,lgRun,lgDraw,renderCrop,jump,LG,TX,RD};
})();
