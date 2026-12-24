/* ===== Hand drawing handles + looking under gear (beta09j, test copy).
   Draw it in 3D: the end of the pipe shows arrows for the six ways it can go (press an arrow and pull),
   a ring to turn the last piece, and a dot on each corner to pull that piece longer or shorter.
   Camera: the view can go below the floor to see the bottom of panels and gear; "Look underneath" button.
   Independently written for Pullsheet. Hooks: psPenX (032 penDraw), psPitMin (032 orbit). ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id);
window.psPitMin=-1.45;
const AX=[['right',[1,0,0],0xd6336c],['left',[-1,0,0],0xd6336c],['up',[0,1,0],0x2b8a3e],['down',[0,-1,0],0x2b8a3e],['front',[0,0,1],0x1d6fd6],['back',[0,0,-1],0x1d6fd6]];
const NM={right:'Right',left:'Left',up:'Up',down:'Down',front:'Front',back:'Back'};
const vA=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vM=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],vS=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vL=a=>Math.hypot(a[0],a[1],a[2]),vN=a=>{const l=vL(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
let H=null,SNAP=null,SQT=null;/* handles of the last drawing: {pts, L, s, arrows:[{k,v,tip}], ring:{c,R}, corners:[i]} */
function sz(){const V=P().V;return Math.max(3,Math.min(30,(V&&V.dist||100)*.05))}
function lastPiece(pts){if(pts.length<2)return null;const a=pts[pts.length-2],b=pts[pts.length-1],d=vS(b,a);return{a,b,d,len:vL(d)}}
window.psPenX=(g,pts,PEN,cyl)=>{const ps=P(),T=ps.V.T,L=pts[pts.length-1],s=sz();const sn0=H&&H.snap;H={pts:pts.map(p=>p.slice()),L,s,arrows:[],corners:[],ring:null,snap:sn0,snapShow:PEN.cur&&sn0?sn0.p:null};
 const M=c=>new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95});
 /* the pipe drawn so far: small round marks on each corner */
 pts.forEach((p,i)=>{if(!i)return;const m=new T.Mesh(new T.CylinderGeometry(s*.22,s*.22,s*.22,16),M(i===pts.length-1?0xe8590c:0xf59f00));m.position.set(...p);m.raycast=()=>{};m.renderOrder=9;g.add(m);if(i<pts.length-1)H.corners.push(i)});
 /* six pull arrows at the end */
 /* the arrow under the finger or mouse (or being pulled) lights up yellow and grows; while pulling, the others fade */
 const act=DR&&DR.h&&DR.h.t==='pull'?DR.h.a.k:HOV,pulling=!!(DR&&DR.h&&DR.h.t==='pull'),MA=(c,on)=>{const m=M(on?0xffc800:c);if(act&&!on&&pulling)m.opacity=.3;return m};H.act=act;
 /* 22q, Joseph's recording: no arrow straight back along the last piece (that made 180° bends back into the gear) */const bk=pts.length>1?vN(vS(L,pts[pts.length-2])):null;
 arrowSet(pts).forEach(([k,v,c,nm])=>{if(k==='down'&&L[1]<=-47)return;if(bk&&dot3(v,bk)<-.99)return;const on=k===act,z=on?1.35:1,a=vA(L,vM(v,s*.35)),b=vA(L,vM(v,s*1.15*z)),tip=vA(L,vM(v,s*1.6));
  const sh=cyl(a,b,s*.07*z,MA(c,on));if(on){const mg=M(0xffe066);mg.opacity=.35;cyl(a,b,s*.16*z,mg);if(!pulling){const md=M(0xffc800);md.opacity=.6;cyl(b,vA(L,vM(v,s*6)),s*.025,md)}}const cone=new T.Mesh(new T.CylinderGeometry(0,s*.2*z,s*.45*z,14),MA(c,on));cone.position.set(...vA(L,vM(v,s*(on?1.75:1.37))));cone.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...v));cone.raycast=()=>{};cone.renderOrder=10;g.add(cone);
  H.arrows.push({k,v,tip,nm})});
 /* turn ring around the end of the last level piece */
 const lp=lastPiece(pts);if(lp&&PEN.pts.length&&Math.abs(lp.d[1])<.01*lp.len){const R=s*.95,ring=new T.Mesh(new T.TorusGeometry(R,s*.06,8,48),M(0xe8590c));ring.position.set(...L);ring.rotation.x=Math.PI/2;ring.raycast=()=>{};ring.renderOrder=10;g.add(ring);
  [0,Math.PI].forEach(t=>{const p=vA(L,[Math.cos(t)*R,0,Math.sin(t)*R]),c=new T.Mesh(new T.CylinderGeometry(0,s*.16,s*.34,12),M(0xe8590c));c.position.set(...p);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-Math.sin(t),0,Math.cos(t)));c.raycast=()=>{};c.renderOrder=10;g.add(c)});H.ring={c:L,R}}
 if(H.snapShow){const m=new T.Mesh(new T.CylinderGeometry(s*.3,s*.3,s*.12,20),M(0x2b8a3e));m.position.set(...H.snapShow);m.raycast=()=>{};m.renderOrder=11;g.add(m)}
 const t=target();H.tg=[];cands(t).forEach(({o,k})=>{const E=landPt(o,k,t);if(!E)return;const R=s*.55,ring=new T.Mesh(new T.TorusGeometry(R,s*.08,8,40),M(0x2b8a3e));ring.position.set(...E.at);ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...E.d));ring.raycast=()=>{};ring.renderOrder=10;g.add(ring);
  const c=new T.Mesh(new T.CylinderGeometry(0,s*.22,s*.5,14),M(0x2b8a3e));c.position.set(...vA(E.at,vM(E.d,s*1.1)));c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...vM(E.d,-1)));c.raycast=()=>{};c.renderOrder=10;g.add(c);H.tg.push({o,k,at:E.at})});
 setTimeout(landList,0);
 return true};
function landList(){const ps=P(),rd=$$('penRd');if(!rd||ps.TOOL!=='pen')return;const t=target(),h=t?psLandBtns(t,ps.room()):'';let d=rd.parentNode.querySelector('.pnlandw');if(!d){d=document.createElement('div');d.className='pnlandw';rd.parentNode.insertBefore(d,rd)}if(d.dataset.h!==h){d.dataset.h=h;d.innerHTML=h}}
/* labels on the green targets */
const pl0=window.psLabX;window.psLabX=function(lb,r,V){if(pl0)try{pl0(lb,r,V)}catch(e){}const ps=P();if(!H||!H.tg||ps.TOOL!=='pen'||!ps.PEN)return;const c=$$('r3c');if(!c)return;let h='';H.tg.forEach(x=>{const v=new V.T.Vector3(...x.at).project(V.cam);if(v.z>1)return;h+='<span class="lnlab" style="left:'+((v.x+1)/2*(V.cw||c.clientWidth))+'px;top:'+((1-v.y)/2*(V.ch||c.clientHeight)-26)+'px">Land on '+ps.esc(x.k.n)+'</span>'});if(h)lb.insertAdjacentHTML('beforeend',h)};
/* bend angle while drawing: 90 = square arrows; 45/30/22.5/15/10 = arrows bent that much off the last piece */
const ANGS=[90,45,30,22.5,15,10];
function ang(){const a=+localStorage.getItem('ps3d:penang');return ANGS.includes(a)?a:90}
const vX=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function arrowSet(pts){const A=ang();if(A===90||pts.length<2)return AX.map(([k,v,c])=>[k,v,c,null]);const L=pts[pts.length-1],h=vN(vS(L,pts[pts.length-2]));
 let up=Math.abs(h[1])>.9?[0,0,-1]:[0,1,0];up=vN(vS(up,vM(h,dot3(up,h))));const rt=Math.abs(h[1])>.9?[1,0,0]:vN(vX(h,up)),t=A*Math.PI/180,c=Math.cos(t),sn=Math.sin(t),mk=u=>vN(vA(vM(h,c),vM(u,sn)));const ud=Math.abs(h[1])>.9;
 return [['ahead',h,0xe8590c,'Straight on'],['up',mk(up),0x2b8a3e,(ud?'Back ':'Up ')+A+'°'],['down',mk(vM(up,-1)),0x2b8a3e,(ud?'Front ':'Down ')+A+'°'],['right',mk(rt),0xd6336c,'Right '+A+'°'],['left',mk(vM(rt,-1)),0xd6336c,'Left '+A+'°']]}
const dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
/* screen position of a room point */
function scr(p,cv){const V=P().V,b=cv.getBoundingClientRect(),v=new V.T.Vector3(...p).project(V.cam);return v.z>1?null:[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]}
function hit(ev,cv){if(!H)return null;let best=null;const take=(d,o)=>{if(d<=26&&(!best||d<best.d))best=Object.assign({d},o)};
 H.arrows.forEach(a=>{const q=scr(a.tip,cv);if(q)take(Math.hypot(q[0]-ev.clientX,q[1]-ev.clientY),{t:'pull',a})});
 H.corners.forEach(i=>{const q=scr(H.pts[i],cv);if(q)take(Math.hypot(q[0]-ev.clientX,q[1]-ev.clientY)+2,{t:'corner',i})});
 if(H.ring){for(let k=0;k<32;k++){const t=k/32*Math.PI*2,q=scr(vA(H.ring.c,[Math.cos(t)*H.ring.R,0,Math.sin(t)*H.ring.R]),cv);if(q)take(Math.hypot(q[0]-ev.clientX,q[1]-ev.clientY)+4,{t:'turn'})}}
 if(!best){const ps=P(),r=ps.room(),t=target();if(r&&t&&window.psKO)r.objs.forEach(o=>(o.kos||[]).forEach(k=>{if(t.ako===k.id)return;const E=landPt(o,k,t);if(!E)return;const q=scr(E.at,cv);if(q){const d=Math.hypot(q[0]-ev.clientX,q[1]-ev.clientY);if(d<=24&&(!best||d<best.d))best={d,t:'land',o,k}}}))}
 return best}
/* where a run being drawn lands on a knockout: the connector's outlet (flex 45/90 on a flex run) or the knockout */
/* auto lock-in: a pull that ends within 12" of an open knockout or connector lines up and lands on it */
function lockOn(){return localStorage.getItem('ps3d:autolock')!=='0'}
function lockNear(p){if(!lockOn()||!p)return null;const t=target();if(!t||P().PEN.kind==='bank')return null;let best=null;cands(t).forEach(c=>{const E=landPt(c.o,c.k,t);if(!E)return;const w=vS(p,E.p),al=w[0]*E.d[0]+w[1]*E.d[1]+w[2]*E.d[2],lat=vL(vS(w,vM(E.d,al))),d=Math.min(vL(w),al>=0&&al<=120&&lat<=3?lat:1e9);if(d<=12&&(!best||d<best.d))best={o:c.o,k:c.k,d}});return best}
function landPt(o,k,t){const ps=P(),r=ps.room(),fx=t.t==='FMC'||t.t==='LFMC';
 if(k.con&&(k.con.k==='90'||k.con.k==='45')&&window.psFit){const G=psFit.geo(psKO.fakeRun(o,k),r,'a');if(G&&G.out){if(fx)return{p:G.out,d:G.od,at:G.out,con:1};return{p:G.E.q.p,d:G.E.q.d,at:G.out,flexOnly:1}}}
 const q=psKO.kPt(o,k);return{p:q.p,d:q.d,at:q.p}}
/* finish the drawing on that knockout, lining up with square bends */
function sqPath(L,prevD,E){const d=E.d,E2=vA(E.p,vM(d,6));
 /* try the axis orders that end coming straight in; skip any that doubles back; fewest bends wins */
 const fa=Math.abs(d[1])>.9?1:Math.abs(d[0])>.5?0:2,oth=[0,1,2].filter(x=>x!==fa);let best=null;
 [[oth[0],oth[1],fa],[oth[1],oth[0],fa]].forEach(ord=>{const P=[];let c=L.slice();ord.forEach(ax=>{if(Math.abs(c[ax]-E2[ax])>.25){c=c.slice();c[ax]=E2[ax];P.push(c)}});
  let pd=prevD,rev=0,bends=0;let q0=L;P.concat([E.p]).forEach(q=>{const v=vN(vS(q,q0));if(pd){const x=pd[0]*v[0]+pd[1]*v[1]+pd[2]*v[2];if(x<-.99)rev++;else if(x<.99)bends++}pd=v;q0=q});
  const hp=window.psHitPath?psHitPath([L].concat(P,[E.p]),SQT||target()):0,sc=rev*100+hp*50+bends;if(!best||sc<best.sc)best={sc,P}});
 const out=[];let last=L;best.P.forEach(q=>{if(vL(vS(q,last))>.25){out.push(q.map(x=>Math.round(x*1000)/1000));last=q}});return out}
function tie(t,o,k){t.rt='direct';t.b=o.id;t.bf=k.f;t.bo=k.o;if(k.f==='top'||k.f==='bottom'){t.bd=k.d;delete t.bdn}else{t.bdn=k.dn;delete t.bd}t.bko=k.id;if(k.con){t.cb=k.con.k;if(k.con.w)t.cbw=k.con.w;else delete t.cbw}}
function land(o,k){const ps=P(),PEN=ps.PEN,t=target(),r=ps.room();if(!PEN||!t||!H)return;const E=landPt(o,k,t);if(!E)return;const L=H.L,prevD=H.pts.length>1?vN(vS(L,H.pts[H.pts.length-2])):null;
 sqPath(L,prevD,E).forEach(q=>PEN.pts.push(q));t.pts=PEN.pts.map(p=>p.slice());tie(t,o,k);
 ps.penDone();if(E.flexOnly){ps.tip(k.n+' has a flex connector; this run is '+(t.t||'EMT')+', so it lands on the knockout.');setTimeout(()=>ps.tip(''),4000)}}
function cands(t){const ps=P(),r=ps.room(),out=[];if(!r||!t||!window.psKO)return out;r.objs.forEach(o=>{if(o.id===t.a)return;(o.kos||[]).forEach(k=>{if(t.ako===k.id)return;if(r.runs.some(x=>x!==t&&(x.ako===k.id||x.bko===k.id)))return;out.push({o,k})})});return out}
/* piece-by-piece run: line up from the last piece and land on a knockout (turns it into a drawn path) */
function landRun(t,o,k){const ps=P(),r=ps.room();let pts=(t.pts||[]).map(p=>p.slice());if(!pts.length){try{const G=ps.route(t,r);pts=G.pts||[]}catch(e){}}if(pts.length<1)return false;const E=landPt(o,k,t);if(!E)return false;
 ps.snap();const L=pts[pts.length-1],prevD=pts.length>1?vN(vS(L,pts[pts.length-2])):null;SQT=t;try{pts=pts.concat(sqPath(L,prevD,E))}finally{SQT=null}t.pts=pts;delete t.pc;delete t.pcs;tie(t,o,k);ps.save();ps.scene();ps.side();ps.tip('Lined up and landed on '+k.n+' of '+(o.name||'the box')+'.');setTimeout(()=>ps.tip(''),3500);return true}
function lbl(o,k){return k.n+' on '+(o.name||'box')+(k.con&&window.psKO?' ('+psKO.conName(k.con)+')':'')}
window.psLandBtns=(run,r)=>{const C=cands(run);if(!C.length)return '';return '<div class="r3card pnland" style="cursor:default"><b>Line it up and land</b><p class="sub">Tap where this run ends. It bends square from the last piece and lands on that knockout or connector.</p><div class="r3row" style="flex-wrap:wrap">'+C.map(c=>'<button data-hland="'+c.o.id+':'+c.k.id+'" class="lb">⊕ '+P().esc(lbl(c.o,c.k))+'</button>').join('')+'</div></div>'};
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-hland]');if(!b)return;ev.preventDefault();ev.stopPropagation();const ps=P(),r=ps.room(),[oid,kid]=b.dataset.hland.split(':'),o=ps.obj(oid),k=o&&(o.kos||[]).find(x=>x.id===kid);if(!k)return;
 if(ps.TOOL==='pen'&&ps.PEN){land(o,k);ps.scene();ps.side();return}const t=r.runs.find(x=>x.id===ps.SEL);if(t)landRun(t,o,k)},true);
function target(){const ps=P(),PEN=ps.PEN,r=ps.room();if(!PEN||!r)return null;return PEN.kind==='bank'?ps.banks(r).find(b=>b.id===PEN.id):r.runs.find(x=>x.id===PEN.id)}
function write(){const ps=P(),PEN=ps.PEN,t=target();if(!t)return;t.pts=PEN.pts.map(p=>p.slice());t.rt='direct'}
/* snap points along the pull: walls (pipe on 1-5/8" strut), ceiling, tops and sides of gear and strut,
   and lining up with a green target so the next bend comes in square */
function odOf(t){const ps=P(),size=(t&&t.size)||'3/4"';return (window.psCE&&psCE.od)?psCE.od(size,(t&&t.t)||'EMT'):((ps.OD||{})[size]||1)}
function snapLen(L,v,raw,cv){const ps=P(),r=ps.room(),t=target();if(!r)return null;if(Math.max(Math.abs(v[0]),Math.abs(v[1]),Math.abs(v[2]))<.999)return null;const od=odOf(t),ax=Math.abs(v[0])>.5?0:Math.abs(v[1])>.5?1:2,sg=v[ax]>0?1:-1,C=[];
 const add=(coord,why)=>{const l=(coord-L[ax])*sg;if(l>1)C.push({len:l,why})};
 if(ax===1){add(r.h-1.625-od/2,'on strut at the ceiling');add(r.h-od/2-.5,'at the ceiling')}
 else{const poly=Array.isArray(r.pts)&&r.pts.length>=3?r.pts:[[0,0],[r.w,0],[r.w,r.l],[0,r.l]];const dx=ax===0?sg:0,dz=ax===2?sg:0;let best=null;
  for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ex=b[0]-a[0],ez=b[1]-a[1],den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;const wx=a[0]-L[0],wz=a[1]-L[2],tt=(wx*ez-wz*ex)/den,u=(wx*dz-wz*dx)/den;if(tt>0&&u>=-1e-6&&u<=1+1e-6&&(best==null||tt<best))best=tt}
  if(best!=null){[[best-1.625-od/2,'on 1-5/8" strut at the wall'],[best-od/2-.25,'tight to the wall']].forEach(([l,w])=>{if(l>1)C.push({len:l,why:w})})}}
 r.objs.forEach(o=>{if(t&&(o.id===t.a))return;const X=ps.axes(o);if(!X)return;const ty=(ps.TYPES[o.type]||{});if(ty.foreign)return;
  if(ax===1){add(o.y+o.h+od/2,(o.name||ty.n||'gear')+' top');add(o.y-od/2,'under '+(o.name||ty.n||'gear'))}
  else{const hw=Math.abs(X.Rt[ax])*o.w/2+Math.abs(X.F[ax])*o.d/2,c=ax===0?o.x:o.z;add(c,'center of '+(o.name||ty.n||'gear'));add(c-hw-od/2,'side of '+(o.name||ty.n||'gear'));add(c+hw+od/2,'side of '+(o.name||ty.n||'gear'))}});
 cands(t).forEach(({o,k})=>{const E=landPt(o,k,t);if(!E)return;add(E.at[ax],'lines up with '+k.n+' on '+(o.name||'box'))});
 const tol=Math.max(1,sz()*.18);let pick=null;C.forEach(c=>{if(!c.why)return;const d=Math.abs(c.len-raw);if(d<=tol&&(!pick||d<pick.d))pick={d,len:Math.round(c.len*1000)/1000,why:c.why}});return pick}
/* pixels per inch along a room direction at a point */
function pxPer(p,v,cv){const a=scr(p,cv),b=scr(vA(p,vM(v,12)),cv);if(!a||!b)return null;return[(b[0]-a[0])/12,(b[1]-a[1])/12]}
function along(D,p,v,cv){const k=pxPer(p,v,cv);if(!k)return 0;const kk=k[0]*k[0]+k[1]*k[1];return kk<1e-6?0:(D[0]*k[0]+D[1]*k[1])/kk}
const r2=x=>Math.round(x*2)/2;
/* how far along the line p + t*v the mouse ray passes closest (exact, works in any view) */
function onLine(ev,cv,p,v){const V=P().V,T=V.T,b=cv.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1),V.cam);
 const o=rc.ray.origin,w=rc.ray.direction,u=new T.Vector3(...v),r=new T.Vector3(p[0]-o.x,p[1]-o.y,p[2]-o.z),a=u.dot(u),bb=u.dot(w),c=w.dot(w),d=u.dot(r),e=w.dot(r),den=a*c-bb*bb;if(Math.abs(den)<1e-6)return null;return (bb*e-c*d)/den}
let DR=null,HOV=null;
function cvOf(ev){const t=ev.target;return t&&t.tagName==='CANVAS'&&t.id==='r3c'?t:null}
addEventListener('pointerdown',ev=>{const ps=P();if(!ps||ps.TOOL!=='pen'||!ps.PEN||DR)return;const cv=cvOf(ev);if(!cv||ev.button>0||ev.shiftKey||ev.altKey)return;const h=hit(ev,cv);if(!h)return;ev.stopPropagation();ev.preventDefault();try{cv.setPointerCapture(ev.pointerId)}catch(x){}
 DR={id:ev.pointerId,cv,h,x:ev.clientX,y:ev.clientY,pts0:ps.PEN.pts.map(p=>p.slice())};if(h.t==='pull'){const el=$$('penRd');if(el)el.textContent=(h.a.nm||NM[h.a.k])+': pull to lay pipe this way';ps.scene()}},true);
addEventListener('pointermove',ev=>{if(DR||ev.pointerType==='touch')return;const ps=P();if(!ps||ps.TOOL!=='pen'||!ps.PEN||!H){if(HOV){HOV=null}return}const cv=cvOf(ev);let k=null;if(cv){const h=hit(ev,cv);if(h&&h.t==='pull')k=h.a.k}if(k!==HOV){HOV=k;cv&&(cv.style.cursor='');/* 22q: the crosshair stays; the lit arrow shows what you will pull */const el=$$('penRd');if(el&&k){const a=H.arrows.find(x=>x.k===k);el.textContent=(a&&(a.nm||NM[k])||k)+': press and pull to lay pipe this way'}ps.scene()}},true);
addEventListener('pointermove',ev=>{if(!DR||ev.pointerId!==DR.id)return;ev.stopPropagation();const ps=P(),PEN=ps.PEN;if(!PEN){DR=null;return}const D=[ev.clientX-DR.x,ev.clientY-DR.y],h=DR.h;if(Math.hypot(D[0],D[1])<3)return;DR.moved=true;if(h.t==='land')return;
 const say=t=>{const el=$$('penRd');if(el)el.textContent=t};
 if(h.t==='pull'){const L=H.L,t0=DR.t0!=null?DR.t0:(DR.t0=onLine({clientX:DR.x,clientY:DR.y},DR.cv,L,h.a.v)),t1=onLine(ev,DR.cv,L,h.a.v),raw=Math.max(0,t1!=null&&t0!=null?t1-t0:along(D,L,h.a.v,DR.cv)),sn=window.psSnapOff?null:snapLen(L,h.a.v,raw,DR.cv);let len=sn?sn.len:Math.max(0,r2(raw));let hit=null;if(window.psNoHit){hit=psNoHit(L,h.a.v,len,target());if(hit){len=hit.len;H.snap=null}}if(len<.5){PEN.cur=null;H.snap=null;ps.scene();return}let c=vA(L,vM(h.a.v,len));c[1]=Math.max(-48,Math.min(ps.room().h-1,c[1]));const angled=Math.max(Math.abs(h.a.v[0]),Math.abs(h.a.v[1]),Math.abs(h.a.v[2]))<.999;if(angled&&!sn){len=Math.round(len*4)/4;c=vA(L,vM(h.a.v,len));c[1]=Math.max(-48,Math.min(ps.room().h-1,c[1]))}PEN.cur=sn||angled?c.map(x=>Math.round(x*1000)/1000):c.map(r2);H.snap=sn&&!hit?{p:PEN.cur.slice(),why:sn.why}:null;const LK=lockNear(PEN.cur);say((h.a.nm||NM[h.a.k])+' '+ps.ftin(len)+' · height '+ps.ftin(PEN.cur[1])+(LK?' · let go to lock on '+LK.k.n:hit?' · stops before '+(window.psTag?psTag(hit.who,ps.room()):'a pipe')+' (would hit it)':sn?' · ✓ '+sn.why:''));ps.scene();return}
 if(h.t==='corner'){const i=h.i,P0=DR.pts0,prev=i>1?P0[i-2]:H.pts[0],u=vN(vS(P0[i-1],prev)),len0=vL(vS(P0[i-1],prev)),c0=DR.t0!=null?DR.t0:(DR.t0=onLine({clientX:DR.x,clientY:DR.y},DR.cv,P0[i-1],u)),c1=onLine(ev,DR.cv,P0[i-1],u),dl=r2(c1!=null&&c0!=null?c1-c0:along(D,P0[i-1],u,DR.cv)),nl=Math.max(1,len0+dl),sh=vM(u,nl-len0);
  for(let j=i-1;j<P0.length;j++)PEN.pts[j]=vA(P0[j],sh).map(r2);write();say('That piece is now '+ps.ftin(nl)+' long');ps.scene();return}
 if(h.t==='turn'){const V=ps.V,T=V.T,b=DR.cv.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1),V.cam);
  const P0=DR.pts0,n=P0.length,A=n>1?P0[n-2]:H.pts[0],B=P0[n-1],len=vL(vS(B,A)),pl=new T.Plane(new T.Vector3(0,1,0),-B[1]),q=new T.Vector3();if(!rc.ray.intersectPlane(pl,q))return;
  let ang=Math.atan2(q.z-A[2],q.x-A[0]);const step=PEN.free?Math.PI/12:Math.PI/2;ang=Math.round(ang/step)*step;const nb=[A[0]+Math.cos(ang)*len,B[1],A[2]+Math.sin(ang)*len].map(r2);PEN.pts[n-1]=nb;write();
  say('Turned to '+Math.round(((-ang*180/Math.PI)%360+360)%360)+'°'+(PEN.free?'':' (90s only: tap Any angle for 15° steps)'));ps.scene()}},true);
function end(ev){if(!DR||ev.pointerId!==DR.id)return;ev.stopPropagation();const ps=P(),PEN=ps.PEN,h=DR.h,moved=DR.moved;DR=null;if(ev.pointerType==='touch')HOV=null;if(!PEN)return;if(h.t==='land'){if(!moved)land(h.o,h.k);return}
 /* 22s: tap a corner dot (no drag) = delete that point; the pipe goes straight from the point before to the point after */
 if(h.t==='corner'&&!moved){const j=h.i-1;if(j>=0&&j<PEN.pts.length-1){PEN.pts.splice(j,1);write();ps.tip('Point removed: the pipe now goes straight to the next point.');setTimeout(()=>ps.tip(''),3000)}ps.scene();ps.side();return}
 if(h.t==='pull'&&PEN.cur){const LK=lockNear(PEN.cur);ps.penAdd(PEN.cur);PEN.cur=null;if(LK){H&&(H.L=PEN.pts[PEN.pts.length-1],H.pts=[H.pts[0]].concat(PEN.pts));land(LK.o,LK.k);ps.tip('Locked on '+LK.k.n+' of '+(LK.o.name||'the box')+'.');setTimeout(()=>ps.tip(''),3000);ps.scene();ps.side();return}}else if(!moved&&h.t==='pull'){const el=$$('penLen'),x=el&&ps.parseIn(ps.ftNum(el.value),null);if(x>0){ps.penAdd(vA(H.L,vM(h.a.v,x)).map(v=>Math.round(v*1000)/1000))}else ps.tip('Press the arrow and pull, or type a length first.')}
 ps.scene();ps.side()}
addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true);
/* the drawing card: say what the arrows do */
const css=document.createElement('style');css.textContent='#r3v .lnlab{position:absolute;transform:translate(-50%,-100%);background:#2b8a3e;color:#fff;font:700 13px system-ui;padding:3px 8px;border-radius:8px;white-space:nowrap;pointer-events:none}#r3v .pnland{border-color:#2b8a3e;background:#ebfbee}#r3v .pnland .lb{border-color:#2b8a3e;color:#1b5e20;font-weight:700;min-height:48px}#r3v .pnhelp{background:#fff7ed;border:1px solid #f0812f;border-radius:10px;padding:6px 10px;margin:6px 0;font-size:14px}';document.head.appendChild(css);
const help='<details class="pnhelp"><summary><b>How to draw</b> (arrows, ring, dots, green targets)</summary><p style="margin:6px 0 0"><b>Arrows:</b> press one at the end of the pipe and pull that way. <b>Ring:</b> pull it around to turn the last piece. <b>Dots:</b> pull a corner to make that piece longer or shorter, or tap one to delete that point. Tap an arrow after typing a length to go that far. <b>Finish:</b> tap a green target (or its button below) and the run lines up and lands on it. To turn the view: right-drag or Alt-drag, or the turn buttons.</p></details>';
new MutationObserver(()=>{const ps=P();if(!ps||ps.TOOL!=='pen')return;const rd=$$('penRd');if(rd&&!rd.parentNode.querySelector('.pnhelp'))rd.insertAdjacentHTML('beforebegin',help);if(rd)[...rd.parentNode.querySelectorAll(':scope > p.sub')].forEach(x=>{if(/Drag from anywhere/.test(x.textContent))x.style.display='none'})}).observe(document.documentElement,{childList:true,subtree:true});
/* look underneath the picked gear */
window.psLookUnder=o=>{const ps=P(),V=ps.V;if(!V||!o)return;V.tgt.set(o.x,o.y,o.z);V.pit=-.55;V.dist=Math.max(40,Math.min(160,Math.max(o.w,o.h,o.d)*2.2));ps.draw3()};
/* turn buttons while drawing or running conduit */
const tcss=document.createElement('style');tcss.textContent='#r3turn{position:absolute;right:14px;bottom:14px;z-index:6;display:none;grid-template-columns:repeat(3,52px);gap:6px;background:rgba(255,255,255,.92);border:1px solid #c9ced4;border-radius:14px;padding:8px;box-shadow:0 4px 14px rgba(0,0,0,.15)}#r3turn button{height:52px;border-radius:10px;border:1px solid #c9ced4;background:#fff;font:700 22px system-ui;cursor:pointer}#r3turn .lb{grid-column:1/4;text-align:center;font:700 12px system-ui;color:#495057}';document.head.appendChild(tcss);
function turnBox(){const cv=$$('r3c');if(!cv||!cv.parentNode)return null;let d=$$('r3turn');if(!d||d.parentNode!==cv.parentNode){if(d&&d.parentNode)d.parentNode.removeChild(d);d=document.createElement('div');d.id='r3turn';
 d.innerHTML='<div class="lb">Turn the view</div><span></span><button data-turn="up" title="Look from higher">▲</button><span></span><button data-turn="l" title="Turn left">⟲</button><button data-turn="r0" title="Back to the start view" style="font-size:14px">3D</button><button data-turn="r" title="Turn right">⟳</button><span></span><button data-turn="dn" title="Look from lower">▼</button><span></span>';
 if(getComputedStyle(cv.parentNode).position==='static')cv.parentNode.style.position='relative';cv.parentNode.appendChild(d)}return d}
setInterval(()=>{const ps=P();if(!ps||!$$('r3c'))return;const run=ps.room&&ps.room()&&ps.room().runs.find(x=>x.id===ps.SEL),on=!!(ps.TOOL||(run&&run.pc));const d=turnBox();if(d)d.style.display=on?'grid':'none'},300);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-turn]');if(!b)return;ev.preventDefault();ev.stopPropagation();const ps=P(),V=ps.V;if(!V)return;const a=b.dataset.turn;
 if(a==='l')V.yaw-=Math.PI/12;else if(a==='r')V.yaw+=Math.PI/12;else if(a==='up')V.pit=Math.min(1.55,V.pit+.15);else if(a==='dn')V.pit=Math.max(window.psPitMin,V.pit-.15);else{V.yaw=-.7;V.pit=.6}ps.draw3()},true);
const dcss=document.createElement('style');dcss.textContent='#r3draw{position:absolute;left:14px;bottom:14px;z-index:7;display:none;gap:8px;background:rgba(255,255,255,.95);border:1px solid #c9ced4;border-radius:14px;padding:8px;box-shadow:0 4px 14px rgba(0,0,0,.18)}#r3draw button{min-height:56px;padding:0 18px;border-radius:12px;border:1px solid #c9ced4;background:#fff;font:700 17px system-ui;cursor:pointer;white-space:nowrap}#r3draw .ok{background:#2b8a3e;color:#fff;border-color:#1b5e20}#r3draw .dn{background:#1d6fd6;color:#fff;border-color:#1557a8}#r3v.r3drawing .r3add{display:none!important}';document.head.appendChild(dcss);
function drawBar(){const cv=$$('r3c');if(!cv||!cv.parentNode)return null;let d=$$('r3draw');if(!d||d.parentNode!==cv.parentNode){if(d&&d.parentNode)d.parentNode.removeChild(d);d=document.createElement('div');d.id='r3draw';cv.parentNode.appendChild(d)}return d}
setInterval(()=>{const ps=P();if(!ps||!$$('r3c'))return;const d=drawBar();if(!d)return;const on=ps.TOOL==='pen'&&!!ps.PEN;d.style.display=on?'flex':'none';const v=$$('r3v');if(v)v.classList.toggle('r3drawing',on);if(!on){d.dataset.h='';d.dataset.tc='';return}if(!d.dataset.tc){d.dataset.tc=1;ps.tip('')}
 const t=target(),C=cands(t),n=ps.PEN.pts.length,hint=n?'Pull another arrow, or land on a green target.':'Pull an arrow at the end of the pipe.';
 const AG='<span class="angb"><span class="al">Bend</span>'+ANGS.map(a=>'<button data-hang="'+a+'"'+(ang()===a?' class="on"':'')+'>'+a+'°</button>').join('')+'</span>';
 const h=AG+'<button data-hd="undo"'+(n?'':' disabled')+'>↶ Undo last</button>'+(C.length===1?'<button class="ok" data-hland="'+C[0].o.id+':'+C[0].k.id+'">⊕ Land on '+P().esc(C[0].k.n)+'</button>':C.length>1?'<button class="ok" data-hd="landlist">⊕ Land on…</button>':'')+'<button data-hlock class="'+(lockOn()?'on':'')+'" title="Lands by itself when you let go within 12 inches of an open knockout, or right in line over it">'+(lockOn()?'🔒 Auto lock: on':'Auto lock: off')+'</button><button class="dn" data-hd="done">Done</button>';
 if(d.dataset.h!==h){d.dataset.h=h;d.innerHTML=h}},250);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-hd]');if(!b)return;ev.preventDefault();ev.stopPropagation();const ps=P(),v=$$('r3v'),cl=sel=>{const x=v&&v.querySelector(sel);if(x)x.click()};const a=b.dataset.hd;
 if(a==='undo')cl('[data-r3a="pundo"]');else if(a==='done')cl('[data-r3a="pend"]');else if(a==='landlist'){const x=v&&v.querySelector('.pnland');if(x){x.scrollIntoView({block:'center'});x.style.outline='3px solid #2b8a3e';setTimeout(()=>x.style.outline='',1200)}}},true);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-hlock]');if(!b)return;ev.preventDefault();ev.stopPropagation();localStorage.setItem('ps3d:autolock',lockOn()?'0':'1');P().tip(lockOn()?'Auto lock on: pull near a knockout and let go, it lines up and lands.':'Auto lock off: use Land on to finish.');setTimeout(()=>P().tip(''),2500)},true);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-hang]');if(!b)return;ev.preventDefault();ev.stopPropagation();localStorage.setItem('ps3d:penang',b.dataset.hang);const ps=P();ps.tip(+b.dataset.hang===90?'Square bends: arrows go straight up, down and across.':'Arrows now bend '+b.dataset.hang+'° off the last piece. Pull one.');setTimeout(()=>ps.tip(''),2500);ps.scene()},true);
const acss=document.createElement('style');acss.textContent='#r3draw{flex-wrap:wrap;max-width:calc(100% - 200px)}#r3draw .angb{display:flex;gap:4px;align-items:center;flex-basis:100%}#r3draw .angb .al{font:700 13px system-ui;color:#495057;margin-right:4px}#r3draw .angb button{min-height:48px;padding:0 10px;font-size:15px}#r3draw [data-hlock].on{background:#e6f4ea;border-color:#2b8a3e;color:#1e6b30}#r3draw .angb button.on{background:#e8590c;color:#fff;border-color:#b54708}';document.head.appendChild(acss);
window.psHand={ang,arrowSet,snapLen,get H(){return H},hit,land,landPt,landRun,cands,sqPath};
})();
