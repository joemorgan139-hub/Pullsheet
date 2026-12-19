/* ===== Payroll export from Timesheets (build 14h): one week, hours per worker per day, CSV for payroll and a printable sheet. ===== */
(function(){
const e=x=>esc(x==null?'':String(x)),$$=id=>document.getElementById(id);
const st={wk:''};
const mon=d=>{const x=new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10));x.setDate(x.getDate()-((x.getDay()+6)%7));return dstr(x)};
const days=wk=>{const x=new Date(+wk.slice(0,4),+wk.slice(5,7)-1,+wk.slice(8,10));return Array.from({length:7},(_,i)=>{const y=new Date(x);y.setDate(x.getDate()+i);return dstr(y)})};
const dn=d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10)).getDay()]+' '+(+d.slice(5,7))+'/'+(+d.slice(8,10));
function calc(){const D=days(st.wk),T=(PM.time||[]).filter(r=>D.includes(r.date)),W={};
 T.forEach(r=>{const w=(r.who||'').trim()||'(no name)';const o=W[w]=W[w]||{w,reg:0,ot:0,d:{}};o.reg+=+r.reg||0;o.ot+=+r.ot||0;const x=o.d[r.date]=o.d[r.date]||{reg:0,ot:0};x.reg+=+r.reg||0;x.ot+=+r.ot||0});
 return{D,T,W:Object.values(W).sort((a,b)=>a.w.localeCompare(b.w))}}
function csv(){const C=calc(),P=PM.proj||{},R=[['Worker','Date','Day','Regular hours','Overtime hours','Area / task','Job','Job number']];
 C.T.slice().sort((a,b)=>(a.who||'').localeCompare(b.who||'')||a.date.localeCompare(b.date)).forEach(r=>R.push([(r.who||'').trim(),r.date,dn(r.date).split(' ')[0],+r.reg||0,+r.ot||0,r.loc||'',P.name||'',P.no||'']));
 R.push([]);R.push(['Weekly totals']);R.push(['Worker','Week starting','','Regular hours','Overtime hours']);C.W.forEach(w=>R.push([w.w,st.wk,'',w.reg,w.ot]));
 return R.map(r=>r.map(x=>{x=String(x);return /[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x}).join(',')).join('\r\n')}
function doc(){const C=calc(),P=PM.proj||{},f=v=>v?fmt(v,v%1?2:0):'';
 return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Payroll hours '+e(st.wk)+'</title><style>@page{size:letter landscape;margin:10mm}body{font:12px/1.4 -apple-system,system-ui,Segoe UI,Arial,sans-serif;margin:0;color:#111}h1{font-size:17px;margin:0}table{width:100%;border-collapse:collapse;margin-top:8px}td,th{border:1px solid #ccc;padding:3px 5px;text-align:center}td:first-child,th:first-child{text-align:left}th{font-size:10px;text-transform:uppercase;color:#555}.w{color:#c1121f;font-weight:700}.sg{margin-top:30px;display:flex;gap:40px}.sg div{flex:1;border-top:1px solid #333;font-size:10px;color:#555;padding-top:3px}</style></head><body>'+
  '<div style="display:flex;justify-content:space-between"><div><h1>Payroll hours: week of '+e(dn(C.D[0]))+' to '+e(dn(C.D[6]))+'</h1>'+e(P.name||'')+(P.no?' · Job '+e(P.no):'')+'</div><div>'+e(CO.name||'')+'<br>Printed '+e(today())+'</div></div>'+
  '<table><tr><th>Worker</th>'+C.D.map(d=>'<th>'+e(dn(d))+'<br>Reg / OT</th>').join('')+'<th>Regular</th><th>Overtime</th><th>Total</th></tr>'+
  C.W.map(w=>'<tr><td>'+e(w.w)+'</td>'+C.D.map(d=>{const x=w.d[d];return '<td>'+(x?f(x.reg)+(x.ot?' / '+f(x.ot):''):'')+'</td>'}).join('')+'<td'+(w.reg>40?' class="w"':'')+'>'+f(w.reg)+'</td><td>'+f(w.ot)+'</td><td><b>'+f(w.reg+w.ot)+'</b></td></tr>').join('')+
  '<tr style="font-weight:700"><td>Total</td>'+C.D.map(d=>'<td>'+f(C.W.reduce((s,w)=>s+(w.d[d]?w.d[d].reg+w.d[d].ot:0),0))+'</td>').join('')+'<td>'+f(C.W.reduce((s,w)=>s+w.reg,0))+'</td><td>'+f(C.W.reduce((s,w)=>s+w.ot,0))+'</td><td>'+f(C.W.reduce((s,w)=>s+w.reg+w.ot,0))+'</td></tr></table>'+
  (C.W.some(w=>w.reg>40)?'<p class="w">Red: more than 40 regular hours this week. Check overtime before payroll.</p>':'')+'<p style="color:#555">Hours from this project only. Workers on other jobs this week need those projects\' timesheets too.</p><div class="sg"><div>Foreman</div><div>Approved by</div></div></body></html>'}
function render(d){const C=calc(),f=v=>v?fmt(v,v%1?2:0):'';
 d.innerHTML='<h2 style="margin:0 0 4px">Payroll export</h2><p class="sub" style="margin:0 0 8px">Hours from Timesheets for one week (Monday to Sunday). Spreadsheet gives one line per worker per day plus weekly totals, ready for payroll.</p>'+
  '<div style="display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap"><button data-py="prev" style="min-height:44px">◀ Earlier</button><label class="sub" style="font-weight:700">Week starting<input type="date" id="pyWk" value="'+e(st.wk)+'" style="display:block;min-height:44px;font-size:16px"></label><button data-py="next" style="min-height:44px">Later ▶</button></div>'+
  '<div class="tbw" style="max-height:50vh;overflow:auto;margin-top:8px"><table class="tb" style="min-width:0"><tr><th>Worker</th>'+C.D.map(x=>'<th>'+e(dn(x))+'</th>').join('')+'<th>Regular</th><th>Overtime</th></tr>'+
  (C.W.length?C.W.map(w=>'<tr><td>'+e(w.w)+'</td>'+C.D.map(x=>{const y=w.d[x];return '<td>'+(y?f(y.reg)+(y.ot?' +'+f(y.ot)+' OT':''):'')+'</td>'}).join('')+'<td'+(w.reg>40?' style="color:var(--warn);font-weight:800" title="More than 40 regular hours"':'')+'>'+f(w.reg)+'</td><td>'+f(w.ot)+'</td></tr>').join(''):'<tr><td colspan="10" class="sub">No time entries this week.</td></tr>')+'</table></div>'+
  (C.W.some(w=>w.reg>40)?'<p class="sub" style="color:var(--warn)">Someone has more than 40 regular hours. Check overtime before you send it.</p>':'')+
  '<div id="pyM" class="sub"></div><div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px"><button data-py="x">Close</button><span class="sp"></span><button data-py="csv">Spreadsheet (CSV)</button><button data-py="print" class="on">Print or PDF</button></div>'}
function open(){let d=$$('pyDlg');if(!st.wk)st.wk=mon(today());if(!d){d=document.createElement('dialog');d.id='pyDlg';d.style.width='min(980px,97vw)';document.body.appendChild(d);
  d.addEventListener('change',ev=>{if(ev.target.id==='pyWk'&&/^\d{4}-\d\d-\d\d$/.test(ev.target.value)){st.wk=mon(ev.target.value);render(d)}});
  d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-py]');if(!b)return;const a=b.dataset.py,m=$$('pyM'),say=x=>{if(m)m.textContent=x};
   if(a==='x'){d.close();return}if(a==='prev'||a==='next'){const x=new Date(+st.wk.slice(0,4),+st.wk.slice(5,7)-1,+st.wk.slice(8,10));x.setDate(x.getDate()+(a==='prev'?-7:7));st.wk=dstr(x);render(d);return}
   if(a==='csv'){const ok=await dlSave(safeName('Payroll '+((PM.proj||{}).name||'')+' week of '+st.wk)+'.csv',csv());if(ok)say('Saved.');else{d.close();openText('Payroll export','Copy this text and paste it into a spreadsheet.',csv())}return}
   if(a==='print'){const ok=await printDoc(doc());say(ok?'Ready. Pick Save as PDF to keep it.':'Printing is not available here.')}})}
 render(d);d.showModal()}
const pr=window.pmRender;if(typeof pr==='function')window.pmRender=function(){const r=pr.apply(this,arguments);try{if(PT==='time'){const hd=document.querySelector('#pm .pmmain .pmhead');if(hd&&!hd.querySelector('[data-pyo]')){const b=document.createElement('button');b.dataset.pyo=1;b.textContent='Payroll export';b.style.minHeight='44px';hd.appendChild(b)}}}catch(err){}return r};
document.addEventListener('click',ev=>{if(ev.target.closest('[data-pyo]'))open()});
window.psPayroll={open,csv,doc,calc,st};
})();
