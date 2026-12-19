/* ===== Submittal log from the spec book (build 13s): reads section numbers, titles and submittal paragraphs from a text PDF ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
const SP={secs:null,name:'',err:'',div:{'26':true}};
async function linesOf(pg){const vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();const it=tc.items.filter(t=>t.str&&t.str.trim()).map(t=>{const m=pdfjsLib.Util.transform(vp.transform,t.transform);return{s:t.str,x:m[4],y:m[5],h:Math.hypot(m[2],m[3])||10}}).sort((a,b)=>a.y-b.y||a.x-b.x);
 const L=[];it.forEach(t=>{const l=L.find(q=>Math.abs(q.y-t.y)<t.h*.5);if(l)l.it.push(t);else L.push({y:t.y,it:[t]})});return L.sort((a,b)=>a.y-b.y).map(l=>l.it.sort((a,b)=>a.x-b.x).map(t=>t.s).join(' ').replace(/\s+/g,' ').trim()).filter(Boolean)}
const KIND=[[/^product data/i,'Product data'],[/^shop drawings?/i,'Shop drawing'],[/^samples?/i,'Sample'],[/operation and maintenance|maintenance data|o&m/i,'O&M manual'],[/certif|qualification|test report|field quality|warrant/i,'Certificate']];
const kindOf=s=>{for(const[r,k]of KIND)if(r.test(s))return k;return'Other'};
const cap=s=>s.toLowerCase().replace(/(^|[\s\-\/(])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(And|Or|For|Of|The|To|In|With)\b/g,w=>w.toLowerCase()).replace(/^./,c=>c.toUpperCase()).replace(/\b(Led|Nec|Ul|Ac|Dc|Hvac|Spd|Tvss|Vfd|Ats|Ups|Emt|Pvc|Mc|Av|Cctv|Ii|Iii)\b/g,w=>w.toUpperCase());
const lbl=t=>{const m=/^([^:.]{3,60}):/.exec(t);let x=m?m[1]:t.replace(/\.$/,'');if(x.length>60)x=x.slice(0,60).replace(/\s+\S*$/,'')+'…';return x.charAt(0).toUpperCase()+x.slice(1)};
function parse(lines){const secs=[];let cur=null,inSub=false,item=null;const SEC=/^SECTION\s+(\d{2})\s?(\d{2})\s?(\d{2})(?:\.(\d{1,2}))?\b\s*[-–:]?\s*(.*)$/i;
 const close=()=>{if(item&&cur){item.t=item.t.replace(/\s+/g,' ').trim();cur.items.push(item)}item=null};
 for(let i=0;i<lines.length;i++){const s=lines[i];const m=SEC.exec(s);
  if(m&&!/^END OF/i.test(s)){close();const num=m[1]+' '+m[2]+' '+m[3]+(m[4]?'.'+m[4]:'');let title=m[5].trim();if(!title||/^\d/.test(title)){const n=lines[i+1]||'';if(n&&!/^PART\s/i.test(n)&&n===n.toUpperCase()){title=n;i++}}
   if(secs.some(x=>x.num===num)){cur=secs.find(x=>x.num===num)}else{cur={num,div:m[1],title:title.replace(/\s*[-–]\s*$/,''),items:[]};secs.push(cur)}inSub=false;continue}
  if(!cur)continue;if(/^END OF SECTION/i.test(s)){close();cur=null;inSub=false;continue}
  if(/^PART\s+[23]\b/i.test(s)){close();inSub=false;continue}
  const art=/^(\d\.\d{1,2})\s+(.+)$/.exec(s);if(art){close();inSub=/SUBMITTAL/i.test(art[2])&&!/^SUBMITTAL PROCEDURES?$/i.test(art[2].trim());continue}
  if(/^[A-Z ,&-]*SUBMITTALS?$/.test(s)){close();inSub=true;continue}
  if(!inSub)continue;const it=/^([A-Z])\.\s+(.+)$/.exec(s);if(it){close();item={t:it[2]};continue}
  if(/^\d+\.\s/.test(s)){if(item)item.t+=' '+s;continue}if(item)item.t+=' '+s}
 close();secs.forEach(x=>x.items.forEach(t=>{t.k=kindOf(t.t);t.on=true}));return secs}
async function read(file){SP.err='';SP.secs=null;SP.name=file.name;render('Opening '+file.name+'…');
 try{await ensurePdf();const doc=await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:new Uint8Array(await file.arrayBuffer())}).promise;let all=[];
  for(let p=1;p<=doc.numPages;p++){if(p%5===1)render('Reading page '+p+' of '+doc.numPages+'…');all=all.concat(await linesOf(await doc.getPage(p)))}
  if(all.length<20){SP.err='This PDF has almost no text (it may be a scan), so the sections cannot be read.';SP.secs=[]}else{SP.secs=parse(all);if(!SP.secs.length)SP.err='No spec sections were found. Pullsheet looks for lines like "SECTION 26 05 19".'}}
 catch(x){SP.err='Could not read that file: '+(x.message||x)}render()}
const have=(s,t)=>(PM.sub||[]).some(r=>(r.spec||'').replace(/\s+/g,' ').trim()===s.num&&r.title===cap(s.title)+' - '+lbl(t.t));
function picked(){const o=[];(SP.secs||[]).forEach(s=>{if(!SP.div[s.div])return;s.items.forEach(t=>{if(t.on&&!have(s,t))o.push([s,t])})});return o}
function render(note){const d=$$('spDlg');if(!d)return;let h='<h2 style="margin:0 0 6px">Submittals from the spec book</h2><p class="sub" style="margin:0 0 8px">Pick the project manual (spec PDF). Pullsheet finds each section and the items it asks you to submit (product data, shop drawings, samples and more), then adds the ones you pick to the submittal log.</p>';
 h+='<div class="bar" style="border:0;background:none;padding:0 0 8px"><label class="btn" style="display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:10px;cursor:pointer;font-weight:600">Pick spec PDF<input id="spF" type="file" accept="application/pdf,.pdf" style="display:none"></label><span class="sub" style="align-self:center;margin-left:8px">'+e(SP.name)+'</span></div>';
 if(note)h+='<p class="sub">'+e(note)+'</p>';if(SP.err)h+='<p style="color:var(--warn)">'+e(SP.err)+'</p>';
 const S2=SP.secs;if(S2&&S2.length){const divs=[...new Set(S2.map(s=>s.div))].sort();
  h+='<div style="display:flex;gap:10px;flex-wrap:wrap;margin:0 0 8px"><span class="sub" style="font-weight:700;align-self:center">Divisions:</span>'+divs.map(v=>'<label style="display:flex;gap:4px;align-items:center"><input type="checkbox" data-spd="'+v+'"'+(SP.div[v]?' checked':'')+'>'+v+' <span class="sub">('+S2.filter(s=>s.div===v).length+')</span></label>').join('')+'</div>';
  const vis=S2.filter(s=>SP.div[s.div]);h+='<div style="max-height:44vh;overflow:auto;border:1px solid var(--line);border-radius:10px">'+(vis.length?vis.map(s=>{const si=S2.indexOf(s);return'<div style="padding:8px 10px;border-bottom:1px solid var(--line)"><b>'+e(s.num)+'</b> '+e(cap(s.title))+
   (s.items.length?s.items.map((t,j)=>{const dup=have(s,t);return'<label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0 0 8px"><input type="checkbox" data-spi="'+si+'_'+j+'"'+(t.on&&!dup?' checked':'')+(dup?' disabled':'')+'><span><b>'+e(t.k)+'</b> <span class="sub">'+e(t.t.slice(0,160))+(dup?' (already in the log)':'')+'</span></span></label>'}).join(''):'<div class="sub" style="margin:4px 0 0 8px">No submittal paragraph found in this section.</div>')+'</div>'}).join(''):'<div class="sub" style="padding:10px">Tick a division above.</div>')+'</div>'}
 const n=picked().length;h+='<p id="spM" class="sub" style="min-height:1.2em;margin:6px 0 0"></p><div class="bar" style="border:0;background:none;padding:8px 0 0"><span class="sp"></span><button data-sp="close">Close</button>'+(S2&&S2.length?'<button data-sp="add" class="on"'+(n?'':' disabled')+'>Add '+n+' to the submittal log</button>':'')+'</div>';d.innerHTML=h}
function open(){let d=$$('spDlg');if(!d){d=document.createElement('dialog');d.id='spDlg';d.style.maxWidth='860px';d.style.width='94vw';document.body.appendChild(d)}render();d.showModal()}
function add(){const l=picked();l.forEach(([s,t])=>{PM.seq.sub=(PM.seq.sub||0)+1;PM.sub.push({id:uid(),no:PM.seq.sub,t:Date.now(),status:'Pending',title:cap(s.title)+' - '+lbl(t.t),spec:s.num,kind:t.k,who:'',req:'',sent:'',back:'',notes:t.t.slice(0,600)})});pmSave();$$('spDlg').close();if(typeof pmRender==='function')pmRender();msg('Added '+l.length+' submittals from '+esc(SP.name)+'. Set who is responsible and the dates on each one.')}
document.addEventListener('click',ev=>{if(ev.target.closest('[data-spopen]')){open();return}const b=ev.target.closest('[data-sp]');if(!b)return;if(b.dataset.sp==='close')$$('spDlg').close();else if(b.dataset.sp==='add')add()});
document.addEventListener('change',ev=>{const t=ev.target;if(t.id==='spF'&&t.files&&t.files[0]){read(t.files[0]);return}
 if(t.dataset.spd){SP.div[t.dataset.spd]=t.checked;render();return}if(t.dataset.spi){const[a,b]=t.dataset.spi.split('_').map(Number);SP.secs[a].items[b].on=t.checked;render()}});
window.psSpec={parse,open,SP};
})();
