/* 069 Whole floor in 3D: every room made from one plan scan, shown together where they sit on the sheet.
   Tap a room to pick it, then "Open this room" to work on it alone. Original code for Pullsheet. */
(function(){
const $$=id=>document.getElementById(id),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const st=document.createElement('style');st.textContent='#flv{position:fixed;inset:0;z-index:61;background:var(--bg,#f4f6f8);display:flex;flex-direction:column;color:var(--ink,#1b1f24)}#flv button{min-height:48px;padding:0 14px;font-size:16px;border-radius:10px}#flv .flt{display:flex;gap:8px;align-items:center;padding:8px 10px;background:var(--panel,#fff);border-bottom:1px solid var(--line,#d0d7de);flex-wrap:wrap}#flv .flt b{font-size:17px}#flv .flseg{display:flex;gap:4px}#flv .flw{position:relative;flex:1;min-height:0;overflow:hidden}#flc{position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block}#flv .fllab{position:absolute;inset:0;pointer-events:none}#flv .fllab span{position:absolute;transform:translate(-50%,-50%);background:rgba(255,255,255,.88);border:1px solid #c9d2dc;border-radius:8px;padding:2px 7px;font:700 13px system-ui;white-space:nowrap}#flv .fllab span.on{background:#ffd43b;border-color:#b08900}#flv .flhint{position:absolute;left:10px;bottom:8px;font-size:13px;color:#57606a;background:rgba(255,255,255,.8);border-radius:8px;padding:3px 8px;pointer-events:none}#flv .flb{background:var(--panel,#fff);border-top:1px solid var(--line,#d0d7de);padding:8px 10px;display:flex;flex-direction:column;gap:8px}#flv .flpk{display:flex;gap:10px;align-items:center;flex-wrap:wrap;min-height:48px}#flv .flpk b{font-size:17px}#flv .fllist{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px}#flv .fllist button{white-space:nowrap;flex:none}.flsets{margin:4px 0 8px}.flset{border:1px solid var(--line);border-radius:12px;padding:10px;margin:8px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:rgba(29,111,214,.06)}.flset b{flex:1;min-width:160px}';document.head.appendChild(st);
let F=null;/* open viewer state */
function r3(){return window.ps3D}
/* rooms of one scan, each with its spot on the floor (inches) */
function setRooms(id){const R=r3()?r3().rooms().filter(r=>r.set&&r.set.id===id&&!r.flr):[];if(!R.length)return[];let row=0;
 return R.map(r=>{let ox=r.set.ox,oz=r.set.oz;
  if(ox==null&&r.src&&Array.isArray(r.src.uv)&&r.src.scale){/* rooms scanned before the spot was saved: work it out from the sheet */
   const bw=r.set.bw||(typeof S!=='undefined'&&S.key===r.set.k&&S.base?S.base.w:0),bh=r.set.bh||(typeof S!=='undefined'&&S.key===r.set.k&&S.base?S.base.h:0);
   if(bw&&bh){const I=12/r.src.scale;ox=Math.round(Math.min(...r.src.uv.map(p=>p[0]*bw))*I);oz=Math.round(Math.min(...r.src.uv.map(p=>p[1]*bh))*I)}}
  if(ox==null){ox=row;oz=0;row+=r.w+120}/* no spot known: side by side */
  return{r,ox,oz}})}
function sets(){const m=new Map();(r3()?r3().rooms():[]).forEach(r=>{if(!r.set||!r.set.id||r.flr)return;const s=m.get(r.set.id)||{id:r.set.id,sheet:r.set.sheet||'Plan scan',n:0};s.n++;m.set(r.set.id,s)});return[...m.values()]}
function close(){if(!F)return;try{F.ro&&F.ro.disconnect();F.ren.dispose();F.ren.forceContextLoss()}catch(e){}cancelAnimationFrame(F.raf);F=null;const d=$$('flv');if(d)d.remove()}
function open(id,pick){close();const P=r3(),T=window.THREE3;if(!P||!T){if(typeof msg==='function')msg('3D is not available on this device.',true);return}
 const L=setRooms(id);if(!L.length){if(typeof msg==='function')msg('No rooms from that scan.',true);return}
 const d=document.createElement('div');d.id='flv';
 d.innerHTML='<div class="flt"><button data-fl="x" class="on">✕ Close</button><b>Whole floor: '+esc(L[0].r.set.sheet||'Plan scan')+'</b><span class="sub">'+L.length+' room'+(L.length===1?'':'s')+'</span><span style="flex:1"></span><span class="flseg"><button data-fl="v3">3D</button><button data-fl="vt">Top</button></span><button data-fl="fit">Show all</button><button data-fl="work" class="on" title="Place gear and pull conduit on the whole floor, room to room">'+(floorOf(id)?'Work on the whole floor':'Work on the whole floor')+'</button><button data-fl="under" class="'+(window.psUnder&&psUnder.on()?'on':'')+'" title="Show the plan sheet on the floor">Plan underneath</button></div>'+
  '<div class="flw"><canvas id="flc"></canvas><div class="fllab"></div><div class="flhint">Drag to turn · pinch or wheel to zoom · two fingers or right-drag to move · tap a room</div></div>'+
  '<div class="flb"><div class="flpk"></div><div class="fllist">'+L.map(q=>'<button data-fl="pick" data-id="'+q.r.id+'">'+esc(q.r.name)+'</button>').join('')+'</div></div>';
 document.body.appendChild(d);
 const cv=$$('flc'),ren=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(Math.min(2,devicePixelRatio||1));if(T.SRGBColorSpace)ren.outputColorSpace=T.SRGBColorSpace;
 const sc=new T.Scene();sc.background=new T.Color('#eef1f4');const cam=new T.PerspectiveCamera(32,1,10,200000);
 sc.add(new T.HemisphereLight(0xffffff,0x8a8f96,1.6));const dl=new T.DirectionalLight(0xffffff,1.4);dl.position.set(3000,6000,4000);sc.add(dl);
 F={id,T,ren,sc,cam,L,yaw:0,pit:.9,dist:1000,tgt:new T.Vector3(),floors:[],pick:null,raf:0};
 const M=(c,op)=>new T.MeshStandardMaterial({color:c,roughness:.65,metalness:.1,transparent:op<1,opacity:op==null?1:op,depthWrite:!(op<1)});
 const box=(w,h,dd,c,op,edge)=>{const m=new T.Mesh(new T.BoxGeometry(Math.max(.5,w),Math.max(.5,h),Math.max(.5,dd)),M(c,op));if(edge)m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:edge})));return m};
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,hy=0;
 L.forEach(q=>{const r=q.r,g=new T.Group();g.position.set(q.ox,0,q.oz);sc.add(g);q.g=g;const pts=P.poly(r);
  pts.forEach(p=>{x0=Math.min(x0,p[0]+q.ox);x1=Math.max(x1,p[0]+q.ox);z0=Math.min(z0,p[1]+q.oz);z1=Math.max(z1,p[1]+q.oz)});hy=Math.max(hy,r.h||108);
  /* floor */
  const pos=[];P.earcut2(pts).forEach(i=>pos.push(pts[i][0],0,pts[i][1]));const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));ge.computeVertexNormals();const fl=new T.Mesh(ge,new T.MeshStandardMaterial({color:'#dfe6ee',roughness:.9,side:T.DoubleSide}));fl.position.y=.5;fl.userData.room=r.id;g.add(fl);F.floors.push(fl);q.fl=fl;
  /* walls with door openings */
  const hw=Math.min(r.h||108,48),/* walls cut at 4 ft so you can see into every room */E=P.edges(r);
  E.forEach(e=>{const gaps=(r.doors||[]).filter(dr=>r.pts?(+dr.e||0)===e.i:['N','E','S','W'][e.i]===dr.wall).map(dr=>{const w=+dr.w||36;let a=+dr.at||0;if(!r.pts&&(dr.wall==='S'||dr.wall==='W'))a=e.len-a-w;return[Math.max(0,a),Math.min(e.len,a+w)]}).sort((a,b)=>a[0]-b[0]);
   let s=0;const seg=(a,b,y0,y1)=>{if(b-a<.5||y1-y0<.5)return;const m=box(b-a,y1-y0,4,'#c9d2dc',.9,'#8d99a6'),c=(a+b)/2;m.position.set(e.ax+e.ux*c,(y0+y1)/2,e.az+e.uz*c);m.rotation.y=Math.atan2(-e.uz,e.ux);g.add(m)};
   gaps.forEach(([a,b])=>{seg(s,a,0,hw);s=Math.max(s,b);/* 22t: the door itself, thin and brown, so doors read as doors */if(b-a>12){const dm=box(b-a-2,Math.min(84,(r.h||108)-2),1.5,'#9c6b3f',.9,'#6b4423'),c=(a+b)/2;dm.position.set(e.ax+e.ux*c,Math.min(84,(r.h||108)-2)/2,e.az+e.uz*c);dm.rotation.y=Math.atan2(-e.uz,e.ux);dm.userData.k='fdoor';g.add(dm)}});seg(s,e.len,0,hw)});
  /* gear */
  (r.objs||[]).forEach(o=>{const Ty=P.TYPES[o.type]||{};if(Ty.foreign)return;const col=o.type==='col'?'#9aa3ad':Ty.live?'#2f6fb3':Ty.struct?'#8b949e':'#6c8ebf';const m=box(o.w,o.h,o.d,col,1,'#33404d');m.position.set(o.x,(+o.y||0)+o.h/2,o.z);m.rotation.y=(o.rot||0)*Math.PI/180;g.add(m)});
  /* conduit */
  (r.runs||[]).forEach(run=>{let G=null;try{G=P.route(run,r)}catch(e){}if(!G||!G.pl)return;const od=(P.OD&&P.OD[run.size||'3/4"'])||1,mt=M('#e8590c');
   G.pl.forEach(([a,b])=>{const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=v.length();if(l<.2)return;const c=new T.Mesh(new T.CylinderGeometry(od/2,od/2,l,8),mt);c.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(c)})})});
 {const fr=floorOf(id);if(fr){const g=new T.Group();g.position.set(fr.set.ox,0,fr.set.oz);sc.add(g);
  fr.objs.forEach(o=>{const Ty=P.TYPES[o.type]||{};if(Ty.foreign||Ty.wall)return;const col=o.type==='col'?'#9aa3ad':Ty.live?'#2f6fb3':Ty.struct?'#8b949e':'#6c8ebf';const m=box(o.w,o.h,o.d,col,1,'#33404d');m.position.set(o.x,(+o.y||0)+o.h/2,o.z);m.rotation.y=(o.rot||0)*Math.PI/180;g.add(m)});
  fr.runs.forEach(run=>{let G=null;try{G=P.route(run,fr)}catch(e){}if(!G||!G.pl)return;const od=(P.OD&&P.OD[run.size||'3/4"'])||1,mt=M('#e8590c');G.pl.forEach(([a,b])=>{const v=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=v.length();if(l<.2)return;const c=new T.Mesh(new T.CylinderGeometry(od/2,od/2,l,8),mt);c.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());g.add(c)})})}}
 F.box={x0,x1,z0,z1,hy};F.tgt.set((x0+x1)/2,0,(z0+z1)/2);
 const ro=new ResizeObserver(()=>{size();draw()});ro.observe(cv.parentElement);F.ro=ro;size();fit();pointer(cv);pickRoom(pick||null);if(window.psUnder)psUnder.floor(F,id,draw).catch(()=>{});}
function size(){if(!F)return;const p=F.ren.domElement.parentElement,w=p.clientWidth,h=p.clientHeight;if(!w||!h)return;F.ren.setSize(w,h,false);F.cam.aspect=w/h;F.cam.updateProjectionMatrix()}
function fit(top){if(!F)return;const b=F.box,vf=F.cam.fov*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*(F.cam.aspect||1)),w=b.x1-b.x0,l=b.z1-b.z0;
 if(top!=null){F.pit=top?1.5:.9;F.yaw=0}F.tgt.set((b.x0+b.x1)/2,0,(b.z0+b.z1)/2);const rad=Math.sqrt(w*w+l*l+b.hy*b.hy)/2;F.dist=F.pit>1.3?Math.max(l/2/Math.tan(vf/2),w/2/Math.tan(hf/2))*1.1+b.hy:rad/Math.sin(Math.min(vf,hf)/2)*1.02;draw()}
function draw(){if(!F||F.raf)return;F.raf=requestAnimationFrame(()=>{if(!F)return;F.raf=0;const c=F.cam,t=F.tgt;c.position.set(t.x+F.dist*Math.cos(F.pit)*Math.sin(F.yaw),t.y+F.dist*Math.sin(F.pit),t.z+F.dist*Math.cos(F.pit)*Math.cos(F.yaw));c.lookAt(t);F.ren.render(F.sc,c);labels()})}
function labels(){const d=document.querySelector('#flv .fllab');if(!d||!F)return;const cv=F.ren.domElement,W=cv.clientWidth,H=cv.clientHeight,P=r3();let h='';
 F.L.forEach(q=>{const pts=P.poly(q.r),cx=pts.reduce((a,p)=>a+p[0],0)/pts.length+q.ox,cz=pts.reduce((a,p)=>a+p[1],0)/pts.length+q.oz,v=new F.T.Vector3(cx,(q.r.h||108)+6,cz).project(F.cam);if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)return;
  h+='<span class="'+(F.pick===q.r.id?'on':'')+'" style="left:'+((v.x+1)/2*W)+'px;top:'+((1-v.y)/2*H)+'px">'+esc(q.r.name)+'</span>'});d.innerHTML=h}
function pickRoom(id){if(!F)return;F.pick=id;F.L.forEach(q=>{q.fl.material.color.set(q.r.id===id?'#ffd43b':'#dfe6ee')});
 document.querySelectorAll('#flv .fllist button').forEach(b=>b.classList.toggle('on',b.dataset.id===id));
 const q=F.L.find(q=>q.r.id===id),pk=document.querySelector('#flv .flpk'),P=r3();
 if(pk)pk.innerHTML=q?'<b>'+esc(q.r.name)+'</b><span class="sub">'+P.ftin(q.r.w)+' × '+P.ftin(q.r.l)+' · '+q.r.objs.length+' item'+(q.r.objs.length===1?'':'s')+' · '+q.r.runs.length+' run'+(q.r.runs.length===1?'':'s')+'</span><label class="sub">Rename <input id="flNm" value="'+esc(q.r.name)+'" style="min-height:44px;font-size:16px;width:200px"></label>'+(floorOf(F.id)?'<button data-fl="workat" data-id="'+q.r.id+'" class="on">Work here on the whole floor</button>':'<button data-fl="open" data-id="'+q.r.id+'" class="on">Open this room</button><button data-fl="workat" data-id="'+q.r.id+'">Work here on the whole floor</button>'):'<span class="sub">Tap a room, or pick one below, to open it by itself.</span>';draw()}
function pointer(cv){const pts=new Map();let mode=null,moved=0,last=null,pinch=null;
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('pointerdown',e=>{try{cv.setPointerCapture(e.pointerId)}catch(er){}pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;last={x:e.clientX,y:e.clientY};
  mode=pts.size>=2?'two':(e.button===2||(e.button===1&&!e.shiftKey))?'pan':'turn';if(e.button===1)e.preventDefault();if(mode==='two'){const a=[...pts.values()];pinch={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}}});
 cv.addEventListener('pointermove',e=>{if(!F||!pts.has(e.pointerId))return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(mode==='two'&&pts.size>=2){const a=[...pts.values()],dd=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mx=(a[0].x+a[1].x)/2,my=(a[0].y+a[1].y)/2;if(pinch.d>0&&dd>0)F.dist=Math.max(60,Math.min(150000,F.dist*pinch.d/dd));pan(mx-pinch.x,my-pinch.y);pinch={d:dd,x:mx,y:my};moved+=9;draw();return}
  const dx=e.clientX-last.x,dy=e.clientY-last.y;last={x:e.clientX,y:e.clientY};moved+=Math.abs(dx)+Math.abs(dy);
  if(mode==='turn'){F.yaw-=dx*.008;F.pit=Math.max(.08,Math.min(1.55,F.pit+dy*.006))}else if(mode==='pan')pan(dx,dy);draw()});
 const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);if(!pts.size){if(moved<8&&mode!=='two')tap(e);mode=null}else if(mode==='two'){mode='turn';const a=[...pts.values()][0];last={x:a.x,y:a.y}}};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);mode=null});
 cv.addEventListener('wheel',e=>{e.preventDefault();if(!F)return;F.dist=Math.max(60,Math.min(150000,F.dist*Math.exp(e.deltaY*.0012)));draw()},{passive:false})}
function pan(dx,dy){const H=F.ren.domElement.clientHeight||1,k=2*F.dist*Math.tan(F.cam.fov*Math.PI/360)/H,cy=Math.cos(F.yaw),sy=Math.sin(F.yaw),sp=Math.sin(F.pit);
 /* screen right = (cos yaw, 0, -sin yaw); screen up on the floor = -(sin yaw, 0, cos yaw) scaled by how steep the view is */
 F.tgt.x-=(dx*cy)*k;F.tgt.z-=(-dx*sy)*k;F.tgt.x-=dy*sy*k/Math.max(.3,sp);F.tgt.z-=dy*cy*k/Math.max(.3,sp)}
function tap(e){if(!F)return;const cv=F.ren.domElement,b=cv.getBoundingClientRect(),T=F.T,rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1),F.cam);
 const hit=rc.intersectObjects(F.floors,false)[0];pickRoom(hit?hit.object.userData.room:null)}
function openRoom(id){const sid=F&&F.id;close();const P=r3();if(!P)return;P.open(id);window.psFloor._back=sid}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-fl]');if(!b)return;const a=b.dataset.fl;
 if(a==='x')close();else if(a==='v3')fit(false);else if(a==='vt')fit(true);else if(a==='fit')fit();else if(a==='pick')pickRoom(b.dataset.id);else if(a==='open')openRoom(b.dataset.id);
 else if(a==='under'&&window.psUnder){const v=psUnder.toggle();b.classList.toggle('on',v);if(F){if(F.under){F.sc.remove(F.under);F.under=null;draw()}if(v)psUnder.floor(F,F.id,draw).catch(()=>{})}}
 else if(a==='under3'&&window.psUnder){const v=psUnder.toggle();b.classList.toggle('on',v);const P=r3();if(P&&P.scene)P.scene()}
 else if(a==='work'&&F){work(F.id,null)}else if(a==='workat'&&F){work(F.id,b.dataset.id)}
 else if(a==='set'){open(b.dataset.id)}else if(a==='whole'){const P=r3(),r=P&&P.room();if(!r||!r.set)return;const id=r.set.id,rid=r.id;P.close();open(id,rid)}});
document.addEventListener('change',ev=>{if(!F||!ev.target||ev.target.id!=='flNm')return;const q=F.L.find(q=>q.r.id===F.pick);if(!q)return;const v=ev.target.value.trim().slice(0,60);if(!v)return;q.r.name=v;if(typeof pmSave==='function')pmSave();const b=document.querySelector('#flv .flpk b');if(b)b.textContent=v;const c=document.querySelector('#flv .fllist button[data-id="'+q.r.id+'"]');if(c)c.textContent=v;labels()});
addEventListener('keydown',ev=>{if(F&&ev.key==='Escape'){close();ev.stopPropagation()}},true);
/* room list page: a "Whole floor" line for each scan */
const prevHtml=window.r3Html;if(prevHtml)window.r3Html=function(){let h=prevHtml.apply(this,arguments);const S2=sets().filter(s=>s.n>=1);if(!S2.length)return h;
 const add='<div class="flsets">'+S2.map(s=>'<div class="flset"><b>Whole floor: '+esc(s.sheet)+'</b><span class="sub">'+s.n+' room'+(s.n===1?'':'s')+' from one plan scan</span><button data-fl="set" data-id="'+s.id+'" class="on" style="min-height:44px">See whole floor</button></div>').join('')+'</div>';
 const k=h.indexOf('</p>');return k>0?h.slice(0,k+4)+add+h.slice(k+4):h+add};
/* inside a scanned room: a "Whole floor" button in the top bar */
setInterval(()=>{const v=$$('r3v'),P=r3();if(!v||!P)return;const r=P.room(),top=v.querySelector('.r3top'),ex=v.querySelector('[data-fl="whole"]');if(!top)return;
 {const ub=top.querySelector('[data-fl="under3"]'),want=!!(r&&r.src&&window.psUnder&&psUnder.roomSpot(r));if(!want&&ub)ub.remove();else if(want&&!ub){const b=document.createElement('button');b.dataset.fl='under3';b.textContent='Plan';b.title='Show the plan sheet on the floor';b.classList.toggle('on',psUnder.on());const nm=top.querySelector('.r3nm');(nm&&nm.nextSibling)?top.insertBefore(b,nm.nextSibling):top.appendChild(b)}}
 if(!r||!r.set){if(ex)ex.remove();return}if(ex)return;const n=P.rooms().filter(q=>q.set&&q.set.id===r.set.id&&!q.flr).length;if(n<2)return;const b=document.createElement('button');b.dataset.fl='whole';b.textContent='Whole floor';b.title='See every room from this scan together';const nm=top.querySelector('.r3nm');(nm&&nm.nextSibling)?top.insertBefore(b,nm.nextSibling):top.appendChild(b)},400);
/* ---------- the whole floor to work on: the rooms of one scan become one 3D room with inside walls.
   Gear and conduit already in the rooms move onto it (a copy of the rooms is saved first). ---------- */
function floorOf(setId){const P=r3();return P&&setId?P.rooms().find(r=>r.flr&&r.set&&r.set.id===setId)||null:null}
function nid(){return (typeof uid==='function'?uid():Math.random().toString(36).slice(2,9))}
/* door openings along one edge, as [from,to] inches from the edge start */
function gapsOf(r,e){return (r.doors||[]).filter(dr=>r.pts?(+dr.e||0)===e.i:['N','E','S','W'][e.i]===dr.wall).map(dr=>{const w=+dr.w||36;let a=+dr.at||0;if(!r.pts&&(dr.wall==='S'||dr.wall==='W'))a=e.len-a-w;return[Math.max(0,a),Math.min(e.len,a+w)]})}
function minus(iv,gp){/* intervals iv minus gaps gp */let out=iv.map(x=>x.slice());gp.forEach(([g0,g1])=>{const nx=[];out.forEach(([a,b])=>{if(g1<=a||g0>=b){nx.push([a,b]);return}if(g0>a)nx.push([a,g0]);if(g1<b)nx.push([g1,b])});out=nx});return out}
function union(iv){const s2=iv.map(x=>x.slice()).sort((a,b)=>a[0]-b[0]),out=[];s2.forEach(x=>{const l=out[out.length-1];if(l&&x[0]<=l[1]+1)l[1]=Math.max(l[1],x[1]);else out.push(x)});return out}
/* inside walls from the room outlines: walls two rooms share become one, door openings stay open */
function wallsFrom(L,x0,z0,H){const P=r3(),lines=[],ang=[],out=[];
 L.forEach(q=>{const r=q.r;P.edges(r).forEach(e=>{const g=gapsOf(r,e),ax=e.ax+q.ox-x0,az=e.az+q.oz-z0,bx=e.bx+q.ox-x0,bz=e.bz+q.oz-z0;
  if(Math.abs(e.uz)<.02||Math.abs(e.ux)<.02){const h=Math.abs(e.uz)<.02,s0=h?ax:az,dir=h?Math.sign(e.ux):Math.sign(e.uz),lo=Math.min(h?ax:az,h?bx:bz),hi=Math.max(h?ax:az,h?bx:bz);
   lines.push({h,c:h?(az+bz)/2:(ax+bx)/2,lo,hi,n:h?Math.sign(e.nz):Math.sign(e.nx),g:g.map(([a,b])=>dir>0?[s0+a,s0+b]:[s0-b,s0-a])})}
  else ang.push({ax,az,ux:e.ux,uz:e.uz,nx:e.nx,nz:e.nz,len:e.len,g})})});
 /* group edges on (nearly) the same line that overlap */
 const par=lines.map((x,i)=>i),fd=i=>par[i]===i?i:(par[i]=fd(par[i]));
 for(let i=0;i<lines.length;i++)for(let j=i+1;j<lines.length;j++){const A=lines[i],B=lines[j];if(A.h!==B.h||Math.abs(A.c-B.c)>14)continue;if(Math.min(A.hi,B.hi)-Math.max(A.lo,B.lo)<-14)continue;/* overlap, or ends within 14" (the wall between them) */par[fd(i)]=fd(j)}
 const G=new Map();lines.forEach((x,i)=>{const k=fd(i);(G.get(k)||G.set(k,[]).get(k)).push(x)});
 G.forEach(grp=>{const P1=grp.filter(x=>x.n>0),N1=grp.filter(x=>x.n<0),avg=a=>a.reduce((t,x)=>t+x.c,0)/a.length;let c,t;
  if(P1.length&&N1.length){const cp=avg(P1),cn=avg(N1);c=(cp+cn)/2;t=Math.max(4,Math.min(12,Math.abs(cp-cn)))}
  else if(P1.length){t=6;c=avg(P1)-3}else{t=6;c=avg(N1)+3}
  const cov=union(grp.map(x=>[x.lo-t/2,x.hi+t/2])),gp=union([].concat(...grp.map(x=>x.g)));
  minus(cov,gp).forEach(([a,b])=>{if(b-a<2)return;const m=(a+b)/2;out.push(grp[0].h?{x:m,z:c,w:b-a,d:t,rot:0}:{x:c,z:m,w:b-a,d:t,rot:90})})});
 /* angled walls: short straight pieces */
 ang.forEach(E=>{minus([[0,E.len]],union(E.g)).forEach(([a,b])=>{const n=Math.max(1,Math.ceil((b-a)/24)),st=(b-a)/n,rot=Math.round(Math.atan2(-E.uz,E.ux)*180/Math.PI*10)/10;
  for(let k=0;k<n;k++){const m=a+st*(k+.5);out.push({x:E.ax+E.ux*m-E.nx*3,z:E.az+E.uz*m-E.nz*3,w:st+.5,d:6,rot:(rot+360)%360})}})});
 return out.map((w,i)=>({id:nid(),type:'wall',name:'Wall '+(i+1),w:Math.round(w.w*4)/4,d:Math.round(w.d*4)/4,h:H,y:0,x:Math.round(w.x*4)/4,z:Math.round(w.z*4)/4,rot:w.rot,v:0,a:'',cond:'auto',scan:1}))}
function shiftRun(run,dx,dz){if(Array.isArray(run.pts))run.pts.forEach(p=>{if(Array.isArray(p)&&p.length>=3){p[0]+=dx;p[2]+=dz}});
 if(Array.isArray(run.jogs))run.jogs.forEach(j=>{if(j.ax===0)j.c+=dx;else if(j.ax===2)j.c+=dz})}
function makeFloor(setId){const P=r3();if(!P)return null;const had=floorOf(setId);if(had)return had;const L=setRooms(setId);if(!L.length)return null;
 /* copy of the rooms first: if it can not be saved, nothing moves */
 try{localStorage.setItem('ps3d:floorbak:'+setId,JSON.stringify({t:Date.now(),rooms:L.map(q=>q.r)}))}catch(e){if(typeof msg==='function')msg('Could not save a copy of the rooms first, so nothing was moved. Free up some space and try again.',true);return null}
 let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;L.forEach(q=>P.poly(q.r).forEach(p=>{x0=Math.min(x0,p[0]+q.ox);z0=Math.min(z0,p[1]+q.oz);x1=Math.max(x1,p[0]+q.ox);z1=Math.max(z1,p[1]+q.oz)}));
 x0=Math.floor(x0-24);z0=Math.floor(z0-24);x1=Math.ceil(x1+24);z1=Math.ceil(z1+24);/* 2 ft past the outside walls */
 const H=Math.max(...L.map(q=>+q.r.h||108)),s0=L[0].r.set,fr=P.newRoom('Whole floor: '+(s0.sheet||'Plan scan'),x1-x0,z1-z0,H);fr.doors=[];
 fr.set=Object.assign({},s0,{ox:x0,oz:z0});if(L[0].r.src)fr.src=JSON.parse(JSON.stringify(L[0].r.src));
 fr.flr={made:Date.now(),rooms:L.map(q=>{const pts=P.poly(q.r).map(p=>[p[0]+q.ox-x0,p[1]+q.oz-z0]);return{id:q.r.id,name:q.r.name,ceil:q.r.ceil>0?q.r.ceil:undefined,pts,cx:pts.reduce((a,p)=>a+p[0],0)/pts.length,cz:pts.reduce((a,p)=>a+p[1],0)/pts.length}})};
 const W=wallsFrom(L,x0,z0,H);fr.objs.push(...W);
 /* 22t: the room doors, placed on the floor (one per opening) */fr.flr.doors=[];L.forEach(q=>P.edges(q.r).forEach(e=>gapsOf(q.r,e).forEach(([a,b])=>{if(b-a<12)return;const c=(a+b)/2,x=e.ax+e.ux*c+q.ox-x0,z=e.az+e.uz*c+q.oz-z0;if(fr.flr.doors.some(d=>Math.hypot(d.x-x,d.z-z)<24))return;fr.flr.doors.push({x:Math.round(x*4)/4,z:Math.round(z*4)/4,w:Math.round(b-a),rot:Math.round(Math.atan2(-e.uz,e.ux)*1800/Math.PI)/10})})));let ng=0,nr=0;
 L.forEach(q=>{const dx=q.ox-x0,dz=q.oz-z0;q.r.objs.forEach(o=>{o.x+=dx;o.z+=dz;fr.objs.push(o);ng++});q.r.runs.forEach(run=>{shiftRun(run,dx,dz);fr.runs.push(run);nr++});q.r.objs=[];q.r.runs=[];q.r.inFloor=fr.id});
 /* items that now touch a shared wall: line them up on its face */fr.objs.forEach(o=>{const Ty=P.TYPES[o.type]||{};if(Ty.struct||Ty.foreign||Ty.pad||Ty.rack)return;try{if(P.blockers(o,fr).some(w=>w.type==='wall')){const k=[o.x,o.z,o.rot];P.wallSnap(o,fr);if(P.blockers(o,fr).some(w=>w.type==='wall')){o.x=k[0];o.z=k[1];o.rot=k[2]}}}catch(e){}});
 if(typeof pmSave==='function')pmSave();fr._made={walls:W.length,gear:ng,runs:nr};return fr}
function roomBox(fr,rid){const q=fr&&fr.flr&&fr.flr.rooms.find(x=>x.id===rid);if(!q)return null;const xs=q.pts.map(p=>p[0]),zs=q.pts.map(p=>p[1]);return[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]}
function openFloor(fr,rid){const P=r3();if(!P||!fr)return;P.open(fr.id,1);const b=rid&&roomBox(fr,rid);if(b&&P.focus){P.focus(...b);setTimeout(()=>{const p2=r3();if(p2&&p2.room()===fr)p2.focus(...b)},80)}}
function work(setId,rid){const P=r3();if(!P)return;const was=floorOf(setId),fr=was||makeFloor(setId);if(!fr)return;close();openFloor(fr,rid);
 if(!was&&typeof msg==='function'){const m=fr._made||{};msg('Whole floor ready with '+fr.flr.rooms.length+' rooms and '+(m.walls||0)+' walls.'+(m.gear||m.runs?' Moved in from the rooms: '+(m.gear||0)+' item'+(m.gear===1?'':'s')+' and '+(m.runs||0)+' conduit run'+(m.runs===1?'':'s')+' (a copy of the rooms was saved first).':'')+' Add gear and pull conduit from room to room.')}}
/* a room that moved onto a whole floor opens the floor, aimed at that room */
window.psFloorGo=function(id){const P=r3();if(!P)return false;const r=P.rooms().find(x=>x.id===id);if(!r||!r.inFloor)return false;const fr=P.rooms().find(x=>x.id===r.inFloor&&x.flr);if(!fr)return false;openFloor(fr,id);return true};
window.psFloor={open,close,sets,setRooms,pick:pickRoom,floorOf,makeFloor,work,wallsFrom,get F(){return F}};
})();
