// beta09e: path planner (fewest bends from the two entry faces; other ways one tap away)
import {chromium} from 'playwright-core';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';const SHOT=process.argv[3];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860},deviceScaleFactor:SHOT?2:1});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.ps3D&&window.psEasy3D&&psEasy3D.plans,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a),W=(t=150)=>p.waitForTimeout(t);
const room=(nm,objs)=>ev(([nm,objs])=>{const rm=ps3D.newRoom(nm,300,180,120);ps3D.close();ps3D.open(rm.id);rm.objs=[];rm.doors=[];rm.runs=[];
 objs.forEach(([t,o])=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o)});return rm.objs.map(o=>({id:o.id,x:o.x,y:o.y,z:o.z,w:o.w,d:o.d,h:o.h,rot:o.rot}))},[nm,objs]);
const mk=(i,j)=>ev(([i,j])=>{const rm=ps3D.room(),A=rm.objs[i],B=rm.objs[j];const run={id:ps3D.uid(),a:A.id,b:B.id,size:'3/4"',t:'EMT',wires:[]};rm.runs.push(run);psNewRun(run,rm);const g=ps3D.route(run,rm);
 return{id:run.id,af:run.af,bf:run.bf,plan:run.plan,E:g.E,bends:g.degs.length,len:g.len,maxY:Math.max(...g.pts.map(q=>q[1])),minY:Math.min(...g.pts.map(q=>q[1])),list:psEasy3D.plans(run,rm).map(c=>[c.k,c.bends,Math.round(c.len)])}},[i,j]);
let o=await room('Plan 1',[['panel',{x:40,name:'LP-1'}],['jbox',{x:200,y:40,name:'JB-1'}]]);console.log(JSON.stringify(o));
for(const q of o)await ev(([id,z])=>{ps3D.obj(id).z=z},[q.id,o[0].z]);
let u=await mk(0,1);console.log(JSON.stringify(u));
ok('panel and a box at the same height on the same wall: straight across, side to side, no bends',u.plan==='across'&&u.bends===0&&(u.af==='right'||u.af==='left')&&(u.bf==='right'||u.bf==='left'),u);
ok('it does not climb: stays inside the height of the box',u.maxY<=o[1].y+o[1].h&&u.minY>=o[1].y,u);
ok('other ways are offered too (over the top, underneath)',u.list.length>=3&&u.list.some(c=>c[0]==='over')&&u.list.some(c=>c[0]==='low'||c[0]==='under'),u.list);
const u2=await mk(0,1);ok('a second run the same way lines up beside it, still straight',u2.plan==='across'&&u2.bends===0,u2);
u=await ev(()=>{const rm=ps3D.room();return psRoute.clashes(rm).filter(c=>c.kind==='hard').length});ok('the two runs do not hit each other',u===0,u);
o=await room('Plan 2',[['panel',{x:40,name:'LP-1'}],['jbox',{x:150,y:100,name:'JB-1'}]]);for(const q of o)await ev(([id,z])=>{ps3D.obj(id).z=z},[q.id,o[0].z]);
u=await mk(0,1);console.log(JSON.stringify(u));
ok('box higher than the panel: fewest bends, no trip to the ceiling first',u.bends<=2&&u.maxY<=o[1].y+o[1].h+12&&u.plan!=='across',u);
o=await room('Plan 3',[['jbox',{x:40,y:48,name:'JB-1'}],['jbox',{x:200,y:48,name:'JB-2'}]]);for(const q of o)await ev(([id,z])=>{ps3D.obj(id).z=z},[q.id,o[0].z]);
u=await mk(0,1);ok('two wall boxes at the same height: straight across',u.plan==='across'&&u.bends===0,u);
// tap "Underneath" on the card: bottom to bottom just under the boxes, not under the floor
const rid=u.id;await ev(id=>ps3D.select(id),rid);await W(250);
await ev(()=>{psEasy3D.E.tab='way';ps3D.side()});await W(150);let h=await ev(()=>document.getElementById('r3p').innerHTML);ok('"Which way it goes" card lists the ways',h.includes('Which way it goes')&&h.includes('data-ezp="low"'),h.slice(0,300));
await p.click('#r3p [data-ezp="low"]');await W();
u=await ev(id=>{const rm=ps3D.room(),run=rm.runs.find(x=>x.id===id),g=ps3D.route(run,rm);return{af:run.af,bf:run.bf,E:g.E,plan:run.plan,y:rm.objs[0].y,R:ps3D.radOf(run)}},rid);
ok('Underneath: out the bottoms and just under the boxes (they are on the wall)',u.af==='bottom'&&u.bf==='bottom'&&u.E>0&&u.E<=u.y-u.R-2+1e-6&&u.plan==='low',u);
await p.click('#r3p [data-ezp="over"]');await W();
u=await ev(id=>{const rm=ps3D.room(),run=rm.runs.find(x=>x.id===id),g=ps3D.route(run,rm);return{af:run.af,bf:run.bf,E:g.E,top:rm.objs[0].y+rm.objs[0].h,h:rm.h}},rid);
ok('Over the top: top to top, just above the boxes',u.af==='top'&&u.bf==='top'&&u.E>u.top&&u.E<u.h-20,u);
await ev(()=>ps3D.undo());await W();u=await ev(()=>{const r=ps3D.room();return r.runs[0].af});ok('undo takes the switch back',u==='bottom',u);
// right after placing: guide strip asks, dashed lines show the other ways
o=await room('Plan 4',[['panel',{x:40,name:'LP-1'}],['jbox',{x:200,y:40,name:'JB-1'}]]);for(const q of o)await ev(([id,z])=>{ps3D.obj(id).z=z},[q.id,o[0].z]);
await ev(()=>{const rm=ps3D.room();ps3D.SEL=rm.objs[0].id;ps3D.TOOL='run';ps3D.PICK=rm.objs[0].id});
u=await ev(()=>{const rm=ps3D.room(),run={id:ps3D.uid(),a:rm.objs[0].id,b:rm.objs[1].id,size:'3/4"',t:'EMT',wires:[]};rm.runs.push(run);psNewRun(run,rm);ps3D.TOOL=null;ps3D.PICK=null;ps3D.select(run.id);return run.id});await W(300);
u=await ev(()=>{let n=0;ps3D.V.grp.traverse(x=>{if(x.material&&x.material.type==='LineDashedMaterial')n++});return{g:document.getElementById('r3guide').textContent,n,b:[...document.querySelectorAll('#r3guide [data-ezp]')].map(x=>x.dataset.ezp)}});
ok('after placing: "Check the path" with one-tap other ways and dashed previews',/Check the path/.test(u.g)&&u.n>=2&&u.b.includes('keep')&&u.b.length>=3,u);
const k1=u.b.find(k=>k!=='keep');await p.click('#r3guide [data-ezp="'+k1+'"]');await W();u=await ev(()=>{const r=ps3D.room();return r.runs[0].plan});ok('one tap in the strip switches to that way',u===k1,[u,k1]);
await p.click('#r3guide [data-ezp="keep"]');await W();u=await ev(()=>{let n=0;ps3D.V.grp.traverse(x=>{if(x.material&&x.material.type==='LineDashedMaterial')n++});return{g:document.getElementById('r3guide').textContent,n}});
ok('"Looks right" clears the previews',!/Check the path/.test(u.g)&&u.n===0,u);
// with the planner off (old tests), nothing changes
u=await ev(()=>{localStorage.setItem('ps3d:easy:low','0');const rm=ps3D.room(),run={id:ps3D.uid(),a:rm.objs[0].id,b:rm.objs[1].id,size:'3/4"',t:'EMT',wires:[]};rm.runs.push(run);psNewRun(run,rm);localStorage.removeItem('ps3d:easy:low');return{plan:run.plan,e:run.e}});
ok('planner off: old behavior kept',u.plan===undefined&&u.e===undefined,u);
if(SHOT){await ev(()=>{const r=ps3D.room();r.runs=r.runs.slice(0,1);const A=r.objs[0];ps3D.select(r.runs[0].id);ps3D.view('3d');const V=ps3D.V;V.tgt.set(A.x+60,A.y+40,A.z);V.dist=200;V.yaw=-.35;V.pit=.25});await p.click('#r3p [data-ezp="across"]');await W(200);await p.click('#r3p [data-ezp="show"]');await W(500);await p.screenshot({path:SHOT})}
ok('no page errors',errs.length===0,errs);
console.log('pass',pass,'fail',fail);await b.close();
