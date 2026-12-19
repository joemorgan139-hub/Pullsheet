/* ===== RFIs pinned to a spot on the drawing (build 13s): PM.rfi[i].pin = {k: drawing key, page, u, v} ===== */
(function(){
let placing=null;/* RFI id, or 'new' */
const COL={Draft:'#8a949d',Open:'#7b3fa0',Answered:'#2a9d4a',Closed:'#5f6b75'};
const num=r=>'RFI-'+String(r.no||0).padStart(3,'0');
const onPage=()=>(PM.rfi||[]).filter(r=>r.pin&&r.pin.k===S.key&&r.pin.page===S.page);
const prev=window.acDraw;window.acDraw=function(c){if(prev)prev(c);if(!S.key)return;const z=S.zoom;onPage().forEach(r=>{const x=r.pin.u*S.base.w,y=r.pin.v*S.base.h,s=13/z,t=num(r).replace('RFI-0','RFI-').replace('RFI-0','RFI-');
 c.save();c.fillStyle=COL[r.status]||COL.Open;c.strokeStyle='#fff';c.lineWidth=2/z;c.beginPath();c.moveTo(x,y-s);c.lineTo(x+s,y);c.lineTo(x,y+s);c.lineTo(x-s,y);c.closePath();c.fill();c.stroke();
 c.fillStyle='#fff';c.font='700 '+(11/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('?',x,y+.5/z);
 c.font='700 '+(11/z)+'px system-ui';c.textAlign='left';c.lineWidth=3.5/z;c.strokeStyle='#fff';c.lineJoin='round';const lb=t+(r.subject?' '+String(r.subject).slice(0,28):'');c.strokeText(lb,x+s+3/z,y);c.fillStyle=COL[r.status]||COL.Open;c.fillText(lb,x+s+3/z,y);c.restore()})};
window.rfiClick=function(e){const q=ptr(e);
 if(placing){const id=placing;placing=null;const pin={k:S.key,page:S.page,u:q.x/S.base.w,v:q.y/S.base.h};
  if(id==='new'){pmEdit('rfi',null,{pin,ref:(S.formName||prjCur().name)+', sheet '+S.page});msg('Fill in the RFI and tap Save. It stays pinned to this spot.');return true}
  const r=(PM.rfi||[]).find(x=>x.id===id);if(r){r.pin=pin;pmSave();draw();msg(num(r)+' is pinned here. Tap the purple mark any time to open it.')}return true}
 if(S.tool!=='pan'&&S.tool!=='note')return false;let best=null,bd=1e9;onPage().forEach(r=>{const d=Math.hypot(r.pin.u*S.base.w-q.x,r.pin.v*S.base.h-q.y)*S.zoom;if(d<22&&d<bd){bd=d;best=r}});
 if(best){pmEdit('rfi',best.id);return true}return false};
window.rfiPinBar=function(r,nw){if(nw&&!r.pin)return'<p class="sub" style="margin:8px 0 0">Save this RFI, then open it again to pin it on the drawing.</p>';
 const here=r.pin&&r.pin.k===S.key;return'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center"><span class="sub" style="font-weight:700">On the drawing:</span>'+
  (r.pin?(nw?'<span class="sub">Pinned on sheet '+r.pin.page+'.</span>':(here?'<button data-rfp="show" data-id="'+r.id+'">Show on plan</button>':'<span class="sub">Pinned on another drawing (sheet '+r.pin.page+').</span>')+'<button data-rfp="move" data-id="'+r.id+'">Move pin</button><button data-rfp="unpin" data-id="'+r.id+'">Remove pin</button>'):'<button data-rfp="pin" data-id="'+r.id+'">Pin on drawing</button>')+'</div>'};
function goTake(){$('#pmDlg').close();if(typeof showView==='function')showView('take')}
function startPin(id){if(!S.doc&&!S.img){msg('Open the drawing first, then pin the RFI.',true);return}goTake();placing=id;if(typeof setTool==='function')setTool('pan');msg(id==='new'?'Tap the spot on the plan the question is about.':'Tap the spot on the plan for this RFI.')}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-rfp]');if(ev.target.closest('#rfB')){startPin('new');return}if(!b)return;const r=(PM.rfi||[]).find(x=>x.id===b.dataset.id);if(!r)return;const a=b.dataset.rfp;
 if(a==='pin'||a==='move'){if(r.pin&&r.pin.k!==S.key&&a==='move'){msg('Open the drawing it is pinned on first.',true)}startPin(r.id)}
 else if(a==='unpin'){delete r.pin;pmSave();draw();$('#pmDlg').close();msg(num(r)+' is no longer pinned.')}
 else if(a==='show'){goTake();if(S.page!==r.pin.page&&typeof go==='function')go(r.pin.page);setTimeout(()=>{const x=r.pin.u*S.base.w*S.zoom,y=r.pin.v*S.base.h*S.zoom,v=$('#view');v.scrollLeft=x-v.clientWidth/2;v.scrollTop=y-v.clientHeight/2;draw()},120);msg(num(r)+(r.subject?': '+esc(r.subject):''))}});
window.psRfi={onPage,startPin};
})();
