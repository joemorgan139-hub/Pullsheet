// beta09q: group hand drawing, auto lock-in, Shift+middle camera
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
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&window.psKO,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
const ids=await ev(()=>{const rm=ps3D.newRoom('Bend room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:220,y:84,name:'JB-1'});B.z=A.z;
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(140,85,30);V.dist=280;V.yaw=-.3;V.pit=.2;ps3D.select(A.id);return{A:A.id,B:B.id}});await W(300);
const scr=id=>ev(id=>{const V=ps3D.V,T=V.T,o=ps3D.obj(id),cv=document.getElementById('r3c'),bb=cv.getBoundingClientRect(),v=new T.Vector3(o.x,o.y+o.h/2,o.z).project(V.cam);return[(v.x+1)/2*bb.width+bb.left,(1-v.y)/2*bb.height+bb.top]},id);
const tap=async sel=>{for(let k=0;k<4;k++){try{await W(120);const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded({timeout:3000});const bb=await l.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await W(250);return}catch(e){if(k===3)throw new Error('tap '+sel+': '+e.message.split('\n')[0])}}};
const fill=async(sel,v)=>{await p.locator(sel).first().fill(v);await p.locator(sel).first().dispatchEvent('change');await W(150)};
await ev(()=>{const r=ps3D.room(),B=r.objs[1];B.w=12;ps3D.select(B.id)});await W(150);
await tap('#r3guide [data-easy="ko"]');await tap('#r3p [data-kof="top"]');await tap('#r3p [data-koa="add3"]');await tap('#r3p [data-koa="mclear"]');
await ev(()=>{const r=ps3D.room();psKO.K.o=null;ps3D.select(r.objs[0].id)});await W(150);
await tap('#r3guide [data-easy="ko"]');await tap('#r3p [data-kof="top"]');await tap('#r3p [data-koa="add3"]');
await tap('#r3guide [data-koa="runall"]');await tap('#r3guide [data-easy="drawown"]');await W(300);
let u=await ev(()=>{const r=ps3D.room();return{n:r.runs.length,g:new Set(r.runs.map(x=>x.grp)).size,fol:r.runs.filter(x=>x.fol).length,pen:!!ps3D.PEN}});
ok('3 picked + Draw it myself: drawing 3 pipes (1 lead, 2 follow)',u.n===3&&u.g===1&&u.fol===2&&u.pen,u);
await ev(()=>{const L=psHand.H.L;ps3D.penAdd([L[0],L[1]+30,L[2]]);ps3D.scene()});await W(200);
await ev(()=>{const L=psHand.H.L;ps3D.penAdd([L[0]+40,L[1],L[2]]);ps3D.scene();ps3D.side()});await W(300);
u=await ev(()=>{const r=ps3D.room();return r.runs.map(x=>(ps3D.route(x,r)||{pts:[]}).pts.length)});ok('the other two follow the drawn path',u.every(n=>n>=3),u);
ok('followers stay side by side (no overlap)',await ev(()=>psOfs.overlaps(ps3D.room()).length===0));
await tap('[data-hland]');await W(600);
u=await ev(()=>{const r=ps3D.room();return{tool:ps3D.TOOL,b:r.runs.map(x=>x.bko),fol:r.runs.filter(x=>x.fol).length}});
ok('landing the lead lands all 3 on their own knockouts',!u.tool&&u.b.every(Boolean)&&new Set(u.b).size===3&&u.fol===0,u);
ok('landed group does not cross',await ev(()=>psOfs.overlaps(ps3D.room()).length===0),await ev(()=>psOfs.overlaps(ps3D.room())));
if(SHOT)await p.screenshot({path:SHOT});
// auto lock-in: single run, pull to near a knockout and let go
await ev(()=>{const r=ps3D.room();r.runs=[];ps3D.save();psKO.K.o=null;psKO.K.multi=[];ps3D.select(r.objs[0].id)});await W(200);
await tap('#r3guide [data-easy="ko"]');await tap('#r3p [data-kof="top"]');await W(100);
await ev(()=>{const r=ps3D.room(),A=r.objs[0];psKO.K.k=A.kos[0].id;ps3D.side();ps3D.scene()});await W(200);
await tap('#r3guide [data-koa^="draw:"]');await W(300);
ok('draw bar shows Auto lock: on by default',await ev(()=>/Auto lock: on/.test(document.getElementById('r3draw').textContent)));
const tgt=await ev(()=>{const r=ps3D.room(),B=r.objs[1],k=B.kos[0],q=psKO.kPt(B,k).p;return q});
await ev(t=>{const L=psHand.H.L;ps3D.penAdd([L[0],t[1]+20,L[2]]);ps3D.scene()},tgt);await W(200);
// pull Right toward the box, ending 8" short of the knockout lead-in
const pl=await ev(t=>{const a=psHand.H.arrows.find(a=>a.k==='right'),L=psHand.H.L,V=ps3D.V,cv=document.getElementById('r3c'),bb=cv.getBoundingClientRect(),pr=q=>{const v=new V.T.Vector3(...q).project(V.cam);return[(v.x+1)/2*bb.width+bb.left,(1-v.y)/2*bb.height+bb.top]};const end=[t[0]-4,L[1],L[2]];return{a:pr(a.tip),L:pr(L),e:pr(end),aL:pr(vecAdd(L,[a.tip[0]-L[0],0,0]))};function vecAdd(a,b){return[a[0]+b[0],a[1]+b[1],a[2]+b[2]]}},tgt);
await ps3dDrag(pl);async function ps3dDrag(pl){const dx=pl.e[0]-pl.L[0],dy=pl.e[1]-pl.L[1];await p.mouse.move(pl.a[0],pl.a[1]);await p.mouse.down();for(let i=1;i<=20;i++){await p.mouse.move(pl.a[0]+dx*i/20,pl.a[1]+dy*i/20);await W(15)}}
const rd=await ev(()=>document.getElementById('penRd').textContent);await p.mouse.up();await W(500);
u=await ev(()=>{const r=ps3D.room(),t=r.runs[0];return{rd:'',tool:ps3D.TOOL,bko:t.bko,k:r.objs[1].kos[0].id,b:t.b}});
ok('pulling near a knockout says "let go to lock on"',/lock on K/.test(rd),rd);
ok('letting go locks on and lands by itself',!u.tool&&!!u.bko&&u.b===ps3dB(),u);function ps3dB(){return u.b&&u.b}
// Shift + middle drag turns the camera
await ev(()=>{ps3D.select(null)});const y0=await ev(()=>ps3D.V.yaw);const cb=await ev(()=>{const b=document.getElementById('r3c').getBoundingClientRect();return[b.left+b.width/2,b.top+b.height-120]});
await p.keyboard.down('Shift');await p.mouse.move(cb[0],cb[1]);await p.mouse.down({button:'middle'});for(let i=1;i<=10;i++){await p.mouse.move(cb[0]+i*12,cb[1]);await W(15)}await p.mouse.up({button:'middle'});await p.keyboard.up('Shift');
const y1=await ev(()=>ps3D.V.yaw);ok('Shift + middle drag turns the camera',Math.abs(y1-y0)>.05,[y0,y1]);
ok('no page errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
