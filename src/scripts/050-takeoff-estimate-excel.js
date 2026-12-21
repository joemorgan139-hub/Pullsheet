/* ===== 3D takeoff linked to the catalog, prices and the Estimate; frozen takeoff snapshots; Excel export
   (conduit engine beta, test copy). Exact quantities, no waste. Labor uses each part's own labor in Prices.
   Written for Pullsheet; the .xlsx writer is a plain stored zip of SpreadsheetML. ===== */
(function(){
const P=()=>window.ps3D;
const CONDUIT={EMT:'EMT conduit',RMC:'Rigid conduit (RMC)',IMC:'IMC conduit',PVC:'PVC conduit (Sch 40)',FMC:'Flex conduit (FMC)',LFMC:'Liquid-tight flex (LFMC)'};
const CONN={EMT:[['EMT connector (set screw)',1]],RMC:[['Locknut',2],['Insulated bushing',1]],IMC:[['Locknut',2],['Insulated bushing',1]],PVC:[['PVC terminal adapter (male)',1],['Locknut',1]],FMC:[['Flex connector (straight)',1]],LFMC:[['Liquid-tight connector (straight)',1]]};
const COUP={EMT:'EMT coupling (set screw)',RMC:'Rigid coupling',IMC:'Rigid coupling',PVC:'PVC coupling'};
const ELB={EMT:{90:'EMT 90 elbow'},RMC:{90:'Rigid 90 elbow'},IMC:{90:'Rigid 90 elbow'},PVC:{90:'PVC 90 elbow',45:'PVC 45 elbow'}};
const DEV={recep:'Duplex receptacle (20A)',sw:'Single-pole switch',light:'LED troffer (2x4)',jbox:'Junction box (NEMA 1)'};
function wsz(s){s=String(s);return /^\d+$/.test(s)&&+s<=14&&s.length<=2?'#'+s:/^\d{3}$/.test(s)?s+' kcmil':s}
function cat(d){return(typeof CAT!=='undefined'?CAT:[]).find(x=>x.d===d)}
function C(d,s,u){const x=cat(d);const c={d,s:s||'',u:(u||(x&&x.u)||'EA').toUpperCase()};if(x&&+x.p>0){c.p=x.p;c.pu=x.pu}if(x)c.ic=x.ic;else c.cat='3D model';return c}
/* exact takeoff for one room: list of {grp, c, q, from} */
function take(r){const ps=P(),out={},add=(grp,c,q,from)=>{if(!(q>0))return;const k=grp+'|'+c.d+'|'+c.s+'|'+c.u;const e=out[k]||(out[k]={grp,c,q:0,from:new Set()});e.q+=q;if(from)e.from.add(from)};
 const G={sft:0,rod:0,an:0,bc:0,nut:0,wa:0};let bends=0;
 r.runs.forEach((run,i)=>{const g=ps.route(run,r);if(!g)return;const t=run.t||'EMT',sz=run.size||'3/4"',ft=g.len/12,nm='Run '+(i+1),flex=(ps.CT[t]||{}).flex;
  add('Conduit',C(CONDUIT[t]||t+' conduit',sz,'FT'),ft,nm);if(flex){const b=t==='LFMC'?'Liquid-tight connector':'Flex connector',nE=2,n9=(run.ca==='90'?1:0)+(run.cb==='90'?1:0),n4=(run.ca==='45'?1:0)+(run.cb==='45'?1:0);add('Fittings',C(b+' (straight)',sz),nE-n9-n4,nm);if(n4)add('Fittings',C(b+' (45°)',sz),n4,nm);add('Fittings',C(b+' (90°)',sz),n9,nm)}else(CONN[t]||CONN.EMT).forEach(([d,n])=>add('Fittings',C(d,sz),2*n,nm));
  const sticks=Math.ceil(ft/10-1e-9);if(!flex&&sticks>1&&COUP[t])add('Fittings',C(COUP[t],sz),sticks-1,nm);
  const fx=i2=>window.psFitAt&&psFitAt(run,i2);if(ps.bendMode(run)==='elbow')g.degs.forEach((d,i2)=>{if(fx(i2))return;const a=[90,45,30,22.5,15].find(x=>Math.abs(d-x)<=2);if(!a)return;const n=(ELB[t]||{})[a]||(t==='EMT'?'EMT':t==='PVC'?'PVC':'Rigid')+' '+a+' elbow';add('Fittings',C(n,sz),1,nm);if(COUP[t])add('Fittings',C(COUP[t],sz),1,nm)});
  else if(!flex)bends+=g.degs.filter((d,i2)=>d>=2&&!fx(i2)).length;
  const R=(ps.OD[sz]||1)/2;(run.sup||[]).forEach(s=>{const q=ps.pathAt(g,+s.s||0);if(!q)return;const ty=s.t||'strap',fl=Math.abs(q.d[1])<.7;if(window.psSupT&&psSupT(ty,q,run,r,G,add,C,sz,nm,R))return;
   if(ty==='rack'){add('Supports',C('Strut conduit clamp',sz),1,nm);return}if(ty==='strap'||!fl){add('Supports',C(t==='PVC'?'Two-hole strap':'One-hole strap',sz),1,nm);return}
   const y0=ty==='hang'?q.p[1]+R+1:q.p[1]-R-.82,n=ty==='hang'?1:2;let top=r.h;if(ty==='hang')top=ps.ceilAt(q.p[0],q.p[2],y0,r);else{const px=-q.d[2],pz=q.d[0],pn=Math.hypot(px,pz)||1;top=Math.min(ps.ceilAt(q.p[0]+px/pn*5,q.p[2]+pz/pn*5,y0,r),ps.ceilAt(q.p[0]-px/pn*5,q.p[2]-pz/pn*5,y0,r))}
   G.rod+=n*Math.max(0,top-y0);if(top<r.h-.1)G.bc+=n;else G.an+=n;if(ty==='hang'){add('Supports',C('Clevis hanger',sz),1,nm);G.nut+=2}else{add('Supports',C('Strut conduit clamp',sz),1,nm);G.sft+=1;G.nut+=4;G.wa+=4}});
  (run.wires||[]).forEach(w=>{if(+w.n>0)add('Wire',C('THHN/THWN-2 wire',wsz(w.s),'FT'),(+w.n)*ft,nm)})});
 r.objs.forEach(o=>{const Ty=ps.TYPES[o.type]||{};if(Ty.rack&&window.psRackX&&psRackX(o,r,G))return;if(Ty.rack){const n=Math.max(1,+o.tiers||1),y0=o.y-(n-1)*(+o.tsp||12),top=ps.ceilAt(o.x,o.z,y0,r);G.sft+=o.w*n/12;G.rod+=2*Math.max(0,top-y0);if(top<r.h-.1)G.bc+=2;else G.an+=2;G.nut+=4*n;G.wa+=4*n;return}
  if(Ty.foreign||Ty.struct||Ty.pad||Ty.pen)return;if(DEV[o.type])add(Ty.dev?'Devices':'Boxes',C(DEV[o.type]),1,o.name);else add('Gear',Object.assign(C(Ty.n),{cat:'Panels and gear'}),1,o.name)});
 if(G.sft)add('Supports',C('Strut channel','1-5/8"','FT'),G.sft);if(G.rod)add('Supports',C('Threaded rod','3/8"','FT'),G.rod/12);if(G.an)add('Supports',C('Drop-in anchor','3/8"'),G.an);if(G.bc)add('Supports',C('Beam clamp','3/8"'),G.bc);if(Math.max(G.nut,G.wa))add('Supports',C('Nut and washer','3/8"'),Math.max(G.nut,G.wa));
 if(window.psTakeX)psTakeX(r,add,C,G);if(bends)add('Labor',Object.assign(C('Field bend (labor only)'),{cat:'Labor'}),bends,'bent in the field');
 return Object.values(out).map(e=>({grp:e.grp,c:e.c,q:Math.round(e.q*1000)/1000,from:[...e.from]}))}
function rooms3(){return(PM.r3||[]).filter(r=>(PM.r3est||{})[r.id])}
function on(){return rooms3().length>0}
/* the rows the Estimate, Material list and Order list see: live model, or a frozen snapshot */
function rowsFor(r){const snap=((PM.r3snap||[]).find(s=>s.id===((PM.r3use||{})[r.id])));if(snap)return snap.rows.map(x=>({grp:x.grp,c:x.c,q:x.q,from:x.from||[]}));return take(r)}
function estAdds(){const all=[];rooms3().forEach(r=>rowsFor(r).forEach(x=>all.push({c:x.c,q:x.q,from:['3D: '+(r.name||'Room')]})));return all}
if(typeof window.mats==='function'){const prev=window.mats;window.mats=function(z){const res=prev.apply(this,arguments);try{if((z===undefined||z==='all')&&on()){const acc={};res.rows.forEach(r=>{acc[r.c.d+'|'+(r.c.s||'')+'|'+(r.c.dp||'')+'|'+(r.c.cl||'')+'|'+r.c.u]=r});
  estAdds().forEach(a=>{const k=a.c.d+'|'+(a.c.s||'')+'|'+(a.c.dp||'')+'|'+(a.c.cl||'')+'|'+a.c.u;const e=acc[k];if(e){e.q+=a.q;e.from=(e.from||[]).concat(a.from);Object.assign(e,orderQty(e.c,e.q))}else{const n=Object.assign({c:a.c,q:a.q,from:a.from},orderQty(a.c,a.q));acc[k]=n;res.rows.push(n)}})}}catch(x){console.warn('3D takeoff',x)}return res}}
/* ---------- snapshots (frozen takeoffs) ---------- */
function freeze(r,name){const s={id:P().uid(),room:r.id,at:Date.now(),name:name||('Takeoff '+new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'})),rows:take(r).map(x=>({grp:x.grp,c:x.c,q:x.q,from:x.from}))};(PM.r3snap=PM.r3snap||[]).push(s);return s}
function diff(a,b){const key=x=>x.c.d+'|'+x.c.s+'|'+x.c.u,m={};a.forEach(x=>{m[key(x)]={c:x.c,a:x.q,b:0}});b.forEach(x=>{const k=key(x);(m[k]=m[k]||{c:x.c,a:0,b:0}).b=x.q});return Object.values(m).filter(x=>Math.abs(x.b-x.a)>1e-6).map(x=>Object.assign(x,{d:x.b-x.a}))}
/* ---------- prices for the 3D rows (same price book as the Estimate) ---------- */
function priced(rows){return rows.map(x=>{let m=0,l=0,per=1,pk='';try{pk=pbMatch(pkey(x.c),x.c);const p=PB[pk]||{};per=+p.per||(x.c.u==='FT'?100:1);m=+p.m||0;l=+p.l||0}catch(e){}const buy=orderQty(x.c,x.q,0).o*(+x.c.p>0?+x.c.p:1);return Object.assign({},x,{buy,m,l,per,mx:buy*m/per,lx:x.q*l/per})})}
function qtxt(x){return x.c.u==='FT'?(Math.round(x.q*10)/10).toLocaleString('en-US'):String(Math.round(x.q*1000)/1000)}
function matCard(r){const ps=P(),e=ps.esc,inEst=!!(PM.r3est||{})[r.id],rows=priced(rowsFor(r)),snaps=(PM.r3snap||[]).filter(s=>s.room===r.id),use=(PM.r3use||{})[r.id]||'';
 let h='<div class="r3card" style="cursor:default"><b>Takeoff for the estimate</b><p class="sub">Every part from this room, matched to the catalog and your prices. Exact, no waste. Labor comes from each part\'s labor in Prices (field bends are a labor-only line).</p>'+
  '<label class="r3chk"><input type="checkbox" data-tk="est"'+(inEst?' checked':'')+'> Add this room to the Estimate, Material list and Order list</label>'+
  '<div class="r3row">'+ps.fld('Use',ps.sel('tk.use',use,[['','The model as it is now']].concat(snaps.map(s=>[s.id,'Frozen: '+s.name]))))+'</div>'+
  '<div class="r3row"><button data-cad="tkfreeze">Freeze this takeoff</button><button data-cad="tkxlsx">Excel file</button></div>';
 if(use){const s=snaps.find(x=>x.id===use),d=s?diff(s.rows,take(r)):[];h+='<p class="sub">'+(d.length?'The model changed since it was frozen:':'No changes since it was frozen.')+'</p>'+(d.length?'<table class="r3t"><tr><th>Change</th><th>Item</th></tr>'+d.map(x=>'<tr><td style="color:'+(x.d>0?'#2b8a3e':'#c1121f')+';font-weight:700">'+(x.d>0?'+':'')+(Math.round(x.d*10)/10)+' '+x.c.u+'</td><td>'+e(x.c.s+' '+x.c.d)+'</td></tr>').join('')+'</table>':'')}
 const tot=rows.reduce((t,x)=>t+x.mx,0),hrs=rows.reduce((t,x)=>t+x.lx,0),miss=rows.filter(x=>!x.m&&x.grp!=='Labor').length;
 h+='<table class="r3t"><tr><th>Qty</th><th>Item</th><th style="text-align:right">Material</th></tr>'+rows.map(x=>'<tr><td><b>'+qtxt(x)+'</b> '+x.c.u+'</td><td>'+e((x.c.s?x.c.s+' ':'')+x.c.d)+(cat(x.c.d)?'':' <small class="sub">(not in catalog)</small>')+'</td><td style="text-align:right">'+(x.m?money(x.mx):'—')+'</td></tr>').join('')+'</table>'+
  '<p class="sub"><b>Material '+money(tot)+'</b>, labor '+(Math.round(hrs*100)/100)+' hrs'+(miss?'. '+miss+' part'+(miss===1?' has':'s have')+' no price yet (Prices tab).':'.')+'</p>';
 if(snaps.length)h+='<p class="sub">Frozen: '+snaps.map(s=>e(s.name)+' ('+new Date(s.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+')').join(', ')+'</p>';
 return h+'</div>'}
/* ---------- .xlsx writer: stored zip (no compression), inline strings ---------- */
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zip(files){const enc=new TextEncoder(),parts=[],cd=[];let off=0;const u16=v=>[v&255,(v>>8)&255],u32=v=>[v&255,(v>>8)&255,(v>>16)&255,(v>>>24)&255];
 files.forEach(f=>{const nm=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,cr=crc32(data);
  const lh=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(cr),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0)]);
  parts.push(lh,nm,data);cd.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(cr),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);off+=lh.length+nm.length+data.length});
 const cdl=cd.reduce((t,x)=>t+x.length,0),end=new Uint8Array([0x50,0x4b,5,6,...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cdl),...u32(off),...u16(0)]);return new Blob(parts.concat(cd,[end]),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const xe=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
function col(i){let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s}
function sheetXml(rows,widths){return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+(widths?'<cols>'+widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols>':'')+'<sheetData>'+
 rows.map((r,ri)=>'<row r="'+(ri+1)+'">'+r.map((v,ci)=>{const ref=col(ci)+(ri+1),st=ri===0?' s="1"':'';return typeof v==='number'&&isFinite(v)?'<c r="'+ref+'"'+st+'><v>'+v+'</v></c>':'<c r="'+ref+'" t="inlineStr"'+st+'><is><t xml:space="preserve">'+xe(v)+'</t></is></c>'}).join('')+'</row>').join('')+'</sheetData></worksheet>'}
function xlsx(sheets){const n=sheets.length,files=[
 {name:'[Content_Types].xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'},
 {name:'_rels/.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
 {name:'xl/workbook.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xe(s.name.slice(0,31))+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'},
 {name:'xl/_rels/workbook.xml.rels',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(n+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
 {name:'xl/styles.xml',data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'}];
 sheets.forEach((s,i)=>files.push({name:'xl/worksheets/sheet'+(i+1)+'.xml',data:sheetXml(s.rows,s.widths)}));return zip(files)}
function workbook(r){const ps=P(),rows=priced(rowsFor(r)),R2=x=>Math.round(x*100)/100;
 const t=[['Group','Item','Size','Qty','Unit','Price','Per','Material $','Labor hrs','From']].concat(rows.map(x=>[x.grp,x.c.d,x.c.s,R2(x.q),x.c.u,x.m||'',x.per,R2(x.mx),R2(x.lx),x.from.join(', ')]));
 t.push(['','Total','','','','','',R2(rows.reduce((a,x)=>a+x.mx,0)),R2(rows.reduce((a,x)=>a+x.lx,0)),'']);
 const runs=[['Run','From','To','Size','Type','Length (ft)','Bends','Degrees','Supports','Circuits']].concat(r.runs.map((run,i)=>{const g=ps.route(run,r),o=id=>{const x=ps.obj(id)||r.objs.find(y=>y.id===id);return x?x.name||'':''};return['Run '+(i+1),o(run.a),o(run.b),run.size||'3/4"',run.t||'EMT',g?R2(g.len/12):'',g?g.degs.length:'',g?Math.round(g.degs.reduce((a,b)=>a+b,0)):'',(run.sup||[]).length,(run.ckts||[]).map(id=>((PM.circuits||[]).find(c=>c.id===id)||{}).name||'').join(', ')]}));
 const nec=[['Status','Item','Article','Edition','Finding','Measured','Required','Where (in)','Fix']].concat(ps.check(r).map(f=>[f.st==='bad'?'Fix':f.st==='chk'?'Check':f.st==='ok'?'OK':'Note',f.name,f.art,f.ed||'',f.t,f.meas==null?'':f.meas,f.req==null?'':f.req,f.loc?f.loc.map(v=>Math.round(v)).join(', '):'',f.fix||'']));
 return xlsx([{name:'Takeoff',rows:t,widths:[12,34,10,10,7,9,7,12,10,30]},{name:'Runs',rows:runs,widths:[8,16,16,8,8,12,8,9,9,24]},{name:'Code check',rows:nec,widths:[8,22,16,10,60,10,12,16,40]}])}
function download(blob,name){if(typeof DL!=='undefined'&&DL&&typeof dlSave==='function'){dlSave(name,blob);return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
/* ---------- wiring: Material tab card ---------- */
const prevSide=window.psCAD&&psCAD.side;if(prevSide)psCAD.side=function(sd,r,h){h=prevSide(sd,r,h);if(sd==='mat')h=matCard(r)+h;return h};
const prevClick=window.psCADclick;window.psCADclick=function(a,b,ev){const ps=P(),r=ps.room();
 if(a==='tkfreeze'&&r){const s=freeze(r);(PM.r3use=PM.r3use||{})[r.id]=s.id;ps.save();ps.side();ps.tip('Frozen: '+s.name+'. The estimate now uses it.');setTimeout(()=>ps.tip(''),3000);return}
 if(a==='tkxlsx'&&r){download(workbook(r),(String(r.name||'Room').replace(/[^\w\- ]+/g,'').trim()||'Room')+' takeoff.xlsx');return}
 if(prevClick)prevClick(a,b,ev)};
document.addEventListener('change',ev=>{if(!document.getElementById('r3v'))return;const t=ev.target,ps=P(),r=ps.room();if(!r)return;
 if(t.dataset&&t.dataset.tk==='est'){(PM.r3est=PM.r3est||{})[r.id]=t.checked?1:0;if(!t.checked)delete PM.r3est[r.id];ps.save();ps.side();return}
 if(t.dataset&&t.dataset.r3f==='tk.use'){ev.stopImmediatePropagation();(PM.r3use=PM.r3use||{})[r.id]=t.value;if(!t.value)delete PM.r3use[r.id];ps.save();ps.side()}},true);
window.psTake={take,rowsFor,priced,freeze,diff,workbook,xlsx,crc32,estAdds,on};
})();
