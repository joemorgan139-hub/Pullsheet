// IFC import (module 055). Needs web-ifc 0.0.81 unpacked at /tmp/wifc/node_modules/web-ifc and the test model /tmp/ifct/test.ifc (tests/mk_ifc.py).
import {chromium} from 'playwright-core';import fs from 'fs';import {execFileSync} from 'child_process';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860},acceptDownloads:true});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
const WI='/tmp/wifc/node_modules/web-ifc/';const wifcReq=[];let badWasm=false;
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route(/web-ifc@0\.0\.81\//,r=>{const u=r.request().url();wifcReq.push(u);if(/unpkg/.test(u))return r.abort();if(/iife\.js$/.test(u))return r.fulfill({path:WI+'web-ifc-api-iife.js',headers:js});if(/web-ifc\.wasm$/.test(u)){if(badWasm){const b=fs.readFileSync(WI+'web-ifc.wasm');b[100]^=1;return r.fulfill({body:b,headers:{'Content-Type':'application/wasm','Access-Control-Allow-Origin':'*'}})}return r.fulfill({path:WI+'web-ifc.wasm',headers:{'Content-Type':'application/wasm','Access-Control-Allow-Origin':'*'}})}return r.abort()});
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,600))}};
const ev=(f,a)=>p.evaluate(f,a);
execFileSync('python3',['tests/mk_ifc.py','/tmp/ifct/test.ifc']);
const data=fs.readFileSync('/tmp/pdfperf/room.pdf').toString('base64');
await ev(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'room.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1200);
await ev(()=>{S.scales[S.page]=18;save();psCad.on()});
// ---- Phase 1: core drafting

let r=await ev(()=>({lazy:!window.WebIFC&&!document.querySelector('script[src*="web-ifc"]'),tab:(psDraft.openDlg(),psDraft.act('tab:ifc'),document.getElementById('drBody').innerHTML)}));
ok('IFC reader is not loaded until an IFC file is opened',r.lazy&&wifcReq.length===0,wifcReq);ok('IFC model tab opens',/Open IFC file/.test(r.tab)&&/MPL-2\.0/.test(r.tab),r.tab.slice(0,200));
const ifc=fs.readFileSync('/tmp/ifct/test.ifc').toString('base64');
r=await ev(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));const t0=performance.now();const S0=await psIFC.openFile(new File([bin],'test.ifc'));const sc=document.querySelector('script[src*="web-ifc"]');
 return{ms:Math.round(performance.now()-t0),err:psIFC.ST.err,sri:sc&&sc.integrity,cors:sc&&sc.crossOrigin,schema:S0&&S0.schema,st:S0&&S0.storeys.map(s=>s.name+'@'+s.elevFt),sp:S0&&S0.spaces.map(s=>s.name),n:S0&&S0.elems.length,tab:document.getElementById('drBody').innerHTML}},ifc);
console.log('IFC read ms',r.ms,r.err);
ok('IFC reader downloads from the CDN with an integrity check',/^sha384-/.test(r.sri||'')&&r.cors==='anonymous'&&wifcReq.some(u=>/iife/.test(u))&&wifcReq.some(u=>/wasm/.test(u)),{r:r.sri,w:wifcReq});
ok('reads levels with elevations in feet',JSON.stringify(r.st)===JSON.stringify(['Level 1@0','Level 2@14']),r.st);ok('reads rooms (IfcSpace)',r.sp.join('|')==='Electrical 101|Storage 102|Office 201',r.sp);ok('reads equipment and obstacles',r.n===11&&!r.err,r);
ok('preview shows rooms and the electrical count list before anything is added',/Add levels and 3D rooms/.test(r.tab)&&/Light fixture: LT-A/.test(r.tab)&&/Electrical 101/.test(r.tab),'');
r=await ev(()=>{const S0=psIFC.ST.sum,P=psIFC.roomsPlan(S0),p=P.find(x=>x.name==='Electrical 101'),O=psIFC.objsFor(S0,p.bb),f=t=>O.filter(o=>o.type===t);const pn=f('panel')[0],bm=f('beam')[0],co=f('col')[0],du=f('other')[0];
 return{size:[p.bb[3]-p.bb[0],p.bb[5]-p.bb[2],p.bb[4]-p.bb[1]].map(Math.round),n:O.length,lights:f('light').length,rec:f('recep').length,pn:pn&&[pn.x,pn.z,pn.y,pn.w,pn.d,pn.h],bm:bm&&[bm.x,bm.z,bm.y,bm.w,bm.d,bm.h],co:co&&[co.x,co.z,co.y,co.h],du:du&&[du.z,du.y,du.h],o102:psIFC.objsFor(S0,P.find(x=>x.name==='Storage 102').bb).map(o=>o.type),o201:psIFC.objsFor(S0,P.find(x=>x.name==='Office 201').bb).map(o=>o.type)}});
ok('room size from the IFC space (240 × 144 × 120 in)',r.size.join()==='240,144,120',r.size);ok('objects sorted into the right rooms',r.n===9&&r.lights===4&&r.rec===1&&r.o102.join()==='xfmr'&&r.o201.join()==='light',r);
ok('panel lands where the model has it (center 30" from left, 3" off the front wall = 141" deep, 30" up, 20×6×48)',JSON.stringify(r.pn)==='[30,141,30,20,6,48]',r.pn);
ok('beam, column and duct come in as obstacles at their heights',JSON.stringify(r.bm)==='[120,80,100,240,8,14]'&&JSON.stringify(r.co)==='[126,68,0,120]'&&JSON.stringify(r.du)==='[32,96,12]',r);
r=await ev(()=>{const D=psDraft.DR(),n0=ps3D.rooms().length;D.lv=D.lv.filter(l=>l.name!=='Level 2');const m=psIFC.apply(psIFC.ST.sum,null,'test.ifc');const R=ps3D.rooms().filter(x=>x.ifc);const e=R.find(x=>x.name==='Electrical 101');const L1=D.lv.find(l=>l.name==='Level 1'),L2=D.lv.find(l=>l.name==='Level 2');
 e.objs.push({id:'mine',type:'jbox',name:'My box',x:10,z:10,y:90,w:4,d:4,h:4,rot:0});e.objs.find(o=>o.type==='panel').x=99;const m2=psIFC.apply(psIFC.ST.sum,null,'test.ifc');const e2=ps3D.rooms().find(x=>x.name==='Electrical 101');
 const chk=(()=>{try{return(ps3D.check(e2)||[]).length}catch(x){return 'ERR '+x.message}})();
 return{m,m2,added:ps3D.rooms().length-n0,lv:[e.lv===L1.id,R.find(x=>x.name==='Office 201').lv===L2.id,L2.elev],mine:e2.objs.some(o=>o.id==='mine'),pnx:e2.objs.find(o=>o.type==='panel').x,cnt:e2.objs.length,saved:PM.r3===ps3D.rooms(),chk,hist:(D.hist||[]).some(h=>h.what==='IFC import')}});
ok('adds levels and 3D rooms on Add',r.m.rooms===3&&r.added===3&&r.m.lv>=1&&r.lv[0]&&r.lv[1]&&r.lv[2]===14,r);ok('importing again updates the same rooms: model items replaced, your items kept',r.m2.rooms===0&&r.m2.upd===3&&r.mine&&r.pnx===30&&r.cnt===10,r);
ok('imported rooms work with the 3D code check',typeof r.chk==='number',r.chk);ok('import is logged in the history',r.hist,r);
r=await ev(()=>{const T=psIFC.takeoff(psIFC.ST.sum);return T.map(x=>x.g+'|'+x.item+'|'+x.q)});ok('IFC count list by level',r.includes('Level 1|Light fixture: LT-A|4')&&r.includes('Level 2|Light fixture: LT-B|1')&&r.includes('Level 1|Distribution board: LP-1|1'),r);
await ev(()=>{psDraft.openDlg();psDraft.act('tab:ifc')});
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#drDlg [data-dra="dx:ifc:xl"]')]);await d1.saveAs('/tmp/tifc.xlsx');
let px='';try{px=execFileSync('python3',['-c',`import openpyxl
w=openpyxl.load_workbook('/tmp/tifc.xlsx');s=w.worksheets[0];print(s.title,s.max_row,[c.value for c in s[2]])`]).toString()}catch(e){px='ERR '+e.message}ok('count list Excel opens',/IFC count list/.test(px)&&/Level 1/.test(px),px);
// round trip: Pullsheet's own IFC export back in (no IfcSpace: one room per level from the model extents)
r=await ev(async()=>{const rm=ps3D.newRoom('Round trip',240,144,120);rm.doors=[];rm.objs=[{id:'a',type:'panel',name:'LP-9',x:40,z:3,y:30,w:20,d:6,h:48,rot:0},{id:'b',type:'jbox',name:'JB',x:200,z:100,y:84,w:12,d:6,h:12,rot:0}];
 const txt=psExport.ifc(rm,'RT');const S0=await psIFC.openFile(new File([txt],'rt.ifc'));const P=psIFC.roomsPlan(S0);const O=psIFC.objsFor(S0,P[0].bb);const a=O.find(o=>o.type==='panel'),b=O.find(o=>o.type==='jbox');ps3D.rooms().splice(ps3D.rooms().indexOf(rm),1);
 return{sp:S0.spaces.length,rooms:P.length,n:O.length,dx:b&&a&&Math.round(b.x-a.x),dz:b&&a&&Math.round(b.z-a.z),dy:b&&a&&Math.round(b.y-a.y),err:psIFC.ST.err}});
ok('round trip: our own IFC export reads back with the same spacing',r.rooms===1&&r.n===2&&r.dx===160&&r.dz===97&&r.dy===54,r);
r=await ev(async()=>{const S0=await psIFC.openFile(new File(['not an ifc file'],'bad.ifc'));return{S0:!!S0&&S0.elems.length,err:psIFC.ST.err}});ok('a bad file gives a plain message',/No rooms|Could not read/.test(r.err),r);
fs.writeFileSync('/tmp/tifc_errs.txt',errs.join('\n'));
// tampered download is refused
const p2=await c.newPage();badWasm=true;await p2.goto('http://localhost:9911/i.html');await p2.waitForFunction(()=>window.psIFC,null,{timeout:30000});
r=await p2.evaluate(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));const S0=await psIFC.openFile(new File([bin],'test.ifc'));return{S0:!!S0,err:psIFC.ST.err}},ifc);
ok('a changed IFC reader file is refused',!r.S0&&/expected file/.test(r.err),r);
console.log('pass',pass,'fail',fail);await b.close();
