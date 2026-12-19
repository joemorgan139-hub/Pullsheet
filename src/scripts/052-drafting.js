/* ===== Drafting (beta): sheets and levels, symbol libraries, circuits, plan <-> 3D, takeoff by sheet, issue and revisions, sheet sets ===== */
/* Independently written for Pullsheet. Builds on the CAD layer (module 020) and the 3D room tools (032-051). */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x)),CD=()=>window.psCad,T2=Math.PI*2,IN=72;
const ISS=[['draft','Draft'],['review','For review'],['permit','For permit'],['bid','For bid'],['constr','For construction'],['asbuilt','As-built']];
const DISC=[['E','Electrical'],['EP','Power'],['EL','Lighting'],['ES','Systems'],['FA','Fire alarm'],['G','General']];
const SIZES=[['36x24','ARCH D 36 × 24 in'],['42x30','ARCH E1 42 × 30 in'],['24x18','ARCH C 24 × 18 in'],['17x11','ANSI B 17 × 11 in']];
const SCL=[['0.125','1/8" = 1\''],['0.1875','3/16" = 1\''],['0.25','1/4" = 1\''],['0.5','1/2" = 1\''],['1','1" = 1\'']];
const ED='NEC 2023';
function lib(){if(!window.PDFLib&&window.psPdfLibLoad)try{psPdfLibLoad()}catch(x){}return !!(window.PDFLib&&PDFLib.PDFDocument)}
const issN=k=>(ISS.find(x=>x[0]===k)||ISS[0])[1];
const pm=()=>{try{pmSave()}catch(x){}};
const R2=x=>Math.round(x*100)/100;
/* ---------- project drafting data (PM.dr, additive) ---------- */
function DR(){if(!PM.dr||typeof PM.dr!=='object')PM.dr={};const d=PM.dr;['bld','lv','lib'].forEach(k=>{if(!Array.isArray(d[k]))d[k]=[]});if(!d.sh||typeof d.sh!=='object')d.sh={};if(!d.bld.length)d.bld.push({id:'b1',name:'Building 1'});return d}
const shId=(k,p)=>(k||S.key)+'|'+(p||S.page);
const shPeek=(k,p)=>DR().sh[shId(k,p)]||null;
function shGet(k,p){const d=DR(),id=shId(k,p);if(!d.sh[id])d.sh[id]={no:'',title:'',lv:'',disc:'E',iss:'draft',revs:[],file:(S.file&&S.file.name)||S.formName||'',pg:p||S.page};const r=d.sh[id];if(!Array.isArray(r.revs))r.revs=[];if((!k||k===S.key)&&(!p||p===S.page)&&S.base){r.bw=S.base.w;r.bh=S.base.h}return r}
const lvName=id=>{const l=DR().lv.find(x=>x.id===id);if(!l)return'';const b=DR().bld.find(x=>x.id===l.bld);return(DR().bld.length>1&&b?b.name+', ':'')+l.name};
const shLabel=(r,k,p)=>r?((r.no||'Sheet')+(r.title?' '+r.title:'')):(String(k||'').split('|')[0].slice(0,24)+' p'+p);
/* ---------- spatial index for picking and snapping on big drawings ---------- */
const IX={sig:'',cell:1,m:new Map(),big:[]};
function bbox(x){const c=CD();if(x.k==='circ')return[x.c.x-x.r,x.c.y-x.r,x.c.x+x.r,x.c.y+x.r];if(x.k==='arc'){const g=c.arcG(x.a,x.b,x.m);if(g)return[g.cx-g.r,g.cy-g.r,g.cx+g.r,g.cy+g.r]}
 const P=c.ptsOf(x);if(x.k==='dim'){const g=c.dimG(x);P.push(g.a2,g.b2)}if(!P.length)return null;let a=1e18,b=1e18,cc=-1e18,dd=-1e18;P.forEach(p=>{a=Math.min(a,p.x);b=Math.min(b,p.y);cc=Math.max(cc,p.x);dd=Math.max(dd,p.y)});
 const pad=x.k==='sym'?20/S.zoom:x.k==='text'?((x.h||(x.sz||16)/S.zoom)*2.6):0;return[a-pad,b-pad,cc+pad,dd+pad]}
function near(q,r){const c=CD(),E=c.ents();if(E.length<300)return E;const sig=[c.C.ver,S.key,S.page,E.length,Math.round(Math.log2(S.zoom)*4)].join('|');
 if(sig!==IX.sig){IX.sig=sig;IX.m=new Map();IX.big=[];IX.cell=Math.max(((S.base&&S.base.w)||2000)/64,1);const C0=IX.cell;
  E.forEach(x=>{const b=bbox(x);if(!b){IX.big.push(x);return}const i0=Math.floor(b[0]/C0),i1=Math.floor(b[2]/C0),j0=Math.floor(b[1]/C0),j1=Math.floor(b[3]/C0);if((i1-i0+1)*(j1-j0+1)>400){IX.big.push(x);return}
   for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=i+','+j;let L=IX.m.get(k);if(!L)IX.m.set(k,L=[]);L.push(x)}})}
 const C0=IX.cell,out=new Set(IX.big);for(let i=Math.floor((q.x-r)/C0);i<=Math.floor((q.x+r)/C0);i++)for(let j=Math.floor((q.y-r)/C0);j<=Math.floor((q.y+r)/C0);j++){const L=IX.m.get(i+','+j);if(L)L.forEach(x=>out.add(x))}return[...out]}
/* ---------- square-to and parallel snaps ---------- */
function segD(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy;let t=L?((p.x-a.x)*dx+(p.y-a.y)*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function snapPP(q,from,E,r,sn){const c=CD();let best=null,bd=r;
 E.forEach(x=>{if(!c.vis(x))return;c.segsOf(x).forEach(([a,b])=>{const dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy;if(L2<1e-9)return;
  if(sn.perp&&segD(q,a,b)<r*4){const t=((from.x-a.x)*dx+(from.y-a.y)*dy)/L2,f={x:a.x+t*dx,y:a.y+t*dy},v=Math.hypot(f.x-q.x,f.y-q.y);if(v<bd&&Math.hypot(f.x-from.x,f.y-from.y)>1e-6){bd=v;best={x:f.x,y:f.y,t:'perp'}}}
  if(sn.par){const L=Math.sqrt(L2),ux=dx/L,uy=dy/L,vx=q.x-from.x,vy=q.y-from.y,d=vx*ux+vy*uy,off=Math.abs(vx*uy-vy*ux),Lq=Math.hypot(vx,vy);
   if(Lq>r*2&&off<Lq*Math.tan(2.5*Math.PI/180)&&off<bd&&!(Math.abs(a.x-from.x)<1e-6&&Math.abs(a.y-from.y)<1e-6)&&!(Math.abs(b.x-from.x)<1e-6&&Math.abs(b.y-from.y)<1e-6)){bd=off;best={x:from.x+ux*d,y:from.y+uy*d,t:'par'}}}})});return best}
/* ---------- symbol definitions: standard set converted + project/company libraries ---------- */
const CLK='takeoff:symlib';
function coLib(){try{const v=JSON.parse(store.get(CLK)||'[]');return Array.isArray(v)?v:[]}catch(x){return[]}}
function coSave(L){store.set(CLK,JSON.stringify(L))}
const GROUPS=()=>(typeof MU_SYMG!=='undefined'?MU_SYMG:[]).map(g=>g[0]);
function stdGrp(k){const g=(typeof MU_SYMG!=='undefined'?MU_SYMG:[]).find(([,L])=>L.some(x=>x[0]===k));return g?g[0]:''}
const VA0={duplex:180,single:180,gfci:180,wp:180,usb:180,half:180,emdup:180,quad:360,floor:180};
let STD=null;
function stdDefs(){if(STD)return STD;STD=[];const c=CD();(typeof MU_SYMG!=='undefined'?MU_SYMG:[]).forEach(([g,L])=>L.forEach(([k,n])=>{let prims=[];try{const R=c.Rec(),f0=R.fill;R.fill=function(){const m=R.out.length;f0();for(let i=m;i<R.out.length;i++)R.out[i].f=1};muSym0(R,k,1);prims=R.out.map(o=>{const y=Object.assign({},o);delete y.ly;delete y.done;return y})}catch(x){}
 STD.push({id:'std:'+k,key:k,name:n,cat:g,ver:1,lib:'std',ins:{x:0,y:0},cps:[{x:0,y:0,n:'Center'}],at:VA0[k]?{va:VA0[k]}:{},g:prims})}));return STD}
function allDefs(){return(DR().lib||[]).map(d=>Object.assign({lib:'proj'},d)).concat(coLib().map(d=>Object.assign({lib:'co'},d)),window.psSymExt||[])}
function getDef(k){k=String(k||'');if(k.startsWith('u:')){const [id,pv]=k.slice(2).split('@'),d=allDefs().find(d=>d.id===id)||null;if(d&&pv&&+pv!==(+d.ver||1)){const h=(d.hist||[]).find(v=>+v.ver===+pv);if(h)return Object.assign({},h,{lib:d.lib,pinned:+pv,cur:+d.ver||1})}return d}return stdDefs().find(d=>d.key===k)||null}
const symNm=k=>{const d=getDef(k);return d?d.name:String(k)};
const symCat=k=>String(k||'').startsWith('u:')?((getDef(k)||{}).cat||''):stdGrp(k);
function drawDef(c,d,r){if(!d){c.beginPath();c.arc(0,0,r,0,T2);c.stroke();return}r*=(+d.sc>0?+d.sc:1);c.save();c.translate(-(d.ins?d.ins.x:0)*r,-(d.ins?d.ins.y:0)*r);
 (d.g||[]).forEach(o=>{if(o.k==='pl'&&o.pts&&o.pts.length){c.beginPath();o.pts.forEach((p,i)=>i?c.lineTo(p.x*r,p.y*r):c.moveTo(p.x*r,p.y*r));if(o.closed)c.closePath();o.f?c.fill():c.stroke()}
  else if(o.k==='a0'){c.beginPath();c.arc(o.c.x*r,o.c.y*r,o.r*r,o.a0,o.a1,!!o.acw);o.f?c.fill():c.stroke()}
  else if(o.k==='text'){c.save();c.font='800 '+(o.h*r)+'px system-ui';c.textAlign=o.al||'center';c.textBaseline=o.bl||'middle';if(d.rotb==='upright'&&c.getTransform){const m=c.getTransform(),an=Math.atan2(m.b,m.a);c.translate(o.p.x*r,o.p.y*r);c.rotate(-an);c.fillText(o.s,0,0)}else c.fillText(o.s,o.p.x*r,o.p.y*r);c.restore()}});c.restore()}
const muSym0=window.muSym;
window.muSym=function(c,k,r){if(String(k).startsWith('u:')){drawDef(c,getDef(k),r);return}return muSym0.apply(this,arguments)};
/* ---------- state ---------- */
const DS={tab:'sheet',pend:null,pendMsg:'',sl:'a',vpPg:1,vpS:0.5,cmp:null,pins:false,an:null,ed:null,conf:null,ol:false};
function setT(t){const c=CD();c.C.t=t;c.C.p=[];c.C.op=null;if(t!=='select')c.C.sel.clear();c.bar();c.info();draw()}
function notesLy(){const d=CD().D();return(d.ly.find(l=>l.id==='notes')||d.ly.find(l=>l.id===d.cur)||d.ly[0]).id}
function addMany(E,ly){const c=CD();c.snapshot();const L=ly||notesLy();E.forEach(x=>{x.id=x.id||uid();x.pg=S.page;x.ly=x.ly||L;x.cr=revNo();c.D().ents.push(x)});save();c.syncSyms();draw();c.bar();return E}
const revNo=()=>{const r=shPeek();return r?r.revs.length:0};
/* ---------- table, title block, cloud ---------- */
function table(q,cols,rows,h){const rh=h*2,W=cols.reduce((a,b)=>a+b,0),g='g'+uid(),E=[];
 for(let i=0;i<=rows.length;i++)E.push({k:'line',a:{x:q.x,y:q.y+i*rh},b:{x:q.x+W,y:q.y+i*rh},imp:1});
 let x=q.x;for(let j=0;j<=cols.length;j++){E.push({k:'line',a:{x,y:q.y},b:{x,y:q.y+rows.length*rh},imp:1});x+=cols[j]||0}
 rows.forEach((r,i)=>{let x=q.x;r.forEach((s,j)=>{E.push({k:'text',p:{x:x+h*.5,y:q.y+i*rh+rh*.68},s:String(s==null?'':s),h:i?h:h*1.05});x+=cols[j]})});return E.map(o=>Object.assign(o,{grp:g}))}
function tbVals(){const r=shGet(),pr=(PM.proj||{});const sc=S.scales&&S.scales[S.page];const k=sc?sc/IN:0;const scl=k?(SCL.find(s=>Math.abs(+s[0]-k)<1e-4)||[0,k.toFixed(3)+'" = 1\''])[1]:'Not set';
 const rv=r.revs[r.revs.length-1];return{proj:pr.name||'',addr:pr.addr||'',title:r.title||'',no:r.no||'',scale:'SCALE: '+scl,date:'DATE: '+new Date().toLocaleDateString(),iss:issN(r.iss).toUpperCase(),prep:'DRAWN: '+(r.prep||''),chk:'CHECKED: '+(r.chk||''),rev:'REV '+(rv?rv.n:0)+(rv&&rv.d?': '+rv.d:''),lv:lvName(r.lv)}}
function titleBlock(){if(!S.base){msg('Open a drawing first.',true);return}const W=S.base.w,H=S.base.h,m=Math.min(.5*IN,W*.02),tw=Math.min(3.5*IN,W*.2),x0=W-m-tw,V=tbVals(),g='g'+uid(),h=Math.max(7,Math.min(10,tw/26));
 const E=[{k:'rect',a:{x:m,y:m},b:{x:W-m,y:H-m}},{k:'line',a:{x:x0,y:m},b:{x:x0,y:H-m}}],y=[H-m-tw*.55,H-m-tw*.85,H-m-tw*1.05,H-m-tw*1.25,H-m-tw*1.45,H-m-tw*1.75];
 y.forEach(v=>E.push({k:'line',a:{x:x0,y:v},b:{x:W-m,y:v}}));
 const T=(tb,s,yy,hh,al)=>E.push({k:'text',p:{x:al==='center'?x0+tw/2:x0+h,y:yy},s,h:hh||h,al:al||'left',tb});
 T('proj',V.proj||'PROJECT NAME',y[5]-tw*.2,h*1.3);T('addr',V.addr,y[5]-tw*.1,h);T('lv',V.lv,y[5]-tw*.03,h);
 T('title',V.title||'SHEET TITLE',y[4]-tw*.12,h*1.2);T('scale',V.scale,y[3]-tw*.07,h);T('date',V.date,y[2]-tw*.07,h);T('iss',V.iss,y[1]-tw*.07,h);T('rev',V.rev,y[0]-tw*.15,h);
 T('no',V.no||'E-?',H-m-tw*.18,h*5,'center');E.push({k:'text',p:{x:x0+tw/2,y:y[2]-tw*.07},s:V.prep,h,al:'left',tb:'prep'},{k:'text',p:{x:x0+tw/2,y:y[1]-tw*.07},s:V.chk,h,al:'left',tb:'chk'});if(window.psDraftX&&psDraftX.logoEnt){const L=psDraftX.logoEnt(x0,y[5],tw);if(L)E.push(L)}
 addMany(E.map(o=>Object.assign(o,{grp:g,imp:1,tbk:1})));msg('Title block added on the Notes layer. It updates when you change the sheet details.')}
function tbRefresh(){const c=CD();if(!c)return;const V=tbVals();let n=0;c.D().ents.forEach(x=>{if(x.pg===S.page&&x.tb&&V[x.tb]!==undefined){const v=V[x.tb]||(x.tb==='no'?'E-?':x.tb==='title'?'SHEET TITLE':x.tb==='proj'?'PROJECT NAME':'');if(x.s!==v){x.s=v;n++}}});if(n){save();draw()}}
function cloudPts(a,b){const x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y),W=x1-x0,H=y1-y0,ch=Math.max(6,Math.min(W,H)/5,Math.min(36,Math.max(W,H)/12)),P=[];
 const side=(p,q,nx,ny)=>{const L=Math.hypot(q.x-p.x,q.y-p.y),n=Math.max(1,Math.round(L/ch));for(let i=0;i<n;i++){const s={x:p.x+(q.x-p.x)*i/n,y:p.y+(q.y-p.y)*i/n},t={x:p.x+(q.x-p.x)*(i+1)/n,y:p.y+(q.y-p.y)*(i+1)/n},c={x:(s.x+t.x)/2,y:(s.y+t.y)/2},rr=L/n/2;
  for(let k=0;k<6;k++){const an=Math.PI*k/6,ux=(s.x-c.x)/rr,uy=(s.y-c.y)/rr;P.push({x:c.x+rr*(ux*Math.cos(an)+nx*Math.sin(an)),y:c.y+rr*(uy*Math.cos(an)+ny*Math.sin(an))})}}};
 side({x:x0,y:y0},{x:x1,y:y0},0,-1);side({x:x1,y:y0},{x:x1,y:y1},1,0);side({x:x1,y:y1},{x:x0,y:y1},0,1);side({x:x0,y:y1},{x:x0,y:y0},-1,0);return P}
function cloud(a,b){const r=shGet(),n=r.revs.length+1,P=cloudPts(a,b),g='g'+uid(),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),s=Math.max(10,Math.min(26,Math.abs(b.x-a.x)/8));
 addMany([{k:'pl',pts:P,closed:true,cloud:n,grp:g},{k:'pl',pts:[{x:x1,y:y0-s*1.2},{x:x1+s*.6,y:y0-s*.2},{x:x1-s*.6,y:y0-s*.2}],closed:true,grp:g,imp:1},{k:'text',p:{x:x1,y:y0-s*.45},s:String(n),h:s*.55,al:'center',grp:g}]);msg('Revision cloud for revision '+n+' (the next one you issue).')}
/* ---------- viewports (a scaled view of another page's drawing) ---------- */
function vpSrc(x){return CD().D().ents.filter(y=>y.pg===x.vp.pg&&!y.vp&&CD().vis(y))}
function drawVp(c,x,z,rec){const C=CD(),a=x.a,b=x.b,x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y),w=Math.abs(b.x-a.x),h=Math.abs(b.y-a.y),s=+x.vp.s||.5;c.save();
 if(!rec&&c.clip){c.beginPath();c.rect(x0,y0,w,h);c.clip()}c.translate(x0+w/2,y0+h/2);c.scale(s,s);c.translate(-x.vp.c.x,-x.vp.c.y);
 vpSrc(x).forEach(y=>{if(rec)rec(y);C.drawEnt(c,y,C.lyr(y.ly).c,z*s,false)});c.restore()}
/* ---------- plan <-> 3D ---------- */
const GRP3={'Receptacles':'recep','Switches and controls':'sw','Lighting':'light'},SYM3={recep:'duplex',sw:'switch',light:'light'};
function inPoly(p,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)o=!o}return o}
function roomsHere(){return(Array.isArray(PM.r3)?PM.r3:[]).filter(r=>r.src&&r.src.k===S.key&&r.src.page===S.page&&Array.isArray(r.src.uv)&&+r.src.scale>0)}
const uvPts=r=>r.src.uv.map(u=>({x:u[0]*S.base.w,y:u[1]*S.base.h}));
function toRoom(r,q){const s=r.src,K=+s.scale,poly=ps3D.poly(r),U=uvPts(r);return{x:(q.x-Math.min(...U.map(p=>p.x)))*12/K+Math.min(...poly.map(p=>p[0])),z:(q.y-Math.min(...U.map(p=>p.y)))*12/K+Math.min(...poly.map(p=>p[1]))}}
function toPlan(r,o){const q=window.psRules&&psRules.planPt(r,[o.x,0,o.z]);return q?{x:q[0],y:q[1]}:null}
function roomOfPt(p){return roomsHere().find(r=>inPoly(p,uvPts(r)))||null}
function syncScan(){const out={add:[],move:[],back:[],conf:[],gone:[],to2d:[]};if(!window.ps3D||!S.base)return out;const E=CD().ents().filter(x=>x.k==='sym');
 roomsHere().forEach(r=>{const U=uvPts(r);E.forEach(x=>{const t=window.psT3?psT3(x):GRP3[symCat(x.s)];if(!t||!inPoly(x.p,U))return;const o=r.objs.find(o=>o.pl===x.id),q=toRoom(r,x.p);if(!o){out.add.push({r,x,t,q});return}
  const sy=o.syn||{},pm2=sy.px==null||Math.hypot(x.p.x-sy.px,x.p.y-sy.py)>.5,m3=sy.x!=null&&Math.hypot(o.x-sy.x,o.z-sy.z)>.25;if(pm2&&m3)out.conf.push({r,x,o,q});else if(pm2)out.move.push({r,x,o,q});else if(m3)out.back.push({r,x,o})});
  r.objs.filter(o=>o.pl&&!E.some(x=>x.id===o.pl)).forEach(o=>out.gone.push({r,o}));r.objs.filter(o=>!o.pl&&(window.psT3list||['recep','sw','light']).includes(o.type)).forEach(o=>out.to2d.push({r,o}))});return out}
function syn(o,x){o.syn={x:o.x,z:o.z,px:x.p.x,py:x.p.y}}
function put3(r,o,q){o.x=q.x;o.z=q.z;if(o.type!=='light'&&ps3D.wallSnap)try{ps3D.wallSnap(o,r)}catch(x){}}
function syncApply(kind,i,how){const s=syncScan(),c=CD();let n=0;const L=i==null?s[kind]:[s[kind][i]].filter(Boolean);
 if(kind==='back'||kind==='to2d'||(kind==='conf'&&how==='3d'))c.snapshot();
 L.forEach(it=>{const r=it.r;
  if(kind==='add'){const T=ps3D.TYPES[it.t],o={id:uid(),type:it.t,name:symNm(it.x.s)+' '+(r.objs.filter(o=>o.type===it.t).length+1),w:T.w,d:T.d,h:T.h,y:T.ceil?Math.max(0,(+r.h||120)-T.h):T.y,x:0,z:0,rot:0,v:T.v,a:T.a||'',cond:'auto',pl:it.x.id};put3(r,o,it.q);r.objs.push(o);syn(o,it.x);n++}
  else if(kind==='move'||(kind==='conf'&&how==='plan')){put3(r,it.o,it.q);syn(it.o,it.x);n++}
  else if(kind==='back'||(kind==='conf'&&how==='3d')){const p=toPlan(r,it.o);if(p){it.x.p={x:p.x,y:p.y};syn(it.o,it.x);n++}}
  else if(kind==='gone'){if(how==='del')r.objs=r.objs.filter(o=>o!==it.o);else delete it.o.pl;n++}
  else if(kind==='to2d'){const p=toPlan(r,it.o);if(!p)return;const x={k:'sym',p,s:(window.psSYM3||SYM3)[it.o.type]||SYM3[it.o.type],rot:0,id:uid(),pg:S.page,ly:c.D().cur,cr:revNo()};c.D().ents.push(x);it.o.pl=x.id;syn(it.o,x);n++}});
 pm();save();if(kind==='to2d')c.syncSyms();draw();return n}
/* ---------- circuits (shared with the 3D circuits list, PM.circuits) ---------- */
function cks(){if(!Array.isArray(PM.circuits))PM.circuits=[];return PM.circuits}
const panels=()=>Array.isArray(PM.panels)?PM.panels:[];
const pnBy=n=>panels().find(p=>String(p.name||'').trim().toLowerCase()===String(n||'').trim().toLowerCase())||null;
const ckLbl=c=>c?((c.pn||'?')+'-'+(c.no||'?')+(c.name?' '+c.name:'')):'';
function devAll(){return allSheets().flatMap(s=>s.ents.filter(x=>x.k==='sym'&&!x.lgd).map(x=>({s,x})))}
const isPowerDev=x=>!x.lgd&&['Receptacles','Lighting','Power and equipment','Switches and controls','Distribution equipment','Mechanical connections'].includes(symCat(x.s));
const vaOf=x=>{const a=x.at||{};if(+a.va>0)return +a.va;const d=getDef(x.s);return d&&d.at&&+d.at.va>0?+d.at.va:0};
function ckVolt(c){const p=pnBy(c.pn);if(!p)return 120;const v=String(p.v||'208');return v==='480'?277:120}
function ckCheck(){const out=[],D=devAll(),C=cks(),by={};
 C.forEach(c=>{const ds=D.filter(d=>d.x.cid===c.id),va=ds.reduce((a,d)=>a+vaOf(d.x),0),cap=(+c.amps||20)*ckVolt(c),lit=ds.some(d=>symCat(d.x.s)==='Lighting');
  if(!c.pn||!c.no)out.push({st:'bad',c,t:'Incomplete circuit: needs a panel and a circuit number.',art:''});
  else{const k=c.pn.toLowerCase()+'|'+c.no;(by[k]=by[k]||[]).push(c);const p=pnBy(c.pn);if(!p)out.push({st:'chk',c,t:'Panel '+c.pn+' is not in Panel schedules yet.',art:''});else if(+c.no>+p.sp)out.push({st:'bad',c,t:'Circuit '+c.no+' is past the '+p.sp+' spaces of '+p.name+'.',art:''})}
  ds.forEach(d=>{if(!vaOf(d.x)&&symCat(d.x.s)==='Lighting')out.push({st:'chk',c,d,t:'Light fixture without a VA value: load not counted.',art:''})});
  const need=lit?va*1.25:va;if(va&&need>cap)out.push({st:'bad',c,t:ckLbl(c)+': '+Math.round(va)+' VA'+(lit?' (lighting counted at 125% as continuous)':'')+' is more than the '+(+c.amps||20)+' A breaker carries ('+cap+' VA).',art:'210.20(A), 220.14(I)',meas:Math.round(need)+' VA',req:'≤ '+cap+' VA'});
  else if(va&&va>cap*.8)out.push({st:'chk',c,t:ckLbl(c)+': '+Math.round(va)+' VA is over 80% of the breaker. If it runs 3 hours or more it counts as continuous.',art:'210.20(A)',meas:Math.round(va)+' VA',req:'≤ '+Math.round(cap*.8)+' VA if continuous'})});
 Object.values(by).forEach(L=>{if(L.length>1)out.push({st:'bad',c:L[0],t:'Circuit '+L[0].pn+'-'+L[0].no+' is used by '+L.length+' circuits.',art:''})});
 const un=D.filter(d=>isPowerDev(d.x)&&!d.x.cid&&symCat(d.x.s)!=='Switches and controls');if(un.length)out.push({st:'chk',un,t:un.length+' device'+(un.length>1?'s are':' is')+' not on a circuit.',art:''});
 const lost=D.filter(d=>d.x.cid&&!C.some(c=>c.id===d.x.cid));if(lost.length)out.push({st:'bad',un:lost,t:lost.length+' device(s) point to a circuit that was deleted.',art:''});
 return out}
function autoPlan(o){const c=CD(),sel=c.selEnts().filter(x=>x.k==='sym'),per=Math.max(1,+o.per||1),step=+o.step===1?1:2,L=[];let no=+o.start||1;
 const srt=sel.slice().sort((a,b)=>a.p.y-b.p.y||a.p.x-b.p.x);for(let i=0;i<srt.length;i+=per){L.push({no,pn:o.pn,devs:srt.slice(i,i+per)});no+=step}return L}
function autoApply(o){const plan=autoPlan(o);if(!plan.length)return 0;if(window.psDraftX)psDraftX.log('Auto numbering','panel '+o.pn,'',plan.map(p=>p.no).join(', '));CD().snapshot();plan.forEach(p=>{let c=cks().find(c=>(c.pn||'').toLowerCase()===String(p.pn).toLowerCase()&&+c.no===p.no);if(!c){c={id:uid(),name:symNm(p.devs[0].s)+'s',n:2,size:'12',g:'12',amps:20,pn:p.pn,no:p.no};cks().push(c)}p.devs.forEach(x=>x.cid=c.id)});pm();save();draw();return plan.length}
function toSchedule(c,force){const p=pnBy(c.pn);if(!p||!c.no)return'skip';if(!p.ck||typeof p.ck!=='object')p.ck={};const D=devAll().filter(d=>d.x.cid===c.id),va=D.reduce((a,d)=>a+vaOf(d.x),0),cur=p.ck[c.no],d=c.name||symNm((D[0]||{x:{}}).x.s)||'';
 if(cur&&(cur.d||+cur.va)&&(cur.d!==d||+cur.va!==va)&&!force)return'conf';if(window.psDraftX)psDraftX.log('Panel schedule '+p.name,'circuit '+c.no,cur?(cur.d||'')+' '+(cur.va||''):'',d+' '+va);p.ck[c.no]=Object.assign({},cur||{},{d,va});return'ok'}
/* ---------- all sheets (this file live, other files from their saved takeoff) ---------- */
function allSheets(){const d=DR(),keys=new Set(Object.keys(d.sh).map(id=>id.slice(0,id.lastIndexOf('|'))));if(S.key)keys.add(S.key);const L=[];
 keys.forEach(k=>{let cad=null,sc={};if(k===S.key){cad=S.cad;sc=S.scales||{}}else{try{const j=JSON.parse(store.get(k)||'null');cad=j&&j.cad;sc=(j&&j.scales)||{}}catch(x){}}
  const ents=cad&&Array.isArray(cad.ents)?cad.ents:[],pages=new Set(ents.map(x=>x.pg));Object.keys(d.sh).forEach(id=>{if(id.slice(0,id.lastIndexOf('|'))===k)pages.add(+id.slice(id.lastIndexOf('|')+1))});
  [...pages].sort((a,b)=>a-b).forEach(p=>L.push({key:k,page:p,rec:d.sh[k+'|'+p]||null,ents:ents.filter(x=>x.pg===p),sc:+sc[p]||0}))});return L}
const hrLen=(x,sc)=>{if(!sc)return 0;let L=0;for(let i=1;i<x.pts.length;i++)L+=Math.hypot(x.pts[i].x-x.pts[i-1].x,x.pts[i].y-x.pts[i-1].y);return L/sc};
function tkRows(by,only){const acc={},C=cks();allSheets().forEach(s=>{if(only&&!(s.key===only.k&&s.page===only.p))return;const sh=shLabel(s.rec,s.key,s.page),lv=s.rec&&s.rec.lv?lvName(s.rec.lv):'No level';
  s.ents.forEach(x=>{if(x.lgd)return;let item,q,u;if(x.k==='sym'){item=symNm(x.s);q=1;u='EA'}else if(x.k==='hr'){item='Homerun '+(x.ws||'12')+' AWG ('+((+x.h||0)+(+x.n||0)+(+x.g||0))+' wires)';q=hrLen(x,s.sc);u='FT'}else if(x.k==='pl'&&x.sl){item='Switch leg';q=hrLen(x,s.sc);u='FT'}else return;
   let g='All';if(by==='sheet')g=sh;else if(by==='level')g=lv;else if(by==='room'){if(s.key===S.key&&s.page===S.page&&x.p){const r=roomOfPt(x.p);g=r?r.name:'Not in a traced room'}else g=x.p?'(open '+sh+' to sort by room)':'Not in a traced room'}
   else if(by==='circuit'){const c=x.cid&&C.find(c=>c.id===x.cid);g=c?ckLbl(c):x.k==='hr'?((x.pn||'?')+'-'+(x.ck||'?')):'No circuit'}
   const k=g+'\u0001'+item+'\u0001'+u;if(!acc[k])acc[k]={g,item,u,q:0};acc[k].q+=q})});
 return Object.values(acc).sort((a,b)=>a.g.localeCompare(b.g)||a.item.localeCompare(b.item)).map(r=>Object.assign(r,{q:R2(r.q)}))}
/* ---------- issue, revisions, compare ---------- */
function issue(desc,st,by){const r=shGet(),c=CD(),n=r.revs.length+1;r.iss=st||r.iss;c.ents().forEach(x=>{if(x.k==='sym'&&/^u:[^@]+$/.test(x.s)){const d=getDef(x.s);if(d&&d.lib!=='ext')x.s=x.s+'@'+(+d.ver||1)}});save();const rv={n,by:by||DR().me||'',d:desc||'',dt:new Date().toISOString().slice(0,10),st:r.iss,ents:'[]',tk:tkRows('all',{k:S.key,p:S.page}).map(x=>[x.item,x.u,x.q])};r.revs.push(rv);tbRefresh();rv.ents=JSON.stringify(c.ents());pm();return rv}
function diffRev(n){const r=shPeek();if(!r)return null;const rv=r.revs.find(v=>v.n===+n);if(!rv)return null;let old=[];try{old=JSON.parse(rv.ents)||[]}catch(x){}const cur=CD().ents(),om=new Map(old.map(x=>[x.id,x])),cm=new Map(cur.map(x=>[x.id,x]));
 const strip=x=>{const y=Object.assign({},x);delete y.cr;return JSON.stringify(y)};return{n:rv.n,add:cur.filter(x=>!om.has(x.id)),del:old.filter(x=>!cm.has(x.id)),chg:cur.filter(x=>om.has(x.id)&&strip(om.get(x.id))!==strip(x))}}
function tkDiff(a,b){const m={};(a||[]).forEach(([i,u,q])=>{m[i+'|'+u]={i,u,a:q,b:0}});(b||[]).forEach(([i,u,q])=>{const k=i+'|'+u;if(!m[k])m[k]={i,u,a:0,b:0};m[k].b=q});return Object.values(m).filter(x=>Math.abs(x.a-x.b)>1e-6)}
function history(id){const r=shPeek();if(!r)return[];const out=[];let prev=null;r.revs.forEach(v=>{let L=[];try{L=JSON.parse(v.ents)}catch(x){}const o=L.find(x=>x.id===id),s=o?JSON.stringify(o):null;out.push({n:v.n,dt:v.dt,st:!o?(prev?'removed':'not there'):!prev?'added':prev!==s?'changed':'same'});prev=s});return out}
/* ---------- one-line / riser ---------- */
function oneLine(riser){const P=panels(),W=180,H=64,gx=40,gy=70,kids={},roots=[];P.forEach(p=>{const f=p.from&&P.find(q=>q.id===p.from);if(f)(kids[f.id]=kids[f.id]||[]).push(p);else roots.push(p)});
 const pos=new Map();let col=0;const place=(p,d)=>{const K=kids[p.id]||[];if(!K.length){pos.set(p.id,{x:col*(W+gx),d});col++}else{K.forEach(k=>place(k,d+1));const xs=K.map(k=>pos.get(k.id).x);pos.set(p.id,{x:(Math.min(...xs)+Math.max(...xs))/2,d})}};roots.forEach(p=>place(p,1));
 const lvs=DR().lv.slice().sort((a,b)=>(+b.elev||0)-(+a.elev||0)),rowOf=p=>riser?Math.max(0,lvs.findIndex(l=>l.id===p.lv))+1:pos.get(p.id).d;
 const maxD=Math.max(1,...P.map(p=>rowOf(p))),Wt=Math.max(1,col)*(W+gx)+40,Ht=(maxD+1)*(H+gy)+40,y=d=>20+d*(H+gy),cx=p=>20+pos.get(p.id).x+W/2;
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="'+Wt+'" height="'+Ht+'" viewBox="0 0 '+Wt+' '+Ht+'" font-family="Helvetica,Arial,sans-serif"><rect width="100%" height="100%" fill="#fff"/>';
 if(riser)lvs.forEach((l,i)=>{s+='<line x1="0" x2="'+Wt+'" y1="'+(y(i+1)+H+gy/2)+'" y2="'+(y(i+1)+H+gy/2)+'" stroke="#999" stroke-dasharray="8 6"/><text x="6" y="'+(y(i+1)-6)+'" font-size="13" fill="#555">'+e(l.name)+(l.elev!==''&&l.elev!=null?' (EL '+e(l.elev)+'\')':'')+'</text>'});
 const sv=P.length?Math.min(...P.map(p=>pos.get(p.id).x)):0;s+='<rect x="'+(20+((Wt-40)/2)-70)+'" y="20" width="140" height="'+H+'" fill="#fff" stroke="#111" stroke-width="2"/><text x="'+(Wt/2)+'" y="'+(20+H/2+5)+'" text-anchor="middle" font-size="15" font-weight="700">UTILITY / SERVICE</text>';
 roots.forEach(p=>{s+='<polyline fill="none" stroke="#111" stroke-width="2" points="'+(Wt/2)+','+(20+H)+' '+(Wt/2)+','+(20+H+gy/2)+' '+cx(p)+','+(20+H+gy/2)+' '+cx(p)+','+y(rowOf(p))+'"/>'});
 P.forEach(p=>{(kids[p.id]||[]).forEach(k=>{const y1=y(rowOf(p))+H,y2=y(rowOf(k)),ym=(y1+y2)/2;s+='<polyline fill="none" stroke="#111" stroke-width="2" points="'+cx(p)+','+y1+' '+cx(p)+','+ym+' '+cx(k)+','+ym+' '+cx(k)+','+y2+'"/>'});
  let ld='';try{const L=pnLoad(p);ld=Math.round(L.amps)+' A load'}catch(x){}const X=20+pos.get(p.id).x,Y=y(rowOf(p));
  s+='<rect x="'+X+'" y="'+Y+'" width="'+W+'" height="'+H+'" fill="#fff" stroke="#111" stroke-width="2"/><text x="'+(X+W/2)+'" y="'+(Y+22)+'" text-anchor="middle" font-size="16" font-weight="700">'+e(p.name||'Panel')+'</text><text x="'+(X+W/2)+'" y="'+(Y+40)+'" text-anchor="middle" font-size="12">'+e((p.v||'208')+'V'+(p.bus?' '+p.bus+'A bus':'')+(p.sp?' · '+p.sp+' sp':''))+'</text><text x="'+(X+W/2)+'" y="'+(Y+56)+'" text-anchor="middle" font-size="12" fill="#444">'+e(ld)+'</text>'});
 return s+'</svg>'}
/* ---------- downloads ---------- */
function dl(data,name,type){if(typeof DL!=='undefined'&&DL&&typeof dlSave==='function'){dlSave(name,data instanceof Blob?data:new Blob([data],{type:type||'application/octet-stream'}));return}const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:type||'application/octet-stream'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const fname=s=>(String(s||'Drawing').replace(/[^\w\- ]+/g,'').trim()||'Drawing');
function xlsxOut(sheets,name){if(!window.psTake||!psTake.xlsx){msg('Excel export is not loaded.',true);return}dl(psTake.xlsx(sheets),name)}
/* richer DXF: layer line types on top of the plain CAD export */
function dxfRich(){const c=CD(),r=c.dxfOut(true,true);if(!r.n)return null;let t=r.txt;const L=c.D().ly,nm=n=>String(n||'0').replace(/[<>\/\\":;?*|=,`]/g,'_').slice(0,60)||'0';
 const LT=[['DASHED','Dashed __ __',[.5,-.25]],['DOT','Dotted . . .',[0,-.25]],['CENTER','Center ____ _ ____',[1.25,-.25,.25,-.25]]];
 const lt='0\r\nTABLE\r\n2\r\nLTYPE\r\n70\r\n4\r\n0\r\nLTYPE\r\n2\r\nCONTINUOUS\r\n70\r\n0\r\n3\r\nSolid line\r\n72\r\n65\r\n73\r\n0\r\n40\r\n0.0\r\n'+LT.map(([n,d,p])=>'0\r\nLTYPE\r\n2\r\n'+n+'\r\n70\r\n0\r\n3\r\n'+d+'\r\n72\r\n65\r\n73\r\n'+p.length+'\r\n40\r\n'+p.reduce((a,b)=>a+Math.abs(b),0)+'\r\n'+p.map(v=>'49\r\n'+v+'\r\n').join('')).join('')+'0\r\nENDTAB\r\n';
 t=t.replace('2\r\nTABLES\r\n','2\r\nTABLES\r\n'+lt);
 L.forEach(l=>{const m={dash:'DASHED',dot:'DOT',center:'CENTER'}[l.lt];if(!m)return;t=t.split('0\r\nLAYER\r\n2\r\n'+nm(l.n)+'\r\n').map((part,i)=>i?part.replace(/6\r\nCONTINUOUS/,'6\r\n'+m):part).join('0\r\nLAYER\r\n2\r\n'+nm(l.n)+'\r\n')});return t}
/* vector PDF set: the original pages with the drawing drawn as real lines and text */
const asc=s=>String(s).replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u00b0/g,' deg').replace(/×/g,'x').replace(/[^\x20-\x7e]/g,'?');
function hexRgb(h){h=String(h||'#000').replace('#','');const n=v=>(parseInt(v,16)||0)/255;return PDFLib.rgb(n(h.slice(0,2)),n(h.slice(2,4)),n(h.slice(4,6)))}
function recPage(pg){const c=CD(),R=c.Rec(),z0=S.zoom;S.zoom=1;try{c.D().ents.filter(x=>x.pg===pg&&c.vis(x)&&c.lyr(x.ly).plot!==false).forEach(x=>{const col=x.col||c.lyr(x.ly).c,lw=+x.lw||+c.lyr(x.ly).lw||1.2;R.ly=col+'|'+lw;c.drawEnt(R,x,col,1,false);if(x.vp)drawVp(R,x,1,y=>{R.ly=(y.col||c.lyr(y.ly).c)+'|'+(lw*.7)})})}finally{S.zoom=z0}return R.out}
function pdfDraw(page,out,font){const cb=page.getCropBox?page.getCropBox():{x:0,y:0,width:page.getWidth(),height:page.getHeight()},ox=cb.x,oy=cb.y+cb.height;
 out.forEach(o=>{const [col,lw]=String(o.ly||'#000|1').split('|'),color=hexRgb(col),bw=Math.max(.25,+lw*.6||.6);
  if(o.k==='pl'&&o.pts.length>1){const d=o.pts.map((p,i)=>(i?'L':'M')+(+p.x.toFixed(2))+' '+(+p.y.toFixed(2))).join(' ')+(o.closed?' Z':'');page.drawSvgPath(d,{x:ox,y:oy,borderColor:color,borderWidth:bw})}
  else if(o.k==='a0'){let a0=o.a0,a1=o.a1;if(o.full){a0=0;a1=T2}else{let sw=a1-a0;if(o.acw&&sw>0)sw-=T2;if(!o.acw&&sw<0)sw+=T2;a1=a0+sw}const n=Math.max(8,Math.ceil(Math.abs(a1-a0)/(Math.PI/24)));let d='';for(let i=0;i<=n;i++){const t=a0+(a1-a0)*i/n;d+=(i?'L':'M')+(+(o.c.x+o.r*Math.cos(t)).toFixed(2))+' '+(+(o.c.y+o.r*Math.sin(t)).toFixed(2))+' '}page.drawSvgPath(d,{x:ox,y:oy,borderColor:color,borderWidth:bw})}
  else if(o.k==='img'&&o.emb){const x0=Math.min(o.a.x,o.b.x),y1=Math.max(o.a.y,o.b.y);page.drawImage(o.emb,{x:ox+x0,y:oy-y1,width:Math.abs(o.b.x-o.a.x),height:Math.abs(o.b.y-o.a.y)})}
  else if(o.k==='text'&&o.s){const s=asc(o.s),sz=Math.max(2,o.h*.85),w=font.widthOfTextAtSize(s,sz),al=o.al==='center'?-.5:(o.al==='right'||o.al==='end')?-1:0,bl=o.bl==='middle'?-.35:o.bl==='top'||o.bl==='hanging'?-.75:o.bl==='bottom'?.2:0,rt=-(o.rot||0),c0=Math.cos(rt),s0=Math.sin(rt);
   const dx=al*w,dy=bl*sz;page.drawText(s,{x:ox+o.p.x+dx*c0-dy*s0,y:oy-o.p.y+dx*s0+dy*c0,size:sz,font,color,rotate:PDFLib.degrees(rt*180/Math.PI)})}})}
async function pdfSet(){if(!lib()){msg('The PDF tools are not loaded.',true);return null}const f=S.file;if(!f||!(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name||''))){msg('This set export needs a PDF plan open.',true);return null}
 const src=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:true}),out=await PDFLib.PDFDocument.create(),font=await out.embedFont(PDFLib.StandardFonts.Helvetica),bold=await out.embedFont(PDFLib.StandardFonts.HelveticaBold);
 const ents=CD().D().ents,pages=[];for(let p=1;p<=src.getPageCount();p++)if(ents.some(x=>x.pg===p)||shPeek(S.key,p))pages.push(p);if(!pages.length)for(let p=1;p<=src.getPageCount();p++)pages.push(p);
 const ix=out.addPage([17*IN,11*IN]);ix.drawText(asc((PM.proj&&PM.proj.name)||'Drawing set'),{x:IN,y:10*IN,size:22,font:bold});ix.drawText('SHEET INDEX',{x:IN,y:9.5*IN,size:14,font:bold});
 let yy=9.1*IN;[['SHEET','TITLE','LEVEL','ISSUE','REV']].concat(pages.map(p=>{const r=shPeek(S.key,p);return[r&&r.no||('Page '+p),r&&r.title||'',r?lvName(r.lv):'',r?issN(r.iss):'Draft',r?String(r.revs.length):'0']})).forEach((row,i)=>{[0,1.6,8,11.5,14].forEach((x,j)=>ix.drawText(asc(row[j]),{x:IN+x*IN,y:yy,size:11,font:i?font:bold}));yy-=.28*IN});
 const cp=await out.copyPages(src,pages.map(p=>p-1));let skipped=0;const EMB={};for(let i=0;i<cp.length;i++){const pg=cp[i];out.addPage(pg);const rot=pg.getRotation?pg.getRotation().angle:0;if(rot%360){skipped++;continue}const O=recPage(pages[i]);for(const o of O){if(o.k==='img'&&o.src){try{if(!EMB[o.src]){const b64=o.src.split(',')[1]||'',by=Uint8Array.from(atob(b64),ch=>ch.charCodeAt(0));EMB[o.src]=/^data:image\/png/.test(o.src)?await out.embedPng(by):await out.embedJpg(by)}o.emb=EMB[o.src]}catch(x){}}}pdfDraw(pg,O,font)}
 out.setTitle(asc((PM.proj&&PM.proj.name)||'Drawing set'));out.setCreator('Pullsheet');const bytes=await out.save();return{bytes,pages:pages.length,skipped}}
/* blank sheet */
async function blankSheet(size,sv){if(!lib()){msg('The PDF tools are not loaded.',true);return}const [w,h]=String(size).split('x').map(Number),doc=await PDFLib.PDFDocument.create(),pg=doc.addPage([w*IN,h*IN]);pg.drawRectangle({x:0,y:0,width:w*IN,height:h*IN,color:PDFLib.rgb(1,1,1)});doc.setCreator('Pullsheet');
 const bytes=await doc.save(),n=DR().blank=(+DR().blank||0)+1,name='Blank sheet '+n+' ('+w+'x'+h+').pdf',f=new File([bytes],name,{type:'application/pdf'});
 try{if(typeof fsPut==='function'&&typeof PRJ!=='undefined')await fsPut({id:uid()+uid(),pid:PRJ.cur,kind:'plan',name:f.name,size:f.size,type:f.type,blob:f,t:Date.now()})}catch(x){}
 await openDrawing(f,{noStore:true,msg:'New blank sheet. Draw on it with the CAD tools.'});S.scales[1]=(+sv||.25)*IN;save();const r=shGet();r.no=r.no||'E-'+(100+n);r.title=r.title||'New sheet';pm();if(typeof scaleInfo==='function')try{scaleInfo()}catch(x){}
 if(!CD().C.on)CD().on();titleBlock();return f}
/* ---------- bar row: drafting tools + properties of what is picked ---------- */
window.cadBarRow=function(C){const t=C.t,b=(a,n,on)=>'<button data-cd="'+a+'" class="'+(on?'on':'')+'">'+n+'</button>';let h='<div class="cdrow"><button data-cd="dr:open" class="on">Drafting…</button>'+b('dr:t:cloud','Rev cloud',t==='dr:cloud')+b('dr:t:sl','Switch leg',t==='dr:sl')+b('dr:t:vp','Viewport',t==='dr:vp')+b('dr:t:org','Set 0,0',t==='dr:org');
 if(t==='dr:sl')h+='<label>Letter<input data-drp="sll" value="'+e(DS.sl)+'" style="width:44px"></label>'+(C.p.length>1?b('dr:slend','Finish switch leg',1):'');
 if(t==='dr:vp'){const n=S.pages||1;h+='<label>Show page<select data-drp="vpg">'+Array.from({length:n},(_,i)=>'<option value="'+(i+1)+'"'+(DS.vpPg===i+1?' selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label><label>Size<select data-drp="vps">'+[[.25,'1/4 size'],[.5,'1/2 size'],[1,'Same size'],[2,'2× bigger']].map(([v,n])=>'<option value="'+v+'"'+(DS.vpS===v?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'}
 if(DS.pend)h+='<b>'+e(DS.pendMsg)+'</b>'+b('dr:pendx','Cancel');
 h+='</div>';if(t!=='select'||!C.sel.size)return h;
 const L=CD().selEnts(),one=L.length===1?L[0]:null,f=L[0],lw=f&&f.lw||'',lt=f&&f.lt||'',col=f&&(f.col||CD().lyr(f.ly).c)||'#000000';
 h+='<div class="cdrow"><span class="sub">Picked</span><label>Color<input type="color" data-drp="col" value="'+e(col)+'" style="width:40px;height:34px;padding:0"></label><label>Line<select data-drp="lw"><option value="">By layer</option>'+[1,2,3,4,6].map(v=>'<option value="'+v+'"'+(+lw===v?' selected':'')+'>'+['Fine','Thin','Medium','Heavy','Extra heavy'][[1,2,3,4,6].indexOf(v)]+'</option>').join('')+'</select></label><label>Type<select data-drp="lt"><option value="">By layer</option>'+[['solid','Solid'],['dash','Dashed'],['dot','Dotted'],['center','Center']].map(([v,n])=>'<option value="'+v+'"'+(lt===v?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
  (L.length>1?b('dr:grp','Group'):'')+(L.some(x=>x.grp)?b('dr:ungrp','Ungroup'):'')+b('dr:mx','Mirror ↔')+b('dr:my','Mirror ↕')+b('dr:mxc','Mirror copy ↔');
 const k=ppf();if(one&&one.k==='line'&&k)h+='<label>Length<input data-drp="len" value="'+e(CD().cfi(Math.hypot(one.b.x-one.a.x,one.b.y-one.a.y)/k))+'" style="width:96px"></label>';
 if(one&&one.k==='circ'&&k)h+='<label>Radius<input data-drp="rad" value="'+e(CD().cfi(one.r/k))+'" style="width:96px"></label>';
 const syms=L.filter(x=>x.k==='sym');if(syms.length){const cid=syms[0].cid||'';h+='<label>Circuit<select data-drp="cid"><option value="">Not on a circuit</option>'+cks().map(c=>'<option value="'+e(c.id)+'"'+(c.id===cid?' selected':'')+'>'+e(ckLbl(c))+'</option>').join('')+'</select></label>';
  if(syms.length===1){const a=syms[0].at||{},d=getDef(syms[0].s),keys=[...new Set(['va','tag','mount'].concat(Object.keys((d&&d.at)||{}),Object.keys(a)))];h+=keys.map(kk=>'<label>'+e(kk==='va'?'VA':kk==='tag'?'Tag':kk==='mount'?'Mount':kk)+'<input data-drp="at:'+e(kk)+'" value="'+e(a[kk]!=null?a[kk]:'')+'" placeholder="'+e(d&&d.at&&d.at[kk]!=null?d.at[kk]:'')+'" style="width:70px"></label>').join('')}}
 if(one)h+=b('dr:hist','History');return h+'</div>'};
function mirror(ax,copy){const c=CD(),L=c.selEnts();if(!L.length)return;const P=L.flatMap(x=>c.ptsOf(x)).concat(L.filter(x=>x.k==='circ').map(x=>x.c));const xs=P.map(p=>p.x),ys=P.map(p=>p.y),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 const f=ax==='x'?p=>({x:2*cx-p.x,y:p.y}):p=>({x:p.x,y:2*cy-p.y});c.snapshot();const nw=[];
 L.forEach(x=>{const y=c.xfEnt(x,f);if(y.k==='arc'){}if(y.k==='sym')y.rot=((ax==='x'?Math.PI-(x.rot||0):-(x.rot||0))%T2+T2)%T2;if(y.k==='text'){y.p=x.p;const w=c.txW(x);y.p=ax==='x'?{x:2*cx-x.p.x-w,y:x.p.y}:{x:x.p.x,y:2*cy-x.p.y}}if(copy){y.id=uid();if(y.grp)y.grp=y.grp+'m';nw.push(y)}else Object.assign(x,y)});
 if(copy){c.D().ents.push(...nw);c.C.sel=new Set(nw.map(x=>x.id))}save();c.syncSyms();draw();c.bar();msg(copy?'Mirrored copy made.':'Mirrored.')}
window.cadChg=(function(prev){return function(t){if(t.dataset.drp===undefined)return prev?prev(t):undefined;const c=CD(),k=t.dataset.drp,v=t.value,L=c.selEnts();
 if(k==='sll'){DS.sl=v.trim().slice(0,3)||'a';return}if(k==='vpg'){DS.vpPg=+v||1;return}if(k==='vps'){DS.vpS=+v||.5;return}
 if(!L.length)return;c.snapshot();
 if(k==='col')L.forEach(x=>x.col=v);else if(k==='lw')L.forEach(x=>{if(v)x.lw=+v;else delete x.lw});else if(k==='lt')L.forEach(x=>{if(v)x.lt=v;else delete x.lt});
 else if(k==='len'){const x=L[0],n=parseLen(v),K=ppf();if(n>0&&K){const d=Math.hypot(x.b.x-x.a.x,x.b.y-x.a.y)||1;x.b={x:x.a.x+(x.b.x-x.a.x)/d*n*K,y:x.a.y+(x.b.y-x.a.y)/d*n*K}}}
 else if(k==='rad'){const n=parseLen(v),K=ppf();if(n>0&&K)L[0].r=n*K}
 else if(k==='cid')L.forEach(x=>{if(x.k==='sym'){if(v)x.cid=v;else delete x.cid}});
 else if(k.startsWith('at:')){const x=L[0],kk=k.slice(3);x.at=x.at||{};if(v.trim()==='')delete x.at[kk];else x.at[kk]=/^-?\d+(\.\d+)?$/.test(v.trim())?+v:v}
 save();c.syncSyms();draw();if(k==='len'||k==='rad')c.bar()}})(window.cadChg);
window.cadAct=(function(prev){return function(a,x){if(!String(a).startsWith('dr'))return prev?prev(a,x):false;const c=CD();
 if(a==='dr:open'){openDlg();return true}if(a.startsWith('dr:t:')){setT('dr:'+a.slice(5));msg({cloud:'Rev cloud: tap one corner, then the opposite corner.',sl:'Switch leg: tap the switch, then each fixture. Tap the last one again to finish.',vp:'Viewport: tap one corner, then the opposite corner. It shows the drawing from the page you pick.',org:'Tap the point that should be 0,0 for the X/Y readout.'}[a.slice(5)]);return true}
 if(a==='dr:slend'){slEnd();return true}if(a==='dr:pendx'){DS.pend=null;c.bar();return true}
 if(a==='dr:grp'){c.snapshot();const g='g'+uid();c.selEnts().forEach(y=>y.grp=g);save();c.bar();msg('Grouped. Tapping any part now picks the whole group.');return true}
 if(a==='dr:ungrp'){c.snapshot();c.selEnts().forEach(y=>delete y.grp);save();c.bar();msg('Ungrouped.');return true}
 if(a==='dr:mx'||a==='dr:my'||a==='dr:mxc'){mirror(a==='dr:my'?'y':'x',a==='dr:mxc');return true}
 if(a==='dr:hist'){const L=c.selEnts();if(L.length===1){DS.tab='issue';DS.hist=L[0].id;openDlg()}return true}return false}})(window.cadAct);
/* ---------- my tools on the plan ---------- */
function slEnd(){const c=CD(),P=c.C.p;if(P.length<2){msg('Tap the switch and at least one fixture.',true);return}addMany([{k:'pl',pts:P.map(p=>({x:p.x,y:p.y})),sl:DS.sl||'a',lt:'dash',ly:c.D().cur}]);c.C.p=[];c.bar();draw();msg('Switch leg "'+e(DS.sl)+'" added.')}
window.cadClick=(function(prev){return function(ev){const c=CD();if(!c||!c.C.on)return prev?prev(ev):false;const C=c.C,t=C.t;
 if(DS.pend){const f=DS.pend;DS.pend=null;f(c.snap(ptr(ev),null));c.bar();return true}
 if(String(t).startsWith('dr:')){const last=C.p[C.p.length-1],q=c.snap(ptr(ev),t==='dr:sl'?last:null);
  if(t==='dr:org'){const d=c.D();d.org=d.org||{};d.org[S.page]={x:q.x,y:q.y};save();setT('select');msg('0,0 set. The X/Y readout now measures from here.');return true}
  if(t==='dr:sl'){if(last&&Math.hypot(last.x-q.x,last.y-q.y)<3/S.zoom){slEnd();return true}C.p.push({x:q.x,y:q.y});c.bar();draw();return true}
  if(!last){C.p=[{x:q.x,y:q.y}];draw();return true}
  if(Math.abs(q.x-last.x)<2/S.zoom||Math.abs(q.y-last.y)<2/S.zoom){msg('Pick the opposite corner.',true);return true}
  if(t==='dr:cloud')cloud(last,q);
  if(t==='dr:vp'){const src=c.D().ents.filter(y=>y.pg===DS.vpPg&&!y.vp);let cc={x:S.base.w/2,y:S.base.h/2};if(src.length){const P=src.flatMap(y=>c.ptsOf(y));if(P.length){const xs=P.map(p=>p.x),ys=P.map(p=>p.y);cc={x:(Math.min(...xs)+Math.max(...xs))/2,y:(Math.min(...ys)+Math.max(...ys))/2}}}
   addMany([{k:'rect',a:{x:last.x,y:last.y},b:{x:q.x,y:q.y},vp:{pg:DS.vpPg,s:DS.vpS,c:cc},imp:1}]);msg('Viewport of page '+DS.vpPg+' placed. Move it like any box.')}
  C.p=[];draw();return true}
 const n0=c.D().ents.length,r=prev?prev(ev):false;const E=c.D().ents;for(let i=n0;i<E.length;i++){const x=E[i];if(x.cr==null)x.cr=revNo();if(x.k==='sym'&&String(x.s).startsWith('u:')&&!x.at){const d=getDef(x.s);if(d&&d.at&&Object.keys(d.at).length)x.at=Object.assign({},d.at)}}return r}})(window.cadClick);
/* right-click menu and keyboard shortcuts */
ov.addEventListener('contextmenu',ev=>{const c=CD();if(!c||!c.C.on)return;ev.preventDefault();const q=ptr(ev),h=c.hit(q);if(h&&!c.C.sel.has(h.id)){c.C.sel.clear();(h.grp?c.D().ents.filter(y=>y.grp===h.grp):[h]).forEach(y=>c.C.sel.add(y.id))}if(c.C.t!=='select')c.C.t='select';c.bar();draw();
 let m=$$('drCtx');if(!m){m=document.createElement('div');m.id='drCtx';m.style.cssText='position:fixed;z-index:9999;background:#fff;color:#111;border:1px solid #888;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.25);padding:6px;display:flex;flex-direction:column;min-width:190px';document.body.appendChild(m);
  m.addEventListener('click',e2=>{const b=e2.target.closest('[data-ctx]');m.style.display='none';if(!b)return;const k=b.dataset.ctx,bar=$$('cadBar');if(k.startsWith('dr:')){window.cadAct(k);return}if(k==='del'){const x=bar&&bar.querySelector('[data-cd="del"]');if(x)x.click();return}const x=bar&&bar.querySelector('[data-cop="'+k+'"]');if(x)x.click()});
  document.addEventListener('pointerdown',e2=>{if(m.style.display!=='none'&&!m.contains(e2.target))m.style.display='none'},true)}
 const n=c.C.sel.size,it=(k,t)=>'<button data-ctx="'+k+'" style="min-height:40px;text-align:left;border:0;background:none;padding:6px 10px;font-size:15px">'+t+'</button>';
 m.innerHTML=n?it('move','Move')+it('copy','Copy')+it('rot','Turn')+it('dr:mx','Mirror ↔')+it('dr:my','Mirror ↕')+(n>1?it('dr:grp','Group'):'')+it('arr','Array')+(n===1?it('dr:hist','History'):'')+it('del','Delete'):it('dr:open','Drafting…')+it('dr:t:cloud','Rev cloud')+it('dr:t:org','Set 0,0 here');
 m.style.left=Math.min(ev.clientX,innerWidth-210)+'px';m.style.top=Math.min(ev.clientY,innerHeight-m.childElementCount*42-20)+'px';m.style.display='flex'});
const KEYS={l:'line',b:'rect',c:'circ',a:'arc',t:'text',d:'dim',y:'sym',h:'hr',s:'select',k:'dr:cloud',w:'dr:sl'};
addEventListener('keydown',ev=>{const c=CD();if(!c||!c.C.on)return;if(ev.target.matches&&ev.target.matches('input,textarea,select'))return;if(document.querySelector('dialog[open]'))return;
 if((ev.ctrlKey||ev.metaKey)&&(ev.key==='g'||ev.key==='G')){ev.preventDefault();ev.stopImmediatePropagation();window.cadAct(ev.shiftKey?'dr:ungrp':'dr:grp');return}
 if(ev.ctrlKey||ev.metaKey||ev.altKey)return;const k=ev.key.toLowerCase();if(KEYS[k]&&!c.C.p.length){ev.preventDefault();ev.stopImmediatePropagation();setT(KEYS[k]);return}
 if(k==='m'&&c.C.sel.size){ev.preventDefault();ev.stopImmediatePropagation();const x=$$('cadBar')&&$$('cadBar').querySelector('[data-cop="move"]');if(x)x.click()}},true);
/* X/Y readout */
function xyBox(){let b=$$('drXY');if(!b){b=document.createElement('div');b.id='drXY';b.style.cssText='position:fixed;right:10px;bottom:10px;z-index:900;background:rgba(255,255,255,.95);color:#111;border:1px solid #999;border-radius:8px;padding:4px 10px;font:600 13px system-ui;pointer-events:none';document.body.appendChild(b)}return b}
function showXY(q){const b=xyBox(),c=CD(),d=c.D(),o=(d.org&&d.org[S.page])||{x:0,y:S.base?S.base.h:0},k=ppf(),dx=q.x-o.x,dy=o.y-q.y,f=v=>k?(v<0?'-':'')+c.cfi(Math.abs(v)/k):Math.round(v)+' px';b.textContent='X '+f(dx)+'   Y '+f(dy)+(d.org&&d.org[S.page]?'':'  (from lower left)');b.style.display='block'}
ov.addEventListener('pointermove',ev=>{const c=CD();if(!c||!c.C.on||!S.base){const b=$$('drXY');if(b)b.style.display='none';return}showXY(c.C.hov||ptr(ev));if(String(c.C.t).startsWith('dr:')&&c.C.p.length){c.C.hov=c.snap(ptr(ev),c.C.p[c.C.p.length-1]);(window.psFrame||draw)()}},{passive:true});
/* ---------- extra drawing on the plan ---------- */
const prevDraw=window.acDraw;window.acDraw=function(c){if(prevDraw)prevDraw(c);const C=CD();if(!C||!S.cad||!Array.isArray(S.cad.ents))return;const z=S.zoom,E=C.ents();
 E.forEach(x=>{if(!C.vis(x))return;if(x.vp){drawVp(c,x,z);c.save();c.fillStyle='#555';c.font='600 '+(11/z)+'px system-ui';c.fillText('View of page '+x.vp.pg+' at '+x.vp.s+'×',Math.min(x.a.x,x.b.x),Math.max(x.a.y,x.b.y)+14/z);c.restore()}
  if(x.k==='pl'&&x.sl&&x.pts.length>1){const a=x.pts[0],b=x.pts[1];c.save();c.fillStyle=x.col||C.lyr(x.ly).c;c.font='800 '+(14/z)+'px system-ui';c.textAlign='center';c.lineWidth=3/z;c.strokeStyle='#fff';const m={x:(a.x+b.x)/2,y:(a.y+b.y)/2-6/z};c.strokeText(x.sl,m.x,m.y);c.fillText(x.sl,m.x,m.y);c.restore()}});
 if(C.C.on&&String(C.C.t).startsWith('dr:')&&C.C.p.length&&C.C.hov){const a=C.C.p[C.C.p.length-1],h=C.C.hov;c.save();c.setLineDash([6/z,4/z]);c.strokeStyle='#c1121f';c.lineWidth=1.5/z;c.beginPath();
  if(C.C.t==='dr:sl'){C.C.p.concat([h]).forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y))}else if(C.C.t==='dr:cloud'){cloudPts(a,h).forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath()}else c.rect(Math.min(a.x,h.x),Math.min(a.y,h.y),Math.abs(h.x-a.x),Math.abs(h.y-a.y));c.stroke();c.restore()}
 if(DS.cmp&&DS.cmp.key===S.key+'|'+S.page){const D0=DS.cmp.d;c.save();c.globalAlpha=.55;[[D0.add,'#2a9d4b'],[D0.chg,'#e08a00'],[D0.del,'#c1121f']].forEach(([L,col],i)=>L.forEach(x=>{c.strokeStyle=col;c.lineWidth=8/z;if(i===2)c.setLineDash([6/z,4/z]);else c.setLineDash([]);C.path(c,x);c.stroke()}));c.restore()}
 if(DS.pins){const P=pinList();P.forEach((p,i)=>{c.save();c.fillStyle=p.st==='bad'?'#c1121f':'#b26b00';c.strokeStyle='#fff';c.lineWidth=2/z;c.beginPath();c.arc(p.x,p.y-14/z,8/z,0,T2);c.fill();c.stroke();c.fillStyle='#fff';c.font='800 '+(10/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(i+1),p.x,p.y-14/z);c.restore()})}
 if(DS.conf){c.save();DS.conf.forEach(p=>{c.strokeStyle='#7b3fa0';c.lineWidth=3/z;c.beginPath();c.arc(p.x,p.y,16/z,0,T2);c.stroke()});c.restore()}};
function pinList(){const out=[],seen=new Set();ckCheck().forEach(f=>{const ds=f.un?f.un.map(d=>d.x):f.d?[f.d.x]:f.c?devAll().filter(d=>d.x.cid===f.c.id).map(d=>d.x):[];ds.forEach(x=>{if(x.pg===S.page&&CD().ents().includes(x)&&!seen.has(x.id)){seen.add(x.id);out.push({x:x.p.x,y:x.p.y,st:f.st,t:f.t})}})});return out}
/* ---------- the Drafting window ---------- */
const TABS=[['sheet','Sheet'],['layers','Layers'],['anno','Notes and dims'],['levels','Levels'],['syms','Symbols'],['ckts','Circuits'],['sched','Schedules'],['one','One-line'],['3d','Plan ↔ 3D'],['ifc','IFC model'],['bim','3D views and schedules'],['take','Takeoff'],['auto','Layout tools'],['ck2','Circuit details'],['code','Code findings'],['sheet2','Sheet extras'],['issue','Issue'],['export','Export']];
function dlg(){let d=$$('drDlg');if(d)return d;d=document.createElement('dialog');d.id='drDlg';d.style.cssText='width:min(980px,97vw);max-height:92vh;padding:14px';document.body.appendChild(d);
 d.addEventListener('click',ev=>{const b=ev.target.closest('[data-dra]');if(b)act(b.dataset.dra,b)});d.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.drf!==undefined)fld(t.dataset.drf,t)});return d}
function openDlg(){if(!S.key){msg('Open a drawing first.',true);return}const d=dlg();render();if(!d.open)d.showModal()}
const btn=(a,n,on)=>'<button data-dra="'+e(a)+'" class="'+(on?'on':'')+'" style="min-height:42px">'+n+'</button>';
const inp=(f,v,ph,w)=>'<input data-drf="'+e(f)+'" value="'+e(v==null?'':v)+'" placeholder="'+e(ph||'')+'" style="width:'+(w||160)+'px;min-height:38px">';
const sel=(f,v,L,w)=>'<select data-drf="'+e(f)+'" style="min-height:38px'+(w?';width:'+w+'px':'')+'">'+L.map(([k,n])=>'<option value="'+e(k)+'"'+(String(k)===String(v)?' selected':'')+'>'+e(n)+'</option>').join('')+'</select>';
const tbl=(H,R)=>'<table class="drt" style="width:100%;border-collapse:collapse;font-size:14px"><tr>'+H.map(h=>'<th style="text-align:left;border-bottom:2px solid #888;padding:4px">'+h+'</th>').join('')+'</tr>'+R.map(r=>'<tr>'+r.map(c=>'<td style="border-bottom:1px solid #ddd;padding:4px">'+c+'</td>').join('')+'</tr>').join('')+'</table>';
function render(){const d=dlg(),T=DS.tab;let h='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h2 style="margin:0">Drafting <small class="sub">beta</small></h2><button data-dra="close" class="on" style="min-height:44px">Close</button></div><div class="seg" style="display:flex;flex-wrap:wrap;gap:4px;margin:10px 0">'+TABS.map(([k,n])=>btn('tab:'+k,n,T===k)).join('')+'</div><div id="drBody" style="max-height:70vh;overflow:auto">';
 try{h+=(Object.assign({sheet:pSheet,levels:pLevels,syms:pSyms,ckts:pCkts,sched:pSched,one:pOne,'3d':p3D,take:pTake,issue:pIssue,export:pExport},window.psDraftX?psDraftX.tabs:{})[T]||pSheet)()}catch(x){h+='<p class="w">Could not show this tab: '+e(x.message)+'</p>'}d.innerHTML=h+'</div>';
 d.querySelectorAll('canvas[data-sym]').forEach(cv=>{const g=cv.getContext('2d'),W=cv.width;g.clearRect(0,0,W,W);g.save();g.translate(W/2,W/2);g.strokeStyle=g.fillStyle='#111';g.lineWidth=2;try{window.muSym(g,cv.dataset.sym,W*.3)}catch(x){}g.restore()})}
function pSheet(){const r=shGet(),d=DR(),k=ppf();return '<h3>This sheet (page '+S.page+')</h3><div class="fl" style="display:flex;flex-wrap:wrap;gap:10px;align-items:end"><label>Sheet number<br>'+inp('sh.no',r.no,'E-101',110)+'</label><label>Title<br>'+inp('sh.title',r.title,'First floor power',260)+'</label><label>Level<br>'+sel('sh.lv',r.lv,[['','No level']].concat(d.lv.map(l=>[l.id,lvName(l.id)])))+'</label><label>Discipline<br>'+sel('sh.disc',r.disc,DISC)+'</label><label>Issue state<br>'+sel('sh.iss',r.iss,ISS)+'</label><label>Drawn by<br>'+inp('sh.prep',r.prep,'JM',70)+'</label><label>Checked by<br>'+inp('sh.chk',r.chk,'',70)+'</label></div>'+
 '<p class="sub">Scale: '+(k?e(tbVals().scale.replace('SCALE: ','')):'not set (use Set scale)')+'. Revision '+r.revs.length+'.</p><div style="display:flex;flex-wrap:wrap;gap:6px">'+btn('tb','Add title block')+btn('t:org','Set 0,0 point')+btn('sheetix','Place sheet index')+'</div>'+
 '<h3>New blank sheet</h3><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:end"><label>Size<br>'+sel('nb.size',DS.nbs||'36x24',SIZES)+'</label><label>Scale<br>'+sel('nb.sc',DS.nbv||'0.25',SCL)+'</label>'+btn('blank','Make blank sheet',1)+'</div><p class="sub">Saved in Plan sets. The scale is set for you and a title block is added.</p>'+
 '<h3>Sheet register</h3>'+tbl(['Sheet','Title','Level','Issue','Rev','File'],allSheets().filter(s=>s.rec).map(s=>[e(s.rec.no||'—'),e(s.rec.title||''),e(lvName(s.rec.lv)),e(issN(s.rec.iss)),s.rec.revs.length,e((s.rec.file||'')+' p'+s.page)]))}
function pLevels(){const d=DR();const rooms=Array.isArray(PM.r3)?PM.r3:[];const conf=rooms.filter(r=>r.src).map(r=>{const s=shPeek(r.src.k,r.src.page);return{r,s}}).filter(o=>o.s&&o.s.lv&&o.r.lv&&o.s.lv!==o.r.lv);
 return '<h3>Buildings</h3>'+d.bld.map((b,i)=>'<div style="display:flex;gap:6px;margin:4px 0">'+inp('bld.'+i,b.name,'Building',220)+(d.bld.length>1&&!d.lv.some(l=>l.bld===b.id)?btn('bldx:'+i,'Remove'):'')+'</div>').join('')+btn('bldadd','Add building')+
 '<h3>Levels</h3>'+tbl(['Name','Elevation (ft)','Building',''],d.lv.map((l,i)=>[inp('lv.'+i+'.name',l.name,'Level 1',150),inp('lv.'+i+'.elev',l.elev,'0',80),sel('lv.'+i+'.bld',l.bld,d.bld.map(b=>[b.id,b.name])),btn('lvx:'+i,'Remove')]))+btn('lvadd','Add level')+
 '<h3>3D rooms and levels</h3>'+(rooms.length?tbl(['Room','Level','Traced from'],rooms.map((r,i)=>{const s=r.src&&shPeek(r.src.k,r.src.page);return[e(r.name||'Room'),sel('rlv.'+i,r.lv||'',[['','No level']].concat(d.lv.map(l=>[l.id,lvName(l.id)]))),r.src?e(s?shLabel(s):'page '+r.src.page):'Not traced']})):'<p class="sub">No 3D rooms yet.</p>')+
 (conf.length?'<h3>Level mismatches</h3>'+conf.map(o=>'<p class="w">'+e(o.r.name)+' is on '+e(lvName(o.r.lv))+' but its sheet is on '+e(lvName(o.s.lv))+'. '+btn('lvfix:sheet:'+rooms.indexOf(o.r),'Use sheet level')+' '+btn('lvfix:room:'+rooms.indexOf(o.r),'Use room level')+'</p>').join(''):'')+
 '<p class="sub">A room traced from a sheet takes that sheet\'s level when the room has none.</p>'}
function symCard(dd,lib){const k=dd.lib==='std'?dd.key:'u:'+dd.id;return '<div style="display:inline-flex;flex-direction:column;align-items:center;width:150px;border:1px solid #ccc;border-radius:10px;padding:6px;margin:4px;vertical-align:top"><canvas data-sym="'+e(k)+'" width="72" height="72"></canvas><b style="font-size:13px;text-align:center">'+e(dd.name)+'</b><span class="sub">v'+(dd.ver||1)+' · '+e(dd.cat||'')+'</span><div style="display:flex;flex-wrap:wrap;gap:3px;justify-content:center">'+btn('place:'+k,'Place')+btn('edit:'+(dd.lib==='std'?'std:'+dd.key:dd.lib+':'+dd.id),dd.lib==='std'||dd.lib==='ext'?'Copy':'Edit')+(lib?btn('symx:'+dd.lib+':'+dd.id,'Delete'):'')+'</div></div>'}
function pSyms(){if(DS.ed)return pEd();const q=String(DS.q||'').toLowerCase().trim(),M=d=>!q||(d.name+' '+(d.cat||'')+' '+(d.desc||'')).toLowerCase().includes(q),P=allDefs().filter(d=>d.lib==='proj'&&M(d)),Co=allDefs().filter(d=>d.lib==='co'&&M(d)),St=stdDefs().filter(M),Ex=(window.psSymExt||[]).filter(M);
 return '<div style="display:flex;flex-wrap:wrap;gap:6px">'+btn('newsym','New symbol',1)+btn('libexp','Export libraries')+'<label class="btnlike" style="min-height:42px;display:inline-flex;align-items:center;padding:0 12px">Import library<input id="drLibIn" type="file" accept=".json,application/json" style="position:fixed;left:-9999px"></label></div>'+
 '<label>Search symbols <input data-drf="symq" value="'+e(DS.q||'')+'" placeholder="e.g. GFCI, smoke, panel" style="width:260px;min-height:38px"></label>'+(window.psDraftX?psDraftX.symTools():'')+'<h3>Project library ('+P.length+')</h3>'+(P.length?P.map(d=>symCard(d,1)).join(''):'<p class="sub">None yet. Copy a standard symbol or make a new one.</p>')+
 '<h3>Company library on this device ('+Co.length+')</h3>'+(Co.length?Co.map(d=>symCard(d,1)).join(''):'<p class="sub">None yet.</p>')+
 '<h3>Pullsheet electrical library ('+Ex.length+')</h3>'+Ex.map(d=>symCard(d,0)).join('')+'<h3>Standard symbols ('+St.length+')</h3><p class="sub">The '+St.length+' built-in symbols in the library format (insertion point, connection point, attributes). Copy one to change it.</p>'+St.map(d=>symCard(d,0)).join('')}
function pEd(){const E=DS.ed;return '<h3>'+(E.id?'Edit symbol (saves as version '+((E.ver||1)+1)+')':'New symbol')+'</h3><div style="display:flex;gap:14px;flex-wrap:wrap"><div><canvas id="drEdCv" width="320" height="320" style="border:1px solid #888;background:#fff;touch-action:none"></canvas><div class="sub">Grid = 0.1 symbol size. The cross is the insertion point.</div></div><div style="flex:1;min-width:260px">'+
 '<div style="display:flex;flex-wrap:wrap;gap:4px">'+[['line','Line'],['box','Box'],['circ','Circle'],['text','Text'],['ins','Insertion point'],['cp','Connection point']].map(([k,n])=>btn('edt:'+k,n,DS.edt===k)).join('')+btn('edundo','Undo')+'</div>'+
 (DS.edt==='text'?'<label>Text<br>'+inp('ed.tx',DS.edtx||'',' e.g. GF',120)+'</label>':'')+
 '<label>Name<br>'+inp('ed.name',E.name,'Symbol name',240)+'</label><label>Category<br>'+sel('ed.cat',E.cat||'Power and equipment',GROUPS().map(g=>[g,g]))+'</label><label>Library<br>'+sel('ed.lib',E.lib==='co'?'co':'proj',[['proj','Project'],['co','Company (this device)']])+'</label>'+
 '<label>Turning<br>'+sel('ed.rotb',E.rotb||'free',[['free','Turns with the symbol'],['upright','Text stays upright'],['fixed','Never turns']])+'</label><label>Default size<br>'+inp('ed.sc',E.sc||1,'1',60)+'</label>'+'<label>Attributes (one per line, name=value)<br><textarea data-drf="ed.at" rows="4" style="width:100%">'+e(Object.entries(E.at||{}).map(([k,v])=>k+'='+v).join('\n'))+'</textarea></label><p class="sub">'+(E.g||[]).length+' shapes, '+(E.cps||[]).length+' connection points.</p><div style="display:flex;gap:6px">'+btn('edsave','Save symbol',1)+btn('edx','Cancel')+'</div></div></div>'}
function edDraw(){const cv=$$('drEdCv');if(!cv||!DS.ed)return;const g=cv.getContext('2d'),W=cv.width,U=W/3.2;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,W);g.strokeStyle='#e3e3e3';g.lineWidth=1;for(let i=-16;i<=16;i++){g.beginPath();g.moveTo(W/2+i*U/10,0);g.lineTo(W/2+i*U/10,W);g.moveTo(0,W/2+i*U/10);g.lineTo(W,W/2+i*U/10);g.stroke()}
 g.translate(W/2,W/2);g.strokeStyle=g.fillStyle='#111';g.lineWidth=2;drawDef(g,Object.assign({},DS.ed,{ins:{x:0,y:0}}),U);const I=DS.ed.ins||{x:0,y:0};g.strokeStyle='#c1121f';g.beginPath();g.moveTo(I.x*U-8,I.y*U);g.lineTo(I.x*U+8,I.y*U);g.moveTo(I.x*U,I.y*U-8);g.lineTo(I.x*U,I.y*U+8);g.stroke();
 (DS.ed.cps||[]).forEach(p=>{g.fillStyle='#1d6fe0';g.beginPath();g.arc(p.x*U,p.y*U,5,0,T2);g.fill()});if(DS.edp){g.fillStyle='#2a9d4b';g.beginPath();g.arc(DS.edp.x*U,DS.edp.y*U,4,0,T2);g.fill()}}
function edTap(ev){const cv=$$('drEdCv');if(!cv||ev.target!==cv)return;const b=cv.getBoundingClientRect(),U=cv.width/3.2,s=cv.width/b.width,q={x:Math.round(((ev.clientX-b.left)*s-cv.width/2)/U*10)/10,y:Math.round(((ev.clientY-b.top)*s-cv.width/2)/U*10)/10},E=DS.ed,t=DS.edt||'line';E.g=E.g||[];
 if(t==='ins'){E.ins=q}else if(t==='cp'){E.cps=(E.cps||[]).concat([{x:q.x,y:q.y,n:'Point '+((E.cps||[]).length+1)}])}else if(t==='text'){if(DS.edtx)E.g.push({k:'text',p:q,s:DS.edtx,h:.7,al:'center',bl:'middle'})}
 else if(!DS.edp)DS.edp=q;else{const a=DS.edp;DS.edp=null;if(t==='line')E.g.push({k:'pl',pts:[a,q],closed:false});else if(t==='box')E.g.push({k:'pl',pts:[a,{x:q.x,y:a.y},q,{x:a.x,y:q.y}],closed:true});else if(t==='circ'){const r=Math.hypot(q.x-a.x,q.y-a.y);if(r>0)E.g.push({k:'a0',c:a,r,a0:0,a1:T2,acw:false,full:true})}}
 const n=$$('drDlg').querySelector('#drBody p.sub:last-of-type');edDraw();if(n)n.textContent=E.g.length+' shapes, '+(E.cps||[]).length+' connection points.'}
document.addEventListener('pointerdown',edTap);
function pCkts(){const C=cks(),D=devAll(),f=ckCheck(),c=CD(),pk=c.selEnts().filter(x=>x.k==='sym');const pl=[['','Pick a panel']].concat(panels().map(p=>[p.name,p.name]));
 return '<h3>Circuits</h3><p class="sub">The same circuit list the 3D rooms use. Devices on the plan link to a circuit; the circuit links to a panel schedule.</p>'+
 tbl(['Panel','No.','Description','Wire','Amps','Devices','VA','',''],C.map((k,i)=>{const ds=D.filter(d=>d.x.cid===k.id),va=ds.reduce((a,d)=>a+vaOf(d.x),0);return[sel('ck.'+i+'.pn',k.pn||'',pl.concat(k.pn&&!pnBy(k.pn)?[[k.pn,k.pn+' (not in schedules)']]:[]),110),inp('ck.'+i+'.no',k.no,'1',50),inp('ck.'+i+'.name',k.name,'Receptacles',150),inp('ck.'+i+'.size',k.size,'12',44),inp('ck.'+i+'.amps',k.amps,'20',50),ds.length,va||'',btn('hr:'+i,'Homerun')+btn('pick:'+i,'Show'),btn('ckx:'+i,'Delete')]}))+
 '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:6px 0">'+btn('ckadd','Add circuit')+btn('tosched','Send all to panel schedules')+btn('pins','Show problems on plan',DS.pins)+'</div>'+
 '<h3>Number the picked devices ('+pk.length+' picked)</h3><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:end"><label>Panel<br>'+sel('an.pn',(DS.an||{}).pn||'',pl)+'</label><label>Start at<br>'+inp('an.start',(DS.an||{}).start||1,'1',60)+'</label><label>Count by<br>'+sel('an.step',(DS.an||{}).step||2,[[2,'2 (one side: 1,3,5)'],[1,'1 (1,2,3)']])+'</label><label>Devices per circuit<br>'+inp('an.per',(DS.an||{}).per||6,'6',60)+'</label>'+btn('anprev','Preview')+'</div>'+
 (DS.anP?'<div style="margin:6px 0">'+tbl(['Circuit','Devices'],DS.anP.map(p=>[e(p.pn+'-'+p.no),p.devs.length+' × '+e(symNm(p.devs[0].s))]))+btn('anapply','Apply numbering',1)+'</div>':'')+
 '<h3>Checks ('+ED+')</h3>'+(f.length?f.map((x,i)=>'<p class="'+(x.st==='bad'?'w':'')+'"><b>'+(i+1)+'.</b> '+e(x.t)+(x.art?' <small>'+e(ED+' '+x.art)+'</small>':'')+(x.meas?' <small>Measured '+e(x.meas)+', required '+e(x.req)+'</small>':'')+(x.un?' '+btn('pickun:'+i,'Pick them'):'')+'</p>').join(''):'<p>No circuit problems found.</p>')+
 (DS.schC&&DS.schC.length?'<h3>Panel schedule conflicts</h3>'+DS.schC.map(i=>'<p class="w">'+e(ckLbl(C[i]))+': that space already has a different load. '+btn('schf:'+i,'Replace it')+'</p>').join(''):'')}
function pSched(){const C=cks(),D=devAll(),rows=C.map(c=>{const ds=D.filter(d=>d.x.cid===c.id);return[c.pn||'',c.no||'',c.name||'',ds.length,ds.reduce((a,d)=>a+vaOf(d.x),0),(+c.amps||20)+'A',c.size||'']});
 const dev={};D.forEach(({s,x})=>{const k=symNm(x.s)+'\u0001'+shLabel(s.rec,s.key,s.page);dev[k]=(dev[k]||0)+1});const dr=Object.entries(dev).map(([k,n])=>k.split('\u0001').concat([n]));
 return '<h3>Circuit schedule (from the drawing)</h3>'+tbl(['Panel','Circuit','Description','Devices','VA','Breaker','Wire'],rows.map(r=>r.map(v=>e(v))))+'<h3>Device schedule</h3>'+tbl(['Device','Sheet','Count'],dr.map(r=>r.map(v=>e(v))))+'<div style="margin-top:8px">'+btn('schxl','Download Excel',1)+'</div>'}
function pOne(){const P=panels(),d=DR();return '<h3>One-line and riser</h3><p class="sub">Panels come from Panel schedules. Pick what feeds each one and its level.</p>'+(P.length?tbl(['Panel','Fed from','Level'],P.map((p,i)=>[e(p.name),sel('ol.'+i+'.from',p.from||'',[['','Utility / service']].concat(P.filter(q=>q!==p).map(q=>[q.id,q.name]))),sel('ol.'+i+'.lv',p.lv||'',[['','No level']].concat(d.lv.map(l=>[l.id,lvName(l.id)])))])):'<p class="sub">No panels yet. Add them in Project, Panel schedules.</p>')+
 '<div style="display:flex;gap:6px;margin:8px 0">'+btn('olv:0','One-line',!DS.ol)+btn('olv:1','Riser',DS.ol)+btn('olsvg','Download SVG')+'</div><div style="overflow:auto;border:1px solid #ccc;background:#fff">'+oneLine(DS.ol)+'</div>'}
function p3D(){if(!window.ps3D)return '<p>3D is not available here.</p>';const R=roomsHere();if(!R.length)return '<h3>Plan ↔ 3D</h3><p class="sub">No 3D room was traced from this page. Trace one with Takeoff tools, Trace a room for 3D.</p>';const s=syncScan(),it=(L,k,f)=>L.map((o,i)=>'<li>'+f(o)+' '+(k==='conf'?btn('sy:conf:'+i+':plan','Use plan')+btn('sy:conf:'+i+':3d','Use 3D'):k==='gone'?btn('sy:gone:'+i+':del','Remove from 3D')+btn('sy:gone:'+i+':keep','Keep in 3D'):'')+'</li>').join('');
 return '<h3>Plan ↔ 3D for '+R.map(r=>e(r.name)).join(', ')+'</h3><p class="sub">Receptacles, switches and light fixtures inside a traced room are matched to 3D devices.</p>'+
 '<p><b>New on the plan:</b> '+s.add.length+' '+(s.add.length?btn('sy:add','Add them to 3D',1):'')+'</p><p><b>Moved on the plan:</b> '+s.move.length+' '+(s.move.length?btn('sy:move','Move them in 3D'):'')+'</p><p><b>Moved in 3D:</b> '+s.back.length+' '+(s.back.length?btn('sy:back','Move them on the plan'):'')+'</p>'+
 '<p><b>In 3D but not on the plan:</b> '+s.to2d.length+' '+(s.to2d.length?btn('sy:to2d','Add them to the plan'):'')+'</p>'+(s.conf.length?'<h3>Moved in both places</h3><ul>'+it(s.conf,'conf',o=>e(symNm(o.x.s)))+'</ul>':'')+(s.gone.length?'<h3>Deleted on the plan</h3><ul>'+it(s.gone,'gone',o=>e(o.o.name))+'</ul>':'')}
function pTake(){const by=DS.tkBy||'sheet',R=tkRows(by);return '<h3>Takeoff from the drawings</h3><label>Group by '+sel('tk.by',by,[['sheet','Sheet'],['level','Level'],['room','Room'],['circuit','Circuit'],['all','Everything']])+'</label>'+tbl(['Group','Item','Qty','Unit'],R.map(r=>[e(r.g),e(r.item),r.q,r.u]))+'<div style="margin-top:8px">'+btn('tkxl','Download Excel',1)+'</div><p class="sub">Counts CAD symbols and homerun lengths on all sheets in the sheet register (other files use their last saved drawing).</p>'}
function pIssue(){const r=shGet(),R=r.revs,cmp=DS.cmp&&DS.cmp.key===S.key+'|'+S.page?DS.cmp.d:null;let h='<h3>Issue this sheet</h3><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:end"><label>Issue state<br>'+sel('sh.iss',r.iss,ISS)+'</label><label>What changed<br>'+inp('rv.d',DS.rvd||'','e.g. Added kitchen circuits',280)+'</label>'+'<label>Issued by<br>'+inp('me',DR().me||'','Your name or initials',140)+'</label>'+btn('issue','Issue revision '+(R.length+1),1)+btn('revtab','Place revision table')+'</div>';
 h+='<h3>Revisions</h3>'+(R.length?tbl(['Rev','Date','State','By','Description','Takeoff',''],R.map(v=>[v.n,e(v.dt),e(issN(v.st)),e(v.by||''),e(v.d),(v.tk||[]).length+' items',btn('cmp:'+v.n,'Compare now')])):'<p class="sub">Not issued yet.</p>');
 if(R.length>1)h+='<h3>Estimate versions</h3><p class="sub">Takeoff quantities frozen at each revision.</p>'+tbl(['Item','Unit'].concat(R.map(v=>'Rev '+v.n)),(()=>{const m={};R.forEach((v,i)=>(v.tk||[]).forEach(([it,u,q])=>{const k=it+'|'+u;m[k]=m[k]||[it,u].concat(R.map(()=>0));m[k][2+i]=q}));return Object.values(m).map(r=>r.map(v=>e(v)))})())+'<p>Changes from rev '+(R.length-1)+' to '+R.length+': '+(tkDiff(R[R.length-2].tk,R[R.length-1].tk).map(x=>e(x.i)+' '+x.a+' → '+x.b+' '+x.u).join('; ')||'none')+'</p>';
 if(cmp)h+='<h3>Changes since revision '+cmp.n+'</h3><p><span style="color:#2a9d4b">■</span> '+cmp.add.length+' added &nbsp; <span style="color:#e08a00">■</span> '+cmp.chg.length+' changed &nbsp; <span style="color:#c1121f">■</span> '+cmp.del.length+' removed (shown on the plan) '+btn('cmpx','Hide')+'</p>';
 if(DS.hist){const H=history(DS.hist);h+='<h3>History of the picked item</h3>'+(H.length?tbl(['Rev','Date','Status'],H.map(x=>[x.n,e(x.dt),e(x.st)])):'<p class="sub">No revisions issued yet.</p>')}return h}
function pExport(){return '<h3>Export</h3><div style="display:flex;flex-direction:column;gap:8px;max-width:520px">'+btn('pdfset','PDF set with drawings (vector) and sheet index',1)+btn('dxf','DXF of this page with line types')+'</div><p class="sub">The PDF keeps the original plan pages and draws your CAD work on them as real lines and text. 3D rooms export to IFC and DXF from the 3D Tools page.</p>'}
/* ---------- fields ---------- */
function fld(f,t){const v=t.value,d=DR(),p=f.split('.');
 if(p[0]==='sh'){const r=shGet();r[p[1]]=v;pm();tbRefresh();if(p[1]==='lv')(PM.r3||[]).forEach(x=>{if(x.src&&x.src.k===S.key&&x.src.page===S.page&&!x.lv)x.lv=v});return}
 if(p[0]==='nb'){if(p[1]==='size')DS.nbs=v;else DS.nbv=v;return}
 if(p[0]==='bld'){d.bld[+p[1]].name=v;pm();return}
 if(p[0]==='lv'){const l=d.lv[+p[1]];l[p[2]]=p[2]==='elev'?(v===''?'':+v):v;pm();return}
 if(p[0]==='rlv'){const r=(PM.r3||[])[+p[1]];if(r){r.lv=v;pm()}return}
 if(p[0]==='ck'){const c=cks()[+p[1]];if(!c)return;if(window.psDraftX)psDraftX.log('Circuit '+ckLbl(c),p[2],c[p[2]],v);c[p[2]]=p[2]==='amps'||p[2]==='no'?(+v||v):v;pm();render();return}
 if(p[0]==='an'){DS.an=DS.an||{};DS.an[p[1]]=v;DS.anP=null;return}
 if(p[0]==='ol'){const P=panels()[+p[1]];if(P){P[p[2]]=v;pm();render()}return}
 if(p[0]==='tk'){DS.tkBy=v;render();return}if(f==='me'){DR().me=v.trim();pm();return}if(f==='symq'){DS.q=v;render();const i=dlg().querySelector('[data-drf="symq"]');if(i){i.focus();i.setSelectionRange(v.length,v.length)}return}if(window.psDraftX&&psDraftX.fld(f,t))return;if(p[0]==='rv'){DS.rvd=v;return}
 if(p[0]==='ed'){if(p[1]==='tx'){DS.edtx=v;return}if(p[1]==='at'){const o={};v.split('\n').forEach(l=>{const m=l.match(/^\s*([^=]+?)\s*=\s*(.*?)\s*$/);if(m)o[m[1]]=/^-?\d+(\.\d+)?$/.test(m[2])?+m[2]:m[2]});DS.ed.at=o;return}DS.ed[p[1]]=v;return}}
function libIn(f){const rd=new FileReader();rd.onload=()=>{try{const j=JSON.parse(rd.result);if(!j||j.format!=='pullsheet-symbols'||!Array.isArray(j.syms))throw new Error('Not a Pullsheet symbol library.');let n=0;const co=coLib();
 j.syms.forEach(s=>{if(!s||!s.id||!s.name||!Array.isArray(s.g))return;const tgt=s.lib==='co'?co:DR().lib,i=tgt.findIndex(x=>x.id===s.id),y={id:String(s.id),name:String(s.name).slice(0,80),cat:String(s.cat||''),ver:+s.ver||1,ins:s.ins||{x:0,y:0},cps:Array.isArray(s.cps)?s.cps:[],at:s.at&&typeof s.at==='object'?s.at:{},g:s.g.filter(o=>o&&['pl','a0','text'].includes(o.k)).map(o=>o.k==='text'?Object.assign({},o,{s:String(o.s).slice(0,20)}):o)};
  if(i<0){tgt.push(y);n++}else if((+tgt[i].ver||1)<y.ver){tgt[i]=y;n++}});coSave(co);pm();msg('Imported '+n+' symbol(s).');render()}catch(x){msg('Could not import: '+e(x.message),true)}};rd.readAsText(f)}
document.addEventListener('change',ev=>{if(ev.target&&ev.target.id==='drLibIn'&&ev.target.files&&ev.target.files[0]){libIn(ev.target.files[0]);ev.target.value=''}});
/* ---------- actions ---------- */
async function act(a,b){const d=DR(),c=CD(),p=a.split(':');if(String(a).startsWith('dx:')&&window.psDraftX&&await psDraftX.act(a,b))return;
 if(a==='close'){dlg().close();return}if(p[0]==='tab'){DS.tab=p[1];if(p[1]!=='issue')DS.hist=null;render();return}
 if(a==='tb'){dlg().close();if(!c.C.on)c.on();titleBlock();return}
 if(a==='t:org'){dlg().close();if(!c.C.on)c.on();setT('dr:org');msg('Tap the point that should be 0,0.');return}
 if(a==='sheetix'||a==='revtab'){dlg().close();if(!c.C.on)c.on();DS.pendMsg=a==='sheetix'?'Tap where the sheet index goes (top left corner).':'Tap where the revision table goes (top left corner).';
  DS.pend=q=>{const h=Math.max(6,Math.min(10,(S.base?S.base.w:2000)/300));if(a==='sheetix'){const L=allSheets().filter(s=>s.rec);addMany(table(q,[h*9,h*28,h*14,h*13,h*5],[['SHEET','TITLE','LEVEL','ISSUE','REV']].concat(L.map(s=>[s.rec.no||'',s.rec.title||'',lvName(s.rec.lv),issN(s.rec.iss),s.rec.revs.length])),h).map(o=>Object.assign(o,{imp:1})))}
   else{const r=shGet();addMany(table(q,[h*5,h*10,h*30,h*13],[['REV','DATE','DESCRIPTION','STATE']].concat(r.revs.map(v=>[v.n,v.dt,v.d,issN(v.st)])),h).map(o=>Object.assign(o,{imp:1})))}msg('Placed.')};c.bar();msg(DS.pendMsg);return}
 if(a==='blank'){dlg().close();await blankSheet(DS.nbs||'36x24',DS.nbv||'0.25');return}
 if(a==='bldadd'){d.bld.push({id:'b'+uid(),name:'Building '+(d.bld.length+1)});pm();render();return}if(p[0]==='bldx'){d.bld.splice(+p[1],1);pm();render();return}
 if(a==='lvadd'){d.lv.push({id:'l'+uid(),name:'Level '+(d.lv.length+1),elev:d.lv.length?'':0,bld:d.bld[0].id});pm();render();return}
 if(p[0]==='lvx'){const id=d.lv[+p[1]].id;d.lv.splice(+p[1],1);Object.values(d.sh).forEach(r=>{if(r.lv===id)r.lv=''});(PM.r3||[]).forEach(r=>{if(r.lv===id)r.lv=''});pm();render();return}
 if(p[0]==='lvfix'){const r=(PM.r3||[])[+p[2]],s=r&&shPeek(r.src.k,r.src.page);if(r&&s){if(p[1]==='sheet')r.lv=s.lv;else s.lv=r.lv;pm()}render();return}
 if(p[0]==='place'){dlg().close();if(!c.C.on)c.on();c.C.sym=p.slice(1).join(':');c.C.symItem='';setT('sym');msg('Tap the plan to place '+e(symNm(c.C.sym))+'. Each one is counted.');return}
 if(a==='newsym'){DS.ed={name:'New symbol',cat:'Power and equipment',lib:'proj',ins:{x:0,y:0},cps:[],at:{},g:[{k:'a0',c:{x:0,y:0},r:1,a0:0,a1:T2,acw:false,full:true}]};DS.edt='line';render();edDraw();return}
 if(p[0]==='edit'){const src=p[1]==='std'?stdDefs().find(x=>x.key===p[2]):allDefs().find(x=>x.lib===p[1]&&x.id===p[2]);if(!src)return;DS.ed=JSON.parse(JSON.stringify(src));delete DS.ed.hist;if(p[1]==='std'||p[1]==='ext'){delete DS.ed.id;DS.ed.ver=0;DS.ed.name=src.name+' (copy)';DS.ed.lib='proj';delete DS.ed.key}DS.edt='line';render();edDraw();return}
 if(p[0]==='edt'){DS.edt=p[1];DS.edp=null;const keep=DS.ed;render();DS.ed=keep;edDraw();return}
 if(a==='edundo'){if(DS.edp)DS.edp=null;else if(DS.ed.g&&DS.ed.g.length)DS.ed.g.pop();edDraw();return}
 if(a==='edx'){DS.ed=null;render();return}
 if(a==='edsave'){const E=DS.ed,lib=E.lib==='co'?'co':'proj',co=coLib(),L=lib==='co'?co:d.lib;const y={id:E.id||('s'+uid()),rotb:E.rotb||'free',sc:+E.sc>0?+E.sc:1,name:String(E.name||'Symbol').slice(0,80),cat:E.cat||'',ver:(+E.ver||0)+1,ins:E.ins||{x:0,y:0},cps:E.cps||[],at:E.at||{},g:E.g||[],t:Date.now()};
  const i=L.findIndex(x=>x.id===y.id);if(i>=0){const old=Object.assign({},L[i]);delete old.hist;y.hist=(L[i].hist||[]).concat([old]).slice(-10);L[i]=y}else L.push(y);if(E.id){const ol=lib==='co'?d.lib:co,j=ol.findIndex(x=>x.id===y.id);if(j>=0)ol.splice(j,1)}coSave(co);pm();DS.ed=null;render();msg('Saved '+e(y.name)+' v'+y.ver+'.');return}
 if(p[0]==='symx'){if(p[1]==='co'){coSave(coLib().filter(x=>x.id!==p[2]))}else{d.lib=d.lib.filter(x=>x.id!==p[2]);pm()}render();return}
 if(a==='libexp'){const j={format:'pullsheet-symbols',v:1,syms:allDefs()};dl(JSON.stringify(j,null,1),'Pullsheet symbols.json','application/json');return}
 if(a==='ckadd'){cks().push({id:uid(),name:'',n:2,size:'12',g:'12',amps:20,pn:(panels()[0]||{}).name||'',no:''});pm();render();return}
 if(p[0]==='ckx'){const id=cks()[+p[1]].id;PM.circuits=cks().filter(x=>x.id!==id);pm();render();return}
 if(p[0]==='hr'){const k=cks()[+p[1]];dlg().close();if(!c.C.on)c.on();c.C.hr.pn=k.pn||'';c.C.hr.ck=String(k.no||'');setT('hr');return}
 if(p[0]==='pick'){const k=cks()[+p[1]];dlg().close();if(!c.C.on)c.on();setT('select');c.ents().forEach(x=>{if(x.cid===k.id)c.C.sel.add(x.id)});c.bar();draw();msg(c.C.sel.size+' device(s) on this page.');return}
 if(p[0]==='pickun'){const f=ckCheck()[+p[1]];dlg().close();if(!c.C.on)c.on();setT('select');(f.un||[]).forEach(o=>{if(o.x.pg===S.page&&o.s.key===S.key)c.C.sel.add(o.x.id)});c.bar();draw();msg(c.C.sel.size+' picked on this page.');return}
 if(a==='pins'){DS.pins=!DS.pins;render();draw();return}
 if(a==='anprev'){const o=Object.assign({start:1,step:2,per:6},DS.an||{});if(!o.pn){msg('Pick a panel first.',true);return}DS.anP=autoPlan(o);if(!DS.anP.length)msg('Pick devices on the plan first (Select tool).',true);render();return}
 if(a==='anapply'){const n=autoApply(Object.assign({start:1,step:2,per:6},DS.an||{}));DS.anP=null;render();msg('Numbered '+n+' circuit(s).');return}
 if(a==='tosched'){DS.schC=[];let n=0;cks().forEach((k,i)=>{const r=toSchedule(k);if(r==='ok')n++;if(r==='conf')DS.schC.push(i)});pm();render();msg('Sent '+n+' circuit(s) to panel schedules.'+(DS.schC.length?' '+DS.schC.length+' need a choice.':''));return}
 if(p[0]==='schf'){toSchedule(cks()[+p[1]],true);DS.schC=(DS.schC||[]).filter(i=>i!==+p[1]);pm();render();return}
 if(a==='schxl'){const C=cks(),D=devAll();xlsxOut([{name:'Circuits',rows:[['Panel','Circuit','Description','Devices','VA','Breaker A','Wire']].concat(C.map(k=>{const ds=D.filter(x=>x.x.cid===k.id);return[k.pn||'',+k.no||k.no||'',k.name||'',ds.length,ds.reduce((a,x)=>a+vaOf(x.x),0),+k.amps||20,k.size||'']})),widths:[10,9,30,9,9,10,8]},{name:'Devices',rows:[['Device','Sheet','Circuit']].concat(D.map(({s,x})=>[symNm(x.s),shLabel(s.rec,s.key,s.page),ckLbl(C.find(k=>k.id===x.cid))])),widths:[30,30,24]}],'Schedules.xlsx');return}
 if(p[0]==='olv'){DS.ol=p[1]==='1';render();return}if(a==='olsvg'){dl(oneLine(DS.ol),DS.ol?'Riser.svg':'One-line.svg','image/svg+xml');return}
 if(p[0]==='sy'){const n=syncApply(p[1],p[2]!=null&&p[1]!=='add'&&p[1]!=='move'&&p[1]!=='back'&&p[1]!=='to2d'?+p[2]:null,p[3]);msg('Updated '+n+'.');render();return}
 if(a==='tkxl'){const by=DS.tkBy||'sheet',R=tkRows(by);xlsxOut([{name:'Takeoff by '+by,rows:[['Group','Item','Qty','Unit']].concat(R.map(r=>[r.g,r.item,r.q,r.u])),widths:[30,40,10,8]}],'Drawing takeoff.xlsx');return}
 if(a==='issue'){const rv=issue(DS.rvd||'',shGet().iss);DS.rvd='';render();msg('Issued revision '+rv.n+' ('+e(issN(rv.st))+').');return}
 if(p[0]==='cmp'){const df=diffRev(p[1]);if(df){DS.cmp={key:S.key+'|'+S.page,d:df};draw()}render();return}if(a==='cmpx'){DS.cmp=null;draw();render();return}
 if(a==='dxf'){const t=dxfRich();if(!t){msg('Nothing on this page to export yet.',true);return}dl(t,fname(S.formName||(S.file&&S.file.name||'').replace(/\.\w+$/,''))+' p'+S.page+'.dxf','application/dxf');return}
 if(a==='pdfset'){b.disabled=true;const old=b.textContent;b.textContent='Making the PDF…';try{const r=await pdfSet();if(r){dl(new Blob([r.bytes],{type:'application/pdf'}),fname((PM.proj&&PM.proj.name)||'Drawing')+' set.pdf');msg('PDF set: '+r.pages+' sheet(s) plus an index.'+(r.skipped?' '+r.skipped+' turned page(s) kept without drawings.':''))}}catch(x){msg('Could not make the PDF: '+e(x.message),true)}finally{b.disabled=false;b.textContent=old}return}}
window.psDraft={GRP3,SYM3,symCat,vaOf,ckLbl,cks,panels,pnBy,devAll,uvPts,lvName,shLabel,issN,ISS,SCL,IN,btn,inp,sel,tbl,dlg,setT,notesLy,pm,dl,fname,xlsxOut,tbVals,ED,near,snapPP,symName:symNm,stdDefs,allDefs,getDef,drawDef,DR,shGet,shPeek,titleBlock,tbRefresh,cloud,cloudPts,table,addMany,syncScan,syncApply,toRoom,toPlan,ckCheck,autoPlan,autoApply,toSchedule,allSheets,tkRows,issue,diffRev,tkDiff,history,oneLine,dxfRich,pdfSet,recPage,blankSheet,mirror,openDlg,render,DS,act,fld,libIn,coLib,inPoly,roomsHere};
})();
/* ===== end Drafting ===== */
