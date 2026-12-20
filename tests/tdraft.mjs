// Drafting phases 1-6 (module 052 + CAD layer additions in 020)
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
const data=fs.readFileSync('/tmp/pdfperf/room.pdf').toString('base64');
await ev(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'room.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1200);
await ev(()=>{S.scales[S.page]=18;save();psCad.on()});
// ---- Phase 1: core drafting
let r=await ev(()=>{const C=psCad.C;psDraft.DS;C.t='line';C.p=[];psCad.place({x:100,y:100});psCad.place({x:300,y:100});psCad.stop();const n1=psCad.ents().length;psCad.cadUndo();const n0=psCad.ents().length;psCad.cadRedo();const n2=psCad.ents().length;psCad.cadUndo();psCad.cadRedo();return{n1,n0,n2,red:C.redo.length}});
ok('undo then redo brings the line back',r.n1===1&&r.n0===0&&r.n2===1&&r.red===0,r);
await ev(()=>{psCad.cadUndo()});await p.keyboard.press('Control+y');r=await ev(()=>psCad.ents().length);ok('Ctrl+Y redoes',r===1,r);
await ev(()=>{psCad.cadUndo()});await p.keyboard.press('Control+Shift+Z');r=await ev(()=>psCad.ents().length);ok('Ctrl+Shift+Z redoes',r===1,r);
r=await ev(()=>{const d=psCad.D();Object.assign(d.sn,{end:0,mid:0,int:0,grid:0,ortho:1,pa:15});const q=psCad.snap({x:200,y:100-40},{x:100,y:100});const a=Math.atan2(-(q.y-100),q.x-100)*180/Math.PI;return{a,t:q.t}});
ok('angle steps of 15°',Math.abs(r.a/15-Math.round(r.a/15))<1e-6&&Math.round(r.a)===15,r);
r=await ev(()=>{const d=psCad.D();psCad.C.t='line';psCad.C.p=[];psCad.place({x:100,y:300});psCad.place({x:500,y:300});psCad.stop();Object.assign(d.sn,{ortho:0,perp:1,par:0});const q=psCad.snap({x:207,y:297},{x:200,y:150});d.sn.perp=0;d.sn.par=1;const q2=psCad.snap({x:400,y:206},{x:150,y:200});d.sn.par=0;return{q,q2}});
ok('square-to snap lands at the foot',r.q.t==='perp'&&Math.abs(r.q.x-200)<1e-6&&Math.abs(r.q.y-300)<1e-6,r.q);
ok('parallel snap follows the other line',r.q2.t==='par'&&Math.abs(r.q2.y-200)<1e-6,r.q2);
r=await ev(()=>{const d=psCad.D(),l=d.ly.find(x=>x.id==='power');l.lw=4;l.lt='dash';const x=psCad.ents()[0];x.ly='power';let lw=0,dash=null;const fake=new Proxy({},{get:(t,k)=>k==='setLineDash'?(a=>dash=a):k==='lineWidth'?lw:(typeof k==='string'&&/^(stroke|fill|beginPath|moveTo|lineTo|arc|rect|closePath|save|restore|translate|rotate|fillText|strokeText|measureText)$/.test(k))?(()=>({width:1})):undefined,set:(t,k,v)=>{if(k==='lineWidth')lw=v;return true}});
 psCad.drawEnt(fake,x,'#000',1,false);const a={lw,dash};x.lw=1.5;psCad.drawEnt(fake,x,'#000',1,false);return{a,b:{lw,dash}}});
ok('layer line weight and dashes',r.a.lw===4&&r.a.dash&&r.a.dash.length===2,r);ok('own line weight wins',r.b.lw===1.5,r);
r=await ev(()=>{const d=psCad.D(),l=d.ly.find(x=>x.id==='power');l.lock=true;const h=psCad.hit({x:150,y:100});l.lock=false;const h2=psCad.hit({x:150,y:100});return{h:!!h,h2:!!h2}});
ok('locked layer cannot be picked',!r.h&&r.h2,r);
r=await ev(()=>{const C=psCad.C,E=psCad.ents();C.t='select';C.sel=new Set([E[0].id,E[1].id]);psCad.bar();window.cadAct('dr:grp');C.sel.clear();psCad.place({x:150,y:100});return{n:C.sel.size,g:E[0].grp&&E[0].grp===E[1].grp}});
ok('group: tapping one picks both',r.n===2&&r.g,r);
r=await ev(()=>{const C=psCad.C;C.sel.clear();window.cadAct('dr:ungrp');C.t='rect';psCad.place({x:600,y:100});psCad.place({x:700,y:160});const x=psCad.ents().slice(-1)[0];C.t='line';psCad.place({x:600,y:100});psCad.place({x:640,y:140});psCad.stop();const l=psCad.ents().slice(-1)[0];C.t='select';C.sel=new Set([x.id,l.id]);psDraft.mirror('x');const L=psCad.ents().find(y=>y.id===l.id);return{a:L.a,b:L.b,ra:x.a,rb:x.b}});
ok('mirror flips the line about the picked items center',Math.abs(r.a.x-700)<1e-6&&Math.abs(r.b.x-660)<1e-6&&r.a.y===100,r);
r=await ev(()=>{const C=psCad.C,n0=psCad.ents().length;psCad.D().sn.par=0;psDraft.mirror('y',true);return psCad.ents().length-n0});ok('mirror copy keeps the original',r===2,r);
// spatial index on a big drawing
r=await ev(()=>{const d=psCad.D(),W=S.base.w,H=S.base.h;psCad.snapshot();for(let i=0;i<6000;i++){const x=Math.random()*W,y=Math.random()*H;d.ents.push({k:'line',a:{x,y},b:{x:x+Math.random()*30,y:y+Math.random()*30},id:'z'+i,pg:S.page,ly:'other'})}
 let bad=0;const t0=performance.now();for(let i=0;i<300;i++){const q={x:Math.random()*W,y:Math.random()*H};const h=psCad.hit(q);const rr=12/S.zoom;let best=null,bd=rr;psCad.ents().filter(psCad.vis).forEach(x=>{const v=psCad.distTo(x,q);if(v<bd){bd=v;best=x}});if((h&&h.id)!==(best&&best.id))bad++}const t1=performance.now();
 const t2=performance.now();for(let i=0;i<300;i++)psCad.snap({x:Math.random()*W,y:Math.random()*H},null);const t3=performance.now();d.ents=d.ents.filter(x=>!String(x.id).startsWith('z'));psCad.snapshot();return{bad,hitAll:t1-t0,snap:t3-t2}});
ok('index picks the same items as a full search (6000 lines)',r.bad===0,r);ok('300 snaps on 6000 lines under 600 ms',r.snap<600,r);
// readout, menu, keys
r=await ev(()=>{const d=psCad.D();d.org={};d.org[S.page]={x:100,y:300};save();return 1});
await p.evaluate(()=>{view.scrollLeft=0;view.scrollTop=0});
const scr=async(x,y)=>ev(([x,y])=>{const r=ov.getBoundingClientRect();return[r.left+x*S.zoom,r.top+y*S.zoom]},[x,y]);
let [X,Y]=await scr(100+18*10,300-18*5);await p.mouse.move(X,Y);await p.waitForTimeout(80);
r=await ev(()=>document.getElementById('drXY').textContent);ok('X/Y readout from the 0,0 point',/X 10' 0"/.test(r)&&/Y 5' 0"/.test(r),r);
[X,Y]=await scr(150,100);await p.mouse.click(X,Y,{button:'right'});await p.waitForTimeout(100);
r=await ev(()=>{const m=document.getElementById('drCtx');return{vis:m&&m.style.display,t:m&&m.textContent}});ok('right-click menu with Move, Mirror, Delete',r.vis==='flex'&&/Move/.test(r.t)&&/Mirror/.test(r.t)&&/Delete/.test(r.t),r);
await p.mouse.click(5,840);await ev(()=>{psCad.C.sel.clear();psCad.bar()});await p.keyboard.press('b');r=await ev(()=>psCad.C.t);ok('shortcut B = box tool',r==='rect',r);
await p.keyboard.press('s');ok('shortcut S = select',await ev(()=>psCad.C.t)==='select');
// sheets, levels, title block
r=await ev(()=>{const D=psDraft.DR();D.lv.push({id:'L1',name:'Level 1',elev:0,bld:'b1'},{id:'L2',name:'Level 2',elev:14,bld:'b1'});psDraft.fld('sh.no',{value:'E-101'});psDraft.fld('sh.title',{value:'First floor power'});psDraft.fld('sh.lv',{value:'L1'});PM.proj.name='Test job';psDraft.titleBlock();const tb=psCad.ents().filter(x=>x.tb);const no=tb.find(x=>x.tb==='no').s;psDraft.fld('sh.title',{value:'Level 1 power'});const t2=psCad.ents().find(x=>x.tb==='title').s;return{n:tb.length,no,t2,rec:psDraft.shGet()}});
ok('title block with sheet number',r.n>=8&&r.no==='E-101',r);ok('title block follows sheet edits',r.t2==='Level 1 power',r.t2);ok('sheet register has level',r.rec.lv==='L1'&&r.rec.no==='E-101',r.rec);
// ---- Phase 2: symbols
r=await ev(()=>{const S0=psDraft.stdDefs();return{n:S0.length,ms:MU_SYMS.length,withG:S0.filter(d=>d.g.length).length,dup:S0.find(d=>d.key==='duplex')}});
ok('all standard symbols converted to the library format',r.n===r.ms&&r.withG>=r.n-1,r);ok('converted symbol has insertion point, connection point, VA',r.dup&&r.dup.ins&&r.dup.cps.length===1&&r.dup.at.va===180,r.dup&&{at:r.dup.at});
r=await ev(()=>{const DS=psDraft.DS;psDraft.act('edit:std:duplex');DS.ed.name='Duplex 20A';DS.ed.at={va:180,mount:18};DS.ed.g.push({k:'text',p:{x:0,y:1.6},s:'20',h:.6,al:'center',bl:'middle'});DS.ed.cps.push({x:1,y:0,n:'Right'});psDraft.act('edsave');const L=psDraft.DR().lib;const id=L[0].id;
 DS.ed=JSON.parse(JSON.stringify(Object.assign({lib:'proj'},L[0])));DS.ed.name='Duplex 20A';psDraft.act('edsave');document.getElementById('drDlg').close();const d=psDraft.DR().lib[0];return{n:psDraft.DR().lib.length,ver:d.ver,h:(d.hist||[]).length,id,g:d.g.length}});
ok('symbol editor saves to project library',r.n===1&&r.g>3,r);ok('editing saves a new version and keeps the old one',r.ver===2&&r.h===1,r);
r=await ev(()=>{const C=psCad.C,id=psDraft.DR().lib[0].id;C.t='sym';C.sym='u:'+id;const [X,Y]=[ov.getBoundingClientRect().left+420*S.zoom,ov.getBoundingClientRect().top+420*S.zoom];window.cadClick({clientX:X,clientY:Y});const x=psCad.ents().slice(-1)[0];return{s:x.s,at:x.at,item:(S.items.find(i=>i.id===x.item)||{}).name,nm:psCad.symName(x.s)}});
ok('custom symbol places, counts and takes its attributes',/^u:/.test(r.s)&&r.item==='Duplex 20A'&&r.at&&r.at.mount===18,r);
r=await ev(async()=>{const j={format:'pullsheet-symbols',v:1,syms:[{id:'x1',name:'Floor box',cat:'Receptacles',ver:3,lib:'co',g:[{k:'pl',pts:[{x:-1,y:-1},{x:1,y:-1},{x:1,y:1},{x:-1,y:1}],closed:true}],at:{va:360}},{bad:1}]};psDraft.libIn(new File([JSON.stringify(j)],'lib.json'));await new Promise(r=>setTimeout(r,200));return{co:psDraft.coLib().map(x=>x.name+' v'+x.ver)}});
ok('company library import (bad entries skipped)',r.co.length===1&&r.co[0]==='Floor box v3',r);
// ---- Phase 3: circuits
r=await ev(()=>{const C=psCad.C;C.t='sym';C.sym='duplex';C.symItem='';const ids=[];for(let i=0;i<7;i++){psCad.place({x:400+i*20,y:440});ids.push(psCad.ents().slice(-1)[0].id)}C.t='select';C.sel=new Set(ids);
 const plan=psDraft.autoPlan({pn:'LP1',start:1,step:2,per:3});const n=psDraft.autoApply({pn:'LP1',start:1,step:2,per:3});const ck=psDraft.ckCheck().map(f=>f.t);return{plan:plan.map(p=>p.no+':'+p.devs.length),n,cks:PM.circuits.map(c=>c.pn+'-'+c.no),ck}});
ok('auto numbering preview 1,3,5 with 3/3/1 devices',r.plan.join(',')==='1:3,3:3,5:1',r);ok('circuits made',r.n===3&&r.cks.join(',')==='LP1-1,LP1-3,LP1-5',r);ok('check: panel not in schedules',r.ck.some(t=>/LP1 is not in Panel schedules/.test(t)),r.ck);
r=await ev(()=>{PM.panels=[{id:'pM',name:'MDP',v:'208',sp:42,ck:{}},{id:'p1',name:'LP1',v:'208',sp:42,ck:{3:{d:'Copier',va:1500}},from:'pM',lv:'L1'}];const res=PM.circuits.map(c=>psDraft.toSchedule(c));const p=PM.panels[1];
 PM.circuits[0].amps=4;const f=psDraft.ckCheck();PM.circuits[0].amps=20;const dup=Object.assign({},PM.circuits[1],{id:'dupe'});PM.circuits.push(dup);const f2=psDraft.ckCheck();PM.circuits=PM.circuits.filter(x=>x.id!=='dupe');return{res,ck1:p.ck[1],ck3:p.ck[3],bad:f.filter(x=>x.st==='bad').map(x=>x.art+' '+x.meas),dup:f2.some(x=>/used by 2/.test(x.t))}});
ok('circuits sent to the panel schedule (540 VA = 3 × 180)',r.res.join()==='ok,conf,ok'&&r.ck1.va===540,r);ok('existing schedule entry not overwritten',r.ck3.d==='Copier',r.ck3);
ok('overload finding with article and numbers',r.bad.some(t=>/210\.20\(A\).*540 VA/.test(t)),r.bad);ok('duplicate circuit number found',r.dup);
r=await ev(()=>{psCad.C.t='sym';psCad.C.sym='duplex';psCad.place({x:420,y:500});return psDraft.ckCheck().filter(f=>f.un).map(f=>f.t)});ok('unassigned devices found (custom one + new one)',r.some(t=>/2 devices are not on a circuit/.test(t)),r);
r=await ev(()=>{const a=psDraft.oneLine(false),b=psDraft.oneLine(true);return{a:/MDP/.test(a)&&/LP1/.test(a)&&/UTILITY/.test(a),b:/Level 1/.test(b),poly:(a.match(/<polyline/g)||[]).length}});ok('one-line: service, MDP feeding LP1',r.a&&r.poly===2,r);ok('riser shows levels',r.b,r);
// switch leg and homerun from circuit
r=await ev(()=>{psCad.C.t='dr:sl';const o=ov.getBoundingClientRect(),cl=(x,y)=>window.cadClick({clientX:o.left+x*S.zoom,clientY:o.top+y*S.zoom});cl(500,520);cl(560,520);cl(560,560);cl(560,560);const x=psCad.ents().slice(-1)[0];return{k:x.k,sl:x.sl,n:x.pts.length,lt:x.lt}});
ok('switch leg drawn with its letter',r.k==='pl'&&r.sl==='a'&&r.n===3&&r.lt==='dash',r);
// ---- Phase 4: plan <-> 3D
r=await ev(()=>{const W=S.base.w,H=S.base.h,rm=ps3D.newRoom('Office 101',240,144,120);rm.src={k:S.key,page:S.page,uv:[[360/W,360/H],[720/W,360/H],[720/W,576/H],[360/W,576/H]],scale:18};PM.r3=ps3D.rooms();
 psCad.C.t='sym';psCad.C.sym='light';psCad.place({x:450,y:400});const L=psCad.ents().slice(-1)[0];psCad.C.sym='duplex';psCad.place({x:540,y:470});const s0=psDraft.syncScan();const n=psDraft.syncApply('add');const o=rm.objs.find(o=>o.pl===L.id);
 return{add:s0.add.length,n,o:o&&{x:o.x,z:o.z,y:o.y,t:o.type},after:psDraft.syncScan().add.length,id:rm.id}});
ok('plan devices inside the traced room go to 3D (11 inside)',r.add===11&&r.n===11&&r.after===0,r);ok('light lands at the right spot on the ceiling',r.o&&Math.abs(r.o.x-60)<.01&&Math.abs(r.o.z-26.667)<.01&&r.o.y===115&&r.o.t==='light',r.o);
r=await ev(()=>{const rm=ps3D.rooms().find(x=>x.name==='Office 101'),L=psCad.ents().find(x=>x.s==='light');L.p={x:468,y:400};const a=psDraft.syncScan().move.length;psDraft.syncApply('move');const o=rm.objs.find(o=>o.pl===L.id);const ox=o.x;
 o.x=90;const b=psDraft.syncScan().back.length;psDraft.syncApply('back');const back=L.p.x;o.x=100;L.p={x:480,y:420};const cf=psDraft.syncScan().conf.length;psDraft.syncApply('conf',0,'3d');const cfx=L.p.x;
 rm.objs.push({id:'sw9',type:'sw',name:'Switch',w:4,d:2.5,h:4,y:46,x:10,z:1.25,rot:0,v:0,a:'',cond:'auto'});const t2=psDraft.syncScan().to2d.length;psDraft.syncApply('to2d');const sw=psCad.ents().find(x=>x.id===rm.objs.find(o=>o.id==='sw9').pl);
 const n0=psCad.ents().length;psCad.D().ents=psCad.D().ents.filter(x=>x!==L);const g=psDraft.syncScan().gone.length;psDraft.syncApply('gone',0,'del');return{a,ox,b,back,cf,cfx,t2,sw:sw&&sw.s,g,left:rm.objs.some(o=>o.type==='light')}});
ok('moved on plan -> moves in 3D',r.a===1&&Math.abs(r.ox-72)<.01,r);ok('moved in 3D -> moves on the plan',r.b===1&&Math.abs(r.back-495)<.01,r);ok('moved in both -> conflict, keep 3D',r.cf===1&&Math.abs(r.cfx-510)<.01,r);
ok('3D device without a plan symbol -> added to plan',r.t2===1&&r.sw==='switch',r);ok('deleted on plan -> removed from 3D on request',r.g===1&&!r.left,r);
r=await ev(()=>{psDraft.fld('rlv.0',{value:'L2'});const s=psDraft.shGet();const R=ps3D.rooms().find(x=>x.name==='Office 101');return{rlv:R.lv,slv:s.lv}});ok('room level set separately from sheet (mismatch shown)',r.rlv==='L2'&&r.slv==='L1',r);
// ---- Phase 5: takeoff by sheet/level/room/circuit
r=await ev(()=>{const a=psDraft.tkRows('sheet'),b=psDraft.tkRows('circuit'),c=psDraft.tkRows('room'),d=psDraft.tkRows('level');const f=(L,g,i)=>(L.find(x=>x.g===g&&x.item===i)||{}).q;return{sheet:f(a,'E-101 Level 1 power','Duplex receptacle'),c1:f(b,'LP1-1 Duplex receptacles','Duplex receptacle'),room:f(c,'Office 101','Duplex receptacle'),lvl:f(d,'Level 1','Duplex receptacle'),sl:(a.find(x=>x.item==='Switch leg')||{}).q}});
ok('takeoff by sheet',r.sheet===9,r);ok('takeoff by circuit',r.c1===3,r);ok('takeoff by room',r.room===9,r);ok('takeoff by level',r.lvl===9,r);ok('switch leg length in feet',Math.abs(r.sl-(60+40)/18)<.01,r);
// ---- Phase 6: issue, compare, clouds, tables, viewports, exports
r=await ev(()=>{const v1=psDraft.issue('Permit set','permit');psCad.C.t='sym';psCad.C.sym='duplex';psCad.place({x:440,y:520});const L=psCad.ents().find(x=>x.k==='rect'&&!x.tbk);L.b={x:L.b.x+10,y:L.b.y};const del=psCad.ents().find(x=>x.k==='pl'&&x.sl);psCad.D().ents=psCad.D().ents.filter(x=>x!==del);
 const d=psDraft.diffRev(1);const v2=psDraft.issue('Added receptacle','constr');const td=psDraft.tkDiff(v1.tk,v2.tk);const h=psDraft.history(L.id);const tb=psCad.ents().find(x=>x.tb==='rev').s;return{a:d.add.length,c:d.chg.length,dl:d.del.length,td,h,iss:psDraft.shGet().iss,tb}});
ok('compare with revision 1: added, changed, removed',r.a===1&&r.c===1&&r.dl===1,r);ok('estimate versions differ by one receptacle',r.td.some(x=>x.i==='Duplex receptacle'&&x.b-x.a===1),r.td);
ok('object history across revisions',r.h.length===2&&r.h[0].st==='added'&&r.h[1].st==='changed',r.h);ok('issue state + rev shown in title block',r.iss==='constr'&&/REV 2: Added receptacle/.test(r.tb),r);
r=await ev(()=>{psDraft.cloud({x:600,y:600},{x:760,y:700});const E=psCad.ents(),cl=E.find(x=>x.cloud);return{n:cl&&cl.cloud,pts:cl&&cl.pts.length,closed:cl&&cl.closed,grp:E.filter(x=>x.grp&&x.grp===cl.grp).length}});ok('revision cloud tagged with the next revision',r.n===3&&r.pts>40&&r.closed&&r.grp===3,r);
r=await ev(()=>{psDraft.act('revtab');const o=ov.getBoundingClientRect();window.cadClick({clientX:o.left+50*S.zoom,clientY:o.top+620*S.zoom});const t=psCad.ents().filter(x=>x.k==='text'&&(x.s==='Permit set'||x.s==='Added receptacle')).length;return{t,pend:!!psDraft.DS.pend}});ok('revision table placed by tap',r.t===2&&!r.pend,r);
r=await ev(()=>{const d=psCad.D();d.ents.push({k:'text',p:{x:200,y:150},s:'HELLO VECTOR',h:14,id:'tx1',pg:S.page,ly:'notes'});d.ents.push({k:'rect',a:{x:30,y:30},b:{x:230,y:180},vp:{pg:S.page,s:.25,c:{x:300,y:300}},imp:1,id:'vp1',pg:S.page,ly:'notes'});draw();const out=psDraft.recPage(S.page);return{n:out.length,txt:out.some(o=>o.k==='text'&&o.s==='HELLO VECTOR')}});
ok('viewport drawn and recorded for vector output',r.n>50&&r.txt,r);
r=await ev(async()=>{const s=await psDraft.pdfSet();const doc=await PDFLib.PDFDocument.load(s.bytes);const pdf=await pdfjsLib.getDocument({data:s.bytes.slice()}).promise;const tc=await pdf.getPage(2).then(pg=>pg.getTextContent());const ix=await pdf.getPage(1).then(pg=>pg.getTextContent());return{pages:doc.getPageCount(),txt:tc.items.map(i=>i.str).join(' ').slice(0,4000),ix:ix.items.map(i=>i.str).join(' ')}});
ok('vector PDF set: index page + sheet',r.pages===2&&/E-101/.test(r.ix)&&/Level 1 power/.test(r.ix),r);ok('drawing text is real PDF text',/HELLO VECTOR/.test(r.txt)&&/E-101/.test(r.txt),r.txt.slice(0,300));
r=await ev(()=>{const t=psDraft.dxfRich();return t});fs.writeFileSync('/tmp/tdraft.dxf',r);
let py='';try{py=execFileSync('python3',['-c',`import ezdxf
d=ezdxf.readfile('/tmp/tdraft.dxf');print('LT',' '.join(sorted(l.dxf.name for l in d.linetypes)));print('LAY',' '.join(l.dxf.name+':'+l.dxf.linetype for l in d.layers))`]).toString()}catch(e){py='ERR '+e.message}
ok('DXF carries line types per layer',/DASHED/.test(py)&&/Power:DASHED/.test(py),py);
// dialog tabs all render
r=await ev(()=>{psDraft.openDlg();const out={};['sheet','levels','syms','ckts','sched','one','3d','take','issue','export'].forEach(t=>{psDraft.act('tab:'+t);const h=document.getElementById('drBody').innerHTML;out[t]=/Could not show/.test(h)?'ERR '+h.slice(0,200):h.length});document.getElementById('drDlg').close();return out});
ok('all Drafting tabs open',Object.values(r).every(v=>typeof v==='number'&&v>100),r);
await ev(()=>{psDraft.openDlg();psDraft.act('tab:take')});
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#drDlg [data-dra="dx:tkxl"]')]);await d1.saveAs('/tmp/tdraft.xlsx');
let px='';try{px=execFileSync('python3',['-c',`import openpyxl
w=openpyxl.load_workbook('/tmp/tdraft.xlsx');s=w.worksheets[0];print(s.title,s.max_row,[c.value for c in s[1]])`]).toString()}catch(e){px='ERR '+e.message}
ok('takeoff Excel opens',/Takeoff by/.test(px)&&/Group/.test(px),px);
await ev(()=>document.getElementById('drDlg').close());
await p.screenshot({path:'/tmp/tdraft_plan.png'});
// ---- blank sheet (opens a new file, so last)
r=await ev(async()=>{await psDraft.blankSheet('17x11','0.25');return{sc:S.scales[1],w:S.base&&S.base.w,tb:psCad.ents().filter(x=>x.tb).length,no:psDraft.shGet().no,name:S.file&&S.file.name}});
ok('blank sheet: 17×11 at 1/4" = 1\' with a title block',r.sc===18&&Math.abs(r.w-1224)<1&&r.tb>=8&&/^E-1\d\d$/.test(r.no),r);
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
