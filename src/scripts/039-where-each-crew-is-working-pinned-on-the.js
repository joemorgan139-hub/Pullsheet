/* ===== Where each crew is working, pinned on the plan (build 14h). PM.crewloc = [{id,date,who,note,k,page,u,v}] ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
let placing=null,DAY='';
const L=()=>{if(!Array.isArray(PM.crewloc))PM.crewloc=[];return PM.crewloc};
const day=()=>DAY||today();
const COLS=['#0a6a8f','#c2185b','#2a9d4a','#e08a00','#7b3fa0','#00897b','#d62828','#5d4037'];
const col=r=>COLS[Math.abs([...String(r.who||'?')].reduce((h,c)=>h*31+c.charCodeAt(0)|0,7))%COLS.length];
const ini=s=>String(s||'?').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const onPage=()=>L().filter(r=>r.date===day()&&r.k&&r.k===S.key&&r.page===S.page);
const prev=window.acDraw;window.acDraw=function(c){if(prev)prev(c);if(!S.key)return;const z=S.zoom;onPage().forEach(r=>{const x=r.u*S.base.w,y=r.v*S.base.h,s=14/z,cl=col(r);
 c.save();c.fillStyle=cl;c.strokeStyle='#fff';c.lineWidth=2.5/z;c.beginPath();c.arc(x,y,s,0,7);c.fill();c.stroke();
 c.fillStyle='#fff';c.font='800 '+(11/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(ini(r.who),x,y+.5/z);
 const lb=(r.who||'Crew')+(r.note?' – '+String(r.note).slice(0,32):'');c.font='700 '+(12/z)+'px system-ui';c.textAlign='left';c.lineJoin='round';c.lineWidth=4/z;c.strokeStyle='#fff';c.strokeText(lb,x+s+4/z,y);c.fillStyle=cl;c.fillText(lb,x+s+4/z,y);c.restore()})};
const pc=window.rfiClick;window.rfiClick=function(ev){const q=ptr(ev);
 if(placing){const r=L().find(x=>x.id===placing);placing=null;if(r){Object.assign(r,{k:S.key,page:S.page,u:q.x/S.base.w,v:q.y/S.base.h});pmSave();draw();msg(e(r.who||'Crew')+' is on the plan here for '+e(r.date)+'.');setTimeout(open,350)}return true}
 if(S.tool==='pan'||S.tool==='note'){let best=null,bd=1e9;onPage().forEach(r=>{const d=Math.hypot(r.u*S.base.w-q.x,r.v*S.base.h-q.y)*S.zoom;if(d<22&&d<bd){bd=d;best=r}});if(best){open();return true}}
 return pc?pc(ev):false};
function names(){const s=new Set();try{(PM.look&&PM.look.ppl||[]).forEach(n=>s.add(n));(PM.time||[]).forEach(r=>r.who&&s.add(r.who.trim()));(PM.dir||[]).forEach(r=>r.name&&s.add(r.name))}catch(err){}return [...s].filter(Boolean).sort()}
function render(d){const D=day(),l=L().filter(r=>r.date===D),hasPlan=!!(S.doc||S.img);
 d.innerHTML='<h2 style="margin:0 0 4px">Crew locations</h2><p class="sub" style="margin:0 0 8px">Pin where each crew or worker is working on the plan. Everyone on the project sees the pins for the day they pick.</p>'+
  '<div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap"><button data-cw="dprev" style="min-height:44px">◀</button><label class="sub" style="font-weight:700">Day<input type="date" id="cwDay" value="'+e(D)+'" style="display:block;min-height:44px;font-size:16px"></label><button data-cw="dnext" style="min-height:44px">▶</button><span class="sp" style="flex:1"></span><button data-cw="copy" style="min-height:44px">Copy the day before</button></div>'+
  '<datalist id="cwNames">'+names().map(n=>'<option value="'+e(n)+'">').join('')+'</datalist>'+
  '<div style="margin-top:8px">'+(l.length?l.map(r=>'<div class="pmr" style="cursor:default;gap:6px;flex-wrap:wrap" data-cwid="'+e(r.id)+'"><span style="width:30px;height:30px;border-radius:50%;background:'+col(r)+';color:#fff;display:grid;place-items:center;font-weight:800;font-size:12px;flex:none">'+e(ini(r.who))+'</span><input data-cwf="who" list="cwNames" value="'+e(r.who||'')+'" placeholder="Crew or worker" style="flex:1;min-width:140px;min-height:44px;font-size:16px"><input data-cwf="note" value="'+e(r.note||'')+'" placeholder="Area or task" style="flex:1.4;min-width:160px;min-height:44px;font-size:16px">'+
   (r.k?(r.k===S.key?'<button data-cw="show">Show</button>':'<span class="sub">On another drawing (sheet '+r.page+')</span>')+'<button data-cw="pin">Move pin</button>':'<button data-cw="pin" class="on">Place on plan</button>')+'<button data-cw="del" class="danger">Remove</button></div>').join(''):'<p class="sub">Nobody placed for this day yet.</p>')+'</div>'+
  '<div class="bar" style="padding:8px 0 0;border:0;background:none;gap:8px"><button data-cw="add" class="on">+ Add crew</button></div>'+(hasPlan?'':'<p class="sub">Open the drawing first to place pins.</p>')+
  '<div id="cwM" class="sub"></div><div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px"><button data-cw="x">Close</button><span class="sp"></span><button data-cw="print">Print crew map</button></div>'}
async function printMap(){const D=day(),l=L().filter(r=>r.date===D);if(!(S.doc||S.img)){msg('Open the drawing first.',true);return}const bl=await pageBlob(2);const url=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(bl)});
 const P=PM.proj||{};const h='<!DOCTYPE html><html><head><meta charset="utf-8"><title>Crew map '+e(D)+'</title><style>@page{size:letter landscape;margin:8mm}body{font:12px system-ui,Arial,sans-serif;margin:0}h1{font-size:16px;margin:0 0 4px}img{max-width:100%;max-height:150mm;border:1px solid #ccc}td{padding:2px 8px 2px 0}</style></head><body><h1>Crew map: '+e(P.name||'')+' · '+e(D)+'</h1><img src="'+url+'"><table>'+l.map(r=>'<tr><td><b style="color:'+col(r)+'">'+e(ini(r.who))+'</b></td><td><b>'+e(r.who||'')+'</b></td><td>'+e(r.note||'')+'</td><td>'+(r.k===S.key&&r.page===S.page?'':(r.k?'(other sheet)':'(not placed)'))+'</td></tr>').join('')+'</table></body></html>';
 const ok=await printDoc(h);if(!ok)msg('Printing is not available here.',true)}
function open(){let d=$$('cwDlg');if(!d){d=document.createElement('dialog');d.id='cwDlg';d.style.width='min(860px,97vw)';document.body.appendChild(d);
  d.addEventListener('change',ev=>{const t=ev.target;if(t.id==='cwDay'){if(/^\d{4}-\d\d-\d\d$/.test(t.value))DAY=t.value;render(d);draw();return}const row=t.closest('[data-cwid]');if(row&&t.dataset.cwf){const r=L().find(x=>x.id===row.dataset.cwid);if(r){r[t.dataset.cwf]=t.value.trim();pmSave();draw()}}});
  d.addEventListener('click',ev=>{const b=ev.target.closest('[data-cw]');if(!b)return;const a=b.dataset.cw,row=b.closest('[data-cwid]'),r=row&&L().find(x=>x.id===row.dataset.cwid);
   if(a==='x'){d.close();return}
   if(a==='dprev'||a==='dnext'){const x=new Date(+day().slice(0,4),+day().slice(5,7)-1,+day().slice(8,10));x.setDate(x.getDate()+(a==='dprev'?-1:1));DAY=dstr(x);render(d);draw();return}
   if(a==='add'){L().push({id:uid(),date:day(),who:'',note:''});pmSave();render(d);const ins=d.querySelectorAll('[data-cwf="who"]');if(ins.length)ins[ins.length-1].focus();return}
   if(a==='copy'){const before=L().filter(x=>x.date<day()).map(x=>x.date).sort().pop();if(!before){$$('cwM').textContent='No earlier day to copy.';return}const have=new Set(L().filter(x=>x.date===day()).map(x=>x.who));let n=0;L().filter(x=>x.date===before&&!have.has(x.who)).forEach(x=>{L().push(Object.assign({},x,{id:uid(),date:day()}));n++});pmSave();render(d);draw();$$('cwM').textContent=n+' copied from '+before+'.';return}
   if(a==='print'){printMap();return}
   if(!r)return;
   if(a==='del'){if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again';return}PM.crewloc=L().filter(x=>x!==r);pmSave();render(d);draw();return}
   if(a==='pin'){if(!(S.doc||S.img)){$$('cwM').textContent='Open the drawing first.';return}if(r.k&&r.k!==S.key){$$('cwM').textContent='That pin is on another drawing. It moves to this one.'}placing=r.id;d.close();if(typeof showView==='function')showView('take');if(typeof setTool==='function')setTool('pan');msg('Tap where '+e(r.who||'this crew')+' is working.');return}
   if(a==='show'){d.close();if(typeof showView==='function')showView('take');const go_=async()=>{if(S.page!==r.page&&typeof go==='function')await go(r.page);const x=r.u*S.base.w*S.zoom,y=r.v*S.base.h*S.zoom,v=$$('view');v.scrollLeft=x-v.clientWidth/2;v.scrollTop=y-v.clientHeight/2;draw()};go_()}})}
 render(d);if(!d.open)d.showModal()}
function btn(){const rf=$$('rfB');if(!rf||$$('cwB'))return;const b=document.createElement('button');b.id='cwB';b.textContent='Crew locations';b.style.cssText='width:100%;margin-top:6px;min-height:44px';rf.parentElement.after(b);b.onclick=open}
btn();addEventListener('load',btn);
window.psCrewMap={open,L,onPage,day:()=>day(),setDay:d=>{DAY=d}};
})();
