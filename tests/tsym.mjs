// 22h: plan symbols keep their size on the drawing at any zoom, size +/-, rotate, new quad (touch, iPad size)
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
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
const tap=async sel=>{for(let k=0;k<4;k++){try{await W(120);const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded({timeout:3000});const bb=await l.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await W(250);return}catch(e){if(k===3)throw new Error('tap '+sel+': '+e.message.split('\n')[0])}}};
import fs from 'fs';const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});if(!fs.existsSync('/tmp/pdfperf/plan.pdf'))execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan.pdf');
const data=fs.readFileSync('/tmp/pdfperf/plan.pdf').toString('base64');
await ev(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'plan.pdf',{type:'application/pdf'}))},data);await W(1500);
await ev(()=>{view.scrollLeft=0;view.scrollTop=0});await tap('#tMu');await W(200);
await ev(()=>{MU.t='sym';MU.sym='quad';muSync()});await W(100);
ok('symbol size control shows with the symbol tool',await p.locator('#muSSz').isVisible()&&!(await p.locator('#muSzS').isVisible()));
ok('rotate shows before placing (turns the next symbol)',await p.locator('#muRot').isVisible()&&/next symbol/.test(await p.locator('#muRot').textContent()));
await tap('#muRot');ok('turn next symbol 90',await ev(()=>MU.srot===90));
const v0=+(await p.locator('#muSSzV').textContent());await tap('#muSSz [data-ssz="+"]');const v1=+(await p.locator('#muSSzV').textContent());
ok('size + makes the next symbol bigger',v1>v0,[v0,v1]);
const pt=await ev(()=>{const o=ov.getBoundingClientRect();return[o.left+300*S.zoom,o.top+200*S.zoom]});
await p.touchscreen.tap(pt[0],pt[1]);await W(300);
const m=await ev(()=>{const m=S.marks.filter(m=>m.type==='sym').pop();return m&&{dsz:m.dsz,rot:m.rot,sym:m.sym,bb:m._bb&&m._bb.w}});
ok('placed a quad with that size and turn',m&&m.sym==='quad'&&m.rot===90&&Math.abs(m.dsz-v1)<.6,m);
const z0=await ev(()=>S.zoom);await ev(z=>{zoomTo(z*2.5,300,200)},z0);await W(500);
const bb2=await ev(()=>{draw();const m=S.marks.filter(m=>m.type==='sym').pop();return m._bb.w});
ok('zooming in keeps its size on the drawing',Math.abs(bb2-m.bb)<.01,[m.bb,bb2]);
const px1=await ev(()=>S.zoom);ok('so on screen it grows with the drawing',px1>z0*2);
await ev(z=>{zoomTo(z*.5,300,200)},z0);await W(400);ok('zooming out too',Math.abs(await ev(()=>{draw();return S.marks.filter(m=>m.type==='sym').pop()._bb.w})-m.bb)<.01);
// pick it, rotate and resize
await ev(()=>{const m=S.marks.filter(m=>m.type==='sym').pop();MU.t='select';MU.sel=m.id;muSync();draw()});await W(200);
ok('picked symbol shows Rotate 90 and size',await p.locator('#muRot').isVisible()&&/Rotate 90/.test(await p.locator('#muRot').textContent())&&await p.locator('#muSSz').isVisible());
await tap('#muRot');ok('rotate the picked symbol',await ev(()=>S.marks.filter(m=>m.type==='sym').pop().rot===180));
await tap('#muSSz [data-ssz="-"]');await tap('#muSSz [data-ssz="-"]');ok('size - shrinks the picked symbol',await ev(v=>S.marks.filter(m=>m.type==='sym').pop().dsz<v-1,v1));
// old marks without a set size keep the size they had at 100%
ok('older symbols are drawn at their saved size',await ev(()=>{const m={id:'old1',type:'sym',page:S.page,pts:[{x:100,y:100}],sym:'duplex',sz:20,color:'#c00',w:2};S.marks.push(m);draw();const w=m._bb.w;S.marks.pop();draw();return Math.abs(w-20*.7*3)<.01}));
// CAD symbols: same rule
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
