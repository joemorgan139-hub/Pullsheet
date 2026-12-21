// Stage 3: raceway support rules (IMC/FMC/LFMC + exceptions), findings with location/measured/required/fix/edition, local changes, pins, offsets/saddles, bending sheet + calculator, devices, plan pins
import {chromium} from 'playwright-core';
const PAGE=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860}});let p=await c.newPage();
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+PAGE);await p.waitForTimeout(1200);
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a);const near=(a,b,t=.01)=>Math.abs(a-b)<=t;const W=ms=>p.waitForTimeout(ms||150);
await ev(()=>{const r=ps3D.newRoom('T',360,216,144);ps3D.open(r.id);ps3D.addObj('panel');const A=r.objs[r.objs.length-1];A.x=60;A.z=3;A.rot=0;ps3D.addObj('panel');const B=r.objs[r.objs.length-1];B.x=290;B.z=3;B.rot=0;r.runs.push({id:'run1',a:A.id,b:B.id,size:'1"',t:'EMT',wires:[]});ps3D.select('run1')});await W(300);
const types=await p.locator('#r3p [data-r3f="u.t"] option').allTextContents();ok('IMC, FMC and LFMC in the type list',['IMC','Flex (FMC)','Liquid-tight flex (LFMC)'].every(t=>types.includes(t)),types);
const sup=(f)=>ev(f);
// supports
let s=await ev(()=>{const r=ps3D.room(),u=r.runs[0];u.t='FMC';const g=ps3D.route(u,r);const c=ps3D.check(r).filter(x=>x.id==='run1'&&/^348\.30/.test(x.art));return{c,L:g.len}});
ok('long FMC with no supports is a problem',s.c.some(x=>x.st==='bad'),s);
s=await ev(()=>{const r=ps3D.room(),u=r.runs[0];const g=ps3D.route(u,r);ps3D.autoSup(u,g,'strap');const c=ps3D.check(r).filter(x=>x.id==='run1'&&/^348\.30/.test(x.art));const S=u.sup.map(x=>x.s);return{c,S}});
ok('FMC auto straps: within 12" and every 4\'-6"',s.c.length===1&&s.c[0].st==='ok'&&s.S[0]<=12&&s.S.slice(1).every((v,i)=>v-s.S[i]<=54.5),s);
s=await ev(()=>{const r=ps3D.room();r.runs.push({id:'run2',a:r.objs[0].id,b:null,stub:30,size:'1/2"',t:'FMC',af:'left',wires:[]});const c=ps3D.check(r).filter(x=>x.id==='run2'&&/^348\.30/.test(x.art));r.runs.pop();return c});
ok('short FMC at a terminal: a check under Ex. 2, not a problem',s.length===1&&s[0].st==='chk'&&/Ex\. 2/.test(s[0].art),s);
s=await ev(()=>{const r=ps3D.room(),u=r.runs[0];u.t='RMC';const g=ps3D.route(u,r),L=g.len;u.sup=[{id:'a',s:24},{id:'b',s:24+132}];for(let x=24+132+100;x<L-24;x+=100)u.sup.push({id:'x'+x,s:x});u.sup.push({id:'c',s:L-24});const c1=ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='344.30');u.sup=[{id:'a',s:24},{id:'b',s:24+156}];for(let x=24+156+100;x<L-24;x+=100)u.sup.push({id:'y'+x,s:x});u.sup.push({id:'c',s:L-24});const c2=ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='344.30');return{c1,c2,L}});
ok('1" RMC 11 ft apart: check (straight-run table allows 12 ft)',s.c1[0]&&s.c1[0].st==='chk'&&/Table 344/.test(s.c1[0].t),s.c1);
ok('1" RMC 13 ft apart: problem',s.c2[0]&&s.c2[0].st==='bad',s.c2);
ok('support finding has location, measured, required, fix',s.c2[0]&&Array.isArray(s.c2[0].loc)&&s.c2[0].meas===156&&s.c2[0].req===120&&!!s.c2[0].fix,s.c2[0]);
s=await ev(()=>{const r=ps3D.room(),u=r.runs[0];u.t='EMT';const g=ps3D.route(u,r),L=g.len;ps3D.autoSup(u,g,'strap');u.sup[0].s=48;return ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='358.30')});
ok('EMT first strap 4 ft out: check (5 ft exception), not a problem',s[0]&&s[0].st==='chk',s);
// findings basics
s=await ev(()=>{const r=ps3D.room();r.objs[0].handle=84;const c=ps3D.check(r).filter(x=>/^240\.24/.test(x.art));r.objs[0].handle=72;return c});
ok('handle too high: measured 84, required 79, edition, fix, location',s[0]&&s[0].st==='bad'&&s[0].meas===84&&s[0].req===79&&s[0].ed==='NEC 2023'&&!!s[0].fix&&Array.isArray(s[0].loc),s);
// local change
s=await ev(()=>{const r=ps3D.room();PM.nec={ed:'2023',am:[{art:'358.30',st:'off',note:'test'}]};const c=ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='358.30');PM.nec.am[0].st='bad';const d=ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='358.30');PM.nec.am=[];return{c,d}});
ok('local change "Do not check" turns it into a note',s.c[0]&&s.c[0].st==='info'&&/local change/.test(s.c[0].t),s.c);
ok('local change "Always a problem"',s.d[0]&&s.d[0].st==='bad'&&s.d[0].local==='test',s.d);
// pins + NEC tab
await ev(()=>{ps3D.SIDE='nec';ps3D.scene();ps3D.side()});await W(300);
const nt=await p.locator('#r3p').innerText();ok('NEC tab shows edition, counts, measured/required, where, fix',/NEC 2023/.test(nt)&&/to fix/.test(nt)&&/Measured:/.test(nt)&&/Where:/.test(nt)&&/Fix:/.test(nt),nt.slice(0,800));
ok('local changes section',await p.locator('#r3p [data-cad="namadd"]').count()===1);
const pins=await p.locator('#r3ms span.pin').count();ok('problems are pinned in 3D',pins>=1,pins);
await ev(()=>{ps3D.SIDE='room';ps3D.side()});await p.locator('#r3ms span.pin').first().click();await W(200);
ok('tapping a pin opens the code check on it',await ev(()=>ps3D.SIDE==='nec')&&await p.locator('#r3p [data-pin="1"]').count()===1);
// offsets and saddles
await ev(()=>{const r=ps3D.room();r.runs[0].sup=[];ps3D.select('run1')});await W();
const L0=await ev(()=>{const r=ps3D.room();return ps3D.route(r.runs[0],r)});
await p.click('#r3p [data-cad="opadd"][data-k="offset"]');await W(200);
let g=await ev(()=>{const r=ps3D.room(),u=r.runs[0];const g=ps3D.route(u,r);return{degs:g.degs,len:g.len,ops:g.ops,op:u.ops[0]}});
ok('offset adds two 30 degree bends',g.degs.length===L0.degs.length+2&&g.degs.filter(d=>near(d,30,.2)).length===2,g);
ok('offset marks 12" apart for 6" at 30',g.ops&&g.ops[0]&&near(g.ops[0].marks.between,12,1e-6)&&!g.ops[0].err,g.ops);
ok('offset text on the card',/marks 12" apart/.test(await p.locator('#r3p').innerText()));
await p.selectOption('#r3p [data-r3f="op.0.dir"]','down');await W();
ok('change direction to down',await ev(()=>ps3D.room().runs[0].ops[0].dir==='down'));
await p.click('#r3p [data-cad="opdel"][data-i="0"]');await W();
await p.click('#r3p [data-cad="opadd"][data-k="saddle3"]');await W(200);
g=await ev(()=>{const r=ps3D.room(),u=r.runs[0];const g=ps3D.route(u,r);return{degs:g.degs,ops:g.ops}});
ok('3-bend saddle: 22.5, 45, 22.5',g.degs.length===L0.degs.length+3&&g.degs.filter(d=>near(d,45,.2)).length===1&&g.degs.filter(d=>near(d,22.5,.2)).length===2,g);
s=await ev(()=>{const r=ps3D.room(),u=r.runs[0];u.ops=[{k:'saddle4',at:20,h:4,dir:'up',ang:45,w:6}];const g=ps3D.route(u,r);return g.ops[0]});
ok('saddle too close to a bend says so',!!s.err,s);
await ev(()=>{const r=ps3D.room();delete r.runs[0].ops;ps3D.scene();ps3D.side()});await W();
// bending sheet
const bt=await p.locator('#r3p').innerText();ok('bend list with pipe length and sticks',/Bend list/.test(bt)&&/of pipe through the bends/.test(bt)&&/Stick 1/.test(bt),bt.slice(0,400));
ok('first 90: stub mark with the 1" take-up (8")',/less 8" take-up/.test(bt)&&/Arrow on the mark/.test(bt),bt.slice(bt.indexOf('Bend list'),bt.indexOf('Bend list')+600));
ok('bend labels in 3D for the selected run',await p.locator('#r3ms span.bl').count()===2);
// calculator
await p.click('#r3cad [data-cad="tools"]');await W();
ok('calculator in Tools',await p.locator('#r3p [data-r3f="bc.k"]').count()===1);
let out=await p.locator('#bcOut').innerText();ok('offset 6" at 30: 12" apart',/12" apart/.test(out),out);
await p.selectOption('#r3p [data-r3f="bc.k"]','stub');await W();out=await p.locator('#bcOut').innerText();
ok('3/4" stub 12" with 6" take-up: arrow at 6"',/arrow at 6"/.test(out),out);
await p.fill('#r3p [data-r3f="bn.tu.1"]','5.5');await p.press('#r3p [data-r3f="bn.tu.1"]','Tab');await W();
out=await p.locator('#bcOut').innerText();ok('edit my bender take-up changes the mark',/arrow at 6.5"/.test(out)&&await ev(()=>PM.bender.tu['3/4"']===5.5),out);
// devices
s=await ev(()=>{ps3D.addObj('light');ps3D.addObj('recep');const r=ps3D.room(),L=r.objs.find(o=>o.type==='light'),R=r.objs.find(o=>o.type==='recep');return{ly:L.y+L.h,h:r.h,ry:R.y}});
ok('light fixture at the ceiling, receptacle at 16"',s.ly===s.h&&s.ry===16,s);
ok('Add bar has Receptacle, Switch, Light',await p.locator('[data-r3add="recep"]').count()===1&&await p.locator('[data-r3add="sw"]').count()===1&&await p.locator('[data-r3add="light"]').count()===1);
// plan pins mapping
s=await ev(()=>{const r=ps3D.room();window.S=window.S||{};const old={b:S.base};S.base={w:1000,h:800};r.src={k:'x',page:0,uv:[[.1,.1],[.1+360*4/12/1000,.1],[.1+360*4/12/1000,.1+216*4/12/800],[.1,.1+216*4/12/800]],scale:4};const q=psRules.planPt(r,[120,0,60]);S.base=old.b;delete r.src;return q});
ok('3D spot maps back to the plan sheet (4 px per ft)',s&&near(s[0],100+40,1e-6)&&near(s[1],80+20,1e-6),s);
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
