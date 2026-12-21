/* ===== Hand drawing handles + looking under gear (beta09j, test copy).
   Draw it in 3D: the end of the pipe shows arrows for the six ways it can go (press an arrow and pull),
   a ring to turn the last piece, and a dot on each corner to pull that piece longer or shorter.
   Camera: the view can go below the floor to see the bottom of panels and gear; "Look underneath" button.
   Independently written for Pullsheet. Hooks: psPenX (032 penDraw), psPitMin (032 orbit). ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id);
window.psPitMin=-1.45;
const AX=[['right',[1,0,0],0xd6336c],['left',[-1,0,0],0xd6336c],['up',[0,1,0],0x2b8a3e],['down',[0,-1,0],0x2b8a3e],['front',[0,0,1],0x1d6fd6],['back',[0,0,-1],0x1d6fd6]];
const NM={right:'Toward the right wall',left:'Toward the left wall',up:'Up',down:'Down',front:'Toward the front',back:'Toward the back wall'};
const vA=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vM=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],vS=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vL=a=>Math.hypot(a[0],a[1],a[2]),vN=a=>{const l=vL(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
let H=null;/* handles of the last drawing: {pts, L, s, arrows:[{k,v,tip}], ring:{c,R}, corners:[i]} */
function sz(){const V=P().V;return Math.max(3,Math.min(30,(V&&V.dist||100)*.05))}
function lastPiece(pts){if(pts.length<2)return null;const a=pts[pts.length-2],b=pts[pts.length-1],d=vS(b,a);return{a,b,d,len:vL(d)}}
window.psPenX=(g,pts,PEN,cyl)=>{const ps=P(),T=ps.V.T,L=pts[pts.length-1],s=sz();H={pts:pts.map(p=>p.slice()),L,s,arrows:[],corners:[],ring:null};
 const M=c=>new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95});
 /* the pipe drawn so far: small round marks on each corner */
 pts.forEach((p,i)=>{if(!i)return;const m=new T.Mesh(new T.CylinderGeometry(s*.22,s*.22,s*.22,16),M(i===pts.length-1?0xe8590c:0xf59f00));m.position.set(...p);m.raycast=()=>{};m.renderOrder=9;g.add(m);if(i<pts.length-1)H.corners.push(i)});
 /* six pull arrows at the end */
 AX.forEach(([k,v,c])=>{if(k==='down'&&L[1]<=-47)return;const a=vA(L,vM(v,s*.35)),b=vA(L,vM(v,s*1.15)),tip=vA(L,vM(v,s*1.6));
  const sh=cyl(a,b,s*.07,M(c));const cone=new T.Mesh(new T.CylinderGeometry(0,s*.2,s*.45,14),M(c));cone.position.set(...vA(L,vM(v,s*1.37)));cone.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...v));cone.raycast=()=>{};cone.renderOrder=10;g.add(cone);
  H.arrows.push({k,v,tip})});
 /* turn ring around the end of the last level piece */
 const lp=lastPiece(pts);if(lp&&PEN.pts.length&&Math.abs(lp.d[1])<.01*lp.len){const R=s*.95,ring=new T.Mesh(new T.TorusGeometry(R,s*.06,8,48),M(0xe8590c));ring.position.set(...L);ring.rotation.x=Math.PI/2;ring.raycast=()=>{};ring.renderOrder=10;g.add(ring);
  [0,Math.PI].forEach(t=>{const p=vA(L,[Math.cos(t)*R,0,Math.sin(t)*R]),c=new T.Mesh(new T.CylinderGeometry(0,s*.16,s*.34,12),M(0xe8590c));c.position.set(...p);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-Math.sin(t),0,Math.cos(t)));c.raycast=()=>{};c.renderOrder=10;g.add(c)});H.ring={c:L,R}}
 return true};
/* screen position of a room point */
function scr(p,cv){const V=P().V,b=cv.getBoundingClientRect(),v=new V.T.Vector3(...p).project(V.cam);return v.z>1?null:[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]}
function hit(ev,cv){if(!H)return null;let best=null;const take=(d,o)=>{if(d<=26&&(!best||d<best.d))best=Object.assign({d},o)};
 H.arrows.forEach(a=>{const q=scr(a.tip,cv);if(q)take(Math.hypot(q[0]-ev.clientX,q[1]-ev.clientY),{t:'pull',a})});
 H.corners.forEach(i=>{const q=scr(H.pts[i],cv);if(q)take(Math.hypot(q[0]-ev.clientX,q[1]-ev.clientY)+2,{t:'corner',i})});
 if(H.ring){for(let k=0;k<32;k++){const t=k/32*Math.PI*2,q=scr(vA(H.ring.c,[Math.cos(t)*H.ring.R,0,Math.sin(t)*H.ring.R]),cv);if(q)take(Math.hypot(q[0]-ev.clientX,q[1]-ev.clientY)+4,{t:'turn'})}}
 return best}
function target(){const ps=P(),PEN=ps.PEN,r=ps.room();if(!PEN||!r)return null;return PEN.kind==='bank'?ps.banks(r).find(b=>b.id===PEN.id):r.runs.find(x=>x.id===PEN.id)}
function write(){const ps=P(),PEN=ps.PEN,t=target();if(!t)return;t.pts=PEN.pts.map(p=>p.slice());t.rt='direct'}
/* pixels per inch along a room direction at a point */
function pxPer(p,v,cv){const a=scr(p,cv),b=scr(vA(p,vM(v,12)),cv);if(!a||!b)return null;return[(b[0]-a[0])/12,(b[1]-a[1])/12]}
function along(D,p,v,cv){const k=pxPer(p,v,cv);if(!k)return 0;const kk=k[0]*k[0]+k[1]*k[1];return kk<1e-6?0:(D[0]*k[0]+D[1]*k[1])/kk}
const r2=x=>Math.round(x*2)/2;
/* how far along the line p + t*v the mouse ray passes closest (exact, works in any view) */
function onLine(ev,cv,p,v){const V=P().V,T=V.T,b=cv.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1),V.cam);
 const o=rc.ray.origin,w=rc.ray.direction,u=new T.Vector3(...v),r=new T.Vector3(p[0]-o.x,p[1]-o.y,p[2]-o.z),a=u.dot(u),bb=u.dot(w),c=w.dot(w),d=u.dot(r),e=w.dot(r),den=a*c-bb*bb;if(Math.abs(den)<1e-6)return null;return (bb*e-c*d)/den}
let DR=null;
function cvOf(ev){const t=ev.target;return t&&t.tagName==='CANVAS'&&t.id==='r3c'?t:null}
addEventListener('pointerdown',ev=>{const ps=P();if(!ps||ps.TOOL!=='pen'||!ps.PEN||DR)return;const cv=cvOf(ev);if(!cv||ev.button>0||ev.shiftKey)return;const h=hit(ev,cv);if(!h)return;ev.stopPropagation();ev.preventDefault();try{cv.setPointerCapture(ev.pointerId)}catch(x){}
 DR={id:ev.pointerId,cv,h,x:ev.clientX,y:ev.clientY,pts0:ps.PEN.pts.map(p=>p.slice())}},true);
addEventListener('pointermove',ev=>{if(!DR||ev.pointerId!==DR.id)return;ev.stopPropagation();const ps=P(),PEN=ps.PEN;if(!PEN){DR=null;return}const D=[ev.clientX-DR.x,ev.clientY-DR.y],h=DR.h;if(Math.hypot(D[0],D[1])<3)return;DR.moved=true;
 const say=t=>{const el=$$('penRd');if(el)el.textContent=t};
 if(h.t==='pull'){const L=H.L,t0=DR.t0!=null?DR.t0:(DR.t0=onLine({clientX:DR.x,clientY:DR.y},DR.cv,L,h.a.v)),t1=onLine(ev,DR.cv,L,h.a.v),len=Math.max(0,r2(t1!=null&&t0!=null?t1-t0:along(D,L,h.a.v,DR.cv)));if(len<.5){PEN.cur=null;ps.scene();return}let c=vA(L,vM(h.a.v,len));c[1]=Math.max(-48,Math.min(ps.room().h-1,c[1]));PEN.cur=c.map(r2);say(NM[h.a.k]+' '+ps.ftin(len)+' · height '+ps.ftin(PEN.cur[1]));ps.scene();return}
 if(h.t==='corner'){const i=h.i,P0=DR.pts0,prev=i>1?P0[i-2]:H.pts[0],u=vN(vS(P0[i-1],prev)),len0=vL(vS(P0[i-1],prev)),c0=DR.t0!=null?DR.t0:(DR.t0=onLine({clientX:DR.x,clientY:DR.y},DR.cv,P0[i-1],u)),c1=onLine(ev,DR.cv,P0[i-1],u),dl=r2(c1!=null&&c0!=null?c1-c0:along(D,P0[i-1],u,DR.cv)),nl=Math.max(1,len0+dl),sh=vM(u,nl-len0);
  for(let j=i-1;j<P0.length;j++)PEN.pts[j]=vA(P0[j],sh).map(r2);write();say('That piece is now '+ps.ftin(nl)+' long');ps.scene();return}
 if(h.t==='turn'){const V=ps.V,T=V.T,b=DR.cv.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1),V.cam);
  const P0=DR.pts0,n=P0.length,A=n>1?P0[n-2]:H.pts[0],B=P0[n-1],len=vL(vS(B,A)),pl=new T.Plane(new T.Vector3(0,1,0),-B[1]),q=new T.Vector3();if(!rc.ray.intersectPlane(pl,q))return;
  let ang=Math.atan2(q.z-A[2],q.x-A[0]);const step=PEN.free?Math.PI/12:Math.PI/2;ang=Math.round(ang/step)*step;const nb=[A[0]+Math.cos(ang)*len,B[1],A[2]+Math.sin(ang)*len].map(r2);PEN.pts[n-1]=nb;write();
  say('Turned to '+Math.round(((-ang*180/Math.PI)%360+360)%360)+'°'+(PEN.free?'':' (90s only: tap Any angle for 15° steps)'));ps.scene()}},true);
function end(ev){if(!DR||ev.pointerId!==DR.id)return;ev.stopPropagation();const ps=P(),PEN=ps.PEN,h=DR.h,moved=DR.moved;DR=null;if(!PEN)return;
 if(h.t==='pull'&&PEN.cur){ps.penAdd(PEN.cur);PEN.cur=null}else if(!moved&&h.t==='pull'){const el=$$('penLen'),x=el&&ps.parseIn(ps.ftNum(el.value),null);if(x>0){ps.penAdd(vA(H.L,vM(h.a.v,x)).map(r2))}else ps.tip('Press the arrow and pull, or type a length first.')}
 ps.scene();ps.side()}
addEventListener('pointerup',end,true);addEventListener('pointercancel',end,true);
/* the drawing card: say what the arrows do */
const css=document.createElement('style');css.textContent='#r3v .pnhelp{background:#fff7ed;border:1px solid #f0812f;border-radius:10px;padding:6px 10px;margin:6px 0;font-size:14px}';document.head.appendChild(css);
const help='<p class="pnhelp"><b>Arrows:</b> press one at the end of the pipe and pull that way. <b>Ring:</b> pull it around to turn the last piece. <b>Dots:</b> pull a corner to make that piece longer or shorter. Tap an arrow after typing a length to go that far.</p>';
new MutationObserver(()=>{const ps=P();if(!ps||ps.TOOL!=='pen')return;const rd=$$('penRd');if(rd&&!rd.parentNode.querySelector('.pnhelp'))rd.insertAdjacentHTML('beforebegin',help)}).observe(document.documentElement,{childList:true,subtree:true});
/* look underneath the picked gear */
window.psLookUnder=o=>{const ps=P(),V=ps.V;if(!V||!o)return;V.tgt.set(o.x,o.y,o.z);V.pit=-.55;V.dist=Math.max(40,Math.min(160,Math.max(o.w,o.h,o.d)*2.2));ps.draw3()};
window.psHand={get H(){return H},hit};
})();
