// Stage 5: 3D takeoff matched to the catalog, into the Estimate (opt-in per room), prices + labor, frozen snapshots, Excel file
import {chromium} from 'playwright-core';import fs from 'fs';import {execFileSync} from 'child_process';
const PAGE=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860},acceptDownloads:true});let p=await c.newPage();
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+PAGE);await p.waitForTimeout(1200);
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a);const near=(a,b,t=.01)=>Math.abs(a-b)<=t;const W=ms=>p.waitForTimeout(ms||150);
await ev(()=>{const r=ps3D.newRoom('Elec 101',360,216,144);ps3D.open(r.id);r.objs=[];const add=(t,o)=>{ps3D.addObj(t);Object.assign(r.objs[r.objs.length-1],o);return r.objs[r.objs.length-1]};
 const A=add('panel',{x:40,z:3,rot:0,name:'LP-1'}),B=add('panel',{x:320,z:3,rot:0,name:'LP-2'});add('recep',{x:200,z:1.25,name:'R1'});
 r.runs.push({id:'run1',a:A.id,b:B.id,size:'3/4"',t:'EMT',wires:[{n:3,s:'12'}]});const g=ps3D.route(r.runs[0],r);ps3D.autoSup(r.runs[0],g,'strap');ps3D.scene()});await W(300);
let s=await ev(()=>{const r=ps3D.room(),g=ps3D.route(r.runs[0],r),T=psTake.take(r),f=d=>T.filter(x=>x.c.d===d);return{T,ft:g.len/12,sup:r.runs[0].sup.length,mats:ps3D.mats(r)}});
const f=d=>s.T.filter(x=>x.c.d===d);
ok('conduit feet = developed length',f('EMT conduit').length===1&&near(f('EMT conduit')[0].q,s.ft,.002)&&f('EMT conduit')[0].c.s==='3/4"',f('EMT conduit'));
ok('same feet as the 3D material list (rounded up)',s.mats.some(m=>m[3]==='3/4" EMT'&&m[1]===Math.ceil(s.ft-1e-9)),s.mats);
ok('2 set-screw connectors, couplings per stick',f('EMT connector (set screw)')[0].q===2&&f('EMT coupling (set screw)')[0].q===Math.ceil(s.ft/10)-1,s.T.map(x=>x.c.d+':'+x.q));
ok('one-hole straps = supports placed',f('One-hole strap')[0].q===s.sup);
ok('wire from the run: 3 x length of #12 THHN',near(f('THHN/THWN-2 wire')[0].q,3*s.ft,.01)&&f('THHN/THWN-2 wire')[0].c.s==='#12',f('THHN/THWN-2 wire'));
ok('field bends as a labor-only line (2)',f('Field bend (labor only)')[0]&&f('Field bend (labor only)')[0].q===2);
ok('receptacle matched to the catalog',f('Duplex receptacle (20A)').length===1);
ok('panels listed as gear',s.T.filter(x=>x.grp==='Gear').length===1&&s.T.find(x=>x.grp==='Gear').q===2,s.T.filter(x=>x.grp==='Gear'));
ok('catalog parts keep catalog unit and icon',f('EMT conduit')[0].c.u==='FT'&&!!f('EMT conduit')[0].c.ic);
// estimate: off by default, then on
const est=()=>ev(()=>estRows().filter(x=>x.c.d==='EMT conduit'||x.c.d==='Field bend (labor only)').map(x=>({d:x.c.d,s:x.c.s,inst:x.inst,m:x.m,mx:x.mx,lx:x.lx})));
ok('room not in the estimate until switched on',(await est()).length===0);
await ev(()=>{ps3D.SIDE='mat';ps3D.side()});await W();
ok('Material tab has the takeoff card',await p.locator('#r3p [data-tk="est"]').count()===1);
await p.locator('#r3p [data-tk="est"]').check();await W();
let E=await est();ok('switched on: EMT conduit in the estimate with exact feet',E.some(x=>x.d==='EMT conduit'&&x.s==='3/4"'&&near(x.inst,s.ft,.002)),E);
await ev(()=>{PB['EMT conduit|3/4"||FT']={m:85,per:100};PB['Field bend (labor only)|||EA']={m:0,l:.25,per:1}});
E=await est();const em=E.find(x=>x.d==='EMT conduit'),fb=E.find(x=>x.d==='Field bend (labor only)');
ok('price from the price book: $85 per 100 ft',em&&em.m===85&&near(em.mx,s.ft*.85,.01),em);
ok('labor for field bends from Prices: 2 x 0.25 hr',fb&&near(fb.lx,.5,1e-9),fb);
ok('order list sees it too',await ev(()=>orLines().some(x=>(x.c||{}).d==='EMT conduit')||mats('all').rows.some(x=>x.c.d==='EMT conduit')));
// snapshots
await p.click('#r3p [data-cad="tkfreeze"]');await W();
s=await ev(()=>({snaps:PM.r3snap.length,use:PM.r3use[ps3D.room().id]}));ok('freeze makes a snapshot and the estimate uses it',s.snaps===1&&!!s.use,s);
const before=(await est()).find(x=>x.d==='EMT conduit').inst;
await ev(()=>{const r=ps3D.room();r.objs[1].x=200;ps3D.scene();ps3D.side()});await W();
const after=(await est()).find(x=>x.d==='EMT conduit').inst;ok('model changes do not move a frozen estimate',near(before,after,1e-9),{before,after});
const dt=await p.locator('#r3p').innerText();ok('shows what changed since it was frozen',/changed since it was frozen/.test(dt),dt.slice(0,500));
await p.selectOption('#r3p [data-r3f="tk.use"]','');await W();
const live=(await est()).find(x=>x.d==='EMT conduit').inst;ok('back to the live model',live<before-1,{live,before});
// Excel
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('#r3p [data-cad="tkxlsx"]')]);const path='/tmp/t5.xlsx';await dl.saveAs(path);
ok('Excel file named for the room',dl.suggestedFilename()==='Elec 101 takeoff.xlsx',dl.suggestedFilename());
let py='';try{py=execFileSync('python3',['-c',`import openpyxl,sys
wb=openpyxl.load_workbook(sys.argv[1]);print('|'.join(wb.sheetnames));ws=wb['Takeoff'];print(ws['A1'].value,ws['B1'].value,ws['D1'].value);rows=[r for r in ws.iter_rows(min_row=2,values_only=True)];e=[r for r in rows if r[1]=='EMT conduit'][0];print(type(e[3]).__name__,e[3]);print(wb['Code check'].max_row>1,wb['Runs']['A2'].value)`,path]).toString()}catch(e){py='ERR '+e.message}
ok('Excel opens with 3 sheets',/^Takeoff\|Runs\|Code check/.test(py),py);ok('header and numeric quantities',/Group Item Qty/.test(py)&&/float \d/.test(py),py);ok('code check and runs sheets filled',/True Run 1/.test(py),py);
ok('crc32 known value',await ev(()=>psTake.crc32(new TextEncoder().encode('123456789'))===0xCBF43926));
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
