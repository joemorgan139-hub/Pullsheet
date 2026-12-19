/* ===== 14k: trace a room on a scaled plan, then make the 3D room from it (Office mode) ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
let T=null; /* {pts:[[x,y]] base units, closed, mode:null|'door'|'col'|'panel', marks:[{t,x,y}], cur:[x,y]|null, page, key} */
const fl=v=>typeof fiTxt==='function'?fiTxt(v):(Math.round(v*10)/10)+"'";
const k=()=>ppf()||0;
function bar(){let b=$$('tr3Bar');if(!T){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='tr3Bar';document.body.appendChild(b)}
 const P=T.pts,K=k();let h='';
 if(!T.closed){const last=P.length>1?Math.hypot(P[P.length-1][0]-P[P.length-2][0],P[P.length-1][1]-P[P.length-2][1])/K:0;
  h='<b>Trace the room</b><span class="sub">Tap each inside corner. Tap the first corner to close it. Walls snap square.</span><span class="sub"><b>'+P.length+'</b> corner'+(P.length===1?'':'s')+(P.length>1?' · last wall '+fl(last):'')+'</span><span class="sp"></span><button data-tr3="undo">Undo corner</button>'+(P.length>=3?'<button data-tr3="close" class="on">Close room</button>':'')+'<button data-tr3="x">Cancel</button>'}
 else{const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),W=(Math.max(...xs)-Math.min(...xs))/K,L=(Math.max(...ys)-Math.min(...ys))/K,n=t=>T.marks.filter(m=>m.t===t).length;
  h='<b>Room traced: '+fl(W)+' × '+fl(L)+'</b><span class="sub">Tap a button, then tap the plan to mark it (optional).</span>'+
   ['door','col','panel'].map(t=>'<button data-tr3m="'+t+'" class="'+(T.mode===t?'on':'')+'">'+({door:'Door',col:'Column',panel:'Panel'})[t]+(n(t)?' ('+n(t)+')':'')+'</button>').join('')+
   '<button data-tr3="mundo"'+(T.marks.length?'':' disabled')+'>Undo mark</button><label class="sub">Name<input id="tr3N" value="'+e(T.name||'Electrical room')+'" style="width:150px;min-height:40px"></label><label class="sub">Ceiling<input id="tr3H" value="'+e(T.hgt||"10'")+'" style="width:70px;min-height:40px"></label><span class="sp"></span><button data-tr3="make" class="on">Make 3D room</button><button data-tr3="x">Cancel</button>'}
 b.innerHTML=h}
function start(){if(!(S.doc||S.img)){msg('Open a drawing first.',true);return}if(!k()){msg('Set the scale for this sheet first, then trace the room.',true);return}
 T={pts:[],closed:false,mode:null,marks:[],cur:null,page:S.page,key:S.key};if(typeof setTool==='function')setTool('pan');bar();draw();msg('Tap each inside corner of the room.')}
function stop(){T=null;bar();draw()}
/* snap: first corner (close), square to the last wall, walls straight */
function snapPt(q){const P=T.pts,z=S.zoom;if(P.length>=3&&Math.hypot(q.x-P[0][0],q.y-P[0][1])*z<16)return{close:true,p:P[0]};let x=q.x,y=q.y;const L=P[P.length-1];
 if(L){const dx=x-L[0],dy=y-L[1],a=Math.atan2(dy,dx)*180/Math.PI,r=((a%90)+90)%90;if(r<8||r>82){if(Math.abs(dx)>Math.abs(dy))y=L[1];else x=L[0]}
  if(P.length>=2&&P[0]){if(Math.abs(x-P[0][0])*z<8)x=P[0][0];if(Math.abs(y-P[0][1])*z<8)y=P[0][1]}}
 return{p:[x,y]}}
function nearWall(x,y){const P=T.pts;let best=null;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1;let t=((x-a[0])*dx+(y-a[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const px=a[0]+dx*t,py=a[1]+dy*t,d=Math.hypot(px-x,py-y);if(!best||d<best.d)best={d,x:px,y:py,i}}return best}
const prevClick=window.rfiClick;window.rfiClick=function(ev){if(!T||S.page!==T.page||S.key!==T.key)return prevClick?prevClick(ev):false;const q=ptr(ev);
 if(!T.closed){const s=snapPt(q);if(s.close){T.closed=true;msg('Room closed. Mark doors, columns or panels if you like, then tap Make 3D room.')}else T.pts.push(s.p);bar();draw();return true}
 if(T.mode){let x=q.x,y=q.y;if(T.mode==='door'){const w=nearWall(x,y);if(w){x=w.x;y=w.y}}T.marks.push({t:T.mode,x,y});bar();draw();return true}
 return true};
const prevDraw=window.acDraw;window.acDraw=function(c){if(prevDraw)prevDraw(c);const z=S.zoom;
 /* rooms already traced on this sheet */
 try{(Array.isArray(PM.r3)?PM.r3:[]).forEach(r=>{const s=r.src;if(!s||s.k!==S.key||s.page!==S.page||!Array.isArray(s.uv))return;c.save();c.strokeStyle='#7b3fa0';c.lineWidth=2/z;c.setLineDash([8/z,5/z]);c.beginPath();s.uv.forEach((p,i)=>{const x=p[0]*S.base.w,y=p[1]*S.base.h;i?c.lineTo(x,y):c.moveTo(x,y)});c.closePath();c.stroke();c.setLineDash([]);
  const p=s.uv[0];c.fillStyle='#7b3fa0';c.font='700 '+(12/z)+'px system-ui';c.fillText('3D: '+(r.name||'Room'),p[0]*S.base.w+6/z,p[1]*S.base.h-6/z);c.restore()})}catch(err){}
 if(!T||S.page!==T.page||S.key!==T.key)return;const P=T.pts,K=k();c.save();c.lineJoin='round';
 if(P.length){c.fillStyle='rgba(232,89,12,.08)';c.strokeStyle='#e8590c';c.lineWidth=3/z;c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));if(T.closed){c.closePath();c.fill()}else if(T.cur){c.lineTo(T.cur[0],T.cur[1])}c.stroke();
  const lab=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])/K;if(L<.5)return;const t=fl(L),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;c.font='800 '+(13/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=4/z;c.strokeStyle='#fff';c.strokeText(t,mx,my);c.fillStyle='#b8430a';c.fillText(t,mx,my)};
  for(let i=1;i<P.length;i++)lab(P[i-1],P[i]);if(T.closed)lab(P[P.length-1],P[0]);else if(T.cur)lab(P[P.length-1],T.cur);
  P.forEach((p,i)=>{c.fillStyle=i===0?'#1f4e79':'#e8590c';c.beginPath();c.arc(p[0],p[1],(i===0&&!T.closed?7:5)/z,0,7);c.fill()})}
 T.marks.forEach(m=>{c.fillStyle=m.t==='door'?'#3a7d44':m.t==='col'?'#6c757d':'#1f4e79';const s=m.t==='col'?6/K:m.t==='door'?18/K:10/K;c.globalAlpha=.85;c.fillRect(m.x-s,m.y-s,s*2,s*2);c.globalAlpha=1;c.fillStyle='#fff';c.font='800 '+(10/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(m.t==='door'?'D':m.t==='col'?'C':'P',m.x,m.y)});
 c.restore()};
/* show the next wall while the mouse moves (PC) */
document.addEventListener('pointermove',ev=>{if(!T||T.closed||!T.pts.length||ev.pointerType==='touch')return;const o=$$('ov');if(!o||!o.contains(ev.target)&&ev.target!==o)return;const s=snapPt(ptr(ev));T.cur=s.p;if(window.psFrame)psFrame(draw);else draw()},{passive:true});
function make(){const K=k(),r3=window.ps3D;if(!r3){msg('3D is not available here.',true);return}const hIn=(()=>{const v=String(($$('tr3H')||{}).value||"10'").trim();const f=parseLen(/^\d+(\.\d+)?$/.test(v)?v+"'":v);return f>0?f*12:120})();
 const name=(($$('tr3N')||{}).value||'Electrical room').trim()||'Electrical room',I=12/K;
 const pts=T.pts.map(p=>[Math.round(p[0]*I),Math.round(p[1]*I)]),mx=Math.min(...pts.map(p=>p[0])),mz=Math.min(...pts.map(p=>p[1]));
 const r=r3.newRoom(name,100,100,Math.round(hIn));r.doors=[];const er=r3.setShape(r,pts);if(er){PM.r3=r3.rooms().filter(x=>x!==r);pmSave();msg(er,true);return}
 const sh=([x,y])=>[x*I-mx,y*I-mz];
 const D=T.marks.filter(m=>m.t==='door');r.doors=D.map(()=>({id:uid(),w:36,h:84,swing:'out',panic:false}));r3.attachDoors(r,D.map(m=>{const q=sh([m.x,m.y]);return{x:q[0],z:q[1]}}));
 let nc=0,np=0;T.marks.forEach(m=>{const q=sh([m.x,m.y]);if(m.t==='col'){nc++;r.objs.push({id:uid(),type:'col',name:'Column '+nc,w:12,d:12,h:r.h,y:0,x:q[0],z:q[1],rot:0,v:0,a:'',cond:'auto'})}
  else if(m.t==='panel'){np++;const Ty=r3.TYPES.panel,o={id:uid(),type:'panel',name:'Panel '+np,w:Ty.w,d:Ty.d,h:Ty.h,y:Ty.y,x:q[0],z:q[1],rot:0,v:Ty.v,a:Ty.a,cond:'auto'};o.handle=o.y+o.h-6;r3.wallSnap(o,r);r.objs.push(o)}});
 r.src={k:T.key,page:T.page,uv:T.pts.map(p=>[p[0]/S.base.w,p[1]/S.base.h]),scale:K};pmSave();stop();draw();msg('3D room made from the plan.');r3.open(r.id)}
document.addEventListener('click',ev=>{const b=ev.target.closest('#tr3Bar [data-tr3],#tr3Bar [data-tr3m]');if(!b||!T)return;
 if(b.dataset.tr3m){T.mode=T.mode===b.dataset.tr3m?null:b.dataset.tr3m;bar();return}const a=b.dataset.tr3;
 if(a==='x'){stop();msg('');return}if(a==='undo'){T.pts.pop();bar();draw();return}if(a==='close'){if(T.pts.length>=3){T.closed=true;bar();draw()}return}
 if(a==='mundo'){T.marks.pop();bar();draw();return}if(a==='make'){T.name=($$('tr3N')||{}).value;T.hgt=($$('tr3H')||{}).value;make()}});
addEventListener('keydown',ev=>{if(T&&ev.key==='Escape'&&!(ev.target.closest&&ev.target.closest('input'))){stop();msg('')}});
function btn(){const cw=$$('cwB')||($$('rfB')&&$$('rfB').parentElement);if(!cw||$$('tr3B'))return;const b=document.createElement('button');b.id='tr3B';b.textContent='Trace a room for 3D';b.style.cssText='width:100%;margin-top:6px;min-height:44px';cw.after(b);b.onclick=start}
btn();addEventListener('load',btn);
window.psTrace3D={start,stop,get T(){return T},make};
})();
