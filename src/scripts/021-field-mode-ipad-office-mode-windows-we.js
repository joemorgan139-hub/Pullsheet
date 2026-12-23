/* ===== Field mode (iPad) / Office mode (Windows, web). Saved per device only, never synced. ===== */
(function(){
const KEY='psmode',isPad=()=>!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.save);
/* 22q, Joseph: "push the full version on the iPad": every device now starts in Office (all tools). Once, an iPad that was in Field is moved to Office; Field stays one tap away. */
try{if(!localStorage.getItem('psmode:full22q')){if(localStorage.getItem(KEY)==='field')localStorage.setItem(KEY,'office');localStorage.setItem('psmode:full22q','1')}}catch(e){}
function mode(){let m=null;try{m=localStorage.getItem(KEY)}catch(e){}return m==='field'||m==='office'?m:'office'}
window.psField=()=>mode()==='field';
function apply(){const f=psField();document.body.classList.toggle('field',f);document.querySelectorAll('[data-mode]').forEach(b=>b.textContent=f?'Field mode (switch to Office)':'Office mode (switch to Field)');
 if(f&&window.psCad&&psCad.C.on)psCad.off()}
function set(m){try{localStorage.setItem(KEY,m)}catch(e){}apply();if(typeof renderAsm==='function'&&!$('#asm').classList.contains('hide'))renderAsm();if(typeof pmRender==='function'&&!$('#pm').classList.contains('hide'))pmRender();
 msg(m==='field'?'Field mode: estimating, pricing, orders, panel schedules, reports and CAD tools are hidden on this device. Your data is not changed.':'Office mode: every tool is shown on this device.')}
document.addEventListener('click',ev=>{if(ev.target.closest('[data-mode]'))set(psField()?'office':'field')});
apply();dbg('mode '+mode()+(isPad()?' (iPad app)':''));
window.psMode={mode,set,isPad};
})();
