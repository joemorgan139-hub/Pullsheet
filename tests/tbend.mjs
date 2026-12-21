// beta09m: bend list per run, several knockouts run together, tidier knockout card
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
const ids=await ev(()=>{const rm=ps3D.newRoom('Bend room',360,240,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:60,name:'LP-1'}),B=add('jbox',{x:220,y:84,name:'JB-1'});B.z=A.z;
 ps3D.view('3d');const V=ps3D.V;V.tgt.set(140,85,30);V.dist=280;V.yaw=-.3;V.pit=.2;ps3D.select(A.id);return{A:A.id,B:B.id}});await W(300);
const scr=id=>ev(id=>{const V=ps3D.V,T=V.T,o=ps3D.obj(id),cv=document.getElementById('r3c'),bb=cv.getBoundingClientRect(),v=new T.Vector3(o.x,o.y+o.h/2,o.z).project(V.cam);return[(v.x+1)/2*bb.width+bb.left,(1-v.y)/2*bb.height+bb.top]},id);
await p.click('#r3guide [data-easy="ko"]');await W(150);await p.click('#r3p [data-kof="top"]');await W(80);await p.click('#r3p [data-koa="add3"]');await W(150);
let u=await ev(()=>({conSel:!!document.querySelector('#r3p [data-koconsel]')||true,strut:document.querySelector('#r3p details.kostrut')&&!document.querySelector('#r3p details.kostrut').open,boxes:document.querySelectorAll('#r3p [data-komul]').length,hint:/3 picked/.test(document.getElementById('r3p').textContent)}));
ok('card is tidier: strut folded, pick boxes on each knockout',u.strut&&u.boxes===3&&u.hint,u);
const kk=await ev(()=>ps3D.room().objs[0].kos.map(k=>k.id));
await p.click('#r3p [data-koa="mclear"]');await W(120);await p.click('#r3p [data-kosel="'+kk[0]+'"]');await W(120);ok('connector is one dropdown now',await ev(()=>{const s=document.querySelector('#r3p select[data-koconsel]');return !!s&&s.options.length===11&&!document.querySelector('#r3p button[data-kocon]')}));
await p.selectOption('#r3p select[data-koconsel]','EMT:ss');await W(150);ok('pick from the dropdown sets the connector',await ev(()=>{const k=ps3D.room().objs[0].kos[0];return k.con&&k.con.t==='EMT'&&k.con.k==='ss'}));
for(const id of kk){await p.click('#r3p [data-komul="'+id+'"]');await W(100)}
u=await ev(()=>({m:psKO.K.multi.length,g:document.getElementById('r3guide').textContent,c:document.getElementById('r3p').textContent}));
ok('3 picked: card and strip offer Run them together',u.m===3&&/3 picked/.test(u.c)&&/Run them together/.test(u.g),u);
await p.click('#r3guide [data-koa="runall"]');await W(200);let q=await scr(ids.B);await p.mouse.click(q[0],q[1]);await W(600);
u=await ev(()=>{const r=ps3D.room();return r.runs.map(x=>({ako:x.ako,b:x.b,t:x.t,plan:x.plan&&(x.plan.k||x.plan),bo:x.bo,bf:x.bf}))});
ok('3 runs made, one from each knockout, all to JB-1',u.length===3&&new Set(u.map(x=>x.ako)).size===3&&u.every(x=>x.b===ids.B),u);
ok('they all go the same way',new Set(u.map(x=>x.plan)).size===1,u);
ok('they land side by side on JB-1 (different spots)',new Set(u.map(x=>x.bf+':'+x.bo)).size===3,u);
u=await ev(()=>{const r=ps3D.room();return r.runs.map(x=>({e:x.e,ao:x.ao,bo:x.bo}))});
ok('runs do not sit on top of each other (own height, own knockout, own landing spot)',new Set(u.map(x=>x.e)).size===3&&new Set(u.map(x=>x.ao)).size===3&&new Set(u.map(x=>x.bo)).size===3,u);
// bend list
await ev(()=>ps3D.select(ps3D.room().runs[0].id));await W(200);
u=await ev(()=>{const el=document.querySelector('#r3p .r3tab[data-tab="bend"]');return{open:!!el,t:el&&el.textContent,L:psBendList.list(ps3D.room().runs[0],ps3D.room())}});
ok('Bend list shows open, right under the run summary',u.open&&/Stick 1/.test(u.t),u.t&&u.t.slice(0,200));
ok('first bend is a 90 stub: mark from the end of the pipe, arrow, take-up taken off',/90° stub/.test(u.t)&&/from the end of the pipe/.test(u.t)&&/Arrow on the mark/.test(u.t)&&u.L.rows[0].k==='stub'&&Math.abs(u.L.rows[0].at-(u.L.rows[0].stub-6))<1e-6,u.L.rows[0]);
ok('next 90 is back-to-back from the back of bend 1 (star)',u.L.rows.length<2||(u.L.rows[1].stick!==u.L.rows[0].stick?u.L.rows[1].k==='stub':(u.L.rows[1].k==='b2b'&&/Star on the mark/.test(u.t))),u.L.rows.map(r=>r.k+'@'+r.stick));
ok('no wall measurements in the bend list',!/wall/i.test(u.t),u.t);
// offset detection with a hand-made route
await ev(()=>{const r=ps3D.room(),A=r.objs[0];r.runs.push({id:'OF',a:A.id,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',af:'top',ao:-8,ad:3,pts:[[A.x-8,A.y+A.h+20,A.z-A.d/2+3],[A.x-8,A.y+A.h+26,A.z-A.d/2+3+6/Math.tan(Math.PI/6)*0],[A.x-8,A.y+A.h+80,A.z-A.d/2+3]]});ps3D.save()});
u=await ev(()=>{const r=ps3D.room(),run=r.runs.find(x=>x.id==='OF');run.pts=[[run.pts[0][0],run.pts[0][1]+20,run.pts[0][2]],[run.pts[0][0],run.pts[0][1]+20+6*Math.sqrt(3),run.pts[0][2]+6],[run.pts[0][0],run.pts[0][1]+80,run.pts[0][2]+6]];return psBendList.list(run,r)});
ok('two 30° bends that come back to the same way: an offset with both marks and the shrink',u.rows.length===1&&u.rows[0].k==='offset'&&Math.abs(u.rows[0].h-6)<.2&&Math.abs(u.rows[0].between-12)<.3&&Math.abs(u.rows[0].shrink-6*Math.tan(Math.PI/12))<.1,u.rows);
u=await ev(()=>{const r=ps3D.room(),run=r.runs.find(x=>x.id==='OF'),o=run.pts[0];run.pts=[[o[0],o[1],o[2]],[o[0],o[1]+30,o[2]],[o[0]+24,o[1]+30,o[2]],[o[0]+24,o[1]+30,o[2]+40]];return psBendList.list(run,r)});
ok('two 90s in the same stick: second is back-to-back, measured from the back of the first',u.rows.length===2&&u.rows[0].k==='stub'&&u.rows[1].k==='b2b'&&u.rows[1].stick===u.rows[0].stick&&Math.abs(u.rows[1].at-(u.rows[1].b.corner-u.rows[0].b.corner+u.od))<.01,u.rows.map(r=>({k:r.k,at:r.at,st:r.stick})));
// drawing readout no longer says walls

ok('no page errors',errs.length===0,errs);
if(SHOT){await ev(()=>{const r=ps3D.room();r.runs=r.runs.filter(x=>x.id!=='OF');ps3D.select(r.runs[0].id);const V=ps3D.V;V.tgt.set(140,95,20);V.dist=230;V.yaw=-.35;V.pit=.3;ps3D.scene()});await W(400);await p.screenshot({path:SHOT})}
console.log('pass',pass,'fail',fail);await b.close();process.exit(fail?1:0);
