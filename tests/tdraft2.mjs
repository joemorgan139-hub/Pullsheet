// Drafting phases 1-6 (module 052 + CAD layer additions in 020)
import {chromium} from 'playwright-core';import fs from 'fs';import {execFileSync} from 'child_process';
const F=process.argv[2];const P4='/tmp/pdf4/node_modules/pdfjs-dist/';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860},acceptDownloads:true});
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const js={'Content-Type':'text/javascript','Access-Control-Allow-Origin':'*'};
await c.route(/^https:\/\/(cdnjs|cdn\.jsdelivr)/,r=>{const u=r.request().url();let m;if((m=u.match(/pdf\.js\/4\.10\.38\/(pdf(?:\.worker)?\.min\.mjs)$/)))return r.fulfill({path:P4+'build/'+m[1],headers:js});if((m=u.match(/standard_fonts\/(.*)$/)))return r.fulfill({path:P4+'standard_fonts/'+m[1],headers:{'Access-Control-Allow-Origin':'*'}});return r.abort()});
await c.route(/^https:\/\/(?!(cdnjs|cdn\.jsdelivr))/,r=>r.abort());
await c.route('http://localhost:9911/**',r=>r.fulfill({path:F,contentType:'text/html'}));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:9911/i.html');await p.waitForFunction(()=>window.pdfjsLib&&pdfjsLib.getDocument,null,{timeout:30000});
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,600))}};
const ev=(f,a)=>p.evaluate(f,a);
const data=fs.readFileSync('/tmp/pdfperf/room.pdf').toString('base64');
await ev(async d=>{const bin=Uint8Array.from(atob(d),c=>c.charCodeAt(0));await openDrawing(new File([bin],'room.pdf',{type:'application/pdf'}))},data);await p.waitForTimeout(1200);
await ev(()=>{S.scales[S.page]=18;save();psCad.on()});
// ---- Phase 1: core drafting
// ---- exports used by 054
let r=await ev(()=>{const need=['DR','pm','cks','symName','symCat','getDef','addMany','allSheets','shLabel','devAll','pnBy','panels','ckLbl','ED','vaOf','table','roomsHere','uvPts','inPoly','lvName','shPeek','setT','btn','inp','sel','tbl','dlg','render','DS','blankSheet','shGet','tbRefresh','xlsxOut','dl','GRP3','ckCheck','act','fld','issue','openDlg'];const c=['C','D','ents','vis','snapPts','selEnts','ptsOf','xfEnt','snapshot','syncSyms','hit','snap','arcG','cfi','dimG','txW','lyr','drawEnt','bar','on','lyPanel','dxfOut'];return{d:need.filter(k=>psDraft[k]===undefined),c:c.filter(k=>psCad[k]===undefined),x:!!window.psDraftX}});
ok('every helper the new module uses exists',!r.d.length&&!r.c.length&&r.x,r);
// ---- 1. symbols
r=await ev(()=>{const L=psSymExt;const ids=new Set(L.map(d=>d.id));const cats={};L.forEach(d=>cats[d.cat]=(cats[d.cat]||0)+1);const lists=[...new Set(L.map(d=>d.list))].sort().join('');
 const bad=L.filter(d=>!d.g||!d.g.length||!d.cps||!d.cps.length||!d.at||!d.name||!d.desc);return{n:L.length,uniq:ids.size,cats,lists,bad:bad.map(d=>d.id).slice(0,5)}});
ok('at least 140 more original symbols, all unique',r.n>=140&&r.uniq===r.n,r);ok('symbols cover lists A to I',r.lists==='ABCDEFGHI',r.lists);ok('every symbol has shapes, connection points, attributes, a description',!r.bad.length,r.bad);
ok('symbols in every category',['Lighting','Receptacles','Switches and controls','Distribution equipment','Boxes and enclosures','Fire alarm','Low voltage and communications','Mechanical connections','Raceway'].every(c=>r.cats[c]>0),r.cats);
r=await ev(()=>{const d=psDraft.getDef('u:px-eq-pb');const nm=psCad.symName('u:px-eq-pb');const C=psCad.C;C.t='sym';C.sym='u:px-eq-pb';const R=ov.getBoundingClientRect();window.cadClick({clientX:R.left+300*S.zoom,clientY:R.top+500*S.zoom});const x=psCad.ents().slice(-1)[0];return{d:!!d,nm,s:x.s,at:x.at,t3:psT3(x),item:(S.items.find(i=>i.id===x.item)||{}).name}});
ok('new panelboard symbol places, counts and carries its attributes',r.d&&r.s==='u:px-eq-pb'&&r.at&&Object.keys(r.at).length>0&&r.item===r.nm,r);ok('panelboard maps to a 3D panel',r.t3==='panel',r.t3);
r=await ev(()=>{const sw=psSymExt.find(d=>d.rotb==='fixed'||d.rotb==='upright');return sw?{id:sw.id,rotb:sw.rotb}:null});ok('symbols say how they turn (fixed / upright / free)',!!r,r);
// search
r=await ev(()=>{psDraft.openDlg();psDraft.act('tab:syms');psDraft.fld('symq',{value:'smoke'});const h=document.getElementById('drBody').innerHTML;document.getElementById('drDlg').close();return{smoke:/[Ss]moke/.test(h),recep:/Duplex receptacle/.test(h)}});
ok('symbol search filters the library',r.smoke&&!r.recep,r);await ev(()=>{psDraft.DS.q=''});
// SVG / DXF import
r=await ev(()=>{const g=psDraftX.svgPrims('<svg xmlns="http://www.w3.org/2000/svg"><g transform="translate(10,0)"><rect x="0" y="0" width="20" height="10" fill="none" stroke="#000"/><circle cx="10" cy="5" r="3" fill="#000"/><path d="M0 0 L20 10 Z"/><text x="2" y="9" font-size="4">J</text></g></svg>');
 const dx='0\nSECTION\n2\nBLOCKS\n0\nBLOCK\n2\nMYSYM\n70\n0\n10\n0\n20\n0\n0\nLINE\n8\n0\n10\n0\n20\n0\n11\n4\n21\n0\n0\nCIRCLE\n8\n0\n10\n2\n20\n0\n40\n1\n0\nENDBLK\n0\nENDSEC\n0\nEOF\n';const g2=psDraftX.dxfPrims(dx);
 const ext=a=>{const P=a.flatMap(o=>o.k==='pl'?o.pts:o.k==='a0'?[{x:o.c.x-o.r,y:o.c.y-o.r},{x:o.c.x+o.r,y:o.c.y+o.r}]:[o.p]);return Math.max(...P.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))))};
 let bad='';try{psDraftX.svgPrims('<svg xmlns="http://www.w3.org/2000/svg"></svg>')}catch(x){bad=x.message}return{n:g.length,k:g.map(o=>o.k).join(','),e:ext(g),n2:g2.length,k2:g2.map(o=>o.k).join(','),e2:ext(g2),bad}});
ok('SVG import reads rect, circle, path, text',r.n===4&&r.k==='pl,a0,pl,text',r);ok('imported shapes fit the symbol box',Math.abs(r.e-1)<0.01&&Math.abs(r.e2-1)<0.01,r);ok('DXF block import reads line and circle',r.n2===2&&r.k2==='pl,a0',r);ok('empty SVG gives a plain message',/No shapes/.test(r.bad),r.bad);
// pinned symbol versions on issued sheets
r=await ev(()=>{const DS=psDraft.DS;DS.ed={name:'Pin test',cat:'Receptacles',lib:'proj',ins:{x:0,y:0},cps:[{x:0,y:0}],at:{va:180},g:[{k:'pl',pts:[{x:-1,y:-1},{x:1,y:1}],closed:false}]};psDraft.act('edsave');try{document.getElementById('drDlg').close()}catch(x){}
 const d=psDraft.DR().lib.find(x=>x.name==='Pin test');const C=psCad.C;C.t='sym';C.sym='u:'+d.id;psCad.place({x:350,y:520});psCad.stop&&0;const x=psCad.ents().slice(-1)[0];psDraft.issue('Pin test issue','Issued for construction','Tester');const s1=x.s;
 DS.ed=JSON.parse(JSON.stringify(Object.assign({lib:'proj'},d)));DS.ed.g.push({k:'pl',pts:[{x:-1,y:1},{x:1,y:-1}],closed:false});psDraft.act('edsave');try{document.getElementById('drDlg').close()}catch(x){}
 const d2=psDraft.DR().lib.find(y=>y.id===d.id);const pinDef=psDraft.getDef(x.s);const pinG=pinDef?pinDef.g.length:-1;const info=psDraftX.symTools();psDraftX.act('dx:unpin');const after=psDraft.getDef(x.s).g.length;const rv=psDraft.shGet().revs.slice(-1)[0];return{s1,ver:d2.ver,pinG,after,info:/older version/.test(info),by:rv.by}});
ok('issuing pins custom symbols to their version',/@1$/.test(r.s1)&&r.ver===2&&r.pinG===1,r);ok('sheet warns about older symbol versions and updates them on request',r.info&&r.after===2,r);ok('revision records who issued it',r.by==='Tester',r.by);
// ---- 2. annotation
await ev(()=>{const d=psCad.D();for(const k in d.sn)if(typeof d.sn[k]==='number'||typeof d.sn[k]==='boolean')d.sn[k]=0;d.sn.pa=0;window.__t=(x,y)=>{const R=ov.getBoundingClientRect();return window.cadClick({clientX:R.left+x*S.zoom,clientY:R.top+y*S.zoom})};window.__last=()=>psCad.ents().slice(-1)[0]});
r=await ev(()=>{const C=psCad.C,o={};const n0=psCad.ents().length;
 cadAct('dx:t:adim');__t(600,600);__t(700,600);__t(600,500);__t(640,580);o.adim=__last();
 C.t='circ';C.p=[];psCad.place({x:800,y:600});psCad.place({x:850,y:600});psCad.stop&&psCad.stop();const ci=__last();o.circ=ci.k;
 cadAct('dx:t:rdim');__t(850,600);o.rdim=__last();cadAct('dx:t:ddim');__t(800,650);o.ddim=__last();
 psDraftX.X.ltx='MOUNT AT 48"';cadAct('dx:t:ldr');__t(600,700);__t(650,660);__t(720,660);cadAct('dx:ldrend');o.ldr=__last();
 psDraft.DR().kn={1:'Provide GFCI protection'};psDraftX.X.kn=1;cadAct('dx:t:kn');__t(900,700);o.kn=__last();
 psDraftX.X.mtx='LINE ONE\nLINE TWO';psDraftX.X.mbox=1;cadAct('dx:t:mtx');__t(900,760);o.mtx=__last();
 cadAct('dx:t:elev');__t(1150,800);o.elev=__last();cadAct('dx:t:sect');__t(600,820);__t(760,820);o.sect=__last();cadAct('dx:t:detl');__t(980,860);o.detl=__last();
 cadAct('dx:t:dimh');__t(600,900);__t(700,940);__t(650,960);o.dimh=__last();
 return{n:psCad.ents().length-n0,k:Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v&&v.k||v])),deg:psDraftX.K.adim&&o.adim.k==='adim'?Math.round(Math.abs(Math.atan2(o.adim.m.y-o.adim.a.y,o.adim.m.x-o.adim.a.x)-Math.atan2(o.adim.b.y-o.adim.a.y,o.adim.b.x-o.adim.a.x))*180/Math.PI):null,rr:o.rdim.k==='rdim'?Math.hypot(o.rdim.b.x-o.rdim.a.x,o.rdim.b.y-o.rdim.a.y):0,dia:o.ddim.dia,lt:o.ldr.s,lp:o.ldr.pts&&o.ldr.pts.length,kn:o.kn.s,box:o.mtx.box,mt:o.mtx.s,ax:o.dimh.ax,sect:[o.sect.s,o.sect.sh]}});
ok('angle dimension (90°)',r.k.adim==='adim'&&r.deg===90,r);ok('radius and diameter dimensions on a circle',r.k.rdim==='rdim'&&Math.abs(r.rr-50)<0.5&&r.dia===true,r);
ok('leader with text and 3 points',r.k.ldr==='ldr'&&r.lt==='MOUNT AT 48"'&&r.lp===3,r);ok('keynote tag',r.k.kn==='kn'&&r.kn==='1',r);ok('multi-line text box',r.k.mtx==='text'&&r.box===1&&/\n/.test(r.mt),r);
ok('elevation, section and detail marks',r.k.elev==='elev'&&r.k.sect==='sect'&&r.k.detl==='detl'&&r.sect[0]==='A',r);ok('horizontal-only dimension',r.k.dimh==='dim'&&r.ax==='h',r);
r=await ev(()=>{const C=psCad.C;C.t='sym';C.sym='duplex';psCad.place({x:1000,y:500});const dev=__last();if(!Array.isArray(PM.circuits))PM.circuits=[];if(!PM.circuits.length)PM.circuits.push({id:'ck1',pn:'LP1',no:1,name:'Recepts',amps:20});const ck=psDraft.cks()[0];dev.cid=ck.id;dev.at=Object.assign({},dev.at,{mount:18});psDraftX.X.tagF='ckt';cadAct('dx:t:tag');__t(1000,500);__t(1040,470);const t=__last();
 const lbl=()=>{const o=[];const R={out:o};const fake=new Proxy({},{get:(_,k)=>k==='fillText'?(s=>o.push(s)):k==='measureText'?(()=>({width:10})):k==='out'?undefined:(()=>{}),set:()=>true});psCad.drawEnt(fake,t,'#000',1,false);return o.join('|')};
 const a=lbl();ck.no=99;const b=lbl();t.f='mount';const m=lbl();return{k:t.k,ref:t.ref===dev.id,a,b,m}});
ok('linked tag shows the device circuit',r.k==='tag'&&r.ref&&/LP1-1/.test(r.a),r);ok('tag updates when the circuit changes',/LP1-99/.test(r.b)&&/18" AFF/.test(r.m),r);await ev(()=>{psDraft.cks()[0].no=1});
r=await ev(()=>{const k=['adim','rdim','ldr','kn','elev','sect','detl','tag'];const E=psCad.ents().filter(x=>k.includes(x.k));const C=psCad.C;const res={};E.forEach(x=>{const P=x.p||x.a||x.pts[0];C.t='select';C.sel.clear();const h=psCad.hit(x.k==='ldr'?{x:(x.pts[0].x+x.pts[1].x)/2,y:(x.pts[0].y+x.pts[1].y)/2}:x.k==='sect'?{x:(x.a.x+x.b.x)/2,y:x.a.y}:x.k==='rdim'?{x:(x.a.x+x.b.x)/2,y:(x.a.y+x.b.y)/2}:x.k==='adim'?{x:(x.a.x+x.b.x)/2,y:x.a.y}:P);res[x.k]=!!h&&h.id===x.id});return res});
ok('every note kind can be picked',Object.values(r).every(Boolean)&&Object.keys(r).length===8,r);
r=await ev(()=>{const t=psDraft.dxfRich();return t});fs.writeFileSync('/tmp/td2.dxf',r||'');
let py='';try{py=execFileSync('python3',['-c',`import ezdxf
d=ezdxf.readfile('/tmp/td2.dxf');m=d.modelspace();print('N',len(m));print('TX',' '.join(sorted(set(e.dxf.text for e in m.query('TEXT')))))`]).toString()}catch(e){py='ERR '+e.message}
ok('notes and dimensions go into DXF as lines and text',/MOUNT AT 48/.test(py)&&/R 2'/.test(py)||/MOUNT AT 48/.test(py)&&/DIA/.test(py),py.slice(0,600));
r=await ev(()=>{psDraft.openDlg();psDraft.act('tab:anno');psDraftX.fld('an.th',{value:'19'});psDraftX.fld('an.arrow',{value:'tick'});const s=psDraft.DR().anst;document.getElementById('drDlg').close();return s});ok('saved note style (size, arrow ends)',r.th===19&&r.arrow==='tick',r);
await ev(()=>{psDraft.DR().anst={th:12,arrow:'arrow'}});
// ---- 3. layers
r=await ev(()=>{const n=psDraftX.stdLayers();const d=psCad.D();const again=psDraftX.stdLayers();const L=d.ly.find(l=>l.id==='arch');return{n,again,op:L&&L.op,has:['light','recep','fa','comm','demo','exist'].every(id=>d.ly.some(l=>l.id===id))}});
ok('standard electrical layer set added once',r.n>=20&&r.again===0&&r.has,r);ok('background layer is see-through by default',r.op===.45,r);
r=await ev(()=>{const d=psCad.D();const L=d.ly.find(l=>l.id==='fa');L.op=.5;const C=psCad.C;C.t='line';C.p=[];psCad.place({x:100,y:1000});psCad.place({x:400,y:1000});psCad.stop();const x=__last();x.ly='fa';let alpha=[];const ctx=document.createElement('canvas').getContext('2d');const orig=psCad.drawEnt;
 const spy=new Proxy(ctx,{get:(t,k)=>{const v=t[k];return typeof v==='function'?v.bind(t):v},set:(t,k,v)=>{if(k==='globalAlpha')alpha.push(v);t[k]=v;return true}});window.acDraw(spy);
 L.plot=false;const dx=psCad.dxfOut(true,false).txt;const hasFa=/\nFire alarm\r?\n/i.test(dx);L.plot=true;const dx2=psCad.dxfOut(true,false).txt;return{alpha:alpha.includes(.5),hasFa,hasFa2:/\nFire alarm\r?\n/i.test(dx2)}});
ok('layer transparency used when drawing',r.alpha,r);ok('plot-off layer left out of DXF',!r.hasFa&&r.hasFa2,r);
r=await ev(()=>{const d=psCad.D();d.ly.find(l=>l.id==='light').c='#123456';d.sn.grid=1;const t=psDraftX.tplSave('Our standard');d.ly.find(l=>l.id==='light').c='#000000';d.sn.grid=0;const ok1=psDraftX.tplApply(t.id);return{n:psDraftX.tpls().length,c:d.ly.find(l=>l.id==='light').c,g:d.sn.grid,ok1,stored:!!localStorage.getItem('takeoff:dtpl')}});
ok('company template saves and re-applies layers and snaps',r.n===1&&r.c==='#123456'&&r.g===1&&r.ok1&&r.stored,r);
await ev(()=>{const d=psCad.D();for(const k in d.sn)if(typeof d.sn[k]==='number'||typeof d.sn[k]==='boolean')d.sn[k]=0});
r=await ev(()=>{psDraft.openDlg();psDraft.act('tab:layers');const h=document.getElementById('drBody').innerHTML;psDraftX.fld('ly.0.desc',{value:'Base layer',type:'text'});const v=psCad.D().ly[0].desc;document.getElementById('drDlg').close();return{plot:/Plot/.test(h)&&/See-through/.test(h)&&/Description/.test(h),v}});
ok('layers tab edits plot, transparency and description',r.plot&&r.v==='Base layer',r);
// ---- 4. circuits: neutral, ground, shared neutral, links, raceways
r=await ev(()=>{PM.panels=[{id:'p1',name:'LP1',v:'208',sp:42,ck:{}}];PM.circuits=[{id:'c1',pn:'LP1',no:1,name:'Recepts A',amps:20},{id:'c7',pn:'LP1',no:7,name:'Recepts B',amps:20},{id:'c3',pn:'LP1',no:3,name:'Lights',amps:20}];
 psDraft.openDlg();psDraft.act('tab:ck2');psDraftX.fld('c2.0.neu',{value:'shared'});psDraftX.fld('c2.0.mw',{value:'MW1'});psDraftX.fld('c2.1.neu',{value:'shared'});psDraftX.fld('c2.1.mw',{value:'MW1'});psDraftX.fld('c2.2.g',{value:'10'});
 const F=psDraftX.ckFindings().filter(f=>/MW1/.test(f.t));const bad=F.find(f=>f.st==='bad');PM.circuits[1].no=5;const F2=psDraftX.ckFindings().filter(f=>/MW1/.test(f.t)&&f.st==='bad');PM.circuits[1].no=7;
 const h=document.getElementById('drBody').innerHTML;const H=psDraft.DR().hist.filter(x=>/Circuit/.test(x.what));document.getElementById('drDlg').close();
 return{bad:bad&&bad.art,meas:bad&&bad.meas,F2:F2.length,cd:F.some(f=>f.art==='210.4(B)'),g:PM.circuits[2].g,tab:/Shared neutral/.test(h)&&/Raceways it runs in/.test(h),hist:H.length}});
ok('shared neutral on the same phase is flagged (210.4)',r.bad==='210.4'&&/A/.test(r.meas),r);ok('shared neutral on different phases is not flagged',r.F2===0,r);ok('shared neutral needs a common disconnect note (210.4(B))',r.cd,r);
ok('ground size per circuit',r.g==='10',r);ok('circuit details tab shows wiring and raceways',r.tab,r);ok('circuit changes go in the history log',r.hist>=5,r.hist);
r=await ev(()=>{const C=psCad.C;C.t='sym';C.sym='switch';psCad.place({x:1300,y:300});const sw=__last();C.sym='light';psCad.place({x:1400,y:300});const l1=__last();psCad.place({x:1450,y:300});const l2=__last();
 const f0=psDraftX.ckFindings().some(f=>f.x&&f.x.id===sw.id);C.t='select';C.sel=new Set([sw.id]);psCad.bar();cadAct('dx:link:ctl');__t(1400,300);__t(1450,300);cadAct('dx:linkend');const f1=psDraftX.ckFindings().some(f=>f.x&&f.x.id===sw.id);
 C.sym='switch';C.t='sym';psCad.place({x:1300,y:400});const sw2=__last();C.sym='light';psCad.place({x:1400,y:400});const l3=__last();cadAct('dr:t:sl');__t(1300,400);__t(1400,400);cadAct('dr:slend');
 return{f0,f1,ctl:sw.ctl,ids:[l1.id,l2.id],ctl2:sw2.ctl,l3:l3.id}});
ok('switch with no fixtures is flagged',r.f0,r);ok('link fixtures to a switch',JSON.stringify(r.ctl)===JSON.stringify(r.ids)&&!r.f1,r);ok('drawing a switch leg links the fixture',r.ctl2&&r.ctl2.includes(r.l3),r);
r=await ev(()=>{const m=psSymExt.find(d=>d.cat==='Mechanical connections'&&!/disc|vfd|st$/.test('u:'+d.id));const C=psCad.C;C.t='sym';C.sym='u:'+m.id;psCad.place({x:1300,y:600});const eq=__last();const f0=psDraftX.ckFindings().find(f=>f.x&&f.x.id===eq.id);
 C.sym='u:px-eq-disc';psCad.place({x:1360,y:600});const dc=__last();C.t='select';C.sel=new Set([eq.id]);psCad.bar();cadAct('dx:link:disc');__t(1360,600);const f1=psDraftX.ckFindings().some(f=>f.x&&f.x.id===eq.id);return{nm:m.name,art:f0&&f0.art,disc:eq.disc===dc.id,f1}});
ok('equipment without a disconnect is flagged (430.102 / 440.14)',/430\.102/.test(r.art||''),r);ok('link a disconnect to equipment',r.disc&&!r.f1,r);
// ---- 5. previews
r=await ev(()=>{const n0=psCad.ents().length;psDraftX.gridPrev({x:100,y:1100},{x:100+18*16,y:1100+18*8},'u:px-lt-lin',4,4);const pv=psDraftX.X.prev&&psDraftX.X.prev.ents.length;const n1=psCad.ents().length;cadAct('dx:cancel');const n2=psCad.ents().length;
 psDraftX.gridPrev({x:100,y:1100},{x:100+18*16,y:1100+18*8},'u:px-lt-lin',4,4);cadAct('dx:accept');const n3=psCad.ents().length;const L=psCad.ents().slice(-8);const xs=[...new Set(L.map(x=>Math.round(x.p.x)))].sort((a,b)=>a-b);const it=S.items.find(i=>i.id===L[0].item);return{pv,n0,n1,n2,n3,xs,it:it&&it.system}});
ok('fixture grid preview adds nothing until Accept',r.pv===8&&r.n1===r.n0&&r.n2===r.n0,r);ok('accepted grid: 4 × 2 fixtures, 4 ft apart, counted as lighting',r.n3===r.n0+8&&r.xs.length===4&&Math.abs(r.xs[1]-r.xs[0]-72)<=1&&r.it==='Lighting',r);
r=await ev(()=>{const n0=psCad.ents().length;psDraftX.wallPrev({x:100,y:1400},{x:100+18*36,y:1400},'duplex',12,6,0);cadAct('dx:accept');const L=psCad.ents().slice(n0);return{n:L.length,x:L.map(x=>Math.round((x.p.x-100)/18))}});
ok('receptacles along a wall: every 12 ft starting at 6 ft',r.n===3&&r.x.join(',')==='6,18,30',r);
r=await ev(()=>{const C=psCad.C;C.t='sym';C.sym='u:px-eq-pb';psCad.place({x:1600,y:1000});const pb=__last();pb.at=Object.assign({},pb.at,{tag:'LP1'});C.sym='duplex';psCad.place({x:1300,y:1200});const d1=__last();d1.cid='c1';psCad.place({x:1450,y:1250});const d2=__last();d2.cid='c1';
 const n0=psCad.ents().length;psDraftX.homerunPrev(psDraft.cks()[0]);const pv=psDraftX.X.prev&&psDraftX.X.prev.ents[0];cadAct('dx:accept');const hr=__last();return{pv:!!pv,k:hr.k,pn:hr.pn,ck:hr.ck,start:hr.pts[0],end:hr.pts[hr.pts.length-1],n:psCad.ents().length-n0}});
ok('auto homerun from the closest device to the panel',r.pv&&r.k==='hr'&&r.pn==='LP1'&&r.ck==='1'&&r.start.x===1450&&r.end.x===1600&&r.end.y===1000&&r.n===1,r);
r=await ev(()=>{const L=psCad.ents().filter(x=>x.k==='sym'&&psDraft.symCat(x.s)==='Lighting');const C=psCad.C;C.t='select';C.sel=new Set(L.map(x=>x.id));const T=psDraftX.tagPlan();const by={};T.forEach(o=>{(by[o.x.s]=by[o.x.s]||new Set()).add(o.tag)});
 psDraft.openDlg();psDraft.act('tab:auto');psDraftX.act('dx:au:tags');psDraftX.act('dx:au:tagsok');const tagged=L.filter(x=>x.at&&x.at.tag).length;
 psDraftX.X.auto.zn='Z2';psDraftX.act('dx:au:zone');psDraftX.act('dx:au:zoneok');const z=L.filter(x=>x.at&&x.at.zone==='Z2').length;document.getElementById('drDlg').close();
 return{n:L.length,kinds:Object.keys(by).length,one:Object.values(by).every(s=>s.size===1),dist:new Set(Object.values(by).map(s=>[...s][0])).size,tagged,z}});
ok('fixture tags: one letter per fixture type',r.n>=10&&r.one&&r.dist===r.kinds,r);ok('tags and zones applied only after Accept',r.tagged===r.n&&r.z===r.n,r);
// ---- 6. equipment sync + 3D conduit on the plan
r=await ev(()=>({pb:psT3({s:'u:px-eq-pb'}),xf:psT3({s:'u:px-eq-xf'}),dc:psT3({s:'u:px-eq-disc'}),jb:psT3({s:'u:px-bx-jb'}),back:psSYM3.xfmr,ok:Object.values(psSYM3).every(k=>!!psDraft.getDef(k))}));
ok('equipment symbols map to 3D panels, transformers, disconnects, boxes',r.pb==='panel'&&r.xf==='xfmr'&&r.dc==='disc'&&r.jb==='jbox'&&r.ok,r);
r=await ev(()=>{const W=S.base.w,H=S.base.h,rm=ps3D.newRoom('Elec 201',240,144,120);rm.src={k:S.key,page:S.page,uv:[[1000/W,1600/H],[1360/W,1600/H],[1360/W,1816/H],[1000/W,1816/H]],scale:18};ps3D.open(rm.id);rm.objs=[];const add=(t,o)=>{ps3D.addObj(t);Object.assign(rm.objs[rm.objs.length-1],o);return rm.objs[rm.objs.length-1]};
 const A=add('panel',{x:30,z:3,rot:0,name:'LP-1'}),B=add('jbox',{x:200,z:2,y:96,rot:0,name:'JB1',w:4,h:4,d:2.125});rm.runs.push({id:'run9',a:A.id,b:B.id,size:'3/4"',t:'EMT',ckts:['c1'],wires:[{n:12,s:'12'}]});ps3D.close&&ps3D.close();PM.r3=ps3D.rooms();
 const R=psDraftX.runs3();const o=R.find(x=>x.run.id==='run9');const mid=o&&o.P[Math.floor(o.P.length/2)],pr=o&&o.P[Math.floor(o.P.length/2)-1];psCad.C.t='select';psCad.C.sel.clear();const q=o&&{x:(mid.x+pr.x)/2,y:(mid.y+pr.y)/2};
 if(q)__t(q.x,q.y);const lab=psDraftX.X.run3&&psDraftX.X.run3.label;const bar=document.body.innerHTML.includes('Edit this run in 3D');const rw=psDraftX.ckRaceways(psDraft.cks()[0]);return{n:R.length,pts:o&&o.P.length,inside:o&&o.P.every(p=>p.x>=990&&p.x<=1370&&p.y>=1590&&p.y<=1826),lab,bar,rw:rw.map(x=>x.k+' '+Math.round(x.ft))}});
ok('3D conduit runs drawn on the traced plan',r.n>=1&&r.pts>=2&&r.inside,r);ok('tap a 3D run on the plan to edit it in 3D',/EMT/.test(r.lab||'')&&r.bar,r);ok('circuit shows the raceways it runs in (3D and plan homerun)',r.rw.some(x=>/^3D/.test(x))&&r.rw.some(x=>/^Plan/.test(x)),r);
// ---- 7. sheets
r=await ev(async()=>{const cv=document.createElement('canvas');cv.width=40;cv.height=16;const g=cv.getContext('2d');g.fillStyle='#c00';g.fillRect(0,0,40,16);CO.logo=cv.toDataURL('image/png');
 psDraft.fld('sh.no',{value:'E-101'});psDraft.openDlg();psDraft.act('tab:sheet');const h=document.getElementById('drBody').innerHTML;psDraft.fld('sh.prep',{value:'JM'});psDraft.fld('sh.chk',{value:'RK'});document.getElementById('drDlg').close();psDraft.titleBlock();
 const tb=psCad.ents().filter(x=>x.tb||x.k==='img');const img=psCad.ents().find(x=>x.k==='img');const rec=psDraft.recPage(S.page);
 const L=psCad.D().ly.find(l=>l.id==='fa');L.plot=false;const rec2=psDraft.recPage(S.page);L.plot=true;
 const res=await psDraft.pdfSet();const txt=res?new TextDecoder('latin1').decode(res.bytes):'';
 return{inputs:/Drawn by/.test(h)&&/Checked by/.test(h),prep:(tb.find(x=>x.tb==='prep')||{}).s,chk:(tb.find(x=>x.tb==='chk')||{}).s,img:!!img,recImg:rec.some(o=>o.k==='img'),fewer:rec2.length<rec.length,pdfImg:/\/Subtype\s*\/Image/.test(txt)}});
ok('title block has drawn by / checked by',r.inputs&&/JM/.test(r.prep)&&/RK/.test(r.chk),r);ok('company logo in the title block and in the PDF set',r.img&&r.recImg&&r.pdfImg,r);ok('plot-off layer left out of the PDF',r.fewer,r);
r=await ev(()=>{const d=psDraft.DR();d.lv=[{id:'L1',name:'Level 1',elev:0},{id:'L2',name:'Level 2',elev:14}];d.sh={'a|1':{no:'X',title:'L2 power',lv:'L2',disc:'E',revs:[]},'a|2':{no:'Y',title:'L1 lighting',lv:'L1',disc:'E',revs:[]},'a|3':{no:'Z',title:'L1 power',lv:'L1',disc:'E',revs:[]},'a|4':{no:'N',title:'Notes',lv:'',disc:'G',revs:[]},'a|5':{no:'F',title:'FA',lv:'L1',disc:'FA',revs:[]}};
 const P=psDraftX.numPlan();const m=Object.fromEntries(P.map(o=>[d.sh[o.id].title,o.no]));const before=d.sh['a|1'].no;psDraft.openDlg();psDraft.act('tab:sheet2');psDraftX.act('dx:num');psDraftX.act('dx:numok');document.getElementById('drDlg').close();return{m,before,after:d.sh['a|1'].no}});
ok('sheet numbers by discipline and level (preview first)',r.m['L1 lighting']==='E-101'&&r.m['L1 power']==='E-102'&&r.m['L2 power']==='E-201'&&r.m['Notes']==='G-001'&&r.m['FA']==='FA-001'&&r.before==='X'&&r.after==='E-201',r);
await ev(()=>{const d=psDraft.DR();d.sh={};d.lv=[{id:'L1',name:'Level 1',elev:0,bld:'b1'},{id:'L2',name:'Level 2',elev:14,bld:'b1'}];psDraft.fld('sh.no',{value:'E-101'});psDraft.fld('sh.lv',{value:'L1'})});
r=await ev(()=>{const before=psDraftX.tk2('all').reduce((a,x)=>a+(x.u==='EA'?x.q:0),0),dev0=psDraft.devAll().length;psDraft.openDlg();psDraft.act('tab:sheet2');psDraftX.act('dx:legend');__t(2000,200);const L=psCad.ents().filter(x=>x.lgd);const after=psDraftX.tk2('all').reduce((a,x)=>a+(x.u==='EA'?x.q:0),0);
 psDraft.DR().notes='All work per NEC 2023.\nVerify mounting heights.';psDraft.openDlg();psDraftX.act('dx:notes');__t(2000,900);const nt=psCad.ents().filter(x=>x.k==='text'&&/1\. All work/.test(x.s)).length;
 psDraft.openDlg();psDraftX.act('dx:sch:ckt');__t(2400,200);const sc=psCad.ents().filter(x=>x.k==='text'&&x.s==='DESCRIPTION').length;psDraft.openDlg();psDraftX.act('dx:sch:fix');__t(2400,700);const fx=psCad.ents().filter(x=>x.k==='text'&&x.s==='FIXTURE').length;
 return{n:L.length,same:before===after,dev:psDraft.devAll().length===dev0,nt,sc,fx}});
ok('legend of used symbols placed and not counted',r.n>=5&&r.same&&r.dev,r);ok('general notes, circuit and fixture schedules placed on the sheet',r.nt===1&&r.sc===1&&r.fx===1,r);
// ---- 8. one-line
r=await ev(()=>{PM.panels=[{id:'pM',name:'MDP',v:'480',sp:42,ck:{}},{id:'p1',name:'LP1',v:'208',sp:42,ck:{},from:'pM'}];const C=psCad.C;C.t='sym';C.sym='u:px-eq-xf';psCad.place({x:1700,y:200});const xf=__last();xf.at=Object.assign({},xf.at,{tag:'T1'});
 psDraft.DR().ol={nodes:[]};const n=psDraftX.olFromModel();const N=psDraft.DR().ol.nodes;const lp=N.find(x=>x.name==='LP1'),md=N.find(x=>x.name==='MDP'),t=N.find(x=>x.eq===xf.id);
 psDraft.openDlg();psDraft.act('tab:one');const i=N.indexOf(lp);psDraftX.fld('ol2.'+i+'.fd.size',{value:'2"'});psDraftX.fld('ol2.'+i+'.fd.cond',{value:'4-#3/0'});psDraftX.fld('ol2.'+i+'.fd.ocpd',{value:'200'});psDraftX.fld('ol2.'+N.indexOf(t)+'.from',{value:md.id});
 const svg=psDraftX.olSvg();const h=document.getElementById('drBody').innerHTML;psDraftX.act('dx:ol:show:'+N.indexOf(t));const shown=psCad.C.sel.has(xf.id);
 psDraft.openDlg();psDraft.act('tab:one');psDraftX.act('dx:ol:place');const n0=psCad.ents().length;__t(1800,1400);const E=psCad.ents().slice(n0);const H=psDraft.DR().hist.filter(x=>/One-line/.test(x.what)).length;
 return{n,from:lp.from===md.id,util:md.from==='n-util',t:!!t&&t.k==='xfmr',svg:/MDP/.test(svg)&&/LP1/.test(svg)&&/T1/.test(svg)&&/4-#3\/0/.test(svg)&&/200A/.test(svg),tab:/Fed from/.test(h)&&/Feeder/.test(h),shown,placed:E.length>10&&E.some(x=>x.s==='LP1')&&new Set(E.map(x=>x.grp)).size===1,H}});
ok('one-line built from panels and equipment on the plan',r.n===3&&r.from&&r.util&&r.t,r);ok('feeder data shows on the one-line',r.svg&&r.tab,r);ok('one-line item linked to the plan equipment (Show)',r.shown,r);ok('one-line placed on the sheet as one group',r.placed,r);ok('one-line changes logged',r.H>=4,r.H);
const [dl1]=await Promise.all([p.waitForEvent('download'),ev(()=>psDraftX.act('dx:ol:svg'))]);await dl1.saveAs('/tmp/td2_ol.svg');ok('one-line SVG download',/<svg/.test(fs.readFileSync('/tmp/td2_ol.svg','utf8')));
// ---- 9. takeoff groupings
r=await ev(()=>{const C=psCad.C;C.t='sym';C.sym='u:'+psSymExt.find(d=>d.cat==='Raceway').id;psCad.place({x:1900,y:1500});const rw=__last();rw.at=Object.assign({},rw.at,{type:'EMT',size:'1"',sup:'Elliott'});
 S.zones=(S.zones||[]).concat([{id:'zA',name:'Area A',page:S.page,pts:[{x:0,y:0},{x:1000,y:0},{x:1000,y:1000},{x:0,y:1000}]}]);
 const g=by=>[...new Set(psDraftX.tk2(by).map(x=>x.g))];const sys=g('system'),sz=g('size'),ty=g('type'),sup=g('supplier'),lv=g('level'),ar=g('area'),ck=g('circuit');
 const hr=()=>psDraftX.tk2('all').filter(x=>/^Homerun/.test(x.item)).reduce((a,x)=>a+x.q,0);const h0=hr();psDraft.DR().hrv=10;const h1=hr();psDraft.DR().hrv=0;
 const c3=psDraftX.tk2('all').find(x=>/3D, bends included/.test(x.item));const rm=ps3D.rooms().find(x=>x.name==='Elec 201'),run=rm.runs[0],g0=ps3D.route(run,rm);let straight=0;for(let i=1;i<g0.pts.length;i++){const a=g0.pts[i-1],b=g0.pts[i];const A=Array.isArray(a)?a:[a.x,a.y,a.z],B=Array.isArray(b)?b:[b.x,b.y,b.z];straight+=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2])}
 return{sys,sz,ty,sup,lv,ar,ck,h0,h1,c3:c3&&c3.q,len:g0.len/12,straight:straight/12}});
ok('takeoff by system, conduit type, trade size, supplier',r.sys.includes('Lighting')&&r.sys.includes('Raceway')&&r.ty.includes('EMT')&&r.sz.includes('1"')&&r.sup.includes('Elliott'),r);ok('takeoff by level, area, circuit',r.lv.includes('Level 1')&&r.ar.includes('Area A')&&r.ar.includes('Outside areas')&&r.ck.some(x=>/LP1/.test(x)),r);
ok('homerun drops added at both ends',Math.abs(r.h1-r.h0-20)<0.01,r);ok('3D conduit length follows the route with bends',r.c3>0&&Math.abs(r.c3-r.len)<0.02,r);
// ---- 10. code basis + box fill
r=await ev(()=>{const B=psDraftX.boxFill().find(f=>/JB1/.test(f.t));const rm=ps3D.rooms().find(x=>x.name==='Elec 201');rm.runs[0].wires=[{n:16,s:'12'}];const B2=psDraftX.boxFill().find(f=>/JB1/.test(f.t));const M=psDraftX.modelFindings();
 psDraft.openDlg();psDraft.act('tab:code');let h=document.getElementById('drBody').innerHTML;const i=psDraftX.X.fl.findIndex(f=>/JB1/.test(f.t));psDraft.DR().me='Joe';psDraftX.act('dx:fv:'+i);const h2=document.getElementById('drBody').innerHTML;const fv=Object.values(PM.nec.fv);psDraftX.act('dx:fvx:'+i);const left=Object.keys(PM.nec.fv).length;document.getElementById('drDlg').close();
 return{b1:B&&B.st,need1:B&&B.meas,b2:B2&&B2.st,art:B2&&B2.art,inM:M.some(f=>/JB1/.test(f.t)&&f.basis==='model'),lbl:/Design check/.test(h)&&/Model check/.test(h)&&/not "code compliant"/.test(h),fv:/Field-verified/.test(h2)&&fv.length===1&&fv[0].by==='Joe',left}});
ok('box fill from the 3D model: 12 #12 in 34 in³ box is OK',r.b1==='ok'&&/27 in/.test(r.need1),r);ok('box fill over the limit is flagged (314.16(B))',r.b2==='bad'&&r.art==='314.16(B)'&&r.inM,r);ok('findings labeled design check / model check',r.lbl,r);ok('mark field-verified (who and when), and undo',r.fv&&r.left===0,r);
// ---- 12. copy / paste, guides
r=await ev(()=>{const C=psCad.C;C.t='rect';psCad.place({x:2600,y:1500});psCad.place({x:2700,y:1560});const a=__last();C.t='line';C.p=[];psCad.place({x:2600,y:1500});psCad.place({x:2700,y:1560});psCad.stop();const l=__last();C.t='select';C.sel=new Set([a.id,l.id]);cadAct('dr:grp');psDraftX.copySel();
 const pg0=S.page;const n=psDraftX.paste({x:2800,y:1700});const E=psCad.ents().slice(-2);return{n,pg:E.every(x=>x.pg===pg0),newIds:E.every(x=>x.id!==a.id&&x.id!==l.id),grp:E[0].grp&&E[0].grp===E[1].grp&&E[0].grp!==a.grp,at:Math.min(E[0].a.x,E[1].a.x),clip:!!localStorage.getItem('takeoff:clip')}});
ok('copy then paste (works across sheets via the clipboard)',r.n===2&&r.pg&&r.newIds&&r.grp&&r.at===2800&&r.clip,r);
r=await ev(()=>{const g=psDraft.guide({x:2603,y:1800},null,psCad.ents(),8);return g});ok('line-up guide snaps to the x of another point',r&&r.t==='guide'&&r.x===2600,r);
// ---- 13. large project
r=await ev(()=>{const d=psCad.D(),W=S.base.w,H=S.base.h,K=['duplex','light','switch','u:px-lt-lin','u:px-rc-dup','u:px-fa-smk','u:px-eq-pb'].filter(k=>psDraft.getDef(k)||!k.startsWith('u:'));psCad.snapshot();
 for(let i=0;i<300;i++)PM.circuits.push({id:'big'+i,pn:'BP'+(i%6),no:1+2*Math.floor(i/6),name:'Big '+i,amps:20});
 for(let i=0;i<8000;i++)d.ents.push({k:'sym',p:{x:Math.random()*W,y:Math.random()*H},s:K[i%K.length],rot:0,id:'big'+i,pg:S.page,ly:'power',cid:'big'+(i%300),at:{va:180}});
 const tm=f=>{const t=performance.now();f();return Math.round(performance.now()-t)};const out={};
 out.sync=tm(()=>psCad.syncSyms());out.tk=tm(()=>psDraftX.tk2('circuit'));out.tk2=tm(()=>psDraftX.tk2('area'));out.ck=tm(()=>psDraftX.ckFindings());out.dev=tm(()=>psDraft.devAll());
 const cv=document.createElement('canvas');cv.width=1200;cv.height=800;const g=cv.getContext('2d');out.frame=tm(()=>window.acDraw(g));out.hit=tm(()=>{for(let i=0;i<200;i++)psCad.hit({x:Math.random()*W,y:Math.random()*H})});
 out.dxf=tm(()=>psCad.dxfOut(true,false));out.pdfrec=tm(()=>psDraft.recPage(S.page));psDraft.openDlg();['ckts','ck2','take','code','sched','one','sheet2','layers'].forEach(t=>{out['tab_'+t]=tm(()=>psDraft.act('tab:'+t))});const err=/Could not show/.test(document.getElementById('drBody').innerHTML);document.getElementById('drDlg').close();
 out.undo=tm(()=>{psCad.cadUndo()});out.left=d.ents.filter(x=>String(x.id).startsWith('big')).length;PM.circuits=PM.circuits.filter(c=>!String(c.id).startsWith('big'));out.err=err;return out});
console.log('large project timings (ms):',JSON.stringify(r));
const slow=Object.entries(r).filter(([k,v])=>typeof v==='number'&&k!=='left'&&v>(k==='frame'?700:k==='hit'?400:2500));
ok('large project (8,000 symbols, 300 circuits): every step finishes in time',!slow.length&&!r.err,slow);ok('one undo removes the whole big batch',r.left===0,r.left);
fs.writeFileSync('/tmp/td2_errs.txt',errs.join('\n'));
console.log('pass',pass,'fail',fail);await b.close();
