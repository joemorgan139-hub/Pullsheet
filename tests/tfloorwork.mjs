// 22r: work on the whole floor: scanned rooms become one 3D room with inside walls (touch + mouse)
import {chromium} from 'playwright-core';
const F=process.argv[2];const SHOT=process.argv[3];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
async function page(touch){
 const c=await b.newContext(touch?{viewport:{width:1180,height:820},deviceScaleFactor:1,hasTouch:true,isMobile:true}:{viewport:{width:1400,height:900},deviceScaleFactor:1});
 await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office')});
 await c.route(/^https:\/\//,r=>r.abort());
 await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&window.psFloor&&window.psFloor.work,null,{timeout:30000});
 return {p,errs}}
const W=(p,t=150)=>p.waitForTimeout(t);
const setup=()=>{const sid='setW1',mk=(n,w,l,ox,oz)=>{const r=ps3D.newRoom(n,w,l,120);r.doors=[];r.set={id:sid,sheet:'E-101',ox,oz};return r};
 /* rooms 6" apart = 6" walls between them */
 const a=mk('Elec 101',240,180,0,0),b=mk('Corridor',606,96,0,186),c=mk('Office',180,180,246,0);a.doors=[{id:'d1',wall:'S',at:24,w:36,h:84,swing:'out',panic:false}];
 ps3D.open(a.id);a.objs=[];const add=(t,o)=>{ps3D.addObj(t);Object.assign(a.objs[a.objs.length-1],o);return a.objs[a.objs.length-1]};const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:180,y:84,name:'JB-1'});B.z=A.z;
 a.runs=[{id:'rW1',a:A.id,b:B.id,size:'3/4"',t:'EMT',pts:[[100,90,40]]}];ps3D.close();return{sid,a:a.id,c:c.id}};
/* ---------- iPad (touch) ---------- */
{const {p,errs}=await page(true);const ev=(f,a)=>p.evaluate(f,a);
 const tap=async sel=>{for(let k=0;k<4;k++){try{await W(p,120);const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded({timeout:3000});const bb=await l.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await W(p,250);return}catch(e){if(k===3)throw new Error('tap '+sel+': '+e.message)}}};
 const S=await ev(setup);
 /* the door spot before anything moves (room inches) */
 const dp=await ev(()=>{const r=ps3D.rooms().find(x=>x.name==='Elec 101'),E=ps3D.edges(r)[2],a0=E.len-24-36;return{door:[E.ax+E.ux*(a0+18),E.az+E.uz*(a0+18)],solid:[E.ax+E.ux*(a0-40),E.az+E.uz*(a0-40)]}});
 await ev(id=>psFloor.open(id),S.sid);await W(p,500);
 ok('floor view has a Work on the whole floor button',await ev(()=>!!document.querySelector('#flv [data-fl="work"]')));
 await tap('#flv [data-fl="work"]');await W(p,700);
 const st=await ev(S=>{const r=ps3D.room(),A=ps3D.rooms().find(x=>x.id===S.a);return{open:!!document.getElementById('r3v')&&!document.getElementById('flv'),flr:!!r.flr,name:r.name,walls:r.objs.filter(o=>o.type==='wall').length,gear:r.objs.filter(o=>o.type!=='wall').map(o=>o.name),runs:r.runs.length,left:A.objs.length+A.runs.length,inF:A.inFloor===r.id,bak:!!localStorage.getItem('ps3d:floorbak:'+S.sid),route:!!ps3D.route(r.runs[0],r),ox:r.set.ox,oz:r.set.oz}},S);
 ok('one tap makes the whole floor and opens it in the 3D editor',st.open&&st.flr&&/Whole floor: E-101/.test(st.name),st);
 ok('rooms become inside walls',st.walls>=6&&st.walls<=20,st);
 ok('gear and conduit moved in from the room, room is empty and points to the floor',st.gear.join()==='LP-1,JB-1'&&st.runs===1&&st.left===0&&st.inF&&st.route,st);
 ok('a copy of the rooms was saved first',st.bak,st);
 const g=await ev(({dp,ox,oz})=>{const r=ps3D.room(),W=r.objs.filter(o=>o.type==='wall'),inn=(x,z)=>W.filter(o=>{const b=ps3D.bb(o);return x>b.x0-.5&&x<b.x1+.5&&z>b.z0-.5&&z<b.z1+.5}).length,sh=q=>[q[0]-ox,q[1]-oz];
  const gear=r.objs.find(o=>o.name==='LP-1');return{door:inn(...sh(dp.door).map((v,i)=>v+(i?3:0))),solid:inn(...sh(dp.solid).map((v,i)=>v+(i?3:0))),shared:inn(243-ox,90-oz),gear:[gear.x,gear.z]}},{dp,ox:st.ox,oz:st.oz});
 ok('door opening stays open in the wall',g.door===0&&g.solid===1,g);
 ok('wall two rooms share is one wall, not two',g.shared===1,g);
 const lb=await ev(()=>({rm:[...document.querySelectorAll('#r3lb .rmn')].map(s=>s.textContent),wl:[...document.querySelectorAll('#r3lb span')].filter(s=>/^Wall \d/.test(s.textContent)).length}));
 ok('room names show on the floor, wall names do not',lb.rm.length===3&&lb.rm.includes('Office')&&lb.wl===0,lb);
 /* add a panel with a finger and put it on an inside wall of the Office */
 const n0=await ev(()=>ps3D.room().objs.length);
 if(await ev(()=>!!document.querySelector('[data-easy="eq"]')))await tap('[data-easy="eq"]');
 await tap('#r3v [data-r3add="panel"]');await W(p,300);
 const pn=await ev(n0=>{const r=ps3D.room(),o=r.objs[r.objs.length-1];if(r.objs.length!==n0+1)return{n:r.objs.length};o.name='LP-2';o.x=246-r.set.ox+o.d/2+4;o.z=110-r.set.oz;ps3D.wallSnap(o,r);ps3D.scene();const W=r.objs.find(w=>w.type==='wall'&&(()=>{const b=ps3D.bb(w);return b.x0<o.x&&b.x1>o.x-30&&b.z0<o.z&&b.z1>o.z})());const b=ps3D.bb(o),wb=W&&ps3D.bb(W);return{n:r.objs.length,rot:o.rot,touch:wb?Math.abs(b.x0-wb.x1):null,bad:ps3D.check(r).filter(c=>c.id===o.id&&c.st==='bad').map(c=>c.t)}},n0);
 ok('panel added on the floor by touch snaps flat to an inside wall',pn.rot===90&&pn.touch!=null&&pn.touch<.1&&!pn.bad.length,pn);
 /* conduit from a room to the next room */
 const rr=await ev(()=>{const r=ps3D.room(),A=r.objs.find(o=>o.name==='LP-1'),B=r.objs.find(o=>o.name==='LP-2');r.runs.push({id:'rW2',a:A.id,b:B.id,size:'1"',t:'EMT'});const g=ps3D.route(r.runs[1],r),ck=ps3D.check(r).filter(c=>c.id==='rW2'),cl=window.psRoute?psRoute.clashes(r).filter(c=>c.a==='rW2'&&c.kind==='hard'&&r.objs.some(o=>o.id===c.b&&o.type==='wall')):[];ps3D.scene();return{len:g&&g.len,sleeve:ck.some(c=>c.art==='300.21'),wallHard:cl.length}});
 ok('conduit runs room to room, wall pass-through listed as a sleeve, not a clash',rr.len>100&&rr.sleeve&&rr.wallHard===0,rr);
 ok('walls stay out of the material list',await ev(()=>JSON.stringify(ps3D.mats(ps3D.room())).indexOf('Wall')<0));
 /* opening a moved room opens the floor aimed at it */
 await ev(()=>ps3D.close());await ev(id=>ps3D.open(id),S.c);await W(p,300);
 const fo=await ev(()=>{const r=ps3D.room(),V=ps3D.V,q=r.flr&&r.flr.rooms.find(x=>x.name==='Office');return{flr:!!r.flr,d:q?Math.hypot(V.tgt.x-q.cx,V.tgt.z-q.cz):null}});
 ok('opening a room that moved onto the floor opens the floor at that room',fo.flr&&fo.d!=null&&fo.d<30,fo);
 /* back to the overview: pick a room, Work here */
 await tap('#r3v [data-fl="whole"]');await W(p,500);
 const ov=await ev(()=>({open:!!psFloor.F,n:psFloor.F&&psFloor.F.L.length,cyl:(()=>{let n=0;psFloor.F.sc.traverse(o=>{if(o.geometry&&o.geometry.type==='CylinderGeometry')n++});return n})()}));
 ok('overview still lists the 3 rooms (not the floor) and shows the moved conduit',ov.open&&ov.n===3&&ov.cyl>0,ov);
 await tap('#flv .fllist button:nth-child(3)');
 ok('picked room offers Work here on the whole floor',await ev(()=>!!document.querySelector('#flv .flpk [data-fl="workat"]')&&!document.querySelector('#flv .flpk [data-fl="open"]')));
 await tap('#flv .flpk [data-fl="workat"]');await W(p,500);
 ok('Work here opens the same floor (no second copy)',await ev(()=>ps3D.rooms().filter(r=>r.flr).length===1&&!!ps3D.room().flr));
 if(SHOT)await p.screenshot({path:SHOT});
 ok('no page errors (touch)',!errs.length,errs);await p.context().close()}
/* ---------- Windows (mouse) + a big floor ---------- */
{const {p,errs}=await page(false);const ev=(f,a)=>p.evaluate(f,a);
 const big=await ev(()=>{const sid='setG';for(let i=0;i<6;i++)for(let j=0;j<6;j++){const r=ps3D.newRoom('R'+i+j,180,150,120);r.doors=[{id:'d'+i+j,wall:'S',at:30,w:36,h:84}];r.set={id:sid,sheet:'L2',ox:i*186,oz:j*156}}
  const t0=performance.now();const fr=psFloor.makeFloor(sid),t1=performance.now();ps3D.open(fr.id,1);const t2=performance.now();ps3D.scene();const t3=performance.now();return{walls:fr.objs.filter(o=>o.type==='wall').length,make:t1-t0,open:t2-t1,scene:t3-t2,ck:(()=>{const a=performance.now();ps3D.check(fr);return performance.now()-a})()}});
 ok('36-room floor: shared walls merge into long walls with door gaps',big.walls>=14&&big.walls<=14+36*2,big);
 ok('36-room floor builds and draws quickly',big.make<1500&&big.scene<1500&&big.ck<2000,big);
 /* mouse: click Work on the whole floor in the overview opens the existing floor */
 await ev(()=>{ps3D.close();psFloor.open('setG')});await W(p,500);await p.click('#flv [data-fl="work"]');await W(p,500);
 ok('mouse click opens the existing floor',await ev(()=>!!ps3D.room()&&!!ps3D.room().flr&&ps3D.rooms().filter(r=>r.flr).length===1));
 /* mouse click on an inside wall picks it */
 const wp=await ev(()=>{const r=ps3D.room(),V=ps3D.V,w=r.objs.find(o=>o.type==='wall'&&o.w>300);ps3D.focus(w.x-60,w.z-60,w.x+60,w.z+60);V.cam.updateMatrixWorld();V.cam.position.set(V.tgt.x+V.dist*Math.cos(V.pit)*Math.sin(V.yaw),V.tgt.y+V.dist*Math.sin(V.pit),V.tgt.z+V.dist*Math.cos(V.pit)*Math.cos(V.yaw));V.cam.lookAt(V.tgt);V.cam.updateMatrixWorld();const v=new V.T.Vector3(w.x,30,w.z).project(V.cam),b=document.getElementById('r3c').getBoundingClientRect();return{id:w.id,x:b.left+(v.x+1)/2*b.width,y:b.top+(1-v.y)/2*b.height}});
 await W(p,200);await p.mouse.click(wp.x,wp.y);await W(p,300);
 ok('mouse click on an inside wall picks it',await ev(id=>{const r=ps3D.room();return document.querySelector('#r3p')&&document.querySelector('#r3p').textContent.includes('A wall inside the floor')},wp.id));
 ok('no page errors (mouse)',!errs.length,errs);await p.context().close()}
console.log('pass',pass,'fail',fail);await b.close();
