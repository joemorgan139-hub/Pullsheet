/* ===== Prefab and kitting lists by area (sheet/floor, room, or both) ===== */
(function(){
const e=x=>esc(x==null?'':String(x)),ST=[['','Not started'],['kit','Kitted'],['built','Prefab built'],['sent','Sent to site']];
function K(){if(!PM.kits||typeof PM.kits!=='object')PM.kits={};const k=PM.kits;k.nm=k.nm||{};k.st=k.st||{};k.by=k.by||'sheet';if(!S.zones.length&&k.by!=='sheet')k.by='sheet';return k}
const pk=p=>(S.key||'')+'|p'+p;
function sheetName(p){return K().nm[pk(p)]||('Sheet '+p)}
function roomName(z){if(!z)return 'Not in any room';const r=rooms().find(x=>x.id===z);return r?r.name:'Room'}
function split(it,by){const o={};S.meas.forEach(m=>{if(m.item!==it.id)return;
  if(by==='sheet'){const k='p'+m.page,x=o[k]||(o[k]={n:0,q:0,p:m.page,z:null});x.q+=m.qty;x.n++;return}
  const seen={};contribs(m).forEach(c=>{const z=zoneAt(m.page,c.p),k=by==='room'?'z'+z:'p'+m.page+'|z'+z,x=o[k]||(o[k]={n:0,q:0,p:by==='room'?null:m.page,z});x.q+=c.q;if(!seen[k]){seen[k]=1;x.n++}})});return o}
const ck=c=>c.d+'|'+(c.s||'')+'|'+(c.dp||'')+'|'+(c.cl||'')+'|'+c.u;
function wq(c,q){return String(c.u).toUpperCase()==='EA'?Math.ceil(q-1e-9):Math.ceil(q-1e-9)}
function areas(){const k=K(),by=k.by,A0={};
 S.items.forEach(it=>{const a=A.list.find(x=>x.id===it.assemblyId);if(!a)return;const sp=split(it,by);
  Object.keys(sp).forEach(key=>{const t=sp[key];if(!t.q)return;const ar=A0[key]||(A0[key]={key,p:t.p,z:t.z,builds:[],parts:{},errs:[]});
   if(a.mode!=='ft'&&it.type==='count'){ar.builds.push({it,a,n:Math.round(t.q*100)/100})}
   runAsm(a,t.q,t.n,it.vars).forEach(r=>{if(r.err){ar.errs.push(it.name+': '+r.err);return}const kk=ck(r.c),x=ar.parts[kk]||(ar.parts[kk]={c:r.c,q:0,from:{}});x.q+=r.q;x.from[it.name]=1})})});
 const L=Object.values(A0).map(ar=>{ar.name=by==='sheet'?sheetName(ar.p):by==='room'?roomName(ar.z):sheetName(ar.p)+' – '+roomName(ar.z);
  ar.rows=Object.values(ar.parts).filter(x=>x.q>1e-9).map(x=>({c:x.c,q:wq(x.c,x.q),cat:partCat(x.c)})).sort((a,b)=>catRank(a.cat)-catRank(b.cat)||a.cat.localeCompare(b.cat)||a.c.d.localeCompare(b.c.d)||(a.c.s||'').localeCompare(b.c.s||'','en',{numeric:true}));
  ar.sk=(S.key||'')+'|'+by+'|'+ar.key;return ar});
 return L.sort((a,b)=>(a.p||0)-(b.p||0)||(a.z===''?1:0)-(b.z===''?1:0)||a.name.localeCompare(b.name,'en',{numeric:true}))}
function asmLabel(b){return b.a.once?(b.it.name+' (one-time)'):b.a.name}
function unitParts(b){return runAsm(b.a,1,1,b.it.vars).filter(r=>!r.err&&r.q>1e-9)}
const css='@page{size:letter;margin:11mm}body{font:13px/1.4 -apple-system,system-ui,Segoe UI,Helvetica,Arial,sans-serif;color:#111;margin:0}.pg{page-break-after:always;break-after:page;padding:6px 4px}.pg:last-child{page-break-after:auto;break-after:auto}.lab{border:3px solid #111;border-radius:8px;padding:10px 14px;display:flex;justify-content:space-between;gap:12px;align-items:center}.lab b{font-size:24px}.lab small{display:block;font-size:12px;color:#444}h3{margin:14px 0 4px;font-size:14px;text-transform:uppercase;letter-spacing:.04em}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:5px 6px;text-align:left;vertical-align:top}th{font-size:11px;text-transform:uppercase;color:#555}.r{text-align:right}.bx{width:16px;height:16px;border:1.5px solid #111;display:inline-block;border-radius:3px}.cat td{background:#eee;font-weight:700;font-size:11px;text-transform:uppercase}.sg{display:flex;gap:24px;margin-top:18px}.sg div{flex:1;border-top:1px solid #111;padding-top:3px;font-size:11px;color:#444}.sub{color:#555;font-size:12px}';
function head(t){const P=PM.proj||{};return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+e(t)+'</title><style>'+css+'</style></head><body>'}
function kitPage(ar,i,n){const P=PM.proj||{};let h='<div class="pg"><div class="lab"><div><small>KIT '+(i+1)+' OF '+n+(P.name?' · '+e(P.name):'')+'</small><b>'+e(ar.name)+'</b></div><div style="text-align:right;font-size:12px">'+e(S.formName||'')+'<br>Printed '+e(today())+'</div></div>';
 if(ar.builds.length){h+='<h3>Prefab in the shop</h3><table><tr><th style="width:26px"></th><th class="r" style="width:60px">Build</th><th>Assembly</th></tr>'+ar.builds.map(b=>'<tr><td><span class="bx"></span></td><td class="r"><b>'+fmt(b.n,b.n%1?2:0)+'</b></td><td>'+e(asmLabel(b))+'<div class="sub">'+e(b.it.name)+'</div></td></tr>').join('')+'</table>'}
 h+='<h3>Pick list (exact, no extra)</h3><table><tr><th style="width:26px"></th><th class="r" style="width:60px">Qty</th><th style="width:44px">Unit</th><th>Part</th></tr>';let cat='';
 ar.rows.forEach(r=>{if(r.cat!==cat){cat=r.cat;h+='<tr class="cat"><td colspan="4">'+e(cat)+'</td></tr>'}h+='<tr><td><span class="bx"></span></td><td class="r"><b>'+fmt(r.q,0)+'</b></td><td>'+e(r.c.u)+'</td><td>'+e(szName(r.c))+'</td></tr>'});
 h+='</table>'+(ar.errs.length?'<p class="sub">Check these assemblies: '+e(ar.errs.join('; '))+'</p>':'')+'<div class="sg"><div>Kitted by</div><div>Date</div><div>Checked by</div><div>Delivered to area</div></div></div>';return h}
function kitDoc(L){return head('Kit sheets')+L.map((ar,i)=>kitPage(ar,i,L.length)).join('')+'</body></html>'}
function prefab(L){const m={};L.forEach(ar=>ar.builds.forEach(b=>{const k=b.a.id+'|'+b.it.id,x=m[k]||(m[k]={b,tot:0,by:[]});x.tot+=b.n;x.by.push([ar.name,b.n])}));return Object.values(m)}
function prefabDoc(L){const P=PM.proj||{},F=prefab(L);let h=head('Prefab build sheet')+'<div class="pg"><div class="lab"><div><small>PREFAB BUILD SHEET'+(P.name?' · '+e(P.name):'')+'</small><b>Shop assemblies</b></div><div style="text-align:right;font-size:12px">'+e(S.formName||'')+'<br>Printed '+e(today())+'</div></div>';
 if(!F.length)h+='<p>No device assemblies to build. Runs (conduit and wire by the foot) are on the kit sheets.</p>';
 F.forEach(x=>{const u=unitParts(x.b);h+='<h3>'+fmt(x.tot,x.tot%1?2:0)+' × '+e(asmLabel(x.b))+'</h3><div class="sub">For: '+x.by.map(y=>e(y[0])+' ('+fmt(y[1],y[1]%1?2:0)+')').join(', ')+'</div><table><tr><th class="r" style="width:70px">Each gets</th><th style="width:44px">Unit</th><th>Part</th><th class="r" style="width:80px">All '+fmt(x.tot,0)+'</th></tr>'+
  u.map(r=>'<tr><td class="r">'+fmt(r.q,r.q%1?2:0)+'</td><td>'+e(r.c.u)+'</td><td>'+e(szName(r.c))+'</td><td class="r"><b>'+fmt(wq(r.c,r.q*x.tot),0)+'</b></td></tr>').join('')+'</table>'});
 return h+'<div class="sg"><div>Built by</div><div>Date</div><div>Checked by</div></div></div></body></html>'}
function tsv(L){const R=[['Area','Status','Type','Qty','Unit','Part or assembly']],k=K();L.forEach(ar=>{const st=(ST.find(s=>s[0]===(k.st[ar.sk]||''))||ST[0])[1];ar.builds.forEach(b=>R.push([ar.name,st,'Prefab',b.n,'EA',asmLabel(b)]));ar.rows.forEach(r=>R.push([ar.name,st,'Pick',r.q,r.c.u,szName(r.c)]))});return R.map(r=>r.map(x=>String(x).replace(/[\t\n]/g,' ')).join('\t')).join('\n')}
function render(d){const k=K(),L=areas(),rm=S.zones.length>0;
 const opt=(v,t,dis)=>'<option value="'+v+'"'+(k.by===v?' selected':'')+(dis?' disabled':'')+'>'+t+'</option>';
 let h='<h2 style="margin:0 0 4px">Kits and prefab by area</h2><p class="sub" style="margin:0 0 8px">Splits this drawing\'s takeoff into kits. Quantities are exact (rounded up to whole pieces and feet), with no extra added. Prefab is the device assemblies to build in the shop.</p>'+
  '<label class="sub" style="font-weight:700">Split by<select id="kitBy" style="display:block;min-height:44px;font-size:16px;margin-top:3px">'+opt('sheet','Sheet (floor)')+opt('room','Room'+(rm?'':' (draw rooms first)'),!rm)+opt('both','Sheet and room',!rm)+'</select></label>';
 if(!L.length)h+='<p style="margin:14px 0">Nothing to kit yet. Give your takeoff items an assembly (Material list) and mark them on the plan.</p>';
 else h+='<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px;max-height:52vh;overflow:auto">'+L.map(ar=>{const nb=ar.builds.reduce((s,b)=>s+b.n,0),st=k.st[ar.sk]||'';
  return '<div style="border:1px solid var(--line);border-radius:12px;padding:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;background:var(--panel)">'+
   (k.by!=='room'&&ar.p?'<input data-kn="'+ar.p+'" value="'+e(K().nm[pk(ar.p)]||'')+'" placeholder="Sheet '+ar.p+' (name it, e.g. Level 2)" style="min-height:44px;font-size:16px;flex:1;min-width:160px">'+(k.by==='both'?'<b>'+e(roomName(ar.z))+'</b>':''):'<b style="flex:1;min-width:160px">'+e(ar.name)+'</b>')+
   '<span class="sub">'+(nb?fmt(nb,0)+' to prefab · ':'')+ar.rows.length+' part'+(ar.rows.length===1?'':'s')+'</span>'+
   '<select data-kst="'+e(ar.sk)+'" style="min-height:44px;font-size:15px">'+ST.map(s=>'<option value="'+s[0]+'"'+(st===s[0]?' selected':'')+'>'+s[1]+'</option>').join('')+'</select>'+
   '<button data-ka="one" data-k="'+e(ar.key)+'" style="min-height:44px">Print kit</button></div>'}).join('')+'</div>';
 h+='<div id="kitM" class="sub" style="margin-top:8px"></div><div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px;flex-wrap:wrap"><button data-ka="x">Close</button><span class="sp"></span>'+(L.length?'<button data-ka="csv">Spreadsheet</button><button data-ka="pf">Prefab build sheet</button><button data-ka="all" class="on">Print all kits</button>':'')+'</div>';
 d.innerHTML=h}
async function out(html,name,say){const ok=await printDoc(html);if(!ok){const ok2=await dlSave(safeName(name)+'.html',html);say(ok2?'Saved. Open it to print.':'Printing is not available here.')}else say('Ready. Pick Save as PDF in the print window to keep it.')}
function open(){if(!S.doc&&!S.img&&!S.items.length){msg('Open a drawing first.',true);return}let d=document.getElementById('kitDlg');
 if(!d){d=document.createElement('dialog');d.id='kitDlg';d.style.width='min(760px,96vw)';document.body.appendChild(d);
  d.addEventListener('change',ev=>{const t=ev.target;if(t.id==='kitBy'){K().by=t.value;pmSave();render(d)}if(t.dataset.kst!==undefined){const k=K();if(t.value)k.st[t.dataset.kst]=t.value;else delete k.st[t.dataset.kst];pmSave()}if(t.dataset.kn){const k=K(),v=t.value.trim();if(v)k.nm[pk(t.dataset.kn)]=v;else delete k.nm[pk(t.dataset.kn)];pmSave()}});
  d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-ka]');if(!b)return;const a=b.dataset.ka,m=d.querySelector('#kitM'),say=x=>{if(m)m.textContent=x};if(a==='x'){d.close();return}
   const L=areas(),nm=((PM.proj||{}).name||S.formName||'');
   if(a==='one'){const ar=L.find(x=>x.key===b.dataset.k);if(ar)await out(head('Kit')+kitPage(ar,L.indexOf(ar),L.length)+'</body></html>','Kit '+ar.name,say)}
   if(a==='all')await out(kitDoc(L),'Kit sheets '+nm,say);
   if(a==='pf')await out(prefabDoc(L),'Prefab build sheet '+nm,say);
   if(a==='csv'){const ok=await dlSave(safeName('Kits '+nm)+'.csv',toCsv(tsv(L)));say(ok?'Saved.':'Download is not available here.')}})}
 render(d);d.showModal()}
document.addEventListener('click',ev=>{if(ev.target.closest('[data-kit=open]'))open()});
window.psKits={areas,kitDoc,prefabDoc,tsv,open,K};
})();
