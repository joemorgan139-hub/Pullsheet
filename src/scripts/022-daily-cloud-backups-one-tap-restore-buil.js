/* ===== Daily cloud backups + one-tap restore (build 13s). Uses the free account file storage. ===== */
(function(){
const KEEP=14,DAY=20*3600e3,LK='psbk:last',MINE=/^(takeoff:|pullsheet:)/,SKIP=/^(takeoff:(log|rend|idb|noidb2)|pullsheet:sync)/;
const P=()=>window.PSYNC,on=()=>P()&&P().signedIn();
function devName(){return window.psMode&&psMode.isPad()?'iPad':window.Neutralino||window.NL_OS?'Windows PC':'Web'}
function devId(){let d=null;try{d=localStorage.getItem('psbk:dev');if(!d){d=Math.random().toString(36).slice(2,8);localStorage.setItem('psbk:dev',d)}}catch(e){}return d||'x'}
function snap(){const k={};for(let i=0;i<localStorage.length;i++){const n=localStorage.key(i);if(MINE.test(n)&&!SKIP.test(n))k[n]=localStorage.getItem(n)}return{v:1,app:'Pullsheet',at:Date.now(),dev:devName(),id:devId(),keys:k}}
const pad=n=>String(n).padStart(2,'0');
function stamp(t){const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+' '+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds())}
function parse(b){const m=/^(\d{4}-\d\d-\d\d) (\d\d)(\d\d)(\d\d)? (.+?) ([a-z0-9]{1,8})( before restore)?\.json$/.exec(b.name);if(!m)return null;return Object.assign({},b,{when:m[1]+' '+m[2]+':'+m[3],t:new Date(m[1]+'T'+m[2]+':'+m[3]+':'+(m[4]||'00')).getTime(),dev:m[5],id:m[6],pre:!!m[7]})}
async function list(){return(await P().fList('backups')).map(parse).filter(Boolean).sort((a,b)=>b.t-a.t)}
const B={busy:0,err:'',last:+(localStorage.getItem(LK)||0),items:null,pick:null};
async function backup(tag){const s=snap(),txt=JSON.stringify(s),name=stamp(s.at)+' '+s.dev+' '+s.id+(tag?' before restore':'')+'.json';
 await P().fUp('backups',new File([txt],name,{type:'application/json'}));
 if(!tag){B.last=s.at;try{localStorage.setItem(LK,String(s.at))}catch(e){}}
 try{const mine=(await list()).filter(b=>b.id===s.id&&!b.pre),old=mine.slice(KEEP);for(const b of old)await P().fDel(b.path);
  const pre=(await list()).filter(b=>b.id===s.id&&b.pre).slice(3);for(const b of pre)await P().fDel(b.path)}catch(e){}
 return txt.length}
async function auto(){if(!on()||B.busy||Date.now()-B.last<DAY)return;B.busy=1;try{const n=await backup();dbg('backup saved '+Math.round(n/1024)+' KB');B.err=''}catch(e){B.err=e.message;dbg('backup failed '+e.message)}B.busy=0;redraw()}
async function restore(b){B.busy=1;B.err='';redraw();
 try{const d=JSON.parse(await(await P().fDown(b.path)).text());if(!d||d.app!=='Pullsheet'||!d.keys)throw new Error('That file is not a Pullsheet backup.');
  await backup(1);/* safety copy of this device first; stops here if it fails */
  const ks=Object.keys(d.keys).filter(k=>MINE.test(k)&&!SKIP.test(k)&&typeof d.keys[k]==='string'),keep={};ks.forEach(k=>keep[k]=1);
  const before=snap().keys;/* write first; if the device runs out of room, put everything back and stop */
  try{ks.forEach(k=>localStorage.setItem(k,window.psClean?psClean(d.keys[k]):d.keys[k]))}
  catch(x){Object.keys(before).forEach(k=>{try{localStorage.setItem(k,before[k])}catch(y){}});ks.forEach(k=>{if(!(k in before))try{localStorage.removeItem(k)}catch(y){}});throw new Error('This device ran out of storage space, so the restore was stopped and nothing changed. Remove photos or old projects and try again.')}
  for(let i=localStorage.length-1;i>=0;i--){const n=localStorage.key(i);if(n&&MINE.test(n)&&!SKIP.test(n)&&!keep[n])localStorage.removeItem(n)}
  try{await P().sync(false)}catch(e){}sessionStorage.setItem('psbk:done',b.when+' from '+b.dev);location.reload()}
 catch(e){B.err=e.message;B.busy=0;redraw()}}
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const kb=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
function html(){if(!on())return'';let h='<div id="bkBox" style="margin-top:14px;padding-top:10px;border-top:1px solid var(--line)"><h3 style="margin:0 0 4px">Daily backups</h3><p class="sub" style="margin:0 0 6px">Once a day this device saves a full copy of your projects, takeoffs, prices and assemblies to your account. The last '+KEEP+' are kept for each device. Drawings are saved separately under Plan sets.</p>'+
 '<p class="sub" style="margin:0 0 6px">Last backup from this device: <b>'+(B.last?stamp(B.last).replace(/ (\d\d)(\d\d)\d\d$/,' $1:$2'):'not yet')+'</b>'+(B.busy?' (working…)':'')+'</p>'+(B.err?'<p class="sub" style="color:var(--warn)">'+esc(B.err)+'</p>':'')+
 '<div class="bar" style="padding:4px 0 0;border:0;background:none"><button id="bkNow">Back up now</button><span class="sp"></span><button id="bkList">Restore a backup…</button></div>';
 if(B.items){const tot=B.items.reduce((a,b)=>a+b.size,0);h+='<p class="sub" style="margin:8px 0 4px">'+B.items.length+' backup'+(B.items.length===1?'':'s')+' in your account, '+kb(tot)+' in all (free account limit is 1 GB, shared with drawings).</p>';
  if(!B.items.length)h+='<p class="sub">No backups yet.</p>';
  h+=B.items.map((b,i)=>'<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--line)"><div style="flex:1"><b>'+esc(b.when)+'</b> · '+esc(b.dev)+(b.id===devId()?' (this device)':'')+(b.pre?' · saved before a restore':'')+'<div class="sub">'+kb(b.size)+'</div></div><button data-bkr="'+i+'"'+(B.pick===i?' class="on" style="background:var(--warn);border-color:var(--warn)"':'')+'>'+(B.pick===i?'Tap again: replace this device':'Restore')+'</button></div>').join('');
  if(B.pick!=null)h+='<p class="sub" style="margin:6px 0 0">Restore replaces all projects, takeoffs, prices and assemblies on this device with the backup, and sends them to your account. A copy of what is on this device now is saved first, so you can go back.</p>'}
 return h+'</div>'}
function redraw(){const d=document.getElementById('acctDlg');if(!d||!d.open)return;const o=document.getElementById('bkBox');if(o)o.outerHTML=html()}
document.addEventListener('click',async ev=>{const t=ev.target;
 if(t.closest('#bkNow')){if(B.busy)return;B.busy=1;B.err='';redraw();try{await backup();if(B.items)B.items=await list()}catch(e){B.err=e.message}B.busy=0;redraw()}
 else if(t.closest('#bkList')){B.pick=null;try{B.items=await list();B.err=''}catch(e){B.err=e.message}redraw()}
 else{const r=t.closest('[data-bkr]');if(r&&!B.busy){const i=+r.dataset.bkr;if(B.pick===i)restore(B.items[i]);else{B.pick=i;redraw()}}}});
window.psBk={html,auto,backup,list,snap,B};
const done=sessionStorage.getItem('psbk:done');if(done){sessionStorage.removeItem('psbk:done');setTimeout(()=>msg('Restored the backup of '+done+'.'),600)}
addEventListener('load',()=>setTimeout(auto,8000));setInterval(auto,3600e3);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(auto,5000)});
})();
