// 22n: the plan sheet lies under the 3D model, to scale and lined up (whole floor + one room), touch and mouse
import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1180,height:820},deviceScaleFactor:1,hasTouch:true});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('pslay:tools','1')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
let p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument&&window.psUnder,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,600))}};
const W=(t=150)=>p.waitForTimeout(t);
const tap=async sel=>{const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded({timeout:3000});const bb=await l.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await W(300)};
const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});if(!fs.existsSync('/tmp/pdfperf/plan.pdf'))execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan.pdf');
const data=fs.readFileSync('/tmp/pdfperf/plan.pdf').toString('base64');
await p.evaluate(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'plan.pdf',{type:'application/pdf'}))},data);await W(1500);
await p.evaluate(()=>{S.scales[S.page]=9;save()});
await p.click('#scB');await W(200);await p.click('#scBar [data-sc="all"]');await p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms&&!psScan3D.SC.busy,null,{timeout:60000});
await p.click('#scBar [data-sc="make"]');await p.waitForFunction(()=>window.psFloor&&psFloor.F&&psFloor.F.under,null,{timeout:20000}).catch(()=>{});
/* is the sheet picture lined up? sample the picture at each room's corners: the walls there are ink */
const al=()=>p.evaluate(async()=>{const F=psFloor.F,u=F&&F.under;if(!u)return{u:0};const P=psUnder.cache.get(F.L[0].r.set.id),img=P.img,cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const g=cv.getContext('2d');g.drawImage(img,0,0);
 let hit=0,n=0,off=0;F.L.forEach(q=>ps3D.poly(q.r).forEach(pt=>{const X=pt[0]+q.ox,Z=pt[1]+q.oz,px=Math.round((X-P.x0)/P.w*img.width),py=Math.round((Z-P.z0)/P.h*img.height);n++;const d=g.getImageData(Math.max(0,px-9),Math.max(0,py-9),19,19).data;let dk=0;for(let i=0;i<d.length;i+=4)if(d[i]<120)dk++;if(dk)hit++;
  /* and somewhere well inside the room it is paper */}));
 const c2={x:u.position.x,z:u.position.z},w=u.geometry.parameters.width,h=u.geometry.parameters.height;off=Math.abs(c2.x-(P.x0+P.w/2))+Math.abs(c2.z-(P.z0+P.h/2))+Math.abs(w-P.w)+Math.abs(h-P.h);
 return{u:1,cv:u.material.map.image instanceof HTMLCanvasElement&&u.material.map.flipY,hit,n,off,y:u.position.y,flat:Math.abs(u.rotation.x+Math.PI/2)<1e-6,rooms:F.L.length}});
let A=await al();
ok('whole floor: the plan sheet lies under the rooms',A.u===1&&A.flat&&A.y>0&&A.y<2,A);
ok('whole floor: room corners land on the drawn walls (lined up, true size)',A.n>=20&&A.hit>=A.n*.9&&A.off<.01,A);
await W(2500);ok('picture kept on this device for later',await p.evaluate(async()=>!!(await new Promise(ok=>{const q=indexedDB.open('pullsheet-under');q.onsuccess=()=>{const t=q.result.transaction('u').objectStore('u').getAll();t.onsuccess=()=>ok(t.result.length&&t.result[0].blob&&t.result[0].blob.size>2000)}}))));
await tap('#flv [data-fl="under"]');
ok('finger tap on Plan underneath hides it',await p.evaluate(()=>!psFloor.F.under&&localStorage.getItem('ps3d:under')==='0'&&!document.querySelector('#flv [data-fl="under"]').classList.contains('on')));
await p.click('#flv [data-fl="under"]');await p.waitForFunction(()=>psFloor.F.under,null,{timeout:8000}).catch(()=>{});
ok('mouse click shows it again',await p.evaluate(()=>!!psFloor.F.under&&localStorage.getItem('ps3d:under')==='1'));
/* one room */
const rid=await p.evaluate(()=>{const q=psFloor.F.L.find(q=>/ELECTRICAL/.test(q.r.name));psFloor.close();ps3D.open(q.r.id);return q.r.id});await W(1500);
const one=()=>p.evaluate(()=>{const r=ps3D.room(),P=psUnder.cache.get(r.set.id);return{P:!!P,btn:!!document.querySelector('#r3v [data-fl="under3"]'),on:document.querySelector('#r3v [data-fl="under3"]')?.classList.contains('on'),spot:psUnder.roomSpot(r)}});
await W(600);let o=await one();
ok('one room: a Plan button in the top bar, on',o.btn&&o.on,o);
/* check with the hook: build a mesh the same way and compare to the room spot */
const geo=await p.evaluate(()=>{const r=ps3D.room(),P=psUnder.cache.get(r.set.id),sp=psUnder.roomSpot(r),m=psUnder.mesh(THREE3,P,sp[0],sp[1],.1,.85);
 /* the room's own left/back corner (0,0) is sheet spot sp: in the picture that is a wall corner */
 const img=P.img,cv=document.createElement('canvas');cv.width=img.width;cv.height=img.height;const g=cv.getContext('2d');g.drawImage(img,0,0);let hit=0;const pts=ps3D.poly(r);
 pts.forEach(pt=>{const px=Math.round((pt[0]+sp[0]-P.x0)/P.w*img.width),py=Math.round((pt[1]+sp[1]-P.z0)/P.h*img.height),d=g.getImageData(Math.max(0,px-9),Math.max(0,py-9),19,19).data;for(let i=0;i<d.length;i+=4)if(d[i]<120){hit++;break}});
 return{hit,n:pts.length,mx:m.position.x,mz:m.position.z,ex:P.x0+P.w/2-sp[0],ez:P.z0+P.h/2-sp[1]}});
ok('one room: plan lined up with its walls',geo.hit===geo.n&&Math.abs(geo.mx-geo.ex)<.01&&Math.abs(geo.mz-geo.ez)<.01,geo);
const px=()=>p.evaluate(()=>{const c=document.querySelector('#r3v canvas'),g=document.createElement('canvas');g.width=120;g.height=80;const x=g.getContext('2d');x.drawImage(c,0,0,120,80);const d=x.getImageData(0,0,120,80).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]<90&&d[i+1]<90&&d[i+2]<90)n++;return n});
const withP=await px();await tap('#r3v [data-fl="under3"]');await W(600);const noP=await px();
ok('one room: tapping Plan hides the sheet lines in the 3D view',withP>noP,[withP,noP]);
await tap('#r3v [data-fl="under3"]');await W(600);
/* later visit: another sheet open (none), picture comes from this device */
await p.evaluate(()=>{ps3D.close()});const sid=await p.evaluate(()=>ps3D.rooms()[0].set.id);
p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.psFloor&&window.psUnder,null,{timeout:30000});await p.waitForTimeout(800);
await p.evaluate(id=>psFloor.open(id),sid);await p.waitForFunction(()=>psFloor.F&&psFloor.F.under,null,{timeout:8000}).catch(()=>{});
A=await al();
ok('next visit with no sheet open: the kept picture still lies under the floor, lined up, right way up',A.u===1&&A.cv&&A.hit>=A.n*.9,A);
await p.screenshot({path:'/tmp/shots/tunder.png'});
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
