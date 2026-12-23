/* ===== BIM and coordination tools for the 3D room (beta09g, test copy).
   Features found across CAD/BIM/coordination tools in general, written independently for Pullsheet:
   color conduit by a property (with a legend), see-through equipment, building grid lines with "near C/3"
   locations, saved views with a note, run tags on the drawing, find anything, change all runs like this one,
   and cable pulling tension + sidewall pressure from the run's real bends and rises.
   Pulling formulas are the public industry ones (straight: T2 = T1 + L*W*w*K; incline up/down: T2 = T1 + L*W*(sin a +/- w*K*cos a);
   bend: T2 = T1*e^(w*K*theta); sidewall: T/R (1 cable) or (3w-2)/3*T/R (3 cradled); weight correction
   w = 1 + 4/3*(d/(D-d))^2; conductor limit 0.008 lb/cmil copper). Hooks: psRunCol, psLabX, psMenuTop/X/Act, psWhere, psTag. ===== */
(function(){
const P=()=>window.ps3D,$$=id=>document.getElementById(id),LS='ps3d:bim';
const S={get by(){return localStorage.getItem(LS+':by')||''},set by(v){localStorage.setItem(LS+':by',v||'')},
 get xray(){return localStorage.getItem(LS+':xray')==='1'},set xray(v){localStorage.setItem(LS+':xray',v?'1':'0')},
 get tags(){return localStorage.getItem(LS+':tags')==='1'},set tags(v){localStorage.setItem(LS+':tags',v?'1':'0')}};
const esc=s=>P().esc(String(s==null?'':s));
const css=document.createElement('style');css.textContent=
 '#r3leg{position:absolute;right:12px;bottom:12px;z-index:5;background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px 12px;box-shadow:0 4px 14px rgba(0,0,0,.12);font:600 14px/1.5 system-ui;color:#1d252c;max-width:260px}#r3leg i{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:6px;vertical-align:-2px}#r3leg b{display:block;margin-bottom:2px}'+
 '#r3lb span.bimtag{background:#1d252c;color:#fff;border-color:#1d252c;font-size:12px}#r3lb span.bimgrid{background:#fff;border:2px solid #1f4e79;color:#1f4e79;border-radius:999px;min-width:26px;text-align:center;font-weight:800}'+
 '#r3menu .bimres button{width:100%;justify-content:flex-start;text-align:left;margin-top:6px}#r3menu input{width:100%;min-height:50px;font-size:17px;border:1px solid var(--line);border-radius:12px;padding:0 12px;box-sizing:border-box}'+
 '#r3menu .vp{display:flex;gap:6px;margin-top:6px}#r3menu .vp button:first-child{flex:1;justify-content:flex-start;text-align:left}#r3menu .vp button:last-child{flex:none;width:52px}'+
 '#r3v .bimt{width:100%;border-collapse:collapse;font-size:15px;margin:6px 0}#r3v .bimt td,#r3v .bimt th{border-bottom:1px solid var(--line);padding:6px 4px;text-align:left}#r3v .bimok{color:#2b8a3e;font-weight:700}#r3v .bimbad{color:#c1121f;font-weight:700}#r3v .bimwn{color:#b26b00;font-weight:700}';
document.head.appendChild(css);

/* ---------- run tags ---------- */
function tagOf(run,r){return run.tag||('C'+(r.runs.indexOf(run)+1))}
window.psTag=tagOf;
window.psTagInput=(run,r)=>'<label class="sub r3f" style="max-width:110px">Tag<input data-bimtag="1" value="'+esc(tagOf(run,r))+'"></label>';

/* ---------- color by ---------- */
const PAL=['#1d6fd6','#2b8a3e','#e8590c','#7b3fa0','#c2255c','#0b7285','#b26b00','#5c940d','#364fc7','#a61e4d','#495057','#087f5b'];
const FSC={'':'#868e96',rough:'#f08c00',inst:'#1d6fd6',insp:'#2b8a3e',hold:'#c1121f'},FSN={'':'Not started',rough:'Roughed in',inst:'Installed',insp:'Inspected',hold:'On hold'};
const HB={under:['Under the floor','#7b3fa0'],low:['Below 8 ft','#2b8a3e'],mid:['8 ft up to near the ceiling','#1d6fd6'],high:['Near the ceiling','#e8590c']};
const BY=[['','Normal (by conduit type)'],['size','Size'],['type','Type'],['ckt','Circuit'],['fs','Field status'],['h','Height']];
function cks(){return Array.isArray(window.PM&&PM.circuits)?PM.circuits:[]}
function keyOf(run,r,by){const ps=P();if(by==='size')return run.size||'3/4"';if(by==='type')return run.t||'EMT';if(by==='ckt')return(run.ckts&&run.ckts[0])||'';if(by==='fs')return(run.fs||{}).st||'';
 if(by==='h'){const g=ps.route(run,r),E=g?g.E:0;return E<0?'under':E<96?'low':E<r.h-24?'mid':'high'}return''}
function hash(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)}
function colOf(by,k){const ps=P();if(by==='size'){const i=ps.SIZES.indexOf(k);return PAL[(i<0?0:i)%PAL.length]}if(by==='type')return(ps.CT[k]||{}).col||'#868e96';
 if(by==='ckt')return k?PAL[hash(k)%PAL.length]:'#adb5bd';if(by==='fs')return FSC[k]||'#868e96';if(by==='h')return(HB[k]||[0,'#868e96'])[1];return null}
function nameOf(by,k){const ps=P();if(by==='type')return(ps.CT[k]||{}).n||k;if(by==='ckt'){if(!k)return'No circuit';const c=cks().find(x=>x.id===k);return c?(c.name||'Circuit'):'Circuit'}if(by==='fs')return FSN[k]||k;if(by==='h')return(HB[k]||[k])[0];return k}
window.psRunCol=(run,r)=>{const by=S.by;return by?colOf(by,keyOf(run,r,by)):null};
function legend(r){const host=document.querySelector('#r3v .r3cv');if(!host)return;let L=$$('r3leg');const by=S.by;if(!by||!r){if(L)L.remove();return}
 const seen=new Map();r.runs.forEach(run=>{const k=keyOf(run,r,by);if(!seen.has(k))seen.set(k,0);seen.set(k,seen.get(k)+1)});if(!L){L=document.createElement('div');L.id='r3leg';host.appendChild(L)}
 L.innerHTML='<b>Conduit colored by '+esc((BY.find(x=>x[0]===by)||[0,''])[1].toLowerCase())+'</b>'+[...seen.entries()].map(([k,n])=>'<div><i style="background:'+colOf(by,k)+'"></i>'+esc(nameOf(by,k))+' ('+n+')</div>').join('')}

/* ---------- building grid lines ---------- */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ';
function grid(r){const g=r&&r.grid;if(!g||g.off)return null;const L=[];const nx=Math.max(0,Math.min(40,+g.nx||0)),nz=Math.max(0,Math.min(24,+g.nz||0));
 for(let i=0;i<nx;i++)L.push({ax:'x',n:String(i+1),v:(+g.ox||0)+i*(+g.sx||0)});for(let j=0;j<nz;j++)L.push({ax:'z',n:LET[j]||('Z'+j),v:(+g.oz||0)+j*(+g.sz||0)});return L.length?L:null}
function where(x,z,r){const L=grid(r);if(!L)return'';const nr=ax=>{let b=null;L.filter(l=>l.ax===ax).forEach(l=>{const d=Math.abs((ax==='x'?x:z)-l.v);if(!b||d<b.d)b={l,d}});return b};const a=nr('z'),b=nr('x');
 return 'near grid '+[a&&a.l.n,b&&b.l.n].filter(Boolean).join('/')}
window.psWhere=(o,r,run)=>{const ps=P();r=r||ps.room();if(!r)return'';if(run){const g=ps.route(run,r);if(!g||!g.pl.length)return'';const m=g.pl[Math.floor(g.pl.length/2)][0];return where(m[0],m[2],r)}return o?where(o.x,o.z,r):''};
function gridCard(r){const ps=P(),g=r.grid||{},f=(k,l,v)=>'<label class="sub r3f">'+l+'<input data-bimg="'+k+'" value="'+esc(v)+'"></label>';
 return '<div class="r3card" style="cursor:default"><b>Building grid lines</b><p class="sub">Column lines from the drawings. Numbers run left to right, letters back to front. Picked items then show where they are, like "near grid C/3".</p>'+
  '<div class="r3row">'+f('nx','Numbered lines (how many)',g.nx||'')+f('ox','First one from the left wall',g.ox!=null?ps.ftin(+g.ox):'')+f('sx','Spacing',g.sx!=null?ps.ftin(+g.sx):'')+'</div>'+
  '<div class="r3row">'+f('nz','Lettered lines (how many)',g.nz||'')+f('oz','First one from the back wall',g.oz!=null?ps.ftin(+g.oz):'')+f('sz','Spacing',g.sz!=null?ps.ftin(+g.sz):'')+'</div>'+
  (r.grid?'<div class="r3row"><button data-bim="gridoff">'+(g.off?'Show grid lines':'Hide grid lines')+'</button></div>':'')+'</div>'}
(window.psCADtools=window.psCADtools||[]).push(r=>gridCard(r));

/* ---------- drawing: colors legend, see-through, grid lines, labels ---------- */
function after(g,r){const ps=P(),T=ps.V&&ps.V.T;legend(r);if(!T)return;
 if(S.xray)g.traverse(o=>{if(o.isMesh&&o.userData&&o.userData.id&&o.userData.id!==ps.SEL&&o.material&&!Array.isArray(o.material)){o.material.transparent=true;o.material.opacity=.22;o.material.depthWrite=false}});
 const L=grid(r);if(L){const pos=[];L.forEach(l=>{if(l.ax==='x')pos.push(l.v,.4,-12,l.v,.4,r.l+12);else pos.push(-12,.4,l.v,r.w+12,.4,l.v)});const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const ln=new T.LineSegments(ge,new T.LineDashedMaterial({color:0x1f4e79,dashSize:10,gapSize:6}));ln.computeLineDistances();ln.raycast=()=>{};ln.userData={k:'grid'};g.add(ln)}}
window.psLabX=function(lb,r,V){const ps=P(),c=$$('r3c');if(!c||!V)return;const W=V.cw||c.clientWidth,H=V.ch||c.clientHeight,T=V.T;let h='';
 const at=(x,y,z,t,cl)=>{const v=new T.Vector3(x,y,z).project(V.cam);if(v.z>1)return;const px=(v.x+1)/2*W,py=(1-v.y)/2*H;if(px<-40||py<-20||px>W+40||py>H+20)return;h+='<span class="'+cl+'" style="left:'+px+'px;top:'+py+'px">'+esc(t)+'</span>'};
 const L=grid(r);if(L)L.forEach(l=>{if(l.ax==='x')at(l.v,1,r.l+18,l.n,'bimgrid');else at(-18,1,l.v,l.n,'bimgrid')});
 if(S.tags)r.runs.forEach(run=>{const g=ps.route(run,r);if(!g)return;let acc=0,m=null;for(const sg of g.pl){const d=Math.hypot(sg[1][0]-sg[0][0],sg[1][1]-sg[0][1],sg[1][2]-sg[0][2]);if(acc+d>=g.len/2){const t=d?(g.len/2-acc)/d:0;m=[0,1,2].map(i=>sg[0][i]+(sg[1][i]-sg[0][i])*t);break}acc+=d}if(m)at(m[0],m[1]+3,m[2],tagOf(run,r)+' · '+(run.size||'3/4"')+' '+(run.t||'EMT'),'bimtag')});
 if(h)lb.insertAdjacentHTML('beforeend',h)};

/* ---------- menu: find, color by, see-through, tags, saved views ---------- */
window.psMenuTop=()=>'<input id="r3find" placeholder="Find a run, box or tool" autocomplete="off"><div class="bimres" id="r3fres"></div>';
window.psMenuX=()=>{const by=S.by,r=P().room(),vps=(r&&r.vps)||[];
 return '<p>Color the conduit by</p><div class="g">'+BY.map(([k,l])=>'<button data-easym="by:'+k+'"'+(by===k?' class="on"':'')+'>'+esc(k?l:'Normal')+'</button>').join('')+'</div>'+
  '<p>Show</p><div class="g"><button data-easym="xray"'+(S.xray?' class="on"':'')+'>See through equipment</button><button data-easym="tags"'+(S.tags?' class="on"':'')+'>Run tags</button><button data-easym="grid" class="w">Building grid lines</button></div>'+
  '<p>Saved views</p><input id="r3vpn" placeholder="Name or note for this view"><div class="g" style="margin-top:6px"><button data-easym="vp:save" class="w">Save this view</button></div>'+
  vps.map((v,i)=>'<div class="vp"><button data-easym="vp:go:'+i+'">'+esc(v.n||('View '+(i+1)))+(v.w?' <span class="sub">· '+esc(v.w)+'</span>':'')+'</button><button data-easym="vp:del:'+i+'" title="Delete">✕</button></div>').join('')};
const TOOLS=[['measure','Measure'],['nec','Code check'],['mat','Material list'],['vfront','Front view'],['vside','Side view'],['viso','Iso view'],['fit','Fit to screen'],['room','Room size and walls'],['tools','Room tools'],['grid','Building grid lines'],['xray','See through equipment'],['tags','Run tags']];
function findRes(q){const ps=P(),r=ps.room(),out=[];q=(q||'').trim().toLowerCase();if(!q||!r)return'';
 r.objs.forEach(o=>{const t=((o.name||'')+' '+((ps.TYPES[o.type]||{}).n||'')).toLowerCase();if(t.includes(q))out.push('<button data-easym="find:o:'+o.id+'">'+esc(o.name||(ps.TYPES[o.type]||{}).n)+' <span class="sub">· '+esc((ps.TYPES[o.type]||{}).n||'')+'</span></button>')});
 r.runs.forEach(run=>{const A=ps.obj(run.a),B=run.b&&ps.obj(run.b),t=(tagOf(run,r)+' '+(run.size||'3/4"')+' '+(run.t||'EMT')+' '+(A&&A.name||'')+' '+(B&&B.name||'')).toLowerCase();if(t.includes(q))out.push('<button data-easym="find:o:'+run.id+'">'+esc(tagOf(run,r))+' <span class="sub">· '+esc((run.size||'3/4"')+' '+(run.t||'EMT')+(A?' · '+(A.name||'')+(B?' to '+(B.name||''):''):''))+'</span></button>')});
 TOOLS.forEach(([k,l])=>{if(l.toLowerCase().includes(q))out.push('<button data-easym="'+k+'">'+esc(l)+' <span class="sub">· tool</span></button>')});
 return out.slice(0,8).join('')||'<p class="sub" style="text-transform:none;font-weight:400">Nothing found.</p>'}
document.addEventListener('input',ev=>{if(ev.target&&ev.target.id==='r3find'){const d=$$('r3fres');if(d)d.innerHTML=findRes(ev.target.value)}});
function cam(){const V=P().V;return{t:[V.tgt.x,V.tgt.y,V.tgt.z],d:V.dist,yaw:V.yaw,pit:V.pit,vk:V.vk||'3d'}}
function goCam(c){const ps=P(),V=ps.V;if(!V||!c)return;ps.view(c.vk||'3d');V.tgt.set(c.t[0],c.t[1],c.t[2]);V.dist=c.d;V.yaw=c.yaw;V.pit=c.pit;ps.draw3()}
window.psMenuAct=function(k,b){const ps=P(),r=ps.room();if(!r)return false;
 if(k.startsWith('by:')){S.by=k.slice(3);ps.scene();return false}
 if(k==='xray'){S.xray=!S.xray;ps.scene();return false}
 if(k==='tags'){S.tags=!S.tags;ps.draw3();return false}
 if(k==='grid'){const t=document.querySelector('#r3v [data-cad="tools"]');if(t)t.click();setTimeout(()=>{const p=$$('r3p'),c=p&&[...p.querySelectorAll('.r3card')].find(x=>/Building grid lines/.test(x.textContent));if(c)c.scrollIntoView({block:'start'})},60);return false}
 if(k==='vp:save'){const n=($$('r3vpn')||{}).value||'';ps.snap();(r.vps=r.vps||[]).push({id:ps.uid(),n:n.trim()||('View '+(r.vps.length+1)),cam:cam(),sel:ps.SEL||null,by:S.by,xray:S.xray,w:ps.SEL?window.psWhere(ps.obj(ps.SEL),r,r.runs.find(x=>x.id===ps.SEL)):''});ps.save();return 'redraw'}
 if(k.startsWith('vp:go:')){const v=(r.vps||[])[+k.slice(6)];if(!v)return false;S.by=v.by||'';S.xray=!!v.xray;ps.SEL=v.sel&&(ps.obj(v.sel)||r.runs.find(x=>x.id===v.sel))?v.sel:null;ps.SIDE='sel';ps.scene();ps.side();goCam(v.cam);return false}
 if(k.startsWith('vp:del:')){ps.snap();r.vps.splice(+k.slice(7),1);ps.save();return 'redraw'}
 if(k.startsWith('find:o:')){const id=k.slice(7),o=ps.obj(id),run=r.runs.find(x=>x.id===id);ps.select(id);const V=ps.V;if(V){if(o)V.tgt.set(o.x,o.y+o.h/2,o.z);else if(run){const g=ps.route(run,r);if(g&&g.pl.length){const m=g.pl[Math.floor(g.pl.length/2)][0];V.tgt.set(m[0],m[1],m[2])}}ps.draw3()}return false}
 return false};

/* ---------- run sections: change all like this, pulling tension ---------- */
const LIKE={};
function likeCard(run,r){const ps=P(),sim=r.runs.filter(x=>x!==run&&!x.bk&&(x.size||'3/4"')===(run.size||'3/4"')&&(x.t||'EMT')===(run.t||'EMT'));
 if(!sim.length)return'<h3>Change all runs like this</h3><p class="sub">No other '+esc((run.size||'3/4"')+' '+(run.t||'EMT'))+' runs in this room.</p>';const L=LIKE[run.id]||{};
 const o=(a,v)=>a.map(([k,l])=>'<option value="'+esc(k)+'"'+(k===v?' selected':'')+'>'+esc(l)+'</option>').join('');
 return '<h3>Change all runs like this</h3><p class="sub">'+(sim.length+1)+' runs in this room are '+esc((run.size||'3/4"')+' '+(run.t||'EMT'))+'. Change them all at once.</p><div class="r3row">'+
  '<label class="sub r3f">New size<select data-bimlike="size">'+o([['','Keep']].concat(ps.SIZES.map(s=>[s,s])),L.size||'')+'</select></label>'+
  '<label class="sub r3f">New type<select data-bimlike="t">'+o([['','Keep']].concat(Object.keys(ps.CT).map(k=>[k,ps.CT[k].n])),L.t||'')+'</select></label>'+
  '<label class="sub r3f">Supports<select data-bimlike="sup">'+o([['','Keep'],['strap','One-hole straps'],['strap2','Two-hole straps'],['trap','Strut trapeze'],['hang','Rod hangers']],L.sup||'')+'</select></label></div><button data-bim="like">Change all '+(sim.length+1)+'</button>'}
const G_=n=>{try{return Function('return typeof '+n+'!=="undefined"?'+n+':null')()}catch(x){return null}},CM_=()=>G_('FC_CM'),TH_=()=>G_('FC_THHN');
const AREA=(t,s)=>{const T=t==='EMT'?G_('FC_EMT'):(window.psFillT||{})[t];if(!T)return null;const p=(Array.isArray(T)?T:Object.entries(T)).find(x=>x[0]===s);return p?+p[1]:null};
const PT={};
function pullCalc(run,r,o){const ps=P(),g=ps.route(run,r);if(!g)return null;const FC_CM=CM_(),FC_THHN=TH_();if(!FC_CM||!FC_THHN)return{none:1};const W=(run.wires||[]).filter(w=>+w.n>0&&FC_CM[w.s]&&FC_THHN[w.s]);if(!W.length)return{none:1};
 const N=W.reduce((t,w)=>t+(+w.n),0),A=AREA(run.t||'EMT',run.size||'3/4"');const Din=A?Math.sqrt(4*A/Math.PI):null;
 const dmax=Math.max(...W.map(w=>Math.sqrt(4*FC_THHN[w.s]/Math.PI)));
 const wtEst=W.reduce((t,w)=>{const cu=FC_CM[w.s]*7.854e-7,ins=Math.max(0,FC_THHN[w.s]-cu);return t+(+w.n)*(cu*12*.323+ins*12*.05)},0);const wt=+o.wt>0?+o.wt:wtEst;
 const wc=N===1||!Din||Din<=dmax?1:1+(4/3)*Math.pow(dmax/(Din-dmax),2);const K=+o.k>0?+o.k:.5,T0=+o.t0>=0?+o.t0:0,SW=+o.sw>0?+o.sw:500;
 const cm=W.reduce((t,w)=>t+(+w.n)*FC_CM[w.s],0),lim=.008*cm;
 const steps=[];let bi=0;for(let i=0;i<g.pl.length;){const sg=g.pl[i];if(!sg[2]){steps.push({k:'s',a:sg[0],b:sg[1]});i++}else{let j=i;while(j<g.pl.length&&g.pl[j][2])j++;steps.push({k:'b',th:(g.degs[bi]||0)*Math.PI/180,R:(g.rads[bi]||6)/12});bi++;i=j}}
 const run1=seq=>{let T=T0,mx=T0,sw=0;seq.forEach(s=>{if(s.k==='s'){const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],dz=s.b[2]-s.a[2],L=Math.hypot(dx,dy,dz)/12;if(L<1e-6)return;const sn=dy/(L*12),cs=Math.sqrt(Math.max(0,1-sn*sn));
   T=sn>=0?T+L*wt*(sn+wc*K*cs):Math.max(0,T-L*wt*(-sn-wc*K*cs))}else{T=T*Math.exp(wc*K*s.th);const p=(N>=3?(3*wc-2)/3:1)*T/s.R;sw=Math.max(sw,p)}mx=Math.max(mx,T)});return{T,mx,sw}};
 const fwd=run1(steps),rev=run1(steps.slice().reverse().map(s=>s.k==='s'?{k:'s',a:s.b,b:s.a}:s));
 let jam=null;if(N===3&&Din){const jr=1.05*Din/dmax;jam={jr,bad:jr>=2.8&&jr<=3.2}}
 return{N,wt,wtEst,wc,K,T0,SW,lim,fwd,rev,Din,dmax,jam,bends:g.degs.length,deg:g.degs.reduce((a,b)=>a+b,0)}}
function pullCard(run,r){const ps=P(),o=PT[run.id]||(PT[run.id]=Object.assign({},run.pt||{})),c=pullCalc(run,r,o),A=ps.obj(run.a),B=run.b&&ps.obj(run.b);
 let h='<h3>Pulling tension</h3>';if(!c)return h+'<p class="sub">No route yet.</p>';if(c.none)return h+'<p class="sub">Add the wires for this run first (Wires section). Then this shows the pulling tension and sidewall pressure from each end.</p>';
 const f=(k,l,v)=>'<label class="sub r3f">'+l+'<input data-bimpt="'+k+'" value="'+esc(v)+'"></label>',ok=(v,l)=>v<=l?'bimok':'bimbad',lb=v=>Math.round(v).toLocaleString()+' lb';
 const nA=esc(A?(A.name||'start'):'start'),nB=esc(B?(B.name||'end'):'end'),best=c.fwd.mx<=c.rev.mx?'a':'b';
 h+='<p class="sub">From the real path: '+c.bends+' bend'+(c.bends===1?'':'s')+' ('+Math.round(c.deg)+'°), rises and drops included. '+c.N+' conductor'+(c.N===1?'':'s')+', about '+c.wt.toFixed(3)+' lb/ft'+(+o.wt>0?' (typed)':' (estimated from copper size, type the cable maker\'s weight if you have it)')+'.</p>';
 h+='<table class="bimt"><tr><th>Pull toward</th><th>Highest tension</th><th>Sidewall pressure</th></tr>'+
  '<tr><td>'+nB+' (feed at '+nA+')</td><td class="'+ok(c.fwd.mx,c.lim)+'">'+lb(c.fwd.mx)+'</td><td class="'+ok(c.fwd.sw,c.SW)+'">'+Math.round(c.fwd.sw)+' lb/ft</td></tr>'+
  '<tr><td>'+nA+' (feed at '+nB+')</td><td class="'+ok(c.rev.mx,c.lim)+'">'+lb(c.rev.mx)+'</td><td class="'+ok(c.rev.sw,c.SW)+'">'+Math.round(c.rev.sw)+' lb/ft</td></tr></table>';
 const worst=best==='a'?c.fwd:c.rev,good=worst.mx<=c.lim&&worst.sw<=c.SW;
 h+='<p class="'+(good?'bimok':'bimbad')+'">'+(good?'✓ ':'✗ ')+'Easier to pull toward '+(best==='a'?nB:nA)+'. The most the conductors can take: '+lb(c.lim)+' (0.008 lb per circular mil, copper, on a pulling eye; a basket grip is usually held to 1,000 lb). Sidewall limit used: '+c.SW+' lb/ft.</p>';
 if(c.jam)h+='<p class="'+(c.jam.bad?'bimbad':'bimok')+'">'+(c.jam.bad?'✗ Jam risk: ':'✓ No jam risk: ')+'jam ratio '+c.jam.jr.toFixed(2)+(c.jam.bad?' (between 2.8 and 3.2, three conductors can wedge in a bend). Go a size up or down.':'')+'</p>';
 h+='<div class="r3row">'+f('k','Friction (0.5 = lubricated)',o.k||'0.5')+f('t0','Starting tension, lb',o.t0||'0')+f('sw','Sidewall limit, lb/ft',o.sw||'500')+f('wt','Cable weight, lb/ft',o.wt||'')+'</div><p class="sub">Uses the standard pulling equations (straight, incline and bend). Cable makers\' limits govern: check their data sheet.</p>';return h}
(window.psCADrun=window.psCADrun||[]).push((run,r)=>run.bk?'':likeCard(run,r)+pullCard(run,r));

/* ---------- inputs ---------- */
document.addEventListener('change',ev=>{const t=ev.target;if(!t||!t.dataset||!$$('r3v'))return;const ps=P(),r=ps.room();if(!r)return;const run=r.runs.find(x=>x.id===ps.SEL);
 if(t.dataset.bimtag&&run){ev.stopImmediatePropagation();ps.snap();const v=t.value.trim();if(v)run.tag=v.slice(0,16);else delete run.tag;ps.save();ps.scene();ps.side();return}
 if(t.dataset.bimlike&&run){ev.stopImmediatePropagation();(LIKE[run.id]=LIKE[run.id]||{})[t.dataset.bimlike]=t.value;return}
 if(t.dataset.bimpt&&run){ev.stopImmediatePropagation();const o=PT[run.id]||(PT[run.id]={}),v=t.value.trim();if(v===''||isNaN(+v))delete o[t.dataset.bimpt];else o[t.dataset.bimpt]=+v;run.pt=Object.assign({},o);ps.save();ps.side();return}
 if(t.dataset.bimg){ev.stopImmediatePropagation();const k=t.dataset.bimg,g=r.grid||{};let v;if(k==='nx'||k==='nz')v=Math.max(0,Math.min(k==='nx'?40:24,Math.round(+t.value||0)));else{v=ps.parseIn(ps.ftNum(t.value),null);if(v==null){ps.side();return}}
  ps.snap();g[k]=v;if(g.sx==null)g.sx=300;if(g.sz==null)g.sz=300;if(g.ox==null)g.ox=0;if(g.oz==null)g.oz=0;r.grid=g;ps.save();ps.scene();ps.side()}},true);
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-bim]');if(!b||!$$('r3v'))return;ev.preventDefault();const ps=P(),r=ps.room();if(!r)return;const k=b.dataset.bim;
 if(k==='gridoff'&&r.grid){ps.snap();r.grid.off=!r.grid.off;ps.save();ps.scene();ps.side();return}
 if(k==='like'){const run=r.runs.find(x=>x.id===ps.SEL);if(!run)return;const L=LIKE[run.id]||{};if(!L.size&&!L.t&&!L.sup)return;const sz=run.size||'3/4"',ty=run.t||'EMT';ps.snap();
  r.runs.filter(x=>!x.bk&&(x.size||'3/4"')===sz&&(x.t||'EMT')===ty).forEach(x=>{if(L.size)x.size=L.size;if(L.t)x.t=L.t;if(L.sup){x.supt=L.sup;ps.autoSupRun(x,L.sup)}else if(x.supt&&(x.sup||[]).length)ps.autoSupRun(x,x.supt)});delete LIKE[run.id];ps.save();ps.scene();ps.side()}},true);

function hook(){const C=window.psCAD;if(!C||C._bim)return false;C._bim=1;const a0=C.after;C.after=function(g,r){const x=a0.apply(this,arguments);try{after(g,r)}catch(e){console.warn(e)}return x};return true}
if(!hook())addEventListener('load',hook);
window.psBIM={S,keyOf,colOf,grid,where,pullCalc,findRes,tagOf};
})();
