import {chromium} from 'playwright-core';import fs from 'fs';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const c=await b.newContext({viewport:{width:1280,height:860}});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('pslay:tools','1')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,JSON.stringify(x).slice(0,700))}};
const b64=n=>fs.readFileSync('/tmp/pdfcb/'+n).toString('base64');
const files={E1:b64('E1.pdf'),E2:b64('E2.pdf'),E3:b64('E3.pdf'),E4:b64('E4.pdf')};
await p.evaluate(async F=>{window.__f={};for(const k of Object.keys(F)){const bin=Uint8Array.from(atob(F[k]),c=>c.charCodeAt(0));__f[k]=new File([bin],k+'.pdf',{type:'application/pdf'})}
 for(const k of ['E1','E2','E3'])await fsPut({id:'id'+k,pid:PRJ.cur,kind:'plan',name:k+'.pdf',size:__f[k].size,type:'application/pdf',blob:__f[k],t:Date.now()})},files);
// takeoff on E1 and E2
await p.evaluate(async()=>{await openDrawing(__f.E1,{noStore:true});S.scales[1]=18;S.items=[{id:'i1',name:'Duplex',type:'count',color:'#e03131'}];S.meas=[{id:'m1',item:'i1',page:1,type:'count',pts:[{x:100,y:100}],qty:1},{id:'m2',item:'i1',page:1,type:'count',pts:[{x:200,y:100}],qty:1}];S.marks=[{id:'k1',page:1,type:'text',pts:[{x:50,y:50}],text:'hi'}];save();
 await openDrawing(__f.E2,{noStore:true});S.scales[2]=24;S.items=[{id:'i2',name:'duplex ',type:'count',color:'#e03131'},{id:'i3',name:'Light',type:'count',color:'#1971c2'}];S.meas=[{id:'m3',item:'i2',page:2,type:'count',pts:[{x:300,y:300}],qty:1},{id:'m4',item:'i3',page:1,type:'count',pts:[{x:10,y:10}],qty:1}];S.notes=[{id:'n1',no:1,text:'x',pins:[{page:2,u:.5,v:.5}]}];save();
 PM.photos=PM.photos||[];PM.photos.push({id:'ph1',name:'p',pin:{k:S.key,page:2,u:.2,v:.2}});pmSave()});
const before=await p.evaluate(()=>({a:store.get(drawKey('E1.pdf',__f.E1.size)),b:store.get(drawKey('E2.pdf',__f.E2.size))}));
// open dialog from Plan sets tab button
await p.evaluate(()=>psCombine.open(null));await p.waitForTimeout(300);
ok('dialog lists project PDFs',await p.locator('#cbD .cbO').count()===3,await p.locator('#cbD').innerText());
for(let i=0;i<3;i++){await p.locator('#cbD [data-cb="add"]').first().click();await p.waitForTimeout(250)}
let names=await p.evaluate(()=>psCombine.CB.parts.map(x=>x.file.name));ok('picked in order',names.join()==='E1.pdf,E2.pdf,E3.pdf',names);
await p.click('#cbD [data-cb="dn"][data-i="0"]');await p.waitForTimeout(200);names=await p.evaluate(()=>psCombine.CB.parts.map(x=>x.file.name));ok('move down',names.join()==='E2.pdf,E1.pdf,E3.pdf',names);
await p.click('#cbD [data-cb="up"][data-i="1"]');await p.waitForTimeout(200);names=await p.evaluate(()=>psCombine.CB.parts.map(x=>x.file.name));ok('move up',names.join()==='E1.pdf,E2.pdf,E3.pdf',names);
await p.screenshot({path:'/tmp/pdfcb/dlg.png'});
await p.fill('#cbName','Electrical set');await p.click('#cbGo');
await p.waitForFunction(()=>S.file&&S.file.name==='Electrical set.pdf'&&S.pages===4,null,{timeout:30000}).catch(()=>{});
let R=await p.evaluate(()=>({pages:S.pages,name:S.file&&S.file.name,items:S.items.map(i=>i.name),meas:S.meas.map(m=>[m.id,m.page,S.items.find(i=>i.id===m.item).name]),scales:S.scales,marks:S.marks.map(m=>m.page),notes:S.notes.map(n=>n.pins[0].page),pin:PM.photos.find(x=>x.id==='ph1').pin,key:S.key,msg:document.getElementById('msg').textContent}));
ok('combined set has 4 sheets',R.pages===4&&R.name==='Electrical set.pdf',R);
ok('same items joined (Duplex + Light)',R.items.length===2,R.items);
ok('counts on the right sheets',JSON.stringify(R.meas)===JSON.stringify([['m1',1,'Duplex'],['m2',1,'Duplex'],['m3',3,'Duplex'],['m4',2,'Light']]),R.meas);
ok('scales moved with sheets',R.scales[1]===18&&R.scales[3]===24&&!R.scales[2],R.scales);
ok('markups and notes moved',R.marks.join()==='1'&&R.notes.join()==='3',R);
ok('photo pin moved to the set',R.pin.k===R.key&&R.pin.page===3&&R.pin.was,R.pin);
ok('message says originals stay',/still in Plan sets/.test(R.msg),R.msg);
const after=await p.evaluate(()=>({a:store.get(drawKey('E1.pdf',__f.E1.size)),b:store.get(drawKey('E2.pdf',__f.E2.size))}));
ok('original takeoffs untouched',after.a===before.a&&after.b===before.b);
const sz=await p.evaluate(async()=>{const pg=await S.doc.getPage(4);const v=pg.getViewport({scale:1});return[v.width,v.height]});ok('big sheet keeps its size',sz[0]===1728&&sz[1]===1152,sz);
let L=await p.evaluate(async()=>(await fsAll(r=>r.kind==='plan')).map(r=>r.name).sort());ok('combined set saved in plan sets, parts kept',L.join()==='E1.pdf,E2.pdf,E3.pdf,Electrical set.pdf',L);
// add more later via the takeoff side button
await p.evaluate(()=>showView('take'));await p.waitForTimeout(200);
ok('Add PDFs button in tools',await p.locator('#cbB').count()===1);
await p.click('#cbB');await p.waitForTimeout(300);
names=await p.evaluate(()=>psCombine.CB.parts.map(x=>x.file.name));ok('current set goes first',names.join()==='Electrical set.pdf',names);
await p.setInputFiles('#cbFile',{name:'E4.pdf',mimeType:'application/pdf',buffer:fs.readFileSync('/tmp/pdfcb/E4.pdf')});await p.waitForTimeout(300);
await p.fill('#cbName','Electrical set rev');await p.click('#cbGo');
await p.waitForFunction(()=>S.file&&S.file.name==='Electrical set rev.pdf'&&S.pages===5,null,{timeout:30000}).catch(()=>{});
R=await p.evaluate(()=>({pages:S.pages,meas:S.meas.map(m=>m.page),items:S.items.length,pin:PM.photos.find(x=>x.id==='ph1').pin.page}));
ok('added a PDF later: 5 sheets, takeoff kept',R.pages===5&&R.meas.join()==='1,1,3,2'&&R.items===2&&R.pin===3,R);
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
