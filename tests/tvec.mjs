// 22u: drawn-line sheets read walls, doors, rooms and plugs from the page's own lines (psVec); scale check; notes not rooms (mouse + iPad touch)
import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});execSync('python3 '+new URL('./mk_vec.py',import.meta.url).pathname+' /tmp/pdfperf/vec.pdf');execSync('python3 '+new URL('./mk_vec.py',import.meta.url).pathname+' /tmp/pdfperf/vec_np.pdf noplugs');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
async function page(touch,sc,pdf){const c=await b.newContext(touch?{viewport:{width:1180,height:820},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:860}});
 await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('pslay:tools','1')});
 const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
 await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
 await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
 await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psScan3D&&window.psVec&&window.pdfjsLib,null,{timeout:30000});
 const data=fs.readFileSync(pdf||'/tmp/pdfperf/vec.pdf').toString('base64');
 await p.evaluate(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'plan.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1500);
 await p.evaluate(s=>{S.scales[S.page]=s;save()},sc||9);return{p,errs}}
const W=(p,t=150)=>p.waitForTimeout(t);
const done=p=>p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms&&!psScan3D.SC.busy,null,{timeout:120000});
const info=()=>{const SC=psScan3D.SC,K=SC.K,ft=v=>(v-270)/K;return{vec:SC.vec,rooms:SC.rooms.map(r=>{const xs=r.poly.map(p=>ft(p[0])),ys=r.poly.map(p=>ft(p[1]));let sl=0;r.poly.forEach((a,i)=>{const q=r.poly[(i+1)%r.poly.length],dx=Math.abs(q[0]-a[0]),dy=Math.abs(q[1]-a[1]);if(dx>K&&dy>K)sl=Math.max(sl,Math.hypot(dx,dy)/K)});return{n:r.name,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys),d:r.doors.length,sw:r.doors.filter(d=>d.sw===2).length,sl}}),plugs:SC.plugs.filter(q=>q.on!==false).map(q=>q.src),msg:document.getElementById('msg').textContent}};
/* ---------- mouse ---------- */
{const {p,errs}=await page(false);const ev=(f,a)=>p.evaluate(f,a);
 const t0=Date.now();await p.click('#scB');await W(p,200);await p.click('#scBar [data-sc="all"]');await done(p);const secs=(Date.now()-t0)/1000;
 const I=await ev(info);const nm=n=>I.rooms.find(r=>r.n===n);
 ok('drawn-line sheet uses the line reader',!!I.vec&&I.vec.cover>=.5,I.vec);
 ok('named rooms found on the real walls (OFFICE 101 is 0-30 x 0-20 ft)',['OFFICE 101','STORAGE 102','CLASSROOM 103','WORK ROOM 104','READING 105','MUSIC 106'].every(n=>nm(n))&&Math.abs(nm('OFFICE 101').x0)<1&&Math.abs(nm('OFFICE 101').x1-30)<1&&Math.abs(nm('OFFICE 101').y1-20)<1,I.rooms);
 ok('slanted outside wall stays one slanted edge (MUSIC 106)',nm('MUSIC 106')&&nm('MUSIC 106').sl>=20,nm('MUSIC 106'));
 ok('doors come from drawn swings',I.rooms.reduce((a,r)=>a+r.sw,0)>=6&&['OFFICE 101','STORAGE 102','CLASSROOM 103','WORK ROOM 104','READING 105','MUSIC 106'].every(n=>nm(n).d>=1),I.rooms);
 ok('notes box and stair are not rooms',I.rooms.every(r=>r.x0<101&&!/PROVIDE/i.test(r.n))&&!I.rooms.some(r=>r.x0>31&&r.x1<46&&r.y0>11&&r.y1<19),I.rooms);
 ok('7 plugs found by the line reader',I.plugs.length===7&&I.plugs.every(s=>s==='vec'),I.plugs);
 ok('fast (under 15 s here)',secs<15,secs);
 await p.click('#scBar [data-sc="make"]');await W(p,1500);
 const mk=await ev(()=>ps3D.rooms().reduce((a,r)=>a+r.objs.filter(o=>o.type==='recep').length,0));ok('Make 3D rooms puts all 7 receptacles in rooms',mk===7,mk);
 ok('no page errors (mouse)',errs.length===0,errs);await p.context().close()}
/* ---------- wrong scale: doors measure 72" ---------- */
{const {p,errs}=await page(false,4.5);await p.click('#scB');await W(p,200);await p.click('#scBar [data-sc="all"]');await done(p);
 const m=await p.evaluate(()=>document.getElementById('msg').textContent);ok('wrong sheet scale is called out',/Check the sheet scale/.test(m),m);
 ok('no page errors (scale)',errs.length===0,errs);await p.context().close()}
/* ---------- turned off: picture method ---------- */
{const {p,errs}=await page(false);await p.evaluate(()=>localStorage.setItem('psscan:vec','0'));await p.click('#scB');await W(p,200);await p.click('#scBar [data-sc="all"]');await done(p);
 ok('psscan:vec=0 keeps the picture method',await p.evaluate(()=>!psScan3D.SC.vec&&psScan3D.SC.rooms.length>=5));ok('no page errors (picture)',errs.length===0,errs);await p.context().close()}
/* ---------- drawn sheet with no plugs (lighting plan): no slow picture search ---------- */
{const {p,errs}=await page(false,9,'/tmp/pdfperf/vec_np.pdf');await p.evaluate(()=>{window.psScanDbg={}});const t0=Date.now();await p.click('#scB');await W(p,200);await p.click('#scBar [data-sc="all"]');await done(p);const secs=(Date.now()-t0)/1000;
 const r=await p.evaluate(()=>({pics:psScanDbg.pics,plugs:psScan3D.SC.plugs.length,vec:!!psScan3D.SC.vec}));ok('drawn sheet with no plugs: no picture search, no false plugs',r.vec&&r.pics===0&&r.plugs===0,{r,secs});
 ok('no page errors (no plugs)',errs.length===0,errs);await p.context().close()}
/* ---------- iPad touch ---------- */
{const {p,errs}=await page(true);const ev=(f,a)=>p.evaluate(f,a);
 const tap=async sel=>{for(let k=0;k<4;k++){try{await W(p,120);const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded({timeout:3000});const bb=await l.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await W(p,250);return}catch(e){if(k===3)throw new Error('tap '+sel+': '+e.message)}}};
 await tap('#scB');await tap('#scBar [data-sc="all"]');await done(p);const I=await ev(info);
 ok('iPad: line reader rooms and plugs',!!I.vec&&I.rooms.length>=7&&I.plugs.length===7,I);
 await tap('#scBar [data-sc="make"]');await W(p,1500);
 ok('iPad: 3D rooms made with doors',await ev(()=>ps3D.rooms().length>=7&&ps3D.rooms().filter(r=>r.doors.length).length>=6));
 ok('no page errors (touch)',errs.length===0,errs)}
await b.close();console.log('pass',pass,'fail',fail);
