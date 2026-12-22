// beta09q: bend angle choice on the drawing arrows (touch, iPad size)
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
await ev(()=>localStorage.removeItem('ps3d:penang'));
await tap('#r3guide [data-easy="ko"]');await tap('#r3p [data-kof="top"]');await tap('#r3p [data-koa="add"]');await W(200);await tap('#r3guide [data-koa^="draw:"]');await W(300);
await p.waitForSelector('#r3draw [data-hang]',{timeout:5000}).catch(()=>{});ok('drawing bar has Bend 90 45 30 22.5 15 10',await ev(()=>[...document.querySelectorAll('#r3draw [data-hang]')].map(b=>b.dataset.hang).join()==='90,45,30,22.5,15,10'));
ok('90 is the default: six square arrows',await ev(()=>psHand.ang()===90&&psHand.H.arrows.length===6));
await ev(()=>{const L=psHand.H.L;ps3D.penAdd([L[0],L[1]+12,L[2]]);ps3D.scene();ps3D.side()});await W(300);
await tap('#r3draw [data-hang="30"]');await W(300);
let u=await ev(()=>psHand.H.arrows.map(a=>a.nm));ok('pick 30°: arrows are Straight on, Up/Down/Left/Right 30°',u.length===5&&u.includes('Right 30°')&&u.includes('Straight on'),u);
// drag the Right 30° arrow with a finger-like mouse drag
const tip=await ev(()=>{const a=psHand.H.arrows.find(a=>a.nm==='Right 30°'),V=ps3D.V,cv=document.getElementById('r3c'),bb=cv.getBoundingClientRect(),pr=q=>{const v=new V.T.Vector3(...q).project(V.cam);return[(v.x+1)/2*bb.width+bb.left,(1-v.y)/2*bb.height+bb.top]},L=psHand.H.L;return[pr(a.tip),pr([L[0]+a.v[0]*20,L[1]+a.v[1]*20,L[2]+a.v[2]*20]),pr(L)]});
const t0=tip[0],dir=[tip[1][0]-tip[2][0],tip[1][1]-tip[2][1]];await p.mouse.move(t0[0],t0[1]);await p.mouse.down();for(let i=1;i<=12;i++){await p.mouse.move(t0[0]+dir[0]*i/12,t0[1]+dir[1]*i/12);await W(15)}
const rd=await ev(()=>document.getElementById('penRd').textContent);await p.mouse.up();await W(300);
ok('readout names the angled pull',/Right 30°/.test(rd),rd);
u=await ev(()=>{const r=ps3D.room(),t=r.runs[r.runs.length-1],g=ps3D.route(t,r);return{n:ps3D.PEN.pts.length,degs:g.degs.map(d=>Math.round(d*100)/100)}});
ok('the bend is exactly 30°',u.n===2&&u.degs.some(d=>Math.abs(d-30)<.05),u);
for(const a of [22.5,15,10]){await tap('#r3draw [data-hang="'+a+'"]');await W(200);
 u=await ev(a=>{const v=psHand.H.arrows.filter(x=>x.k!=='ahead').sort((x,y)=>x.v[1]-y.v[1])[0].v,L=psHand.H.L;ps3D.penAdd([L[0]+v[0]*5,L[1]+v[1]*5,L[2]+v[2]*5]);ps3D.scene();const r=ps3D.room(),t=r.runs[r.runs.length-1],g=ps3D.route(t,r);return {d:g.degs.map(d=>Math.round(d*100)/100)}},a);u=u.d;
 ok(a+'° pull bends exactly '+a+'°',u.some(d=>Math.abs(d-a)<.05),u)}
await tap('#r3draw [data-hang="45"]');await W(200);if(SHOT)await p.screenshot({path:SHOT});
await tap('#r3draw [data-hang="90"]');await W(200);ok('back to 90: six square arrows',await ev(()=>psHand.H.arrows.length===6));
ok('bend list reads the angled bends',await ev(()=>{const r=ps3D.room(),t=r.runs[r.runs.length-1];return psBendList.list(t,r).rows.length>=4}));
ok('no page errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
