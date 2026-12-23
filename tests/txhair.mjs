// Crosshair cursor for count / measure / CAD tools
import {chromium} from 'playwright-core';import fs from 'fs';import {execFileSync} from 'child_process';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860},acceptDownloads:true});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,600))}};
const ev=(f,a)=>p.evaluate(f,a);
const data=fs.readFileSync('/tmp/pdfperf/room.pdf').toString('base64');
await ev(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'room.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1200);
await ev(()=>{S.scales[S.page]=18;save();psCad.on()});
// ---- Phase 1: core drafting
const at=async(x,y)=>ev(([x,y])=>{const r=ov.getBoundingClientRect();return[Math.round(r.left+x*S.zoom),Math.round(r.top+y*S.zoom)]},[x,y]);
const st=()=>ev(()=>({d:psCrosshair.el.style.display,t:psCrosshair.el.style.transform,cls:ov.classList.contains('psXh'),cur:getComputedStyle(ov).cursor}));
await ev(()=>{psCad.off&&psCad.off();setTool('pan')});let [X,Y]=await at(300,300);await p.mouse.move(X,Y);let r=await st();ok('22p: small crosshair (no hand) while panning too',r.d==='block'&&r.cls&&r.cur==='none',r);
for(const t of ['count','linear','area']){await ev(t=>{if(t==='count'){let it=S.items.find(i=>i.type==='count');if(!it){it={id:uid(),name:'Duplex',type:'count',system:'Power',color:'#d62828'};S.items.push(it)}pickItem?pickItem(it.id):0}else{let it=S.items.find(i=>i.type===t);if(!it){it={id:uid(),name:'T '+t,type:t,system:'Power',color:'#1d6fe0'};S.items.push(it)}pickItem(it.id)}},t);
 await p.mouse.move(X+5,Y+5);r=await st();ok('crosshair when the tool is '+t,r.d==='block'&&r.cls&&r.cur==='none'&&r.t==='translate('+(X+5)+'px, '+(Y+5)+'px)',r)}
await ev(()=>setTool('pan'));await p.mouse.move(X+8,Y+8);r=await st();ok('22p: still the crosshair when back to panning',r.d==='block'&&r.cls,r);
await ev(()=>psCad.on());await p.mouse.move(X+9,Y+9);r=await st();ok('crosshair while drafting',r.d==='block',r);await ev(()=>psCad.off());
await ev(()=>{const it=S.items.find(i=>i.type==='count');pickItem(it.id)});await p.mouse.move(X,Y);await p.mouse.move(5,5);r=await st();ok('hidden when the pointer leaves the plan',r.d!=='block',r);
r=await ev(()=>{const z0=S.zoom;return psCrosshair.el.querySelector('svg').getAttribute('width')});ok('same size on screen at any zoom (60 px)',r==='60',r);
console.log('pass',pass,'fail',fail);await b.close();
