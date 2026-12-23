// 22q: iPad starts in the full version (Office); an iPad left in Field is moved once; Field still one tap away
import {chromium} from 'playwright-core';
const F=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,JSON.stringify(x))}};
const run=async(init)=>{const c=await b.newContext({viewport:{width:1180,height:820},hasTouch:true,isMobile:true});
 await c.addInitScript(init);await c.route(/^https:\/\//,r=>r.abort());await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.psMode&&window.ps3D,null,{timeout:30000});return{p,c,errs}};
const pad=()=>{window.webkit={messageHandlers:{save:{postMessage(){}}}};localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}))};
let {p,c,errs}=await run(pad);
ok('new iPad starts in Office (full version)',await p.evaluate(()=>psMode.isPad()&&psMode.mode()==='office'&&!document.body.classList.contains('field')));
await p.evaluate(()=>psMode.set('field'));ok('Field mode still one tap away',await p.evaluate(()=>psMode.mode()==='field'));
await p.reload();await p.waitForFunction(()=>window.psMode);ok('a Field choice made after the update is kept',await p.evaluate(()=>psMode.mode()==='field'));
ok('no errors',!errs.length,errs);await c.close();
({p,c,errs}=await run(()=>{window.webkit={messageHandlers:{save:{postMessage(){}}}};if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.clear();localStorage.setItem('psmode','field');localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}))}}));
ok('an iPad that was in Field before the update opens in Office',await p.evaluate(()=>psMode.mode()==='office'));
ok('3D tools available on iPad',await p.evaluate(()=>!document.body.classList.contains('field')&&typeof ps3D.newRoom==='function'));
console.log('pass',pass,'fail',fail);await b.close();
