/* ===== Bend list for each run (beta09m, test copy).
   Joseph: "i dont want them to be off the walls i want them as a bend list where to mark and where to bend".
   For each 10 ft stick, in the order you bend them: where to put the mark, what to line it up with on the bender
   (arrow or star), how far to bend and which way. Stubs use the bender's take-up; a 90 after a 90 is measured from
   the back of the last one (star); offsets give both marks, the distance between them and the shrink; kicks and other
   bends are measured from the last bend's center. Field practice, written independently for Pullsheet.
   Hooks: psCADrun (first section of the run panel), psBendList. ===== */
(function(){
const P=()=>window.ps3D;
const vS=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vL=a=>Math.hypot(a[0],a[1],a[2]),vN=a=>{const l=vL(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},vD=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vX=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const TU0={'1/2"':5,'3/4"':6,'1"':8,'1-1/4"':11};
function pm(){try{return Function('return typeof PM!=="undefined"?PM:null')()}catch(x){return null}}
function tuOf(size){const M=pm(),B=M&&M.bender&&M.bender.tu;const v=B&&B[size];return +v>0?+v:(TU0[size]||0)}
/* bends along the route, with the straight direction going in and coming out */
function walk(g){const out=[];let s=0,arc=null,lastDir=null;const pl=g.pl;
 for(let i=0;i<pl.length;i++){const sg=pl[i],L=vL(vS(sg[1],sg[0]));
  if(sg[2]){if(!arc)arc={s0:s,din:lastDir};s+=L}else{if(arc){arc.s1=s;arc.dout=vN(vS(sg[1],sg[0]));out.push(arc);arc=null}if(L>1e-6)lastDir=vN(vS(sg[1],sg[0]));s+=L}}
 if(arc){arc.s1=s;out.push(arc)}
 out.forEach((b,i)=>{b.deg=g.degs[i]!=null?g.degs[i]:0;b.rad=g.rads[i]!=null?g.rads[i]:0;b.tan=b.rad*Math.tan(b.deg*Math.PI/360);b.corner=b.s0+b.tan});return{B:out.filter(b=>b.deg>=1),len:s}}
/* which way it turns, as you look along the pipe */
function way(b,A){if(!b.din||!b.dout)return '';const d=b.dout,i=b.din;
 if(Math.abs(i[1])<.9){if(d[1]>.2)return 'up';if(d[1]<-.2)return 'down';const c=vX(i,d)[1];return c>0?'left':'right'}
 const ps=P(),X=A&&ps.axes(A);if(!X)return 'over';const f=vD(d,X.F),rt=vD(d,X.Rt);if(Math.abs(f)>=Math.abs(rt))return f>0?'toward the front':'toward the wall';return rt>0?'right':'left'}
function list(run,r){const ps=P(),g=ps.route(run,r);if(!g)return null;const W=walk(g),B=W.B,size=run.size||'3/4"',od=(window.psCE&&psCE.od)?psCE.od(size,run.t||'EMT'):(ps.OD[size]||1),tu=tuOf(size),A=ps.obj(run.a);
 const field=ps.bendMode?ps.bendMode(run)==='field':true,rows=[];let used=new Set();
 for(let i=0;i<B.length;i++){if(used.has(i))continue;const b=B[i],prev=i?B[i-1]:null,nx=B[i+1],stick=Math.floor(b.s0/120),ss=stick*120,dir=way(b,A),n90=Math.abs(b.deg-90)<1.5;
  const row={i,stick,deg:Math.round(b.deg*10)/10,dir,b};
  /* offset: two equal bends close together that put the pipe back on its old heading */
  if(nx&&!n90&&b.deg<=60&&Math.abs(nx.deg-b.deg)<1&&b.din&&nx.dout&&vD(b.din,nx.dout)>.999&&nx.s0-b.s1<48){const c2c=(nx.corner-b.corner),h=c2c*Math.sin(b.deg*Math.PI/180),sh=h*Math.tan(b.deg*Math.PI/360);
   row.k='offset';row.h=h;row.between=c2c;row.shrink=sh;row.from=prev?'c':'end';row.at=prev?b.corner-prev.corner:b.corner-ss;row.pair=i+1;used.add(i+1);rows.push(row);continue}
  if(n90&&(!prev||Math.floor(prev.s0/120)!==stick)){row.k='stub';row.stub=b.corner-ss+od/2;row.at=tu?row.stub-tu:row.stub;row.from='end';row.line=tu?'arrow':'arrow (take off your take-up)';rows.push(row);continue}
  if(n90&&prev&&Math.abs(prev.deg-90)<1.5){row.k='b2b';row.at=b.corner-prev.corner+od;row.from='back';row.line='star';rows.push(row);continue}
  row.k=n90?'ninety':b.deg<=45?'kick':'bend';row.from=prev&&Math.floor(prev.s0/120)===stick?'c':'end';row.at=row.from==='c'?b.corner-prev.corner:b.corner-ss;row.line='arrow';rows.push(row)}
 const sticks=Math.max(1,Math.ceil(W.len/120-1e-9)),cross=B.map((b,i)=>Math.floor(b.s0/120)!==Math.floor(Math.max(b.s0,b.s1-1e-6)/120)?i:-1).filter(i=>i>=0);
 return{rows,len:W.len,sticks,cross,tu,size,od,field,B}}
const FR=v=>{const neg=v<0;v=Math.abs(Math.round(v*16)/16);const ft=Math.floor(v/12+1e-9),inch=v-ft*12,w=Math.floor(inch+1e-9),e=Math.round((inch-w)*16);let fr='';if(e){let n=e,d=16;while(n%2==0){n/=2;d/=2}fr=' '+n+'/'+d}return (neg?'-':'')+(ft?ft+"'-":'')+w+fr+'"'};
function card(run,r){if(run.bk)return '';const ps=P(),esc=ps.esc,L=list(run,r);let h='<h3>Bend list</h3>';if(!L)return h+'<p class="sub">No route yet.</p>';
 const A=ps.obj(run.a),B=run.b&&ps.obj(run.b);h+='<p class="sub">'+esc(L.size)+' '+esc(run.t||'EMT')+' from '+esc(A?(A.name||''):'')+(B?' to '+esc(B.name||''):'')+': '+FR(L.len)+' of pipe through the bends, '+L.sticks+' stick'+(L.sticks>1?'s':'')+'. Measure along the pipe. '+(L.tu?'Take-up '+FR(L.tu)+' for '+esc(L.size)+' (change it in Tools, My bender).':'No take-up for '+esc(L.size)+' yet: type it in Tools, My bender.')+'</p>';
 if(!L.field)h+='<p class="sub"><b>Factory elbows on this run.</b> The list shows where each elbow goes.</p>';
 if(!L.rows.length)return h+'<p class="sub">No bends: straight pipe.</p>';
 let cur=-1;h+='<ol class="bl">';
 L.rows.forEach(w=>{if(w.stick!==cur){cur=w.stick;h+='</ol><div class="blst">Stick '+(cur+1)+(L.sticks>1?' (starts '+FR(cur*120)+' from the '+esc(A?(A.name||'start'):'start')+' end)':'')+'</div><ol class="bl" start="'+(w.i+1)+'">'}
  const from=w.from==='end'?'from the end of the pipe':w.from==='back'?'from the back of bend '+w.i:'from the center of bend '+w.i,D=w.dir?' '+esc(w.dir):'';let t='';
  if(w.k==='stub')t='<b>90° stub'+D+'.</b> Mark at <b>'+FR(w.at)+'</b> '+from+'. Arrow on the mark, bend to 90°. <span class="sub">(Stub '+FR(w.stub)+' to the back'+(L.tu?', less '+FR(L.tu)+' take-up':'')+'.)</span>';
  else if(w.k==='b2b')t='<b>Back-to-back 90'+D+'.</b> Mark at <b>'+FR(w.at)+'</b> '+from+'. Star on the mark, bend to 90°.';
  else if(w.k==='offset')t='<b>Offset '+FR(w.h)+D+', '+w.deg+'° bends.</b> First mark at <b>'+FR(w.at)+'</b> '+from+', second mark <b>'+FR(w.between)+'</b> past it. Arrow on each, bend '+w.deg+'°, roll the pipe half a turn between them. <span class="sub">(Shrink '+FR(w.shrink)+'.)</span>';
  else t='<b>'+(w.k==='ninety'?'90°':w.k==='kick'?'Kick '+w.deg+'°':w.deg+'° bend')+D+'.</b> Mark at <b>'+FR(w.at)+'</b> '+from+'. Arrow on the mark, bend to '+w.deg+'°.';
  h+='<li>'+t+(L.cross.includes(w.i)||(w.pair!=null&&L.cross.includes(w.pair))?' <span style="color:#b54708;font-weight:700">This bend lands on a coupling: move the coupling or cut the stick.</span>':'')+'</li>'});
 return h+'</ol>'}
const css=document.createElement('style');css.textContent='#r3v ol.bl{margin:4px 0 8px 20px;padding:0}#r3v ol.bl li{margin:6px 0;line-height:1.35}#r3v .blst{font-weight:800;margin-top:8px;border-top:1px solid var(--line);padding-top:6px}';document.head.appendChild(css);
(window.psCADrun=window.psCADrun||[]).unshift((run,r)=>window.psBendList.card(run,r));
window.psBendList={list,walk,FR,tuOf,card};
})();
