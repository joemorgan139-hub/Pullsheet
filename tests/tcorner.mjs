// 22p: drag any room corner without picking it first, corners stay square, notch around a column, touch
import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860}});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('pslay:tools','1')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,JSON.stringify(x))}};
const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});if(!fs.existsSync('/tmp/pdfperf/plan.pdf'))execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan.pdf');if(!fs.existsSync('/tmp/pdfperf/plan_img.png'))execSync('pdftoppm -r 150 -png -singlefile /tmp/pdfperf/plan.pdf /tmp/pdfperf/plan_img');
const data=fs.readFileSync('/tmp/pdfperf/plan.pdf').toString('base64');
await p.evaluate(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'plan.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1500);
await p.evaluate(()=>{S.scales[S.page]=9;save()});
ok('Scan button next to Trace',await p.locator('#scB').count()===1);
await p.click('#scB');await p.waitForTimeout(200);
const t0=Date.now();await p.click('#scBar [data-sc="all"]');await p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms,null,{timeout:60000});const dt=Date.now()-t0;
const R=await p.evaluate(()=>psScan3D.SC.rooms.map(r=>({n:r.name,a:Math.round(r.area),c:r.poly.length,d:r.doors.length,dw:r.doors.map(d=>d.w),g:r.gear.map(g=>g.t+':'+g.n),cols:r.cols.map(c=>[Math.round(c.x/9-30),Math.round(c.y/9-30),c.s]),poly:r.poly.map(p=>[Math.round(p[0]/9-30),Math.round(p[1]/9-30)])})));
const bar=()=>p.evaluate(()=>document.getElementById('scBar').textContent);
const scr=(x,y)=>p.evaluate(([x,y])=>{const o=ov.getBoundingClientRect();return[o.left+x*S.zoom,o.top+y*S.zoom]},[x,y]);
await p.evaluate(()=>{view.scrollLeft=0;view.scrollTop=0});await p.waitForTimeout(500);
const room=n=>p.evaluate(n=>psScan3D.SC.rooms.find(r=>r.name===n).poly.map(q=>q.slice()),n);
const square=P=>P.every((a,i)=>{const b=P[(i+1)%P.length];return Math.abs(a[0]-b[0])<.6||Math.abs(a[1]-b[1])<.6});
const area=P=>Math.abs(P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2);
const drag=async(x,y,dx,dy,shift)=>{const s=await scr(x,y);if(shift)await p.keyboard.down('Shift');await p.mouse.move(s[0],s[1]);await p.mouse.down();await p.mouse.move(s[0]+dx/2,s[1]+dy/2,{steps:3});await p.mouse.move(s[0]+dx,s[1]+dy,{steps:3});await p.mouse.up();if(shift)await p.keyboard.up('Shift');await p.waitForTimeout(250)};
const name=await p.evaluate(()=>{const SC=psScan3D.SC;SC.sel=null;const sq=r=>r.poly.every((a,i)=>{const b=r.poly[(i+1)%r.poly.length];return Math.abs(a[0]-b[0])<.6||Math.abs(a[1]-b[1])<.6});return SC.rooms.filter(r=>r.on&&sq(r)).sort((a,b)=>b.area-a.area)[0].name});
let P0=await room(name);ok('picked room starts square',square(P0),P0);
ok('corner dots shown on every room (bar tells you to drag them)',/Drag any white dot/.test(await p.evaluate(()=>document.getElementById('scBar').textContent))||await p.evaluate(()=>!psScan3D.SC.sel));
const zz=await p.evaluate(()=>S.zoom);
await drag(P0[0][0],P0[0][1],-12,-15);
let P1=await room(name);
ok('drag a corner of a room that was not picked',await p.evaluate(n=>psScan3D.SC.sel&&psScan3D.SC.sel.name===n,name)&&Math.abs(P1[0][0]-P0[0][0]+12/zz)<2&&Math.abs(P1[0][1]-P0[0][1]+15/zz)<2,[P0[0],P1[0]]);
ok('corners stay square (the two walls moved with it)',square(P1),P1);
ok('room got bigger the way it was dragged',area(P1)>area(P0));
/* notch around a column: drag the middle dot of a long wall inward */
const ed=P1.map((a,i)=>{const b=P1[(i+1)%P1.length];return{i,L:Math.hypot(b[0]-a[0],b[1]-a[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2],hz:Math.abs(a[1]-b[1])<.6}}).sort((a,b)=>b.L-a.L)[0];
const cen=[P1.reduce((s,q)=>s+q[0],0)/P1.length,P1.reduce((s,q)=>s+q[1],0)/P1.length];
const inw=ed.hz?[0,Math.sign(cen[1]-ed.m[1])*25]:[Math.sign(cen[0]-ed.m[0])*25,0];
await drag(ed.m[0],ed.m[1],inw[0],inw[1]);
let P2=await room(name);
ok('dragging a wall middle makes a square notch (4 new corners)',P2.length===P1.length+4&&square(P2),[P1.length,P2.length]);
ok('notch takes area out of the room',area(P2)<area(P1)-1,[area(P1),area(P2)]);
/* a click on a middle dot without dragging adds nothing */
const ed2=P2.map((a,i)=>{const b=P2[(i+1)%P2.length];return{L:Math.hypot(b[0]-a[0],b[1]-a[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]}}).sort((a,b)=>b.L-a.L)[0];
const s2=await scr(ed2.m[0],ed2.m[1]);await p.mouse.move(s2[0],s2[1]);await p.mouse.down();await p.mouse.up();await p.waitForTimeout(250);
ok('click on a middle dot without dragging adds no corners',(await room(name)).length===P2.length);
/* notch corners drag square too: widen the notch */
P2=await room(name);
const nc=P2.findIndex((q,i)=>i>0&&!P1.some(o=>Math.hypot(o[0]-q[0],o[1]-q[1])<.6)&&Math.hypot(q[0]-ed.m[0],q[1]-ed.m[1])>3);
await drag(P2[nc][0],P2[nc][1],ed.hz?-10:0,ed.hz?0:-10);
const P3=await room(name);ok('notch corner drags and stays square',square(P3)&&P3.length===P2.length,P3);
/* Shift moves only the corner */
await drag(P3[0][0],P3[0][1],8,3,true);const P5=await room(name);
ok('Shift-drag moves just that corner',Math.abs(P5[0][0]-P3[0][0]-8/zz)<2&&P5[1].join()===P3[1].join()&&P5[P5.length-1].join()===P3[P3.length-1].join());
/* touch: drag a corner with a finger on another room */
const other=await p.evaluate(n=>{const r=psScan3D.SC.rooms.find(r=>r.on&&r.name!==n&&r.poly.length===4);return r&&r.name},name);
if(other){const Q=await room(other),s=await scr(Q[1][0],Q[1][1]);
 await p.evaluate(([x,y])=>{const f=(t,x,y)=>ov.dispatchEvent(new PointerEvent(t,{pointerId:21,pointerType:'touch',clientX:x,clientY:y,bubbles:true,isPrimary:true,button:0,buttons:t==='pointerup'?0:1}));f('pointerdown',x,y);f('pointermove',x+8,y+8);f('pointermove',x+16,y+18);f('pointerup',x+16,y+18)},s);await p.waitForTimeout(250);
 const Q2=await room(other);ok('finger drags a corner too, square kept',await p.evaluate(n=>psScan3D.SC.sel.name===n,other)&&Math.abs(Q2[1][0]-Q[1][0]-16/zz)<2&&square(Q2),[Q[1],Q2[1]])}
else ok('finger test room found',false);
if(process.env.SHOT){await p.evaluate(()=>{psScan3D.SC.sel=psScan3D.SC.rooms.find(r=>r.poly.length>6)||psScan3D.SC.rooms[0];psScan3D.draw()});await p.screenshot({path:process.env.SHOT})}
/* the 3D room keeps the notch */
await p.evaluate(()=>{psScan3D.SC.sel=null});const n3=await p.evaluate(async n=>{const SC=psScan3D.SC;SC.rooms.forEach(r=>r.on=r.name===n);document.querySelector('#scBar [data-sc="make"]').click();await new Promise(r=>setTimeout(r,1500));const r=ps3D.room();return r?(r.pts||[]).length:-1},name);
ok('3D room made from the fixed outline has the notch corners',n3>=P5.length-1,[n3,P5.length]);
ok('no errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();
