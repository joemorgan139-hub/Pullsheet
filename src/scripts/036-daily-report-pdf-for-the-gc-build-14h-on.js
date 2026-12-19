/* ===== Daily report PDF for the GC (build 14h): one day from Daily log, Timesheets, installed work, deliveries, inspections, safety and photos. Weather from Open-Meteo (free, no key). ===== */
(function(){
const e=x=>esc(x==null?'':String(x));
function G(){if(!PM.dr||typeof PM.dr!=='object')PM.dr={};const g=PM.dr;if(!g.d)g.d=today();return g}
const dn=d=>{const x=new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10));return x.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'})};
function inst(d){const out={};const pre=prjCur().legacy?'takeoff:':'takeoff:@'+PRJ.cur+':';const seen={};
 const take=(dd)=>{if(!dd||!Array.isArray(dd.items)||!Array.isArray(dd.meas))return;dd.items.forEach(it=>{const q=dd.meas.filter(m=>m.item===it.id&&m.done===d).reduce((s,m)=>s+(+m.qty||0),0);if(q){const k=it.name+'|'+it.type;out[k]=out[k]||{nm:it.name,t:it.type,q:0};out[k].q+=q}})};
 take(S);if(S.key)seen[S.key]=1;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||seen[k]||!k.startsWith(pre))continue;if(prjCur().legacy&&k.startsWith('takeoff:@'))continue;try{take(JSON.parse(localStorage.getItem(k)))}catch(err){}}
 return Object.values(out)}
function data(d){const log=(PM.log||[]).filter(r=>r.date===d),L=log[0]||{};const ts=(PM.time||[]).filter(r=>r.date===d);
 const by={};ts.forEach(r=>{const w=(r.who||'').trim()||'Worker';by[w]=by[w]||{w,reg:0,ot:0,loc:new Set()};by[w].reg+=+r.reg||0;by[w].ot+=+r.ot||0;if(r.loc)by[w].loc.add(r.loc)});
 const men=Object.values(by),hrs=men.reduce((s,m)=>s+m.reg+m.ot,0);
 const cat=(k,f)=>log.map(r=>r[k]).filter(Boolean).join('\n');
 return{log,L,men,n:men.length||+L.crew||0,hrs:hrs||+L.hrs||0,wx:log.map(r=>r.wx).filter(Boolean).join('; '),work:cat('work'),delay:cat('delay'),deliv:cat('deliv'),vis:cat('vis'),safe:cat('safe'),
  dl:(PM.deliv||[]).filter(r=>r.eta===d||r.recv===d),insp:(PM.insp||[]).filter(r=>r.date===d),saf:(PM.safety||[]).filter(r=>r.date===d),tm:(PM.tm||[]).filter(r=>r.date===d),
  ph:(PM.photos||[]).filter(r=>r.date===d).slice(-8),inst:inst(d),rfi:(PM.rfi||[]).filter(r=>r.t&&dstr(new Date(r.t))===d)}}
function doc(){const g=G(),d=g.d,R=data(d),P=PM.proj||{},acc=(getComputedStyle(document.documentElement).getPropertyValue('--acc')||'#f2b705').trim();
 const sec=(t,b)=>b?'<h3>'+t+'</h3>'+b:'',txt=s=>s?'<div>'+e(s).replace(/\n/g,'<br>')+'</div>':'';const U={count:'EA',linear:'ft',route:'ft',area:'sq ft'};
 let h='<!DOCTYPE html><html><head><meta charset="utf-8"><title>Daily report '+e(d)+'</title><style>@page{size:letter;margin:10mm}body{font:11.5px/1.4 -apple-system,system-ui,Segoe UI,Arial,sans-serif;color:#1a1f26;margin:0}'+
  '.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid '+acc+';padding-bottom:6px}.hd img{max-height:46px;max-width:180px}h1{font-size:17px;margin:0}h3{font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;margin:10px 0 3px;color:#333}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:2px 4px;text-align:left;vertical-align:top}th{font-size:9.5px;text-transform:uppercase;color:#666}.r{text-align:right}.box{display:flex;gap:16px;margin-top:8px}.box div{flex:1;border:1px solid #ddd;border-radius:6px;padding:5px 8px}.box b{font-size:15px}.ph{display:flex;gap:6px;flex-wrap:wrap}.ph figure{margin:0;width:23%}.ph img{width:100%;height:110px;object-fit:cover;border-radius:4px}.ph figcaption{font-size:9px;color:#555}.sg{margin-top:24px;display:flex;gap:30px}.sg div{flex:1;border-top:1px solid #333;padding-top:3px;font-size:10px;color:#555}</style></head><body>'+
  '<div class="hd"><div>'+(CO.logo?'<img src="'+CO.logo+'">':'<b style="font-size:15px">'+e(CO.name||'')+'</b>')+'<h1>Daily report: '+e(P.name||'Project')+'</h1><div>'+e(dn(d))+(P.no?' · Job '+e(P.no):'')+(P.addr?' · '+e(P.addr):'')+'</div></div><div style="text-align:right">'+e(CO.name||'')+(P.gc?'<br>For '+e(P.gc):'')+(g.by?'<br>Prepared by '+e(g.by):'')+'</div></div>';
 h+='<div class="box"><div><span style="color:#666">Weather</span><br><b>'+e(R.wx||'Not recorded')+'</b></div><div><span style="color:#666">Workers on site</span><br><b>'+(R.n||0)+'</b></div><div><span style="color:#666">Hours</span><br><b>'+fmt(R.hrs||0,1)+'</b></div></div>';
 if(R.men.length)h+=sec('Manpower','<table><tr><th>Worker</th><th>Area / task</th><th class="r">Regular</th><th class="r">Overtime</th></tr>'+R.men.map(m=>'<tr><td>'+e(m.w)+'</td><td>'+e([...m.loc].join(', '))+'</td><td class="r">'+fmt(m.reg,1)+'</td><td class="r">'+(m.ot?fmt(m.ot,1):'')+'</td></tr>').join('')+'</table>');
 h+=sec('Work performed',txt(R.work)||'<div style="color:#666">No daily log for this day.</div>');
 if(R.inst.length)h+=sec('Installed today (marked on the plans)','<table>'+R.inst.map(x=>'<tr><td>'+e(x.nm)+'</td><td class="r">'+fmt(x.q,x.t==='count'?0:1)+' '+(U[x.t]||'')+'</td></tr>').join('')+'</table>');
 h+=sec('Delays and issues',txt(R.delay));
 const dl=(R.deliv?'<div>'+e(R.deliv).replace(/\n/g,'<br>')+'</div>':'')+(R.dl.length?'<ul style="margin:2px 0;padding-left:16px">'+R.dl.map(r=>'<li>'+e(r.title)+(r.who?' ('+e(r.who)+')':'')+' – '+e(r.status)+'</li>').join('')+'</ul>':'');h+=sec('Deliveries',dl);
 h+=sec('Inspections',R.insp.length?'<ul style="margin:2px 0;padding-left:16px">'+R.insp.map(r=>'<li>'+e(r.title||r.kind)+(r.who?' ('+e(r.who)+')':'')+': <b>'+e(r.status)+'</b>'+(r.notes?' – '+e(r.notes):'')+'</li>').join('')+'</ul>':'');
 h+=sec('Visitors',txt(R.vis));
 const sf=txt(R.safe)+(R.saf.length?'<ul style="margin:2px 0;padding-left:16px">'+R.saf.map(r=>'<li>'+e(r.kind||'')+': '+e(r.title)+'</li>').join('')+'</ul>':'');h+=sec('Safety',sf);
 if(R.tm.length)h+=sec('T&amp;M work','<ul style="margin:2px 0;padding-left:16px">'+R.tm.map(r=>'<li>TM-'+String(r.no||'').padStart(3,'0')+' '+e(r.title)+(r.hrs?' ('+e(r.hrs)+' hrs)':'')+' – '+e(r.status)+'</li>').join('')+'</ul>');
 if(R.rfi.length)h+=sec('RFIs sent today','<ul style="margin:2px 0;padding-left:16px">'+R.rfi.map(r=>'<li>RFI-'+String(r.no||'').padStart(3,'0')+' '+e(r.subject)+'</li>').join('')+'</ul>');
 if(g.ph!==false&&R.ph.length)h+=sec('Photos','<div class="ph">'+R.ph.map(p=>'<figure><img data-phid="'+e(p.id)+'" src="'+phSrc(p)+'"><figcaption>'+e(p.cap||p.loc||'')+'</figcaption></figure>').join('')+'</div>');
 h+='<div class="sg"><div>Foreman / superintendent</div><div>General contractor (received)</div></div>';
 return h+'</body></html>'}
/* weather */
const WMO={0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Cloudy',45:'Fog',48:'Fog',51:'Light drizzle',53:'Drizzle',55:'Heavy drizzle',56:'Freezing drizzle',57:'Freezing drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',66:'Freezing rain',67:'Freezing rain',71:'Light snow',73:'Snow',75:'Heavy snow',77:'Snow grains',80:'Rain showers',81:'Rain showers',82:'Heavy showers',85:'Snow showers',86:'Snow showers',95:'Thunderstorms',96:'Thunderstorms, hail',99:'Thunderstorms, hail'};
async function geo(){const P=PM.proj||{},a=String(P.addr||'').trim();if(!a)throw new Error('Type the job address in Project overview first (city or ZIP is enough).');
 if(P.geo&&P.geo.a===a)return P.geo;const zip=(a.match(/\b(\d{5})(?:-\d{4})?\b(?!.*\b\d{5}\b)/)||[])[1];const parts=a.split(',').map(s=>s.trim()).filter(Boolean);
 const tries=[zip,parts.length>1?parts[parts.length-2].replace(/\d+/g,'').trim():'',parts[0]].filter(Boolean);
 for(const q of tries){const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name='+encodeURIComponent(q));if(!r.ok)continue;const j=await r.json();const x=j.results&&j.results[0];if(x){P.geo={a,lat:x.latitude,lon:x.longitude,name:x.name+(x.admin1?', '+x.admin1:'')};pmSave();return P.geo}}
 throw new Error('Could not find "'+a+'" on the map. Try a city and state, or a ZIP code.')}
async function weather(d){const g=await geo();const past=d<today();const base=past&&(Date.now()-new Date(d).getTime())>80*864e5?'https://archive-api.open-meteo.com/v1/archive':'https://api.open-meteo.com/v1/forecast';
 const r=await fetch(base+'?latitude='+g.lat+'&longitude='+g.lon+'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto&start_date='+d+'&end_date='+d);
 if(!r.ok)throw new Error('The weather service did not answer ('+r.status+').');const j=await r.json(),D=j.daily;if(!D||!D.time||!D.time.length)throw new Error('No weather for that day.');
 const t=Math.round,pr=+D.precipitation_sum[0]||0;return (WMO[D.weather_code[0]]||'Weather')+', high '+t(D.temperature_2m_max[0])+'°F, low '+t(D.temperature_2m_min[0])+'°F'+(pr>=.01?', '+pr.toFixed(2)+' in precipitation':'')+', wind to '+t(D.wind_speed_10m_max[0])+' mph'}
window.drHtml=function(){const g=G(),R=data(g.d);
 let h='<div class="card"><div class="pmhead"><h2>Daily report</h2></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end"><button data-dr="prev" style="min-height:44px">◀ Day before</button><label class="sub" style="font-weight:700">Day<input type="date" data-drf="d" value="'+e(g.d)+'" style="display:block;min-height:44px;font-size:16px"></label><button data-dr="next" style="min-height:44px">Next day ▶</button>'+
  '<label class="sub" style="font-weight:700">Prepared by<input data-drf="by" value="'+e(g.by||'')+'" style="display:block;min-height:44px;font-size:16px;width:180px"></label><label class="sub" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-drf="ph"'+(g.ph!==false?' checked':'')+' style="width:22px;height:22px"> Photos</label><span style="flex:1"></span>'+
  '<button data-dr="log" style="min-height:44px">'+(R.log.length?'Edit daily log':'Write daily log')+'</button><button data-dr="wx" style="min-height:44px">Get weather</button><button data-dr="dl" style="min-height:44px">Download</button><button data-dr="print" class="on" style="min-height:44px">Print or PDF</button></div>'+
  '<p class="sub" style="margin:6px 0">'+(R.log.length?'':'No daily log for this day yet. ')+R.n+' worker'+(R.n===1?'':'s')+', '+fmt(R.hrs,1)+' hours, '+R.inst.length+' item'+(R.inst.length===1?'':'s')+' installed, '+R.ph.length+' photo'+(R.ph.length===1?'':'s')+'. It pulls from Daily log, Timesheets, installed marks, Deliveries, Inspections, Safety, T&amp;M and Photos. Get weather fills the log\'s Weather from the job address (Open-Meteo, free).</p>'+
  '<div id="drMsg" class="sub"></div><iframe id="drPrev" title="Preview" style="width:100%;height:720px;border:1px solid var(--line);border-radius:10px;background:#fff;margin-top:6px"></iframe></div>';
 setTimeout(()=>{const f=document.getElementById('drPrev');if(f)f.srcdoc=doc()},0);return h};
function shift(n){const g=G(),x=new Date(+g.d.slice(0,4),+g.d.slice(5,7)-1,+g.d.slice(8,10));x.setDate(x.getDate()+n);g.d=dstr(x);pmSave();pmRender()}
pmEl.addEventListener('change',ev=>{const t=ev.target;if(!t.dataset.drf)return;const g=G(),k=t.dataset.drf;if(k==='d'){if(/^\d{4}-\d\d-\d\d$/.test(t.value))g.d=t.value;pmSave();pmRender();return}if(k==='ph')g.ph=t.checked;else g[k]=t.value;pmSave();const f=document.getElementById('drPrev');if(f)f.srcdoc=doc()});
pmEl.addEventListener('click',async ev=>{const b=ev.target.closest('[data-dr]');if(!b)return;ev.stopPropagation();const g=G(),a=b.dataset.dr,m=document.getElementById('drMsg'),say=(x,bad)=>{if(m){m.textContent=x;m.style.color=bad?'var(--warn)':''}};
 if(a==='prev')return shift(-1);if(a==='next')return shift(1);
 if(a==='log'){const r=(PM.log||[]).find(x=>x.date===g.d);if(r)pmEdit('log',r.id);else pmEdit('log',null,{date:g.d});return}
 if(a==='wx'){b.disabled=true;b.textContent='Getting weather…';try{const w=await weather(g.d);let r=(PM.log||[]).find(x=>x.date===g.d);if(!r){pmEdit('log',null,{date:g.d,wx:w});say('Weather: '+w+'. Fill in the rest of the log and tap Save.');return}r.wx=w;pmSave();pmRender();setTimeout(()=>{const n=document.getElementById('drMsg');if(n)n.textContent='Weather saved to the daily log: '+w},0)}catch(err){say(err.message||'Could not get the weather.',true)}finally{b.disabled=false;b.textContent='Get weather'}return}
 const nm=safeName('Daily report '+((PM.proj||{}).name||'')+' '+g.d);
 if(a==='dl'){const ok=await dlSave(nm+'.html',doc());say(ok?'Saved.':'Download is not available here. Use Print or PDF.');return}
 if(a==='print'){const ok=await printDoc(doc());say(ok?'Ready. Pick Save as PDF to keep it.':'Printing is not available here.')}});
window.psDaily={doc,data,weather,geo,G};
})();
