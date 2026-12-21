/* ===== Knockouts first (beta09h, test copy): tap a piece of gear, pick a side, lay out the knockouts
   (size, exact spot, locknut spacing), then start a run from one of them, routed to a box or built piece by piece.
   A run started from a knockout keeps it (run.ako); moving, resizing or turning the knockout moves the run with it.
   Knockouts are stored on the gear: o.kos = [{id, n, f, size, o (across, like run.ao), d (from the back, top/bottom), dn (down from top, sides/back)}].
   Independently written for Pullsheet. Hooks: psKOApply, psKOOf, psKOClear, psGuideX, psCAD.side/after, psLabX. ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id),esc=s=>P().esc(String(s==null?'':s));
/* standard knockout punch diameters by trade size (inches) */
const HOLE={'1/2"':.875,'3/4"':1.109,'1"':1.375,'1-1/4"':1.734,'1-1/2"':1.984,'2"':2.469,'2-1/2"':2.969,'3"':3.594,'3-1/2"':4.125,'4"':4.641};
const FN={top:'Top',bottom:'Bottom',left:'Left side',right:'Right side',back:'Back'};
const FR=v=>{const w=Math.floor(v+1e-6),e=Math.round((v-w)*64);if(!e)return w+'"';let n=e,d=64;while(n%2==0){n/=2;d/=2}return (w?w+'-':'')+n+'/'+d+'"'};const R4=v=>Math.round(v*4)/4,LN=s=>{try{return psCE.locknut(s||'3/4"')}catch(x){return((P().OD[s||'3/4"']||1)*1.6)}};
const K={o:null,f:'top',k:null,size:null};let KOP=null;
const css=document.createElement('style');css.textContent=
 '#r3v .kocard{border:2px solid #1d6fd6;border-radius:12px;padding:10px 12px;margin:0 0 10px;background:#f4f8fe}#r3v .kocard b.t{font-size:17px}#r3v .kocard .r3row{flex-wrap:wrap}'+
 '#r3v .kocard [data-kof].on,#r3v .kocard [data-koa].on{background:#1d6fd6;color:#fff;border-color:#1557a8}'+
 '#r3v .korow{border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin:8px 0;background:#fff}#r3v .korow.on{border:2px solid #f0812f}#r3v .korow .h{display:flex;align-items:center;gap:8px;font-weight:700;font-size:16px;cursor:pointer;min-height:44px}#r3v .korow .h i{display:inline-block;width:16px;height:16px;border-radius:999px;border:3px solid #1d6fd6}#r3v .korow.used .h i{border-color:#2b8a3e;background:#2b8a3e}'+
 '#r3lb span.kolab{background:#1d6fd6;color:#fff;border-color:#1557a8;font-size:11px;padding:0 5px}#r3lb span.kolab.used{background:#2b8a3e;border-color:#2b8a3e}#r3lb span.kolab.on{background:#f0812f;border-color:#c25a10}';
document.head.appendChild(css);
const kos=o=>Array.isArray(o.kos)?o.kos:(o.kos=[]);
function find(r,id){for(const o of r.objs){const k=(o.kos||[]).find(x=>x.id===id);if(k)return{o,k}}return null}
const usedBy=(r,k)=>r.runs.find(x=>x.ako===k.id);
const side=f=>f==='left'||f==='right';
function W(o,f){return side(f)?o.d:o.w}
function lim(o,f,size){return Math.max(0,Math.floor((W(o,f)/2-LN(size)/2-.5)*4)/4)}
/* run ends on this face that are not tied to a knockout also count as taken spots */
function taken(o,f,r,skip){const out=kos(o).filter(k=>k.f===f&&k!==skip).map(k=>({o:+k.o||0,ln:LN(k.size)}));
 r.runs.forEach(x=>['a','b'].forEach(en=>{if(x[en]===o.id&&(x[en+'f']||'top')===f&&!(en==='a'&&x.ako))out.push({o:+x[en+'o']||0,ln:LN(x.size)})}));return out}
function freeSpot(o,f,size,r,want,skip){const L=lim(o,f,size),ln=LN(size),T=taken(o,f,r,skip),free=v=>Math.abs(v)<=L+1e-6&&T.every(t=>Math.abs(t.o-v)>=(t.ln+ln)/2+.25-1e-6);
 want=R4(Math.max(-L,Math.min(L,want)));for(let i=0;i<=Math.ceil(L*8)+2;i++){const d=i*.25;for(const v of[want+d,want-d])if(free(v))return R4(v)}return null}
function nextName(o){let n=1;const has=new Set(kos(o).map(k=>k.n));while(has.has('K'+n))n++;return 'K'+n}
function addKO(o,r,f,size){const T=taken(o,f,r),L=lim(o,f,size);let want=-L;if(T.length){const mx=Math.max(...T.map(t=>t.o+t.ln/2));want=mx+LN(size)/2+.25}
 let v=freeSpot(o,f,size,r,want);if(v==null)v=freeSpot(o,f,size,r,0);if(v==null)return null;const ln=LN(size);
 const k={id:P().uid(),n:nextName(o),f,size,o:v};if(f==='top'||f==='bottom')k.d=R4(Math.min(o.d/2,ln/2+.75));else k.dn=R4(Math.min(o.h/2,ln/2+2));kos(o).push(k);return k}
/* copy a knockout onto the start of a run */
function toRun(run,k){run.ako=k.id;run.af=k.f;run.ao=k.o;if(k.f==='top'||k.f==='bottom'){run.ad=k.d;delete run.adn}else{run.adn=k.dn;delete run.ad}run.size=k.size}
window.psKOOf=(run,r)=>{const F=run.ako&&find(r,run.ako);return F&&F.o.id===run.a?F.k:null};
window.psKOApply=(run,r)=>{if(KOP&&KOP.o===run.a){const F=find(r,KOP.k);if(F)toRun(run,F.k);KOP=null}else if(run.ako&&!window.psKOOf(run,r))delete run.ako};
window.psKOClear=()=>{KOP=null};
/* keep runs on their knockout after it moves */
function sync(r,k){const ps=P();r.runs.filter(x=>x.ako===k.id).forEach(x=>{toRun(x,k);if(x.ea&&window.psEasy3D)try{psEasy3D.setLow(x,r,'a')}catch(e){}if(x.pc&&window.psEasy3D)try{psEasy3D.pcApply(x,r)}catch(e){}if(x.supt&&(x.sup||[]).length)ps.autoSupRun(x,x.supt)})}
/* ---------- the card ---------- */
function card(o,r){const ps=P(),f=K.f,size=K.size||(()=>{try{return JSON.parse(localStorage.getItem('ps3d:easy:last')||'{}').size}catch(x){return null}})()||'3/4"';K.size=size;
 const B=(a,l,on,x)=>'<button data-'+a+(on?' class="on"':'')+(x||'')+'>'+l+'</button>',cnt=g=>kos(o).filter(k=>k.f===g).length;
 let h='<div class="kocard"><b class="t">Knockouts on '+esc(o.name||(ps.TYPES[o.type]||{}).n)+'</b><p class="sub">1. Pick the side. 2. Add the knockouts (they line up at locknut spacing). 3. Start a run from one.</p><div class="r3row">'+
  Object.keys(FN).map(g=>B('kof="'+g+'"',FN[g]+(cnt(g)?' ('+cnt(g)+')':''),g===f)).join('')+'</div>'+
  '<div class="r3row"><label class="sub r3f">Size<select data-kosz="new">'+ps.SIZES.map(s=>'<option'+(s===size?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'+
  '<button data-koa="add" class="pri" style="background:#1d6fd6;color:#fff;border-color:#1557a8">＋ Add knockout</button><button data-koa="add3">＋ Add 3</button></div>';
 const L=kos(o).filter(k=>k.f===f);if(!L.length)h+='<p class="sub">No knockouts on the '+FN[f].toLowerCase()+' yet.</p>';
 L.forEach(k=>{const u=usedBy(r,k),on=K.k===k.id,isTB=f==='top'||f==='bottom',Wd=W(o,f),inp=(t,l,v)=>'<label class="sub r3f">'+l+'<input data-kov="'+k.id+':'+t+'" value="'+esc(ps.ftin(v))+'"></label>';
  h+='<div class="korow'+(on?' on':'')+(u?' used':'')+'"><div class="h" data-kosel="'+k.id+'"><i></i>'+esc(k.n)+' · '+esc(k.size)+' <span class="sub">('+esc(FR(HOLE[k.size]||0))+' hole)</span>'+(u?' <span class="sub">· run '+esc(window.psTag?psTag(u,r):'')+'</span>':'')+'</div>';
  if(on){h+='<div class="r3row">'+(side(f)?inp('x','From the back',Wd/2+(+k.o||0)):inp('x','From the left edge',Wd/2+(+k.o||0)))+(isTB?inp('d','From the back',k.d):inp('h','Down from the top',k.dn))+
    '<label class="sub r3f">Size<select data-kosz="'+k.id+'">'+ps.SIZES.map(s=>'<option'+(s===k.size?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label></div>'+
    '<div class="r3row">'+(u?'<button data-koa="selrun:'+k.id+'">Show its run</button>':'<button data-koa="run:'+k.id+'" class="pri" style="background:#1d6fd6;color:#fff;border-color:#1557a8">＋ Run from '+esc(k.n)+'</button><button data-koa="pc:'+k.id+'">Piece by piece</button>')+'<button data-koa="del:'+k.id+'">Remove</button></div>'}
  h+='</div>'});
 return h+'<div class="r3row"><button data-koa="done">Done with knockouts</button></div></div>'}
window.psGuideX=(B,o,r)=>{if(!o||K.o!==o.id)return null;const ps=P(),k=K.k&&kos(o).find(x=>x.id===K.k);
 if(k&&!usedBy(r,k))return{st:'Knockout '+esc(k.n),tx:esc(k.size)+' on the '+esc(FN[k.f].toLowerCase())+'. Start the run from it:',bt:'<button data-koa="run:'+k.id+'" class="pri">＋ Run from '+esc(k.n)+'</button><button data-koa="pc:'+k.id+'">Piece by piece</button><button data-koa="done">Done</button>'};
 return{st:'Knockouts',tx:'Pick the side, then add knockouts on the right.',bt:'<button data-koa="add" class="pri">＋ Add knockout</button><button data-koa="done">Done</button>'}};
/* ---------- 3D: rings on the gear, labels ---------- */
function after(g,r){const ps=P(),T=ps.V&&ps.V.T;if(!T)return;if(K.o&&ps.SEL!==K.o){K.o=null;K.k=null}
 r.objs.forEach(o=>(o.kos||[]).forEach(k=>{const q=ps.facePt(o,k.f,k.o,k.f==='top'||k.f==='bottom'?null:k.dn,k.f==='top'||k.f==='bottom'?k.d:null),rr=(HOLE[k.size]||1)/2,u=usedBy(r,k);
  const col=K.k===k.id?0xf0812f:u?0x2b8a3e:0x1d6fd6,m=new T.Mesh(new T.TorusGeometry(rr,Math.max(.08,rr*.14),8,28),new T.MeshBasicMaterial({color:col}));
  m.position.set(q.p[0]+q.d[0]*.06,q.p[1]+q.d[1]*.06,q.p[2]+q.d[2]*.06);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(q.d[0],q.d[1],q.d[2]));m.raycast=()=>{};m.userData={k:'ko'};g.add(m)}))}
const prevLab=window.psLabX;window.psLabX=function(lb,r,V){if(prevLab)try{prevLab(lb,r,V)}catch(e){}const ps=P(),c=$$('r3c');if(!c||!V||!K.o)return;const o=ps.obj(K.o);if(!o)return;const Wc=c.clientWidth,H=c.clientHeight;let h='';
 kos(o).forEach(k=>{const q=ps.facePt(o,k.f,k.o,k.f==='top'||k.f==='bottom'?null:k.dn,k.f==='top'||k.f==='bottom'?k.d:null),v=new V.T.Vector3(q.p[0]+q.d[0]*2,q.p[1]+q.d[1]*2+1.5,q.p[2]+q.d[2]*2).project(V.cam);if(v.z>1)return;
  h+='<span class="kolab'+(usedBy(r,k)?' used':'')+(K.k===k.id?' on':'')+'" style="left:'+((v.x+1)/2*Wc)+'px;top:'+((1-v.y)/2*H)+'px">'+esc(k.n)+'</span>'});if(h)lb.insertAdjacentHTML('beforeend',h)};
/* ---------- taps ---------- */
function redraw(){const ps=P();ps.save();ps.scene();ps.side()}
function startRun(o,k,r,pc){const ps=P();if(usedBy(r,k))return;K.k=k.id;
 if(pc){ps.snap();const run={id:ps.uid(),a:o.id,b:null,size:k.size,t:'EMT',wires:[],rt:'direct',pts:[],pc:1,pcs:[],stub:0};KOP={o:o.id,k:k.id};r.runs.push(run);try{psNewRun(run,r,1)}catch(x){console.warn(x)}toRun(run,k);try{psEasy3D.pcApply(run,r)}catch(x){}K.o=null;ps.SEL=run.id;ps.SIDE='sel';redraw();return}
 KOP={o:o.id,k:k.id};ps.TOOL='run';ps.PICK=o.id;ps.tip('');ps.scene();ps.side()}
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-koa],[data-kof],[data-kosel],[data-easy="ko"]');if(!t||!$$('r3v'))return;const ps=P(),r=ps.room();if(!r)return;ev.preventDefault();
 if(t.dataset.easy==='ko'){const o=ps.obj(ps.SEL);if(!o)return;K.o=o.id;K.k=null;const f=kos(o).length?kos(o)[kos(o).length-1].f:'top';K.f=f;ps.side();ps.scene();return}
 const o=ps.obj(K.o||ps.SEL);if(!o)return;
 if(t.dataset.kof){K.f=t.dataset.kof;K.k=null;ps.side();ps.scene();return}
 if(t.dataset.kosel){K.k=K.k===t.dataset.kosel?null:t.dataset.kosel;ps.side();ps.scene();return}
 const a=t.dataset.koa,[c,id]=a.split(':'),F=id&&find(r,id);
 if(c==='done'){K.o=null;K.k=null;ps.side();ps.scene();return}
 if(c==='add'||c==='add3'){ps.snap();let last=null;for(let i=0;i<(c==='add3'?3:1);i++){const k=addKO(o,r,K.f,K.size||'3/4"');if(k)last=k}if(!last){ps.tip('No more room on the '+FN[K.f].toLowerCase()+' for a '+(K.size||'3/4"')+' knockout.');setTimeout(()=>ps.tip(''),3000)}else K.k=last.id;K.o=o.id;redraw();return}
 if(!F)return;
 if(c==='del'){ps.snap();F.o.kos=kos(F.o).filter(x=>x!==F.k);r.runs.forEach(x=>{if(x.ako===F.k.id)delete x.ako});if(K.k===F.k.id)K.k=null;redraw();return}
 if(c==='run'){startRun(F.o,F.k,r,false);return}
 if(c==='pc'){startRun(F.o,F.k,r,true);return}
 if(c==='selrun'){const u=usedBy(r,F.k);if(u){K.o=null;ps.select(u.id)}return}},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!$$('r3v'))return;const ps=P(),r=ps.room();if(!r)return;
 if(t.dataset.kosz){ev.stopImmediatePropagation();if(t.dataset.kosz==='new'){K.size=t.value;return}const F=find(r,t.dataset.kosz);if(!F)return;ps.snap();F.k.size=t.value;const L=lim(F.o,F.k.f,F.k.size);F.k.o=Math.max(-L,Math.min(L,+F.k.o||0));sync(r,F.k);redraw();return}
 if(t.dataset.kov){ev.stopImmediatePropagation();const [id,k]=t.dataset.kov.split(':'),F=find(r,id);if(!F)return;const x=ps.parseIn(ps.ftNum(t.value),null);if(x==null){ps.side();return}const o=F.o,ko=F.k,ln=LN(ko.size);ps.snap();
  if(k==='x'){const L=lim(o,ko.f,ko.size);ko.o=R4(Math.max(-L,Math.min(L,x-W(o,ko.f)/2)))}else if(k==='d')ko.d=R4(Math.max(ln/2,Math.min(o.d-ln/2,x)));else if(k==='h')ko.dn=R4(Math.max(ln/2,Math.min(o.h-ln/2,x)));sync(r,ko);redraw()}},true);
function hook(){const C=window.psCAD;if(!C||C._ko)return false;C._ko=1;const a0=C.after;C.after=function(g,r){const x=a0.apply(this,arguments);try{after(g,r)}catch(e){console.warn(e)}return x};
 const s0=C.side;C.side=function(sd,r,h){let x=s0.apply(this,arguments);try{const ps=P(),o=sd==='sel'&&ps.SEL&&ps.obj(ps.SEL);if(o&&K.o===o.id)x=card(o,r)+x}catch(e){console.warn(e)}return x};return true}
if(!hook())addEventListener('load',hook);
window.psKO={K,HOLE,addKO,find,toRun,freeSpot,taken,get KOP(){return KOP}};
})();
