/* 068 (beta09t): devices, boxes and panels can sit IN the wall (flush) as well as on it (surface).
   o.fl=1: 032 wallSnap puts the front face on the wall line with the body behind it, and the
   "outside the room" check accepts it while its face is on a wall. Pipe from its top, bottom or back
   starts inside the wall. A "Mounting" row is added to the item's card. */
(function(){
const P=()=>window.ps3D;
const CAN=t=>{const T=(P().TYPES||{})[t];return !!T&&(T.dev&&!T.ceil||['panel','disc','jbox'].includes(t))};
function row(o){return '<div class="r3row flmt" style="align-items:center;gap:6px;margin:6px 0"><b style="font:700 14px system-ui;margin-right:4px">Mounting</b><button data-flmt="0" class="'+(o.fl?'':'on')+'">On the wall</button><button data-flmt="1" class="'+(o.fl?'on':'')+'">In the wall (flush)</button></div>'}
function deco(){const ps=P();if(!ps)return;const pn=document.getElementById('r3p');if(!pn)return;const o=ps.SEL&&ps.obj(ps.SEL);const ex=pn.querySelector('.flmt');
 if(!o||!CAN(o.type)){if(ex)ex.remove();return}const h=row(o);if(ex){if(ex.dataset.h!==h){ex.outerHTML=h;const n=pn.querySelector('.flmt');if(n)n.dataset.h=h}return}
 const t=document.createElement('template');t.innerHTML=h;const el=t.content.firstChild;el.dataset.h=h;const at=pn.querySelector('label.r3f');(at&&at.closest('.r3row')||pn.firstElementChild||pn).before(el)}
setInterval(deco,300);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-flmt]');if(!b)return;ev.preventDefault();ev.stopPropagation();const ps=P(),r=ps.room(),o=ps.SEL&&ps.obj(ps.SEL);if(!o||!r)return;
 const want=b.dataset.flmt==='1';ps.snap();const old={x:o.x,z:o.z,rot:o.rot,fl:o.fl};if(want)o.fl=1;else delete o.fl;ps.wallSnap(o,r);
 if(o.x===old.x&&o.z===old.z&&!!old.fl!==want&&!nearWall(o,r)){Object.assign(o,old);if(!old.fl)delete o.fl;ps.UNDO.pop();ps.tip('Move it against a wall first, then pick In the wall.');setTimeout(()=>ps.tip(''),3000);return}
 ps.save();ps.scene();ps.side();ps.tip(want?(o.name||'It')+' is set in the wall: the face is flush, the box is behind it. Pipe from its top, bottom or back runs inside the wall.':(o.name||'It')+' is on the wall surface.');setTimeout(()=>ps.tip(''),3500);deco()},true);
function nearWall(o,r){const ps=P();try{return ps.edges(r).some(E=>{const f=ps.front(o),fx=o.x+f.x*o.d/2,fz=o.z+f.z*o.d/2,s=(fx-E.ax)*E.ux+(fz-E.az)*E.uz;return s>=-.5&&s<=E.len+.5&&Math.hypot(E.ax+E.ux*s-fx,E.az+E.uz*s-fz)<1.5})}catch(e){return false}}
const css=document.createElement('style');css.textContent='.flmt button{min-height:48px;padding:0 12px;font-size:15px}.flmt button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}';document.head.appendChild(css);
window.psFlush={CAN,deco};
})();
