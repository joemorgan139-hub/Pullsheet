/* ===== Conduit engine, more (beta09, test copy). Independently written for Pullsheet.
   Fill for every raceway type (NEC 2023 Ch. 9 Table 4), conductor ampacity (310.16 with 310.15(B)(1) and (C)(1),
   110.14(C), 240.4(D)), equipment ground size (250.122), PVC expansion (352.44), conduit bodies at bends (count as
   pull points for the 360° rule), more support kinds and rack mounting, wall/floor sleeves and keep-out zones,
   named views and units, back-to-back and concentric 90s, circuit highlight, clash review with owner/status/notes,
   raceway and support schedules, 3D view pictures for sheets, field status and as-built, model revisions and
   compare, project browser and saved workspaces, split a run with a pull box, route choice material compare. ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id),R2=x=>Math.round(x*100)/100,e=x=>P().esc(x==null?'':String(x));
if(!P())return;
const TY=P().TYPES;
TY.sleeve={n:'Wall or floor sleeve',w:4,d:8,h:4,y:96,v:0,a:0,live:0,col:'#6f8fa8',pen:1};
TY.keepout={n:'Keep-out zone',w:48,d:48,h:24,y:84,v:0,a:0,live:0,col:'#e59b9b',foreign:1,keep:1};
/* ---------- NEC 2023 Chapter 9 Table 4, total area 100% (sq in), 1/2" to 4" ---------- */
const SZ=['1/2"','3/4"','1"','1-1/4"','1-1/2"','2"','2-1/2"','3"','3-1/2"','4"'];
const T4={RMC:[.314,.549,.887,1.526,2.071,3.408,4.866,7.499,10.010,12.882],IMC:[.342,.586,.959,1.647,2.225,3.630,5.135,7.922,10.584,13.631],
 PVC:[.285,.508,.832,1.453,1.986,3.291,4.695,7.268,9.737,12.554],FMC:[.317,.533,.817,1.277,1.858,3.269,4.909,7.069,9.621,12.566],LFMC:[.314,.541,.873,1.528,1.981,3.246,4.881,7.475,9.731,12.692]};
const FT={};Object.keys(T4).forEach(k=>FT[k]=SZ.map((s,i)=>[s,T4[k][i]]));window.psFillT=FT;
/* ---------- conductor tables (copper THHN/THWN-2) ---------- */
const WO=['14','12','10','8','6','4','3','2','1','1/0','2/0','3/0','4/0','250','300','350','400','500','600','700','750','800'];
const A75={'14':20,'12':25,'10':35,'8':50,'6':65,'4':85,'3':100,'2':115,'1':130,'1/0':150,'2/0':175,'3/0':200,'4/0':230,'250':255,'300':285,'350':310,'400':335,'500':380};
const A90={'14':25,'12':30,'10':40,'8':55,'6':75,'4':95,'3':115,'2':130,'1':145,'1/0':170,'2/0':195,'3/0':225,'4/0':260,'250':290,'300':320,'350':350,'400':380,'500':430};
const A60={'14':15,'12':20,'10':30,'8':40,'6':55,'4':70,'3':85,'2':95,'1':110};
const SMALL={'14':15,'12':20,'10':30};
const EGC=[[15,'14'],[20,'12'],[60,'10'],[100,'8'],[200,'6'],[300,'4'],[400,'3'],[500,'2'],[600,'1'],[800,'1/0'],[1000,'2/0'],[1200,'3/0'],[1600,'4/0'],[2000,'250'],[2500,'350'],[3000,'400'],[4000,'500'],[5000,'700'],[6000,'800']];
const STD=[15,20,25,30,35,40,45,50,60,70,80,90,100,110,125,150,175,200,225,250,300,350,400,450,500,600,700,800,1000,1200,1600,2000,2500,3000,4000,5000,6000];
/* 310.15(B)(1)(1) ambient correction, 90°C column, base 30°C (86°F); rows are upper limits in °C */
const AMB=[[10,1.15],[15,1.12],[20,1.08],[25,1.04],[30,1],[35,.96],[40,.91],[45,.87],[50,.82],[55,.76],[60,.71],[65,.65],[70,.58],[75,.5],[80,.41],[85,.29]];
const adjF=n=>n<=3?1:n<=6?.8:n<=9?.7:n<=20?.5:n<=30?.45:n<=40?.4:.35;
const ambF=f=>{if(f==null||f==='')return 1;const c=(+f-32)*5/9;const r=AMB.find(x=>c<=x[0]+1e-9);return r?r[1]:0};
const egcFor=a=>{const r=EGC.find(x=>a<=x[0]);return r?r[1]:'800'};
const wi=s=>WO.indexOf(String(s));
function amp(c,ccc,amb){const s=String(c.size||'12');if(!A90[s])return null;const base=A90[s]*adjF(ccc)*ambF(amb),term=(+c.amps||0)<=100&&A60[s]&&c.t60?A60[s]:A75[s],lim=Math.min(base,term);return{base:R2(base),term,lim:R2(lim),small:SMALL[s]||0}}
/* ---------- conduit bodies at bends ---------- */
const FITS=[['','Elbow or field bend'],['LB','Conduit body LB'],['LL','Conduit body LL'],['LR','Conduit body LR'],['C','Conduit body C'],['T','Conduit body T']];
window.psFitAt=(run,i)=>{const f=(run.fit||[]).find(x=>+x.i===+i);return f&&f.k?f:null};
window.psSecDeg=(run,g,tot)=>{if(!(run.fit||[]).some(f=>f.k))return[{deg:tot,lab:''}];const S=[];let cur=0;g.degs.forEach((d,i)=>{if(psFitAt(run,i)){S.push(cur);cur=0}else cur+=d});S.push(cur);S[0]+=(+run.xb||0);
 return S.map((d,i)=>({deg:Math.round(d),lab:'Pull section '+(i+1)+' of '+S.length+': '}))};
function corners(run,r){const R=P().routePts(run,r);if(!R)return[];const p=R.p,out=[];for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-b[0],c[1]-b[1],c[2]-b[2]],lu=Math.hypot(...u)||1,lv=Math.hypot(...v)||1,d=(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/lu/lv;if(Math.acos(Math.max(-1,Math.min(1,d)))>1e-3)out.push(b)}return out}
/* ---------- PVC expansion (352.44): 0.000406 in per ft per °F (3.38e-5 in/in/°F) ---------- */
function pvcExp(run,g){if((run.t||'EMT')!=='PVC'||!(+run.dT>0))return null;const L=g.len/12,dl=4.06e-4*L*(+run.dT),st=+run.exs||6;return{L,dl:R2(dl),need:dl>=.25,n:dl>=.25?Math.ceil(dl/st-1e-9):0,st}}
/* ---------- supports: two-hole strap, wall bracket, floor stand ---------- */
window.psSupX=(t,m,G,q,run,r,rad)=>{if(!['strap2','wallb','floor'].includes(t))return false;const X=m.xs=m.xs||{},inc=(k,n)=>X[k]=(X[k]||0)+(n||1),gx=(k,n)=>{G.x=G.x||{};G.x[k]=(G.x[k]||0)+n};
 if(t==='strap2'){inc((run.t==='PVC'?'PVC ':'')+'two-hole strap');return true}
 if(t==='wallb'){inc('strut strap for 1-5/8" strut');gx('1-5/8" strut wall bracket',1);gx('3/8" wall anchor',2);G.sft+=1;return true}
 const H=Math.max(0,q.p[1]-rad-.82);inc('strut strap for 1-5/8" strut');gx('1-5/8" strut post base plate',1);gx('3/8" concrete wedge anchor',2);G.sft+=H/12+1;return true};
window.psSupT=(ty,q,run,r,G,add,C,sz,nm,R)=>{if(!['strap2','wallb','floor'].includes(ty))return false;
 if(ty==='strap2'){add('Supports',C('Two-hole strap',sz),1,nm);return true}
 add('Supports',C('Strut conduit clamp',sz),1,nm);if(ty==='wallb'){add('Supports',C('Strut wall bracket','1-5/8"'),1,nm);add('Supports',C('Wall anchor','3/8"'),2,nm);G.sft+=1;return true}
 const H=Math.max(0,q.p[1]-R-.82);add('Supports',C('Strut post base plate','1-5/8"'),1,nm);add('Supports',C('Concrete wedge anchor','3/8"'),2,nm);G.sft+=H/12+1;return true};
window.psSupMesh=(t,q,run,s,r,add,rad,boxMesh)=>{if(t!=='floor'&&t!=='wallb')return false;const x=q.p[0],y=q.p[1],z=q.p[2];
 if(t==='floor'){const H=Math.max(1,y-rad-.82),m=boxMesh(1.625,H,1.625,'#8a9299',1,'#4b555e');m.position.set(x,H/2,z);add(m);const c=boxMesh(12,1.625,1.625,'#8a9299',1,'#4b555e');c.position.set(x,y-rad-.82,z);c.rotation.y=Math.atan2(-q.d[2],q.d[0])+Math.PI/2;add(c);return true}
 const m=boxMesh(rad*2+2,1.625,rad*2+2,'#8a9299',1,'#4b555e');m.position.set(x,y-rad-.82,z);add(m);return true};
/* ---------- racks: ceiling (rods), wall (brackets) or floor (posts) ---------- */
window.psRackX=(o,r,G)=>{const mt=o.mt||'ceil';if(mt==='ceil')return false;const n=Math.max(1,+o.tiers||1),gx=(k,q)=>{G.x=G.x||{};G.x[k]=(G.x[k]||0)+q};G.sft+=o.w*n/12;
 if(mt==='wall'){gx('1-5/8" strut wall bracket',2*n);gx('3/8" wall anchor',4*n);G.nut+=4*n;G.wa+=4*n;return true}
 const H=o.y+o.h;G.sft+=2*H/12;gx('1-5/8" strut post base plate',2);gx('3/8" concrete wedge anchor',4);gx('1-5/8" strut 90° fitting',2*n);G.nut+=4*n;G.wa+=4*n;return true};
/* ---------- extra material: conduit bodies, expansion fittings, sleeves, extra support parts ---------- */
const CTn=t=>(P().CT[t]||{}).n||t;
window.psMatX=(r,rows,G)=>{const B={};r.runs.forEach(run=>{const g=P().route(run,r);if(!g)return;const sz=run.size||'3/4"',t=run.t||'EMT';(run.fit||[]).forEach(f=>{if(!f.k||!(f.i<g.degs.length))return;const k=sz+' '+CTn(t)+' conduit body type '+f.k+' with cover and gasket';B[k]=(B[k]||0)+1;if(t==='EMT'){const k2=sz+' EMT connector (conduit body hubs)';B[k2]=(B[k2]||0)+(f.k==='T'?3:2)}else if(t==='PVC'){const k2=sz+' PVC male adapter (conduit body hubs)';B[k2]=(B[k2]||0)+(f.k==='T'?3:2)}});
  const x=pvcExp(run,g);if(x&&x.n){const k=sz+' PVC expansion fitting ('+x.st+'" travel)';B[k]=(B[k]||0)+x.n}});
 Object.keys(B).forEach(k=>rows.push(['Conduit',B[k],'EA',k]));
 const S={};r.objs.forEach(o=>{if(o.type==='sleeve'){const k='Sleeve for '+(o.sz||'3/4"')+' conduit ('+(o.sm||'steel')+')';S[k]=(S[k]||0)+1}});Object.keys(S).forEach(k=>rows.push(['Sleeves',S[k],'EA',k]));
 if(G&&G.x)Object.keys(G.x).forEach(k=>rows.push(['Supports',Math.ceil(G.x[k]-1e-9),'EA',k]))};
window.psTakeX=(r,add,C,G)=>{r.runs.forEach((run,i)=>{const g=P().route(run,r);if(!g)return;const sz=run.size||'3/4"',t=run.t||'EMT',nm='Run '+(i+1);
  (run.fit||[]).forEach(f=>{if(!f.k||!(f.i<g.degs.length))return;add('Fittings',C('Conduit body '+f.k,sz),1,nm);if(t==='EMT')add('Fittings',C('EMT set-screw connector',sz),f.k==='T'?3:2,nm);if(t==='PVC')add('Fittings',C('PVC male adapter',sz),f.k==='T'?3:2,nm)});
  const x=pvcExp(run,g);if(x&&x.n)add('Fittings',C('PVC expansion fitting',sz),x.n,nm)});
 r.objs.forEach(o=>{if(o.type==='sleeve')add('Supports',C('Sleeve',o.sz||'3/4"'),1,o.name||'Sleeve')});
 if(G&&G.x){const map={'1-5/8" strut wall bracket':['Strut wall bracket','1-5/8"'],'3/8" wall anchor':['Wall anchor','3/8"'],'1-5/8" strut post base plate':['Strut post base plate','1-5/8"'],'3/8" concrete wedge anchor':['Concrete wedge anchor','3/8"'],'1-5/8" strut 90° fitting':['Strut 90 fitting','1-5/8"']};Object.keys(G.x).forEach(k=>{const m=map[k];if(m)add('Supports',C(m[0],m[1]),G.x[k])})}};
/* ---------- extra code findings: ampacity, equipment ground, PVC expansion ---------- */
const ck0=P().check;
function more(r,out){const ps=P(),CK=(window.psRoute&&psRoute.cks)?psRoute.cks():(PM.circuits||[]);
 r.runs.forEach((run,i)=>{const g=ps.route(run,r);if(!g)return;const o={id:run.id,name:'Run '+(i+1)+' ('+(run.size||'3/4"')+' '+(run.t||'EMT')+')',type:'jbox'},add=(st,art,t,x)=>out.push(Object.assign({st,id:run.id,name:o.name,art,t,src:'more'},x||{}));
  const L=(run.ckts||[]).map(id=>CK.find(c=>c.id===id)).filter(Boolean);
  if(L.length){const ccc=L.reduce((t,c)=>t+(+c.n||0),0);L.forEach(c=>{const a=amp(c,ccc,run.amb);if(!a)return;const oc=+c.amps||0,nm='"'+(c.name||'Circuit')+'" #'+(c.size||'12');
    if(!oc){add('info','310.16','Type the breaker amps for '+nm+' to check ampacity.');return}
    let st='ok',t=nm+': '+a.lim+'A allowed ('+(A90[c.size]||'')+'A at 90°C × '+adjF(ccc)+' for '+ccc+' current-carrying'+(ambF(run.amb)!==1?' × '+ambF(run.amb)+' for '+run.amb+'°F':'')+', limited to '+a.term+'A at the terminals), on a '+oc+'A breaker.';
    if(a.small&&oc>a.small){st='bad';t=nm+' is limited to a '+a.small+'A breaker (240.4(D)); it is on '+oc+'A.'}
    else if(oc>a.lim){const nx=STD.find(s=>s>=a.lim);if(oc<=800&&nx===oc&&!a.small){st='chk';t+=' Next size up is allowed only if the load is not more than '+a.lim+'A (240.4(B)).'}else{st='bad';t+=' Wire too small for the breaker.'}}
    add(st,'310.16, 310.15(C)(1), 110.14(C)',t,{meas:a.lim+'A',req:oc+'A'});
    if(c.g){const need=egcFor(oc);add(wi(c.g)>=wi(need)?'ok':'bad','250.122',nm+' ground #'+c.g+(wi(c.g)>=wi(need)?' is at least':' is smaller than')+' the #'+need+' needed for '+oc+'A.',{meas:'#'+c.g,req:'#'+need})}
    else add('chk','250.118, 250.122',nm+' has no wire ground. OK only if the raceway is the ground ('+(run.t==='PVC'||(ps.CT[run.t]||{}).flex?'not for '+(run.t||'')+' runs':'EMT, RMC or IMC')+').')})}
  else if((run.wires||[]).length)add('info','310.16','Tick the circuits in this run (Circuits) to check wire ampacity and ground size.');
  if((run.t||'EMT')==='PVC'){const x=pvcExp(run,g);if(!x)add('info','352.44','Type the temperature change for this PVC run (Run panel, "Expansion") to check for expansion fittings.');
   else add(x.need?'chk':'ok','352.44',x.need?'Expansion '+x.dl+'" over '+R2(x.L)+' ft for '+run.dT+'°F change: needs '+x.n+' expansion fitting'+(x.n===1?'':'s')+' ('+x.st+'" travel). Counted in material.':'Expansion '+x.dl+'" is under 1/4": no expansion fitting needed.',{meas:x.dl+'"',req:'under 1/4"'})}
  const exs=(run.fit||[]).filter(f=>f.k).length;if(exs){const fl=(window.psSecDeg?psSecDeg(run,g,0):[]).length;add('info',(ps.CT[run.t||'EMT']||{}).art||'—',exs+' conduit bod'+(exs===1?'y':'ies')+' at bends: '+fl+' pull sections, each checked for 360°.')}});
 r.objs.filter(o=>o.type==='keepout').forEach(k=>{const B=ps.bb(k);r.runs.forEach((run,i)=>{const g=ps.route(run,r);if(!g)return;if(g.pts.some((p,j)=>j&&segBox(g.pts[j-1],p,B)))out.push({st:'bad',id:run.id,name:'Run '+(i+1),art:'—',t:'Run '+(i+1)+' goes through keep-out zone "'+(k.name||'Keep-out')+'".',src:'more'})})});
 return out}
function segBox(a,b,B){const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/2));for(let k=0;k<=n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;if(x>B.x0&&x<B.x1&&y>B.y0&&y<B.y1&&z>B.z0&&z<B.z1)return true}return false}
P().check=function(r){const out=ck0.apply(this,arguments);try{return more(r,out)}catch(x){console.warn(x);return out}};
/* ---------- units (display; type any unit) ---------- */
window.psU=localStorage.getItem('ps3d:units')||'';
/* ---------- run panel cards ---------- */
const sel=(k,v,o)=>'<select data-cmf="'+k+'">'+o.map(([a,b])=>'<option value="'+e(a)+'"'+(String(v)===String(a)?' selected':'')+'>'+e(b)+'</option>').join('')+'</select>',
 inp=(k,v,ph)=>'<input data-cmf="'+k+'" value="'+e(v==null?'':v)+'"'+(ph?' placeholder="'+e(ph)+'"':'')+'>',fld=(l,h)=>'<label class="sub r3f">'+l+h+'</label>',btn=(a,l,x)=>'<button data-cma="'+a+'"'+(x||'')+'>'+l+'</button>';
const FS=[['','Not started'],['rough','Roughed in'],['inst','Installed'],['insp','Inspected'],['hold','On hold']],FC={rough:'#e0a800',inst:'#2b8a3e',insp:'#1d6fd6',hold:'#c1121f'};
function runCard(run,r){const ps=P(),g=ps.route(run,r);if(!g)return '';let h='';
 if(g.degs.length){h+='<h3>Fittings at bends</h3><p class="sub">Put a conduit body at a bend instead of an elbow. A conduit body is a pull point, so the 360° count starts again after it.</p>'+g.degs.map((d,i)=>'<div class="r3row">'+fld('Bend '+(i+1)+' ('+d+'°)',sel('fit.'+i,(psFitAt(run,i)||{}).k||'',FITS))+'</div>').join('')}
 if((run.t||'EMT')==='PVC'){const x=pvcExp(run,g);h+='<h3>Expansion</h3><div class="r3row">'+fld('Temperature change (°F)',inp('dT',run.dT||'','e.g. 100'))+fld('Fitting travel (in)',sel('exs',String(run.exs||6),[['2','2"'],['4','4"'],['6','6"'],['8','8"']]))+'</div>'+(x?'<p class="sub">'+x.dl+'" of movement over '+R2(x.L)+' ft: '+(x.n?x.n+' expansion fitting'+(x.n===1?'':'s'):'no fitting needed')+'.</p>':'')}
 h+='<h3>Ampacity</h3><div class="r3row">'+fld('Hottest air the run passes (°F)',inp('amb',run.amb||'','86 if blank'))+'</div>';
 const f=run.fs||{};h+='<h3>Field status</h3><div class="r3row">'+fld('Status',sel('fs.st',f.st||'',FS))+fld('Installed length',inp('fs.il',f.il!=null?ps.ftin(f.il):'',ps.ftin(g.len)))+'</div><div class="r3row">'+fld('Inspected by',inp('fs.by',f.by||''))+fld('Date',inp('fs.dt',f.dt||'','2026-12-19'))+'</div>'+fld('Field notes (as-built changes)',inp('fs.n',f.n||''));
 if(!run.bk&&run.b&&g.degs.length)h+='<h3>Split or join</h3><p class="sub">Put a pull box at a bend: the run becomes two runs that meet at the box.</p><div class="r3row">'+fld('At bend',sel('splitAt',String(SPL),g.degs.map((d,i)=>[String(i),'Bend '+(i+1)+' ('+d+'°)'])))+btn('split','Add a pull box here')+'</div>';
 if(!run.bk&&run.b){const j=joinable(run,r);if(j)h+='<div class="r3row">'+btn('join','Join with run '+(r.runs.indexOf(j)+1)+' (removes the box between)')+'</div>'}
 const O=window.psRoute&&psRoute.OPTS;if(O&&O.run===run.id&&O.list.length)h+='<h3>Compare the routes</h3>'+cmpTbl(O.list,run);
 return h}
function cmpTbl(L,run){const el=P().bendMode(run)==='elbow';return '<table class="sub" style="width:100%;border-collapse:collapse"><tr><th align="left">Route</th><th>Conduit</th><th>Couplings</th><th>'+(el?'Elbows':'Field bends')+'</th><th>Clashes</th></tr>'+L.map(o=>{const ft=o.len/12;return '<tr><td style="color:'+o.col+';font-weight:700">'+e(o.n)+'</td><td align="center">'+Math.ceil(ft-1e-9)+' ft</td><td align="center">'+Math.max(0,Math.ceil(ft/10-1e-9)-1)+'</td><td align="center">'+o.bends+'</td><td align="center">'+(o.hard||0)+'</td></tr>'}).join('')+'</table>'}
let SPL=0;
function joinable(run,r){const B=P().obj(run.b);if(!B||B.type!=='jbox')return null;const o=r.runs.filter(x=>x!==run&&!x.bk&&(x.a===B.id||x.b===B.id));return o.length===1&&r.runs.filter(x=>x.a===B.id||x.b===B.id).length===2?o[0]:null}
function split(run,r,i){const ps=P(),R=ps.routePts(run,r);if(!R)return 'No route.';const c=corners(run,r)[i];if(!c)return 'No bend there.';ps.snap();
 const box={id:ps.uid(),type:'jbox',name:'PB-'+(r.objs.filter(o=>o.type==='jbox').length+1),w:12,d:6,h:12,x:R2(c[0]),z:R2(c[2]),y:R2(Math.max(0,c[1]-6)),rot:0};r.objs.push(box);
 const p=R.p,k=p.findIndex(q=>q===c),mid1=p.slice(1,k).map(q=>q.slice()),mid2=p.slice(k+1,p.length-1).map(q=>q.slice());
 const r2={...JSON.parse(JSON.stringify(run)),id:ps.uid(),a:box.id,af:'top',b:run.b,pts:mid2,rt:'direct',fit:[],sup:[]};run.b=box.id;run.bf='top';run.pts=mid1;run.rt='direct';run.fit=[];delete run.ops;
 r.runs.splice(r.runs.indexOf(run)+1,0,r2);[run,r2].forEach(x=>{if(x.supt)ps.autoSupRun(x,x.supt);else x.sup=[]});return ''}
function join(run,r){const ps=P(),o=joinable(run,r);if(!o)return 'Nothing to join.';const B=ps.obj(run.b);ps.snap();const ctr=[B.x,B.y+B.h/2,B.z],other=o.a===B.id?o.b:o.a,R1=ps.routePts(run,r),R2_=ps.routePts(o,r);
 let m2=R2_?R2_.p.slice(1,-1):[];if(o.b===B.id)m2=m2.reverse();run.pts=(R1?R1.p.slice(1,-1):[]).concat([ctr],m2).map(q=>q.slice());run.rt='direct';run.b=other;run.bf=o.a===B.id?o.bf:o.af;run.fit=[];
 r.runs=r.runs.filter(x=>x!==o);r.objs=r.objs.filter(x=>x!==B);if(run.supt)ps.autoSupRun(run,run.supt);return ''}
/* ---------- object cards: sleeve, keep-out, rack mounting ---------- */
function objCard(o){if(o.type==='sleeve')return '<h3>Sleeve</h3><div class="r3row">'+fld('For conduit size',sel('o.sz',o.sz||'3/4"',P().SIZES.map(s=>[s,s])))+fld('Material',sel('o.sm',o.sm||'steel',[['steel','Steel pipe'],['pvc','PVC'],['core','Core drill only']]))+'</div><p class="sub">Place it where a run goes through a wall or floor. Sleeves are counted and never flagged as clashes. Fire-stop each one to its listed system.</p>';
 if(o.type==='keepout')return '<h3>Keep-out zone</h3><p class="sub">Space that conduit must stay out of (a future duct, an access path, a door swing above the floor). The route finder goes around it and the code check flags any run through it.</p>';
 if((P().TYPES[o.type]||{}).rack)return '<div class="r3row">'+fld('Mounted',sel('o.mt',o.mt||'ceil',[['ceil','Hung from the ceiling (rods)'],['wall','On the wall (brackets)'],['floor','On the floor (strut posts)']]))+'</div>';return ''}
/* ---------- Tools page cards ---------- */
const VW=[['bottom','Bottom'],['rear','Back'],['left','Left'],['right','Right']];
function setView(k){const ps=P(),V=ps.V,r=ps.room();if(!V)return;ps.view('front');V.vk=k;if(k==='bottom'){V.yaw=0;V.pit=-1.5699;V.tgt.set(r.w/2,r.h/2,r.l/2);if(window.psCAD)psCAD.S.lay.floor=0;ps.scene()}else if(k==='rear'){V.yaw=Math.PI;V.pit=.08}else if(k==='left'){V.yaw=-Math.PI/2;V.pit=.08}else if(k==='right'){V.yaw=Math.PI/2;V.pit=.08}ps.draw3()}
function toolsCard(r){const ps=P(),CK=(window.psRoute&&psRoute.cks)?psRoute.cks():[];let h='<div class="r3card" style="cursor:default"><b>Views and units</b><div class="r3row">'+VW.map(([k,n])=>btn('view:'+k,n)).join('')+'</div><div class="r3row">'+fld('Show sizes in',sel('units',window.psU||'',[['','Feet and inches'],['in','Inches'],['mm','Millimeters'],['m','Meters']]))+'</div><p class="sub">You can type any unit: 12\'-6", 150", 3810 mm or 3.81 m.</p></div>';
 h+='<div class="r3card" style="cursor:default"><b>Show one circuit</b><p class="sub">Shows only the runs that carry it, and its panel and boxes.</p><div class="r3row">'+fld('Circuit',sel('ckshow',HL||'',[['','Pick a circuit']].concat(CK.map(c=>[c.id,c.name||'Circuit']))))+btn('ckshow','Show')+'</div></div>';
 h+=clashCard(r)+fieldCard(r)+revCard(r)+browserCard(r)+wsCard()+c90Card()+schedCard(r);return h}
let HL='';
/* clash review */
function clashKind(c,r){const ps=P(),b=ps.obj(c.b),Ty=b?ps.TYPES[b.type]||{}:{};if(b&&Ty.keep)return 'Warning';if(c.kind==='hard')return 'Clash';return 'Clearance'}
function clashList(r){const ps=P(),L=(window.psRoute?psRoute.clashes(r):[]).map(c=>Object.assign({},c,{k:clashKind(c,r)}));
 r.runs.forEach((run,i)=>{const g=ps.route(run,r);if(!g)return;r.objs.filter(o=>(ps.TYPES[o.type]||{}).live).forEach(o=>{let W;try{W=ps.wsBox(o,36)}catch(x){return}if(!W)return;const B={x0:W.x0,x1:W.x1,z0:W.z0,z1:W.z1,y0:0,y1:Math.min(W.H,78)};if(g.pts.some((p,j)=>j&&segBox(g.pts[j-1],p,B)))L.push({kind:'access',k:'Access',a:run.id,b:o.id,t:'Run '+(i+1)+' crosses the working space in front of '+(o.name||ps.TYPES[o.type].n)+' below 6\'-6".'})})});
 L.forEach(c=>c.key=[c.a,c.b,c.k].join('|'));return L}
function clashCard(r){const L=clashList(r),S=r.clashSt||{};const open=L.filter(c=>!(S[c.key]||{}).res).length;let h='<div class="r3card" style="cursor:default"><b>Clash review</b><p class="sub">Clash (things run into each other), Clearance (too close), Access (in front of equipment), Warning (keep-out zones). Give each one an owner, mark it resolved, add a note. '+open+' open of '+L.length+'.</p>';
 L.forEach((c,i)=>{const s=S[c.key]||{};h+='<div style="border-top:1px solid var(--line);padding-top:6px;margin-top:6px'+(s.res?';opacity:.6':'')+'"><b style="color:'+(c.k==='Clash'?'#c1121f':c.k==='Warning'?'#c1121f':'#b26b00')+'">'+c.k+'</b> '+e(c.t)+'<div class="r3row">'+fld('Owner',inp('cl.'+i+'.own',s.own||'','Electrical, HVAC…'))+fld('Note',inp('cl.'+i+'.note',s.note||''))+'<label class="r3chk"><input type="checkbox" data-cmf="cl.'+i+'.res"'+(s.res?' checked':'')+'> Resolved</label>'+btn('clgo:'+i,'Show')+'</div></div>'});
 return h+(L.length?'<div class="r3row">'+btn('clxl','Download clash report (Excel)')+'</div>':'')+'</div>'}
let CLL=[];
/* field status */
function fieldSum(r){const ps=P();let tot=0,ins=0;const by={};r.runs.forEach(run=>{const g=ps.route(run,r);if(!g)return;const f=run.fs||{},L=g.len;tot+=L;const st=f.st||'';by[st]=(by[st]||0)+1;if(st==='inst'||st==='insp')ins+=(f.il!=null&&f.il!=='')?Math.min(+f.il,L*2):L;else if(st==='rough')ins+=(f.il!=null&&f.il!=='')?+f.il:0});return{tot,ins,pct:tot?Math.round(ins/tot*100):0,by}}
let TINT=false;
function fieldCard(r){const s=fieldSum(r);return '<div class="r3card" style="cursor:default"><b>Field status</b><p class="sub">'+s.pct+'% installed by length ('+P().ftin(s.ins)+' of '+P().ftin(s.tot)+'). '+FS.filter(f=>s.by[f[0]]).map(f=>s.by[f[0]]+' '+f[1].toLowerCase()).join(', ')+'.</p><label class="r3chk"><input type="checkbox" data-cmf="tint"'+(TINT?' checked':'')+'> Color runs by status</label><p class="sub">Yellow roughed in, green installed, blue inspected, red on hold. Set each run\'s status in its panel.</p></div>'}
/* model revisions + as-built */
function revs(r){PM.r3rev=PM.r3rev||{};return PM.r3rev[r.id]=PM.r3rev[r.id]||[]}
function snapOf(r){const c=JSON.parse(JSON.stringify(r));delete c.ifc;return c}
function diff(a,b){const out=[],ps=P(),len=(run,r)=>{const g=ps.route(run,r);return g?g.len:0},nm=(o)=>o.name||(ps.TYPES[o.type]||{}).n||o.type;
 const A=new Map(a.objs.map(o=>[o.id,o])),B=new Map(b.objs.map(o=>[o.id,o]));B.forEach((o,id)=>{const x=A.get(id);if(!x)out.push(['Added',nm(o),'']);else{const mv=Math.hypot(o.x-x.x,o.z-x.z,o.y-x.y);if(mv>.5)out.push(['Moved',nm(o),ps.ftin(mv)]);else if(o.w!==x.w||o.d!==x.d||o.h!==x.h)out.push(['Resized',nm(o),''])}});A.forEach((o,id)=>{if(!B.has(id))out.push(['Removed',nm(o),''])});
 const RA=new Map(a.runs.map(x=>[x.id,x])),RB=new Map(b.runs.map(x=>[x.id,x]));RB.forEach((x,id)=>{const y=RA.get(id),lab='Run '+(b.runs.indexOf(x)+1)+' '+(x.size||'3/4"')+' '+(x.t||'EMT');if(!y)out.push(['Added',lab,ps.ftin(len(x,b))]);else{const ch=[];if((x.size||'3/4"')!==(y.size||'3/4"'))ch.push('size '+(y.size||'3/4"')+' → '+(x.size||'3/4"'));if((x.t||'EMT')!==(y.t||'EMT'))ch.push('type '+(y.t||'EMT')+' → '+(x.t||'EMT'));const d=len(x,b)-len(y,a);if(Math.abs(d)>.5)ch.push('length '+(d>0?'+':'−')+ps.ftin(Math.abs(d)));if(((x.fs||{}).st||'')!==((y.fs||{}).st||''))ch.push('status '+(((y.fs||{}).st)||'none')+' → '+(((x.fs||{}).st)||'none'));if(ch.length)out.push(['Changed',lab,ch.join(', ')])}});
 RA.forEach((x,id)=>{if(!RB.has(id))out.push(['Removed','Run '+(a.runs.indexOf(x)+1)+' '+(x.size||'3/4"')+' '+(x.t||'EMT'),''])});return out}
let CMP=null;
function revCard(r){const L=revs(r);let h='<div class="r3card" style="cursor:default"><b>Model revisions</b><p class="sub">Save a copy of this room now (for a submittal or before changes), then compare later.</p><div class="r3row">'+fld('Note',inp('revnote',RN,'e.g. Issued for coordination'))+btn('revsave','Save revision')+'</div>';
 L.forEach((v,i)=>{h+='<div class="r3row" style="align-items:center"><span style="flex:1"><b>R'+v.n+'</b> '+e(v.dt)+' '+e(v.note||'')+'</span>'+btn('revcmp:'+i,'Compare with now')+'</div>'});
 if(CMP&&CMP.room===r.id){h+='<p><b>Changes since R'+CMP.n+'</b></p>'+(CMP.d.length?'<table class="sub" style="width:100%">'+CMP.d.map(x=>'<tr><td><b>'+e(x[0])+'</b></td><td>'+e(x[1])+'</td><td>'+e(x[2])+'</td></tr>').join('')+'</table>':'<p class="sub">No changes.</p>')}
 return h+'<div class="r3row">'+btn('asbuilt','Make an as-built copy of this room')+'</div>'+(r.asb?'<p class="sub">This is an as-built copy. '+btn('asbcmp','Compare with the design room')+'</p>':'')+'</div>'}
let RN='';
/* project browser + workspaces */
function browserCard(r){const ps=P(),RS=ps.rooms(),lv=id=>{try{return window.psDraft?psDraft.lvName(id):''}catch(x){return ''}},G={};RS.forEach(x=>{const k=x.lv||'';(G[k]=G[k]||[]).push(x)});
 let h='<div class="r3card" style="cursor:default"><b>Project browser</b><p class="sub">All 3D rooms in this project, by level.</p>';
 Object.keys(G).forEach(k=>{h+='<p style="margin:8px 0 2px"><b>'+e(k?lv(k)||'Level':'No level')+'</b></p>'+G[k].map(x=>'<div class="r3row" style="align-items:center"><span style="flex:1">'+(x.id===r.id?'▶ ':'')+e(x.name)+' <span class="sub">'+x.objs.length+' items, '+x.runs.length+' runs'+(x.asb?' (as-built)':'')+'</span></span>'+(x.id===r.id?'':btn('open:'+x.id,'Open'))+'</div>').join('')});return h+'</div>'}
function wsAll(){try{return JSON.parse(localStorage.getItem('ps3d:ws')||'[]')}catch(x){return[]}}
let WN='';
function wsCard(){const L=wsAll();return '<div class="r3card" style="cursor:default"><b>Workspaces</b><p class="sub">Save how you like the screen (layers, view, Simple or All tools, units) and switch back with one tap. Kept on this device.</p><div class="r3row">'+fld('Name',inp('wsname',WN,'e.g. Coordination'))+btn('wssave','Save this setup')+'</div>'+L.map((w,i)=>'<div class="r3row">'+btn('wsuse:'+i,e(w.n))+btn('wsdel:'+i,'Remove')+'</div>').join('')+'</div>'}
/* back-to-back and concentric 90s */
const C9={r1:'',sp:'',n:'3',L:'',H:''};
function c90Card(){const ps=P(),r1=ps.parseIn(C9.r1,null),sp=ps.parseIn(C9.sp,null),n=Math.max(1,Math.min(12,+C9.n||1)),L=ps.parseIn(C9.L,null),H=ps.parseIn(C9.H,null);let out='';
 if(r1&&sp){out+='<table class="sub" style="width:100%"><tr><th align="left">Pipe</th><th>Radius</th><th>Arc length</th><th>Extra over pipe 1</th></tr>';for(let i=0;i<n;i++){const R=r1+i*sp,arc=Math.PI*R/2;out+='<tr><td>'+(i+1)+'</td><td align="center">'+R2(R)+'"</td><td align="center">'+R2(arc)+'"</td><td align="center">'+R2(arc-Math.PI*r1/2)+'"</td></tr>'}out+='</table><p class="sub">Concentric 90s: each pipe\'s radius is the first radius plus its spacing; start each bend '+R2(sp)+'" later along the run than the pipe inside it.</p>'}
 if(L&&H){const tu=(()=>{try{return(psRules.bender().tu||{})}catch(x){return{}}})();out+='<p class="sub"><b>Back-to-back:</b> overall '+R2(L)+'" back to back. Mark the second 90 at '+R2(L)+'" from the end, measured to the back of the first stub; make the first stub '+R2(H)+'" (mark at '+R2(H)+'" minus take-up'+(Object.keys(tu).length?'; your bender take-ups: '+Object.keys(tu).map(k=>k+' '+tu[k]+'"').join(', '):'')+').</p>'}
 return '<div class="r3card" style="cursor:default"><b>Concentric and back-to-back 90s</b><div class="r3row">'+fld('First (inside) radius',inp('c9.r1',C9.r1,'e.g. 5.75"'))+fld('Center to center',inp('c9.sp',C9.sp,'e.g. 2"'))+fld('Pipes',inp('c9.n',C9.n))+'</div><div class="r3row">'+fld('Back-to-back length',inp('c9.L',C9.L,'e.g. 10\''))+fld('First stub height',inp('c9.H',C9.H,'e.g. 12"'))+'</div>'+out+'</div>'}
/* schedules */
function racewayRows(r){const ps=P(),CK=(window.psRoute&&psRoute.cks)?psRoute.cks():[],on=id=>{const o=ps.obj(id)||r.objs.find(x=>x.id===id);return o?o.name||ps.TYPES[o.type].n:''};
 return r.runs.map((run,i)=>{const g=ps.route(run,r),ck=(run.ckts||[]).map(id=>(CK.find(c=>c.id===id)||{}).name).filter(Boolean).join(' ');return['R'+(i+1),on(run.a),on(run.b),run.size||'3/4"',run.t||'EMT',g?ps.ftin(g.len):'',g?Math.round(g.degs.reduce((a,b)=>a+b,0))+'°':'',(run.wires||[]).map(w=>w.n+'#'+w.s).join(' '),ck,FS.find(f=>f[0]===((run.fs||{}).st||''))[1]]})}
function supRows(r){const ps=P(),K={strap:'Strap',strap2:'Two-hole strap',trap:'Strut trapeze',hang:'Rod hanger',rack:'On rack',wallb:'Wall bracket',floor:'Floor stand'},T={};
 r.runs.forEach((run,i)=>(run.sup||[]).forEach(s=>{const k=(run.size||'3/4"')+'|'+(run.t||'EMT')+'|'+(K[s.t||'strap']||s.t);T[k]=(T[k]||{n:0,runs:new Set()});T[k].n++;T[k].runs.add('R'+(i+1))}));
 const rows=Object.keys(T).map(k=>{const [s,t,kk]=k.split('|');return[kk,s,t,T[k].n,[...T[k].runs].join(' ')]});r.objs.filter(o=>(ps.TYPES[o.type]||{}).rack).forEach(o=>rows.push(['Strut rack ('+({ceil:'ceiling',wall:'wall',floor:'floor'}[o.mt||'ceil'])+')',ps.ftin(o.w),(o.tiers||1)+' tier',1,o.name||'']));return rows}
const RH=['RUN','FROM','TO','SIZE','TYPE','LENGTH','BENDS','WIRES','CIRCUITS','STATUS'],SH=['SUPPORT','SIZE','TYPE','QTY','RUNS'];
function schedCard(r){return '<div class="r3card" style="cursor:default"><b>Schedules and sheet pictures</b><p class="sub">Raceway and support schedules for this room. Put them on a sheet from Drafting > 3D views and schedules.</p><div class="r3row">'+btn('schxl','Download schedules (Excel)')+btn('snap','Save this view for sheets')+'</div></div>'}
function views(){PM.dr=PM.dr||{};PM.dr.views=PM.dr.views||[];return PM.dr.views}
function shot(){const ps=P(),V=ps.V;if(!V)return null;V.ren.render(V.sc,V.cam);const cv=V.ren.domElement,w=Math.min(1400,cv.width),h=Math.round(cv.height*w/cv.width),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(cv,0,0,w,h);return{src:c.toDataURL('image/jpeg',.82),w,h}}
/* ---------- wiring into the 3D tools ---------- */
(window.psCADrun=window.psCADrun||[]).push((run,r)=>runCard(run,r));
(window.psCADobj=window.psCADobj||[]).push((o,r)=>objCard(o));
(window.psCADtools=window.psCADtools||[]).push(r=>toolsCard(r));
const C=window.psCAD;if(C&&C.after){const a0=C.after;C.after=function(g,r){const x=a0.apply(this,arguments);try{after(g,r)}catch(z){console.warn(z)}return x}}
function after(g,r){const ps=P(),V=ps.V,T=V.T;
 r.runs.forEach(run=>{if(!(run.fit||[]).some(f=>f.k))return;const cs=corners(run,r),s=(ps.OD[run.size||'3/4"']||1)+1.2;(run.fit||[]).forEach(f=>{const p=f.k&&cs[f.i];if(!p)return;const m=new T.Mesh(new T.BoxGeometry(s*1.6,s*1.6,s*1.6),new T.MeshStandardMaterial({color:'#6e7780',roughness:.5}));m.position.set(p[0],p[1],p[2]);m.userData={run:run.id,k:'conduit'};g.add(m)})});
 if(TINT)g.children.forEach(m=>{const u=m.userData||{};if(!u.run||u.sup)return;const run=r.runs.find(x=>x.id===u.run),st=run&&(run.fs||{}).st;if(st&&FC[st]&&m.material&&m.material.color){m.material=m.material.clone();m.material.color.set(FC[st])}})}
function rerender(){const ps=P();ps.save();ps.scene();ps.side()}
function msgT(t){const ps=P();ps.tip(t);setTimeout(()=>ps.tip(''),3000)}
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!t.dataset.cmf||!$$('r3v'))return;ev.stopImmediatePropagation();const k=t.dataset.cmf,v=t.type==='checkbox'?t.checked:t.value,ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL),o=ps.SEL&&ps.obj(ps.SEL);
 if(k.startsWith('fit.')&&run){ps.snap();const i=+k.slice(4);run.fit=(run.fit||[]).filter(f=>+f.i!==i);if(v)run.fit.push({i,k:v});return rerender()}
 if((k==='dT'||k==='amb')&&run){ps.snap();run[k]=v===''?'':+v||'';return rerender()}
 if(k==='exs'&&run){ps.snap();run.exs=+v;return rerender()}
 if(k.startsWith('fs.')&&run){ps.snap();const f=run.fs=run.fs||{},kk=k.slice(3);if(kk==='il')f.il=v===''?'':ps.parseIn(ps.ftNum(v),'');else f[kk]=v;if(kk==='st'&&(v==='inst'||v==='insp')&&!f.dt)f.dt=new Date().toISOString().slice(0,10);return rerender()}
 if(k==='splitAt'){SPL=+v;return}
 if(k.startsWith('o.')&&o){ps.snap();o[k.slice(2)]=v;return rerender()}
 if(k==='units'){window.psU=v;localStorage.setItem('ps3d:units',v);ps.scene();ps.side();return}
 if(k==='ckshow'){HL=v;return}
 if(k.startsWith('cl.')){const [,i,f]=k.split('.'),c=CLL[+i];if(!c)return;r.clashSt=r.clashSt||{};const s=r.clashSt[c.key]=r.clashSt[c.key]||{};s[f]=v;s.t=Date.now();ps.save();if(f==='res')ps.side();return}
 if(k==='tint'){TINT=!!v;ps.scene();return}
 if(k==='revnote'){RN=v;return}if(k==='wsname'){WN=v;return}
 if(k.startsWith('c9.')){C9[k.slice(3)]=v;ps.side();return}},true);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-cma]');if(!b||!$$('r3v'))return;ev.preventDefault();const a=b.dataset.cma,ps=P(),r=ps.room(),run=r&&r.runs.find(x=>x.id===ps.SEL);
 if(a.startsWith('view:'))return setView(a.slice(5));
 if(a==='ckshow'){if(!HL)return msgT('Pick a circuit first.');const s=new Set();r.runs.forEach(x=>{if((x.ckts||[]).includes(HL)){s.add(x.id);s.add(x.a);if(x.b)s.add(x.b)}});if(!s.size)return msgT('That circuit is not in any run in this room.');psCAD.S.iso=s;ps.scene();return}
 if(a==='split'&&run){const m=split(run,r,SPL);if(m)return msgT(m);SPL=0;return rerender()}
 if(a==='join'&&run){const m=join(run,r);if(m)return msgT(m);return rerender()}
 if(a.startsWith('clgo:')){const c=CLL[+a.slice(5)];if(!c)return;ps.SEL=c.a;psCAD.S.iso=null;ps.SIDE='sel';ps.scene();ps.side();return}
 if(a==='clxl'){const S=r.clashSt||{};const rows=[['Kind','What','Owner','Resolved','Note','Where (from left, up, from back)']].concat(CLL.map(c=>{const s=S[c.key]||{};return[c.k,c.t,s.own||'',s.res?'Yes':'No',s.note||'',c.p?c.p.map(v=>R2(v/12)+' ft').join(', '):'']}));psDraft.xlsxOut([{name:'Clashes',rows,widths:[12,70,18,10,40,30]}],(r.name||'Room')+' clash report.xlsx');return}
 if(a==='revsave'){const L=revs(r);L.push({n:L.length+1,dt:new Date().toLocaleString(),note:RN,by:(PM.dr&&PM.dr.me)||'',data:snapOf(r)});RN='';ps.save();ps.side();return msgT('Saved revision R'+L.length+'.')}
 if(a.startsWith('revcmp:')){const v=revs(r)[+a.slice(7)];if(!v)return;CMP={room:r.id,n:v.n,d:diff(v.data,r)};ps.side();return}
 if(a==='asbcmp'){const src=ps.rooms().find(x=>x.id===r.asb);if(!src)return msgT('The design room is gone.');CMP={room:r.id,n:'design',d:diff(src,r)};ps.side();return}
 if(a==='asbuilt'){const c=JSON.parse(JSON.stringify(r));c.id=ps.uid();c.name=r.name+' (as-built)';c.asb=r.id;delete c.ifc;delete c.clashSt;ps.rooms().push(c);ps.save();return msgT('Made "'+c.name+'". Open it from the Project browser.')}
 if(a.startsWith('open:')){const id=a.slice(5);ps.close();ps.open(id);return}
 if(a==='wssave'){const L=wsAll(),V=ps.V;L.push({n:WN||'Workspace '+(L.length+1),lay:Object.assign({},psCAD.S.lay),full:window.psEasy3D?psEasy3D.E.full:false,u:window.psU||'',v:V?{vk:V.vk,yaw:V.yaw,pit:V.pit,dist:V.dist,t:[V.tgt.x,V.tgt.y,V.tgt.z]}:null,ortho:!!psCAD.S.ortho});localStorage.setItem('ps3d:ws',JSON.stringify(L));WN='';ps.side();return}
 if(a.startsWith('wsuse:')){const w=wsAll()[+a.slice(6)];if(!w)return;Object.assign(psCAD.S.lay,w.lay||{});if(window.psEasy3D)psEasy3D.E.full=!!w.full;window.psU=w.u||'';localStorage.setItem('ps3d:units',window.psU);if(psCAD.lens&&!!psCAD.S.ortho!==!!w.ortho)psCAD.lens(!!w.ortho);const V=ps.V;if(V&&w.v){V.vk=w.v.vk;V.yaw=w.v.yaw;V.pit=w.v.pit;V.dist=w.v.dist;V.tgt.set(...w.v.t)}ps.scene();ps.side();if(window.psEasy3D)psEasy3D.decorate();return}
 if(a.startsWith('wsdel:')){const L=wsAll();L.splice(+a.slice(6),1);localStorage.setItem('ps3d:ws',JSON.stringify(L));ps.side();return}
 if(a==='schxl'){psDraft.xlsxOut([{name:'Raceway schedule',rows:[RH].concat(racewayRows(r)),widths:[8,22,22,8,8,12,10,24,24,14]},{name:'Support schedule',rows:[SH].concat(supRows(r)),widths:[26,10,10,8,30]}],(r.name||'Room')+' schedules.xlsx');return}
 if(a==='snap'){const s=shot();if(!s)return;views().push({id:ps.uid(),room:r.id,name:r.name+' '+(ps.V.vk||'3D')+' view',src:s.src,w:s.w,h:s.h,dt:new Date().toLocaleDateString()});ps.save();return msgT('View saved. Place it on a sheet from Drafting > 3D views and schedules.')}},true);
/* keep CLL in step with the card that is on screen */
const tc=toolsCard;toolsCard=function(r){CLL=clashList(r);return tc(r)};
/* ---------- Drafting tab: place 3D views and schedules on sheets ---------- */
function pBim(){const D=window.psDraft,b=D.btn,RS=P().rooms(),V=views();let h='<h3>3D views on sheets</h3><p class="sub">Save a view in 3D (Tools > Schedules and sheet pictures > Save this view), then place it here.</p>';
 h+=V.length?V.map((v,i)=>'<div style="display:flex;gap:10px;align-items:center;margin:6px 0"><img src="'+v.src+'" style="width:160px;border:1px solid #ccc"><span style="flex:1">'+e(v.name)+' <span class="sub">'+e(v.dt)+'</span></span>'+b('dx:bim:img:'+i,'Place on sheet')+b('dx:bim:del:'+i,'Remove')+'</div>').join(''):'<p class="sub">No saved views yet.</p>';
 h+='<h3>Schedules from 3D rooms</h3>'+RS.map((r,i)=>'<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0"><b style="flex:1">'+e(r.name)+'</b>'+b('dx:bim:rw:'+i,'Place raceway schedule')+b('dx:bim:sp:'+i,'Place support schedule')+'</div>').join('');return h}
const X=window.psDraftX;if(X){X.tabs.bim=pBim;const a0=X.act;
 X.act=async function(a,b){if(!String(a).startsWith('dx:bim:'))return a0(a,b);const D=window.psDraft,p=a.split(':'),i=+p[3],DS=D.DS,place=(m,f)=>{const c=window.psCad;D.dlg().close();if(!c.C.on)c.on();DS.pendMsg=m;DS.pend=f;c.bar();msg(m)};
  if(p[2]==='del'){views().splice(i,1);pmSave();D.render();return true}
  if(p[2]==='img'){const v=views()[i];if(!v)return true;place('Tap where the top left corner of the 3D view goes.',q=>{const W=(S.base?S.base.w:2000)*.3,H=W*v.h/v.w;D.addMany([{k:'img',a:{x:q.x,y:q.y},b:{x:q.x+W,y:q.y+H},src:v.src}]);msg('Placed.')});return true}
  const r=P().rooms()[i];if(!r)return true;const rw=p[2]==='rw';
  place('Tap where the top left corner of the '+(rw?'raceway':'support')+' schedule goes.',q=>{const h=Math.max(6,Math.min(10,(S.base?S.base.w:2000)/300)),cols=rw?[h*4,h*12,h*12,h*5,h*5,h*7,h*6,h*12,h*12,h*8]:[h*14,h*6,h*6,h*4,h*14],rows=[rw?RH:SH].concat(rw?racewayRows(r):supRows(r));D.addMany(D.table(q,cols,rows,h).map(o=>Object.assign(o,{imp:1})));msg('Placed.')});return true}}
window.psConduitMore={FT,A75,A90,A60,EGC,STD,AMB,adjF,ambF,egcFor,amp,pvcExp,corners,split,join,joinable,clashList,fieldSum,diff,racewayRows,supRows,setView,shot,views,C9,get CLL(){return CLL}};
})();
