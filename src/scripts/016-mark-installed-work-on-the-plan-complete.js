/* ===== Mark installed work on the plan -> % complete + earned hours ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
const IN={on:false,date:''};
function hit(q){const z=S.zoom;let best=null,bd=1e9;S.meas.forEach(m=>{if(m.page!==S.page)return;let d=1e9;const P=m.pts;
  if(m.type==='count')d=Math.hypot(P[0].x-q.x,P[0].y-q.y)<16/z?Math.hypot(P[0].x-q.x,P[0].y-q.y):1e9;
  else if(m.type==='area'){d=P.length>2&&inPoly(q,P)?8/z:1e9;for(let i=0;i<P.length;i++){const v=segD(q,P[i],P[(i+1)%P.length]);if(v<12/z)d=Math.min(d,v)}}
  else{for(let i=1;i<P.length;i++){const v=segD(q,P[i-1],P[i]);if(v<12/z)d=Math.min(d,v)}}
  if(d<bd){bd=d;best=m}});return best}
window.inClick=function(ev){if(!IN.on)return false;const m=hit(ptr(ev));if(!m){msg('Tap right on a device mark or a run line.');return true}
 if(m.done){delete m.done;msg('Marked not installed.')}else{m.done=IN.date||today();const it=S.items.find(i=>i.id===m.item);msg('Installed: '+esc(it?it.name:'')+' ('+e(m.done)+').')}save();draw();bar();return true};
const prev=window.acDraw;window.acDraw=function(c){if(prev)prev(c);const z=S.zoom;S.meas.forEach(m=>{if(m.page!==S.page||!m.done)return;const P=m.pts;c.save();
 if(m.type==='count'){const r=11/z;c.fillStyle='rgba(43,147,72,.9)';c.beginPath();c.arc(P[0].x+r*.9,P[0].y-r*.9,r*.75,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=2/z;c.beginPath();c.moveTo(P[0].x+r*.55,P[0].y-r*.9);c.lineTo(P[0].x+r*.82,P[0].y-r*.62);c.lineTo(P[0].x+r*1.3,P[0].y-r*1.25);c.stroke()}
 else{c.globalAlpha=.45;c.strokeStyle='#2b9348';c.lineWidth=12/z;c.lineCap='round';c.lineJoin='round';c.beginPath();P.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));if(m.type==='area')c.closePath();c.stroke();if(m.type==='area'){c.fillStyle='#2b9348';c.globalAlpha=.15;c.fill()}}
 c.restore()})};
/* progress across every drawing in this project */
function drawings(){const out=[],seen={};const pre=prjCur().legacy?'takeoff:':'takeoff:@'+PRJ.cur+':';
 const take=(d,k,nm)=>{if(!d||!Array.isArray(d.items)||!Array.isArray(d.meas))return;out.push({d,k,nm})};take(S,S.key,S.formName);if(S.key)seen[S.key]=1;
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||seen[k]||!k.startsWith(pre))continue;if(prjCur().legacy&&k.startsWith('takeoff:@'))continue;try{take(JSON.parse(localStorage.getItem(k)),k,k.replace(pre,'').replace(/:\d+$/,''))}catch(err){}}return out}
window.instProg=function(){let tH=0,dH=0,tQ=0,dQ=0,any=false;const rows=[],byDay={};
 drawings().forEach(({d,nm})=>d.items.forEach(it=>{const a=A.list.find(x=>x.id===it.assemblyId),tm=a&&+a.tm>0?+a.tm:0;const ms=d.meas.filter(m=>m.item===it.id);if(!ms.length)return;
  const q=ms.reduce((s,m)=>s+(+m.qty||0),0),dq=ms.filter(m=>m.done).reduce((s,m)=>s+(+m.qty||0),0);if(dq)any=true;tH+=q*tm;dH+=dq*tm;tQ+=q;dQ+=dq;
  ms.forEach(m=>{if(m.done)byDay[m.done]=(byDay[m.done]||0)+(+m.qty||0)*tm});rows.push({nm:it.name,dr:nm||'This drawing',t:it.type,u:UNIT[it.type]||'',q,dq,h:q*tm,dh:dq*tm})}));
 const byHrs=tH>0;return{any,byHrs,tH,dH,pct:byHrs?(tH?dH/tH*100:0):(tQ?dQ/tQ*100:0),rows,byDay}};
window.instCard=function(){const P=instProg(),B=bvB();if(!P.rows.length)return '<div class="card"><h2>Installed on the plans</h2><p class="sub" style="margin:0">Mark devices and runs as installed in Takeoff (Mark installed work) and your progress shows here.</p></div>';
 const f=(v,d)=>fmt(v,d==null?0:d);let h='<div class="card"><h2>Installed on the plans</h2><div style="display:flex;gap:18px;flex-wrap:wrap;align-items:baseline"><div style="font-size:30px;font-weight:800">'+f(P.pct)+'%</div><div class="sub">'+(P.byHrs?'Earned '+f(P.dH,1)+' of '+f(P.tH,1)+' hrs (from assembly install times)':'By quantity. Add install times to your assemblies to weigh it by hours.')+'</div></div>'+
  '<div style="height:14px;border-radius:7px;background:color-mix(in srgb,var(--ink) 10%,transparent);overflow:hidden;margin:8px 0"><div style="height:100%;width:'+Math.min(100,P.pct)+'%;background:#2b9348"></div></div>'+
  '<label class="sub" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-bvauto'+(B.auto?' checked':'')+' style="width:22px;height:22px"> Use this as the percent complete above</label>'+
  '<div class="tbw" style="margin-top:8px"><table class="tb" style="min-width:0"><tr><th>Item</th><th>Drawing</th><th style="text-align:right">Installed</th><th style="text-align:right">%</th>'+(P.byHrs?'<th style="text-align:right">Earned hrs</th>':'')+'</tr>'+
  P.rows.sort((a,b)=>b.h-a.h||b.q-a.q).map(r=>'<tr><td>'+e(r.nm)+'</td><td class="sub">'+e(r.dr)+'</td><td style="text-align:right">'+e(qtyTxt(r.dq,r.t))+' of '+e(qtyTxt(r.q,r.t))+'</td><td style="text-align:right">'+f(r.q?r.dq/r.q*100:0)+'%</td>'+(P.byHrs?'<td style="text-align:right">'+f(r.dh,1)+'</td>':'')+'</tr>').join('')+'</table></div>';
 const days=Object.keys(P.byDay).sort();if(P.byHrs&&days.length){h+='<p class="sub" style="margin:8px 0 0">Earned by day: '+days.slice(-10).map(d=>e(d.slice(5))+' <b>'+f(P.byDay[d],1)+'</b>').join(' · ')+'</p>'}
 return h+'</div>'};
pmEl.addEventListener('change',ev=>{if(ev.target.matches('[data-bvauto]')){bvB().auto=ev.target.checked;pmSave();pmRender()}});
function cur(){let t=0,d=0;S.items.forEach(it=>{const a=A.list.find(x=>x.id===it.assemblyId),tm=a&&+a.tm>0?+a.tm:1;S.meas.filter(m=>m.item===it.id).forEach(m=>{t+=(+m.qty||0)*tm;if(m.done)d+=(+m.qty||0)*tm})});return t?d/t*100:0}
function bar(){let b=$$('inBar');if(!IN.on){if(b)b.remove();const B=$$('inB');if(B)B.classList.remove('on');return}if(!b){b=document.createElement('div');b.id='inBar';b.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:40;background:var(--panel);color:var(--ink);border-radius:14px;padding:10px 14px;box-shadow:0 8px 28px rgba(0,0,0,.28);display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:96vw';document.body.appendChild(b);
  b.addEventListener('change',ev=>{if(ev.target.id==='inDate')IN.date=ev.target.value});b.addEventListener('click',ev=>{if(ev.target.closest('#inDone')){IN.on=false;bar();draw()}})}
 const B=$$('inB');if(B)B.classList.add('on');b.innerHTML='<b style="color:#2b9348">Installed mode</b><span class="sub">Tap devices and runs as they go in. Tap again to undo.</span><label class="sub" style="display:flex;gap:6px;align-items:center">Date<input id="inDate" type="date" value="'+e(IN.date||today())+'" style="min-height:40px;font-size:15px"></label><b>'+fmt(cur(),0)+'% of this drawing</b><button id="inDone" class="on" style="min-height:44px">Done</button>'}
document.addEventListener('click',ev=>{if(ev.target.closest('#inB')){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}IN.on=!IN.on;if(IN.on){IN.date=today();if(window.psAuto)psAuto.end();if(typeof setTool==='function')setTool('pan')}bar();draw()}});
window.psInst={IN,hit,cur,bar};
})();
