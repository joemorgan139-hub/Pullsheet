// 22i: plugs from the plan scan: read symbols, review, put on walls in 3D; counted plugs too (mouse)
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
const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan_plugs.pdf plugs');if(!fs.existsSync('/tmp/pdfperf/plan.pdf'))execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan.pdf');
const open=async f=>{const data=fs.readFileSync(f).toString('base64');await p.evaluate(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'plan.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1500);await p.evaluate(()=>{S.scales[S.page]=9;save();view.scrollLeft=0;view.scrollTop=0})};
const scan=async()=>{await p.click('#scB');await p.waitForTimeout(200);await p.click('#scBar [data-sc="all"]');await p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms,null,{timeout:60000});await p.waitForTimeout(200)};
await open('/tmp/pdfperf/plan_plugs.pdf');await scan();
const P=await p.evaluate(()=>psScan3D.SC.plugs.map(q=>({k:q.kind,n:q.note,x:Math.round(q.x/9-30),y:Math.round(q.y/9-30)})));
ok('reads 5 plug symbols: 4 duplex (one GFI) + 1 quad',P.length===5&&P.filter(q=>q.k==='duplex').length===4&&P.filter(q=>q.k==='quad').length===1&&P.some(q=>q.n==='GFI'),P);
ok('the light (circle with X) and J-box are not plugs',!P.some(q=>Math.abs(q.x-15)<2&&Math.abs(q.y-32)<2)&&!P.some(q=>Math.abs(q.x-55)<2&&Math.abs(q.y-30)<2),P);
ok('bar shows the plug count',/5 of 5 plugs/.test(await p.evaluate(()=>document.getElementById('scBar').textContent)));
// leave out the corridor plug by tapping its ring
const cp=await p.evaluate(()=>{const q=psScan3D.SC.plugs.find(q=>Math.abs(q.y/9-30-16.9)<1);const o=ov.getBoundingClientRect();return[o.left+q.x*S.zoom,o.top+q.y*S.zoom]});
await p.mouse.click(cp[0],cp[1]);await p.waitForTimeout(200);
ok('tap a purple ring to leave that plug out',/4 of 5 plugs/.test(await p.evaluate(()=>document.getElementById('scBar').textContent))&&await p.evaluate(()=>!psScan3D.SC.sel));
const n0=await p.evaluate(()=>ps3D.rooms().length);await p.click('#scBar [data-sc="make"]');await p.waitForTimeout(1500);
const M=await p.evaluate(n0=>ps3D.rooms().slice(n0).map(r=>({n:r.name,w:r.w,l:r.l,rc:r.objs.filter(o=>o.type==='recep').map(o=>({n:o.name,x:o.x,z:o.z,rot:o.rot,d:o.d}))})),n0);
const by=n=>M.find(r=>r.n===n)||{rc:[]};
ok('Office gets 2 plugs, Mechanical 2 (quad + GFI), corridor none',by('OFFICE 103').rc.length===2&&by('MECHANICAL 104').rc.length===2&&by('CORRIDOR').rc.length===0,M.map(r=>[r.n,r.rc.length]));
ok('names say quad and GFI',by('MECHANICAL 104').rc.some(o=>/^Quad receptacle/.test(o.n))&&by('MECHANICAL 104').rc.some(o=>/GFI/.test(o.n)));
ok('each plug sits on a wall (within 4" of an edge)',M.every(r=>r.rc.every(o=>Math.min(o.x,r.w-o.x,o.z,r.l-o.z)<4)),M.map(r=>r.rc));
ok('faces into the room',(()=>{const o=by('OFFICE 103').rc.find(o=>o.x<10);return o&&o.rot===90})(),by('OFFICE 103').rc);
await p.evaluate(()=>{psFloor.close&&psFloor.close();ps3D.close&&ps3D.close()});
// the same sheet as a picture (scanned, or plan pasted in as an image)
execSync('pdftoppm -r 200 -png /tmp/pdfperf/plan_plugs.pdf /tmp/pdfperf/pp_img && python3 -c "from PIL import Image;Image.open(\'/tmp/pdfperf/pp_img-1.png\').convert(\'RGB\').save(\'/tmp/pdfperf/plan_plugs_img.pdf\',resolution=200)"');
await open('/tmp/pdfperf/plan_plugs_img.pdf');await scan();
const Q=await p.evaluate(()=>psScan3D.SC.plugs.map(q=>({k:q.kind,s:q.src,x:Math.round(q.x/9-30),y:Math.round(q.y/9-30)})));
ok('plugs drawn as a picture are read too: 5 found, 1 quad',Q.length===5&&Q.every(q=>q.s==='pic')&&Q.filter(q=>q.k==='quad').length===1,Q);
ok('picture: the light and J-box are not plugs',!Q.some(q=>Math.abs(q.x-15)<2&&Math.abs(q.y-32)<2)&&!Q.some(q=>Math.abs(q.x-55)<2&&Math.abs(q.y-30)<2),Q);
ok('picture plugs sit where the plain-drawn ones do',P.every(a=>Q.some(q=>Math.abs(q.x-a.x)<=1&&Math.abs(q.y-a.y)<=1)),[P,Q]);
await p.evaluate(()=>{psFloor.close&&psFloor.close();ps3D.close&&ps3D.close()});
// another drawing style: square plug symbols, learned from the sheet's own legend
execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan_sq.pdf squares');
await open('/tmp/pdfperf/plan_sq.pdf');await scan();
const L=await p.evaluate(()=>psScan3D.SC.plugs.map(q=>({k:q.kind,s:q.src,x:Math.round(q.x/9-30),y:Math.round(q.y/9-30)})));
ok('square plugs found from the legend (4+ of 5)',L.filter(q=>q.s==='legend').length>=4,L);
ok('data outlets (triangles), the J-box and the legend itself are not plugs',L.every(q=>[[20,47],[40,17],[50,47],[79,30],[1,32]].some(([x,y])=>Math.abs(q.x-x)<=1&&Math.abs(q.y-y)<=1)),L);
await p.evaluate(()=>{psFloor.close&&psFloor.close();ps3D.close&&ps3D.close()});
// stems on one side only (through the circle, out toward the wall), drawn and as a picture
execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan_lol.pdf lollipop && pdftoppm -r 200 -png /tmp/pdfperf/plan_lol.pdf /tmp/pdfperf/lol_img && python3 -c "from PIL import Image;Image.open(\'/tmp/pdfperf/lol_img-1.png\').convert(\'RGB\').save(\'/tmp/pdfperf/plan_lol_img.pdf\',resolution=200)"');
const WANT=[[1.6,32],[20,46.4],[40,17.6],[78.4,30]];
for(const [f,lab] of [['/tmp/pdfperf/plan_lol.pdf','drawn'],['/tmp/pdfperf/plan_lol_img.pdf','picture']]){await open(f);await scan();
 const Z=await p.evaluate(()=>psScan3D.SC.plugs.map(q=>({k:q.kind,x:q.x/9-30,y:q.y/9-30})));
 ok('one-side stems ('+lab+'): all 4 found, light and J-box left out',Z.length===4&&WANT.every(([x,y])=>Z.some(q=>Math.abs(q.x-x)<.6&&Math.abs(q.y-y)<.6)),Z);
 await p.evaluate(()=>{psFloor.close&&psFloor.close();ps3D.close&&ps3D.close()})}
// a sheet where plugs were counted with the Count tool instead
await open('/tmp/pdfperf/plan.pdf');
await p.evaluate(()=>{const it={id:'itR',name:'Duplex receptacle',type:'count'};S.items.push(it);S.meas.push({id:'m1',item:'itR',page:S.page,type:'count',pts:[{x:(30+15)*9,y:(30+47.2)*9}],qty:1});save()});
await scan();
ok('counted plugs come in too',await p.evaluate(()=>psScan3D.SC.plugs.length===1&&psScan3D.SC.plugs[0].src==='count'));
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
