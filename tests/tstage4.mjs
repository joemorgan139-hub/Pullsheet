// Stage 4: automatic routing (3 choices), clash list, strut racks, circuits apart from raceways
import {chromium} from 'playwright-core';
const PAGE=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860}});let p=await c.newPage();
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+PAGE);await p.waitForTimeout(1200);
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a);const W=ms=>p.waitForTimeout(ms||150);
await ev(()=>{const r=ps3D.newRoom('T',360,216,144);ps3D.open(r.id);r.objs=[];const add=(t,o)=>{ps3D.addObj(t);Object.assign(r.objs[r.objs.length-1],o);return r.objs[r.objs.length-1]};
 const A=add('panel',{x:40,z:3,rot:0,name:'LP-1'}),B=add('panel',{x:320,z:3,rot:0,name:'LP-2'});add('col',{x:180,z:40,w:12,d:80,h:144,y:0,name:'Wall chase'});
 r.runs.push({id:'run1',a:A.id,b:B.id,size:'1"',t:'EMT',wires:[]});ps3D.select('run1')});await W(300);
let s=await ev(()=>psRoute.clashes(ps3D.room()).filter(c=>c.a==='run1'));
ok('automatic route goes through the chase: hard clash listed',s.some(c=>c.kind==='hard'&&/Wall chase/.test(c.t)),s);
ok('Find a route button',await p.locator('#r3p [data-cad="rfind"]').count()===1);
const t0=Date.now();await p.click('#r3p [data-cad="rfind"]');await p.waitForFunction(()=>psRoute.OPTS&&psRoute.OPTS.list,null,{timeout:20000});const dt=Date.now()-t0;await W(200);
const O=await ev(()=>psRoute.OPTS.list.map(o=>({k:o.k,len:o.len,bends:o.bends,hard:o.hard,E:o.E,pts:o.pts})));
ok('at least 2 different route choices',O.length>=2,O);ok('routes found in under 5 s',dt<5000,dt);
ok('no route choice has a hard clash',O.every(o=>o.hard===0),O);
const fb=O.find(o=>o.k==='bends'),sh=O.find(o=>o.k==='short');ok('fewest bends has no more bends than shortest',!fb||!sh||fb.bends<=sh.bends,{fb,sh});
ok('choices are drawn as dashed lines',await ev(()=>ps3D.V.grp.children.filter(m=>m.isLine&&m.material&&m.material.isLineDashedMaterial).length)===O.length);
ok('cards show each choice',await p.locator('#r3p [data-cad="ruse"]').count()===O.length);
await p.click('#r3p [data-cad="ruse"][data-i="0"]');await W(200);
s=await ev(()=>{const r=ps3D.room(),run=r.runs[0];return{pts:run.pts,cl:psRoute.clashes(r).filter(c=>c.a==='run1'&&c.kind==='hard'),g:ps3D.route(run,r).degs}});
ok('Use this: run follows the route and clears the chase',Array.isArray(s.pts)&&s.pts.length>=2&&s.cl.length===0,s);
ok('route legs are square (90s only)',s.g.every(d=>Math.abs(d-90)<.5),s.g);
// run vs run clash and clearance
s=await ev(()=>{const r=ps3D.room(),A=r.objs[0],B=r.objs[1];r.runs.push({id:'run2',a:A.id,b:B.id,size:'3/4"',t:'EMT',wires:[],pts:JSON.parse(JSON.stringify(r.runs[0].pts)),rt:'square'});const c1=psRoute.clashes(r).filter(c=>c.b==='run2'||c.a==='run2');r.runs[1].ao=-1.4;r.runs[1].pts=r.runs[0].pts.map(q=>[q[0],q[1]-1.2,q[2]]);const c2=psRoute.clashes(r).filter(c=>(c.a==='run1'&&c.b==='run2'));r.runs.pop();return{c1,c2}});
ok('two runs on the same path: hard clash',s.c1.some(c=>c.kind==='hard'),s.c1);
// foreign duct close by
s=await ev(()=>{const r=ps3D.room(),g=ps3D.route(r.runs[0],r),q=ps3D.pathAt(g,g.len/2).p;ps3D.addObj('other');const d=r.objs[r.objs.length-1];Object.assign(d,{x:q[0],z:q[2]+30,y:q[1]-4,w:40,d:24,h:8,name:'Duct'});const c=psRoute.clashes(r).filter(x=>x.b===d.id);d.z=q[2]+12+.5+1;const c2=psRoute.clashes(r).filter(x=>x.b===d.id);r.objs.pop();return{c,c2}});
ok('duct far away: nothing',s.c.length===0,s.c);ok('duct 1" off the conduit: too close (soft)',s.c2.length===1&&s.c2[0].kind==='soft',s.c2);
// clash list in Tools
await p.click('#r3cad [data-cad="tools"]');await W();ok('Tools has the clash list',/Clashes/.test(await p.locator('#r3p').innerText()));
// racks
await ev(()=>ps3D.select('run1'));await W();await p.click('#r3p [data-cad="rhang"]');await W(300);
s=await ev(()=>{const r=ps3D.room(),run=r.runs[0],racks=r.objs.filter(o=>o.type==='rack');return{n:racks.length,sup:run.sup.map(x=>x.t+':'+x.s),chk:ps3D.check(r).filter(x=>x.id==='run1'&&x.art==='358.30').map(x=>x.st+':'+x.t),mats:ps3D.mats(r).filter(x=>x[0]==='Supports').map(x=>x[1]+' '+x[2]+' '+x[3]),racks:racks.map(o=>({y:o.y,w:o.w,rot:o.rot}))}});
ok('racks placed along the level part',s.n>=3,s);ok('each rack clamps the conduit (support type rack)',s.sup.length===s.n&&s.sup.every(x=>x.startsWith('rack')),s.sup);
ok('rack under the conduit, wide enough',s.racks.every(o=>o.w>=7),s.racks);
ok('rack material: strut, rod, anchors, clamps',s.mats.some(x=>/1-5\/8" strut$/.test(x))&&s.mats.some(x=>/all-thread/.test(x))&&s.mats.some(x=>/strut strap/.test(x)),s.mats);
ok('racks drawn with rods',await ev(()=>{const r=ps3D.room(),id=r.objs.find(o=>o.type==='rack').id,m=ps3D.V.grp.children.find(x=>x.userData.id===id);return m&&m.children.filter(x=>x.geometry&&x.geometry.type==='CylinderGeometry').length===2}));
await ev(()=>ps3D.select(ps3D.room().objs.find(o=>o.type==='rack').id));await W();
await p.selectOption('#r3p [data-r3f="rk.tiers"]','2');await W();
ok('rack tiers setting',await ev(()=>{const r=ps3D.room(),o=r.objs.find(o=>o.type==='rack');const m=ps3D.V.grp.children.find(x=>x.userData.id===o.id);return o.tiers===2&&m.children.length===4}));
// circuits
await p.click('#r3cad [data-cad="tools"]');await W();
await p.click('#r3p [data-cad="ckadd"]');await W();await p.click('#r3p [data-cad="ckadd"]');await W();
await p.fill('#r3p [data-r3f="ck.0.name"]','LP1-1,3');await p.press('#r3p [data-r3f="ck.0.name"]','Tab');await W();
await p.fill('#r3p [data-r3f="ck.1.n"]','3');await p.press('#r3p [data-r3f="ck.1.n"]','Tab');await W();
await p.selectOption('#r3p [data-r3f="ck.1.size"]','10');await W();await p.selectOption('#r3p [data-r3f="ck.1.g"]','10');await W();
ok('two circuits kept in the project',await ev(()=>PM.circuits.length===2&&PM.circuits[0].name==='LP1-1,3'&&PM.circuits[1].size==='10'));
await ev(()=>ps3D.select('run1'));await W();
const boxes=p.locator('#r3p [data-ckrun]');ok('run lists the circuits to tick',await boxes.count()===2);
await boxes.nth(0).check();await W();await p.locator('#r3p [data-ckrun]').nth(1).check();await W();
s=await ev(()=>{const r=ps3D.room(),run=r.runs[0];return{w:run.wires,ck:run.ckts,fill:ps3D.check(r).filter(x=>x.id==='run1'&&/Ch\. 9/.test(x.art)).map(x=>x.t),L:psRoute.ckLen(PM.circuits[0]),g:ps3D.route(run,r).len}});
ok('wires come from circuits: 2 #12 + 3 #10 + one #10 ground',JSON.stringify(s.w.sort((a,b)=>a.s.localeCompare(b.s)))===JSON.stringify([{n:4,s:'10'},{n:2,s:'12'}]),s.w);
ok('fill is checked from the circuit wires',s.fill.length===1&&/6 THHN/.test(s.fill[0]),s.fill);
ok('circuit length follows the run',Math.abs(s.L.ft-s.g/12)<1e-6&&s.L.runs.length===1,s.L);
await p.locator('#r3p [data-ckrun]').nth(1).uncheck();await W();
ok('untick a circuit updates the wires',await ev(()=>JSON.stringify(ps3D.room().runs[0].wires)===JSON.stringify([{n:3,s:'12'}])));
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
