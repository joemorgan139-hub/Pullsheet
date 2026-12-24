/* 072 Ceiling and deck in 3D rooms. Original code for Pullsheet.
   r.h is the deck (the structure overhead, as before). r.ceil = height of a finished (drop) ceiling; none = open ceiling.
   On a whole floor each room can have its own: r.flr.rooms[i].ceil = inches, 'open', or missing (same as the floor).
   Conduit can run above a finished ceiling up to the deck; hangers still go to the deck. */
(function(){
const $$=id=>document.getElementById(id),P=()=>window.ps3D,esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const on=()=>localStorage.getItem('ps3d:ceilshow')!=='0';
function fin(v,r){return v>0&&v<r.h-.5?+v:null}
/* finished ceiling height at a spot, or null when the ceiling is open there */
function at(r,x,z){if(!r)return null;if(r.flr&&r.flr.rooms){const ps=P(),q=r.flr.rooms.find(q=>ps.inPoly(x,z,q.pts));if(q&&q.ceil!==undefined&&q.ceil!==null&&q.ceil!=='')return q.ceil==='open'?null:fin(+q.ceil,r)}return fin(+r.ceil,r)}
/* any finished ceiling in the room */
function any(r){return !!(fin(+r.ceil,r)||(r.flr&&r.flr.rooms&&r.flr.rooms.some(q=>q.ceil!=='open'&&fin(+q.ceil,r))))}
/* ceiling over a run: where its two ends are, the lower one */
function forRun(run,r){const ps=P(),A=ps.obj(run.a),B=run.b&&ps.obj(run.b);const c=[A,B].filter(Boolean).map(o=>at(r,o.x,o.z)).filter(v=>v!=null);return c.length?Math.min(...c):null}
const IN=v=>{const ps=P();return ps&&ps.ftin?ps.ftin(v):Math.round(v)+'"'};
const lab=(l,inp)=>'<label class="sub r3f">'+l+inp+'</label>';
function fields(r){const c=fin(+r.ceil,r),B=(k,l,o)=>'<button data-ceil="'+k+'"'+(o?' class="on"':'')+'>'+l+'</button>';
 let h='<div class="r3card" style="cursor:default;flex:1 1 100%"><b>Ceiling</b><div class="r3row" style="flex-wrap:wrap">'+B('open','Open ceiling',!c)+B('fin','Drop or finished ceiling',!!c)+'</div><div class="r3row">'+
  (c?lab('Ceiling height','<input data-ceilf="ceil" value="'+esc(IN(c))+'">'):'')+lab(c?'Deck height (structure above)':'Deck height (open to structure)','<input data-r3f="r.h" value="'+esc(IN(r.h))+'">')+'</div>'+
  '<p class="sub">'+(c?'Conduit can run above the ceiling, up to the deck ('+IN(r.h-c)+' of space). Hangers go to the deck.':'Everything is open up to the deck. Pick Drop or finished ceiling to run conduit above a ceiling.')+'</p>';
 if(r.flr&&r.flr.rooms&&r.flr.rooms.length){h+='<details class="r3sec"><summary>Ceilings by room</summary><p class="sub">Leave blank to use the setting above. Type a height like 9\' or the word open.</p>'+r.flr.rooms.map((q,i)=>'<div class="r3row" style="align-items:center"><span style="flex:1">'+esc(q.name)+'</span><input data-ceilr="'+i+'" style="width:110px" placeholder="same" value="'+esc(q.ceil==='open'?'open':q.ceil>0?IN(+q.ceil):'')+'"></div>').join('')+'</details>'}
 return h+'</div>'}
function redraw(){const ps=P();if(!ps)return;ps.save&&ps.save();ps.scene();ps.side()}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ceil]');if(!b||!$$('r3v'))return;const ps=P(),r=ps.room();if(!r)return;ps.snap();
 if(b.dataset.ceil==='open')delete r.ceil;else if(!fin(+r.ceil,r)){if(r.h<84){r.h=120}r.ceil=Math.max(72,Math.min(108,Math.round((r.h-24)/6)*6))}redraw()},true);
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!$$('r3v'))return;const ps=P(),r=ps&&ps.room();if(!r)return;
 if(t.dataset.ceilf==='ceil'){ev.stopImmediatePropagation();const x=ps.parseIn(ps.ftNum(t.value),null);if(x==null||x<60||x>r.h-2){ps.tip&&0;if(typeof msg==='function')msg('Type a ceiling height under the deck ('+IN(r.h)+'), like 9\'.',true);ps.side();return}ps.snap();r.ceil=Math.round(x*4)/4;redraw()}
 else if(t.dataset.ceilr!=null){ev.stopImmediatePropagation();const q=r.flr&&r.flr.rooms[+t.dataset.ceilr];if(!q)return;const v=t.value.trim();ps.snap();
  if(!v)delete q.ceil;else if(/^open/i.test(v))q.ceil='open';else{const x=ps.parseIn(ps.ftNum(v),null);if(x==null||x<60||x>r.h-2){if(typeof msg==='function')msg('Type a height under the deck ('+IN(r.h)+'), or the word open.',true);ps.side();return}q.ceil=Math.round(x*4)/4}redraw()}},true);
/* scan lines across a polygon at z: x spans inside */
function spans(Pp,z){const xs=[];for(let i=0,j=Pp.length-1;i<Pp.length;j=i++){const a=Pp[i],b=Pp[j];if((a[1]>z)!==(b[1]>z))xs.push(a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]))}xs.sort((a,b)=>a-b);const o=[];for(let i=0;i+1<xs.length;i+=2)o.push([xs[i],xs[i+1]]);return o}
function draw(g,r,T){if(!on())return;const ps=P(),regs=[];
 if(r.flr&&r.flr.rooms)r.flr.rooms.forEach(q=>{/* the room's own setting, else the floor's */const v=q.ceil==='open'?null:(q.ceil>0?fin(+q.ceil,r):fin(+r.ceil,r));if(v)regs.push([q.pts,v])});
 else{const c=fin(+r.ceil,r);if(c)regs.push([ps.poly(r),c])}
 if(!regs.length)return;const M=new T.MeshBasicMaterial({color:'#dfe5ec',transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}),LM=new T.LineBasicMaterial({color:0x9aa7b4,transparent:true,opacity:.55});
 regs.forEach(([Pp,c])=>{const tri=ps.earcut2(Pp),pos=[];tri.forEach(i=>pos.push(Pp[i][0],c,Pp[i][1]));const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));const m=new T.Mesh(ge,M);m.raycast=()=>{};m.renderOrder=2;m.userData={k:'ceil'};g.add(m);
  /* 2 ft ceiling grid */const ln=[],xs=Pp.map(p=>p[0]),zs=Pp.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
  for(let z=Math.ceil(z0/24)*24;z<z1;z+=24)spans(Pp,z).forEach(([a,b])=>ln.push(a,c,z,b,c,z));
  const PT=Pp.map(p=>[p[1],p[0]]);for(let x=Math.ceil(x0/24)*24;x<x1;x+=24)spans(PT,x).forEach(([a,b])=>ln.push(x,c,a,x,c,b));
  Pp.forEach((p,i)=>{const q=Pp[(i+1)%Pp.length];ln.push(p[0],c,p[1],q[0],c,q[1])});
  if(ln.length){const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(ln,3));const l=new T.LineSegments(lg,LM);l.raycast=()=>{};l.userData={k:'ceil'};g.add(l)}})}
/* code check for a run that goes above a finished ceiling */
function check(r,run,g,o,add){if(!any(r)||!g||!g.pts)return;let up=false;for(let i=0;i<g.pts.length&&!up;i++){const p=g.pts[i],c=at(r,p[0],p[2]);if(c!=null&&p[1]>c+.5)up=true}
 if(!up)return;const t=run.t||'EMT';
 if(/^(PVC|ENT|LFMC|LFNC)/.test(t))add('chk',o,'300.22(C)','Runs above the ceiling. If that space is used for return air (a plenum), '+t+' is not allowed there. Use EMT, RMC or MC.');
 add('info',o,'300.11(B)','Runs above the ceiling: support it from the building structure (deck), not from the ceiling grid or its wires.')}
/* the Height of the run card: "Above the ceiling" when there is one */
window.psCeil={at,any,forRun,fields,draw,check,on,toggle(){localStorage.setItem('ps3d:ceilshow',on()?'0':'1');return on()}};
/* top bar: show or hide the ceiling */
setInterval(()=>{const v=$$('r3v'),ps=P();if(!v||!ps)return;const r=ps.room(),top=v.querySelector('.r3top');if(!top)return;const ex=top.querySelector('[data-ceilv]'),want=!!(r&&any(r));
 if(!want){if(ex)ex.remove();return}if(ex)return;const b=document.createElement('button');b.dataset.ceilv='1';b.textContent='Ceiling';b.title='Show or hide the ceiling';b.classList.toggle('on',on());const nm=top.querySelector('.r3nm');(nm&&nm.nextSibling)?top.insertBefore(b,nm.nextSibling):top.appendChild(b)},400);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-ceilv]');if(!b)return;b.classList.toggle('on',psCeil.toggle());const ps=P();ps&&ps.scene()});
})();
