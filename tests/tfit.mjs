// beta09j: true-size connectors (flex 90 turns the pipe), couplings, material counts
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
await ev(()=>{const rm=ps3D.newRoom('Fit room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 ps3D.addObj('panel');const A=rm.objs[0];A.name='LP-1';A.x=80;ps3D.addObj('jbox');const B=rm.objs[1];B.name='JB-1';B.x=200;B.y=60;B.z=A.z;
 const run={id:'R1',a:A.id,b:B.id,size:'3/4"',t:'LFMC',wires:[],af:'top',ao:0,ad:3,bf:'left',bo:0};rm.runs.push(run);
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(A.x+10,A.y+A.h+2,A.z);V.dist=40;V.yaw=-.6;V.pit=.35;ps3D.select('R1');ps3D.save();ps3D.scene()});await W(300);
let u=await ev(()=>{let n=0;ps3D.V.grp.traverse(x=>{if(x.userData&&x.userData.fit)n++});return n});ok('connectors drawn at both ends',u>=4,u);
await ev(()=>{psEasy3D.E.tab='more';ps3D.side()});await W(150);ok('run card has a Connectors section with Straight/45/90',await ev(()=>{const t=document.getElementById('r3p').innerHTML;return /Connectors/.test(t)&&/data-fit="a:k:90"/.test(t)&&/data-fit="a:k:45"/.test(t)}));
const g0=await ev(()=>{const r=ps3D.room(),g=ps3D.route(r.runs[0],r);return{p0:g.pl[0][0],len:g.len}});
// flex 90 at the panel
await ev(()=>{const s=document.querySelector('[data-fit="a:k:90"]');s.click()});await W(200);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],A=r.objs[0],g=ps3D.route(run,r),G=psFit.geo(run,r,'a'),top=A.y+A.h,X=ps3D.axes(A);return{ca:run.ca,p0:g.pl[0][0],d0:g.pl[0][1],top,H:G.d.H,D:G.d.D,w:G.w,out:G.out,ko:G.E.q.p,Rt:X.Rt}});
ok('3/4" liquid-tight 90: pipe center 1-13/32" above the panel top, outlet 1-5/8" from the knockout',u.ca==='90'&&Math.abs(u.H-1.41)<.01&&Math.abs(u.D-1.63)<.01&&Math.abs(u.out[1]-(u.top+1.41))<.01,u);
ok('route starts at the 90 outlet, running sideways toward the box',Math.hypot(u.p0[0]-u.out[0],u.p0[1]-u.out[1],u.p0[2]-u.out[2])<.01&&Math.abs(u.out[0]-u.ko[0]-1.63)<.01&&u.w==='right',u);
// pick direction
await ev(()=>document.querySelector('[data-fit="a:w:front"]').click());await W(150);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],G=psFit.geo(run,r,'a');return{w:G.w,dz:G.out[2]-G.E.q.p[2],cw:run.caw}});ok('pick Front: the 90 turns to the front',u.w==='front'&&Math.abs(u.dz-1.63)<.01&&u.cw==='front',u);
await ev(()=>document.querySelector('[data-fit="a:w:auto"]').click());await W(100);
// own numbers
await ev(()=>{const i=document.querySelector('[data-fitv="a:H"]');i.value='1-3/4';i.dispatchEvent(new Event('change',{bubbles:true}))});await W(150);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],G=psFit.geo(run,r,'a');return{H:G.d.H,c:run.cdim}});ok('typed height used (1-3/4")',u.H===1.75,u);
ok('Use typical sizes button shows',await ev(()=>!!document.querySelector('[data-fit="a:typ:1"]')));await ev(()=>document.querySelector('[data-fit="a:typ:1"]').click());await W(100);
ok('back to typical',await ev(()=>{const r=ps3D.room(),run=r.runs[0];return psFit.geo(run,r,'a').d.H===1.41}));
// side 90 on the box end turning down
await ev(()=>document.querySelector('[data-fit="b:k:90"]').click());await W(150);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],g=ps3D.route(run,r),G=psFit.geo(run,r,'b'),last=g.pl[g.pl.length-1][1];return{w:G.w,out:G.out,last}});
ok('box end 90 too: route ends at its outlet',Math.hypot(u.last[0]-u.out[0],u.last[1]-u.out[1],u.last[2]-u.out[2])<.01,u);
// 45
await ev(()=>document.querySelector('[data-fit="a:k:45"]').click());await W(150);
u=await ev(()=>{const r=ps3D.room(),run=r.runs[0],G=psFit.geo(run,r,'a');return{od:G.od,k:G.d.k}});ok('45 connector leaves at 45°',u.k==='45'&&Math.abs(u.od[1]-Math.SQRT1_2)<.01,u);
// material list
u=await ev(()=>ps3D.mats(ps3D.room()).map(x=>x.join('|')).join('\n'));ok('material list: 1 LFMC 45 + 1 LFMC 90 connector',/1\|EA\|3\/4" .*45° connector/.test(u)&&/1\|EA\|3\/4" .*90° connector/.test(u),u);
// EMT: set-screw vs compression, couplings every 10 ft
await ev(()=>{const r=ps3D.room(),run=r.runs[0];run.t='EMT';run.e=100;delete run.ca;delete run.cb;r.objs[1].x=330;ps3D.save();ps3D.select('R1')});await W(200);
ok('EMT choices are set-screw / compression',await ev(()=>!!document.querySelector('[data-fit="a:k:ss"]')&&!!document.querySelector('[data-fit="a:k:comp"]')&&!document.querySelector('[data-fit="a:k:90"]')));
await ev(()=>document.querySelector('[data-fit="a:k:comp"]').click());await W(150);
u=await ev(()=>{const r=ps3D.room(),g=ps3D.route(r.runs[0],r);let n=0;ps3D.V.grp.traverse(x=>{if(x.userData&&x.userData.fit)n++});return{m:ps3D.mats(r).map(x=>x.join('|')).join('\n'),len:g.len,n}});
ok('EMT compression counted',/1\|EA\|3\/4" EMT compression connector/.test(u.m)&&/1\|EA\|3\/4" EMT connector/.test(u.m),u.m);
ok('couplings drawn every 10 ft',u.n>=3+Math.floor((u.len-6)/120),u);
ok('no page errors',errs.length===0,errs);
if(SHOT){await ev(()=>{const r=ps3D.room(),run=r.runs[0];run.t='LFMC';run.ca='90';run.cb='90';delete run.e;r.objs[1].x=140;const A=r.objs[0],V=ps3D.V;V.tgt.set(A.x+14,A.y+A.h+4,A.z);V.dist=46;V.yaw=-.45;V.pit=.3;ps3D.save();ps3D.select('R1')});await W(400);await p.screenshot({path:SHOT})}
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
