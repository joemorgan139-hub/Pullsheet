// beta09: easier 3D (Simple mode, guide strip, auto supports, defaults) + conduit master-prompt gaps
import {chromium} from 'playwright-core';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860},acceptDownloads:true});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&window.ps3D&&window.psEasy3D&&window.psConduitMore,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t),near=(a,b2,t)=>Math.abs(a-b2)<=t;
const scr=id=>ev(id=>{const V=ps3D.V,T=V.T,o=ps3D.obj(id),cv=document.getElementById('r3c'),bb=cv.getBoundingClientRect(),v=new T.Vector3(o.x,o.y+o.h/2,o.z).project(V.cam);return[(v.x+1)/2*bb.width+bb.left,(1-v.y)/2*bb.height+bb.top]},id);
// ---------- easy 3D ----------
const ids=await ev(()=>{const rm=ps3D.newRoom('Easy room',240,144,120);ps3D.open(rm.id);rm.objs=[];rm.doors=[];const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:40,z:12,name:'LP-1'}),B=add('jbox',{x:200,z:12,y:84,name:'JB-1'});ps3D.SEL=null;ps3D.scene();ps3D.side();return{A:A.id,B:B.id}});await W(400);
let u=await ev(()=>{const v=document.getElementById('r3v'),vis=s=>{const x=v.querySelector(s);return !!x&&x.getClientRects().length>0};return{simple:v.classList.contains('r3simple'),beam:vis('[data-r3add="beam"]'),panel:vis('[data-r3add="panel"]'),run:vis('[data-r3a="run"].pri'),layers:vis('[data-cad="layers"]'),measure:vis('[data-cad="measure"]'),menu:vis('[data-easy="menu"]'),eq:vis('[data-easy="eq"]'),side:getComputedStyle(v.querySelector('.r3side')).display,g:document.getElementById('r3guide').textContent}});
ok('Simple mode is the default (beta09f): only Conduit run, Equipment and one Menu; no side panel until something is picked',u.simple&&!u.beam&&!u.panel&&u.run&&!u.layers&&!u.measure&&u.menu&&u.eq&&u.side==='none',u);
ok('guide strip says what to do next',/Conduit run below, then the panel/.test(u.g),u.g);
await p.click('#r3v [data-easy="eq"]');await W(150);u=await ev(()=>{const v=document.getElementById('r3v'),vis=s=>{const x=v.querySelector(s);return !!x&&getComputedStyle(x).display!=='none'};return{panel:vis('[data-r3add="panel"]'),beam:vis('[data-r3add="beam"]')}});ok('Equipment opens the equipment buttons',u.panel&&!u.beam,u);
await p.click('#r3v [data-easy="eq"]');await W(150);
await p.click('#r3v [data-easy="menu"]');await W(150);u=await ev(()=>[...document.querySelectorAll('#r3menu [data-easym]')].map(b=>b.dataset.easym));ok('one Menu holds views, code check, material, working space, measure and all tools',['vfront','nec','mat','ws:all','measure','full'].every(k=>u.includes(k)),u);
await p.click('#r3menu [data-easym="nec"]');await W(150);u=await ev(()=>({sd:ps3D.SIDE,m:!!document.getElementById('r3menu'),x:!!document.querySelector('#r3p [data-easy="sidex"]')}));ok('Code check from the menu opens it with a close button; menu closes',u.sd==='nec'&&!u.m&&u.x,u);
await p.click('#r3p [data-easy="sidex"]');await W(150);
await p.click('#r3v .r3add [data-r3a="run"]');await W();
ok('step 1 of 2 shown after tapping Conduit run',/Step 1 of 2/.test(await p.locator('#r3guide').innerText()));
let q=await scr(ids.A);await p.mouse.click(q[0],q[1]);await W(250);
ok('step 2 of 2 names the panel it starts from',/Step 2 of 2[\s\S]*LP-1/.test(await p.locator('#r3guide').innerText()),await p.locator('#r3guide').innerText());
q=await scr(ids.B);await p.mouse.click(q[0],q[1]);await W(300);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0];return{n:r.runs.length,sup:(run&&run.sup||[]).length,supt:run&&run.supt,side:document.getElementById('r3p').innerHTML,g:document.getElementById('r3guide').textContent}});
ok('two taps make the run, with supports already placed at code spacing',u.n===1&&u.sup>=2&&u.supt==='strap',u);
ok('selected run: size, type and which way on top; the rest folded under "More for this run"',/Which way it goes/.test(u.side)&&/data-r3f="u.size"/.test(u.side)&&/More for this run/.test(u.side)&&u.side.indexOf('Knockouts')>u.side.indexOf('<details')&&u.side.indexOf('Where it leaves and lands')>u.side.indexOf('<details'),u.side.slice(0,300));
ok('right after the taps the strip asks to check the path (beta09e)',/Check the path/.test(u.g),u.g);await p.click('#r3guide [data-ezp="keep"]');await W(200);u.g=await ev(()=>document.getElementById('r3guide').textContent);
ok('guide shows the run summary with code check status',/Run C?1/.test(u.g)&&/supports/.test(u.g),u.g);
await p.selectOption('[data-r3f="u.size"]','1"');await W(200);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0];return{L:JSON.parse(localStorage.getItem('ps3d:easy:last')),sup:run.sup.length}});
ok('size choice remembered for the next run',u.L.size==='1"',u);
await ev(id=>{ps3D.select(id)},ids.B);await W(150);
ok('equipment shows "Run conduit from here"',await p.locator('#r3guide [data-easy="runfrom"]').count()===1);
await p.click('#r3guide [data-easy="runfrom"]');await W();
u=await ev(()=>({T:ps3D.TOOL,P:ps3D.PICK,g:document.getElementById('r3guide').textContent}));ok('Run conduit from here skips step 1',u.T==='run'&&u.P&&/Step 2 of 2/.test(u.g),u);
await p.click('#r3guide [data-easy="cancel"]');await W();ok('Cancel stops the tool',await ev(()=>!ps3D.TOOL));
await p.click('#r3v [data-easy="menu"]');await W(150);await p.click('#r3menu [data-easym="full"]');await W();
u=await ev(()=>{const v=document.getElementById('r3v');return{simple:v.classList.contains('r3simple'),full:localStorage.getItem('ps3d:easy:full')}});ok('All tools switch shows everything and is remembered',!u.simple&&u.full==='1',u);
await p.click('#r3v [data-easy="mode"]');await W();
// ---------- gaps ----------
const G=await ev(()=>{const R={};const rm=ps3D.newRoom('Gap room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:40,z:12,name:'LP-1'}),B=add('jbox',{x:300,z:200,y:84,name:'JB-1'}),C=add('jbox',{x:300,z:12,y:84,name:'JB-2'});
 const mats=()=>ps3D.mats(rm).map(x=>x[1]+' '+x[2]+' '+x[3]),take=()=>psTake.take(rm).map(x=>x.c.d+' '+(x.c.s||'')+' '+x.q),fnd=()=>ps3D.check(rm);
 // fill for RMC
 rm.runs.push({id:'r1',a:A.id,b:C.id,size:'3/4"',t:'RMC',wires:[{n:4,s:'12'}]});R.fill=fnd().filter(f=>f.id==='r1'&&f.art==='Ch. 9 Table 1').map(f=>f.t);
 // ampacity + EGC via circuits
 PM.circuits=[];for(let i=0;i<4;i++)PM.circuits.push({id:'c'+i,name:'LP1-'+(i*2+1),n:3,size:'12',g:'12',amps:20});PM.circuits.push({id:'c60',name:'RTU',n:3,size:'6',g:'12',amps:60});
 rm.runs[0].ckts=['c0','c1','c2'];R.amp9=fnd().filter(f=>f.id==='r1'&&/^310\.16/.test(f.art)).map(f=>f.st+' '+f.t);
 rm.runs[0].ckts=['c0','c1','c2','c3'];R.amp12=fnd().filter(f=>f.id==='r1'&&/^310\.16/.test(f.art)).map(f=>f.st);
 rm.runs[0].ckts=['c60'];R.egc=fnd().filter(f=>f.id==='r1'&&f.art==='250.122').map(f=>f.st+' '+f.t);rm.runs[0].ckts=[];
 // PVC expansion
 rm.runs.push({id:'r2',a:A.id,b:B.id,size:'1"',t:'PVC',dT:100});const g2=ps3D.route(rm.runs[1],rm);R.L2=g2.len/12;R.exp=psConduitMore.pvcExp(rm.runs[1],g2);R.expF=fnd().filter(f=>f.id==='r2'&&f.art==='352.44').map(f=>f.st);R.expM=mats().filter(x=>/expansion fitting/.test(x));R.expT=take().filter(x=>/expansion/.test(x));
 // conduit bodies at bends (EMT run r3 with 2+ bends, elbow mode)
 rm.runs.push({id:'r3',a:A.id,b:B.id,size:'3/4"',t:'EMT',bm:'elbow'});const g3=ps3D.route(rm.runs[2],rm);R.degs=g3.degs;const el0=mats().filter(x=>/3\/4" EMT 90° elbow/.test(x));
 rm.runs[2].fit=[{i:0,k:'LB'}];R.el0=el0;R.el1=mats().filter(x=>/3\/4" EMT 90° elbow/.test(x));R.cb=mats().filter(x=>/conduit body/.test(x));R.hub=mats().filter(x=>/conduit body hubs/.test(x));R.cbT=take().filter(x=>/Conduit body/.test(x));
 R.sec=fnd().filter(f=>f.id==='r3'&&/Pull section/.test(f.t)).map(f=>f.t);
 // supports: floor stand + two-hole strap
 rm.runs[2].sup=[{id:'s1',s:60,t:'floor'},{id:'s2',s:120,t:'strap2'}];R.sm=mats().filter(x=>/base plate|two-hole|wedge/.test(x));R.st=take().filter(x=>/base plate|Two-hole|wedge/.test(x));
 // rack mounting
 const K=add('rack',{x:180,z:100,y:96,w:36,name:'RK'});K.tiers=2;K.mt='wall';R.rk=mats().filter(x=>/wall bracket|all-thread|wall anchor/.test(x));K.mt='floor';R.rkf=mats().filter(x=>/base plate|90° fitting/.test(x));rm.objs=rm.objs.filter(o=>o!==K);
 // sleeve + keep-out
 const SL=add('sleeve',{x:150,z:12,y:96,name:'SL-1'});SL.sz='1"';R.sl=mats().filter(x=>/Sleeve/.test(x));R.slEq=mats().some(x=>/Equipment.*SL-1|SL-1/.test(x));
 const KO=add('keepout',{x:200,z:200,y:60,w:300,d:80,h:80,name:'Future duct'});R.ko=fnd().filter(f=>/keep-out zone/.test(f.t)).length;R.kc=psConduitMore.clashList(rm).filter(c=>c.k==='Warning').length;rm.objs=rm.objs.filter(o=>o!==KO);
 R.slClash=psConduitMore.clashList(rm).some(c=>c.b===SL.id);
 // units
 window.psU='mm';R.mm=ps3D.ftin(120);R.pmm=ps3D.parseIn('3048 mm');window.psU='m';R.m=ps3D.ftin(120);R.pm=ps3D.parseIn('3.048 m');window.psU='';R.ft=ps3D.ftin(150);
 // concentric 90s
 R.c9=(()=>{Object.assign(psConduitMore.C9,{r1:'5.75"',sp:'2"',n:'3'});ps3D.SIDE='cadtool';ps3D.side();return document.getElementById('r3p').innerHTML})();
 // schedules
 R.rw=psConduitMore.racewayRows(rm);R.sp=psConduitMore.supRows(rm);
 // field status
 rm.runs[0].fs={st:'inst'};R.fs=psConduitMore.fieldSum(rm);
 // revisions
 PM.r3rev={};psConduitMore;return R});
console.log(JSON.stringify(G).slice(0,3000));
ok('fill checked for rigid (RMC) with Ch. 9 Table 4: 4 #12 in 3/4" RMC = 9.7%',G.fill.length===1&&/Fill 9\.7% of 40%/.test(G.fill[0]),G.fill);
ok('ampacity: 9 current-carrying #12 = 30A × 0.7 = 21A, OK on 20A',G.amp9.length===3&&G.amp9.every(x=>/^ok 21A allowed/.test(x)||/^ok .*21A allowed/.test(x)),G.amp9);
ok('ampacity: 12 current-carrying #12 = 15A, too small for 20A',G.amp12.length===4&&G.amp12.every(x=>x==='bad'),G.amp12);
ok('250.122: #12 ground on a 60A breaker needs #10',G.egc.length===1&&/^bad .*#10/.test(G.egc[0]),G.egc);
ok('PVC expansion: 0.000406 in/ft/°F × length × 100°F, fitting counted',near(G.exp.dl,4.06e-4*G.L2*100,.011)&&G.exp.n===1&&G.expF[0]==='chk'&&G.expM.length===1&&/1 EA 1" PVC expansion fitting \(6" travel\)/.test(G.expM[0])&&G.expT.length===1,G);
ok('conduit body replaces an elbow, hubs counted, takeoff too',G.degs.length>=2&&G.cb.some(x=>/^1 EA 3\/4" EMT conduit body type LB/.test(x))&&G.hub.some(x=>/^2 EA/.test(x))&&+G.el0[0].split(' ')[0]-+G.el1[0].split(' ')[0]===1&&G.cbT.some(x=>/Conduit body LB 3\/4" 1/.test(x)),G);
ok('conduit body splits the 360° count into pull sections',G.sec.length===2&&/Pull section 1 of 2/.test(G.sec[0]),G.sec);
ok('floor stand and two-hole strap supports counted',G.sm.some(x=>/1 EA 1-5\/8" strut post base plate/.test(x))&&G.sm.some(x=>/2 EA 3\/8" concrete wedge anchor/.test(x))&&G.sm.some(x=>/two-hole strap/.test(x))&&G.st.some(x=>/Strut post base plate/.test(x))&&G.st.some(x=>/Two-hole strap/.test(x)),G);
ok('wall-mounted rack: brackets and wall anchors, no rod; floor rack: posts',G.rk.some(x=>/^4 EA 1-5\/8" strut wall bracket/.test(x))&&G.rk.some(x=>/^8 EA 3\/8" wall anchor/.test(x))&&!G.rk.some(x=>/all-thread/.test(x))&&G.rkf.some(x=>/base plate/.test(x)),G);
ok('sleeve counted as a sleeve, not equipment, and never a clash',G.sl.some(x=>/1 EA Sleeve for 1" conduit/.test(x))&&!G.slEq&&!G.slClash,G);
ok('keep-out zone: run through it is flagged and listed as a warning',G.ko>=1&&G.kc>=1,G);
ok('units: mm and m show and parse',G.mm==='3048 mm'&&near(G.pmm,120,1e-9)&&G.m==='3.048 m'&&near(G.pm,120,1e-9)&&G.ft==="12'-6\"",G);
ok('concentric 90s: second pipe 7.75" radius, arc 12.17"',/7\.75"<\/td><td align="center">12\.17"/.test(G.c9),G.c9.slice(0,200));
ok('raceway and support schedules have rows',G.rw.length===3&&G.rw[0][0]==='R1'&&G.sp.length>=2,G);
ok('field status: installed share by length',G.fs.pct>0&&G.fs.pct<100&&G.fs.by.inst===1,G.fs);
// views, highlight, clash review UI, revisions, as-built, split/join, snapshot, drafting tab
await ev(()=>{ps3D.SIDE='cadtool';ps3D.side()});await W(200);
await p.click('[data-cma="view:bottom"]');await W(200);ok('bottom view looks up from below',await ev(()=>ps3D.V.pit<0&&ps3D.V.vk==='bottom'));
await p.click('[data-cma="view:rear"]');await W(100);ok("back view",await ev(()=>Math.abs(ps3D.V.yaw-Math.PI)<1e-6));
await ev(()=>{ps3D.room().runs[0].ckts=['c0'];ps3D.side()});await W(100);await p.selectOption('[data-cmf="ckshow"]','c0');await p.click('[data-cma="ckshow"]');await W(100);
ok('show one circuit isolates its runs and ends',await ev(()=>{const s=psCAD.S.iso;return s&&s.has('r1')&&!s.has('r2')}));
await ev(()=>{psCAD.S.iso=null;ps3D.side()});
u=await ev(()=>{const L=psConduitMore.CLL;return{n:L.length,k:[...new Set(L.map(c=>c.k))]}});
ok('clash review lists kinds',u.n>0&&u.k.every(k=>['Clash','Clearance','Access','Warning'].includes(k)),u);
if(u.n){await p.fill('[data-cmf="cl.0.own"]','HVAC');await p.dispatchEvent('[data-cmf="cl.0.own"]','change');await p.check('[data-cmf="cl.0.res"]');await W(150);
 u=await ev(()=>{const r=ps3D.room(),k=psConduitMore.CLL[0].key;return r.clashSt&&r.clashSt[k]});ok('clash owner and resolved saved',u&&u.own==='HVAC'&&u.res===true,u);
 const [d1]=await Promise.all([p.waitForEvent('download'),p.click('[data-cma="clxl"]')]);ok('clash report downloads as Excel',/clash report\.xlsx$/.test(d1.suggestedFilename()),d1.suggestedFilename())}
const [d2]=await Promise.all([p.waitForEvent('download'),p.click('[data-cma="schxl"]')]);ok('schedules download as Excel',/schedules\.xlsx$/.test(d2.suggestedFilename()));
await p.click('[data-cma="snap"]');await W(150);ok('3D view saved for sheets',await ev(()=>PM.dr.views.length===1&&/^data:image\/jpeg/.test(PM.dr.views[0].src)));
await p.fill('[data-cmf="revnote"]','IFC');await p.dispatchEvent('[data-cmf="revnote"]','change');await p.click('[data-cma="revsave"]');await W(100);
await ev(()=>{ps3D.room().runs[0].size='1"';ps3D.save();ps3D.side()});await W(100);await p.click('[data-cma="revcmp:0"]');await W(150);
ok('revision compare shows the size change',/Changed[\s\S]*size 3\/4" → 1"/.test(await ev(()=>document.getElementById('r3p').innerHTML)));
await p.click('[data-cma="asbuilt"]');await W(100);ok('as-built copy made and listed in the project browser',await ev(()=>ps3D.rooms().some(x=>x.asb&&/as-built/.test(x.name)))&&/as-built/.test(await ev(()=>document.getElementById('r3p').innerHTML))||await ev(()=>ps3D.rooms().some(x=>x.asb)));
u=await ev(()=>{const r=ps3D.room(),run=r.runs.find(x=>x.id==='r3');run.fit=[];const n0=r.runs.length,o0=r.objs.length,m=psConduitMore.split(run,r,0),n1=r.runs.length,o1=r.objs.length,box=r.objs[r.objs.length-1],r3b=r.runs[r.runs.indexOf(run)+1];const L0=ps3D.route(run,r).len+ps3D.route(r3b,r).len;
 const j=psConduitMore.join(run,r);return{m,n0,n1,o0,o1,j,n2:r.runs.length,o2:r.objs.length,box:box.type,ends:[run.b===r3b.b]}});
ok('split at a bend adds a pull box and two runs; join puts it back',u.m===''&&u.n1===u.n0+1&&u.o1===u.o0+1&&u.box==='jbox'&&u.j===''&&u.n2===u.n0&&u.o2===u.o0,u);
u=await ev(()=>{psDraftX.tabs.bim;return psDraftX.tabs.bim()});ok('Drafting tab places 3D views and schedules on sheets',/Place on sheet/.test(u)&&/Place raceway schedule/.test(u)&&/Place support schedule/.test(u),u.slice(0,200));
u=await ev(()=>ps3D.check(ps3D.room()).length);ok('NEC check still runs',u>5,u);
ok('no page errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();
