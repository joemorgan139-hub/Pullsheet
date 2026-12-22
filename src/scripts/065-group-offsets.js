/* ===== Offsets you add to a run or a whole group (beta09p, test copy).
   run.jogs = [{ax, c, w:[x,y,z], h, ang:'auto'|'30'|'45', back}] in room coordinates: on the straight that runs
   along axis ax, centered at coordinate c, step h inches toward w, bent at ang. back > 0 = go around (out, back
   after 'back' inches). Because the spot is a room coordinate, every pipe in a group steps at the same place and
   the pipes stay parallel at their spacing. A one-way offset moves the rest of the run over, so it must be toward
   the way the run's last piece goes (up/down on a run that drops into a box); otherwise use go around.
   Independently written for Pullsheet from common field practice. Hooks: psJogs (032 route), psBendList.card. ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id);
const vS=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vA=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vM=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],vL=a=>Math.hypot(a[0],a[1],a[2]),vN=a=>{const l=vL(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const DIRS=[['up',[0,1,0],'Up'],['down',[0,-1,0],'Down'],['left',[-1,0,0],'Left'],['right',[1,0,0],'Right'],['back',[0,0,-1],'Back'],['front',[0,0,1],'Front']];
const angOf=(j)=>j.ang==='30'?30:j.ang==='45'?45:(j.h<=6.01?30:45);
/* put one offset into a list of points (start .. end); returns null if it doesn't fit */
function apply1(p,j,R){const n=p.length,th=angOf(j)*Math.PI/180,L=j.h/Math.tan(th),need=(R||5)*Math.tan(th/2)+1;
 for(let i=0;i+1<n;i++){const A=p[i],B=p[i+1],d=vS(B,A),l=vL(d);if(l<1)continue;const a=vN(d);if(Math.abs(Math.abs(a[j.ax])-1)>1e-6)continue;if(Math.abs(dot(a,j.w))>1e-6)continue;
  const pr=j.ref!=null?dot(A,j.w)-j.ref:0,t2=Math.tan(th/2),sh1=-pr*t2,bk=j.back>0?j.back+2*pr*t2:0;if(j.back>0&&bk<1)continue;
  const s0=(j.c-A[j.ax])*a[j.ax]+sh1;/* distance along this straight to the center, moved for parallel pipes */const span=j.back>0?L*2+bk:L;let s=s0-(j.back>0?L+j.back/2:L/2);
  const lo=(i>0?need:1),hi=l-(i+1<n-1?need:1)-span;if(hi<lo)continue;if(s0<0||s0>l)continue;if(s<lo-1e-6||s>hi+1e-6)continue;
  const Q1=vA(A,vM(a,s)),Q2=vA(Q1,vA(vM(a,L),vM(j.w,j.h)));
  if(j.back>0){const Q3=vA(Q2,vM(a,bk)),Q4=vA(Q3,vA(vM(a,L),vM(j.w,-j.h)));return p.slice(0,i+1).concat([Q1,Q2,Q3,Q4],p.slice(i+1))}
  /* one way: the rest moves over; the end stays on the box, so the last piece must run along the step */
  const last=vN(vS(p[n-1],p[n-2]));if(i+1>=n-1||Math.abs(Math.abs(dot(last,j.w))-1)>1e-6)return null;
  const sh=vM(j.w,j.h),q=p.slice(0,i+1).concat([Q1,Q2]);for(let k=i+1;k<n-1;k++)q.push(vA(p[k],sh));q.push(p[n-1]);
  /* the last piece must still be long enough */if(vL(vS(q[q.length-1],q[q.length-2]))<need+1)return null;if(dot(vS(q[q.length-1],q[q.length-2]),last)<=0)return null;return q}
 return null}
window.psJogs=(p,run,R)=>{let q=p;run._jogBad=0;(run.jogs||[]).forEach(j=>{const x=apply1(q,j,R);if(x)q=x;else run._jogBad++});return q};
/* which runs go together: made as a group, or same two boxes from knockouts */
function group(run,r){if(run.grp)return r.runs.filter(x=>x.grp===run.grp);if(run.ako&&run.b){const L=r.runs.filter(x=>x.ako&&x.a===run.a&&x.b===run.b&&!x.grp&&!x.pc&&x.rt!=='direct'===(run.rt!=='direct'));if(L.length>1)return L}return [run]}
const nr0=window.psNewRun;/* 060 sets run.grp on group runs (see below) */
/* the form */
const F={open:false,h:'6"',dir:null,ang:'auto',kind:'off',back:'24"',at:null,all:true};
function straights(run,r){const ps=P();let pts=[];try{const R0=ps.routePts(run,r);pts=R0&&R0.p||[];if(run.jogs&&run.jogs.length)pts=window.psJogs(pts,Object.assign({},run),5)}catch(e){}const out=[];let s=0;
 for(let i=0;i+1<pts.length;i++){const d=vS(pts[i+1],pts[i]),l=vL(d);const a=vN(d),ax=[0,1,2].find(k=>Math.abs(Math.abs(a[k])-1)<1e-6);if(ax!=null&&l>12)out.push({i,ax,A:pts[i],a,l,s0:s});s+=l}return out}
function card(run,r){const ps=P(),esc=ps.esc,G=group(run,r),S=straights(run,r);let h='<div class="jogc">';
 const J=run.jogs||[];if(J.length)h+='<div class="sub"><b>Offsets added</b></div>'+J.map((j,i)=>'<div class="r3row jogi"><span style="flex:1">'+esc((j.back>0?'Go around ':'Offset ')+ps.ftin(j.h)+' '+(DIRS.find(d=>vL(vS(d[1],j.w))<1e-6)||['','',''])[2].toLowerCase()+(j.back>0?', back after '+ps.ftin(j.back):'')+', '+angOf(j)+'° bends')+'</span><button data-jog="del:'+i+'">Remove</button></div>').join('');
 if(run._jogBad)h+='<p class="ovwarn">'+run._jogBad+' offset'+(run._jogBad>1?'s don\'t':' doesn\'t')+' fit on this pipe. A one-way offset has to go the way the end of the run goes (up or down if it drops into the box). Use Go around instead.</p>';
 if(!F.open)return h+'<div class="r3row"><button data-jog="open" class="pri" style="background:#1d6fd6;color:#fff;border-color:#1557a8">＋ Add an offset'+(G.length>1?' to all '+G.length+' in this group':'')+'</button></div></div>';
 if(!S.length)return h+'<p class="sub">No straight long enough for an offset.</p></div>';
 const st=S.reduce((m,x)=>x.l>m.l?x:m,S[0]);if(F.at==null)F.at=ps.ftin(st.s0+st.l/2);
 const at=ps.parseIn(ps.ftNum(F.at),null),seg=S.find(x=>at>=x.s0&&at<=x.s0+x.l)||st,ok=DIRS.filter(d=>Math.abs(d[1][seg.ax])<.5);if(!F.dir||!ok.some(d=>d[0]===F.dir))F.dir=ok[0][0];
 h+='<div class="r3card" style="cursor:default"><b>Add an offset</b><div class="r3row"><label class="sub r3f">How far<input data-jogf="h" value="'+esc(F.h)+'" style="width:90px"></label><label class="sub r3f">Center at (along the pipe from '+esc((ps.obj(run.a)||{}).name||'the start')+')<input data-jogf="at" value="'+esc(F.at)+'" style="width:110px"></label></div>'+
  '<p class="sub" style="margin:4px 0">Which way</p><div class="r3row" style="flex-wrap:wrap">'+ok.map(d=>'<button data-jog="dir:'+d[0]+'"'+(F.dir===d[0]?' class="on"':'')+'>'+d[2]+'</button>').join('')+'</div>'+
  '<p class="sub" style="margin:4px 0">Bends</p><div class="r3row">'+[['auto','Auto'],['30','30°'],['45','45°']].map(([k,n])=>'<button data-jog="ang:'+k+'"'+(F.ang===k?' class="on"':'')+'>'+n+'</button>').join('')+'</div>'+
  '<div class="r3row">'+[['off','Offset (stays over)'],['around','Go around (out and back)']].map(([k,n])=>'<button data-jog="kind:'+k+'"'+(F.kind===k?' class="on"':'')+'>'+n+'</button>').join('')+(F.kind==='around'?'<label class="sub r3f">Back after<input data-jogf="back" value="'+esc(F.back)+'" style="width:90px"></label>':'')+'</div>'+
  (G.length>1?'<div class="r3row"><button data-jog="all:1"'+(F.all?' class="on"':'')+'>All '+G.length+' in the group</button><button data-jog="all:0"'+(!F.all?' class="on"':'')+'>Just this one</button></div>':'')+
  '<div class="r3row"><button data-jog="add" class="pri" style="background:#1d6fd6;color:#fff;border-color:#1557a8">Add it</button><button data-jog="close">Cancel</button></div></div></div>';return h}
function add(run,r){const ps=P(),hh=ps.parseIn(ps.ftNum(F.h),null),at=ps.parseIn(ps.ftNum(F.at),null),bk=F.kind==='around'?ps.parseIn(ps.ftNum(F.back),null):0;if(!(hh>0)){ps.tip('Type how far, like 6".');return false}if(at==null){ps.tip('Type where, like 4\'.');return false}if(F.kind==='around'&&!(bk>0)){ps.tip('Type how long it stays out.');return false}
 const S=straights(run,r),seg=S.find(x=>at>=x.s0&&at<=x.s0+x.l);if(!seg){ps.tip('That spot is in a bend. Pick a spot on a straight.');return false}
 const c=seg.A[seg.ax]+seg.a[seg.ax]*(at-seg.s0),d=DIRS.find(x=>x[0]===F.dir),j={ax:seg.ax,c:Math.round(c*1000)/1000,w:d[1].slice(),h:hh,ang:F.ang,back:bk||0,ref:Math.round(dot(seg.A,d[1])*1000)/1000};
 ps.snap();const G=F.all?group(run,r):[run];G.forEach(x=>{(x.jogs=x.jogs||[]).push(Object.assign({},j,{w:j.w.slice()}))});ps.save();
 let bad=0;G.forEach(x=>{try{ps.route(x,r)}catch(e){}if(x._jogBad)bad++});if(bad){ps.tip(bad+' of '+G.length+' couldn\'t take that offset. See the note in the bend list.');setTimeout(()=>ps.tip(''),4000)}else{ps.tip('Offset added to '+G.length+' run'+(G.length>1?'s':'')+'.');setTimeout(()=>ps.tip(''),2500)}return true}
const bl=window.psBendList;if(bl&&bl.card){const c0=bl.card;bl.card=function(run,r){const h=c0.apply(this,arguments);if(!run||run.bk||run.pc)return h;try{P().route(run,r)}catch(e){}return h.replace(/^<h3>Bend list<\/h3>/,'<h3>Bend list</h3>'+card(run,r))}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-jog]');if(!b)return;ev.preventDefault();ev.stopPropagation();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;const [k,v]=b.dataset.jog.split(':');
 const keep=()=>{document.querySelectorAll('[data-jogf]').forEach(i=>{F[i.dataset.jogf]=i.value})};keep();
 if(k==='open'){F.open=true;F.at=null}else if(k==='close')F.open=false;else if(k==='dir')F.dir=v;else if(k==='ang')F.ang=v;else if(k==='kind')F.kind=v;else if(k==='all')F.all=v==='1';
 else if(k==='add'){if(add(run,r))F.open=false}else if(k==='del'){ps.snap();const i=+v,j=(run.jogs||[])[i];const G=group(run,r);G.forEach(x=>{x.jogs=(x.jogs||[]).filter(q=>!(j&&q.ax===j.ax&&Math.abs(q.c-j.c)<1e-6&&q.h===j.h&&vL(vS(q.w,j.w))<1e-6))});if(run.jogs&&run.jogs.length>i&&run.jogs[i]===j)run.jogs.splice(i,1);ps.save()}
 ps.scene();ps.side()},true);
document.addEventListener('change',ev=>{const t=ev.target;if(t&&t.dataset&&t.dataset.jogf){F[t.dataset.jogf]=t.value;if(t.dataset.jogf==='at')P().side()}},true);
const css=document.createElement('style');css.textContent='#r3v .jogc{margin:6px 0 10px}#r3v .jogc button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}#r3v .jogc .r3row button{min-height:46px}';document.head.appendChild(css);
/* ---------- circuits right on the run card: tap one pipe of a group, give it its circuit ---------- */
const CQ={open:false};
function ckList(){try{if(!Array.isArray(PM.circuits))PM.circuits=[];return PM.circuits}catch(e){return []}}
window.psCktQuick=(run,r)=>{if(!run||run.bk)return '';if(CQ.sel!==run.id){CQ.sel=run.id;CQ.open=false}const ps=P(),esc=ps.esc,C=ckList(),G=group(run,r),on=(run.ckts||[]).map(id=>C.find(c=>c.id===id)).filter(Boolean);
 let h='<div class="ckq"><span class="sub">'+(G.length>1?'Pipe '+(G.indexOf(run)+1)+' of '+G.length+' in this group · ':'')+'Circuit'+(on.length>1?'s':'')+':</span> '+(on.length?on.map(c=>'<span class="ckchip">'+esc(c.name||'Circuit')+'</span>').join(''):'<span class="sub">none yet</span>')+' <button data-ckq="open">'+(CQ.open?'Close':(on.length?'Change':'＋ Assign circuit'))+'</button>';
 if(CQ.open){h+='<div class="r3row" style="flex-wrap:wrap;margin-top:6px">'+C.map(c=>'<button data-ckq="t:'+c.id+'"'+((run.ckts||[]).includes(c.id)?' class="on"':'')+'>'+esc(c.name||'Circuit')+'</button>').join('')+'</div>'+
  '<div class="r3row"><label class="sub r3f">New circuit<input data-ckqn placeholder="LP1-1,3" style="width:120px"></label><label class="sub r3f">Wire<select data-ckqs>'+['14','12','10','8','6','4','3','2','1','1/0','2/0','3/0','4/0'].map(x=>'<option'+(x==='12'?' selected':'')+'>'+x+'</option>').join('')+'</select></label><button data-ckq="new" class="pri" style="background:#1d6fd6;color:#fff;border-color:#1557a8">Add to this pipe</button></div>'+(G.length>1?'<p class="sub">Only this pipe gets it. Tap another pipe in the group to give it its own.</p>':'')}
 return h+'</div>'};
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ckq]');if(!b)return;ev.preventDefault();ev.stopPropagation();const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);if(!run)return;const k=b.dataset.ckq,C=ckList();
 if(k==='open'){CQ.open=!CQ.open}else if(k.startsWith('t:')){const id=k.slice(2);ps.snap();run.ckts=(run.ckts||[]).filter(x=>x!==id);if(!b.classList.contains('on'))run.ckts.push(id)}
 else if(k==='new'){const n=document.querySelector('[data-ckqn]'),sz=document.querySelector('[data-ckqs]'),nm=n&&n.value.trim();if(!nm){ps.tip('Type the circuit, like LP1-1,3.');return}ps.snap();const c={id:'ck'+ps.uid(),name:nm,n:2,size:sz?sz.value:'12',g:sz?sz.value:'12'};C.push(c);run.ckts=(run.ckts||[]).concat([c.id]);CQ.open=false}
 if(k!=='open'){try{psRoute.syncWires(r)}catch(e){}ps.save()}ps.scene();ps.side()},true);
document.addEventListener('pointerdown',ev=>{if(ev.target&&ev.target.id==='r3c')CQ.open=false},true);
const cqcss=document.createElement('style');cqcss.textContent='#r3v .ckq{margin-top:8px}#r3v .ckq button{min-height:44px;padding:0 12px;border-radius:10px;border:1px solid #c9ced4;background:#fff;font:700 15px system-ui;cursor:pointer}#r3v .ckq button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}#r3v .ckchip{display:inline-block;background:#e7f0fb;border:1px solid #1d6fd6;color:#1557a8;border-radius:8px;padding:2px 8px;font-weight:700;margin-right:4px}';document.head.appendChild(cqcss);
window.psJog={apply1,group,F,straights,DIRS};
})();
