/* ===== Lighting fixture schedule from the plans (build 13s): reads the PDF text layer, on the device ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
const KW=/^(TYPE|MARK|TAG|SYMBOL|LABEL|FIXTURE|DESCRIPTION|MANUFACTURER|MFR|MFG|MAKE|CATALOG|CAT|MODEL|NUMBER|NO\.?|LAMPS?|SOURCE|LUMENS?|CCT|VOLTS?|VOLTAGE|WATTS?|WATTAGE|INPUT|VA|MOUNTING|MOUNT|REMARKS?|NOTES?|DRIVER|DIMMING|FINISH|LENS|COLOR|TEMP|QTY|EMERGENCY|BALLAST|DESCRIPTION\/?)$/i;
const TYPECOL=/\b(TYPE|MARK|TAG|SYMBOL|LABEL)\b/i,MARK=/^[A-Z]{0,3}[-.]?\d{0,3}[A-Z]?\d?$/i;
const FX={d:null,show:false};const key=()=>'pullsheet:fix:'+S.key;
const load=()=>{try{return JSON.parse(localStorage.getItem(key())||'null')}catch(x){return null}};
const store_=d=>{try{localStorage.setItem(key(),JSON.stringify(d))}catch(x){msg('Could not save the fixture schedule (device storage is full).',true)}};
const cy=t=>t.y+t.h/2,cx=t=>t.x+t.w/2;
function rowsOf(items){const r=[];items.slice().sort((a,b)=>cy(a)-cy(b)).forEach(t=>{const R=r.find(q=>Math.abs(q.y-cy(t))<Math.max(2,t.h*.6));if(R){R.it.push(t)}else r.push({y:cy(t),h:t.h,it:[t]})});r.forEach(R=>R.it.sort((a,b)=>a.x-b.x));return r}
function joinTx(a){let s='',px=null;a.slice().sort((p,q)=>(Math.abs(cy(p)-cy(q))>p.h*.6?cy(p)-cy(q):p.x-q.x)).forEach(t=>{if(px!==null)s+=' ';s+=t.s.trim();px=1});return s.replace(/\s+/g,' ').trim()}
function parse(items,bx){const its=items.filter(t=>!t.vert&&cx(t)>bx.x&&cx(t)<bx.x+bx.w&&cy(t)>bx.y&&cy(t)<bx.y+bx.h);if(!its.length)return{err:'No text was found in that box. If this sheet is a scan, the schedule cannot be read (try Ask Claude in Read notes and specs).'};
 const rows=rowsOf(its);let hi=-1,best=1;rows.forEach((R,i)=>{const n=R.it.filter(t=>t.s.trim().split(/[\s\/#]+/).some(w=>KW.test(w))).length;if(n>best){best=n;hi=i}});
 if(hi<0){/* no header: first short word of each row is the type */const out=[];rows.forEach(R=>{const f=R.it[0];if(MARK.test(f.s.trim())&&f.s.trim().length<=6)out.push({mark:f.s.trim(),cells:[f.s.trim(),joinTx(R.it.slice(1))]});else if(out.length)out[out.length-1].cells[1]+=' '+joinTx(R.it)});
  return out.length?{cols:['Type','Description'],rows:out}:{err:'Could not find the fixture types in that box. Drag the box around the whole schedule, headings included.'}}
 const H=rows[hi];let heads=H.it.map(t=>({x:t.x,w:t.w,s:t.s.trim(),y:cy(t),h:t.h}));
 /* merge header words that belong to one heading (close together on one line) */
 heads.sort((a,b)=>a.x-b.x);const hm=[];heads.forEach(t=>{const L=hm[hm.length-1];if(L&&t.x-(L.x+L.w)<t.h*.9){L.s+=' '+t.s;L.w=t.x+t.w-L.x}else hm.push(Object.assign({},t))});heads=hm;
 const body=rows.slice(hi+1);const below=body.flatMap(R=>R.it);
 /* two-line headings: words just under the heading row that line up with a heading and come before the first data row */
 let ti=heads.findIndex(c=>TYPECOL.test(c.s));if(ti<0)ti=0;
 const colOf=t=>{let k=0,d=1e9;heads.forEach((c,i)=>{const dd=Math.abs(cx(t)-(c.x+c.w/2));if(dd<d){d=dd;k=i}});return k};
 const anchors=below.filter(t=>colOf(t)===ti&&MARK.test(t.s.trim())&&t.s.trim().length<=6).sort((a,b)=>cy(a)-cy(b));
 if(!anchors.length)return{err:'Found the headings, but no fixture types under '+heads[ti].s+'. Drag the box around the whole schedule.'};
 const top=cy(anchors[0])-(anchors.length>1?(cy(anchors[1])-cy(anchors[0]))*.6:H.h*1.5);
 below.forEach(t=>{if(cy(t)<top&&cy(t)-H.y<H.h*2.2){const c=heads[colOf(t)];c.s+=' '+t.s.trim()}});
 const out=anchors.map(a=>({mark:a.s.trim(),y:cy(a),parts:heads.map(()=>[])}));
 below.forEach(t=>{if(cy(t)<top||anchors.includes(t))return;let k=0,d=1e9;out.forEach((r,i)=>{const dd=Math.abs(r.y-cy(t));if(dd<d){d=dd;k=i}});out[k].parts[colOf(t)].push(t)});
 return{cols:heads.map(c=>c.s.replace(/\s+/g,' ')),ti,rows:out.map(r=>({mark:r.mark,cells:r.parts.map((p,i)=>i===ti?r.mark:joinTx(p))}))}}
async function countTags(d,say){const marks=new Set(d.rows.map(r=>r.mark)),hits={},all=[];const n=S.pages||1;
 for(let p=1;p<=n;p++){say&&say('Reading sheet '+p+' of '+n+'…');const T=await psRead.pageText(p);T.items.forEach(t=>{const s=t.s.trim();if(!marks.has(s))return;if(p===d.page&&cx(t)>d.box.x&&cx(t)<d.box.x+d.box.w&&cy(t)>d.box.y&&cy(t)<d.box.y+d.box.h)return;all.push([p,t.x,t.y,t.w,t.h,s])})}
 const hs=all.map(a=>a[4]).sort((a,b)=>a-b),med=hs.length?hs[hs.length>>1]:0;
 all.forEach(a=>{if(med&&a[4]>med*1.8)return;(hits[a[0]]=hits[a[0]]||[]).push(a.slice(1))});d.hits=hits;d.counted=Date.now();return d}
const tagN=(d,m)=>Object.values(d.hits||{}).reduce((s,l)=>s+l.filter(h=>h[4]===m).length,0);
const itemName=(d,r)=>{const di=d.cols.findIndex(c=>/DESCRIPTION/i.test(c));const desc=di>=0?r.cells[di]:r.cells.find((c,i)=>i!==d.ti&&c)||'';return('Fixture '+r.mark+(desc?' - '+desc:'')).slice(0,60)};
const itemOf=(d,r)=>S.items.find(i=>i.fix===r.mark)||S.items.find(i=>i.name===itemName(d,r));
const takeN=it=>it?S.meas.filter(m=>m.item===it.id).reduce((s,m)=>s+(m.type==='count'?m.pts.length:0),0):null;
function html(){const d=FX.d;let h='<h2 style="margin:0 0 6px">Lighting fixture schedule</h2>';
 if(!S.doc){return h+'<p>Open the PDF drawing set first. The schedule is read from the text in the PDF.</p><div class="bar" style="border:0;background:none;padding:8px 0 0"><span class="sp"></span><button data-fx="close" class="on">Close</button></div>'}
 if(!d||!d.rows)return h+'<p class="sub" style="margin:0 0 8px">Go to the sheet that has the fixture schedule, tap <b>Pick the schedule</b>, then drag a box around the whole table, headings included. Pullsheet reads each fixture type and counts its type letters on every sheet.</p>'+(FX.err?'<p style="color:var(--warn)">'+e(FX.err)+'</p>':'')+'<div class="bar" style="border:0;background:none;padding:8px 0 0"><button data-fx="pick" class="on">Pick the schedule</button><span class="sp"></span><button data-fx="close">Close</button></div>';
 const tot=d.rows.reduce((s,r)=>s+tagN(d,r.mark),0);
 h+='<p class="sub" style="margin:0 0 6px">From sheet '+d.page+'. <b>On plans</b> counts the type letters printed next to fixtures on all '+(S.pages||1)+' sheets ('+tot+' found). Check them with Show on plan: grid letters or notes with the same letter can be counted by mistake, and fixtures with no printed letter are missed.</p>';
 h+='<div style="overflow:auto;max-height:46vh;border:1px solid var(--line);border-radius:10px"><table class="fxT" style="border-collapse:collapse;width:100%;font-size:14px"><tr>'+d.cols.map(c=>'<th>'+e(c)+'</th>').join('')+'<th>On plans</th><th>In takeoff</th></tr>'+
  d.rows.map(r=>{const it=itemOf(d,r),tk=takeN(it);return'<tr>'+r.cells.map((c,i)=>'<td'+(i===d.ti?' style="font-weight:700"':'')+'>'+e(c)+'</td>').join('')+'<td class="r"><b>'+tagN(d,r.mark)+'</b></td><td class="r">'+(tk==null?'–':tk)+'</td></tr>'}).join('')+'</table></div>';
 h+='<p id="fxM" class="sub" style="min-height:1.2em;margin:6px 0 0">'+(FX.note||'')+'</p><div class="bar" style="border:0;background:none;padding:8px 0 0;flex-wrap:wrap;gap:8px"><button data-fx="add" class="on">Add marks to takeoff</button><button data-fx="show">'+(FX.show?'Hide on plan':'Show on plan')+'</button><button data-fx="csv">Download CSV</button><button data-fx="pick">Pick again</button><span class="sp"></span><button data-fx="close">Close</button></div>';
 return h}
function dlg(){let d=$$('fxDlg');if(!d){d=document.createElement('dialog');d.id='fxDlg';d.style.maxWidth='980px';d.style.width='94vw';document.body.appendChild(d);
  const st=document.createElement('style');st.textContent='.fxT th,.fxT td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}.fxT th{position:sticky;top:0;background:var(--panel);font-size:12px;text-transform:uppercase;letter-spacing:.03em}.fxT td.r{text-align:right}';document.head.appendChild(st)}
 d.innerHTML=html();if(!d.open)d.showModal()}
function open(){FX.d=S.doc?load():null;if(FX.d)FX.d.k=S.key;FX.err='';FX.note='';dlg();draw()}
function pick(){$$('fxDlg').close();if(window.psAuto)psAuto.end();if(typeof setTool==='function')setTool('pan');
 const v=$$('view').getBoundingClientRect(),o=document.createElement('div');o.id='acSel';o.style.left=v.left+'px';o.style.top=v.top+'px';o.style.width=v.width+'px';o.style.height=v.height+'px';
 o.innerHTML='<div class="bx" style="display:none"></div><div style="position:absolute;left:50%;top:10px;transform:translateX(-50%);background:var(--panel);color:var(--ink);border-radius:12px;padding:8px 12px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:94%"><span>Drag a box around the whole <b>fixture schedule</b>, headings included.</span><button id="fxCx">Cancel</button></div>';
 document.body.appendChild(o);const bxEl=o.querySelector('.bx');let st=null;o.querySelector('#fxCx').onclick=ev=>{ev.stopPropagation();o.remove();dlg()};
 o.addEventListener('pointerdown',ev=>{if(ev.target.closest('button'))return;st={x:ev.clientX,y:ev.clientY};o.setPointerCapture(ev.pointerId);bxEl.style.display='block';ev.preventDefault()});
 o.addEventListener('pointermove',ev=>{if(!st)return;bxEl.style.left=(Math.min(st.x,ev.clientX)-v.left)+'px';bxEl.style.top=(Math.min(st.y,ev.clientY)-v.top)+'px';bxEl.style.width=Math.abs(ev.clientX-st.x)+'px';bxEl.style.height=Math.abs(ev.clientY-st.y)+'px'});
 o.addEventListener('pointerup',async ev=>{if(!st)return;const r=ov.getBoundingClientRect(),bx={x:(Math.min(st.x,ev.clientX)-r.left)/S.zoom,y:(Math.min(st.y,ev.clientY)-r.top)/S.zoom,w:Math.abs(ev.clientX-st.x)/S.zoom,h:Math.abs(ev.clientY-st.y)/S.zoom};st=null;
  if(bx.w*S.zoom<30||bx.h*S.zoom<20){bxEl.style.display='none';return}o.remove();await run(bx)})}
async function run(bx){msg('Reading the schedule…');const T=await psRead.pageText(S.page),r=parse(T.items,bx);FX.err=r.err||'';
 if(r.err){FX.d=load();if(FX.d&&FX.d.rows){FX.note=r.err}else FX.d=null;dlg();msg(r.err,true);return}
 const d={k:S.key,page:S.page,box:bx,cols:r.cols,ti:r.ti||0,rows:r.rows,at:Date.now()};FX.d=d;dlg();await countTags(d,s=>{const m=$$('fxM');if(m)m.textContent=s});store_(d);FX.note='Found '+d.rows.length+' fixture types.';dlg();draw();msg('Read '+d.rows.length+' fixture types from the schedule.')}
function addMarks(){const d=FX.d;if(!d||!d.hits)return;let n=0,k=0;d.rows.forEach(r=>{const hs=[];Object.keys(d.hits).forEach(p=>d.hits[p].forEach(h=>{if(h[4]===r.mark)hs.push([+p,h])}));if(!hs.length)return;
  let it=itemOf(d,r);if(!it){it={id:uid(),name:itemName(d,r),type:'count',system:'Lighting',color:COLORS[S.items.length%COLORS.length],assemblyId:null,fix:r.mark};S.items.push(it)}else it.fix=r.mark;k++;
  hs.forEach(([p,h])=>{const x=h[0]+h[2]/2,y=h[1]+h[3]/2;if(S.meas.some(m=>m.item===it.id&&m.page===p&&m.type==='count'&&Math.hypot(m.pts[0].x-x,m.pts[0].y-y)<Math.max(4,h[3]*1.5)))return;S.meas.push({id:uid(),item:it.id,page:p,type:'count',pts:[{x,y}],qty:1,auto:1});n++})});
 save();panel();draw();FX.note='Added '+n+' marks to '+k+' fixture item'+(k===1?'':'s')+' (on the type letters). Look them over on each sheet; Undo takes them off one at a time.';dlg()}
async function csv(){const d=FX.d;if(!d)return;const rows=[d.cols.concat(['On plans','In takeoff'])].concat(d.rows.map(r=>{const tk=takeN(itemOf(d,r));return r.cells.concat([tagN(d,r.mark),tk==null?'':tk])}));
 const tsv=rows.map(r=>r.map(c=>String(c).replace(/[\t\n]/g,' ')).join('\t')).join('\n');const name=safeName(prjCur().name+' Fixture schedule')+'.csv';if(!(await dlSave(name,'﻿'+toCsv(tsv)))&&!DL){const u=URL.createObjectURL(new Blob(['﻿'+toCsv(tsv)],{type:'text/csv'})),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove()}}
document.addEventListener('click',ev=>{if(ev.target.closest('#fxB')){open();return}const b=ev.target.closest('[data-fx]');if(!b)return;const a=b.dataset.fx;
 if(a==='close'){$$('fxDlg').close();draw()}else if(a==='pick')pick();else if(a==='add')addMarks();else if(a==='show'){FX.show=!FX.show;if(FX.show){$$('fxDlg').close();msg('Yellow rings mark the fixture type letters found on this sheet. Go to other sheets to check them too. Open Lighting fixture schedule again to hide them.')}else dlg();draw()}else if(a==='csv')csv()});
const prev=window.acDraw;window.acDraw=function(c){if(prev)prev(c);const d=FX.d;if(!FX.show||!d||!d.hits||d.k!==S.key)return;const l=d.hits[S.page];if(!l)return;
 c.save();c.strokeStyle='#f2b705';c.lineWidth=3/S.zoom;l.forEach(h=>{c.beginPath();c.arc(h[0]+h[2]/2,h[1]+h[3]/2,Math.max(h[3],10/S.zoom),0,7);c.stroke()});
 if(d.page===S.page){c.setLineDash([8/S.zoom,5/S.zoom]);c.strokeRect(d.box.x,d.box.y,d.box.w,d.box.h)}c.restore()};
window.psFix={open,parse,countTags,FX,load};
})();
