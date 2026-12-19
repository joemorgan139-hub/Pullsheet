/* ===== Layout (build 14c): two-row header, items first + Tools menu, one zoom group, Field dock, sheet list, crash recovery ===== */
(function(){
const $$=id=>document.getElementById(id);
const LK=k=>{try{return localStorage.getItem('pslay:'+k)}catch(e){return null}},LS=(k,v)=>{try{localStorage.setItem('pslay:'+k,v)}catch(e){}};
const field=()=>document.body.classList.contains('field');
const take=()=>!document.body.classList.contains('v-asm')&&!document.body.classList.contains('v-pm');
const hasPlan=()=>!!(S.doc||S.img);

/* 1. header: app sections on row 1, drawing tools on row 2 (Takeoff only) */
function header(){const t=$$('top');if(!t||$$('tbreak'))return;
 const br=document.createElement('div');br.id='tbreak';t.appendChild(br);
 const sp=document.createElement('span');sp.className='sp2';t.appendChild(sp);
 const sh=document.createElement('button');sh.id='shB';sh.className='tkOnly';sh.textContent='Sheets';sh.title='Show or hide the sheet list';t.appendChild(sh);
 const sv=document.createElement('span');sv.id='svS';sv.className='tkOnly';sv.setAttribute('aria-live','polite');t.appendChild(sv);
 const p=$$('prev');if(p&&p.parentElement)p.parentElement.classList.add('pgseg');
 const z=$$('zi');if(z&&z.parentElement)z.parentElement.classList.add('zseg');
 const tp=$$('tPan');if(tp&&tp.parentElement)tp.parentElement.classList.add('toolseg')}

/* 2. side menu: items list first, scale next, rare tools folded into a Tools menu */
function side(){const sd=$$('side');if(!sd||$$('sTools'))return;
 const kids=[...sd.children],h3=t=>kids.find(e=>e.tagName==='H3'&&e.textContent.trim()===t);
 const hI=h3('Items'),hS=h3('Scale for this page'),hM=h3('Markups'),hO=h3('Overlays and drawing'),hR=h3('Rooms'),hide=$$('hideP');
 if(!hI||!hS||!hM||!hO||!hR||!hide)return;
 const span=(a,b)=>kids.slice(kids.indexOf(a),kids.indexOf(b));
 const items=span(hI,hM).filter(e=>!['inB'].includes(e.id)&&!e.querySelector('#lgB,#fxB'));
 const tools=[$$('cmpB'),$$('inB'),...span(hI,hM).filter(e=>e.querySelector('#lgB,#fxB'))].filter(Boolean);
 const scale=span(hS,hI),ovl=span(hO,hR);
 const d=document.createElement('details');d.id='sTools';d.innerHTML='<summary>Tools</summary><div class="stBody"></div>';const body=d.querySelector('.stBody');
 tools.concat(ovl).forEach(e=>body.appendChild(e));
 const hb=document.createElement('button');hb.id='hiB';hb.textContent='Drawing history';hb.style.cssText='width:100%;margin-top:6px;min-height:44px';body.appendChild(hb);
 let at=hide;const put=e=>{at.after(e);at=e};items.forEach(put);scale.forEach(put);put(d);
 if(LK('tools')==='1')d.open=true;d.addEventListener('toggle',()=>LS('tools',d.open?'1':'0'))}

/* 3. Field dock: big buttons at the bottom, item chips at the top, menu hidden until asked for */
const FD={mode:'pan'};
const ICO={pan:'M12 2v20M2 12h20M12 2l-3 3M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3',count:'M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M12 12h.01',run:'M4 20V8h8v8h8V4',inst:'M4 12l5 5L20 6',photo:'M4 7h4l2-2h4l2 2h4v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',rfi:'M12 17h.01M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M4 4h16v12H9l-5 4z',menu:'M4 6h16M4 12h16M4 18h16',undo:'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',done:'M5 12l5 5L20 7'};
const ic=k=>'<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+ICO[k]+'"/></svg>';
function dock(){if($$('fdock'))return;const d=document.createElement('div');d.id='fdock';
 const B=(k,t)=>'<button data-fd="'+k+'">'+ic(k)+'<span>'+t+'</span></button>';
 d.innerHTML='<div class="fdl">'+B('undo','Undo')+B('done','Done')+'</div><div class="fdm">'+B('pan','Pan')+B('count','Count')+B('run','Run')+B('inst','Installed')+B('photo','Photo')+B('rfi','RFI')+'</div><div class="fdr">'+B('menu','Menu')+'</div>';
 document.body.appendChild(d);const c=document.createElement('div');c.id='fchips';document.body.appendChild(c);
 d.addEventListener('click',e=>{const b=e.target.closest('[data-fd]');if(!b)return;const k=b.dataset.fd;
  if(k==='undo'){$$('undo').click();return}if(k==='done'){$$('done').click();return}
  if(k==='menu'){const sd=$$('side');if(sd&&!sd.classList.contains('hide')&&getComputedStyle(sd).display!=='none')$$('hideP').click();else $$('showP').click();return}
  if(!hasPlan()){msg('Open a drawing first.',true);return}
  if(k==='pan'){FD.mode='pan';if(typeof setTool==='function')setTool('pan');dockSync();return}
  if(k==='count'||k==='run'){FD.mode=FD.mode===k?'pan':k;if(FD.mode==='pan'&&typeof setTool==='function')setTool('pan');else{const l=chipItems();const cur=S.items.find(i=>i.id===S.item);const pick=l.find(i=>cur&&i.id===cur.id)||l[0];if(pick)pickItem(pick.id);else if(typeof setTool==='function')setTool('pan')}dockSync();return}
  if(k==='inst'){FD.mode='pan';$$('inB').click();dockSync();return}
  if(k==='photo'){const i=$$('phPinIn');if(i)i.click();return}
  if(k==='rfi'){FD.mode='pan';$$('rfB').click();dockSync();return}});
 c.addEventListener('click',e=>{const b=e.target.closest('[data-chip]');if(!b)return;if(b.dataset.chip==='new'){newItem();return}pickItem(b.dataset.chip);dockSync()})}
function chipItems(){const t=FD.mode==='count'?['count']:['linear','route'];return S.items.filter(i=>t.includes(i.type))}
function newItem(){const sd=$$('side');if(sd&&(sd.classList.contains('hide')||getComputedStyle(sd).display==='none'))$$('showP').click();const ty=$$('inType');if(ty){ty.value=FD.mode==='count'?'count':'route';ty.dispatchEvent(new Event('change',{bubbles:true}))}const n=$$('inName');if(n){n.scrollIntoView({block:'center'});n.focus()}}
function dockSync(){const d=$$('fdock'),c=$$('fchips');if(!d)return;const on=field()&&take()&&hasPlan();d.classList.toggle('hide',!on);document.body.classList.toggle('hasdock',on);
 if(!on){c.classList.add('hide');return}
 const t=S.tool;const md=(t==='count')?'count':(t==='linear'||t==='route')?'run':'pan';if(FD.mode!=='pan'&&md==='pan'&&t!=='pan')FD.mode='pan';if(md!=='pan')FD.mode=md;
 const inst=window.psInst&&psInst.IN&&psInst.IN.on;
 d.querySelectorAll('[data-fd]').forEach(b=>{const k=b.dataset.fd;b.classList.toggle('on',(k===FD.mode&&!inst)||(k==='inst'&&!!inst))});
 if(FD.mode==='pan'||!hasPlan()){c.classList.add('hide');return}
 const l=chipItems();c.innerHTML=l.map(i=>'<button data-chip="'+esc(i.id)+'" class="'+(i.id===S.item?'on':'')+'"><i style="background:'+psCol(i.color)+'"></i>'+esc(i.name)+'</button>').join('')+'<button data-chip="new">+ New '+(FD.mode==='count'?'count':'run')+' item</button>';c.classList.remove('hide')}
let fieldSeen=false;
function fieldStart(){if(!field()||fieldSeen)return;fieldSeen=true;const sd=$$('side');if(sd&&!sd.classList.contains('hide')&&innerWidth>600){try{$$('hideP').click()}catch(e){}}}

/* 4. sheet list beside the drawing (Office; a tap away in Field) */
const SH={doc:null,on:null,thumbs:{},io:null};
function shWant(){const v=LK('sheets');return v===null?!field():v==='1'}
function sheets(){let L=$$('shL');if(!L){L=document.createElement('div');L.id='shL';L.innerHTML='<div class="shh"><b>Sheets</b><span class="sp"></span><button id="shX" aria-label="Hide sheets">×</button></div><div class="shb"></div>';const m=document.querySelector('main');m.insertBefore(L,m.firstChild);
  L.addEventListener('click',e=>{if(e.target.closest('#shX')){LS('sheets','0');shSync();return}const b=e.target.closest('[data-pg]');if(b){go(+b.dataset.pg);if(innerWidth<900){LS('sheets','0');shSync()}}});
  $$('shB').addEventListener('click',()=>{LS('sheets',shWant()?'0':'1');shSync()})}
 return L}
async function shBuild(L){const b=L.querySelector('.shb');SH.doc=S.doc||S.img;SH.thumbs={};if(SH.io)SH.io.disconnect();b.innerHTML='';const n=S.doc?S.pages:1;let labels=null;try{if(S.doc)labels=await S.doc.getPageLabels()}catch(e){}
 for(let i=1;i<=n;i++){const d=document.createElement('button');d.dataset.pg=i;d.className='sht';d.innerHTML='<canvas width="1" height="1"></canvas><span>'+(labels&&labels[i-1]?esc(labels[i-1]):'Sheet '+i)+'</span>';b.appendChild(d)}
 SH.io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){SH.io.unobserve(en.target);thumb(en.target)}}),{root:null,rootMargin:'300px'});b.querySelectorAll('.sht').forEach(x=>SH.io.observe(x));shMark()}
let tq=Promise.resolve();
function thumb(el){tq=tq.then(async()=>{const doc=SH.doc;if(!doc||doc!==(S.doc||S.img))return;const cv=el.querySelector('canvas'),W=132;
 try{if(S.doc){if(window.psThumbWait&&!(await psThumbWait(el))){setTimeout(()=>{if(SH.io&&doc===SH.doc)SH.io.observe(el)},1500);return}if(doc!==(S.doc||S.img))return;if(window.psThumbPic&&await psThumbPic(+el.dataset.pg,cv,W))return;const pg=await S.doc.getPage(+el.dataset.pg);const v1=pg.getViewport({scale:1}),sc=W/v1.width,vp=pg.getViewport({scale:sc});cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);await pg.render({canvasContext:g,viewport:vp}).promise}
  else{const im=S.img,sc=W/im.naturalWidth;cv.width=W;cv.height=Math.round(im.naturalHeight*sc);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height)}}catch(e){dbg('sheet thumb failed',e&&e.message)}})}
function shMark(){const L=$$('shL');if(!L)return;L.querySelectorAll('.sht').forEach(b=>{const on=+b.dataset.pg===S.page;b.classList.toggle('on',on);if(on&&L.offsetParent)b.scrollIntoView({block:'nearest'})})}
function shSync(){const L=sheets();const on=shWant()&&take()&&hasPlan()&&(S.doc?S.pages>1:false);L.classList.toggle('hide',!on);$$('shB').classList.toggle('on',on);$$('shB').style.display=(S.doc&&S.pages>1)?'':'none';
 if(on&&SH.doc!==(S.doc||S.img))shBuild(L);else if(on)shMark()}

/* 5. crash recovery: where you were, saved status, drawing history */
const RK='psrun';let RUN=null;
function runRec(clean){try{const m=S.key&&/^(takeoff:(?:@[^:]+:)?)(.*):(\d+)$/.exec(S.key);const r={t:Date.now(),clean:clean?1:0,pid:typeof PRJ!=='undefined'?PRJ.cur:'',k:S.key||'',name:m?m[2]:'',size:m?+m[3]:0,page:S.page||1,view:document.body.classList.contains('v-pm')?'pm':document.body.classList.contains('v-asm')?'asm':'take'};localStorage.setItem(RK,JSON.stringify(r))}catch(e){}}
function recover(){let prev=null;try{prev=JSON.parse(localStorage.getItem(RK)||'null')}catch(e){}
 runRec(0);setInterval(()=>{if(!document.hidden)runRec(0)},5000);
 addEventListener('pagehide',()=>runRec(1));document.addEventListener('visibilitychange',()=>runRec(document.hidden?1:0));
 const rl=+sessionStorage.getItem('pullsheet:reloaded')||0;
 if(!prev||prev.clean||Date.now()-prev.t>12*3600e3||Date.now()-rl<20000)return;
 dbg('last session ended without closing',JSON.stringify(prev));
 const b=document.createElement('div');b.id='rcBar';const can=prev.name&&prev.pid===(typeof PRJ!=='undefined'?PRJ.cur:'');
 b.innerHTML='<span><b>Pullsheet closed unexpectedly.</b> Your work up to then was saved.</span>'+(can?'<button id="rcGo" class="on">Reopen '+esc(prev.name)+(prev.page>1?', sheet '+prev.page:'')+'</button>':'')+'<button id="rcX">OK</button>';document.body.appendChild(b);
 b.addEventListener('click',async e=>{if(e.target.id==='rcX'){b.remove();return}if(e.target.id!=='rcGo')return;b.remove();
  try{const l=await fsAll(r=>r.kind==='plan'&&r.pid===prev.pid&&r.name===prev.name&&(!prev.size||r.size===prev.size));if(!l||!l.length){msg('That drawing is not saved on this device. Open it from Plan sets.',true);return}
   await fsOpenPlan(l[0].id);if(prev.page>1&&S.pages>=prev.page)await go(prev.page)}catch(x){msg('Could not reopen: '+x.message,true)}})}
/* saved status next to Done */
function savedTick(ok,k){const s=$$('svS');if(!s)return;if(!ok){s.textContent='Not saved';s.className='tkOnly bad';return}if(k!==S.key)return;const d=new Date();s.textContent='Saved '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});s.className='tkOnly'}
/* drawing history: a copy of the takeoff every few minutes while you work (this device's file storage, last 15 per drawing) */
let HDB=null;function hdb(){if(HDB)return HDB;HDB=new Promise(res=>{try{const q=indexedDB.open('pullsheet-history',1);q.onupgradeneeded=()=>{const st=q.result.createObjectStore('h',{keyPath:'id',autoIncrement:true});st.createIndex('k','k')};q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}catch(e){res(null)}});return HDB}
async function hList(k){const d=await hdb();if(!d)return[];return new Promise(res=>{try{const q=d.transaction('h').objectStore('h').index('k').getAll(k);q.onsuccess=()=>res(q.result||[]);q.onerror=()=>res([])}catch(e){res([])}})}
async function hAdd(k,v,why){const d=await hdb();if(!d)return;const l=await hList(k);if(l.length&&l[l.length-1].v===v)return;
 await new Promise(res=>{try{const t=d.transaction('h','readwrite'),st=t.objectStore('h');st.add({k,v,t:Date.now(),why:why||''});l.slice(0,Math.max(0,l.length+1-15)).forEach(x=>st.delete(x.id));t.oncomplete=t.onerror=t.onabort=()=>res()}catch(e){res()}})}
const HT={};function hTick(k,v){if(!/^takeoff:(@[^:]+:)?.+:\d+$/.test(k))return;const now=Date.now();if(!HT[k]){HT[k]=now;hAdd(k,v,'start');return}if(now-HT[k]<180000)return;HT[k]=now;hAdd(k,v)}
const summ=v=>{try{const d=JSON.parse(v);return (d.meas||[]).length+' marks, '+(d.items||[]).length+' items'+((d.marks||[]).length?', '+d.marks.length+' markups':'')}catch(e){return''}};
async function hDlg(){if(!S.key){msg('Open a drawing first.',true);return}const l=(await hList(S.key)).reverse();let d=$$('hiDlg');if(!d){d=document.createElement('dialog');d.id='hiDlg';d.style.width='min(520px,94vw)';document.body.appendChild(d);
  d.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='hiClose'){d.close();return}const id=+b.dataset.hid;if(!id)return;
   if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again to go back';return}const all=await hList(S.key),r=all.find(x=>x.id===id);if(!r)return;
   const cur=store.get(S.key);if(cur)await hAdd(S.key,cur,'before going back');if(!store.set(S.key,r.v))return;load();renderAll();draw();d.close();msg('Went back to the copy from '+new Date(r.t).toLocaleString()+'. Your copy from just before is in Drawing history too.')})}
 d.innerHTML='<h2 style="margin:0 0 4px">Drawing history</h2><p class="sub" style="margin:0 0 10px">Pullsheet keeps a copy of this drawing\'s takeoff every few minutes while you work, on this device. Going back replaces what is there now (that copy is kept here too).</p>'+
  (l.length?l.map(r=>'<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px solid var(--line)"><div style="flex:1"><b>'+esc(new Date(r.t).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}))+'</b><div class="sub">'+esc(summ(r.v))+(r.why?' · '+esc(r.why):'')+'</div></div><button data-hid="'+r.id+'" style="min-height:44px">Go back to this</button></div>').join(''):'<p class="sub">No copies yet. They start once you change this drawing.</p>')+
  '<div class="bar" style="padding:10px 0 0;border:0;background:none"><span class="sp"></span><button id="hiClose" class="on">Close</button></div>';d.showModal()}

/* hooks */
function hookStore(){if(store.__ps)return;const o=store.set;store.set=function(k,v){const ok=o.call(store,k,v);if(S.key&&k===S.key){savedTick(ok,k);if(ok)hTick(k,v)}else if(!ok)savedTick(false);return ok};store.__ps=1}
function wrap(name,after){const f=window[name];if(typeof f!=='function'||f.__ps)return;const w=function(){const r=f.apply(this,arguments);try{after()}catch(e){}return r};w.__ps=1;window[name]=w}
let rq=0;function sync(){if(rq)return;rq=requestAnimationFrame(()=>{rq=0;dockSync();shSync();fieldStart()})}
function init(){header();side();dock();hookStore();sheets();
 $$('hiB').addEventListener('click',hDlg);
 wrap('renderAll',sync);wrap('panel',sync);wrap('setTool',sync);wrap('pickItem',sync);wrap('showView',sync);
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 addEventListener('resize',sync);recover();sync()}
if(document.readyState==='complete')init();else addEventListener('load',()=>setTimeout(init,0));
window.psLayout={sync,hDlg,hList,dockSync,shSync,FD};
})();
