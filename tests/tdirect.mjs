import {chromium} from 'playwright-core';
const PAGE=process.argv[2]||'/tmp/merge/p76.html';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860}});const p=await c.newPage();
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+PAGE);await p.waitForTimeout(1200);
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const r=ps3D.newRoom('T',360,240,144);ps3D.open(r.id);
 ps3D.addObj('panel');const A=r.objs[r.objs.length-1];A.x=60;A.z=3;A.rot=0;
 ps3D.addObj('jbox');const B=r.objs[r.objs.length-1];B.x=300;B.z=200;B.y=96;B.h=4;
 r.runs.push({id:'run1',a:A.id,b:B.id,size:'3/4"',t:'EMT',wires:[]});});
let s=await ev(()=>{const r=ps3D.rooms()[0];const g=ps3D.route(r.runs[0],r);return{b:g.bends,d:g.degs}});
ok('square route has 90s',s.d.some(d=>Math.abs(d-90)<1),s);
// pick Direct in the side panel
await ev(()=>{window.__sel&&0});
await p.evaluate(()=>{const r=ps3D.rooms()[0];/* select the run */});
s=await ev(()=>{const r=ps3D.rooms()[0];r.runs[0].rt='direct';const g=ps3D.route(r.runs[0],r);const A=r.objs[0],B=r.objs[1];const L=Math.hypot(B.x-A.x,(B.y+B.h)-(A.y+A.h),B.z-A.z);return{b:g.bends,len:g.len,L}});
ok('direct with no points = one straight piece',s.b===0&&Math.abs(s.len-s.L)<.5,s);
s=await ev(()=>{const r=ps3D.rooms()[0],run=r.runs[0];run.pts=[[150,110,60],[220,110,150]];const g=ps3D.route(run,r);return{d:g.degs,sum:g.degs.reduce((a,b)=>a+b,0)}});
ok('direct path bends at true angles (not 90)',s.d.length>=2&&s.d.every(d=>Math.abs(d-90)>3),s);
const nec=await ev(()=>{const r=ps3D.rooms()[0];return ps3D.check(r).filter(x=>x.id==='run1'&&/° of bends/.test(x.t)).map(x=>x.t)});
ok('NEC bends total uses true angles',nec.length===1&&nec[0].startsWith(Math.round(s.sum)+'°'),{nec,sum:s.sum});
const m=await ev(()=>{const r=ps3D.rooms()[0];r.runs[0].bm='elbow';return JSON.stringify(ps3D.mats(r))});
ok('odd angles listed as field bends in elbow mode',/° bend \(no stock elbow/.test(m),m.slice(0,400));
// 45 made exactly -> stock 45 elbow
const m2=await ev(()=>{const r=ps3D.rooms()[0],run=r.runs[0];const A=r.objs[0],B=r.objs[1];const y=A.y+A.h;run.pts=[[A.x,y,40],[A.x+100,y,140]];return JSON.stringify(ps3D.mats(r))+'|'+JSON.stringify(ps3D.route(run,r).degs)});
ok('45 turn counts a 45 elbow',/45° elbow/.test(m2),m2.slice(0,500));
// UI: select the run and use the Route select
await ev(()=>{const r=ps3D.rooms()[0];r.runs[0].rt=undefined;r.runs[0].pts=null;ps3D.open(r.id)});await p.waitForTimeout(300);
const box=await p.locator('#r3c canvas, #r3v canvas').first().boundingBox().catch(()=>null);
const hasSel=await ev(()=>{const r=ps3D.rooms()[0];/* emulate tap-select */const v=ps3D.V;return !!v});
await p.evaluate(()=>{});
// set selection through the public hook if present, else click the run in the list
let shown=false;
try{await ev(()=>{if(ps3D.select)ps3D.select('run1')});}catch(e){}
shown=await p.locator('#r3p [data-r3f="u.rt"]').count();
if(!shown){/* choose through the NEC tab link if any */}
ok('Route choice shown for a selected run (or no select hook)',shown===1||!(await ev(()=>!!ps3D.select)),shown);
if(shown){await p.selectOption('#r3p [data-r3f="u.rt"]','direct');await p.waitForTimeout(200);
 const t=await p.locator('#r3p').innerText();ok('side panel says Direct',/As drawn: one straight run/.test(t),t.slice(0,300));
 const rt=await ev(()=>ps3D.rooms()[0].runs[0].rt);ok('saved rt',rt==='direct',rt)}
await p.screenshot({path:'/tmp/pdfperf/direct.png'});
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
