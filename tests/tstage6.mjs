// Stage 6: speed on a big room, DXF and IFC export (checked with ezdxf and IfcOpenShell when installed)
import {chromium} from 'playwright-core';import fs from 'fs';import {execFileSync} from 'child_process';
const PAGE=process.argv[2];
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const c=await b.newContext({viewport:{width:1280,height:860},acceptDownloads:true});let p=await c.newPage();
await c.addInitScript(()=>{localStorage.setItem('pullsheet:tour',JSON.stringify({done:1,news:'2026-12-99zz'}));localStorage.setItem('psmode','office');localStorage.setItem('ps3d:easy:full','1');localStorage.setItem('ps3d:easy:autosup','0');localStorage.setItem('ps3d:easy:low','0')});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+PAGE);await p.waitForTimeout(1200);
let pass=0,fail=0;const ok=(n,v,x)=>{if(v){pass++;console.log('PASS',n)}else{fail++;console.log('FAIL',n,x===undefined?'':JSON.stringify(x).slice(0,700))}};
const ev=(f,a)=>p.evaluate(f,a);
const perf=await ev(()=>{const r=ps3D.newRoom('Big room',600,480,168);ps3D.open(r.id);r.objs=[];const add=(t,o)=>{ps3D.addObj(t);Object.assign(r.objs[r.objs.length-1],o);return r.objs[r.objs.length-1]};
 const P=[];for(let i=0;i<8;i++)P.push(add('panel',{x:40+i*70,z:3,rot:0,name:'P'+i}));for(let i=0;i<8;i++)P.push(add('panel',{x:40+i*70,z:477,rot:180,name:'Q'+i}));add('beam',{x:300,z:240,w:600,y:150,h:14,d:8,name:'Beam'});add('recep',{x:20,z:1.25,name:'R1'});
 for(let k=0;k<40;k++){const a=P[k%8],bb=P[8+(k*3)%8];r.runs.push({id:'r'+k,a:a.id,b:bb.id,size:k%3?'1"':'3/4"',t:['EMT','RMC','PVC','FMC'][k%4],wires:[],ao:(k%5-2)*2,bo:(k%5-2)*2});const g=ps3D.route(r.runs[k],r);ps3D.autoSup(r.runs[k],g,'strap')}
 const t=[];for(let i=0;i<3;i++){const t0=performance.now();ps3D.scene();t.push(performance.now()-t0)}const t1=performance.now();psRoute.clashes(r);return{scene:Math.min(...t),clash:performance.now()-t1,geos:new Set(ps3D.V.grp.children.filter(m=>m.userData.run&&!m.userData.sup).map(m=>m.geometry)).size}});
ok('40 runs: whole scene rebuild under 250 ms',perf.scene<250,perf);ok('clash check under 1.5 s',perf.clash<1500,perf);ok('all conduit pieces share 1 geometry',perf.geos===1,perf);
await p.click('#r3cad [data-cad="tools"]');await p.waitForTimeout(300);
ok('Tools has DXF and IFC buttons',await p.locator('#r3p [data-cad="xdxf"]').count()===1&&await p.locator('#r3p [data-cad="xifc"]').count()===1);
const [d1]=await Promise.all([p.waitForEvent('download'),p.click('#r3p [data-cad="xdxf"]')]);await d1.saveAs('/tmp/t6.dxf');
const [d2]=await Promise.all([p.waitForEvent('download'),p.click('#r3p [data-cad="xifc"]')]);await d2.saveAs('/tmp/t6.ifc');
ok('file names',d1.suggestedFilename()==='Big room.dxf'&&d2.suggestedFilename()==='Big room.ifc',[d1.suggestedFilename(),d2.suggestedFilename()]);
const len=await ev(()=>{const r=ps3D.room(),g=ps3D.route(r.runs[0],r);return g.len});
let py='';try{py=execFileSync('python3',['-c',`import ezdxf,sys,math
d=ezdxf.readfile('/tmp/t6.dxf');m=d.modelspace();pl=[e for e in m if e.dxftype()=='POLYLINE'];print('POLY',len(pl));print('FACES',len([e for e in m if e.dxftype()=='3DFACE']));
v=[x.dxf.location for x in pl[0].vertices];print('LEN',round(sum(math.dist(v[i],v[i+1]) for i in range(len(v)-1)),2));print('LAYERS',' '.join(sorted(l.dxf.name for l in d.layers)))`]).toString()}catch(e){py='ERR '+e.message}
ok('DXF opens: 40 conduit polylines',/POLY 40/.test(py),py);ok('DXF: 6 faces per box (18 boxes)',/FACES 108/.test(py),py);
const L=+((py.match(/LEN ([\d.]+)/)||[])[1]);ok('DXF conduit length matches the model (chords within 0.5%)',Math.abs(L-len)/len<.005,{L,len});
ok('DXF layers per type and size',/E-COND-EMT-0.75IN/.test(py)&&/E-COND-RMC-1IN/.test(py),py);
let pi='';try{pi=execFileSync('python3',['-c',`import ifcopenshell,ifcopenshell.validate,ifcopenshell.geom,logging,sys
f=ifcopenshell.open('/tmp/t6.ifc');print('SCHEMA',f.schema);print('SEG',len(f.by_type('IfcCableCarrierSegment')));print('BOARDS',len(f.by_type('IfcElectricDistributionBoard')));print('BEAM',len(f.by_type('IfcBeam')),'OUTLET',len(f.by_type('IfcOutlet')));
lg=ifcopenshell.validate.json_logger();ifcopenshell.validate.validate(f,lg);print('ERRS',len(lg.statements));[print('E',s.get('message','')[:160]) for s in lg.statements[:5]]
st=ifcopenshell.geom.settings();sh=ifcopenshell.geom.create_shape(st,f.by_type('IfcCableCarrierSegment')[0]);print('VERTS',len(sh.geometry.verts)//3)
sp=f.by_type('IfcRelContainedInSpatialStructure')[0];print('CONTAINED',len(sp.RelatedElements))`]).toString()}catch(e){pi='ERR '+e.message}
ok('IFC4 opens',/SCHEMA IFC4/.test(pi),pi);ok('IFC: 40 conduit segments, 16 boards, beam, outlet',/SEG 40/.test(pi)&&/BOARDS 16/.test(pi)&&/BEAM 1 OUTLET 1/.test(pi),pi);
ok('IFC passes schema validation',/ERRS 0/.test(pi),pi);ok('IFC conduit makes real geometry',/VERTS \d{2,}/.test(pi),pi);ok('everything placed in the room storey',/CONTAINED 58/.test(pi),pi);
ok('no page errors',!errs.length,errs);
console.log('pass',pass,'fail',fail);await b.close();
