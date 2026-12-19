/* ===== IFC model import (test copy, beta08). Written for Pullsheet.
   Reads an IFC file (IFC2X3 / IFC4) with web-ifc 0.0.81 (MPL-2.0, That Open Company and contributors,
   https://github.com/ThatOpen/engine_web-ifc). web-ifc is NOT bundled: it is downloaded unmodified from the
   npm CDN only when someone opens an IFC file, and checked against the hashes below before it runs.
   What comes in: building levels, rooms (IfcSpace, or one room per level when the model has no spaces),
   beams/columns/ducts/pipes as obstacles, and electrical equipment as 3D room objects; plus a count list. ===== */
(function(){
const WV='0.0.81',BASES=['https://cdn.jsdelivr.net/npm/web-ifc@'+WV+'/','https://unpkg.com/web-ifc@'+WV+'/'];
const SRI='sha384-kveyHS7k1MNyqwJKViJJYMRJO5Gcv2Pj8+Ia5Yd0scqLwHGcJA7lOr2uvNovWSbQ',WSHA='401f95450d584a8ccacfa7f59572c520e92c87cac3c5842479a7af2a9ecb7569';
const e=x=>esc(x==null?'':String(x)),DD=()=>window.psDraft,IN=0.0254;
const ST={api:null,loading:null,sum:null,file:'',pick:{},err:''};
/* ---------- loading web-ifc on demand ---------- */
function addScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.integrity=SRI;s.crossOrigin='anonymous';s.onload=()=>ok();s.onerror=()=>{s.remove();no(new Error('load failed'))};document.head.appendChild(s)})}
const hex=b=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('');
async function load(){if(ST.api)return ST.api;if(ST.loading)return ST.loading;
 ST.loading=(async()=>{let base=null;for(const b of BASES){try{if(!window.WebIFC)await addScript(b+'web-ifc-api-iife.js');base=b;break}catch(x){dbg('web-ifc script failed from '+b)}}
  if(!window.WebIFC||!base)throw new Error('Could not download the IFC reader. Check the internet connection and try again.');
  let wasm=null;for(const b of [base].concat(BASES.filter(x=>x!==base))){try{const r=await fetch(b+'web-ifc.wasm');if(!r.ok)continue;const buf=await r.arrayBuffer();
    if(window.crypto&&crypto.subtle){const h=hex(await crypto.subtle.digest('SHA-256',buf));if(h!==WSHA){dbg('web-ifc.wasm hash mismatch from '+b);continue}}else dbg('web-ifc.wasm: no crypto.subtle here, hash not checked');wasm=buf;break}catch(x){dbg('web-ifc.wasm failed from '+b)}}
  if(!wasm)throw new Error('Could not download the IFC reader (or it did not match the expected file).');
  const url=URL.createObjectURL(new Blob([wasm],{type:'application/wasm'})),api=new WebIFC.IfcAPI();await api.Init(p=>/\.wasm$/.test(p)?url:p,true);ST.api=api;return api})();
 try{return await ST.loading}finally{ST.loading=null}}
/* ---------- reading the model ---------- */
const DEV={IFCELECTRICDISTRIBUTIONBOARD:'Distribution board',IFCELECTRICDISTRIBUTIONPOINT:'Distribution board',IFCTRANSFORMER:'Transformer',IFCSWITCHINGDEVICE:'Switch / disconnect',IFCPROTECTIVEDEVICE:'Protective device',IFCJUNCTIONBOX:'Junction box',IFCOUTLET:'Outlet',IFCLIGHTFIXTURE:'Light fixture',IFCELECTRICMOTOR:'Motor',IFCELECTRICGENERATOR:'Generator',IFCELECTRICAPPLIANCE:'Electric appliance',IFCALARM:'Alarm device',IFCSENSOR:'Sensor',IFCCOMMUNICATIONSAPPLIANCE:'Communications device',IFCAUDIOVISUALAPPLIANCE:'Audio-visual device',IFCUNITARYCONTROLELEMENT:'Control panel',IFCCABLECARRIERSEGMENT:'Cable tray / conduit piece',IFCCABLECARRIERFITTING:'Cable tray / conduit fitting',IFCCABLESEGMENT:'Cable piece',IFCCABLEFITTING:'Cable fitting'};
const OBS={IFCBEAM:'beam',IFCCOLUMN:'col',IFCMEMBER:'col',IFCDUCTSEGMENT:'other',IFCDUCTFITTING:'other',IFCPIPESEGMENT:'other',IFCPIPEFITTING:'other'};
const SEG=/^IFCCABLE(CARRIER)?SEGMENT$/;
function to3(cls,pt){pt=String(pt||'').replace(/\./g,'');if(cls==='IFCELECTRICDISTRIBUTIONBOARD'||cls==='IFCELECTRICDISTRIBUTIONPOINT')return pt==='SWITCHBOARD'?'swbd':pt==='MOTORCONTROLCENTRE'?'mcc':'panel';
 if(cls==='IFCTRANSFORMER')return'xfmr';if(cls==='IFCSWITCHINGDEVICE')return/TOGGLESWITCH|DIMMERSWITCH|KEYPAD|MOMENTARYSWITCH|SELECTORSWITCH/.test(pt)?'sw':'disc';if(cls==='IFCPROTECTIVEDEVICE')return'disc';
 if(cls==='IFCJUNCTIONBOX')return'jbox';if(cls==='IFCOUTLET')return'recep';if(cls==='IFCLIGHTFIXTURE')return'light';if(cls==='IFCCABLECARRIERSEGMENT'||cls==='IFCCABLECARRIERFITTING')return'other';return OBS[cls]||null}
const val=v=>v&&typeof v==='object'&&'value' in v?v.value:v;
function unitScale(api,m){/* metres per model length unit, for storey elevations */let f=1;try{const U=api.GetLineIDsWithType(m,WebIFC.IFCSIUNIT);for(let i=0;i<U.size();i++){const u=api.GetLine(m,U.get(i));if(val(u.UnitType)==='LENGTHUNIT'){const p=val(u.Prefix);f={MILLI:.001,CENTI:.01,DECI:.1,KILO:1000}[p]||1;return f}}
 const C=api.GetLineIDsWithType(m,WebIFC.IFCCONVERSIONBASEDUNIT);for(let i=0;i<C.size();i++){const u=api.GetLine(m,C.get(i));if(val(u.UnitType)==='LENGTHUNIT'){const n=String(val(u.Name)||'').toUpperCase();if(/FOOT|FEET/.test(n))return .3048;if(/INCH/.test(n))return IN}}}catch(x){}return f}
function code(n){try{const c=WebIFC[n];return typeof c==='number'&&c>0?c:0}catch(x){return 0}}
function read(api,bytes){const m=api.OpenModel(bytes,{COORDINATE_TO_ORIGIN:false});try{const schema=api.GetModelSchema?api.GetModelSchema(m):'',us=unitScale(api,m),line=id=>api.GetLine(m,id),ids=n=>{const c=code(n);if(!c)return[];const v=api.GetLineIDsWithType(m,c),o=[];for(let i=0;i<v.size();i++)o.push(v.get(i));return o};
 const storeys=ids('IFCBUILDINGSTOREY').map(id=>{const s=line(id);return{id,gid:val(s.GlobalId),name:val(s.LongName)||val(s.Name)||'Level',elevFt:+(((+val(s.Elevation)||0)*us)/.3048).toFixed(3)}}).sort((a,b)=>a.elevFt-b.elevFt);
 const parent={},sid=new Set(storeys.map(s=>s.id));ids('IFCRELAGGREGATES').forEach(id=>{const r=line(id),p=val(r.RelatingObject);(r.RelatedObjects||[]).forEach(o=>{parent[val(o)]=p})});
 ids('IFCRELCONTAINEDINSPATIALSTRUCTURE').forEach(id=>{const r=line(id),p=val(r.RelatingStructure);(r.RelatedElements||[]).forEach(o=>{parent[val(o)]=p})});
 const storeyOf=id=>{let k=id,n=0;while(k!=null&&n++<12){if(sid.has(k))return k;k=parent[k]}return null};
 const want={IFCSPACE:1};Object.keys(DEV).concat(Object.keys(OBS)).forEach(k=>want[k]=1);const codes={},types=[];Object.keys(want).forEach(k=>{const c=code(k);if(c){codes[c]=k;types.push(c)}});
 const bb={};api.StreamAllMeshesWithTypes(m,types,mesh=>{const id=mesh.expressID,G=mesh.geometries;let b=bb[id]||(bb[id]=[1e18,1e18,1e18,-1e18,-1e18,-1e18]);for(let i=0;i<G.size();i++){const g=G.get(i),geo=api.GetGeometry(m,g.geometryExpressID),v=api.GetVertexArray(geo.GetVertexData(),geo.GetVertexDataSize()),M=g.flatTransformation;
   for(let k=0;k<v.length;k+=6){const x=v[k],y=v[k+1],z=v[k+2],X=M[0]*x+M[4]*y+M[8]*z+M[12],Y=M[1]*x+M[5]*y+M[9]*z+M[13],Z=M[2]*x+M[6]*y+M[10]*z+M[14];if(X<b[0])b[0]=X;if(Y<b[1])b[1]=Y;if(Z<b[2])b[2]=Z;if(X>b[3])b[3]=X;if(Y>b[4])b[4]=Y;if(Z>b[5])b[5]=Z}if(geo.delete)try{geo.delete()}catch(x){}}},true);
 const spaces=[],elems=[];Object.keys(bb).forEach(k=>{const id=+k,L=line(id),cls=codes[L.type]||String(api.GetNameFromTypeCode?api.GetNameFromTypeCode(L.type):'').toUpperCase(),b=bb[k].map(v=>v/IN);if(!(b[3]>b[0]))return;
  const o={id,gid:val(L.GlobalId),cls,name:val(L.LongName)||val(L.Name)||val(L.ObjectType)||'',tag:val(L.Name)||'',pt:val(L.PredefinedType)||'',st:storeyOf(id),bb:b};if(cls==='IFCSPACE')spaces.push(o);else elems.push(o)});
 /* storey of a space or element with no relation: the highest level at or below its bottom */
 const byElev=y=>{let best=null;storeys.forEach(s=>{if(s.elevFt*12<=y+1)best=s.id});return best||(storeys[0]&&storeys[0].id)||null};[...spaces,...elems].forEach(o=>{if(o.st==null)o.st=byElev(o.bb[1])});
 return{schema,storeys,spaces,elems}}finally{try{api.CloseModel(m)}catch(x){}}}
/* ---------- count list ---------- */
function takeoff(sum){const acc={},stN=id=>(sum.storeys.find(s=>s.id===id)||{}).name||'No level';sum.elems.filter(o=>DEV[o.cls]).forEach(o=>{const seg=SEG.test(o.cls),b=o.bb,len=seg?Math.max(b[3]-b[0],b[5]-b[2],b[4]-b[1])/12:0,item=DEV[o.cls]+(o.name?': '+o.name:''),k=stN(o.st)+'\u0001'+item;
  if(!acc[k])acc[k]={g:stN(o.st),item,q:0,u:'EA',ft:0,seg};acc[k].q++;acc[k].ft+=len});
 return Object.values(acc).sort((a,b)=>a.g.localeCompare(b.g)||a.item.localeCompare(b.item)).map(r=>Object.assign(r,{ft:Math.round(r.ft*10)/10}))}
/* ---------- into Pullsheet: levels and 3D rooms ---------- */
const clip=(b,R)=>[Math.max(b[0],R[0]),Math.max(b[1],R[1]),Math.max(b[2],R[2]),Math.min(b[3],R[3]),Math.min(b[4],R[4]),Math.min(b[5],R[5])];
const r2=v=>Math.round(v*100)/100;
function roomsPlan(sum){/* one room per IfcSpace; with no spaces, one room per level around its elements */if(sum.spaces.length)return sum.spaces.map(s=>({key:s.gid||('s'+s.id),name:s.name||'Room',st:s.st,bb:s.bb}));
 const by={};sum.elems.forEach(o=>{const k=o.st==null?'x':o.st;const b=by[k]||(by[k]=[1e18,1e18,1e18,-1e18,-1e18,-1e18]);for(let i=0;i<3;i++){b[i]=Math.min(b[i],o.bb[i]);b[i+3]=Math.max(b[i+3],o.bb[i+3])}});
 return Object.entries(by).map(([k,b])=>{const s=sum.storeys.find(x=>String(x.id)===k);const lvY=s?s.elevFt*12:b[1];b=[b[0]-12,Math.min(b[1],lvY),b[2]-12,b[3]+12,b[4]+12,b[5]+12];return{key:'lv:'+(s?s.gid||s.id:k),name:(s?s.name:'Model')+' (model extents)',st:s?s.id:null,bb:b}})}
function objsFor(sum,R){const out=[],TY=(window.ps3D&&ps3D.TYPES)||{};sum.elems.forEach(o=>{const t=to3(o.cls,o.pt);if(!t)return;const b=o.bb,c=[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2],obst=OBS[o.cls]||/CABLECARRIER/.test(o.cls);let q;
  if(obst){q=clip(b,R);if(!(q[3]-q[0]>.01&&q[4]-q[1]>.01&&q[5]-q[2]>.01))return}else{if(!(c[0]>=R[0]&&c[0]<=R[3]&&c[2]>=R[2]&&c[2]<=R[5]&&c[1]>=R[1]-1&&c[1]<=R[4]+1))return;q=b}
  const d=TY[t]||{};out.push({id:'ifc'+uid(),type:t,name:(o.tag&&o.name&&o.tag!==o.name?o.tag+' '+o.name:o.name||o.tag||d.n||t).slice(0,60),x:r2((q[0]+q[3])/2-R[0]),z:r2((q[2]+q[5])/2-R[2]),y:r2(Math.max(0,q[1]-R[1])),w:r2(q[3]-q[0]),d:r2(q[5]-q[2]),h:r2(q[4]-q[1]),rot:0,v:d.v||0,a:d.a||0,cond:'auto',ifc:o.gid||String(o.id),note:o.cls==='IFCCABLECARRIERSEGMENT'||o.cls==='IFCCABLECARRIERFITTING'?'Cable tray or conduit from the IFC model (box shape)':''})});return out}
function apply(sum,keys,file){const D=DD().DR(),made={lv:0,rooms:0,upd:0,objs:0},lvOf={};if(!D.bld.length)D.bld.push({id:'b1',name:'Building 1'});
 sum.storeys.forEach(s=>{let l=D.lv.find(x=>(x.ifc&&x.ifc===s.gid)||String(x.name).toLowerCase()===String(s.name).toLowerCase());if(!l){l={id:'L'+uid(),name:s.name,elev:s.elevFt,bld:D.bld[0].id,ifc:s.gid};D.lv.push(l);made.lv++}else if(!l.ifc)l.ifc=s.gid;lvOf[s.id]=l.id});
 const RS=ps3D.rooms();roomsPlan(sum).filter(p=>!keys||keys.includes(p.key)).forEach(p=>{const b=p.bb,O=objsFor(sum,b);let r=RS.find(x=>x.ifc&&x.ifc.key===p.key);
  if(r){r.objs=(r.objs||[]).filter(o=>!o.ifc).concat(O);r.w=r2(b[3]-b[0]);r.l=r2(b[5]-b[2]);r.h=r2(b[4]-b[1]);made.upd++}else{r=ps3D.newRoom(p.name,r2(b[3]-b[0]),r2(b[5]-b[2]),r2(b[4]-b[1]));r.doors=[];r.objs=O;made.rooms++}
  r.ifc={key:p.key,file:String(file||'').slice(0,120),at:[r2(b[0]),r2(b[1]),r2(b[2])],t:Date.now()};if(p.st!=null&&lvOf[p.st])r.lv=lvOf[p.st];made.objs+=O.length});
 PM.r3=ps3D.rooms();DD().pm();if(typeof pmSave==='function')pmSave();if(window.psDraftX)psDraftX.log('IFC import',file||'',null,made.rooms+' new rooms, '+made.upd+' updated, '+made.objs+' objects');return made}
/* ---------- Drafting tab ---------- */
function pIfc(){const S0=ST.sum,b=DD().btn,tbl=DD().tbl;let h='<h3>Bring in an IFC model (BIM)</h3><p class="sub">Opens an IFC file from the architect or engineer (IFC2X3 or IFC4). Levels become Pullsheet levels; rooms become 3D rooms with beams, columns, ducts and pipes as obstacles and electrical equipment placed where the model has it. Nothing is changed until you tap Add. The IFC reader (web-ifc, free, MPL-2.0, about 8 MB) downloads the first time you use it, so this needs internet.</p>'+
 '<label class="btnlike" style="min-height:44px;display:inline-flex;align-items:center;padding:0 14px">Open IFC file<input id="ifcIn" type="file" accept=".ifc,application/x-step" style="position:fixed;left:-9999px"></label>';
 if(ST.err)h+='<p class="w">'+e(ST.err)+'</p>';if(ST.busy)h+='<p><b>'+e(ST.busy)+'</b></p>';if(!S0)return h;
 const P=roomsPlan(S0),stN=id=>(S0.storeys.find(s=>s.id===id)||{}).name||'—',T=takeoff(S0);
 h+='<h3>'+e(ST.file)+' <small class="sub">'+e(S0.schema)+'</small></h3><p>'+S0.storeys.length+' level(s), '+S0.spaces.length+' room(s), '+S0.elems.filter(o=>DEV[o.cls]).length+' electrical item(s), '+S0.elems.filter(o=>OBS[o.cls]).length+' beam/column/duct/pipe item(s).</p>';
 h+=tbl(['Add','Room','Level','Size (W × L × H)','Objects'],P.map(p=>{const bb=p.bb,n=objsFor(S0,bb).length;return['<input type="checkbox" data-drf="ifc.pick.'+e(p.key)+'"'+(ST.pick[p.key]!==false?' checked':'')+'>',e(p.name),e(stN(p.st)),e(CDi(bb[3]-bb[0])+' × '+CDi(bb[5]-bb[2])+' × '+CDi(bb[4]-bb[1])),n]}));
 h+='<div style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0">'+b('dx:ifc:add','Add levels and 3D rooms',1)+b('dx:ifc:xl','Download IFC count list (Excel)')+b('dx:ifc:clear','Close this model')+'</div><p class="sub">Shapes come in as boxes that fit each item. Running the import again on the same file updates those rooms: items from the model are replaced, things you added are kept.</p>';
 h+='<h3>Electrical items in the model</h3>'+(T.length?tbl(['Level','Item','Count','Approx. length'],T.map(r=>[e(r.g),e(r.item),r.q,r.seg?r.ft+' ft':''])):'<p class="sub">None found.</p>')+'<p class="sub">Lengths of tray or conduit pieces are the longest side of each piece, so bends are not counted. Check against the drawings.</p>';return h}
const CDi=v=>{try{return psCad.cfi(v/12)}catch(x){return Math.round(v)+'"'}};
async function openFile(f){ST.err='';ST.busy='Loading the IFC reader…';ST.sum=null;ST.file=f.name;DD().render();try{const api=await load();ST.busy='Reading '+f.name+'…';DD().render();await new Promise(r=>setTimeout(r,30));
  ST.sum=read(api,new Uint8Array(await f.arrayBuffer()));ST.pick={};if(!ST.sum.elems.length&&!ST.sum.spaces.length)ST.err='No rooms or equipment with shapes were found in that file.'}catch(x){ST.err='Could not read that IFC file: '+(x&&x.message||x);dbg('ifc import',String(x&&x.stack||x))}ST.busy='';DD().render();return ST.sum}
document.addEventListener('change',ev=>{const t=ev.target;if(t&&t.id==='ifcIn'&&t.files&&t.files[0]){openFile(t.files[0]);t.value=''}});
function picked(){const P=roomsPlan(ST.sum);return P.filter(p=>ST.pick[p.key]!==false).map(p=>p.key)}
const X=window.psDraftX;if(X){X.tabs.ifc=pIfc;const f0=X.fld,a0=X.act;
 X.fld=function(f,t){if(String(f).startsWith('ifc.pick.')){ST.pick[f.slice(9)]=!!t.checked;return true}return f0(f,t)};
 X.act=async function(a,b){if(a==='dx:ifc:add'){if(!ST.sum)return true;const k=picked();if(!k.length){msg('Tick at least one room.',true);return true}const m=apply(ST.sum,k,ST.file);DD().render();msg('Added '+m.lv+' level(s) and '+m.rooms+' 3D room(s)'+(m.upd?', updated '+m.upd:'')+' with '+m.objs+' object(s).');return true}
  if(a==='dx:ifc:xl'){if(!ST.sum)return true;const T=takeoff(ST.sum);DD().xlsxOut([{name:'IFC count list',rows:[['Level','Item','Count','Approx. length (ft)']].concat(T.map(r=>[r.g,r.item,r.q,r.seg?r.ft:''])),widths:[22,50,10,18]}],(ST.file||'IFC model').replace(/\.ifc$/i,'')+' count list.xlsx');return true}
  if(a==='dx:ifc:clear'){ST.sum=null;ST.file='';ST.err='';DD().render();return true}return a0(a,b)}}
window.psIFC={load,read,takeoff,roomsPlan,objsFor,apply,openFile,ST,WV,SRI,WSHA,to3};
})();
