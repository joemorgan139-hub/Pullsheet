// beta09t: devices in the wall (flush) as well as on it
import {chromium} from 'playwright-core';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';const SHOT=process.argv[3];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1180,height:820},deviceScaleFactor:1,hasTouch:true,isMobile:true});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&window.psKO,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
const ids=await ev(()=>{const rm=ps3D.newRoom('Bend room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:220,y:84,name:'JB-1'});B.z=A.z;
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(140,85,30);V.dist=280;V.yaw=-.3;V.pit=.2;ps3D.select(A.id);return{A:A.id,B:B.id}});await W(300);
const scr=id=>ev(id=>{const V=ps3D.V,T=V.T,o=ps3D.obj(id),cv=document.getElementById('r3c'),bb=cv.getBoundingClientRect(),v=new T.Vector3(o.x,o.y+o.h/2,o.z).project(V.cam);return[(v.x+1)/2*bb.width+bb.left,(1-v.y)/2*bb.height+bb.top]},id);
const tap=async sel=>{for(let k=0;k<4;k++){try{await W(120);const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded({timeout:3000});const bb=await l.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await W(250);return}catch(e){if(k===3)throw new Error('tap '+sel+': '+e.message.split('\n')[0])}}};
const fill=async(sel,v)=>{await p.locator(sel).first().fill(v);await p.locator(sel).first().dispatchEvent('change');await W(150)};
const rc=await ev(()=>{const r=ps3D.room();ps3D.addObj('recep');const o=r.objs[r.objs.length-1];o.x=120;o.z=4;ps3D.wallSnap(o,r);ps3D.save();ps3D.select(o.id);ps3D.side();return{id:o.id,z:o.z,d:o.d,rot:o.rot}});await W(500);
ok('receptacle starts on the wall surface',Math.abs(rc.z-rc.d/2)<.01,rc);
ok('Mounting row shows On the wall / In the wall',await ev(()=>!!document.querySelector('#r3p .flmt [data-flmt="1"]')&&document.querySelector('#r3p .flmt [data-flmt="0"]').classList.contains('on')));
await tap('#r3p [data-flmt="1"]');await W(300);
let u=await ev(id=>{const o=ps3D.obj(id);return{z:o.z,d:o.d,fl:o.fl,on:document.querySelector('#r3p .flmt [data-flmt="1"]').classList.contains('on'),bad:ps3D.check(ps3D.room()).filter(x=>x.id===id&&x.st==='bad').map(x=>x.t)}},rc.id);
ok('In the wall: face flush on the wall line, box behind it',u.fl===1&&Math.abs(u.z+u.d/2)<.01&&u.on,u);
ok('no "outside the room" flag for a flush device',u.bad.length===0,u.bad);
await ev(id=>{const o=ps3D.obj(id);o.x+=24;ps3D.wallSnap(o,ps3D.room());ps3D.save()},rc.id);
ok('stays flush when moved along the wall',await ev(id=>{const o=ps3D.obj(id);return Math.abs(o.z+o.d/2)<.01},rc.id));
ok('Undo goes back to on the wall',await ev(id=>{ps3D.undo();const o=ps3D.obj(id);return !o.fl&&Math.abs(o.z-o.d/2)<.01},rc.id));
await ev(id=>{ps3D.redo();ps3D.select(id)},rc.id);await W(300);
// a pipe from the flush box's top runs to LP-1
u=await ev(([id,A])=>{const r=ps3D.room(),run={id:ps3D.uid(),a:id,b:A,af:'top',bf:'top',size:'3/4"',t:'EMT',wires:[],rt:'direct',pts:[]};r.runs.push(run);ps3D.save();const g=ps3D.route(run,r);return{ok:!!g&&g.pts.length>=2,start:g&&g.pts[0]}},[rc.id,ids.A]);
ok('pipe from the top of the flush box starts inside the wall',u.ok&&u.start[2]<0,u);
// a flush panel; a ceiling light cannot be flush
u=await ev(A=>{const o=ps3D.obj(A);ps3D.select(A);return psFlush.CAN('panel')&&psFlush.CAN('sw')&&psFlush.CAN('jbox')&&!psFlush.CAN('light')&&!psFlush.CAN('swbd')},ids.A);ok('panels, switches and boxes can be flush; lights and switchboards cannot',u);
await W(400);await tap('#r3p [data-flmt="1"]');await W(300);
u=await ev(A=>{const o=ps3D.obj(A);return{fl:o.fl,z:o.z,d:o.d,ws:ps3D.check(ps3D.room()).filter(x=>x.id===A&&/outside/.test(x.t)).length}},ids.A);ok('flush panel: recessed, working space still checked, not flagged outside',u.fl===1&&Math.abs(u.z+u.d/2)<.01&&u.ws===0,u);
if(SHOT)await p.screenshot({path:SHOT});
// an item in the middle of the room cannot go in the wall
u=await ev(()=>{const r=ps3D.room();ps3D.addObj('jbox');const o=r.objs[r.objs.length-1];o.x=100;o.z=60;ps3D.save();ps3D.select(o.id);ps3D.side();return o.id});await W(500);
await tap('#r3p [data-flmt="1"]');await W(300);
ok('away from a wall: asks to move it to a wall first',await ev(id=>!ps3D.obj(id).fl&&/Move it against a wall/.test(document.body.textContent),u));
ok('no page errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
