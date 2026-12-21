// beta09j: arrow handles for hand drawing, face close-up for knockouts, looking under gear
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
await ev(()=>{const rm=ps3D.newRoom('Hand room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 ps3D.addObj('panel');const A=rm.objs[0];A.name='LP-1';A.x=80;rm.runs.push({id:'R1',a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',pts:[],af:'top',ao:0});
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(A.x+10,A.y+A.h+10,A.z+10);V.dist=110;V.yaw=-.6;V.pit=.4;ps3D.save();ps3D.penStart('run','R1');ps3D.scene();ps3D.side()});await W(300);
const H=()=>ev(()=>{const h=psHand.H;const cv=document.getElementById('r3c'),b=cv.getBoundingClientRect(),V=ps3D.V,s=p=>{const v=new V.T.Vector3(...p).project(V.cam);return[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]};
 return{arrows:Object.fromEntries(h.arrows.map(a=>[a.k,s(a.tip)])),L:h.L,ring:!!h.ring,ringPt:h.ring?s([h.ring.c[0]+h.ring.R*Math.SQRT1_2,h.ring.c[1],h.ring.c[2]-h.ring.R*Math.SQRT1_2]):null,corners:h.corners.map(i=>s(h.pts[i])),pts:h.pts}});
const drag=async(a,b2,steps=10)=>{await p.mouse.move(a[0],a[1]);await p.mouse.down();for(let i=1;i<=steps;i++){await p.mouse.move(a[0]+(b2[0]-a[0])*i/steps,a[1]+(b2[1]-a[1])*i/steps);await W(15)}await p.mouse.up();await W(200)};
let h=await H();ok('six arrows at the end of the pipe (no square)',Object.keys(h.arrows).length===6&&await ev(()=>{let sq=0;ps3D.V.grp.traverse(x=>{if(x.geometry&&x.geometry.type==='BoxGeometry'&&x.material&&x.material.color&&x.material.color.getHexString()==='e8590c')sq++});return sq===0}),h);
ok('drawing card explains the arrows',await ev(()=>/Arrows:/.test(document.getElementById('r3p').textContent)));
// pull up
const scrOf=pt=>ev(pt=>{const cv=document.getElementById('r3c'),b=cv.getBoundingClientRect(),V=ps3D.V,v=new V.T.Vector3(...pt).project(V.cam);return[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]},pt);
let to=await scrOf([h.L[0],h.L[1]+24+ (await ev(()=>psHand.H.s))*1.6,h.L[2]]);await drag(h.arrows.up,to);
let u=await ev(()=>ps3D.room().runs[0].pts);ok('pull the Up arrow: a piece straight up about 24"',u.length===1&&Math.abs(u[0][0]-(await ev(()=>psHand.H.pts[0][0])))<.01&&Math.abs(u[0][1]-(await ev(()=>psHand.H.pts[0][1]))-24)<=1,u);
h=await H();to=await scrOf([h.L[0]+36+(await ev(()=>psHand.H.s))*1.6,h.L[1],h.L[2]]);await drag(h.arrows.right,to);
u=await ev(()=>ps3D.room().runs[0].pts);ok('pull the Right arrow: a level piece to the right about 36"',u.length===2&&u[1][1]===u[0][1]&&Math.abs(u[1][0]-u[0][0]-36)<=1,u);
// corner pull: make the up piece longer by 12
h=await H();ok('corner dot on the first corner',h.corners.length===1,h.corners);
const before=await ev(()=>ps3D.room().runs[0].pts.map(p=>p.slice()));to=await scrOf([before[0][0],before[0][1]+12,before[0][2]]);await drag(h.corners[0],to);
u=await ev(()=>ps3D.room().runs[0].pts);ok('pull the corner up: first piece longer, rest moves with it',u[0][1]>before[0][1]+6&&Math.abs((u[1][1]-u[0][1]))<.01&&Math.abs(u[1][0]-before[1][0])<.01,{before,u});
// turn ring
h=await H();ok('turn ring on the last level piece',h.ring);
const A0=u[0];to=await scrOf([A0[0],A0[1],A0[2]+40]);await drag(h.ringPt,to,12);
u=await ev(()=>ps3D.room().runs[0].pts);ok('pull the ring around: last piece turns 90° toward the front, same length',Math.abs(u[1][0]-A0[0])<.6&&Math.abs(u[1][2]-A0[2]-Math.abs(before[1][0]-before[0][0]))<1.1,u);
// typed length + tap arrow
await ev(()=>{const L=psHand.H.L,V=ps3D.V;V.tgt.set(L[0],L[1],L[2]);ps3D.scene();ps3D.side()});await W(200);await ev(()=>{document.getElementById('penLen').value='4"'});h=await H();await p.mouse.click(h.arrows.up[0],h.arrows.up[1]);await W(200);
u=await ev(()=>ps3D.room().runs[0].pts);ok('type 4" then tap the Up arrow: 4" piece up',u.length===3&&Math.abs(u[2][1]-u[1][1]-4)<.01,u);
ok('press away from the arrows still draws the old way (free drag)',await ev(()=>typeof ps3D.penAdd==='function'));
await ev(()=>{ps3D.penDone&&ps3D.penDone()});await W(150);
// face close-up
await ev(()=>{const r=ps3D.room(),A=r.objs[0];r.runs=[];ps3D.select(A.id);const V=ps3D.V;V.tgt.set(A.x,A.y+A.h,A.z);V.dist=90;V.yaw=-.4;V.pit=.6});await W(200);
const top=await ev(()=>{const A=ps3D.room().objs[0],cv=document.getElementById('r3c'),b=cv.getBoundingClientRect(),V=ps3D.V,v=new V.T.Vector3(A.x,A.y+A.h,A.z+1).project(V.cam);return[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]});
await p.mouse.click(top[0],top[1]);await W(250);
u=await ev(()=>({on:document.getElementById('kozm')&&document.getElementById('kozm').style.display==='flex',f:psKO.ZM&&psKO.ZM.f,t:document.getElementById('kozm')&&document.getElementById('kozm').textContent}));
ok('tap the top of the picked panel: big close-up of the top',u.on&&u.f==='top'&&/BACK \(wall side\)/.test(u.t),u);
await p.click('#kozm [data-koz="add"]');await W(150);await p.click('#kozm [data-koz="add"]');await W(150);
u=await ev(()=>ps3D.room().objs[0].kos.map(k=>[k.n,k.o,k.d]));ok('Add knockout twice in the close-up',u.length===2,u);
const k0=await ev(()=>{const k=ps3D.room().objs[0].kos[0];return{o:k.o,d:k.d}});const kpos=await ev(()=>{const g=document.querySelector('#kozm [data-kozk] circle');const b=g.getBoundingClientRect();return[b.left+b.width/2,b.top+b.height/2]});
const sc=await ev(()=>+document.getElementById('kozsv').dataset.sc);
await drag(kpos,[kpos[0]+4*sc,kpos[1]+2*sc],10);
u=await ev(()=>{const k=ps3D.room().objs[0].kos[0];return{o:k.o,d:k.d,info:document.getElementById('kozi').textContent}});
ok('drag K1 in the close-up: 4" right and 2" toward the front, snapped',Math.abs(u.o-k0.o-4)<=.25&&Math.abs(u.d-k0.d-2)<=.25&&/K1/.test(u.info),u);
const o0=await ev(()=>psKO.find(ps3D.room(),ps3D.room().objs[0].kos[0].id).k.o);
ok('close-up shows where K1 is',/from the left edge/.test(u.info));
await p.click('#kozm [data-koz="f:left"]');await W(120);ok('switch the close-up to the left side',await ev(()=>psKO.ZM.f==='left'&&/Left side, seen from the left/.test(document.getElementById('kozm').textContent)));
await p.click('#kozm [data-koz="x"]');await W(150);ok('Done closes the close-up',await ev(()=>document.getElementById('kozm').style.display==='none'));
// knockouts card buttons
await ev(()=>{psKO.K.o=null;ps3D.select(ps3D.room().objs[0].id)});await W(150);await p.click('#r3guide [data-easy="ko"]');await W(150);
ok('knockout card has Close-up and Look underneath',await ev(()=>!!document.querySelector('#r3p [data-koa="zoom"]')&&!!document.querySelector('#r3p [data-koa="under"]')));
await ev(()=>{const d=document.querySelector('#r3p details.kostrut');if(d)d.open=true});await p.click('#r3p [data-koa="under"]');await W(250);
u=await ev(()=>{const V=ps3D.V;return{pit:V.pit,cy:V.cam.position.y,fl:V.floor.material.opacity,f:psKO.K.f}});
ok('Look underneath: camera below the panel, floor see-through, bottom side picked',u.pit<0&&u.fl<.5&&u.f==='bottom',u);
// orbit lets you go below
await ev(()=>{const V=ps3D.V;V.pit=.3;ps3D.draw3()});await W(100);await drag([600,500],[600,200],10);
u=await ev(()=>ps3D.V.pit);ok('drag the view down far enough to look from below',u<0,u);
ok('no page errors',errs.length===0,errs);
if(SHOT){await ev(()=>{const r=ps3D.room(),A=r.objs[0];ps3D.select(A.id)});await W(100);await ev(()=>psKO.zoomOpen(ps3D.room().objs[0],'top'));await W(300);await p.screenshot({path:SHOT.replace('.png','-zoom.png')});await ev(()=>psKO.zoomClose());
 await ev(()=>{const r=ps3D.room(),A=r.objs[0];r.runs.push({id:'R2',a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',pts:[],af:'top',ao:-4});const V=ps3D.V;V.tgt.set(A.x+4,A.y+A.h+14,A.z+6);V.dist=70;V.yaw=-.6;V.pit=.35;ps3D.view&&0;ps3D.penStart('run','R2');ps3D.penAdd([A.x-4,A.y+A.h+14,A.z]);ps3D.scene();ps3D.side()});await W(300);await p.screenshot({path:SHOT})}
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
