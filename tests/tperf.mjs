// 22o: speed. Saved sheet pictures, live preview over kept marks, 3D shaders kept, no pointing readout while turning
import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});if(!fs.existsSync('/tmp/pdfperf/plan.pdf'))execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan.pdf');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1180,height:820}});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:autosup','0')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:js});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,500))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
const data=fs.readFileSync('/tmp/pdfperf/plan.pdf').toString('base64');
const go=async()=>{await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.pdfjsLib&&window.psPC,null,{timeout:60000});
 await ev(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'perfplan.pdf',{type:'application/pdf'}))},data);
 await W(100);await p.waitForFunction(()=>!rBusy&&pc.width>0,null,{timeout:120000})};
const sum=()=>ev(()=>{const g=pc.getContext('2d').getImageData(0,0,pc.width,pc.height).data;let n=0;for(let i=0;i<g.length;i+=4)n+=g[i]+g[i+1];return n});
await go();const s1=await sum();
let saved=false;for(let i=0;i<60&&!saved;i++){saved=await ev(()=>psPC.has(S.key,S.page));if(!saved)await W(500)}
ok('sheet picture kept on the device after first open',saved);
await go();const s2=await sum();
ok('second open uses the kept picture',await ev(()=>{const L=window.LOG||[],i=L.lastIndexOf('---- PAGE RELOADED ----');return L.slice(i).some(x=>/from saved picture/.test(x))}));
ok('kept picture is the same as drawing from the PDF',s1===s2,[s1,s2]);
/* changed size (other detail level) is not used */
ok('kept picture of another size is ignored',await ev(async()=>(await psPC.get(S.key,S.page,pc.width+1,pc.height))===null));
/* plan with many marks: live preview reuses the kept marks */
await ev(()=>{const it={id:uid(),name:'Duplex',type:'count',system:'Power',color:'#e33',assemblyId:null},li={id:uid(),name:'3/4 EMT',type:'linear',system:'Power',color:'#3333ee',assemblyId:null};S.items.push(it,li);const Wd=S.base.w,H=S.base.h;for(let i=0;i<1500;i++)S.meas.push({id:uid(),item:it.id,page:S.page,type:'count',pts:[{x:Math.random()*Wd,y:Math.random()*H}],qty:1});save();pickItem(li.id);setTool('linear');draw()});
const t=await ev(()=>{const f=l=>{const t=performance.now();psLive=l;try{draw()}finally{psLive=0}return performance.now()-t};f(0);let a=0,b=0;for(let i=0;i<4;i++){a+=f(0);b+=f(1)}return{full:a/4,live:b/4,key:!!psHC.key}});
ok('moving the pointer while drawing reuses the kept marks (much less work)',t.key&&t.live<t.full/2,t);
const box=await p.locator('#view').boundingBox();const cx=box.x+box.width/2,cy=box.y+box.height/2;
await ev(()=>{S.pts=[{x:S.base.w*.3,y:S.base.h*.5}]});await p.mouse.move(cx+150,cy);await W(200);await p.mouse.move(cx+160,cy+2);await W(200);
const blue=await ev(()=>{const g=hud.getContext('2d').getImageData(0,0,hud.width,hud.height).data;let n=0;for(let i=0;i<g.length;i+=4)if(g[i+2]>180&&g[i]<120&&g[i+1]<120&&g[i+3]>100)n++;return n});
ok('the line being drawn still shows while marks are reused',blue>20,blue);
const before=await ev(()=>{const g=hud.getContext('2d').getImageData(0,0,hud.width,hud.height).data;let n=0;for(let i=0;i<g.length;i+=4)if(g[i]>200&&g[i+1]<90&&g[i+3]>100)n++;return n});
await ev(()=>{const it=S.items.find(i=>i.type==='count'),v=psVis;for(let i=0;i<40;i++)S.meas.push({id:uid(),item:it.id,page:S.page,type:'count',pts:[{x:v.x0+(v.x1-v.x0)*(.1+i*.02),y:(v.y0+v.y1)/2+30}],qty:1});psFrame()});await W(200);
const after=await ev(()=>{const g=hud.getContext('2d').getImageData(0,0,hud.width,hud.height).data;let n=0;for(let i=0;i<g.length;i+=4)if(g[i]>200&&g[i+1]<90&&g[i+3]>100)n++;return n});
ok('a newly added mark shows even during a live redraw',after>before,[before,after]);
await ev(()=>{S.pts=[];setTool('pan');draw()});
/* 3D: redraws keep compiled shaders */
const pr=await ev(()=>{const r=ps3D.newRoom('Perf',600,400,120);ps3D.open(r.id);r.objs=[];ps3D.addObj('panel');ps3D.addObj('jbox');const A=r.objs[0],B=r.objs[1];B.x=400;r.runs=[{id:'rp1',a:A.id,b:B.id,size:'3/4"',t:'EMT'}];ps3D.scene();const V=ps3D.V;V.ren.render(V.sc,V.cam);const n0=V.ren.info.programs.length;const ids=V.ren.info.programs.map(x=>x.id).join(',');for(let i=0;i<3;i++){ps3D.scene();V.ren.render(V.sc,V.cam)}return{n0,n1:V.ren.info.programs.length,same:ids===V.ren.info.programs.map(x=>x.id).join(',')}});
ok('3D redraws reuse compiled shaders',pr.same&&pr.n1===pr.n0,pr);
const cv=await p.locator('#r3c').boundingBox();const x0=cv.x+cv.width/2,y0=cv.y+cv.height/2;
await p.mouse.move(x0,y0);await W(200);await ev(()=>{const x=document.getElementById('r3xy');if(x)x.textContent='MARK'});
await p.mouse.down();for(let i=0;i<10;i++){await p.mouse.move(x0+i*10,y0+i*3);await W(30)}await p.mouse.up();
ok('turning the camera skips the pointing readout',await ev(()=>{const x=document.getElementById('r3xy');return !x||x.textContent==='MARK'}));
await p.mouse.move(x0+20,y0+20);await W(200);await p.mouse.move(x0+30,y0+25);await W(200);
ok('pointing still updates the readout',await ev(()=>{const x=document.getElementById('r3xy');return !x||x.textContent!=='MARK'}));
const yaw0=await ev(()=>ps3D.V.yaw);await p.mouse.move(x0,y0);await p.mouse.down();await p.mouse.move(x0+80,y0);await p.mouse.move(x0+160,y0);await p.mouse.up();
ok('turning still works and labels follow',await ev(y=>Math.abs(ps3D.V.yaw-y)>.3&&ps3D.V.cw>0,yaw0));
ok('no errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();
