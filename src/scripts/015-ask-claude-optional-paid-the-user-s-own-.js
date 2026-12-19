/* ===== Ask Claude (optional, paid, the user's own Anthropic API key; nothing is sent until they tap Send) ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
const KEY='psai:key',SET='psai:set';/* not takeoff:/pullsheet:, so the key never goes to cloud sync */
const MODELS=[['claude-opus-5-5','Claude Opus 5.5 (best)',4,20],['claude-sonnet-5-5','Claude Sonnet 5.5 (about half the cost)',2,10]];
function cfg(){let c={};try{c=JSON.parse(localStorage.getItem(SET)||'{}')||{}}catch(err){}if(!MODELS.some(m=>m[0]===c.model))c.model=MODELS[0][0];return c}
function key(){return localStorage.getItem(KEY)||''}
const mdl=()=>MODELS.find(m=>m[0]===cfg().model);
/* image sizing: the largest size Claude reads without shrinking (high-res tier: 2576 px edge, 4784 visual tokens) */
function fitSize(w,h){const ok=(a,b)=>Math.ceil(a/28)*28<=2576&&Math.ceil(b/28)*28<=2576&&Math.ceil(a/28)*Math.ceil(b/28)<=4784;if(ok(w,h))return[w,h];const r=w/h;let lo=1,hi=Math.max(w,h);
 while(lo+1<hi){const m=(lo+hi)>>1;const W=r>=1?m:Math.max(1,Math.round(m*r)),H=r>=1?Math.max(1,Math.round(m/r)):m;if(ok(W,H))lo=m;else hi=m}return r>=1?[lo,Math.max(1,Math.round(lo/r))]:[Math.max(1,Math.round(lo*r)),lo]}
const vtok=(w,h)=>Math.ceil(w/28)*Math.ceil(h/28);
async function tiles(nx,ny){/* render the current sheet as nx x ny overlapping tiles */const out=[],ov=.04,bw=S.base.w/nx,bh=S.base.h/ny;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const bx={x:Math.max(0,(i-ov)*bw),y:Math.max(0,(j-ov)*bh)};bx.w=Math.min(S.base.w,(i+1+ov)*bw)-bx.x;bx.h=Math.min(S.base.h,(j+1+ov)*bh)-bx.y;
  const [W,H]=fitSize(Math.round(bx.w*20),Math.round(bx.h*20));const k=W/bx.w;const R=await psRead.renderCrop(bx,k);const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(R.c,0,0,W,H);
  out.push({w:W,h:H,data:c.toDataURL('image/jpeg',.85).split(',')[1],label:(nx*ny>1?'Part '+(out.length+1)+' of '+nx*ny+' (row '+(j+1)+', column '+(i+1)+')':'Whole sheet')})}return out}
function estimate(imgs,textChars,outTok){const m=mdl(),inT=imgs.reduce((t,i)=>t+vtok(i.w,i.h),0)+Math.ceil(textChars/3.5)+600;return{inT,usd:(inT*m[2]+outTok*m[3])/1e6}}
const money=v=>v<.01?'under 1 cent':v<1?'about '+Math.max(1,Math.round(v*100))+' cents':'about $'+v.toFixed(2);
async function call(content,schema,maxTok){const k=key();if(!k)throw new Error('No API key yet. Add one in Claude settings.');
 const body={model:cfg().model,max_tokens:maxTok||16000,output_config:{effort:'medium'},fallbacks:'default',messages:[{role:'user',content}]};if(schema)body.output_config.format={type:'json_schema',schema};
 let r;try{r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':k,'anthropic-version':'2026-10-21','anthropic-beta':'server-side-fallback-2026-07-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify(body)})}
 catch(err){throw new Error('Could not reach Claude. Check the internet connection. ('+(err.message||err)+')')}
 const j=await r.json().catch(()=>({}));if(!r.ok){const m=(j.error&&j.error.message)||('HTTP '+r.status);throw new Error(r.status===401?'Claude did not accept the API key. Check it in Claude settings.':r.status===429?'Claude is busy or your account limit was hit. Try again in a minute.':m)}
 if(j.stop_reason==='refusal')throw new Error('Claude declined this request.');
 const text=(j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n').trim(),u=j.usage||{},m=MODELS.find(x=>x[0]===j.model)||mdl();
 const usd=((u.input_tokens||0)*m[2]+(u.output_tokens||0)*m[3]+(u.cache_read_input_tokens||0)*m[2]*.1)/1e6;return{text,usd,cut:j.stop_reason==='max_tokens'}}
const img=i=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:i.data}});
/* ---------- settings ---------- */
function setOpen(after){let d=$$('aiSet');if(!d){d=document.createElement('dialog');d.id='aiSet';d.style.width='min(560px,96vw)';document.body.appendChild(d);
  d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-as]');if(!b)return;const a=b.dataset.as,m=$$('asM');
   if(a==='x'){d.close();return}if(a==='save'||a==='test'){const v=$$('asKey').value.trim();if(v)localStorage.setItem(KEY,v);const c=cfg();c.model=$$('asMod').value;localStorage.setItem(SET,JSON.stringify(c));
    if(a==='save'){d.close();if(d._after){const f=d._after;d._after=null;f()}return}
    m.textContent='Testing…';try{const r=await call([{type:'text',text:'Reply with the single word OK.'}],null,64);m.textContent='Key works. That test cost '+money(r.usd)+'.'}catch(err){m.textContent=err.message}}
   if(a==='del'){localStorage.removeItem(KEY);$$('asKey').value='';m.textContent='Key removed from this device.'}})}
 d._after=after||null;const c=cfg(),k=key();
 d.innerHTML='<h2 style="margin:0 0 4px">Claude settings</h2><p class="sub" style="margin:0 0 10px">Claude is optional and paid by you, per use, on your own Anthropic account. Get an API key at <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">console.anthropic.com</a> (add a few dollars of credit and set a monthly limit there). Your key is saved only on this device. It is not synced and not in backups. A sheet picture goes to Anthropic only when you tap Send.</p>'+
  '<label class="sub" style="font-weight:700;display:block">API key<input id="asKey" type="password" autocomplete="off" placeholder="'+(k?'Saved (…'+e(k.slice(-4))+'). Type to replace.':'sk-ant-…')+'" style="display:block;width:100%;min-height:44px;font-size:16px;margin-top:3px"></label>'+
  '<label class="sub" style="font-weight:700;display:block;margin-top:8px">Model<select id="asMod" style="display:block;min-height:44px;font-size:16px;margin-top:3px">'+MODELS.map(m=>'<option value="'+m[0]+'"'+(c.model===m[0]?' selected':'')+'>'+m[1]+'</option>').join('')+'</select></label>'+
  '<div id="asM" class="sub" style="margin-top:8px"></div><div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px;flex-wrap:wrap"><button data-as="x">Close</button>'+(k?'<button data-as="del">Remove key</button>':'')+'<span class="sp"></span><button data-as="test">Test key</button><button data-as="save" class="on">Save</button></div>';
 if(!d.open)d.showModal()}
function need(f){if(key())return f();setOpen(f)}
/* ---------- confirm + run ---------- */
function confirmRun(title,est,run){let d=$$('aiRun');if(!d){d=document.createElement('dialog');d.id='aiRun';d.style.width='min(720px,96vw)';document.body.appendChild(d)}
 d.innerHTML='<h2 style="margin:0 0 4px">'+e(title)+'</h2><p class="sub" style="margin:0">'+e(mdl()[1].replace(/ \(.*/,''))+' · estimated cost '+money(est.usd)+' (about '+est.inT.toLocaleString()+' tokens in).</p><div id="arOut" style="margin-top:10px;white-space:pre-wrap;line-height:1.5;max-height:58vh;overflow:auto"></div><div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px;flex-wrap:wrap"><button data-ar="x">Close</button><button data-ar="set">Claude settings</button><span class="sp"></span><button data-ar="go" class="on">Send</button></div>';
 d.onclick=async ev=>{const b=ev.target.closest('[data-ar]');if(!b)return;const a=b.dataset.ar;if(a==='x'){d.close();return}if(a==='set'){d.close();setOpen();return}
  if(a==='go'){b.disabled=true;b.textContent='Working…';const o=$$('arOut');o.textContent='Claude is reading the sheet. This can take a minute.';try{await run(o,d)}catch(err){o.textContent=err.message}b.remove()}};
 if(!d.open)d.showModal()}
/* ---------- ask about this sheet ---------- */
async function askOpen(){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}need(async()=>{let d=$$('aiAsk');if(!d){d=document.createElement('dialog');d.id='aiAsk';d.style.width='min(640px,96vw)';document.body.appendChild(d)}
 const P=['What electrical work is shown on this sheet?','List every mounting height on this sheet.','List anything unclear that I should send an RFI about.','List the panels and circuits shown on this sheet.'];
 d.innerHTML='<h2 style="margin:0 0 4px">Ask Claude about sheet '+S.page+'</h2><p class="sub" style="margin:0 0 8px">Claude looks at a picture of this sheet'+(S.doc?' and its text':'')+'. Small print may be hard for it to read on very large sheets, so check what it tells you.</p>'+
  '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">'+P.map(q=>'<button data-aq="'+e(q)+'" style="min-height:40px;font-weight:500">'+e(q)+'</button>').join('')+'</div><textarea id="aqT" rows="3" placeholder="Or type your own question" style="width:100%;font-size:16px;font-family:inherit"></textarea>'+
  '<div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px"><button data-aq2="x">Close</button><span class="sp"></span><button data-aq2="go" class="on">Next</button></div>';
 d.onclick=async ev=>{const q=ev.target.closest('[data-aq]');if(q){$$('aqT').value=q.dataset.aq;return}const b=ev.target.closest('[data-aq2]');if(!b)return;if(b.dataset.aq2==='x'){d.close();return}
  const Q=$$('aqT').value.trim();if(!Q){$$('aqT').focus();return}d.close();msg('Getting the sheet ready…');
  const T=S.doc?await psRead.pageText(S.page):{lines:[]};let txt=T.lines.map(l=>l.s).join('\n');if(txt.length>40000)txt=txt.slice(0,40000);
  const im=await tiles(1,1);const est=estimate(im,txt.length+Q.length,1500);
  confirmRun('Ask Claude',est,async o=>{const content=[img(im[0]),{type:'text',text:'This is sheet '+S.page+' of an electrical construction drawing set'+(S.formName?' ('+S.formName+')':'')+'.'+(txt?'\n\nText found on the sheet:\n'+txt:'')+'\n\nQuestion from the electrician: '+Q+'\n\nAnswer in plain language for a field electrician. Keep it short and use simple lists. If you cannot read something, say so instead of guessing.'}];
   const r=await call(content,null,4000);o.textContent=r.text+(r.cut?'\n\n(Answer was cut short.)':'')+'\n\n— Cost: '+money(r.usd);msg('Claude answered. Cost '+money(r.usd)+'.')})};
 d.showModal()})}
/* ---------- read notes from a scanned sheet ---------- */
const NK=()=>'psai:notes:'+(S.key||'')+'|'+S.page;
function savedNotes(){try{return JSON.parse(localStorage.getItem(NK())||'null')}catch(err){return null}}
function notesHtml(){const sv=savedNotes();let h='';if(sv&&sv.notes&&sv.notes.length){let last='';h+='<div style="max-height:50vh;overflow:auto;margin-top:6px">'+sv.notes.map(n=>{const hd=n.heading||'Notes';const g=hd!==last?'<div class="sub" style="font-weight:800;margin:10px 0 4px;text-transform:uppercase">'+e(hd)+'</div>':'';last=hd;return g+'<div style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;margin-bottom:6px;line-height:1.4">'+e(n.text)+'</div>'}).join('')+'</div><p class="sub">Read by Claude on '+e(sv.date)+'. Check it against the sheet.</p>'}
 return h+'<div style="margin-top:8px"><button data-ai="scan" class="on" style="min-height:44px">'+(sv?'Read sheet '+S.page+' again with Claude':'Read sheet '+S.page+' with Claude')+'</button></div>'}
async function scanNotes(){need(async()=>{msg('Getting the sheet ready…');const big=Math.max(S.base.w,S.base.h)>1500||!!S.doc;const im=big?await tiles(2,2):await tiles(1,1);
 const est=estimate(im,0,3000);const rd=$$('rdDlg');if(rd&&rd.open)rd.close();
 confirmRun('Read notes on sheet '+S.page,est,async o=>{const content=[{type:'text',text:'These pictures are parts of one sheet of an electrical construction drawing. They overlap a little at the edges. Copy out every note on the sheet word for word: general notes, sheet notes, keyed notes, and legend or symbol list entries. Keep each note whole even if it runs across two pictures, and list it once. Do not add anything that is not written on the sheet.'}];im.forEach(i=>{content.push({type:'text',text:i.label+':'});content.push(img(i))});
  const schema={type:'object',properties:{notes:{type:'array',items:{type:'object',properties:{heading:{type:'string'},text:{type:'string'}},required:['heading','text'],additionalProperties:false}}},required:['notes'],additionalProperties:false};
  const r=await call(content,schema,8000);let j;try{j=JSON.parse(r.text)}catch(err){throw new Error('Claude sent back something Pullsheet could not read. Try again.')}
  localStorage.setItem(NK(),JSON.stringify({date:today(),notes:j.notes||[]}));o.textContent='Found '+(j.notes||[]).length+' notes. Cost '+money(r.usd)+'. Opening the list…';
  setTimeout(()=>{const d=$$('aiRun');if(d)d.close();psRead.rdOpen()},900)})})}
/* ---------- name legend symbols ---------- */
async function nameLegend(){const LG=psRead.LG;if(!LG.box||!LG.syms.length)return;need(async()=>{const bx=LG.box,[W,H]=fitSize(Math.round(bx.w*20),Math.round(bx.h*20)),k=W/bx.w;const R=await psRead.renderCrop(bx,k);const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.drawImage(R.c,0,0,W,H);
 g.lineWidth=2;g.font='bold '+Math.max(14,Math.round(H/40))+'px Arial';LG.syms.forEach((s,i)=>{const x=(s.b.x-bx.x)*k,y=(s.b.y-bx.y)*k,w=s.b.w*k,h=s.b.h*k;g.strokeStyle='#e00';g.strokeRect(x-3,y-3,w+6,h+6);g.fillStyle='#e00';g.fillText(String(i+1),Math.max(0,x-22),y+h/2+6)});
 const im={w:W,h:H,data:c.toDataURL('image/jpeg',.9).split(',')[1]};const est=estimate([im],0,800);const ld=$$('lgDlg');if(ld&&ld.open)ld.close();
 confirmRun('Name legend symbols',est,async o=>{const schema={type:'object',properties:{names:{type:'array',items:{type:'object',properties:{n:{type:'integer'},name:{type:'string'}},required:['n','name'],additionalProperties:false}}},required:['names'],additionalProperties:false};
  const r=await call([img(im),{type:'text',text:'This is the symbol legend from an electrical drawing. Each symbol has a red box and a red number. For each number 1 to '+LG.syms.length+', give the description written next to that symbol in the legend, word for word. If a box is not around a real symbol, give an empty name.'}],schema,2000);
  let j;try{j=JSON.parse(r.text)}catch(err){throw new Error('Claude sent back something Pullsheet could not read. Try again.')}let n=0;(j.names||[]).forEach(x=>{const s=LG.syms[x.n-1];if(!s)return;if(x.name&&x.name.trim()){s.name=x.name.trim();n++}else s.on=false});
  o.textContent='Named '+n+' symbols. Cost '+money(r.usd)+'.';setTimeout(()=>{const d=$$('aiRun');if(d)d.close();const l=$$('lgDlg');if(l){psRead.lgDraw(l);l.showModal()}},900)})})}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-ai]');if(!b)return;const a=b.dataset.ai;if(a==='ask'){const d=$$('rdDlg');if(d&&d.open)d.close();askOpen()}if(a==='scan')scanNotes();if(a==='lgname')nameLegend();if(a==='set')setOpen()});
window.psAI={notesHtml,askOpen,setOpen,fitSize,estimate,tiles,call};
})();
