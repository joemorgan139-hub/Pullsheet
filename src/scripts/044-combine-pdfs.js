
/* ---------- 14m: combine several PDFs into one plan set (takeoffs carried over, originals kept) ---------- */
(function(){
const $$=id=>document.getElementById(id);
const CB={parts:[],busy:false};
function libReady(){if(!window.PDFLib&&window.psPdfLibLoad)psPdfLibLoad();return !!(window.PDFLib&&PDFLib.PDFDocument)}
const isPdf=f=>f&&(f.type==='application/pdf'||/\.pdf$/i.test(f.name||''));
function keyOf(f){return drawKey(f.name,f.size)}
/* join the saved takeoffs of the parts into one, page numbers shifted */
function mergeData(parts){const out={items:[],meas:[],zones:[],notes:[],marks:[],scales:{},pull:{},ovl:{},cad:{}},nm=it=>(String(it.name||'').trim().toLowerCase())+'|'+(it.type||'');let fixed=0;
 parts.forEach(pt=>{let d={};try{d=JSON.parse(store.get(pt.key)||'{}')||{}}catch(e){d={}}const off=pt.off,map={};
  (d.items||[]).forEach(it=>{const ex=out.items.find(x=>nm(x)===nm(it));if(ex){map[it.id]=ex.id;fixed++}else{const c=JSON.parse(JSON.stringify(it));if(out.items.some(x=>x.id===c.id))c.id=uid();map[it.id]=c.id;out.items.push(c)}});
  const pg=o=>{const c=JSON.parse(JSON.stringify(o));if(typeof c.page==='number')c.page+=off;return c};
  (d.meas||[]).forEach(m=>{const c=pg(m);if(c.item&&map[c.item])c.item=map[c.item];out.meas.push(c)});
  (d.zones||[]).forEach(z=>out.zones.push(pg(z)));
  (d.marks||[]).forEach(m=>out.marks.push(pg(m)));
  (d.notes||[]).forEach(n=>{const c=JSON.parse(JSON.stringify(n));(c.pins||[]).forEach(p=>{if(typeof p.page==='number')p.page+=off});out.notes.push(c)});
  Object.keys(d.scales||{}).forEach(p=>{out.scales[+p+off]=d.scales[p]});
  Object.keys(d.ovl||{}).forEach(p=>{const l=JSON.parse(JSON.stringify(d.ovl[p]||[]));l.forEach(o=>{if(o.src==='page'&&o.pg)o.pg+=off});out.ovl[+p+off]=l});
  const cd=d.cad||{};if(Array.isArray(cd.ents))(out.cad.ents=out.cad.ents||[]).push(...cd.ents.map(pg));if(Array.isArray(cd.ly)){out.cad.ly=out.cad.ly||[];cd.ly.forEach(l=>{if(!out.cad.ly.some(x=>x.id===l.id))out.cad.ly.push(l)})}
  ['cur','grid','snap'].forEach(k=>{if(cd[k]!=null&&out.cad[k]==null)out.cad[k]=cd[k]});
  const pl=d.pull||{};Object.keys(pl).forEach(k=>{if(k==='mk')out.pull.mk=Math.max(+out.pull.mk||0,+pl.mk||0);else if(out.pull[k]==null)out.pull[k]=pl[k]})});
 return{data:out,joined:fixed}}
/* photo, RFI and crew pins that sat on a part now sit on the combined set */
function movePins(parts,nk){let n=0;const hit=(o,kf,pf)=>{const pt=parts.find(p=>p.key===o[kf]);if(!pt||typeof o[pf]!=='number')return false;o.was={k:o[kf],page:o[pf]};o[kf]=nk;o[pf]+=pt.off;n++;return true};
 Object.keys(PM||{}).forEach(k=>{const v=PM[k];if(!Array.isArray(v))return;v.forEach(o=>{if(!o||typeof o!=='object')return;if(o.pin&&typeof o.pin==='object')hit(o.pin,'k','page');else if(o.k&&typeof o.page==='number')hit(o,'k','page')})});
 if(n)pmSave();return n}
async function combine(name){if(CB.busy)return;const parts=CB.parts.slice();if(parts.length<2){say('Pick at least two PDFs.',true);return}
 if(!libReady()){say('The PDF joiner could not load. Reload the app and try again.',true);return}
 CB.busy=true;btns();try{
  say('Reading the PDFs…');const out=await PDFLib.PDFDocument.create();let off=0;
  for(let i=0;i<parts.length;i++){const pt=parts[i];say('Adding '+(i+1)+' of '+parts.length+': '+pt.file.name+'…');const src=await PDFLib.PDFDocument.load(new Uint8Array(await pt.file.arrayBuffer()),{ignoreEncryption:true,updateMetadata:false});
   const pages=await out.copyPages(src,src.getPageIndices());pages.forEach(p=>out.addPage(p));pt.off=off;pt.pages=pages.length;off+=pages.length}
  say('Saving the combined set…');const bytes=await out.save({useObjectStreams:true});
  let fn=(name||'').trim()||parts[0].file.name.replace(/\.pdf$/i,'')+' combined';if(!/\.pdf$/i.test(fn))fn+='.pdf';fn=fn.replace(/[\\/:*?"<>|]+/g,'-');
  const f=new File([bytes],fn,{type:'application/pdf'}),nk=keyOf(f);
  if(store.get(nk)){say('A set with that name and size already exists. Pick another name.',true);return}
  const M=mergeData(parts);if(!store.set(nk,JSON.stringify(M.data))){say('Storage is full, so the combined takeoff could not be saved. Nothing was changed.',true);return}
  try{const fx=parts.map(p=>{try{return JSON.parse(localStorage.getItem('pullsheet:fix:'+p.key)||'null')}catch(e){return null}}).find(Boolean);if(fx){const pt=parts.find(p=>'pullsheet:fix:'+p.key&&fx.k===p.key)||parts[0];fx.k=nk;if(typeof fx.page==='number')fx.page+=pt.off;localStorage.setItem('pullsheet:fix:'+nk,JSON.stringify(fx))}}catch(e){}
  const pins=movePins(parts,nk);
  try{store.set('pullsheet:set:'+nk,JSON.stringify({at:Date.now(),parts:parts.map(p=>({name:p.file.name,size:p.file.size,key:p.key,pages:p.pages,first:p.off+1}))}))}catch(e){}
  if(typeof fsPut==='function')await fsPut({id:uid()+uid(),pid:PRJ.cur,kind:'plan',name:f.name,size:f.size,type:f.type,blob:f,t:Date.now()});
  close();showView('take');await openDrawing(f,{noStore:true,msg:'Combined '+parts.length+' PDFs into <b>'+esc(f.name)+'</b>: '+off+' sheets. Takeoffs came along'+(M.joined?' ('+M.joined+' matching item'+(M.joined===1?'':'s')+' joined)':'')+(pins?', and '+pins+' pin'+(pins===1?'':'s')+' moved over':'')+'. The separate PDFs are still in Plan sets; remove them once this looks right.'});
  dbg('combined',parts.length,'parts',off,'pages',f.size,'bytes')}
 catch(err){dbg('combine failed',err);say('Could not combine: '+esc(err&&err.message||String(err))+(/encrypt/i.test(String(err&&err.message))?' (one PDF is password protected).':''),true)}
 finally{CB.busy=false;btns()}}
function say(t,w){const m=$$('cbMsg');if(m){m.innerHTML=t;m.style.color=w?'var(--warn,#c1121f)':''}}
function btns(){const g=$$('cbGo');if(g){g.disabled=CB.busy||CB.parts.length<2;g.textContent=CB.busy?'Combining…':'Combine '+CB.parts.length+' PDFs'}}
async function others(){const l=(typeof fsAll==='function'?await fsAll(r=>r.kind==='plan'&&r.pid===PRJ.cur&&(/pdf/.test(r.type||'')||/\.pdf$/i.test(r.name))):[])||[];return l.filter(r=>!CB.parts.some(p=>p.file.name===r.name&&p.file.size===r.size)).sort((a,b)=>String(a.name).localeCompare(String(b.name),undefined,{numeric:true}))}
async function render(){const d=$$('cbD');if(!d)return;const L=CB.parts,tot=L.reduce((a,p)=>a+p.file.size,0);let cu=null;try{const cl=window.PSYNC&&PSYNC.signedIn()&&typeof cloudList==='function'?await cloudList():null;if(cl)cu=cl.reduce((a,c)=>a+(+c.size||0),0)}catch(e){}
 const ot=await others();
 d.querySelector('.cbIn').innerHTML='<h3>Combine PDFs into one plan set</h3><p class="sub">Pick the PDFs in sheet order. Use the arrows to change the order.</p>'+
  (L.length?'<ol class="cbL">'+L.map((p,i)=>'<li><span class="grow">'+esc(p.file.name)+' <span class="sub">'+mbs(p.file.size)+(store.get(p.key)?' · has takeoff':'')+'</span></span><button data-cb="up" data-i="'+i+'"'+(i?'':' disabled')+' aria-label="Move up">↑</button><button data-cb="dn" data-i="'+i+'"'+(i<L.length-1?'':' disabled')+' aria-label="Move down">↓</button><button data-cb="rm" data-i="'+i+'">Remove</button></li>').join('')+'</ol>':'<p class="sub" style="padding:8px 0">Nothing picked yet.</p>')+
  (ot.length?'<div class="sub" style="margin-top:8px">In this project\'s plan sets:</div>'+ot.map(r=>'<div class="cbO"><span class="grow">'+esc(r.name)+' <span class="sub">'+mbs(r.size)+'</span></span><button data-cb="add" data-id="'+esc(r.id)+'">Add</button></div>').join(''):'')+
  '<div class="cbRow"><label class="btnlike">Add PDFs from this device<input id="cbFile" type="file" accept="application/pdf,.pdf" multiple class="hide"></label></div>'+
  '<label class="sub" style="display:block;margin-top:8px">Name of the combined set<input id="cbName" value="'+esc(CB.name||'')+'" placeholder="'+esc(L[0]?L[0].file.name.replace(/\.pdf$/i,'')+' combined':'Combined set')+'" style="width:100%;margin-top:4px"></label>'+
  '<p class="sub">The separate PDFs and their takeoffs stay as they are. Their takeoffs are copied into the new set, and items with the same name and type become one item. Photo, RFI and crew pins move to the new set.'+(cu!=null?' Your account will use about '+mbs(cu+tot)+' of the free 1 GB.':'')+'</p>'+
  (cu!=null&&cu+tot>900*1048576?'<p class="sub" style="color:var(--warn,#c1121f);font-weight:700">That is close to the free 1 GB limit. Remove old plan sets from your account first, or the combined set will not be saved to the cloud.</p>':'')+
  '<p id="cbMsg" class="sub" style="font-weight:700"></p><div class="cbRow"><button id="cbGo" class="on" data-cb="go">Combine</button><button data-cb="x">Cancel</button></div>';btns()}
function open(first){let d=$$('cbD');if(!d){d=document.createElement('div');d.id='cbD';d.innerHTML='<div class="cbIn"></div>';document.body.appendChild(d)}CB.parts=[];CB.name='';
 if(first&&isPdf(first))CB.parts.push({file:first,key:S.key&&S.file===first?S.key:keyOf(first)});d.style.display='flex';render()}
function close(){const d=$$('cbD');if(d)d.style.display='none'}
document.addEventListener('click',async ev=>{const b=ev.target.closest('#cbD [data-cb]');if(!b){if(ev.target.id==='cbD'&&!CB.busy)close();return}const a=b.dataset.cb,i=+b.dataset.i;if(CB.busy&&a!=='x')return;
 if(a==='x'){if(!CB.busy)close();return}if(a==='go'){CB.name=($$('cbName')||{}).value||'';combine(CB.name);return}
 if(a==='up'&&i>0){const t=CB.parts[i];CB.parts[i]=CB.parts[i-1];CB.parts[i-1]=t}else if(a==='dn'&&i<CB.parts.length-1){const t=CB.parts[i];CB.parts[i]=CB.parts[i+1];CB.parts[i+1]=t}else if(a==='rm')CB.parts.splice(i,1);
 else if(a==='add'){const r=await fsGet(b.dataset.id);if(r){const f=new File([r.blob],r.name,{type:r.type||'application/pdf'});CB.parts.push({file:f,key:keyOf(f)})}}
 CB.name=($$('cbName')||{}).value||CB.name;render()});
document.addEventListener('change',ev=>{if(ev.target.id!=='cbFile')return;const fs=[...ev.target.files].filter(isPdf);ev.target.value='';const bad=fs.length<ev.target.files.length;fs.forEach(f=>CB.parts.push({file:f,key:keyOf(f)}));CB.name=($$('cbName')||{}).value||CB.name;render().then(()=>{if(bad)say('Only PDFs can be combined. Pictures were left out.',true)})});
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-cbopen]');if(!b)return;ev.preventDefault();open(b.dataset.cbopen==='cur'&&S.doc?S.file:null)});
function btn(){const cw=$$('tr3B')||$$('cwB');if(!cw||$$('cbB'))return;const b=document.createElement('button');b.id='cbB';b.dataset.cbopen='cur';b.textContent='Add PDFs to this set';b.style.cssText='width:100%;margin-top:6px;min-height:44px';cw.after(b)}
btn();addEventListener('load',btn);
window.psCombine={open,close,combine,mergeData,movePins,get CB(){return CB}};
})();

