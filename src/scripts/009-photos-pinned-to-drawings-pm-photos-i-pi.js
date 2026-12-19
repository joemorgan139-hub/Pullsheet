/* ===== photos pinned to drawings: PM.photos[i].pin = {k: drawing key, page, u, v} ===== */
(function(){
let placing=null;
const onPage=()=>(PM.photos||[]).filter(p=>p.pin&&p.pin.k===S.key&&p.pin.page===S.page);
window.drawPhotoPins=function(c){if(!S.key)return;const z=S.zoom;onPage().forEach(p=>{const x=p.pin.u*S.base.w,y=p.pin.v*S.base.h,r=12/z;
 c.save();c.fillStyle='#0b6e99';c.strokeStyle='#fff';c.lineWidth=2/z;c.beginPath();if(c.roundRect)c.roundRect(x-r,y-r,2*r,2*r,4/z);else c.rect(x-r,y-r,2*r,2*r);c.fill();c.stroke();
 c.fillStyle='#fff';c.beginPath();c.rect(x-7/z,y-4/z,14/z,10/z);c.fill();c.fillStyle='#0b6e99';c.beginPath();c.arc(x,y+1/z,3/z,0,7);c.fill();c.fillStyle='#fff';c.fillRect(x-3/z,y-6.5/z,6/z,3/z);c.restore()});
 if(placing){}};
window.phClick=function(e){const q=ptr(e);
 if(placing){const p=(PM.photos||[]).find(x=>x.id===placing);placing=null;if(p){p.pin={k:S.key,page:S.page,u:q.x/S.base.w,v:q.y/S.base.h};pmSave();draw();phList();msg('Photo pinned. Tap the camera mark any time to see it.')}return true}
 if(S.tool!=='pan'&&S.tool!=='note')return false;let best=null,bd=1e9;onPage().forEach(p=>{const d=Math.hypot(p.pin.u*S.base.w-q.x,p.pin.v*S.base.h-q.y)*S.zoom;if(d<24&&d<bd){bd=d;best=p}});
 if(best){pmPhotoView(best.id);return true}return false};
function phList(){const el=document.getElementById('phList');if(!el)return;const l=S.key?onPage():[];
 el.innerHTML=l.length?'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">'+l.map(p=>'<button data-phgo="'+p.id+'" style="padding:0;width:64px;height:64px;border-radius:8px;overflow:hidden;border:1px solid var(--line)" title="'+esc(p.cap||'')+'"><img data-phid="'+esc(p.id)+'" src="'+phSrc(p)+'" alt="" style="width:100%;height:100%;object-fit:cover"></button>').join('')+'</div>':'<div class="sub" style="margin-top:4px">'+(S.key?'No photos on this page yet.':'Open a drawing first.')+'</div>'}
window.phPinBar=function(p){const here=p.pin&&p.pin.k===S.key;return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+(p.pin?(here?'<button data-phact="show" data-id="'+p.id+'">Show on plan</button>':'<span class="sub" style="align-self:center">Pinned on another drawing.</span>')+'<button data-phact="move" data-id="'+p.id+'">Move pin</button><button data-phact="unpin" data-id="'+p.id+'">Take off plan</button>':(S.key?'<button data-phact="move" data-id="'+p.id+'" class="on">Pin on the open drawing</button>':''))+'</div>'};
async function place(id){const d=document.getElementById('pmDlg');if(d&&d.open)d.close();showView('take');if(typeof setTool==='function')setTool('pan');placing=id;msg('Tap the plan where this photo was taken.')}
document.addEventListener('click',async e=>{const a=e.target.closest('[data-phact]');if(a){const p=(PM.photos||[]).find(x=>x.id===a.dataset.id);if(!p)return;const act=a.dataset.phact;
  if(act==='move'){place(p.id);return}
  if(act==='unpin'){delete p.pin;pmSave();const d=document.getElementById('pmDlg');if(d&&d.open)d.close();draw();phList();if(!$('#pm').classList.contains('hide'))pmRender();return}
  if(act==='show'){const d=document.getElementById('pmDlg');if(d&&d.open)d.close();showView('take');if(p.pin.page!==S.page)await go(p.pin.page);centerOn(p.pin.u*S.base.w,p.pin.v*S.base.h);return}}
 const g=e.target.closest('[data-phgo]');if(g){const p=PM.photos.find(x=>x.id===g.dataset.phgo);if(p){centerOn(p.pin.u*S.base.w,p.pin.v*S.base.h);pmPhotoView(p.id)}}});
document.addEventListener('change',async e=>{if(e.target.id!=='phPinIn')return;const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;if(!S.key){msg('Open a drawing first.',true);return}
 const src=await pmShrink(f);if(!src){msg('Could not read that photo.',true);return}PM.seq.photos=(PM.seq.photos||0)+1;const p=await phNew(src);p.no=PM.seq.photos;PM.photos.push(p);if(!pmSave()){PM.photos.pop();phForget(p);msg('Storage is full, so the photo was not saved. Delete old photos in Project, Photos.',true);return}
 phUpSoon();place(p.id)});
/* keep the side list current */
const oP=window.panel;if(typeof oP==='function'){window.panel=function(){const r=oP.apply(this,arguments);phList();return r};try{panel=window.panel}catch(e){}}
phList();
})();
