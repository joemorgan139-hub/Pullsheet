// screenshots of the 3D screen at iPad size: node shots.mjs page.html prefix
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
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&psEasy3D.plans,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
const pre=process.argv[3]||'/tmp/shots/x';
await ev(()=>{const rm=ps3D.newRoom('Electrical room',300,180,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:200,y:40,name:'JB-1'}),T=add('xfmr',{x:140,z:120,name:'T-1'});A.z=B.z;
 const run={id:ps3D.uid(),a:A.id,b:B.id,size:'3/4"',t:'EMT',wires:[]};rm.runs.push(run);psNewRun(run,rm);ps3D.SEL=null;ps3D.view('3d');const V=ps3D.V;V.tgt.set(130,40,40);V.dist=320;V.yaw=-.4;V.pit=.35;ps3D.scene();ps3D.side()});
await W(500);await p.screenshot({path:pre+'1-start.png'});
await ev(()=>ps3D.select(ps3D.room().runs[0].id));await W(400);await p.screenshot({path:pre+'2-run.png'});
await ev(()=>ps3D.select(ps3D.room().objs[0].id));await W(400);await p.screenshot({path:pre+'3-panel.png'});
await ev(()=>{ps3D.SEL=null;ps3D.scene();ps3D.side()});await p.click('#r3v [data-r3a="run"]');await W(300);await p.screenshot({path:pre+'4-tool.png'});
await p.keyboard.press('Escape');await ev(()=>{ps3D.TOOL=null;ps3D.PICK=null;ps3D.SEL=null;ps3D.scene();ps3D.side()});await W(200);const mb=await p.$('#r3v [data-easy="menu"]');if(mb&&await mb.isVisible()){await mb.click();await W(300);await p.screenshot({path:pre+'5-menu.png'});await mb.click();await W(150)}
const eq=await p.$('#r3v [data-easy="eq"]');if(eq&&await eq.isVisible()){await eq.click();await W(300);await p.screenshot({path:pre+'6-equip.png'})}
console.log('errs',errs);await b.close();
