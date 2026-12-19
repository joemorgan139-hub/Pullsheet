/* ===== Export a 3D room: DXF (AutoCAD R12 text, 3D) and IFC4 (BIM) (conduit engine beta, test copy).
   Plan axes in both files: X = from the left wall, Y = from the front (room length minus "from back"), Z = height.
   DXF in inches; IFC in millimetres. Conduit = centerline (DXF) / swept round solid (IFC). Written for Pullsheet. ===== */
(function(){
const P=()=>window.ps3D;
const LAYCOL={EMT:8,RMC:250,IMC:9,PVC:7,FMC:251,LFMC:5};
function lay(s){return String(s).toUpperCase().replace(/[^A-Z0-9_\-]+/g,'_').slice(0,31)}
function sz(s){const m={'1/2"':'0.5','3/4"':'0.75','1"':'1','1-1/4"':'1.25','1-1/2"':'1.5','2"':'2','2-1/2"':'2.5','3"':'3','3-1/2"':'3.5','4"':'4'};return(m[s]||String(s).replace(/"/g,''))+'IN'}
function n(v){return(Math.round(v*1e4)/1e4).toString()}
function boxCorners(o,r){const ps=P(),b=ps.bb(o),Y=z=>r.l-z;return{x0:b.x0,x1:b.x1,y0:Y(b.z1),y1:Y(b.z0),z0:b.y0,z1:b.y1}}
/* ---------- DXF R12 ---------- */
function dxf(r){const ps=P(),L=[],layers={},E=[],Y=z=>r.l-z,put=(...a)=>{for(let i=0;i<a.length;i+=2)E.push(String(a[i]),String(a[i+1]))},useL=(nm,c)=>{layers[nm]=c};
 /* walls: outline at floor and ceiling, and corners */const PL=ps.poly(r);useL('A-WALL',8);
 PL.forEach((p,i)=>{const q=PL[(i+1)%PL.length];[0,r.h].forEach(z=>put(0,'LINE',8,'A-WALL',10,n(p[0]),20,n(Y(p[1])),30,n(z),11,n(q[0]),21,n(Y(q[1])),31,n(z)));put(0,'LINE',8,'A-WALL',10,n(p[0]),20,n(Y(p[1])),30,0,11,n(p[0]),21,n(Y(p[1])),31,n(r.h))});
 /* equipment and everything else as 3D faces, with its name */
 r.objs.forEach(o=>{const Ty=ps.TYPES[o.type]||{},ln=lay((Ty.struct?'S-':Ty.foreign?'M-':'E-')+(Ty.n||o.type).replace(/[ ,]+/g,'-'));useL(ln,Ty.struct?33:Ty.foreign?30:Ty.rack?8:1);const b=boxCorners(o,r);
  const v=[[b.x0,b.y0,b.z0],[b.x1,b.y0,b.z0],[b.x1,b.y1,b.z0],[b.x0,b.y1,b.z0],[b.x0,b.y0,b.z1],[b.x1,b.y0,b.z1],[b.x1,b.y1,b.z1],[b.x0,b.y1,b.z1]];
  [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]].forEach(f=>{const a=['0','3DFACE','8',ln];f.forEach((k,j)=>a.push(String(10+j),n(v[k][0]),String(20+j),n(v[k][1]),String(30+j),n(v[k][2])));E.push(...a)});
  if(o.name){useL('E-ANNO',2);put(0,'TEXT',8,'E-ANNO',10,n(b.x0),20,n(b.y1+1),30,n(b.z1+1),40,3,1,String(o.name).replace(/[\r\n]+/g,' '))}});
 /* conduit center lines as 3D polylines, one layer per type and size */
 r.runs.forEach((run,i)=>{const g=ps.route(run,r);if(!g)return;const t=run.t||'EMT',ln=lay('E-COND-'+t+'-'+sz(run.size||'3/4"'));useL(ln,LAYCOL[t]||7);
  const pts=[g.pl[0][0]].concat(g.pl.map(s=>s[1]));put(0,'POLYLINE',8,ln,66,1,10,0,20,0,30,0,70,8);pts.forEach(p=>put(0,'VERTEX',8,ln,10,n(p[0]),20,n(Y(p[2])),30,n(p[1]),70,32));put(0,'SEQEND',8,ln)});
 L.push('0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','9','$INSUNITS','70','1','0','ENDSEC');
 L.push('0','SECTION','2','TABLES','0','TABLE','2','LAYER','70',String(Object.keys(layers).length+1),'0','LAYER','2','0','70','0','62','7','6','CONTINUOUS');Object.keys(layers).forEach(k=>L.push('0','LAYER','2',k,'70','0','62',String(layers[k]),'6','CONTINUOUS'));L.push('0','ENDTAB','0','ENDSEC');
 L.push('0','SECTION','2','ENTITIES',...E,'0','ENDSEC','0','EOF');return L.join('\r\n')+'\r\n'}
/* ---------- IFC4 ---------- */
const B64='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$';
function guid(){const a=new Uint8Array(22);(window.crypto||{getRandomValues:x=>{for(let i=0;i<x.length;i++)x[i]=Math.random()*256|0;return x}}).getRandomValues(a);let s=B64[a[0]%4];for(let i=1;i<22;i++)s+=B64[a[i]%64];return s}
function str(s){return "'"+String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"''").replace(/[^\x20-\x7e]/g,'?')+"'"}
function f(v){const x=Math.round(v*1000)/1000;return Number.isInteger(x)?x+'.':String(x)}
const IFCT={panel:['IFCELECTRICDISTRIBUTIONBOARD','.DISTRIBUTIONBOARD.'],swbd:['IFCELECTRICDISTRIBUTIONBOARD','.SWITCHBOARD.'],mcc:['IFCELECTRICDISTRIBUTIONBOARD','.MOTORCONTROLCENTRE.'],xfmr:['IFCTRANSFORMER','.VOLTAGE.'],disc:['IFCSWITCHINGDEVICE','.SWITCHDISCONNECTOR.'],jbox:['IFCJUNCTIONBOX','.POWER.'],recep:['IFCOUTLET','.POWEROUTLET.'],sw:['IFCSWITCHINGDEVICE','.TOGGLESWITCH.'],light:['IFCLIGHTFIXTURE','.NOTDEFINED.'],beam:['IFCBEAM','.BEAM.'],col:['IFCCOLUMN','.COLUMN.']};
function ifc(r,projName){const ps=P(),MM=25.4,Y=z=>r.l-z,D=[];let id=0;const add=s=>{id++;D.push('#'+id+'='+s+';');return '#'+id};
 const org=add('IFCCARTESIANPOINT((0.,0.,0.))'),zd=add('IFCDIRECTION((0.,0.,1.))'),xd=add('IFCDIRECTION((1.,0.,0.))'),wcs=add('IFCAXIS2PLACEMENT3D('+org+','+zd+','+xd+')');
 const ctx=add("IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,"+wcs+',$)'),body=add("IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,"+ctx+',$,.MODEL_VIEW.,$)');
 const u1=add('IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)'),u2=add('IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)'),u3=add('IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)'),u4=add('IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)'),units=add('IFCUNITASSIGNMENT(('+[u1,u2,u3,u4].join(',')+'))');
 const proj=add('IFCPROJECT('+str(guid())+',$,'+str(projName||'Pullsheet project')+',$,$,$,$,('+ctx+'),'+units+')');
 const lp0=add('IFCLOCALPLACEMENT($,'+wcs+')'),site=add('IFCSITE('+str(guid())+',$,'+str('Site')+',$,$,'+lp0+',$,$,.ELEMENT.,$,$,$,$,$)');
 const lp1=add('IFCLOCALPLACEMENT('+lp0+','+wcs+')'),bld=add('IFCBUILDING('+str(guid())+',$,'+str('Building')+',$,$,'+lp1+',$,$,.ELEMENT.,$,$,$)');
 const lp2=add('IFCLOCALPLACEMENT('+lp1+','+wcs+')'),sto=add('IFCBUILDINGSTOREY('+str(guid())+',$,'+str(r.name||'Room')+',$,$,'+lp2+',$,$,.ELEMENT.,0.)');
 add('IFCRELAGGREGATES('+str(guid())+',$,$,$,'+proj+',('+site+'))');add('IFCRELAGGREGATES('+str(guid())+',$,$,$,'+site+',('+bld+'))');add('IFCRELAGGREGATES('+str(guid())+',$,$,$,'+bld+',('+sto+'))');
 const els=[],pt=(x,y,z)=>add('IFCCARTESIANPOINT(('+f(x)+','+f(y)+','+f(z)+'))');
 /* boxes: rectangle footprint pushed up by its height */
 r.objs.forEach(o=>{const Ty=ps.TYPES[o.type]||{},b=boxCorners(o,r),t=IFCT[o.type]||['IFCBUILDINGELEMENTPROXY','.ELEMENT.'],w=(b.x1-b.x0)*MM,d=(b.y1-b.y0)*MM,h=(b.z1-b.z0)*MM;if(w<=0||d<=0||h<=0)return;
  const ax=add('IFCAXIS2PLACEMENT3D('+pt((b.x0+b.x1)/2*MM,(b.y0+b.y1)/2*MM,b.z0*MM)+',$,$)'),lp=add('IFCLOCALPLACEMENT('+lp2+','+ax+')'),p2=add('IFCAXIS2PLACEMENT2D('+add('IFCCARTESIANPOINT((0.,0.))')+',$)'),pr=add('IFCRECTANGLEPROFILEDEF(.AREA.,$,'+p2+','+f(w)+','+f(d)+')');
  const so=add('IFCEXTRUDEDAREASOLID('+pr+','+add('IFCAXIS2PLACEMENT3D('+org+',$,$)')+','+zd+','+f(h)+')'),rep=add("IFCSHAPEREPRESENTATION("+body+",'Body','SweptSolid',("+so+'))'),sh=add('IFCPRODUCTDEFINITIONSHAPE($,$,('+rep+'))');
  els.push(add(t[0]+'('+str(guid())+',$,'+str(o.name||Ty.n||o.type)+','+str(Ty.n||'')+',$,'+lp+','+sh+',$,'+t[1]+')'))});
 /* conduit: a round solid swept along the center line */
 r.runs.forEach((run,i)=>{const g=ps.route(run,r);if(!g)return;const od=psCE.od(run.size||'3/4"',run.t||'EMT'),P3=[g.pl[0][0]].concat(g.pl.map(s=>s[1])).filter((p,k,a)=>!k||Math.hypot(p[0]-a[k-1][0],p[1]-a[k-1][1],p[2]-a[k-1][2])>.01);if(P3.length<2)return;
  const pl=add('IFCPOLYLINE(('+P3.map(p=>pt(p[0]*MM,Y(p[2])*MM,p[1]*MM)).join(',')+'))'),so=add('IFCSWEPTDISKSOLID('+pl+','+f(od/2*MM)+',$,$,$)'),rep=add("IFCSHAPEREPRESENTATION("+body+",'Body','AdvancedSweptSolid',("+so+'))'),sh=add('IFCPRODUCTDEFINITIONSHAPE($,$,('+rep+'))'),lp=add('IFCLOCALPLACEMENT('+lp2+','+wcs+')');
  els.push(add('IFCCABLECARRIERSEGMENT('+str(guid())+',$,'+str('Run '+(i+1)+' '+(run.size||'3/4"')+' '+(run.t||'EMT'))+','+str(Math.round(g.len)+' in developed, '+g.degs.length+' bends')+',$,'+lp+','+sh+',$,.CONDUITSEGMENT.)'))});
 if(els.length)add('IFCRELCONTAINEDINSPATIALSTRUCTURE('+str(guid())+',$,$,$,('+els.join(',')+'),'+sto+')');
 const ts=new Date().toISOString().slice(0,19);
 return 'ISO-10303-21;\nHEADER;\nFILE_DESCRIPTION((\'ViewDefinition [ReferenceView_V1.2]\'),\'2;1\');\nFILE_NAME('+str((r.name||'room')+'.ifc')+','+str(ts)+",(''),(''),'Pullsheet','Pullsheet','');\nFILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n"+D.join('\n')+'\nENDSEC;\nEND-ISO-10303-21;\n'}
function download(text,name,type){if(typeof DL!=='undefined'&&DL&&typeof dlSave==='function'){dlSave(name,text);return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
(window.psCADtools=window.psCADtools||[]).push(()=>'<div class="r3card" style="cursor:default"><b>Send to CAD or BIM</b><p class="sub">DXF: walls, equipment and conduit center lines in 3D, in inches, a layer for each conduit type and size. IFC: a BIM model (IFC4) with equipment and conduit as round solids, in millimetres. Both use X from the left wall, Y from the front wall, Z up.</p><div class="r3row"><button data-cad="xdxf">DXF file</button><button data-cad="xifc">IFC file</button></div></div>');
const prevClick=window.psCADclick;window.psCADclick=function(a,b,ev){const r=P().room(),nm=(String(r&&r.name||'Room').replace(/[^\w\- ]+/g,'').trim()||'Room');
 if(a==='xdxf'&&r){download(dxf(r),nm+'.dxf','application/dxf');return}
 if(a==='xifc'&&r){download(ifc(r,(PM.proj||{}).name),nm+'.ifc','application/x-step');return}
 if(prevClick)prevClick(a,b,ev)};
window.psExport={dxf,ifc,guid};
})();
