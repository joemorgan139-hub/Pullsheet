// beta09h: knockouts first: tap gear, pick a side, lay out knockouts, start a run from one
import {chromium} from 'playwright-core';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';const SHOT=process.argv[3];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1180,height:820},deviceScaleFactor:SHOT?2:1});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&window.psKO,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
const ids=await ev(()=>{const rm=ps3D.newRoom('KO room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:300,y:96,name:'JB-1'}),C=add('jbox',{x:200,y:40,name:'JB-2'});B.z=A.z;C.z=A.z;
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(170,95,40);V.dist=300;V.yaw=-.3;V.pit=.2;ps3D.select(A.id);return{A:A.id,B:B.id,C:C.id}});await W(300);
const scr=id=>ev(id=>{const V=ps3D.V,T=V.T,o=ps3D.obj(id),cv=document.getElementById('r3c'),bb=cv.getBoundingClientRect(),v=new T.Vector3(o.x,o.y+o.h/2,o.z).project(V.cam);return[(v.x+1)/2*bb.width+bb.left,(1-v.y)/2*bb.height+bb.top]},id);
ok('gear strip offers Knockouts first',await ev(()=>{const b=document.querySelector('#r3guide [data-easy="ko"]');return !!b&&b.classList.contains('pri')}));
await p.click('#r3guide [data-easy="ko"]');await W(200);
let u=await ev(()=>({card:/Knockouts on LP-1/.test(document.getElementById('r3p').textContent),g:document.getElementById('r3guide').textContent}));ok('Knockouts card on top and the strip says what to do',u.card&&/Pick the side/.test(u.g),u);
await p.click('#r3p [data-kof="top"]');await W(100);await p.selectOption('#r3p [data-kosz="new"]','1"');await p.click('#r3p [data-koa="add3"]');await W(200);
u=await ev(()=>{const A=ps3D.room().objs[0];return{kos:A.kos.map(k=>({n:k.n,f:k.f,o:k.o,d:k.d,size:k.size})),w:A.w,ln:psCE.locknut('1"')}});
const gap=Math.min(...u.kos.slice(1).map((k,i)=>Math.abs(k.o-u.kos[i].o)));
ok('Add 3 lays out K1-K3 on the top, 1", at locknut spacing, starting at the left end',u.kos.length===3&&u.kos.every(k=>k.f==='top'&&k.size==='1"')&&gap>=u.ln+.25-1e-6&&u.kos[0].o<u.kos[1].o&&u.kos[0].o<0,u);
ok('rings drawn on the panel top',await ev(()=>{let n=0;ps3D.V.grp.traverse(x=>{if(x.userData&&x.userData.k==='ko')n++});return n})===3);
ok('K labels shown',(await ev(()=>[...document.querySelectorAll('#r3lb span.kolab')].map(s=>s.textContent))).join()==='K1,K2,K3');
await p.click('#r3p [data-kof="left"]');await W(100);await p.selectOption('#r3p [data-kosz="new"]','3/4"');await p.click('#r3p [data-koa="add"]');await W(150);
u=await ev(()=>ps3D.room().objs[0].kos.map(k=>k.f+':'+k.n));ok('a knockout on the left side too (K4)',u.includes('left:K4'),u);
// exact spot
await p.click('#r3p [data-kof="top"]');await W(100);const k2=await ev(()=>ps3D.room().objs[0].kos[1].id);await p.click('#r3p [data-kosel="'+k2+'"]');await W(150);
await p.fill('[data-kov="'+k2+':x"]','6"');await p.dispatchEvent('[data-kov="'+k2+':x"]','change');await W(150);
u=await ev(()=>{const A=ps3D.room().objs[0],k=A.kos[1];return{x:A.w/2+k.o}});ok('type the exact spot: K2 at 6" from the left edge',Math.abs(u.x-6)<1e-6,u);
// start a run from K2: strip button, then tap JB-1
ok('picked knockout: strip offers Run from K2 and Piece by piece',await ev(()=>{const g=document.getElementById('r3guide');return /Knockout K2/.test(g.textContent)&&!!g.querySelector('[data-koa^="run:"]')&&!!g.querySelector('[data-koa^="pc:"]')}));
await p.click('#r3guide [data-koa^="run:"]');await W(200);ok('then Step 2 of 2',/Step 2 of 2/.test(await ev(()=>document.getElementById('r3guide').textContent)));
let q=await scr(ids.B);await p.mouse.click(q[0],q[1]);await W(400);
u=await ev(k2=>{const r=ps3D.room(),run=r.runs[0],A=r.objs[0],k=A.kos[1],g=ps3D.routePts(run,r).p[0],want=ps3D.facePt(A,'top',k.o,null,k.d).p;return{n:r.runs.length,ako:run.ako,k2,af:run.af,size:run.size,b:run.b,d:Math.hypot(g[0]-want[0],g[1]-want[1],g[2]-want[2]),plan:run.plan}},k2);
ok('the run leaves from K2 exactly, 1", from the top, and goes to JB-1',u.n===1&&u.ako===u.k2&&u.af==='top'&&u.size==='1"'&&u.b===ids.B&&u.d<1e-6,u);
// the run's plans all keep the knockout
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0];return psEasy3D.plans(run,r).map(c=>[c.k,c.f.af,c.f.ao])});ok('every way offered keeps the knockout (top)',u.length>=1&&u.every(c=>c[1]==='top'),u);
// move the knockout: run follows
await ev(()=>{ps3D.select(ps3D.room().objs[0].id)});await W(100);await p.click('#r3guide [data-easy="ko"]');await W(150);await p.click('#r3p [data-kof="top"]');await W(100);await p.click('#r3p [data-kosel="'+k2+'"]');await W(150);
ok('a used knockout shows its run instead of starting another',await ev(k2=>!!document.querySelector('#r3p [data-koa="selrun:'+k2+'"]')&&!document.querySelector('#r3p [data-koa="run:'+k2+'"]'),k2));
await p.fill('[data-kov="'+k2+':d"]','3"');await p.dispatchEvent('[data-kov="'+k2+':d"]','change');await W(150);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],A=r.objs[0],k=A.kos[1];return{ad:run.ad,kd:k.d}});ok('move the knockout: its run moves with it',u.ad===3&&u.kd===3,u);
await p.selectOption('[data-kosz="'+k2+'"]','1-1/4"');await W(150);ok('resize the knockout: the run size follows',await ev(()=>ps3D.room().runs[0].size==='1-1/4"'));
// piece by piece from the left-side knockout
const k4=await ev(()=>ps3D.room().objs[0].kos.find(k=>k.n==='K4').id);await p.click('#r3p [data-kof="left"]');await W(100);await p.click('#r3p [data-kosel="'+k4+'"]');await W(150);await p.click('#r3p [data-koa="pc:'+k4+'"]');await W(250);
u=await ev(k4=>{const r=ps3D.room(),run=r.runs[1],A=r.objs[0];return{pc:run.pc,ako:run.ako===k4,af:run.af,size:run.size,sel:ps3D.SEL===run.id,card:/Build it piece by piece/.test(document.getElementById('r3p').textContent)}},k4);
ok('piece by piece starts at K4 on the left side',u.pc===1&&u.ako&&u.af==='left'&&u.size==='3/4"'&&u.sel&&u.card,u);
// undo removes the run, keeps knockouts
await ev(()=>ps3D.undo());await W(150);ok('undo',await ev(()=>ps3D.room().runs.length===1&&ps3D.room().objs[0].kos.length===4));
// remove knockout: run kept, link dropped
await ev(()=>{ps3D.select(ps3D.room().objs[0].id)});await W(100);await p.click('#r3guide [data-easy="ko"]');await W(150);await p.click('#r3p [data-kof="top"]');await W(100);await p.click('#r3p [data-kosel="'+k2+'"]');await W(150);await p.click('#r3p [data-koa="del:'+k2+'"]');await W(150);
u=await ev(()=>({n:ps3D.room().objs[0].kos.length,ako:ps3D.room().runs[0].ako,runs:ps3D.room().runs.length}));ok('remove a knockout: the run stays where it is, just not tied to it',u.n===3&&u.ako===undefined&&u.runs===1,u);
if(SHOT){await ev(()=>{ps3D.undo();psKO.K.o=null;psKO.K.k=null});await W(150);await ev(()=>{const A=ps3D.room().objs[0];ps3D.select(A.id);const V=ps3D.V;V.tgt.set(A.x,A.y+A.h,A.z);V.dist=90;V.yaw=-.5;V.pit=.5});await W(150);await p.click('#r3guide [data-easy="ko"]');await W(150);await p.click('#r3p [data-kof="top"]');await W(100);
 const k1=await ev(()=>ps3D.room().objs[0].kos[0].id);await p.click('#r3p [data-kosel="'+k1+'"]');await W(400);await p.screenshot({path:SHOT})}
ok('no page errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();
