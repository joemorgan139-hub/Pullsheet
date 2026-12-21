// beta09o: automatic 30/45 offsets, pipes cannot overlap
import {chromium} from 'playwright-core';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';const SHOT=process.argv[3];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1180,height:820},deviceScaleFactor:SHOT?2:1,hasTouch:true});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&window.psKO,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,600))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
await ev(()=>{localStorage.removeItem('ps3d:ofs');const rm=ps3D.newRoom('Offset room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('jbox',{x:60,y:60,name:'JB-1'}),B=add('jbox',{x:200,y:60,name:'JB-2'});B.z=A.z;ps3D.view('3d');const V=ps3D.V;V.tgt.set(130,70,20);V.dist=200;V.yaw=-.2;V.pit=.25;ps3D.save()});await W(300);
ok('offsets default to Auto 30°/45°',await ev(()=>psOfs.mode()==='auto'));
// a drawn run with a 4" jog and a 12" jog
const mk=(id,jog,ofs)=>ev(([id,jog,ofs])=>{const r=ps3D.room(),A=r.objs[0],B=r.objs[1],y=A.y+A.h/2,z=A.z;const run={id,a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',af:'right',ao:0,pts:[[A.x+A.w/2+30,y,z],[A.x+A.w/2+30,y+jog,z],[B.x-B.w/2-30,y+jog,z]]};if(ofs)run.ofs=ofs;r.runs.push(run);ps3D.save();const g=ps3D.route(run,r);return{degs:(g.degs||[]).map(d=>Math.round(d)),bends:g.bends}},[id,jog,ofs]);
let u=await mk('S0',4,null);ok('old runs (no setting) keep square 90s',u.degs.every(d=>d===90),u);
await ev(()=>{ps3D.room().runs=[];ps3D.save()});
u=await mk('S1',4,'auto');ok('Auto: a 4" jog is bent with two 30s',u.degs.filter(d=>d===30).length===2&&!u.degs.includes(90),u);
u=await ev(()=>{const r=ps3D.room();return psBendList.list(r.runs.find(x=>x.id==='S1'),r).rows.map(x=>({k:x.k,h:x.h,deg:x.deg}))});ok('bend list calls it an offset with its height',u.some(x=>x.k==='offset'&&Math.abs(x.h-4)<.3),u);
await ev(()=>{ps3D.room().runs=[];ps3D.save()});
u=await mk('S2',12,'auto');ok('Auto: a 12" jog uses two 45s',u.degs.filter(d=>d===45).length===2,u);
await ev(()=>{ps3D.room().runs=[];ps3D.save()});
u=await mk('S3',12,'30');ok('30° chosen: a 12" jog uses two 30s',u.degs.filter(d=>d===30).length===2,u);
await ev(()=>{ps3D.room().runs=[];ps3D.save()});
u=await mk('S4',36,'auto');ok('Auto: a 36" jog stays 90s',u.degs.every(d=>d===90),u);
// buttons in the bend list
await ev(()=>{ps3D.room().runs=[];ps3D.save()});await mk('S5',6,'auto');await ev(()=>ps3D.select('S5'));await W(250);
u=await ev(()=>[...document.querySelectorAll('#r3p [data-ofs]')].map(b=>b.dataset.ofs+(b.classList.contains('on')?'*':'')));ok('bend list has Offsets: Auto / 30 / 45 / 90s',u.join()==='auto*,30,45,90',u);
await p.tap('#r3p [data-ofs="45"]');await W(250);u=await ev(()=>{const r=ps3D.room(),x=r.runs[0];return{o:x.ofs,degs:ps3D.route(x,r).degs.map(Math.round)}});ok('tap 45°: that run re-bends with 45s',u.o==='45'&&u.degs.filter(d=>d===45).length===2,u);
await p.tap('#r3p [data-ofs="90"]');await W(250);u=await ev(()=>{const r=ps3D.room(),x=r.runs[0];return{o:x.ofs,degs:ps3D.route(x,r).degs.map(Math.round)}});ok('tap 90s only: back to square',!u.o&&u.degs.every(d=>d===90),u);
await ev(()=>localStorage.setItem('ps3d:ofs','auto'));
// overlap
await ev(()=>{const r=ps3D.room(),A=r.objs[0],B=r.objs[1],y=A.y+A.h/2,z=A.z;r.runs=[{id:'X1',a:A.id,b:B.id,size:'3/4"',t:'EMT',wires:[],rt:'direct',af:'right',bf:'left',ao:0,bo:0,pts:[[A.x+A.w/2+30,y,z],[B.x-B.w/2-30,y,z]]},
 {id:'X2',a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',af:'top',ao:0,pts:[[A.x,A.y+A.h+10,z],[A.x+70,A.y+A.h+10,z],[A.x+70,y-30,z]]}];ps3D.save();ps3D.select(null);ps3D.scene()});await W(400);
u=await ev(()=>({o:psOfs.overlaps(ps3D.room()).map(x=>x.a+'/'+x.b),lab:[...document.querySelectorAll('.ovlab')].map(x=>x.textContent)}));
ok('a pipe crossing another is found and tagged in red',u.o.length===1&&u.lab.length===1&&/hits/.test(u.lab[0]),u);
await ev(()=>ps3D.select('X1'));await W(250);ok('its bend list warns it runs into the other pipe',await ev(()=>/runs into/.test(document.getElementById('r3p').textContent)));
await ev(()=>{const r=ps3D.room();r.runs=r.runs.filter(x=>x.id!=='X2');ps3D.save();ps3D.scene()});await W(200);
ok('no tag when nothing touches',await ev(()=>psOfs.overlaps(ps3D.room()).length===0&&!document.querySelector('.ovlab')));
// a pull stops short of another pipe
u=await ev(()=>{const r=ps3D.room(),A=r.objs[0],t={id:'T',a:A.id,size:'3/4"',t:'EMT'},L=[A.x+70,A.y+A.h/2+40,A.z];return psNoHit(L,[0,-1,0],80,t)});
ok('pulling down into a pipe stops just above it',u&&u.len>35&&u.len<40&&u.who&&u.who.id==='X1',u);
u=await ev(()=>{const r=ps3D.room(),A=r.objs[0],t={id:'T',a:A.id,size:'3/4"',t:'EMT'};return psNoHit([A.x+70,A.y+A.h/2+40,A.z],[0,1,0],30,t)});ok('pulling away is clear',u===null,u);
// landing picks a way that doesn't hit a pipe
u=await ev(()=>{const r=ps3D.room(),A=r.objs[0],B=r.objs[1],t={id:'T',a:A.id,size:'3/4"',t:'EMT'},y=A.y+A.h/2,z=A.z,L=[A.x+40,y+30,z],E={p:[A.x+40+60,y-30,z],d:[0,1,0]};
 const P1=[L,[L[0]+60,L[1],L[2]],[L[0]+60,y-24,z]],P2=[L,[L[0],y-24,z],[L[0]+60,y-24,z]];return{a:psHitPath(P1,t),b:psHitPath(P2,t)}});
ok('path check counts the pipe a way runs into',u.a===1&&u.b===1,u);
if(SHOT){await ev(()=>{const r=ps3D.room(),A=r.objs[0],B=r.objs[1],y=A.y+A.h/2,z=A.z;r.runs=[{id:'S9',a:A.id,b:B.id,size:'3/4"',t:'EMT',wires:[],rt:'direct',af:'right',bf:'left',ao:0,bo:0,ofs:'auto',pts:[[A.x+A.w/2+30,y,z],[A.x+A.w/2+30,y+6,z],[B.x-B.w/2-30,y+6,z]]},{id:'X2',a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',af:'top',ao:0,pts:[[A.x,A.y+A.h+10,z],[A.x+70,A.y+A.h+10,z],[A.x+70,y-30,z]]}];ps3D.save();ps3D.select('S9');const V=ps3D.V;V.tgt.set(130,70,20);V.dist=170;V.yaw=-.15;V.pit=.2;ps3D.scene()});await W(500);await p.screenshot({path:SHOT})}
ok('no page errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
