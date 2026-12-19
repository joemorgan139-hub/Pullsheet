/* ===== Saved data in IndexedDB (test copy, Phase 0) =====
   Before the app starts, every saved record is read from IndexedDB into memory, and the page's
   localStorage is replaced by a same-shape store that writes to IndexedDB. Browser storage limits for
   localStorage (about 5 MB) no longer cap projects.
   First run on a device: a full backup copy of every old localStorage record is written to IndexedDB
   ("backup" store) before anything else, then the records are copied. Old localStorage records are
   never changed or deleted, so going back to an older build still finds them.
   If IndexedDB cannot open, or the store cannot be put in place, nothing moves and the app runs on
   localStorage exactly as before. */
(function(){
const DB='pullsheet-data',VER=1,real=(()=>{try{return window.localStorage}catch(e){return null}})();
const S0={real:()=>real,mode:'local',migrated:0,backups:0,err:'',writes:0,fails:0};window.psStoreInfo=S0;
function run(){if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',run,{once:true});return}S0.ran=document.readyState;const L=[...document.querySelectorAll('script[type="text/x-ps-defer"]')];
 L.forEach(s=>{const n=document.createElement('script');n.textContent=s.textContent;s.replaceWith(n)});
 if(document.readyState==='complete'){S0.reload=1;setTimeout(()=>{try{window.dispatchEvent(new Event('load'))}catch(e){}},0)}}
function open(){return new Promise((res,rej)=>{let done=false;const t=setTimeout(()=>{if(!done){done=true;rej(new Error('IndexedDB did not answer'))}},2500);
 try{const r=indexedDB.open(DB,VER);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('backup'))d.createObjectStore('backup',{keyPath:'t'});if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta')};
  r.onsuccess=()=>{if(done){try{r.result.close()}catch(e){}return}done=true;clearTimeout(t);res(r.result)};r.onerror=()=>{if(!done){done=true;clearTimeout(t);rej(r.error||new Error('open failed'))}};r.onblocked=()=>{}}catch(e){done=true;clearTimeout(t);rej(e)}})}
const tx=(db,st,mode,f)=>new Promise((res,rej)=>{const t=db.transaction(st,mode);let out;t.oncomplete=()=>res(out);t.onerror=t.onabort=()=>rej(t.error||new Error('transaction failed'));out=f(t)});
function getAll(db){return new Promise((res,rej)=>{const m=new Map(),t=db.transaction('kv','readonly'),c=t.objectStore('kv').openCursor();c.onsuccess=()=>{const k=c.result;if(k){m.set(String(k.key),String(k.value));k.continue()}};t.oncomplete=()=>res(m);t.onerror=()=>rej(t.error)})}
function shim(db,cache){const q=new Map();let flushing=false;
 function flush(){if(flushing||!q.size)return;flushing=true;const B=[...q.entries()];q.clear();
  tx(db,'kv','readwrite',t=>{const s=t.objectStore('kv');B.forEach(([k,v])=>v===null?s.delete(k):s.put(v,k))}).then(()=>{S0.writes+=B.length}).catch(e=>{S0.fails++;S0.err=String(e&&e.message||e);B.forEach(([k,v])=>{if(!q.has(k))q.set(k,v)});try{window.dbg&&dbg('IndexedDB write failed',e)}catch(x){}setTimeout(flush,2000)}).finally(()=>{flushing=false;if(q.size)Promise.resolve().then(flush)})}
 const put=(k,v)=>{q.set(k,v);Promise.resolve().then(flush)};
 const st={getItem(k){k=String(k);return cache.has(k)?cache.get(k):null},setItem(k,v){k=String(k);v=String(v);cache.set(k,v);put(k,v)},removeItem(k){k=String(k);if(cache.delete(k))put(k,null)},
  clear(){[...cache.keys()].forEach(k=>put(k,null));cache.clear()},key(i){return[...cache.keys()][i]??null},get length(){return cache.size},flush};
 addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});return st}
async function boot(){if(!real||typeof indexedDB==='undefined'||!window.Map)return;let db;try{db=await open()}catch(e){S0.err=String(e.message||e);return}
 let st,cache;try{cache=await getAll(db);st=shim(db,cache);Object.defineProperty(window,'localStorage',{configurable:true,get(){return st}});if(window.localStorage!==st)throw new Error('could not swap the store')}
 catch(e){S0.err=String(e.message||e);try{Object.defineProperty(window,'localStorage',{configurable:true,get(){return real}})}catch(x){}return}
 const done=await tx(db,'meta','readonly',t=>{const r=t.objectStore('meta').get('migrated');return r}).then(r=>r.result).catch(()=>null);
 if(!done){const all={};for(let i=0;i<real.length;i++){const k=real.key(i);if(k!=null)all[k]=real.getItem(k)}const t0=Date.now();
  try{await tx(db,['backup','kv','meta'],'readwrite',t=>{t.objectStore('backup').put({t:t0,from:'localStorage',n:Object.keys(all).length,data:all});const s=t.objectStore('kv');Object.entries(all).forEach(([k,v])=>{if(!cache.has(k)){s.put(v,k)}});t.objectStore('meta').put(t0,'migrated')});
   Object.entries(all).forEach(([k,v])=>{if(!cache.has(k))cache.set(k,v)});S0.migrated=t0}
  catch(e){S0.err='Could not copy to IndexedDB: '+(e.message||e);Object.defineProperty(window,'localStorage',{configurable:true,get(){return real}});return}}
 else S0.migrated=done;
 S0.backups=await tx(db,'backup','readonly',t=>t.objectStore('backup').count()).then(r=>r.result).catch(()=>0);S0.mode='indexeddb';S0.db=db}
window.psStoreBackup=async function(){const db=S0.db;if(!db)return null;return tx(db,'backup','readonly',t=>t.objectStore('backup').getAll()).then(r=>r.result)};
boot().catch(e=>{S0.err=String(e&&e.message||e)}).finally(run);
})();
