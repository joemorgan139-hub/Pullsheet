/* ===== Crosshair cursor while counting, measuring and drawing (test copy beta08b). Written for Pullsheet.
   Joseph 2026-12-19: "when counting and measuring the cursor should be a crosshairs". The system crosshair is
   thin and the iPad trackpad pointer ignores it, so Pullsheet draws its own: same size on screen at every zoom,
   dark lines with a white edge so it shows on any plan, a gap in the middle so the exact point stays visible.
   Mouse, trackpad and pen only; fingers get no cursor. ===== */
(function(){
const TOOLS={count:1,linear:1,area:1,route:1,cal:1,zone:1};
const st=document.createElement('style');st.textContent='#psXhH,#psXhV{position:fixed;pointer-events:none;z-index:39;display:none;background:rgba(17,17,17,.55);box-shadow:0 0 0 1px rgba(255,255,255,.55)}#psXhH{height:1px}#psXhV{width:1px}#r3c,#flc{cursor:crosshair}#ov.psXh{cursor:none!important}#psXh{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:40;display:none}#psXh svg{position:absolute;left:-30px;top:-30px;overflow:visible}';document.head.appendChild(st);
const el=document.createElement('div');el.id='psXh';el.setAttribute('aria-hidden','true');
const arm='M0 -30V-6M0 6V30M-30 0H-6M6 0H30';
el.innerHTML='<svg width="60" height="60" viewBox="-30 -30 60 60"><path d="'+arm+'" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="'+arm+'" stroke="#111" stroke-width="1.4" fill="none"/><circle r="1.3" fill="#c1121f"/></svg>';
document.body.appendChild(el);
/* 2026-12-22n, Joseph: "cross hairs for the mouse": thin lines across the whole plan that follow the mouse, in every tool (the hand stays while panning). Tools box: "Crosshair lines" turns them off (localStorage psxh:full='0'). */
const lh=document.createElement('div'),lv=document.createElement('div');lh.id='psXhH';lv.id='psXhV';document.body.appendChild(lh);document.body.appendChild(lv);
/* 22p, Joseph: the full-screen lines were too much; they are now off unless ticked on */const full=()=>localStorage.getItem('psxh:full')==='1';
function lines(e,on){if(!on){lh.style.display=lv.style.display='none';return}const v=document.getElementById('view'),R=(v||ov).getBoundingClientRect();const x=e.clientX,y=e.clientY;if(x<R.left||x>R.right||y<R.top||y>R.bottom){lh.style.display=lv.style.display='none';return}
 lh.style.display=lv.style.display='block';lh.style.left=R.left+'px';lh.style.width=R.width+'px';lh.style.top=y+'px';lv.style.top=R.top+'px';lv.style.height=R.height+'px';lv.style.left=x+'px'}
/* 22p, Joseph: "I still see the grab hand": the small crosshair is the pointer on the plan in every tool, panning included */function want(){if(typeof S==='undefined'||(!S.doc&&!S.img))return false;return true}
let last=null;
function show(e){const c=window.psCad,cad=!!(c&&c.C&&c.C.on),g=ov.style.cursor||'',on=!!(e&&e.pointerType!=='touch'&&want());ov.classList.toggle('psXh',on);el.style.display=on?'block':'none';if(on)el.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)';
 const plan=typeof S!=='undefined'&&(S.doc||S.img),drag=/grabbing/.test(g)||(typeof mpan!=='undefined'&&mpan);lines(e,!!(e&&e.pointerType!=='touch'&&plan&&full()&&!drag))}
ov.addEventListener('pointermove',e=>{last=e;show(e)},{passive:true});
ov.addEventListener('pointerdown',e=>{last=e;show(e)},{passive:true});
ov.addEventListener('pointerleave',()=>{last=null;show(null)},{passive:true});
/* tool changes, space-bar pan and scrolling: re-check with the last pointer spot */
const re=()=>{if(last)show(last)};addEventListener('keydown',re,true);addEventListener('keyup',re,true);addEventListener('click',()=>setTimeout(re,0),true);
document.addEventListener('change',ev=>{if(ev.target&&ev.target.id==='xhFull'){localStorage.setItem('psxh:full',ev.target.checked?'1':'0');re()}});
const xf=()=>{const c=document.getElementById('xhFull');if(c)c.checked=full()};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',xf);else xf();
window.psCrosshair={want,show,el,lh,lv,full};
})();
