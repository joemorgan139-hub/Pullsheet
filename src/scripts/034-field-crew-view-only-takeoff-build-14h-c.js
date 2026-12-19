/* ===== Field crew: view-only takeoff (build 14h). Crew can look, mark installed work, add photos and RFIs, but not change counts, runs, scale or items. ===== */
(function(){
const crew=()=>document.body.classList.contains('crew');
const say=()=>msg('View only. As field crew you can look at the takeoff, mark installed work, and add photos and RFIs. Ask your foreman to change counts.',true);
const pk=window.pickItem;
if(typeof pk==='function')window.pickItem=function(id){if(!crew())return pk.apply(this,arguments);S.item=id;S.pts=[];if(typeof setTool==='function')setTool('pan');say()};
const BLOCK='#items .x,#items .cp,#addItem,#tCal,#tMu,#cadB,#olAdd,#abRed,#abSet,#acB,#lgB,#undo,#undo2,#done,[data-fd="count"],[data-fd="run"],[data-fd="undo"],[data-fd="done"],#preset,#cont';
['click','pointerdown','change','input'].forEach(t=>document.addEventListener(t,ev=>{if(!crew())return;const el=ev.target.closest&&ev.target.closest(BLOCK);if(!el)return;ev.stopPropagation();ev.preventDefault();if(t==='click')say()},true));
/* a stray tool left on from before: put it back to Pan */
setInterval(()=>{if(crew()&&typeof S!=='undefined'&&S.tool&&!['pan','note'].includes(S.tool)&&!(window.psInst&&psInst.IN&&psInst.IN.on)&&typeof setTool==='function')setTool('pan')},1500);
})();
