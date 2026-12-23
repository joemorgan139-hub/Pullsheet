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
const K={o:null,f:'top',k:null,size:null,multi:[],pick:false};let KOP=null,KOM=null;
const css=document.createElement('style');css.textContent=
 '#r3v .kocard{border:2px solid #1d6fd6;border-radius:12px;padding:10px 12px;margin:0 0 10px;background:#f4f8fe}#r3v .kocard b.t{font-size:17px}#r3v .kocard .r3row{flex-wrap:wrap}'+
 '#r3v .kocard [data-kof].on,#r3v .kocard [data-koa].on{background:#1d6fd6;color:#fff;border-color:#1557a8}'+
 '#r3v .korow{border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin:8px 0;background:#fff}#r3v .korow.on{border:2px solid #f0812f}#r3v .korow .h{display:flex;align-items:center;gap:8px;font-weight:700;font-size:16px;cursor:pointer;min-height:44px}#r3v .korow .h i{display:inline-block;width:16px;height:16px;border-radius:999px;border:3px solid #1d6fd6}#r3v .korow.used .h i{border-color:#2b8a3e;background:#2b8a3e}'+
 '#r3v .kostrut{border-top:1px solid var(--line);margin-top:10px;padding-top:8px}#r3v .kostrut>summary{cursor:pointer;min-height:40px;display:flex;align-items:center;gap:6px}#r3v .komul{background:#e7f0fb;border:1px solid #1d6fd6;border-radius:10px;padding:8px 10px;margin:8px 0}#r3v .korow .kom{width:30px;height:30px;min-height:30px;padding:0;border-radius:7px;border:2px solid #1d6fd6;background:#fff;color:#fff;font:800 18px system-ui}#r3v .korow .kom.on{background:#1d6fd6}#r3v .kocon select{min-height:44px;font-size:16px}#r3v .kostrut [data-kost].on{background:#1d6fd6;color:#fff;border-color:#1557a8}'+
 '#r3lb span.kolab{background:#1d6fd6;color:#fff;border-color:#1557a8;font-size:11px;padding:0 5px}#r3lb span.kolab.used{background:#2b8a3e;border-color:#2b8a3e}#r3lb span.kolab.on{background:#f0812f;border-color:#c25a10}';
document.head.appendChild(css);
const kos=o=>Array.isArray(o.kos)?o.kos:(o.kos=[]);
function find(r,id){for(const o of r.objs){const k=(o.kos||[]).find(x=>x.id===id);if(k)return{o,k}}return null}
const usedBy=(r,k)=>r.runs.find(x=>x.ako===k.id||x.bko===k.id);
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
 const k={id:P().uid(),n:nextName(o),f,size,o:v};if(f==='top'||f==='bottom')k.d=R4(Math.min(o.d/2,ln/2+.75));else k.dn=R4(Math.min(o.h/2,ln/2+2));if(o.wst&&(f==='top'||f==='bottom')){const v=strutD(o,r,size);if(v!=null)k.d=v}kos(o).push(k);return k}
/* copy a knockout onto the start of a run */
/* connectors that can go in a knockout: [conduit type, connector, name] */
const CONS=[['EMT','ss','EMT set-screw'],['EMT','comp','EMT compression'],['FMC','straight','Flex straight'],['FMC','45','Flex 45°'],['FMC','90','Flex 90°'],['LFMC','straight','Liquid-tight straight'],['LFMC','45','Liquid-tight 45°'],['LFMC','90','Liquid-tight 90°'],['RMC','lb','Rigid (locknut + bushing)'],['PVC','ma','PVC male adapter']];
const conName=c=>{const x=c&&CONS.find(q=>q[0]===c.t&&q[1]===c.k);return x?x[2]:''};
/* a stand-in run so the connector can be drawn on a knockout before there is a run */
function fakeRun(o,k){const run={id:'ko:'+k.id,a:o.id,b:null,size:k.size,t:k.con.t,ca:k.con.k,wires:[]};if(k.con.w)run.caw=k.con.w;run.af=k.f;run.ao=k.o;if(tb(k.f))run.ad=k.d;else run.adn=k.dn;return run}
function toRun(run,k){run.ako=k.id;run.af=k.f;run.ao=k.o;if(k.f==='top'||k.f==='bottom'){run.ad=k.d;delete run.adn}else{run.adn=k.dn;delete run.ad}run.size=k.size;
 if(k.con){run.t=k.con.t;run.ca=k.con.k;if(k.con.w)run.caw=k.con.w;else delete run.caw;if(run.cdim)delete run.cdim.a}}
window.psKOOf=(run,r)=>{const F=run.ako&&find(r,run.ako);return F&&F.o.id===run.a?F.k:null};
window.psKOApply=(run,r)=>{if(KOP&&KOP.o===run.a){const F=find(r,KOP.k);if(F)toRun(run,F.k);KOP=null}else if(run.ako&&!window.psKOOf(run,r))delete run.ako};
window.psKOClear=()=>{KOP=null};
/* keep runs on their knockout after it moves */
function sync(r,k){const ps=P();r.runs.filter(x=>x.bko===k.id&&x.rt!=='direct').forEach(x=>{x.bf=k.f;x.bo=k.o;if(tb(k.f)){x.bd=k.d;delete x.bdn}else{x.bdn=k.dn;delete x.bd}});r.runs.filter(x=>x.ako===k.id).forEach(x=>{toRun(x,k);if(x.ea&&window.psEasy3D)try{psEasy3D.setLow(x,r,'a')}catch(e){}if(x.pc&&window.psEasy3D)try{psEasy3D.pcApply(x,r)}catch(e){}if(x.supt&&(x.sup||[]).length)ps.autoSupRun(x,x.supt)})}
/* ---------- the card ---------- */
function conUI(o,r,k){const ps=P(),c=k.con;let h='<div class="kocon"><label class="sub r3f" style="font-weight:700">Connector<select data-koconsel="'+k.id+'"><option value="none">None yet</option>'+CONS.map(([t,kk,n])=>'<option value="'+t+':'+kk+'"'+(c&&c.t===t&&c.k===kk?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>';
 if(c&&(c.k==='90'||c.k==='45')&&window.psFit){const G=psFit.geo(fakeRun(o,k),r,'a'),cur=G&&G.w;h+='<div class="r3row"><span class="sub" style="align-self:center">Turns toward</span><button data-kocw="'+k.id+':auto"'+(c.w?'':' class="on"')+'>Where the run goes</button>'+
  ['left','right','front','back','up','down'].filter(w=>{const X=ps.axes(o),v={left:[-X.Rt[0],0,-X.Rt[2]],right:X.Rt,front:X.F,back:[-X.F[0],0,-X.F[2]],up:[0,1,0],down:[0,-1,0]}[w],n=kPt(o,k).d;return Math.abs(v[0]*n[0]+v[1]*n[1]+v[2]*n[2])<.1}).map(w=>'<button data-kocw="'+k.id+':'+w+'"'+(c.w===w?' class="on"':'')+'>'+({left:'Left',right:'Right',front:'Front',back:'Back',up:'Up',down:'Down'})[w]+'</button>').join('')+'</div>'+(G?'<p class="sub">Pipe comes out '+esc(FR(G.d.H))+' off the box, '+esc(FR(G.d.D))+' over'+(cur?', heading '+cur:'')+'.</p>':'')}
 return h+'</div>'}
function card(o,r){const ps=P(),f=K.f,size=K.size||(()=>{try{return JSON.parse(localStorage.getItem('ps3d:easy:last')||'{}').size}catch(x){return null}})()||'3/4"';K.size=size;
 const B=(a,l,on,x)=>'<button data-'+a+(on?' class="on"':'')+(x||'')+'>'+l+'</button>',cnt=g=>kos(o).filter(k=>k.f===g).length;
 let h='<div class="kocard"><b class="t">Knockouts on '+esc(o.name||(ps.TYPES[o.type]||{}).n)+'</b><p class="sub">Pick the side, add knockouts, then run from them. To move one, drag it.</p><div class="r3row">'+
  Object.keys(FN).map(g=>B('kof="'+g+'"',FN[g]+(cnt(g)?' ('+cnt(g)+')':''),g===f)).join('')+'</div>'+
  '<div class="r3row"><label class="sub r3f">Size<select data-kosz="new">'+ps.SIZES.map(s=>'<option'+(s===size?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>'+
  '<button data-koa="add" class="pri" style="background:#1d6fd6;color:#fff;border-color:#1557a8">＋ Add knockout</button><button data-koa="add3">＋ Add 3</button></div>';
 K.multi=K.multi.filter(id=>kos(o).some(k=>k.id===id&&k.f===f&&!usedBy(r,k)));
 if(K.multi.length)h+='<div class="komul"><b>'+K.multi.length+' picked: '+esc(K.multi.map(id=>kos(o).find(k=>k.id===id).n).join(', '))+'</b>'+(K.multi.length>1?'<div class="r3row"><button data-koa="runall" class="pri" style="background:#1d6fd6;color:#fff;border-color:#1557a8">＋ Run them together</button><button data-koa="mclear">Clear</button></div>':'<p class="sub">Pick one more on the '+FN[f].toLowerCase()+' to run them together.</p>')+'</div>';
 else{const free=kos(o).filter(k=>k.f===f&&!usedBy(r,k)).length;if(free>1)h+='<div class="r3row"><button data-koa="pickall">☑ Pick all '+free+' to run together</button></div>'}
 const L=kos(o).filter(k=>k.f===f);if(!L.length)h+='<p class="sub">No knockouts on the '+FN[f].toLowerCase()+' yet.</p>';
 L.forEach(k=>{const u=usedBy(r,k),on=K.k===k.id,isTB=f==='top'||f==='bottom',Wd=W(o,f),inp=(t,l,v)=>'<label class="sub r3f">'+l+'<input data-kov="'+k.id+':'+t+'" value="'+esc(ps.ftin(v))+'"></label>';
  const mp=K.multi.includes(k.id);h+='<div class="korow'+(on?' on':'')+(u?' used':'')+'"><div class="h" data-kosel="'+k.id+'">'+(u?'<i></i>':'<button class="kom'+(mp?' on':'')+'" data-komul="'+k.id+'" title="Pick to run together">'+(mp?'✓':'')+'</button>')+esc(k.n)+' · '+esc(k.size)+' <span class="sub">('+esc(FR(HOLE[k.size]||0))+' hole)</span>'+(u?' <span class="sub">· run '+esc(window.psTag?psTag(u,r):'')+'</span>':'')+'</div>';
  if(on){h+=conUI(o,r,k);h+='<div class="r3row">'+(side(f)?inp('x','From the back',Wd/2+(+k.o||0)):inp('x','From the left edge',Wd/2+(+k.o||0)))+(isTB?inp('d','From the back',k.d):inp('h','Down from the top',k.dn))+
    '<label class="sub r3f">Size<select data-kosz="'+k.id+'">'+ps.SIZES.map(s=>'<option'+(s===k.size?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label></div>'+
    '<div class="r3row">'+(u?'<button data-koa="selrun:'+k.id+'">Show its run</button>':'<button data-koa="run:'+k.id+'" class="pri" style="background:#1d6fd6;color:#fff;border-color:#1557a8">＋ Run from '+esc(k.n)+'</button><button data-koa="pc:'+k.id+'">Piece by piece</button>')+'<button data-koa="del:'+k.id+'">Remove</button></div>'}
  h+='</div>'});
 const g=wallGap(o,r),off=kos(o).filter(k=>strutOff(o,r,k)).map(k=>k.n);
 h+='<details class="kostrut"'+(o.wst||K.more?' open':'')+' data-komore="1"><summary><b>More</b> <span class="sub">close-up, underneath, wall strut</span></summary><div class="r3row"><button data-koa="zoom">🔍 Close-up of the '+FN[f].toLowerCase()+'</button><button data-koa="under">Look underneath</button></div><p><b>Strut on the wall</b>'+(o.wst?' · '+esc(STRUT[o.wst].n):'')+'</p><p class="sub">'+(g==null?'No wall right behind this gear.':'Top and bottom knockouts sit so the pipe lands flat on the strut'+(o.wst?' ('+esc(FR(STRUT[o.wst].d))+' deep'+(g>.05?', gear is '+esc(FR(R4(g)))+' off the wall':'')+').':'.'))+'</p><div class="r3row">'+
  B('kost="none"','No strut',!o.wst)+B('kost="thick"','1-5/8" thick',o.wst==='thick')+B('kost="thin"','7/8" thin',o.wst==='thin')+'</div>'+
  (o.wst&&g!=null?'<div class="r3row"><button data-koa="strut">'+(r.objs.some(q=>q.wsof===o.id)?'Redo the wall strut':'＋ Put strut on the wall')+'</button>'+(r.objs.some(q=>q.wsof===o.id)?'<button data-koa="strutx">Take it off</button>':'')+'</div>':'')+
  (off.length?'<p class="sub" style="color:#b54708">'+esc(off.join(', '))+': pipe won\'t touch the strut. Tap a strut size again to line them up.</p>':'')+'</details>';
 return h+'<div class="r3row"><button data-koa="done">Done with knockouts</button></div></div>'}
window.psGuideX=(B,o,r)=>{if(!o||K.o!==o.id)return null;const ps=P(),k=K.k&&kos(o).find(x=>x.id===K.k);
 if(KOM)return{st:KOM.ids.length+' runs',tx:'Now tap the box or gear they go to. They land side by side (on its open knockouts if it has them).',bt:'<button data-koa="mcancel">Cancel</button>'};
 if(K.multi.length>1)return{st:K.multi.length+' knockouts picked',tx:'on the '+esc(FN[K.f].toLowerCase())+'. Tap a ring to add or take one off.',bt:'<button data-koa="runall" class="pri">＋ Run them together</button><button data-koa="one">Just one</button><button data-koa="mclear">Clear</button>'};
 if(k&&!usedBy(r,k))return{st:'Knockout '+esc(k.n),tx:esc(k.size)+' on the '+esc(FN[k.f].toLowerCase())+(k.con?' with a '+esc(conName(k.con).toLowerCase())+' connector':'. Pick a connector on the right if it needs one')+'. Start the run from it:',bt:'<button data-koa="run:'+k.id+'" class="pri">＋ Run from '+esc(k.n)+'</button><button data-koa="draw:'+k.id+'">✎ Draw it myself</button><button data-koa="pc:'+k.id+'">Piece by piece</button>'};
 return{st:'Knockouts',tx:'Pick the side, then add knockouts on the right. Drag a ring to move it.',bt:'<button data-koa="add" class="pri">＋ Add knockout</button><button data-koa="done">Done</button>'}};
/* ---------- 3D: rings on the gear, labels ---------- */
function after(g,r){const ps=P(),T=ps.V&&ps.V.T;if(!T)return;if(K.o&&ps.SEL!==K.o&&!ZM){K.o=null;K.k=null}
 r.objs.forEach(o=>(o.kos||[]).forEach(k=>{if(k.con&&!usedBy(r,k)&&window.psFit&&psFit.drawEnd)try{psFit.drawEnd(g,fakeRun(o,k),r,'a')}catch(e){console.warn(e)}}));
 r.objs.forEach(o=>(o.kos||[]).forEach(k=>{const q=ps.facePt(o,k.f,k.o,k.f==='top'||k.f==='bottom'?null:k.dn,k.f==='top'||k.f==='bottom'?k.d:null),rr=(HOLE[k.size]||1)/2,u=usedBy(r,k);
  const col=K.k===k.id?0xf0812f:u?0x2b8a3e:0x1d6fd6,m=new T.Mesh(new T.TorusGeometry(rr,Math.max(.08,rr*.14),8,28),new T.MeshBasicMaterial({color:col}));
  m.position.set(q.p[0]+q.d[0]*.06,q.p[1]+q.d[1]*.06,q.p[2]+q.d[2]*.06);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(q.d[0],q.d[1],q.d[2]));m.raycast=()=>{};m.userData={k:'ko'};g.add(m)}))}
const prevLab=window.psLabX;window.psLabX=function(lb,r,V){if(prevLab)try{prevLab(lb,r,V)}catch(e){}const ps=P(),c=$$('r3c');if(!c||!V||!K.o)return;const o=ps.obj(K.o);if(!o)return;const Wc=V.cw||c.clientWidth,H=V.ch||c.clientHeight;let h='';
 kos(o).forEach(k=>{const q=ps.facePt(o,k.f,k.o,k.f==='top'||k.f==='bottom'?null:k.dn,k.f==='top'||k.f==='bottom'?k.d:null),v=new V.T.Vector3(q.p[0]+q.d[0]*2,q.p[1]+q.d[1]*2+1.5,q.p[2]+q.d[2]*2).project(V.cam);if(v.z>1)return;
  h+='<span class="kolab'+(usedBy(r,k)?' used':'')+(K.k===k.id?' on':'')+'" style="left:'+((v.x+1)/2*Wc)+'px;top:'+((1-v.y)/2*H)+'px">'+esc(k.n)+'</span>'});if(h)lb.insertAdjacentHTML('beforeend',h)};
/* ---------- taps ---------- */
function redraw(){const ps=P();ps.save();ps.scene();ps.side()}
function togMulti(o,r,id){const F=find(r,id);if(!F||usedBy(r,F.k))return;if(F.k.f!==K.f){K.multi=[];K.f=F.k.f}const i=K.multi.indexOf(id);if(i>=0)K.multi.splice(i,1);else K.multi.push(id);K.o=o.id}
/* several knockouts on one side: one run from each, all to the gear you tap next, the same way */
function runAll(o,r){const ps=P(),L=K.multi.map(id=>find(r,id)).filter(F=>F&&F.o===o&&!usedBy(r,F.k)).map(F=>F.k);if(L.length<2)return;L.sort((a,b)=>(+a.o||0)-(+b.o||0));
 KOM={o:o.id,ids:L.map(k=>k.id)};KOP={o:o.id,k:L[0].id};K.k=L[0].id;ps.TOOL='run';ps.PICK=o.id;ps.tip('Now tap where the '+L.length+' runs go.');ps.side();ps.scene()}
const nr0=window.psNewRun;window.psNewRun=function(run,r){const M=KOM;const x=nr0?nr0.apply(this,arguments):undefined;
 if(M&&run.a===M.o&&run.ako===M.ids[0]&&run.b){KOM=null;const ps=P(),key=run.plan&&(run.plan.k||run.plan),made=[run];
  M.ids.slice(1).forEach(id=>{const F=find(r,id);if(!F||usedBy(r,F.k))return;const r2={id:ps.uid(),a:run.a,b:run.b,size:F.k.size,t:run.t,wires:[]};toRun(r2,F.k);r.runs.push(r2);try{nr0&&nr0(r2,r)}catch(e){console.warn(e)}
   if(key&&window.psEasy3D&&psEasy3D.plans)try{const c=psEasy3D.plans(r2,r).find(q=>q.k===key);if(c)psEasy3D.usePlan(r2,r,c)}catch(e){console.warn(e)}made.push(r2)});
  {const gid='g'+ps.uid();made.forEach(x2=>x2.grp=gid)}const onKO=landOnKOs(made,r);try{fixStack(made,r)}catch(e){console.warn(e)}made.forEach((x2,i)=>{if(!x2.tag&&window.psTag)try{psTag(x2,r)}catch(e){}});K.multi=[];ps.tip(made.length+' runs made, side by side'+(onKO?', landed on '+onKO:'')+'.');if(ZM)zoomClose();setTimeout(()=>ps.tip(''),3000)}else if(M&&run.a!==M.o)KOM=null;return x};
/* tie each run of a group to an open knockout on the far gear (same side, left to right) */
function landOnKOs(made,r){const ps=P(),B=made[0]&&ps.obj(made[0].b);if(!B||!kos(B).length)return '';const free=kos(B).filter(k=>!usedBy(r,k)&&!r.runs.some(x=>x.bko===k.id));const by={};free.forEach(k=>(by[k.f]=by[k.f]||[]).push(k));
 const fs=Object.keys(by).filter(f=>by[f].length>=made.length).sort((a,b)=>(b===made[0].bf)-(a===made[0].bf));if(!fs.length)return '';const L=by[fs[0]].sort((a,b)=>(+a.o||0)-(+b.o||0));
 made.forEach((run,i)=>{const k=L[i];run.bf=k.f;run.bo=k.o;if(tb(k.f)){run.bd=k.d;delete run.bdn}else{run.bdn=k.dn;delete run.bd}run.bko=k.id;if(k.con){run.cb=k.con.k;if(k.con.w)run.cbw=k.con.w;else delete run.cbw}delete run.plan});
 ps.save();return made.map((x,i)=>L[i].n).join(', ')+' on '+(B.name||'it')}
/* a group must not cross itself: the pipe nearest the far box runs lowest and drops into the nearest spot there */
function fixStack(made,r){const ps=P(),A=ps.obj(made[0].a),B=ps.obj(made[0].b);if(!A||!B||made.length<2||!made.every(x=>typeof x.e==='number'))return;
 const d2=(p,o)=>Math.hypot(p[0]-o.x,p[2]-o.z),aP=x=>{const F=x.ako&&find(r,x.ako);return F?kPt(F.o,F.k).p:[A.x,0,A.z]},bP=x=>ps.facePt(B,x.bf||'top',x.bo||0,x.bdn,x.bd).p;
 const S=made.slice().sort((x,y)=>d2(aP(x),B)-d2(aP(y),B)),E=made.map(x=>x.e).sort((a,b)=>a-b);
 const spots=made.map(x=>({bf:x.bf,bo:x.bo,bd:x.bd,bdn:x.bdn,bko:x.bko,cb:x.cb,cbw:x.cbw,p:bP(x)})).sort((u,v)=>d2(u.p,A)-d2(v.p,A));
 S.forEach((x,i)=>{x.e=E[i];const t=spots[i];['bf','bo','bd','bdn','bko','cb','cbw'].forEach(k=>{if(t[k]==null)delete x[k];else x[k]=t[k]})});ps.save()}
function startRun(o,k,r,pc){const ps=P();if(usedBy(r,k))return;K.k=k.id;
 if(pc){ps.snap();const run={id:ps.uid(),a:o.id,b:null,size:k.size,t:'EMT',wires:[],rt:'direct',pts:[],pc:1,pcs:[],stub:0};KOP={o:o.id,k:k.id};r.runs.push(run);try{psNewRun(run,r,1)}catch(x){console.warn(x)}toRun(run,k);try{psEasy3D.pcApply(run,r)}catch(x){}K.o=null;ps.SEL=run.id;ps.SIDE='sel';redraw();return}
 KOP={o:o.id,k:k.id};ps.TOOL='run';ps.PICK=o.id;ps.tip('');ps.scene();ps.side()}
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-komul],[data-koa],[data-kof],[data-kost],[data-kosel],[data-kocon],[data-kocw],[data-easy="ko"]');if(!t||!$$('r3v'))return;const ps=P(),r=ps.room();if(!r)return;ev.preventDefault();
 if(t.dataset.easy==='ko'){const o=ps.obj(ps.SEL);if(!o)return;K.o=o.id;K.k=null;const f=kos(o).length?kos(o)[kos(o).length-1].f:'top';K.f=f;ps.side();ps.scene();return}
 const o=ps.obj(K.o||ps.SEL);if(!o)return;
 if(t.dataset.komul){ev.stopPropagation();togMulti(o,r,t.dataset.komul);ps.side();ps.scene();return}
 if(t.dataset.kocon||t.dataset.kocw){const [id,a1,a2]=(t.dataset.kocon||t.dataset.kocw).split(':'),F=find(r,id);if(!F)return;ps.snap();if(t.dataset.kocon){if(a1==='none')delete F.k.con;else{const w=F.k.con&&F.k.con.w;F.k.con={t:a1,k:a2};if(w&&(a2==='90'||a2==='45'))F.k.con.w=w;try{localStorage.setItem('ps3d:ko:lastcon',JSON.stringify({t:a1,k:a2}))}catch(x){}}}else{if(!F.k.con)return;if(a1==='auto')delete F.k.con.w;else F.k.con.w=a1}
  K.k=F.k.id;sync(r,F.k);redraw();if(ZM)zoomDraw();return}
 if(t.dataset.kost){ps.snap();if(t.dataset.kost==='none')delete o.wst;else{o.wst=t.dataset.kost;strutAll(o,r);r.objs.filter(q=>q.wsof===o.id).forEach(q=>{q.d=STRUT[o.wst].d;q.thin=o.wst==='thin'?1:undefined});if(r.objs.some(q=>q.wsof===o.id))strutPlace(o,r)}redraw();return}
 if(t.dataset.kof){K.f=t.dataset.kof;K.k=null;ps.side();ps.scene();return}
 if(t.dataset.kosel){const F2=find(r,t.dataset.kosel);if(K.multi.length&&F2&&!usedBy(r,F2.k)){togMulti(o,r,t.dataset.kosel);ps.side();ps.scene();return}K.k=K.k===t.dataset.kosel?null:t.dataset.kosel;ps.side();ps.scene();return}
 const a=t.dataset.koa,[c,id]=a.split(':'),F=id&&find(r,id);
 if(c==='strut'){ps.snap();const e=strutPlace(o,r);if(e){ps.tip(e);setTimeout(()=>ps.tip(''),3500)}redraw();return}
 if(c==='strutx'){ps.snap();r.objs=r.objs.filter(q=>q.wsof!==o.id);redraw();return}
 if(c==='mclear'){K.multi=[];ps.side();ps.scene();if(ZM)zoomDraw();return}
 if(c==='mcancel'){KOM=null;KOP=null;ps.TOOL=null;ps.PICK=null;ps.tip('');ps.side();ps.scene();return}
 if(c==='runall'){if(ZM)zoomClose();runAll(o,r);return}
 if(c==='zoom'){zoomOpen(o,K.f);return}
 if(c==='under'){if(window.psLookUnder)psLookUnder(o);K.f='bottom';ps.side();ps.scene();return}
 if(c==='done'){K.o=null;K.k=null;K.multi=[];ps.side();ps.scene();return}
 if(c==='add'||c==='add3'){ps.snap();let last=null;for(let i=0;i<(c==='add3'?3:1);i++){const k=addKO(o,r,K.f,K.size||'3/4"');if(k)last=k}if(!last){ps.tip('No more room on the '+FN[K.f].toLowerCase()+' for a '+(K.size||'3/4"')+' knockout.');setTimeout(()=>ps.tip(''),3000)}else if(c==='add3'){const L=kos(o).filter(k=>k.f===K.f&&!usedBy(r,k));K.multi=L.slice(-3).map(k=>k.id);K.k=null}else K.k=last.id;K.o=o.id;redraw();return}
 if(c==='pickall'){if(ZM)K.f=ZM.f;K.multi=kos(o).filter(k=>k.f===K.f&&!usedBy(r,k)).map(k=>k.id);K.k=null;ps.side();ps.scene();return}
 if(c==='one'){const id0=K.multi[0];K.multi=[];K.k=id0||null;ps.side();ps.scene();return}
 if(!F)return;
 if(c==='del'){ps.snap();F.o.kos=kos(F.o).filter(x=>x!==F.k);r.runs.forEach(x=>{if(x.ako===F.k.id)delete x.ako});if(K.k===F.k.id)K.k=null;redraw();return}
 if(c==='run'){if(ZM)zoomClose();startRun(F.o,F.k,r,false);return}
 if(c==='draw'){if(ZM)zoomClose();startRun(F.o,F.k,r,false);setTimeout(()=>{const b=document.querySelector('#r3guide [data-easy="drawown"]');if(b)b.click()},30);return}
 if(c==='pc'){if(ZM)zoomClose();startRun(F.o,F.k,r,true);return}
 if(c==='selrun'){const u=usedBy(r,F.k);if(u){K.o=null;ps.select(u.id)}return}},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!$$('r3v'))return;const ps=P(),r=ps.room();if(!r)return;
 if(t.dataset.koconsel){ev.stopImmediatePropagation();const F=find(r,t.dataset.koconsel);if(!F)return;ps.snap();const v=t.value;if(v==='none')delete F.k.con;else{const [a1,a2]=v.split(':'),w=F.k.con&&F.k.con.w;F.k.con={t:a1,k:a2};if(w&&(a2==='90'||a2==='45'))F.k.con.w=w}K.k=F.k.id;sync(r,F.k);redraw();if(ZM)zoomDraw();return}
 if(t.dataset.kosz){ev.stopImmediatePropagation();if(t.dataset.kosz==='new'){K.size=t.value;return}const F=find(r,t.dataset.kosz);if(!F)return;ps.snap();F.k.size=t.value;const L=lim(F.o,F.k.f,F.k.size);F.k.o=Math.max(-L,Math.min(L,+F.k.o||0));if(F.o.wst)strutFit(F.o,r,F.k);sync(r,F.k);redraw();return}
 if(t.dataset.kov){ev.stopImmediatePropagation();const [id,k]=t.dataset.kov.split(':'),F=find(r,id);if(!F)return;const x=ps.parseIn(ps.ftNum(t.value),null);if(x==null){ps.side();return}const o=F.o,ko=F.k,ln=LN(ko.size);ps.snap();
  if(k==='x'){const L=lim(o,ko.f,ko.size);ko.o=R4(Math.max(-L,Math.min(L,x-W(o,ko.f)/2)))}else if(k==='d')ko.d=R4(Math.max(ln/2,Math.min(o.d-ln/2,x)));else if(k==='h')ko.dn=R4(Math.max(ln/2,Math.min(o.h-ln/2,x)));sync(r,ko);redraw()}},true);
/* ---------- strut on the wall behind the gear: top/bottom knockouts sit so the pipe lands flat on the strut ---------- */
const STRUT={thick:{n:'1-5/8" strut',d:1.625},thin:{n:'7/8" strut',d:.875}};
/* how far the back of the gear is from the wall behind it (null = no wall within 12") */
function wallGap(o,r){const ps=P(),X=ps.axes(o),bx=o.x-X.F[0]*o.d/2,bz=o.z-X.F[2]*o.d/2,dx=-X.F[0],dz=-X.F[2];let best=null;
 ps.edges(r).forEach(E=>{const ex=E.bx-E.ax,ez=E.bz-E.az,den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)return;const t=((E.ax-bx)*ez-(E.az-bz)*ex)/den,u=((E.ax-bx)*dz-(E.az-bz)*dx)/den;if(t>-.6&&u>=-1e-6&&u<=1+1e-6&&(best==null||t<best))best=t});
 return best!=null&&best<=12?Math.max(0,best):null}
/* knockout center from the back of the gear so the conduit touches the strut face */
function strutD(o,r,size){const S=STRUT[o.wst];if(!S)return null;const g=wallGap(o,r)||0,ln=LN(size),od=(P().OD[size]||1);return R4(Math.max(ln/2,Math.min(o.d-ln/2,S.d+od/2-g)))}
function strutFit(o,r,k){const v=strutD(o,r,k.size);if(v==null||!tb(k.f))return false;k.d=v;return true}
function strutAll(o,r){kos(o).forEach(k=>{if(strutFit(o,r,k))sync(r,k)})}
/* is the pipe off the strut (gear set out from the wall, or the knockout can't reach)? */
function strutOff(o,r,k){const S=STRUT[o.wst];if(!S||!tb(k.f))return false;const g=wallGap(o,r)||0;return Math.abs((+k.d||0)+g-(S.d+(P().OD[k.size]||1)/2))>.13}
/* put strut pieces on the wall above (and below, when there are bottom knockouts) */
function strutPlace(o,r){const ps=P(),S=STRUT[o.wst||'thick'],g=wallGap(o,r);if(g==null)return 'No wall behind '+(o.name||'this gear')+'. Move it against a wall first.';
 const X=ps.axes(o),wx=o.x-X.F[0]*(o.d/2+g),wz=o.z-X.F[2]*(o.d/2+g),cx=wx+X.F[0]*S.d/2,cz=wz+X.F[2]*S.d/2;
 r.objs=r.objs.filter(q=>q.wsof!==o.id);
 const K2=kos(o),span=(f)=>{const L=K2.filter(k=>k.f===f);if(!L.length)return null;let a=Math.min(...L.map(k=>+k.o-LN(k.size)/2)),b=Math.max(...L.map(k=>+k.o+LN(k.size)/2));return[a,b]},
  top=Math.min(r.h,ps.ceilAt?ps.ceilAt(o.x,o.z,o.y+o.h,r):r.h);let n=0;
 const add=(y,sp)=>{const a=sp?sp[0]-6:-o.w/2,b=sp?sp[1]+6:o.w/2,w=Math.max(12,Math.min(o.w+12,b-a)),mid=(a+b)/2;n++;
  r.objs.push({id:ps.uid(),type:'rack',name:'Wall strut '+n+' ('+(o.name||'gear')+')',w:R4(w),d:S.d,h:1.625,y:R4(y),x:cx+X.Rt[0]*mid,z:cz+X.Rt[2]*mid,rot:o.rot||0,v:0,a:'',cond:'auto',mt:'wall',tiers:1,wsof:o.id,thin:o.wst==='thin'?1:undefined})};
 const st=span('top')||null;for(let y=o.y+o.h+12;y<=top-8;y+=48)add(y,st);
 const sb=span('bottom');if(sb&&o.y>=14)add(Math.max(2,o.y-12),sb);
 if(!n)return 'No room on the wall for strut.';strutAll(o,r);return null}
/* ---------- press and drag a knockout ring along its side of the gear ---------- */
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],tb=f=>f==='top'||f==='bottom';
function kPt(o,k){return P().facePt(o,k.f,k.o,tb(k.f)?null:k.dn,tb(k.f)?k.d:null)}
/* face spot (o, d or dn) for a point in the room, clamped to the face */
function faceXY(o,k,p){const ps=P(),X=ps.axes(o),ln=LN(k.size),rel=[p.x-o.x,p.y-o.y,p.z-o.z],L=lim(o,k.f,k.size);let off,v;
 if(tb(k.f)){off=dot(rel,X.Rt);v=R4(Math.max(ln/2,Math.min(o.d-ln/2,dot(rel,X.F)+o.d/2)))}
 else{off=side(k.f)?dot(rel,X.F):dot(rel,X.Rt);v=R4(Math.max(ln/2,Math.min(o.h-ln/2,o.y+o.h-p.y)))}
 return{o:R4(Math.max(-L,Math.min(L,off))),v}}
/* would this spot overlap another knockout's locknut or a run end on the same face? */
function clash(o,k,off,v,r){const ln=LN(k.size);for(const q of kos(o)){if(q===k||q.f!==k.f)continue;const qv=tb(q.f)?+q.d||0:+q.dn||0;if(Math.hypot((+q.o||0)-off,qv-v)<(LN(q.size)+ln)/2+.125-1e-6)return q.n}
 for(const x of r.runs)for(const en of['a','b'])if(x[en]===o.id&&(x[en+'f']||'top')===k.f&&!(en==='a'&&x.ako)&&Math.abs((+x[en+'o']||0)-off)<(LN(x.size)+ln)/2-1e-6)return 'a run';return null}
let KD=null;
function hitKO(ev,cv){const ps=P(),V=ps.V,r=ps.room();if(!V||!r||ps.TOOL)return null;const b=cv.getBoundingClientRect();let best=null;
 r.objs.forEach(o=>{if(o.id!==ps.SEL&&o.id!==K.o)return;kos(o).forEach(k=>{const q=kPt(o,k),c=new V.T.Vector3(q.p[0]+q.d[0]*.06,q.p[1]+q.d[1]*.06,q.p[2]+q.d[2]*.06).project(V.cam);if(c.z>1)return;
  const x=b.left+(c.x+1)/2*b.width,y=b.top+(1-c.y)/2*b.height,d=Math.hypot(x-ev.clientX,y-ev.clientY);if(d<=26&&(!best||d<best.d))best={o,k,d}})});return best}
function cvOf(ev){const t=ev.target;return t&&t.tagName==='CANVAS'&&t.closest&&t.closest('#r3c')?t:null}
addEventListener('pointerdown',ev=>{const cv=cvOf(ev);if(!cv||ev.button>0||ev.shiftKey||KD)return;const h=hitKO(ev,cv);if(!h)return;ev.stopPropagation();ev.preventDefault();
 try{cv.setPointerCapture(ev.pointerId)}catch(x){}KD={id:ev.pointerId,cv,o:h.o,k:h.k,x:ev.clientX,y:ev.clientY,moved:false,add:ev.ctrlKey||ev.metaKey}},true);
addEventListener('pointermove',ev=>{if(!KD||ev.pointerId!==KD.id)return;ev.stopPropagation();const ps=P(),r=ps.room(),V=ps.V,{o,k,cv}=KD;
 if(!KD.moved){if(Math.hypot(ev.clientX-KD.x,ev.clientY-KD.y)<=4)return;KD.moved=true;ps.snap();K.o=o.id;K.f=k.f;K.k=k.id}
 const b=cv.getBoundingClientRect(),rc=new V.T.Raycaster();rc.setFromCamera(new V.T.Vector2((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1),V.cam);
 const q=kPt(o,k),n=new V.T.Vector3(q.d[0],q.d[1],q.d[2]),pl=new V.T.Plane().setFromNormalAndCoplanarPoint(n,new V.T.Vector3(q.p[0],q.p[1],q.p[2])),p=new V.T.Vector3();if(!rc.ray.intersectPlane(pl,p))return;
 const s=faceXY(o,k,p),cur=tb(k.f)?k.d:k.dn;if(s.o===+k.o&&s.v===+cur)return;const who=clash(o,k,s.o,s.v,r);if(who){ps.tip(k.n+' would hit '+who+'.');return}
 k.o=s.o;if(tb(k.f))k.d=s.v;else k.dn=s.v;sync(r,k);ps.scene();
 ps.tip(k.n+': '+FR(R4(k.o+W(o,k.f)/2))+' from the left edge, '+FR(s.v)+(tb(k.f)?' from the back':' down from the top'))},true);
function kdEnd(ev){if(!KD||ev.pointerId!==KD.id)return;ev.stopPropagation();const ps=P(),{o,k,moved}=KD,KD0add=KD.add;KD=null;
 if(moved){ps.tip('');ps.save();ps.side();return}if(KD0add||(K.multi.length&&K.o===o.id&&!usedBy(ps.room(),k))){togMulti(o,ps.room(),k.id);ps.side();ps.scene();return}K.o=o.id;K.f=k.f;K.k=k.id;ps.side();ps.scene()}
addEventListener('pointerup',kdEnd,true);addEventListener('pointercancel',kdEnd,true);
/* ---------- close-up of one face: big flat drawing, drag knockouts to where they go ---------- */
let ZM=null;/* {o:id,f,drag} */
const FX={top:'Top, seen from above',bottom:'Bottom, seen from above (as if you could see through)',left:'Left side, seen from the left',right:'Right side, seen from the right',back:'Back, seen from the front (as if you could see through)'};
/* face size and how a knockout maps to the flat drawing (x across, y down) */
function fz(o,f){if(tb(f))return{W:o.w,Hh:o.d,x:k=>W(o,f)/2+(+k.o||0),y:k=>+k.d||0,from:(x,y)=>({o:x-o.w/2,v:y})};
 if(f==='left')return{W:o.d,Hh:o.h,x:k=>o.d/2+(+k.o||0),y:k=>+k.dn||0,from:(x,y)=>({o:x-o.d/2,v:y})};
 if(f==='right')return{W:o.d,Hh:o.h,x:k=>o.d/2-(+k.o||0),y:k=>+k.dn||0,from:(x,y)=>({o:o.d/2-x,v:y})};
 return{W:o.w,Hh:o.h,x:k=>o.w/2+(+k.o||0),y:k=>+k.dn||0,from:(x,y)=>({o:x-o.w/2,v:y})}}
function zoomHTML(){const ps=P(),r=ps.room(),o=r&&ps.obj(ZM.o);if(!o)return '';const f=ZM.f,Z=fz(o,f),box=$$('kozm'),vw=Math.min(innerWidth-40,1000),vh=Math.min(innerHeight-260,640),pad=58,sc=Math.min((vw-pad*2)/Z.W,(vh-pad*2)/Z.Hh),w=Z.W*sc+pad*2,h=Z.Hh*sc+pad*2;
 let g='<svg id="kozsv" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" data-sc="'+sc+'" data-pad="'+pad+'"><rect x="'+pad+'" y="'+pad+'" width="'+Z.W*sc+'" height="'+Z.Hh*sc+'" fill="#eef1f4" stroke="#495057" stroke-width="2" rx="3"/>';
 /* grid every inch, darker every 6 */
 for(let x=1;x<Z.W;x++)g+='<line x1="'+(pad+x*sc)+'" y1="'+pad+'" x2="'+(pad+x*sc)+'" y2="'+(pad+Z.Hh*sc)+'" stroke="'+(x%6?'#dde2e7':'#b8c0c8')+'"/>';
 for(let y=1;y<Z.Hh;y++)g+='<line x1="'+pad+'" y1="'+(pad+y*sc)+'" x2="'+(pad+Z.W*sc)+'" y2="'+(pad+y*sc)+'" stroke="'+(y%6?'#dde2e7':'#b8c0c8')+'"/>';
 const lab=(x,y,t,a)=>'<text x="'+x+'" y="'+y+'" font-size="14" font-weight="700" fill="#495057" text-anchor="'+(a||'middle')+'">'+esc(t)+'</text>';
 if(tb(f)){g+=lab(pad+Z.W*sc/2,pad-12,'BACK (wall side)')+lab(pad+Z.W*sc/2,pad+Z.Hh*sc+24,'FRONT (door)');g+=lab(pad-6,pad+Z.Hh*sc/2,'Left','end')+lab(pad+Z.W*sc+6,pad+Z.Hh*sc/2,'Right','start')}
 else{g+=lab(pad+Z.W*sc/2,pad-12,'TOP');if(side(f)){g+=lab(pad-6,pad+Z.Hh*sc/2,f==='left'?'Back':'Front','end')+lab(pad+Z.W*sc+6,pad+Z.Hh*sc/2,f==='left'?'Front':'Back','start')}else g+=lab(pad-6,pad+Z.Hh*sc/2,'Left','end')+lab(pad+Z.W*sc+6,pad+Z.Hh*sc/2,'Right','start')}
 /* where the strut puts the pipe */
 if(tb(f)&&o.wst){const L=kos(o).filter(k=>k.f===f);const yy=strutD(o,r,L.length?L[0].size:(K.size||'3/4"'));if(yy!=null)g+='<line x1="'+pad+'" y1="'+(pad+yy*sc)+'" x2="'+(pad+Z.W*sc)+'" y2="'+(pad+yy*sc)+'" stroke="#2b8a3e" stroke-dasharray="6 5" stroke-width="2"/>'+lab(pad+Z.W*sc-4,pad+yy*sc-6,'pipe on '+STRUT[o.wst].n,'end')}
 kos(o).filter(k=>k.f===f).forEach(k=>{const cx=pad+Z.x(k)*sc,cy=pad+Z.y(k)*sc,hr=(HOLE[k.size]||1)/2*sc,lr=LN(k.size)/2*sc,on=K.k===k.id||K.multi.includes(k.id),u=usedBy(r,k),col=on?'#f0812f':u?'#2b8a3e':'#1d6fd6';
  g+='<g class="kozk" data-kozk="'+k.id+'" style="cursor:grab"><circle cx="'+cx+'" cy="'+cy+'" r="'+lr+'" fill="none" stroke="'+col+'" stroke-dasharray="4 3" stroke-width="2"/><circle cx="'+cx+'" cy="'+cy+'" r="'+hr+'" fill="'+col+'" fill-opacity=".18" stroke="'+col+'" stroke-width="3"/><circle cx="'+cx+'" cy="'+cy+'" r="'+Math.max(lr,22)+'" fill="transparent"/>'+
   '<text x="'+cx+'" y="'+(cy+5)+'" font-size="15" font-weight="800" text-anchor="middle" fill="'+col+'" pointer-events="none">'+esc(k.n)+'</text>'+(k.con?'<text x="'+cx+'" y="'+(cy+Math.max(lr,22)+16)+'" font-size="12" font-weight="700" text-anchor="middle" fill="#495057" pointer-events="none">'+esc(conName(k.con))+'</text>':'')+'</g>'});
 g+='</svg>';const sel=K.k&&kos(o).find(k=>k.id===K.k&&k.f===f);
 const info=sel?esc(sel.n)+' · '+esc(sel.size)+': '+esc(FR(R4(Z.x(sel))))+' from the '+(f==='right'?'front':side(f)?'back':'left')+' edge, '+esc(FR(Z.y(sel)))+(tb(f)?' from the back':' down from the top'):'Drag a knockout. Tap one to pick it.';
 return '<div class="kozh"><b>'+esc(o.name||'')+' · '+esc(FX[f])+'</b><button data-koz="x" class="pri">Done</button></div><div class="r3row kozf">'+Object.keys(FN).map(g2=>'<button data-koz="f:'+g2+'"'+(g2===f?' class="on"':'')+'>'+FN[g2]+'</button>').join('')+'</div>'+
  '<div class="kozw">'+g+'</div><div class="r3row kozb"><span id="kozi">'+info+'</span><span style="flex:1"></span><label class="sub r3f">Size<select data-kozsz>'+ps.SIZES.map(s2=>'<option'+(s2===(K.size||'3/4"')?' selected':'')+'>'+esc(s2)+'</option>').join('')+'</select></label><button data-koz="add" class="pri">＋ Add knockout</button>'+(sel?'<button data-koz="del">Remove '+esc(sel.n)+'</button>':'')+'</div>'+(sel?'<div class="kozcon">'+conUI(o,r,sel)+'</div>':'')+(K.multi.length>1?'<div class="r3row komul"><b>'+K.multi.length+' picked</b><button data-koa="runall" class="pri">＋ Run them together</button><button data-koa="mclear">Clear</button></div>':(kos(o).filter(k=>k.f===f&&!usedBy(r,k)).length>1?'<div class="r3row"><button data-koa="pickall">☑ Pick all on this side to run together</button></div>':''))+(sel&&!usedBy(r,sel)?'<div class="r3row"><button data-koa="run:'+sel.id+'" class="pri">＋ Run from '+esc(sel.n)+(sel.con?' ('+esc(conName(sel.con))+')':'')+'</button><button data-koa="pc:'+sel.id+'">Piece by piece</button></div>':'')}
function zoomOpen(o,f){ZM={o:o.id,f};K.o=o.id;K.f=f;let d=$$('kozm');if(!d){d=document.createElement('div');d.id='kozm';document.body.appendChild(d)}d.style.display='flex';zoomDraw()}
function zoomDraw(){const d=$$('kozm');if(!d||!ZM)return;d.innerHTML='<div class="kozc">'+zoomHTML()+'</div>'}
function zoomClose(){ZM=null;const d=$$('kozm');if(d)d.style.display='none';const ps=P();ps.side();ps.scene()}
document.addEventListener('toggle',ev=>{const d=ev.target;if(d&&d.dataset&&d.dataset.komore)K.more=d.open},true);
const zcss=document.createElement('style');zcss.textContent='#kozm{position:fixed;inset:0;z-index:60;background:rgba(20,24,28,.55);display:none;align-items:center;justify-content:center}#kozm .kozc{background:#fff;border-radius:16px;padding:14px 16px;max-width:calc(100vw - 20px);max-height:calc(100vh - 20px);overflow:auto;box-shadow:0 10px 40px rgba(0,0,0,.35);font:16px system-ui}'+
 '#kozm .kozh{display:flex;align-items:center;gap:10px;justify-content:space-between;font-size:18px}#kozm button{min-height:48px;padding:0 16px;border-radius:10px;border:1px solid #c9ced4;background:#fff;font:600 16px system-ui;cursor:pointer}#kozm button.pri,#kozm button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}'+
 '#kozm .r3row{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;align-items:center}#kozm .kozw{touch-action:none;user-select:none;display:flex;justify-content:center}#kozm #kozi{font-weight:700}#kozm select{min-height:44px;font-size:16px;margin-left:6px}';document.head.appendChild(zcss);
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-koz]');if(!t||!ZM)return;ev.preventDefault();const ps=P(),r=ps.room(),o=ps.obj(ZM.o);if(!o)return;const a=t.dataset.koz;
 if(a==='x'){zoomClose();return}if(a.startsWith('f:')){ZM.f=a.slice(2);K.f=ZM.f;K.k=null;zoomDraw();return}
 if(a==='add'){ps.snap();const k=addKO(o,r,ZM.f,K.size||'3/4"');if(!k){ps.tip('No more room on the '+FN[ZM.f].toLowerCase()+'.');setTimeout(()=>ps.tip(''),2500)}else K.k=k.id;ps.save();ps.scene();zoomDraw();return}
 if(a==='del'){const F=K.k&&find(r,K.k);if(!F)return;ps.snap();F.o.kos=kos(F.o).filter(x=>x!==F.k);r.runs.forEach(x=>{if(x.ako===F.k.id)delete x.ako});K.k=null;ps.save();ps.scene();zoomDraw()}});
document.addEventListener('change',ev=>{if(!ZM||!ev.target.matches||!ev.target.matches('[data-kozsz]'))return;K.size=ev.target.value});
let ZD=null;
document.addEventListener('pointerdown',ev=>{if(!ZM)return;const gk=ev.target.closest&&ev.target.closest('[data-kozk]');if(!gk)return;const ps=P(),r=ps.room(),F=find(r,gk.dataset.kozk);if(!F)return;ev.preventDefault();
 ZD={id:ev.pointerId,F,x:ev.clientX,y:ev.clientY,moved:false};K.k=F.k.id;try{gk.setPointerCapture(ev.pointerId)}catch(x){}});
document.addEventListener('pointermove',ev=>{if(!ZD||ev.pointerId!==ZD.id)return;const sv=$$('kozsv');if(!sv)return;const ps=P(),r=ps.room(),{o,k}=ZD.F;
 if(!ZD.moved){if(Math.hypot(ev.clientX-ZD.x,ev.clientY-ZD.y)<=3)return;ZD.moved=true;ps.snap()}
 const b=sv.getBoundingClientRect(),sc=+sv.dataset.sc,pad=+sv.dataset.pad,Z=fz(o,k.f),x=(ev.clientX-b.left-pad)/sc,y=(ev.clientY-b.top-pad)/sc,q=Z.from(x,y),ln=LN(k.size),L=lim(o,k.f,k.size);
 const no=R4(Math.max(-L,Math.min(L,q.o))),nv=R4(Math.max(ln/2,Math.min((tb(k.f)?o.d:o.h)-ln/2,q.v)));const who=clash(o,k,no,nv,r);if(who){const i=$$('kozi');if(i)i.textContent=k.n+' would hit '+who+'.';return}
 k.o=no;if(tb(k.f))k.d=nv;else k.dn=nv;sync(r,k);zoomDraw();ps.scene()});
const zEnd=ev=>{if(!ZD||ev.pointerId!==ZD.id)return;const ps=P(),m=ZD.moved,F=ZD.F;ZD=null;if(m)ps.save();else if(K.multi.length&&!usedBy(ps.room(),F.k)){togMulti(F.o,ps.room(),F.k.id);K.k=null}zoomDraw();ps.side()};
document.addEventListener('pointerup',zEnd);document.addEventListener('pointercancel',zEnd);
/* which face of the gear a 3D tap landed on */
function faceOfHit(o,h){const ps=P(),T=ps.V.T;if(!h.face)return null;const n=h.face.normal.clone().transformDirection(h.object.matrixWorld),X=ps.axes(o),v=[n.x,n.y,n.z],d=(a)=>a[0]*v[0]+a[1]*v[1]+a[2]*v[2];
 if(v[1]>.7)return 'top';if(v[1]<-.7)return 'bottom';if(d(X.Rt)>.7)return 'right';if(d(X.Rt)<-.7)return 'left';if(d(X.F)<-.7)return 'back';return 'front'}
/* second tap on the picked gear opens the close-up of the side you tapped */
let TP=null;
addEventListener('pointerdown',ev=>{const t=ev.target;TP=null;if(!t||t.id!=='r3c'||ev.button>0)return;const ps=P();if(ps.TOOL||!ps.SEL)return;TP={id:ev.pointerId,x:ev.clientX,y:ev.clientY,sel:ps.SEL}},true);
addEventListener('pointerup',ev=>{const T0=TP;TP=null;if(!T0||ev.pointerId!==T0.id||Math.hypot(ev.clientX-T0.x,ev.clientY-T0.y)>5)return;const ps=P(),V=ps.V,cv=ev.target&&ev.target.id==='r3c'?ev.target:$$('r3c');if(!V||!cv||ps.TOOL)return;
 const b=cv.getBoundingClientRect(),rc=new V.T.Raycaster();rc.setFromCamera(new V.T.Vector2((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1),V.cam);const h=rc.intersectObjects(V.meshes,false)[0];
 if(!h||h.object.userData.id!==T0.sel)return;const o=ps.obj(T0.sel),Ty=o&&ps.TYPES[o.type]||{};if(!o||!(Ty.live||o.type==='jbox')||Ty.rack||Ty.struct)return;const f=faceOfHit(o,h);
 setTimeout(()=>{if(f==='front'){ps.tip('That is the door side. Tap the top, bottom, a side or the back to lay out knockouts.');setTimeout(()=>ps.tip(''),3000);return}if(f)zoomOpen(o,f)},0)},true);
function hook(){const C=window.psCAD;if(!C||C._ko)return false;C._ko=1;const a0=C.after;C.after=function(g,r){const x=a0.apply(this,arguments);try{after(g,r)}catch(e){console.warn(e)}return x};
 const s0=C.side;C.side=function(sd,r,h){let x=s0.apply(this,arguments);try{const ps=P(),o=sd==='sel'&&ps.SEL&&ps.obj(ps.SEL);if(o&&K.o===o.id)x=card(o,r)+x}catch(e){console.warn(e)}return x};return true}
if(!hook())addEventListener('load',hook);
window.psKO={fixStack,landOnKOs,runAll,togMulti,get KOM(){return KOM},clearKOM(){KOM=null},CONS,conName,fakeRun,zoomOpen,zoomClose,get ZM(){return ZM},faceOfHit,K,HOLE,STRUT,wallGap,strutD,strutPlace,strutOff,addKO,find,toRun,freeSpot,taken,kPt,get KD(){return KD},get KOP(){return KOP}};
})();
