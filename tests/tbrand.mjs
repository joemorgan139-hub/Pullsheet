// rebrand prep: one place sets the app name/look; data keys unchanged
import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];let pass=0,fail=0;const ok=(n,c,x)=>{if(c){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x!==undefined?JSON.stringify(x).slice(0,300):'')}};
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const html=fs.readFileSync(F,'utf8');
async function run(src){const c=await b.newContext({viewport:{width:1280,height:860}});
 await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('takeoff:brandtest','keep')});
 await c.route(/^https:\/\//,r=>r.abort());await c.route('http://localhost:9911/**',r=>r.fulfill({body:src,contentType:'text/html'}));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>typeof showView==='function',null,{timeout:30000});await p.waitForTimeout(800);
 const r=await p.evaluate(()=>({t:document.title,b:document.querySelector('#brandB b').textContent,psn:PSN,upd:document.getElementById('updNote').textContent,acc:getComputedStyle(document.documentElement).getPropertyValue('--acc').trim(),icon:document.querySelector('link[rel=icon]').href.slice(0,40),k:localStorage.getItem('takeoff:brandtest'),tour:localStorage.getItem('pullsheet:tour')}));
 await p.evaluate(()=>psUpdateReady&&psUpdateReady('X1'));r.upd2=await p.evaluate(()=>document.getElementById('updNote').textContent);r.errs=errs;await c.close();return r}
const A=await run(html.replace("var BRAND_ON='cowboy';","var BRAND_ON='pullsheet';"));
ok('old name still works from the one switch',A.t==='Pullsheet'&&A.b==='Pullsheet'&&A.psn==='Pullsheet'&&/^A Pullsheet update/.test(A.upd)&&/^Pullsheet update ready/.test(A.upd2),A);
ok('old colors unchanged',/F0812F|F38B3C/i.test(A.acc),A.acc);
ok('one switch in the page, set to Conduit Cowboy',html.includes("var BRAND_ON='cowboy';"));
const B=await run(html);
ok('switched: title, logo words and name change',B.t==='Conduit Cowboy'&&B.b==='Conduit Cowboy'&&B.psn==='Conduit Cowboy',B);
ok('switched: update bar uses the new name',/^A Conduit Cowboy update/.test(B.upd)&&/^Conduit Cowboy update ready/.test(B.upd2),B);
ok('switched: new colors and tab icon',/E4864A/i.test(B.acc)&&/^data:image\/svg\+xml,/.test(B.icon),B);
ok('saved data and tour keys still read (nothing renamed under the hood)',B.k==='keep'&&/done/.test(B.tour||''),B);
ok('no page errors',!A.errs.length&&!B.errs.length,[A.errs,B.errs]);
console.log('pass',pass,'fail',fail);await b.close();
