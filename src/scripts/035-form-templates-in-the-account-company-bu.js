/* ===== Form templates in the account / company (build 14h). Files: <uid>/forms/... or co/<company>/forms/... ===== */
(function(){
const P=()=>window.PSYNC,on=()=>P()&&P().signedIn(),co=()=>on()&&P().co.get(),boss=()=>!co()||P().co.boss();
const where=()=>co()?'the company ('+esc(co().name||'')+')':'your account';
async function list(){return await P().fList('@forms')}
async function fill(){const box=document.getElementById('fsTplCloud');if(!box)return;
 if(!on()){box.innerHTML='<div class="sub">Sign in to keep templates in your account'+(' and share them with your company')+'.</div>';return}
 box.innerHTML='<div class="sub">Checking '+where()+'…</div>';let l;try{l=await list()}catch(err){box.innerHTML='<div class="sub" style="color:var(--warn)">'+esc(err.message)+'</div>';return}
 const loc=(await fsAll(r=>r.kind==='tpl'))||[];const same=(c,r)=>c.size===r.size&&c.name===P().fname(r.fname||r.name);
 const up=loc.filter(r=>!l.some(c=>same(c,r)));
 let h='<div class="pmhead" style="margin:8px 0 4px"><h3 style="margin:0;font-size:13px">Shared in '+where()+'</h3><span class="sp"></span>'+(up.length&&boss()?'<button data-cf="upall" class="on">Share '+up.length+' from this device</button>':'')+'</div>';
 h+=l.length?l.map(c=>'<div class="pmr" style="cursor:default"><span class="grow"><span class="nm">'+esc(c.name.replace(/\.[^.]+$/,''))+'</span><span class="sub">'+mbs(c.size)+(loc.some(r=>same(c,r))?' · also on this device':'')+'</span></span><button data-cf="fill" data-p="'+esc(c.path)+'" data-n="'+esc(c.name)+'" class="on">Fill out</button>'+(boss()?'<button data-cf="del" data-p="'+esc(c.path)+'" class="danger">Remove</button>':'')+'</div>').join(''):'<div class="sub" style="padding:6px 0">No shared templates yet.'+(boss()?' Upload forms above; they are shared automatically.':'')+'</div>';
 box.innerHTML=h}
async function share(f){if(!on()||!boss())return;try{const l=await list();if(l.some(c=>c.size===f.size&&c.name===P().fname(f.name)))return;await P().fUp('@forms',f)}catch(err){msg('The form is on this device, but it was not shared: '+esc(err.message),true)}}
const pf=window.pmFormsFill;if(typeof pf==='function')window.pmFormsFill=async function(){await pf.apply(this,arguments);const t=document.getElementById('fsTpl');if(t&&!document.getElementById('fsTplCloud')){const d=document.createElement('div');d.id='fsTplCloud';t.after(d)}fill()};
const pa=window.fsAddFiles;if(typeof pa==='function')window.fsAddFiles=async function(files,kind){const r=await pa.apply(this,arguments);if(kind==='tpl'){for(const f of files)await share(f);fill()}return r};
document.addEventListener('click',async ev=>{const b=ev.target.closest('[data-cf]');if(!b)return;const a=b.dataset.cf;
 try{if(a==='fill'){b.disabled=true;b.textContent='Getting it…';const n=b.dataset.n,bl=await P().fDown(b.dataset.p);const nm=n.replace(/\.[^.]+$/,''),type=bl.type||(/\.pdf$/i.test(n)?'application/pdf':'image/jpeg');
   const loc=(await fsAll(r=>r.kind==='tpl'&&(r.fname||r.name)===n&&r.size===bl.size))||[];let id=loc[0]&&loc[0].id;
   if(!id){id=uid()+uid();await fsPut({id,pid:'*',kind:'tpl',name:nm,fname:n,size:bl.size,type,blob:new File([bl],n,{type}),t:Date.now()})}fsFill(id)}
  else if(a==='del'){if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again';return}await P().fDel(b.dataset.p);fill()}
  else if(a==='upall'){b.disabled=true;const loc=(await fsAll(r=>r.kind==='tpl'))||[];let n=0;for(const r of loc){b.textContent='Sharing '+(++n)+' of '+loc.length+'…';await share(new File([r.blob],r.fname||r.name,{type:r.type}))}fill()}}
 catch(err){b.disabled=false;b.textContent='Try again';msg(esc(err.message),true)}});
})();
