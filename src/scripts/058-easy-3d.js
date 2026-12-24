/* ===== Easier 3D conduit tool (beta09, test copy): Simple mode that hides advanced options, a "what to do next"
   guide strip with big buttons, remembered size and type for new runs, supports placed automatically at code
   spacing on new runs, "Run conduit from here" on equipment, and a short "next steps" card on a selected run.
   Independently written for Pullsheet. Hooks: psCAD.built / after / side, ps3D.PICK, window.psNewRun. ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id),LS='ps3d:easy';
const E={tab:'bend',menuMore:false,get full(){return localStorage.getItem(LS+':full')==='1'},set full(v){localStorage.setItem(LS+':full',v?'1':'0')},
 get low(){return localStorage.getItem(LS+':low')!=='0'},
 get autoSup(){return localStorage.getItem(LS+':autosup')!=='0'},set autoSup(v){localStorage.setItem(LS+':autosup',v?'1':'0')},more:false,adv:false,eq:false,menu:false,secs:new Set(),
 get ws(){return localStorage.getItem(LS+':ws')||'sel'},set ws(v){localStorage.setItem(LS+':ws',v)}};
const css=document.createElement('style');css.textContent=
 '#r3guide{position:absolute;left:10px;right:10px;top:10px;z-index:6;display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#fff;border:2px solid #1d6fd6;border-radius:12px;padding:8px 12px;box-shadow:0 4px 14px rgba(0,0,0,.12);font:600 16px/1.3 system-ui;color:#1d252c}'+
 '#r3guide .st{background:#1d6fd6;color:#fff;border-radius:999px;padding:3px 10px;font-size:13px;white-space:nowrap}#r3guide .tx{flex:1;min-width:220px}#r3guide .ok{color:#2b8a3e}#r3guide .bad{color:#c1121f}#r3guide .wn{color:#b26b00}'+
 '#r3guide{pointer-events:none}#r3guide button{min-height:44px;font-size:15px;pointer-events:auto}#r3guide button.pri{background:#1d6fd6;color:#fff;border-color:#1557a8}'+
 '#r3v.r3g .r3tip{top:84px!important}'+
 '#r3v [data-ez].on{background:#1d6fd6;color:#fff;border-color:#1557a8}'+'#r3v .r3add button.pri{background:#1d6fd6;color:#fff;border-color:#1557a8;font-weight:700}'+
 '#r3v.r3simple .r3add button.adv{display:none}#r3v.r3simple.r3eqon.r3moreon .r3add button.adv{display:inline-flex}'+
'#r3v.r3simple button{min-height:52px;font-size:17px;border-radius:12px;align-items:center;justify-content:center}#r3v.r3simple .r3f input,#r3v.r3simple .r3f select{min-height:52px;font-size:17px}#r3v.r3simple #r3p h3{font-size:17px}#r3v.r3simple #r3p{padding:10px 14px 20px}'+
'#r3v.r3simple .r3cad,#r3v.r3simple .r3tabs,#r3v.r3simple .r3top [data-r3a="vfront"],#r3v.r3simple .r3top [data-r3a="vside"],#r3v.r3simple .r3top [data-r3a="viso"],#r3v.r3simple .r3top [data-r3a="ws"],#r3v.r3simple .r3top [data-easy="mode"]{display:none}'+
'#r3v.r3simple .r3seg [data-r3a="vtop"]{border-radius:0 12px 12px 0}#r3v.r3simple.r3nosel .r3side{display:none}#r3v .r3top [data-easy="menu"]{display:inline-flex;margin-left:auto;font-weight:700}'+
'#r3v.r3simple .r3add>.sub,#r3v.r3simple .r3add button[data-r3add],#r3v.r3simple .r3add [data-easy="more"],#r3v.r3simple .r3add [data-r3a="door"]{display:none}#r3v.r3simple.r3eqon .r3add button[data-r3add]:not(.adv),#r3v.r3simple.r3eqon .r3add [data-easy="more"],#r3v.r3simple.r3eqon .r3add [data-r3a="door"]{display:inline-flex}#r3v .r3add [data-easy="eq"]{display:none}#r3v.r3simple .r3add [data-easy="eq"]{display:inline-flex}#r3v.r3simple .r3add{left:12px;right:auto;max-width:calc(100% - 24px)}'+
'#r3menu{position:absolute;right:10px;z-index:30;background:#fff;border:2px solid #1d6fd6;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.22);padding:10px 12px;width:340px;max-width:92vw;max-height:80vh;overflow:auto}#r3menu p{margin:8px 2px 4px;font:700 13px system-ui;color:#5c6670;text-transform:uppercase;letter-spacing:.04em}#r3menu .g{display:grid;grid-template-columns:1fr 1fr;gap:8px}#r3menu button{min-height:52px;font-size:16px;border-radius:12px}#r3menu button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}#r3menu button.w{grid-column:1/-1}'+
'#r3v details.r3sec{border:1px solid var(--line);border-radius:12px;margin:8px 0;background:#fff}#r3v details.r3sec>summary{min-height:52px;display:flex;align-items:center;padding:0 12px;font:700 17px system-ui;cursor:pointer;list-style:none}#r3v details.r3sec>summary::after{content:"›";margin-left:auto;font-size:24px;color:#8a949c;transition:transform .15s}#r3v details.r3sec[open]>summary::after{transform:rotate(90deg)}#r3v details.r3sec>.b{padding:0 12px 10px}#r3v details.r3sec h3{display:none}'+
'#r3guide .tx{min-width:120px}#r3v .r3easy .r3row{margin-top:8px}#r3v.r3simple #r3p .r3x{width:100%;margin-bottom:6px}'+
 '#r3v.r3simple .r3cad [data-cad="ortho"],#r3v.r3simple .r3cad [data-cad="hide"],#r3v.r3simple .r3cad [data-cad="iso"],#r3v.r3simple .r3cad [data-cad="layers"],#r3v.r3simple .r3cad [data-cad="section"]{display:none}'+
 '#r3v .r3easy{border:2px solid #1d6fd6;border-radius:12px;padding:10px 12px;margin:0 0 10px;background:#f4f8fe}#r3v .r3easy b{font-size:16px}#r3v .r3easy .ln{display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap}'+
 '#r3v .ezp i,#r3guide .ezp i{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:6px;vertical-align:-2px}#r3v .r3col{display:flex;flex-direction:column;gap:6px;margin:6px 0}#r3v .r3col .ezp{justify-content:flex-start;text-align:left}#r3v .ezp.on{background:#e7f0fc;border-color:#1d6fd6;font-weight:700}#r3guide .ezp{max-width:240px}'+
 '#r3v details.r3more{border:1px solid var(--line);border-radius:10px;padding:6px 10px;margin-top:10px}#r3v details.r3more>summary{font-weight:700;cursor:pointer;min-height:40px;display:flex;align-items:center}';
document.head.appendChild(css);
const ADV=['beam','col','pad','other','recep','sw','light','rack','sleeve','keepout'];
const nm=o=>o?(o.name||(P().TYPES[o.type]||{}).n||'item'):'';
/* ---- defaults for new runs: last size and type used; supports at code spacing ---- */
function last(){try{return JSON.parse(localStorage.getItem(LS+':last')||'{}')}catch(x){return{}}}
window.psNewRun=function(run,r,drawn){const L=last();if(L.size&&P().SIZES.includes(L.size))run.size=L.size;if(L.t&&P().CT[L.t])run.t=L.t;try{if(window.psKOApply)psKOApply(run,r);if(!run.bk){['a','b'].forEach(en=>{if(run[en]&&!(en==='a'&&run.ako))land(run,en,r,'auto',true)});if(!drawn&&E.low){if(!planNew(run,r))setLow(run,r,run.ako?'a':undefined)}}}catch(x){console.warn(x)}
 if(!drawn&&E.autoSup&&!run.bk){run.supt='strap';P().autoSupRun(run,run.supt)}};
document.addEventListener('change',ev=>{const t=ev.target;if(!$$('r3v')||!t.dataset)return;const k=t.dataset.r3f;if(k==='u.size'||k==='u.t'){const L=last();L[k==='u.size'?'size':'t']=t.value;localStorage.setItem(LS+':last',JSON.stringify(L));
  setTimeout(()=>{const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(run&&run.supt&&(run.sup||[]).length){ps.autoSupRun(run,run.supt);ps.save();ps.scene();ps.side()}},0)}});
/* ---- simple mode on the toolbars ---- */
function decorate(){const v=$$('r3v');if(!v)return;v.classList.toggle('r3simple',!E.full);v.classList.toggle('r3moreon',E.more);v.classList.add('r3g');
 const add=v.querySelector('.r3add');if(add&&!add.dataset.easy){add.dataset.easy=1;const rb=add.querySelector('[data-r3a="run"]');if(rb){rb.classList.add('pri');rb.textContent='＋ Conduit run';add.insertBefore(rb,add.children[1])}
  ADV.forEach(k=>{const b=add.querySelector('[data-r3add="'+k+'"]');if(b)b.classList.add('adv')});const m=document.createElement('button');m.dataset.easy='more';m.className='easymore';add.appendChild(m)}
 if(add&&!add.querySelector('[data-easy="eq"]')){const q=document.createElement('button');q.dataset.easy='eq';const rb=add.querySelector('[data-r3a="run"]');add.insertBefore(q,rb?rb.nextSibling:add.firstChild)}
 const eqb=add&&add.querySelector('[data-easy="eq"]');if(eqb)eqb.textContent=E.eq?'✕ Close':'＋ Equipment';v.classList.toggle('r3eqon',E.eq);
 const m=add&&add.querySelector('[data-easy="more"]');if(m){m.textContent=E.more?'Fewer':'More…';m.style.display=E.full?'none':''}
 const top=v.querySelector('.r3top');if(top&&!top.querySelector('[data-easy="mode"]')){const b=document.createElement('button');b.dataset.easy='mode';top.insertBefore(b,top.querySelector('[data-r3a="undo"]'))}
 if(top&&!top.querySelector('[data-easy="menu"]')){const b=document.createElement('button');b.dataset.easy='menu';b.textContent='☰ Menu';top.appendChild(b)}
 {const ps=P();v.classList.toggle('r3nosel',!E.full&&ps.SIDE==='sel'&&!ps.SEL)}menuDraw(v);
 const mb=top&&top.querySelector('[data-easy="mode"]');if(mb){mb.textContent=E.full?'Simple view':'Show all tools';mb.title='Switch between Simple (main tools only) and all tools'}
 let g=$$('r3guide');const host=v.querySelector('.r3cv');if(!g&&host){g=document.createElement('div');g.id='r3guide';host.appendChild(g)}if(g)guide(g)}
/* ---------- one menu for everything that is not the current step ---------- */
function menuDraw(v,force){let m=$$('r3menu');if(!E.menu){if(m)m.remove();return}const top=v.querySelector('.r3top');m&&(m.style.top=((top?top.offsetHeight:60)+6)+'px');if(m&&!force)return;if(!m){m=document.createElement('div');m.id='r3menu';v.appendChild(m)}m.style.top=((top?top.offsetHeight:60)+6)+'px';
 const ps=P(),B=(k,l,on,w)=>'<button data-easym="'+k+'"'+(on||w?' class="'+(on?'on ':'')+(w?'w':'')+'"':'')+'>'+l+'</button>',vk=ps.V&&ps.V.vk,ws=E.ws;
 m.innerHTML='<div class="g">'+B('nec','Code check',ps.SIDE==='nec')+B('mat','Material list',ps.SIDE==='mat')+B('measure','Measure',ps.TOOL==='measure')+B('fit','Fit to screen')+'</div>'+
  '<button data-easym="menumore" class="w mm">'+(E.menuMore?'▴ Fewer options':'▾ More options')+'</button>'+
  (E.menuMore?(window.psMenuTop?psMenuTop():'')+'<p>Look at it from</p><div class="g">'+B('vfront','Front',vk==='front')+B('vside','Side',vk==='side')+B('viso','Iso',vk==='iso')+'</div>'+
  '<p>Working space (clear space in front of panels)</p><div class="g">'+B('ws:sel','Picked item only',ws==='sel')+B('ws:all','All equipment',ws==='all')+B('ws:off','Hide',ws==='off')+'</div>'+
  (window.psMenuX?psMenuX():'')+'<p>Room</p><div class="g">'+B('room','Room size and walls',ps.SIDE==='room')+B('tools','Room tools',ps.SIDE==='tools')+B('full',E.full?'Simple view':'Show all tools (advanced)',0,1)+'</div>':'')}
window.psWSShow=function(o,r){if(E.full)return true;const ws=E.ws;if(ws==='all')return true;if(ws==='off')return false;const ps=P(),s=ps.SEL;if(!s)return false;if(o.id===s)return true;try{const L=ps.lineup(o,r);if(L&&L.some(p=>p.id===s))return true}catch(x){}return false};
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-easym]');const v=$$('r3v');if(!v)return;
 if(!b){if(E.menu&&!ev.target.closest('#r3menu')&&!ev.target.closest('[data-easy="menu"]')){E.menu=false;decorate()}return}ev.preventDefault();ev.stopPropagation();const ps=P(),k=b.dataset.easym,cl=sel=>{const x=v.querySelector(sel);if(x)x.click()};const keep=/^(vp:|find:)/.test(k)&&window.psMenuAct?null:0;E.menu=false;
 if(k==='menumore'){E.menuMore=!E.menuMore;E.menu=true;menuDraw(v,true);decorate();return}
 if(/^vp:|^find:|^by:|^xray$|^tags$|^grid$/.test(k)&&window.psMenuAct){const res=psMenuAct(k,b);if(res==='redraw'){E.menu=true;menuDraw(v,true)}decorate();return}
 if(/^v/.test(k))cl('[data-r3a="'+k+'"]');else if(k==='fit')cl('[data-cad="fit"]');else if(k==='measure')cl('[data-cad="measure"]');else if(k==='tools')cl('[data-cad="tools"]');
 else if(k==='nec'||k==='mat'||k==='room')cl('[data-r3s="'+k+'"]');else if(k==='full'){E.full=!E.full;ps.side()}else if(/^ws:/.test(k)){E.ws=k.slice(3);ps.scene()}decorate()},true);
/* ---- the guide strip: one sentence for the next tap, plus big buttons ---- */
function issues(run,r){try{return P().check(r).filter(x=>x.id===run.id&&(x.st==='bad'||x.st==='chk'))}catch(x){return[]}}
function guide(g){const ps=P(),r=ps.room();if(!r){g.innerHTML='';return}const T=ps.TOOL,sel=ps.SEL,o=sel&&ps.obj(sel),run=sel&&r.runs.find(x=>x.id===sel);let st='',tx='',bt='';
 const B=(k,l,pri)=>'<button data-easy="'+k+'"'+(pri?' class="pri"':'')+'>'+l+'</button>';
 {const X=!T&&window.psGuideX&&psGuideX(B,o,r);if(X){g.innerHTML='<span class="st">'+X.st+'</span><span class="tx">'+X.tx+'</span>'+X.bt;return}}
 if(T==='run'||(!T&&/Drag it to move|Tap where the run starts|Now tap where it goes/.test(($$('r3tip')||{}).textContent||'')))ps.tip('');if(T==='run'&&!ps.PICK){st='Step 1 of 2';tx='Tap the panel or box where the run <b>starts</b>.';bt=B('cancel','Cancel')}
 else if(T==='run'){st='Step 2 of 2';tx='From <b>'+ps.esc(nm(ps.obj(ps.PICK)))+'</b>: now tap the panel or box it <b>goes to</b>. Route, bends'+(E.autoSup?' and supports':'')+' are worked out for you.';bt=B('drawown','Draw the path myself')+B('cancel','Cancel')}
 else if(T==='pen'||T==='path'){st='Drawing';tx='Pull the arrows to lay the pipe. Tap a green target to line it up and land.';bt=B('cancel','Stop')}
 else if(T==='measure'){st='Measure';tx='Tap two points to measure between them.';bt=B('cancel','Done')}
 else if(T==='slot'){st='Knockout';tx='Tap the exact spot on the box.';bt=B('cancel','Cancel')}
 else if(T){st='Tool on';tx='Follow the note on screen.';bt=B('cancel','Stop')}
 else if(run&&run.pc){const G=pcLegs(run,r);st='Piece by piece';tx='Now heading <b>'+(G?headTxt(G.h):'')+'</b>. Add the next straight or bend on the right.';bt=B('desel','Done')}
 else if(run&&SHOW&&SHOW.run===run.id){const L=plans(run,r),cur=curPlan(run,r);st='Check the path';tx=(cur?'<b>'+ps.esc(cur.n)+'</b>. ':'')+'Dashed lines are other ways:';
  bt=L.filter(c=>!cur||c.k!==cur.k).slice(0,2).map(c=>'<button data-ezp="'+c.k+'" class="ezp"><i style="background:'+c.col+'"></i>'+ps.esc(c.n)+'</button>').join('')+'<button data-ezp="keep" class="pri">Looks right</button>'}
 else if(run){const gg=ps.route(run,r),I=issues(run,r),ns=(run.sup||[]).length,bad=I.filter(x=>x.st==='bad').length;
  st=window.psTag?'Run '+ps.esc(psTag(run,r)):'Run '+(r.runs.indexOf(run)+1);tx=ps.esc((run.size||'3/4"')+' '+(run.t||'EMT'))+(gg?', '+ps.ftin(gg.len)+', '+gg.degs.length+' bend'+(gg.degs.length===1?'':'s'):'')+' · '+(ns?'<span class="ok">✓ '+ns+' supports</span>':'<span class="wn">no supports yet</span>')+' · '+(bad?'<span class="bad">'+bad+' code problem'+(bad===1?'':'s')+'</span>':I.length?'<span class="wn">'+I.length+' to check</span>':'<span class="ok">✓ code check</span>');
  bt=(ns?'':B('sup','Add supports',1))+(I.length?B('nec','See code check'):'')+B('desel','Done')}
 else if(o){const live=(ps.TYPES[o.type]||{}).live||o.type==='jbox';st=ps.esc((ps.TYPES[o.type]||{}).n||'Item');tx='Drag it to move it.'+(window.psWhere&&psWhere(o,r)?' <span class="sub">'+ps.esc(psWhere(o,r))+'</span>':'');bt=(live?B('ko','Knockouts',1)+B('runfrom','＋ Run from here')+'<button data-pc="new">Piece by piece</button>':'')+B('desel','Done')}
 else if(!r.objs.length){st='Start';tx='Tap <b>＋ Equipment</b> below to add the panel and boxes.'}
 else if(!r.runs.length){st='Next';tx='Tap <b>＋ Conduit run</b> below, then the panel, then the box it goes to.'}
 else{st='Ready';tx='Tap a run or equipment to change it.'}
 g.innerHTML='<span class="st">'+st+'</span><span class="tx">'+tx+'</span>'+bt}
/* ---- selected run: short "next steps" card on top, advanced cards folded under "More options" ---- */
const KEEP=['Build it piece by piece','Where it leaves and lands','Conduit run','Path','Supports','Circuits in this run','Wires (THHN, for fill)','Next steps','Field status'];
const ORDER=['Where it leaves and lands','Connectors','Supports','Wires (THHN, for fill)','Circuits in this run','Pulling tension','Change all runs like this','Bends and route','Field status','Path','Build it piece by piece'];
function sec(t,body){return '<details class="r3sec" data-sec="'+P().esc(t)+'"'+(E.secs.has(t)?' open':'')+'><summary>'+P().esc(t)+'</summary><div class="b">'+body+'</div></details>'}
function split(h){const i0=h.indexOf('<h3>');if(i0<0)return{head:h,parts:[]};return{head:h.slice(0,i0),parts:h.slice(i0).split(/(?=<h3>)/).map(p=>({t:(p.match(/^<h3>([^<]*)<\/h3>/)||[])[1]||'',h:p}))}}
function fold(h,run,r){const ps=P(),S=split(h);if(!S.parts.length)return h;const tp=document.createElement('template');let lead='',top='';
 const cr=S.parts.find(p=>p.t==='Conduit run');if(cr){tp.innerHTML=cr.h;const c=tp.content,q=n=>{const x=c.querySelector('[data-r3f="'+n+'"]');return x&&x.closest('label')},a=q('u.size'),b=q('u.t'),sub=c.querySelector('p.sub');
  lead='<div class="r3easy"><b>'+(sub?sub.innerHTML:'Conduit run')+'</b><div class="r3row">'+(a?a.outerHTML:'')+(b?b.outerHTML:'')+(window.psTagInput?psTagInput(run,r):'')+'</div>'+(window.psCktQuick?psCktQuick(run,r):'')+'</div>';[a,b,sub].forEach(x=>x&&x.remove());const h3=c.querySelector('h3');if(h3)h3.remove();cr.t='Bends and route';cr.h=tp.innerHTML}
 const pc=run.pc&&S.parts.find(p=>p.t==='Build it piece by piece');if(pc)top=pc.h;
 const bl=S.parts.find(p=>p.t==='Bend list'),rest=S.parts.filter(p=>p!==pc&&p!==bl&&p.t!=='Next steps'),rk=t=>{const i=ORDER.indexOf(t);return i<0?99:i};rest.sort((x,y)=>rk(x.t)-rk(y.t));
 const pcd=planCard(run,r),T=[];if(bl)T.push(['bend','Bend list']);if(pcd)T.push(['way','Which way']);if(rest.length)T.push(['more','More']);let tab=E.tab;if(!T.some(t=>t[0]===tab))tab=T.length?T[0][0]:'';
 const bar=T.length>1?'<div class="r3rtabs">'+T.map(([k,l])=>'<button data-easytab="'+k+'"'+(k===tab?' class="on"':'')+'>'+l+'</button>').join('')+'</div>':'';
 const body=tab==='bend'?'<div class="r3tab" data-tab="bend">'+bl.h.replace(/^<h3>[^<]*<\/h3>/,'')+'</div>':tab==='way'?'<div class="r3tab" data-tab="way">'+pcd+'</div>':tab==='more'?'<div class="r3tab" data-tab="more">'+rest.map(p=>sec(p.t,p.h.replace(/^<h3>[^<]*<\/h3>/,''))).join('')+'</div>':'';
 return S.head+top+lead+bar+body}
function more(parts,label){if(!parts.length)return'';return '<details class="r3more"'+(E.adv?' open':'')+' data-easy-det="1"><summary>'+label+'</summary>'+parts.map(p=>sec(p.t,p.h.replace(/^<h3>[^<]*<\/h3>/,''))).join('')+'</details>'}
const KEEPO=['o.name','o.w','o.d','o.h','o.y'];
function foldObj(h,o){const S=split(h);if(!S.parts.length)return h;const tp=document.createElement('template');tp.innerHTML=S.parts[0].h;const c=tp.content;let ex='';
 c.querySelectorAll('label.r3f').forEach(l=>{const f=l.querySelector('[data-r3f]');if(f&&!KEEPO.includes(f.dataset.r3f)){ex+=l.outerHTML;l.remove()}});c.querySelectorAll('p.sub').forEach(p=>{ex+=p.outerHTML;p.remove()});
 c.querySelectorAll('.r3row').forEach(r=>{if(!r.children.length)r.remove()});const cards=[];[...c.children].filter(x=>x.classList.contains('r3card')).forEach(d=>{const b=d.querySelector('b'),t=b?b.textContent:'More';if(b)b.remove();cards.push({t,h:'<h3>x</h3>'+d.innerHTML});d.remove()});const rest=(ex?[{t:'Exact position and electrical',h:'<h3>x</h3><div class="r3row" style="flex-wrap:wrap">'+ex+'</div>'}]:[]).concat(cards).concat(S.parts.slice(1));
 return S.head+tp.innerHTML+more(rest,'More for this '+(((P().TYPES[o.type]||{}).n)||'item').toLowerCase())}
function sideX(sd,x){const ps=P();if(E.full||sd==='sel')return x;return '<button data-easy="sidex" class="r3x">✕ Close this list</button>'+x}
function hook(){const C=window.psCAD;if(!C||C._easy)return false;C._easy=1;
 const b0=C.built;C.built=function(cv){const x=b0.apply(this,arguments);try{decorate()}catch(e){console.warn(e)}return x};
 const a0=C.after;C.after=function(g,r){const x=a0.apply(this,arguments);try{drawShow(g,r)}catch(e){console.warn(e)}try{decorate()}catch(e){console.warn(e)}return x};
 const s0=C.side;C.side=function(sd,r,h){let x=s0.apply(this,arguments);try{const ps=P(),run=sd==='sel'&&r.runs.find(q=>q.id===ps.SEL),o=sd==='sel'&&!run&&ps.SEL&&ps.obj(ps.SEL);if(run&&!E.full)x=fold(x,run,r);else if(o&&!E.full)x=foldObj(x,o);x=sideX(sd,x);setTimeout(decorate,0)}catch(e){console.warn(e)}return x};return true}
if(!hook())addEventListener('load',hook);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-r3add]');if(b&&E.eq){E.eq=false;E.more=false;setTimeout(decorate,0)}});
document.addEventListener('toggle',ev=>{const d=ev.target;if(d&&d.dataset&&d.dataset.easyDet)E.adv=d.open;if(d&&d.dataset&&d.dataset.sec){if(d.dataset.sec==='Bend list'){if(d.open)E.secs.delete('Bend list:closed');else E.secs.add('Bend list:closed')}else if(d.open)E.secs.add(d.dataset.sec);else E.secs.delete(d.dataset.sec)}},true);
function stopTool(){const ps=P();if(window.psKOClear)psKOClear();if(ps.TOOL==='pen'){ps.penCancel();return}if(ps.TOOL)document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));else{ps.SEL=null;ps.scene();ps.side()}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-easy]');if(!b||!$$('r3v'))return;const k=b.dataset.easy,ps=P(),r=ps.room();if(k==='det'||!r)return;ev.preventDefault();
 if(k==='mode'){E.full=!E.full;ps.side();decorate();return}
 if(k==='more'){E.more=!E.more;decorate();return}
 if(k==='menu'){E.menu=!E.menu;decorate();return}
 if(k==='eq'){E.eq=!E.eq;E.more=false;decorate();return}
 if(k==='sidex'){ps.SIDE='sel';ps.side();decorate();return}
 if(k==='cancel'){stopTool();decorate();return}
 if(k==='desel'){ps.SEL=null;ps.scene();ps.side();decorate();return}
 if(k==='runbtn'){const x=document.querySelector('#r3v [data-r3a="run"]');if(x)x.click();setTimeout(decorate,0);return}
 if(k==='runfrom'){const o=ps.obj(ps.SEL);if(!o)return;ps.TOOL='run';ps.PICK=o.id;ps.tip('');decorate();return}
 if(k==='drawown'){const x=document.querySelector('#r3v [data-r3a="pennew"]');if(x){x.click()}else ps.tip('Tap "Draw it in 3D" on the right.');setTimeout(decorate,0);return}
 if(k==='sup'){const run=r.runs.find(x=>x.id===ps.SEL);if(!run)return;ps.snap();run.supt=run.supt||'strap';ps.autoSupRun(run,run.supt);ps.save();ps.scene();ps.side();decorate();return}
 if(k==='nec'){ps.SIDE='nec';ps.side();decorate();return}},true);
/* keep the strip in step with taps that change the tool without redrawing the scene */
document.addEventListener('pointerup',()=>{if($$('r3v'))setTimeout(decorate,30)},true);
/* ---------- where a run leaves and lands: face, across, front-to-back, height; lined up at locknut spacing ---------- */
const LN=run=>{try{return psCE.locknut(run.size||'3/4"')}catch(x){return((P().OD[run.size||'3/4"']||1)*1.6)}};
const R4=v=>Math.round(v*4)/4;
function endInfo(run,en){const ps=P(),o=run[en]&&ps.obj(run[en]);if(!o)return null;const f=run[en+'f']||'top',side=f==='left'||f==='right';return{o,f,side,W:side?o.d:o.w,off:+run[en+'o']||0,dn:run[en+'dn']!=null?+run[en+'dn']:6,bk:run[en+'d']}}
function others(run,en,r){const I=endInfo(run,en);return r.runs.filter(x=>x!==run&&x.id!==run.id&&!x.bk).flatMap(x=>['a','b'].filter(e2=>x[e2]===I.o.id&&(x[e2+'f']||'top')===I.f).map(e2=>({run:x,o:+x[e2+'o']||0,ln:LN(x),bk:x[e2+'d'],dn:x[e2+'dn']!=null?+x[e2+'dn']:6})))}
/* anchor: 'left' | 'center' | 'right' | 'auto' (the end nearest where the run heads) | a number (wanted offset) */
function land(run,en,r,anchor,fresh){const ps=P(),I=endInfo(run,en);if(!I)return false;const ln=LN(run),lim=Math.floor((I.W/2-ln/2-.5)*4)/4;if(lim<0){run[en+'o']=0;return true}
 if(fresh&&!I.side&&I.f!=='back'&&run[en+'d']==null&&I.o.d>=4)run[en+'d']=R4(Math.min(I.o.d/2,ln/2+.75));
 let want=0;if(typeof anchor==='number')want=anchor;else if(anchor==='left')want=-lim;else if(anchor==='right')want=lim;
 else if(anchor==='auto'){const oth=ps.obj(run[en==='a'?'b':'a']);if(oth&&!I.side){const X=ps.axes(I.o),dx=(oth.x-I.o.x)*X.Rt[0]+(oth.z-I.o.z)*X.Rt[2];want=Math.abs(dx)<I.W/2?0:dx>0?lim:-lim}else if(I.side)want=-lim}
 const row=t=>I.side||I.f==='back'||t.bk==null||run[en+'d']==null||Math.abs((+t.bk)-(+run[en+'d']))<(t.ln+ln)/2;
 want=R4(Math.max(-lim,Math.min(lim,want)));const T=others(run,en,r).filter(row),free=o=>Math.abs(o)<=lim+1e-6&&T.every(t=>Math.abs(t.o-o)>=(t.ln+ln)/2+.25-1e-6);
 let best=null;for(let k=0;k<=Math.ceil(lim*8)+2&&best==null;k++){const d=k*.25;[want+d,want-d].forEach(o=>{if(best==null&&free(o))best=o})}
 if(best==null){run[en+'o']=R4(Math.max(-lim,Math.min(lim,want)));return false}run[en+'o']=R4(best);return true}
const FN={top:'Top',bottom:'Bottom',left:'Left side',right:'Right side',back:'Back'};
function hRow(en,I,B){const ps=P();return '<p class="sub" style="margin:6px 0 2px">Height on the '+(I.f==='back'?'back':'side')+'</p><div class="r3row" style="flex-wrap:wrap">'+B('h:top','Near the top')+B('h:mid','Middle')+B('h:bot','Near the bottom')+'<label class="sub r3f">Down from the top<input data-ezf="'+en+':h" value="'+ps.esc(ps.ftin(I.dn))+'"></label></div>'}
function landCard(run,r){const ps=P();let h='<h3>Where it leaves and lands</h3><p class="sub">Pick the face, then where on it. Conduits line up at locknut spacing next to the ones already there. Left and right are as you face the front.</p>'+(E.full?planCard(run,r):'');
 ['a','b'].forEach(en=>{const I=endInfo(run,en);if(!I)return;const B=(k,l,on)=>'<button data-ez="'+en+':'+k+'"'+(on?' class="on"':'')+'>'+l+'</button>';
  h+='<div class="r3card" style="cursor:default"><b>'+(en==='a'?'Leaves ':'Lands on ')+ps.esc(I.o.name||(ps.TYPES[I.o.type]||{}).n||'')+'</b><div class="r3row" style="flex-wrap:wrap">'+Object.keys(FN).map(f=>B('f:'+f,FN[f],I.f===f)).join('')+'</div>';
  if(!I.side){h+='<p class="sub" style="margin:6px 0 2px">Across</p><div class="r3row" style="flex-wrap:wrap">'+B('x:left','Left end')+B('x:center','Center')+B('x:right','Right end')+'<label class="sub r3f">From the left edge<input data-ezf="'+en+':x" value="'+ps.esc(ps.ftin(I.W/2+I.off))+'"></label></div>';
   if(I.f!=='back'){const bk=I.bk!=null&&I.bk!==''?+I.bk:I.o.d/2;h+='<p class="sub" style="margin:6px 0 2px">Front to back</p><div class="r3row" style="flex-wrap:wrap">'+B('d:back','Near the back (wall)')+B('d:mid','Middle')+B('d:front','Near the front')+'<label class="sub r3f">From the back<input data-ezf="'+en+':d" value="'+ps.esc(ps.ftin(bk))+'"></label></div>'}
   else h+=hRow(en,I,B)}
  else h+='<p class="sub" style="margin:6px 0 2px">Front to back</p><div class="r3row" style="flex-wrap:wrap">'+B('x:left','Near the back (wall)')+B('x:center','Middle')+B('x:right','Near the front')+'<label class="sub r3f">From the back<input data-ezf="'+en+':x" value="'+ps.esc(ps.ftin(I.W/2+I.off))+'"></label></div>'+hRow(en,I,B);
  h+='<div class="r3row">'+B('next','Line it up next to the others')+'<button data-cad="slot" data-end="'+en+'">Tap the exact spot</button></div></div>'});return h+hgtCard(run,r)}
function ezAct(run,r,en,k,v){const ps=P(),I=endInfo(run,en);if(!I)return;const ln=LN(run);ps.snap();if(en==='a'&&run.ako)delete run.ako;
 if(k==='f'){run[en+'f']=v;if(v==='back'||v==='left'||v==='right'){delete run[en+'d'];if(run[en+'dn']==null)run[en+'dn']=R4(Math.min(6,I.o.h/2))}else if(run[en+'d']==null&&I.o.d>=4)run[en+'d']=R4(Math.min(I.o.d/2,ln/2+.75));land(run,en,r,'auto')}
 else if(k==='x')land(run,en,r,v==='center'?0:v);
 else if(k==='d')run[en+'d']=R4(v==='back'?Math.min(I.o.d/2,ln/2+.75):v==='front'?Math.max(I.o.d/2,I.o.d-ln/2-.75):I.o.d/2);
 else if(k==='h')run[en+'dn']=R4(v==='top'?Math.min(I.o.h/2,ln/2+2):v==='bot'?Math.max(I.o.h/2,I.o.h-ln/2-2):I.o.h/2);
 else if(k==='next')land(run,en,r,I.off);
 if(run.ea)setLow(run,r,(k==='f'||k==='h')?en:null);if(run.supt&&(run.sup||[]).length)ps.autoSupRun(run,run.supt);ps.save();ps.scene();ps.side()}
(window.psCADrun=window.psCADrun||[]).unshift((run,r)=>run.bk?'':landCard(run,r));
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ez]');if(!b||!$$('r3v'))return;ev.preventDefault();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;const q=b.dataset.ez.split(':');ezAct(run,r,q[0],q[1],q[2])},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.ezf||!$$('r3v'))return;ev.stopImmediatePropagation();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;const q=t.dataset.ezf.split(':'),en=q[0],k=q[1],I=endInfo(run,en);if(!I)return;
 const x=ps.parseIn(ps.ftNum(t.value),null);if(x==null){ps.side();return}const ln=LN(run);ps.snap();
 if(k==='x'){const lim=I.W/2-ln/2-.5;run[en+'o']=R4(Math.max(-lim,Math.min(lim,x-I.W/2)))}else if(k==='d')run[en+'d']=R4(Math.max(ln/2,Math.min(I.o.d-ln/2,x)));else if(k==='h')run[en+'dn']=R4(Math.max(ln/2,Math.min(I.o.h-ln/2,x)));ps.save();ps.scene();ps.side()},true);
/* ---------- run height: just above the boxes (default for new runs), straight across, near the ceiling, under the floor ---------- */
function lowE(run,r){const ps=P(),A=ps.obj(run.a),B=run.b&&ps.obj(run.b);if(!A)return null;const af=run.af||'top',bf=run.bf||'top';
 const Rb=(()=>{try{return ps.radOf(run)}catch(x){return 6}})();if(af==='bottom'&&(!B||bf==='bottom')){if(!B)return -12;const Eb=Math.min(A.y,B.y)-Rb-2;return Eb<Rb+2?-12:Math.round(Eb*4)/4}if(B&&(af==='bottom'||bf==='bottom')){const L=bf==='bottom'?B:A,Eb=L.y-Rb-2;return Eb<Rb+2?-12:Math.round(Eb*4)/4}
 const R=(()=>{try{return ps.radOf(run)}catch(x){return 6}})(),ex=(o,f,off,dn,bk)=>{const q=ps.facePt(o,f,off,dn,bk);return f==='top'?q.p[1]+R+2:q.p[1]};
 const ta=ex(A,af,run.ao,run.adn,run.ad);if(!B)return Math.min(r.h-2,ta);const tb=ex(B,bf,run.bo,run.bdn,run.bd);
 if(ps.OUTF(af)&&ps.OUTF(bf)&&Math.abs(ta-tb)<1)return Math.round(ta*4)/4;
 return Math.round(Math.min(r.h-2,Math.max(ta,tb,(af==='bottom'||bf==='bottom')?Math.max(A.y+A.h,B.y+B.h)+6:0))*4)/4}
function fixFaces(run,r,changed){const ps=P();const A=ps.obj(run.a),B=run.b&&ps.obj(run.b);if(!A||!B)return;['a','b'].forEach(en=>{const ot=en==='a'?'b':'a',f=run[en+'f']||'top';if(en===changed||(run[ot+'f']||'top')!=='bottom'||!(f==='top'||f==='left'||f==='right'))return;const o=en==='a'?A:B,q=en==='a'?B:A,E=lowE(run,r);if(E==null)return;
  if(E<0){run[en+'f']='bottom';delete run[en+'dn'];land(run,en,r,'auto',true);return}if(f==='top'&&o.y+o.h<=E+.5)return;const ln=LN(run),dn=R4(Math.max(ln/2+1,Math.min(o.h-ln/2-1,o.y+o.h-E)));
  if(f==='top'){run[en+'f']=facing(o,q);delete run[en+'d'];run[en+'dn']=dn;land(run,en,r,'auto')}else run[en+'dn']=dn})}
/* side to side (or back): bring both ends to one height so it runs straight across */
function level(run,r,changed){const ps=P(),A=ps.obj(run.a),B=run.b&&ps.obj(run.b);if(!A||!B||!ps.OUTF(run.af)||!ps.OUTF(run.bf))return false;const ln=LN(run),O={a:A,b:B},
  y=en=>O[en].y+O[en].h-(run[en+'dn']!=null?+run[en+'dn']:6),fits=(o,h)=>h>=o.y+ln/2+1-1e-6&&h<=o.y+o.h-ln/2-1+1e-6,keep=changed||'a',oth=keep==='a'?'b':'a';
 let h=y(keep);if(fits(O[oth],h)){run[oth+'dn']=R4(O[oth].y+O[oth].h-h);return true}h=y(oth);if(fits(O[keep],h)){run[keep+'dn']=R4(O[keep].y+O[keep].h-h);return true}return false}
function setLow(run,r,changed){const lv=level(run,r,changed);fixFaces(run,r,changed);let E=lowE(run,r);if(E==null)return;const dn=(run.af==='bottom'||run.bf==='bottom')?-1:1;if(E>0&&!lv){const ps=P(),ln=LN(run),oth=r.runs.filter(x=>x!==run&&x.id!==run.id&&!x.bk&&[x.a,x.b].some(id=>id&&(id===run.a||id===run.b))).map(x=>{const g=ps.route(x,r);return g?[g.E,LN(x)]:null}).filter(Boolean);for(let k=0;k<40&&oth.some(([e,l])=>Math.abs(e-E)<(l+ln)/2+.25-1e-6);k++)E=Math.round((E+.25*dn)*4)/4;E=Math.min(E,r.h-2)}if(E===-12&&(run.af||'top')==='bottom'&&(run.bf||'top')==='bottom')delete run.e;else run.e=E;run.ea=1}
function hgtCard(run,r){const ps=P(),g=ps.route(run,r),E=g?g.E:run.e,B=(k,l,on)=>'<button data-ezh="'+k+'"'+(on?' class="on"':'')+'>'+l+'</button>',cl=window.psCeil?psCeil.forRun(run,r):null,mode=run.ea?'low':E<=0?'under':E>=r.h-14?'ceil':cl!=null&&E>cl?'above':'typed';
 return '<div class="r3card" style="cursor:default"><b>Height of the run</b><p class="sub">Where the conduit runs between the two ends. It does not have to go to the ceiling.</p><div class="r3row" style="flex-wrap:wrap">'+B('low','Just above the boxes',mode==='low')+(cl!=null?B('above','Above the ceiling',mode==='above'):'')+B('ceil',cl!=null?'Up at the deck':'Near the ceiling',mode==='ceil')+B('under','Under the floor',mode==='under')+'<label class="sub r3f">Height above the floor<input data-ezhf="1" value="'+ps.esc(E!=null?ps.ftin(E):'')+'"></label></div></div>'}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ezh]');if(!b||!$$('r3v'))return;ev.preventDefault();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;const k=b.dataset.ezh;ps.snap();
 if(k==='low')setLow(run,r);else{delete run.ea;if(k==='ceil')run.e=r.h-12;else if(k==='above'){const cl=window.psCeil&&psCeil.forRun(run,r);if(cl!=null)run.e=Math.round(Math.min(r.h-6,cl+Math.max(6,(r.h-cl)/2))*4)/4}else if(k==='under')run.e=-12}if(run.supt&&(run.sup||[]).length)ps.autoSupRun(run,run.supt);ps.save();ps.scene();ps.side()},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!$$('r3v'))return;const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;
 if(t.dataset.r3f==='u.e'){delete run.ea;return}if((t.dataset.r3f==='u.af'||t.dataset.r3f==='u.bf')&&run.ea){const en=t.dataset.r3f==='u.af'?'a':'b';setTimeout(()=>{setLow(run,r,en);if(run.supt&&(run.sup||[]).length)ps.autoSupRun(run,run.supt);ps.save();ps.scene();ps.side()},0);return}
 if(t.dataset.ezhf){ev.stopImmediatePropagation();const x=ps.parseIn(ps.ftNum(t.value),null);if(x==null){ps.side();return}ps.snap();delete run.ea;run.e=Math.round(x*4)/4;if(run.supt&&(run.sup||[]).length)ps.autoSupRun(run,run.supt);ps.save();ps.scene();ps.side()}},true);
/* ---------- path planner (beta09e): try the ways an electrician would run it and pick the one with the fewest bends.
   Side to side runs straight across, top to top goes over, bottom to bottom stays under, mixed faces take the fewest bends.
   Each way is tried on a copy of the run, routed, and checked for clashes; the others stay one tap away. ---------- */
const PLK={across:['Straight across, side to side','#2b8a3e'],over:['Over the top, top to top','#1d6fd6'],low:['Underneath, bottom to bottom','#b26b00'],
 botA:['Out the bottom, into the side','#c2255c'],botB:['Out the side, into the bottom','#c2255c'],up:['Up into the bottom','#0b7285'],down:['Down into the top','#0b7285'],under:['Under the floor','#7b3fa0']};
const PORD=Object.keys(PLK),PF=['af','bf','ao','bo','ad','bd','adn','bdn','e','ea','rt','pts','stub'];
function facing(o,q){const X=P().axes(o),dx=(q.x-o.x)*X.Rt[0]+(q.z-o.z)*X.Rt[2];return dx>=0?'right':'left'}
function tryPlan(run,r,k){const ps=P(),A=ps.obj(run.a),B=run.b&&ps.obj(run.b);if(!A||!B)return null;const t=JSON.parse(JSON.stringify(run));
 ['ao','bo','ad','bd','adn','bdn','e','ea','pts','stub','ops','plan'].forEach(x=>delete t[x]);t.rt='square';const R=(()=>{try{return ps.radOf(t)}catch(x){return 6}})(),ln=LN(t);
 const KO=run.ako&&window.psKOOf?psKOOf(run,r):null,ch=KO?'a':undefined,fixA=()=>{if(!KO)return;t.af=KO.f;t.ao=KO.o;if(KO.f==='top'||KO.f==='bottom'){t.ad=KO.d;delete t.adn}else{t.adn=KO.dn;delete t.ad}};
 let bad=0;const go=(af,bf)=>{if(KO&&af!==KO.f&&!(k==='botB'&&(KO.f==='left'||KO.f==='right')))bad=1;t.af=af;t.bf=bf;['a','b'].forEach(en=>{if(!(KO&&en==='a'))land(t,en,r,'auto',true)});fixA()};
 if(k==='across'&&KO){if(KO.f!=='left'&&KO.f!=='right')return null;const h=A.y+A.h-KO.dn;if(h<B.y+ln/2+1-1e-6||h>B.y+B.h-ln/2-1+1e-6)return null;t.bf=facing(B,A);fixA();t.bdn=R4(B.y+B.h-h);
  const pa=ps.facePt(A,t.af,t.ao,t.adn).p,X=ps.axes(B);land(t,'b',r,(pa[0]-B.x)*X.F[0]+(pa[2]-B.z)*X.F[2]);t.e=R4(h);t.ea=1}
 else if(k==='across'){const lo=Math.max(A.y,B.y)+ln/2+1,hi=Math.min(A.y+A.h,B.y+B.h)-ln/2-1;if(lo>hi+1e-6)return null;const h=R4(Math.max(lo,hi-5));
  t.af=facing(A,B);t.bf=facing(B,A);t.adn=R4(A.y+A.h-h);t.bdn=R4(B.y+B.h-h);land(t,'a',r,'auto');
  const pa=ps.facePt(A,t.af,t.ao,t.adn).p,X=ps.axes(B);land(t,'b',r,(pa[0]-B.x)*X.F[0]+(pa[2]-B.z)*X.F[2]);t.e=h;t.ea=1}
 else if(k==='over'){go('top','top');setLow(t,r,ch)}
 else if(k==='low'){go('bottom','bottom');setLow(t,r,ch)}
 else if(k==='under'){go('bottom','bottom');if(Math.min(A.y,B.y)-R-2<R+2)return null;t.e=-12;t.ea=1}
 else if(k==='botA'||k==='botB'){go(k==='botA'?'bottom':'top',k==='botA'?'top':'bottom');if(KO&&k==='botB'){t.af=KO.f}setLow(t,r,ch);if(t[k==='botA'?'bf':'af']==='top')return null}
 else if(k==='up'||k==='down'){const lo=k==='up'?A:B,hi=k==='up'?B:A;if(lo.y+lo.h+R+4>hi.y-R-2)return null;go(k==='up'?'top':'bottom',k==='up'?'bottom':'top');setLow(t,r,ch);if(t[k==='up'?'af':'bf']!=='top')return null}
 if(bad||(KO&&t.af!==KO.f))return null;const g=ps.route(t,r);if(!g||g.E>r.h-2+1e-6)return null;let hard=0;
 try{if(window.psRoute)hard=psRoute.clashes(Object.assign({},r,{runs:r.runs.map(x=>x.id===t.id?t:x)})).filter(c=>c.kind==='hard'&&(c.a===t.id||c.b===t.id)).length}catch(x){}
 const deg=Math.round(g.degs.reduce((a,b)=>a+b,0)),f={};PF.forEach(x=>{if(t[x]!==undefined)f[x]=t[x]});
 let pts=null;try{pts=ps.routePts(t,r).p}catch(x){}
 return{k,n:PLK[k][0],col:PLK[k][1],f,pts,len:g.len,bends:g.degs.length,deg,hard,score:hard*1e7+(deg>360?1e6:0)+g.degs.length*2000+g.len+PORD.indexOf(k)*.01}}
let PC=null;
function plans(run,r){if(!run||!run.b||run.bk||run.pc)return[];const ps=P(),sig=JSON.stringify([run.id,run.a,run.b,run.size,run.t,r.objs.map(o=>[o.id,o.x,o.y,o.z,o.w,o.d,o.h,o.rot]),r.runs.map(x=>[x.id,x.af,x.bf,x.ao,x.bo,x.ad,x.bd,x.adn,x.bdn,x.e,x.rt,x.size])]);
 if(PC&&PC.sig===sig)return PC.list;const out=[],seen=new Set();PORD.forEach(k=>{let c=null;try{c=tryPlan(run,r,k)}catch(x){console.warn(x)}if(!c)return;const key=c.pts?JSON.stringify(c.pts.map(q=>q.map(v=>Math.round(v*2)/2))):k;if(seen.has(key))return;seen.add(key);out.push(c)});
 out.sort((a,b)=>a.score-b.score);PC={sig,list:out};return out}
function curPlan(run,r){const L=plans(run,r);return L.find(c=>PF.every(x=>JSON.stringify(c.f[x])===JSON.stringify(run[x])))||null}
function usePlan(run,r,c){const ps=P();PF.forEach(x=>{if(c.f[x]===undefined)delete run[x];else run[x]=JSON.parse(JSON.stringify(c.f[x]))});delete run.ops;run.plan=c.k;if(run.supt&&(run.sup||[]).length)ps.autoSupRun(run,run.supt)}
let SHOW=null;
function planNew(run,r){if(!run.b)return false;PC=null;const L=plans(run,r);if(!L.length)return false;usePlan(run,r,L[0]);SHOW={run:run.id};PC=null;return true}
function planCard(run,r){const ps=P(),L0=plans(run,r);if(L0.length<2)return'';const cur=curPlan(run,r),L=E.full?L0:L0.filter((c,i)=>i<4||(cur&&c.k===cur.k));
 return '<div class="r3card" style="cursor:default"><b>Which way it goes</b>'+(E.full?'<p class="sub">Ways to run it between these two boxes, fewest bends first. Tap one to switch.</p>':'')+'<div class="r3col">'+
  L.map(c=>'<button data-ezp="'+c.k+'" class="ezp'+(cur&&cur.k===c.k?' on':'')+'"><i style="background:'+c.col+'"></i>'+ps.esc(c.n)+' <span class="sub">· '+c.bends+' bend'+(c.bends===1?'':'s')+' · '+ps.esc(ps.ftin(c.len))+(c.hard?' · <span class="bad">hits something</span>':'')+'</span></button>').join('')+
  '</div><button data-ezp="show">Show them on the drawing</button></div>'}
function drawShow(g,r){const ps=P();if(!SHOW)return;if(ps.SEL!==SHOW.run||ps.TOOL){SHOW=null;return}const run=r.runs.find(x=>x.id===SHOW.run);if(!run){SHOW=null;return}const T=ps.V&&ps.V.T;if(!T)return;const cur=curPlan(run,r);
 plans(run,r).forEach(c=>{if(cur&&c.k===cur.k||!c.pts)return;const pos=[];c.pts.forEach(q=>pos.push(q[0],q[1],q[2]));const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const l=new T.Line(ge,new T.LineDashedMaterial({color:c.col,dashSize:4,gapSize:3,depthTest:false}));l.computeLineDistances();l.renderOrder=998;l.raycast=()=>{};l.userData={k:'msr'};g.add(l)})}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ezp]');if(!b||!$$('r3v'))return;ev.preventDefault();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;const k=b.dataset.ezp;
 if(k==='keep'){SHOW=null;ps.scene();ps.side();decorate();return}if(k==='show'){SHOW={run:run.id};ps.scene();decorate();return}
 const c=plans(run,r).find(x=>x.k===k);if(!c)return;ps.snap();usePlan(run,r,c);ps.save();ps.scene();ps.side();decorate()},true);
/* ---------- build a run piece by piece: straights of a set length, bends of a set angle, turned up/down/left/right ---------- */
const PV={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 crs:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]}};
function pcStart(run,r){const ps=P(),A=ps.obj(run.a);if(!A)return null;if(window.psFitStart){const X=psFitStart(run,r);if(X)return{p:X.p.slice(),h:X.d.slice(),A}}const f=run.af||'top',q=ps.facePt(A,f,run.ao,run.adn,run.ad);return{p:ps.OUTF(f)?PV.add(q.p,PV.mul(q.d,6)):q.p,h:q.d.slice(),A}}
/* the turn direction as a unit vector square to the heading. Heading level: up/down/left/right (left as you look along the run).
   Heading straight up or down: left/right/back/front as you face the front of the box it started from. */
function turnVec(h,dir,A){const ps=P(),X=ps.axes(A);if(Math.abs(h[1])>.9){const m={left:PV.mul(X.Rt,-1),right:X.Rt,back:PV.mul(X.F,-1),front:X.F};return PV.nrm(m[dir]||X.Rt)}
 const up=[0,1,0],side=PV.nrm(PV.crs(h,up)),upP=PV.nrm(PV.crs(side,h));return dir==='up'?upP:dir==='down'?PV.mul(upP,-1):dir==='right'?side:PV.mul(side,-1)}
function pcLegs(run,r){const st=pcStart(run,r);if(!st)return null;const R=(()=>{try{return P().radOf(run)}catch(x){return 6}})(),legs=[{h:st.h,S:0}],bends=[];let h=st.h;
 (run.pcs||[]).forEach(pc=>{if(pc.k==='s')legs[legs.length-1].S+=Math.max(0,+pc.L||0);else{const a=(+pc.a||90)*Math.PI/180,t=turnVec(h,pc.d,st.A);h=PV.nrm(PV.add(PV.mul(h,Math.cos(a)),PV.mul(t,Math.sin(a))));bends.push({a,tr:R*Math.tan(a/2)});legs.push({h,S:0})}});
 const pts=[st.p];let cur=st.p;legs.forEach((L,i)=>{const len=(i?bends[i-1].tr:0)+L.S+(i<bends.length?bends[i].tr:0);cur=PV.add(cur,PV.mul(L.h,len));pts.push(cur)});return{st,pts,h,legs,bends,R}}
function pcApply(run,r){const G=pcLegs(run,r);if(!G)return;run.rt='direct';delete run.ops;run.stub=0;const out=[];let prev=G.st.p;
 G.pts.slice(1).forEach(q=>{const v=q.map(x=>Math.round(x*1000)/1000);if(Math.hypot(v[0]-prev[0],v[1]-prev[1],v[2]-prev[2])>1e-3){out.push(v);prev=v}});run.pts=out;
 if(run.supt&&(run.sup||[]).length&&P().route(run,r))P().autoSupRun(run,run.supt)}
const DIRS_H=[['up','Up'],['down','Down'],['left','Left'],['right','Right']],DIRS_V=[['left','Left'],['right','Right'],['back','Toward the wall'],['front','Toward the front']];
const PCS={L:'24"',a:'90',d:''};
function headTxt(h){if(h[1]>.9)return 'straight up';if(h[1]<-.9)return 'straight down';const deg=Math.round(Math.asin(Math.max(-1,Math.min(1,h[1])))*180/Math.PI);return deg?(deg>0?'up ':'down ')+Math.abs(deg)+'° and across':'level, across'}
function pcCard(run,r){const ps=P();if(run.bk)return '';if(!run.pc)return '<h3>Build it piece by piece</h3><p class="sub">Lay the conduit one piece at a time: a straight of any length, then a 90, a 45 or any bend, up, down, left or right.</p><button data-pc="start">Build this run piece by piece</button>';
 const G=pcLegs(run,r);if(!G)return '';const dirs=Math.abs(G.h[1])>.9?DIRS_V:DIRS_H,tot=(run.pcs||[]).reduce((t,p)=>t+(p.k==='s'?+p.L||0:0),0),deg=(run.pcs||[]).reduce((t,p)=>t+(p.k==='b'?+p.a||0:0),0);
 let h='<h3>Build it piece by piece</h3><p class="sub">Starts at '+ps.esc(G.st.A.name||'the box')+' ('+(run.af||'top')+'). Now heading <b>'+headTxt(G.h)+'</b>. '+ps.ftin(tot)+' of straight pipe, '+Math.round(deg)+'° of bends'+(deg>360?' <b style="color:#c1121f">(over 360°: add a pull point)</b>':'')+'.</p>';
 if(window.psLandBtns)h+=psLandBtns(run,r);
 h+='<ol class="sub" style="padding-left:20px;margin:4px 0">'+(run.pcs||[]).map((p,i)=>'<li style="margin:3px 0">'+(p.k==='s'?'Straight <input data-pcf="L:'+i+'" value="'+ps.esc(ps.ftin(+p.L||0))+'" style="width:90px">':p.a+'° bend, '+ps.esc((DIRS_H.concat(DIRS_V).find(d=>d[0]===p.d)||['',p.d])[1].toLowerCase()))+' <button data-pc="del:'+i+'">Remove</button></li>').join('')+'</ol>';
 h+='<div class="r3card" style="cursor:default"><b>Add a straight</b><div class="r3row"><label class="sub r3f">Length<input data-pcf="newL" value="'+ps.esc(PCS.L)+'"></label><button data-pc="addS" class="pri" style="background:#1d6fd6;color:#fff">+ Add straight</button></div></div>';
 h+='<div class="r3card" style="cursor:default"><b>Add a bend</b><div class="r3row" style="flex-wrap:wrap">'+['90','45','30','22.5','15'].map(a=>'<button data-pc="ang:'+a+'"'+(PCS.a===a?' class="on"':'')+'>'+a+'°</button>').join('')+'<label class="sub r3f">Other<input data-pcf="newA" value="'+(['90','45','30','22.5','15'].includes(PCS.a)?'':ps.esc(PCS.a))+'" placeholder="degrees" style="width:80px"></label></div><p class="sub" style="margin:6px 0 2px">Turn it</p><div class="r3row" style="flex-wrap:wrap">'+dirs.map(([k,n])=>'<button data-pc="bend:'+k+'" style="min-width:90px">'+n+'</button>').join('')+'</div></div>';
 const boxes=r.objs.filter(o=>o.id!==run.a&&!((ps.TYPES[o.type]||{}).foreign||(ps.TYPES[o.type]||{}).struct||(ps.TYPES[o.type]||{}).pen));
 h+='<div class="r3row" style="flex-wrap:wrap"><button data-pc="undo">Take off the last piece</button>'+(run.b?'<button data-pc="open">Leave the end open</button>':'')+'<button data-pc="stop">Done</button></div>';
 h+='<p class="sub" style="margin:6px 0 2px">Finish on a box (the last piece goes straight to it)</p><div class="r3row"><select data-pcf="land"><option value="">Open end (no box)</option>'+boxes.map(o=>'<option value="'+o.id+'"'+(run.b===o.id?' selected':'')+'>'+ps.esc(o.name||ps.TYPES[o.type].n)+'</option>').join('')+'</select><select data-pcf="landf">'+ps.FACES.map(([k,n])=>'<option value="'+k+'"'+((run.bf||'top')===k?' selected':'')+'>'+n+'</option>').join('')+'</select></div>';return h}
function pcDo(run,r,a){const ps=P(),q=a.split(':');ps.snap();run.pcs=run.pcs||[];
 if(q[0]==='start'){run.pc=1;run.pcs=[];run.b=null;run.rt='direct';run.pts=[]}
 else if(q[0]==='addS'){const L=ps.parseIn(ps.ftNum(PCS.L),null);if(!(L>0)){ps.tip('Type a length, like 24" or 3\'.');return}const last=run.pcs[run.pcs.length-1];if(last&&last.k==='s')last.L=Math.round((+last.L+L)*100)/100;else run.pcs.push({k:'s',L:Math.round(L*100)/100})}
 else if(q[0]==='ang'){PCS.a=q[1];ps.side();return}
 else if(q[0]==='bend'){const an=+PCS.a;if(!(an>0&&an<=180)){ps.tip('Pick a bend angle.');return}run.pcs.push({k:'b',a:an,d:q[1]})}
 else if(q[0]==='del')run.pcs.splice(+q[1],1);
 else if(q[0]==='undo')run.pcs.pop();
 else if(q[0]==='open'){run.b=null}
 else if(q[0]==='stop'){run.pc=0;ps.save();ps.scene();ps.side();return}
 pcApply(run,r);ps.save();ps.scene();ps.side()}
(window.psCADrun=window.psCADrun||[]).unshift((run,r)=>pcCard(run,r));
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-pc]');if(!b||!$$('r3v'))return;ev.preventDefault();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);
 if(b.dataset.pc==='new'){const o=ps.obj(ps.SEL);if(!o)return;ps.snap();const run2={id:ps.uid(),a:o.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',pts:[],pc:1,pcs:[],stub:0};r.runs.push(run2);try{psNewRun(run2,r,1)}catch(x){}pcApply(run2,r);ps.SEL=run2.id;ps.SIDE='sel';ps.save();ps.scene();ps.side();return}
 if(run)pcDo(run,r,b.dataset.pc)},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.pcf||!$$('r3v'))return;ev.stopImmediatePropagation();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL),k=t.dataset.pcf;
 if(k==='newL'){PCS.L=t.value;return}if(k==='newA'){PCS.a=t.value||'90';ps.side();return}if(!run)return;ps.snap();
 if(k.startsWith('L:')){const i=+k.slice(2),L=ps.parseIn(ps.ftNum(t.value),null);if(L>0&&run.pcs[i])run.pcs[i].L=Math.round(L*100)/100}
 else if(k==='land'){run.b=t.value||null;if(run.b&&!run.bf)run.bf='top';if(run.b)try{land(run,'b',r,'auto',true)}catch(x){}}
 else if(k==='landf'){run.bf=t.value;if(run.b)try{land(run,'b',r,'auto')}catch(x){}}
 pcApply(run,r);ps.save();ps.scene();ps.side()},true);
window.psEasy3D={menuDraw,foldObj,plans,tryPlan,usePlan,curPlan,planNew,level,fixFaces,get SHOW(){return SHOW},pcLegs,pcApply,turnVec,PCS,lowE,setLow,E,decorate,guide,fold,KEEP,ADV,land,landCard,endInfo,others,ezAct};
})();

/* beta09n: run panel tabs */
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-easytab]');if(!b)return;ev.preventDefault();ev.stopPropagation();window.psEasy3D.E.tab=b.dataset.easytab;const ps=window.ps3D;if(ps)ps.side()},true);
(function(){const c=document.createElement('style');c.textContent='#r3v .r3rtabs{display:flex;gap:6px;margin:8px 0}#r3v .r3rtabs button{flex:1;min-height:48px;border-radius:10px;border:1px solid #c9ced4;background:#fff;font:700 16px system-ui;color:#1f2a37;cursor:pointer}#r3v .r3rtabs button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}#r3v .r3tab{margin-top:4px}#r3menu .mm{width:100%;margin:8px 0 2px;min-height:48px}';document.head.appendChild(c)})();
