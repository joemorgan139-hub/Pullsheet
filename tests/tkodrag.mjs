// beta09i: press and drag knockout rings on the gear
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
const ids=await ev(()=>{const rm=ps3D.newRoom('KO drag',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:300,y:96,name:'JB-1'});B.z=A.z;
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(A.x,A.y+A.h,A.z);V.dist=70;V.yaw=-.4;V.pit=.9;ps3D.select(A.id);return{A:A.id,B:B.id}});await W(300);
await p.click('#r3guide [data-easy="ko"]');await W(150);await p.click('#r3p [data-kof="top"]');await W(100);await p.selectOption('#r3p [data-kosz="new"]','1"');await p.click('#r3p [data-koa="add3"]');await W(150);
await p.click('#r3p [data-kof="left"]');await W(100);await p.click('#r3p [data-koa="add"]');await W(150);
// screen spot of a knockout, or of a face spot
const spot=(n,o2,v2)=>ev(([n,o2,v2])=>{const A=ps3D.room().objs[0],k=A.kos.find(x=>x.n===n),tb=k.f==='top'||k.f==='bottom',q=ps3D.facePt(A,k.f,o2==null?k.o:o2,tb?null:(v2==null?k.dn:v2),tb?(v2==null?k.d:v2):null),V=ps3D.V,c=document.getElementById('r3c'),b=c.getBoundingClientRect(),v=new V.T.Vector3(...q.p).project(V.cam);return[(v.x+1)/2*b.width+b.left,(1-v.y)/2*b.height+b.top]},[n,o2,v2]);
const st=()=>ev(()=>{const A=ps3D.room().objs[0],V=ps3D.V;return{kos:A.kos.map(k=>({n:k.n,o:k.o,d:k.d,dn:k.dn})),x:A.x,z:A.z,yaw:V.yaw,pit:V.pit,und:ps3D.UNDO.length,K:psKO.K.k&&A.kos.find(k=>k.id===psKO.K.k).n}});
const drag=async(a,b2,steps=8)=>{await p.mouse.move(a[0],a[1]);await p.mouse.down();for(let i=1;i<=steps;i++){await p.mouse.move(a[0]+(b2[0]-a[0])*i/steps,a[1]+(b2[1]-a[1])*i/steps);await W(20)}await p.mouse.up();await W(150)};
// tap on a ring picks it
await ev(()=>{psKO.K.k=null;ps3D.side()});let s0=await st();
let a=await spot('K2');await p.mouse.click(a[0],a[1]);await W(150);let s1=await st();
ok('tap a ring picks that knockout',s1.K==='K2'&&s1.und===s0.und&&s1.yaw===s0.yaw,s1);
// drag K1 toward the front of the panel top
s0=await st();const A0=await ev(()=>{const A=ps3D.room().objs[0];return{d:A.d,w:A.w}});
a=await spot('K1');let to=await spot('K1',null,A0.d-2);await drag(a,to);s1=await st();
const k1=s1.kos.find(k=>k.n==='K1'),k10=s0.kos.find(k=>k.n==='K1');
ok('drag K1 moves it across the top (snapped to 1/4")',k1.d>k10.d+2&&Math.abs(k1.d*4-Math.round(k1.d*4))<1e-9,{k1,k10});
ok('gear did not move and the view did not spin',s1.x===s0.x&&s1.z===s0.z&&s1.yaw===s0.yaw&&s1.pit===s0.pit,{s0,s1});
ok('one undo step for the drag',s1.und===s0.und+1,{a:s0.und,b:s1.und});
ok('K1 is picked after the drag',s1.K==='K1');
// drag K1 past the edge: stays on the face
a=await spot('K1');to=await spot('K1',-200,null);await drag(a,to);s1=await st();
const lim=await ev(()=>{const A=ps3D.room().objs[0];return A.w/2-psCE.locknut('1"')/2-.5});
ok('dragging past the edge keeps it on the face',s1.kos.find(k=>k.n==='K1').o>=-lim-.26,s1.kos[0]);
// drag K3 onto K2: blocked
s0=await st();const k2=s0.kos.find(k=>k.n==='K2');a=await spot('K3');to=await spot('K3',k2.o,k2.d);await drag(a,to,12);s1=await st();
const k3=s1.kos.find(k=>k.n==='K3'),ln=await ev(()=>psCE.locknut('1"'));
ok('cannot drag a knockout on top of another (locknuts stay clear)',Math.hypot(k3.o-k2.o,k3.d-k2.d)>=ln-1e-6,{k3,k2,ln});
// tied run follows the drag
await ev(()=>{const r=ps3D.room(),A=r.objs[0],k=A.kos.find(x=>x.n==='K2');const run={id:ps3D.uid(),a:A.id,b:r.objs[1].id,size:'1"',t:'EMT',wires:[]};psKO.toRun(run,k);r.runs.push(run);ps3D.save();ps3D.scene()});
a=await spot('K2');s0=await st();to=await spot('K2',s0.kos.find(k=>k.n==='K2').o,s0.kos.find(k=>k.n==='K2').d+3);await drag(a,to);
let u=await ev(()=>{const r=ps3D.room(),k=r.objs[0].kos.find(x=>x.n==='K2'),run=r.runs[0];return{k:[k.o,k.d],run:[run.ao,run.ad],ako:run.ako===k.id}});
ok('the run tied to K2 moves with it',u.ako&&u.k[0]===u.run[0]&&u.k[1]===u.run[1],u);
// undo puts it back
await ev(()=>ps3D.undo());await W(100);u=await ev(()=>{const k=ps3D.room().objs[0].kos.find(x=>x.n==='K2');return[k.o,k.d]});
ok('Undo puts K2 back',u[0]===s0.kos.find(k=>k.n==='K2').o&&u[1]===s0.kos.find(k=>k.n==='K2').d,u);
// side knockout: drag down changes the height
await ev(()=>{const A=ps3D.room().objs[0],V=ps3D.V;V.tgt.set(A.x-A.w/2,A.y+A.h-8,A.z);V.dist=60;V.yaw=-1.5;V.pit=.25;ps3D.select(A.id)});await W(200);
s0=await st();a=await spot('K4');to=await spot('K4',null,s0.kos.find(k=>k.n==='K4').dn+6);await drag(a,to);s1=await st();
ok('drag a side knockout down',s1.kos.find(k=>k.n==='K4').dn>s0.kos.find(k=>k.n==='K4').dn+3,[s0.kos[3],s1.kos[3]]);
// press away from rings still spins the view
s0=await st();await drag([300,600],[420,600]);s1=await st();ok('press away from rings still turns the view',s1.yaw!==s0.yaw);
ok('card tells how to move one',await ev(()=>/drag it/.test(document.getElementById('r3p').textContent)));
ok('no page errors',errs.length===0,errs);
if(SHOT){await ev(()=>{const A=ps3D.room().objs[0],V=ps3D.V;V.tgt.set(A.x,A.y+A.h,A.z);V.dist=70;V.yaw=-.4;V.pit=.9;psKO.K.o=A.id;psKO.K.k=null;psKO.K.f="top";ps3D.select(A.id)});await W(150);await p.click('#r3p [data-kof="top"]');await W(150);
 a=await spot('K3');await p.mouse.move(a[0],a[1]);await p.mouse.down();const t2=await spot('K3',null,8);for(let i=1;i<=6;i++){await p.mouse.move(a[0]+(t2[0]-a[0])*i/6,a[1]+(t2[1]-a[1])*i/6);await W(30)}await W(300);await p.screenshot({path:SHOT});await p.mouse.up()}
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
