
/* ===== Pullsheet cloud sync (Supabase, plain REST) =====
   Saves the app's own data (projects, takeoffs, prices, assemblies, settings) to the signed-in user's account.
   Drawings (PDF files) stay on each device. Each saved item is one row; newest change wins per item. */
(function(){
const SB_URL='https://dnhnljtwvsjsmipkujxv.supabase.co', SB_KEY='sb_publishable__yFUfCOo9O8O4STx8ljYNQ__3Zu1mM8'; /* filled in once the Supabase project exists */
/* values that come from outside this device (other devices, backup files) are checked before use:
   colors must be colors, ids plain text, pictures real pictures. Normal data passes unchanged. */
function psClean(v){if(typeof v!=='string'||!/^\s*[\[{]/.test(v))return v;let o;try{o=JSON.parse(v)}catch(e){return v}return psCleanObj(o)?JSON.stringify(o):v}
function psCleanObj(o){let ch=0;const C=/^#[0-9a-fA-F]{3,8}$/,BAD=/[<>"'`&\\]/g,PIC=/^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+\/=]*$/;
 const w=(x,d)=>{if(d>40||!x||typeof x!=='object')return;for(const k of Object.keys(x)){const y=x[k];if(typeof y==='string'){let z=y;
  if(k==='color'||k==='col'||k==='bar'||k==='acc'){if(y&&!C.test(y))z='#888888'}
  else if(k==='src'){if(y&&y!=='page'&&y!=='file'&&!PIC.test(y))z=''}
  else if(k==='id'||k==='item'||k==='assemblyId'||k==='pid'||k==='ly')z=y.replace(BAD,'');
  if(z!==y){x[k]=z;ch=1}}else w(y,d+1)}};w(o,0);return ch}
window.psClean=psClean;window.psCleanObj=psCleanObj;
const LS=window.localStorage, SKIP=/^(takeoff:(log|rend|idb|noidb2)|pullsheet:sync)/, MINE=/^(takeoff:|pullsheet:)/;
const g=k=>{try{return Storage.prototype.getItem.call(LS,k)}catch(e){return null}}, s=(k,v)=>{try{Storage.prototype.setItem.call(LS,k,v)}catch(e){}};
/* company: company projects (ids cp_...) and, for members, the shared library go to the company's table, not the personal one.
   The server decides who may read or write each row (row-level security); prices travel in their own rows. */
const CPK=/takeoff:(?:pm:|@)(cp_[a-z0-9]+)/,LIBK=/^(takeoff:(assemblies2|myparts2?)|pullsheet:(company|hidden))$/,PRK=/^pullsheet:(prices|estset|suppliers)$/,PMK=/^takeoff:pm:(cp_[a-z0-9]+)$/,MONEY=['bid','coDraft','quotes'];
let CO=null;try{CO=JSON.parse(Storage.prototype.getItem.call(LS,'pullsheet:sync:co')||'null')}catch(e){}
function coOwns(k){if(!CO)return null;const m=CPK.exec(k);if(m)return{kind:'data',pid:m[1]};if(CO.lib!==false){if(LIBK.test(k))return{kind:'lib'};if(PRK.test(k))return{kind:'price'}}return null}
const notMine=k=>CPK.test(k)||!!coOwns(k);
const coBoss=()=>!!CO&&(CO.role==='owner'||CO.role==='pm'),coPrice=()=>!!CO&&(coBoss()||!!(CO.perms&&CO.perms.prices));
const J=(k,d)=>{try{return JSON.parse(g(k))||d}catch(e){return d}};
const SY={on:!!(SB_URL&&SB_KEY),ses:J('pullsheet:sync:ses',null),meta:J('pullsheet:sync:meta',{}),last:g('pullsheet:sync:last')||'',busy:false,err:'',inbox:{},since:'',init:g('pullsheet:sync:init')==='1',n:null,at:+g('pullsheet:sync:at')||0,applying:false,pending:0};
let dev=g('pullsheet:sync:dev');if(!dev){dev=Math.random().toString(36).slice(2,10);s('pullsheet:sync:dev',dev)}
const saveMeta=()=>s('pullsheet:sync:meta',JSON.stringify(SY.meta));
/* last value both this device and the account agreed on, per item (kept in IndexedDB, not the small app storage).
   When this device and another device both changed the same item, the two are merged record by record using it. */
let BDB=null;function bdb(){if(BDB)return BDB;BDB=new Promise(res=>{try{const q=indexedDB.open('pullsheet-sync',1);q.onupgradeneeded=()=>q.result.createObjectStore('base');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}catch(e){res(null)}});return BDB}
async function bGet(k){const d=await bdb();if(!d)return undefined;return new Promise(res=>{try{const q=d.transaction('base').objectStore('base').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(undefined)}catch(e){res(undefined)}})}
async function bSet(k,v){const d=await bdb();if(!d)return;return new Promise(res=>{try{const t=d.transaction('base','readwrite');if(v==null)t.objectStore('base').delete(k);else t.objectStore('base').put(v,k);t.oncomplete=t.onerror=t.onabort=()=>res()}catch(e){res()}})}
const jeq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const idList=a=>Array.isArray(a)&&a.length>0&&a.every(x=>isObj(x)&&x.id!=null);
function m3(b,l,r,key){if(jeq(l,r))return l;if(b!==undefined&&jeq(b,l))return r;if(b!==undefined&&jeq(b,r))return l;
 if(l===undefined)return r;if(r===undefined)return l;
 if(Array.isArray(l)&&Array.isArray(r)&&(idList(l)||idList(r))&&l.concat(r).every(x=>isObj(x)&&x.id!=null)){
  const bm=new Map((Array.isArray(b)?b:[]).filter(x=>isObj(x)&&x.id!=null).map(x=>[String(x.id),x])),rm=new Map(r.map(x=>[String(x.id),x])),lm=new Set(l.map(x=>String(x.id))),out=[];
  l.forEach(x=>{const id=String(x.id);if(rm.has(id))out.push(m3(bm.get(id),x,rm.get(id)));else if(bm.has(id)&&jeq(bm.get(id),x))return;else out.push(x)});
  r.forEach(x=>{const id=String(x.id);if(lm.has(id))return;if(bm.has(id)&&jeq(bm.get(id),x))return;out.push(x)});return out}
 if(Array.isArray(l)&&Array.isArray(r)&&l.concat(r).every(x=>typeof x==='string')){const B=new Set(Array.isArray(b)?b:[]),L=new Set(l),R=new Set(r);return [...new Set(l.concat(r))].filter(x=>!(B.has(x)&&(!L.has(x)||!R.has(x))))}
 if(isObj(l)&&isObj(r)){const B=isObj(b)?b:{},o={};new Set(Object.keys(l).concat(Object.keys(r))).forEach(k=>{const inL=k in l,inR=k in r,inB=k in B;
   if(!inL&&inB&&inR&&jeq(B[k],r[k]))return;if(!inR&&inB&&inL&&jeq(B[k],l[k]))return;const v=m3(inB?B[k]:undefined,inL?l[k]:undefined,inR?r[k]:undefined,key==='seq'?'seq':k);if(v!==undefined)o[k]=v});return o}
 if(key==='seq'&&typeof l==='number'&&typeof r==='number')return Math.max(l,r);
 return l}
function merge3(b,l,r){try{const B=b==null?undefined:JSON.parse(b),L=JSON.parse(l),R=JSON.parse(r);if(typeof L!=='object'||typeof R!=='object'||!L||!R)return l;return JSON.stringify(m3(B,L,R))}catch(e){return l}}
window.psMerge3=merge3;
/* after a merge the app still holds its older copy in memory; its next saves are merged on top until the page reloads */
const STALE={};
/* note every change the app makes, so it can be sent up */
const oSet=Storage.prototype.setItem,oDel=Storage.prototype.removeItem;
Storage.prototype.setItem=function(k,v){if(this===LS&&STALE[k]!==undefined&&!SY.applying){const cur=g(k),mine=String(v);if(cur!=null&&cur!==STALE[k]){v=merge3(STALE[k],mine,cur)}STALE[k]=mine}const old=this===LS?g(k):null;oSet.call(this,k,v);if(this===LS&&SY.ses&&!SY.applying&&MINE.test(k)&&!SKIP.test(k)&&old!==String(v)){SY.meta[k]={t:Date.now(),d:1};saveMeta();soon()}};
Storage.prototype.removeItem=function(k){oDel.call(this,k);if(this===LS&&SY.ses&&!SY.applying&&MINE.test(k)&&!SKIP.test(k)){SY.meta[k]={t:Date.now(),d:1,x:1};saveMeta();soon()}};
let st=null;function soon(){clearTimeout(st);st=setTimeout(()=>sync(false),4000)}
async function api(path,o){o=o||{};const h=Object.assign({apikey:SB_KEY,'Content-Type':'application/json'},o.h||{});if(o.auth!==false&&SY.ses)h.Authorization='Bearer '+SY.ses.access_token;
 const r=await fetch(SB_URL+path,{method:o.m||'GET',headers:h,body:o.b?JSON.stringify(o.b):undefined});const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch(e){d=t}
 if(!r.ok){const e=new Error((d&&(d.msg||d.message||d.error_description||d.error))||('Server said '+r.status));e.status=r.status;throw e}return d}
function keep(d){SY.ses={access_token:d.access_token,refresh_token:d.refresh_token,exp:Date.now()+((d.expires_in||3600)-60)*1000,email:(d.user&&d.user.email)||(SY.ses&&SY.ses.email)||'',uid:(d.user&&d.user.id)||(SY.ses&&SY.ses.uid)};s('pullsheet:sync:ses',JSON.stringify(SY.ses))}
async function fresh(){if(!SY.ses)return false;if(Date.now()<SY.ses.exp)return true;
 try{keep(await api('/auth/v1/token?grant_type=refresh_token',{m:'POST',b:{refresh_token:SY.ses.refresh_token},auth:false}));return true}catch(e){if(e.status===400||e.status===401){out(true);SY.err='Please sign in again.'}else SY.err='Offline. Will try again.';return false}}
function changed(){SY.pending=1;window.dispatchEvent(new Event('pullsheet-sync'))}
async function sync(first){if(!SY.on||!SY.ses||SY.busy)return;first=!!first||!SY.init;if(!navigator.onLine){SY.err='Offline. Will sync when back online.';ui();return}
 SY.busy=true;SY.err='';ui();let got=0;
 try{if(!await fresh())return;
  /* 1. bring down what changed on other devices */
  let since=SY.last||'1970-01-01T00:00:00Z',more=true;
  while(more){const rows=await api('/rest/v1/pullsheet_kv?select=k,v,deleted,updated_at,cmod,device&updated_at=gt.'+encodeURIComponent(since)+'&order=updated_at.asc&limit=200');
   rows.forEach(r=>{since=r.updated_at;if(notMine(r.k))return;if(r.device===dev&&!first){delete SY.inbox[r.k];return}
    if(first){const cur=g(r.k);let v=r.deleted?null:psClean(r.v);if(cur!==null&&v!==null&&cur!==v){v=mergeV(cur,v);if(v!==r.v)SY.meta[r.k]={t:Date.now(),d:1}}
     SY.applying=true;try{if(v===null){if(cur!==null){oDel.call(LS,r.k);got++}}else if(cur!==v){oSet.call(LS,r.k,v);got++}}finally{SY.applying=false}if(!r.deleted&&v===r.v)bSet(r.k,r.v)}
    else{const cur=g(r.k);if((r.deleted?null:r.v)!==cur)SY.inbox[r.k]=r;else{delete SY.inbox[r.k];if(!r.deleted)bSet(r.k,r.v)}}});
   more=rows.length===200}
  if(first||!Object.keys(SY.inbox).length){SY.last=since;s('pullsheet:sync:last',since)}else SY.since=since;saveMeta();
  if(!first&&Object.keys(SY.inbox).length)got=Object.keys(SY.inbox).length;
  /* 2. first time on this device: send up anything the account does not have yet */
  if(first){const have=new Set((await api('/rest/v1/pullsheet_kv?select=k')).map(r=>r.k));for(let i=0;i<LS.length;i++){const k=LS.key(i);if(MINE.test(k)&&!SKIP.test(k)&&!notMine(k)&&!have.has(k)&&!SY.meta[k])SY.meta[k]={t:Date.now(),d:1}}saveMeta()}
  /* 3. send our changes up. If another device changed the same item since we last agreed, merge record by record first */
  const ks=Object.keys(SY.meta).filter(k=>SY.meta[k].d&&!notMine(k));const merged=[];
  for(const k of ks){const r=SY.inbox[k];if(!r||r.device===dev||r.deleted||SY.meta[k].x)continue;const cur=g(k);if(cur==null||typeof r.v!=='string')continue;
   const base=await bGet(k),mv=merge3(base,cur,psClean(r.v));if(mv!==cur){if(STALE[k]===undefined)STALE[k]=cur;SY.applying=true;try{oSet.call(LS,k,mv)}finally{SY.applying=false}merged.push(k)}delete SY.inbox[k]}
  if(merged.length&&window.dbg)dbg('sync merged',merged.join(', '));
  for(let i=0;i<ks.length;i+=25){const part=ks.slice(i,i+25).map(k=>{const m=SY.meta[k],v=g(k);return{user_id:SY.ses.uid,k,v:m.x||v===null?null:v,deleted:!!(m.x||v===null),cmod:m.t,device:dev}});
   await api('/rest/v1/pullsheet_kv?on_conflict=user_id,k',{m:'POST',b:part,h:{Prefer:'resolution=merge-duplicates,return=minimal'}});
   for(const p of part){delete SY.inbox[p.k];if(SY.meta[p.k]&&SY.meta[p.k].t===p.cmod)delete SY.meta[p.k];await bSet(p.k,p.deleted?null:p.v)}saveMeta()}
  if(merged.length){got=got||merged.length;SY.merged=(SY.merged||0)+merged.length}
  if(CO){const cg=await coSync();if(cg)got=got||cg}
  SY.at=Date.now();s('pullsheet:sync:at',String(SY.at));if(first){SY.init=true;s('pullsheet:sync:init','1')}
  try{const r=await api('/rest/v1/pullsheet_kv?select=k&deleted=eq.false');SY.n=r.filter(x=>!notMine(x.k)).length}catch(e){}
 }catch(e){SY.err=/fetch|network|load/i.test(e.message)?'Could not reach the server. Will try again.':e.message}
 finally{SY.busy=false;ui();if(got){if(first&&!SY.signing&&!SY.err){sessionStorage.setItem('pullsheet:reloaded',String(Date.now()));location.reload()}else changed()}}}
/* ---- company channel ---- */
function pxKey(k){return 'pullsheet:sync:px:'+k}
function compose(dv,px){if(dv==null)return dv;try{const o=JSON.parse(dv),m=px?JSON.parse(px):{};if(!o||typeof o!=='object')return dv;MONEY.forEach(f=>{delete o[f];if(m&&m[f]!==undefined)o[f]=m[f]});return JSON.stringify(o)}catch(e){return dv}}
function splitPM(v){try{const o=JSON.parse(v),m={};MONEY.forEach(f=>{if(o[f]!==undefined){m[f]=o[f];delete o[f]}});return[JSON.stringify(o),JSON.stringify(m)]}catch(e){return[v,'{}']}}
function fromRow(r){if(r.k.endsWith('#$')){const k=r.k.slice(0,-2);s(pxKey(k),r.deleted?'{}':String(r.v||'{}'));const cur=g(k);return{k,v:cur==null?null:compose(cur,g(pxKey(k))),deleted:cur==null,cmod:r.cmod,device:r.device,updated_at:r.updated_at,px:1}}
 if(PMK.test(r.k)&&!r.deleted)return{k:r.k,v:compose(psClean(r.v),g(pxKey(r.k))),deleted:false,cmod:r.cmod,device:r.device,updated_at:r.updated_at};
 return{k:r.k,v:r.deleted?null:psClean(r.v),deleted:!!r.deleted,cmod:r.cmod,device:r.device,updated_at:r.updated_at}}
function toRows(k,m){const o=coOwns(k);if(!o)return[];const v=g(k),del=!!(m.x||v===null),base={company_id:CO.cid,device:dev,cmod:m.t,updated_by:SY.ses.uid};
 if(o.kind==='lib')return coBoss()?[Object.assign({k,kind:'lib',project_id:null,v:del?null:v,deleted:del},base)]:[];
 if(o.kind==='price')return coPrice()?[Object.assign({k,kind:'price',project_id:null,v:del?null:v,deleted:del},base)]:[];
 if(PMK.test(k)){const [d,p]=del?[null,null]:splitPM(v),out=[Object.assign({k,kind:'data',project_id:o.pid,v:d,deleted:del},base)];if(coPrice())out.push(Object.assign({k:k+'#$',kind:'price',project_id:o.pid,v:p,deleted:del},base));return out}
 return[Object.assign({k,kind:'data',project_id:o.pid,v:del?null:v,deleted:del},base)]}
async function coSync(){if(!CO||!SY.ses)return 0;const first=g('pullsheet:sync:coinit')!==CO.cid;let got=0;
 try{
 let since=first?'1970-01-01T00:00:00Z':(g('pullsheet:sync:colast')||'1970-01-01T00:00:00Z'),more=true;
 while(more){const rows=await api('/rest/v1/ps_co_kv?select=k,v,kind,deleted,updated_at,cmod,device&company_id=eq.'+CO.cid+'&updated_at=gt.'+encodeURIComponent(since)+'&order=updated_at.asc&limit=200');
  rows.forEach(r0=>{since=r0.updated_at;const r=fromRow(r0);if(r0.device===dev&&!first){delete SY.inbox[r.k];return}
   const cur=g(r.k);
   if(first){/* joining: the company's copy wins over what this device had */SY.applying=true;try{if(r.deleted||r.v==null){if(cur!==null&&!r.px){oDel.call(LS,r.k);got++}}else if(cur!==r.v){oSet.call(LS,r.k,r.v);got++}}finally{SY.applying=false}if(r.v!=null)bSet(r.k,r.v);delete SY.meta[r.k]}
   else if(cur===null&&!r.deleted&&r.v!=null&&!(window.pmKey&&r.k===pmKey())&&!SY.meta[r.k]){/* new to this device (a project just shared with me): nothing open can overwrite it, so take it now */SY.applying=true;try{oSet.call(LS,r.k,psClean(r.v))}finally{SY.applying=false}bSet(r.k,r.v);delete SY.inbox[r.k];got++}
   else{if((r.deleted?null:r.v)!==cur)SY.inbox[r.k]=r;else{delete SY.inbox[r.k];if(r.v!=null)bSet(r.k,r.v)}}});
  more=rows.length===200}
 const pend=Object.keys(SY.inbox).some(k=>coOwns(k));if(first||!pend)s('pullsheet:sync:colast',since);else SY.cosince=since;
 if(!first&&pend)got=Object.keys(SY.inbox).filter(k=>coOwns(k)).length;
 if(first&&coBoss()&&CO.seed){/* a new company: its owner's library goes up as the company library */for(let i=0;i<LS.length;i++){const k=LS.key(i);if(coOwns(k)&&!SY.meta[k])SY.meta[k]={t:Date.now(),d:1}}CO.seed=0;s('pullsheet:sync:co',JSON.stringify(CO))}
 const ks=Object.keys(SY.meta).filter(k=>SY.meta[k].d&&coOwns(k));
 for(const k of ks){const r=SY.inbox[k];if(!r||r.device===dev||r.deleted||SY.meta[k].x)continue;const cur=g(k);if(cur==null||typeof r.v!=='string')continue;
  const base=await bGet(k),mv=merge3(base,cur,r.v);if(mv!==cur){if(STALE[k]===undefined)STALE[k]=cur;SY.applying=true;try{oSet.call(LS,k,mv)}finally{SY.applying=false}got=got||1}delete SY.inbox[k]}
 for(let i=0;i<ks.length;i+=20){const part=ks.slice(i,i+20),rows=[],T={};part.forEach(k=>{T[k]=SY.meta[k].t;rows.push(...toRows(k,SY.meta[k]))});
  if(rows.length)await api('/rest/v1/ps_co_kv?on_conflict=company_id,k',{m:'POST',b:rows,h:{Prefer:'resolution=merge-duplicates,return=minimal'}});
  for(const k of part){const m=SY.meta[k];delete SY.inbox[k];const v=g(k);if(m&&m.t===T[k])delete SY.meta[k];await bSet(k,m&&m.x?null:v);if(PMK.test(k)&&v!=null)s(pxKey(k),splitPM(v)[1])}saveMeta()}
 if(first)s('pullsheet:sync:coinit',CO.cid);
 }catch(e){SY.coerr=e.message;throw e}
 SY.coerr='';return got}
/* first sign-in on a device: keep both sides' entries in lists and price books */
function mergeV(a,b){try{const A=JSON.parse(a),B=JSON.parse(b);
 if(A&&B&&typeof A==='object'&&typeof B==='object'&&!Array.isArray(A)&&!Array.isArray(B))return JSON.stringify(Object.assign({},A,B));
 if(Array.isArray(A)&&Array.isArray(B)){if(A.every(x=>x&&x.id!=null)&&B.every(x=>x&&x.id!=null)){const ids=new Set(B.map(x=>x.id));return JSON.stringify(B.concat(A.filter(x=>!ids.has(x.id))))}
  if(A.every(x=>typeof x==='string')&&B.every(x=>typeof x==='string'))return JSON.stringify([...new Set(B.concat(A))])}}catch(e){}return b}
/* changes from other devices wait here until the page reloads, so nothing the app holds in memory is overwritten */
function applyInbox(){const P=[];SY.applying=true;try{Object.values(SY.inbox).forEach(r=>{const m=SY.meta[r.k];if(m&&m.d&&m.t>(+r.cmod||0))return;if(r.deleted){oDel.call(LS,r.k);P.push(bSet(r.k,null))}else{const v=psClean(r.v);oSet.call(LS,r.k,v);P.push(bSet(r.k,v))}delete SY.meta[r.k]})}finally{SY.applying=false}
 SY.inbox={};if(SY.since){SY.last=SY.since;s('pullsheet:sync:last',SY.since)}if(SY.cosince){s('pullsheet:sync:colast',SY.cosince);SY.cosince=''}saveMeta();return Promise.all(P).catch(()=>{})}
function out(keepData){SY.ses=null;CO=null;try{['ses','last','meta','init','co','coinit','colast'].forEach(x=>oDel.call(LS,'pullsheet:sync:'+x))}catch(e){}SY.meta={};SY.last='';SY.init=false;SY.n=null;if(window.psCo)psCo.apply();ui()}
async function signIn(email,pw,create){if(!SY.on)throw new Error('Sign-in is not set up yet.');
 if(create){const d=await api('/auth/v1/signup',{m:'POST',b:{email,password:pw},auth:false});if(!d.access_token)return'Check your email and tap the link to confirm, then sign in here.';keep(d)}
 else keep(await api('/auth/v1/token?grant_type=password',{m:'POST',b:{email,password:pw},auth:false}));
 SY.meta={};SY.last='';SY.init=false;saveMeta();SY.signing=1;try{if(window.psCo)try{await psCo.load()}catch(e){}await sync(true)}finally{SY.signing=0}if(SY.err)return'Signed in, but the first sync failed: '+SY.err;sessionStorage.setItem('pullsheet:reloaded',String(Date.now()));location.reload();return''}
/* ---- sign out and remove this person's work from a shared device. Only after everything is safely in the account. ---- */
async function wipe(b){const say=x=>{const m=document.getElementById('acWM')||(()=>{const d=document.createElement('p');d.id='acWM';d.className='sub';b.closest('.bar').after(d);return d})();m.textContent=x;m.style.color='var(--warn)'};
 if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again to clear';say('This saves everything to your account, makes a backup there, then removes your projects, plans, photos, prices and settings from this device. You get them back by signing in again.');return}
 if(!navigator.onLine){say('You are offline. Connect first so nothing is lost.');return}
 b.disabled=true;b.textContent='Saving to your account…';
 try{if(window.psPhotos&&psPhotos.phUpAll)try{await psPhotos.phUpAll()}catch(e){}
  for(let i=0;i<3;i++){while(SY.busy)await new Promise(r=>setTimeout(r,100));await sync(false);while(SY.busy)await new Promise(r=>setTimeout(r,100));if(!Object.keys(SY.meta).some(k=>SY.meta[k]&&SY.meta[k].d))break}
  if(SY.err||Object.keys(SY.meta).some(k=>SY.meta[k]&&SY.meta[k].d)){b.disabled=false;b.textContent='Sign out and clear this device';delete b.dataset.s;say('Some changes did not reach your account ('+(SY.err||'still sending')+'). Nothing was removed. Try again in a minute.');return}
  b.textContent='Making a backup…';if(window.psBk&&psBk.backup){const ok=await psBk.backup().catch(()=>false);if(ok===false){b.disabled=false;b.textContent='Sign out and clear this device';delete b.dataset.s;say('The backup could not be saved. Nothing was removed.');return}}
  b.textContent='Clearing…';out(true);const keep=/^(psmode|pslay:|psbk:dev)/,kill=[];for(let i=0;i<LS.length;i++){const k=LS.key(i);if(!keep.test(k)&&/^(takeoff:|pullsheet:|psai:|psbk:|psdrive:|pscrash|psrun|psfix)/.test(k))kill.push(k)}kill.forEach(k=>oDel.call(LS,k));
  await Promise.all(['takeoff-files','pullsheet-photos','pullsheet-history','pullsheet-sync'].map(n=>new Promise(r=>{try{const q=indexedDB.deleteDatabase(n);q.onsuccess=q.onerror=q.onblocked=()=>r()}catch(e){r()}})));
  try{sessionStorage.clear()}catch(e){}location.reload()}
 catch(e){b.disabled=false;b.textContent='Sign out and clear this device';delete b.dataset.s;say('Stopped: '+e.message+'. Nothing was removed.')}}
/* ---- screen ---- */
function ago(t){if(!t)return'not yet';const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':Math.round(m/60)+' hr ago'}
function ui(){const b=document.getElementById('acctB');if(b){b.classList.toggle('on',!!SY.ses);b.title=SY.ses?'Signed in: '+SY.ses.email:'Sign in to save across devices';const d=b.querySelector('i');if(d)d.style.background=!SY.ses?'#8a949d':SY.err?'#e0393e':SY.busy?'#f2b705':'#2f9e5b'}
 const d=document.getElementById('acctDlg');if(!d||!d.open)return;draw()}
function draw(){const d=document.getElementById('acctDlg'),e=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));let h='<h2 style="margin:0 0 6px">Account and sync</h2>';
 if(!SY.on)h+='<p class="sub">Sign-in is not set up yet. Your work is saved on this device.</p>';
 else if(!SY.ses)h+='<p class="sub" style="margin:0 0 10px">Sign in to keep your projects, prices and assemblies the same on every device. Drawings you open are saved to your account too (up to 50 MB each), under Project, Plan sets.</p>'+
  '<label class="sub" style="display:block;font-weight:700">Email<input id="acE" type="email" autocomplete="username" style="width:100%;font-size:17px;min-height:46px;margin-top:4px"></label>'+
  '<label class="sub" style="display:block;font-weight:700;margin-top:8px">Password<input id="acP" type="password" autocomplete="current-password" style="width:100%;font-size:17px;min-height:46px;margin-top:4px"></label>'+
  '<div id="acM" class="sub" style="margin-top:8px;color:var(--warn)"></div><div class="bar" style="padding:10px 0 0;border:0;background:none"><button id="acNew">Create account</button><span class="sp"></span><button id="acIn" class="on">Sign in</button></div>';
 else h+='<p style="margin:0 0 6px">Signed in as <b>'+e(SY.ses.email)+'</b></p><p class="sub" style="margin:0 0 6px">Last synced: '+ago(SY.at)+(SY.busy?' (syncing…)':'')+'</p>'+(SY.err?'<p class="sub" style="color:var(--warn)">'+e(SY.err)+'</p>':'')+
  (SY.n!=null?'<p class="sub" style="margin:0 0 6px">Saved in your account: '+SY.n+' items (projects, takeoffs, prices, assemblies, settings).</p>':'')+'<p class="sub">Changes save to your account by themselves a few seconds after you make them. Drawings you open are saved to your account too. Find them on any device under Project, Plan sets.</p><div class="bar" style="padding:10px 0 0;border:0;background:none"><button id="acOut">Sign out</button><button id="acWipe" title="For a shared iPad or PC">Sign out and clear this device</button><span class="sp"></span><button id="acNow" class="on">Sync now</button></div><div class="bar" style="padding:8px 0 0;border:0;background:none"><button id="acAll">Send everything from this device</button></div><p class="sub" style="margin:4px 0 0">Use Send everything on the device with your best data. It copies all of its projects, prices and assemblies to your account, replacing what is there.</p>';
 if(window.psCo)h+=psCo.html();if(window.psBk)h+=psBk.html();h+='<div class="bar" style="padding:8px 0 0;border:0;background:none"><span class="sp"></span><button id="acX">Close</button></div>';d.innerHTML=h}
document.addEventListener('click',async ev=>{const t=ev.target;
 if(t.closest('#acctB,[data-acct]')){const d=document.getElementById('acctDlg');draw();d.showModal();return}
 if(t.closest('#acX'))document.getElementById('acctDlg').close();
 if(t.closest('#acNow'))sync(false);
 if(t.closest('#acAll')){const b=t.closest('#acAll');if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again to send everything';return}const now=Date.now();for(let i=0;i<LS.length;i++){const k=LS.key(i);if(MINE.test(k)&&!SKIP.test(k))SY.meta[k]={t:now,d:1}}saveMeta();SY.inbox={};await sync(false);draw()}
 if(t.closest('#acOut')){out(true);ui();draw()}
 if(t.closest('#acWipe')){wipe(t.closest('#acWipe'));return}
 const inB=t.closest('#acIn'),nwB=t.closest('#acNew');if(inB||nwB){const em=document.getElementById('acE').value.trim(),pw=document.getElementById('acP').value,m=document.getElementById('acM');
  if(!em||pw.length<6){m.textContent='Type your email and a password of at least 6 characters.';return}m.style.color='var(--mute)';m.textContent=nwB?'Creating your account…':'Signing in…';
  try{const note=await signIn(em,pw,!!nwB);if(note){m.style.color='var(--mute)';m.textContent=note}else draw()}catch(e){m.style.color='var(--warn)';m.textContent=/invalid/i.test(e.message)?'That email and password do not match.':e.message}}});
window.addEventListener('pullsheet-sync',()=>{const n=document.getElementById('syncNote');if(n)n.classList.remove('hide')});
document.addEventListener('click',e=>{if(e.target.closest('#syncNote')){applyInbox().then(()=>location.reload())}});
addEventListener('online',()=>sync(false));document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync(false)});setInterval(()=>sync(false),60000);
/* on open: pull first; if something new arrived before the person started working, load it */
let touched=false;['pointerdown','keydown'].forEach(n=>addEventListener(n,()=>{touched=true},{once:true,capture:true}));
/* ---- drawings (PDF / image files) in the account's private file storage ---- */
const FB='pullsheet';
const fname=n=>String(n||'file').replace(/[^\w.\- ()]+/g,'_').replace(/\s+/g,' ').trim().slice(0,150);
async function hdr(){if(!SY.on||!SY.ses||!await fresh())throw new Error('Sign in first (cloud button at the top).');return{apikey:SB_KEY,Authorization:'Bearer '+SY.ses.access_token}}
function enc(p){return p.split('/').map(encodeURIComponent).join('/')}
function fBase(pid){if(pid==='@forms')return CO?'co/'+CO.cid+'/forms':SY.ses.uid+'/forms';return CO&&/^cp_[a-z0-9]+/.test(pid)?'co/'+CO.cid+'/'+pid:SY.ses.uid+'/'+pid}
async function fList(pid){const h=await hdr();const pre=fBase(pid)+'/';const r=await fetch(SB_URL+'/storage/v1/object/list/'+FB,{method:'POST',headers:Object.assign({'Content-Type':'application/json'},h),body:JSON.stringify({prefix:pre,limit:1000,sortBy:{column:'created_at',order:'desc'}})});
 if(!r.ok)throw new Error('Could not list drawings ('+r.status+')');return(await r.json()).filter(x=>x.id).map(x=>({path:pre+x.name,name:x.name.replace(/^\d+__/,''),size:+(x.metadata&&x.metadata.size)||0,at:x.created_at}))}
async function fUp(pid,file){const h=await hdr();if(file.size>50*1024*1024)throw new Error(file.name+' is over 50 MB, the free account limit.');
 const path=fBase(pid)+'/'+file.size+'__'+fname(file.name);
 const r=await fetch(SB_URL+'/storage/v1/object/'+FB+'/'+enc(path),{method:'POST',headers:Object.assign({'Content-Type':file.type||'application/octet-stream','x-upsert':'true','cache-control':'3600'},h),body:file});
 if(!r.ok){let m='';try{m=(await r.json()).message}catch(e){}throw new Error('Upload failed'+(m?': '+m:' ('+r.status+')'))}return path}
async function fDown(path){const h=await hdr();const r=await fetch(SB_URL+'/storage/v1/object/authenticated/'+FB+'/'+enc(path),{headers:h});if(!r.ok)throw new Error('Download failed ('+r.status+')');return r.blob()}
async function fCopy(from,to){const h=await hdr();const r=await fetch(SB_URL+'/storage/v1/object/copy',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},h),body:JSON.stringify({bucketId:FB,sourceKey:from,destinationKey:to})});if(!r.ok&&r.status!==409)throw new Error('Could not copy ('+r.status+')');return to}
async function fDel(path){const h=await hdr();const r=await fetch(SB_URL+'/storage/v1/object/'+FB,{method:'DELETE',headers:Object.assign({'Content-Type':'application/json'},h),body:JSON.stringify({prefixes:[path]})});if(!r.ok)throw new Error('Could not remove ('+r.status+')')}
window.PSYNC={SY,sync,signIn,out,ui,fList,fUp,fDown,fDel,fCopy,fBase,signedIn:()=>!!(SY.on&&SY.ses),fname,api,fresh,dev:()=>dev,
 co:{get:()=>CO,set(c){CO=c||null;if(CO)s('pullsheet:sync:co',JSON.stringify(CO));else{try{oDel.call(LS,'pullsheet:sync:co');oDel.call(LS,'pullsheet:sync:coinit');oDel.call(LS,'pullsheet:sync:colast')}catch(e){}}},rescan(){try{oDel.call(LS,'pullsheet:sync:colast')}catch(e){}},owns:coOwns,boss:coBoss,price:coPrice,sync:coSync,mark(k){SY.meta[k]={t:Date.now(),d:1};saveMeta()}}};
addEventListener('load',()=>{ui();if(SY.ses)sync(false)});
window.addEventListener('pullsheet-sync',()=>{const r0=+sessionStorage.getItem('pullsheet:reloaded')||0;if(!touched&&Date.now()-r0>30000){sessionStorage.setItem('pullsheet:reloaded',String(Date.now()));applyInbox().then(()=>location.reload())}});
})();
