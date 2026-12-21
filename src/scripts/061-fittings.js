/* ===== True-size connectors and couplings for the 3D room (beta09j, test copy).
   Each run end gets a connector drawn at its real size: EMT set-screw or compression, flex (FMC) and
   liquid-tight (LFMC) straight, 45 and 90 connectors, rigid locknut + bushing, PVC male adapter.
   A flex 45 or 90 connector turns the pipe: the run starts at the connector's outlet, not at the knockout.
   Couplings are drawn every 10 ft on stick conduit.
   Sizes are TYPICAL values for each trade size (liquid-tight 90 heights/reach and straight lengths from published
   spec-sheet tables, the rest estimated from the same families). Makers differ a little: each run end can
   take its own measured numbers. Independently written for Pullsheet. Hooks: psConnVF (route start), psCAD.after, psCADrun. ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id);
const SZ=['1/2"','3/4"','1"','1-1/4"','1-1/2"','2"','2-1/2"','3"','3-1/2"','4"'];
/* inches, by trade size in SZ order. H = box face to the center of the pipe coming out of a 90; D = knockout center to the outlet end of a 90 */
const T90H=[1.38,1.41,1.63,1.94,2.02,2.25,2.47,3.34,3.9,4.5],T90D=[1.44,1.63,1.88,2.13,2.25,2.63,3.0,3.75,4.44,5.0];
/* 45: straight part off the box face, then the 45 leg */
const T45H=[1.1,1.2,1.4,1.6,1.7,1.9,2.2,2.8,3.2,3.6],T45L=[1.0,1.1,1.25,1.4,1.5,1.7,1.9,2.4,2.7,3.0];
/* length past the box face of straight fittings */
const TLT=[1.25,1.25,1.44,1.5,1.63,1.75,2.19,2.5,2.63,2.75],TFMC=[1.0,1.1,1.25,1.4,1.5,1.75,2.1,2.4,2.6,2.8],
 TSS=[.9,1.0,1.2,1.4,1.55,1.8,2.2,2.5,2.7,2.9],TCMP=[1.25,1.4,1.65,1.9,2.1,2.4,2.9,3.2,3.5,3.8],TMA=[1.0,1.1,1.25,1.35,1.45,1.6,2.0,2.2,2.4,2.6],
 TCPL=[1.6,1.9,2.1,2.5,2.8,3.1,3.6,3.9,4.3,4.6];
const ix=s=>Math.max(0,SZ.indexOf(s||'3/4"'));
const flex=run=>{const t=run.t||'EMT';return t==='FMC'||t==='LFMC'};
/* connector choices for a run's conduit type */
function kinds(run){const t=run.t||'EMT';if(flex(run))return[['straight','Straight'],['45','45°'],['90','90°']];if(t==='EMT')return[['ss','Set-screw'],['comp','Compression']];if(t==='PVC')return[['ma','Male adapter']];return[['lb','Locknut + bushing']]}
function kindOf(run,en){const v=run['c'+en],K=kinds(run);return K.some(k=>k[0]===v)?v:K[0][0]}
/* dimensions for one end (with the run's own numbers if typed) */
function dims(run,en){const i=ix(run.size),k=kindOf(run,en),o=(run.cdim||{})[en]||{},od=(P().OD[run.size||'3/4"']||1);
 const d={k,od,body:(od*(flex(run)&&(run.t==='LFMC')?1.3:1.18)+.3)/2,nut:(od*1.3+.45)/2};
 if(k==='90'){d.H=+o.H>0?+o.H:T90H[i];d.D=+o.D>0?+o.D:T90D[i]}
 else if(k==='45'){d.H=+o.H>0?+o.H:T45H[i];d.D=+o.D>0?+o.D:T45L[i]}
 else d.L=+o.L>0?+o.L:k==='lb'?.25:(k==='comp'?TCMP:k==='ss'?TSS:k==='ma'?TMA:run.t==='LFMC'?TLT:TFMC)[i];return d}
/* the end's knockout point and the way out of the box */
const vA=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vM=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],vS=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vD=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vN=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
function endPt(run,r,en){const ps=P(),o=ps.obj(run[en]);if(!o)return null;return{o,q:ps.facePt(o,run[en+'f'],run[en+'o'],run[en+'dn'],run[en+'d'])}}
const DIRW={left:'Left',right:'Right',front:'Front',back:'Back',up:'Up',down:'Down'};
function dirVec(o,w){const X=P().axes(o);return{left:vM(X.Rt,-1),right:X.Rt,front:X.F,back:vM(X.F,-1),up:[0,1,0],down:[0,-1,0]}[w]}
/* which way the pipe leaves a 45/90: picked, or toward where the run goes */
function outDir(run,r,en,E){const want=run['c'+en+'w'];const n=E.q.d;
 const ok=w=>{const v=dirVec(E.o,w);return Math.abs(vD(v,n))<.1};if(want&&want!=='auto'&&ok(want))return{w:want,v:dirVec(E.o,want)};
 const other=en==='a'?'b':'a';let tgt=null;const pts=Array.isArray(run.pts)&&run.pts.length?run.pts:null;
 if(pts)tgt=en==='a'?pts[0]:pts[pts.length-1];if(!tgt&&run[other]){const F=endPt(run,r,other);if(F)tgt=F.q.p}
 if(!tgt)tgt=vA(E.q.p,[0,1,0]);let rel=vS(tgt,E.q.p);rel=vS(rel,vM(n,vD(rel,n)));
 let best=null,bd=-9;Object.keys(DIRW).forEach(w=>{if(!ok(w))return;const v=dirVec(E.o,w),x=vD(v,rel);if(x>bd){bd=x;best=w}});
 if(Math.hypot(rel[0],rel[1],rel[2])<.5&&Math.abs(n[1])>.5)best=ok('right')?'right':best;return{w:best,v:dirVec(E.o,best)}}
/* geometry of one end's fitting: path of its body center and the outlet */
function geo(run,r,en){const E=endPt(run,r,en);if(!E)return null;const d=dims(run,en),S=E.q.p,n=E.q.d;
 if(d.k==='90'){const s=outDir(run,r,en,E),rr=Math.max(.3,Math.min(d.H,d.D)*.55),pts=[S,vA(S,vM(n,d.H-rr))];
  for(let i=1;i<=8;i++){const a=i/8*Math.PI/2;pts.push(vA(vA(S,vM(n,d.H-rr+Math.sin(a)*rr)),vM(s.v,rr-Math.cos(a)*rr)))}
  const O=vA(vA(S,vM(n,d.H)),vM(s.v,d.D));pts.push(O);return{d,E,pts,out:O,od:s.v,w:s.w}}
 if(d.k==='45'){const s=outDir(run,r,en,E),u=vN(vA(n,s.v)),A=vA(S,vM(n,d.H)),O=vA(A,vM(u,d.D));return{d,E,pts:[S,A,O],out:O,od:u,w:s.w}}
 return{d,E,pts:[S,vA(S,vM(n,d.L))],out:null}}
/* routes start at a 45/90's outlet: the run is worked out as if the box face were there */
window.psConnVF=(run,r,A,B)=>{if(!flex(run))return null;const ka=kindOf(run,'a'),kb=B?kindOf(run,'b'):null;if(!(ka==='90'||ka==='45')&&!(kb==='90'||kb==='45'))return null;
 const vf={_vf:{}},fx=(en)=>{const G=geo(run,r,en);if(!G||!G.out)return;vf._vf[en]={p:G.out,d:G.od};vf[en+'f']=run.rt==='direct'?'top':Math.abs(G.od[1])>.9?(G.od[1]>0?'top':'bottom'):'left'};
 if(ka==='90'||ka==='45')fx('a');if(B&&(kb==='90'||kb==='45'))fx('b');return Object.keys(vf._vf).length?vf:null};
/* ---------- drawing ---------- */
let MATS=null;
function mats(T){if(MATS)return MATS;MATS={st:new T.MeshStandardMaterial({color:'#9aa3ab',metalness:.55,roughness:.38}),zn:new T.MeshStandardMaterial({color:'#c2c7cc',metalness:.5,roughness:.4}),pvc:new T.MeshStandardMaterial({color:'#d4d7cf',roughness:.7}),lt:new T.MeshStandardMaterial({color:'#5b6168',metalness:.35,roughness:.5})};return MATS}
function cyl(T,g,a,b,rad,m,seg){const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B);if(L<.01)return;const c=new T.Mesh(new T.CylinderGeometry(rad,rad,L,seg||16),m);c.position.copy(A).add(B).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());c.raycast=()=>{};c.userData.fit=1;g.add(c);return c}
function drawEnd(T,g,run,r,en){const G=geo(run,r,en);if(!G)return;const M=mats(T),d=G.d,m=run.t==='PVC'?M.pvc:run.t==='LFMC'?M.lt:M.zn,n=G.E.q.d;
 const S=G.E.q.p;cyl(T,g,S,vA(S,vM(n,.32)),d.nut*1.12,M.st,6);
 if(G.pts.length>2&&d.k==='90'){for(let i=1;i<G.pts.length;i++){cyl(T,g,G.pts[i-1],G.pts[i],d.body,m);}
  cyl(T,g,vA(G.out,vM(G.od,-.55)),G.out,d.nut*1.05,M.st,6)}
 else if(d.k==='45'){cyl(T,g,G.pts[0],G.pts[1],d.body,m);cyl(T,g,G.pts[1],G.pts[2],d.body,m);cyl(T,g,vA(G.pts[1],vM(vN(vS(G.pts[1],G.pts[0])),-d.body*.4)),vA(G.pts[1],vM(G.od,d.body*.4)),d.body,m);cyl(T,g,vA(G.out,vM(G.od,-.5)),G.out,d.nut*1.05,M.st,6)}
 else if(d.k==='lb')cyl(T,g,S,vA(S,vM(n,.25)),d.nut*1.25,M.st,6);
 else{cyl(T,g,S,G.pts[1],d.body,m);if(d.k==='comp'||flex(run))cyl(T,g,vA(G.pts[1],vM(n,-.45)),G.pts[1],d.nut*1.02,M.st,6)}}
function drawCouplings(T,g,run,r){const t=run.t||'EMT';if(flex(run))return;const ps=P(),G=ps.route(run,r);if(!G||!G.len)return;const i=ix(run.size),L=TCPL[i],rad=((ps.OD[run.size||'3/4"']||1)+.22)/2,M=mats(T);
 for(let s=120;s<G.len-6;s+=120){const q=ps.pathAt(G,s);if(!q)continue;cyl(T,g,vA(q.p,vM(q.d,-L/2)),vA(q.p,vM(q.d,L/2)),rad,t==='PVC'?M.pvc:M.zn)}}
function after(g,r){const ps=P(),V=ps.V,T=V&&V.T;if(!T||!r)return;if(localStorage.getItem('ps3d:fit:show')==='0')return;
 r.runs.forEach(run=>{if(run.bk)return;try{drawEnd(T,g,run,r,'a');if(run.b)drawEnd(T,g,run,r,'b');drawCouplings(T,g,run,r)}catch(e){console.warn(e)}})}
/* ---------- run card section ---------- */
const FR=v=>{v=Math.round(v*32)/32;const w=Math.floor(v+1e-6),e=Math.round((v-w)*32);if(!e)return w+'"';let n=e,d=32;while(n%2==0){n/=2;d/=2}return (w?w+'-':'')+n+'/'+d+'"'};
function card(run,r){if(run.bk)return '';const ps=P(),esc=ps.esc;let h='<h3>Connectors</h3><p class="sub">Drawn at true size (typical for '+esc(run.size||'3/4"')+' '+esc(run.t||'EMT')+'). Type your own numbers if the one on the job measures different.</p>';
 ['a','b'].forEach(en=>{if(en==='b'&&!run.b)return;const o=ps.obj(run[en]),k=kindOf(run,en),d=dims(run,en),own=(run.cdim||{})[en]||{};
  h+='<div class="fitend"><b>'+(en==='a'?'Start':'End')+': '+esc(o?(o.name||ps.TYPES[o.type].n):'')+'</b><div class="r3row">'+kinds(run).map(([v,n])=>'<button data-fit="'+en+':k:'+v+'"'+(v===k?' class="on"':'')+'>'+n+'</button>').join('')+'</div>';
  if(k==='90'||k==='45'){const G=geo(run,r,en);h+='<div class="r3row"><span class="sub" style="align-self:center">Pipe leaves toward</span><button data-fit="'+en+':w:auto"'+(!run['c'+en+'w']||run['c'+en+'w']==='auto'?' class="on"':'')+'>Where it goes</button>'+
    Object.keys(DIRW).filter(w=>{const E=endPt(run,r,en);return E&&Math.abs(vD(dirVec(E.o,w),E.q.d))<.1}).map(w=>'<button data-fit="'+en+':w:'+w+'"'+(run['c'+en+'w']===w?' class="on"':'')+'>'+DIRW[w]+'</button>').join('')+'</div>'+
    '<div class="r3row"><label class="sub r3f">'+(k==='90'?'Box to pipe center':'Straight part')+'<input data-fitv="'+en+':H" value="'+esc(FR(d.H))+'"'+(own.H?' style="font-weight:700"':'')+'></label><label class="sub r3f">'+(k==='90'?'Knockout to outlet':'45 leg')+'<input data-fitv="'+en+':D" value="'+esc(FR(d.D))+'"'+(own.D?' style="font-weight:700"':'')+'></label></div>'+
    (G&&G.w?'<p class="sub">Leaves '+esc(DIRW[G.w].toLowerCase())+', '+esc(FR(d.H))+' off the box.</p>':'')}
  else if(k!=='lb')h+='<div class="r3row"><label class="sub r3f">Length past the box<input data-fitv="'+en+':L" value="'+esc(FR(d.L))+'"'+(own.L?' style="font-weight:700"':'')+'></label></div>';
  if(own.H||own.D||own.L)h+='<div class="r3row"><button data-fit="'+en+':typ:1">Use typical sizes</button></div>';h+='</div>'});
 return h}
(window.psCADrun=window.psCADrun||[]).push(card);
const css=document.createElement('style');css.textContent='#r3v .fitend{border:1px solid var(--line);border-radius:12px;padding:8px 10px;margin:8px 0;background:#fff}#r3v .fitend [data-fit].on{background:#1d6fd6;color:#fff;border-color:#1557a8}';document.head.appendChild(css);
/* sizes typed here are inches: 1-3/4, 1 3/4, 1.75, 7/8 or 1-3/4" */
function inch(v){const ps=P();v=String(v||'').trim();if(/['"]/.test(v)&&!/^[\d\s./-]+"$/.test(v))return ps.parseIn(ps.ftNum(v),null);v=v.replace(/"$/,'').trim();let m=v.match(/^(\d+)(?:[\s-]+(\d+)\/(\d+))?$/);if(m)return +m[1]+(m[2]?+m[2]/+m[3]:0);m=v.match(/^(\d+)\/(\d+)$/);if(m)return +m[1]/+m[2];const x=parseFloat(v);return isFinite(x)?x:null}
function run0(){const ps=P();return ps&&ps.room()&&ps.room().runs.find(x=>x.id===ps.SEL)}
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-fit]');if(!t||!$$('r3v'))return;const ps=P(),r=ps.room(),run=run0();if(!run)return;ev.preventDefault();ev.stopPropagation();
 const [en,c,v]=t.dataset.fit.split(':');ps.snap();if(c==='k'){run['c'+en]=v;if(run.cdim&&run.cdim[en])delete run.cdim[en]}else if(c==='w'){if(v==='auto')delete run['c'+en+'w'];else run['c'+en+'w']=v}else if(c==='typ'){if(run.cdim)delete run.cdim[en]}
 if(en==='a'&&run.ako&&window.psKO){const F=psKO.find(r,run.ako);if(F){F.k.con={t:run.t||'EMT',k:kindOf(run,'a')};if(run.caw)F.k.con.w=run.caw}}if(window.psEasy3D&&run.pc)try{psEasy3D.pcApply(run,r)}catch(x){}if(run.supt&&(run.sup||[]).length)try{ps.autoSupRun(run,run.supt)}catch(x){}ps.save();ps.scene();ps.side()},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.fitv||!$$('r3v'))return;ev.stopImmediatePropagation();const ps=P(),run=run0();if(!run)return;const [en,k]=t.dataset.fitv.split(':'),x=inch(t.value);
 if(x==null||x<=0||x>24){ps.side();return}ps.snap();run.cdim=run.cdim||{};run.cdim[en]=run.cdim[en]||{};run.cdim[en][k]=Math.round(x*16)/16;ps.save();ps.scene();ps.side()},true);
function hook(){const C=window.psCAD;if(!C||C._fit)return false;C._fit=1;const a0=C.after;C.after=function(g,r){const x=a0.apply(this,arguments);try{after(g,r)}catch(e){console.warn(e)}return x};return true}
if(!hook())addEventListener('load',hook);
/* piece-by-piece runs start at a flex 45/90's outlet, heading the way it points */
window.psFitStart=(run,r)=>{if(!flex(run))return null;const k=kindOf(run,'a');if(k!=='90'&&k!=='45')return null;const G=geo(run,r,'a');return G&&G.out?{p:G.out,d:G.od}:null};
window.psFit={drawEnd:(g,run,r,en)=>{const T=P().V&&P().V.T;if(T)drawEnd(T,g,run,r,en)},dims,geo,kinds,kindOf,outDir,T90H,T90D,SZ};
})();
