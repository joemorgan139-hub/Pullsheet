// 22t: slanted walls stay slanted, receptacles on a slanted wall land in the 3D rooms, doors show as doors (mouse + iPad touch)
import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});execSync('python3 '+new URL('./mk_angle.py',import.meta.url).pathname+' /tmp/pdfperf/angle.pdf');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
async function page(touch){const c=await b.newContext(touch?{viewport:{width:1180,height:820},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:860}});
 await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('pslay:tools','1')});
 const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
 await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
 await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
 await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psScan3D&&window.psFloor&&window.pdfjsLib,null,{timeout:30000});
 const data=fs.readFileSync('/tmp/pdfperf/angle.pdf').toString('base64');
 await p.evaluate(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'plan.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1500);
 await p.evaluate(()=>{S.scales[S.page]=9;save()});return{p,errs}}
const W=(p,t=150)=>p.waitForTimeout(t);
/* the slanted east wall runs (50,0)->(62,40) ft = 12 ft across in 40 ft down */
const slantInfo=()=>{const SC=psScan3D.SC,K=SC.K;return SC.rooms.map(r=>{const P=r.poly;let best=0,ang=0;for(let i=0;i<P.length;i++){const a=P[i],q=P[(i+1)%P.length],dx=q[0]-a[0],dy=q[1]-a[1],L=Math.hypot(dx,dy)/K;const t=Math.abs(Math.atan2(Math.abs(dx),Math.abs(dy))*180/Math.PI);if(t>5&&t<85&&L>best){best=L;ang=t}}return{n:r.name,pts:P.length,best,ang}})};
/* ---------- mouse ---------- */
{const {p,errs}=await page(false);const ev=(f,a)=>p.evaluate(f,a);
 await p.click('#scB');await W(p,200);await p.click('#scBar [data-sc="all"]');await p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms&&!psScan3D.SC.busy,null,{timeout:120000});
 const si=await ev(slantInfo);
 ok('two rooms found on the slanted sheet',si.length===2&&si.every(r=>/STUDIO 10[34]/.test(r.n)),si);
 ok('slanted wall stays slanted (a long edge at about 17 degrees, no stair steps)',si.every(r=>r.pts<=6&&r.best>=12&&Math.abs(r.ang-16.7)<4),si);
 ok('all 4 receptacles on the slanted wall are found',await ev(()=>psScan3D.SC.plugs.filter(q=>!q.off).length===4));
 ok('each room has its door',await ev(()=>psScan3D.SC.rooms.every(r=>r.doors.length===1)));
 await p.click('#scBar [data-sc="make"]');await W(p,1500);
 const mk=await ev(()=>ps3D.rooms().map(r=>({n:r.name,rec:r.objs.filter(o=>o.type==='recep').length,doors:r.doors.length,sid:r.set&&r.set.id})));
 ok('receptacles on the slanted wall land in the 3D rooms (2 each)',mk.length===2&&mk.every(r=>r.rec===2&&r.doors===1),mk);
 const sid=mk[0].sid;await ev(()=>{if(ps3D.close)ps3D.close()});await ev(id=>psFloor.open(id),sid);await W(p,600);
 const fv=await ev(()=>{let n=0;psFloor.F.sc.traverse(o=>{if(o.userData&&o.userData.k==='fdoor')n++});return n});
 ok('whole-floor view draws the door itself in the opening',fv>=1,fv);
 await p.click('#flv [data-fl="work"]');await W(p,800);
 const fw=await ev(()=>{const r=ps3D.room();let n=0;ps3D.V.grp.traverse(o=>{if(o.userData&&o.userData.k==='fdoor')n++});return{flr:!!r.flr,doors:r.flr&&r.flr.doors.length,mesh:n,rec:r.objs.filter(o=>o.type==='recep').length,ang:r.objs.filter(o=>o.type==='wall'&&Math.abs(((o.rot||0)%90+90)%90)>5&&Math.abs(((o.rot||0)%90+90)%90)<85).length}});
 ok('working on the whole floor: door drawn, 4 receptacles, slanted wall pieces',fw.flr&&fw.doors>=1&&fw.mesh>=1&&fw.rec===4&&fw.ang>=1,fw);
 ok('no page errors (mouse)',errs.length===0,errs);await p.context().close()}
/* ---------- iPad touch ---------- */
{const {p,errs}=await page(true);const ev=(f,a)=>p.evaluate(f,a);
 const tap=async sel=>{for(let k=0;k<4;k++){try{await W(p,120);const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded({timeout:3000});const bb=await l.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await W(p,250);return}catch(e){if(k===3)throw new Error('tap '+sel+': '+e.message)}}};
 await tap('#scB');await tap('#scBar [data-sc="all"]');await p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms&&!psScan3D.SC.busy,null,{timeout:120000});
 const si=await ev(slantInfo);
 ok('iPad: slanted wall stays slanted',si.length===2&&si.every(r=>r.pts<=6&&r.best>=12),si);
 await tap('#scBar [data-sc="make"]');await W(p,1500);
 const mk=await ev(()=>ps3D.rooms().map(r=>({rec:r.objs.filter(o=>o.type==='recep').length,sid:r.set&&r.set.id})));
 ok('iPad: 4 receptacles made',mk.reduce((s,r)=>s+r.rec,0)===4,mk);
 await ev(()=>{if(ps3D.close)ps3D.close()});await ev(id=>psFloor.open(id),mk[0].sid);await W(p,600);
 await tap('#flv [data-fl="work"]');await W(p,800);
 ok('iPad: whole floor shows the door',await ev(()=>{let n=0;ps3D.V.grp.traverse(o=>{if(o.userData&&o.userData.k==='fdoor')n++});return n>=1}));
 ok('no page errors (touch)',errs.length===0,errs);}
await b.close();console.log('pass',pass,'fail',fail);
