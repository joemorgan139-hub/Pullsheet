/* ===== Automatic routing (3 choices), strut racks, circuits kept apart from raceways, clash and clearance list
   (conduit engine beta, test copy). Written for Pullsheet; routing search is psCE.astar2 (A* on a plan grid). ===== */
(function(){
const P=()=>window.ps3D,STEP=3;
const PREFS=[{k:'bends',n:'Fewest bends',turn:40,col:'#1d6fd6'},{k:'short',n:'Shortest',turn:2,col:'#7b3fa0'},{k:'walls',n:'Along the walls',turn:8,wall:1,col:'#2b8a3e'}];
let OPTS=null;
function rad(run){return(P().OD[run.size||'3/4"']||1)/2}
function ends(run,r){const ps=P(),A=ps.obj(run.a),B=ps.obj(run.b);if(!A||!B)return null;const sa=ps.facePt(A,run.af,run.ao,run.adn,run.ad),sb=ps.facePt(B,run.bf,run.bo,run.bdn,run.bd),six=(f,q)=>ps.OUTF(f)?[q.p[0]+q.d[0]*6,q.p[1]+q.d[1]*6,q.p[2]+q.d[2]*6]:q.p;return{A,B,S2:six(run.af,sa),B2:six(run.bf,sb)}}
function inPoly(x,z,P0){let c=false;for(let i=0,j=P0.length-1;i<P0.length;j=i++){const a=P0[i],b=P0[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function edgeDist(x,z,EG){let d=Infinity;EG.forEach(E=>{const s=Math.max(0,Math.min(E.len,(x-E.ax)*E.ux+(z-E.az)*E.uz)),px=E.ax+E.ux*s,pz=E.az+E.uz*s;d=Math.min(d,Math.hypot(x-px,z-pz))});return d}
/* the grid at height E: cells the run cannot use */
function grid(run,r,E,en){const ps=P(),R=rad(run),ox=((en.S2[0]%STEP)+STEP)%STEP,oz=((en.S2[2]%STEP)+STEP)%STEP,W=Math.floor((r.w-ox)/STEP)+1,H=Math.floor((r.l-oz)/STEP)+1,B=new Uint8Array(W*H),Dw=new Float32Array(W*H),PL=ps.poly(r),EG=ps.edges(r);
 const boxes=r.objs.filter(o=>o.id!==run.a&&o.id!==run.b&&!(ps.TYPES[o.type]||{}).rack&&!(ps.TYPES[o.type]||{}).pen).map(o=>{const b=ps.bb(o),cl=(ps.TYPES[o.type]||{}).foreign?2:1;return Object.assign({},b,{cl})}).filter(b=>b.y0<E+R+b.cl&&b.y1>E-R-b.cl);
 const segs=[];r.runs.forEach(q=>{if(q===run||q.id===run.id)return;const g=ps.route(q,r);if(!g)return;const rq=rad(q);g.pl.forEach(s=>{if(Math.min(s[0][1],s[1][1])-rq<E+R+1&&Math.max(s[0][1],s[1][1])+rq>E-R-1)segs.push({a:s[0],b:s[1],need:R+rq+.5})})});
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=ox+i*STEP,z=oz+j*STEP,k=i+j*W;const dw=inPoly(x,z,PL)?edgeDist(x,z,EG):-1;Dw[k]=dw;if(dw<R+.5){B[k]=1;continue}
  if(boxes.some(b=>x>b.x0-R-b.cl&&x<b.x1+R+b.cl&&z>b.z0-R-b.cl&&z<b.z1+R+b.cl)){B[k]=1;continue}
  if(segs.some(s=>psCE.segDist([x,E,z],[x,E,z],s.a,s.b).d<s.need))B[k]=1}
 return{W,H,B,Dw,ox,oz}}
function solve(run,r,pref,memo){const en=ends(run,r);if(!en)return null;const top=Math.max(en.S2[1],en.B2[1]),Es=[];for(let e=r.h-12;e>=Math.max(top+6,12);e-=12)Es.push(e);if(!Es.length)Es.push(Math.max(top+6,r.h-6));
 for(const E of Es){const G0=memo&&memo.get(E)||grid(run,r,E,en);if(memo)memo.set(E,G0);const G=Object.assign({},G0,{B:G0.B.slice()}),cell=p=>[Math.max(0,Math.min(G.W-1,Math.round((p[0]-G.ox)/STEP))),Math.max(0,Math.min(G.H-1,Math.round((p[2]-G.oz)/STEP)))],s=cell(en.S2),t=cell(en.B2);G.B[s[0]+s[1]*G.W]=0;G.B[t[0]+t[1]*G.W]=0;
  let X=null;if(pref.wall){X=new Float32Array(G.W*G.H);for(let k=0;k<X.length;k++)X[k]=G.Dw[k]>18?1.5:0}
  const cells=psCE.astar2(G.W,G.H,G.B,X,s,t,pref.turn);if(!cells)continue;const C=psCE.corners(cells);
  let pts=C.map(c=>[G.ox+c[0]*STEP,E,G.oz+c[1]*STEP]);const n=pts.length;pts[0]=[en.S2[0],E,en.S2[2]];pts[n-1]=[en.B2[0],E,en.B2[2]];
  if(n>=3){if(C[0][0]===C[1][0])pts[1][0]=en.S2[0];else pts[1][2]=en.S2[2];if(C[n-1][0]===C[n-2][0])pts[n-2][0]=en.B2[0];else pts[n-2][2]=en.B2[2]}
  else if(Math.abs(pts[0][0]-pts[n-1][0])>.1&&Math.abs(pts[0][2]-pts[n-1][2])>.1)pts.splice(1,0,[en.B2[0],E,en.S2[2]]);
  pts=pts.map(p=>p.map(v=>Math.round(v*100)/100));return{pts,E}}
 return null}
function options(run,r){const out=[],memo=new Map();PREFS.forEach(pf=>{const s=solve(run,r,pf,memo);if(!s)return;const key=JSON.stringify(s.pts);if(out.some(o=>o.key===key))return;const t=Object.assign({},run,{pts:s.pts,rt:'square',ops:null}),g=P().route(t,r);if(!g)return;
 const cl=clashes(Object.assign({},r,{runs:r.runs.map(x=>x.id===run.id?t:x)})).filter(c=>c.a===run.id||c.b===run.id);out.push({k:pf.k,n:pf.n,col:pf.col,pts:s.pts,E:s.E,len:g.len,bends:g.degs.length,deg:Math.round(g.degs.reduce((a,b)=>a+b,0)),hard:cl.filter(c=>c.kind==='hard').length,soft:cl.filter(c=>c.kind==='soft').length,key})});return out}
/* ---------- clashes (things touching) and clearance (too close) ---------- */
function pts3(g){return g.pl.map(s=>[s[0],s[1]])}
function clashes(r,opt){const ps=P(),gap=opt&&opt.gap!=null?opt.gap:.25,fc=opt&&opt.fc!=null?opt.fc:2,out=[],G=r.runs.map(run=>{const g=ps.route(run,r);return g?{run,g,R:rad(run),S:pts3(g)}:null}).filter(Boolean);
 const nm=run=>(run.size||'3/4"')+' '+(run.t||'EMT')+' run '+(r.runs.indexOf(run)+1),on=o=>o.name||(ps.TYPES[o.type]||{}).n||'item';
 G.forEach(A=>{r.objs.forEach(o=>{const Ty=ps.TYPES[o.type]||{};if(o.id===A.run.a||o.id===A.run.b||Ty.rack||Ty.pen||Ty.wall)return;/* walls: a pass-through is a sleeve, listed in the code check */if(A.run.bk){const bk=ps.bankOf(A.run,r);if(bk&&(o.id===bk.a||o.id===bk.b))return}const b=ps.bb(o);let worst=null;
   A.S.forEach(s=>{const L=Math.hypot(s[1][0]-s[0][0],s[1][1]-s[0][1],s[1][2]-s[0][2]),n=Math.max(1,Math.ceil(L));for(let k=0;k<=n;k++){const t=k/n,p=[s[0][0]+(s[1][0]-s[0][0])*t,s[0][1]+(s[1][1]-s[0][1])*t,s[0][2]+(s[1][2]-s[0][2])*t],dx=Math.max(b.x0-p[0],0,p[0]-b.x1),dy=Math.max(b.y0-p[1],0,p[1]-b.y1),dz=Math.max(b.z0-p[2],0,p[2]-b.z1);let d=Math.hypot(dx,dy,dz);if(d===0)d=-Math.min(p[0]-b.x0,b.x1-p[0],p[1]-b.y0,b.y1-p[1],p[2]-b.z0,b.z1-p[2]);d-=A.R;if(!worst||d<worst.d)worst={d,p}}});
   if(!worst)return;if(worst.d<-.05)out.push({kind:'hard',a:A.run.id,b:o.id,p:worst.p,d:worst.d,t:nm(A.run)+' goes through '+on(o)+'.'});else if(Ty.foreign&&worst.d<fc)out.push({kind:'soft',a:A.run.id,b:o.id,p:worst.p,d:worst.d,t:nm(A.run)+' is '+psCAD.inch(Math.max(0,worst.d))+' from '+on(o)+' (keep '+psCAD.inch(fc)+' from other trades).'})})});
 for(let i=0;i<G.length;i++)for(let j=i+1;j<G.length;j++){const A=G[i],B=G[j],need=A.R+B.R;let best=null;A.S.forEach(s=>B.S.forEach(q=>{const d=psCE.segDist(s[0],s[1],q[0],q[1]);if(!best||d.d<best.d)best={d:d.d,p:d.a}}));if(!best)continue;
  const same=A.run.bk&&A.run.bk===B.run.bk;if(best.d<need-.05)out.push({kind:'hard',a:A.run.id,b:B.run.id,p:best.p,d:best.d-need,t:nm(A.run)+' runs into '+nm(B.run)+'.'});else if(!same&&best.d<need+gap)out.push({kind:'soft',a:A.run.id,b:B.run.id,p:best.p,d:best.d-need,t:nm(A.run)+' and '+nm(B.run)+' are '+psCAD.inch(Math.max(0,best.d-need))+' apart.'})}
 return out}
/* ---------- strut racks ---------- */
function rackAfter(g,r){const ps=P(),V=ps.V,T=V.T;g.children.forEach(m=>{const o=m.userData&&m.userData.id&&ps.obj(m.userData.id);if(!o||!(ps.TYPES[o.type]||{}).rack)return;const n=Math.max(1,+o.tiers||1),sp=+o.tsp||12,M=new T.MeshStandardMaterial({color:'#8a9299',roughness:.6,metalness:.2});
 for(let k=1;k<n;k++){const t=new T.Mesh(new T.BoxGeometry(o.w,o.h,o.d),M);t.position.set(0,-k*sp,0);m.add(t)}const y0=o.y-(n-1)*sp,top=ps.ceilAt(o.x,o.z,y0,r),L=Math.max(.5,top-y0),cy=(y0+top)/2-(o.y+o.h/2);
 if(o.mt==='floor'){const H=o.y+o.h;[-1,1].forEach(sg=>{const p=new T.Mesh(new T.BoxGeometry(1.625,H,1.625),M);p.position.set(sg*(o.w/2-1),H/2-(o.y+o.h/2),0);m.add(p)});return}if(o.mt==='wall')return;
 [-1,1].forEach(sg=>{const rd=new T.Mesh(new T.CylinderGeometry(.19,.19,L,6),M);rd.position.set(sg*(o.w/2-1.5),cy,0);m.add(rd)})})}
function rackCard(o,r){const ps=P();if(!(ps.TYPES[o.type]||{}).rack)return '';return '<h3>Rack</h3><div class="r3row">'+ps.fld('Tiers',ps.sel('rk.tiers',String(o.tiers||1),[['1','1'],['2','2'],['3','3'],['4','4']]))+ps.fld('Tier spacing',ps.tin('rk.tsp',psCAD.inch(+o.tsp||12)))+'</div><p class="sub">Top tier height is "Bottom above floor". Length is the width. Rods go to the ceiling or the beam above. Material counts strut, rod, anchors or beam clamps, nuts and washers.</p>'}
/* hang a group (or a single run) on racks: one rack per support point, conduits clamped to it */
function hangOnRacks(run,r){const ps=P(),bk=run.bk?ps.bankOf(run,r):null,M=bk?r.runs.filter(x=>x.bk===bk.id):[run];const geo=M.map(m=>({m,g:ps.route(m,r)})).filter(x=>x.g);if(!geo.length)return 'No route yet.';
 const ref=geo[0].g,mx=Math.min(...M.map(m=>ps.supMax(m))),flat=[];let s=0;ref.pl.forEach(sg=>{const L=Math.hypot(sg[1][0]-sg[0][0],sg[1][1]-sg[0][1],sg[1][2]-sg[0][2]);if(!sg[2]&&Math.abs(sg[1][1]-sg[0][1])<.01&&L>24)flat.push({s0:s,s1:s+L,a:sg[0],b:sg[1]});s+=L});
 if(!flat.length)return 'This run has no level part to hang.';ps.snap();const made=[];
 flat.forEach(f=>{const L=f.s1-f.s0,n=Math.max(1,Math.ceil((L-24)/mx-1e-9));for(let k=0;k<=n;k++){const t=(12+(L-24)*k/n)/L,p=[f.a[0]+(f.b[0]-f.a[0])*t,f.a[1],f.a[2]+(f.b[2]-f.a[2])*t],d=[f.b[0]-f.a[0],0,f.b[2]-f.a[2]];
  /* rack across the run: width covers every member + 3" each side */const across=[-d[2],0,d[0]],al=Math.hypot(across[0],across[2])||1,u=[across[0]/al,0,across[2]/al];let lo=Infinity,hi=-Infinity,bot=Infinity;
  geo.forEach(x=>{const q=nearest(x.g,p);const v=(q.p[0]-p[0])*u[0]+(q.p[2]-p[2])*u[2],R=rad(x.m);lo=Math.min(lo,v-R);hi=Math.max(hi,v+R);bot=Math.min(bot,q.p[1]-R);x.s=q.s;(x.m.sup=x.m.sup||[]).push({id:ps.uid(),s:Math.round(q.s*100)/100,t:'rack'})});
  const w=Math.ceil(hi-lo+6),c=(lo+hi)/2,o={id:ps.uid(),type:'rack',name:'Rack '+(r.objs.filter(q=>q.type==='rack').length+1),w,d:1.625,h:1.625,y:Math.round((bot-1.625)*100)/100,x:Math.round((p[0]+u[0]*c)*100)/100,z:Math.round((p[2]+u[2]*c)*100)/100,rot:Math.abs(u[0])>.5?0:90,v:0,a:'',tiers:1,tsp:12,cond:'auto'};r.objs.push(o);made.push(o)}});
 return made}
function nearest(g,p){let best=null,s=0;g.pl.forEach(sg=>{const a=sg[0],b=sg[1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(!sg[2]&&L>0){let t=((p[0]-a[0])*(b[0]-a[0])+(p[2]-a[2])*(b[2]-a[2]))/(((b[0]-a[0])**2+(b[2]-a[2])**2)||1);t=Math.max(0,Math.min(1,t));const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],d=Math.hypot(q[0]-p[0],q[2]-p[2])+Math.abs(q[1]-p[1])*.01;if(!best||d<best.d)best={d,p:q,s:s+L*t}}s+=L});return best}
/* ---------- circuits: kept apart from raceways, a run lists the circuits in it ---------- */
function cks(){if(!Array.isArray(PM.circuits))PM.circuits=[];return PM.circuits}
const WS=['14','12','10','8','6','4','3','2','1','1/0','2/0','3/0','4/0','250','300','350','400','500'];
function syncWires(r){const C=cks();(r?[r]:(PM.r3||[])).forEach(rr=>rr.runs.forEach(run=>{if(!Array.isArray(run.ckts))return;const L=run.ckts.map(id=>C.find(c=>c.id===id)).filter(Boolean);if(!L.length){if(run.wauto){run.wires=[];delete run.wauto}return}
 const by={};L.forEach(c=>{by[c.size||'12']=(by[c.size||'12']||0)+(+c.n||0)});const gs=L.map(c=>c.g).filter(Boolean).sort((a,b)=>WS.indexOf(b)-WS.indexOf(a));if(gs.length){const g=gs[0];by[g]=(by[g]||0)+1}
 run.wires=Object.keys(by).map(s=>({n:by[s],s}));run.wauto=1;const amps=Math.max(...L.map(c=>+c.amps||0));if(amps&&!run.amps)run.amps=amps}))}
function ckLen(c){const out={runs:[],ft:0};(PM.r3||[]).forEach(r=>r.runs.forEach((run,i)=>{if(!Array.isArray(run.ckts)||!run.ckts.includes(c.id))return;const g=P().route(run,r);if(!g)return;out.runs.push((r.name||'Room')+' run '+(i+1));out.ft+=g.len/12}));return out}
function ckRunCard(run,r){const C=cks();let h='<h3>Circuits in this run</h3>';if(!C.length)return h+'<p class="sub">No circuits yet. Add them in Tools, then tick the ones in this run. The wires (and fill) then come from the circuits.</p>';
 return h+'<p class="sub">Tick the circuits pulled through this run. Wires and fill follow the circuits, with one ground sized for the largest.</p>'+C.map(c=>'<label class="r3chk"><input type="checkbox" data-ckrun="'+c.id+'"'+((run.ckts||[]).includes(c.id)?' checked':'')+'> '+P().esc(c.name||'Circuit')+' · '+(+c.n||0)+' #'+(c.size||'12')+(c.g?' + #'+c.g+' G':'')+'</label>').join('')}
function ckToolCard(){const ps=P(),C=cks();let h='<div class="r3card" style="cursor:default"><b>Circuits</b><p class="sub">Circuits are kept apart from the conduit. One circuit can go through several runs; a run can carry several circuits. Lengths are exact, no extra.</p>';
 C.forEach((c,i)=>{const L=ckLen(c);h+='<div style="border-top:1px solid var(--line);padding-top:6px;margin-top:6px"><div class="r3row">'+ps.fld('Name',ps.tin('ck.'+i+'.name',c.name||'','LP1-1,3'))+ps.fld('Load',ps.tin('ck.'+i+'.to',c.to||'','e.g. RTU-1'))+'</div><div class="r3row">'+ps.fld('Wires',ps.tin('ck.'+i+'.n',String(c.n||2)))+ps.fld('Size',ps.sel('ck.'+i+'.size',c.size||'12',WS.map(s=>[s,'#'+s])))+ps.fld('Ground',ps.sel('ck.'+i+'.g',c.g||'',[['','None']].concat(WS.map(s=>[s,'#'+s]))))+ps.fld('Amps',ps.tin('ck.'+i+'.amps',c.amps?String(c.amps):''))+'</div>'+
  '<p class="sub">'+(L.runs.length?'In '+L.runs.join(', ')+'. Conduit length '+psCAD.inch(L.ft*12)+'; wire '+Math.ceil(L.ft*(+c.n||0)-1e-9)+' ft of #'+(c.size||'12')+(c.g?' + '+Math.ceil(L.ft-1e-9)+' ft of #'+c.g+' ground (shared ground counted once per run)':'')+'.':'Not in any run yet.')+'</p><button data-cad="ckdel" data-i="'+i+'">Remove</button></div>'});
 return h+'<div class="r3row"><button data-cad="ckadd">+ Add a circuit</button></div></div>'}
/* ---------- tools page: clash list ---------- */
let CL=[];
function clashCard(r){CL=clashes(r);const hard=CL.filter(c=>c.kind==='hard'),soft=CL.filter(c=>c.kind==='soft');let h='<div class="r3card" style="cursor:default"><b>Clashes</b><p class="sub">Conduit running into equipment, other conduit or other trades (hard), and spots closer than the clearance you want (soft). Bends and supports that go through framing are in the code check.</p><p><b style="color:#c1121f">'+hard.length+' hard</b> · <b style="color:#b26b00">'+soft.length+' too close</b></p>';
 CL.forEach((c,i)=>{h+='<div class="r3row" style="align-items:center"><span style="flex:1;color:'+(c.kind==='hard'?'#c1121f':'#b26b00')+';font-weight:600">'+P().esc(c.t)+'</span><button data-cad="clshow" data-i="'+i+'">Show</button></div>'});return h+'</div>'}
function routeCard(run,r){if(run.bk||!run.b)return '';let h='<h3>Find a route</h3><p class="sub">Works out three ways around everything in the room at the highest clear height. Tap one to see it, then Use this.</p><button data-cad="rfind">Find routes</button>';
 if(OPTS&&OPTS.run===run.id){if(!OPTS.list.length)h+='<p class="sub" style="color:#c1121f;font-weight:700">No clear route found. Move something, or draw it yourself.</p>';
  OPTS.list.forEach((o,i)=>{h+='<div class="r3card" style="border-left:6px solid '+o.col+'"><b>'+o.n+'</b><p class="sub">'+psCAD.inch(Math.round(o.len))+' long, '+o.bends+' bend'+(o.bends===1?'':'s')+' ('+o.deg+'°), at '+P().ftin(o.E)+' high'+(o.hard?', <b style="color:#c1121f">'+o.hard+' clash'+(o.hard===1?'':'es')+'</b>':'')+(o.soft?', '+o.soft+' too close':'')+'.</p>'+(o.deg>360?'<p class="sub" style="color:#b26b00;font-weight:700">Over 360° of bends: needs a pull box.</p>':'')+'<button data-cad="ruse" data-i="'+i+'">Use this</button></div>'})}
 return h}
function after(g,r){rackAfter(g,r);if(!OPTS||!OPTS.list.length)return;const ps=P();if(ps.SEL!==OPTS.run){OPTS=null;return}const T=ps.V.T,run=r.runs.find(x=>x.id===OPTS.run);if(!run)return;const en=ends(run,r);
 OPTS.list.forEach(o=>{const L=[en.S2].concat(o.pts,[en.B2]),pos=[];L.forEach(p=>pos.push(p[0],p[1],p[2]));const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));const ln=new T.Line(ge,new T.LineDashedMaterial({color:o.col,dashSize:4,gapSize:3,depthTest:false}));ln.computeLineDistances();ln.renderOrder=998;ln.raycast=()=>{};ln.userData={k:'msr'};g.add(ln)})}
/* ---------- wiring ---------- */
const TY=P()&&P().TYPES;
(window.psCADrun=window.psCADrun||[]).push((run,r)=>routeCard(run,r)+'<h3>Strut racks</h3><p class="sub">Hang '+(run.bk?'this whole group':'this run')+' on strut racks at the support spacing. Each conduit gets a strut clamp on each rack.</p><button data-cad="rhang">Hang on racks</button>'+ckRunCard(run,r));
(window.psCADobj=window.psCADobj||[]).push((o,r)=>rackCard(o,r));
(window.psCADtools=window.psCADtools||[]).push(r=>ckToolCard()+clashCard(r));
const prevAfter=window.psCAD&&psCAD.after;if(prevAfter)psCAD.after=function(g,r){try{after(g,r)}catch(x){console.warn(x)}return prevAfter(g,r)};
const prevClick=window.psCADclick;window.psCADclick=function(a,b,ev){const ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);
 if(a==='rfind'&&run){ps.tip('Working out routes...');setTimeout(()=>{OPTS={run:run.id,list:options(run,r)};ps.tip('');ps.scene();ps.side()},20);return}
 if(a==='ruse'&&run&&OPTS){const o=OPTS.list[+b.dataset.i];if(!o)return;ps.snap();run.pts=o.pts.map(p=>p.slice());run.rt='square';delete run.ops;OPTS=null;ps.save();ps.scene();ps.side();return}
 if(a==='rhang'&&run){const m=hangOnRacks(run,r);if(typeof m==='string'){ps.tip(m);setTimeout(()=>ps.tip(''),3000)}else{ps.tip(m.length+' rack'+(m.length===1?'':'s')+' added.');setTimeout(()=>ps.tip(''),3000);ps.save();ps.scene();ps.side()}return}
 if(a==='ckadd'){cks().push({id:ps.uid(),name:'',n:2,size:'12',g:'12',amps:20});ps.save();ps.side();return}
 if(a==='ckdel'){const c=cks()[+b.dataset.i];if(!c)return;PM.circuits=cks().filter(x=>x!==c);(PM.r3||[]).forEach(rr=>rr.runs.forEach(q=>{if(Array.isArray(q.ckts))q.ckts=q.ckts.filter(id=>id!==c.id)}));syncWires();ps.save();ps.scene();ps.side();return}
 if(a==='clshow'){const c=CL[+b.dataset.i];if(!c)return;ps.SEL=c.a;psCAD.S.iso=null;ps.SIDE='sel';ps.scene();ps.side();return}
 if(prevClick)prevClick(a,b,ev)};
document.addEventListener('change',ev=>{if(!document.getElementById('r3v'))return;const t=ev.target,ps=P();
 if(t.dataset&&t.dataset.ckrun){const r=ps.room(),run=r.runs.find(x=>x.id===ps.SEL);if(!run)return;ps.snap();run.ckts=(run.ckts||[]).filter(id=>id!==t.dataset.ckrun);if(t.checked)run.ckts.push(t.dataset.ckrun);syncWires(r);ps.save();ps.scene();ps.side();return}
 const k=t.dataset&&t.dataset.r3f;if(!k)return;const pr=k.split('.')[0];if(pr!=='ck'&&pr!=='rk')return;ev.stopImmediatePropagation();
 if(pr==='rk'){const o=ps.obj(ps.SEL);if(!o)return;ps.snap();if(k==='rk.tiers')o.tiers=+t.value;else{const x=ps.parseIn(t.value,null);if(x!=null&&x>0)o.tsp=x}ps.save();ps.scene();ps.side();return}
 const [,i,f]=k.split('.'),c=cks()[+i];if(!c)return;if(f==='n'||f==='amps')c[f]=+t.value||0;else c[f]=t.value;syncWires();ps.save();ps.scene();ps.side()},true);
window.psRoute={options,solve,grid,clashes,hangOnRacks,syncWires,ckLen,cks,get OPTS(){return OPTS}};
})();
