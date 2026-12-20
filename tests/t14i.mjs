import {chromium} from 'playwright-core';
const PAGE=process.argv[2]||'/tmp/merge/p73.html';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860}});const p=await c.newPage();
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+PAGE);await p.waitForTimeout(1200);
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x))}};
const ev=(f,a)=>p.evaluate(f,a);
await ev(()=>{const r=ps3D.newRoom('T',240,180,120);ps3D.open(r.id)});await p.waitForTimeout(300);
// L-shape preset via button
await p.click('#r3v [data-r3s="room"]');await p.click('#r3v [data-r3a="sh"][data-k="L"]');await p.waitForTimeout(200);
let s=await ev(()=>{const r=ps3D.rooms()[0];return{pts:r.pts,w:r.w,l:r.l,d:r.doors[0]}});
ok('L-shape 6 corners',s.pts&&s.pts.length===6,s);ok('door kept on a wall',s.d.e!=null,s.d);
ok('corner list shown',await p.locator('#r3p [data-r3f="p.3.x"]').count()===1);
// panel in the cut-out = outside
let n=await ev(()=>{const r=ps3D.rooms()[0];ps3D.addObj('panel');const o=r.objs[r.objs.length-1];o.x=200;o.z=170;o.rot=180;return ps3D.check(r).filter(x=>x.id===o.id&&x.st==='bad').map(x=>x.t)});
ok('panel in cut-out flagged outside',n.some(t=>/outside the room/.test(t)),n);
// edit a corner by typing feet
await p.click('#r3v [data-r3s="room"]');await p.fill('#r3p [data-r3f="p.2.z"]','10');await p.press('#r3p [data-r3f="p.2.z"]','Tab');await p.waitForTimeout(200);
s=await ev(()=>ps3D.rooms()[0].pts);ok('corner typed in feet',s[2][1]===120,s);
// self-crossing rejected
let er=await ev(()=>{const r=ps3D.rooms()[0];return ps3D.setShape(r,[[0,0],[100,100],[100,0],[0,100]])});ok('crossing walls rejected',/cross/.test(er||''),er);
// angled corner preset + working space against angled wall
await p.click('#r3v [data-r3s="room"]');await p.click('#r3v [data-r3a="sh"][data-k="cut"]');await p.waitForTimeout(200);
s=await ev(()=>ps3D.rooms()[0].pts.length);ok('angled corner 5 corners',s===5,s);
// back to rectangle
await p.click('#r3v [data-r3a="sh"][data-k="rect"]');await p.waitForTimeout(200);
s=await ev(()=>{const r=ps3D.rooms()[0];return{p:r.pts,d:r.doors[0]}});ok('rectangle again, door on letter wall',!s.p&&!!s.d.wall,s);
// draw the outline by tapping
await p.click('#r3v [data-r3a="draw"]');await p.waitForTimeout(300);
const W=[[0,0],[180,0],[180,96],[96,96],[96,180],[0,180]];
for(const q of W){const xy=await ev(q=>{const V=ps3D.V,T=window.THREE3;const v=new T.Vector3(q[0],0,q[1]).project(V.cam);const c=document.getElementById('r3c').getBoundingClientRect();return[c.left+(v.x+1)/2*c.width,c.top+(1-v.y)/2*c.height]},q);await p.mouse.click(xy[0],xy[1]);await p.waitForTimeout(80)}
await p.screenshot({path:'/tmp/pwtest/i_draw.png'});
await p.click('#r3v [data-r3a="dfin"]');await p.waitForTimeout(300);
s=await ev(()=>ps3D.rooms()[0].pts);ok('drawn outline 6 corners',s&&s.length===6,s);
await p.screenshot({path:'/tmp/pwtest/i_lroom.png'});
// beams and columns
await ev(()=>{const r=ps3D.rooms()[0];r.objs=[];r.runs=[];r.pts=null;delete r.pts;r.w=240;r.l=180;r.h=120;ps3D.scene()});
n=await ev(()=>{const r=ps3D.rooms()[0];ps3D.addObj('panel');const P=r.objs[0];P.x=60;P.z=3;P.rot=0;P.v=120;ps3D.addObj('beam');const B=r.objs[1];B.rot=90;B.w=180;B.x=60;B.z=90;B.y=70;B.h=14;ps3D.scene();return ps3D.check(r).filter(x=>x.id===P.id&&x.st==='bad').map(x=>x.t)});
ok('low beam in working space flagged',n.some(t=>/beam, bottom at/.test(t)),n);
n=await ev(()=>{const r=ps3D.rooms()[0],B=r.objs[1];B.y=106;return ps3D.check(r).filter(x=>x.id===r.objs[0].id).map(x=>x.st+':'+x.t)});
ok('high beam over panel = check, not fail',n.some(t=>/^chk:.*structural ceiling/.test(t))&&!n.some(t=>/^bad:.*beam/.test(t)),n);
n=await ev(()=>{const r=ps3D.rooms()[0];ps3D.addObj('col');const C=r.objs[2];C.x=60;C.z=30;return ps3D.check(r).filter(x=>x.id===r.objs[0].id&&x.st==='bad').map(x=>x.t)});
ok('column in working space flagged',n.some(t=>/\(column\) is inside the working space/.test(t)),n);
n=await ev(()=>{const r=ps3D.rooms()[0],C=r.objs[2];C.x=60;C.z=6;return ps3D.check(r).filter(x=>x.id===r.objs[0].id&&x.st==='bad').map(x=>x.t)});
ok('panel into column flagged',n.some(t=>/Runs into/.test(t)),n);
// drag blocking: put column beside the panel, drag the panel into it
await ev(()=>{const r=ps3D.rooms()[0],C=r.objs[2];C.x=100;C.z=6;r.objs[1].y=106;ps3D.view('top');ps3D.scene()});
const sel=await ev(()=>{const r=ps3D.rooms()[0],o=r.objs[0],V=ps3D.V,T=window.THREE3;const v=new T.Vector3(o.x,o.y+o.h/2,o.z).project(V.cam),v2=new T.Vector3(o.x+40,0,o.z).project(V.cam);const c=document.getElementById('r3c').getBoundingClientRect();return[c.left+(v.x+1)/2*c.width,c.top+(1-v.y)/2*c.height,c.left+(v2.x+1)/2*c.width]});
await p.mouse.click(sel[0],sel[1]);await p.waitForTimeout(150);
await p.mouse.move(sel[0],sel[1]);await p.mouse.down();await p.mouse.move(sel[2],sel[1],{steps:6});await p.mouse.up();await p.waitForTimeout(150);
s=await ev(()=>{const r=ps3D.rooms()[0];return{x:r.objs[0].x,sel:true,tip:document.getElementById('r3tip').textContent}});
ok('drag into column blocked',s.x<=100-6-10+.5,s);
// conduit: true radius and length
s=await ev(()=>{const g=ps3D.bendPath([[0,0,0],[0,100,0],[100,100,0]],4.5);return{len:g.len,d:g.degs,b:g.bends}});
const exp=100-4.5+100-4.5+Math.PI/2*4.5;ok('90 at 4.5" radius: developed length',Math.abs(s.len-exp)<.01&&s.d[0]===90,{s,exp});
await ev(()=>{const r=ps3D.rooms()[0];r.objs=r.objs.slice(0,1);r.objs[0].x=40;ps3D.addObj('panel');const B=r.objs[1];B.x=200;B.z=3;r.runs.push({id:'run1',a:r.objs[0].id,b:B.id,size:'3/4"',t:'EMT',wires:[]});ps3D.scene()});
s=await ev(()=>{const r=ps3D.rooms()[0],g=ps3D.route(r.runs[0],r);return{b:g.bends,d:g.degs,len:g.len,c:ps3D.check(r).filter(x=>x.id==='run1').map(x=>x.st+':'+x.art+':'+x.t)}});
ok('auto run 2 bends of 90',s.b===2&&s.d.every(x=>x===90),s);ok('no supports = fail',s.c.some(t=>/^bad:358.30/.test(t)),s.c);
// select run, place straps through the panel
await ev(()=>{window.__sel=1});
await ev(()=>{const r=ps3D.rooms()[0];/* select via NEC list */});
await p.click('#r3v [data-r3s="nec"]');await p.click('#r3p [data-r3go="run1"]');await p.waitForTimeout(200);
await p.click('#r3p [data-r3a="sauto"][data-t="strap"]');await p.waitForTimeout(200);
s=await ev(()=>{const r=ps3D.rooms()[0];return{n:r.runs[0].sup.length,c:ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='358.30').map(x=>x.st+':'+x.t)}});
ok('auto straps pass',s.n>=3&&s.c[0].startsWith('ok'),s);
// PVC 1" closer spacing
s=await ev(()=>{const r=ps3D.rooms()[0],u=r.runs[0];u.t='PVC';u.size='1"';const c=ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='352.30').map(x=>x.st+':'+x.t);u.t='EMT';u.size='3/4"';return c});
ok('PVC 1" needs 3 ft spacing',s[0]&&s[0].startsWith('bad')&&/3'/.test(s[0]),s);
// tight radius under minimum
s=await ev(()=>{const r=ps3D.rooms()[0],u=r.runs[0];u.rad=3;const c=ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='358.24').map(x=>x.st+':'+x.t);delete u.rad;return c});
ok('radius under Table 2 minimum flagged',s[0]&&s[0].startsWith('bad'),s);
// hangers to a beam -> beam clamp; trapeze -> strut
s=await ev(()=>{const r=ps3D.rooms()[0];r.objs=r.objs.filter(o=>o.type!=='col');const g=ps3D.route(r.runs[0],r);ps3D.autoSup(r.runs[0],g,'hang');return ps3D.mats(r).filter(x=>x[0]==='Supports').map(x=>x[1]+' '+x[2]+' '+x[3])});
ok('hangers: rod + anchors/clamps listed',s.some(t=>/all-thread/.test(t))&&s.some(t=>/conduit hanger/.test(t)),s);
s=await ev(()=>{const r=ps3D.rooms()[0];const g=ps3D.route(r.runs[0],r);ps3D.autoSup(r.runs[0],g,'trap');return ps3D.mats(r).filter(x=>x[0]==='Supports').map(x=>x[1]+' '+x[2]+' '+x[3])});
ok('trapezes: strut + strut straps listed',s.some(t=>/FT 1-5\/8" strut/.test(t))&&s.some(t=>/strut strap/.test(t)),s);
// factory elbows
s=await ev(()=>{const r=ps3D.rooms()[0];r.runs[0].bm='elbow';r.runs[0].rad=24;const m=ps3D.mats(r).filter(x=>/elbow/.test(x[3])).map(x=>x[1]+' '+x[3]);delete r.runs[0].rad;return m});
ok('factory sweeps listed with radius',s.some(t=>/^2 .*90° elbow, 24" radius/.test(t)),s);
// draw a path through the UI
await p.click('#r3v [data-r3s="nec"]');await p.click('#r3p [data-r3go="run1"]');await p.waitForTimeout(150);
await p.click('#r3p [data-r3a="pdraw"]');await p.waitForTimeout(300);
for(const q of [[40,60],[200,60]]){const xy=await ev(q=>{const V=ps3D.V,T=window.THREE3,r=ps3D.rooms()[0];const g=ps3D.route(r.runs[0],r);const v=new T.Vector3(q[0],g.E,q[1]).project(V.cam);const c=document.getElementById('r3c').getBoundingClientRect();return[c.left+(v.x+1)/2*c.width,c.top+(1-v.y)/2*c.height]},q);await p.mouse.click(xy[0],xy[1]);await p.waitForTimeout(80)}
await p.click('#r3p [data-r3a="pfin"]');await p.waitForTimeout(300);
s=await ev(()=>{const r=ps3D.rooms()[0],u=r.runs[0],g=ps3D.route(u,r);return{pts:u.pts,b:g.bends,d:g.degs}});
ok('drawn path: 2 points, 4 bends',s.pts&&s.pts.length===2&&s.b===4,s);
// wall hug: tap 3" from back wall -> snaps to rad+.25
s=await ev(()=>ps3D.rooms&&null);
// rise: raise point 2 by 2 ft
await p.fill('#r3p [data-r3f="q.1.y"]',"8'");await p.press('#r3p [data-r3f="q.1.y"]','Tab');await p.waitForTimeout(150);
s=await ev(()=>{const r=ps3D.rooms()[0],g=ps3D.route(r.runs[0],r);return{b:g.bends,d:g.degs}});
ok('height change makes angled bends',s.b>=4&&s.d.some(x=>x!==90),s);
await ev(()=>{ps3D.view('3d')});await p.waitForTimeout(300);await p.screenshot({path:'/tmp/pwtest/i_runs.png'});
// old room data (no pts, old run) still works
s=await ev(()=>{const r={id:'old',name:'Old',w:144,l:120,h:108,wall:'c2',doors:[{id:'d',wall:'S',at:24,w:36,h:84,swing:'out',panic:false}],objs:[{id:'a',type:'panel',name:'P',w:20,d:6,h:48,y:30,x:30,z:3,rot:0,v:120,a:225,cond:'auto'},{id:'b',type:'jbox',name:'B',w:12,d:6,h:12,y:84,x:120,z:3,rot:0,v:0,a:0}],runs:[{id:'u',a:'a',b:'b',size:'3/4"',t:'EMT',wires:[{n:4,s:'12'}]}]};ps3D.rooms().push(r);return{c:ps3D.check(r).length,m:ps3D.mats(r).length}});
ok('old room still checks',s.c>3&&s.m>3,s);
ok('no page errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();
