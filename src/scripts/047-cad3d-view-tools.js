/* ===== 3D CAD view tools (conduit engine beta, test copy): side/iso views, near-orthographic lens, measure,
   cursor coordinates, layers, hide/isolate, section box, keyboard shortcuts, point editing, tap a knockout spot.
   Written for Pullsheet. Hooks: ps3D calls psCAD.built / after / side / tap / view. ===== */
(function(){
const S={ortho:false,lay:{walls:1,floor:1,equip:1,struct:1,conduit:1,supports:1,ws:1,pins:1,msr:1},hid:new Set(),iso:null,sec:null,msr:[],mpt:null,slot:null};
const P=()=>window.ps3D,$$=id=>document.getElementById(id);
const LAYS=[['walls','Walls and doors'],['floor','Floor and grid'],['equip','Equipment and boxes'],['struct','Beams, columns, pads'],['conduit','Conduit'],['supports','Supports'],['ws','Working space'],['pins','Code check pins'],['msr','Measurements']];
const css=document.createElement('style');css.textContent=
 '#r3v .r3cad{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:6px 10px;background:var(--panel);border-bottom:1px solid var(--line)}'+
 '#r3v .r3cad .xy{margin-left:auto;font:600 14px/1.2 system-ui;color:#1d252c;background:#eef1f4;border:1px solid var(--line);border-radius:8px;padding:6px 10px;min-width:250px;text-align:center}'+
 '#r3v .r3cad button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}'+
 '#r3ms{position:absolute;inset:0;pointer-events:none;overflow:hidden}#r3ms span{position:absolute;transform:translate(-50%,-50%);background:#1d252c;color:#fff;border-radius:6px;padding:2px 7px;font:700 13px/1.3 system-ui;white-space:nowrap}'+
 '#r3ms span.pin{background:#c1121f;transform:translate(-50%,-110%);border:2px solid #fff;cursor:pointer;pointer-events:auto}#r3ms span.pin.chk{background:#b26b00}#r3ms span.bl{background:#fff;color:#1d252c;border:1px solid #1d6fd6;font-size:12px;transform:translate(-50%,-140%)}';
document.head.appendChild(css);
const LENS={norm:32,ortho:2};
function bar(){const b=$$('r3cad');if(!b)return;const t=P().TOOL;
 b.innerHTML='<button data-cad="measure"'+(t==='measure'?' class="on"':'')+' title="M">Measure</button>'+
  (S.msr.length?'<button data-cad="mclear">Clear measures</button>':'')+
  '<button data-cad="ortho"'+(S.ortho?' class="on"':'')+' title="O">Flat view</button>'+
  '<button data-cad="fit" title="F">Fit</button>'+
  '<button data-cad="hide" title="H">Hide</button><button data-cad="iso"'+(S.iso?' class="on"':'')+' title="I">Only this</button>'+
  ((S.hid.size||S.iso)?'<button data-cad="unhide" title="U">Show all</button>':'')+
  '<button data-cad="layers">Layers</button><button data-cad="section"'+(S.sec&&S.sec.on?' class="on"':'')+'>Cut view</button>'+
  '<button data-cad="tools">Tools</button>'+
  '<span class="xy" id="r3xy">Point at something to see where it is</span>'}
function built(cv){bar();const host=cv.parentElement;if(!$$('r3ms')){const d=document.createElement('div');d.id='r3ms';host.appendChild(d)}
 const V=P().V;V.sc.onAfterRender=()=>overlay();if(S.ortho)lens(true,true);
 let q=0,lastEv=null;cv.addEventListener('pointermove',ev=>{lastEv=ev;/* not while turning or dragging: the readout is for pointing */if(ev.buttons)return;if(q)return;q=requestAnimationFrame(()=>{q=0;hover(lastEv)})});
 cv.addEventListener('pointerleave',()=>{const x=$$('r3xy');if(x)x.textContent='Point at something to see where it is'})}
function ray(ev){const V=P().V,T=V.T,cv=$$('r3c'),b=cv.getBoundingClientRect(),rc=new T.Raycaster();rc.setFromCamera(new T.Vector2((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1),V.cam);return rc}
function hover(ev){const x=$$('r3xy');if(!x||!P().V)return;const V=P().V,T=V.T,rc=ray(ev),h=rc.intersectObjects(V.meshes,false)[0];let p=h?h.point:null,on='';
 if(!p){const pl=new T.Plane(new T.Vector3(0,1,0),0),v=new T.Vector3();if(rc.ray.intersectPlane(pl,v))p=v,on='floor'}
 if(!p){x.textContent='Point at something to see where it is';return}const F=P().ftin;
 if(h){const u=h.object.userData,r=P().room();if(u.id){const o=P().obj(u.id);on=o?(o.name||''):''}else if(u.run){const run=r.runs.find(z=>z.id===u.run);on=run?(run.size||'3/4"')+' '+(run.t||'EMT')+(u.sup?' support':''):''}}
 x.textContent=(on?on+': ':'')+'from left '+F(p.x)+', from back '+F(p.z)+', height '+F(p.y)}
/* near-orthographic: a long lens from far away, so lines stay parallel (the bundled three.js has no orthographic camera) */
function lens(on,quiet){const V=P().V;if(!V)return;S.ortho=on;const c=V.cam,f0=c.fov,f1=on?LENS.ortho:LENS.norm;
 V.dist*=Math.tan(f0*Math.PI/360)/Math.tan(f1*Math.PI/360);c.fov=f1;c.near=on?20:1;c.far=on?2e6:40000;V.dmax=8000*Math.tan(LENS.norm*Math.PI/360)/Math.tan(f1*Math.PI/360);c.updateProjectionMatrix();if(!quiet){bar();P().draw3()}}
function kind(m,V){const u=m.userData||{};if(u.k==='ws')return 'ws';if(u.k==='grid'||m===V.floor)return 'floor';if(u.k==='msr')return 'msr';if(u.k==='pin')return 'pins';if(u.door)return 'walls';
 if((V.walls||[]).some(w=>w.m===m))return 'walls';if(u.run)return u.sup?'supports':'conduit';if(u.id){const o=P().obj(u.id),Ty=o&&P().TYPES[o.type];return Ty&&(Ty.struct||o.type==='pad')?'struct':'equip'}return null}
function after(g,r){const V=P().V,T=V.T;
 /* measurements */S.msr.forEach((m,i)=>mline(g,m.a,m.b,'#1d6fd6'));if(S.mpt){const k=dot(S.mpt,'#1d6fd6');g.add(k)}
 if(window.psRules&&psRules.pins)try{psRules.pins(g,r)}catch(x){console.warn(x)}
 const hide=new Set();g.children.forEach(m=>{const k=kind(m,V),u=m.userData||{},key=u.id||u.run;let off=k&&S.lay[k]===0;if(key&&S.hid.has(key))off=true;if(S.iso&&key&&!S.iso.has(key))off=true;if(S.iso&&k==='ws')off=true;if(off){m.visible=false;hide.add(m)}});
 if(hide.size)V.meshes=V.meshes.filter(m=>!hide.has(m));
 const s=S.sec;V.ren.clippingPlanes=s&&s.on?[new T.Plane(new T.Vector3(0,-1,0),+s.y1),new T.Plane(new T.Vector3(1,0,0),-s.x0),new T.Plane(new T.Vector3(-1,0,0),+s.x1),new T.Plane(new T.Vector3(0,0,1),-s.z0),new T.Plane(new T.Vector3(0,0,-1),+s.z1)]:[];
 if(s&&s.on)V.meshes=V.meshes.filter(m=>{const p=m.getWorldPosition(new T.Vector3());return p.y<=+s.y1+1&&p.x>=s.x0-1&&p.x<=+s.x1+1&&p.z>=s.z0-1&&p.z<=+s.z1+1});
 bar()}
function dot(p,col){const V=P().V,T=V.T,m=new T.Mesh(new T.BoxGeometry(1.6,1.6,1.6),new T.MeshBasicMaterial({color:col,depthTest:false}));m.position.set(p[0],p[1],p[2]);m.renderOrder=999;m.raycast=()=>{};m.userData={k:'msr'};return m}
function mline(g,a,b,col){const V=P().V,T=V.T,ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute([a[0],a[1],a[2],b[0],b[1],b[2]],3));const l=new T.Line(ge,new T.LineBasicMaterial({color:col,depthTest:false}));l.renderOrder=999;l.raycast=()=>{};l.userData={k:'msr'};g.add(l);g.add(dot(a,col));g.add(dot(b,col))}
function scr(p){const V=P().V,T=V.T,cv=$$('r3c'),v=new T.Vector3(p[0],p[1],p[2]).project(V.cam);if(v.z>1)return null;return[(v.x+1)/2*(V.cw||cv.clientWidth),(1-v.y)/2*(V.ch||cv.clientHeight)]}
function overlay(){const el=$$('r3ms');if(!el)return;let h='';const F=P().ftin;
 if(S.lay.msr)S.msr.forEach(m=>{const c=scr([(m.a[0]+m.b[0])/2,(m.a[1]+m.b[1])/2,(m.a[2]+m.b[2])/2]);if(c)h+='<span style="left:'+c[0]+'px;top:'+c[1]+'px">'+mtext(m)+'</span>'});
 if(S.lay.pins&&window.psRules&&psRules.pinList)psRules.pinList().forEach(p=>{const c=scr(p.p);if(c)h+='<span class="pin '+(p.st==='chk'?'chk':'')+'" data-cadpin="'+p.i+'" style="left:'+c[0]+'px;top:'+c[1]+'px">'+p.n+'</span>'});
 if(S.lay.msr&&window.psRules&&psRules.labels)psRules.labels().forEach(x=>{const c=scr(x.p);if(c)h+='<span class="bl" style="left:'+c[0]+'px;top:'+c[1]+'px">'+x.t+'</span>'});
 el.innerHTML=h}
function len(a,b){return Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])}
function inch(v){const F=P().ftin,x=Math.round(v*4)/4,w=Math.floor(x/12),i=x-w*12;return (w?w+"'-":'')+String(+i.toFixed(2))+'"'}
function mtext(m){const d=len(m.a,m.b),dx=Math.abs(m.b[0]-m.a[0]),dy=Math.abs(m.b[1]-m.a[1]),dz=Math.abs(m.b[2]-m.a[2]);return inch(d)+(dx>.1&&(dy>.1||dz>.1)||dy>.1&&dz>.1?' (across '+inch(dx)+', deep '+inch(dz)+', up '+inch(dy)+')':'')}
/* snap a picked point to conduit center lines, box corners and face centers */
function snapPt(h){const p=[h.point.x,h.point.y,h.point.z],u=h.object.userData||{},r=P().room();
 if(u.run&&!u.sup){const run=r.runs.find(z=>z.id===u.run),g=run&&P().route(run,r);if(g){let best=null;(g.pl||[]).forEach(sg=>{const a=sg[0],b=sg[1],ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L2=ab[0]*ab[0]+ab[1]*ab[1]+ab[2]*ab[2]||1;let t=((p[0]-a[0])*ab[0]+(p[1]-a[1])*ab[1]+(p[2]-a[2])*ab[2])/L2;t=Math.max(0,Math.min(1,t));let q=[a[0]+ab[0]*t,a[1]+ab[1]*t,a[2]+ab[2]*t];if(len(q,a)<2)q=a.slice();else if(len(q,b)<2)q=b.slice();const d=len(q,p);if(!best||d<best.d)best={q,d}});if(best)return best.q}}
 if(u.id){const o=P().obj(u.id);if(o){const X=P().axes(o),c=[o.x,o.y+o.h/2,o.z],pts=[];[-1,0,1].forEach(i=>[-1,0,1].forEach(j=>[-1,0,1].forEach(k=>{if(Math.abs(i)+Math.abs(j)+Math.abs(k)===0)return;pts.push([c[0]+X.Rt[0]*i*o.w/2+X.F[0]*k*o.d/2,c[1]+j*o.h/2,c[2]+X.Rt[2]*i*o.w/2+X.F[2]*k*o.d/2])})));let best=null;pts.forEach(q=>{const d=len(q,p);if(d<4&&(!best||d<best.d))best={q,d}});if(best)return best.q}}
 return p.map(v=>Math.round(v*4)/4)}
function tap(ev,h,floorAt){const ps=P(),t=ps.TOOL;
 if(t==='measure'){let p=h?snapPt(h):null;if(!p){const f=floorAt(0);if(!f)return true;p=[Math.round(f.x*4)/4,0,Math.round(f.z*4)/4]}
  if(!S.mpt){S.mpt=p;ps.tip('Now tap the second point.')}else{const m={a:S.mpt,b:p};S.msr.push(m);S.mpt=null;ps.tip(mtext(m)+'. Tap two more points, or Escape to stop.')}ps.scene();return true}
 if(t==='slot'){const r=ps.room(),run=r.runs.find(z=>z.id===S.slot.run),id=h&&h.object.userData.id;const o=run&&id&&ps.obj(id);
  if(!run||!o||(id!==run.a&&id!==run.b)){ps.tip('Tap the top, bottom or a side of '+(run?'the box this run '+(S.slot.end==='b'?'lands on':'leaves'):'the box')+'.');return true}
  const f=faceAt(o,h.point);if(!f){ps.tip('Tap the top, bottom, back, left side or right side.');return true}
  ps.snap();const end=id===run.a?'a':'b';run[end+'f']=f.face;run[end+'o']=f.off;if(f.dn!=null)run[end+'dn']=f.dn;if(f.bk!=null)run[end+'d']=f.bk;else delete run[end+'d'];ps.TOOL=null;S.slot=null;ps.tip('Knockout set: '+f.text);setTimeout(()=>ps.tip(''),3000);ps.save();ps.scene();ps.side();return true}
 return false}
function faceAt(o,pt){const X=P().axes(o),rel=[pt.x-o.x,pt.y-(o.y+o.h/2),pt.z-o.z],q=v=>Math.round(v*4)/4,ru=rel[0]*X.Rt[0]+rel[2]*X.Rt[2],fu=rel[0]*X.F[0]+rel[2]*X.F[2];
 const bk=q(fu+o.d/2),bt=', '+inch(bk)+' from the back';if(Math.abs(fu+o.d/2)<.6&&rel[1]<o.h/2-.6&&rel[1]>-o.h/2+.6){const dn=q(o.y+o.h-pt.y);return{face:'back',off:q(ru),dn,text:'back, '+inch(dn)+' down from the top'}}
 if(rel[1]>o.h/2-.6)return{face:'top',off:q(ru),bk,text:'top'+bt+', '+inch(Math.abs(q(ru)))+(Math.abs(ru)<.13?' (center)':ru>0?' right of center':' left of center')};
 if(rel[1]<-o.h/2+.6)return{face:'bottom',off:q(ru),bk,text:'bottom'+bt+', '+inch(Math.abs(q(ru)))+(ru>0?' right of center':' left of center')};
 if(Math.abs(Math.abs(ru)-o.w/2)<.6){const dn=q(o.y+o.h-pt.y);return{face:ru>0?'right':'left',off:q(fu),dn,text:(ru>0?'right':'left')+' side, '+inch(dn)+' down from the top'}}return null}
function view(k){}
/* side panel pages: layers, cut view, tools; plus extra cards under a selected run */
function side(sd,r,h){const ps=P(),e=ps.esc;
 if(sd==='cadlay')return '<h3>Layers</h3><p class="sub">Turn parts of the model on or off. This only changes what you see.</p>'+LAYS.map(([k,n])=>'<label class="r3chk"><input type="checkbox" data-cadl="'+k+'"'+(S.lay[k]?' checked':'')+'> '+n+'</label>').join('');
 if(sd==='cadsec'){const s=S.sec||{};return '<h3>Cut view</h3><p class="sub">Cut away everything above a height or outside a box, to see inside crowded spots. Nothing is changed in the model.</p><label class="r3chk"><input type="checkbox" data-cads="on"'+(s.on?' checked':'')+'> Cut the view</label>'+
  (s.on?'<div class="r3row">'+ps.fld('Cut height',ps.tin('cs.y1',ps.ftin(s.y1)))+'</div><div class="r3row">'+ps.fld('From left, start',ps.tin('cs.x0',ps.ftin(s.x0)))+ps.fld('From left, end',ps.tin('cs.x1',ps.ftin(s.x1)))+'</div><div class="r3row">'+ps.fld('From back, start',ps.tin('cs.z0',ps.ftin(s.z0)))+ps.fld('From back, end',ps.tin('cs.z1',ps.ftin(s.z1)))+'</div><div class="r3row"><button data-cad="secsel">Box around the selected item</button></div>':'')}
 if(sd==='cadtool'){let t='<h3>Tools</h3>';(window.psCADtools||[]).forEach(f=>{try{t+=f(r)}catch(x){console.warn(x)}});return t+'<h3>Keyboard</h3><p class="sub">Ctrl+Z undo, Ctrl+Y or Ctrl+Shift+Z redo, M measure, O flat view, F fit, H hide, I only this, U show all, 1 3D, 2 top, 3 front, 4 side, 5 iso, Esc stop.</p>'}
 if(sd==='sel'){const run=r.runs.find(x=>x.id===ps.SEL);if(run){let c='<h3>Knockouts</h3><p class="sub">Tap the exact spot on the box. It sets the face and the distance from center.</p><div class="r3row"><button data-cad="slot" data-end="a">Tap where it leaves</button>'+(run.b?'<button data-cad="slot" data-end="b">Tap where it lands</button>':'')+'</div>';
   if(!run.bk){c+='<div class="r3row"><button data-cad="nextto" data-end="a">Put it next to the others</button></div>';if(!(run.pts&&run.pts.length))c+='<h3>Change the route without redrawing</h3><p class="sub">Turns the automatic route into points you can type in, move, add or remove.</p><button data-cad="editpts">Edit the points</button>'}
   (window.psCADrun||[]).forEach(f=>{try{c+=f(run,r)}catch(x){console.warn(x)}});
   const i=h.indexOf('<h3>Supports</h3>');h=i>=0?h.slice(0,i)+c+h.slice(i):h+c}else{const o=ps.obj(ps.SEL);if(o)(window.psCADobj||[]).forEach(f=>{try{h+=f(o,r)}catch(x){console.warn(x)}})}}
 return h}
/* the automatic route turned into typed points (route becomes "as drawn"; the ends stay on the boxes) */
function editPts(run,r){const R=P().routePts(run,r);if(!R)return false;const p=R.p,s=P().SIDEF;let a=1+(s(run.af)?1:0),b=p.length-(run.b?1+(s(run.bf)?1:0):0);const mid=p.slice(a,b);P().snap();run.pts=mid.map(q=>q.map(v=>Math.round(v*4)/4));run.rt='direct';return true}
/* place next to the other single runs on the same face, at locknut spacing (center out) */
function nextTo(run,r){const ps=P(),A=ps.obj(run.a);if(!A)return 'No box.';const f=run.af||'top',oth=r.runs.filter(x=>x!==run&&!x.bk&&x.a===run.a&&(x.af||'top')===f);if(!oth.length)return 'No other runs leave that face yet.';
 const ln=x=>psCE.locknut(x.size||'3/4"')||((psCE.od(x.size||'3/4"',x.t||'EMT')||1)+.5),W=ps.SIDEF(f)?A.d:A.w,taken=oth.map(x=>({o:+x.ao||0,ln:ln(x)}));let best=null;
 taken.forEach(t=>[-1,1].forEach(sg=>{const o=t.o+sg*((t.ln+ln(run))/2+.25);if(Math.abs(o)+ln(run)/2>W/2-.5)return;if(taken.some(q=>Math.abs(q.o-o)<(q.ln+ln(run))/2+.25-1e-6))return;if(!best||Math.abs(o)<Math.abs(best))best=o}));
 if(best==null)return 'No room left on that face at locknut spacing.';ps.snap();run.ao=Math.round(best*1e4)/1e4;return ''}
function secAround(){const ps=P(),r=ps.room(),o=ps.obj(ps.SEL),run=r.runs.find(x=>x.id===ps.SEL);let b=null;
 if(o)b={x0:o.x-Math.max(o.w,o.d)/2-36,x1:o.x+Math.max(o.w,o.d)/2+36,z0:o.z-Math.max(o.w,o.d)/2-36,z1:o.z+Math.max(o.w,o.d)/2+36,y1:Math.min(r.h,o.y+o.h+48)};
 else if(run){const g=ps.route(run,r);if(g){const xs=[],ys=[],zs=[];g.pl.forEach(s=>[s[0],s[1]].forEach(p=>{xs.push(p[0]);ys.push(p[1]);zs.push(p[2])}));b={x0:Math.min(...xs)-24,x1:Math.max(...xs)+24,z0:Math.min(...zs)-24,z1:Math.max(...zs)+24,y1:Math.min(r.h,Math.max(...ys)+24)}}}
 if(!b){ps.tip('Select something first.');setTimeout(()=>ps.tip(''),2500);return}S.sec=Object.assign({on:true},b)}
function setSide(k){const ps=P();ps.SIDE=k;ps.side()}
document.addEventListener('pointerdown',ev=>{if(!$$('r3v'))return;const pin=ev.target.closest&&ev.target.closest('[data-cadpin]');if(pin&&window.psRules){ev.preventDefault();ev.stopPropagation();psRules.goPin(+pin.dataset.cadpin)}},true);
document.addEventListener('click',ev=>{if(!$$('r3v'))return;
 const b=ev.target.closest('[data-cad]');if(!b)return;const a=b.dataset.cad,ps=P(),r=ps.room();
 if(a==='measure'){if(ps.TOOL==='measure'){ps.TOOL=null;S.mpt=null;ps.tip('')}else{ps.TOOL='measure';S.mpt=null;ps.tip('Tap the first point. It snaps to conduit center lines and box corners.')}ps.scene();ps.side()}
 else if(a==='mclear'){S.msr=[];S.mpt=null;ps.scene()}
 else if(a==='ortho')lens(!S.ortho);
 else if(a==='fit')ps.view(ps.V.vk||'3d');
 else if(a==='hide'){if(!ps.SEL){ps.tip('Select something first.');setTimeout(()=>ps.tip(''),2500);return}S.hid.add(ps.SEL);ps.SEL=null;ps.scene();ps.side()}
 else if(a==='iso'){if(S.iso){S.iso=null}else{if(!ps.SEL){ps.tip('Select something first.');setTimeout(()=>ps.tip(''),2500);return}S.iso=isoSet(ps.SEL,r)}ps.scene()}
 else if(a==='unhide'){S.hid.clear();S.iso=null;ps.scene()}
 else if(a==='layers')setSide('cadlay');else if(a==='section')setSide('cadsec');else if(a==='tools')setSide('cadtool');
 else if(a==='secsel'){secAround();ps.scene();ps.side()}
 else if(a==='slot'){S.slot={run:ps.SEL,end:b.dataset.end};ps.TOOL='slot';ps.tip('Tap the exact spot on the '+(b.dataset.end==='b'?'box it lands on':'box it leaves')+'.')}
 else if(a==='nextto'){const run=r.runs.find(x=>x.id===ps.SEL);if(!run)return;const er=nextTo(run,r);if(er){ps.tip(er);setTimeout(()=>ps.tip(''),3000)}else{ps.save();ps.scene();ps.side()}}
 else if(a==='editpts'){const run=r.runs.find(x=>x.id===ps.SEL);if(run&&editPts(run,r)){ps.save();ps.scene();ps.side()}}
 else if(window.psCADclick)window.psCADclick(a,b,ev)});
/* selecting something for "Only this": a group brings its members, a run brings its boxes */
function isoSet(id,r){const s=new Set([id]),run=r.runs.find(x=>x.id===id);if(run){s.add(run.a);if(run.b)s.add(run.b);if(run.bk)r.runs.filter(x=>x.bk===run.bk).forEach(x=>s.add(x.id))}else r.runs.filter(x=>x.a===id||x.b===id).forEach(x=>s.add(x.id));return s}
document.addEventListener('change',ev=>{if(!$$('r3v'))return;const t=ev.target,ps=P();
 if(t.dataset.cadl){S.lay[t.dataset.cadl]=t.checked?1:0;ps.scene();return}
 if(t.dataset.cads){if(t.checked){const r=ps.room();S.sec=S.sec||{x0:0,x1:r.w,z0:0,z1:r.l,y1:Math.round(r.h*.6)};S.sec.on=true}else if(S.sec)S.sec.on=false;ps.scene();ps.side();return}
 const k=t.dataset&&t.dataset.r3f;if(k&&/^cs\./.test(k)&&S.sec){const x=ps.parseIn(ps.ftNum(t.value),null);if(x!=null)S.sec[k.slice(3)]=x;ps.scene();ev.stopImmediatePropagation()}},true);
addEventListener('keydown',ev=>{if(!$$('r3v'))return;if(ev.target.closest&&ev.target.closest('input,select,textarea'))return;const ps=P(),k=ev.key.toLowerCase(),mod=ev.ctrlKey||ev.metaKey;let done=true;
 if(mod&&k==='z'){ev.shiftKey?ps.redo():ps.undo()}else if(mod&&k==='y')ps.redo();else if(mod||ev.altKey)done=false;
 else if(k==='m')$$('r3cad').querySelector('[data-cad="measure"]').click();else if(k==='o')lens(!S.ortho);else if(k==='f')ps.view(ps.V.vk||'3d');
 else if(k==='h')$$('r3cad').querySelector('[data-cad="hide"]').click();else if(k==='i')$$('r3cad').querySelector('[data-cad="iso"]').click();else if(k==='u'){S.hid.clear();S.iso=null;ps.scene()}
 else if(['1','2','3','4','5'].includes(k))ps.view(['3d','top','front','side','iso'][+k-1]);else done=false;
 if(done){ev.preventDefault();ev.stopPropagation()}},true);
window.psCAD={built,after,side,tap,view,lens,S,snapPt,faceAt,editPts,nextTo,inch,mtext,bar};
})();
