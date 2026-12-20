// Stage 2 CAD view tools: views, redo, shortcuts, measure, flat view, layers, hide/isolate, cut view, edit points, tap a knockout, next to, landing-end strut offset
import {chromium} from 'playwright-core';
const PAGE=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860}});let p=await c.newPage();
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+PAGE);await p.waitForTimeout(1200);
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a);const near=(a,b,t=.01)=>Math.abs(a-b)<=t;const W=ms=>p.waitForTimeout(ms||150);
await ev(()=>{const r=ps3D.newRoom('T',240,216,144);ps3D.open(r.id);ps3D.addObj('panel');const A=r.objs[r.objs.length-1];A.x=60;A.z=3;A.rot=0;A.name='LP-1';ps3D.addObj('panel');const B=r.objs[r.objs.length-1];B.x=170;B.z=3;B.rot=0;B.name='LP-2';ps3D.scene()});
await W(300);
ok('CAD bar is there',await p.locator('#r3cad [data-cad="measure"]').count()===1&&await p.locator('#r3cad [data-cad="layers"]').count()===1);
ok('Side and Iso buttons',await p.locator('[data-r3a="vside"]').count()===1&&await p.locator('[data-r3a="viso"]').count()===1);
await p.click('[data-r3a="vside"]');await W();
ok('side view looks along the room',await ev(()=>Math.abs(ps3D.V.yaw-Math.PI/2)<1e-6&&ps3D.V.vk==='side'));
await p.click('[data-r3a="viso"]');await W();ok('iso view',await ev(()=>Math.abs(ps3D.V.yaw+Math.PI/4)<1e-6&&Math.abs(ps3D.V.pit-.6155)<1e-6));
// undo / redo
const n0=await ev(()=>ps3D.room().objs.length);
await ev(()=>ps3D.addObj('jbox'));await W();
await p.click('[data-r3a="undo"]');await W();ok('undo removes the box',await ev(()=>ps3D.room().objs.length)===n0);
await p.click('[data-r3a="redo"]');await W();ok('redo brings it back',await ev(()=>ps3D.room().objs.length)===n0+1);
await p.click('#r3c',{position:{x:5,y:5}});
await p.keyboard.press('Control+z');await W();ok('Ctrl+Z undoes',await ev(()=>ps3D.room().objs.length)===n0);
await p.keyboard.press('Control+y');await W();ok('Ctrl+Y redoes',await ev(()=>ps3D.room().objs.length)===n0+1);
await ev(()=>{const r=ps3D.room();r.objs.pop();ps3D.scene()});
await p.keyboard.press('2');await W();ok('key 2 = top view',await ev(()=>ps3D.V.vk==='top'));
// measure on the floor in the top view: two real taps
await p.keyboard.press('m');await W();ok('M starts measuring',await ev(()=>ps3D.TOOL==='measure'));
const sp=await ev(()=>{const V=ps3D.V,T=V.T,cv=document.getElementById('r3c'),b=cv.getBoundingClientRect();const f=(x,z)=>{const v=new T.Vector3(x,0,z).project(V.cam);return[(v.x+1)/2*b.width,(1-v.y)/2*b.height]};return[f(24,120),f(120,120)]});
await p.mouse.click(sp[0][0]+(await p.locator('#r3c').boundingBox()).x,sp[0][1]+(await p.locator('#r3c').boundingBox()).y);await W();
const bb=await p.locator('#r3c').boundingBox();await p.mouse.click(sp[1][0]+bb.x,sp[1][1]+bb.y);await W(250);
const M=await ev(()=>psCAD.S.msr.map(m=>({a:m.a,b:m.b,t:psCAD.mtext(m)})));
ok('measure records two points',M.length===1,M);
ok('measured about 8 ft across the floor',M.length&&Math.abs(Math.hypot(M[0].b[0]-M[0].a[0],M[0].b[2]-M[0].a[2])-96)<2,M);
ok('measure label shows',(await p.locator('#r3ms span').count())>=1);
await p.keyboard.press('Escape');await W();ok('Escape stops measuring, view stays open',await ev(()=>ps3D.TOOL===null&&!!document.getElementById('r3v')));
// snap to a conduit center line
await ev(()=>{const r=ps3D.room(),A=r.objs[0],B=r.objs[1];r.runs.push({id:'run1',a:A.id,b:B.id,size:'1"',t:'EMT',wires:[]});ps3D.scene()});
const sn=await ev(()=>{const r=ps3D.room(),g=ps3D.route(r.runs[0],r),s=g.pl[Math.floor(g.pl.length/2)],m=[(s[0][0]+s[1][0])/2,(s[0][1]+s[1][1])/2+.4,(s[0][2]+s[1][2])/2];return{q:psCAD.snapPt({point:{x:m[0],y:m[1],z:m[2]},object:{userData:{run:'run1'}}}),m}});
ok('measure snaps to the conduit center line',near(sn.q[1],sn.m[1]-.4,1e-6),sn);
// flat view
const d0=await ev(()=>ps3D.V.dist);await p.keyboard.press('o');await W();
const ov=await ev(()=>({fov:ps3D.V.cam.fov,d:ps3D.V.dist}));ok('flat view: long lens from far away',ov.fov===2&&ov.d>d0*10,ov);
await ev(()=>ps3D.view('top'));await W();
const pick=await ev(()=>{const V=ps3D.V,T=V.T,r=ps3D.room(),A=r.objs[0],cv=document.getElementById('r3c'),b=cv.getBoundingClientRect(),v=new T.Vector3(A.x-A.w/2+2,A.y+A.h,A.z+2).project(V.cam);return[(v.x+1)/2*b.width+b.left,(1-v.y)/2*b.height+b.top]});
await p.mouse.click(pick[0],pick[1]);await W();ok('picking still works in flat view',await ev(()=>ps3D.SEL===ps3D.room().objs[0].id));
await p.keyboard.press('o');await W();ok('flat view off restores the lens',await ev(()=>ps3D.V.cam.fov===32));
// coordinates readout
await p.mouse.move(pick[0],pick[1]+2);await W(200);const xy=await p.locator('#r3xy').innerText();ok('cursor readout shows where',/from left .*from back .*height/.test(xy),xy);
// layers
await p.click('[data-cad="layers"]');await W();
await p.locator('#r3p [data-cadl="conduit"]').uncheck();await W();
ok('conduit layer off hides conduit and stops picking it',await ev(()=>{const V=ps3D.V;return V.grp.children.filter(m=>m.userData.run&&!m.userData.sup).every(m=>!m.visible)&&!V.meshes.some(m=>m.userData.run)}));
await p.locator('#r3p [data-cadl="conduit"]').check();await W();ok('conduit layer back on',await ev(()=>ps3D.V.meshes.some(m=>m.userData.run)));
// hide and isolate
await ev(()=>ps3D.select(ps3D.room().objs[1].id));await p.keyboard.press('h');await W();
ok('H hides the selected panel',await ev(()=>{const id=ps3D.room().objs[1].id;return ps3D.V.grp.children.filter(m=>m.userData.id===id).every(m=>!m.visible)}));
await p.keyboard.press('u');await W();ok('U shows all',await ev(()=>{const id=ps3D.room().objs[1].id;return ps3D.V.grp.children.filter(m=>m.userData.id===id).every(m=>m.visible)}));
await ev(()=>ps3D.select('run1'));await p.keyboard.press('i');await W();
ok('Only this: run plus its two panels',await ev(()=>{const V=ps3D.V;const keys=new Set(V.meshes.map(m=>m.userData.id||m.userData.run).filter(Boolean));return keys.size===3&&keys.has('run1')}));
await p.keyboard.press('u');await W();
// cut view
await p.click('[data-cad="section"]');await W();await p.locator('#r3p [data-cads="on"]').check();await W();
ok('cut view sets 5 clipping planes',await ev(()=>ps3D.V.ren.clippingPlanes.length===5));
await p.fill('#r3p [data-r3f="cs.y1"]','4');await p.press('#r3p [data-r3f="cs.y1"]','Tab');await W();
ok('cut height 4 ft',await ev(()=>psCAD.S.sec.y1===48&&Math.abs(ps3D.V.ren.clippingPlanes[0].constant-48)<1e-9));
await p.locator('#r3p [data-cads="on"]').uncheck();await W();ok('cut view off',await ev(()=>ps3D.V.ren.clippingPlanes.length===0));
// edit points without redrawing
const L0=await ev(()=>{const r=ps3D.room();return ps3D.route(r.runs[0],r).len});
await ev(()=>ps3D.select('run1'));await W();
ok('Edit the points button on an automatic run',await p.locator('#r3p [data-cad="editpts"]').count()===1);
await p.click('#r3p [data-cad="editpts"]');await W();
const ep=await ev(()=>{const r=ps3D.room(),run=r.runs[0];return{pts:run.pts,rt:run.rt,len:ps3D.route(run,r).len}});
ok('route turned into typed points, same length',ep.rt==='direct'&&ep.pts.length>=2&&near(ep.len,L0,.05),{ep,L0});
ok('point fields show',await p.locator('#r3p [data-r3f="q.0.y"]').count()===1);
await p.fill('#r3p [data-r3f="q.0.y"]','10');await p.press('#r3p [data-r3f="q.0.y"]','Tab');await W();
ok('typing a height moves that point',await ev(()=>ps3D.room().runs[0].pts[0][1]===120));
// tap a knockout spot
const fa=await ev(()=>{const A=ps3D.room().objs[0];return psCAD.faceAt(A,{x:A.x+3.1,y:A.y+A.h,z:A.z})});
ok('tap on top 3" right of center',fa&&fa.face==='top'&&fa.off===3,fa);
const fs=await ev(()=>{const A=ps3D.room().objs[0];return psCAD.faceAt(A,{x:A.x-A.w/2,y:A.y+A.h-8,z:A.z+1})});
ok('tap on left side 8" down',fs&&fs.face==='left'&&fs.dn===8,fs);
// next to the others at locknut spacing
await ev(()=>{const r=ps3D.room(),A=r.objs[0];r.runs.push({id:'run2',a:A.id,b:null,stub:24,size:'3/4"',t:'EMT',wires:[]});r.runs[0].ao=0;ps3D.select('run2')});await W();
await p.click('#r3p [data-cad="nextto"]');await W();
const ao=await ev(()=>ps3D.room().runs.find(x=>x.id==='run2').ao);
ok('next to: 1" and 3/4" on locknut centers',near(Math.abs(ao),(1.71875+1.390625)/2+.25,1e-3),ao);
// landing-end strut offset on a group that lands on a second panel
await ev(()=>{const r=ps3D.room();r.runs=[];ps3D.select(r.objs[0].id)});await W();
await p.fill('#r3p [data-r3f="k.n"]','2');await p.press('#r3p [data-r3f="k.n"]','Tab');
await p.click('[data-r3a="gmake"]');await W();await p.fill('#penLen','4');await p.click('[data-r3a="pty"][data-d="up"]');await W(100);await ev(()=>ps3D.penDone());await W();
const lk=await ev(()=>{const r=ps3D.room(),bk=ps3D.banks(r)[0],B=r.objs[1];bk.b=B.id;bk.bf='top';bk.rt='square';bk.pts=null;bk.lay.strut='deep';ps3D.scene();const G=ps3D.bankGeo(bk,r),M=r.runs.filter(x=>x.bk===bk.id);return M.map(m=>{const g=G[m.id],P=g.pts,n=P.length;return{n,degs:g.degs.map(d=>Math.round(d)),end:P[n-1],pre:P[n-2],kick:g.kick&&{dl:g.kick.dl,dlB:g.kick.dlB},B:[B.x,B.y+B.h,B.z]}})});
ok('group lands with two 30 degree bends above the second panel too',lk.every(x=>x.degs.filter(d=>d===30).length===4),lk);
ok('last leg drops straight into the knockout',lk.every(x=>near(x.end[0],x.pre[0],1e-6)&&near(x.end[2],x.pre[2],1e-6)&&x.pre[1]>x.end[1]),lk);
ok('landing knockout is on the second panel top',lk.every(x=>near(x.end[1],x.B[1],1e-6)),lk);
// shared conduit geometry
ok('conduit pieces share one geometry',await ev(()=>{const g=ps3D.V.grp.children.filter(m=>m.userData.run&&!m.userData.sup).map(m=>m.geometry);return g.length>1&&g.every(x=>x===g[0])}));
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
