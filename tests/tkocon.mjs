// beta09k: pick a connector on a knockout, then run from the connector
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
const ids=await ev(()=>{const rm=ps3D.newRoom('KO con',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:200,y:84,name:'JB-1'});B.z=A.z;
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(130,85,30);V.dist=260;V.yaw=-.3;V.pit=.2;ps3D.select(A.id);return{A:A.id,B:B.id}});await W(300);
const scr=id=>ev(id=>{const V=ps3D.V,T=V.T,o=ps3D.obj(id),cv=document.getElementById('r3c'),bb=cv.getBoundingClientRect(),v=new T.Vector3(o.x,o.y+o.h/2,o.z).project(V.cam);return[(v.x+1)/2*bb.width+bb.left,(1-v.y)/2*bb.height+bb.top]},id);
await p.click('#r3guide [data-easy="ko"]');await W(150);await p.click('#r3p [data-kof="top"]');await W(80);await p.selectOption('#r3p [data-kosz="new"]','3/4"');await p.click('#r3p [data-koa="add"]');await W(150);
const k1=await ev(()=>ps3D.room().objs[0].kos[0].id);
ok('picked knockout shows connector choices (EMT, flex, liquid-tight, rigid, PVC)',await ev(k=>{const s=document.querySelector('#r3p select[data-koconsel="'+k+'"]');const v=s?[...s.options].map(o=>o.value):[];return ['EMT:ss','EMT:comp','FMC:90','LFMC:90','LFMC:45','RMC:lb','PVC:ma'].every(c=>v.includes(c))},k1));
ok('strip says to pick a connector',/Pick a connector/.test(await ev(()=>document.getElementById('r3guide').textContent)));
await p.selectOption('#r3p select[data-koconsel="'+k1+'"]','LFMC:90');await W(200);
let u=await ev(()=>{const A=ps3D.room().objs[0];let n=0;ps3D.V.grp.traverse(x=>{if(x.userData&&x.userData.fit)n++});return{con:A.kos[0].con,n,runs:ps3D.room().runs.length,txt:document.getElementById('r3p').textContent}});
ok('liquid-tight 90 put on K1 and drawn before any run',u.con&&u.con.t==='LFMC'&&u.con.k==='90'&&u.n>=5&&u.runs===0,u);
ok('card tells where the pipe comes out',/Pipe comes out 1-13\/32" off the box, 1-5\/8" over/.test(u.txt),u.txt.slice(0,300));
await p.click('#r3p [data-kocw="'+k1+':right"]');await W(150);
ok('pick which way the 90 turns (Right)',await ev(()=>ps3D.room().objs[0].kos[0].con.w==='right'));
ok('strip says the knockout has the connector',/liquid-tight 90° connector/.test(await ev(()=>document.getElementById('r3guide').textContent)));
// run from it
await p.click('#r3guide [data-koa^="run:"]');await W(200);let q=await scr(ids.B);await p.mouse.click(q[0],q[1]);await W(400);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],g=ps3D.route(run,r),G=psFit.geo(run,r,'a'),p0=g.pl[0][0];return{t:run.t,ca:run.ca,caw:run.caw,ako:run.ako,d:Math.hypot(p0[0]-G.out[0],p0[1]-G.out[1],p0[2]-G.out[2]),m:ps3D.mats(r).map(x=>x.join('|')).join(';')}});
ok('run from K1 is liquid-tight, 90 turned right, and starts at the 90 outlet',u.t==='LFMC'&&u.ca==='90'&&u.caw==='right'&&u.d<.01,u);
ok('material list has the liquid-tight 90 connector',/1\|EA\|3\/4" Liquid-tight flex \(LFMC\) 90° connector/.test(u.m),u.m);
// change connector on the knockout: run follows
await ev(()=>{ps3D.select(ps3D.room().objs[0].id)});await W(100);await p.click('#r3guide [data-easy="ko"]');await W(150);await p.click('#r3p [data-kosel="'+k1+'"]');await W(150);
await p.selectOption('#r3p select[data-koconsel="'+k1+'"]','EMT:comp');await W(200);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],g=ps3D.route(run,r),A=r.objs[0],k=A.kos[0],q=ps3D.facePt(A,'top',k.o,null,k.d).p,p0=g.pl[0][0];return{t:run.t,ca:run.ca,d:Math.hypot(p0[0]-q[0],p0[1]-q[1],p0[2]-q[2])}});
ok('switch K1 to EMT compression: run becomes EMT and starts at the knockout',u.t==='EMT'&&u.ca==='comp'&&u.d<.01,u);
// piece by piece from a flex 90 on a second knockout
await p.click('#r3p [data-koa="add"]');await W(150);const k2=await ev(()=>ps3D.room().objs[0].kos[1].id);
await p.selectOption('#r3p select[data-koconsel="'+k2+'"]','FMC:90');await W(150);await p.click('#r3p [data-kocw="'+k2+':front"]');await W(150);
await p.click('#r3p [data-koa="pc:'+k2+'"]');await W(300);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[1],G=psFit.geo(run,r,'a'),g=ps3D.route(run,r);return{pc:run.pc,t:run.t,ca:run.ca,caw:run.caw,out:G.out,od:G.od,pts:run.pts,len:g&&g.len}});
ok('piece by piece from the flex 90: run is FMC with the 90 turned to the front',u.pc===1&&u.t==='FMC'&&u.ca==='90'&&u.caw==='front',u);
await ev(()=>{const r=ps3D.room(),run=r.runs[1];run.pcs=[{k:'s',L:24}];psEasy3D.pcApply(run,r);ps3D.save();ps3D.scene()});
u=await ev(()=>{const r=ps3D.room(),run=r.runs[1],G=psFit.geo(run,r,'a'),g=ps3D.route(run,r),a=g.pl[0][0],e=g.pl[g.pl.length-1][1];return{a,e,out:G.out,len:g.len}});
ok('a 24" straight goes out the front from the 90 outlet',Math.hypot(u.a[0]-u.out[0],u.a[1]-u.out[1],u.a[2]-u.out[2])<.01&&Math.abs(u.e[2]-u.out[2]-24)<.01&&Math.abs(u.len-24)<.05,u);
// close-up shows connector name and buttons
await ev(()=>{ps3D.select(ps3D.room().objs[0].id);psKO.zoomOpen(ps3D.room().objs[0],'top');psKO.K.k=ps3D.room().objs[0].kos[0].id;psKO.zoomOpen(ps3D.room().objs[0],'top')});await W(200);
u=await ev(()=>({t:document.getElementById('kozm').textContent,b:!!document.querySelector('#kozm [data-kocon],#kozm select[data-koconsel]')}));ok('close-up labels connectors and lets you pick one',/EMT compression/.test(u.t)&&/Flex 90°/.test(u.t)&&u.b,u.t.slice(0,200));
ok('no page errors',errs.length===0,errs);
if(SHOT){await ev(()=>{psKO.zoomClose();const r=ps3D.room(),A=r.objs[0];r.runs=[];A.kos[0].con={t:'LFMC',k:'90',w:'right'};A.kos[1].con={t:'FMC',k:'90',w:'front'};ps3D.select(A.id);psKO.K.o=A.id;psKO.K.k=A.kos[0].id;const V=ps3D.V;V.tgt.set(A.x-2,A.y+A.h+2,A.z+1);V.dist=30;V.yaw=-.5;V.pit=.45;ps3D.save();ps3D.scene();ps3D.side()});await W(400);await p.screenshot({path:SHOT})}
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
