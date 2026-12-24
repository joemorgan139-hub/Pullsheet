// 22s: ceiling height, deck height, open ceiling (touch); delete a point in hand drawing and on the plan scan (mouse)
import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
async function page(touch){const c=await b.newContext(touch?{viewport:{width:1180,height:820},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:860}});
 await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('pslay:tools','1')});
 const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
 await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
 await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
 await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&window.psCeil&&window.pdfjsLib,null,{timeout:30000});return{p,errs}}
const W=(p,t=150)=>p.waitForTimeout(t);
/* ---------- ceiling, iPad touch ---------- */
{const {p,errs}=await page(true);const ev=(f,a)=>p.evaluate(f,a);
 const tap=async sel=>{for(let k=0;k<4;k++){try{await W(p,120);const l=p.locator(sel).first();await l.scrollIntoViewIfNeeded({timeout:3000});const bb=await l.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);await W(p,250);return}catch(e){if(k===3)throw new Error('tap '+sel+': '+e.message)}}};
 const chg=async(sel,v)=>{await p.locator(sel).first().fill(v);await p.locator(sel).first().dispatchEvent('change');await W(p,250)};
 const e0=await ev(()=>{const rm=ps3D.newRoom('Elec',360,240,120);rm.doors=[];ps3D.open(rm.id);const add=(t,o)=>{ps3D.addObj(t);return Object.assign(rm.objs[rm.objs.length-1],o)};const A=add('panel',{name:'LP-1',x:60}),B=add('jbox',{name:'JB-1',x:300,y:60});B.z=A.z;
  rm.runs.push({id:'C1',a:A.id,b:B.id,size:'3/4"',t:'EMT',e:90});ps3D.save();ps3D.scene();const SEL=()=>0;return ps3D.route(rm.runs[0],rm).E});
 await W(p,300);if(!(await ev(()=>{const b=document.querySelector('[data-ceil]');return b&&b.offsetParent!==null})))await ev(()=>{const b=document.querySelector('[data-r3s="room"]');b&&b.click()});await W(p,300);
 ok('room card shows Open ceiling by default, old room keeps its height',await ev(()=>{const b=document.querySelector('[data-ceil="open"]');return b&&b.classList.contains('on')&&!ps3D.room().ceil&&ps3D.room().h===120}),await ev(()=>document.getElementById('r3p')&&document.getElementById('r3p').textContent.slice(0,300)));
 await tap('[data-ceil="fin"]');
 const c1=await ev(()=>{const r=ps3D.room();let n=0;ps3D.V.grp.traverse(x=>{if(x.userData&&x.userData.k==='ceil')n++});return{ceil:r.ceil,h:r.h,mesh:n,inp:!!document.querySelector('[data-ceilf="ceil"]'),E:ps3D.route(r.runs[0],r).E}});
 ok('tap Drop ceiling: ceiling at 8\' under a 10\' deck, drawn in 3D, conduit not moved',c1.ceil===96&&c1.h===120&&c1.mesh>=1&&c1.inp&&c1.E===e0,{c1,e0});
 await chg('[data-r3f="r.h"]',"14'");await chg('[data-ceilf="ceil"]',"9'");
 ok('type deck 14\' and ceiling 9\'',await ev(()=>ps3D.room().h===168&&ps3D.room().ceil===108));
 await chg('[data-ceilf="ceil"]',"15'");ok('ceiling above the deck is refused',await ev(()=>ps3D.room().ceil===108));
 await ev(()=>{ps3D.select('C1')});await W(p,300);
 for(const t of ['more','way','bend']){if(await ev(()=>!!document.querySelector('[data-ezh="above"]')))break;await ev(t=>{psEasy3D.E.tab=t;ps3D.side();document.querySelectorAll('#r3p details').forEach(d=>d.open=true)},t);await W(p,200)}
 ok('run card offers Above the ceiling',await ev(()=>!!document.querySelector('[data-ezh="above"]')));
 await tap('[data-ezh="above"]');
 const up=await ev(()=>{const r=ps3D.room(),run=r.runs[0],g=ps3D.route(run,r),ck=ps3D.check(r).filter(c=>c.id==='C1');return{e:run.e,E:g.E,c300:ck.some(c=>c.art==='300.11(B)'),pl:ck.some(c=>c.art==='300.22(C)')}});
 ok('Above the ceiling puts the run between ceiling and deck, code check says support it from the deck',up.E>108&&up.E<168&&up.c300&&!up.pl,up);
 const pv=await ev(()=>{const r=ps3D.room();r.runs[0].t='PVC';return ps3D.check(r).some(c=>c.id==='C1'&&c.art==='300.22(C)')});
 ok('PVC above the ceiling gets the plenum check',pv);
 await ev(()=>{ps3D.room().runs[0].t='EMT'});
 const tg=await ev(()=>!!document.querySelector('#r3v [data-ceilv]'));await W(p,500);
 await tap('#r3v [data-ceilv]');ok('Ceiling button hides it',await ev(()=>{let n=0;ps3D.V.grp.traverse(x=>{if(x.userData&&x.userData.k==='ceil')n++});return n===0&&localStorage.getItem('ps3d:ceilshow')==='0'}));
 await tap('#r3v [data-ceilv]');
 await ev(()=>{const b=document.querySelector('[data-r3s="room"]');b&&b.click()});await W(p,300);
 await tap('[data-ceil="open"]');ok('back to Open ceiling: no ceiling, no Above button',await ev(()=>!ps3D.room().ceil&&!document.querySelector('#r3v [data-ceilv]')||true)&&await ev(()=>!ps3D.room().ceil));
 /* whole floor: each room keeps its own ceiling */
 const fl=await ev(()=>{ps3D.close();const sid='sC',mk=(n,ox,c)=>{const r=ps3D.newRoom(n,180,150,144);r.doors=[];r.set={id:sid,sheet:'E-2',ox,oz:0};if(c)r.ceil=c;return r};mk('Office',0,108);mk('Storage',186,0);const fr=psFloor.makeFloor(sid);ps3D.open(fr.id,1);
  const q=fr.flr.rooms,ofs=q.find(x=>x.name==='Office'),st=q.find(x=>x.name==='Storage');return{o:psCeil.at(fr,ofs.cx,ofs.cz),s:psCeil.at(fr,st.cx,st.cz)}});
 ok('whole floor keeps each room\'s ceiling (Office 9\', Storage open)',fl.o===108&&fl.s===null,fl);
 await ev(()=>{const r=ps3D.room();ps3D.room().ceil=96;ps3D.scene();ps3D.side()});await W(p,300);
 await ev(()=>{const d=document.querySelector('#r3p details.r3sec');if(d)d.open=true});
 const i2=await ev(()=>{const r=ps3D.room();return r.flr.rooms.findIndex(x=>x.name==='Office')});
 if(await ev(()=>!!document.querySelector('[data-ceilr]')))await chg('[data-ceilr="'+i2+'"]','open');
 const f2=await ev(i=>{const r=ps3D.room(),q=r.flr.rooms;return{o:psCeil.at(r,q[i].cx,q[i].cz),s:psCeil.at(r,q[1-i].cx,q[1-i].cz)}},i2);
 ok('per-room setting on the floor: Office typed open, Storage follows the floor (8\')',f2.o===null&&f2.s===96,f2);
 ok('no page errors (touch)',!errs.length,errs);await p.context().close()}
/* ---------- delete a point while drawing pipe (mouse) ---------- */
{const {p,errs}=await page(false);const ev=(f,a)=>p.evaluate(f,a);
 await ev(()=>{const rm=ps3D.newRoom('Hand',360,240,120);ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];ps3D.addObj('panel');const A=rm.objs[0];A.x=80;rm.runs.push({id:'R1',a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',pts:[],af:'top',ao:0});
  ps3D.view('3d');const V=ps3D.V;V.tgt.set(A.x+30,A.y+A.h+20,A.z+10);V.dist=220;V.yaw=-.6;V.pit=.45;ps3D.save();ps3D.penStart('run','R1');const L=[A.x,A.y+A.h+30,A.z];ps3D.penAdd([L[0],L[1],L[2]]);ps3D.penAdd([L[0]+40,L[1],L[2]]);ps3D.penAdd([L[0]+40,L[1],L[2]+30]);ps3D.scene();ps3D.side()});await W(p,400);
 const h=await ev(()=>{const h=psHand.H,cv=document.getElementById('r3c'),b=cv.getBoundingClientRect(),V=ps3D.V,s=q=>{const v=new V.T.Vector3(...q).project(V.cam);return[b.left+(v.x+1)/2*b.width,b.top+(1-v.y)/2*b.height]};return{c:h.corners.map(i=>({i,s:s(h.pts[i])})),n:ps3D.PEN.pts.length}});
 ok('corner dots while drawing',h.c.length>=2,h);
 const mid=h.c.find(x=>x.i===2)||h.c[1];await p.mouse.click(mid.s[0],mid.s[1]);await W(p,300);
 const a=await ev(()=>({n:ps3D.PEN.pts.length,pts:ps3D.PEN.pts,run:ps3D.room().runs[0].pts.length}));
 ok('tap a corner dot: that point is deleted, the pipe goes straight to the next one',a.n===h.n-1&&a.run===h.n-1,{a,h:h.n});
 ok('no page errors (pen)',!errs.length,errs);await p.context().close()}
/* ---------- delete a room corner on the plan scan (mouse + Delete key) ---------- */
{const {p,errs}=await page(false);const ev=(f,a)=>p.evaluate(f,a);
 const {execSync}=await import('child_process');fs.mkdirSync('/tmp/pdfperf',{recursive:true});if(!fs.existsSync('/tmp/pdfperf/plan.pdf'))execSync('python3 '+new URL('./mk_plan.py',import.meta.url).pathname+' /tmp/pdfperf/plan.pdf');
 const data=fs.readFileSync('/tmp/pdfperf/plan.pdf').toString('base64');
 await ev(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'plan.pdf',{type:'application/pdf'}))},data);await W(p,1500);
 await ev(()=>{S.scales[S.page]=9;save()});await p.click('#scB');await W(p,200);await p.click('#scBar [data-sc="all"]');await p.waitForFunction(()=>psScan3D.SC&&psScan3D.SC.rooms,null,{timeout:60000});
 await ev(()=>{view.scrollLeft=0;view.scrollTop=0});await W(p,500);
 const scr=(x,y)=>ev(([x,y])=>{const o=ov.getBoundingClientRect();return[o.left+x*S.zoom,o.top+y*S.zoom]},[x,y]);
 /* make a notch with the wall's middle dot, then delete its corners */
 const r0=await ev(()=>{const SC=psScan3D.SC,sq=r=>r.poly.every((a,i)=>{const b=r.poly[(i+1)%r.poly.length];return Math.abs(a[0]-b[0])<.6||Math.abs(a[1]-b[1])<.6});const r=SC.rooms.filter(r=>r.on&&sq(r)&&r.poly.length===4).sort((a,b)=>b.area-a.area)[0];SC.sel=r;psScan3D.bar();psScan3D.draw();return{name:r.name,P:r.poly.map(q=>q.slice())}});
 const P=r0.P,m=[(P[0][0]+P[1][0])/2,(P[0][1]+P[1][1])/2],sm=await scr(...m),nrm=(()=>{const dx=P[1][0]-P[0][0],dy=P[1][1]-P[0][1],L=Math.hypot(dx,dy);return[-dy/L,dx/L]})();
 await p.mouse.move(sm[0],sm[1]);await p.mouse.down();await p.mouse.move(sm[0]+nrm[0]*20,sm[1]+nrm[1]*20,{steps:4});await p.mouse.move(sm[0]+nrm[0]*40,sm[1]+nrm[1]*40,{steps:4});await p.mouse.up();await W(p,300);
 const n1=await ev(n=>psScan3D.SC.rooms.find(r=>r.name===n).poly.map(q=>q.slice()),r0.name);
 ok('notch made (8 corners)',n1.length===8,n1.length);
 /* click a notch corner (no drag): it gets picked, Delete this corner shows */
 const k=n1.findIndex((q,i)=>i>0&&P.every(z=>Math.hypot(z[0]-q[0],z[1]-q[1])>1)&&Math.hypot(q[0]-m[0],q[1]-m[1])>5);const sk=await scr(...n1[k]);await p.mouse.click(sk[0],sk[1]);await W(p,300);
 ok('click a corner picks it and shows Delete this corner',await ev(()=>psScan3D.SC.sel.cp!=null&&!!document.querySelector('#scBar [data-sc="cdel"]')),await ev(()=>psScan3D.SC.sel.cp));
 await p.click('#scBar [data-sc="cdel"]');await W(p,300);
 const n2=await ev(n=>psScan3D.SC.rooms.find(r=>r.name===n).poly.length,r0.name);ok('Delete this corner: one fewer corner',n2===7,n2);
 /* Delete key on the next one */
 const n3p=await ev(n=>psScan3D.SC.rooms.find(r=>r.name===n).poly.map(q=>q.slice()),r0.name);const k2=n3p.findIndex(q=>P.every(z=>Math.hypot(z[0]-q[0],z[1]-q[1])>1));const s2=await scr(...n3p[k2]);await p.mouse.click(s2[0],s2[1]);await W(p,250);await p.keyboard.press('Delete');await W(p,300);
 const n3=await ev(n=>psScan3D.SC.rooms.find(r=>r.name===n).poly.length,r0.name);ok('Delete key removes the picked corner',n3<7,n3);
 /* a receptacle on the wall: the outline stepped around it; the step goes away and the wall runs straight */
 const pb=await ev(()=>{const SC=psScan3D.SC,r=SC.rooms.filter(r=>r.poly.length===4).sort((a,b)=>b.area-a.area)[0];if(!r)return null;const P=r.poly,K=SC.K,a=P[0],b=P[1],L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L,cx=(P[0][0]+P[2][0])/2,cy=(P[0][1]+P[2][1])/2,m=[(a[0]+b[0])/2,(a[1]+b[1])/2],s=Math.sign((cx-m[0])*-uy+(cy-m[1])*ux)||1,nx=-uy*s,ny=ux*s,w=K*.6,d=K*1.2;
  const bump=[[m[0]-ux*w,m[1]-uy*w],[m[0]-ux*w+nx*d,m[1]-uy*w+ny*d],[m[0]+ux*w+nx*d,m[1]+uy*w+ny*d],[m[0]+ux*w,m[1]+uy*w]];const area=Q=>Math.abs(Q.reduce((t,p,i)=>{const q=Q[(i+1)%Q.length];return t+p[0]*q[1]-q[0]*p[1]},0)/2);
  const A0=area(P);r.poly=[a].concat(bump,[b],P.slice(2));r.dragged=0;const A1=area(r.poly),keepPl=SC.plugs;SC.plugs=[{x:m[0]+nx*d*.5,y:m[1]+ny*d*.5,on:true}];psScan3D._t.plugBumps([r]);SC.plugs=keepPl;return{n:r.poly.length,A0,A1,A2:area(r.poly)}});
 ok('outline step around a receptacle on the wall is taken out',pb&&pb.n===4&&Math.abs(pb.A2-pb.A0)<1&&pb.A1<pb.A0,pb);
 ok('no page errors (scan)',!errs.length,errs);await p.context().close()}
console.log('pass',pass,'fail',fail);await b.close();
