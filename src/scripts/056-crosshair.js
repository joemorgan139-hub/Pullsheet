/* ===== Crosshair cursor while counting, measuring and drawing (test copy beta08b). Written for Pullsheet.
   Joseph 2026-12-19: "when counting and measuring the cursor should be a crosshairs". The system crosshair is
   thin and the iPad trackpad pointer ignores it, so Pullsheet draws its own: same size on screen at every zoom,
   dark lines with a white edge so it shows on any plan, a gap in the middle so the exact point stays visible.
   Mouse, trackpad and pen only; fingers get no cursor. ===== */
(function(){
const TOOLS={count:1,linear:1,area:1,route:1,cal:1,zone:1};
const st=document.createElement('style');st.textContent='#ov.psXh{cursor:none!important}#psXh{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:40;display:none}#psXh svg{position:absolute;left:-30px;top:-30px;overflow:visible}';document.head.appendChild(st);
const el=document.createElement('div');el.id='psXh';el.setAttribute('aria-hidden','true');
const arm='M0 -30V-6M0 6V30M-30 0H-6M6 0H30';
el.innerHTML='<svg width="60" height="60" viewBox="-30 -30 60 60"><path d="'+arm+'" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="'+arm+'" stroke="#111" stroke-width="1.4" fill="none"/><circle r="1.3" fill="#c1121f"/></svg>';
document.body.appendChild(el);
function want(){if(typeof S==='undefined'||(!S.doc&&!S.img))return false;const c=window.psCad;if(c&&c.C&&c.C.on)return true;return !!TOOLS[S.tool]}
let last=null;
function show(e){const c=window.psCad,cad=!!(c&&c.C&&c.C.on),g=ov.style.cursor||'',on=e&&e.pointerType!=='touch'&&want()&&!(typeof spaceDown!=='undefined'&&spaceDown)&&!(/grabbing/.test(g)||(!cad&&/grab/.test(g)));ov.classList.toggle('psXh',on);el.style.display=on?'block':'none';if(on)el.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'}
ov.addEventListener('pointermove',e=>{last=e;show(e)},{passive:true});
ov.addEventListener('pointerdown',e=>{last=e;show(e)},{passive:true});
ov.addEventListener('pointerleave',()=>{last=null;show(null)},{passive:true});
/* tool changes, space-bar pan and scrolling: re-check with the last pointer spot */
const re=()=>{if(last)show(last)};addEventListener('keydown',re,true);addEventListener('keyup',re,true);addEventListener('click',()=>setTimeout(re,0),true);
window.psCrosshair={want,show,el};
})();
