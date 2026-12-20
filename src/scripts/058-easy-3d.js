/* ===== Easier 3D conduit tool (beta09, test copy): Simple mode that hides advanced options, a "what to do next"
   guide strip with big buttons, remembered size and type for new runs, supports placed automatically at code
   spacing on new runs, "Run conduit from here" on equipment, and a short "next steps" card on a selected run.
   Independently written for Pullsheet. Hooks: psCAD.built / after / side, ps3D.PICK, window.psNewRun. ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id),LS='ps3d:easy';
const E={get full(){return localStorage.getItem(LS+':full')==='1'},set full(v){localStorage.setItem(LS+':full',v?'1':'0')},
 get autoSup(){return localStorage.getItem(LS+':autosup')!=='0'},set autoSup(v){localStorage.setItem(LS+':autosup',v?'1':'0')},more:false,adv:false};
const css=document.createElement('style');css.textContent=
 '#r3guide{position:absolute;left:10px;right:10px;top:10px;z-index:6;display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:#fff;border:2px solid #1d6fd6;border-radius:12px;padding:8px 12px;box-shadow:0 4px 14px rgba(0,0,0,.12);font:600 16px/1.3 system-ui;color:#1d252c}'+
 '#r3guide .st{background:#1d6fd6;color:#fff;border-radius:999px;padding:3px 10px;font-size:13px;white-space:nowrap}#r3guide .tx{flex:1;min-width:220px}#r3guide .ok{color:#2b8a3e}#r3guide .bad{color:#c1121f}#r3guide .wn{color:#b26b00}'+
 '#r3guide{pointer-events:none}#r3guide button{min-height:44px;font-size:15px;pointer-events:auto}#r3guide button.pri{background:#1d6fd6;color:#fff;border-color:#1557a8}'+
 '#r3v.r3g .r3tip{top:84px!important}'+
 '#r3v [data-ez].on{background:#1d6fd6;color:#fff;border-color:#1557a8}'+'#r3v .r3add button.pri{background:#1d6fd6;color:#fff;border-color:#1557a8;font-weight:700}'+
 '#r3v.r3simple .r3add button.adv{display:none}#r3v.r3simple.r3moreon .r3add button.adv{display:inline-flex}'+
 '#r3v.r3simple .r3cad [data-cad="ortho"],#r3v.r3simple .r3cad [data-cad="hide"],#r3v.r3simple .r3cad [data-cad="iso"],#r3v.r3simple .r3cad [data-cad="layers"],#r3v.r3simple .r3cad [data-cad="section"]{display:none}'+
 '#r3v .r3easy{border:2px solid #1d6fd6;border-radius:12px;padding:10px 12px;margin:0 0 10px;background:#f4f8fe}#r3v .r3easy b{font-size:16px}#r3v .r3easy .ln{display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap}'+
 '#r3v details.r3more{border:1px solid var(--line);border-radius:10px;padding:6px 10px;margin-top:10px}#r3v details.r3more>summary{font-weight:700;cursor:pointer;min-height:40px;display:flex;align-items:center}';
document.head.appendChild(css);
const ADV=['beam','col','pad','other','recep','sw','light','rack','sleeve','keepout'];
const nm=o=>o?(o.name||(P().TYPES[o.type]||{}).n||'item'):'';
/* ---- defaults for new runs: last size and type used; supports at code spacing ---- */
function last(){try{return JSON.parse(localStorage.getItem(LS+':last')||'{}')}catch(x){return{}}}
window.psNewRun=function(run,r,drawn){const L=last();if(L.size&&P().SIZES.includes(L.size))run.size=L.size;if(L.t&&P().CT[L.t])run.t=L.t;try{if(!run.bk)['a','b'].forEach(en=>{if(run[en])land(run,en,r,'auto',true)})}catch(x){console.warn(x)}
 if(!drawn&&E.autoSup&&!run.bk){run.supt='strap';P().autoSupRun(run,run.supt)}};
document.addEventListener('change',ev=>{const t=ev.target;if(!$$('r3v')||!t.dataset)return;const k=t.dataset.r3f;if(k==='u.size'||k==='u.t'){const L=last();L[k==='u.size'?'size':'t']=t.value;localStorage.setItem(LS+':last',JSON.stringify(L));
  setTimeout(()=>{const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(run&&run.supt&&(run.sup||[]).length){ps.autoSupRun(run,run.supt);ps.save();ps.scene();ps.side()}},0)}});
/* ---- simple mode on the toolbars ---- */
function decorate(){const v=$$('r3v');if(!v)return;v.classList.toggle('r3simple',!E.full);v.classList.toggle('r3moreon',E.more);v.classList.add('r3g');
 const add=v.querySelector('.r3add');if(add&&!add.dataset.easy){add.dataset.easy=1;const rb=add.querySelector('[data-r3a="run"]');if(rb){rb.classList.add('pri');rb.textContent='＋ Conduit run';add.insertBefore(rb,add.children[1])}
  ADV.forEach(k=>{const b=add.querySelector('[data-r3add="'+k+'"]');if(b)b.classList.add('adv')});const m=document.createElement('button');m.dataset.easy='more';m.className='easymore';add.appendChild(m)}
 const m=add&&add.querySelector('[data-easy="more"]');if(m){m.textContent=E.more?'Fewer':'More…';m.style.display=E.full?'none':''}
 const top=v.querySelector('.r3top');if(top&&!top.querySelector('[data-easy="mode"]')){const b=document.createElement('button');b.dataset.easy='mode';top.insertBefore(b,top.querySelector('[data-r3a="undo"]'))}
 const mb=top&&top.querySelector('[data-easy="mode"]');if(mb){mb.textContent=E.full?'Simple view':'Show all tools';mb.title='Switch between Simple (main tools only) and all tools'}
 let g=$$('r3guide');const host=v.querySelector('.r3cv');if(!g&&host){g=document.createElement('div');g.id='r3guide';host.appendChild(g)}if(g)guide(g)}
/* ---- the guide strip: one sentence for the next tap, plus big buttons ---- */
function issues(run,r){try{return P().check(r).filter(x=>x.id===run.id&&(x.st==='bad'||x.st==='chk'))}catch(x){return[]}}
function guide(g){const ps=P(),r=ps.room();if(!r){g.innerHTML='';return}const T=ps.TOOL,sel=ps.SEL,o=sel&&ps.obj(sel),run=sel&&r.runs.find(x=>x.id===sel);let st='',tx='',bt='';
 const B=(k,l,pri)=>'<button data-easy="'+k+'"'+(pri?' class="pri"':'')+'>'+l+'</button>';
 if(T==='run'||(!T&&/Drag it to move|Tap where the run starts|Now tap where it goes/.test(($$('r3tip')||{}).textContent||'')))ps.tip('');if(T==='run'&&!ps.PICK){st='Step 1 of 2';tx='Tap the panel or box where the run <b>starts</b>.';bt=B('cancel','Cancel')}
 else if(T==='run'){st='Step 2 of 2';tx='From <b>'+ps.esc(nm(ps.obj(ps.PICK)))+'</b>: now tap the panel or box it <b>goes to</b>. Route, bends'+(E.autoSup?' and supports':'')+' are worked out for you.';bt=B('drawown','Draw the path myself')+B('cancel','Cancel')}
 else if(T==='pen'||T==='path'){st='Drawing';tx='Tap each corner of the path. Tap the box it lands on to finish.';bt=B('cancel','Stop')}
 else if(T==='measure'){st='Measure';tx='Tap two points to measure between them.';bt=B('cancel','Done')}
 else if(T==='slot'){st='Knockout';tx='Tap the exact spot on the box.';bt=B('cancel','Cancel')}
 else if(T){st='Tool on';tx='Follow the note on screen.';bt=B('cancel','Stop')}
 else if(run){const gg=ps.route(run,r),I=issues(run,r),ns=(run.sup||[]).length,bad=I.filter(x=>x.st==='bad').length;
  st='Run '+(r.runs.indexOf(run)+1);tx=ps.esc((run.size||'3/4"')+' '+(run.t||'EMT'))+(gg?', '+ps.ftin(gg.len)+', '+gg.degs.length+' bend'+(gg.degs.length===1?'':'s'):'')+' · '+(ns?'<span class="ok">✓ '+ns+' supports</span>':'<span class="wn">no supports yet</span>')+' · '+(bad?'<span class="bad">'+bad+' code problem'+(bad===1?'':'s')+'</span>':I.length?'<span class="wn">'+I.length+' to check</span>':'<span class="ok">✓ code check</span>');
  bt=(ns?'':B('sup','Add supports',1))+(I.length?B('nec','See code check'):'')+B('desel','Done')}
 else if(o){const live=(ps.TYPES[o.type]||{}).live||o.type==='jbox';st=ps.esc((ps.TYPES[o.type]||{}).n||'Item');tx='Drag it to move it. Change sizes on the right.';bt=(live?B('runfrom','＋ Run conduit from here',1):'')+B('desel','Done')}
 else if(!r.objs.length){st='Start';tx='Add the panel and the boxes first (buttons along the bottom), then tap <b>＋ Conduit run</b>.'}
 else if(!r.runs.length){st='Next';tx='Tap <b>＋ Conduit run</b>, then the panel, then the box it goes to.';bt=B('runbtn','＋ Conduit run',1)}
 else{st='Ready';tx='Tap a run or a piece of equipment to change it, or draw another run.';bt=B('runbtn','＋ Conduit run',1)}
 g.innerHTML='<span class="st">'+st+'</span><span class="tx">'+tx+'</span>'+bt}
/* ---- selected run: short "next steps" card on top, advanced cards folded under "More options" ---- */
const KEEP=['Where it leaves and lands','Conduit run','Path','Supports','Circuits in this run','Wires (THHN, for fill)','Next steps','Field status'];
function fold(h,run,r){const ps=P(),i0=h.indexOf('<h3>');if(i0<0)return h;const head=h.slice(0,i0),parts=h.slice(i0).split(/(?=<h3>)/),keep=[],more=[];
 parts.forEach(p=>{const t=(p.match(/^<h3>([^<]*)<\/h3>/)||[])[1]||'';(KEEP.includes(t)?keep:more).push(p)});
 const ns=(run.sup||[]).length,w=(run.wires||[]).reduce((t,x)=>t+(+x.n||0),0)+(run.ckts||[]).length,I=issues(run,r);
 const card='<div class="r3easy"><b>Next steps for this run</b>'+
  '<div class="ln">'+(ns?'✓ '+ns+' supports at code spacing':'① Supports: none yet')+(ns?'':' <button data-easy="sup">Add supports</button>')+'</div>'+
  '<div class="ln">'+(w?'✓ Wires or circuits set':'② Wires: add them below (fill and voltage drop use them)')+'</div>'+
  '<div class="ln">'+(I.length?'③ '+I.length+' code item'+(I.length===1?'':'s')+' to look at <button data-easy="nec">See code check</button>':'✓ Code check is clean')+'</div></div>';
 keep.sort((x,y)=>(/^<h3>Where it leaves/.test(y)?1:0)-(/^<h3>Where it leaves/.test(x)?1:0));return head+card+keep.join('')+(more.length?'<details class="r3more"'+(E.adv?' open':'')+' data-easy-det="1"><summary>More options (route finder, knockouts, offsets, bending, racks, load)</summary>'+more.join('')+'</details>':'')}
function hook(){const C=window.psCAD;if(!C||C._easy)return false;C._easy=1;
 const b0=C.built;C.built=function(cv){const x=b0.apply(this,arguments);try{decorate()}catch(e){console.warn(e)}return x};
 const a0=C.after;C.after=function(g,r){const x=a0.apply(this,arguments);try{decorate()}catch(e){console.warn(e)}return x};
 const s0=C.side;C.side=function(sd,r,h){let x=s0.apply(this,arguments);try{const ps=P(),run=sd==='sel'&&r.runs.find(q=>q.id===ps.SEL);if(run&&!E.full)x=fold(x,run,r);setTimeout(decorate,0)}catch(e){console.warn(e)}return x};return true}
if(!hook())addEventListener('load',hook);
document.addEventListener('toggle',ev=>{const d=ev.target;if(d&&d.dataset&&d.dataset.easyDet)E.adv=d.open},true);
function stopTool(){const ps=P();if(ps.TOOL==='pen'){ps.penCancel();return}if(ps.TOOL)document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));else{ps.SEL=null;ps.scene();ps.side()}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-easy]');if(!b||!$$('r3v'))return;const k=b.dataset.easy,ps=P(),r=ps.room();if(k==='det'||!r)return;ev.preventDefault();
 if(k==='mode'){E.full=!E.full;ps.side();decorate();return}
 if(k==='more'){E.more=!E.more;decorate();return}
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
function others(run,en,r){const I=endInfo(run,en);return r.runs.filter(x=>x!==run&&!x.bk).flatMap(x=>['a','b'].filter(e2=>x[e2]===I.o.id&&(x[e2+'f']||'top')===I.f).map(e2=>({run:x,o:+x[e2+'o']||0,ln:LN(x),bk:x[e2+'d'],dn:x[e2+'dn']!=null?+x[e2+'dn']:6})))}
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
function landCard(run,r){const ps=P();let h='<h3>Where it leaves and lands</h3><p class="sub">Pick the face, then where on it. Conduits line up at locknut spacing next to the ones already there. Left and right are as you face the front.</p>';
 ['a','b'].forEach(en=>{const I=endInfo(run,en);if(!I)return;const B=(k,l,on)=>'<button data-ez="'+en+':'+k+'"'+(on?' class="on"':'')+'>'+l+'</button>';
  h+='<div class="r3card" style="cursor:default"><b>'+(en==='a'?'Leaves ':'Lands on ')+ps.esc(I.o.name||(ps.TYPES[I.o.type]||{}).n||'')+'</b><div class="r3row" style="flex-wrap:wrap">'+Object.keys(FN).map(f=>B('f:'+f,FN[f],I.f===f)).join('')+'</div>';
  if(!I.side){h+='<p class="sub" style="margin:6px 0 2px">Across</p><div class="r3row" style="flex-wrap:wrap">'+B('x:left','Left end')+B('x:center','Center')+B('x:right','Right end')+'<label class="sub r3f">From the left edge<input data-ezf="'+en+':x" value="'+ps.esc(ps.ftin(I.W/2+I.off))+'"></label></div>';
   if(I.f!=='back'){const bk=I.bk!=null&&I.bk!==''?+I.bk:I.o.d/2;h+='<p class="sub" style="margin:6px 0 2px">Front to back</p><div class="r3row" style="flex-wrap:wrap">'+B('d:back','Near the back (wall)')+B('d:mid','Middle')+B('d:front','Near the front')+'<label class="sub r3f">From the back<input data-ezf="'+en+':d" value="'+ps.esc(ps.ftin(bk))+'"></label></div>'}
   else h+=hRow(en,I,B)}
  else h+='<p class="sub" style="margin:6px 0 2px">Front to back</p><div class="r3row" style="flex-wrap:wrap">'+B('x:left','Near the back (wall)')+B('x:center','Middle')+B('x:right','Near the front')+'<label class="sub r3f">From the back<input data-ezf="'+en+':x" value="'+ps.esc(ps.ftin(I.W/2+I.off))+'"></label></div>'+hRow(en,I,B);
  h+='<div class="r3row">'+B('next','Line it up next to the others')+'<button data-cad="slot" data-end="'+en+'">Tap the exact spot</button></div></div>'});return h}
function ezAct(run,r,en,k,v){const ps=P(),I=endInfo(run,en);if(!I)return;const ln=LN(run);ps.snap();
 if(k==='f'){run[en+'f']=v;if(v==='back'||v==='left'||v==='right'){delete run[en+'d'];if(run[en+'dn']==null)run[en+'dn']=R4(Math.min(6,I.o.h/2))}else if(run[en+'d']==null&&I.o.d>=4)run[en+'d']=R4(Math.min(I.o.d/2,ln/2+.75));land(run,en,r,'auto')}
 else if(k==='x')land(run,en,r,v==='center'?0:v);
 else if(k==='d')run[en+'d']=R4(v==='back'?Math.min(I.o.d/2,ln/2+.75):v==='front'?Math.max(I.o.d/2,I.o.d-ln/2-.75):I.o.d/2);
 else if(k==='h')run[en+'dn']=R4(v==='top'?Math.min(I.o.h/2,ln/2+2):v==='bot'?Math.max(I.o.h/2,I.o.h-ln/2-2):I.o.h/2);
 else if(k==='next')land(run,en,r,I.off);
 ps.save();ps.scene();ps.side()}
(window.psCADrun=window.psCADrun||[]).unshift((run,r)=>run.bk?'':landCard(run,r));
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ez]');if(!b||!$$('r3v'))return;ev.preventDefault();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;const q=b.dataset.ez.split(':');ezAct(run,r,q[0],q[1],q[2])},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.ezf||!$$('r3v'))return;ev.stopImmediatePropagation();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;const q=t.dataset.ezf.split(':'),en=q[0],k=q[1],I=endInfo(run,en);if(!I)return;
 const x=ps.parseIn(ps.ftNum(t.value),null);if(x==null){ps.side();return}const ln=LN(run);ps.snap();
 if(k==='x'){const lim=I.W/2-ln/2-.5;run[en+'o']=R4(Math.max(-lim,Math.min(lim,x-I.W/2)))}else if(k==='d')run[en+'d']=R4(Math.max(ln/2,Math.min(I.o.d-ln/2,x)));else if(k==='h')run[en+'dn']=R4(Math.max(ln/2,Math.min(I.o.h-ln/2,x)));ps.save();ps.scene();ps.side()},true);
window.psEasy3D={E,decorate,guide,fold,KEEP,ADV,land,landCard,endInfo,others,ezAct};
})();
