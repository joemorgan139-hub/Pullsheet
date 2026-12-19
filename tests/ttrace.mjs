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
const data=fs.readFileSync('/tmp/pdfperf/room.pdf').toString('base64');
await p.evaluate(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'room.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1500);
// no scale yet
await p.evaluate(()=>psTrace3D.start());ok('asks for scale first',await p.evaluate(()=>!document.getElementById('tr3Bar')&&/scale/i.test((document.getElementById('msg')||{}).textContent||'')));
await p.evaluate(()=>{S.scales[S.page]=18;save()});
ok('button in tools',await p.locator('#tr3B').count()===1);
await p.click('#tr3B');await p.waitForTimeout(200);
const F18=18,ox=20,oy=20;const ft=[[0,0],[20,0],[20,12],[10,12],[10,18],[0,18]];
const scr=async(x,y)=>p.evaluate(([x,y])=>{const r=ov.getBoundingClientRect();return[r.left+x*S.zoom,r.top+y*S.zoom]},[x,y]);
// make sure the room is in view
await p.evaluate(()=>{view.scrollLeft=0;view.scrollTop=0});
for(const [fx,fy] of ft){const [X,Y]=await scr((ox+fx)*F18+ (fx===20&&fy===0?1.5:0),(oy+fy)*F18+(fy===12&&fx===20?-1:0));await p.mouse.move(X,Y);await p.mouse.click(X,Y);await p.waitForTimeout(60)}
await p.screenshot({path:'/tmp/pdfperf/trace_open.png'});
{const [X,Y]=await scr(ox*F18+2,oy*F18+1);await p.mouse.click(X,Y)}await p.waitForTimeout(150);
let T=await p.evaluate(()=>({c:psTrace3D.T.closed,n:psTrace3D.T.pts.length,pts:psTrace3D.T.pts}));ok('closed with 6 corners, snapped square',T.c&&T.n===6&&T.pts[1][1]===T.pts[0][1]&&T.pts[2][0]===T.pts[1][0],T);
await p.click('#tr3Bar [data-tr3m="door"]');{const [X,Y]=await scr((ox+5)*F18,(oy+18)*F18+4);await p.mouse.click(X,Y)}
await p.click('#tr3Bar [data-tr3m="col"]');{const [X,Y]=await scr((ox+5)*F18,(oy+6)*F18);await p.mouse.click(X,Y)}
await p.click('#tr3Bar [data-tr3m="panel"]');{const [X,Y]=await scr((ox+15)*F18,(oy+0.5)*F18);await p.mouse.click(X,Y)}
await p.fill('#tr3H',"12");await p.fill('#tr3N','Elec Rm 101');
await p.screenshot({path:'/tmp/pdfperf/trace_marks.png'});
await p.click('#tr3Bar [data-tr3="make"]');await p.waitForTimeout(800);
const R=await p.evaluate(()=>{const r=ps3D.rooms().slice(-1)[0];return{name:r.name,w:r.w,l:r.l,h:r.h,pts:r.pts,doors:r.doors,objs:r.objs.map(o=>[o.type,o.x,o.z,o.rot]),src:!!r.src,open:!!document.getElementById('r3v'),nec:ps3D.check(r).filter(x=>x.st==='bad').map(x=>x.t)}});
ok('room 20 x 18 ft, 12 ft high',Math.abs(R.w-240)<=3&&Math.abs(R.l-216)<=3&&R.h===144,R);
ok('L outline 6 corners',R.pts&&R.pts.length===6,R.pts);
ok('door on a wall',R.doors.length===1&&R.doors[0].e!=null,R.doors);
ok('column and panel placed, panel against back wall',R.objs.length===2&&R.objs.some(o=>o[0]==='panel'&&o[3]===0&&o[2]<4),R.objs);
ok('3D opened',R.open);ok('link to sheet kept',R.src);
await p.screenshot({path:'/tmp/pdfperf/trace_3d.png'});
await p.evaluate(()=>ps3D.close());await p.waitForTimeout(300);
ok('no page errors',errs.length===0,errs);console.log('pass',pass,'fail',fail);await b.close();
