// Phase 0: saved data moves from localStorage to IndexedDB, backup first, old records untouched, safe fallback
import {chromium} from 'playwright-core';
const F=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,500))}};
async function ctx(init){const c=await b.newContext({viewport:{width:1280,height:860}});await c.route(/^https?:\/\/(?!localhost:9912)/,r=>r.abort());await c.route('http://localhost:9912/**',r=>r.fulfill({path:F,contentType:'text/html'}));if(init)await c.addInitScript(init);return c}
const old={'pullsheet:tour':JSON.stringify({done:1,news:'2026-12-99zz'}),psmode:'office','takeoff:projects':JSON.stringify({list:[{id:'p1',name:'Old job'}],cur:'p1'}),'takeoff:old-drawing':JSON.stringify({items:[{id:'i1',name:'Duplex',type:'count'}],meas:[],scales:{1:18}})};
// 1) first run moves data
let c=await ctx();
let p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9912/i.html');await p.waitForFunction(()=>window.psStoreInfo&&psStoreInfo.ran,null,{timeout:20000});
// seed through the real store before the app loads: reload once so the seed is there at boot
await p.evaluate(o=>{const r=psStoreInfo.real();for(const [k,v] of Object.entries(o))r.setItem(k,v)},old);
// wipe IndexedDB so the next load is a true first run on this device
await p.evaluate(()=>new Promise(r=>{const q=indexedDB.deleteDatabase('pullsheet-data');q.onsuccess=q.onerror=q.onblocked=()=>r()}));
await p.close();p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:9912/i.html');await p.waitForFunction(()=>window.psStoreInfo&&psStoreInfo.ran&&typeof S!=='undefined',null,{timeout:20000});await p.waitForTimeout(800);
let r=await p.evaluate(()=>({mode:psStoreInfo.mode,mig:psStoreInfo.migrated,bk:psStoreInfo.backups,err:psStoreInfo.err,proj:localStorage.getItem('takeoff:projects'),swapped:localStorage!==psStoreInfo.real(),app:typeof PM==='object'&&!!document.getElementById('cadB')}));
ok('data now kept in IndexedDB',r.mode==='indexeddb'&&r.swapped,r);ok('first run copied old records',/Old job/.test(r.proj||''),r.proj);ok('one backup made before the move',r.bk===1&&r.mig>0,r);ok('app started normally',r.app,r);
r=await p.evaluate(async()=>{const B=await psStoreBackup();return{n:B.length,has:!!B[0].data['takeoff:old-drawing'],cnt:B[0].n}});ok('backup holds every old record',r.n===1&&r.has&&r.cnt>=4,r);
// 2) bigger than localStorage allows, survives reload, old record untouched
r=await p.evaluate(async()=>{const big='x'.repeat(7*1024*1024);const ok1=store.set('takeoff:big',big);localStorage.setItem('takeoff:old-drawing',JSON.stringify({items:[],meas:[],scales:{}}));await new Promise(r=>setTimeout(r,1500));return{ok1,fails:psStoreInfo.fails,real:psStoreInfo.real().getItem('takeoff:old-drawing'),realBig:psStoreInfo.real().getItem('takeoff:big')}});
ok('7 MB record saves (over the localStorage limit)',r.ok1&&!r.fails,r);ok('old localStorage record left untouched',/Duplex/.test(r.real||'')&&r.realBig===null,{real:(r.real||'').slice(0,80),realBig:r.realBig});
await p.reload();await p.waitForFunction(()=>window.psStoreInfo&&psStoreInfo.ran&&typeof S!=='undefined',null,{timeout:20000});await p.waitForTimeout(500);
r=await p.evaluate(()=>({len:(localStorage.getItem('takeoff:big')||'').length,od:localStorage.getItem('takeoff:old-drawing'),bk:psStoreInfo.backups,mode:psStoreInfo.mode,keys:localStorage.length>3&&!!localStorage.key(0)}));
ok('saved data comes back after reload',r.len===7*1024*1024&&!/Duplex/.test(r.od),{len:r.len});ok('no second migration or backup',r.bk===1&&r.mode==='indexeddb',r);ok('key() and length work for backups',r.keys,r);
r=await p.evaluate(()=>{localStorage.removeItem('takeoff:big');return localStorage.getItem('takeoff:big')});await p.waitForTimeout(400);await p.reload();await p.waitForFunction(()=>window.psStoreInfo&&psStoreInfo.ran,null,{timeout:20000});
ok('delete sticks after reload',await p.evaluate(()=>localStorage.getItem('takeoff:big'))===null);
// the app's own save path writes to IndexedDB: drawing takeoff + project data
r=await p.evaluate(async()=>{PM.proj.name='IDB job';pmSave();await new Promise(r=>setTimeout(r,500));return{pm:Object.keys(localStorage).length,inReal:(psStoreInfo.real().getItem(pmKey())||'').includes('IDB job')}});
await p.reload();await p.waitForFunction(()=>window.psStoreInfo&&psStoreInfo.ran&&typeof PM!=='undefined',null,{timeout:20000});await p.waitForTimeout(500);
r=await p.evaluate(()=>({name:PM.proj&&PM.proj.name,ran:psStoreInfo.ran,re:psStoreInfo.reload}));ok('project data saved by the app survives reload',r.name==='IDB job',r);
ok('no page errors',!errs.length,errs);await c.close();
// 3) IndexedDB broken -> runs on localStorage like before
c=await ctx(()=>{try{indexedDB.open=function(){throw new Error('blocked for test')}}catch(e){}localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
p=await c.newPage();const e2=[];p.on('pageerror',e=>e2.push(e.message));await p.goto('http://localhost:9912/i.html');await p.waitForFunction(()=>window.psStoreInfo&&psStoreInfo.ran&&typeof S!=='undefined',null,{timeout:20000});
r=await p.evaluate(()=>{store.set('takeoff:t','1');return{mode:psStoreInfo.mode,err:psStoreInfo.err,same:localStorage===psStoreInfo.real(),v:psStoreInfo.real().getItem('takeoff:t'),app:!!document.getElementById('cadB')}});
ok('fallback: IndexedDB blocked -> localStorage as before',r.mode==='local'&&r.same&&r.v==='1'&&r.app,r);ok('fallback: no page errors',!e2.length,e2);await c.close();
console.log('pass',pass,'fail',fail);await b.close();
