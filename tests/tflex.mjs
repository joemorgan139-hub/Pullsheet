// FMC / LFMC end connectors: straight or 90 per end, counted in the 3D material list and takeoff
import {chromium} from 'playwright-core';import fs from 'fs';import {execFileSync} from 'child_process';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860},acceptDownloads:true});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,600))}};
const ev=(f,a)=>p.evaluate(f,a);
// ---- Phase 1: core drafting
let r=await ev(()=>{const rm=ps3D.newRoom('Flex room',240,144,120);ps3D.open(rm.id);rm.objs=[];const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:40,z:3,name:'LP-1'}),B=add('jbox',{x:200,z:3,y:84,name:'JB'}),C2=add('jbox',{x:120,z:3,y:84,name:'JB2'});
 rm.runs.push({id:'f1',a:A.id,b:B.id,size:'3/4"',t:'FMC',ca:'90',cb:'straight'},{id:'f2',a:A.id,b:C2.id,size:'3/4"',t:'FMC',ca:'90',cb:'90'},{id:'l1',a:B.id,b:C2.id,size:'1"',t:'LFMC'},{id:'e1',a:A.id,b:B.id,size:'3/4"',t:'EMT'});
 const rows=ps3D.mats(rm).map(x=>x[1]+' '+x[3]);const T=psTake.take(rm).map(x=>x.c.d+' '+x.c.s+' '+x.q);
 ps3D.select('f1');const side=document.getElementById('r3p')?document.getElementById('r3p').innerHTML:document.body.innerHTML;ps3D.select('e1');const side2=document.getElementById('r3p')?document.getElementById('r3p').innerHTML:document.body.innerHTML;ps3D.close&&ps3D.close();return{rows,T,ui:/data-fit="a:k:90"/.test(side)&&/data-fit="b:k:straight"/.test(side),ui2:/data-fit="a:k:90"/.test(side2)}});
console.log(JSON.stringify(r));
ok('3D material list: FMC straight and 90° connectors counted separately',r.rows.includes('1 3/4" Flex (FMC) straight connector')&&r.rows.includes('3 3/4" Flex (FMC) 90° connector'),r.rows);
ok('LFMC defaults to straight connectors at both ends',r.rows.some(x=>/^2 1" Liquid-tight flex \(LFMC\) straight connector/.test(x)),r.rows);ok('EMT unchanged',r.rows.includes('2 3/4" EMT connector'),r.rows);
ok('takeoff / estimate counts the same connectors',r.T.includes('Flex connector (straight) 3/4" 1')&&r.T.includes('Flex connector (90°) 3/4" 3')&&r.T.includes('Liquid-tight connector (straight) 1" 2'),r.T);
ok('pick straight or 90° for each end of a flex run (only on flex runs)',r.ui&&!r.ui2,r);
console.log('pass',pass,'fail',fail);await b.close();
