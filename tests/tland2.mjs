// beta09l: turn the view while drawing; tap the far knockout or connector to line up and land
import {chromium} from 'playwright-core';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';const SHOT=process.argv[3];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1180,height:820},deviceScaleFactor:SHOT?2:1});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&window.psKO,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
await ev(()=>{const rm=ps3D.newRoom('Land room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:200,y:70,name:'JB-1'});B.z=A.z+20;
 A.kos=[{id:'ka',n:'K1',f:'top',size:'3/4"',o:0,d:3}];B.kos=[{id:'kb',n:'K1',f:'left',size:'3/4"',o:0,dn:2},{id:'kc',n:'K2',f:'top',size:'3/4"',o:0,d:2,con:{t:'LFMC',k:'90',w:'back'}}];
 rm.runs.push({id:'R1',a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',pts:[],af:'top',ao:0,ad:3,ako:'ka'});
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(130,80,20);V.dist=260;V.yaw=-.3;V.pit=.35;ps3D.save();ps3D.penStart('run','R1');ps3D.scene();ps3D.side()});await W(800);
ok('turn buttons show while drawing',await ev(()=>{const d=document.getElementById('r3turn');return d&&d.style.display==='grid'}));
let y0=await ev(()=>ps3D.V.yaw);await p.click('#r3turn [data-turn="r"]');await W(100);let y1=await ev(()=>ps3D.V.yaw);ok('⟳ turns the view 15°',Math.abs(y1-y0-Math.PI/12)<1e-6,[y0,y1]);
await p.click('#r3turn [data-turn="up"]');await W(50);await p.click('#r3turn [data-turn="l"]');await W(100);
// right-drag turns the view and draws nothing
y0=await ev(()=>ps3D.V.yaw);await p.mouse.move(700,500);await p.mouse.down({button:'right'});for(let i=1;i<=8;i++){await p.mouse.move(700+i*15,500);await W(15)}await p.mouse.up({button:'right'});await W(150);
let u=await ev(()=>({yaw:ps3D.V.yaw,n:ps3D.PEN?ps3D.PEN.pts.length:-1}));ok('right-drag turns the view while drawing, nothing drawn',u.yaw!==y0&&u.n===0,u);
// alt-drag too
y0=u.yaw;await p.keyboard.down('Alt');await p.mouse.move(700,500);await p.mouse.down();for(let i=1;i<=8;i++){await p.mouse.move(700-i*15,500);await W(15)}await p.mouse.up();await p.keyboard.up('Alt');await W(150);
u=await ev(()=>({yaw:ps3D.V.yaw,n:ps3D.PEN?ps3D.PEN.pts.length:-1}));ok('Alt-drag turns it too',u.yaw!==y0&&u.n===0,u);
// draw up 24 then land on JB-1 K1 (left side)
await ev(()=>{const A=ps3D.room().objs[0];ps3D.penAdd([A.x,A.y+A.h+24,A.z+3-A.d/2+0]);ps3D.scene()});await W(200);
await ev(()=>{const V=ps3D.V;V.yaw=-.3;V.pit=.35;V.tgt.set(130,80,20);ps3D.scene()});await W(200);
const sp=id=>ev(id=>{const r=ps3D.room(),F=psKO.find(r,id),t=r.runs[0],E=psHand.landPt(F.o,F.k,t),V=ps3D.V,cv=document.getElementById('r3c'),b=cv.getBoundingClientRect(),v=new V.T.Vector3(...E.at).project(V.cam);return[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]},id);
let q=await sp('kb');await p.mouse.click(q[0],q[1]);await W(300);
u=await ev(()=>{const r=ps3D.room(),t=r.runs[0],g=ps3D.route(t,r),B=r.objs[1],k=B.kos[0],want=psKO.kPt(B,k).p,e=g.pl[g.pl.length-1][1];return{b:t.b,bf:t.bf,bko:t.bko,tool:ps3D.TOOL,d:Math.hypot(e[0]-want[0],e[1]-want[1],e[2]-want[2]),degs:g.degs,pts:t.pts}});
ok('tap JB-1 K1: drawing ends there, tied to that knockout',u.b&&u.bf==='left'&&u.bko==='kb'&&!u.tool,u);
ok('run lands exactly on the knockout',u.d<.01,u);
ok('only square bends added (90s)',u.degs.every(d=>Math.abs(d-90)<1||d<1),u.degs);
// flex run to a liquid-tight 90 on JB-1 top: lands on the 90's outlet
await ev(()=>{const r=ps3D.room(),A=r.objs[0];A.kos.push({id:'kd',n:'K2',f:'top',size:'3/4"',o:-5,d:3});r.runs.push({id:'R2',a:A.id,b:null,size:'3/4"',t:'LFMC',wires:[],rt:'direct',pts:[],af:'top',ao:-5,ad:3,ako:'kd'});ps3D.save();ps3D.penStart('run','R2');const L=[A.x-5,A.y+A.h+30,A.z-A.d/2+3];ps3D.penAdd(L);ps3D.scene()});await W(200);
q=await ev(()=>{const r=ps3D.room(),F=psKO.find(r,'kc'),t=r.runs[1],E=psHand.landPt(F.o,F.k,t),V=ps3D.V,cv=document.getElementById('r3c'),b=cv.getBoundingClientRect(),v=new V.T.Vector3(...E.at).project(V.cam);return[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]});
await p.mouse.click(q[0],q[1]);await W(300);
u=await ev(()=>{const r=ps3D.room(),t=r.runs[1],g=ps3D.route(t,r),B=r.objs[1],G=psFit.geo(psKO.fakeRun(B,B.kos[1]),r,'a'),e=g.pl[g.pl.length-1][1],dir=g.pl[g.pl.length-1];return{b:t.b,cb:t.cb,cbw:t.cbw,d:Math.hypot(e[0]-G.out[0],e[1]-G.out[1],e[2]-G.out[2]),od:G.od,last:[dir[1][0]-dir[0][0],dir[1][1]-dir[0][1],dir[1][2]-dir[0][2]]}});
ok('flex run lands on the liquid-tight 90 outlet, coming in straight',u.cb==='90'&&u.cbw==='back'&&u.d<.01&&Math.abs(u.last[0]*u.od[0]+u.last[1]*u.od[1]+u.last[2]*u.od[2])>0,u);

ok('no page errors',errs.length===0,errs);
if(SHOT){await ev(()=>{const r=ps3D.room(),A=r.objs[0];A.kos.push({id:'ke',n:'K3',f:'top',size:'3/4"',o:5,d:3});r.runs.push({id:'R3',a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',pts:[],af:'top',ao:5,ad:3,ako:'ke'});ps3D.save();ps3D.penStart('run','R3');ps3D.penAdd([A.x+5,A.y+A.h+20,A.z-A.d/2+3]);const V=ps3D.V;V.tgt.set(120,85,15);V.dist=190;V.yaw=-.35;V.pit=.3;ps3D.scene();ps3D.side()});await W(700);await p.screenshot({path:SHOT})}
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
