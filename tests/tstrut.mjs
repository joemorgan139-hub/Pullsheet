// beta09i: wall strut behind gear, knockouts set so the pipe lands on the strut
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
await ev(()=>{const rm=ps3D.newRoom('Strut room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 ps3D.addObj('panel');const A=rm.objs[0];A.name='LP-1';A.x=80;ps3D.addObj('jbox');const B=rm.objs[1];B.x=300;B.y=96;B.z=A.z;
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(A.x,A.y+A.h+20,A.z);V.dist=140;V.yaw=-.5;V.pit=.35;ps3D.select(A.id)});await W(300);
await p.click('#r3guide [data-easy="ko"]');await W(150);
let u=await ev(()=>{const r=ps3D.room(),A=r.objs[0];return{g:psKO.wallGap(A,r),z:A.z,d:A.d}});ok('panel sits flat on the wall (gap 0)',u.g!=null&&Math.abs(u.g)<.01,u);
ok('card offers strut on the wall',await ev(()=>/Strut on the wall/.test(document.getElementById('r3p').textContent)&&!!document.querySelector('#r3p [data-kost="thick"]')));
await p.click('#r3p [data-kof="top"]');await W(80);await p.selectOption('#r3p [data-kosz="new"]','3/4"');await p.click('#r3p [data-koa="add"]');await W(120);
const d0=await ev(()=>ps3D.room().objs[0].kos[0].d);
await p.evaluate(()=>{const d=document.querySelector('#r3p details.kostrut');if(d)d.open=true});await p.click('#r3p [data-kost="thick"]');await W(150);
u=await ev(()=>{const A=ps3D.room().objs[0];return{wst:A.wst,d:A.kos[0].d}});
ok('1-5/8" strut: 3/4" knockout moves to 1-5/8 + OD/2 from the back (2-1/8")',u.wst==='thick'&&u.d!==d0&&Math.abs(u.d-(1.625+.922/2))<=.125,{u,d0});
await p.selectOption('#r3p [data-kosz="new"]','2"');await p.click('#r3p [data-koa="add"]');await W(120);
u=await ev(()=>ps3D.room().objs[0].kos.map(k=>[k.size,k.d]));
ok('new 2" knockout lands at 1-5/8 + 2.197/2 (about 2-3/4") from the back',Math.abs(u[1][1]-(1.625+2.197/2))<=.125,u);
await p.click('#r3p [data-kost="thin"]');await W(150);
u=await ev(()=>ps3D.room().objs[0].kos.map(k=>k.d));
ok('7/8" strut: both move in (3/4" 1-1/4"+, 2" about 2")',Math.abs(u[0]-(.875+.461))<=.13&&Math.abs(u[1]-(.875+1.0985))<=.13,u);
// strut on the wall
await p.click('#r3p [data-koa="strut"]');await W(200);
u=await ev(()=>{const r=ps3D.room(),A=r.objs[0],S=r.objs.filter(q=>q.wsof===A.id);return{n:S.length,s:S.map(q=>({y:q.y,z:q.z,d:q.d,w:q.w,rot:q.rot,mt:q.mt,type:q.type})),top:A.y+A.h,az:A.z,ad:A.d,h:r.h}});
ok('strut pieces put on the wall above the panel, 7/8" deep, against the wall',u.n>=1&&u.s.every(q=>q.type==='rack'&&q.mt==='wall'&&q.d===.875&&Math.abs(q.z-.875/2)<.01&&q.y>=u.top+11&&q.y<=u.h)&&u.s[0].y===u.top+12,u);
ok('first strut within 3 ft of the panel (358.30)',u.s[0].y-u.top<=36,u.s[0]);
// pipe touches the strut face: conduit centerline from wall = strut depth + OD/2
await ev(()=>{const r=ps3D.room(),A=r.objs[0],k=A.kos[0];const run={id:ps3D.uid(),a:A.id,b:r.objs[1].id,size:'3/4"',t:'EMT',wires:[]};psKO.toRun(run,k);r.runs.push(run);ps3D.save();ps3D.scene()});
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],A=r.objs[0],q=ps3D.facePt(A,run.af,run.ao,null,run.ad);return{zc:q.p[2],need:.875+.922/2}});
ok('run starts where the pipe touches the strut face',Math.abs(u.zc-u.need)<=.13,u);
await p.click('#r3p [data-kost="thick"]');await W(200);
u=await ev(()=>{const r=ps3D.room(),A=r.objs[0],S=r.objs.filter(q=>q.wsof===A.id),run=r.runs[0];return{d:S.map(q=>q.d),ad:run.ad,kd:A.kos[0].d}});
ok('switching to 1-5/8" redoes the strut and the run follows',u.d.every(x=>x===1.625)&&u.ad===u.kd&&Math.abs(u.kd-(1.625+.461))<=.13,u);
// gear set off the wall: knockouts account for the gap
await ev(()=>{const r=ps3D.room(),A=r.objs[0];A.z+=.5;ps3D.save()});await ev(()=>ps3D.side());await W(100);
u=await ev(()=>{const r=ps3D.room(),A=r.objs[0];return{g:psKO.wallGap(A,r),off:psKO.strutOff(A,r,A.kos[0])}});
ok('gear moved 1/2" off the wall: warns the pipe won\'t touch',Math.abs(u.g-.5)<.01&&u.off&&/won.t touch the strut/.test(await ev(()=>document.getElementById('r3p').textContent)),u);
await p.click('#r3p [data-kost="thick"]');await W(150);
u=await ev(()=>{const r=ps3D.room(),A=r.objs[0];return{d:A.kos[0].d,off:psKO.strutOff(A,r,A.kos[0])}});
ok('tapping the size again lines them up (1/2" less from the back)',!u.off&&Math.abs(u.d-(1.625+.461-.5))<=.13,u);
// take it off, undo
await p.click('#r3p [data-koa="strutx"]');await W(150);ok('Take it off removes the wall strut',await ev(()=>!ps3D.room().objs.some(q=>q.wsof)));
await ev(()=>ps3D.undo());await W(100);ok('Undo puts it back',await ev(()=>ps3D.room().objs.some(q=>q.wsof)));
ok('material list counts the wall strut',await ev(()=>{const m=ps3D.mats(ps3D.room());return /strut/i.test(JSON.stringify(m))}));
await ev(()=>{const r=ps3D.room();r.objs.push({id:'free',type:'panel',name:'Free',w:20,d:6,h:40,y:30,x:180,z:120,rot:0,v:0,a:'',cond:'auto'});ps3D.select('free')});await W(100);
await p.click('#r3guide [data-easy="ko"]');await W(150);ok('gear in the middle of the room: says no wall',/No wall right behind/.test(await ev(()=>document.getElementById('r3p').textContent)));
ok('no page errors',errs.length===0,errs);
if(SHOT){await ev(()=>{const r=ps3D.room();r.objs=r.objs.filter(o=>o.id!=='free');const A=r.objs[0],V=ps3D.V;V.tgt.set(A.x,A.y+A.h+14,A.z+6);V.dist=95;V.yaw=-.55;V.pit=.3;ps3D.select(A.id)});await W(150);await p.click('#r3guide [data-easy="ko"]');await W(400);await p.screenshot({path:SHOT})}
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
