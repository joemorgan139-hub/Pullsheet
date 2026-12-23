/* ===== Automatic 30° / 45° offsets + pipes can't overlap (beta09o, test copy).
   Offsets: where a run steps over and keeps going the same way (two square 90s making a jog), it is bent as an offset
   with two 30s or two 45s instead. Auto = 30° up to 6", 45° up to 24", bigger jogs stay 90s. Per run (run.ofs:
   'auto'|'30'|'45'; missing = 90s, so old runs don't change). New runs take the choice saved in ps3d:ofs.
   Overlap: pipe-to-pipe touches are found from the bent centerlines (OD/2 each), shown with red tags on the drawing,
   drawing stops a pull short of another pipe, and landing picks a path that doesn't run through one.
   Independently written for Pullsheet from common field bending practice. Hooks: psSoften (032 route), psNewRun,
   psLabX, psNoHit/psHitPath (062). ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id),LS='ps3d:ofs';
const vS=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vA=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vM=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],vL=a=>Math.hypot(a[0],a[1],a[2]),vN=a=>{const l=vL(a)||1;return[a[0]/l,a[1]/l,a[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const MODES=[['auto','Auto 30°/45°'],['30','30°'],['45','45°'],['90','90s only']];
function mode(){const m=localStorage.getItem(LS);return MODES.some(x=>x[0]===m)?m:'auto'}
function setMode(m){localStorage.setItem(LS,m)}
function angFor(m,h){if(m==='30')return 30;if(m==='45')return 45;if(m==='auto')return h<=6.01?30:h<=24.01?45:0;return 0}
/* replace square jogs (u, w, u with w square to u) by an offset bent at the chosen angle; ends stay put */
function soften(p,run,R){const m=run&&run.ofs;if(!m||m==='90'||run.pc||!p||p.length<4)return p;let q=p.map(x=>x.slice());
 for(let i=1;i+2<q.length;i++){const A=q[i-1],B=q[i],C=q[i+1],D=q[i+2],u1=vS(B,A),w=vS(C,B),u2=vS(D,C),l1=vL(u1),h=vL(w),l2=vL(u2);if(l1<.5||h<.25||l2<.5)continue;
  const a=vN(u1),b=vN(u2),c=vN(w);if(dot(a,b)<.999||Math.abs(dot(a,c))>.001)continue;const ang=angFor(m,h);if(!ang)continue;const th=ang*Math.PI/180,run2=h/Math.tan(th),need=(R||5)*Math.tan(th/2)+1;
  /* split the extra travel between the two legs, keeping a straight on each side for the bender */
  const room1=l1-need-(i-1>0?need:0),room2=l2-need-(i+2<q.length-1?need:0);if(room1+room2<run2)continue;let x1=Math.min(room1,run2/2),x2=run2-x1;if(x2>room2){x2=room2;x1=run2-x2}if(x1<0||x2<0)continue;
  q[i]=vA(B,vM(a,-x1));q[i+1]=vA(C,vM(a,x2));i++}
 return q}
window.psSoften=soften;
/* every run's bent centerline as segments, with its pipe radius */
function segsOf(run,r){const ps=P();try{const g=ps.route(run,r);if(!g||!g.pl)return null;return g.pl.map(s=>[s[0],s[1]])}catch(e){return null}}
function rad(run){const s=run.size||'3/4"';return ((window.psCE&&psCE.od)?psCE.od(s,run.t||'EMT'):1)/2}
/* pipe-to-pipe touches (hard only), cached per scene */
let CACHE=null;
function overlaps(r){const ps=P(),key=JSON.stringify(r.runs.map(x=>[x.id,x.a,x.b,x.af,x.bf,x.ao,x.bo,x.ad,x.bd,x.adn,x.bdn,x.e,x.pts,x.rt,x.size,x.t,x.plan&&(x.plan.k||x.plan),x.ofs,x.pcs,x.jogs]))+JSON.stringify(r.objs.map(o=>[o.id,o.x,o.y,o.z,o.w,o.h,o.d,o.rot,o.kos]));
 if(CACHE&&CACHE.key===key)return CACHE.out;const G=r.runs.map(run=>({run,S:segsOf(run,r)||[],R:rad(run)})),out=[];
 for(let i=0;i<G.length;i++)for(let j=i+1;j<G.length;j++){const A=G[i],B=G[j];if(A.run.bk&&A.run.bk===B.run.bk)continue;let best=null;A.S.forEach(s=>B.S.forEach(q=>{const d=psCE.segDist(s[0],s[1],q[0],q[1]);if(!best||d.d<best.d)best={d:d.d,p:d.a}}));if(best&&best.d<A.R+B.R-.05)out.push({a:A.run.id,b:B.run.id,p:best.p,d:best.d-A.R-B.R})}
 CACHE={key,out};return out}
/* how far a straight pull can go before it touches another pipe (null = clear) */
window.psNoHit=(L,v,len,t)=>{const ps=P(),r=ps.room();if(!r||!t)return null;const me=rad(t);let lim=null,who=null;
 r.runs.forEach(x=>{if(x===t||x.id===t.id)return;/* 22q: pipes in the same group follow this one */if(x.fol===t.id||(t.fol&&t.fol===x.id))return;const S=segsOf(x,r);if(!S)return;const need=me+rad(x)+.125;
  S.forEach(s=>{const E=vA(L,vM(v,len)),d=psCE.segDist(L,E,s[0],s[1]);if(d.d>=need)return;/* 22q, Joseph "it's not drawing": already touching where this piece starts (e.g. two pipes from the same spot) never blocks the pull; the overlap warning still shows */if(psCE.segDist(L,vA(L,vM(v,Math.min(len,.5))),s[0],s[1]).d<need)return;/* walk back until clear */let lo=0,hi=len;for(let k=0;k<22;k++){const mid=(lo+hi)/2,dd=psCE.segDist(L,vA(L,vM(v,mid)),s[0],s[1]).d;if(dd>=need)lo=mid;else hi=mid}if(lim==null||lo<lim){lim=lo;who=x}})});
 return lim==null?null:{len:Math.max(0,Math.floor(lim*4)/4),who}};
/* how many other pipes a path (list of points) runs into */
window.psHitPath=(pts,t)=>{const ps=P(),r=ps.room();if(!r||!t||pts.length<2)return 0;const me=rad(t);let n=0;r.runs.forEach(x=>{if(x===t||x.id===t.id)return;const S=segsOf(x,r);if(!S)return;const need=me+rad(x);let hit=false;
 for(let i=1;i<pts.length&&!hit;i++)S.forEach(s=>{if(!hit&&psCE.segDist(pts[i-1],pts[i],s[0],s[1]).d<need-.05)hit=true});if(hit)n++});return n};
/* new runs take the offset choice */
const nr0=window.psNewRun;window.psNewRun=function(run,r){const x=nr0?nr0.apply(this,arguments):undefined;try{const m=mode();if(m!=='90'&&run&&run.ofs==null)run.ofs=m}catch(e){}return x};
/* red tags where pipes touch */
const lb0=window.psLabX;window.psLabX=function(lb,r,V){if(lb0)try{lb0(lb,r,V)}catch(e){}const ps=P(),c=$$('r3c');if(!c||!V||!r||!window.psCE)return;let h='';
 overlaps(r).forEach(o=>{const v=new V.T.Vector3(...o.p).project(V.cam);if(v.z>1)return;const A=r.runs.find(x=>x.id===o.a),B=r.runs.find(x=>x.id===o.b),tg=x=>window.psTag?psTag(x,r):'';h+='<span class="ovlab" style="left:'+((v.x+1)/2*(V.cw||c.clientWidth))+'px;top:'+((1-v.y)/2*(V.ch||c.clientHeight))+'px">⚠ '+ps.esc(tg(A))+' hits '+ps.esc(tg(B))+'</span>'});if(h)lb.insertAdjacentHTML('beforeend',h)};
/* offset choice: buttons at the top of the bend list, and on the drawing bar */
function ofsRow(run){const cur=run?(run.ofs||'90'):mode();return '<div class="ofsrow"><span class="sub">Offsets:</span>'+MODES.map(([k,n])=>'<button data-ofs="'+k+'"'+(k===cur?' class="on"':'')+'>'+n+'</button>').join('')+'</div>'}
const bl=window.psBendList;if(bl&&bl.card){const c0=bl.card;bl.card=function(run,r){const h=c0.apply(this,arguments);if(!run||run.bk)return h;const ov=overlaps(r).filter(o=>o.a===run.id||o.b===run.id),tg=x=>window.psTag?psTag(x,r):'';
 const warn=ov.length?'<p class="ovwarn">⚠ This pipe runs into '+ov.map(o=>P().esc(tg(r.runs.find(x=>x.id===(o.a===run.id?o.b:o.a))))).join(', ')+'. Try another way under Which way, or move it.</p>':'';return h.replace(/^<h3>Bend list<\/h3>/,'<h3>Bend list</h3>'+ofsRow(run)+warn)}}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ofs]');if(!b)return;ev.preventDefault();ev.stopPropagation();const ps=P(),r=ps.room(),m=b.dataset.ofs;setMode(m);
 const run=r&&r.runs.find(x=>x.id===ps.SEL);if(run&&!(ps.TOOL==='pen'&&ps.PEN)){ps.snap();if(m==='90')delete run.ofs;else run.ofs=m;ps.save()}
 else if(ps.PEN){const t=r.runs.find(x=>x.id===ps.PEN.id);if(t){if(m==='90')delete t.ofs;else t.ofs=m}}ps.scene();ps.side()},true);
const css=document.createElement('style');css.textContent='#r3v .ovlab{position:absolute;transform:translate(-50%,-130%);background:#c1121f;color:#fff;font:700 13px system-ui;padding:3px 8px;border-radius:8px;white-space:nowrap;pointer-events:none;z-index:3}#r3v .ofsrow{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}#r3v .ofsrow button{min-height:44px;padding:0 12px;border-radius:10px;border:1px solid #c9ced4;background:#fff;font:700 15px system-ui;cursor:pointer}#r3v .ofsrow button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}#r3v .ovwarn{background:#fde8e8;border:1px solid #c1121f;color:#8a0c16;border-radius:10px;padding:6px 10px;font-weight:700}';document.head.appendChild(css);
window.psOfs={MODES,mode,setMode,soften,overlaps,segsOf,ofsRow,angFor};
})();
