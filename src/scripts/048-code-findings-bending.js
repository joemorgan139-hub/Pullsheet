/* ===== Code findings, offsets and saddles, bending calculator (conduit engine beta, test copy).
   Findings: status, location, measured, required, article + edition, explanation, fix; pins in 3D and on the plan.
   Code edition setting + local changes (amendments). Only NEC 2023 rules are built in.
   Written for Pullsheet. Bending math from psCE (public trigonometry). ===== */
(function(){
const P=()=>window.ps3D,ED='2023';
const V3={a:(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]],s:(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],m:(p,k)=>[p[0]*k,p[1]*k,p[2]*k],l:p=>Math.hypot(p[0],p[1],p[2]),d:(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],n:p=>{const L=Math.hypot(p[0],p[1],p[2])||1;return[p[0]/L,p[1]/L,p[2]/L]},x:(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]]};
function nec(){if(!PM.nec||typeof PM.nec!=='object')PM.nec={ed:ED,am:[]};if(!Array.isArray(PM.nec.am))PM.nec.am=[];return PM.nec}
/* plain-language fixes by article (the finding text already says what is wrong) */
const FIX=[[/^110\.26\(A\)\(1\)/,'Move it out from the wall (or from the equipment across from it) until the depth is clear, or turn it to face open floor.'],[/^110\.26\(A\)\(3\)/,'Pick a spot with a higher ceiling, or a shorter piece of equipment.'],[/^110\.26\(A\)\(2\)|^110\.26\(A\)$/,'Move the item out of the working space, or move the equipment.'],
 [/^110\.26\(C\)\(2\)/,'Add a second entrance to the working space, or confirm a clear exit path.'],[/^110\.26\(C\)\(3\)/,'Make the door swing out with listed panic hardware.'],[/^110\.26\(E\)/,'Reroute the pipe or duct out of the space above the equipment.'],
 [/^240\.24|^404\.8/,'Lower the equipment so the highest handle is 6\'-7" or less.'],[/^3\d\d\.26/,'Add a pull box or conduit body so no section has more than 360° of bends.'],[/^3\d\d\.24/,'Use a bigger bend radius, or leave more straight between bends.'],
 [/^3\d\d\.30/,'Add or move supports as shown.'],[/^Ch\. 9/,'Use a bigger conduit or fewer wires.'],[/^210\.19|^215\.2/,'Use a bigger wire, or shorten the run.'],[/^Clearance/,'Space the conduits farther apart.'],[/^220\.40|^408\.30/,'Use bigger equipment, or move load to another panel.'],[/^—$/,'Move it clear.']];
function locOf(f,r){const ps=P(),o=r.objs.find(x=>x.id===f.id);if(o){const F=ps.front(o);return[o.x+F.x*o.d/2,o.y+o.h,o.z+F.z*o.d/2].map(v=>Math.round(v*100)/100)}
 const run=r.runs.find(x=>x.id===f.id);if(run){const g=ps.route(run,r);if(g){const q=ps.pathAt(g,g.len/2);if(q)return q.p.map(v=>Math.round(v*100)/100)}}return null}
function enrich(out,r){const am=nec().am.filter(a=>a&&a.art);const res=[];
 out.forEach(f=>{f.ed='NEC '+ED;if(!f.loc&&(f.st==='bad'||f.st==='chk'))f.loc=locOf(f,r);if(!f.fix&&(f.st==='bad'||f.st==='chk')){const m=FIX.find(x=>x[0].test(f.art||''));if(m)f.fix=m[1]}
  const a=am.find(x=>String(f.art||'').startsWith(String(x.art).trim()));if(a){f.local=a.note||'Local change';if(a.st==='off'){if(f.st==='bad'||f.st==='chk')res.push(Object.assign({},f,{st:'info',t:'Not checked here (local change): '+f.t}));return}if((a.st==='chk'||a.st==='bad')&&(f.st==='bad'||f.st==='chk'))f.st=a.st}
  res.push(f)});return res}
/* ---------- pins: numbered problems in 3D and on the plan ---------- */
let PINS=[];
function pinsFor(r,c){let n=0;return (c||P().check(r)).filter(f=>(f.st==='bad'||f.st==='chk')&&f.loc).map(f=>({p:f.loc,st:f.st,n:++n,id:f.id,f}))}
function pins(g,r){PINS=pinsFor(r).map((x,i)=>Object.assign(x,{i}))}
function pinList(){return PINS}
function goPin(i){const x=PINS[i],ps=P();if(!x)return;ps.SEL=x.id;ps.SIDE='nec';ps.scene();ps.side();setTimeout(()=>{const el=document.querySelector('#r3p [data-pin="'+x.n+'"]');if(el){el.scrollIntoView({block:'center'});el.style.outline='3px solid #1d6fd6'}},30)}
function where(p){const F=P().ftin;return p?'from left '+F(p[0])+', from back '+F(p[2])+', height '+F(p[1]):''}
function fmt(v,f){if(v==null||v==='')return '';if(typeof v==='number')return(f&&/°|%/.test(String(f))?v:psCAD.inch(v));return String(v)}
function necHtml(r){const ps=P(),e=ps.esc,c=ps.check(r),N=nec(),ic={bad:'✗',ok:'✓',chk:'?',info:'•'},cl={bad:'#c1121f',ok:'#2b8a3e',chk:'#b26b00',info:'#55606a'};
 const probs=pinsFor(r,c),pn=new Map(probs.map(x=>[x.f,x.n]));let h='<h3>Code check</h3><div class="r3row">'+ps.fld('Code edition','<select data-necf="ed"><option value="2023" selected>NEC 2023</option><option disabled>NEC 2026 (not built yet)</option><option disabled>NEC 2020 (not built yet)</option></select>')+'</div>'+
  '<p class="sub">A helper, not an inspection. Article numbers are for reference: check the code book, local changes and your inspector. Problems are numbered and pinned in the 3D view and on the plan sheet the room was traced from.</p>';
 const bad=c.filter(x=>x.st==='bad'),chk=c.filter(x=>x.st==='chk');h+='<p><b style="color:#c1121f">'+bad.length+' to fix</b> · <b style="color:#b26b00">'+chk.length+' to check</b> · <b style="color:#2b8a3e">'+c.filter(x=>x.st==='ok').length+' OK</b></p>';
 [...bad,...chk].forEach(x=>{const n=pn.get(x);h+='<div class="r3card" data-r3go="'+e(x.id)+'"'+(n?' data-pin="'+n+'"':'')+' style="border-left:5px solid '+cl[x.st]+'"><b>'+(n?'<span style="display:inline-block;min-width:22px;text-align:center;background:'+cl[x.st]+';color:#fff;border-radius:11px;margin-right:6px">'+n+'</span>':'')+e(x.name)+'</b>'+
  '<div class="r3ck" style="color:'+cl[x.st]+'"><i>'+ic[x.st]+'</i><span><small>'+e(x.art)+' · '+e(x.ed||'')+'</small> '+e(x.t)+'</span></div>'+
  ((x.meas!=null&&x.meas!=='')||(x.req!=null&&x.req!=='')?'<p class="sub">Measured: <b>'+e(fmt(x.meas,x.meas))+'</b> · Required: <b>'+e(fmt(x.req,x.req))+'</b></p>':'')+
  (x.loc?'<p class="sub">Where: '+e(where(x.loc))+'</p>':'')+(x.fix?'<p class="sub"><b>Fix:</b> '+e(x.fix)+'</p>':'')+(x.local?'<p class="sub"><b>Local:</b> '+e(x.local)+'</p>':'')+'</div>'});
 const rest=c.filter(x=>x.st==='ok'||x.st==='info'),by={};rest.forEach(x=>{(by[x.name]=by[x.name]||[]).push(x)});
 if(rest.length)h+='<h3>Passed and notes</h3>'+Object.keys(by).map(n=>'<div class="r3card" data-r3go="'+e(by[n][0].id)+'"><b>'+e(n)+'</b>'+by[n].map(x=>'<div class="r3ck" style="color:'+cl[x.st]+'"><i>'+ic[x.st]+'</i><span><small>'+e(x.art)+'</small> '+e(x.t)+'</span></div>').join('')+'</div>').join('');
 if(!c.length)h+='<p>Add equipment to check it.</p>';
 h+='<h3>Local changes</h3><p class="sub">If your city or state changes a rule, add it here. Type the start of the article (like 358.30), then pick what to do. Applies to every room in this project.</p>'+
  N.am.map((a,i)=>'<div class="r3row">'+ps.fld('Article',ps.tin('nam.'+i+'.art',a.art||''))+ps.fld('Change to',ps.sel('nam.'+i+'.st',a.st||'chk',[['chk','Make it a check'],['bad','Always a problem'],['off','Do not check'],['keep','Keep, add a note']]))+'</div><div class="r3row">'+ps.fld('Note',ps.tin('nam.'+i+'.note',a.note||'','e.g. City amendment 2024-12'))+'<button data-cad="namdel" data-i="'+i+'">Remove</button></div>').join('')+'<button data-cad="namadd">+ Add a local change</button>'+
  '<p class="sub">Checks built in (NEC 2023): working space (110.26), handle height (240.24(A), 404.8(A)), bends (x.24, x.26), supports for EMT, RMC, IMC, PVC, FMC and LFMC (x.30, with the flex and straight-run exceptions shown as checks), EMT fill (Chapter 9), voltage drop notes, conduit spacing at panels.</p>';
 return h}
/* ---------- offsets and saddles on a run ---------- */
const OPK={offset:'Offset',saddle3:'3-bend saddle',saddle4:'4-bend saddle'};
function cum(p){const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+V3.l(V3.s(p[i],p[i-1])));return c}
function ops(p0,run){let p=p0.map(q=>q.slice());const info=[],R=P().radOf?P().radOf(run):6,lst=run.ops.map((o,i)=>({o,i})).sort((a,b)=>(+b.o.at||0)-(+a.o.at||0));
 lst.forEach(({o,i})=>{const k=o.k||'offset',H=+o.h||0,A=(+o.ang||(k==='saddle3'?45:30)),W=+o.w||0,at=+o.at||0,c=cum(p),res={i,k,H,A};info[i]=res;
  if(H<=0){res.err='Type a height.';return}let j=-1;for(let q=0;q<p.length-1;q++)if(at>=c[q]-1e-6&&at<=c[q+1]+1e-6){j=q;break}if(j<0){res.err='Past the end of the run.';return}
  const d=V3.n(V3.s(p[j+1],p[j]));if(Math.abs(d[1])>.99&&(o.dir||'up').match(/up|down/)){res.err='On a straight up or down leg, pick left or right.';return}
  const up=[0,1,0],rt=Math.abs(d[1])>.99?[1,0,0]:V3.n(V3.x(d,up)),n=o.dir==='down'?[0,-1,0]:o.dir==='left'?V3.m(rt,-1):o.dir==='right'?rt:up;
  const t=A*Math.PI/180,at0=s=>V3.a(p[j],V3.m(d,s-c[j]));let pts,mg,marks;
  if(k==='offset'){const tr=H/Math.tan(t);pts=[at0(at-tr/2),V3.a(at0(at+tr/2),V3.m(n,H))];mg=[at-tr/2,at+tr/2];marks=psCE.offset(H,A)}
  else if(k==='saddle3'){const dh=H/Math.tan(t/2);pts=[at0(at-dh),V3.a(at0(at),V3.m(n,H)),at0(at+dh)];mg=[at-dh,at+dh];marks=psCE.saddle3(H,A/2)}
  else{const tr=H/Math.tan(t),w=W||6;pts=[at0(at-w/2-tr),V3.a(at0(at-w/2),V3.m(n,H)),V3.a(at0(at+w/2),V3.m(n,H)),at0(at+w/2+tr)];mg=[at-w/2-tr,at+w/2+tr];marks=psCE.saddle4(H,A,w)}
  const need=R*Math.tan(t/2)+.5;if(mg[0]<c[j]+need||mg[1]>c[j+1]-need){res.err='Not enough straight here ('+psCAD.inch(mg[1]-mg[0]+2*need)+' needed). Move it or use a smaller angle.';return}
  res.marks=marks;const head=p.slice(0,j+1),tail=p.slice(j+1);
  if(k==='offset'){/* the rest of the run moves over by H until a leg runs the same way as the offset and takes it up */const last=p.length-1;let stop=false;for(let q=0;q<tail.length&&!stop;q++){const gi=j+1+q;if(gi===last&&run.b){res.warn='The run end stays on the box, so the last leg leans. Add a matching offset back, or a point.';break}tail[q]=V3.a(tail[q],V3.m(n,H));if(gi<last){const nd=V3.n(V3.s(p[gi+1],p[gi]));if(Math.abs(V3.d(nd,n))>.99)stop=true}}}
  p=head.concat(pts,tail)});
 return{p,info:info.filter(Boolean)}}
function BI(v){const x=Math.round(v*16)/16;return x<120?String(+x.toFixed(4))+'"':psCAD.inch(x)}
function opText(x){if(x.err)return '<p class="sub" style="color:#c1121f;font-weight:700">'+x.err+'</p>';const I=BI,m=x.marks||{};let t='';
 if(x.k==='offset')t='Two '+x.A+'° bends, marks '+I(m.between)+' apart. Shrink '+I(m.shrink)+' (add it to the first mark).';
 else if(x.k==='saddle3')t='Center bend '+m.center+'°, two '+m.outer+'° bends '+I(m.toOuter)+' each side of the center mark. Shrink '+I(m.shrink)+'.';
 else t='Four '+x.A+'° bends: '+I(m.between)+' between each pair, '+I(m.flat)+' flat across the top. Shrink '+I(m.shrink)+'.';
 return '<p class="sub">'+t+'</p>'+(x.warn?'<p class="sub" style="color:#b26b00;font-weight:700">'+x.warn+'</p>':'')}
function opsCard(run,r){if(run.bk)return '';const ps=P(),g=ps.route(run,r),info=(g&&g.ops)||[],L=g?g.len:0;let h='<h3>Offsets and saddles</h3><p class="sub">Go up, down or sideways around a pipe or beam on a level leg. Distance is along the run from where it leaves.</p>';
 (run.ops||[]).forEach((o,i)=>{const x=info.find(q=>q.i===i);h+='<div class="r3card"><b>'+(i+1)+'. '+OPK[o.k||'offset']+'</b><div class="r3row">'+ps.fld('Along the run',ps.tin('op.'+i+'.at',ps.ftin(+o.at||0)))+ps.fld('Height',ps.tin('op.'+i+'.h',psCAD.inch(+o.h||0)))+'</div><div class="r3row">'+
  ps.fld('Which way',ps.sel('op.'+i+'.dir',o.dir||'up',[['up','Up'],['down','Down'],['left','Left'],['right','Right']]))+ps.fld(o.k==='saddle3'?'Center angle':'Angle',ps.sel('op.'+i+'.ang',String(o.ang||(o.k==='saddle3'?45:30)),(o.k==='saddle3'?[['22.5','22.5°'],['45','45°'],['60','60°']]:[['10','10°'],['22.5','22.5°'],['30','30°'],['45','45°'],['60','60°']])))+(o.k==='saddle4'?ps.fld('Width over',ps.tin('op.'+i+'.w',psCAD.inch(+o.w||6))):'')+'</div>'+
  (x?opText(x):'')+'<button data-cad="opdel" data-i="'+i+'">Remove</button></div>'});
 return h+'<div class="r3row"><button data-cad="opadd" data-k="offset">+ Offset</button><button data-cad="opadd" data-k="saddle3">+ 3-bend saddle</button><button data-cad="opadd" data-k="saddle4">+ 4-bend saddle</button></div>'+(L?'':'')}
/* ---------- bending sheet for one run, and the bending calculator ---------- */
function bender(){const N=PM.bender&&typeof PM.bender==='object'?PM.bender:(PM.bender={name:'Hand bender',tu:{'1/2"':5,'3/4"':6,'1"':8,'1-1/4"':11}});if(!N.tu)N.tu={};return N}
function bends(g){const out=[];let s=0,k=0,st=null;const close=()=>{const arc=g.rads[k]*g.degs[k]*Math.PI/180;out.push({deg:g.degs[k],rad:g.rads[k],s0:st,s1:st+arc,mid:st+arc/2});s=st+arc;k++;st=null};
 g.pl.forEach(sg=>{if(sg[2]){if(st==null)st=s}else{if(st!=null)close();s+=V3.l(V3.s(sg[1],sg[0]))}});if(st!=null)close();return out}
function sheet(run,r){const ps=P(),g=ps.route(run,r);if(!g)return '';const B=bends(g),I=psCAD.inch,sz=run.size||'3/4"',od=psCE.od(sz,run.t||'EMT'),tu=+bender().tu[sz]||0,fm=ps.bendMode(run)==='field';
 let h='<h3>Bending sheet</h3><p class="sub">Cut length '+I(Math.round(g.len*8)/8)+' (the real length through the bends). '+(fm?'Bent in the field':'Factory elbows')+'. Distances are along the pipe from the end where it leaves.</p>';
 if(!B.length)return h+'<p class="sub">No bends.</p>';
 h+='<table class="r3t"><tr><th>#</th><th>Bend</th><th>Starts at</th><th>Ends at</th></tr>'+B.map((b,i)=>'<tr><td>'+(i+1)+'</td><td>'+Math.round(b.deg*10)/10+'° on '+I(b.rad)+'</td><td>'+I(b.s0)+'</td><td>'+I(b.s1)+'</td></tr>').join('')+'</table>';
 const b0=B[0];if(fm&&Math.abs(b0.deg-90)<1){const stub=b0.s0+b0.rad+od/2;h+='<p class="sub">First 90: stub '+I(stub)+' to the back of the bend. '+(tu?'With a '+I(tu)+' take-up ('+e2(bender().name)+'), put the arrow at '+I(stub-tu)+' from the end.':'Type the take-up for '+sz+' in Tools to get the mark.')+'</p>'}
 return h}
function e2(x){return P().esc(x)}
const CALC={k:'offset',size:'3/4"',h:6,ang:30,w:6,roll:0,stub:12,dist:24};
function calcOut(){const c=CALC,I=BI,tu=+bender().tu[c.size]||0;
 if(c.k==='stub'){if(!tu)return 'Type the take-up for '+c.size+' below.';return 'Put the arrow at <b>'+I(c.stub-tu)+'</b> from the end, bend to 90°. (Stub '+I(c.stub)+' minus take-up '+I(tu)+'.)'}
 if(c.k==='offset'||c.k==='kick'){const m=psCE.offset(+c.h,+c.ang);return 'Marks <b>'+I(m.between)+'</b> apart, both bends '+c.ang+'°. Shrink '+I(m.shrink)+': put the first mark at '+I(+c.dist+m.shrink)+' from the end to clear something '+I(+c.dist)+' away. Travel along the run '+I(m.travel)+'.'}
 if(c.k==='rolling'){const m=psCE.rolling(+c.h,+c.roll,+c.ang);return 'True offset <b>'+I(m.true)+'</b>. Marks <b>'+I(m.between)+'</b> apart at '+c.ang+'°, roll the second bend '+Math.round(m.rollDeg*10)/10+'° off plumb. Shrink '+I(m.shrink)+'.'}
 if(c.k==='saddle3'){const m=psCE.saddle3(+c.h,+c.ang/2);return 'Center mark at <b>'+I(+c.dist+m.shrink/2)+'</b> from the end (center of the pipe '+I(+c.dist)+' away, plus half the shrink), bend '+m.center+'°. Outer marks <b>'+I(m.toOuter)+'</b> each side, bend '+m.outer+'° the other way. Shrink '+I(m.shrink)+'.'}
 if(c.k==='saddle4'){const m=psCE.saddle4(+c.h,+c.ang,+c.w);return 'Four '+c.ang+'° bends. First pair <b>'+I(m.between)+'</b> apart, then '+I(m.flat)+' flat, then the second pair '+I(m.between)+' apart. Shrink '+I(m.shrink)+'.'}
 return ''}
function calcCard(){const ps=P(),c=CALC,B=bender(),K=[['offset','Offset'],['kick','Kick'],['rolling','Rolling offset'],['saddle3','3-bend saddle'],['saddle4','4-bend saddle'],['stub','90° stub']];
 let h='<div class="r3card" style="cursor:default"><b>Bending calculator</b><div class="r3row">'+ps.fld('Bend',ps.sel('bc.k',c.k,K))+ps.fld('Size',ps.sel('bc.size',c.size,ps.SIZES.map(s=>[s,s])))+'</div><div class="r3row">'+
  (c.k==='stub'?ps.fld('Stub height',ps.tin('bc.stub',psCAD.inch(c.stub))):ps.fld(c.k==='rolling'?'Rise':'Height',ps.tin('bc.h',psCAD.inch(c.h)))+ps.fld(c.k==='saddle3'?'Center angle':'Angle',ps.sel('bc.ang',String(c.ang),[['10','10°'],['22.5','22.5°'],['30','30°'],['45','45°'],['60','60°']])))+
  (c.k==='rolling'?ps.fld('Roll',ps.tin('bc.roll',psCAD.inch(c.roll))):'')+(c.k==='saddle4'?ps.fld('Width over',ps.tin('bc.w',psCAD.inch(c.w))):'')+(c.k==='offset'||c.k==='saddle3'?ps.fld('Distance to it',ps.tin('bc.dist',psCAD.inch(c.dist))):'')+'</div><p id="bcOut" style="font-size:15px">'+calcOut()+'</p></div>';
 h+='<div class="r3card" style="cursor:default"><b>My bender</b><p class="sub">Take-up for 90° stubs, from the marks on your bender. Blank sizes are bent with other tools or use elbows. Starting numbers are common for hand benders; check yours.</p>'+ps.fld('Name',ps.tin('bn.name',B.name||''))+'<div class="r3row">'+ps.SIZES.slice(0,6).map((s,i)=>ps.fld(s,ps.tin('bn.tu.'+i,B.tu[s]!=null&&B.tu[s]!==''?psCAD.inch(+B.tu[s]):''))).join('')+'</div></div>';
 return h}
/* labels at each bend of the selected run */
function labels(){const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return[];const g=ps.route(run,r);if(!g)return[];return bends(g).map((b,i)=>{const q=ps.pathAt(g,b.mid);return q?{p:q.p,t:'B'+(i+1)+' '+Math.round(b.deg)+'°'}:null}).filter(Boolean)}
/* ---------- UI wiring ---------- */
(window.psCADrun=window.psCADrun||[]).push((run,r)=>opsCard(run,r)+(window.psBendList?'':sheet(run,r)));
(window.psCADtools=window.psCADtools||[]).push(()=>calcCard());
const prevClick=window.psCADclick;window.psCADclick=function(a,b,ev){const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);
 if(a==='opadd'&&run){const R=ps.routePts(run,r);let at=24;if(R){const c=cum(R.p);let best=-1;for(let q=0;q<R.p.length-1;q++){const d=V3.s(R.p[q+1],R.p[q]);if(Math.abs(d[1])<1e-6&&(best<0||c[q+1]-c[q]>c[best+1]-c[best]))best=q}if(best>=0)at=Math.round((c[best]+c[best+1])/2)}
  ps.snap();(run.ops=run.ops||[]).push({k:b.dataset.k,at,h:b.dataset.k==='offset'?6:4,dir:'up',ang:b.dataset.k==='saddle3'?45:30,w:6});ps.save();ps.scene();ps.side();return}
 if(a==='opdel'&&run){ps.snap();run.ops.splice(+b.dataset.i,1);if(!run.ops.length)delete run.ops;ps.save();ps.scene();ps.side();return}
 if(a==='namadd'){nec().am.push({art:'',st:'chk',note:''});ps.save();ps.side();return}
 if(a==='namdel'){nec().am.splice(+b.dataset.i,1);ps.save();ps.scene();ps.side();return}
 if(prevClick)prevClick(a,b,ev)};
document.addEventListener('change',ev=>{if(!document.getElementById('r3v'))return;const t=ev.target,k=t.dataset&&t.dataset.r3f,ps=P();if(!k)return;const pr=k.split('.')[0];if(!['op','bc','bn','nam'].includes(pr))return;ev.stopImmediatePropagation();const r=ps.room(),v=t.value,num=()=>{const x=ps.parseIn(v,null);return x==null?null:x};
 if(pr==='op'){const run=r.runs.find(x=>x.id===ps.SEL),[,i,f]=k.split('.'),o=run&&run.ops&&run.ops[+i];if(!o)return;ps.snap();if(f==='dir')o.dir=v;else if(f==='ang')o.ang=+v;else{const x=f==='at'?ps.parseIn(ps.ftNum(v),null):num();if(x!=null)o[f]=x}ps.save();ps.scene();ps.side();return}
 if(pr==='bc'){const f=k.split('.')[1];if(f==='k'||f==='size')CALC[f]=v;else if(f==='ang')CALC.ang=+v;else{const x=num();if(x!=null)CALC[f]=x}if(f==='k'&&v==='saddle3')CALC.ang=45;ps.side();return}
 if(pr==='bn'){const B=bender(),p=k.split('.');if(p[1]==='name')B.name=v;else{const x=v===''?'':num();if(x!=null)B.tu[ps.SIZES[+p[2]]]=x}ps.save();ps.side();return}
 if(pr==='nam'){const [,i,f]=k.split('.'),a=nec().am[+i];if(!a)return;a[f]=v.trim?v.trim():v;ps.save();ps.scene();ps.side();return}},true);
/* ---------- pins on the plan sheet a room was traced from ---------- */
const cache=new WeakMap();
function roomPins(r){const j=JSON.stringify(r)+JSON.stringify(PM.nec||{});const c=cache.get(r);if(c&&c.j===j)return c.p;let p=[];try{p=pinsFor(r)}catch(x){}cache.set(r,{j,p});return p}
function planPt(r,p){const s=r.src,K=+s.scale||0;if(!K||typeof S==='undefined'||!S.base)return null;const ps=P(),poly=ps.poly(r),xs=s.uv.map(q=>q[0]*S.base.w),ys=s.uv.map(q=>q[1]*S.base.h),mx=Math.min(...poly.map(q=>q[0])),mz=Math.min(...poly.map(q=>q[1]));return[Math.min(...xs)+(p[0]-mx)*K/12,Math.min(...ys)+(p[2]-mz)*K/12]}
const prevDraw=window.acDraw;window.acDraw=function(c){if(prevDraw)prevDraw(c);try{if(!window.ps3D||!Array.isArray(PM.r3)||typeof S==='undefined')return;const z=S.zoom||1;
 PM.r3.forEach(r=>{const s=r.src;if(!s||s.k!==S.key||s.page!==S.page||!Array.isArray(s.uv))return;roomPins(r).forEach(x=>{const q=planPt(r,x.p);if(!q)return;c.save();c.fillStyle=x.st==='bad'?'#c1121f':'#b26b00';c.strokeStyle='#fff';c.lineWidth=2/z;c.beginPath();c.arc(q[0],q[1],9/z,0,7);c.fill();c.stroke();c.fillStyle='#fff';c.font='800 '+(11/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(x.n),q[0],q[1]);c.restore()})})}catch(err){}};
window.psRules={enrich,necHtml,pins,pinList,goPin,ops,bends,sheet,calcOut,CALC,bender,labels,planPt,roomPins,nec};
})();
