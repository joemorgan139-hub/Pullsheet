/* ===== CAD: draw to scale on its own layer over the PDF ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x)),T2=Math.PI*2;
const LY0=[['power','Power','#d62828'],['light','Lighting','#1d6fe0'],['lv','Low voltage','#7c3aed'],['fa','Fire alarm','#ea7a00'],['notes','Notes and dimensions','#222222'],['other','Other','#5b6570']];
const GRIDS=[['0.0416667','1/2"'],['0.0833333','1"'],['0.5','6"'],['1',"1'"],['2',"2'"],['5',"5'"],['10',"10'"]];
const TOOLS=[['select','Select'],['line','Line'],['rect','Box'],['circ','Circle'],['arc','Arc'],['sym','Symbol'],['hr','Homerun'],['dim','Dimension'],['text','Text']];
const C={on:false,t:'line',p:[],hov:null,sel:new Set(),undo:[],redo:[],ver:0,shift:false,sym:'duplex',symItem:'',rot:0,hr:{pn:'',ck:'',h:1,n:1,g:1,ws:'12',item:''},tx:'',tsz:16,op:null};
const MC=document.createElement('canvas').getContext('2d');
function txW(x){MC.font='600 '+(x.sz||16)+'px system-ui';return Math.max(...String(x.s||'').split('\n').map(l=>MC.measureText(l).width),8)/S.zoom}
function dimG(x){if(x.ax==='h'||x.ax==='v'){const h=x.ax==='h',L=(h?Math.abs(x.b.x-x.a.x):Math.abs(x.b.y-x.a.y))||1,ux=h?(Math.sign(x.b.x-x.a.x)||1):0,uy=h?0:(Math.sign(x.b.y-x.a.y)||1),nx=-uy,ny=ux,o=x.o||0,a2={x:x.a.x+nx*o,y:x.a.y+ny*o};return{L,ux,uy,nx,ny,a2,b2:{x:a2.x+ux*L,y:a2.y+uy*L}}}const L=dst(x.a,x.b)||1,ux=(x.b.x-x.a.x)/L,uy=(x.b.y-x.a.y)/L,nx=-uy,ny=ux,o=x.o||0;return{L,ux,uy,nx,ny,a2:{x:x.a.x+nx*o,y:x.a.y+ny*o},b2:{x:x.b.x+nx*o,y:x.b.y+ny*o}}}
const SYS={power:'Power',light:'Lighting',lv:'Low voltage',fa:'Fire alarm'};
const symName=k=>{if(window.psDraft&&String(k).startsWith('u:'))return psDraft.symName(k);const f=(typeof MU_SYMS!=='undefined'?MU_SYMS:[]).find(x=>x[0]===k);return f?f[1]:k};
const symR=x=>((x&&x.sz)||(!x&&C.ssz)||14)*.7;/* size on the drawing, sheet units */
function D(){if(!S.cad||typeof S.cad!=='object')S.cad={};const d=S.cad;if(!Array.isArray(d.ents))d.ents=[];if(!Array.isArray(d.ly)||!d.ly.length)d.ly=LY0.map(([id,n,c])=>({id,n,c,on:true}));if(!d.cur||!d.ly.some(l=>l.id===d.cur))d.cur=d.ly[0].id;if(!(+d.grid>0))d.grid=1;if(!d.sn)d.sn={end:1,mid:1,int:1,grid:0,ortho:1};return d}
const lyr=id=>D().ly.find(l=>l.id===id)||D().ly[0];
const vis=x=>{const l=lyr(x.ly);return !l||l.on!==false};
const ents=()=>D().ents.filter(x=>x.pg===S.page);
const lk=x=>{const l=lyr(x.ly);return !!(l&&l.lock)};
const near=(q,r)=>window.psDraft&&psDraft.near?psDraft.near(q,r):ents();
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),dst=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y),P=p=>({x:p.x,y:p.y});
const nA=v=>((v%T2)+T2)%T2;
/* feet -> 10' 6-1/4" */
function cfi(v){v=Math.max(0,+v||0);let f=Math.floor(v),q=Math.round((v-f)*48);if(q>=48){f++;q=0}const i=Math.floor(q/4),r=q%4,fr=r===0?'':r===2?'-1/2':'-'+r+'/4';return f+"' "+i+fr+'"'}
function rc(x){return[{x:x.a.x,y:x.a.y},{x:x.b.x,y:x.a.y},{x:x.b.x,y:x.b.y},{x:x.a.x,y:x.b.y}]}
function arcG(a,b,m){const d=2*(a.x*(b.y-m.y)+b.x*(m.y-a.y)+m.x*(a.y-b.y));if(Math.abs(d)<1e-9)return null;const A=a.x*a.x+a.y*a.y,B=b.x*b.x+b.y*b.y,M=m.x*m.x+m.y*m.y;
 const cx=(A*(b.y-m.y)+B*(m.y-a.y)+M*(a.y-b.y))/d,cy=(A*(m.x-b.x)+B*(a.x-m.x)+M*(b.x-a.x))/d,r=Math.hypot(a.x-cx,a.y-cy),a0=Math.atan2(a.y-cy,a.x-cx),a1=Math.atan2(b.y-cy,b.x-cx),am=Math.atan2(m.y-cy,m.x-cx);
 const ccw=!(nA(am-a0)<nA(a1-a0));return{cx,cy,r,a0,a1,ccw,sw:ccw?nA(a0-a1):nA(a1-a0)}}
const onArc=(g,an)=>g.ccw?nA(g.a0-an)<=g.sw:nA(an-g.a0)<=g.sw;
function segsOf(x){if(x.k==='line')return[[x.a,x.b]];if(x.k==='pl'){const o=[];for(let i=1;i<x.pts.length;i++)o.push([x.pts[i-1],x.pts[i]]);if(x.closed&&x.pts.length>2)o.push([x.pts[x.pts.length-1],x.pts[0]]);return o}if(x.k==='hr'){const o=[];for(let i=1;i<x.pts.length;i++)o.push([x.pts[i-1],x.pts[i]]);return o}if(x.k==='rect'){const q=rc(x);return[[q[0],q[1]],[q[1],q[2]],[q[2],q[3]],[q[3],q[0]]]}return[]}
function snapPts(x){if(x.k==='line')return[[x.a,'end'],[x.b,'end'],[mid(x.a,x.b),'mid']];
 if(x.k==='rect'){const q=rc(x);return q.map(p=>[p,'end']).concat(q.map((p,i)=>[mid(p,q[(i+1)%4]),'mid']))}
 if(x.k==='circ')return[[x.c,'cen']].concat([0,1,2,3].map(i=>[{x:x.c.x+x.r*Math.cos(i*Math.PI/2),y:x.c.y+x.r*Math.sin(i*Math.PI/2)},'end']));
 if(x.k==='arc'){const g=arcG(x.a,x.b,x.m),o=[[x.a,'end'],[x.b,'end']];if(g){o.push([{x:g.cx,y:g.cy},'cen']);const am=g.a0+(g.ccw?-1:1)*g.sw/2;o.push([{x:g.cx+g.r*Math.cos(am),y:g.cy+g.r*Math.sin(am)},'mid'])}return o}
 if(x.k==='sym')return[[x.p,'cen']];
 if(x.k==='hr'||x.k==='pl')return x.pts.map(p=>[p,'end']);
 if(x.k==='text')return[[x.p,'end']];
 return[]}
function xsec(s,t){const [a,b]=s,[c,d]=t,r={x:b.x-a.x,y:b.y-a.y},q={x:d.x-c.x,y:d.y-c.y},den=r.x*q.y-r.y*q.x;if(Math.abs(den)<1e-9)return null;const u=((c.x-a.x)*q.y-(c.y-a.y)*q.x)/den,v=((c.x-a.x)*r.y-(c.y-a.y)*r.x)/den;if(u<-1e-6||u>1+1e-6||v<-1e-6||v>1+1e-6)return null;return{x:a.x+u*r.x,y:a.y+u*r.y}}
function snap(q,from){const d=D(),sn=d.sn,r=14/S.zoom;let best=null,bd=r;const cand=(p,t)=>{const v=dst(p,q);if(v<bd){bd=v;best={x:p.x,y:p.y,t}}};
 const E=near(q,r).filter(vis);
 if(sn.end||sn.mid)E.forEach(x=>snapPts(x).forEach(([p,t])=>{if(t==='mid'?sn.mid:sn.end)cand(p,t)}));
 if(sn.end)C.p.forEach(p=>cand(p,'end'));
 if(sn.int){const L=[];E.forEach(x=>segsOf(x).forEach(s=>{if(segD(q,s[0],s[1])<r)L.push(s)}));const bd0=bd;for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const p=xsec(L[i],L[j]);if(p){const v=dst(p,q);if(v<r&&(!best||best.t==='mid'||v<bd0)){if(v<bd||!best||best.t==='mid'){bd=v;best={x:p.x,y:p.y,t:'int'}}}}}}
 if(!best&&from&&(sn.perp||sn.par)&&window.psDraft){const pp=psDraft.snapPP(q,from,E,r,sn);if(pp)return pp}
 if(!best&&sn.guide&&window.psDraft&&psDraft.guide){const gd=psDraft.guide(q,from,E,r);if(gd)return gd}
 if(best)return best;
 const k=ppf(),g=sn.grid&&k?d.grid*k:0;
 if(from&&sn.ortho&&!C.shift){const dx=q.x-from.x,dy=q.y-from.y;let L=Math.hypot(dx,dy);const st=(+sn.pa||45)*Math.PI/180,an=Math.round(Math.atan2(dy,dx)/st)*st;if(g)L=Math.round(L/g)*g;return{x:from.x+L*Math.cos(an),y:from.y+L*Math.sin(an),t:g?'grid':'orth'}}
 if(g)return{x:Math.round(q.x/g)*g,y:Math.round(q.y/g)*g,t:'grid'};
 return{x:q.x,y:q.y,t:''}}
function distTo(x,q){if(x.k==='line'||x.k==='rect'||x.k==='hr'||x.k==='pl')return Math.min.apply(null,segsOf(x).map(s=>segD(q,s[0],s[1])));
 if(x.k==='circ')return Math.abs(dst(q,x.c)-x.r);
 if(x.k==='arc'){const g=arcG(x.a,x.b,x.m);if(!g)return segD(q,x.a,x.b);if(onArc(g,Math.atan2(q.y-g.cy,q.x-g.cx)))return Math.abs(Math.hypot(q.x-g.cx,q.y-g.cy)-g.r);return Math.min(dst(q,x.a),dst(q,x.b))}
 if(window.psKinds&&psKinds[x.k])return psKinds[x.k].dist(x,q);
 if(x.k==='sym')return Math.max(0,dst(q,x.p)-symR(x));
 if(x.k==='dim'){const g=dimG(x);return segD(q,g.a2,g.b2)}
 if(x.k==='text'){const h=(x.sz||16)*1.25/S.zoom,n=String(x.s||'').split('\n').length,w=txW(x);const inX=q.x>=x.p.x-2/S.zoom&&q.x<=x.p.x+w,inY=q.y>=x.p.y-h*.9&&q.y<=x.p.y+h*(n-1)+h*.3;return inX&&inY?0:1e9}
 return 1e9}
function hit(q){const r=12/S.zoom;let best=null,bd=r;near(q,r).filter(x=>vis(x)&&!lk(x)).forEach(x=>{const v=distTo(x,q);if(v<bd){bd=v;best=x}});return best}
function hrCk(x){return String(x.ck||'').split(/[\s,;\/]+/).map(v=>parseInt(v,10)).filter(v=>v>0)}
function hrTxt(x){const c=hrCk(x);return (x.pn||'')+(c.length?(x.pn?'-':'')+c.join(','):'')}
function hrVolt(pn){const l=(typeof PM!=='undefined'&&Array.isArray(PM.panels))?PM.panels:[];const p=l.find(q=>String(q.name||'').trim().toLowerCase()===String(pn||'').trim().toLowerCase());return p?String(p.v||'208'):'208'}
function hrWires(x){const c=hrCk(x),v=hrVolt(x.pn),hv=v==='480',ph=hv?['Brown','Orange','Yellow']:['Black','Red','Blue'],lbl=(x.ws||'12')+' AWG THHN',o=[];
 for(let i=0;i<(+x.h||0);i++){const n=c[i];o.push({lbl,cl:n?ph[Math.floor((n-1)/2)%3]:ph[i%3],n:1})}
 if(+x.n>0)o.push({lbl,cl:hv?'Gray':'White',n:+x.n});if(+x.g>0)o.push({lbl,cl:'Green',n:+x.g});
 const g={};o.forEach(w=>{const k=w.lbl+'|'+w.cl;if(g[k])g[k].n+=w.n;else g[k]=Object.assign({},w)});return Object.values(g)}
function hrItemFor(){const H=C.hr;if(H.item==='none')return null;if(H.item&&S.items.some(i=>i.id===H.item))return H.item;const f=S.items.find(i=>(i.type==='linear'||i.type==='route')&&/^home ?runs?$/i.test(i.name.trim()));if(f)return f.id;
 const ly=lyr(D().cur),it={id:uid(),name:'Homerun',type:'linear',system:SYS[ly.id]||'Other',color:ly.c,assemblyId:null};S.items.push(it);save();if(typeof panel==='function')panel();return it.id}
function syncSyms(){const d=D();let ch=false;const ids=new Set(),k=ppf();
 d.ents.forEach(x=>{if(x.k!=='sym'&&x.k!=='hr')return;ids.add(x.id);if(x.item&&!S.items.some(i=>i.id===x.item))x.item=null;if(!x.item)return;let m=S.meas.find(m=>m.cad===x.id);
  const sig=JSON.stringify(x.k==='sym'?[x.p,x.item,x.pg]:[x.pts,x.item,x.pg,x.pn,x.ck,x.h,x.n,x.g,x.ws,k]);if(m&&m.cadSig===sig)return;ch=true;
  if(!m){m={id:uid(),cad:x.id};S.meas.push(m)}m.cadSig=sig;m.item=x.item;m.page=x.pg;
  if(x.k==='sym'){m.type='count';m.pts=[P(x.p)];m.qty=1}
  else{const sc=(S.scales&&S.scales[x.pg])||0;m.type='linear';m.pts=x.pts.map(P);let L=0;for(let i=1;i<x.pts.length;i++)L+=dst(x.pts[i-1],x.pts[i]);m.qty=sc?+(L/sc).toFixed(2):0;m.ckt=hrTxt(x);m.to=x.pn||'';m.hrw=hrWires(x)}});
 const n=S.meas.length;S.meas=S.meas.filter(m=>!m.cad||ids.has(m.cad));if(S.meas.length!==n)ch=true;if(ch){save();if(typeof panel==='function')panel()}}
function symItemFor(){if(C.symItem==='none')return null;if(C.symItem&&S.items.some(i=>i.id===C.symItem))return C.symItem;const nm=symName(C.sym),f=S.items.find(i=>i.type==='count'&&i.name.trim().toLowerCase()===nm.toLowerCase());if(f)return f.id;
 const ly=lyr(D().cur),it={id:uid(),name:nm,type:'count',system:SYS[ly.id]||'Other',color:ly.c,assemblyId:null};S.items.push(it);save();if(typeof panel==='function')panel();msg('Added the item <b>'+e(nm)+'</b> to your takeoff list. Give it an assembly to price it.');return it.id}
function ptsOf(x){if(x.k==='circ')return[{x:x.c.x-x.r,y:x.c.y-x.r},{x:x.c.x+x.r,y:x.c.y+x.r}];const o=[];['a','b','m','p'].forEach(k=>{if(x[k])o.push(x[k])});if(x.pts)o.push(...x.pts);if(x.k==='text'&&x.p)o.push({x:x.p.x+txW(x),y:x.p.y});return o}
function xfEnt(x,f,dr){const y=JSON.parse(JSON.stringify(x));['a','b','m','c','p'].forEach(k=>{if(y[k]&&typeof y[k]==='object')y[k]=f(y[k])});if(y.pts)y.pts=y.pts.map(f);if(dr&&y.k==='sym')y.rot=nA((y.rot||0)+dr);return y}
const selEnts=()=>D().ents.filter(x=>C.sel.has(x.id));
function opMove(dx,dy,copy){const L=selEnts();if(!L.length)return;snapshot();const f=p=>({x:p.x+dx,y:p.y+dy});
 if(copy){const nw=L.map(x=>Object.assign(xfEnt(x,f),{id:uid()}));D().ents.push(...nw);C.sel=new Set(nw.map(x=>x.id))}else L.forEach(x=>Object.assign(x,xfEnt(x,f)));save();syncSyms();draw();bar()}
function opRot(c,deg){const L=selEnts();if(!L.length)return;snapshot();const t=deg*Math.PI/180,co=Math.cos(t),si=Math.sin(t),q90=Math.abs(Math.round(deg/90)*90-deg)<1e-6;
 const f=p=>{const dx=p.x-c.x,dy=p.y-c.y;return{x:c.x+dx*co+dy*si,y:c.y-dx*si+dy*co}};const out=[];
 D().ents.forEach(x=>{if(!C.sel.has(x.id)){out.push(x);return}if(x.k==='rect'&&!q90){rc(x).forEach((p,i,A)=>out.push(Object.assign({},x,{k:'line',id:uid(),a:f(p),b:f(A[(i+1)%4])})));return}const y=xfEnt(x,f,-t);out.push(Object.assign(x,y))});
 D().ents=out;C.sel=new Set(out.filter(x=>C.sel.has(x.id)).map(x=>x.id));save();syncSyms();draw();bar()}
function opArray(rows,cols,dy,dx){const L=selEnts(),k=ppf();if(!L.length)return;if(!k){msg('Set the scale for this page first.',true);return}rows=Math.max(1,Math.floor(rows)||1);cols=Math.max(1,Math.floor(cols)||1);
 if(rows*cols*L.length>800){msg('That makes too many copies. Keep it under 800.',true);return}snapshot();let n=0;
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){if(!r&&!c)continue;const f=p=>({x:p.x+c*dx*k,y:p.y+r*dy*k});L.forEach(x=>{D().ents.push(Object.assign(xfEnt(x,f),{id:uid()}));n++})}
 save();syncSyms();draw();bar();msg('Made '+n+' copies.')}
function snapshot(){C.ver++;C.redo=[];C.undo.push(JSON.stringify(D().ents));if(C.undo.length>60)C.undo.shift()}
function addEnt(x){snapshot();x.id=uid();x.pg=S.page;x.ly=D().cur;{const l=lyr(x.ly);if(l&&l.on===false){l.on=true;C.lsig='';msg('Layer '+e(l.n)+' was hidden, so it is shown again.')}}D().ents.push(x);save();if(x.k==='sym')syncSyms();return x}
function cadUndo(){if(C.p.length){C.p.pop();draw();bar();return}const s=C.undo.pop();if(s==null){msg('Nothing to undo.');return}C.ver++;C.redo.push(JSON.stringify(D().ents));D().ents=JSON.parse(s);C.sel.clear();save();syncSyms();draw();bar()}
function cadRedo(){const s=C.redo.pop();if(s==null){msg('Nothing to redo.');return}C.ver++;C.undo.push(JSON.stringify(D().ents));D().ents=JSON.parse(s);C.sel.clear();save();syncSyms();draw();bar()}
function delSel(){if(!C.sel.size)return;snapshot();D().ents=D().ents.filter(x=>!C.sel.has(x.id));const n=C.sel.size;C.sel.clear();save();syncSyms();draw();bar();msg('Deleted '+n+'.')}
/* placing points */
function opClick(q){const O=C.op;
 if(O.k==='box'){if(!O.a){O.a=P(q);info();draw();return}const x0=Math.min(O.a.x,q.x),x1=Math.max(O.a.x,q.x),y0=Math.min(O.a.y,q.y),y1=Math.max(O.a.y,q.y);
  ents().filter(x=>vis(x)&&!lk(x)).forEach(x=>{const pp=ptsOf(x);if(pp.length&&pp.every(p=>p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1))C.sel.add(x.id)});C.op=null;msg(C.sel.size+' picked.');bar();draw();return}
 if(!O.base){O.base=P(q);info();bar();draw();return}
 if(O.k==='move'||O.k==='copy'){opMove(q.x-O.base.x,q.y-O.base.y,O.k==='copy');if(O.k==='move'){C.op=null;msg('Moved.')}else{O.base=null;C.sel=new Set(O.orig);msg('Copied. Tap a new base point to copy again, or Stop.')}bar();draw();return}
 if(O.k==='rot'){const a=Math.atan2(-(q.y-O.base.y),q.x-O.base.x)*180/Math.PI;opRot(O.base,Math.round(a/(C.shift?1:15))*(C.shift?1:15));C.op=null;msg('Turned.');bar();draw();return}}
function place(q){if(C.op){opClick(q);return}const t=C.t,last=C.p[C.p.length-1];
 if(t==='select'){const h=hit(q);if(!h){if(C.sel.size){C.sel.clear();msg('Nothing picked.')}}else{const G=h.grp?D().ents.filter(y=>y.grp===h.grp).map(y=>y.id):[h.id];if(C.sel.has(h.id))G.forEach(i=>C.sel.delete(i));else G.forEach(i=>C.sel.add(i));msg(C.sel.size+' picked. Tap more, or use the buttons below.')}draw();bar();return}
 if(!ppf())msg('Tip: set the scale for this page so lengths are real feet and inches.',true);
 if(t==='line'){if(!last){C.p=[P(q)];info();bar();draw();return}if(dst(last,q)<3/S.zoom){stop();return}addEnt({k:'line',a:P(last),b:P(q)});C.p=[P(q)];info();bar();draw();return}
 if(t==='rect'){if(!last){C.p=[P(q)];info();bar();draw();return}if(Math.abs(q.x-last.x)<1e-6||Math.abs(q.y-last.y)<1e-6){msg('Pick the opposite corner.',true);return}addEnt({k:'rect',a:P(last),b:P(q)});C.p=[];info();bar();draw();return}
 if(t==='circ'){if(!last){C.p=[P(q)];info();bar();draw();return}const r=dst(last,q);if(r<1e-6)return;addEnt({k:'circ',c:P(last),r});C.p=[];info();bar();draw();return}
 if(t==='sym'){addEnt({k:'sym',p:P(q),s:C.sym,rot:C.rot,sz:C.ssz||14,item:symItemFor()});const it=S.items.find(i=>i.id===(D().ents[D().ents.length-1].item));const n=it?S.meas.filter(m=>m.item===it.id).length:0;msg(it?'<b>'+e(it.name)+'</b>: '+n+' counted.':'Placed (not counted).');draw();return}
 if(t==='dim'){if(C.p.length<2){if(C.p.length===1&&dst(last,q)<3/S.zoom)return;C.p.push(P(q));info();bar();draw();return}const [a,b]=C.p,g=dimG({a,b,o:0}),o=(q.x-a.x)*g.nx+(q.y-a.y)*g.ny;addEnt({k:'dim',a,b,o});C.p=[];info();bar();draw();return}
 if(t==='text'){const v=($$('cdTx')?$$('cdTx').value:C.tx).trim();if(!v){msg('Type the text in the box below first, then tap where it goes.',true);const f=$$('cdTx');if(f)f.focus();return}addEnt({k:'text',p:P(q),s:v,sz:+C.tsz||16});C.tx='';bar();draw();msg('Text placed. Type more and tap to place again.');return}
 if(t==='hr'){if(last&&dst(last,q)<3/S.zoom){hrFinish();return}C.p.push(P(q));info();bar();draw();return}
 if(t==='arc'){C.p.push(P(q));if(C.p.length===3){const [a,b,m]=C.p;if(!arcG(a,b,m)){msg('Those 3 points are in a straight line. Pick a point off the line for the curve.',true);C.p.pop();return}addEnt({k:'arc',a,b,m});C.p=[]}info();bar();draw();return}}
function hrFinish(){if(C.t!=='hr'||C.p.length<2){if(C.t==='hr'&&C.p.length)msg('Tap at least 2 points: start at the device, end toward the panel.',true);return}const H=C.hr;
 if(!ppf())msg('Set the scale for this page so the homerun gets a length for the pull schedule.',true);
 const x=addEnt({k:'hr',pts:C.p.map(P),pn:H.pn,ck:H.ck,h:+H.h||0,n:+H.n||0,g:+H.g||0,ws:H.ws,item:hrItemFor()});syncSyms();C.p=[];bar();draw();
 const m=S.meas.find(m=>m.cad===x.id);msg('Homerun <b>'+e(hrTxt(x)||'no circuit')+'</b>'+(m&&m.qty?' '+cfi(m.qty):'')+' added to the pull schedule (Assemblies, Pull schedule).')}
function stop(){if(C.t==='hr'&&C.p.length>=2){hrFinish();return}C.p=[];info();bar();draw()}
function info(){const k=ppf(),t=C.t,last=C.p[C.p.length-1],h=C.hov;let s='';
 const O=C.op;if(O){if(O.k==='box')s=!O.a?'Box pick: tap one corner.':'Box pick: tap the opposite corner. Everything fully inside gets picked.';
  else if(O.k==='move'||O.k==='copy')s=!O.base?(O.k==='move'?'Move':'Copy')+': tap a base point (snaps to ends).':(O.k==='move'?'Move':'Copy')+': tap where the base point goes, or type a distance.';
  else if(O.k==='rot')s=!O.base?'Turn: tap the point to turn around.':'Turn: type the angle (counterclockwise) or tap a quick turn.';
  else if(O.k==='arr')s='Array: type rows, columns and spacing, then tap Make copies.';
  if(O.base&&h&&k&&(O.k==='move'||O.k==='copy'))s+=' <b>'+cfi(dst(O.base,h)/k)+'</b>';msg(s);return}
 if(t==='select')s='Tap lines and shapes to pick them.';
 else if(t==='line')s=!last?'Line: tap the start point.':'Line: tap the next point, or type a length. Tap the last point again (or Stop) to finish.';
 else if(t==='rect')s=!last?'Box: tap one corner.':'Box: tap the opposite corner, or type the width and height.';
 else if(t==='circ')s=!last?'Circle: tap the center.':'Circle: tap the edge, or type the radius.';
 else if(t==='hr')s=!last?'Homerun: type the panel and circuits below, then tap the device end of the run.':'Homerun: tap each bend toward the panel. Tap the last point again (or Finish) to place the arrow.';
 else if(t==='dim')s=['Dimension: tap the first point.','Dimension: tap the second point.','Dimension: tap where the dimension line goes.'][C.p.length]||'';
 else if(t==='text')s='Text: type it in the box below, then tap the plan where it goes.';
 else if(t==='sym')s='Symbol: tap the plan to place '+e(symName(C.sym))+'. Each one is counted.';
 else if(t==='arc')s=['Arc: tap where it starts.','Arc: tap where it ends.','Arc: tap a point on the curve.'][C.p.length]||'';
 if(last&&h&&k){const L=dst(last,h)/k;if(t==='line')s+=' <b>'+cfi(L)+'</b> at '+Math.round(nA(Math.atan2(-(h.y-last.y),h.x-last.x))*180/Math.PI)%360+'°';if(t==='rect')s+=' <b>'+cfi(Math.abs(h.x-last.x)/k)+' × '+cfi(Math.abs(h.y-last.y)/k)+'</b>';if(t==='circ')s+=' radius <b>'+cfi(L)+'</b>'}
 msg(s)}
function typed(){const k=ppf(),last=C.p[C.p.length-1],v=id=>{const el=$$(id);return el?el.value.trim():''};
 const O=C.op;if(O){if(O.k==='rot'&&O.base){const a=parseFloat(v('cdA'));if(isNaN(a)){msg('Type an angle like 45',true);return}opRot(O.base,a);C.op=null;bar();draw();msg('Turned '+a+'°.');return}
  if(O.k==='arr'){const r=+v('cdR')||1,c=+v('cdC')||1,dy=parseLen(v('cdRy')),dx=parseLen(v('cdCx'));if((r>1&&!(Math.abs(dy)>0))||(c>1&&!(Math.abs(dx)>0))){msg('Type the spacing too.',true);return}O.v={r,c,dy:v('cdRy'),dx:v('cdCx')};opArray(r,c,dy||0,dx||0);C.op=null;bar();return}
  if((O.k==='move'||O.k==='copy')&&O.base){if(!k){msg('Set the scale first.',true);return}const L=parseLen(v('cdA'));if(!(L>0)){msg('Type a distance.',true);return}let an=parseFloat(v('cdB'));if(isNaN(an))an=C.hov&&dst(C.hov,O.base)>1e-6?Math.atan2(-(C.hov.y-O.base.y),C.hov.x-O.base.x)*180/Math.PI:0;const r=an*Math.PI/180;opClick({x:O.base.x+L*k*Math.cos(r),y:O.base.y-L*k*Math.sin(r)});return}return}
 if(!k){msg('Set the scale for this page first (top bar, Set scale).',true);return}
 if(!last){msg('Tap the first point on the plan first.',true);return}
 const a=parseLen(v('cdA'));if(!(a>0)){msg('Type a length like 12\' 6" or 12.5',true);return}
 if(C.t==='line'){let an=parseFloat(v('cdB'));if(isNaN(an))an=C.hov&&dst(C.hov,last)>1e-6?Math.atan2(-(C.hov.y-last.y),C.hov.x-last.x)*180/Math.PI:0;const r=an*Math.PI/180;place({x:last.x+a*k*Math.cos(r),y:last.y-a*k*Math.sin(r)})}
 else if(C.t==='rect'){const b=parseLen(v('cdB'));if(!(b>0)){msg('Type the height too.',true);return}const sx=C.hov&&C.hov.x<last.x?-1:1,sy=C.hov&&C.hov.y<last.y?-1:1;place({x:last.x+sx*a*k,y:last.y+sy*b*k})}
 else if(C.t==='circ')place({x:last.x+a*k,y:last.y});
 ['cdA','cdB'].forEach(id=>{const el=$$(id);if(el)el.value=''});const f=$$('cdA');if(f&&C.p.length)f.focus()}
/* drawing */
function path(c,x){c.beginPath();if(window.psKinds&&psKinds[x.k]){psKinds[x.k].path(c,x);return}if(x.k==='pl'){x.pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));if(x.closed)c.closePath();return}if(x.k==='dim'){const g=dimG(x);c.moveTo(g.a2.x,g.a2.y);c.lineTo(g.b2.x,g.b2.y);return}if(x.k==='text'){const h=(x.sz||16)*1.25/S.zoom,n=String(x.s||'').split('\n').length;c.rect(x.p.x-2/S.zoom,x.p.y-h*.9,txW(x)+4/S.zoom,h*n);return}if(x.k==='hr'){x.pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));return}if(x.k==='sym'){c.arc(x.p.x,x.p.y,symR()*1.4,0,T2);return}if(x.k==='line'){c.moveTo(x.a.x,x.a.y);c.lineTo(x.b.x,x.b.y)}
 else if(x.k==='rect')c.rect(Math.min(x.a.x,x.b.x),Math.min(x.a.y,x.b.y),Math.abs(x.b.x-x.a.x),Math.abs(x.b.y-x.a.y));
 else if(x.k==='circ')c.arc(x.c.x,x.c.y,x.r,0,T2);
 else if(x.k==='arc'){const g=arcG(x.a,x.b,x.m);if(g)c.arc(g.cx,g.cy,g.r,g.a0,g.a1,g.ccw);else{c.moveTo(x.a.x,x.a.y);c.lineTo(x.b.x,x.b.y)}}}
function label(c,a,b,txt,z){const m=mid(a,b);let an=Math.atan2(b.y-a.y,b.x-a.x);if(an>Math.PI/2||an<-Math.PI/2)an+=Math.PI;c.save();c.translate(m.x,m.y);c.rotate(an);c.font='600 '+(11/z)+'px system-ui';c.textAlign='center';c.textBaseline='bottom';c.lineWidth=3/z;c.strokeStyle='rgba(255,255,255,.9)';c.strokeText(txt,0,-3/z);c.fillText(txt,0,-3/z);c.restore()}
function drawEnt(c,x,col,z,lbl){if(x.col)col=x.col;if(window.psKinds&&psKinds[x.k]){c.strokeStyle=col;c.fillStyle=col;c.lineWidth=(+x.lw||2)/z;if(c.setLineDash)c.setLineDash([]);psKinds[x.k].draw(c,x,col,z);return}c.strokeStyle=col;c.fillStyle=col;{const L0=x.ly?lyr(x.ly):null;c.lineWidth=(+x.lw||(L0&&+L0.lw)||2)/z;if(L0&&c.setLineDash){const t=x.lt||L0.lt;c.setLineDash(t==='dash'?[12/z,7/z]:t==='dot'?[2/z,5/z]:t==='center'?[18/z,5/z,4/z,5/z]:[])}}
 if(x.k==='text'){c.save();const fs=x.h?x.h:(x.sz||16)/z;c.font=(x.h?'400 ':'600 ')+fs+'px system-ui';c.textAlign=x.al||'left';c.textBaseline=x.bl||'alphabetic';if(x.rot){c.translate(x.p.x,x.p.y);c.rotate(x.rot);c.translate(-x.p.x,-x.p.y)}const lh=fs*1.25;if(x.h&&fs*z<3){c.restore();return}String(x.s||'').split('\n').forEach((l,i)=>{c.lineWidth=3/z;c.strokeStyle='rgba(255,255,255,.85)';c.strokeText(l,x.p.x,x.p.y+i*lh);c.fillText(l,x.p.x,x.p.y+i*lh)});c.restore();return}
 if(x.k==='dim'){const g=dimG(x),k=ppf(),sg=(x.o||0)>=0?1:-1,gap=3/z,ov=5/z;c.save();c.lineWidth=1.3/z;c.beginPath();
  [[x.a,g.a2],[x.b,g.b2]].forEach(([p,q])=>{const d=dst(p,q);if(d>gap){c.moveTo(p.x+g.nx*sg*gap,p.y+g.ny*sg*gap);c.lineTo(q.x+g.nx*sg*ov,q.y+g.ny*sg*ov)}});
  c.moveTo(g.a2.x,g.a2.y);c.lineTo(g.b2.x,g.b2.y);c.stroke();c.lineWidth=2/z;const t=5/z;c.beginPath();[g.a2,g.b2].forEach(p=>{c.moveTo(p.x-(g.ux+g.nx)*t,p.y-(g.uy+g.ny)*t);c.lineTo(p.x+(g.ux+g.nx)*t,p.y+(g.uy+g.ny)*t)});c.stroke();
  const txt=k?cfi(g.L/k):'set scale';label(c,g.a2,g.b2,txt,z);c.restore();return}if(x.k==='sym'){c.save();c.translate(x.p.x,x.p.y);c.rotate(x.rot||0);c.lineWidth=Math.max(symR(x)*.11,.5/z);if(typeof muSym==='function')muSym(c,x.s,symR(x));c.restore();return}path(c,x);c.stroke();
 if(x.k==='hr')hrDeco(c,x,col,z);
 const k=ppf();if(lbl&&k&&!x.imp){if(x.k==='line'&&dst(x.a,x.b)*z>40)label(c,x.a,x.b,cfi(dst(x.a,x.b)/k),z)}}
function hrDeco(c,x,col,z){const P2=x.pts;if(P2.length<2)return;const a=P2[P2.length-2],b=P2[P2.length-1],an=Math.atan2(b.y-a.y,b.x-a.x),L=12/z;
 c.save();c.fillStyle=col;c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-L*Math.cos(an-.4),b.y-L*Math.sin(an-.4));c.lineTo(b.x-L*Math.cos(an+.4),b.y-L*Math.sin(an+.4));c.closePath();c.fill();
 let bi=1,bl=0;for(let i=1;i<P2.length;i++){const l=dst(P2[i-1],P2[i]);if(l>bl){bl=l;bi=i}}const s0=P2[bi-1],s1=P2[bi],sa=Math.atan2(s1.y-s0.y,s1.x-s0.x),ux=Math.cos(sa),uy=Math.sin(sa),nx=-uy,ny=ux;
 const T=[];for(let i=0;i<(+x.h||0);i++)T.push('h');for(let i=0;i<(+x.n||0);i++)T.push('n');for(let i=0;i<(+x.g||0);i++)T.push('g');const gap=5/z,m=mid(s0,s1),st=-(T.length-1)*gap/2;
 c.strokeStyle=col;c.lineWidth=1.8/z;T.forEach((t,i)=>{const cx=m.x+ux*(st+i*gap),cy=m.y+uy*(st+i*gap),hl=(t==='n'?5:8)/z,sk=2/z;c.beginPath();c.moveTo(cx-nx*hl-ux*sk,cy-ny*hl-uy*sk);c.lineTo(cx+nx*hl+ux*sk,cy+ny*hl+uy*sk);c.stroke();if(t==='g'){c.beginPath();c.arc(cx+nx*hl+ux*sk,cy+ny*hl+uy*sk,2.2/z,0,T2);c.fill()}});
 const tx=hrTxt(x);if(tx){c.font='700 '+(12/z)+'px system-ui';c.textAlign=Math.cos(an)<0?'right':'left';c.textBaseline='middle';const px=b.x+Math.cos(an)*6/z,py=b.y+Math.sin(an)*6/z-12/z;c.lineWidth=3/z;c.strokeStyle='rgba(255,255,255,.9)';c.strokeText(tx,px,py);c.fillText(tx,px,py)}
 c.restore()}
function mark(c,p,z){const r=7/z;c.save();c.strokeStyle='#00a651';c.lineWidth=2/z;c.beginPath();
 if(p.t==='end')c.rect(p.x-r,p.y-r,2*r,2*r);else if(p.t==='mid'){c.moveTo(p.x,p.y-r);c.lineTo(p.x+r,p.y+r);c.lineTo(p.x-r,p.y+r);c.closePath()}
 else if(p.t==='int'){c.moveTo(p.x-r,p.y-r);c.lineTo(p.x+r,p.y+r);c.moveTo(p.x+r,p.y-r);c.lineTo(p.x-r,p.y+r)}else if(p.t==='cen')c.arc(p.x,p.y,r,0,T2);
 else if(p.t==='perp'){c.moveTo(p.x-r,p.y-r);c.lineTo(p.x-r,p.y+r);c.lineTo(p.x+r,p.y+r);c.moveTo(p.x-r,p.y);c.lineTo(p.x,p.y);c.lineTo(p.x,p.y+r)}else if(p.t==='par'){c.moveTo(p.x-r,p.y+r*.4);c.lineTo(p.x+r*.4,p.y-r);c.moveTo(p.x-r*.4,p.y+r);c.lineTo(p.x+r,p.y-r*.4)}
 else if(p.t==='grid'){c.moveTo(p.x-r,p.y);c.lineTo(p.x+r,p.y);c.moveTo(p.x,p.y-r);c.lineTo(p.x,p.y+r)}c.stroke();c.restore()}
function grid(c,z){const d=D(),k=ppf();if(!C.on||!d.sn.grid||!k)return;const g=d.grid*k;if(g*z<10)return;const nx=S.base.w/g,ny=S.base.h/g;if(nx*ny>60000)return;c.save();c.fillStyle='rgba(0,120,200,.35)';const s=1.6/z;for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++)c.fillRect(i*g-s/2,j*g-s/2,s,s);c.restore()}
const prev=window.acDraw;window.acDraw=function(c){if(prev)prev(c);lyPanel();const z=S.zoom,lbl=!$$('lbl')||$$('lbl').checked;
 grid(c,z);
 const E=ents();if(!E.length&&!C.on)return;
 if(C.sel.size){c.save();c.globalAlpha=.35;E.forEach(x=>{if(!C.sel.has(x.id))return;c.strokeStyle='#ffd60a';c.lineWidth=9/z;path(c,x);c.stroke()});c.restore()}
 c.save();c.lineCap='round';c.lineJoin='round';E.forEach(x=>{if(vis(x)){const L1=lyr(x.ly);c.globalAlpha=L1&&L1.op!=null&&L1.op!==''?Math.max(.05,Math.min(1,+L1.op)):1;drawEnt(c,x,L1.c,z,lbl)}});c.globalAlpha=1;c.restore();
 if(!C.on)return;const h=C.hov,last=C.p[C.p.length-1],col=lyr(D().cur).c;
 if(h&&last){c.save();c.setLineDash([6/z,4/z]);c.globalAlpha=.85;let tmp=null;
  if(C.t==='line')tmp={k:'line',a:last,b:h};else if(C.t==='rect')tmp={k:'rect',a:last,b:h};else if(C.t==='circ')tmp={k:'circ',c:last,r:dst(last,h)};else if(C.t==='dim')tmp=C.p.length===2?(()=>{const g=dimG({a:C.p[0],b:C.p[1],o:0});return{k:'dim',a:C.p[0],b:C.p[1],o:(h.x-C.p[0].x)*g.nx+(h.y-C.p[0].y)*g.ny}})():{k:'line',a:last,b:h};else if(C.t==='hr')tmp=Object.assign({k:'hr',pts:C.p.concat([h])},C.hr);else if(C.t==='arc')tmp=C.p.length===2?{k:'arc',a:C.p[0],b:C.p[1],m:h}:{k:'line',a:last,b:h};
  if(tmp)drawEnt(c,tmp,col,z,true);c.restore()}
 const O=C.op;if(O&&h){c.save();c.setLineDash([5/z,4/z]);c.globalAlpha=.6;if(O.k==='box'&&O.a){c.strokeStyle='#1d6fe0';c.lineWidth=1.5/z;c.strokeRect(Math.min(O.a.x,h.x),Math.min(O.a.y,h.y),Math.abs(h.x-O.a.x),Math.abs(h.y-O.a.y))}
  if((O.k==='move'||O.k==='copy')&&O.base){const dx=h.x-O.base.x,dy=h.y-O.base.y;selEnts().forEach(x=>drawEnt(c,xfEnt(x,p=>({x:p.x+dx,y:p.y+dy})),lyr(x.ly).c,z));c.strokeStyle='#888';c.lineWidth=1/z;c.beginPath();c.moveTo(O.base.x,O.base.y);c.lineTo(h.x,h.y);c.stroke()}c.restore()}
 if(O&&O.base){c.save();c.fillStyle='#1d6fe0';c.beginPath();c.arc(O.base.x,O.base.y,4/z,0,T2);c.fill();c.restore()}
 if(C.t==='text'&&h){const v=$$('cdTx')?$$('cdTx').value.trim():'';if(v){c.save();c.globalAlpha=.5;drawEnt(c,{k:'text',p:h,s:v,sz:+C.tsz||16},col,z);c.restore()}}
 if(C.t==='sym'&&h){c.save();c.globalAlpha=.5;drawEnt(c,{k:'sym',p:h,s:C.sym,rot:C.rot},col,z);c.restore()}
 C.p.forEach(p=>{c.save();c.fillStyle=col;c.beginPath();c.arc(p.x,p.y,4/z,0,T2);c.fill();c.restore()});
 if(h&&h.t&&h.t!=='orth')mark(c,h,z)};
/* layers panel (side menu) */
function lyPanel(){const L=$$('cadLy');if(!L)return;if(!S.doc&&!S.img){if(L.innerHTML)L.innerHTML='';C.lsig='';return}const d=D(),cnt={};d.ents.forEach(x=>{if(x.pg===S.page)cnt[x.ly]=(cnt[x.ly]||0)+1});const sg=JSON.stringify([S.key,S.page,d.ly,cnt,d.cur]);if(sg===C.lsig)return;C.lsig=sg;
 L.innerHTML='<div class="sub" style="margin:10px 0 4px;font-weight:700">Layers</div>'+d.ly.map(l=>'<div class="olrow"><input type="checkbox" data-lyv="'+e(l.id)+'"'+(l.on!==false?' checked':'')+' style="width:22px;height:22px;flex:none" aria-label="Show '+e(l.n)+'"><input type="color" data-lyc="'+e(l.id)+'" value="'+e(l.c)+'" aria-label="Color" style="width:32px;height:32px;padding:0;border:0;flex:none;background:none"><input data-lyn="'+e(l.id)+'" value="'+e(l.n)+'" aria-label="Layer name" style="flex:1;min-width:0;min-height:38px;font-size:15px"><span class="sub" style="min-width:22px;text-align:right">'+(cnt[l.id]||'')+'</span>'+(d.ly.length>1&&!d.ents.some(x=>x.ly===l.id)?'<button data-lyx="'+e(l.id)+'" aria-label="Remove layer" style="min-height:38px;flex:none">✕</button>':'')+'</div>').join('')+
  '<div style="display:flex;gap:6px;margin-top:6px"><button data-lya style="flex:1;min-height:42px">Add layer</button><button data-lyall style="flex:1;min-height:42px">Show all</button></div><div class="sub" style="margin-top:4px">Hiding a layer also hides the takeoff marks of that system (for example Lighting).</div>'+
  '<div class="sub" style="margin:10px 0 4px;font-weight:700">CAD files (DXF)</div><div style="display:flex;gap:6px"><button data-dxo style="flex:1;min-height:42px">Export DXF</button><label class="btnlike" style="flex:1;min-height:42px;display:flex;align-items:center;justify-content:center">Import DXF<input id="dxIn" type="file" accept=".dxf,.dwg" style="position:fixed;left:-9999px"></label></div><label class="fl" style="margin-top:4px"><input type="checkbox" id="dxTk" checked> Include takeoff marks in the export</label>'}
window.cadHid=function(m){const d=S.cad;if(!d||!Array.isArray(d.ly))return false;const off=d.ly.filter(l=>l.on===false);if(!off.length)return false;const it=S.items.find(i=>i.id===m.item);if(!it)return false;const sy=String(it.system||'').toLowerCase();return off.some(l=>String(l.n).toLowerCase()===sy||String(SYS[l.id]||'').toLowerCase()===sy)};
document.addEventListener('change',ev=>{const t=ev.target;if(!t.dataset)return;const d=D();
 if(t.dataset.lyv!==undefined){const l=d.ly.find(x=>x.id===t.dataset.lyv);if(l){l.on=t.checked;if(!t.checked)C.sel.forEach(id=>{const x=d.ents.find(y=>y.id===id);if(x&&x.ly===l.id)C.sel.delete(id)})}}
 else if(t.dataset.lyc!==undefined){const l=d.ly.find(x=>x.id===t.dataset.lyc);if(l)l.c=t.value}
 else if(t.dataset.lyn!==undefined){const l=d.ly.find(x=>x.id===t.dataset.lyn);if(l&&t.value.trim())l.n=t.value.trim()}
 else return;save();C.lsig='';lyPanel();bar();draw()});
document.addEventListener('click',ev=>{const t=ev.target.closest('[data-lya],[data-lyx],[data-lyall]');if(!t)return;const d=D();
 if(t.dataset.lya!==undefined){const id='L'+uid(),cs=['#0f766e','#b45309','#be185d','#4d7c0f','#1e40af'];d.ly.push({id,n:'Layer '+(d.ly.length+1),c:cs[d.ly.length%cs.length],on:true});d.cur=id}
 else if(t.dataset.lyx!==undefined){if(d.ents.some(x=>x.ly===t.dataset.lyx))return;d.ly=d.ly.filter(l=>l.id!==t.dataset.lyx);if(d.cur===t.dataset.lyx)d.cur=d.ly[0].id}
 else d.ly.forEach(l=>l.on=true);
 save();C.lsig='';lyPanel();bar();draw();if(t.dataset.lya!==undefined){const L=$$('cadLy'),ins=L&&L.querySelectorAll('[data-lyn]');if(ins&&ins.length){const f=ins[ins.length-1];f.focus();f.select()}}});
/* ---------- DXF export / import ---------- */
function Rec(){const out=[];let M=[1,0,0,1,0,0],stack=[],path=[],cur=null;const self={font:'12px system-ui',textAlign:'left',textBaseline:'alphabetic',lineWidth:1,strokeStyle:'#000',fillStyle:'#000',globalAlpha:1,lineCap:'',lineJoin:'',ly:''};
 const tp=(x,y)=>({x:M[0]*x+M[2]*y+M[4],y:M[1]*x+M[3]*y+M[5]}),sc=()=>Math.hypot(M[0],M[1]),ang=()=>Math.atan2(M[1],M[0]),fpx=()=>parseFloat((String(self.font).match(/([\d.]+)px/)||[0,12])[1]);
 let last=null;
 Object.assign(self,{save(){stack.push(M.slice())},restore(){if(stack.length)M=stack.pop()},translate(x,y){M[4]+=M[0]*x+M[2]*y;M[5]+=M[1]*x+M[3]*y},
  rotate(a){const c=Math.cos(a),s=Math.sin(a),a0=M[0],b0=M[1],c0=M[2],d0=M[3];M[0]=a0*c+c0*s;M[1]=b0*c+d0*s;M[2]=-a0*s+c0*c;M[3]=-b0*s+d0*c},scale(x,y){M[0]*=x;M[1]*=x;M[2]*=y;M[3]*=y},setTransform(a,b,c,d,e,f){M=[a,b,c,d,e,f]},setLineDash(){},clearRect(){},
  beginPath(){path=[];cur=null},moveTo(x,y){cur=[tp(x,y)];last={x,y};path.push({t:'p',pts:cur})},lineTo(x,y){if(!cur){self.moveTo(x,y);return}cur.push(tp(x,y));last={x,y}},closePath(){if(cur&&cur.length){cur.closed=true;cur=null}},
  rect(x,y,w,h){self.moveTo(x,y);self.lineTo(x+w,y);self.lineTo(x+w,y+h);self.lineTo(x,y+h);self.closePath()},
  arc(cx,cy,r,a0,a1,acw){const A=ang(),full=Math.abs(a1-a0)>=T2-1e-6;path.push({t:'a',c:tp(cx,cy),r:r*sc(),a0:a0+A,a1:a1+A,acw:!!acw,full});cur=[tp(cx+r*Math.cos(a1),cy+r*Math.sin(a1))];path.push({t:'p',pts:cur});last={x:cx+r*Math.cos(a1),y:cy+r*Math.sin(a1)}},
  ellipse(cx,cy,rx,ry,ro,a0,a1,acw){let sw=a1-a0;if(acw&&sw>0)sw-=T2;if(!acw&&sw<0)sw+=T2;const n=48;for(let i=0;i<=n;i++){const t=a0+sw*i/n,ex=rx*Math.cos(t),ey=ry*Math.sin(t),x=cx+ex*Math.cos(ro)-ey*Math.sin(ro),y=cy+ex*Math.sin(ro)+ey*Math.cos(ro);i?self.lineTo(x,y):(cur?self.lineTo(x,y):self.moveTo(x,y))}},
  arcTo(x1,y1){self.lineTo(x1,y1)},quadraticCurveTo(qx,qy,x,y){const s0=last||{x:qx,y:qy};for(let i=1;i<=8;i++){const t=i/8,u=1-t;self.lineTo(u*u*s0.x+2*u*t*qx+t*t*x,u*u*s0.y+2*u*t*qy+t*t*y)}},
  bezierCurveTo(c1x,c1y,c2x,c2y,x,y){const s0=last||{x:c1x,y:c1y};for(let i=1;i<=10;i++){const t=i/10,u=1-t;self.lineTo(u*u*u*s0.x+3*u*u*t*c1x+3*u*t*t*c2x+t*t*t*x,u*u*u*s0.y+3*u*u*t*c1y+3*u*t*t*c2y+t*t*t*y)}},
  stroke(){emit()},fill(){emit()},fillRect(x,y,w,h){self.beginPath();self.rect(x,y,w,h);emit()},strokeRect(x,y,w,h){self.beginPath();self.rect(x,y,w,h);emit()},
  fillText(t,x,y){out.push({k:'text',p:tp(x,y),s:String(t),h:fpx()*sc(),rot:ang(),al:self.textAlign,bl:self.textBaseline,ly:self.ly})},strokeText(){},measureText(t){return{width:String(t).length*fpx()*.55}}});
 function emit(){path.forEach(q=>{if(q.done)return;q.done=1;if(q.t==='p'){if(q.pts.length>1)out.push({k:'pl',pts:q.pts.slice(),closed:!!q.pts.closed,ly:self.ly})}else out.push(Object.assign({k:'a0',ly:self.ly},q))})}
 self.out=out;return self}
const ACI=[[1,255,0,0],[2,255,255,0],[3,0,255,0],[4,0,255,255],[5,0,0,255],[6,255,0,255],[7,0,0,0],[8,128,128,128],[9,192,192,192],[30,255,127,0],[200,191,0,255],[150,0,127,255],[94,0,127,0],[12,165,0,0],[250,51,51,51]];
function aci(hex){const h=String(hex||'#000').replace('#',''),r=parseInt(h.slice(0,2),16)||0,g=parseInt(h.slice(2,4),16)||0,b=parseInt(h.slice(4,6),16)||0;let best=7,bd=1e9;ACI.forEach(([n,R,G,B])=>{const d=(R-r)**2+(G-g)**2+(B-b)**2;if(d<bd){bd=d;best=n}});return best}
function dark(h){const r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16),L=(.299*r+.587*g+.114*b)/255;if(L<.6)return h;const f=.55;return'#'+[r,g,b].map(v=>Math.round(v*f).toString(16).padStart(2,'0')).join('')}
function aciHex(n){const f=ACI.find(a=>a[0]===n);if(f)return'#'+[f[1],f[2],f[3]].map(v=>v.toString(16).padStart(2,'0')).join('');const P=['#ff0000','#ffff00','#00ff00','#00ffff','#0000ff','#ff00ff','#222222'];return P[(Math.abs(n)-1)%7]||'#555555'}
const lname=n=>String(n||'0').replace(/[<>\/\\":;?*|=,`]/g,'_').slice(0,60)||'0';
function dxfOut(incCad,incTk){const k=ppf(),u=k?12/k:1,X=x=>+(x*u).toFixed(4),Y=y=>+(-y*u).toFixed(4),d=D(),L=[],lay={},z0=S.zoom;const g=(c,v)=>{L.push(c,v)};
 const R=Rec();S.zoom=1;try{
  if(incCad)ents().filter(x=>vis(x)&&lyr(x.ly).plot!==false).forEach(x=>{const l=lyr(x.ly);R.ly=lname(l.n);lay[R.ly]=l.c;drawEnt(R,x,l.c,1,false)});
  if(incTk)S.meas.filter(m=>m.page===S.page&&!m.cad&&!(window.cadHid&&cadHid(m))).forEach(m=>{const it=S.items.find(i=>i.id===m.item);if(!it)return;R.ly=lname('TAKEOFF '+(it.system||'Other'));lay[R.ly]=it.color;
   if(m.type==='count')m.pts.forEach(p=>{R.beginPath();R.arc(p.x,p.y,6,0,T2);R.stroke()});else{R.beginPath();m.pts.forEach((p,i)=>i?R.lineTo(p.x,p.y):R.moveTo(p.x,p.y));if(m.type==='area')R.closePath();R.stroke()}});
 }finally{S.zoom=z0}
 g(0,'SECTION');g(2,'HEADER');g(9,'$ACADVER');g(1,'AC1009');g(9,'$INSUNITS');g(70,k?1:0);g(0,'ENDSEC');
 g(0,'SECTION');g(2,'TABLES');g(0,'TABLE');g(2,'LAYER');g(70,Object.keys(lay).length+1);
 [['0','#000000']].concat(Object.entries(lay)).forEach(([n,c])=>{g(0,'LAYER');g(2,n);g(70,0);g(62,aci(c));g(6,'CONTINUOUS')});g(0,'ENDTAB');g(0,'ENDSEC');
 g(0,'SECTION');g(2,'ENTITIES');let n=0;
 R.out.forEach(o=>{const ly=o.ly||'0';n++;
  if(o.k==='pl'){if(o.pts.length===2&&!o.closed){g(0,'LINE');g(8,ly);g(10,X(o.pts[0].x));g(20,Y(o.pts[0].y));g(30,0);g(11,X(o.pts[1].x));g(21,Y(o.pts[1].y));g(31,0);return}
   g(0,'POLYLINE');g(8,ly);g(66,1);g(10,0);g(20,0);g(30,0);g(70,o.closed?1:0);o.pts.forEach(p=>{g(0,'VERTEX');g(8,ly);g(10,X(p.x));g(20,Y(p.y));g(30,0)});g(0,'SEQEND');g(8,ly);return}
  if(o.k==='a0'){if(o.full){g(0,'CIRCLE');g(8,ly);g(10,X(o.c.x));g(20,Y(o.c.y));g(30,0);g(40,+(o.r*u).toFixed(4));return}
   const dg=v=>+((-v*180/Math.PI)%360+360)%360;let s0,s1;if(o.acw){s0=dg(o.a0);s1=dg(o.a1)}else{s0=dg(o.a1);s1=dg(o.a0)}g(0,'ARC');g(8,ly);g(10,X(o.c.x));g(20,Y(o.c.y));g(30,0);g(40,+(o.r*u).toFixed(4));g(50,+s0.toFixed(4));g(51,+s1.toFixed(4));return}
  if(o.k==='text'){const ha={center:1,right:2,end:2}[o.al]||0,va={bottom:1,middle:2,top:3,hanging:3}[o.bl]||0;g(0,'TEXT');g(8,ly);g(10,X(o.p.x));g(20,Y(o.p.y));g(30,0);g(40,+(o.h*u*.72).toFixed(4));g(1,o.s.replace(/[\r\n]+/g,' '));g(50,+((-o.rot*180/Math.PI)%360).toFixed(3));if(ha||va){g(72,ha);g(11,X(o.p.x));g(21,Y(o.p.y));g(31,0);g(73,va)}}});
 g(0,'ENDSEC');g(0,'EOF');return{txt:L.join('\r\n')+'\r\n',n,inch:!!k}}
async function dxfExport(){const tk=$$('dxTk'),r=dxfOut(true,tk?tk.checked:true);if(!r.n){msg('Nothing on this page to export yet.',true);return}
 const nm=safeName((S.formName||'Drawing')+' p'+S.page)+'.dxf',ok=await dlSave(nm,r.txt);msg(ok?'Saved '+e(nm)+' ('+r.n+' items, '+(r.inch?'real size in inches':'no scale set, so it is not to scale')+').':'Download is not available here.',!ok)}
/* import */
function dxfPairs(txt){const L=txt.split(/\r?\n/),o=[];for(let i=0;i+1<L.length;i+=2){const c=parseInt(L[i].trim(),10);if(isNaN(c))return null;o.push([c,L[i+1].replace(/\s+$/,'')])}return o}
function dxfRead(txt){const P=dxfPairs(txt);if(!P)throw new Error('This file is not a text DXF. In your CAD program, save it as DXF (ASCII), not binary.');
 const R={units:1,layers:{},blocks:{},ents:[]};let i=0;const N=P.length;
 const readEnt=()=>{const e0={type:P[i][1],g:[]};i++;while(i<N&&P[i][0]!==0){e0.g.push(P[i]);i++}return e0};
 while(i<N){const [c,v]=P[i];if(c===0&&v==='SECTION'){const nm=P[i+1]&&P[i+1][1];i+=2;
   if(nm==='HEADER'){while(i<N&&!(P[i][0]===0&&P[i][1]==='ENDSEC')){if(P[i][0]===9&&P[i][1]==='$INSUNITS'&&P[i+1])R.units=+P[i+1][1];i++}}
   else if(nm==='TABLES'){while(i<N&&!(P[i][0]===0&&P[i][1]==='ENDSEC')){if(P[i][0]===0&&P[i][1]==='LAYER'){const t=readEnt();let n='',col=7,fl=0;t.g.forEach(([a,b])=>{if(a===2)n=b;if(a===62)col=+b;if(a===70)fl=+b});if(n)R.layers[n]={c:Math.abs(col)||7,off:col<0||(fl&1)}}else i++}}
   else if(nm==='BLOCKS'){while(i<N&&!(P[i][0]===0&&P[i][1]==='ENDSEC')){if(P[i][0]===0&&P[i][1]==='BLOCK'){const b=readEnt();let n='',bx=0,by=0;b.g.forEach(([a,v2])=>{if(a===2)n=v2;if(a===10)bx=+v2;if(a===20)by=+v2});const list=[];while(i<N&&!(P[i][0]===0&&P[i][1]==='ENDBLK')){if(P[i][0]===0)list.push(readEnt());else i++}R.blocks[n]={bx,by,list}}else i++}}
   else if(nm==='ENTITIES'){while(i<N&&!(P[i][0]===0&&P[i][1]==='ENDSEC')){if(P[i][0]===0)R.ents.push(readEnt());else i++}}
   else{while(i<N&&!(P[i][0]===0&&P[i][1]==='ENDSEC'))i++}}
  i++}
 return R}
const mul=(A,B)=>[A[0]*B[0]+A[2]*B[1],A[1]*B[0]+A[3]*B[1],A[0]*B[2]+A[2]*B[3],A[1]*B[2]+A[3]*B[3],A[0]*B[4]+A[2]*B[5]+A[4],A[1]*B[4]+A[3]*B[5]+A[5]];
function dxfGeo(R,max){const out=[];let over=false;
 const walk=(list,M,depth,lyIn)=>{let pend=null;for(const E of list){if(out.length>=max){over=true;return}const G={},GL=[];E.g.forEach(([c,v])=>{GL.push([c,v]);if(!(c in G))G[c]=v});
   const ly=(G[8]==null||G[8]==='0')&&lyIn?lyIn:(G[8]||'0'),num=c=>+(G[c]||0),T=(x,y)=>({x:M[0]*x+M[2]*y+M[4],y:M[1]*x+M[3]*y+M[5]}),ocs=num(230)<0?mul(M,[-1,0,0,1,0,0]):M,TO=(x,y)=>({x:ocs[0]*x+ocs[2]*y+ocs[4],y:ocs[1]*x+ocs[3]*y+ocs[5]});
   const t=E.type;
   if(t==='POLYLINE'){pend={ly,pts:[],closed:num(70)&1,ocs};continue}
   if(t==='VERTEX'&&pend){if(!(num(70)&16))pend.pts.push({x:num(10),y:num(20),b:num(42)});continue}
   if(t==='SEQEND'&&pend){addPl(pend.pts,pend.closed,pend.ly,(x,y)=>({x:pend.ocs[0]*x+pend.ocs[2]*y+pend.ocs[4],y:pend.ocs[1]*x+pend.ocs[3]*y+pend.ocs[5]}));pend=null;continue}
   if(t==='LINE'){out.push({k:'line',a:T(num(10),num(20)),b:T(num(11),num(21)),ly});continue}
   if(t==='LWPOLYLINE'){const pts=[];let cur=null;GL.forEach(([c,v])=>{if(c===10){cur={x:+v,y:0,b:0};pts.push(cur)}else if(c===20&&cur)cur.y=+v;else if(c===42&&cur)cur.b=+v});addPl(pts,num(70)&1,ly,TO);continue}
   if(t==='CIRCLE'||t==='ARC'){const cx=num(10),cy=num(20),r=num(40);if(!(r>0))continue;const s=Math.hypot(ocs[0],ocs[1]),s2=Math.hypot(ocs[2],ocs[3]);
    if(t==='CIRCLE'&&Math.abs(s-s2)<1e-6*Math.max(s,1)){const c=TO(cx,cy);out.push({k:'circ',c,r:r*s,ly});continue}
    let a0=t==='ARC'?num(50):0,a1=t==='ARC'?num(51):360;if(t==='CIRCLE'){const pp=[];for(let k=0;k<=48;k++){const a=k/48*T2;pp.push(TO(cx+r*Math.cos(a),cy+r*Math.sin(a)))}out.push({k:'pl',pts:pp,closed:true,ly});continue}
    let sw=((a1-a0)%360+360)%360;if(sw===0)sw=360;const pt=a=>TO(cx+r*Math.cos(a*Math.PI/180),cy+r*Math.sin(a*Math.PI/180));out.push({k:'arc',a:pt(a0),b:pt(a0+sw),m:pt(a0+sw/2),ly});continue}
   if(t==='ELLIPSE'){const cx=num(10),cy=num(20),mx=num(11),my=num(21),ra=num(40)||1,s0=num(41),s1=G[42]!=null?num(42):T2;let sw=s1-s0;if(sw<=0)sw+=T2;const pp=[];for(let k=0;k<=48;k++){const tt=s0+sw*k/48,ex=Math.cos(tt),ey=Math.sin(tt)*ra;pp.push(TO(cx+mx*ex-my*ey,cy+my*ex+mx*ey))}out.push({k:'pl',pts:pp,closed:sw>=T2-1e-6,ly});continue}
   if(t==='SPLINE'){const fit=[],ctl=[];let cf=null,cc=null;GL.forEach(([c,v])=>{if(c===11){cf={x:+v,y:0};fit.push(cf)}else if(c===21&&cf)cf.y=+v;else if(c===10){cc={x:+v,y:0};ctl.push(cc)}else if(c===20&&cc)cc.y=+v});const src=fit.length>1?fit:ctl;if(src.length>1)out.push({k:'pl',pts:src.map(p=>T(p.x,p.y)),closed:false,ly});continue}
   if(t==='TEXT'||t==='MTEXT'||t==='ATTRIB'){let s='';if(t==='MTEXT'){GL.forEach(([c,v])=>{if(c===3||c===1)s+=v});s=s.replace(/\\P/g,'\n').replace(/\\[A-Za-z][^;\\]*;/g,'').replace(/[{}]/g,'').replace(/\\~/g,' ')}else s=String(G[1]||'');s=s.replace(/%%[cC]/g,'Ø').replace(/%%[dD]/g,'°').replace(/%%[pP]/g,'±').replace(/%%[uUoO]/g,'');if(!s.trim())continue;
    const h=num(40)||1,ha=num(72),va=num(73),useA=t!=='MTEXT'&&(ha||va)&&G[11]!=null,p=useA?TO(num(11),num(21)):TO(num(10),num(20));let rot=num(50)*Math.PI/180;if(t==='MTEXT'&&G[11]!=null&&G[50]==null)rot=Math.atan2(num(21),num(11));
    const sc=Math.hypot(ocs[0],ocs[1]),ra=Math.atan2(ocs[1],ocs[0]);const ap=t==='MTEXT'?num(71):0;
    out.push({k:'text',p,s,h:h*sc/.72,rot:rot+ra,al:t==='MTEXT'?(['left','left','center','right'][((ap-1)%3)+1]||'left'):(['left','center','right','left','center','left'][ha]||'left'),bl:t==='MTEXT'?(ap<=3?'top':ap<=6?'middle':'bottom'):(['alphabetic','bottom','middle','top'][va]||'alphabetic'),ly});continue}
   if(t==='INSERT'||t==='DIMENSION'){const b=R.blocks[G[2]];if(!b||depth>8)continue;let I;if(t==='DIMENSION')I=M;else{const sx=G[41]!=null?num(41):1,sy=G[42]!=null?num(42):1,ro=num(50)*Math.PI/180,co=Math.cos(ro),si=Math.sin(ro);I=mul(ocs,mul([co,si,-si,co,num(10),num(20)],[sx,0,0,sy,-b.bx*sx,-b.by*sy]))}walk(b.list,I,depth+1,ly);continue}}};
 function addPl(pts,closed,ly,TF){if(pts.length<2)return;const o=[];const n=pts.length;for(let j=0;j<n;j++){const p=pts[j];o.push(TF(p.x,p.y));const q=pts[(j+1)%n];if(j===n-1&&!closed)break;if(p.b){const th=4*Math.atan(p.b),dx=q.x-p.x,dy=q.y-p.y,ch=Math.hypot(dx,dy);if(ch>0){const r=ch/(2*Math.sin(th/2)),mx=(p.x+q.x)/2,my=(p.y+q.y)/2,hh=r*Math.cos(th/2),cx=mx-dy/ch*hh,cy=my+dx/ch*hh,a0=Math.atan2(p.y-cy,p.x-cx);for(let k=1;k<12;k++){const a=a0+th*k/12;o.push(TF(cx+Math.abs(r)*Math.cos(a)*Math.sign(r),cy+Math.abs(r)*Math.sin(a)*Math.sign(r)))}}}}
  if(o.length===2&&!closed)out.push({k:'line',a:o[0],b:o[1],ly});else out.push({k:'pl',pts:o,closed:!!closed,ly})}
 walk(R.ents,[1,0,0,1,0,0],0,null);return{out,over}}
async function dxfImport(f){if(/\.dwg$/i.test(f.name)){msg('DWG files cannot be opened here. Ask for a DXF or PDF, or turn the DWG into a DXF with a free converter on a computer (for example ODA File Converter), then import the DXF.',true);return}
 const k=ppf();if(!k){msg('Set the scale for this page first, so the drawing comes in at the right size.',true);return}
 msg('Reading '+e(f.name)+'…');let R;try{R=dxfRead(await f.text())}catch(x){msg(e(x.message||'Could not read that file.'),true);return}
 const fpu={1:1/12,2:1,4:1/304.8,5:1/30.48,6:3.28084,0:1/12}[R.units]||1/12,s=k*fpu;const G=dxfGeo(R,30000);if(!G.out.length){msg('No lines or text found in that DXF.',true);return}
 let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;const ext=p=>{if(!isFinite(p.x)||!isFinite(p.y))return;x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)};G.out.forEach(o=>{['a','b','m','c','p'].forEach(q=>{if(o[q])ext(o[q])});if(o.pts)o.pts.forEach(ext)});
 const vw=$$('view'),vx=vw?(vw.scrollLeft+vw.clientWidth/2-12)/S.zoom:S.base.w/2,vy=vw?(vw.scrollTop+vw.clientHeight/2-12)/S.zoom:S.base.h/2,cx=(x0+x1)/2,cy=(y0+y1)/2;
 const tf=p=>({x:vx+(p.x-cx)*s,y:vy-(p.y-cy)*s});snapshot();const d=D(),lmap={};C.sel.clear();
 const lyFor=n=>{if(lmap[n])return lmap[n];let l=d.ly.find(q=>q.n===n);if(!l){if(d.ly.length>=60){l=lyr('other');lmap[n]=l.id;return l.id}const L0=R.layers[n]||{c:7};l={id:'X'+uid(),n,c:dark(aciHex(L0.c)),on:!L0.off};d.ly.push(l)}lmap[n]=l.id;return l.id};
 G.out.forEach(o=>{const x=JSON.parse(JSON.stringify(o));['a','b','m','c','p'].forEach(q=>{if(x[q])x[q]=tf(x[q])});if(x.pts)x.pts=x.pts.map(tf);if(x.r)x.r*=s;if(x.h)x.h*=s;if(x.rot)x.rot=-x.rot;x.ly=lyFor(o.ly||'0');x.imp=1;x.id=uid();x.pg=S.page;d.ents.push(x);C.sel.add(x.id)});
 save();C.lsig='';if(!C.on)on();C.t='select';C.op=null;bar();draw();
 msg('Imported '+G.out.length+' items from '+e(f.name)+(G.over?' (stopped at 30,000; the rest was left out)':'')+'. It is picked now: tap <b>Move</b> to put it in place, or Turn it.')}
document.addEventListener('click',ev=>{if(ev.target.closest('[data-dxo]')){dxfExport();return}});
document.addEventListener('change',ev=>{if(ev.target.id==='dxIn'){const f=ev.target.files[0];ev.target.value='';if(f)dxfImport(f)}});
/* toolbar */
function bar(){let b=$$('cadBar');const btn=document.getElementById('cadB');if(btn)btn.classList.toggle('on',C.on);if(!C.on){if(b)b.remove();return}
 if(!b){b=document.createElement('div');b.id='cadBar';document.body.appendChild(b);
  b.addEventListener('click',ev=>{const x=ev.target.closest('button');if(!x)return;const a=x.dataset.cd;
   if(x.dataset.ct){C.t=x.dataset.ct;C.p=[];C.op=null;if((C.t==='dim'||C.t==='text')&&D().ly.some(l=>l.id==='notes'&&l.on!==false))D().cur='notes';if(C.t!=='select')C.sel.clear();info();bar();draw();return}
   if(x.dataset.cs){const sn=D().sn;sn[x.dataset.cs]=sn[x.dataset.cs]?0:1;save();bar();draw();return}
   if(a==='done'){if(C.p.length)stop();off();return}if(a==='undo'){cadUndo();return}if(a==='redo'){cadRedo();return}if(a==='del'){delSel();return}if(a==='stop'){stop();return}if(a==='go'){typed();return}if(a==='clr'){C.sel.clear();bar();draw();return}
   if(x.dataset.cop){const k=x.dataset.cop;if(C.op&&C.op.k===k){C.op=null}else{C.op={k,orig:[...C.sel]};if(k!=='box'&&!C.sel.size){C.op=null;msg('Pick something first.',true)}}info();bar();draw();return}
   if(x.dataset.crq){if(C.op&&C.op.base){opRot(C.op.base,+x.dataset.crq);C.op=null;bar();draw();msg('Turned.')}return}
   if(a==='opx'){C.op=null;info();bar();draw();return}
   if(a==='all'){ents().filter(x=>vis(x)&&!lk(x)).forEach(x=>C.sel.add(x.id));msg(C.sel.size+' picked.');bar();draw();return}
   if(a==='sympick'){symDlg();return}if(a==='symsm'||a==='symbg'){C.ssz=Math.max(3,Math.min(400,Math.round((C.ssz||14)*(a==='symbg'?1.2:1/1.2)*10)/10));bar();draw();return}if(a==='symrot'){C.rot=((C.rot||0)+Math.PI/2)%T2;bar();draw();return}
   if(window.cadAct&&cadAct(a,x))return});
  b.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.cl!==undefined){D().cur=t.value;save();bar();draw()}if(t.dataset.cg!==undefined){D().grid=+t.value;D().sn.grid=1;save();bar();draw()}if(t.dataset.cpa!==undefined){D().sn.pa=+t.value;D().sn.ortho=1;save();bar();draw()}if(t.dataset.csi!==undefined){C.symItem=t.value}
   if(t.dataset.cmv!==undefined&&t.value){snapshot();D().ents.forEach(x=>{if(C.sel.has(x.id))x.ly=t.value});const l=lyr(t.value);if(l.on===false)l.on=true;save();C.lsig='';msg('Moved '+C.sel.size+' to '+e(l.n)+'.');bar();draw();return}
   if(t.dataset.ctz!==undefined){C.tsz=+t.value;draw()}if(t.id==='cdTx')C.tx=t.value;if(t.dataset.cte!==undefined){const x=D().ents.find(y=>C.sel.has(y.id));if(x&&x.k==='text'&&t.value.trim()){snapshot();x.s=t.value;save();draw()}}
   if(t.dataset.chr){const f=t.dataset.chr;C.hr[f]=t.value;if(f==='ck'){const n=hrCk(C.hr).length;if(n){C.hr.h=n;C.hr.n=n;bar()}}draw()}if(window.cadChg)cadChg(t)});
  b.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&(ev.target.id==='cdA'||ev.target.id==='cdB')){ev.preventDefault();typed()}});}
 const d=D(),last=C.p[C.p.length-1],keep=id=>{const el=$$(id);return el?e(el.value):''};
 const typ=last&&['line','rect','circ'].includes(C.t)?'<span class="cdty">'+(C.t==='line'?'<label>Length<input id="cdA" inputmode="decimal" placeholder="12\' 6&quot;" value="'+keep('cdA')+'"></label><label>Angle<input id="cdB" inputmode="decimal" placeholder="°" style="width:64px" value="'+keep('cdB')+'"></label>':C.t==='rect'?'<label>Width<input id="cdA" inputmode="decimal" placeholder="10\'" value="'+keep('cdA')+'"></label><label>Height<input id="cdB" inputmode="decimal" placeholder="8\'" value="'+keep('cdB')+'"></label>':'<label>Radius<input id="cdA" inputmode="decimal" placeholder="3\'" value="'+keep('cdA')+'"></label>')+'<button data-cd="go" class="on">Place</button></span>':'';
 const cnt=S.items.filter(i=>i.type==='count');const symUI=C.t==='sym'?'<span class="cdty"><button data-cd="sympick" class="cdsym"><canvas width="64" height="64"></canvas><span>'+e(symName(C.sym))+'</span></button><label>Counts as<select data-csi><option value="">'+e(symName(C.sym))+' (auto)</option>'+cnt.map(i=>'<option value="'+e(i.id)+'"'+(C.symItem===i.id?' selected':'')+'>'+e(i.name)+'</option>').join('')+'<option value="none"'+(C.symItem==='none'?' selected':'')+'>Do not count</option></select></label><button data-cd="symrot">⟳ Turn 90° (now '+(Math.round((C.rot||0)*180/Math.PI)%360)+'°)</button><span class="sub">Size</span><button data-cd="symsm" aria-label="Smaller symbol">−</button><b>'+Math.round(C.ssz||14)+'</b><button data-cd="symbg" aria-label="Bigger symbol">+</button></span>':'';
 const H=C.hr,lin=S.items.filter(i=>i.type==='linear'||i.type==='route'),num=(f,v,w)=>'<input data-chr="'+f+'" value="'+e(v)+'" inputmode="numeric" style="width:'+(w||52)+'px">';
 const hrUI=C.t==='hr'?'<span class="cdty"><label>Panel<input data-chr="pn" value="'+e(H.pn)+'" placeholder="LP1" style="width:70px"></label><label>Circuits<input data-chr="ck" value="'+e(H.ck)+'" placeholder="1,3" style="width:80px"></label><label>Hot'+num('h',H.h)+'</label><label>Neutral'+num('n',H.n)+'</label><label>Ground'+num('g',H.g)+'</label><label>Wire<select data-chr="ws">'+['14','12','10','8','6'].map(v=>'<option'+(H.ws===v?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
  '<label>Item<select data-chr="item"><option value="">Homerun (auto)</option>'+lin.map(i=>'<option value="'+e(i.id)+'"'+(H.item===i.id?' selected':'')+'>'+e(i.name)+'</option>').join('')+'</select></label>'+(last?'<button data-cd="stop" class="on">Finish homerun</button>':'')+'</span>':'';
 const txUI=C.t==='text'?'<span class="cdty"><label>Text<input id="cdTx" value="'+e(C.tx)+'" placeholder="e.g. EXISTING PANEL" style="width:220px"></label><label>Size<select data-ctz>'+[[12,'Small'],[16,'Medium'],[22,'Large'],[30,'Extra large']].map(([v,n])=>'<option value="'+v+'"'+(+C.tsz===v?' selected':'')+'>'+n+'</option>').join('')+'</select></label></span>':'';
 const one=C.sel.size===1?D().ents.find(x=>C.sel.has(x.id)):null,edUI=one&&one.k==='text'?'<span class="cdty"><label>Edit text<input data-cte value="'+e(one.s)+'" style="width:220px"></label></span>':'';
 const O=C.op,ob=(k,n)=>'<button data-cop="'+k+'" class="'+(O&&O.k===k?'on':'')+'">'+n+'</button>';
 let opUI='';if(C.t==='select'){opUI='<span class="cdty">'+ob('box','Box pick')+'<button data-cd="all">Pick all</button>'+(C.sel.size?ob('move','Move')+ob('copy','Copy')+ob('rot','Turn')+ob('arr','Array')+'<select data-cmv aria-label="Put on layer"><option value="">Put on layer…</option>'+d.ly.map(l=>'<option value="'+e(l.id)+'">'+e(l.n)+'</option>').join('')+'</select>':'')+(O?'<button data-cd="opx">Stop</button>':'')+'</span>';
  if(O&&(O.k==='move'||O.k==='copy')&&O.base)opUI+='<span class="cdty"><label>Distance<input id="cdA" inputmode="decimal" placeholder="10\'"></label><label>Angle<input id="cdB" inputmode="decimal" placeholder="°" style="width:64px"></label><button data-cd="go" class="on">'+(O.k==='move'?'Move':'Copy')+'</button></span>';
  if(O&&O.k==='rot'&&O.base)opUI+='<span class="cdty">'+[90,180,270].map(a=>'<button data-crq="'+a+'">'+a+'°</button>').join('')+'<label>Angle<input id="cdA" inputmode="decimal" placeholder="45" style="width:70px"></label><button data-cd="go" class="on">Turn</button></span>';
  if(O&&O.k==='arr'){const V=O.v||{};opUI+='<span class="cdty"><label>Rows<input id="cdR" inputmode="numeric" value="'+e(V.r||2)+'" style="width:56px"></label><label>Row spacing<input id="cdRy" placeholder="10\'" value="'+e(V.dy||'')+'"></label><label>Columns<input id="cdC" inputmode="numeric" value="'+e(V.c||1)+'" style="width:56px"></label><label>Column spacing<input id="cdCx" placeholder="10\'" value="'+e(V.dx||'')+'"></label><button data-cd="go" class="on">Make copies</button></span><span class="sub">Rows go down, columns go right. Use a minus sign for up or left.</span>'}}
 const extra=(window.cadBarExtra?cadBarExtra(C):'')+edUI;
 b.innerHTML='<div class="cdrow"><span class="seg">'+TOOLS.concat(window.CAD_TOOLS||[]).map(([t,n])=>'<button data-ct="'+t+'" class="'+(C.t===t?'on':'')+'">'+n+'</button>').join('')+'</span>'+
  '<label class="cdl">Layer<select data-cl>'+d.ly.map(l=>'<option value="'+e(l.id)+'"'+(l.id===d.cur?' selected':'')+'>'+e(l.n)+(l.on===false?' (hidden)':'')+'</option>').join('')+'</select></label><span class="cddot" style="background:'+lyr(d.cur).c+'"></span>'+
  '<span style="flex:1"></span>'+(C.sel.size?'<b>'+C.sel.size+' picked</b><button data-cd="clr">Clear</button><button data-cd="del">Delete</button>':'')+'<button data-cd="undo">Undo</button><button data-cd="redo">Redo</button><button data-cd="done" class="on">Done</button></div>'+
  (extra&&C.sel.size&&C.t==='select'?'<div class="cdrow">'+extra+'</div>':'')+
  '<div class="cdrow"><span class="sub">Snap to</span>'+[['end','Ends'],['mid','Middles'],['int','Crossings']].map(([k,n])=>'<button data-cs="'+k+'" class="'+(d.sn[k]?'on':'')+'">'+n+'</button>').join('')+
  '<button data-cs="grid" class="'+(d.sn.grid?'on':'')+'">Grid</button><select data-cg aria-label="Grid size">'+GRIDS.map(([v,n])=>'<option value="'+v+'"'+(Math.abs(+v-d.grid)<1e-4?' selected':'')+'>'+n+'</option>').join('')+'</select>'+
  '<button data-cs="ortho" class="'+(d.sn.ortho?'on':'')+'" title="Lock to angle steps">Straight</button><select data-cpa aria-label="Angle step">'+[90,45,30,15,5].map(v=>'<option value="'+v+'"'+((+d.sn.pa||45)===v?' selected':'')+'>every '+v+'°</option>').join('')+'</select><button data-cs="perp" class="'+(d.sn.perp?'on':'')+'">Square to</button><button data-cs="par" class="'+(d.sn.par?'on':'')+'">Parallel</button><button data-cs="guide" class="'+(d.sn.guide?'on':'')+'">Line up</button>'+(C.t==='line'&&last?'<button data-cd="stop">Stop line</button>':'')+typ+symUI+hrUI+txUI+'</div>'+(opUI?'<div class="cdrow">'+opUI+'</div>':'')+(window.cadBarRow?cadBarRow(C):'');
 const sc=b.querySelector('.cdsym canvas');if(sc&&typeof symPrev==='function')symPrev(sc,C.sym,lyr(d.cur).c)}
function symDlg(){let d=$$('cadSymDlg');if(!d){d=document.createElement('dialog');d.id='cadSymDlg';d.style.width='min(820px,96vw)';document.body.appendChild(d);
  d.addEventListener('click',ev=>{const b=ev.target.closest('[data-csk]');if(b){C.sym=b.dataset.csk;C.symItem='';d.close();bar();info();draw();return}if(ev.target.closest('[data-csx]'))d.close()})}
 d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center"><h2 style="margin:0">Pick a symbol to place</h2><button data-csx class="on" style="min-height:44px">Close</button></div><p class="sub">Each one you place is counted as a takeoff item.</p><div style="max-height:70vh;overflow:auto">'+
  (typeof MU_SYMG!=='undefined'?MU_SYMG:[]).map(([g,L])=>'<h3>'+e(g)+'</h3><div class="symGrid">'+L.map(([k,n])=>'<button data-csk="'+k+'" class="'+(k===C.sym?'on':'')+'"><canvas width="96" height="96"></canvas><span>'+e(n)+'</span></button>').join('')+'</div>').join('')+'</div>';
 d.querySelectorAll('[data-csk]').forEach(b=>{if(typeof symPrev==='function')symPrev(b.querySelector('canvas'),b.dataset.csk)});d.showModal()}
function on(){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}if(window.psAuto&&psAuto.end)psAuto.end();if(window.psInst&&psInst.IN.on){psInst.IN.on=false;psInst.bar()}C.on=true;C.p=[];C.hov=null;D();if(S.tool!=='pan')setTool('pan');bar();info();draw()}
function off(){C.on=false;C.p=[];C.hov=null;C.sel.clear();bar();draw();msg('Drawing saved with this page.')}
window.cadClick=function(ev){if(!C.on)return false;const last=C.p[C.p.length-1];const O=C.op,q=O&&O.k!=='box'?snap(ptr(ev),O.base&&(O.k==='move'||O.k==='copy')?O.base:null):C.shift&&C.t!=='select'?ptr(ev):(C.t==='select'?ptr(ev):snap(ptr(ev),(C.t==='line'||C.t==='rect'||C.t==='circ'||C.t==='hr'||(C.t==='dim'&&C.p.length===1))?last:null));place(q);return true};
ov.addEventListener('pointermove',ev=>{if(!C.on||ev.pointerType==='touch')return;if(C.t==='select'){if(!C.op)return;const O=C.op;C.hov=snap(ptr(ev),O.base&&(O.k==='move'||O.k==='copy')?O.base:null);info();(window.psFrame||draw)();return}const last=C.p[C.p.length-1];C.hov=snap(ptr(ev),(C.t==='line'||C.t==='rect'||C.t==='circ'||C.t==='hr'||(C.t==='dim'&&C.p.length===1))&&last?last:null);if(last)info();(window.psFrame||draw)()});
ov.addEventListener('pointerleave',()=>{if(C.on&&C.hov){C.hov=null;draw()}});
document.addEventListener('click',ev=>{if(ev.target.closest('#cadB')){C.on?off():on();return}
 if(C.on&&ev.target.closest('#undo')){ev.stopPropagation();ev.preventDefault();cadUndo();return}
 if(C.on&&ev.target.closest('#done')){ev.stopPropagation();ev.preventDefault();if(C.p.length)stop();else off();return}},true);
addEventListener('keydown',ev=>{if(ev.key==='Shift')C.shift=true;if(!C.on)return;const inp=ev.target.matches&&ev.target.matches('input,textarea,select');
 if((ev.ctrlKey||ev.metaKey)&&!inp&&(ev.key==='y'||ev.key==='Y'||((ev.key==='z'||ev.key==='Z')&&ev.shiftKey))){ev.preventDefault();ev.stopImmediatePropagation();cadRedo();return}
 if((ev.ctrlKey||ev.metaKey)&&ev.key==='z'&&!inp){ev.preventDefault();ev.stopImmediatePropagation();cadUndo();return}
 if(inp)return;
 if(ev.key==='Escape'){ev.stopImmediatePropagation();if(C.op){C.op=null;info();bar();draw()}else if(C.p.length)stop();else if(C.sel.size){C.sel.clear();bar();draw()}return}
 if(ev.key==='Enter'){ev.stopImmediatePropagation();if(C.p.length)stop();return}
 if((ev.key==='Delete'||ev.key==='Backspace')&&C.sel.size){ev.preventDefault();ev.stopImmediatePropagation();delSel();return}
 if(/^[0-9.]$/.test(ev.key)&&C.p.length&&$$('cdA')&&C.t!=='text'){ev.preventDefault();const f=$$('cdA');f.focus();f.value+=ev.key}},true);
addEventListener('keyup',ev=>{if(ev.key==='Shift')C.shift=false});
const st0=window.setTool;window.setTool=function(t){if(C.on&&t!=='pan'){C.on=false;C.p=[];C.sel.clear();bar()}return st0.apply(this,arguments)};
window.psCad={cadUndo,cadRedo,lk,ptsOf,xfEnt,delSel,typed,dimG,txW,rc,lyPanel:()=>{C.lsig='';lyPanel()},dxfOut,dxfRead,dxfGeo,dxfImport,Rec,opMove,opRot,opArray,opClick,selEnts,hrWires,hrTxt,hrFinish,syncSyms,symName,C,D,ents,lyr,vis,snap,snapPts,segsOf,distTo,hit,addEnt,snapshot,place,bar,info,on,off,arcG,cfi,mid,dst,path,drawEnt,stop};
})();
/* ===== end CAD ===== */
