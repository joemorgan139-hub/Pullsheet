/* 066 group hand drawing (beta09q): with several knockouts picked, "Draw the path myself" draws all of them.
   The first pipe is drawn with the arrows; the others (run.fol = lead id) follow it side by side,
   offset at the knockout spacing through every bend. Landing the lead lands the others on the
   nearest open knockouts of the same face. Drawing one of them by itself frees it from the lead. */
(function(){
const P=()=>window.ps3D;
const vN=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},vS=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vA=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vM=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],vL=a=>Math.hypot(a[0],a[1],a[2]);
const rd=p=>p.map(x=>Math.round(x*1000)/1000);
function startPt(ps,A,t){const f=ps.facePt(A,t.af,t.ao,t.adn,t.ad);return ps.OUTF(t.af)?vA(f.p,vM(f.d,6)):f.p}
let busy=false;
function pre(run,lead,src,ps,A){const SL=startPt(ps,A,lead),SR=startPt(ps,A,run);return src.length?ps.offsetPath([SL].concat(src),vS(SR,SL)).pts.slice(1).map(rd):[]}
window.psFollowPts=function(run,r){const ps=P();if(!ps||busy)return;const PEN=ps.PEN;if(PEN&&PEN.id===run.id){delete run.fol;return}
 const lead=r.runs.find(x=>x.id===run.fol);if(!lead||lead.a!==run.a){delete run.fol;return}const A=r.objs.find(o=>o.id===run.a);if(!A)return;
 const landed=lead.bko&&lead.b;if(!landed)lead._lp=(lead.pts||[]).length;const src=landed&&lead._lp!=null?lead.pts.slice(0,lead._lp):(lead.pts||[]);
 run.rt='direct';run.pts=pre(run,lead,src,ps,A);if(landed&&!lead._gl){lead._gl=1;setTimeout(()=>finish(lead),0)}};
function tie(t,o,k){t.rt='direct';t.b=o.id;t.bf=k.f;t.bo=k.o;if(k.f==='top'||k.f==='bottom'){t.bd=k.d;delete t.bdn}else{t.bdn=k.dn;delete t.bd}t.bko=k.id;if(k.con){t.cb=k.con.k;if(k.con.w)t.cbw=k.con.w;else delete t.cbw}}
function perms(a){if(a.length<2)return[a];const o=[];a.forEach((x,i)=>perms(a.slice(0,i).concat(a.slice(i+1))).forEach(q=>o.push([x].concat(q))));return o}
/* the lead landed: land the whole group on the nearest open knockouts of that face, in the order that keeps the pipes from crossing */
function finish(lead){const ps=P(),r=ps.room();delete lead._gl;if(!r||!window.psHand)return;const B=ps.obj(lead.b),k0=B&&(B.kos||[]).find(k=>k.id===lead.bko),A=ps.obj(lead.a);if(!k0||!A)return;
 const F=r.runs.filter(x=>x.fol===lead.id);if(!F.length)return;const G=[lead].concat(F),src=lead.pts.slice(0,lead._lp!=null?lead._lp:lead.pts.length);
 const P0=G.map(t=>t===lead?src.map(p=>p.slice()):pre(t,lead,src,ps,A));
 const used=k=>r.runs.some(x=>!G.includes(x)&&(x.ako===k.id||x.bko===k.id));
 const ks=[k0].concat((B.kos||[]).filter(k=>k!==k0&&k.f===k0.f&&!used(k)).sort((a,b)=>Math.abs((+a.o||0)-(+k0.o||0))-Math.abs((+b.o||0)-(+k0.o||0)))).slice(0,G.length);
 const n=Math.min(G.length,ks.length);busy=true;let best=null;
 try{const save=G.map(t=>JSON.stringify(t));const set=(asg)=>{G.forEach((t,i)=>{Object.assign(t,JSON.parse(save[i]));delete t.fol;const k=asg[i];let pts=P0[i].map(p=>p.slice());if(k){const E=psHand.landPt(B,k,t);if(E){const L=pts.length?pts[pts.length-1]:startPt(ps,A,t),pd=pts.length>1?vN(vS(L,pts[pts.length-2])):null;pts=pts.concat(psHand.sqPath(L,pd,E));tie(t,B,k)}}else{delete t.b;delete t.bko}t.pts=pts;t.rt='direct'})};
  const idx=G.map((_,i)=>i);perms(idx).slice(0,120).forEach(pm=>{const asg=G.map((_,i)=>pm[i]<n?ks[pm[i]]:null);set(asg);let sc=0;try{sc=window.psOfs?psOfs.overlaps(r).filter(o=>G.some(t=>t.id===o.a)&&G.some(t=>t.id===o.b)).length:0}catch(e){}
   G.forEach(t=>{try{sc+=((ps.route(t,r)||{degs:[]}).degs.length)*.01}catch(e){}});if(asg[0]!==k0)sc+=.001;if(!best||sc<best.sc)best={sc,asg}});
  set(best.asg)}catch(e){console.warn(e)}finally{busy=false}
 G.forEach(t=>{delete t._lp});ps.save();ps.scene();ps.side();const left=G.filter(t=>!t.bko).length;
 ps.tip(left?left+' pipe'+(left>1?'s':'')+' had no open knockout on '+(B.name||'that box')+' and end next to the others.':'All '+G.length+' pipes lined up and landed on '+(B.name||'the box')+'.');setTimeout(()=>ps.tip(''),4000)}
/* start: the pen run made while several knockouts are picked becomes the lead, the rest follow it */
const nr0=window.psNewRun;window.psNewRun=function(run,r,pen){const M=window.psKO&&psKO.KOM;const x=nr0?nr0.apply(this,arguments):undefined;
 if(pen&&M&&!run.b&&run.a===M.o&&run.ako===M.ids[0]){const ps=P(),gid='g'+ps.uid();run.grp=gid;let n=1;
  M.ids.slice(1).forEach(id=>{const F=psKO.find(r,id);if(!F||r.runs.some(q=>q.ako===id||q.bko===id))return;const r2={id:ps.uid(),a:run.a,b:null,size:F.k.size,t:run.t,wires:[],rt:'direct',pts:[],fol:run.id,grp:gid};psKO.toRun(r2,F.k);r.runs.push(r2);n++});
  psKO.K.multi=[];if(psKO.clearKOM)psKO.clearKOM();ps.tip('Drawing '+n+' pipes together: pull the arrows for the first, the others follow side by side.');setTimeout(()=>ps.tip(''),4000)}
 return x};
window.psGDraw={finish};
})();
