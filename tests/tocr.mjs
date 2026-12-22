// 22l: word reader (Tesseract.js, on device, downloaded only when asked) reads room names off a picture-only sheet
import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/',TS='/tmp/tess/x/';let pass=0,fail=0;const ok=(n,c,x)=>{if(c){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x!==undefined?JSON.stringify(x).slice(0,400):'')}};
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c=await b.newContext({viewport:{width:1280,height:860}});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('pslay:tools','1')});
const H={'Access-Control-Allow-Origin':'*'},js={'Content-Type':'text/javascript',...H};const got=[];
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;
 if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/pdfjs-dist@4\.10\.38\/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:H});
 if((m=u.match(/npm\/tesseract\.js@7\.0\.0\/(.*)$/))){got.push(m[1]);return r.fulfill({path:TS+'tesseract.js-7.0.0/package/'+m[1],headers:js})}
 if((m=u.match(/npm\/tesseract\.js-core@7\.0\.0\/(.*)$/))){got.push(m[1]);return r.fulfill({path:TS+'tesseract.js-core-7.0.0/package/'+m[1],headers:m[1].endsWith('.wasm')?{'Content-Type':'application/wasm',...H}:js})}
 if((m=u.match(/npm\/@tesseract\.js-data\/eng@1\.0\.0\/(.*)$/))){got.push(m[1]);return r.fulfill({path:TS+'tesseract.js-data-eng-1.0.0/package/'+m[1],headers:{'Content-Type':'application/octet-stream',...H}})}
 return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument,null,{timeout:30000});
const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});
if(!fs.existsSync('/tmp/pdfperf/plan_plugs_img.pdf'))execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan_plugs.pdf plugs && pdftoppm -r 200 -png /tmp/pdfperf/plan_plugs.pdf /tmp/pdfperf/pp_img && python3 -c "from PIL import Image;Image.open(\'/tmp/pdfperf/pp_img-1.png\').convert(\'RGB\').save(\'/tmp/pdfperf/plan_plugs_img.pdf\',resolution=200)"');
const data=fs.readFileSync('/tmp/pdfperf/plan_plugs_img.pdf').toString('base64');
await p.evaluate(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'plan.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1500);
await p.evaluate(()=>{S.scales[S.page]=9;save();view.scrollLeft=0;view.scrollTop=0});
await p.click('#scB');await p.waitForTimeout(200);await p.click('#scBar [data-sc="all"]');await p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms,null,{timeout:120000});
ok('picture sheet: no room numbers without the word reader',await p.evaluate(()=>!(psScan3D.SC.tags||[]).length));
ok('offer to read room names from the picture',await p.isVisible('#scBar [data-sc="ocr"]'));
ok('nothing downloaded before asking',got.length===0,got);
await p.click('#scBar [data-sc="ocr"]');await p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms&&!psScan3D.SC.busy,null,{timeout:300000});
const R=await p.evaluate(()=>({tags:(psScan3D.SC.tags||[]).map(t=>t.s),names:psScan3D.SC.rooms.map(r=>r.name),n:psScan3D.SC.ocrN,err:psScan3D.SC.ocrErr,bar:document.getElementById('scBar').textContent}));
ok('word reader downloaded only now (script, worker, engine, English)',got.some(u=>/tesseract\.min\.js/.test(u))&&got.some(u=>/eng\.traineddata/.test(u)),got);
ok('words read',R.n>=8&&!R.err,R);
ok('room numbers found from the picture (4+ of 5)',['101','102','103','104','105'].filter(s=>R.tags.includes(s)).length>=4,R);
ok('rooms named from the picture',R.names.some(n=>/OFFICE/.test(n))&&R.names.some(n=>/MECHANICAL/.test(n)),R.names);
ok('bar says how many words were read',/Word reader read \d+ words/.test(R.bar));
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
