
const $=s=>document.querySelector(s);
window.psUpdateReady=b=>{dbg('update ready',b);const n=document.getElementById('updNote');if(n){n.textContent=''+PSN+' update ready ('+b+'). Tap to load it.';n.classList.remove('hide');n.onclick=()=>location.reload()}};
const S={items:[],meas:[],zones:[],notes:[],moveNote:null,group:'sys',confirmZ:null,scales:{},page:1,pages:0,zoom:1,tool:'pan',item:null,pts:[],cal:[],doc:null,img:null,key:null,base:{w:0,h:0},rid:0,hover:null,confirmDel:null};
const COLORS=['#d62828','#0a6a8f','#2a9d4a','#e08a00','#7b3fa0','#00897b','#c2185b','#5d4037'];
let zd=null;const M={zone:'all'};const ZC=['#0a6a8f','#c2185b','#2a9d4a','#e08a00','#7b3fa0','#00897b','#d62828','#5d4037'];
const UNIT={count:'EA',linear:'FT',route:'FT',area:'SF'};
const pc=$('#pc'),ov=$('#ov'),view=$('#view'),hud=$('#hud');

const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v);return true}catch(e){psFull(k,e);return false}}};
function psFull(k,e){if(typeof dbg==='function')dbg('SAVE FAILED',k,e&&e.name);const now=Date.now();if(now-(psFull.t||0)<15000)return;psFull.t=now;let b=document.getElementById('stFull');if(!b){b=document.createElement('div');b.id='stFull';b.setAttribute('role','alert');b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:70px;z-index:10000;background:#b42318;color:#fff;border-radius:12px;padding:12px 14px;max-width:92vw;font:600 15px system-ui;box-shadow:0 6px 24px rgba(0,0,0,.3);display:flex;gap:10px;align-items:center';document.body.appendChild(b)}b.innerHTML='<span>This device is out of storage space. Your last change was NOT saved. Remove photos or old projects, or download a backup, then try again.</span><button id="stFullX" style="min-height:40px">OK</button>';b.style.display='flex';b.querySelector('#stFullX').onclick=()=>{b.style.display='none'}}
const uid=()=>Math.random().toString(36).slice(2,9);
const psCol=c=>/^#[0-9a-fA-F]{3,8}$/.test(c||'')?c:'#888888',psPic=s=>/^data:image\/(png|jpe?g|gif|webp);base64,/.test(s||'')||/^blob:/.test(s||'')?s:'';
const ppf=()=>S.scales[S.page]||0;
const fmt=(n,d=1)=>n.toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d});
function msg(h,warn){$('#msg').innerHTML=warn?'<span class="w">'+h+'</span>':h}
function save(){if(S.key)store.set(S.key,JSON.stringify({items:S.items,meas:S.meas,zones:S.zones,notes:S.notes,marks:S.marks||[],scales:S.scales,pull:S.pull||{},ovl:S.ovl||{},cad:S.cad||{}}))}
function load(){S.ovl={};S.cad={};const r=store.get(S.key);if(r){try{const d=JSON.parse(r);S.ovl=d.ovl||{};S.cad=d.cad||{};S.items=d.items||[];S.meas=d.meas||[];S.zones=d.zones||[];S.notes=d.notes||[];S.marks=d.marks||[];S.scales=d.scales||{};S.pull=d.pull||{}}catch(e){}}S.item=S.items[0]?S.items[0].id:null}

/* ---------- file handling ---------- */
$('#open').onclick=()=>{dbg('Open drawing tapped: going to Plan sets');PT='plans';showView('pm')};
/* (file opening lives in openDrawing, further down) */

/* ---------- rendering ---------- */
let PL=Math.max(1,+(store.get('takeoff:pl3')||0));
if(store.get('takeoff:rend')){PL=Math.min(3,PL+1);store.set('takeoff:pl3',String(PL));dbg('last page draw crashed the tab; safer level now',PL)}store.set('takeoff:rend','');
const PCAP=()=>[5e6,5e6,3e6,1.5e6][PL];let PCK=null;
function rs(w,h){return Math.min(2.5,Math.sqrt(PCAP()/(w*h)))}
let rBusy=false,rAgain=false;
async function render(){if(rBusy){rAgain=true;return}rBusy=true;try{do{rAgain=false;await render0()}while(rAgain)}catch(err){dbg('RENDER FAILED',err);msg('Could not draw the page: '+err.message+' <a href="#" data-log style="text-decoration:underline">Show log</a>',true)}finally{rBusy=false;if(window.dtSched)dtSched();if(window.psPF)psPF.sched()}}
async function render0(){
  if(!S.doc&&!S.img)return;const id=++S.rid;const dpr=window.devicePixelRatio||1;
  const same=PCK&&PCK.doc===S.doc&&PCK.img===S.img&&PCK.page===S.page&&pc.width>0&&S.base.w>0;
  if(!same){const d0=$('#dt');if(d0)d0.style.visibility='hidden'}
  if(same){}
  else if(S.doc){
    if(window.psPF)psPF.stop();const hc=window.psPF&&psPF.get(S.doc,S.page);if(hc){S.base={w:hc.w,h:hc.h};pc.width=hc.c.width;pc.height=hc.c.height;pc.getContext('2d').drawImage(hc.c,0,0);PCK={doc:S.doc,img:S.img,page:S.page};if(window.psPV)psPV.hide();psDrawn();dbg('page from memory',S.page)}else{
    dbg('render: getPage',S.page);const p=await S.doc.getPage(S.page);const b=p.getViewport({scale:1});S.base={w:b.width,h:b.height};
    const vp=p.getViewport({scale:rs(S.base.w,S.base.h)});dbg('render: page',Math.round(b.width)+'x'+Math.round(b.height),'scale',vp.scale.toFixed(2),'zoom',S.zoom.toFixed(2));
    const tmp=document.createElement('canvas');tmp.width=Math.floor(vp.width);tmp.height=Math.floor(vp.height);dbg('render: canvas',tmp.width+'x'+tmp.height,'ctx',!!tmp.getContext('2d'));
    /* 22o: a sheet opened before comes back from its saved picture at once */
    const sv=window.psPC?await psPC.get(S.key,S.page,tmp.width,tmp.height):null;
    if(sv){tmp.getContext('2d').drawImage(sv.bm,0,0);sv.bm.close&&sv.bm.close();dbg('render: from saved picture')}
    else{store.set('takeoff:rend','1');await p.render({canvasContext:tmp.getContext('2d'),viewport:vp}).promise;store.set('takeoff:rend','');dbg('render: pdf drawn, level',PL)}
    if(id!==S.rid){tmp.width=tmp.height=0;return}pc.width=tmp.width;pc.height=tmp.height;pc.getContext('2d').drawImage(tmp,0,0);tmp.width=tmp.height=0;dbg('page rendered',pc.width+'x'+pc.height);PCK={doc:S.doc,img:S.img,page:S.page};if(window.psPV){psPV.hide();psPV.save(S.key,S.page,pc,S.base)}if(window.psPF)psPF.put(S.doc,S.page,pc,S.base);if(!sv&&window.psPC)psPC.save(S.key,S.page,pc,S.base)}
  }else{
    S.base={w:S.img.naturalWidth,h:S.img.naturalHeight};{const q=Math.min(1,rs(S.base.w,S.base.h));pc.width=Math.round(S.base.w*q);pc.height=Math.round(S.base.h*q)}
    {const g=pc.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(S.img,0,0,pc.width,pc.height)}PCK={doc:S.doc,img:S.img,page:S.page};
  }
  const w=S.base.w*S.zoom,h=S.base.h*S.zoom;
  [pc,ov].forEach(c=>{c.style.width=w+'px';c.style.height=h+'px'});ov.width=1;ov.height=1;
  $('#stage').style.width=w+'px';$('#stage').style.height=h+'px';
  draw();
}
async function fit(){dbg('fit');
  if(S.doc){const p=await S.doc.getPage(S.page);S.zoom=Math.max(0.2,(view.clientWidth-30)/p.getViewport({scale:1}).width)}
  else if(S.img)S.zoom=Math.max(0.05,(view.clientWidth-30)/S.img.naturalWidth);
}
function renderAll(){render();panel();$('#pg').textContent=S.pages?S.page+' / '+S.pages:'–';scaleInfo()}

/* ---------- geometry ---------- */
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
function routeSegs(pts,k,snap){
  const segs=[];const add=(a,b)=>{const dx=Math.abs(b.x-a.x),dy=Math.abs(b.y-a.y);if(dx<1e-6&&dy<1e-6)return;segs.push({k:dy<1e-6?'H':'V',a,b,ft:(dx+dy)/k})};
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];if(Math.abs(a.x-b.x)<1e-6||Math.abs(a.y-b.y)<1e-6)add(a,b);else{const e={x:b.x,y:a.y};add(a,e);add(e,b)}}
  return segs;
}
function polyFt(p,k){let s=0;for(let i=0;i<p.length-1;i++)s+=dist(p[i],p[i+1]);return s/k}
function areaSf(p,k){let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];s+=a.x*b.y-b.x*a.y}return Math.abs(s)/2/(k*k)}
function perimFt(p,k){return polyFt(p.concat([p[0]]),k)}
function parseLen(s){s=String(s).trim().replace(/[”″]/g,'"').replace(/[’′]/g,"'").replace(/''/g,'"');if(s==='')return NaN;
 if(/^-?\d*\.?\d+$/.test(s))return parseFloat(s);
 const inch=t=>{t=t.trim();if(t==='')return 0;const m=t.match(/^(\d+(?:\.\d+)?)?(?:(?:\s+|\s*-\s*)?(\d+)\/(\d+))?\s*(?:"|in|inch|inches)?$/i);if(!m||(m[1]==null&&m[2]==null))return NaN;if(m[2]!=null&&!+m[3])return NaN;return (m[1]?parseFloat(m[1]):0)+(m[2]!=null?(+m[2])/(+m[3]):0)};
 let m=s.match(/^(\d+(?:\.\d+)?)?(?:(?:\s+|\s*-\s*)?(\d+)\/(\d+))?\s*(?:"|in|inch|inches)$/i);if(m&&(m[1]!=null||m[2]!=null)){const v=inch(s);return isNaN(v)?NaN:v/12}
 m=s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft|feet|foot)\s*(?:-\s*)?(.*)$/i)||s.match(/^(\d+(?:\.\d+)?)(?:\s*-\s*|\s+)(.+)$/);
 if(m){const v=inch(m[2]);return isNaN(v)?NaN:parseFloat(m[1])+v/12}return NaN}
function fmtLen(v){v=+v||0;const neg=v<0;v=Math.abs(v);let f=Math.floor(v+1e-9),i=Math.round((v-f)*12*16)/16;if(i>=12){f++;i=0}
 const r=!i?String(f):f+"' "+(+i.toFixed(2))+'"';return neg?'-'+r:r}
/* run and linear lengths shown as feet and inches, e.g. 10'4" */
const fiTxt=v=>{v=Math.max(0,+v||0);let f=Math.floor(v),i=Math.round((v-f)*12);if(i>=12){f++;i=0}return f.toLocaleString('en-US')+"'"+i+'"'};
const qtyTxt=(q,t)=>(t==='linear'||t==='route')?fiTxt(q):fmt(q,t==='count'?0:1)+' '+UNIT[t];
const lenVal=sel=>Math.max(0,parseLen($(sel).value)||0);
const splitLen=v=>{v=Math.max(0,+v||0);let f=Math.floor(v+1e-9),i=+((v-f)*12).toFixed(2);if(i>=12){f++;i=0}return[f,i]};
const lenIn=(attrs,v,st)=>{const[f,i]=splitLen(v);return '<span class="fi2" style="display:flex;align-items:center;gap:4px;'+(st&&/width:100%/.test(st)||!st?'':'')+'"><input type="hidden" data-len="1" '+attrs+' value="'+(+v||0)+'"><input type="number" inputmode="numeric" min="0" step="1" data-fi="ft" aria-label="Feet" placeholder="0" value="'+f+'" style="width:64px"><span class="nd">ft</span><input type="number" inputmode="decimal" min="0" step="any" data-fi="in" aria-label="Inches" placeholder="0" value="'+i+'" style="width:64px"><span class="nd">in</span></span>'};
function fiSync(box,ev){const w=box.closest('.fi2'),h=w.querySelector('[data-len]'),f=w.querySelector('[data-fi=ft]'),n=w.querySelector('[data-fi=in]');
 if(ev==='change'){let ft=Math.max(0,parseFloat(f.value)||0),inch=Math.max(0,parseFloat(n.value)||0);ft+=Math.floor(inch/12);inch=+(inch%12).toFixed(2);f.value=ft;n.value=inch}
 h.value=String(Math.max(0,parseFloat(f.value)||0)+Math.max(0,parseFloat(n.value)||0)/12);h.dispatchEvent(new Event(ev,{bubbles:true}))}
document.addEventListener('input',e=>{if(e.target.dataset&&e.target.dataset.fi)fiSync(e.target,'input')});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.fi)fiSync(e.target,'change')});
function parseFt(s){return parseLen(s)}

/* ---------- drawing ---------- */
let psLive=0;const psHC={cv:document.createElement('canvas'),key:null};
function draw(){
  if(window.zpSync)zpSync();updateMark();muSync();let c;if(muZ!=null){c=ov.getContext('2d');const z=ov.width/S.base.w;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,ov.width,ov.height);c.setTransform(z,0,0,z,0,0)}
  else{const d=window.devicePixelRatio||1,vw=view.clientWidth,vh=view.clientHeight,W=Math.round(vw*d),H=Math.round(vh*d);if(hud.width!==W||hud.height!==H){hud.width=W;hud.height=H}hud.style.width=vw+'px';hud.style.height=vh+'px';
    c=hud.getContext('2d');const vr=view.getBoundingClientRect(),sr=$('#stage').getBoundingClientRect();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);
    const k=d*S.zoom;c.setTransform(k,0,0,k,d*(sr.left-vr.left-view.clientLeft),d*(sr.top-vr.top-view.clientTop))}
  const lw=2.5/S.zoom;c.lineWidth=lw;c.lineJoin='round';c.lineCap='round';c.font=(12/S.zoom)+'px system-ui';
  const cm={};S.items.forEach(i=>{if(!(i.id in cm))cm[i.id]=i.color});const col=id=>cm[id]||'#888';
  let V=null;if(muZ==null){const vr=view.getBoundingClientRect(),sr=$('#stage').getBoundingClientRect(),g=60/S.zoom;V={x0:(vr.left-sr.left)/S.zoom-g,y0:(vr.top-sr.top)/S.zoom-g,x1:(vr.right-sr.left)/S.zoom+g,y1:(vr.bottom-sr.top)/S.zoom+g}}
  window.psVis=V;
  /* marks that did not change are kept as a picture; while only the line you are drawing moves, that picture is reused instead of redrawing every mark */
  let hk=null;if(muZ==null&&S.tool!=='mu'){const T=c.getTransform();hk=[hud.width,hud.height,T.a,T.e,T.f,S.page,S.meas.length,S.zones.length,(S.marks||[]).length,S.notes.length,MU.show?1:0].join('|')}
  if(hk&&psLive&&psHC.key===hk){c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(psHC.cv,0,0);c.restore()}
  else{
  drawZones(c);
  const CB={};psLQ=[];
  S.meas.forEach(m=>{if(m.page!==S.page||m.cad||(window.cadHid&&cadHid(m)))return;const p=m.pts;if(!p||!p.length)return;
    if(m.type==='count'){const k=col(m.item),B=CB[k]||(CB[k]=[]);for(const a of p)if(!V||(a.x>=V.x0&&a.x<=V.x1&&a.y>=V.y0&&a.y<=V.y1))B.push(a);return}
    if(V){let a=1e9,b=1e9,e=-1e9,f=-1e9;for(const q of p){if(q.x<a)a=q.x;if(q.x>e)e=q.x;if(q.y<b)b=q.y;if(q.y>f)f=q.y}if(m.segs)for(const s of m.segs){const q=s.b;if(q.x<a)a=q.x;if(q.x>e)e=q.x;if(q.y<b)b=q.y;if(q.y>f)f=q.y}
        if(e<V.x0||a>V.x1||f<V.y0||b>V.y1)return}
    shape(c,m.type,p,col(m.item),m.segs,false,lw)});
  for(const k in CB)if(CB[k].length)shape(c,'count',CB[k],k,null,false,lw);
  {const Q=psLQ;psLQ=null;if(Q.length&&muZ==null){const T=c.getTransform();c.save();c.setTransform(1,0,0,1,0,0);for(const q of Q){const L=psLbl(q[2],q[3]);c.drawImage(L.cv,Math.round(T.a*q[0]+T.e-L.ox),Math.round(T.d*q[1]+T.f-L.oy))}c.restore()}
   else if(Q.length){c.save();c.font='600 '+(12/S.zoom)+'px system-ui';c.lineWidth=3.5/S.zoom;c.strokeStyle='#fff';c.lineJoin='round';for(const q of Q)c.strokeText(q[2],q[0],q[1]);Q.sort((a,b)=>a[3]<b[3]?-1:a[3]>b[3]?1:0);let fc=null;for(const q of Q){if(q[3]!==fc){fc=q[3];c.fillStyle=fc}c.fillText(q[2],q[0],q[1])}c.restore()}}
  drawMarks(c);drawNotes(c);if(window.drawPhotoPins)drawPhotoPins(c);
  if(hk){const cv=psHC.cv;if(cv.width!==hud.width||cv.height!==hud.height){cv.width=hud.width;cv.height=hud.height}const g=cv.getContext('2d');g.clearRect(0,0,cv.width,cv.height);g.drawImage(hud,0,0);psHC.key=hk}else psHC.key=null}
  if(window.acDraw)acDraw(c);
  if(S.tool==='zone')zonePrev(c);else if(S.pts.length){const it=S.items.find(i=>i.id===S.item);if(it){let p=S.pts.slice();if(S.hover)p.push(S.hover);shape(c,it.type,p,it.color,null,true,lw)}}
  if(S.hover&&!S.pts.length&&(S.tool==='route'||S.tool==='linear')){c.strokeStyle='#2a9d4a';c.lineWidth=2/S.zoom;c.beginPath();c.arc(S.hover.x,S.hover.y,8/S.zoom,0,7);c.stroke()}
  if(S.cal.length){c.strokeStyle='#e08a00';c.fillStyle='#e08a00';const p=S.cal.concat(S.hover&&S.cal.length<2?[S.hover]:[]);c.beginPath();p.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));c.stroke();p.forEach(q=>{c.beginPath();c.arc(q.x,q.y,4/S.zoom,0,7);c.fill()})}
}
const psDots={};function psDot(col,w){const d=window.devicePixelRatio||1,key=col+'|'+d+'|'+w.toFixed(2);let o=psDots[key];if(o)return o;const s=6+w/2+1,n=Math.ceil(2*s*d),cv=document.createElement('canvas');cv.width=cv.height=n;const g=cv.getContext('2d');g.scale(n/(2*s),n/(2*s));g.beginPath();g.arc(s,s,6,0,7);g.fillStyle=col;g.globalAlpha=.85;g.fill();g.globalAlpha=1;g.strokeStyle='#fff';g.lineWidth=w;g.stroke();o={cv,s};psDots[key]=o;return o}
const psLbls=new Map();function psLbl(t,col){const d=window.devicePixelRatio||1,key=t+'|'+col+'|'+d;let o=psLbls.get(key);if(o)return o;
  const cv=document.createElement('canvas'),g=cv.getContext('2d'),F='600 12px system-ui';g.font=F;const m=g.measureText(t),pad=3,asc=Math.ceil(m.actualBoundingBoxAscent||10),dsc=Math.ceil(m.actualBoundingBoxDescent||3);
  cv.width=Math.ceil((m.width+2*pad)*d);cv.height=Math.ceil((asc+dsc+2*pad)*d);g.scale(d,d);g.font=F;g.lineWidth=3.5;g.strokeStyle='#fff';g.lineJoin='round';g.strokeText(t,pad,pad+asc);g.fillStyle=col;g.fillText(t,pad,pad+asc);
  o={cv,ox:pad*d,oy:(pad+asc)*d};if(psLbls.size>3000)psLbls.clear();psLbls.set(key,o);return o}
let psLQ=null;function label(c,x,y,t,col){if(psLQ){psLQ.push([x,y,t,col]);return}c.save();c.font='600 '+(12/S.zoom)+'px system-ui';c.lineWidth=3.5/S.zoom;c.strokeStyle='#fff';c.lineJoin='round';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y);c.restore()}
function shape(c,type,pts,color,segs,live,lw){
  c.strokeStyle=color;c.fillStyle=color;
  if(type==='count'){const r=6/S.zoom;if(!live&&muZ==null&&pts.length>1){const sp=psDot(color,lw*.6*S.zoom),T=c.getTransform(),h=sp.cv.width/2;c.save();c.setTransform(1,0,0,1,0,0);for(const p of pts)c.drawImage(sp.cv,Math.round(T.a*p.x+T.e-h),Math.round(T.d*p.y+T.f-h));c.restore();return}
    for(const p of pts){c.beginPath();c.arc(p.x,p.y,r,0,7);c.globalAlpha=.85;c.fill();c.globalAlpha=1;c.strokeStyle='#fff';c.lineWidth=lw*.6;c.stroke()}return}
  const k=ppf();let p=pts;
  if(type==='route'&&!live&&segs)p=[segs[0].a].concat(segs.map(s=>s.b));
  else if(type==='route'&&k){const sg=routeSegs(pts,k);p=sg.length?[sg[0].a].concat(sg.map(s=>s.b)):pts}
  c.lineWidth=lw;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));
  if(type==='area'){c.closePath();c.globalAlpha=.18;c.fill();c.globalAlpha=1}
  c.setLineDash(live?[6/S.zoom,4/S.zoom]:[]);c.stroke();c.setLineDash([]);
  pts.forEach(q=>{c.beginPath();c.arc(q.x,q.y,2.5/S.zoom,0,7);c.fill()});
  if(k&&$('#lbl').checked){
    if(type==='linear'||type==='route'){const sg=type==='route'?(segs||routeSegs(pts,k)):pts.slice(1).map((b,i)=>({a:pts[i],b,ft:dist(pts[i],b)/k}));sg.forEach(s=>{if(s.ft>0.05)label(c,(s.a.x+s.b.x)/2,(s.a.y+s.b.y)/2,fiTxt(s.ft),color)})}
    else if(type==='area'&&pts.length>2){const cx=pts.reduce((a,q)=>a+q.x,0)/pts.length,cy=pts.reduce((a,q)=>a+q.y,0)/pts.length;label(c,cx,cy,fmt(areaSf(pts,k),0)+' sf',color)}}
  if((type==='linear'||type==='route')&&pts.length){c.fillStyle='#2a9d4a';c.strokeStyle='#fff';c.lineWidth=lw*.7;c.beginPath();c.arc(pts[0].x,pts[0].y,5/S.zoom,0,7);c.fill();c.stroke()}
}


/* ---------- rooms (zones) ---------- */
function rooms(){const m={},o=[];S.zones.forEach(z=>{const g=z.grp||z.id;if(!m[g]){m[g]={id:g,name:z.name,color:z.color,pages:[]};o.push(m[g])}m[g].pages.push(z.page)});return o}
function inPoly(p,q){let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const a=q[i],b=q[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c}return c}
function pArea(q){let s=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];s+=a.x*b.y-b.x*a.y}return Math.abs(s)/2}
function zoneAt(page,p){let best='',ba=Infinity;S.zones.forEach(z=>{if(z.page!==page)return;if(inPoly(p,z.pts)){const a=pArea(z.pts);if(a<ba){ba=a;best=z.grp||z.id}}});return best}
function contribs(m){const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 if(m.type==='count')return[{p:m.pts[0],q:1}];
 if(m.type==='area')return[{p:{x:m.pts.reduce((a,q)=>a+q.x,0)/m.pts.length,y:m.pts.reduce((a,q)=>a+q.y,0)/m.pts.length},q:m.qty}];
 if(m.type==='route'&&m.segs&&m.segs.length)return m.segs.map((g,i)=>({p:mid(g.a,g.b),q:g.ft+(i===0?(m.extra||0):0)}));
 const k=m.ppf||1;return m.pts.slice(1).map((b,i)=>({p:mid(m.pts[i],b),q:dist(m.pts[i],b)/k}))}
function zsplit(it){const o={};S.meas.forEach(m=>{if(m.item!==it.id)return;const seen={};contribs(m).forEach(c=>{const z=zoneAt(m.page,c.p);const e=o[z]||(o[z]={n:0,q:0});e.q+=c.q;if(!seen[z]){seen[z]=1;e.n++}})});return o}
function totalZ(it,z){return zsplit(it)[z]||{n:0,q:0}}
function roomOf(m){const t={};contribs(m).forEach(c=>{const z=zoneAt(m.page,c.p);t[z]=(t[z]||0)+c.q});let b='',bq=-1;Object.keys(t).forEach(z=>{if(t[z]>bq){bq=t[z];b=z}});const zz=rooms().find(x=>x.id===b);return zz?zz.name:''}
const rectPts=(a,b)=>[{x:a.x,y:a.y},{x:b.x,y:a.y},{x:b.x,y:b.y},{x:a.x,y:b.y}];
function drawZones(c){S.zones.filter(z=>z.page===S.page).forEach(z=>{c.save();c.beginPath();z.pts.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));c.closePath();c.globalAlpha=.14;c.fillStyle=z.color;c.fill();c.globalAlpha=.9;c.strokeStyle=z.color;c.lineWidth=2/S.zoom;c.setLineDash([8/S.zoom,5/S.zoom]);c.stroke();c.restore();
  label(c,Math.min(...z.pts.map(q=>q.x))+5/S.zoom,Math.min(...z.pts.map(q=>q.y))+16/S.zoom,z.name,z.color)})}
function zonePrev(c){let p=null;if(zd&&zd.b)p=rectPts(zd.a,zd.b);else if(S.pts.length===1){if(S.hover)p=rectPts(S.pts[0],S.hover)}else if(S.pts.length===2)p=rectPts(S.pts[0],S.pts[1]);else if(S.pts.length)p=S.pts.concat(S.hover?[S.hover]:[]);
 if(!p||!p.length)return;c.save();c.strokeStyle='#0a6a8f';c.fillStyle='#0a6a8f';c.lineWidth=2/S.zoom;c.setLineDash([6/S.zoom,4/S.zoom]);c.beginPath();p.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y));if(p.length>2){c.closePath();c.globalAlpha=.15;c.fill();c.globalAlpha=1}c.stroke();c.restore();
 S.pts.forEach(q=>{c.beginPath();c.arc(q.x,q.y,4/S.zoom,0,7);c.fill()})}
function startZone(t){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}
 S.zt=t||null;S.tool='zone';S.pts=[];S.cal=[];$('#tPan').classList.remove('on');$('#tCal').classList.remove('on');ov.style.touchAction='none';ov.style.cursor='crosshair';$('#routeOpts').classList.add('hide');$('#cont').classList.add('hide');
 msg('<b>'+(t?'Redraw '+esc(t.name)+' on this page.':'Draw a room.')+'</b> Drag a box over it, or tap two opposite corners then <b>Finish room</b>. For an odd shape, tap every corner.');draw()}
function commitZone(){if(S.pts.length<2){msg('Tap at least two corners.',true);return}
 let pts=S.pts.length===2?rectPts(S.pts[0],S.pts[1]):S.pts.slice();if(pArea(pts)<25){S.pts=[];draw();msg('That box was too small. Try again.',true);return}
 const t=S.zt;let name,grp,color;
 if(t){name=t.name;grp=t.id;color=t.color;S.zones=S.zones.filter(z=>!((z.grp||z.id)===grp&&z.page===S.page))}
 else{name=$('#zName').value.trim()||'Room '+(rooms().length+1);const ex=rooms().find(r=>r.name.toLowerCase()===name.toLowerCase());grp=ex?ex.id:uid();color=ex?ex.color:ZC[rooms().length%ZC.length]}
 S.zones.push({id:uid(),grp,name,page:S.page,bw:S.base.w,color,pts:pts.map(q=>({x:q.x,y:q.y}))});$('#zName').value='';S.pts=[];S.hover=null;save();
 if(t){setTool('pan')}panel();draw();
 msg('Room <b>'+esc(name)+'</b> added'+(t?' to this page':'')+'. Counts and runs inside it are grouped under it.'+(t?'':' Draw another, or tap Stop marking.'))}
function copyRoom(g){if(S.zones.some(z=>(z.grp||z.id)===g&&z.page===S.page))return;
 const src=S.zones.filter(z=>(z.grp||z.id)===g).sort((x,y)=>Math.abs(x.page-S.page)-Math.abs(y.page-S.page))[0];if(!src)return;
 const f=S.base.w/(src.bw||S.base.w);S.zones.push({id:uid(),grp:g,name:src.name,page:S.page,bw:S.base.w,color:src.color,pts:src.pts.map(q=>({x:q.x*f,y:q.y*f}))})}
function zpanel(){const L=$('#zList');L.innerHTML=S.zones.length?'':'<div class="sub">No rooms yet. Type a name, tap Draw room, then drag over the room.</div>';
 const multi=S.pages>1,all=rooms();
 all.forEach(r=>{const d=document.createElement('div');d.className='row';d.style.cursor='default';const here=r.pages.includes(S.page);
  let n=0;S.items.forEach(it=>{const e=zsplit(it)[r.id];if(e)n+=e.n});const pg=[...new Set(r.pages)].sort((a,b)=>a-b);
  d.innerHTML='<input type="color" class="cp" value="'+psCol(r.color)+'" aria-label="Room color"><span class="grow"><input class="zn" value="'+esc(r.name)+'" aria-label="Room name" style="width:100%"><span class="sub">'+n+' mark'+(n===1?'':'s')+(multi?' · drawn on page'+(pg.length>1?'s ':' ')+pg.join(', '):'')+'</span>'+
   (multi?'<span style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">'+(here?'':'<button class="on" data-z="copy">Add to this page</button>')+'<button data-z="redraw">'+(here?'Redraw here':'Redraw here instead')+'</button></span>':'')+'</span><button class="x" aria-label="Delete room">'+(S.confirmZ===r.id?'Confirm':'×')+'</button>';
  const setAll=f=>{S.zones.forEach(z=>{if((z.grp||z.id)===r.id)f(z)})};
  d.querySelector('.zn').oninput=e=>{setAll(z=>z.name=e.target.value);draw()};d.querySelector('.zn').onchange=()=>{setAll(z=>z.name=z.name.trim()||'Room');save();panel()};
  d.querySelector('.cp').oninput=e=>{setAll(z=>z.color=e.target.value);draw()};d.querySelector('.cp').onchange=()=>{save();panel()};
  const cp=d.querySelector('[data-z=copy]'),rd=d.querySelector('[data-z=redraw]');
  if(cp)cp.onclick=()=>{copyRoom(r.id);save();panel();draw();msg('<b>'+esc(r.name)+'</b> added to this page with the same outline. Use Redraw here if this sheet doesn’t line up.')};
  if(rd)rd.onclick=()=>startZone(r);
  d.querySelector('.x').onclick=()=>{if(S.confirmZ===r.id){S.zones=S.zones.filter(z=>(z.grp||z.id)!==r.id);S.confirmZ=null;save()}else S.confirmZ=r.id;panel();draw()};
  L.appendChild(d)});
 const miss=all.filter(r=>!r.pages.includes(S.page));
 if(multi&&miss.length&&miss.length<all.length||(multi&&miss.length&&all.length>1)){const b=document.createElement('button');b.className='full';b.textContent='Add all rooms to this page';b.onclick=()=>{miss.forEach(r=>copyRoom(r.id));save();panel();draw();msg('All rooms added to this page with their saved outlines.')};L.appendChild(b)}}
function roomTotals(tt){const rr=rooms().map(z=>({id:z.id,name:z.name,color:z.color})).concat([{id:'',name:'Not in any room',color:'#888'}]);
 rr.forEach(r=>{const rows=[];S.items.forEach(it=>{const e=zsplit(it)[r.id];if(e&&e.n)rows.push([it,e])});if(!rows.length)return;
  const h=document.createElement('div');h.className='sys';h.innerHTML='<span class="dot" style="background:'+psCol(r.color)+'"></span> '+esc(r.name);tt.appendChild(h);
  rows.forEach(([it,e])=>{const d=document.createElement('div');d.className='row';d.style.cursor='default';d.innerHTML='<span class="dot" style="background:'+psCol(it.color)+'"></span><span class="grow nm">'+esc(it.name)+'</span><span class="num">'+qtyTxt(e.q,it.type)+'</span>';tt.appendChild(d)})})}
$('#zDraw').onclick=()=>startZone();$('#grp').onchange=e=>{S.group=e.target.value;panel()};
ov.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||S.tool!=='zone'||e.button)return;zd={a:ptr(e),b:null,x:e.clientX,y:e.clientY}});
ov.addEventListener('pointermove',e=>{if(!zd)return;if(Math.hypot(e.clientX-zd.x,e.clientY-zd.y)>8){zd.b=ptr(e);draw()}});
const zup=()=>{if(!zd)return;const d=zd;zd=null;if(d.b){lastG=Date.now();S.pts=[d.a,d.b];commitZone()}};
ov.addEventListener('pointerup',zup);ov.addEventListener('pointercancel',()=>{zd=null;draw()});


/* ---------- notes (pins that can show on several pages) ---------- */
const NT=[['note','Note','#e08a00'],['rfi','Question / RFI','#7b3fa0'],['issue','Issue','#d62828'],['todo','To-do','#0a6a8f']];
const ntype=n=>NT.find(x=>x[0]===n.type)||NT[0];
const nextNo=()=>S.notes.reduce((m,n)=>Math.max(m,n.no||0),0)+1;
const notePin=(n,pg)=>n.pins.find(p=>p.page===pg);
const notePos=p=>({x:p.u*S.base.w,y:p.v*S.base.h});
let NID=null,NNEW=false,NDEL=false;
function notePinAt(pt){let best=null,bd=1e9;S.notes.forEach(n=>{const p=notePin(n,S.page);if(!p)return;const q=notePos(p),d=Math.hypot(q.x-pt.x,q.y-pt.y)*S.zoom;if(d<22&&d<bd){bd=d;best=n}});return best}
function drawNotes(c){const z=S.zoom;S.notes.forEach(n=>{const p=notePin(n,S.page);if(!p)return;const q=notePos(p),col=n.done?'#8a8f98':ntype(n)[2];
 c.save();c.beginPath();c.arc(q.x,q.y,11/z,0,7);c.fillStyle=col;c.fill();c.lineWidth=2/z;c.strokeStyle='#fff';c.stroke();
 c.fillStyle='#fff';c.font='700 '+(11/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(n.done?'✓':String(n.no),q.x,q.y+0.5/z);c.restore();
 if($('#nTxt').checked&&n.text){const t=n.text.replace(/\s+/g,' ');label(c,q.x+15/z,q.y+4/z,t.length>26?t.slice(0,25)+'…':t,col)}})}
function centerOn(x,y){const st=$('#stage').getBoundingClientRect(),vr=view.getBoundingClientRect();view.scrollLeft+=st.left+x*S.zoom-(vr.left+vr.width/2);view.scrollTop+=st.top+y*S.zoom-(vr.top+vr.height/2)}
function newNote(p0){const n={id:uid(),no:nextNo(),text:'',type:'note',done:false,pins:[{page:S.page,u:p0.x/S.base.w,v:p0.y/S.base.h}],t:Date.now()};S.notes.push(n);save();panel();draw();openNote(n.id,true)}
function openNote(id,isNew){const n=S.notes.find(x=>x.id===id);if(!n)return;NID=id;NNEW=!!isNew;NDEL=false;
 $('#ndT').textContent='Note '+n.no;$('#ndText').value=n.text;$('#ndType').innerHTML=NT.map(t=>'<option value="'+t[0]+'"'+(t[0]===n.type?' selected':'')+'>'+t[1]+'</option>').join('');$('#ndDone').checked=!!n.done;$('#ndDel').textContent='Delete';
 $('#ndMove').classList.toggle('hide',!notePin(n,S.page));ndPages();$('#noteDlg').showModal();if(isNew)setTimeout(()=>$('#ndText').focus(),50)}
function ndPages(){const n=S.notes.find(x=>x.id===NID),w=$('#ndPages');if(!n||S.pages<2){w.innerHTML='';return}
 let h='<div class="nd" style="margin-bottom:4px"><b>Pin this note on these pages</b></div><div class="chips">';
 for(let i=1;i<=S.pages;i++){const on=!!notePin(n,i);h+='<button data-np="'+i+'" class="'+(on?'on':'')+'">'+(on?'✓ ':'')+'Page '+i+'</button>'}
 h+='</div><div style="margin-top:6px"><button data-npall="1">Pin on every page</button></div><div class="sub" style="margin-top:4px">Pins on other pages start at the same spot. Open that page, tap the note, then Move pin if it needs adjusting. Edits show on every page.</div>';w.innerHTML=h}
$('#ndPages').addEventListener('click',e=>{const n=S.notes.find(x=>x.id===NID);if(!n)return;const b=e.target.closest('button');if(!b)return;
 const src=n.pins.find(p=>p.page===S.page)||n.pins[0];
 if(b.dataset.npall){for(let i=1;i<=S.pages;i++)if(!notePin(n,i))n.pins.push({page:i,u:src.u,v:src.v})}
 else if(b.dataset.np){const i=+b.dataset.np,ex=notePin(n,i);if(ex){if(n.pins.length>1)n.pins=n.pins.filter(p=>p!==ex)}else n.pins.push({page:i,u:src.u,v:src.v})}
 save();ndPages();$('#ndMove').classList.toggle('hide',!notePin(n,S.page));panel();draw()});
$('#ndText').addEventListener('input',e=>{const n=S.notes.find(x=>x.id===NID);if(!n)return;n.text=e.target.value;save();draw()});
$('#ndType').addEventListener('change',e=>{const n=S.notes.find(x=>x.id===NID);if(!n)return;n.type=e.target.value;save();panel();draw()});
$('#ndDone').addEventListener('change',e=>{const n=S.notes.find(x=>x.id===NID);if(!n)return;n.done=e.target.checked;save();panel();draw()});
$('#ndMove').onclick=()=>{S.moveNote=NID;$('#noteDlg').close();msg('<b>Move pin:</b> tap where note '+S.notes.find(x=>x.id===NID).no+' should go on this page.')};
$('#ndDel').onclick=()=>{if(!NDEL){NDEL=true;$('#ndDel').textContent='Tap again to delete';return}S.notes=S.notes.filter(x=>x.id!==NID);NID=null;NNEW=false;save();$('#noteDlg').close();panel();draw()};
const ndClose=()=>$('#noteDlg').close();$('#ndX').onclick=ndClose;$('#ndOk').onclick=ndClose;
$('#noteDlg').addEventListener('close',()=>{const n=S.notes.find(x=>x.id===NID);if(n&&NNEW&&!n.text.trim()){S.notes=S.notes.filter(x=>x!==n);save()}NNEW=false;panel();draw()});
function startNote(){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}S.tool='note';S.pts=[];S.cal=[];S.zt=null;$('#tPan').classList.remove('on');$('#tCal').classList.remove('on');ov.style.touchAction='none';ov.style.cursor='crosshair';$('#routeOpts').classList.add('hide');$('#cont').classList.add('hide');msg('<b>Add a note.</b> Tap the plan where it goes. Tap an existing pin to open it.');draw()}
$('#nAdd').onclick=startNote;$('#nTxt').onchange=draw;
async function gotoNote(n){const here=notePin(n,S.page);if(!here){const p=n.pins[0];if(p&&p.page!==S.page)await go(p.page)}const q=notePin(n,S.page);if(q){const pos=notePos(q);centerOn(pos.x,pos.y)}openNote(n.id,false)}
function npanel(){const L=$('#nList');if(!S.notes.length){L.innerHTML='<div class="sub">No notes yet. Tap Add note, then tap the plan.</div>';return}
 L.innerHTML='';const sorted=S.notes.slice().sort((a,b)=>(a.done-b.done)||(a.no-b.no));
 sorted.forEach(n=>{const t=ntype(n),d=document.createElement('div');d.className='row';d.style.opacity=n.done?.6:1;const pg=n.pins.map(p=>p.page).sort((a,b)=>a-b);
  d.innerHTML='<span class="dot" style="background:'+(n.done?'#8a8f98':t[2])+'"></span><span class="grow"><span class="nm" style="white-space:normal;display:block">'+n.no+'. '+esc((n.text||'(empty)').slice(0,90))+'</span><span class="sub" style="display:block">'+esc(t[1])+(n.done?' · done':'')+(S.pages>1?' · page'+(pg.length>1?'s ':' ')+pg.join(', '):'')+'</span></span>';
  d.onclick=()=>gotoNote(n);L.appendChild(d)})}

/* ---------- tools ---------- */
function setTool(t){
  S.zt=null;S.tool=t;S.pts=[];S.cal=[];$('#tPan').classList.toggle('on',t==='pan');$('#tCal').classList.toggle('on',t==='cal');
  ov.style.touchAction='none';ov.style.cursor=t==='pan'?'grab':'crosshair';
  const it=S.items.find(i=>i.id===S.item);$('#routeOpts').classList.toggle('hide',!(it&&it.type==='route'));$('#cont').classList.toggle('hide',true);
  if(t==='cal')msg('Tap two points a known distance apart on this page.');
  else if(t==='pan')msg(it?'Pick “'+it.name+'” tool by tapping its row, then tap the plan to measure.':'Add an item to start.');
  draw();
}
$('#tPan').onclick=()=>setTool('pan');$('#tCal').onclick=()=>{if(!S.doc&&!S.img)return;setTool('cal')};
function pickItem(id){
  S.item=id;S.pts=[];S.zt=null;const it=S.items.find(i=>i.id===id);S.tool=it.type;
  $('#tPan').classList.remove('on');$('#tCal').classList.remove('on');ov.style.touchAction='none';ov.style.cursor='crosshair';
  $('#routeOpts').classList.toggle('hide',it.type!=='route');$('#cont').classList.toggle('hide',!(it.type==='route'||it.type==='linear'));
  const how={count:'Tap each device.',linear:'Tap points along the run, then tap Finish run.',route:'Tap waypoints along the conduit path, then tap Finish run. Segments stay horizontal or vertical.',area:'Tap the corners, then tap Finish area.'}[it.type];
  msg('<b>'+esc(it.name)+'</b> – '+how+(it.type!=='count'&&!ppf()?' <span class="w">Set the scale first.</span>':''));panel();draw();
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function ptr(e){const r=ov.getBoundingClientRect();return{x:(e.clientX-r.left)/S.zoom,y:(e.clientY-r.top)/S.zoom}}
function ends(){const a=[];S.meas.filter(m=>m.page===S.page&&(m.type==='linear'||m.type==='route')).forEach(m=>{if(m.type==='route'){m.segs.forEach(s=>{a.push(s.a);a.push(s.b)})}else m.pts.forEach(q=>a.push(q))});return a}
function nearEnd(p){if(!$('#esnap').checked)return p;let best=null,bd=16/S.zoom;ends().forEach(q=>{const d=dist(p,q);if(d<bd){bd=d;best=q}});return best?{x:best.x,y:best.y}:p}
function snapPt(p){const n=S.pts.length?nearEnd(p):p;if(n!==p&&(S.tool==='route'||S.tool==='linear'||S.tool==='area'))return n;
  if(S.tool==='route'&&$('#snap').checked&&S.pts.length){const l=S.pts[S.pts.length-1];return Math.abs(p.x-l.x)>=Math.abs(p.y-l.y)?{x:p.x,y:l.y}:{x:l.x,y:p.y}}return p;
}
ov.addEventListener('pointermove',e=>{if(S.tool==='pan'||e.pointerType==='touch')return;S.hover=snapPt(ptr(e));if(S.pts.length||S.cal.length||S.tool==='route'||S.tool==='linear'||S.tool==='zone')psFrame()});
let psFq=0;function psFrame(){if(psFq)return;psFq=1;requestAnimationFrame(()=>{psFq=0;psLive=1;try{draw()}finally{psLive=0}if(S.pts.length&&S.hover)liveInfo(S.hover)})}window.psFrame=psFrame;
ov.addEventListener('click',e=>{
  if(Date.now()-lastG<350)return;
  if(S.moveNote){const n=S.notes.find(x=>x.id===S.moveNote);S.moveNote=null;if(n){const q=ptr(e),pin=notePin(n,S.page);if(pin){pin.u=q.x/S.base.w;pin.v=q.y/S.base.h}save();draw();msg('Pin moved.');openNote(n.id,false)}return}
  if(window.olClick&&olClick(e))return;
  if(window.cadClick&&cadClick(e))return;
  if(window.acClick&&acClick(e))return;
  if(window.phClick&&phClick(e))return;
  if(window.rfiClick&&rfiClick(e))return;
  if(window.inClick&&inClick(e))return;
  if(S.tool==='pan'||S.tool==='note'){const h=notePinAt(ptr(e));if(h){openNote(h.id,false);return}}
  if(S.tool==='mu'){muClick(ptr(e));return}
  if(S.tool==='pan')return;const p0=ptr(e);
  if(S.tool==='note'){newNote(p0);return}
  if(S.tool==='cal'){S.cal.push(p0);S.hover=null;if(S.cal.length===2){calAsk()}draw();return}
  if(S.tool==='zone'){S.pts.push(p0);S.hover=null;draw();msg('Room: '+S.pts.length+' corner'+(S.pts.length===1?'':'s')+'. '+(S.pts.length===1?'Tap the opposite corner.':'Tap more corners for an odd shape, or tap <b>Finish room</b>.'));return}
  const it=S.items.find(i=>i.id===S.item);if(!it)return;
  if(it.type!=='count'&&!ppf()){msg('Set the scale for this page first (printed scale or “Set scale”).',true);return}
  const p=snapPt(p0);
  if(it.type==='count'){S.meas.push({id:uid(),item:it.id,page:S.page,type:'count',pts:[p],qty:1});save();panel();draw();return}
  S.pts.push(p);S.hover=null;draw();liveInfo();
});
function liveInfo(h){if(S.tool==='zone')return;const it=S.items.find(i=>i.id===S.item),k=ppf();if(!it||!k)return;let t='';const P=h?S.pts.concat([h]):S.pts;
  if(it.type==='linear')t=fiTxt(polyFt(P,k));
  if(it.type==='route'){const s=routeSegs(P,k);t=fiTxt(s.reduce((a,b)=>a+b.ft,0))+' (+ '+fiTxt(lenVal('#extra'))+' extra)'}
  if(it.type==='area'&&P.length>2)t=fmt(areaSf(P,k))+' sf';
  msg('<b>'+esc(it.name)+'</b> – '+S.pts.length+' points'+(t?', '+t:'')+'. Tap '+(S.tool==='area'?'Finish area':'Finish run')+' when you are done.')}
function commit(){
  if(S.tool==='mu')return muFinish();
  if(S.tool==='zone')return commitZone();
  const it=S.items.find(i=>i.id===S.item);if(!it||it.type==='count')return;const k=ppf();
  const need=it.type==='area'?3:2;if(S.pts.length<need){msg('Need at least '+need+' points.',true);return}
  const m={id:uid(),item:it.id,page:S.page,type:it.type,pts:S.pts.slice(),ppf:k};
  if(it.type==='linear')m.qty=polyFt(m.pts,k);
  if(it.type==='route'){m.segs=routeSegs(m.pts,k);m.extra=lenVal('#extra');m.qty=m.segs.reduce((a,b)=>a+b.ft,0)+m.extra;}
  if(it.type==='area'){m.qty=areaSf(m.pts,k);m.perim=perimFt(m.pts,k)}
  S.meas.push(m);S.pts=[];S.hover=null;save();panel();draw();msg('Added '+qtyTxt(m.qty,it.type)+' to <b>'+esc(it.name)+'</b>.');
}
$('#done').onclick=commit;

addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select'))return;if(e.key==='Enter')commit();if(e.key==='Escape'){S.pts=[];S.cal=[];MU.d=null;MU.sel=null;draw()}if(S.tool==='mu'&&(e.key==='Delete'||e.key==='Backspace')&&MU.sel){e.preventDefault();muDelete()}if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();undo()}});
function undo(){if(document.body.classList.contains('v-asm')||document.body.classList.contains('v-pm'))return;if(S.tool==='mu'){muUndo();return}if(S.pts.length)S.pts.pop();else if(S.cal.length)S.cal.pop();else if(S.tool==='zone'&&S.zones.length){S.zones.pop();save()}else if(S.tool==='note'&&S.notes.length){S.notes.pop();save()}else if(S.meas.length){S.meas.pop();save()}panel();draw()}
$('#undo').onclick=undo;

/* ---------- scale ---------- */
function calAsk(){
  const px=dist(S.cal[0],S.cal[1]);if(px<2){S.cal=[];return}
  msg('Real distance between the two points (feet, or like 12\'6"): <input id="calIn" style="width:110px" placeholder="e.g. 20"> <button id="calOk" class="on">Apply</button> <button id="calNo">Cancel</button>');
  const go=()=>{const ft=parseFt($('#calIn').value);if(!(ft>0)){$('#calIn').style.borderColor='var(--warn)';return}S.scales[S.page]=px/ft;save();S.cal=[];setTool('pan');scaleInfo();draw();msg('Scale set for page '+S.page+': '+fmt(S.scales[S.page],2)+' px per foot.')};
  $('#calOk').onclick=go;$('#calNo').onclick=()=>{S.cal=[];setTool('cal')};$('#calIn').onkeydown=e=>{if(e.key==='Enter')go()};$('#calIn').focus();
}
$('#preset').onchange=e=>{const v=parseFloat(e.target.value);if(!v)return;S.scales[S.page]=v*72;save();scaleInfo();e.target.value='';msg('Printed scale applied to page '+S.page+'. Verify it against a known dimension before relying on it.')};
function scaleInfo(){const k=ppf(),po=k?[...$('#preset').options].find(o=>parseFloat(o.value)&&Math.abs(parseFloat(o.value)*72-k)<1e-6):null;$('#scaleInfo').innerHTML=k?(po?'<b>Scale set: '+esc(po.textContent.trim())+'</b> (page '+S.page+')':'<b>Scale set</b> for page '+S.page+' ('+fmt(k,2)+' px per foot)'):'Not set for page '+S.page+'. Pick a printed scale or tap Set scale.'}

/* ---------- items and totals ---------- */
$('#addItem').onclick=()=>{
  const name=$('#inName').value.trim();if(!name){$('#inName').focus();return}
  const it={id:uid(),name,type:$('#inType').value,system:$('#inSys').value,color:$('#inColor').value,assemblyId:$('#inAsm').value||null};
  S.items.push(it);$('#inName').value='';$('#inColor').value=COLORS[S.items.length%COLORS.length];save();pickItem(it.id);
};
function total(it){const ms=S.meas.filter(m=>m.item===it.id);return{n:ms.length,q:ms.reduce((a,m)=>a+m.qty,0)}}
function panel(){
  zpanel();npanel();muPanel();
  const items=$('#items');items.innerHTML=S.items.length?'':'<div class="sub">No items yet. Add one below.</div>';
  S.items.forEach(it=>{
    const t=total(it);const d=document.createElement('div');d.className='row'+(it.id===S.item&&S.tool===it.type?' act':'');
    d.innerHTML='<input type="color" class="cp" value="'+psCol(it.color)+'" aria-label="Item color"><span class="grow"><span class="nm">'+esc(it.name)+'</span><span class="sub">'+esc(it.system)+' · '+({count:'count',linear:'linear',route:'conduit route',area:'area'})[it.type]+'</span></span><button class="x" aria-label="Delete item">'+(S.confirmDel===it.id?'Confirm':'×')+'</button>';
    d.onclick=ev=>{if(ev.target.closest('.x,.cp'))return;pickItem(it.id)};d.querySelector('.cp').oninput=e=>{it.color=e.target.value;draw()};d.querySelector('.cp').onchange=()=>{save();panel()};
    d.querySelector('.x').onclick=()=>{if(S.confirmDel===it.id){{const oa=A.list.find(x=>x.id===it.assemblyId);if(oa&&oa.once){A.list=A.list.filter(x=>x!==oa);aSave()}}S.items=S.items.filter(i=>i.id!==it.id);S.meas=S.meas.filter(m=>m.item!==it.id);if(S.item===it.id)S.item=S.items[0]?S.items[0].id:null;S.confirmDel=null;save();setTool('pan')}else{S.confirmDel=it.id}panel();draw()};
    items.appendChild(d);
  });
  const tt=$('#totals');tt.innerHTML='';const bySys={};S.items.forEach(it=>(bySys[it.system]=bySys[it.system]||[]).push(it));
  $('#grp').value=S.group;if(!S.meas.length){tt.innerHTML='<div class="sub">Totals appear as you measure.</div>';return}
  if(S.group==='room'){roomTotals(tt);return}
  Object.keys(bySys).forEach(s=>{const h=document.createElement('div');h.className='sys';h.textContent=s;tt.appendChild(h);
    bySys[s].forEach(it=>{const t=total(it);if(!t.n)return;const r=document.createElement('div');r.className='row';r.style.cursor='default';
      r.innerHTML='<span class="dot" style="background:'+psCol(it.color)+'"></span><span class="grow nm">'+esc(it.name)+'</span><span class="num">'+qtyTxt(t.q,it.type)+'</span>';tt.appendChild(r)})});
}

/* ---------- navigation ---------- */
async function go(p){if(p<1||p>S.pages)return;if(window.psPV&&window.psPF&&!psPF.get(S.doc,p))psPV.show(S.key,p);S.page=p;S.pts=[];S.cal=[];await fit();renderAll()}
$('#prev').onclick=()=>go(S.page-1);$('#next').onclick=()=>go(S.page+1);
const vc=f=>{const r=view.getBoundingClientRect();zoomTo(S.zoom*f,r.left+r.width/2,r.top+r.height/2)};$('#zi').onclick=()=>vc(1.25);$('#zo').onclick=()=>vc(0.8);$('#fit').onclick=async()=>{await fit();render()};

/* ---------- export / backup ---------- */
function tsv(){
  const L=[['Summary by system'],[]];const syss=[...new Set(S.items.map(i=>i.system))].sort();
  syss.forEach(sy=>{L.push([String(sy||'').toUpperCase()],['Item','Type','Marks','Quantity','Unit']);S.items.filter(i=>i.system===sy).forEach(it=>{const t=total(it);L.push([it.name,it.type,t.n,+t.q.toFixed(2),UNIT[it.type]])});L.push([])});
  if(S.zones.length){const R=rooms().map(z=>[z.name,z.id]).concat([['Not in a room','']]);L.push(['Quantity by room'],['System','Item','Unit'].concat(R.map(r=>r[0]),['Total']));
   S.items.slice().sort((a,b)=>String(a.system).localeCompare(String(b.system))).forEach(it=>{const sp=zsplit(it);L.push([it.system,it.name,UNIT[it.type]].concat(R.map(([n,id])=>sp[id]&&sp[id].q?+sp[id].q.toFixed(2):''),[+total(it).q.toFixed(2)]))});L.push([])}
  if(S.zones.length){L.push([],['By room'],['Room','System','Item','Marks','Quantity','Unit']);rooms().map(z=>[z.id,z.name]).concat([['','Not in any room']]).forEach(([zid,nm])=>S.items.forEach(it=>{const e=zsplit(it)[zid];if(e&&e.n)L.push([nm,it.system,it.name,e.n,+e.q.toFixed(2),UNIT[it.type]])}))}
  if(S.notes.length){L.push([],['Notes'],['#','Type','Status','Pages','Note']);S.notes.slice().sort((a,b)=>a.no-b.no).forEach(n=>L.push([n.no,ntype(n)[1],n.done?'Done':'Open',n.pins.map(p=>p.page).sort((a,b)=>a-b).join(' '),String(n.text||'').replace(/[\t\r\n]+/g,' ')]))}
  if(S.marks.length){L.push([],['Markups'],['Page','Type','Text']);S.marks.slice().sort((a,b)=>a.page-b.page).forEach(m=>L.push([m.page,muName(m.type),String(m.text||'').replace(/[\t\r\n]+/g,' ')]))}
  L.push([],['Detail'],['Page','System','Item','Type','Quantity','Unit','Notes','Room']);
  S.meas.forEach(m=>{const it=S.items.find(i=>i.id===m.item)||{};let n='';if(m.type==='route')n=m.segs.length+' segments, '+fmt(m.qty-m.extra)+' ft routed + '+m.extra+' ft extra';if(m.type==='area')n='perimeter '+fmt(m.perim)+' ft';
    L.push([m.page,it.system,it.name,m.type,+m.qty.toFixed(2),UNIT[m.type],n,roomOf(m)])});
  return L.map(r=>r.join('\t')).join('\n');
}
let dmode='tsv';
function dlg(mode){dmode=mode;$('#dTsv').classList.toggle('on',mode==='tsv');$('#dMat').classList.toggle('on',mode==='mat');$('#dJson').classList.toggle('on',mode==='json');$('#dRestore').classList.toggle('hide',mode!=='json');
  const lay=$('#dLay'),mx=lay.querySelector('[value=mx]');mx.disabled=!S.zones.length;if(mx.disabled&&lay.value==='mx')lay.value='grp';lay.classList.toggle('hide',mode!=='mat');
  $('#dlgT').textContent=mode==='tsv'?'Takeoff export':mode==='mat'?'Material list export':'Takeoff copy';
  $('#dlgS').textContent=mode==='json'?'A copy of this takeoff only. Save it somewhere safe. To bring it back, paste it here and choose Restore (it replaces the current takeoff). For a backup of everything, use Account and sync, Daily backups.':mode==='mat'?'Copy this text and paste it into a spreadsheet. Pick a layout above.':'Copy this text and paste it into a spreadsheet. Columns separate automatically.';
  $('#dlgTa').value=mode==='tsv'?tsv():mode==='mat'?matTsv(lay.value):JSON.stringify({items:S.items,meas:S.meas,zones:S.zones,notes:S.notes,marks:S.marks,scales:S.scales,asm:A.list,pm:PM,prices:PB,estset:ES});$('#dDl').textContent=mode==='json'?'Download copy':'Download CSV';dlSync()}
$('#dDl').onclick=async()=>{const ta=$('#dlgTa').value,base=safeName(prjCur().name+' '+$('#dlgT').textContent);if(dmode==='json')await dlSave(base+'.json',ta);else await dlSave(base+'.csv','\ufeff'+toCsv(ta))};
$('#dMat').onclick=()=>dlg('mat');$('#dLay').onchange=()=>dlg('mat');
$('#exp').onclick=()=>{dlg('tsv');$('#dlg').showModal()};$('#dTsv').onclick=()=>dlg('tsv');$('#dJson').onclick=()=>dlg('json');$('#dClose').onclick=()=>$('#dlg').close();
$('#dCopy').onclick=async()=>{const ta=$('#dlgTa');ta.select();try{await navigator.clipboard.writeText(ta.value);$('#dCopy').textContent='Copied'}catch(e){$('#dCopy').textContent='Press copy on the selected text'}setTimeout(()=>$('#dCopy').textContent='Copy',1800)};
$('#dRestore').onclick=()=>{try{const d=JSON.parse($('#dlgTa').value);if(d&&typeof d==='object'&&window.psCleanObj)psCleanObj(d);if(!Array.isArray(d.items)||!Array.isArray(d.meas))throw 0;S.items=d.items;S.meas=d.meas;S.zones=d.zones||[];S.notes=d.notes||[];S.marks=d.marks||[];S.scales=d.scales||{};if(d.pm&&typeof d.pm==='object'){PM=Object.assign(PM,d.pm);pmSave()}if(d.prices&&typeof d.prices==='object'){PB=d.prices;pbSave()}if(d.estset&&typeof d.estset==='object'){ES=Object.assign({rate:0,tax:0,oh:0,pr:0},d.estset);esSave()}if(Array.isArray(d.asm)&&d.asm.length){A.list=d.asm;A.sel=A.list[0].id;aSave();fillAsm()}S.item=S.items[0]?S.items[0].id:null;save();setTool('pan');renderAll();$('#dlg').close()}catch(e){$('#dlgS').textContent='That text isn’t a valid backup.'}};
addEventListener('resize',()=>{if(S.doc||S.img)render()});{let q=0;view.addEventListener('scroll',()=>{if(q||(!S.doc&&!S.img))return;q=requestAnimationFrame(()=>{q=0;draw()})},{passive:true})}
/* ---------- zoom + touch gestures (work in every tool) ---------- */
let zt=null,lastG=0,gesture=false;
function zoomTo(z,cx,cy){
  if(!S.base.w)return;z=Math.min(10,Math.max(0.1,z));const st=$('#stage'),r=st.getBoundingClientRect();const fx=(cx-r.left)/S.zoom,fy=(cy-r.top)/S.zoom;S.zoom=z;
  const w=S.base.w*z,h=S.base.h*z;[pc,ov,st].forEach(c=>{c.style.width=w+'px';c.style.height=h+'px'});
  const r2=st.getBoundingClientRect();view.scrollLeft+=r2.left+fx*z-cx;view.scrollTop+=r2.top+fy*z-cy;draw();dtFollow();dtSched();clearTimeout(zt);zt=setTimeout(render,140);
}
const tp=new Map();let pd=1,pz=1,drag=null;
ov.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;tp.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(tp.size===1)drag={x:e.clientX,y:e.clientY,moved:false};
  if(tp.size===2){const[a,b]=[...tp.values()];pd=Math.hypot(a.x-b.x,a.y-b.y)||1;pz=S.zoom;drag=null;gesture=true}});
ov.addEventListener('pointermove',e=>{if(!tp.has(e.pointerId))return;const prev=tp.get(e.pointerId);tp.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(tp.size===2){const[a,b]=[...tp.values()];zoomTo(pz*Math.hypot(a.x-b.x,a.y-b.y)/pd,(a.x+b.x)/2,(a.y+b.y)/2);gesture=true}
  else if(drag){if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag.moved=true;if(drag.moved){view.scrollLeft-=e.clientX-prev.x;view.scrollTop-=e.clientY-prev.y;gesture=true}}});
const up=e=>{if(!tp.has(e.pointerId))return;tp.delete(e.pointerId);if(gesture)lastG=Date.now();if(!tp.size){drag=null;gesture=false}};
ov.addEventListener('pointerup',up);ov.addEventListener('pointercancel',up);
/* mouse / trackpad: click and drag moves the drawing.
   Pan tool: left drag. Count, run and scale tools: drag (a plain click still places a point).
   Any tool: middle button, or hold Space and drag. */
let mpan=null,spaceDown=false;
addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||''))&&planOn()){spaceDown=true;ov.style.cursor='grab';e.preventDefault()}});
addEventListener('keyup',e=>{if(e.code==='Space'){spaceDown=false;ov.style.cursor=S.tool==='pan'?'grab':'crosshair'}});
ov.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;
  const free=e.button===1||(e.button===0&&spaceDown),leftOk=e.button===0&&!['zone','mu'].includes(S.tool)&&!S.moveNote;
  if(!free&&!leftOk)return;if(free)e.preventDefault();
  mpan={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,moved:false,force:free}},true);
ov.addEventListener('pointermove',e=>{if(!mpan||e.pointerId!==mpan.id)return;
  if(!mpan.moved&&Math.hypot(e.clientX-mpan.x,e.clientY-mpan.y)>(mpan.force||S.tool==='pan'?3:8)){mpan.moved=true;try{ov.setPointerCapture(e.pointerId)}catch(x){}ov.style.cursor='grabbing'}
  if(mpan.moved){view.scrollLeft-=e.clientX-mpan.lx;view.scrollTop-=e.clientY-mpan.ly;e.stopImmediatePropagation()}
  mpan.lx=e.clientX;mpan.ly=e.clientY},true);
const mup=e=>{if(!mpan||e.pointerId!==mpan.id)return;if(mpan.moved){lastG=Date.now();ov.style.cursor=spaceDown||S.tool==='pan'?'grab':'crosshair'}mpan=null};
ov.addEventListener('pointerup',mup,true);ov.addEventListener('pointercancel',mup,true);
ov.addEventListener('auxclick',e=>{if(e.button===1)e.preventDefault()});

function menu(show){$('#side').classList.toggle('hide',!show);$('#showP').classList.toggle('hide',show)}
$('#emptyOpen').onclick=()=>$('#open').click();$('#hideP').onclick=()=>menu(false);$('#showP').onclick=()=>menu(true);
$('#lbl').onchange=draw;
$('#cont').onclick=()=>{const it=S.items.find(i=>i.id===S.item);if(!it)return;const ms=S.meas.filter(m=>m.item===it.id&&m.page===S.page);const m=ms[ms.length-1];if(!m){msg('No earlier run of this item on this page to continue from.',true);return}const e=m.type==='route'?m.segs[m.segs.length-1].b:m.pts[m.pts.length-1];S.pts=[{x:e.x,y:e.y}];draw();liveInfo()};
/* ---------- markup tools ---------- */
const MU_IC={select:'M5 3l14 8-6 2 4 7-3 1-4-7-5 4z',pen:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',hl:'M9 3l7 7-8 8H4v-4zM3 21h18',hr:'M3 8h18v8H3z',line:'M4 20L20 4',arrow:'M4 20L20 4M9 4h11v11',poly:'M3 18l6-10 5 6 7-8',area:'M4 9l8-5 8 6-3 10H7z',rect:'M4 6h16v12H4z',ell:'M3 12a9 6 0 1 0 18 0a9 6 0 1 0-18 0',cloud:'M7 18a4 4 0 0 1-.5-7.9 5 5 0 0 1 9.4-2A4.5 4.5 0 0 1 17 18z',text:'M5 6V4h14v2M12 4v16M9 20h6',call:'M4 4h16v10h-9l-4 4v-4H4z',stamp:'M6 20h12M8 20v-4h8v4M9 16c0-4 1-4 1-7a2 2 0 1 1 4 0c0 3 1 3 1 7',dim:'M3 12h18M3 7v10M21 7v10',erase:'M4 17l9-11 7 6-6 7H8zM9 20h11',check:'M4 13l5 5L20 6',xmark:'M5 5l14 14M19 5L5 19',num:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM11 9l1-1v8',delta:'M12 4l9 16H3z',sym:'M12 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM6 10h12M12 16v5'};
const MU_T=[['select','Select'],['pen','Pen'],['hl','Highlighter'],['hr','Highlight box'],['line','Line'],['arrow','Arrow'],['poly','Polyline'],['area','Polygon'],['rect','Rectangle'],['ell','Ellipse'],['cloud','Cloud'],['text','Text'],['call','Callout'],['stamp','Stamp'],['check','Check'],['xmark','Cross'],['num','Number'],['delta','Revision'],['sym','Symbol'],['dim','Dimension'],['erase','Eraser']];
const MU_COL=['#e03131','#f2b705','#2f9e44','#1971c2','#7048e8','#111111','#ffffff'];
const MU_STAMPS=['Custom text…','APPROVED','REVISE','VOID','CHECKED','FIELD VERIFY','RFI','DONE','NIC','NEW','EXISTING','DEMO'];
const MU_TWO=['line','arrow','rect','hr','ell','cloud','dim'],MU_FREE=['pen','hl'],MU_MULTI=['poly','area'];
const MU_SYMG=[['Receptacles',[['duplex','Duplex receptacle'],['single','Single receptacle'],['quad','Quad receptacle'],['gfci','GFCI receptacle'],['wp','Weatherproof receptacle'],['usb','USB receptacle'],['half','Switched (half-hot) receptacle'],['emdup','Emergency receptacle'],['r240','240V / special receptacle'],['floor','Floor receptacle']]],
 ['Switches and controls',[['switch','Switch'],['sw3','3-way switch'],['sw4','4-way switch'],['dimmer','Dimmer'],['swk','Key switch'],['swos','Occupancy switch'],['swt','Timer switch'],['swlv','Low-voltage switch'],['occ','Ceiling occupancy sensor'],['photo','Photocell'],['thermo','Thermostat'],['pb','Push button']]],
 ['Lighting',[['light','Light fixture'],['can','Recessed light'],['troffer','2x4 troffer'],['trofem','2x4 troffer (emergency)'],['tr22','2x2 troffer'],['strip','Strip light'],['wall','Wall light'],['emerg','Emergency light'],['exit','Exit sign'],['fan','Ceiling fan'],['flood','Flood light'],['pole','Pole light']]],
 ['Fire alarm and low voltage',[['smoke','Smoke detector'],['heat','Heat detector'],['co','CO detector'],['duct','Duct detector'],['pull','Pull station'],['hs','Horn / strobe'],['spk','Speaker'],['data','Data outlet'],['tel','Phone outlet'],['teldata','Phone + data outlet'],['tv','TV outlet'],['wap','Wireless access point'],['cam','Camera'],['cr','Card reader']]],
 ['Power and equipment',[['jbox','Junction box'],['panel','Power panel'],['lpanel','Lighting panel'],['disc','Disconnect'],['motor','Motor'],['xfmr','Transformer'],['meter','Meter'],['gen','Generator'],['ats','Transfer switch'],['vfd','VFD'],['evse','EV charger'],['ground','Ground']]],
 ['Conduit and wiring',[['homerun','Home run'],['cup','Conduit turns up'],['cdn','Conduit turns down'],['stub','Stub-out / capped']]]];
const MU_SYMS=[].concat(...MU_SYMG.map(g=>g[1]));
const MU={t:'select',c:'#e03131',hc:'#f2b705',w:4,fill:false,sz:20,stamp:'APPROVED',ls:'',op:1,sym:'duplex',show:true,sel:null,d:null,pend:null,mv:false,conf:false};
try{const o=JSON.parse(localStorage.getItem('takeoff:mu')||'null');if(o)['c','hc','w','fill','sz','stamp','show','ls','op','sym','ssz','srot'].forEach(k=>{if(o[k]!==undefined)MU[k]=o[k]})}catch(e){}
const muSaveP=()=>{try{localStorage.setItem('takeoff:mu',JSON.stringify({c:MU.c,hc:MU.hc,w:MU.w,fill:MU.fill,sz:MU.sz,stamp:MU.stamp,show:MU.show,ls:MU.ls,op:MU.op,sym:MU.sym}))}catch(e){}};
S.marks=S.marks||[];
const muCK=t=>t==='hl'||t==='hr'?'hc':'c';
const muName=t=>(MU_T.find(x=>x[0]===t)||[0,t])[1];
function muBuild(){const b=$('#mubar');
 b.innerHTML='<div class="mrow">'+MU_T.map(([k,n])=>'<button class="mt" data-mt="'+k+'" title="'+n+'"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+MU_IC[k]+'"/></svg><span>'+n+'</span></button>').join('')+'</div>'+
 '<div class="mrow">'+MU_COL.map(c=>'<button class="sw" data-mc="'+c+'" style="background:'+c+'" aria-label="Color '+c+'"></button>').join('')+'<input type="color" id="muCol" class="cp" aria-label="Custom color">'+
 '<select id="muW" aria-label="Line width"><option value="2">Thin</option><option value="4">Medium</option><option value="8">Thick</option></select>'+
 '<select id="muLs" aria-label="Line style"><option value="">Solid</option><option value="d">Dashed</option><option value="t">Dotted</option></select>'+
 '<select id="muOp" aria-label="Opacity"><option value="1">100%</option><option value="0.6">60%</option><option value="0.3">30%</option></select>'+
 '<label class="fl"><input type="checkbox" id="muFill"> Fill</label>'+
 '<select id="muSzS" aria-label="Size"><option value="14">Small</option><option value="20">Medium</option><option value="32">Large</option></select>'+
 '<select id="muStamp" class="hide" aria-label="Stamp">'+MU_STAMPS.map(s=>'<option>'+s+'</option>').join('')+'</select>'+
 '<select id="muSym" class="hide" aria-label="Symbol">'+MU_SYMS.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select><button id="muSymB" class="hide symb"><canvas width="56" height="56"></canvas><span></span> ▾</button>'+
 '<span id="muSSz" class="hide" style="display:inline-flex;gap:6px;align-items:center"><span class="sub">Symbol size</span><button data-ssz="-" aria-label="Smaller symbol" style="min-width:44px">−</button><b id="muSSzV" style="min-width:34px;text-align:center"></b><button data-ssz="+" aria-label="Bigger symbol" style="min-width:44px">+</button><button data-ssz="all" class="hide">Use this size for all on this page</button></span>'+
 '<span class="vsep"></span><button id="muEdit" class="hide">Edit text</button><button id="muRot" class="hide">⟳ Rotate 90°</button><button id="muMove" class="hide">Move</button><button id="muDup" class="hide">Duplicate</button>'+
 '<select id="muCopy" class="hide" aria-label="Copy to"><option value="">Copy to…</option><option value="next">Next page</option><option value="all">All pages</option></select><button id="muFront" class="hide">To front</button><button id="muDelB" class="hide danger">Delete</button><button id="muDone" class="hide on">Finish</button><span class="vsep"></span><button id="muPng" class="hide">Save image</button><button id="muUndo">Undo</button><button id="muClose">Close</button></div>'}
muBuild();
function muSync(){const take=$('#asm').classList.contains('hide')&&$('#pm').classList.contains('hide');$('#mubar').classList.toggle('hide',!(S.tool==='mu'&&take));$('#tMu').classList.toggle('on',S.tool==='mu');if(S.tool!=='mu')return;
 const m=muSel(),ck=muCK(MU.t);document.querySelectorAll('#mubar .mt').forEach(x=>x.classList.toggle('on',x.dataset.mt===MU.t));
 const col=m?m.color:MU[ck];document.querySelectorAll('#mubar .sw').forEach(x=>x.classList.toggle('on',x.dataset.mc.toLowerCase()===String(col).toLowerCase()));$('#muCol').value=/^#[0-9a-f]{6}$/i.test(col)?col:'#e03131';
 $('#muW').value=String(m&&m.w||MU.w);$('#muLs').value=m?(m.ls||''):MU.ls;$('#muOp').value=String(m&&m.op||MU.op);$('#muFill').checked=m?!!m.fill:MU.fill;$('#muSzS').value=String(m?(m.type==='stamp'?m.sz-8:m.sz)||MU.sz:MU.sz);$('#muStamp').value=m&&m.type==='stamp'?m.text:MU.stamp;$('#muSym').value=m&&m.type==='sym'?m.sym:MU.sym;
 $('#muStamp').classList.toggle('hide',!(MU.t==='stamp'||(m&&m.type==='stamp')));$('#muSym').classList.add('hide');$('#muSymB').classList.toggle('hide',!(MU.t==='sym'||(m&&m.type==='sym')));symBtn(m&&m.type==='sym'?m.sym:MU.sym);
 $('#muEdit').classList.toggle('hide',!(m&&['text','call','num','delta'].includes(m.type)));$('#muRot').classList.toggle('hide',!(m&&['sym','stamp'].includes(m.type)||!m&&MU.t==='sym'));$('#muRot').textContent=m?'⟳ Rotate 90°':'⟳ Turn next symbol 90° (now '+(MU.srot||0)+'°)';
 {const sy=m?m.type==='sym':MU.t==='sym';$('#muSSz').classList.toggle('hide',!sy);$('#muSzS').classList.toggle('hide',sy);if(sy){$('#muSSzV').textContent=String(Math.round(m?(m.dsz||m.sz||20):(MU.ssz||16)));$('#muSSz [data-ssz="all"]').classList.toggle('hide',!m)}}
 ['muMove','muDup','muFront'].forEach(i=>$('#'+i).classList.toggle('hide',!m));$('#muCopy').classList.toggle('hide',!m||S.pages<2);$('#muMove').classList.toggle('on',MU.mv);$('#muDelB').classList.toggle('hide',!m);
 $('#muDelB').textContent=MU.conf?'Tap again':'Delete';$('#muDone').classList.toggle('hide',!((MU_MULTI.includes(MU.t)||MU_FREE.includes(MU.t))&&S.pts.length>=2))}
const muSel=()=>MU.sel?S.marks.find(m=>m.id===MU.sel&&m.page===S.page)||null:null;
const MU_HINT={select:'Tap a markup to select it. Drag to move (mouse or pencil), or use Move.',pen:'Drag to draw. On a touchscreen, tap points then Finish.',hl:'Drag to highlight. On a touchscreen, tap points then Finish.',hr:'Drag a box, or tap two corners.',line:'Drag, or tap two points.',arrow:'Drag, or tap start then tip.',poly:'Tap each point, then Finish.',area:'Tap each corner, then Finish.',rect:'Drag, or tap two corners.',ell:'Drag, or tap two corners.',cloud:'Drag, or tap two corners for a revision cloud.',text:'Tap where the text goes.',call:'Tap what you are pointing at, then tap where the note goes.',stamp:'Tap where the stamp goes. Pick “Custom text…” to type your own.',check:'Tap to place a check mark.',xmark:'Tap to place a cross.',num:'Tap to drop a numbered tag. Numbers count up by themselves.',delta:'Tap to place a revision triangle. Numbers count up by themselves.',sym:'Pick a symbol, then tap the plan to place it. Rotate it after.',dim:'Drag, or tap the two ends. Shows the length using the page scale.',erase:'Tap a markup to delete it.'};
function muOn(){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}S.tool='mu';S.pts=[];S.cal=[];S.zt=null;MU.d=null;$('#tPan').classList.remove('on');$('#tCal').classList.remove('on');ov.style.touchAction='none';ov.style.cursor='crosshair';$('#routeOpts').classList.add('hide');$('#cont').classList.add('hide');muTool(MU.t||'select')}
function muTool(t){MU.t=t;S.pts=[];MU.d=null;MU.mv=false;if(t!=='select'&&t!=='erase')MU.sel=null;msg('<b>'+muName(t)+'.</b> '+MU_HINT[t]);draw();muPanel()}
$('#tMu').onclick=()=>S.tool==='mu'?setTool('pan'):muOn();
/* geometry */
const rb=(a,b)=>({x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(a.x-b.x),h:Math.abs(a.y-b.y)});
function segD(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,l=dx*dx+dy*dy;let t=l?((p.x-a.x)*dx+(p.y-a.y)*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
function polyD(p,q,close){if(q.length===1)return Math.hypot(p.x-q[0].x,p.y-q[0].y);let d=1e9;for(let i=0;i<q.length-1;i++)d=Math.min(d,segD(p,q[i],q[i+1]));if(close&&q.length>2)d=Math.min(d,segD(p,q[q.length-1],q[0]));return d}
const inB=(p,b,e)=>p.x>=b.x-e&&p.x<=b.x+b.w+e&&p.y>=b.y-e&&p.y<=b.y+b.h+e;
function muHit(p0){const tol=12/S.zoom,l=S.marks.filter(m=>m.page===S.page);for(let i=l.length-1;i>=0;i--){const m=l[i],P=m.pts,t=m.type;let hit=false;const w=(t==='hl'?m.w*5:m.w)/2/S.zoom;const p=m.rot?rotP(p0,P[0],m.rot):p0;
  if(t==='text'||t==='stamp'||t==='check'||t==='xmark'||t==='num'||t==='delta'||t==='sym')hit=!!m._bb&&inB(p,m._bb,tol/2);
  else if(t==='call')hit=(!!m._bb&&inB(p,m._bb,0))||segD(p,P[0],P[1])<tol;
  else if(t==='rect'||t==='hr'||t==='cloud'||t==='ell'){const b=rb(P[0],P[1]);if(t==='hr'||m.fill)hit=inB(p,b,tol/2);else{const core={x:b.x+tol,y:b.y+tol,w:b.w-2*tol,h:b.h-2*tol};hit=inB(p,b,tol)&&!(core.w>0&&core.h>0&&inB(p,core,0))}}
  else if(t==='area')hit=polyD(p,P,true)<tol+w||(m.fill&&inPoly(p,P));
  else hit=polyD(p,P,false)<tol+w;
  if(hit)return m}return null}
function muBox(m){if(m._bb&&['text','stamp','check','xmark','num','delta','sym'].includes(m.type))return m._bb;let xs=m.pts.map(q=>q.x),ys=m.pts.map(q=>q.y);if(m._bb&&m.type==='call'){xs=xs.concat([m._bb.x,m._bb.x+m._bb.w]);ys=ys.concat([m._bb.y,m._bb.y+m._bb.h])}const x=Math.min(...xs),y=Math.min(...ys);return{x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}}
/* drawing */
const rotP=(p,o,deg)=>{const a=-deg*Math.PI/180,dx=p.x-o.x,dy=p.y-o.y;return{x:o.x+dx*Math.cos(a)-dy*Math.sin(a),y:o.y+dx*Math.sin(a)+dy*Math.cos(a)}};
function muSym(c,k,r){const T=(s,y,f)=>{c.font='800 '+(r*(f||1.1))+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(s,0,y||0)},circ=(rr)=>{c.beginPath();c.arc(0,0,rr||r,0,7)},ln=(a,b,d,e)=>{c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()},rc=(n,x)=>{x=x||0;c.beginPath();c.arc(x,0,r*.8,0,7);c.stroke();const o=n===1?[0]:[-r*.3,r*.3];o.forEach(y=>ln(x-r*1.3,y,x+r*1.3,y))},tag=s=>{c.font='800 '+(r*.72)+'px system-ui';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(s,r*.72,-r*.72)},sub=(a,b)=>{c.textBaseline='middle';c.font='800 '+(r*1.45)+'px system-ui';c.textAlign='right';c.fillText(a,r*.15,0);c.font='800 '+(r*.8)+'px system-ui';c.textAlign='left';c.fillText(b,r*.2,r*.5)};
 switch(k){
 case 'duplex':rc(2);break;
 case 'gfci':rc(2);tag('GFI');break;
 case 'switch':T('S',0,1.5);break;case 'sw3':sub('S','3');break;case 'dimmer':sub('S','D');break;
 case 'light':circ();c.stroke();ln(-r*.71,-r*.71,r*.71,r*.71);ln(r*.71,-r*.71,-r*.71,r*.71);break;
 case 'can':circ();c.stroke();circ(r*.5);c.stroke();break;
 case 'exit':c.strokeRect(-r*1.3,-r*.8,r*2.6,r*1.6);T('EXIT',0,.62);break;
 case 'jbox':circ();c.stroke();T('J',0,1.2);break;
 case 'panel':c.fillRect(-r*1.4,-r*.55,r*2.8,r*1.1);c.strokeRect(-r*1.4,-r*.55,r*2.8,r*1.1);break;
 case 'disc':c.strokeRect(-r*.8,-r,r*1.6,r*2);ln(-r*.8,r,r*.8,-r);break;
 case 'smoke':circ();c.stroke();T('SD',0,.75);break;
 case 'pull':c.strokeRect(-r,-r,r*2,r*2);T('F',0,1.3);break;
 case 'hs':c.strokeRect(-r*1.2,-r*.8,r*2.4,r*1.6);T('H/S',0,.7);break;
 case 'data':c.beginPath();c.moveTo(0,-r*1.1);c.lineTo(r*1.05,r*.8);c.lineTo(-r*1.05,r*.8);c.closePath();c.stroke();break;
 case 'motor':circ();c.stroke();T('M',0,1.3);break;
 case 'ground':ln(0,-r,0,0);ln(-r*.9,0,r*.9,0);ln(-r*.6,r*.38,r*.6,r*.38);ln(-r*.3,r*.76,r*.3,r*.76);break;
 case 'homerun':ln(-r*1.5,0,r*1.2,0);c.beginPath();c.moveTo(r*1.5,0);c.lineTo(r*.8,-r*.45);c.lineTo(r*.8,r*.45);c.closePath();c.fill();ln(-r*1.0,-r*.5,-r*.6,r*.5);ln(-r*.6,-r*.5,-r*.2,r*.5);break;
 case 'single':rc(1);break;
 case 'quad':c.beginPath();c.arc(0,0,r*.85,0,7);c.stroke();[-r*.3,r*.3].forEach(y=>ln(-r*1.35,y,r*1.35,y));[-r*.3,r*.3].forEach(x=>ln(x,-r*1.15,x,r*1.15));break;
 case 'wp':rc(2);tag('WP');break;
 case 'usb':rc(2);tag('USB');break;
 case 'half':rc(2);c.beginPath();c.arc(0,0,r*.8,Math.PI/2,Math.PI*1.5);c.closePath();c.fill();break;
 case 'emdup':c.beginPath();c.arc(0,0,r*.8,0,7);c.fill();[-r*.3,r*.3].forEach(y=>ln(-r*1.3,y,r*1.3,y));break;
 case 'r240':c.beginPath();c.arc(0,0,r*.85,0,7);c.stroke();[-r*.38,0,r*.38].forEach(y=>ln(-r*1.3,y,r*1.3,y));break;
 case 'floor':c.strokeRect(-r*1.45,-r*1.15,r*2.9,r*2.3);rc(2);break;
 case 'sw4':sub('S','4');break;case 'swk':sub('S','K');break;case 'swos':sub('S','OS');break;case 'swt':sub('S','T');break;case 'swlv':sub('S','LV');break;
 case 'occ':circ();c.stroke();T('OS',0,.75);break;case 'photo':circ();c.stroke();T('PC',0,.75);break;case 'thermo':circ();c.stroke();T('T',0,1.2);break;
 case 'pb':circ(r*.75);c.stroke();circ(r*.3);c.fill();break;
 case 'troffer':c.strokeRect(-r*1.6,-r*.8,r*3.2,r*1.6);break;
 case 'trofem':c.strokeRect(-r*1.6,-r*.8,r*3.2,r*1.6);c.fillRect(-r*1.6,-r*.8,r*1.6,r*1.6);break;
 case 'tr22':c.strokeRect(-r*.9,-r*.9,r*1.8,r*1.8);break;
 case 'strip':c.strokeRect(-r*1.8,-r*.32,r*3.6,r*.64);ln(-r*1.8,0,r*1.8,0);break;
 case 'wall':ln(-r*1.4,r*1.1,r*1.4,r*1.1);ln(0,r*1.1,0,r*.8);c.beginPath();c.arc(0,0,r*.8,0,7);c.stroke();ln(-r*.57,-r*.57,r*.57,r*.57);ln(r*.57,-r*.57,-r*.57,r*.57);break;
 case 'emerg':c.strokeRect(-r*1.3,-r*.6,r*2.6,r*1.2);circ(0);c.beginPath();c.arc(-r*.6,0,r*.36,0,7);c.fill();c.beginPath();c.arc(r*.6,0,r*.36,0,7);c.fill();break;
 case 'fan':circ(r*.32);c.stroke();for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2+Math.PI/4);c.beginPath();c.ellipse(0,-r*.82,r*.26,r*.5,0,0,7);c.stroke();c.restore()}break;
 case 'flood':c.beginPath();c.moveTo(-r*.9,-r*.55);c.lineTo(r*.9,-r*1.05);c.lineTo(r*.9,r*1.05);c.lineTo(-r*.9,r*.55);c.closePath();c.stroke();ln(-r*.9,0,-r*1.4,0);break;
 case 'pole':c.strokeRect(-r*.35,r*.6,r*.7,r*.7);ln(0,r*.6,0,-r*.4);circ();c.beginPath();c.arc(0,-r*.85,r*.45,0,7);c.stroke();ln(-r*.32,-r*1.17,r*.32,-r*.53);ln(r*.32,-r*1.17,-r*.32,-r*.53);break;
 case 'heat':circ();c.stroke();T('H',0,1.1);break;case 'co':circ();c.stroke();T('CO',0,.75);break;
 case 'duct':c.strokeRect(-r,-r,r*2,r*2);T('DD',0,.8);break;
 case 'spk':c.strokeRect(-r*.9,-r*.4,r*.5,r*.8);c.beginPath();c.moveTo(-r*.4,-r*.4);c.lineTo(r*.5,-r*1.05);c.lineTo(r*.5,r*1.05);c.lineTo(-r*.4,r*.4);c.closePath();c.stroke();break;
 case 'tel':c.beginPath();c.moveTo(0,-r*1.1);c.lineTo(r*1.05,r*.8);c.lineTo(-r*1.05,r*.8);c.closePath();c.fill();break;
 case 'teldata':c.beginPath();c.moveTo(0,-r*1.1);c.lineTo(r*1.05,r*.8);c.lineTo(-r*1.05,r*.8);c.closePath();c.stroke();c.beginPath();c.moveTo(0,-r*1.1);c.lineTo(0,r*.8);c.lineTo(-r*1.05,r*.8);c.closePath();c.fill();break;
 case 'lpanel':c.strokeRect(-r*1.4,-r*.55,r*2.8,r*1.1);c.beginPath();c.moveTo(-r*1.4,r*.55);c.lineTo(r*1.4,-r*.55);c.lineTo(r*1.4,r*.55);c.closePath();c.fill();break;
 case 'tv':circ();c.stroke();T('TV',0,.75);break;case 'wap':circ();c.stroke();T('WAP',0,.56);break;
 case 'cam':c.strokeRect(-r*1.1,-r*.55,r*1.6,r*1.1);c.beginPath();c.moveTo(r*.5,-r*.2);c.lineTo(r*1.2,-r*.55);c.lineTo(r*1.2,r*.55);c.lineTo(r*.5,r*.2);c.closePath();c.stroke();break;
 case 'cr':c.strokeRect(-r,-r*.8,r*2,r*1.6);T('CR',0,.8);break;
 case 'xfmr':c.strokeRect(-r*1.1,-r*1.1,r*2.2,r*2.2);T('T',0,1.2);break;
 case 'meter':circ();c.stroke();T('kWh',0,.55);break;case 'gen':circ();c.stroke();T('G',0,1.2);break;
 case 'ats':c.strokeRect(-r*1.4,-r*.8,r*2.8,r*1.6);T('ATS',0,.7);break;case 'vfd':c.strokeRect(-r*1.4,-r*.8,r*2.8,r*1.6);T('VFD',0,.7);break;
 case 'evse':c.strokeRect(-r*1.1,-r*.8,r*2.2,r*1.6);T('EV',0,.85);break;
 case 'cup':ln(-r*1.6,0,-r*.55,0);circ(r*.55);c.stroke();circ(r*.16);c.fill();break;
 case 'cdn':ln(-r*1.6,0,-r*.55,0);circ(r*.55);c.stroke();c.beginPath();c.arc(0,0,r*.55,-Math.PI/2,Math.PI/2);c.closePath();c.fill();break;
 case 'stub':ln(-r*1.6,0,r*.6,0);ln(r*.6,-r*.55,r*.6,r*.55);ln(r*.9,-r*.55,r*.9,r*.55);break}}
let muZ=null;
function muShape(c,m,live){const t=m.type,P=m.pts,k=1/(muZ||S.zoom),W=m.w*k,SZ=(m.sz||20)*k;c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=m.color;c.fillStyle=m.color;c.lineWidth=W;c.globalAlpha=(m.op||1)*(live?.7:1);if(m.ls==='d')c.setLineDash([W*3.2,W*2]);else if(m.ls==='t')c.setLineDash([.01,W*2.4]);
 const poly=(q,close)=>{c.beginPath();q.forEach((a,i)=>i?c.lineTo(a.x,a.y):c.moveTo(a.x,a.y));if(close)c.closePath()};
 const ga=c.globalAlpha;
 if(t==='pen'||t==='hl'){if(P.length>1){if(t==='hl'){c.globalAlpha=.35*ga;c.setLineDash([]);c.lineWidth=W*5;c.lineCap='butt';c.lineJoin='round'}
   c.beginPath();c.moveTo(P[0].x,P[0].y);if(P.length<3)P.forEach(a=>c.lineTo(a.x,a.y));else{for(let i=1;i<P.length-1;i++)c.quadraticCurveTo(P[i].x,P[i].y,(P[i].x+P[i+1].x)/2,(P[i].y+P[i+1].y)/2);c.lineTo(P[P.length-1].x,P[P.length-1].y)}c.stroke()}}
 else if(t==='line'||t==='arrow'){if(P.length>1){poly(P.slice(0,2));c.stroke();if(t==='arrow'){const a=Math.atan2(P[1].y-P[0].y,P[1].x-P[0].x),L=W*4+10*k;c.beginPath();c.moveTo(P[1].x,P[1].y);c.lineTo(P[1].x-L*Math.cos(a-.45),P[1].y-L*Math.sin(a-.45));c.moveTo(P[1].x,P[1].y);c.lineTo(P[1].x-L*Math.cos(a+.45),P[1].y-L*Math.sin(a+.45));c.stroke()}}}
 else if(t==='poly'){if(P.length>1){poly(P);c.stroke()}}
 else if(t==='area'){if(P.length>1){poly(P,P.length>2);if(m.fill&&P.length>2){c.globalAlpha=.2*ga;c.fill();c.globalAlpha=ga}c.stroke()}}
 else if(t==='rect'||t==='hr'){if(P.length>1){const b=rb(P[0],P[1]);if(t==='hr'){c.globalAlpha=.35*ga;c.fillRect(b.x,b.y,b.w,b.h)}else{if(m.fill){c.globalAlpha=.2*ga;c.fillRect(b.x,b.y,b.w,b.h);c.globalAlpha=ga}c.strokeRect(b.x,b.y,b.w,b.h)}}}
 else if(t==='ell'){if(P.length>1){const b=rb(P[0],P[1]);c.beginPath();c.ellipse(b.x+b.w/2,b.y+b.h/2,Math.max(b.w/2,.1),Math.max(b.h/2,.1),0,0,7);if(m.fill){c.globalAlpha=.2*ga;c.fill();c.globalAlpha=ga}c.stroke()}}
 else if(t==='cloud'){if(P.length>1){const b=rb(P[0],P[1]);const cs=[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}];const bump=Math.max(10*k,W*4+8*k);c.beginPath();let first=true;
   cs.forEach((a,i)=>{const e=cs[(i+1)%4],len=Math.hypot(e.x-a.x,e.y-a.y),n=Math.max(1,Math.round(len/bump));for(let k=0;k<n;k++){const p0={x:a.x+(e.x-a.x)*k/n,y:a.y+(e.y-a.y)*k/n},p1={x:a.x+(e.x-a.x)*(k+1)/n,y:a.y+(e.y-a.y)*(k+1)/n},mx=(p0.x+p1.x)/2,my=(p0.y+p1.y)/2,r=Math.hypot(p1.x-p0.x,p1.y-p0.y)/2,th=Math.atan2(p0.y-my,p0.x-mx);if(first){c.moveTo(p0.x,p0.y);first=false}c.arc(mx,my,r,th,th+Math.PI,false)}});c.closePath();if(m.fill){c.globalAlpha=.15*ga;c.fill();c.globalAlpha=ga}c.stroke()}}
 else if(t==='dim'){if(P.length>1){const a=P[0],b=P[1],d=dist(a,b),k=ppf(),an=Math.atan2(b.y-a.y,b.x-a.x),nx=-Math.sin(an)*10*k,ny=Math.cos(an)*10*k;poly([a,b]);c.stroke();c.beginPath();c.moveTo(a.x-nx,a.y-ny);c.lineTo(a.x+nx,a.y+ny);c.moveTo(b.x-nx,b.y-ny);c.lineTo(b.x+nx,b.y+ny);c.stroke();
   if(d>2){let txt=k?fmtLen(d/k):Math.round(d)+' px';if(/^\d+(\.\d+)?$/.test(txt))txt+="'";c.font='700 '+Math.max(12*k,SZ*.8)+'px system-ui';const tw=c.measureText(txt).width;c.save();c.translate((a.x+b.x)/2,(a.y+b.y)/2);let ra=an;if(ra>Math.PI/2||ra<-Math.PI/2)ra+=Math.PI;c.rotate(ra);c.lineWidth=5*k;c.strokeStyle='#fff';c.strokeText(txt,-tw/2,-6*k);c.fillText(txt,-tw/2,-6*k);c.restore()}}}
 else if(t==='check'||t==='xmark'||t==='num'||t==='delta'||t==='sym'){c.setLineDash([]);/* symbols keep their size on the drawing (dsz, sheet units); other marks stay the same on screen */const r=t==='sym'?(m.dsz||m.sz||20)*.7:SZ*.7,x=P[0].x,y=P[0].y;m._bb={x:x-r*1.5,y:y-r*1.5,w:r*3,h:r*3};c.translate(x,y);if(m.rot)c.rotate(m.rot*Math.PI/180);c.lineWidth=Math.max(2*k,W);c.lineJoin='round';
  if(t==='check'){c.lineWidth=Math.max(3*k,W*1.3);c.beginPath();c.moveTo(-r,0);c.lineTo(-r*.3,r*.75);c.lineTo(r,-r*.8);c.stroke()}
  else if(t==='xmark'){c.lineWidth=Math.max(3*k,W*1.3);c.beginPath();c.moveTo(-r*.8,-r*.8);c.lineTo(r*.8,r*.8);c.moveTo(r*.8,-r*.8);c.lineTo(-r*.8,r*.8);c.stroke()}
  else if(t==='num'){c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle='#fff';c.font='800 '+r*1.05+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(m.text||'',0,r*.06)}
  else if(t==='delta'){c.beginPath();c.moveTo(0,-r*1.1);c.lineTo(r*1.05,r*.8);c.lineTo(-r*1.05,r*.8);c.closePath();c.stroke();c.font='800 '+r*.9+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(m.text||'',0,r*.22)}
  else{c.lineWidth=Math.max(r*.11,.5/(muZ||S.zoom));muSym(c,m.sym||'duplex',r)}}
 else if(t==='text'||t==='call'||t==='stamp'){c.setLineDash([]);if(t==='stamp'&&m.rot){c.translate(P[0].x,P[0].y);c.rotate(m.rot*Math.PI/180);c.translate(-P[0].x,-P[0].y)}const txt=m.text||'';const lines=txt.split('\n');let fs=SZ||20;c.font=(t==='stamp'?'900 ':'600 ')+fs+'px system-ui';const tw=Math.max(8,...lines.map(s=>c.measureText(s).width)),lh=fs*1.2,pad=fs*.45;
  if(t==='text'){const x=P[0].x,y=P[0].y,h=lines.length*lh;m._bb={x:x-pad/2,y:y-pad/2,w:tw+pad,h:h+pad};if(m.fill){c.fillStyle='#fff';c.globalAlpha=.9*ga;c.fillRect(m._bb.x,m._bb.y,m._bb.w,m._bb.h);c.globalAlpha=ga;c.lineWidth=Math.max(1.5*k,W/2);c.strokeRect(m._bb.x,m._bb.y,m._bb.w,m._bb.h);c.fillStyle=m.color}
   c.textBaseline='top';lines.forEach((s,i)=>{if(!m.fill){c.lineWidth=fs/5;c.strokeStyle='#fff';c.strokeText(s,x,y+i*lh)}c.fillText(s,x,y+i*lh)})}
  else if(t==='call'){if(P.length>1){const x=P[1].x,y=P[1].y,h=lines.length*lh;const bw=tw+pad*2,bh=h+pad*2;m._bb={x,y,w:bw,h:bh};const cx=x+bw/2,cy=y+bh/2;const e=segBox(P[0],{x,y,w:bw,h:bh});c.lineWidth=Math.max(1.5*k,W/2);poly([P[0],e]);c.stroke();const a=Math.atan2(e.y-P[0].y,e.x-P[0].x),L=W*3+9*k;c.beginPath();c.moveTo(P[0].x,P[0].y);c.lineTo(P[0].x+L*Math.cos(a-.4),P[0].y+L*Math.sin(a-.4));c.lineTo(P[0].x+L*Math.cos(a+.4),P[0].y+L*Math.sin(a+.4));c.closePath();c.fill();
   c.fillStyle='#fff';c.globalAlpha=.95*ga;c.fillRect(x,y,bw,bh);c.globalAlpha=ga;c.strokeRect(x,y,bw,bh);c.fillStyle=m.color;c.textBaseline='top';lines.forEach((s,i)=>c.fillText(s,x+pad,y+pad+i*lh))}}
  else{const d=new Date(),ds=(d.getMonth()+1)+'/'+d.getDate()+'/'+String(d.getFullYear()).slice(2);const ss=m.date||ds;if(!m.date&&!live)m.date=ss;const sf=fs*.45;c.font='600 '+sf+'px system-ui';const dw=c.measureText(ss).width;c.font='900 '+fs+'px system-ui';const bw=Math.max(tw,dw)+pad*2,bh=fs*1.15+sf*1.3+pad*1.2;const x=P[0].x-bw/2,y=P[0].y-bh/2;m._bb={x,y,w:bw,h:bh};
   c.lineWidth=Math.max(2*k,fs/9);c.beginPath();const r=fs*.25;c.moveTo(x+r,y);c.arcTo(x+bw,y,x+bw,y+bh,r);c.arcTo(x+bw,y+bh,x,y+bh,r);c.arcTo(x,y+bh,x,y,r);c.arcTo(x,y,x+bw,y,r);c.closePath();c.fillStyle='#fff';c.globalAlpha=.8*ga;c.fill();c.globalAlpha=ga;c.stroke();c.fillStyle=m.color;c.textBaseline='top';c.textAlign='center';c.fillText(txt,P[0].x,y+pad*.7);c.font='600 '+sf+'px system-ui';c.fillText(ss,P[0].x,y+pad*.7+fs*1.15)}}
 c.restore()}
function segBox(p,b){const cx=b.x+b.w/2,cy=b.y+b.h/2,dx=p.x-cx,dy=p.y-cy;if(!dx&&!dy)return{x:cx,y:b.y};const s=Math.min(dx?(b.w/2)/Math.abs(dx):1e9,dy?(b.h/2)/Math.abs(dy):1e9);return{x:cx+dx*s,y:cy+dy*s}}
function drawMarks(c){if(!MU.show&&S.tool!=='mu')return;S.marks.filter(m=>m.page===S.page).forEach(m=>muShape(c,m,false));
 if(S.tool!=='mu')return;const s=muSel();if(s){const b=muBox(s),e=6/S.zoom;c.save();c.strokeStyle='#0a84ff';c.lineWidth=1.8/S.zoom;c.setLineDash([6/S.zoom,4/S.zoom]);c.strokeRect(b.x-e,b.y-e,b.w+2*e,b.h+2*e);c.restore()}
 const col=MU[muCK(MU.t)],base={color:col,w:MU.w,fill:MU.fill,sz:MU.sz,text:MU.t==='stamp'?MU.stamp:''};let pv=null;
 if(MU.d&&MU.d.t!=='select'){const d=MU.d;pv=Object.assign({type:d.t,pts:MU_FREE.includes(d.t)?d.pts:[d.a,d.b||d.a]},base)}
 else if(S.pts.length&&MU.t!=='select'){const pts=S.pts.concat(S.hover?[S.hover]:[]);pv=Object.assign({type:MU.t,pts},base)}
 if(pv&&pv.pts.length){if(pv.type==='call'&&pv.pts.length>1&&!pv.text)pv.text=' ';muShape(c,pv,true)}}
/* creating, editing */
function muAdd(o){const m=Object.assign({id:uid(),page:S.page,color:MU[muCK(o.type)],w:MU.w,fill:MU.fill,sz:MU.sz,ls:MU.ls,op:MU.op},o);S.marks.push(m);save();S.pts=[];MU.d=null;draw();panel();muSync();return m}
function muFinish(){const t=MU.t;if((MU_MULTI.includes(t)||MU_FREE.includes(t))&&S.pts.length>=2){muAdd({type:t,pts:S.pts.slice()});msg('<b>'+muName(t)+'</b> added.')}else msg('Need at least 2 points.',true)}
function muText(m,isNew){MU.pend={m,isNew};$('#muTxt').value=m.text||'';$('#muSz').value=String((m.type==='stamp'?(m.sz||28)-8:m.sz)||MU.sz);$('#muBox').checked=!!m.fill;$('#muBoxL').classList.toggle('hide',m.type!=='text');$('#muDel').classList.toggle('hide',isNew);$('#muDlg').showModal();setTimeout(()=>$('#muTxt').focus(),60)}
$('#muCancel').onclick=()=>{MU.pend=null;S.pts=[];$('#muDlg').close();draw()};
$('#muSave').onclick=()=>{const p=MU.pend;if(!p)return;const m=p.m;m.text=$('#muTxt').value.replace(/\s+$/,'');m.sz=+$('#muSz').value+(m.type==='stamp'?8:0);if(m.type==='text')m.fill=$('#muBox').checked;
 if(p.isNew){if(!m.text){MU.pend=null;$('#muDlg').close();S.pts=[];draw();return}S.marks.push(m);MU.sel=m.id}MU.pend=null;S.pts=[];save();$('#muDlg').close();draw();panel();muSync()};
$('#muDel').onclick=()=>{const p=MU.pend;if(p&&!p.isNew){S.marks=S.marks.filter(x=>x!==p.m);MU.sel=null;save()}MU.pend=null;$('#muDlg').close();draw();panel();muSync()};
function muDelete(){const m=muSel();if(!m)return;S.marks=S.marks.filter(x=>x!==m);MU.sel=null;MU.conf=false;save();draw();panel();muSync()}
function muMoveBy(m,dx,dy){m.pts.forEach(q=>{q.x+=dx;q.y+=dy})}
function muUndo(){if(S.pts.length){S.pts.pop();draw();muSync();return}const l=S.marks.filter(m=>m.page===S.page);if(!l.length){msg('No markups on this page.',true);return}const m=l[l.length-1];S.marks=S.marks.filter(x=>x!==m);if(MU.sel===m.id)MU.sel=null;save();draw();panel();muSync()}
function muClick(p){const t=MU.t;
 if(MU.mv){const m=muSel();MU.mv=false;if(m){const b=muBox(m);muMoveBy(m,p.x-(b.x+b.w/2),p.y-(b.y+b.h/2));save();draw();msg('Moved.')}muSync();return}
 if(t==='select'){const h=muHit(p);MU.sel=h?h.id:null;MU.conf=false;draw();muSync();return}
 if(t==='erase'){const h=muHit(p);if(h){S.marks=S.marks.filter(x=>x!==h);save();draw();panel()}return}
 if(t==='text'){muText({id:uid(),page:S.page,type:'text',pts:[p],color:MU.c,w:MU.w,fill:false,sz:MU.sz,text:''},true);return}
 if(t==='stamp'){if(MU.stamp==='Custom text…'){muText({id:uid(),page:S.page,type:'stamp',pts:[p],color:MU.c,w:MU.w,fill:false,sz:MU.sz+8,text:''},true);return}muAdd({type:'stamp',pts:[p],text:MU.stamp,sz:MU.sz+8});return}
 if(t==='check'||t==='xmark'||t==='sym'){muAdd(t==='sym'?{type:t,pts:[p],sym:MU.sym,dsz:MU.ssz||16,rot:MU.srot||0}:{type:t,pts:[p]});return}
 if(t==='num'||t==='delta'){const n=1+Math.max(0,...S.marks.filter(x=>x.type===t).map(x=>+x.text||0));muAdd({type:t,pts:[p],text:String(n)});return}
 if(t==='call'){S.pts.push(p);if(S.pts.length===2){muText({id:uid(),page:S.page,type:'call',pts:S.pts.slice(),color:MU.c,w:MU.w,fill:false,sz:MU.sz,text:''},true)}else{draw();msg('Now tap where the note goes.')}return}
 if(MU_TWO.includes(t)){S.pts.push(p);if(S.pts.length===2)muAdd({type:t,pts:S.pts.slice()});else{S.hover=null;draw();msg('Tap the second point.')}return}
 S.pts.push(p);S.hover=null;draw();muSync();msg('<b>'+muName(t)+'</b>: '+S.pts.length+' point'+(S.pts.length>1?'s':'')+'. Tap more, then Finish.')}
ov.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||S.tool!=='mu'||e.button)return;const p=ptr(e),t=MU.t;if(MU.mv)return;
 if(t==='select'){const h=muHit(p);if(!h)return;MU.sel=h.id;MU.d={t,last:p,x:e.clientX,y:e.clientY,moved:false,m:h};draw();muSync();return}
 if(!(MU_TWO.includes(t)||MU_FREE.includes(t))||S.pts.length)return;
 MU.d={t,a:p,b:null,pts:[p],x:e.clientX,y:e.clientY,moved:false}});
ov.addEventListener('pointermove',e=>{const d=MU.d;if(!d||S.tool!=='mu')return;const p=ptr(e);if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)d.moved=true;if(!d.moved)return;
 if(d.t==='select'){muMoveBy(d.m,p.x-d.last.x,p.y-d.last.y);d.last=p}else if(MU_FREE.includes(d.t))d.pts.push(p);else d.b=p;draw()});
const muUp=()=>{const d=MU.d;if(!d)return;MU.d=null;if(!d.moved){draw();return}lastG=Date.now();
 if(d.t==='select'){save();draw();return}
 if(MU_FREE.includes(d.t)){if(d.pts.length>1)muAdd({type:d.t,pts:d.pts});else draw();return}
 if(d.b)muAdd({type:d.t,pts:[d.a,d.b]});else draw()};
ov.addEventListener('pointerup',muUp);ov.addEventListener('pointercancel',()=>{MU.d=null;draw()});
/* toolbar */
$('#mubar').addEventListener('click',e=>{const t=e.target.closest('[data-mt],[data-mc],button');if(!t)return;
 if(t.dataset.mt){muTool(t.dataset.mt);return}
 if(t.dataset.mc){muColor(t.dataset.mc);return}
 const id=t.id;if(id==='muEdit'){const m=muSel();if(m)muText(m,false)}else if(id==='muMove'){MU.mv=!MU.mv;if(MU.mv)msg('Tap where the markup should go.');muSync()}
 else if(id==='muDelB'){if(MU.conf)muDelete();else{MU.conf=true;muSync()}}else if(id==='muDone')muFinish();else if(id==='muPng')muSaveImg();else if(id==='muUndo')muUndo();else if(id==='muClose')setTool('pan')});
async function muSaveImg(){msg('Preparing the image…');const b=await pageBlob(2.5);if(!b){msg('Open a drawing first.',true);return}const ok=await dlSave(safeName((S.formName||prjCur().name)+' page '+S.page)+'.png',b);msg(ok?'Image saved.':'Image not saved.',!ok)}
function muColor(c){const m=muSel();if(m){m.color=c;save()}else{MU[muCK(MU.t)]=c;muSaveP()}if(m)muSaveP();draw();muSync()}
$('#muCol').addEventListener('input',e=>muColor(e.target.value));
$('#muW').onchange=e=>{const m=muSel();if(m){m.w=+e.target.value;save()}MU.w=+e.target.value;muSaveP();draw()};
$('#muFill').onchange=e=>{const m=muSel();if(m){m.fill=e.target.checked;save()}MU.fill=e.target.checked;muSaveP();draw()};
$('#muSzS').onchange=e=>{const m=muSel();if(m){m.sz=+e.target.value+(m.type==='stamp'?8:0);save()}MU.sz=+e.target.value;muSaveP();draw()};
$('#muStamp').onchange=e=>{const m=muSel();if(m&&m.type==='stamp'&&e.target.value!=='Custom text…'){m.text=e.target.value;save()}MU.stamp=e.target.value;muSaveP();draw()};
$('#muLs').onchange=e=>{const m=muSel();if(m){m.ls=e.target.value;save()}MU.ls=e.target.value;muSaveP();draw()};
$('#muOp').onchange=e=>{const m=muSel();if(m){m.op=+e.target.value;save()}MU.op=+e.target.value;muSaveP();draw()};
function symPrev(cv,k,col){const c=cv.getContext('2d'),W=cv.width;c.clearRect(0,0,W,W);c.save();c.translate(W/2-(['gfci','wp','usb'].includes(k)?W*.1:0),W/2+(['gfci','wp','usb'].includes(k)?W*.06:0));c.strokeStyle=c.fillStyle=col||getComputedStyle(document.body).color;c.lineWidth=W/22;c.lineCap='round';c.lineJoin='round';muSym(c,k,W*.26);c.restore()}
function symBtn(k){const b=$('#muSymB');if(!b)return;symPrev(b.querySelector('canvas'),k);b.querySelector('span').textContent=(MU_SYMS.find(x=>x[0]===k)||[0,'Symbol'])[1]}
function symPick(){const d=$('#symDlg'),cur=(muSel()&&muSel().type==='sym')?muSel().sym:MU.sym;
 d.querySelector('.symBody').innerHTML=MU_SYMG.map(([g,L])=>'<h3>'+g+'</h3><div class="symGrid">'+L.map(([k,n])=>'<button data-sk="'+k+'" class="'+(k===cur?'on':'')+'"><canvas width="96" height="96"></canvas><span>'+n+'</span></button>').join('')+'</div>').join('');
 d.querySelectorAll('.symGrid button').forEach(b=>symPrev(b.querySelector('canvas'),b.dataset.sk));d.showModal()}
$('#muSymB').onclick=symPick;
$('#symDlg').addEventListener('click',e=>{const b=e.target.closest('[data-sk]');if(b){const s=$('#muSym');s.value=b.dataset.sk;s.onchange({target:s});$('#symDlg').close();muSync()}if(e.target.closest('#symClose'))$('#symDlg').close()});
$('#muSym').onchange=e=>{const m=muSel();if(m&&m.type==='sym'){m.sym=e.target.value;save()}MU.sym=e.target.value;muSaveP();draw()};
$('#muRot').onclick=()=>{const m=muSel();if(m){m.rot=((m.rot||0)+90)%360;save();draw()}else{MU.srot=((MU.srot||0)+90)%360;muSaveP()}muSync()};
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('#muSSz [data-ssz]');if(!b)return;const m=muSel(),a=b.dataset.ssz,cur=m&&m.type==='sym'?(m.dsz||m.sz||20):(MU.ssz||16),st=v=>Math.max(3,Math.min(400,Math.round(v*10)/10));
 if(a==='all'&&m){S.marks.forEach(x=>{if(x.type==='sym'&&x.page===m.page)x.dsz=cur});save();draw();if(typeof toast==='function')toast('All symbols on this page set to '+cur);return}
 const v=st(a==='+'?cur*1.2:cur/1.2);if(m&&m.type==='sym'){m.dsz=v;save()}MU.ssz=v;muSaveP();draw();muSync()});
$('#muDup').onclick=()=>{const m=muSel();if(!m)return;const c=JSON.parse(JSON.stringify(m));delete c._bb;c.id=uid();c.pts.forEach(q=>{q.x+=24;q.y+=24});S.marks.push(c);MU.sel=c.id;save();draw();panel();muSync()};
$('#muFront').onclick=()=>{const m=muSel();if(!m)return;S.marks=S.marks.filter(x=>x!==m);S.marks.push(m);save();draw();panel()};
$('#muCopy').onchange=e=>{const m=muSel(),v=e.target.value;e.target.value='';if(!m||!v)return;const pgs=v==='next'?(S.page<S.pages?[S.page+1]:[]):Array.from({length:S.pages},(_,i)=>i+1).filter(x=>x!==S.page);pgs.forEach(pg=>{const c=JSON.parse(JSON.stringify(m));delete c._bb;c.id=uid();c.page=pg;S.marks.push(c)});save();panel();msg(pgs.length?'Copied to '+pgs.length+' page'+(pgs.length>1?'s':'')+'.':'There is no next page.',!pgs.length)};
/* side list */
function showLog(){dbg('log opened | pdfjsLib',!!window.pdfjsLib,'| doc',!!S.doc,'| img',!!S.img,'| pages',S.pages);$('#logTx').textContent=LOG.join('\n');const d=$('#logDlg');if(!d.open)d.showModal()}
$('#logClose').onclick=()=>$('#logDlg').close();$('#logClear').onclick=()=>{LOG.length=0;$('#logTx').textContent=''};
$('#logCopy').onclick=async()=>{const t=LOG.join('\n');try{await navigator.clipboard.writeText(t);$('#logCopy').textContent='Copied'}catch(e){const r=document.createRange();r.selectNodeContents($('#logTx'));const g=getSelection();g.removeAllRanges();g.addRange(r);try{document.execCommand('copy');$('#logCopy').textContent='Copied'}catch(e2){$('#logCopy').textContent='Select the text and copy'}}setTimeout(()=>$('#logCopy').textContent='Copy log',2000)};
document.addEventListener('click',e=>{if(e.target.closest('[data-log]'))showLog();if(e.target.closest('[data-about]'))$('#abDlg').showModal()});$('#abClose').onclick=()=>$('#abDlg').close();
/* ===== App colors ===== */
const COLSETS=[['Midnight + copper','#0B1B2B','#F0812F'],['Steel + safety yellow','#212932','#F2B705'],['Navy + sky blue','#0F2747','#3BA3F5'],['Charcoal + red','#1E2226','#E0393E'],['Forest + lime','#13291E','#8BC34A'],['Slate + teal','#1F2A33','#14B8A6'],['Black + orange','#0A0A0A','#FF7A00'],['Graphite + purple','#1D1B26','#9B6DFF']];
let COL={};try{COL=JSON.parse(localStorage.getItem('pullsheet:colors')||'{}')||{}}catch(e){COL={}}
function hx(h){h=h.replace('#','');return[0,2,4].map(i=>parseInt(h.substr(i,2),16))}
function toHx(a){return'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('')}
function mixC(a,b,t){const A=hx(a),B=hx(b);return toHx(A.map((v,i)=>v+(B[i]-v)*t))}
function lumC(h){const c=hx(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}
function colDark(){return COL.mode==='dark'||(COL.mode!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches)}
function applyCol(){const r=document.documentElement,st=r.style;
 if(COL.mode==='light'||COL.mode==='dark')r.setAttribute('data-theme',COL.mode);else r.removeAttribute('data-theme');
 ['--steel','--steel2','--acc','--accInk','--accDeep'].forEach(k=>st.removeProperty(k));
 if(COL.bar){const dk=colDark(),b=dk?mixC(COL.bar,'#000000',.35):COL.bar;st.setProperty('--steel',b);st.setProperty('--steel2',mixC(b,'#ffffff',.08));const m=document.querySelector('meta[name=theme-color]');if(m)m.content=b}
 if(COL.acc){const a=COL.acc;st.setProperty('--acc',a);st.setProperty('--accInk',lumC(a)>.33?'#14100a':'#ffffff');st.setProperty('--accDeep',colDark()?mixC(a,'#ffffff',.25):mixC(a,'#000000',.3))}}
function saveCol(){try{localStorage.setItem('pullsheet:colors',JSON.stringify(COL))}catch(e){}applyCol();drawCol()}
function drawCol(){const d=$('#colDlg');if(!d)return;
 d.querySelectorAll('.colMode button').forEach(b=>b.classList.toggle('on',(COL.mode||'auto')===b.dataset.m));
 const cs=getComputedStyle(document.documentElement);
 $('#colSets').innerHTML=COLSETS.map((c,i)=>'<button data-cs="'+i+'" class="'+((COL.bar||'#0B1B2B').toUpperCase()===c[1].toUpperCase()&&(COL.acc||'#F0812F').toUpperCase()===c[2].toUpperCase()?'on':'')+'"><i style="background:'+c[1]+'"><b style="background:'+c[2]+'"></b></i>'+c[0]+'</button>').join('');
 $('#colBar').value=COL.bar||'#0b1b2b';$('#colAcc').value=COL.acc||'#f0812f'}
function openCol(){drawCol();$('#colDlg').showModal()}
applyCol();try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyCol)}catch(e){}
document.addEventListener('click',e=>{if(e.target.closest('[data-colors]'))openCol();if(e.target.closest('#brandB')){PT='dash';showView('pm')}
 const m=e.target.closest('#colDlg .colMode button');if(m){COL.mode=m.dataset.m==='auto'?undefined:m.dataset.m;saveCol()}
 const c=e.target.closest('#colSets button');if(c){const k=COLSETS[+c.dataset.cs];if(+c.dataset.cs===0){delete COL.bar;delete COL.acc}else{COL.bar=k[1];COL.acc=k[2]}saveCol()}});
$('#colBar').addEventListener('input',e=>{COL.bar=e.target.value;saveCol()});$('#colAcc').addEventListener('input',e=>{COL.acc=e.target.value;saveCol()});
$('#colReset').onclick=()=>{COL={};saveCol()};$('#colClose').onclick=()=>$('#colDlg').close();

function muPanel(){const el=$('#muList');if(!el)return;const l=S.marks.filter(m=>m.page===S.page);
 el.innerHTML='<label class="fl"><input type="checkbox" id="muShow"'+(MU.show?' checked':'')+'> Show markups on the plan</label><div class="sub" style="margin:4px 0">'+(S.marks.length?l.length+' on this page · '+S.marks.length+' in all':'None yet. Tap Markup at the top to start.')+'</div>';
 l.slice().reverse().forEach(m=>{const d=document.createElement('div');d.className='row'+(m.id===MU.sel?' act':'');d.innerHTML='<span class="dot" style="background:'+esc(m.color)+';border:1px solid #888"></span><span class="grow"><span class="nm">'+esc(muName(m.type))+'</span><span class="sub">'+esc((m.text||'').replace(/\n/g,' ').slice(0,60))+'</span></span>';
  d.onclick=()=>{MU.sel=m.id;MU.t='select';if(S.tool!=='mu')muOn();else muTool('select');MU.sel=m.id;const b=muBox(m);centerOn(b.x+b.w/2,b.y+b.h/2);draw();muSync()};el.appendChild(d)});
 if(l.length){const b=document.createElement('button');b.className='full';b.textContent=MU.confP?'Tap again to clear this page':'Clear markups on this page';b.onclick=()=>{if(MU.confP){S.marks=S.marks.filter(m=>m.page!==S.page);MU.sel=null;MU.confP=false;save();draw()}else MU.confP=true;muPanel()};el.appendChild(b)}
 const cb=$('#muShow');if(cb)cb.onchange=e=>{MU.show=e.target.checked;muSaveP();draw()}}

/* ---------- stop browser page-zoom everywhere (the plan zooms itself) ---------- */
/* Pinch, Ctrl/Cmd + wheel and Ctrl/Cmd +/- zoom the drawing only, never the menus. */
function pzAbs(z,cx,cy){const r=view.getBoundingClientRect();if(!(cx>=r.left&&cx<=r.right&&cy>=r.top&&cy<=r.bottom)){cx=r.left+r.width/2;cy=r.top+r.height/2}zoomTo(z,cx,cy)}
const planOn=()=>$('#asm').classList.contains('hide')&&!!S.base.w;
window.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;e.preventDefault();if(!planOn())return;
 const k=Math.min(1.25,Math.max(0.8,Math.exp(-e.deltaY*(e.deltaMode===1?0.05:0.01))));pzAbs(S.zoom*k,e.clientX,e.clientY)},{passive:false,capture:true});
window.addEventListener('wheel',e=>{if(e.ctrlKey||e.metaKey||!planOn())return;if(!e.target.closest||!e.target.closest('#view'))return;
 const m=e.deltaMode===1?16:e.deltaMode===2?view.clientHeight:1;view.scrollLeft+=e.deltaX*m;view.scrollTop+=e.deltaY*m;e.preventDefault()},{passive:false});
let gz=1;
/* sharp detail layer: redraws just the visible part of the page at full screen resolution so zoomed-in plans stay crisp */
const dt=$('#dt');let dtT=0,dtTask=null,dtBusy=false,dtAgain=false,dtZ=0,dtSX=0,dtSY=0,dtId=0,dtM=0,dtVW=0,dtVH=0,dtPg=0,dtDoc=null;
function dtFollow(){if(dt.style.visibility!=='visible')return;if(Math.abs(S.zoom-dtZ)>1e-6){dt.style.visibility='hidden';return}dt.style.transform='translate('+(dtSX-view.scrollLeft-dtM)+'px,'+(dtSY-view.scrollTop-dtM)+'px)'}
function dtSched(){clearTimeout(dtT);if(dtTask){try{dtTask.cancel()}catch(e){}}dtT=setTimeout(dtDraw,150)}
async function dtDraw(){
 if(!S.doc&&!S.img)return;if(dtBusy||rBusy){dtAgain=true;dtSched();return}dtBusy=true;if(window.psPF)psPF.stop();
 try{const id=++dtId,d=Math.min(window.devicePixelRatio||1,2),z=S.zoom,have=pc.width/S.base.w;
  if(!(S.base.w>0)||have>=z*d*0.95){dt.style.visibility='hidden';return}
  const vw=view.clientWidth,vh=view.clientHeight,cap=window.psIpad?7e6:12e6,C=cap/(d*d),m=Math.max(0,Math.min(Math.max(vw,vh)*.5,Math.floor((Math.sqrt((vw-vh)*(vw-vh)+4*C)-(vw+vh))/4))),W=Math.round((vw+2*m)*d),H=Math.round((vh+2*m)*d),sr=$('#stage').getBoundingClientRect(),vr=view.getBoundingClientRect();
  const ox=sr.left-vr.left-view.clientLeft+m,oy=sr.top-vr.top-view.clientTop+m,sx=view.scrollLeft,sy=view.scrollTop;
  if(dt.style.visibility==='visible'&&Math.abs(dtZ-z)<1e-6&&dtDoc===(S.doc||S.img)&&dtPg===S.page&&dtVW===vw&&dtVH===vh&&Math.abs(sx-dtSX)<=dtM-8&&Math.abs(sy-dtSY)<=dtM-8)return;
  const tmp=document.createElement('canvas');tmp.width=W;tmp.height=H;const g=tmp.getContext('2d');
  g.fillStyle='#fff';g.fillRect(ox*d,oy*d,S.base.w*z*d,S.base.h*z*d);
  if(S.doc){const p=await S.doc.getPage(S.page);const vp=p.getViewport({scale:z*d,offsetX:ox*d,offsetY:oy*d});
   store.set('takeoff:rend','1');dtTask=p.render({canvasContext:g,viewport:vp,background:'rgba(0,0,0,0)'});await dtTask.promise;dtTask=null;store.set('takeoff:rend','')}
  else{g.imageSmoothingQuality='high';g.save();g.setTransform(z*d,0,0,z*d,ox*d,oy*d);g.drawImage(S.img,0,0,S.base.w,S.base.h);g.restore()}
  if(id!==dtId||Math.abs(S.zoom-z)>1e-6){tmp.width=0;return}
  dt.width=W;dt.height=H;dt.style.width=(vw+2*m)+'px';dt.style.height=(vh+2*m)+'px';dt.getContext('2d').drawImage(tmp,0,0);tmp.width=0;
  dtZ=z;dtSX=sx;dtSY=sy;dtM=m;dtVW=vw;dtVH=vh;dtPg=S.page;dtDoc=S.doc||S.img;dt.style.visibility='visible';dt.style.transform='translate('+(sx-view.scrollLeft-m)+'px,'+(sy-view.scrollTop-m)+'px)';
  if(dtId===id&&!dtAgain)dbg('detail layer',W+'x'+H,'zoom',z.toFixed(2))
 }catch(e){dtTask=null;store.set('takeoff:rend','');if(!/cancel/i.test((e&&(e.name||e.message))||''))dbg('detail layer failed',e)}finally{dtBusy=false;if(dtAgain){dtAgain=false;dtSched()}}}
view.addEventListener('scroll',()=>{dtFollow();dtSched()},{passive:true});
/* on-screen zoom controls: work with finger, mouse and trackpad, and only ever zoom the drawing */
{const zp=$('#zp'),zc=$('#zc'),zr=$('#zr');let d=null;
 const vc=()=>{const r=view.getBoundingClientRect();return{x:r.left+view.clientWidth/2,y:r.top+view.clientHeight/2}};
 const step=f=>{const c=vc();zoomTo(S.zoom*f,c.x,c.y)};
 $('#zpIn').onclick=()=>step(1.4);$('#zpOut').onclick=()=>step(1/1.4);$('#zpFit').onclick=()=>$('#fit').click();
 const stop=()=>{zc.classList.add('hide');$('#zpBox').classList.remove('on');d=null;zr.style.display='none'};
 $('#zpBox').onclick=()=>{if(!zc.classList.contains('hide')){stop();return}const r=view.getBoundingClientRect();Object.assign(zc.style,{left:r.left+'px',top:r.top+'px',width:view.clientWidth+'px',height:view.clientHeight+'px'});zc.classList.remove('hide');$('#zpBox').classList.add('on')};
 $('#zx').onclick=stop;$('#zx').addEventListener('pointerdown',e=>e.stopPropagation());
 zc.addEventListener('pointerdown',e=>{if(e.target.id==='zx')return;e.preventDefault();d={x:e.clientX,y:e.clientY,x2:e.clientX,y2:e.clientY};try{zc.setPointerCapture(e.pointerId)}catch(x){}});
 zc.addEventListener('pointermove',e=>{if(!d)return;d.x2=e.clientX;d.y2=e.clientY;const r=zc.getBoundingClientRect();if(Math.hypot(d.x2-d.x,d.y2-d.y)>8){Object.assign(zr.style,{display:'block',left:Math.min(d.x,d.x2)-r.left+'px',top:Math.min(d.y,d.y2)-r.top+'px',width:Math.abs(d.x2-d.x)+'px',height:Math.abs(d.y2-d.y)+'px'})}});
 zc.addEventListener('pointerup',e=>{if(!d)return;const a=d;stop();const w=Math.abs(a.x2-a.x),h=Math.abs(a.y2-a.y),vr=view.getBoundingClientRect();
  let cx,cy,z;if(w>20&&h>20){cx=(a.x+a.x2)/2;cy=(a.y+a.y2)/2;z=S.zoom*Math.min(view.clientWidth/w,view.clientHeight/h)*0.95}else{cx=a.x;cy=a.y;z=S.zoom*2}
  zoomTo(z,cx,cy);const vcn=vc();view.scrollLeft+=cx-vcn.x;view.scrollTop+=cy-vcn.y;draw()});
 zc.addEventListener('pointercancel',stop);
 window.zpSync=()=>{const on=view.offsetParent!==null&&planOn();zp.classList.toggle('hide',!on);if(!on)stop()}}
/* If the browser zooms the whole page (trackpad pinch), turn it into a drawing zoom and snap the page back so menus keep their size. */
if(window.visualViewport){let last=1,n=0;const vv=visualViewport,meta=document.querySelector('meta[name=viewport]'),base=meta?meta.content:'';
  const reset=()=>{if(!meta)return;meta.content=base+', minimum-scale=1.0';setTimeout(()=>{meta.content=base;try{scrollTo(0,0)}catch(e){}},60)};
  vv.addEventListener('resize',()=>{const sc=vv.scale;if(n++<6)dbg('page zoom event, scale',sc.toFixed(3));
    if(sc>0.995&&sc<1.005){last=1;return}
    const k=sc/last;last=sc;if(planOn())zoomTo(S.zoom*k,vv.offsetLeft+vv.width/2,vv.offsetTop+vv.height/2);
    clearTimeout(reset.t);reset.t=setTimeout(()=>{reset();last=1},120)})}
window.__nativePinch=function(st,sc,x,y){if(st==='begin')gz=S.zoom;else if(planOn())pzAbs(gz*sc,x,y)};
window.addEventListener('gesturestart',e=>{e.preventDefault();gz=S.zoom},{passive:false,capture:true});
window.addEventListener('gesturechange',e=>{e.preventDefault();if(planOn())pzAbs(gz*e.scale,e.clientX,e.clientY)},{passive:false,capture:true});
window.addEventListener('gestureend',e=>e.preventDefault(),{passive:false,capture:true});
/* Touch screens: two fingers anywhere zoom the drawing and block the browser's own page zoom. */
let td=1,tz=1,tmulti=false;
const tdist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)||1;
document.addEventListener('touchstart',e=>{if(e.touches.length>=2){e.preventDefault();tmulti=true;td=tdist(e.touches);tz=S.zoom}},{passive:false,capture:true});
document.addEventListener('touchmove',e=>{if(e.touches.length>=2){e.preventDefault();tmulti=true;lastG=Date.now();if(planOn()){const t=e.touches;pzAbs(tz*tdist(t)/td,(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2)}}},{passive:false,capture:true});
document.addEventListener('touchend',e=>{if(e.touches.length===1){td=1;tz=S.zoom}if(tmulti){lastG=Date.now();if(!e.touches.length)tmulti=false}},{passive:true,capture:true});
window.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey)return;const k=e.key;
 if(k==='+'||k==='='||k==='-'||k==='_'||k==='0'){e.preventDefault();if(!planOn())return;if(k==='0')$('#fit').click();else{const r=view.getBoundingClientRect();pzAbs(S.zoom*((k==='-'||k==='_')?0.8:1.25),r.left+r.width/2,r.top+r.height/2)}}},{capture:true});

/* ---------- assemblies ---------- */
const A={list:[],sel:null,view:'list',tab:'mat',confirm:null,tq:1,waste:+(store.get('takeoff:waste')||0)||0};const AK='takeoff:assemblies2';
const mk=(d,u,r,n,w,p,pu,sz,k,ic)=>({id:uid(),d,u,r,n,w:0,p,pu,s:sz||'',k:k||0,ic:ic||''});
const JSIZES=['4x4','6x6','8x8','10x10','12x12','16x16','24x24'];
/* bolts: thread x length; nuts and washers: thread only; lag bolts: diameter x length */
const FSIZES=['1/4"-20 x 3/4"','1/4"-20 x 1"','1/4"-20 x 1-1/4"','1/4"-20 x 1-1/2"','1/4"-20 x 2"','5/16"-18 x 1"','5/16"-18 x 1-1/2"','5/16"-18 x 2"','3/8"-16 x 3/4"','3/8"-16 x 1"','3/8"-16 x 1-1/4"','3/8"-16 x 1-1/2"','3/8"-16 x 2"','3/8"-16 x 2-1/2"','3/8"-16 x 3"','3/8"-16 x 4"','1/2"-13 x 1"','1/2"-13 x 1-1/2"','1/2"-13 x 2"','1/2"-13 x 3"','1/2"-13 x 4"','5/8"-11 x 2"','5/8"-11 x 3"'];
const TSIZES=['#10-24','1/4"-20','5/16"-18','3/8"-16','1/2"-13','5/8"-11','3/4"-10'];
const LSIZES=['1/4" x 1-1/2"','1/4" x 2"','1/4" x 3"','5/16" x 2"','5/16" x 3"','3/8" x 2"','3/8" x 3"','3/8" x 4"','1/2" x 4"','1/2" x 6"'];
const CSIZES=['1/2"','3/4"','1"','1-1/4"','1-1/2"','2"','2-1/2"','3"','3-1/2"','4"'];
const WSIZES=['#14','#12','#10','#8','#6','#4','#3','#2','#1','1/0','2/0','3/0','4/0','250 kcmil','300 kcmil','350 kcmil','400 kcmil','500 kcmil'];
const BSIZES=['1-gang','2-gang','3-gang','4" square','4-11/16" square','4" octagon','Round'];
const DEPTHS=['1/2"','5/8"','3/4"','1-1/4"','1-1/2"','2"','2-1/8"','2-3/4"','3-1/2"'];
const isWire=c=>c.k===2||WSIZES.includes(c.s);
const szName=c=>[c.s,c.dp?c.dp+' deep':'',c.cl,c.d].filter(Boolean).join(' ');
const WCOL=[['Black','#111111'],['Red','#d62828'],['Blue','#1d4ed8'],['White','#f5f5f5'],['Brown','#7a4a21'],['Orange','#f08a00'],['Yellow','#f2d000'],['Gray','#8a8f98'],['Green','#2a9d4a'],['Pink','#f06aa5'],['Purple','#7b3fa0'],['Green/Yellow','linear-gradient(90deg,#2a9d4a 60%,#f2d000 60%)'],['Bare copper','#b87333']];
const colHex=n=>(WCOL.find(w=>w[0]===n)||[0,'#888'])[1];
const PACKS=[['exact','Exact amount',0,''],['s5','5 ft stick',5,'stick'],['s10','10 ft stick',10,'stick'],['s20','20 ft stick',20,'stick'],['r250','250 ft roll',250,'roll'],['r500','500 ft roll',500,'roll'],['r1000','1000 ft roll',1000,'roll'],['b25','Box of 25',25,'box'],['b50','Box of 50',50,'box'],['b100','Box of 100',100,'box'],['b250','Box of 250',250,'box']];
function packKey(c){if(c.cust)return'custom';const p=+c.p||0;if(!p)return'exact';const m=PACKS.find(x=>x[2]===p&&x[3]===(c.pu||''));return m?m[0]:'custom'}
/* parts picker library: [name, unit, rule, qty, waste%, pack, packName, takes a size prefix] */
/* parts catalog: name, plain description, optional [icon, rule, qty, pack, unit, kind] */
const CAT=[];
function g(c,ic,k,u,r,n,pk,items){items.forEach(x=>CAT.push({c,d:x[0],t:x[1]||'',ic:x[2]||ic,r:x[3]||r,n:x[4]!==undefined?x[4]:n,pk:x[5]||pk,u:x[6]||u,k:x[7]!==undefined?x[7]:k}))}
g('Conduit','stick',1,'FT','perft',1,'s10',[
 ['EMT conduit','Thin-wall steel tube. The standard indoor conduit.'],
 ['IMC conduit','Intermediate metal conduit. Heavier than EMT, threaded.'],
 ['Rigid conduit (RMC)','Heavy-wall threaded steel. For outdoors and rough areas.'],
 ['Aluminum rigid conduit','Threaded aluminum. Light and corrosion resistant.'],
 ['PVC conduit (Sch 40)','Plastic conduit for underground and wet areas.'],
 ['PVC conduit (Sch 80)','Heavy-wall PVC where it can get hit.'],
 ['ENT (smurf tube)','Blue flexible plastic tube for walls and slabs.','flex','perft',1,'exact'],
 ['Flex conduit (FMC)','Flexible metal conduit for short bends and connections.','flex','perft',1,'exact'],
 ['Liquid-tight flex (LFMC)','Flex with a waterproof jacket. For motors and outdoors.','flex','perft',1,'exact'],
 ['Conduit nipple','Short threaded piece of conduit.','stick','per',1,'exact','EA']]);
g('EMT fittings','conn',1,'EA','per',2,'exact',[
 ['EMT connector (set screw)','Ends a run at a box. Locks on with a set screw.'],
 ['EMT connector (compression)','Ends a run at a box. Seals when tightened.'],
 ['EMT connector (insulated)','Set-screw connector with a plastic throat that protects wire.'],
 ['EMT coupling (set screw)','Joins two pieces of EMT with set screws.','coupling','joints',10],
 ['EMT coupling (compression)','Joins EMT with a sealed compression ring.','coupling','joints',10],
 ['EMT 90 elbow','Factory bend for tight corners.','elbow','per',1],
 ['EMT combination coupling','Joins EMT to rigid or IMC.','coupling','per',1]]);
g('Rigid, PVC and flex fittings','conn',1,'EA','per',1,'exact',[
 ['Rigid coupling','Threaded coupling for rigid or IMC.','coupling','joints',10],
 ['Rigid 90 elbow','Threaded elbow for rigid conduit.','elbow'],
 ['Conduit hub','Watertight connection from conduit to a box.','conn','per',2],
 ['Locknut','Holds a fitting to a box.','hex','per',2],
 ['Insulated bushing','Protects wire where conduit enters a box.','hex','per',2],
 ['Grounding bushing','Insulated bushing with a ground lug.','hex'],
 ['PVC coupling','Glue-on coupling to join PVC.','coupling','joints',10],
 ['PVC terminal adapter (male)','Glues to PVC, threads into a box or fitting.','conn','per',2],
 ['PVC female adapter','Glue-on adapter with female threads.','conn'],
 ['PVC 90 elbow','Sweep elbow for PVC.','elbow'],
 ['PVC 45 elbow','Gentle bend for PVC.','elbow'],
 ['PVC expansion fitting','Lets PVC grow and shrink with temperature.','coupling'],
 ['PVC end bell','Smooth end where conduit comes out of a wall or slab.','conn'],
 ['PVC cap','Seals the end of PVC.','conn'],
 ['PVC cement','Glue for PVC joints.','can','per',1,'exact','EA',0],
 ['Flex connector (straight)','Connects flex to a box.','conn','per',2],
 ['Flex connector (90)','Right-angle flex connector.','conn','per',2],
 ['Liquid-tight connector (straight)','Waterproof connector for liquid-tight flex.','conn','per',2],
 ['Liquid-tight connector (90)','Right-angle waterproof connector.','conn','per',2],
 ['Conduit body (LB)','Pulling elbow with a cover. Wire exits the back.','body'],
 ['Conduit body (LL / LR)','Pulling elbow with a side opening.','body'],
 ['Conduit body (T)','Three-way pulling fitting.','body'],
 ['Conduit body (C)','Straight-through pulling fitting.','body'],
 ['Conduit body cover and gasket','Cover for a conduit body.','plate']]);
g('Supports and fasteners','strap',0,'EA','per',1,'exact',[
 ['One-hole strap','Holds conduit to a wall or ceiling with one screw.','strap','per_len',5,'exact','EA',1],
 ['Bang-on strap (straight)','Hammers onto a beam flange. Pipe runs along the beam.','strap','per_len',5,'exact','EA',1],
 ['Bang-on strap (90)','Hammers onto a beam flange. Pipe crosses the beam.','strap','per',1,'exact','EA',1],
 ['Sliding box bracket','Slides between two studs to hold a box anywhere in the bay.','boxgang','per',1,'exact','EA',-1],
 ['H23 box bracket','Holds a 4" square box to the side of a stud (Caddy H23 style).','boxgang','per',1,'exact','EA',-1],
 ['CJ6 cable support','Holds MC or AC cable to a wood or metal stud (Caddy CJ6 style).','strap','per_len',4,'exact','EA',-1],
 ['Batwing clip','Caddy KX style spring clip. Holds pipe or MC to rod, wire or flange.','strap','per_len',5,'exact','EA',1],
 ['Two-hole strap','Holds conduit with two screws.','strap','per_len',5,'exact','EA',1],
 ['Conduit clamp','Heavy clamp that holds conduit off the wall.','strap','per_len',5,'exact','EA',1],
 ['Strut channel','Metal channel for supports and racks.','strut','per',1,'s10','FT'],
 ['Strut conduit clamp','Holds conduit to strut.','strap','per',1,'exact','EA',1],
 ['Strut spring nut','Slides into strut to take a bolt.','hex'],
 ['Strut fitting (angle or plate)','Joins strut pieces.','strut'],
 ['Beam clamp','Hangs rod or strut from a steel beam.','strap'],
 ['Clevis hanger','Hangs a conduit run from rod.','strap','per',1,'exact','EA',1],
 ['Threaded rod','Hangs strut and trays from the ceiling.','rod','per',1,'exact','FT'],
 ['Rod coupling nut','Joins two lengths of threaded rod.','hex'],
 ['Nut and washer','Hex nut with a flat washer.','hex','per',2],
 ['Concrete screw (Tapcon)','Fastens into concrete or block.','screw','per',2],
 ['Drop-in anchor','Anchor set into concrete to hold rod.','screw'],
 ['Wedge anchor','Heavy anchor for concrete.','screw'],
 ['Toggle bolt','Anchor for hollow walls.','screw'],
 ['Self-drilling screw (TEK)','Drills into metal and fastens.','screw','per',2],
 ['Wood screw','General screw into wood.','screw','per',2],
 ['Sheet metal screw','Fastens into thin metal.','screw','per',2],
 ['Machine screw','Screw for boxes and devices.','screw','per',2],
 ['Ceiling wire clip','Hangs fixtures from the ceiling grid.','strap'],
 ['J-hook','Supports data and low-voltage cable.','strap'],
 ['Cable staple','Fastens cable to wood.','strap'],
 ['Cable tie','Bundles wire and cable.','tape']]);
g('Outlet boxes','boxgang',3,'EA','per',1,'exact',[
 ['Device box (1-gang)','Holds one switch or receptacle.'],
 ['Device box (2-gang)','Holds two devices side by side.'],
 ['Device box (3-gang)','Holds three devices.'],
 ['Device box (4-gang)','Holds four devices.'],
 ['Handy box','Surface-mount utility box for exposed work.'],
 ['Old-work box (1-gang)','Fits into existing drywall.'],
 ['Masonry box','Set into block or concrete.'],
 ['Square box','4 in or 4-11/16 in square. Pick the size.','boxsq'],
 ['Square box extension ring','Adds depth to a square box.','ring'],
 ['Octagon box','Ceiling box for light fixtures.','boxoct'],
 ['Weatherproof box (1-gang)','Wet-location box with threaded hubs.'],
 ['Weatherproof box (2-gang)','Two-gang wet-location box.'],
 ['Floor box','Recessed box set in the floor.','boxsq'],
 ['Fixture support bar','Bar hanger that holds a ceiling box.','strap']]);
g('Covers and plates','plate',3,'EA','per',1,'exact',[
 ['Mud ring (raised cover)','Raised cover for a square box. Sets the drywall depth.','ring'],
 ['Square blank cover','Closes off a square box.'],
 ['Square device cover','Square box cover with a hole for a device.'],
 ['Cover plate (duplex)','Wall plate for a receptacle.','receptacle'],
 ['Cover plate (switch)','Wall plate for a toggle switch.','switch'],
 ['Cover plate (decor)','Wall plate for decorator devices.'],
 ['Cover plate (GFCI)','Wall plate for GFCI receptacles.'],
 ['Cover plate (blank)','Plain plate that closes a device box.'],
 ['Weatherproof cover (in-use)','Bubble cover that protects a plugged-in cord.'],
 ['Weatherproof cover (flip)','Spring-loaded cover for outdoor receptacles.']]);
g('Junction and pull boxes','jbox',4,'EA','per',1,'exact',[
 ['Junction box (NEMA 1)','Indoor sheet metal box with a screw cover.'],
 ['Junction box (NEMA 3R)','Rain-tight outdoor box.'],
 ['Junction box (NEMA 4X)','Washdown-rated stainless or fiberglass box.'],
 ['Pull box','Large box for pulling and splicing wire.'],
 ['Junction box cover','Cover for a junction or pull box.','plate']]);
g('Devices','receptacle',0,'EA','per',1,'exact',[
 ['Duplex receptacle (15A)','Standard two-outlet receptacle.'],
 ['Duplex receptacle (20A)','Two-outlet receptacle for 20 amp circuits.'],
 ['Tamper-resistant receptacle','Shuttered outlets that many codes require.'],
 ['GFCI receptacle','Shock protection. Required near water.'],
 ['Weather-resistant receptacle','For outdoor and damp locations.'],
 ['USB receptacle','Outlet with built-in USB charging.'],
 ['Isolated-ground receptacle','For sensitive equipment.'],
 ['Single receptacle (20A)','One outlet, usually for a dedicated load.'],
 ['Dryer receptacle (30A)','Four-wire outlet for dryers.'],
 ['Range receptacle (50A)','Four-wire outlet for ranges.'],
 ['Single-pole switch','Turns a light on and off from one spot.','switch'],
 ['3-way switch','Controls a light from two spots.','switch'],
 ['4-way switch','Controls a light from three or more spots.','switch'],
 ['Dimmer','Adjusts light level.','dimmer'],
 ['Occupancy switch','Wall switch that senses people.','sensor'],
 ['Pilot-light switch','Switch with an indicator light.','switch'],
 ['Keyed switch','Switch that needs a key.','switch'],
 ['Timer switch','Switch that shuts off on a timer.','switch'],
 ['Motor-rated switch','Manual switch for small motors.','switch']]);
g('Wire and cable','wire',2,'FT','perft',1,'exact',[
 ['THHN/THWN-2 wire','Single copper wire for conduit.','wire','perft',3],
 ['XHHW-2 wire','Cross-linked wire for wet areas and feeders.','wire','perft',3],
 ['Bare copper ground','Uninsulated ground wire.','wire','perft',1],
 ['Green ground wire','Green THHN for equipment grounds.','wire','perft',1],
 ['Aluminum feeder wire','Aluminum conductor for large feeders.','wire','perft',3],
 ['MC cable','Metal-clad cable. No conduit needed.','cable','perft',1,'exact','FT',0],
 ['NM-B cable (Romex)','Non-metallic cable for residential.','cable','perft',1,'exact','FT',0],
 ['Control cable','Multi-conductor cable for controls.','cable','perft',1,'exact','FT',0],
 ['Fire alarm cable (FPLR)','Cable for fire alarm circuits.','cable','perft',1,'exact','FT',0],
 ['Cat6 cable','Data cable.','cable','perft',1,'exact','FT',0],
 ['Coax cable (RG6)','Cable for video and antenna.','cable','perft',1,'exact','FT',0],
 ['Pull string','Line pulled into conduit to draw wire later.','wire','perft',1,'exact','FT',0],
 ['Wire pulling lube','Makes wire slide in conduit.','can','per',1,'exact','EA',0],
 ['Wire nut','Twist-on connector. Small, medium or large.','nut','per',3,'exact','EA',0],
 ['Push-in wire connector','Lever or push-in splice connector.','nut','per',3,'exact','EA',0],
 ['Terminal lug','Crimp or screw lug for large wire.','nut','per',2,'exact','EA',0],
 ['Heat shrink','Seals and insulates splices.','tape','per',1,'exact','EA',0],
 ['Electrical tape','Insulates splices and marks wire.','tape','per',1,'exact','EA',0],
 ['Wire markers','Labels wire ends.','label','per',1,'exact','EA',0]]);
g('Lighting','light',0,'EA','per',1,'exact',[
 ['LED troffer (2x4)','Recessed panel for drop ceilings.'],
 ['LED troffer (2x2)','Smaller recessed panel for drop ceilings.'],
 ['LED flat panel','Slim panel light.'],
 ['LED strip light','Surface strip for shops and storage.'],
 ['LED wrap light','Wrap-around fixture for halls and utility rooms.'],
 ['LED high bay','Hung light for tall spaces.'],
 ['LED vapor-tight','Sealed light for wet and dirty areas.'],
 ['LED downlight','Round recessed ceiling light.'],
 ['LED wall pack','Outdoor wall-mounted light.'],
 ['Pendant light','Hanging fixture.'],
 ['Exit sign','Lit sign over exit doors.','exit'],
 ['Emergency light','Battery-backed light for power outages.'],
 ['Fixture whip','Short flex with connectors for hooking up a fixture.','flex'],
 ['Occupancy sensor (ceiling)','Ceiling sensor that controls lights.','sensor'],
 ['Photocell','Turns outdoor lights on at dusk.','sensor'],
 ['Lighting control relay','Switches lighting circuits from a controller.','breaker']]);
g('Panels and gear','panel',0,'EA','per',1,'exact',[
 ['Panelboard','Holds breakers for branch circuits.'],
 ['Load center','Smaller panel for homes and small shops.'],
 ['Breaker (1-pole)','Protects one 120V circuit.','breaker'],
 ['Breaker (2-pole)','Protects a 240V circuit.','breaker'],
 ['Breaker (3-pole)','Protects a three-phase circuit.','breaker'],
 ['GFCI breaker','Breaker with shock protection.','breaker'],
 ['AFCI breaker','Breaker with arc-fault protection.','breaker'],
 ['Disconnect switch (non-fused)','Shuts off power to equipment.','disconnect'],
 ['Disconnect switch (fused)','Disconnect with fuses.','disconnect'],
 ['Fuse','Replaceable circuit protection.','breaker'],
 ['Transformer','Steps voltage up or down.','xfmr'],
 ['Meter socket','Mounts the utility meter.','meter'],
 ['Surge protector (SPD)','Protects a panel from surges.','breaker'],
 ['Contactor','Remote switch for lights and motors.','breaker'],
 ['Motor starter','Starts and protects a motor.','breaker'],
 ['Wireway','Metal trough that holds and covers wire.','strut','per',1,'exact','FT'],
 ['Cable tray','Open tray that carries cable.','strut','per',1,'exact','FT'],
 ['Control enclosure','Metal box for controls.','jbox']]);
g('Grounding','ground',0,'EA','per',1,'exact',[
 ['Ground rod','Driven into the earth for grounding.'],
 ['Ground rod clamp','Connects wire to a ground rod.','strap'],
 ['Ground bar','Terminal bar for ground wires.','strut'],
 ['Ground lug','Lug for a ground wire.','nut'],
 ['Pipe ground clamp','Clamps ground wire to a metal pipe.','strap'],
 ['Bonding jumper','Short wire that bonds two parts.','wire','per',1,'exact','FT'],
 ['Exothermic weld kit','Welded ground connection.','fire']]);
g('Low voltage and alarm','alarm',0,'EA','per',1,'exact',[
 ['Smoke detector','Senses smoke.','smoke'],
 ['Heat detector','Senses a rise in temperature.','smoke'],
 ['Duct detector','Detects smoke inside ductwork.','smoke'],
 ['Horn/strobe','Sounds and flashes during an alarm.'],
 ['Strobe','Flashing light only.'],
 ['Speaker/strobe','Voice and light alarm.'],
 ['Pull station','Manual alarm pull.'],
 ['Fire alarm control panel','Main alarm panel.','panel'],
 ['Data jack (Cat6)','Network wall jack.','data'],
 ['Data faceplate','Wall plate for data jacks.','plate'],
 ['Low-voltage mounting bracket','Holds a plate in drywall for low-voltage cable.','boxgang'],
 ['Patch panel','Terminates network cable.','panel'],
 ['Camera','Security camera.','cam'],
 ['Card reader','Door access reader.','plate'],
 ['Door contact','Senses an open door.','plate'],
 ['Speaker','Ceiling or wall speaker.','smoke']]);
g('Firestop and supplies','fire',0,'EA','per',1,'exact',[
 ['Firestop caulk','Seals openings in rated walls.','can'],
 ['Firestop putty pad','Wraps boxes in rated walls.','plate'],
 ['Firestop sleeve','Sleeve for cable through a rated wall.','stick'],
 ['Core sleeve','Sleeve through a slab.','stick'],
 ['Duct seal','Putty that seals conduit ends.','can'],
 ['Anti-oxidant paste','Goes on aluminum connections.','can'],
 ['Outdoor caulk','Seals outdoor boxes and covers.','can'],
 ['Panel label','Marks panels and circuits.','label'],
 ['Wire tag','Marks wire and breakers.','label'],
 ['Underground warning tape','Warns diggers above buried conduit.','tape','perft',1,'exact','FT']]);
/* ---- catalog additions (general trade knowledge; no prices or part numbers) ---- */
const W=(n,d,ic)=>[n,d,ic||'cable','perft',1,'exact','FT',0];
const E=(n,d,ic,k)=>[n,d,ic||'gen','per',1,'exact','EA',k||0];
g('Conduit','stick',1,'FT','perft',1,'s10',[
 ['PVC-coated rigid conduit','Rigid steel with a plastic coating for corrosive spots.'],
 ['Fiberglass conduit (RTRC)','Non-metal, strong conduit for corrosive areas.'],
 ['Liquid-tight non-metallic (LFNC)','Plastic liquid-tight flex. Light and will not rust.','flex','perft',1,'exact'],
 ['HDPE conduit (Endura)','Smooth plastic conduit on a reel for underground bores.','flex','perft',1,'exact'],
 ['Innerduct','Corrugated plastic tube that goes inside conduit for fiber and low voltage.','flex','perft',1,'exact']]);
g('EMT fittings','conn',1,'EA','per',2,'exact',[
 ['EMT 45 elbow','Factory 45° bend in EMT.','elbow','per',1],
 ['EMT offset','Short offset piece to step over an obstruction.','elbow','per',1],
 ['EMT to flex coupling','Connects EMT to flexible conduit.','coupling','per',1],
 ['EMT swivel connector','Pivots so the pipe can enter a box at an angle.','conn','per',1],
 ['EMT end cap','Closes the end of a stubbed pipe.','conn','per',1]]);
g('Rigid, PVC and flex fittings','conn',1,'EA','per',1,'exact',[
 ['Rigid 45 elbow','Threaded 45° bend.','elbow'],
 ['Rigid union (Erickson)','Threaded union to join two fixed ends.','coupling'],
 ['Threadless rigid coupling','Joins rigid without threading the pipe.','coupling'],
 ['Reducing bushing','Steps a big knockout down to a smaller conduit.'],
 ['Reducing washer','Fills a knockout that is too big.'],
 ['Sealing locknut','Locknut with a gasket for wet locations.'],
 ['Seal-off fitting (EYS)','Stops gas and flame traveling through conduit in hazardous areas.','body'],
 ['Expansion fitting (metal)','Lets a long run grow and shrink with heat.'],
 ['Weatherhead (service entrance cap)','Rain cap where service wire enters the top of a riser.','body'],
 ['Conduit body (LB, PVC)','Plastic LB for PVC runs.','body'],
 ['PVC conduit spacer','Holds conduit apart in a duct bank or trench.'],
 ['Flex coupling (flex to flex)','Joins two pieces of flex.','coupling'],
 ['Flex connector (squeeze)','Squeeze-in flex connector. No screws.']]);
g('Supports and fasteners','strap',0,'EA','per',1,'exact',[
 ['EMT strap (clip-on)','Snap-on strap for EMT on strut or steel.'],
 ['Molly anchor','Expands behind drywall for light loads.','screw'],
 ['Plastic anchor','Ribbed plastic plug for screws in block or drywall.','screw'],
 ['Sleeve anchor','Expansion anchor for concrete, block and brick.','screw'],
 ['Hammer-drive anchor','Nail-in anchor. Quick in concrete.','screw'],
 ['Lag shield and lag screw','Heavy anchor set in concrete.','screw'],
 ['Powder-actuated pin','Nail shot into steel or concrete.','screw'],
 ['Powder load','Powder charge for a powder-actuated tool.','screw'],
 ['Concrete insert (strut)','Cast into concrete to hang strut from.','strut'],
 ['Drywall anchor (self-drilling)','Screws straight into drywall.','screw'],
 ['Hanger wire (12 gauge)','Wire that hangs fixtures and conduit from the deck.','wire','perft',1,'exact','FT'],
 ['Hex bolt','Hex head bolt. Pick thread and length, e.g. 3/8"-16 x 1-1/4".','screw','per',1,'exact','EA',5],
 ['Carriage bolt','Round head bolt with a square neck.','screw','per',1,'exact','EA',5],
 ['Strut hex bolt','Hex bolt for strut and spring nuts.','screw','per',1,'exact','EA',5],
 ['Lag bolt','Hex head lag screw for wood.','screw','per',1,'exact','EA',7],
 ['Hex nut','Plain hex nut.','hex','per',1,'exact','EA',6],
 ['Flat washer','Plain flat washer.','hex','per',1,'exact','EA',6],
 ['Fender washer','Large-diameter flat washer.','hex','per',1,'exact','EA',6],
 ['Lock washer','Split lock washer.','hex','per',1,'exact','EA',6],
 ['Square strut washer','Square washer for strut and rod.','hex','per',1,'exact','EA',6],
 ['Bridle ring (D-ring)','Ring that holds low-voltage cable up.'],
 ['Velcro cable wrap','Reusable hook-and-loop cable tie.','tape'],
 ['Cable tie mount','Adhesive or screw base for a cable tie.'],
 ['Trapeze hanger kit','Strut across two rods to carry several conduits.','strut'],
 ['Strut end cap','Plastic cap on cut strut.','strut'],
 ['Stud box bracket','Mounts a box on a stud.','boxgang']]);
g('Outlet boxes','boxgang',3,'EA','per',1,'exact',[
 ['Square box (4 in, 4S)','Standard 4 in square box. Pick the depth.','boxsq'],
 ['Square box (4-11/16, 411)','Large 4-11/16 in square box. Pick the depth.','boxsq'],
 ['Gangable device box','Side-removable box that ganks together into 2, 3 or more.'],
 ['Plastic device box (new work)','Nail-on box for stud walls.'],
 ['Plastic octagon box','Plastic ceiling box.','boxoct'],
 ['Pancake box','Very shallow round ceiling box.','boxoct'],
 ['Fan-rated box','Ceiling box rated to carry a ceiling fan.','boxoct'],
 ['Fan brace (adjustable)','Bar that carries a fan box between joists.','strap',undefined,undefined,undefined,undefined,0],
 ['Octagon extension ring','Adds depth to an octagon box.','ring'],
 ['Cast FS box','Heavy cast box with hubs for exposed outdoor or wet runs.'],
 ['Cast FD box','Deeper cast box with hubs.'],
 ['Poke-thru (floor)','Fitting that feeds outlets up through the floor above.','boxsq'],
 ['Telecom floor box','Floor box for data and power.','boxsq']]);
g('Covers and plates','plate',3,'EA','per',1,'exact',[
 ['Cover plate (2-gang duplex)','Plate for two receptacles side by side.'],
 ['Cover plate (2-gang switch)','Plate for two toggle switches.'],
 ['Cover plate (3-gang switch)','Plate for three toggle switches.'],
 ['Cover plate (2-gang decor)','Two-gang plate for decor devices.'],
 ['Cover plate (2-gang blank)','Two-gang blank.'],
 ['Cover plate (stainless steel)','Heavy-duty metal plate.'],
 ['Handy box cover (blank)','Flat metal cover for a handy box.'],
 ['Handy box cover (duplex)','Handy box cover with a receptacle opening.'],
 ['Handy box cover (switch)','Handy box cover with a switch opening.'],
 ['Octagon blank cover','Closes an unused octagon box.'],
 ['Square raised cover (1-gang)','Raised cover that takes one device on a square box.'],
 ['Square raised cover (2-gang)','Raised cover that takes two devices.'],
 ['Data plate (1-gang)','Plate with ports for network jacks.'],
 ['Weatherproof cover (GFCI)','Gasketed cover that fits a GFCI.'],
 ['Weatherproof cover (switch)','Gasketed cover for a toggle switch.'],
 ['Weatherproof cover (2-gang)','Gasketed cover for two devices.'],
 ['Weatherproof cover (lockable)','Lockable in-use cover.'],
 ['Floor box cover (brass)','Cover for a floor box.']]);
g('Junction and pull boxes','jbox',4,'EA','per',1,'exact',[
 ['Junction box (NEMA 12)','Dust-tight indoor box for factories.'],
 ['Junction box (hinged cover)','Box with a hinged door for easy access.'],
 ['Small splice box (4x4)','Small plastic or steel box for splices.'],
 ['Cast aluminum junction box','Heavy cast box for rough or wet spots.'],
 ['Handhole (in-ground)','Underground box with a bolt-down lid for pulling and splicing.']]);
g('Devices','receptacle',0,'EA','per',1,'exact',[
 ['Hospital-grade receptacle','Heavy-duty receptacle for patient areas.'],
 ['Quad receptacle (4-plex)','Four outlets in one device.'],
 ['Twist-lock receptacle (L5-20)','Locks the plug in place.'],
 ['Twist-lock receptacle (L6-30)','30 amp 250V twist-lock.'],
 ['208/240V receptacle (6-20)','20 amp receptacle for 208 or 240 volt gear.'],
 ['Clock hanger receptacle','Recessed outlet that hangs a wall clock.'],
 ['Surge receptacle','Receptacle with built-in surge protection.'],
 ['Switch and receptacle combo','Switch and outlet in one device.','switch'],
 ['2-pole switch','Switches both legs. For 240V loads.','switch'],
 ['Fan speed control','Wall control that sets fan speed.','dimmer'],
 ['Wall occupancy sensor','Motion sensor that replaces a wall switch.','sensor'],
 ['Vacancy sensor','Turned on by hand, turns off automatically.','sensor'],
 ['Smart dimmer or switch','Wi-Fi or hub-connected control.','dimmer'],
 ['Thermostat','Wall control for heating and cooling.','gen'],
 ['EV charger (Level 2)','Wall unit that charges an electric car.','gen'],
 ['AC disconnect (pull-out)','Pull-out disconnect beside outdoor HVAC equipment.','disconnect']]);
g('Wire and cable','wire',2,'FT','perft',1,'exact',[
 W('SOOW portable cord','Rubber flexible cord for portable gear.'),
 W('Armored cable (AC / BX)','Steel-armored cable. Older style.'),
 W('Tray cable (TC)','Rated for cable tray and some direct runs.'),
 W('VFD cable','Shielded cable for variable frequency drives.'),
 W('Service entrance cable (SER)','Cable from meter to panel.'),
 W('Underground feeder cable (UF-B)','Cable for direct burial and wet spots.'),
 W('Thermostat wire','Low-voltage multi-conductor for thermostats.'),
 W('Speaker wire','Two-conductor cable for speakers.'),
 W('Shielded twisted pair','Shielded cable for controls and signals.'),
 W('Cat6A cable','Data cable for 10 gig.'),
 W('Cat5e cable','Older data cable.'),
 W('Fiber optic cable','Glass fiber for long data runs.'),
 W('Plenum cable (CMP)','Fire-rated data cable for air spaces.'),
 W('Dimming control wire (0-10V)','Purple and gray pair for dimming drivers.'),
 W('Welding cable','Very flexible large cable.'),
 W('Mineral-insulated cable (MI)','Fire-rated metal-sheathed cable.'),
 W('Circuit integrity cable (CI)','2-hour fire-rated cable for life-safety circuits.'),
 W('PV wire / USE-2','Sunlight-resistant wire for solar.','wire'),
 W('Class 2 low-voltage cable','Power-limited low-voltage cable.'),
 W('Mule tape (pull tape)','Flat woven tape for pulling in conduit.','wire'),
 E('Split bolt connector','Bolt-together splice for large wire.','nut'),
 E('Butt splice (crimp)','Crimp-on joint for two wires.','nut'),
 E('Ring terminal (crimp)','Ring-shaped crimp end for studs.','nut'),
 E('Spade terminal (crimp)','Fork-shaped crimp end for screws.','nut'),
 E('Compression lug (long barrel)','Crimped lug for big wire.','nut'),
 E('Mechanical lug (set screw)','Screw-clamp lug.','nut'),
 E('Multi-tap connector (Polaris)','Insulated block that taps several large wires.','nut'),
 E('Cord grip (strain relief)','Holds a cord where it enters a box or fitting.','conn'),
 E('Romex connector (NM clamp)','Clamp that holds Romex in a box knockout.','conn'),
 E('MC cable connector','Snap-in or squeeze connector for MC cable.','conn'),
 E('Wire pulling grip (Kellems)','Mesh sock that grips cable to pull it.','tape')]);
g('Lighting','light',0,'EA','per',1,'exact',[
 ['LED troffer (1x4)','Small 1 ft by 4 ft lay-in light.'],
 ['LED retrofit kit (troffer)','Door and driver that converts an old fluorescent troffer to LED.'],
 ['LED tube (T8)','Replacement tube lamp.'],
 ['LED lamp (A19 bulb)','Standard screw-in bulb.'],
 ['LED lamp (BR / PAR)','Screw-in flood lamp for cans.'],
 ['LED driver','Power supply for an LED fixture.'],
 ['Fluorescent ballast','Old-style lamp driver.'],
 ['LED flood light','Outdoor flood.'],
 ['LED area light (shoebox)','Pole-mount parking-lot light.'],
 ['Light pole','Pole for outdoor lights.'],
 ['Pole anchor bolts','Bolt cage that holds a pole in concrete.','screw'],
 ['LED bollard','Short post light for walkways.'],
 ['LED step light','Small light recessed in a wall near stairs.'],
 ['Under-cabinet light','Slim light under shelves.'],
 ['Track light (rail and heads)','Rail with movable heads.'],
 ['Flush-mount ceiling light','Light that sits tight to the ceiling.'],
 ['Wall sconce','Decorative wall light.'],
 ['Vanity light','Light bar above a bathroom mirror.'],
 ['Ceiling fan','Fan with or without a light.','gen'],
 ['Remote emergency head','Bug-eye lamp wired to a battery unit.'],
 ['Emergency battery pack (LED)','Backup driver that runs a fixture in an outage.'],
 ['Combo exit and emergency light','Exit sign with emergency lamps.','exit'],
 ['Daylight sensor','Dims lights when the sun is bright.','sensor'],
 ['Time clock (astronomical)','Turns lights on and off by schedule or sunset.','gen'],
 ['Aircraft cable hanger kit','Cable and grippers that hang a fixture from the deck.','strap'],
 ['Lamp holder (socket)','Porcelain or plastic socket.']]);
g('Panels and gear','panel',0,'EA','per',1,'exact',[
 ['Main breaker (large frame)','Large breaker that shuts off a whole panel or switchboard.','breaker'],
 ['Breaker (tandem / twin)','Two half-size breakers in one slot.','breaker'],
 ['Breaker (4-pole)','Four-pole breaker.','breaker'],
 ['Breaker filler plate','Covers an empty breaker slot.','breaker'],
 ['Knockout plug','Plugs an unused hole in a box or panel.','screw'],
 ['Neutral and ground bar kit','Extra bar for a panel.','strut'],
 ['Generator interlock kit','Stops the main and generator breakers being on together.','disconnect'],
 ['Generator inlet box','Outdoor plug-in for a portable generator.','jbox'],
 ['Transfer switch','Switches loads between utility and generator.','disconnect'],
 ['Busway (plug-in)','Metal duct with bus bars. Tap in with plug-in units.','strut','perft',1,'exact','FT'],
 ['Switchboard','Large main distribution gear.'],
 ['Motor control center (MCC)','Cabinet of motor starters.'],
 ['Variable frequency drive (VFD)','Controls motor speed.','xfmr'],
 ['Enclosed circuit breaker','Breaker in its own box.','disconnect'],
 ['Current transformer (CT)','Used for metering large loads.','xfmr'],
 ['Control power transformer','Small transformer for control circuits.','xfmr'],
 ['Pushbutton or selector switch','22 mm control operator.','switch'],
 ['Pilot light (22 mm)','Indicator light on a control door.','light'],
 ['DIN rail terminal block','Terminals for control wiring.','nut'],
 ['DIN rail','Rail inside a panel that terminals clip to.','strut','perft',1,'exact','FT'],
 ['Control relay (ice cube)','Plug-in relay.','breaker'],
 ['Overload relay','Protects a motor from overheating.','breaker']]);
g('Grounding','ground',0,'EA','per',1,'exact',[
 ['Rebar ground clamp (Ufer)','Clamp for grounding to rebar in a foundation.'],
 ['Telecom ground bar (TGB)','Copper bar for telecom grounding.','strut'],
 ['Intersystem bonding termination','Bar that bonds antenna, cable and phone grounds at the service.','strut'],
 ['Bonding strap (flex)','Braided strap that bonds across a gap.'],
 ['Ground rod coupling','Joins two ground rods end to end.']]);
g('Low voltage and alarm','alarm',0,'EA','per',1,'exact',[
 ['Detector base','Plug-in base for a smoke or heat head.','smoke'],
 ['Monitor module (addressable)','Reports a contact to the fire panel.'],
 ['Control module (addressable)','Lets the fire panel switch a device.'],
 ['Isolator module','Isolates a fault on a fire alarm loop.'],
 ['Remote annunciator','Remote display of fire panel status.'],
 ['Fire alarm battery (12V)','Backup battery for the fire panel.'],
 ['NAC power supply (booster)','Adds power for horns and strobes.'],
 ['Beam smoke detector','Projected beam across large open rooms.','smoke'],
 ['Waterflow switch','Signals when sprinkler water flows.'],
 ['Valve tamper switch','Signals when a sprinkler valve is closed.'],
 ['Magnetic door holder','Holds a fire door open until alarm.'],
 ['CO detector','Carbon monoxide detector.','smoke'],
 ['Electric strike','Electric door latch release.'],
 ['Magnetic lock (maglock)','Holds a door shut with a magnet.'],
 ['Request-to-exit (REX) button','Unlocks the door from inside.'],
 ['Access control panel','Controls card readers and door locks.','panel'],
 ['Low-voltage power supply','12V or 24V supply for readers, locks and cameras.','xfmr'],
 ['PoE network switch','Network switch that powers cameras and phones.','data'],
 ['Wireless access point','Wi-Fi.','data'],
 ['Data rack (2-post)','Open relay rack.','strut'],
 ['Wall-mount rack or cabinet','Small enclosure for network gear.','panel'],
 ['Cat6 patch cord','Short patch cable.','data'],
 ['Fiber patch cord','Fiber jumper.','data'],
 ['Fiber enclosure (LIU)','Patch panel for fiber.','data'],
 ['Paging speaker (horn)','Outdoor or loud horn speaker.'],
 ['Speaker volume control','Wall volume control for 70V speakers.','dimmer'],
 ['Paging amplifier','Powers paging speakers.','xfmr'],
 ['F-connector (coax)','Connector that ends coax.','conn'],
 ['Plywood backboard (3/4 in)','Fire-treated plywood for mounting telecom gear.','strut']]);
g('Firestop and supplies','fire',0,'EA','per',1,'exact',[
 ['Firestop pillow','Reusable block that fills large openings.'],
 ['Firestop spray','Sprayed seal for joints.','can'],
 ['Firestop putty stick','Moldable putty for small gaps.'],
 ['Firestop cable pathway (EZ-Path)','Reusable device for cables through a fire wall.'],
 ['Mineral wool','Packing for fire-rated openings.'],
 ['Foam sealant (fire-rated)','Spray foam sealant.','can'],
 ['Arc-flash label','Warning label for gear.','label'],
 ['Engraved nameplate (Lamicoid)','Plastic engraved equipment tag.','label'],
 ['Hole saw','Cuts round holes in boxes and walls.','gen'],
 ['Masonry drill bit','Bit for concrete and block anchors.','gen'],
 ['Thread cutting oil','Oil for cutting pipe threads.','can'],
 ['Red concrete dye (duct bank)','Colored concrete over buried conduit.','can']]);
g('Surface raceway','strut',0,'FT','perft',1,'s5',[
 ['Surface raceway (metal, 1/2 in)','Thin metal channel for surface wiring.'],
 ['Surface raceway (metal, 3/4 in)','Metal channel for surface wiring.'],
 ['Surface raceway (metal, large)','Larger metal channel for more wire.'],
 ['Surface raceway (plastic)','Plastic base and cover for data and power.'],
 ['Multi-outlet strip (Plugmold)','Raceway with outlets built in.','receptacle'],
 ['Overfloor cord cover','Ramp that protects cords across a floor.','strut','perft',1,'exact'],
 ['Raceway coupling','Joins two lengths.','coupling','per',1,'exact','EA'],
 ['Raceway elbow','Turns the raceway around a corner.','elbow','per',1,'exact','EA'],
 ['Raceway device box','Box that takes a receptacle or switch.','boxgang','per',1,'exact','EA'],
 ['Raceway entrance end fitting','Brings conduit or cable into the raceway.','conn','per',1,'exact','EA'],
 ['Raceway clip or strap','Holds raceway to the wall.','strap','per',1,'exact','EA']]);

const ALIAS={};`EMT conduit::pipe, thinwall, EMT pipe, electrical metallic tubing, tube
IMC conduit::intermediate, IMC pipe, galvanized pipe
Rigid conduit (RMC)::rigid, GRC, galv rigid, heavy wall, threaded pipe, hot-dip galv
Aluminum rigid conduit::alum rigid, ARC, aluminum pipe
PVC conduit (Sch 40)::PVC, plastic pipe, gray pipe, Schedule 40, Carlon, underground pipe
PVC conduit (Sch 80)::heavy wall PVC, gray 80, Schedule 80, Carlon
ENT (smurf tube)::smurf tube, blue flex, Carflex, Carlon ENT
Flex conduit (FMC)::flex, Greenfield, Greenie, Alflex, whip pipe
Liquid-tight flex (LFMC)::Sealtite, Seal-tite, liquid tight, LT flex, LFMC, Liquatite
Conduit nipple::nipple, close nipple, chase nipple, short pipe
PVC-coated rigid conduit::Robroy, Plasti-Bond, Ocal, PVC coated, coated rigid, Perma-Cote
Fiberglass conduit (RTRC)::RTRC, Champion, fibreglass, FRE
Liquid-tight non-metallic (LFNC)::LFNC, Carflex, liquid tight plastic, Kwik-Flex
HDPE conduit (Endura)::Endura, poly pipe, HDPE, bore pipe, directional drill pipe, coil conduit
Innerduct::inner duct, Maxcell, mule tape, fiber duct, corrugated innerduct
EMT connector (set screw)::SS connector, steel connector, pipe connector, box connector, setscrew
EMT connector (compression)::comp connector, raintight connector, rain tight, weatherproof connector, compression
EMT connector (insulated)::insulated throat, plastic throat, insulated connector
EMT coupling (set screw)::coupler, SS coupling, setscrew coupling
EMT coupling (compression)::raintight coupling, comp coupling, compression coupler
EMT 90 elbow::ell, 90, factory bend, sweep, 90 ell
EMT combination coupling::combo coupling, EMT to rigid, EMT to IMC, combination
EMT 45 elbow::45, ell 45, factory 45
EMT offset::offset, jog, saddle
EMT to flex coupling::flex coupling, EMT to Greenfield, combo flex
EMT swivel connector::swivel, adjustable connector, angle connector
EMT end cap::cap, stub cap, pipe cap
Rigid coupling::threaded coupling, rigid coupler, running thread
Rigid 90 elbow::rigid ell, rigid 90, threaded 90
Rigid 45 elbow::rigid 45, threaded 45
Rigid union (Erickson)::Erickson, union, three-piece, 3-piece coupling
Threadless rigid coupling::threadless, set screw rigid coupling, compression rigid
Conduit hub::Myers hub, Meyers hub, hub, threaded hub, bolt-on hub, water tight hub
Locknut::lock nut, jam nut, nut, steel locknut
Insulated bushing::bushing, plastic bushing, throat bushing, insulating bushing, bug
Grounding bushing::bonding bushing, ground bushing, lug bushing
Reducing bushing::reducer, reducer bushing, reducing
Reducing washer::reducer washer, knockout reducer, KO reducer
Sealing locknut::sealing nut, wet locknut, gasketed locknut
Seal-off fitting (EYS)::EYS, EYD, explosion proof seal, seal-off, Crouse-Hinds, Appleton, Hazloc, Class 1 Div 2
Expansion fitting (metal)::expansion joint, deflection fitting, EX fitting
Weatherhead (service entrance cap)::weather head, rain cap, service head, SE cap, riser cap
Conduit body (LB, PVC)::PVC LB, plastic LB, Carlon LB
PVC conduit spacer::spacer, duct spacer, Carlon spacers, base spacer, intermediate spacer
Flex coupling (flex to flex)::flex coupler, Greenfield coupling
Flex connector (squeeze)::squeeze connector, squeeze, snap-in flex, Greenfield squeeze
PVC coupling::coupler, PVC coupler, slip coupling
PVC terminal adapter (male)::TA, male adapter, MA, terminal adapter
PVC female adapter::FA, female adapter, female terminal adapter
PVC 90 elbow::PVC 90, ell, sweep, PVC ell
PVC 45 elbow::PVC 45, ell 45
PVC expansion fitting::expansion joint, EX, expansion coupling, XJ
PVC end bell::bell end, belled end, bell, end bell
PVC cap::cap, test cap, pulling cap
PVC cement::glue, PVC glue, Oatey, solvent cement, purple primer, primer
Flex connector (straight)::Greenfield connector, flex con, screw-in connector, flex box connector
Flex connector (90)::90 flex connector, Greenfield 90, right angle flex
Liquid-tight connector (straight)::Sealtite connector, LT connector, liquid tight connector, Seal-tite, T&B Sealtite
Liquid-tight connector (90)::Sealtite 90, LT 90, liquid tight 90, right angle Sealtite
Conduit body (LB)::LB, Condulet, Condulet LB, pulling elbow
Conduit body (LL / LR)::LL, LR, Condulet, left, right
Conduit body (T)::T body, Condulet T, tee
Conduit body (C)::C body, Condulet C, pulling C
Conduit body cover and gasket::Condulet cover, LB cover, body cover, gasket
One-hole strap::EMT strap, pipe strap, 1-hole strap, one hole, conduit strap
Two-hole strap::2-hole strap, two hole, rigid strap
Conduit clamp::Minerallac, clamp, pipe clamp, conduit hanger, ring hanger, Minnie
Strut channel::Unistrut, B-Line, Kindorf, Superstrut, P1000, 1-5/8 strut, uni-strut, channel
Strut conduit clamp::Unistrut clamp, EMT clamp for strut, strut strap, strut pipe clamp, P1100
Strut spring nut::channel nut, spring nut, Unistrut nut, strut nut, P1008
Strut fitting (angle or plate)::angle bracket, 90 bracket, flat plate, Unistrut fitting, strut bracket, corner bracket
Beam clamp::I-beam clamp, C-clamp, Caddy, Erico, beam clip, flange clamp
Sliding box bracket::sliding bracket, slider, telescoping bracket, TSGB, Caddy TSGB, box bracket, bracket between studs, adjustable bracket
H23 box bracket::H23, Caddy H23, H-23, box to stud bracket, H bracket, 4 square bracket, C23
CJ6 cable support::CJ6, Caddy CJ6, MC clip, cable to stud, MC support, AC cable support
Batwing clip::batwing, bat wing, bat-wing, KX, KX clip, Caddy KX, K8, K12, K16, K20, wing clip, wing hanger, rod clip, wire clip, stud clip
Bang-on strap (straight)::bang on, bang-on, bangon, hammer on, hammer-on clip, flange clip, side mount, beam strap, Caddy 812M24SM, Caddy clip, parallel
Bang-on strap (90)::bang on 90, bang-on 90, hammer on, hammer-on clip, flange clip, bottom mount, beam strap, Caddy 812M24, Caddy clip, perpendicular, cross
Clevis hanger::Jerry hanger, clevis, pipe hanger, adjustable hanger, Caddy clevis
Threaded rod::all-thread, all thread, ATR, TR, rod, threaded rod 3/8
Rod coupling nut::coupling nut, rod coupler, rod nut, long nut
Nut and washer::hardware, nuts, fender washer, flat washer, hex nut
Concrete screw (Tapcon)::Tapcon, Tap-con, tapcons, Hilti, concrete screw, blue screw, Titen
Drop-in anchor::Redhead, Red Head, drop in, dropin, expansion anchor, internal thread
Wedge anchor::Red Head wedge, Wedge-All, Powers, wedge bolt, stud anchor
Hex bolt::bolt, bolts, hex head, tap bolt, machine bolt, cap screw, HHCS, 1/4-20, 3/8-16, 1/2-13
Carriage bolt::bolt, bolts, carriage, round head bolt
Strut hex bolt::bolt, bolts, strut bolt, unistrut bolt, channel bolt
Lag bolt::bolt, bolts, lag, lag screw, wood lag
Hex nut::nut, nuts, hex nut, 3/8 nut, rod nut
Flat washer::washer, washers, flat washer, SAE, USS
Fender washer::washer, washers, fender
Lock washer::washer, washers, lock washer, split washer
Square strut washer::washer, square washer, strut washer, unistrut washer
Toggle bolt::toggler, wing toggle, Molly, spring toggle, SnapToggle, hollow wall
Self-drilling screw (TEK)::Tek screw, Teks, Buildex, self-driller, self drill, zip screw
Wood screw::wood, lag, deck screw, #10 wood screw
Sheet metal screw::SMS, pan head, sheet-metal, #10 sheet metal
Machine screw::6-32, 8-32, 10-32, box screws, device screws, mounting screw
Ceiling wire clip::ceiling clip, grid clip, Caddy, T-bar clip, ceiling wire, grid wire clip
J-hook::J hook, Caddy CAT, cable hanger, cable support, bridle ring, CAT12, Erico
Cable staple::staple, Romex staple, Arrow, insulated staple, coax staple
Cable tie::zip tie, wire tie, Panduit, tie wrap, Ty-Rap, zip-tie, black ties
EMT strap (clip-on)::EMT clip, snap strap, Caddy clip, strut strap, one-piece strap
Molly anchor::Molly, molly bolt, hollow wall anchor, drywall expansion
Plastic anchor::plastic plug, ribbed anchor, E-Z Ancor, wall plug, anchor plug
Sleeve anchor::Sleeve-All, Simpson, Hilti HSL, sleeve bolt
Hammer-drive anchor::hammer set, nail drive, Zamac, drive anchor, nailin, Hilti
Lag shield and lag screw::lag shield, lead shield, lag bolt, shield
Powder-actuated pin::Hilti DX, Ramset, shot pin, drive pin, PAF, nail, X-U
Powder load::Hilti load, Ramset load, .27 load, .25 load, powder charge, booster
Concrete insert (strut)::Unistrut insert, Kindorf insert, cast-in, deck insert, pre-set insert
Drywall anchor (self-drilling)::Zip-It, E-Z Ancor, self-drill anchor, Rock-It, sheetrock anchor
Hanger wire (12 gauge)::tie wire, seismic wire, ceiling wire, support wire, hang wire, 12 ga
Bridle ring (D-ring)::bridal ring, D-ring, cable ring, Caddy, loop
Velcro cable wrap::Velcro, Velcro One-Wrap, hook and loop, cable wrap, Velcro strap
Cable tie mount::tie mount, Panduit mount, adhesive mount, screw mount
Trapeze hanger kit::trapeze, strut trapeze, trapeze hanger
Strut end cap::strut cap, Unistrut cap, end plug
Stud box bracket::box bracket, stud bracket, Caddy bracket, bracket, Caddy box support, mounting bracket
Device box (1-gang)::single gang, 1G, switch box, Steel City, Raco, 1 gang, gem box, gem, 3 inch deep box
Device box (2-gang)::double gang, 2G, 2 gang, Steel City, Raco, gem
Device box (3-gang)::triple gang, 3G, 3 gang
Device box (4-gang)::4G, 4 gang, quad gang
Handy box::utility box, handy, surface box, Raco handy, bright handy
Old-work box (1-gang)::cut-in box, remodel box, old work, retrofit box, cut in, Madison
Masonry box::block box, mason box, Raco masonry, concrete box
Square box::4S, 4 square, 4x4, four square, Steel City, Raco, 52151, 52171, square can
Square box extension ring::extension ring, box extender, raise ring, mud ring extension, ring
Octagon box::oct box, 4 oct, ceiling box, fixture box, 4 inch octagon, round box
Weatherproof box (1-gang)::Bell box, Red Dot, Raco Bell, bell, raintight box, RACO bell, outdoor box
Weatherproof box (2-gang)::2 gang bell, double bell box, outdoor 2-gang
Floor box::FloorBox, Wiremold Evolution, Hubbell floor box, Steel City floor, Walker, Walker floor box, in-floor
Fixture support bar::fixture hanger, bar hanger, box hanger, Caddy, adjustable bar hanger, Caddy bar
Square box (4 in, 4S)::4S, 4 square, 4x4, four square, Steel City, Raco, square can
Square box (4-11/16, 411)::411, 4-11/16, big square, four eleven, 4 11/16, 4-11
Gangable device box::sectional box, switch box, gangable, Steel City, Raco, side removable
Plastic device box (new work)::blue box, Carlon, nail-on box, Carlon B120, PVC box, nail on, Carlon blue, Allied
Plastic octagon box::PVC octagon, Carlon oct, plastic ceiling box, plastic round box
Pancake box::pan box, shallow ceiling box, pancake, round pan, Raco pancake
Fan-rated box::fan box, ceiling fan box, fan rated, fan support box
Fan brace (adjustable)::fan bar, fan hanger, saddle brace, Caddy fan brace, joist brace
Octagon extension ring::oct ring, oct extension, ring
Cast FS box::FS box, Crouse-Hinds FS, Condulet FS, deep cast box, cast box, FSC, FSR
Cast FD box::FD box, Crouse-Hinds FD, Condulet FD, FDC, cast
Poke-thru (floor)::poke through, poke-thru, pokethru, Wiremold, floor poke, fire-rated poke thru, Hubbell, Legrand
Telecom floor box::data floor box, Wiremold RFB, in-floor data box, FL-500, floor
Mud ring (raised cover)::plaster ring, tile ring, raised cover, mud ring, tile cover, Raco plaster ring, 1-gang ring
Square blank cover::4S blank, blank cover, blank, 4 square cover, 4S cover
Square device cover::4S device, 4S ring, 4-sq ring, 4 square device cover, raised ring
Cover plate (duplex)::outlet plate, receptacle plate, wall plate, outlet cover, plug plate
Cover plate (switch)::toggle plate, switch cover, switch plate, toggle cover
Cover plate (decor)::Decora plate, Decora, rocker plate, Designer plate, wide plate, GFCI plate, screwless
Cover plate (GFCI)::GFCI plate, GFI plate, rocker plate, Decora plate, decor plate
Cover plate (blank)::blank plate, blank cover, blank
Weatherproof cover (in-use)::bubble cover, in-use cover, bubble, while-in-use, Taymac, Intermatic, WIU, extra-duty
Weatherproof cover (flip)::flip cover, lift cover, weatherproof plate, gasketed cover, wet location cover
Cover plate (2-gang duplex)::2-gang outlet plate, double outlet plate, 2G duplex plate
Cover plate (2-gang switch)::2-gang toggle plate, double switch plate, 2G switch plate
Cover plate (3-gang switch)::3-gang toggle plate, triple switch plate, 3G switch plate
Cover plate (2-gang decor)::2-gang Decora, double Decora plate, 2G decor
Cover plate (2-gang blank)::2-gang blank, double blank, 2G blank
Cover plate (stainless steel)::SS plate, stainless plate, 302 stainless, 430 stainless, metal plate, Mulberry, Hubbell
Handy box cover (blank)::handy cover, blank handy, utility cover
Handy box cover (duplex)::handy outlet cover, handy duplex, utility duplex cover
Handy box cover (switch)::handy switch cover, handy toggle, utility switch cover
Octagon blank cover::oct cover, oct blank, blank 4 oct, ceiling blank
Square raised cover (1-gang)::4S 1-gang ring, 1G 4S ring, mud ring 4S, raised 1G
Square raised cover (2-gang)::4S 2-gang ring, 2G 4S ring, raised 2G, mud ring 2-gang
Data plate (1-gang)::datacom plate, keystone plate, RJ45 plate, low voltage plate, Cat6 plate, Leviton QuickPort, jack plate
Weatherproof cover (GFCI)::GFCI WP cover, outdoor GFCI cover, GFCI weatherproof
Weatherproof cover (switch)::switch WP cover, outdoor switch cover, toggle weatherproof
Weatherproof cover (2-gang)::2G WP cover, double outdoor cover, 2-gang gasketed
Weatherproof cover (lockable)::lockable in-use, locking bubble cover, padlock cover
Floor box cover (brass)::brass floor plate, floor cover, brass cover, flip-lid floor box cover
Junction box (NEMA 1)::JB, j-box, jbox, Hoffman, screw cover box, sheet metal box, can, pull box, NEMA 1 box
Junction box (NEMA 3R)::rainproof box, Hoffman, outdoor j-box, 3R box, rainproof junction
Junction box (NEMA 4X)::stainless box, fiberglass box, Hoffman, 4X box, watertight box, polycarbonate
Pull box::pull can, big box, pull-can, sheet metal pull box
Junction box cover::JB cover, j-box cover, lid
Junction box (NEMA 12)::NEMA 12, dust tight box, oil-tight box, Hoffman, Hammond
Junction box (hinged cover)::hinged box, door box, hinge cover box, clamp cover box
Small splice box (4x4)::splice box, 4x4 box, 4S box, splice can, plastic j-box
Cast aluminum junction box::cast box, GUA, Crouse-Hinds, Appleton, cast J-box
Handhole (in-ground)::Quazite, hand hole, handhole, in-ground box, Hubbell Quazite, Highline, polymer concrete, underground box, pull box in-ground
Duplex receptacle (15A)::outlet, plug, receptacle, Decora outlet, wall outlet, Leviton, Hubbell, Pass and Seymour, P&S, Eaton, Arrow Hart, 5-15, 5-15R
Duplex receptacle (20A)::20 amp outlet, T-slot, commercial grade, spec grade, heavy duty, 5-20, 5-20R
Tamper-resistant receptacle::TR, tamper proof, tamper-resistant outlet, child safe, TR outlet, shuttered
GFCI receptacle::GFI, GFCI outlet, ground fault, ground fault outlet, Leviton GFCI, Pass and Seymour, Hubbell
Weather-resistant receptacle::WR, weather resistant, outdoor outlet, TWR, WR outlet
USB receptacle::USB outlet, USB charger, USB-A, USB-C, charger outlet
Isolated-ground receptacle::IG, orange triangle, IG outlet, orange outlet, isolated ground, computer outlet
Single receptacle (20A)::single outlet, dedicated outlet, simplex, single, one outlet
Dryer receptacle (30A)::dryer outlet, 14-30, NEMA 14-30, dryer plug
Range receptacle (50A)::stove outlet, 14-50, NEMA 14-50, range outlet, RV outlet, welder outlet
Single-pole switch::toggle, light switch, SP, 1P, on/off, switch, Decora switch
3-way switch::3 way, three-way, three way switch, travelers
4-way switch::4 way, four-way, four way switch
Dimmer::Lutron, Diva, Maestro, Skylark, slide dimmer, rotary, dimmer switch, Lutron dimmer
Occupancy switch::occ switch, occupancy, motion switch, wall sensor, PIR, WattStopper, Leviton, Hubbell
Pilot-light switch::lighted switch, pilot, illuminated switch, lit switch
Keyed switch::key switch, lock switch, keyed
Timer switch::countdown timer, fan timer, Intermatic, spin timer, timer
Motor-rated switch::motor switch, manual motor starter, toggle starter, 3-phase switch, manual starter
Hospital-grade receptacle::HG, hospital grade, green dot, hospital outlet
Quad receptacle (4-plex)::quad, quad outlet, 4-plex, four-plex, 4 outlet, double duplex
Twist-lock receptacle (L5-20)::L5-20, twist lock, twist-lock, locking outlet, L5-30, Hubbell twist lock
Twist-lock receptacle (L6-30)::L6-30, 250V twist lock, locking 30A, L6-20
208/240V receptacle (6-20)::6-20, 6-20R, 208 outlet, 240 outlet, T-bar outlet
Clock hanger receptacle::clock outlet, clock hanger, recessed clock outlet
Surge receptacle::surge outlet, surge protected outlet, SPD receptacle
Switch and receptacle combo::combo switch, combo device, switch outlet, switch/outlet
2-pole switch::DP switch, double pole, 2P switch, double-pole
Fan speed control::fan control, fan switch, fan dimmer
Wall occupancy sensor::occupancy sensor, occ sensor, wall switch sensor, WattStopper, Leviton, Hubbell, Lutron, PIR wall
Vacancy sensor::vacancy, manual-on, manual on sensor, vac sensor
Smart dimmer or switch::smart switch, smart dimmer, Lutron Caseta, Caseta, Wi-Fi switch, Kasa, Leviton Decora Smart
Thermostat::stat, T-stat, Honeywell, Nest, programmable thermostat, Johnson Controls, Carrier
EV charger (Level 2)::EVSE, EV charger, ChargePoint, Tesla wall connector, Wallbox, Level 2, car charger
AC disconnect (pull-out)::pullout, pull-out, AC disco, A/C disconnect, 60A pullout, Eaton, Siemens
THHN/THWN-2 wire::THHN, THWN, building wire, wire, stranded, Cerro, Southwire, Encore, conductor, #12, #10
XHHW-2 wire::XHHW, XHHW2, feeder wire, XLP, cross-linked
Bare copper ground::bare copper, bare ground, bonding wire, solid bare, bare wire
Green ground wire::green wire, ground, equipment ground, EGC, green THHN
Aluminum feeder wire::Al, alum, XHHW-AL, aluminum wire, Alcan
MC cable::MC, metal clad, BX, AC cable, armored cable, Southwire MC Glide, MC Glide, AFC, Alflex
NM-B cable (Romex)::Romex, NM, NMB, non-metallic, 14/2, 12/2, 12-2, yellow Romex, white Romex, Southwire Romex
Control cable::control wire, multi-conductor, CU control, 14/7, control cord
Fire alarm cable (FPLR)::FPL, FPLP, FPLR, fire alarm wire, FA cable, red cable, 18/2, 16/2, plenum fire alarm
Cat6 cable::Cat 6, network cable, Ethernet, data cable, CMR, Belden, Commscope, Berk-Tek, Superior Essex, blue cable
Coax cable (RG6)::RG-6, coax, cable TV, quad shield, RG6 quad, coaxial
Pull string::pull line, poly line, jet line, pull rope, pull cord, mule line, fish line
Wire pulling lube::Ideal Yellow 77, yellow 77, wire lube, pulling compound, Polywater, lube, soap
Wire nut::wirenut, Ideal, Wing-Nut, Winnie, Marrette, twist-on, twist on, wire connector, red nut, yellow nut, gray nut
Push-in wire connector::Wago, Wago 221, lever nut, lever connector, push-in, Ideal In-Sure, 2273, Wago 773
Terminal lug::lug, mechanical lug, compression lug, ring terminal, Burndy, Panduit, Ilsco, crimp
Heat shrink::shrink tube, shrink wrap, heat-shrink, Raychem
Electrical tape::tape, 33+, Scotch 33, 3M 33, Super 33, vinyl tape, Temflex, phase tape, black tape
Wire markers::wire labels, wire numbers, Brady, Panduit, wire tags, marker book, Ideal, Thomas and Betts
SOOW portable cord::SO cord, SOOW, SJOOW, extension cord wire, rubber cord, Carol, portable cord, flexible cord
Armored cable (AC / BX)::BX, AC cable, AC, armored, bare BX
Tray cable (TC)::TC, TC-ER, tray cable, instrument tray, Southwire TC
VFD cable::VFD wire, shielded VFD, Belden VFD, drive cable, Lapp
Service entrance cable (SER)::SER, SE cable, SEU, service cable, 4-wire service, Southwire SER
Underground feeder cable (UF-B)::UF, UF-B, direct burial Romex, underground feeder, outdoor Romex
Thermostat wire::stat wire, T-stat wire, 18/5, 18/4, 18-3, low voltage wire, Southwire
Speaker wire::speaker cable, 16/2, 18/2, 14/2 speaker, Belden, Atlas
Shielded twisted pair::STP, shielded, comm wire, instrument cable, Belden 8760, Belden
Cat6A cable::Cat 6A, 6A, 10 gig cable, Cat6 augmented
Cat5e cable::Cat 5e, Cat5, network cable
Fiber optic cable::fiber, OM3, OM4, single mode, multimode, Corning, Commscope, glass
Plenum cable (CMP)::CMP, plenum, plenum Cat6, plenum data
Dimming control wire (0-10V)::0-10V, 0-10, dimming wire, purple gray, dim wire, 18/2 dim, 0-10 control
Welding cable::welding lead, 2/0 welding cable, Carol, battery cable
Mineral-insulated cable (MI)::MI, MI cable, Pyrotenax, Pyro, mineral insulated, Nexans
Circuit integrity cable (CI)::CI, CI cable, 2 hour cable, 2-hour, Pyrotenax, Pyro-fire, fire-rated cable
PV wire / USE-2::PV, USE-2, solar wire, PV cable, photovoltaic wire
Class 2 low-voltage cable::Class 2, CL2, CL3, low voltage cable, CL2P, Southwire
Mule tape (pull tape)::mule tape, Greenlee, pull tape, flat tape, polyester tape, Jet line
Split bolt connector::split bolt, Kearney, Burndy, KS, KSA, split-bolt
Butt splice (crimp)::butt connector, Ideal, Thomas and Betts, 3M, crimp splice, T&B
Ring terminal (crimp)::ring lug, ring connector, T&B, Thomas and Betts, ring
Spade terminal (crimp)::spade, fork terminal, forked lug, spade lug
Compression lug (long barrel)::Burndy, Thomas and Betts, Ilsco, Panduit, lug, two-hole lug, crimp lug, double-barrel
Mechanical lug (set screw)::Ilsco, Burndy, Ideal, setscrew lug, bolt-on lug, screw lug
Multi-tap connector (Polaris)::Polaris, Polaris connector, IPLD, multi-tap, insulated tap, tap block, Ilsco
Cord grip (strain relief)::strain relief, Heyco, liquid-tight cord grip, Myers, cord connector, cable gland, gland
Romex connector (NM clamp)::NM clamp, NM connector, cable clamp, Romex clamp, Madison, plastic connector
MC cable connector::MC connector, snap-in, Snap2It, AC/MC connector, squeeze connector, Arlington, Ideal MC
Wire pulling grip (Kellems)::Kellems, Kellems grip, pulling sock, sock, Chinese finger, wire grip, pulling grip, Woodhead
LED troffer (2x4)::2x4, troffer, lay-in, recessed troffer, Lithonia, Metalux, Columbia, Cooper, Acuity, Williams, grid light
LED troffer (2x2)::2x2, troffer, lay-in, recessed troffer, Lithonia, Metalux, Columbia, Cooper, Acuity, grid light
LED flat panel::panel light, edge-lit, back-lit, LED panel, flat panel, drop ceiling light
LED strip light::strip light, linear strip, channel strip, strip fixture, industrial strip
LED wrap light::wrap, wraparound, wrap-around, wrap fixture
LED high bay::highbay, UFO, UFO light, linear high bay, warehouse light, high-bay, Lithonia
LED vapor-tight::vapor tight, vapor proof, VT, jelly jar, tri-proof, vapor tite, vaportite, wet location strip
LED downlight::can light, recessed can, can, recessed light, pot light, wafer light, Halo, Juno, Lithonia, wafer, canless, slim downlight
LED wall pack::wallpack, wall pack, wall-mount flood, exterior wall light, WPLED, outdoor wall light
Pendant light::hanging light, pendant, chain hung, cable pendant, suspended light
Exit sign::exit, EXIT sign, red exit, green exit, Lithonia exit, Sure-Lites, Chloride, edge-lit exit
Emergency light::bug eyes, emergency light, twin head, battery pack, Lithonia ELM2, ELM2, emergency unit, Dual-Lite
Fixture whip::whip, MC whip, prefab whip, Greenfield whip, Southwire whip, lighting whip, 6 ft whip, quick-connect whip
Occupancy sensor (ceiling)::occ sensor, ceiling sensor, motion sensor, PIR, dual tech, WattStopper, Sensor Switch, nLight, Leviton, Hubbell
Photocell::PC, photo eye, dusk to dawn, twist-lock photocell, photocontrol, Tork, Intermatic, button photocell, photo cell
Lighting control relay::relay, lighting relay, WattStopper, Hubbell, nLight, Lutron, relay panel
LED troffer (1x4)::1x4, troffer, lay-in, Lithonia, Metalux, Columbia
LED retrofit kit (troffer)::retrofit kit, door kit, Lithonia, Cree, LED door frame, troffer retrofit, retrofit
LED tube (T8)::T8, tube, T8 tube, LED T8, Type B, Philips, GE, Sylvania, Ledvance, lamp, direct wire
LED lamp (A19 bulb)::A19, bulb, light bulb, lamp, Philips, GE, Sylvania, screw-in bulb
LED lamp (BR / PAR)::BR30, BR40, PAR30, PAR38, flood lamp, can bulb, reflector
LED driver::driver, power supply, ballast, Philips Advance, Mean Well, Tridonic, Inventronics, LED power supply
Fluorescent ballast::ballast, electronic ballast, T8 ballast, T5 ballast, Philips Advance, Sylvania, Universal, Advance
LED flood light::flood, floodlight, flood light, area flood, outdoor flood
LED area light (shoebox)::shoebox, area light, parking lot light, pole light, Cobrahead, DSX, Lithonia DSX, Holophane, shoe box, site light
Light pole::pole, light pole, square pole, round pole, Hapco, Lithonia, Valmont, steel pole, aluminum pole, 20 ft pole
Pole anchor bolts::anchor bolts, J-bolts, bolt cage, pole base bolts, anchor cage, AB
LED bollard::bollard, bollard light, path light, post light
LED step light::stair light, step lite, recessed step light, wall step light
Under-cabinet light::UC light, undercabinet, puck light, under cabinet, cabinet light
Track light (rail and heads)::track, track head, track and heads, Juno, Halo, Lightolier, rail light
Flush-mount ceiling light::disc light, flush, dome, ceiling light, close to ceiling, surface light
Wall sconce::sconce, wall light, bracket light
Vanity light::vanity, bath bar, mirror light
Ceiling fan::fan, paddle fan, Hunter, Casablanca, Minka, Big Ass Fans, HVLS
Remote emergency head::remote head, bug eye, remote lamp, emergency lamp, remote
Emergency battery pack (LED)::Bodine, Bodine B50, B50, EM driver, battery pack, emergency driver, inverter, LED emergency driver, B30
Combo exit and emergency light::combo, exit combo, exit/emergency, combo exit, Lithonia combo, Sure-Lites, Chloride
Daylight sensor::daylight harvesting, photosensor, WattStopper LS, ceiling photosensor, Sensor Switch, photo sensor, daylighting
Time clock (astronomical)::timeclock, astro, Intermatic, Tork, digital timer, astronomical time clock, time switch, Paragon
Aircraft cable hanger kit::aircraft cable, gripper, Gripple, cable kit, jack chain, fixture hanger, Gripple hanger, chain, cable hanger
Lamp holder (socket)::socket, keyless, pigtail socket, porcelain socket, lampholder, Leviton socket, medium base
Panelboard::panel, distribution panel, lighting panel, power panel, Square D NQ, NF, Eaton, Siemens, GE, Cutler-Hammer, Square D, bolt-on
Load center::breaker box, service panel, main panel, QO, Homeline, Square D QO, sub-panel, subpanel, meter-main, Siemens
Breaker (1-pole)::breaker, CB, circuit breaker, single pole breaker, BR, QO, Square D QO, bolt-on, plug-on, Eaton BR, GE THQL, Siemens QP, Homeline HOM, 1P
Breaker (2-pole)::2P breaker, double pole, 2-pole, 240V breaker, two pole breaker
Breaker (3-pole)::3P breaker, three pole, 3-pole, 480 breaker
GFCI breaker::GFCI, GFI breaker, class A, dual function, GFCI CB
AFCI breaker::AFCI, arc fault, AFCI/GFCI, combination arc, dual function breaker, AFCI CB
Disconnect switch (non-fused)::disco, safety switch, knife switch, disconnect, Square D Heavy Duty, Eaton DG, GE TG, DT, general duty
Disconnect switch (fused)::fused disco, fusible switch, fused safety switch, fused disconnect, fused
Fuse::cartridge fuse, Class RK5, Bussmann, Littelfuse, Mersen, Ferraz Shawmut, Fusetron, Low-Peak, time delay, dual element, Class J, Class L, Class T, Buss, FRN, LPS, KRP-C
Transformer::xfmr, xformer, Square D, Hammond, Acme, dry-type, step-down, buck-boost, 480-208, 75 kVA, Sola, Eaton, Siemens
Meter socket::meter can, meter base, meter pan, socket, Milbank, Eaton, Cutler-Hammer, meter box, CT cabinet
Surge protector (SPD)::TVSS, surge suppressor, surge arrestor, SPD, surge protection device, Leviton, Square D, Siemens, Intermatic, surge
Contactor::relay, lighting contactor, mag contactor, Allen-Bradley, Schneider, Eaton, magnetic contactor, ASCO
Motor starter::starter, magnetic starter, mag starter, combination starter, Allen-Bradley, Cutler-Hammer, Siemens, overloads, heaters, MCP
Wireway::gutter, trough, lay-in wireway, wire trough, Hoffman, screw cover, hinge cover, wiring gutter, wire duct
Cable tray::tray, ladder tray, basket tray, wire basket, Cablofil, Cooper B-Line, Chatsworth, wire mesh tray, Eaton B-Line
Control enclosure::control box, NEMA box, Hoffman, Hammond, Wiegmann, Saginaw, enclosure, JIC, back panel, Rittal
Main breaker (large frame)::main, main breaker, frame, Square D LA, LE, Siemens, Eaton, Cutler-Hammer, switchboard breaker
Breaker (tandem / twin)::twin, tandem, duplex breaker, twin breaker, half-size, cheater, quad breaker
Breaker (4-pole)::4P breaker, four pole, 4-pole, 4 pole
Breaker filler plate::filler, blank, knockout filler, blank breaker, breaker filler, breaker blank, panel filler
Knockout plug::KO plug, knock out plug, plug, hole plug, blank plug, dome plug
Neutral and ground bar kit::neutral bus, neutral kit, ground bar kit, bus bar kit, neutral bar, ground bar
Generator interlock kit::interlock, interlock kit, generator interlock, slider, Siemens interlock, Square D interlock, Reliance
Generator inlet box::inlet box, power inlet, generator inlet, Reliance Controls, PowerCord, plug box, 50A inlet
Transfer switch::MTS, ATS, manual transfer switch, auto transfer switch, ASCO, Generac, Reliance, Eaton, Zenith, Cummins
Busway (plug-in)::bus duct, busduct, busway, Square D I-Line, I-Line, Cutler-Hammer, Siemens, Starline, bus plug
Switchboard::swbd, switchboard, MDP, distribution board, main switchboard, switchgear, MSB
Motor control center (MCC)::MCC, Allen-Bradley, Eaton Freedom, MCC bucket, motor control, Square D Model 6
Variable frequency drive (VFD)::VFD, VSD, drive, ABB, Danfoss, Yaskawa, Allen-Bradley PowerFlex, PowerFlex, Siemens, Eaton, inverter drive
Enclosed circuit breaker::molded case, MCCB, enclosed breaker, circuit breaker enclosure, enclosed CB
Current transformer (CT)::CT, CT cabinet, instrument transformer, metering CT, split core, CTs
Control power transformer::CPT, control transformer, Hammond, Sola, control xfmr, 120V control
Pushbutton or selector switch::PB, start stop, push button, Allen-Bradley 800T, selector, e-stop, E-stop, HOA, 22mm
Pilot light (22 mm)::indicator, pilot light, Allen-Bradley, run light, 22 mm light, stack light
DIN rail terminal block::DIN terminal, terminal block, Phoenix Contact, Weidmuller, Allen-Bradley 1492, TB, terminal strip, DIN
DIN rail::DIN, rail, 35mm rail, top-hat rail, mounting rail
Control relay (ice cube)::ice cube relay, IDEC, Omron, Allen-Bradley, Siemens, Finder, Potter and Brumfield, 8 pin relay, 11 pin relay, relay
Overload relay::OL, overloads, heaters, thermal overload, Allen-Bradley, motor overload, OL relay
Ground rod::rod, copper-clad, 5/8 x 8, 3/4 x 10, driven ground, Erico, ground electrode
Ground rod clamp::acorn clamp, acorn, rod clamp, ground clamp, Burndy, Erico, GRC
Ground bar::bus bar, ground bus, grounding bar, neutral bar, terminal bar, ground terminal
Ground lug::lug, Burndy lug, crimp lug, Ilsco, Panduit, ground connector
Pipe ground clamp::water pipe clamp, pipe clamp, jumper clamp, GAR, GUV, bonding clamp, ground clamp, Burndy
Bonding jumper::jumper, bond wire, ground strap, bonding wire, equipment bonding jumper, main bonding jumper, MBJ, grounding jumper, bond
Exothermic weld kit::Cadweld, Cad weld, exothermic, Thermoweld, Erico Cadweld, thermo weld, Ultraweld
Rebar ground clamp (Ufer)::Ufer, Ufer clamp, Ufer ground, concrete-encased electrode, rebar clamp, CEE, rebar ground
Telecom ground bar (TGB)::TMGB, TGB, telecom ground bar, Chatsworth, Panduit, busbar, telecom bus bar
Intersystem bonding termination::IBT, bonding bar, communications bonding, intersystem bonding, comm bond
Bonding strap (flex)::flex strap, braided strap, bonding braid, ground strap, braid
Ground rod coupling::rod coupling, rod coupler, rod extension
Smoke detector::smoke, smoke head, addressable smoke, photoelectric, System Sensor, Notifier, Edwards, Simplex, Siemens, Gamewell, FCI, Kidde, head
Heat detector::heat head, heat det, thermal, rate of rise, fixed temp, System Sensor, Notifier, Edwards, Simplex, ROR, 135, 190
Duct detector::duct smoke, DNR, D4120, System Sensor DNR, air duct detector, Duct smoke detector
Horn/strobe::horn strobe, H/S, HS, notification appliance, NAC, Wheelock, System Sensor, Gentex, Cooper Wheelock, Eaton, Notifier, hornstrobe
Strobe::visual, light only, S/O, ADA strobe, Wheelock, System Sensor, Gentex, strobe only, visual notification
Speaker/strobe::speaker strobe, S/S, voice evac, Wheelock, System Sensor, ceiling speaker, Gentex, voice
Pull station::pull, manual pull, fire pull, break glass, Notifier, Edwards, Simplex, dual action, single action, MPS, manual station
Fire alarm control panel::FACP, fire panel, alarm panel, Notifier, Simplex, Edwards, Siemens, Fire-Lite, Gamewell, Honeywell, NAC panel, Silent Knight, FCP
Data jack (Cat6)::jack, data jack, keystone, Cat6 jack, RJ45, RJ-45, outlet, Leviton, Panduit, Hubbell, Belden, drop, Ortronics, QuickPort
Data faceplate::faceplate, datacom plate, keystone plate, wallplate, RJ45 plate, low voltage plate, Cat6 plate
Low-voltage mounting bracket::LV bracket, low voltage ring, LV ring, old work ring, Arlington, Carlon, Madison, mud ring low voltage, SC200, Carlon SC
Patch panel::patch, rack panel, 24 port, 48 port, Cat6 patch, Panduit, Leviton, Belden, Commscope, Ortronics, 1U
Camera::CCTV, cam, security camera, IP camera, dome, bullet camera, PTZ, Axis, Hikvision, Pelco, Avigilon, Bosch, Hanwha
Card reader::reader, access control reader, prox reader, badge reader, HID, Lenel, Software House, proximity, mullion, keypad, AWID
Door contact::mag contact, DPS, door position, Sentrol, Honeywell, reed switch, door switch, magnetic contact, GE Sentrol
Speaker::ceiling speaker, paging speaker, Atlas, Bogen, Atlas Sound, Biamp, Quam, Valcom, 70V speaker, 8 inch speaker, in-ceiling, Soundtube
Detector base::smoke base, B501, B300, head base, detector base, System Sensor base
Monitor module (addressable)::monitor module, input module, FMM, FMM-1, addressable monitor, MM, System Sensor, Notifier, Edwards, Simplex, contact module
Control module (addressable)::control module, relay module, FCM, FCM-1, addressable control, CM, output module, System Sensor, Notifier, NAC module
Isolator module::isolator, SLC isolator, ISO-X, loop isolator, short circuit isolator
Remote annunciator::annunciator, LCD annunciator, remote annunciator, ANN-80, Notifier, Edwards, remote display, ANN
Fire alarm battery (12V)::battery, FA battery, 12V 7AH, 12V 18AH, Power-Sonic, Yuasa, 7Ah, 18Ah, 26Ah, SLA battery, backup battery
NAC power supply (booster)::booster, NAC power supply, Altronix, Notifier FCPS, FCPS, NAC extender, Fire-Lite, power extender, BPS
Beam smoke detector::projected beam, beam smoke, Fire-Lite BEAM, System Sensor, Edwards, beam detector, atrium beam
Waterflow switch::flow switch, paddle flow, Potter VSR, System Sensor WFD, sprinkler flow switch, Potter, WFD, vane flow
Valve tamper switch::tamper, OS&Y, valve tamper, Potter, System Sensor, PIV, supervisory switch, sprinkler tamper
Magnetic door holder::mag holder, door holder, Edwards, Fire-Lite, Rixson, Edwards door holder, wall mag, floor mag
CO detector::carbon monoxide, CO alarm, CO head, Kidde, System Sensor, carbon monoxide detector
Electric strike::strike, door strike, HES, Von Duprin, fail secure strike, fail safe strike, Folger Adam
Magnetic lock (maglock)::maglock, magnetic lock, Securitron, Locknetics, electromagnetic lock, mag lock, Dortronics, SDC
Request-to-exit (REX) button::REX, request to exit, exit button, push-to-exit, REX button, PTE, exit push button
Access control panel::door controller, ACP, Lenel, Software House, Mercury, HID, Genetec, Brivo, Kantech, access panel, Mercury panel
Low-voltage power supply::PSU, power supply, Altronix, Belden, Honeywell, Securitron, 12V supply, 24V supply, access power supply
PoE network switch::PoE switch, switch, Cisco, Ubiquiti, Netgear, Aruba, HPE, network switch, Meraki
Wireless access point::WAP, AP, Wi-Fi, Wifi, Ubiquiti, Aruba, Cisco Meraki, Ruckus, access point, Unifi
Data rack (2-post)::rack, relay rack, Chatsworth, Hoffman, Panduit, Middle Atlantic, 19-inch rack, 2 post rack, telecom rack, equipment rack
Wall-mount rack or cabinet::wall rack, swing gate, Hammond, Middle Atlantic, wall mount, wall cabinet, network cabinet, IDF cabinet
Cat6 patch cord::patch cable, patch cord, Cat6 jumper, jumper, Belden, Panduit, Ethernet cable, 3 ft patch, 7 ft patch
Fiber patch cord::LC-LC, fiber jumper, Corning, Panduit, Commscope, jumper, fiber patch, SC-LC
Fiber enclosure (LIU)::LIU, fiber panel, fiber shelf, Corning, Panduit, fiber tray, fiber cassette
Paging speaker (horn)::paging horn, Atlas, Bogen, Quam, horn speaker, re-entrant horn, outdoor speaker
Speaker volume control::attenuator, volume control, Atlas, Bogen, Quam, 70V volume control, VC, L-pad
Paging amplifier::amp, paging amp, Bogen, Atlas, Crown, Biamp, QSC, Extron, amplifier, 70V amp
F-connector (coax)::F-connector, F-fitting, coax connector, RG6 compression connector, compression F, F connector
Plywood backboard (3/4 in)::plywood, backboard, telecom board, FRT, fire-retardant plywood, fire treated plywood, backboard 4x8, painted backboard
Firestop caulk::fire caulk, Hilti, 3M, Specified Technologies, STI, Hilti CP 606, CP 606, CP-25WB, 3M CP25, red caulk, intumescent, fire barrier, sealant, 3M Fire Barrier
Firestop putty pad::putty, putty pad, STI putty pad, SpecSeal, 3M, Hilti CP 617, box pad, outlet box pad, fire pad, outlet pad, 3M putty pad
Firestop sleeve::firestop sleeve, Hilti, Specified Technologies, sleeve, cable sleeve, STI, fire sleeve
Core sleeve::sleeve, core, core drill sleeve, wall sleeve, through-wall, pass-through, pass through, floor sleeve
Duct seal::Duxseal, Dux seal, Dux, conduit sealing compound, gray putty, seal-off compound, mud, conduit putty
Anti-oxidant paste::Noalox, Penetrox, No-Ox, anti ox, antioxidant, Ideal Noalox, joint compound, NoAlOx, lug paste
Outdoor caulk::silicone, caulk, DAP, sealant, tube, clear caulk, Sika, Sikaflex, Geocel, OSI, GE Silicone II, lap sealant
Panel label::label, Brady, Panduit, Dymo, Brother, P-touch, Brady label, panel directory, nameplate, circuit directory
Wire tag::tag, breaker label, Brady tag, cable tag, cable marker, wire marker, circuit tag, Brady, tie-on tag
Underground warning tape::caution tape, detectable tape, warning ribbon, Seton, warning tape, Presco, buried line, trench tape, buried tape, red tape
Firestop pillow::pillow, STI pillows, Hilti CFS-PL, 3M Fire Barrier pillow, fire pillow, firestop pillows
Firestop spray::Hilti CP 672, joint spray, fire spray, spray sealant, Hilti spray, firestop joint spray
Firestop putty stick::Hilti CP 618, putty stick, STI putty stick, moldable putty, fire putty
Firestop cable pathway (EZ-Path)::EZ-Path, EZ Path, STI EZ-Path, cable pathway, pathway, fire pathway, firestop pathway
Mineral wool::rock wool, Rockwool, Thermafiber, Roxul, insulation, mineral fiber, safing, stone wool
Foam sealant (fire-rated)::Great Stuff, spray foam, foam, Great Stuff Fireblock, fireblock, fire foam, Hilti foam
Arc-flash label::arc flash, NFPA 70E label, danger label, hazard label, Brady, shock hazard label
Engraved nameplate (Lamicoid)::Lamicoid, Lamacoid, nameplate, engraved plate, phenolic, engraved tag, equipment tag
Hole saw::Lenox, Milwaukee, Greenlee, Klein, bi-metal, Starrett, holesaw, hole cutter
Masonry drill bit::Hilti, DeWalt, Milwaukee, Bosch, SDS bit, SDS, Tapcon bit, rotary hammer bit, concrete bit
Thread cutting oil::Ridgid, dark cutting oil, threading oil, Rigid oil, pipe oil, cutting oil
Red concrete dye (duct bank)::red concrete, Redi-mix, duct bank concrete, slurry, mud, red mud, red dye, concrete color
Surface raceway (metal, 1/2 in)::Wiremold, Wiremold 500, 500 series, raceway, surface metal raceway, wire mold, Legrand, 5-ft raceway
Surface raceway (metal, 3/4 in)::Wiremold, Wiremold 700, 700 series, raceway, surface raceway, wire mold, Legrand
Surface raceway (metal, large)::Wiremold 2300, Wiremold 2000, 2000 series, 2400, Wiremold 3000, large raceway, surface raceway
Surface raceway (plastic)::Panduit, PVC raceway, Legrand, Wiremold plastic, Wiremold 2700, 2700, plastic raceway, LD10, Panduit LD
Multi-outlet strip (Plugmold)::Plugmold, plug mold, multioutlet, multi-outlet, outlet strip, raceway with outlets, power strip raceway, Wiremold Plugmold, bench strip
Overfloor cord cover::cord cover, floor cord protector, overfloor raceway, Wiremold OFR, floor raceway, cord protector, cable ramp
Raceway coupling::raceway coupler, Wiremold coupling, Wiremold coupler
Raceway elbow::Wiremold elbow, flat elbow, internal elbow, external elbow, raceway ell, corner
Raceway device box::Wiremold device box, raceway box, 5744, switch box raceway, raceway outlet box
Raceway entrance end fitting::entrance end, Wiremold entrance fitting, conduit adapter, entrance fitting, 5 inch adapter
Raceway clip or strap::raceway clip, Wiremold clip, raceway strap, Wiremold strap, raceway clamp`.split('\n').forEach(l=>{const i=l.indexOf('::');if(i>0)ALIAS[l.slice(0,i).trim()]=l.slice(i+2).trim()});CAT.forEach(x=>{x.a=ALIAS[x.d]||''});
const MPK='takeoff:myparts2';
function myParts(){try{const l=JSON.parse(store.get(MPK)||'null');if(Array.isArray(l))return l.map(x=>typeof x==='string'?{d:x,c:'My parts'}:x)}catch(e){}
 try{return JSON.parse(store.get('takeoff:myparts')||'[]').map(d=>({d,c:'My parts'}))}catch(e){return[]}}
function saveMy(n,c){const l=myParts();if(!l.some(x=>x.d===n&&x.c===c)){l.push({d:n,c});store.set(MPK,JSON.stringify(l))}}
function sampleAsm(){return{id:uid(),v:3,name:'SAMPLE – Duplex on a pipe drop (change anything)',mode:'each',pipe:{t:'drop',ceiling:10,device:1.5,extra:1,fixed:0},comps:[
 mk('EMT conduit','FT','perft',1,5,10,'stick'),mk('Device box','EA','per',1,0,0,''),mk('Ceiling-end box','EA','per',1,0,0,''),mk('EMT connector','EA','per',2,0,0,''),
 mk('EMT coupling','EA','joints',10,0,0,''),mk('One-hole strap','EA','per_len',5,0,0,''),mk('THHN wire','FT','perft',3,10,0,'','',2),mk('Duplex receptacle','EA','per',1,0,0,''),mk('Cover plate','EA','per',1,0,0,'')]}}
function newAsm(){return{id:uid(),v:3,name:'New assembly',mode:'each',pipe:{t:'none',ceiling:10,device:1.5,extra:1,fixed:0},comps:[]}}
function aLoad(){const r=store.get(AK);try{A.list=r?JSON.parse(r):[]}catch(e){A.list=[]}if(!r)A.list=[sampleAsm()];
 const M={each:['per',1],times:['per',null],len:['perft',1],len_times:['perft',null]};
 A.list.forEach(x=>(x.comps||[]).forEach(c=>{if(!c.id)c.id=uid();const m=M[c.r];if(m){c.r=m[0];if(m[1]!==null)c.n=m[1]}}));A.sel=A.list[0]?A.list[0].id:null}
function aSave(){store.set(AK,JSON.stringify(A.list));A.sv=Date.now();aFlash();clearTimeout(aSave.t);aSave.t=setTimeout(aFlash,1600)}
function aFlash(){const e=document.getElementById('asSaved');if(!e)return;const on=A.sv&&Date.now()-A.sv<1500;e.textContent=on?'✓ Saved':'✓ Saves automatically';e.classList.toggle('flash',!!on)}
/* one-time assemblies (a.once) belong to one takeoff item and stay out of My assemblies */
const asmSaved=()=>A.list.filter(x=>!x.once);
function fillAsm(){$('#inAsm').innerHTML='<option value="">No assembly</option>'+asmSaved().map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('')}
function ev(src,vars){
 const t=[];const re=/\s*(?:(\d+\.?\d*|\.\d+)|([A-Za-z_]\w*)|([-+*/(),]))/y;let pos=0;
 while(pos<src.length){if(/^\s*$/.test(src.slice(pos)))break;re.lastIndex=pos;const m=re.exec(src);if(!m)throw new Error('unexpected character');t.push(m[1]!==undefined?{n:parseFloat(m[1])}:m[2]!==undefined?{id:m[2]}:{o:m[3]});pos=re.lastIndex}
 let i=0;const pk=()=>t[i],isO=c=>pk()&&pk().o===c;
 const F={ceil:x=>Math.ceil(x-1e-9),floor:x=>Math.floor(x+1e-9),round:Math.round,abs:Math.abs,min:Math.min,max:Math.max};
 function ex(){let v=tm();while(isO('+')||isO('-')){const o=t[i++].o,r=tm();v=o==='+'?v+r:v-r}return v}
 function tm(){let v=un();while(isO('*')||isO('/')){const o=t[i++].o,r=un();if(o==='/'&&r===0)throw new Error('divide by zero');v=o==='*'?v*r:v/r}return v}
 function un(){if(isO('-')){i++;return -un()}if(isO('+')){i++;return un()}return at()}
 function at(){const k=t[i++];if(!k)throw new Error('formula ends early');if(k.n!==undefined)return k.n;
  if(k.id){if(isO('(')){const f=F[k.id];if(!f)throw new Error('unknown function '+k.id);i++;const a=[];if(!isO(')')){a.push(ex());while(isO(',')){i++;a.push(ex())}}if(!isO(')'))throw new Error('missing )');i++;return f(...a)}
   if(!Object.prototype.hasOwnProperty.call(vars,k.id))throw new Error('unknown name "'+k.id+'"');return vars[k.id]}
  if(k.o==='('){const v=ex();if(!isO(')'))throw new Error('missing )');i++;return v}throw new Error('unexpected '+k.o)}
 const r=ex();if(i<t.length)throw new Error('unexpected input');if(!Number.isFinite(r))throw new Error('not a number');return r}
/* n = number of items (or runs), pipe = pipe per item, L = total pipe, qty = total count or feet */
function avars(a,qty,n,over){const o=over||{},P=a.pipe||{t:'none'};const g=(k,d)=>(o[k]!==undefined&&o[k]!==null&&o[k]!=='')?+o[k]:(+d||0);
 let pipe=0;if(a.mode==='ft')pipe=n>0?qty/n:0;else if(P.t==='drop')pipe=Math.max(0,g('ceiling',P.ceiling)-g('device',P.device)+g('extra',P.extra));else if(P.t==='fixed')pipe=g('fixed',P.fixed);
 const cnt=a.mode==='ft'?n:qty,L=a.mode==='ft'?qty:cnt*pipe;
 return{qty,n:cnt,pipe,L,ceiling:g('ceiling',P.ceiling),device:g('device',P.device),extra:g('extra',P.extra)}}
function compFormula(c){const N=+c.n||0;switch(c.r){case'per':case'each':return'n*'+(c.r==='each'?1:N);case'perft':case'len_times':return'L*'+N;case'len':return'L';case'times':return'n*'+N;case'per_len':return N>0?'n*ceil(pipe/'+N+')':'0';case'joints':return N>0?'n*max(0,ceil(pipe/'+N+')-1)':'0';default:return c.f||'0'}}
function runAsm(a,qty,n,over){const v=avars(a,qty,n,over),out=[],tot={};
 const key=(c,idx)=>c.id||('i'+idx);
 const push=(c,idx,cc,q,err)=>{if(err)out.push({c:cc,idx,q:0,err});else{out.push({c:cc,idx,q});tot[key(c,idx)]=(tot[key(c,idx)]||0)+q}};
 const go=(c,idx,cc)=>{try{push(c,idx,cc,Math.max(0,ev(compFormula(cc),v)))}catch(e){push(c,idx,cc,0,e.message)}};
 let pend=[];
 a.comps.forEach((c,idx)=>{if(c.r==='perpart'){pend.push([c,idx]);return}
  if(c.col&&c.col.length&&(c.r==='per'||c.r==='perft'))c.col.forEach(k=>go(c,idx,Object.assign({},c,{n:k.n,cl:k.c,col:null})));else go(c,idx,c)});
 for(let pass=0;pass<5&&pend.length;pass++){const next=[];pend.forEach(([c,idx])=>{
  const refc=a.comps.find(x=>x.id===c.ref);
  if(!c.ref||!refc){push(c,idx,c,0,'pick which part this is counted against');return}
  if(c.ref===c.id){push(c,idx,c,0,'a part cannot be counted against itself');return}
  if(tot[c.ref]===undefined){if(refc.r==='perpart'&&pass<4){next.push([c,idx]);return}push(c,idx,c,0,'the part it depends on has no quantity');return}
  push(c,idx,c,(+c.n||0)*tot[c.ref])});pend=next}
 pend.forEach(([c,idx])=>push(c,idx,c,0,'parts depend on each other in a circle'));
 /* extra wire for splices: inches per wire at every box */
 const isBox=x=>{const k=sizeKind(x);return(k===3&&!/cover|plate|screw|connector|strap|clamp|support|bracket|nut/i.test(x.d||''))||k===4};
 out.forEach(o=>{const cc=o.c;if(o.err||cc.r!=='perft'||!(+cc.xb>0))return;let bx=0;
  if(cc.xref)bx=tot[cc.xref]||0;else a.comps.forEach((x,i)=>{if(isBox(x)&&tot[key(x,i)]!==undefined)bx+=tot[key(x,i)]});
  o.q+=bx*(+cc.xb/12)*(+cc.n||0)});
 return out.sort((x,y)=>x.idx-y.idx)}
function orderQty(c,q,w){const wp=w===undefined?A.waste:w,qw=q*(1+(+wp||0)/100),p=+c.p||0;let o=qw;if(p>0)o=Math.ceil(qw/p-1e-9);else if(String(c.u).toUpperCase()==='EA')o=Math.ceil(qw-1e-9);if(Math.abs(o)<1e-12)o=0;return{qw,o,ou:p>0?(c.pu||'pack'):c.u}}
function mats(z){z=z||'all';const acc={},errs=[];S.items.forEach(it=>{const a=A.list.find(x=>x.id===it.assemblyId);if(!a)return;const t=z==='all'?total(it):totalZ(it,z==='__none'?'':z);if(!t.q)return;
  runAsm(a,t.q,t.n,it.vars).forEach(r=>{if(r.err){errs.push(it.name+' → '+(szName(r.c)||'(unnamed)')+': '+r.err);return}const k=r.c.d+'|'+(r.c.s||'')+'|'+(r.c.dp||'')+'|'+(r.c.cl||'')+'|'+r.c.u;const e=acc[k]||(acc[k]={c:r.c,q:0,from:[]});e.q+=r.q;e.from.push(it.name)})});
  return{rows:Object.values(acc).map(e=>Object.assign({},e,orderQty(e.c,e.q))),errs}}
function matSecs(){const zs=S.zones.length?M.zone:'all';const nm=id=>id==='all'?'All rooms':id==='__none'?'Not in any room':(rooms().find(z=>z.id===id)||{name:''}).name;
 return zs==='__each'?rooms().map(z=>[z.name,z.id]).concat([['Not in any room','__none']]):[[zs==='all'?null:nm(zs),zs]]}
const CATFB={stick:'Conduit',flex:'Conduit',conn:'EMT fittings',coupling:'EMT fittings',elbow:'EMT fittings',strap:'Supports and fasteners',screw:'Supports and fasteners',rod:'Supports and fasteners',strut:'Supports and fasteners',boxsq:'Outlet boxes',boxoct:'Outlet boxes',boxgang:'Outlet boxes',ring:'Covers and plates',plate:'Covers and plates',jbox:'Junction and pull boxes',receptacle:'Devices',switch:'Devices',dimmer:'Devices',wire:'Wire and cable',cable:'Wire and cable',nut:'Wire and cable',light:'Lighting',sensor:'Lighting',panel:'Panels and gear',breaker:'Panels and gear',disconnect:'Panels and gear',xfmr:'Panels and gear',meter:'Panels and gear',ground:'Grounding',alarm:'Low voltage and alarm',smoke:'Low voltage and alarm',data:'Low voltage and alarm',cam:'Low voltage and alarm',exit:'Low voltage and alarm',fire:'Firestop and supplies',label:'Firestop and supplies',tape:'Firestop and supplies',can:'Firestop and supplies'};
function partCat(c){if(c.cat)return c.cat;const x=CAT.find(y=>y.d===c.d);if(x)return x.c;const i=c.ic||iconFor(c.d);return CATFB[i]||'Other'}
function catOrder(){const o=[];CAT.forEach(x=>{if(!o.includes(x.c))o.push(x.c)});return o}
function catRank(c){const i=catOrder().indexOf(c);return i<0?999:i}
function matRows(){const w=A.waste>0,out=[];matSecs().forEach(([nm,zid])=>mats(zid).rows.forEach(r=>out.push({room:nm||'All rooms',cat:partCat(r.c),r})));
 out.sort((a,b)=>catRank(a.cat)-catRank(b.cat)||a.cat.localeCompare(b.cat)||a.r.c.d.localeCompare(b.r.c.d)||(a.r.c.s||'').localeCompare(b.r.c.s||'','en',{numeric:true}));return out}
function matTsv(lay){lay=lay||'simple';if(lay==='est')return estTsv();const w=A.waste>0,rm=S.zones.length>0,L=[];const f=n=>+(+n).toFixed(2);const wh=w?['With waste ('+A.waste+'%)']:[];
 if(lay==='mx'&&rm){const cols=rooms().map(z=>[z.name,z.id]).concat([['Not in a room','__none']]);const map={};
  cols.forEach(([nm,zid],ci)=>mats(zid).rows.forEach(r=>{const k=partCat(r.c)+'|'+r.c.d+'|'+(r.c.s||'')+'|'+(r.c.dp||'')+'|'+(r.c.cl||'')+'|'+r.c.u;const e=map[k]||(map[k]={cat:partCat(r.c),c:r.c,q:cols.map(()=>0),ou:r.ou});e.q[ci]+=r.q}));
  const all=mats('all').rows,ord={};all.forEach(r=>{ord[partCat(r.c)+'|'+r.c.d+'|'+(r.c.s||'')+'|'+(r.c.dp||'')+'|'+(r.c.cl||'')+'|'+r.c.u]=r});
  L.push(['Category','Part','Size','Depth','Color','Unit'].concat(cols.map(c=>c[0]),['Total qty'],wh,['Order qty','Order unit']));
  Object.keys(map).map(k=>[k,map[k]]).sort((a,b)=>catRank(a[1].cat)-catRank(b[1].cat)||a[1].cat.localeCompare(b[1].cat)||a[1].c.d.localeCompare(b[1].c.d)).forEach(([k,e])=>{const t=ord[k],tot=e.q.reduce((x,y)=>x+y,0);
   L.push([e.cat,e.c.d,e.c.s||'',e.c.dp||'',e.c.cl||'',e.c.u].concat(e.q.map(q=>q?f(q):''),[f(tot)],w?[t?f(t.qw):'']:[],[t?f(t.o):'',t?t.ou:'']))});
  return L.map(r=>r.join('\t')).join('\n')}
 const rows=matRows();
 if(lay==='simple'){const seen={};rows.forEach(({r})=>{const nm=[r.c.s,r.c.d,r.c.dp,r.c.cl].filter(Boolean).join(' ').replace(/\s+/g,' ');const k=nm;seen[k]=seen[k]||{nm,q:0};seen[k].q+=r.o});Object.keys(seen).forEach(k=>L.push([seen[k].nm,+seen[k].q.toFixed(2)]));return L.map(r=>r.join('\t')).join('\n')}
 if(lay==='flat'){L.push((rm?['Room']:[]).concat(['Category','Part','Size','Depth','Color','Unit','Qty'],wh,['Order qty','Order unit','Used for']));
  rows.forEach(({room,cat,r})=>L.push((rm?[room]:[]).concat([cat,r.c.d,r.c.s||'',r.c.dp||'',r.c.cl||'',r.c.u,f(r.q)],w?[f(r.qw)]:[],[f(r.o),r.ou,[...new Set(r.from)].join('; ')])));
  return L.map(r=>r.join('\t')).join('\n')}
 const secs=matSecs();
 secs.forEach(([nm,zid],si)=>{if(si)L.push([]);if(rm||secs.length>1)L.push([String(nm||'All rooms').toUpperCase()]);
  const rs=rows.filter(x=>x.room===(nm||'All rooms'));let cur=null,n=0;
  L.push(['Part','Size','Depth','Color','Unit','Qty'].concat(wh,['Order qty','Order unit','Used for']));
  rs.forEach(({cat,r})=>{if(cat!==cur){cur=cat;n=rs.filter(x=>x.cat===cat).length;L.push([]);L.push([cat.toUpperCase()+'  ('+n+' part'+(n>1?'s':'')+')'])}
   L.push([r.c.d,r.c.s||'',r.c.dp||'',r.c.cl||'',r.c.u,f(r.q)].concat(w?[f(r.qw)]:[],[f(r.o),r.ou,[...new Set(r.from)].join('; ')]))})});
 return L.map(r=>r.join('\t')).join('\n')}
function itemFields(a){const P=a.pipe||{},f=[];if(a.mode!=='ft'){if(P.t==='drop')f.push(['ceiling','Ceiling height',P.ceiling],['device','Device height above floor',P.device],['extra','Extra pipe at the ceiling',P.extra]);else if(P.t==='fixed')f.push(['fixed','Pipe for each item',P.fixed])}return f}
function matHtml(){
 let h='<div class="card"><h2>Takeoff items</h2>';
 if(!S.items.length)h+='<div class="sub">No takeoff items yet. Add items on the Takeoff page.</div>';
 S.items.forEach(it=>{const a=A.list.find(x=>x.id===it.assemblyId),t=total(it);
  h+='<div style="border-top:1px solid var(--line);padding:8px 0"><div class="row" style="cursor:default"><span class="dot" style="background:'+psCol(it.color)+'"></span><span class="grow"><span class="nm">'+esc(it.name)+'</span><span class="sub">'+qtyTxt(t.q,it.type)+(itemHrs(it)?' · '+hrsTxt(itemHrs(it)):'')+'</span></span>'+
   '<select data-act="asel" data-id="'+it.id+'" style="max-width:55%"><option value="">No assembly</option>'+asmSaved().map(x=>'<option value="'+esc(x.id)+'"'+(x.id===it.assemblyId?' selected':'')+'>'+esc(x.name)+'</option>').join('')+(a&&a.once?'<option value="'+a.id+'" selected>One-time: '+esc(a.name)+'</option>':'')+'<option value="__once">+ One-time, start blank</option>'+(a&&!a.once?'<option value="__oncecopy">+ One-time, copy of '+esc(a.name)+'</option>':'')+'</select></div>'+(a&&a.once?'<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><span class="sub" style="flex:1">One-time assembly for this item only. It is not saved in My assemblies.</span><button data-act="oedit" data-id="'+a.id+'" class="on">Edit parts</button></div>':'');
  if(a){const fs=itemFields(a);if(fs.length)h+='<div class="form" style="margin-top:6px">'+fs.map(f=>'<label class="sub">'+f[1]+''+lenIn('data-act="ivar" data-id="'+it.id+'" data-n="'+f[0]+'"',(it.vars&&it.vars[f[0]]!==undefined&&it.vars[f[0]]!==null)?it.vars[f[0]]:f[2])+'</label>').join('')+'</div>'}
  h+='</div>'});
 {const ah=asmHrsAll();if(ah)h+='<div style="border-top:1px solid var(--line);padding:8px 0 0;font-weight:700">Install time: '+hrsTxt(ah)+'</div>'}
 h+='</div><div class="card"><h2>Material list</h2>';
 if(S.zones.length)h+='<select data-act="mzone" aria-label="Room" style="width:100%;margin-bottom:8px"><option value="all"'+(M.zone==='all'?' selected':'')+'>All rooms together</option><option value="__each"'+(M.zone==='__each'?' selected':'')+'>Each room separately</option>'+rooms().map(z=>'<option value="'+z.id+'"'+(M.zone===z.id?' selected':'')+'>'+esc(z.name)+'</option>').join('')+'<option value="__none"'+(M.zone==='__none'?' selected':'')+'>Not in any room</option></select>';
 const w=A.waste>0;let body='',errs=[],any=false;
 matSecs().forEach(([nm,zid])=>{const m=mats(zid);m.errs.forEach(e=>{if(!errs.includes(e))errs.push(e)});if(!m.rows.length)return;any=true;
  body+=(nm?'<div class="sys" style="font-size:14px;color:var(--ink)">'+esc(nm)+'</div>':'')+'<div class="tbw"><table class="tb" style="min-width:420px"><tr><th>Material</th><th>Unit</th><th style="text-align:right">Qty</th>'+(w?'<th style="text-align:right">With waste</th>':'')+'<th style="text-align:right">Order</th></tr>'+m.rows.map(r=>'<tr><td>'+icon(r.c,'sm')+(r.c.cl?'<span class="sw" style="background:'+colHex(r.c.cl)+'"></span>':'')+esc(szName(r.c))+'</td><td>'+esc(r.c.u)+'</td><td style="text-align:right">'+fmt(r.q,2)+'</td>'+(w?'<td style="text-align:right">'+fmt(r.qw,2)+'</td>':'')+'<td style="text-align:right"><b>'+fmt(r.o,r.o%1?2:0)+'</b> '+esc(r.ou)+(+r.c.p>0?' <span class="sub">('+fmt(r.o*r.c.p,0)+' '+esc(r.c.u)+')</span>':'')+'</td></tr>').join('')+'</table></div>'});
 h+=errs.map(e=>'<div class="err">'+esc(e)+'</div>').join('');
 if(!any)h+='<div class="sub">'+(S.zones.length&&M.zone!=='all'?'Nothing marked in this room yet.':'Pick an assembly for an item with marks on the plan.')+'</div>';
 else h+=body+'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button data-act="mexp">Export list</button><button data-kit="open">Kits by area</button><button data-or="open" class="on">Make order</button></div>';
 h+='<details style="margin-top:10px"><summary class="sub" style="cursor:pointer">Waste</summary><label class="sub" style="display:block;margin-top:6px">Waste % <input type="number" min="0" step="any" data-act="gw" value="'+(A.waste||0)+'" style="width:90px"></label></details>';
 return h+'</div>'}
function sizeKind(c){if(c.k===-1)return -1;if(c.k>0)return c.k;const n=c.d||'';if(/junction|pull box/i.test(n))return 4;if(/box|ring|cover|plate/i.test(n))return 3;if(/wire|thhn|thwn|xhhw/i.test(n)&&!/nut/i.test(n))return 2;if(/conduit|emt|pvc|rigid|imc|flex|connector|coupling|elbow|strap|locknut|bushing|nipple|hub|clamp/i.test(n))return 1;return 0}
function optList(list,cur){const l=cur&&!list.includes(cur)?list.concat([cur]):list;return l.map(z=>'<option'+(z===cur?' selected':'')+'>'+esc(z)+'</option>').join('')}
function sizeSel(D,c){const k=sizeKind(c);if(!k&&!c.s)return'';const G={1:CSIZES,2:WSIZES,3:BSIZES,4:JSIZES,5:FSIZES,6:TSIZES,7:LSIZES};let body;
 if(k>0)body=optList(G[k],c.s);else body='<optgroup label="Conduit">'+optList(CSIZES,c.s)+'</optgroup><optgroup label="Box / cover">'+optList(BSIZES,'')+'</optgroup><optgroup label="Junction box">'+optList(JSIZES,'')+'</optgroup><optgroup label="Wire">'+optList(WSIZES,'')+'</optgroup>';
 return '<select '+D+' data-f="s" aria-label="Size" style="flex:1;min-width:110px"><option value="">Size</option>'+body+'</select>'}
function depthSel(D,c){if(sizeKind(c)!==3)return'';return '<select '+D+' data-f="dp" aria-label="Depth" style="flex:1;min-width:110px"><option value="">Depth</option>'+optList(DEPTHS,c.dp||'')+'</select>'}
function iconFor(n){n=n||'';const t=[[/nut\b|wire connector|lug/i,'nut'],[/connector|hub|adapter|end bell|cap\b/i,'conn'],[/coupling/i,'coupling'],[/elbow/i,'elbow'],[/strap|clamp|hanger|hook|staple|clip/i,'strap'],[/junction|pull box|enclosure/i,'jbox'],[/ring|raised/i,'ring'],[/octagon/i,'boxoct'],[/square|floor box/i,'boxsq'],[/gang|device box|handy|old-work|masonry|bracket/i,'boxgang'],[/cover|plate/i,'plate'],[/receptacle|outlet/i,'receptacle'],[/dimmer/i,'dimmer'],[/switch/i,'switch'],[/mc cable|nm-b|romex|cat6|coax|cable\b/i,'cable'],[/wire|thhn|xhhw/i,'wire'],[/panel|load center/i,'panel'],[/breaker|fuse|relay|contactor/i,'breaker'],[/strut|channel|tray|wireway/i,'strut'],[/screw|anchor|bolt/i,'screw'],[/rod/i,'rod'],[/flex|whip|ent\b/i,'flex'],[/emt|conduit|pvc|rigid|imc|sleeve/i,'stick'],[/light|troffer|fixture|downlight|pendant/i,'light'],[/sensor|photocell/i,'sensor'],[/ground/i,'ground'],[/fire|firestop/i,'fire'],[/label|tag/i,'label'],[/tape|tie|shrink/i,'tape'],[/caulk|cement|paste|seal|lube/i,'can'],[/box|can\b|enclosure/i,'boxsq']];
 for(const x of t)if(x[0].test(n))return x[1];return 'gen'}
const ICX=[[/^(Hex bolt|Carriage bolt|Strut hex bolt|Lag bolt|Split bolt)/i,'bolt'],[/^Hex nut/i,'nut2'],[/^Lock washer/i,'lockw'],[/^Square strut washer/i,'sqw'],[/^(Flat|Fender) washer/i,'washer'],[/wire nut|twist connector|push-in wire/i,'nut'],[/connector \(compression\)/i,'conncomp'],[/connector \(insulated\)/i,'connins'],[/^EMT (connector|swivel)/i,'connss'],
 [/coupling \(compression\)/i,'cplcomp'],[/^(EMT coupling|EMT combination|Rigid coupling|Threadless)/i,'cplss'],[/^PVC coupling/i,'pvccpl'],[/^PVC (terminal|female) adapter/i,'pvcta'],
 [/^PVC (90|45) elbow/i,'pvcelbow'],[/^(EMT|Rigid) (90|45) elbow/i,'elbow'],[/locknut/i,'locknut'],[/bushing/i,'bushing'],
 [/bang-on strap \(90\)/i,'bangon90'],[/bang-on/i,'bangon'],[/batwing/i,'kx'],[/^beam clamp/i,'beamclamp'],[/conduit clamp/i,'strutclamp'],[/^(one-hole strap|EMT strap)/i,'strap1'],[/^two-hole strap/i,'strap2'],
 [/^sliding box bracket/i,'bracket'],[/^H23/i,'h23'],[/^CJ6/i,'cj6'],[/^Strut channel/i,'strut'],[/^Threaded rod/i,'rod'],
 [/^EMT conduit/i,'emt'],[/^(Rigid conduit|Aluminum rigid|IMC conduit|PVC-coated rigid)/i,'rigid'],[/^(PVC conduit|Fiberglass conduit|HDPE|Innerduct)/i,'pvc'],[/^ENT\b/i,'ent'],
 [/^Flex conduit/i,'fmc'],[/^Liquid-tight (flex|non)/i,'lfmc'],
 [/^Square box/i,'boxsq'],[/^(Octagon box|Plastic octagon|Octagon extension)/i,'boxoct'],[/^Handy box$/i,'handy'],[/^(Device box|Gangable|Plastic device box|Old-work box)/i,'boxgang'],
 [/^Mud ring/i,'ring'],[/^(Square blank cover|Octagon blank cover)/i,'sqcover'],[/^Cover plate \(2-gang duplex/i,'pl2dup'],[/^Cover plate \(2-gang switch/i,'pl2sw'],[/^Cover plate \(2-gang decor/i,'pl2dec'],[/^Cover plate \(2-gang blank/i,'pl2bl'],[/^Cover plate \((2|3)-gang/i,'pl3sw'],[/^Cover plate \(duplex\)/i,'pldup'],[/^Cover plate \(switch\)/i,'plsw'],[/^Cover plate \(blank\)/i,'plblank'],[/^Cover plate \((decor|GFCI)\)/i,'pldec'],
 [/GFCI receptacle/i,'gfci'],[/receptacle/i,'recep'],[/^(Single-pole|3-way|4-way|Pilot-light|Keyed|Motor-rated|2-pole) switch/i,'switch'],
 [/^(THHN|XHHW|Green ground wire|Bare copper|Aluminum feeder)/i,'wire'],[/^MC cable/i,'mc'],[/^(NM-B|Underground feeder)/i,'romex']];
function iconId(c){const d=String(c.d||'');for(const x of ICX)if(x[0].test(d))return 'j-'+x[1];return 'i-'+(c.ic||iconFor(d))}
function icon(c,cls){return '<svg class="ic '+(cls||'')+'" aria-hidden="true"><use href="#'+iconId(c)+'"/></svg>'}
function compCard(a,c,i){
 const nn=a.mode==='ft'?'run':'item',r=c.r||'per',D='data-a="comp" data-i="'+i+'"';
 const on=c.col||[],hasCol=on.length>0;
 const opts=[['per','per '+nn],['perpart','per other part'],['perft','per foot of pipe'],['per_len','spaced along pipe'],['joints','at each joint'],['custom','custom']];
 const sel='<select '+D+' data-f="r" aria-label="How it is counted">'+opts.map(o=>'<option value="'+o[0]+'"'+(o[0]===r?' selected':'')+'>'+o[1]+'</option>').join('')+'</select>';
 const num='<input type="number" step="any" min="0" '+D+' data-f="n" value="'+(+c.n||0)+'" aria-label="Quantity">',lnum=lenIn(D+' data-f="n"',c.n,'width:92px');
 const refSel=r==='perpart'?'<select '+D+' data-f="ref" aria-label="Which part"><option value="">Pick part…</option>'+a.comps.filter(x=>x!==c).map(x=>'<option value="'+esc(x.id)+'"'+(x.id===c.ref?' selected':'')+'>'+esc(szName(x)||'(unnamed)')+'</option>').join('')+'</select>':'';
 let line;
 const plain=r==='per'?('for each '+nn):r==='perft'?'for every foot of pipe':'for each other part';
 if(r==='per'||r==='perft'||r==='perpart')line=hasCol?'<span class="nd">Pick how many of each color below</span>':'<span class="nd">'+(isWire(c)&&r==='perft'?'Wires':'Need')+'</span><div class="stp"><button data-act="step" data-i="'+i+'" data-d="-1" aria-label="One less">−</button>'+num+'<button data-act="step" data-i="'+i+'" data-d="1" aria-label="One more">+</button></div><span class="nd">'+plain+'</span>'+refSel;
 else if(r==='per_len')line=sel+'<span class="nd">every</span><div class="stp">'+lnum+'</div>';
 else if(r==='joints')line=sel+'<span class="nd">pipe is</span><div class="stp">'+lnum+'</div><span class="nd">long</span>';
 else line=sel+'<input '+D+' data-f="f" value="'+esc(c.f||'')+'" placeholder="n*2+1  (n, pipe, L, qty)" style="flex:1;min-width:140px">';
 let cb='';
 if((r==='per'||r==='perft')&&(isWire(c)||/wire|thhn|thwn|cable|conductor/i.test(c.d||''))){
  cb='<div class="cl"><div class="nd">Colors</div><div class="chips" style="margin-top:4px">'+WCOL.map(w=>'<button data-act="col" data-i="'+i+'" data-c="'+w[0]+'" class="'+(on.some(x=>x.c===w[0])?'on':'')+'"><span class="sw" style="background:'+w[1]+'"></span>'+w[0]+'</button>').join('')+
   '</div><div style="display:flex;gap:6px;margin-top:6px"><input data-a="ncol" data-i="'+i+'" placeholder="Other color" style="width:130px"><button data-act="coladd" data-i="'+i+'">Add</button></div>';
  if(hasCol)cb+='<div class="nd" style="margin-top:8px">Wires per color</div>'+on.map(x=>'<div class="crow"><span class="sw" style="background:'+colHex(x.c)+'"></span><span class="grow">'+esc(x.c)+'</span><div class="stp"><button data-act="cstep" data-i="'+i+'" data-c="'+esc(x.c)+'" data-d="-1" aria-label="One less">−</button><b class="cv">'+x.n+'</b><button data-act="cstep" data-i="'+i+'" data-c="'+esc(x.c)+'" data-d="1" aria-label="One more">+</button></div></div>').join('');
  if(r==='perft'){cb+='<div class="cl"><div class="nd" style="margin-top:8px">Extra for splices</div><div class="qr"><div class="stp"><input type="number" step="any" min="0" '+D+' data-f="xb" value="'+(+c.xb||0)+'" aria-label="Inches per wire at each box"></div><span class="nd">inches per wire, at</span><select '+D+' data-f="xref" aria-label="Which boxes"><option value="">every box in this assembly</option>'+a.comps.filter(x=>x!==c).map(x=>'<option value="'+esc(x.id)+'"'+(x.id===c.xref?' selected':'')+'>'+esc(szName(x)||'(unnamed)')+'</option>').join('')+'</select></div><div class="sub">Pigtail slack for joints. 0 = none. Typical: 6 to 12 inches.</div></div>'}
  cb+='</div>'}
 const pk=packKey(c);
 const sold='<div class="qr"><span class="nd">Sold as</span><select data-act="sold" data-i="'+i+'" aria-label="How it is sold">'+PACKS.map(x=>'<option value="'+x[0]+'"'+(x[0]===pk?' selected':'')+'>'+x[1]+'</option>').join('')+'<option value="custom"'+(pk==='custom'?' selected':'')+'>Other…</option></select>'+(pk==='custom'?'<span class="nd">pack of</span><div class="stp"><input type="number" step="any" min="0" '+D+' data-f="p" value="'+(+c.p||0)+'"></div><input '+D+' data-f="pu" value="'+esc(c.pu||'')+'" placeholder="box, roll" style="width:100px">':'')+'</div>';
 const sz=sizeSel(D,c),dp=depthSel(D,c),srow=(sz||dp)?'<div class="qr">'+sz+dp+'</div>':'';
 return '<div class="ac"><div class="nr">'+icon(c)+'<input '+D+' data-f="d" value="'+esc(c.d)+'" placeholder="Part name" style="flex:1;min-width:0;font-weight:600"><button data-act="rmcomp" data-i="'+i+'" aria-label="Remove this part">×</button></div>'+srow+
  '<div class="qr">'+line+'</div>'+(cb?'<details class="more"'+(hasCol?' open':'')+'><summary>'+(hasCol?'Wire colors: '+on.map(x=>x.n+' '+x.c).join(', '):'Pick wire colors (optional)')+'</summary>'+cb+'</details>':'')+'<div class="res" data-i="'+i+'"></div>'+
  '<details class="more"><summary>More options</summary>'+((r==='per'||r==='perft'||r==='perpart')?'<div class="qr"><span class="nd">How it is counted</span>'+sel+'</div>':'')+sold+'<div class="g"><label>Counted in<select '+D+' data-f="u">'+['EA','FT','BOX','ROLL','LB'].map(u=>'<option'+(u===c.u?' selected':'')+'>'+u+'</option>').join('')+'</select></label></div></details></div>'}
function libHtmlOld(){
 const a=A.list.find(x=>x.id===A.sel);
 let h='<div class="card"><h2>Assemblies</h2><div class="seg"><select data-act="lsel" style="flex:1;min-width:0">'+A.list.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===A.sel?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select><button data-act="new" class="on">+ New</button>'+(a?'<button data-act="dup">Copy</button><button data-act="del">'+(A.confirm===a.id?'Tap to confirm':'Delete')+'</button>':'')+'</div>';
 if(!a)return h+'<div class="sub">Tap + New to build your first assembly.</div></div>';
 h+='</div><div class="card"><h2>1. Name</h2><input data-a="name" value="'+esc(a.name)+'" style="width:100%" placeholder="e.g. Duplex, 12 ft ceiling"></div>';
 h+='<div class="card"><h2>2. Counting</h2><div class="seg"><button data-act="mode" data-v="each" class="'+(a.mode!=='ft'?'on':'')+'">Items</button><button data-act="mode" data-v="ft" class="'+(a.mode==='ft'?'on':'')+'">Feet of run</button></div>';
 if(a.mode!=='ft'){const P=a.pipe||(a.pipe={t:'none'});
  h+='<label class="sub">Pipe per item<select data-a="pt" style="width:100%"><option value="drop"'+(P.t==='drop'?' selected':'')+'>Drops from ceiling to device</option><option value="fixed"'+(P.t==='fixed'?' selected':'')+'>Set length each</option><option value="none"'+(P.t==='none'?' selected':'')+'>No pipe</option></select></label>';
  if(P.t==='drop')h+='<div class="form" style="margin-top:6px"><label class="sub">Ceiling height'+lenIn('data-a="pipe" data-f="ceiling"',P.ceiling)+'</label><label class="sub">Device height above floor'+lenIn('data-a="pipe" data-f="device"',P.device)+'</label><label class="sub full">Extra at ceiling'+lenIn('data-a="pipe" data-f="extra"',P.extra)+'</label><div class="sub full">Feet in the first box, inches in the second.</div></div>';
  if(P.t==='fixed')h+='<label class="sub" style="display:block;margin-top:6px">Length each'+lenIn('data-a="pipe" data-f="fixed"',P.fixed)+'</label><div class="sub">Feet in the first box, inches in the second.</div>';
  h+='<div class="sub" id="pipeInfo" style="margin-top:6px"></div>'}
 h+='</div><div class="card"><h2>3. Parts</h2><button data-act="pick" class="on" style="width:100%;min-height:46px;font-weight:600">+ Add parts</button>';
 h+='<label class="sub" style="display:block;margin:10px 0 2px">Test with how many '+(a.mode==='ft'?'feet':'items')+'?'+(a.mode==='ft'?lenIn('data-a="tq"',A.tq,'width:110px;margin-left:6px'):'<input type="number" min="0" step="any" data-a="tq" value="'+esc(A.tq)+'" style="width:110px;margin-left:6px">')+'</label><div style="margin-top:8px">';
 h+=a.comps.length?a.comps.map((c,i)=>compCard(a,c,i)).join(''):'<div class="sub">No parts yet.</div>';
 return h+'</div></div>'}
function hrsTxt(h){h=+h||0;if(h>0&&h<1)return Math.round(h*60)+' min';return fmt(h,h%1?1:0)+' hr'+(h===1?'':'s')}
function asmTimeTxt(x){const t=+x.tm||0;if(!t)return '';return x.mode==='ft'?fmt(t*100,2).replace(/\.?0+$/,'')+' hrs per 100 ft':hrsTxt(t)+' each'}
function itemHrs(it){const a=A.list.find(x=>x.id===it.assemblyId);if(!a||!(+a.tm>0))return 0;return total(it).q*(+a.tm)}
function asmHrsAll(){return S.items.reduce((s,it)=>s+itemHrs(it),0)}
function asmSummary(x){const n=(x.comps||[]).length,tt=asmTimeTxt(x);return (x.mode==='ft'?'Counts feet of run':'Counts each device')+' · '+n+' part'+(n===1?'':'s')+(tt?' · '+tt:'')}
function libHtml(){
 const a=A.list.find(x=>x.id===A.sel);
 if(A.view!=='edit'||!a){
  let h='<div class="card"><h2>My assemblies</h2><p class="sub" style="margin:0 0 10px">An assembly is everything that goes with one device or one run: the box, pipe, wire, fittings and cover. Build it once, then pick it on any takeoff item.</p><button data-act="new" class="on big" style="width:100%;min-height:54px;font-size:17px;font-weight:700">+ New assembly</button></div>';
  if(!asmSaved().length)return h+'<div class="card"><div class="sub">You have none yet. Tap New assembly and pick a ready-made one to start from.</div></div>';
  return h+'<div class="asl">'+asmSaved().map(x=>'<button class="asc" data-act="open" data-id="'+x.id+'"><b>'+esc(x.name)+'</b><span>'+asmSummary(x)+'</span><i aria-hidden="true">›</i></button>').join('')+'</div>'}
 let h='<div class="card"><div class="asbar"><button data-act="back">'+(a.once?'‹ Material list':'‹ All assemblies')+'</button><span class="saved" id="asSaved">'+(A.sv&&Date.now()-A.sv<1500?'✓ Saved':'✓ Saves automatically')+'</span></div><label class="sub" style="display:block;margin-top:8px">Name<input data-a="name" value="'+esc(a.name)+'" style="width:100%;font-size:17px;font-weight:600" placeholder="e.g. Duplex, 12 ft ceiling"></label>'+(a.once?'<div style="display:flex;gap:8px;align-items:center;margin-top:8px;padding:8px 10px;border-radius:10px;background:color-mix(in srgb,var(--acc) 14%,transparent)"><span class="sub" style="flex:1;color:var(--ink)"><b>One-time assembly.</b> Used only by this takeoff item and not saved in My assemblies.</span><button data-act="okeep">Save to My assemblies</button></div>':'')+'</div>';
 h+='<div class="card"><h2>What does it count?</h2><div class="two"><button data-act="mode" data-v="each" class="'+(a.mode!=='ft'?'on':'')+'"><b>Each device</b><span>A receptacle, switch or light</span></button><button data-act="mode" data-v="ft" class="'+(a.mode==='ft'?'on':'')+'"><b>Feet of run</b><span>Conduit and wire by the foot</span></button></div>';
 if(a.mode!=='ft'){const P=a.pipe||(a.pipe={t:'none'});
  h+='<label class="sub" style="display:block;margin-top:10px">Does each one need pipe?<select data-a="pt" style="width:100%"><option value="drop"'+(P.t==='drop'?' selected':'')+'>Yes, it drops from the ceiling to the device</option><option value="fixed"'+(P.t==='fixed'?' selected':'')+'>Yes, a set length each</option><option value="none"'+(P.t==='none'?' selected':'')+'>No pipe</option></select></label>';
  if(P.t==='drop')h+='<div class="form" style="margin-top:6px"><label class="sub">Ceiling height'+lenIn('data-a="pipe" data-f="ceiling"',P.ceiling)+'</label><label class="sub">Device height above floor'+lenIn('data-a="pipe" data-f="device"',P.device)+'</label><label class="sub full">Extra pipe at the ceiling'+lenIn('data-a="pipe" data-f="extra"',P.extra)+'</label><div class="sub full">Type feet in the first box and inches in the second.</div></div>';
  if(P.t==='fixed')h+='<label class="sub" style="display:block;margin-top:6px">Length of pipe for each one'+lenIn('data-a="pipe" data-f="fixed"',P.fixed)+'</label><div class="sub">Type feet in the first box and inches in the second.</div>';
  h+='<div class="sub" id="pipeInfo" style="margin-top:6px"></div>'}
 h+='</div><div class="card"><h2>How long does it take?</h2>'+(a.mode==='ft'?'<label class="sub" style="display:block">Hours to install 100 feet<input type="number" min="0" step="any" inputmode="decimal" data-t="ft" value="'+(+a.tm>0?+(a.tm*100).toFixed(4):'')+'" placeholder="0" style="width:110px;margin-left:6px;font-size:17px"></label>':'<label class="sub" style="display:block">Minutes to install one<input type="number" min="0" step="any" inputmode="decimal" data-t="each" value="'+(+a.tm>0?+(a.tm*60).toFixed(4):'')+'" placeholder="0" style="width:110px;margin-left:6px;font-size:17px"></label>')+'<div class="sub">Time for one person to rough in and finish it. Leave it blank if you don\'t want to count time for this assembly.</div>';
 h+='</div><div class="card"><h2>What goes in it?</h2><button data-act="pick" class="on" style="width:100%;min-height:50px;font-size:16px;font-weight:700">+ Add parts</button><div style="margin-top:10px">';
 h+=a.comps.length?a.comps.map((c,i)=>compCard(a,c,i)).join(''):'<div class="sub">No parts yet. Tap Add parts and check the ones you need.</div>';
 h+='</div></div><div class="card"><h2>Try it</h2><label class="sub" style="display:block">If you build this many '+(a.mode==='ft'?'feet':'devices')+', what do you need?'+(a.mode==='ft'?lenIn('data-a="tq"',A.tq,'width:110px;margin-left:6px'):'<input type="number" min="0" step="any" data-a="tq" value="'+esc(A.tq)+'" style="width:110px;margin-left:6px">')+'</label><div class="sub">The amounts show under each part above.</div><div id="asmTime" style="margin-top:6px;font-weight:700"></div></div>';
 h+='<div class="card"><div class="seg"><button data-act="dup">Make a copy</button><button data-act="del" class="'+(A.confirm===a.id?'dng':'')+'">'+(A.confirm===a.id?'Tap again to delete':'Delete this assembly')+'</button></div></div>';
 return h}
function aprev(){const a=A.list.find(x=>x.id===A.sel);if(!a)return;{const at=$('#asmTime');if(at)at.textContent=+a.tm>0?'Time: '+hrsTxt((+A.tq||0)*(+a.tm)):'Time: not set'}const q=+A.tq||0,n=a.mode==='ft'?1:q;const v=avars(a,q,n,null);
 const pi=$('#pipeInfo');if(pi)pi.textContent=a.pipe&&a.pipe.t==='none'?'No pipe for each item.':'Pipe for each item: '+fmt(v.pipe,1)+' ft ('+fmtLen(v.pipe)+')';
 const by={};runAsm(a,q,n,null).forEach(r=>{(by[r.idx]=by[r.idx]||[]).push(r)});
 a.comps.forEach((c,i)=>{const el=document.querySelector('.res[data-i="'+i+'"]');if(!el)return;
  el.innerHTML=(by[i]||[]).map(r=>{const nm=r.c.cl?'<span class="sw" style="background:'+colHex(r.c.cl)+'"></span>'+esc(r.c.cl)+': ':'';
   if(r.err)return nm+'<span class="err">'+esc(r.err)+'</span>';
   const o=orderQty(r.c,r.q,0);return nm+'\u2192 '+fmt(r.q,r.q%1?1:0)+' '+esc(r.c.u)+((o.ou!==r.c.u||Math.abs(o.o-r.q)>1e-9)?' \u00b7 order <b>'+fmt(o.o,o.o%1?2:0)+' '+esc(o.ou)+'</b>'+(+r.c.p>0?' ('+fmt(o.o*r.c.p,0)+' '+esc(r.c.u)+')':''):'')}).join('<br>')})}
/* ---------- pricing + estimate ---------- */
const PBK='pullsheet:prices',ESK='pullsheet:estset';
let PB={};try{PB=JSON.parse(store.get(PBK)||'{}')||{}}catch(e){PB={}}
let ES={rate:0,tax:0,oh:0,pr:0};try{Object.assign(ES,JSON.parse(store.get(ESK)||'{}')||{})}catch(e){}
function pbSave(){store.set(PBK,JSON.stringify(PB))}function esSave(){store.set(ESK,JSON.stringify(ES))}
function pkey(c){return [c.d,c.s||'',c.dp||'',String(c.u||'').toUpperCase()].join('|')}
/* find the saved price for a part even when the name, size marks or box depth differ a little */
function pbNorm(x){return String(x||'').toLowerCase().replace(/["”″]/g,'').replace(/\s+/g,' ').trim()}
function pbMatch(k,c){const has=x=>PB[x]&&(+PB[x].m>0||+PB[x].l>0);if(has(k))return k;
 const idx={};Object.keys(PB).forEach(x=>{if(has(x)){const y=x.split('|');idx[y.map(pbNorm).join('|')]=idx[y.map(pbNorm).join('|')]||x;const nd=pbNorm(y[0])+'|'+pbNorm(y[1])+'||'+pbNorm(y[3]);idx['~'+nd]=idx['~'+nd]||x}});
 const u=pbNorm(c.u||'EA'),s=pbNorm(c.s),dp=pbNorm(c.dp);
 const names=[pbNorm(c.d)];if(!CAT.some(x=>pbNorm(x.d)===names[0])){const m=CAT.filter(x=>{const n=pbNorm(x.d);return n.startsWith(names[0]+' (')||n.startsWith(names[0]+'/')});if(m.length===1)names.push(pbNorm(m[0].d))}
 for(const n of names){const a=idx[n+'|'+s+'|'+dp+'|'+u]||idx['~'+n+'|'+s+'||'+u];if(a)return a}return k}
function money(n){return '$'+(+n||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}
function hdUrl(c){return 'https://www.homedepot.com/s/'+encodeURIComponent(szName(c).replace(/\s+/g,' ').trim())}
function pbDate(p){return p&&p.at?new Date(p.at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):''}
function pbPer(k){const p=PB[k]||{};return +p.per||(k.split('|')[3]==='FT'?100:1)}
function perSel(k,u,per){return '<select data-e="per" data-k="'+esc(k)+'" aria-label="Price per">'+[1,10,100,1000].map(p=>'<option value="'+p+'"'+(p===per?' selected':'')+'>'+(p===1?'1 '+u:p+' '+u+(p===10&&u==='FT'&&/emt|rigid|imc|pvc|conduit|strut|channel|thread|rod|pipe|unistrut/i.test(String(k).split('|')[0])?' (stick)':''))+'</option>').join('')+'</select>'}
function pbName(k){const x=k.split('|');return [x[1],x[0],x[2]].filter(Boolean).join(' ')}
function csvParse(t){const R=[];let row=[],f='',q=false;t=String(t).replace(/^\ufeff/,'');for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}else if(ch==='"')q=true;else if(ch===','||ch==='\t'){row.push(f);f=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(f);R.push(row);row=[];f=''}else f+=ch}if(f!==''||row.length){row.push(f);R.push(row)}return R}
function pbTsv(){const L=[['Part','Size','Depth','Unit','Price','Per','Extra labor hrs','Updated']];Object.keys(PB).sort().forEach(k=>{const p=PB[k],x=k.split('|');if(!(+p.m)&&!(+p.l))return;L.push([x[0],x[1],x[2],x[3],+p.m||0,pbPer(k),+p.l||0,pbDate(p)])});return L.map(r=>r.map(c=>String(c).replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n')}
function pbImport(text){const R=csvParse(text).filter(r=>r.some(c=>String(c).trim()));if(!R.length)return 'That file is empty.';const h=R[0].map(c=>String(c).trim().toLowerCase());const ix=n=>h.indexOf(n);
 if(ix('part')<0||ix('price')<0)return 'The first row needs at least Part and Price columns. Tip: tap Download price list to get the right layout.';
 let n=0;R.slice(1).forEach(r=>{const g=n2=>{const i=ix(n2);return i<0?'':String(r[i]||'').trim()};const d=g('part');if(!d)return;const pr=parseFloat(g('price').replace(/[$,]/g,''));if(isNaN(pr))return;
  const k=[d,g('size'),g('depth'),(g('unit')||'EA').toUpperCase()].join('|');const p=PB[k]||(PB[k]={});p.m=Math.max(0,pr);const per=parseFloat(g('per'));if(per>0)p.per=per;const lb=parseFloat(g('extra labor hrs'));if(!isNaN(lb))p.l=Math.max(0,lb);p.at=Date.now();n++});
 pbSave();return n?'Updated '+n+' price'+(n===1?'':'s')+'.':'No rows with a part and a price were found.'}
function pbFind(q){q=String(q||'').trim().toLowerCase();if(q.length<2)return [];const G={1:CSIZES,2:WSIZES,3:BSIZES,4:JSIZES,5:FSIZES,6:TSIZES,7:LSIZES},w=q.split(/\s+/),out=[];
 const hid=hidList();for(const c of CAT){if(hid.includes(c.d))continue;const hay=(c.d+' '+(c.a||'')+' '+c.c).toLowerCase();const k=sizeKind(c),u=String(c.u||'EA').toUpperCase();const sz=k>0?[''].concat(G[k]):[''];
  for(const s of sz){const sl=s.toLowerCase();if(!w.every(x=>hay.includes(x)||(sl&&sl.replace(/"/g,'').startsWith(x.replace(/"/g,'')))))continue;out.push({k:[c.d,s,'',u].join('|'),c:{d:c.d,s,u}});if(out.length>=40)return out}}return out}
function pbJobHtml(){let r=[];try{r=estRows().filter(x=>!x.m)}catch(e){return''}if(!r.length)return'';
 return '<h2 style="margin-top:14px">Parts in this job with no price ('+r.length+')</h2><div class="sub" style="margin-bottom:6px">These are the exact parts your assemblies use. A price typed here goes straight to the Estimate.</div><div class="tbw"><table class="tb" style="min-width:520px"><tr><th>Part</th><th style="text-align:right">Price $</th><th>Per</th></tr>'+r.map(x=>'<tr><td>'+icon(x.c,'sm')+esc(szName(x.c))+'</td><td class="n"><input type="number" min="0" step="any" inputmode="decimal" style="width:90px;font-size:17px" data-e="pbm" data-k="'+esc(x.pk)+'" value="" placeholder="0.00"></td><td>'+perSel(x.pk,esc(x.c.u),x.per)+'</td></tr>').join('')+'</table></div>'}
function pbResHtml(){const q=A.pbq||'';if(String(q).trim().length<2)return '<div class="sub">Type at least 2 letters, like "emt 3/4" or "duplex".</div>';const r=pbFind(q);if(!r.length)return '<div class="sub">No parts match.</div>';
 return '<div class="tbw"><table class="tb" style="min-width:520px"><tr><th>Part</th><th style="text-align:right">Price $</th><th>Per</th><th></th></tr>'+r.map(x=>{const p=PB[x.k]||{},u=esc(x.c.u),per=pbPer(x.k);return '<tr><td>'+esc(pbName(x.k))+'</td><td class="n"><input type="number" min="0" step="any" inputmode="decimal" style="width:90px;font-size:17px" data-e="pbm" data-k="'+esc(x.k)+'" value="'+(+p.m||'')+'" placeholder="0.00"></td><td>'+perSel(x.k,u,per)+'</td><td><a href="'+hdUrl(x.c)+'" target="_blank" rel="noopener" class="btnlike" style="font-size:12px;padding:4px 8px;text-decoration:none;white-space:nowrap;color:var(--ink)">Home Depot ↗</a></td></tr>'}).join('')+'</table></div>'+(r.length>=40?'<div class="sub">Showing the first 40. Type more to narrow it down.</div>':'')}
function pbHtml(){const ks=Object.keys(PB).filter(k=>+PB[k].m>0||+PB[k].l>0).sort((a,b)=>pbName(a).localeCompare(pbName(b),'en',{numeric:true}));
 let h='<div class="card"><h2>My price list</h2><div class="sub" style="margin-bottom:8px">Price any part here, for all projects. Search for it, type the price, and it saves right away. To update many at once, download the list, change it in Numbers or Excel, and bring it back.</div>'+
  '<div class="seg" style="flex-wrap:wrap"><button data-act="pbdl">Download price list</button><label class="btnlike" style="cursor:pointer">Bring in a price list<input type="file" accept=".csv,.txt,text/csv" data-e="pbfile" style="display:none"></label></div><div class="sub" id="pbMsg" style="margin-top:6px;font-weight:700">'+esc(A.pbMsg||'')+'</div>'+
  '<label class="sub" style="display:block;margin-top:10px;font-weight:700">Find a part to price<input type="search" data-e="pbq" value="'+esc(A.pbq||'')+'" placeholder="Search parts, like emt 3/4" style="width:100%;font-size:17px;min-height:46px;margin-top:4px"></label><div id="pbRes" style="margin-top:8px">'+pbResHtml()+'</div>'+pbJobHtml()+'<h2 style="margin-top:14px">Saved prices</h2>';
 if(!ks.length)return h+'<div class="sub" style="margin-top:6px">No prices saved yet. Find a part above and type its price.</div></div>';
 h+='<div class="tbw" style="margin-top:6px"><table class="tb" style="min-width:560px"><tr><th>Part</th><th style="text-align:right">Price $</th><th>Per</th><th>Updated</th><th></th></tr>';
 ks.forEach(k=>{const p=PB[k],u=esc(k.split('|')[3]),per=pbPer(k);h+='<tr><td>'+esc(pbName(k))+'</td><td class="n"><input type="number" min="0" step="any" inputmode="decimal" style="width:84px" data-e="pbm" data-k="'+esc(k)+'" value="'+(+p.m||'')+'" placeholder="0.00"></td><td>'+perSel(k,u,per)+'</td><td class="sub">'+esc(pbDate(p))+'</td><td><button data-act="pbdel" data-k="'+esc(k)+'" class="'+(A.pbConfirm===k?'dng':'')+'">'+(A.pbConfirm===k?'Tap again':'Remove')+'</button></td></tr>'});
 return h+'</table></div></div>'}

function estRows(){const acc={};mats('all').rows.forEach(r=>{const k=pkey(r.c);const e=acc[k]||(acc[k]={k,c:r.c,buy:0,inst:0});e.inst+=r.q});
 return Object.values(acc).map(e=>{e.buy=orderQty(e.c,e.inst,0).o*(+e.c.p>0?+e.c.p:1);e.pk=pbMatch(e.k,e.c);const p=PB[e.pk]||{};const per=+p.per||(String(e.c.u).toUpperCase()==='FT'?100:1);const m=+p.m||0,l=+p.l||0;
  return Object.assign(e,{per,m,l,mx:e.buy*m/per,lx:e.inst*l/per,cat:partCat(e.c)})}).sort((a,b)=>catRank(a.cat)-catRank(b.cat)||a.cat.localeCompare(b.cat)||a.c.d.localeCompare(b.c.d)||(a.c.s||'').localeCompare(b.c.s||'','en',{numeric:true}))}
function estTot(rows){const mat=rows.reduce((s,r)=>s+r.mx,0),phrs=rows.reduce((s,r)=>s+r.lx,0),ahrs=asmHrsAll(),hrs=ahrs+phrs,tax=mat*(+ES.tax||0)/100,lab=hrs*(+ES.rate||0),direct=mat+tax+lab,oh=direct*(+ES.oh||0)/100,pr=(direct+oh)*(+ES.pr||0)/100;
 return{mat,tax,hrs,ahrs,phrs,lab,direct,oh,pr,bid:direct+oh+pr,miss:rows.filter(r=>!r.m).length,n:rows.length}}
function estSumHtml(t){const L=(a,b,x)=>'<tr'+(x?' style="font-weight:800"':'')+'><td>'+a+'</td><td style="text-align:right">'+b+'</td></tr>';
 return '<table class="tb" style="min-width:0">'+L('Material',money(t.mat))+L('Sales tax on material ('+(+ES.tax||0)+'%)',money(t.tax))+L('Labor ('+fmt(t.hrs,1)+' hrs at '+money(ES.rate)+'/hr)'+(t.phrs?'<div class="sub">'+fmt(t.ahrs,1)+' hrs from assemblies + '+fmt(t.phrs,1)+' hrs extra part labor</div>':''),money(t.lab))+L('Direct cost',money(t.direct),1)+L('Overhead ('+(+ES.oh||0)+'% of direct)',money(t.oh))+L('Profit ('+(+ES.pr||0)+'% of direct + overhead)',money(t.pr))+L('Bid total',money(t.bid),1)+'</table>'+
  (t.miss?'<div class="sub" style="margin-top:6px">'+t.miss+' of '+t.n+' parts have no material price yet.</div>':'')}
function estHtml(){const rows=estRows(),t=estTot(rows);
 let h='<div class="card"><h2>Bid settings</h2><div class="form">'+[['rate','Labor rate ($ per hour)'],['tax','Sales tax on material (%)'],['oh','Overhead (%)'],['pr','Profit (%)']].map(([k,n])=>'<label class="sub">'+n+'<input type="number" min="0" step="any" inputmode="decimal" data-e="set" data-f="'+k+'" value="'+esc(ES[k]||'')+'" placeholder="0"></label>').join('')+'</div><div class="sub" style="margin-top:6px">These and your prices save on this device and are used for every project.</div></div>';
 h+='<div class="card"><h2>Summary</h2><div id="estSum">'+estSumHtml(t)+'</div></div>';
 h+='<div class="card"><div class="pmhead"><h2>Bid proposal</h2><span class="sp"></span><button data-co="open">Change order</button><button data-bp="open" class="on">Make proposal</button></div><p class="sub" style="margin:0">Turn this estimate into a clean quote with your logo, scope, inclusions, exclusions and price. Print it or save it as a PDF to send.</p></div>';
 {const its=S.items.filter(it=>A.list.some(x=>x.id===it.assemblyId));
  h+='<div class="card"><h2>Install time</h2>';
  if(!its.length)h+='<div class="sub">Pick an assembly for your takeoff items in Material list.</div>';
  else h+='<div class="tbw"><table class="tb" style="min-width:0"><tr><th>Item</th><th>Assembly</th><th style="text-align:right">Qty</th><th style="text-align:right">Time</th></tr>'+its.map(it=>{const a=A.list.find(x=>x.id===it.assemblyId),q=total(it).q;return '<tr><td>'+esc(it.name)+'</td><td>'+esc(a.name)+'<div class="sub">'+(asmTimeTxt(a)||'No time set')+'</div></td><td style="text-align:right">'+qtyTxt(q,it.type)+'</td><td style="text-align:right">'+(+a.tm>0?hrsTxt(itemHrs(it)):'—')+'</td></tr>'}).join('')+'</table></div><div class="sub" style="margin-top:6px">Set the time on each assembly in My assemblies.</div>';
  h+='</div>'}
 h+='<div class="card"><h2>Prices and labor</h2>';
 if(!rows.length)return h+'<div class="sub">No materials yet. Count items on the Takeoff page and pick an assembly for each one in Material list.</div></div>'+'<div class="sub" style="margin:4px 2px 10px">To change or look up prices, use the Prices tab.</div>';
 h+='<div class="sub" style="margin-bottom:6px">Type your cost for each part. Tap Home Depot to look up a part on their site, then type the price you want to use. Install time comes from your assemblies; use Extra labor only for parts that need time on their own. Material is priced on what you buy (rounded up to full boxes or packs, no waste added). Labor uses the installed quantity.</div>';
 let cur=null;h+='<div class="tbw"><table class="tb" style="min-width:640px"><tr><th>Part</th><th style="text-align:right">Buy</th><th>Per</th><th style="text-align:right">Price $</th><th style="text-align:right">Extra labor hrs</th><th style="text-align:right">Material</th><th style="text-align:right">Hours</th></tr>';
 rows.forEach((r,i)=>{if(r.cat!==cur){cur=r.cat;h+='<tr><td colspan="7" class="sub" style="font-weight:800;text-transform:uppercase;font-size:11px">'+esc(cur)+'</td></tr>'}
  const u=esc(r.c.u);h+='<tr><td>'+icon(r.c,'sm')+esc(szName(r.c))+'</td><td style="text-align:right">'+fmt(r.buy,r.buy%1?2:0)+' '+u+'</td>'+
   '<td>'+perSel(r.pk,u,r.per)+'</td>'+
   '<td class="n"><input type="number" min="0" step="any" inputmode="decimal" style="width:84px" data-e="m" data-i="'+i+'" data-k="'+esc(r.pk)+'" value="'+(r.m||'')+'" placeholder="0.00"><div style="display:flex;gap:6px;align-items:center;justify-content:flex-end;margin-top:4px"><span class="sub" style="font-size:11px">'+esc(pbDate(PB[r.pk]))+'</span><a href="'+hdUrl(r.c)+'" target="_blank" rel="noopener" class="btnlike" style="font-size:12px;padding:4px 8px;min-height:0;text-decoration:none;white-space:nowrap;color:var(--ink)">Home Depot ↗</a></div></td>'+
   '<td class="n"><input type="number" min="0" step="any" inputmode="decimal" style="width:72px" data-e="l" data-i="'+i+'" data-k="'+esc(r.pk)+'" value="'+(r.l||'')+'" placeholder="0"></td>'+
   '<td style="text-align:right" id="estM'+i+'">'+money(r.mx)+'</td><td style="text-align:right" id="estL'+i+'">'+fmt(r.lx,2)+'</td></tr>'});
 return h+'</table></div></div>'+'<div class="sub" style="margin:4px 2px 10px">To change or look up prices, use the Prices tab.</div>'}
function estPaint(){const rows=estRows();rows.forEach((r,i)=>{const m=document.getElementById('estM'+i),l=document.getElementById('estL'+i);if(m)m.textContent=money(r.mx);if(l)l.textContent=fmt(r.lx,2)});const s=document.getElementById('estSum');if(s)s.innerHTML=estSumHtml(estTot(rows))}
function estTsv(){const rows=estRows(),t=estTot(rows),f=n=>+(+n).toFixed(2),L=[];
 L.push(['Category','Part','Size','Depth','Unit','Buy qty','Installed qty','Price per','Unit price','Labor hrs per','Material $','Labor hrs']);
 rows.forEach(r=>L.push([r.cat,r.c.d,r.c.s||'',r.c.dp||'',r.c.u,f(r.buy),f(r.inst),r.per,f(r.m),f(r.l),f(r.mx),f(r.lx)]));
 L.push([],['Summary'],['Material','','','','','','','','','',f(t.mat)],['Sales tax ('+(+ES.tax||0)+'%)','','','','','','','','','',f(t.tax)],['Assembly install time (hrs)','','','','','','','','','',f(t.ahrs)],['Extra part labor (hrs)','','','','','','','','','',f(t.phrs)],['Labor ('+f(t.hrs)+' hrs at '+f(ES.rate)+'/hr)','','','','','','','','','',f(t.lab)],['Direct cost','','','','','','','','','',f(t.direct)],['Overhead ('+(+ES.oh||0)+'%)','','','','','','','','','',f(t.oh)],['Profit ('+(+ES.pr||0)+'%)','','','','','','','','','',f(t.pr)],['Bid total','','','','','','','','','',f(t.bid)]);
 return L.map(r=>r.map(c=>String(c).replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n')}
function renderAsm(){if(window.psField&&psField()&&['lib','est','pr'].includes(A.tab))A.tab='mat';const sc=$('#asm').scrollTop;
 $('#asm').innerHTML='<div class="seg"><button data-act="tab" data-v="mat" class="'+(A.tab==='mat'?'on':'')+'">Material list</button><button data-act="tab" data-v="lib" class="'+(A.tab==='lib'?'on':'')+'">My assemblies</button><button data-act="tab" data-v="est" class="'+(A.tab==='est'?'on':'')+'">Estimate</button><button data-act="tab" data-v="pr" class="'+(A.tab==='pr'?'on':'')+'">Prices</button><button data-act="tab" data-v="pull" class="'+(A.tab==='pull'?'on':'')+'">Pull schedule</button></div>'+(A.tab==='pull'?pullHtml():A.tab==='mat'?matHtml():A.tab==='est'?estHtml():A.tab==='pr'?pbHtml():libHtml());
 if(A.tab==='lib')aprev();$('#asm').scrollTop=sc}
const asmEl=$('#asm');



/* ---------- material order to a supplier (print / email / spreadsheet) + check-off in Deliveries ---------- */
const SUPK='pullsheet:suppliers';
let SUP={};try{SUP=JSON.parse(store.get(SUPK)||'{}')||{}}catch(e){SUP={}}
const orKey=c=>c.d+'|'+(c.s||'')+'|'+(c.dp||'')+'|'+(c.cl||'')+'|'+c.u;
function orDraft(){if(!PM.ordDraft||typeof PM.ordDraft!=='object')PM.ordDraft={ex:{},q:{}};const o=PM.ordDraft;o.ex=o.ex||{};o.q=o.q||{};return o}
function orLines(){const o=orDraft();return mats('all').rows.map(r=>{const k=orKey(r.c),q=o.q[k]!==undefined?o.q[k]:r.o,pk=+r.c.p>0;return{k,r,name:szName(r.c),q:+q||0,u:r.ou,each:pk?(+q||0)*(+r.c.p):null,eu:r.c.u,on:!o.ex[k]}})}
function orShip(){const o=orDraft(),P=PM.proj||{};return o.ship==='wc'?'Will call (pick up)':o.ship==='other'?(o.shipTx||''):('Job site'+(P.addr?': '+P.addr:''))}
function orText(){const o=orDraft(),P=PM.proj||{},L=orLines().filter(l=>l.on&&l.q>0);
 return 'Material order'+(o.po?' – PO '+o.po:'')+'\nJob: '+(P.name||'')+(P.addr?', '+P.addr:'')+'\nNeeded by: '+(o.need||'as soon as possible')+'\nDeliver to: '+orShip()+'\n\n'+L.map(l=>fmt(l.q,l.q%1?2:0)+' '+l.u+'  '+l.name+(l.each?' ('+fmt(l.each,0)+' '+l.eu+')':'')).join('\n')+(o.notes?'\n\nNotes: '+o.notes:'')+'\n\nThank you,\n'+(CO.who||'')+(CO.name?'\n'+CO.name:'')+(CO.phone?'\n'+CO.phone:'')}
function orDoc(){const o=orDraft(),P=PM.proj||{},e=x=>esc(x||''),L=orLines().filter(l=>l.on&&l.q>0),acc=(getComputedStyle(document.documentElement).getPropertyValue('--acc')||'#f2b705').trim();
 return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Material order '+e(o.po)+'</title><style>@page{size:letter;margin:12mm}body{font:13px/1.45 -apple-system,system-ui,Segoe UI,Helvetica,Arial,sans-serif;color:#111;max-width:760px;margin:0 auto;padding:20px}.hd{display:flex;justify-content:space-between;gap:20px;border-bottom:4px solid '+acc+';padding-bottom:10px}.hd img{max-height:60px;max-width:200px}h1{font-size:22px;letter-spacing:.1em;margin:14px 0 8px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px}.meta span{display:block;font-size:10.5px;text-transform:uppercase;color:#666;letter-spacing:.05em}table{border-collapse:collapse;width:100%;margin-top:14px}th,td{border:1px solid #999;padding:5px 7px;text-align:left}th{background:#eee}.r{text-align:right}</style></head><body>'+
 '<div class="hd"><div>'+(CO.logo?'<img src="'+CO.logo+'">':'<b style="font-size:18px">'+e(CO.name)+'</b>')+'</div><div style="text-align:right;font-size:12px"><b>'+e(CO.name)+'</b><br>'+e(CO.addr).replace(/\n/g,'<br>')+(CO.phone?'<br>'+e(CO.phone):'')+(CO.email?'<br>'+e(CO.email):'')+'</div></div>'+
 '<h1>MATERIAL ORDER</h1><div class="meta"><div><span>To</span>'+e(o.sup)+(o.email?'<br>'+e(o.email):'')+'</div><div><span>PO / order #</span>'+e(o.po)+'</div><div><span>Job</span>'+e(P.name)+(P.addr?'<br>'+e(P.addr):'')+'</div><div><span>Date</span>'+e(new Date().toLocaleDateString())+'</div><div><span>Deliver to</span>'+e(orShip())+'</div><div><span>Needed by</span>'+e(o.need||'As soon as possible')+'</div></div>'+
 '<table><tr><th class="r">Qty</th><th>Unit</th><th>Description</th></tr>'+L.map(l=>'<tr><td class="r"><b>'+fmt(l.q,l.q%1?2:0)+'</b></td><td>'+e(l.u)+'</td><td>'+e(l.name)+(l.each?' <span style="color:#555">('+fmt(l.each,0)+' '+e(l.eu)+')</span>':'')+'</td></tr>').join('')+'</table>'+(o.notes?'<p><b>Notes:</b> '+e(o.notes)+'</p>':'')+'<p style="margin-top:20px">Ordered by: '+e(CO.who||'')+'</p></body></html>'}
function orTsv(){const o=orDraft(),L=[['Qty','Unit','Description','Pieces/feet']];orLines().filter(l=>l.on&&l.q>0).forEach(l=>L.push([String(+(+l.q).toFixed(2)),l.u,l.name,l.each?String(l.each)+' '+l.eu:'']));return L.map(r=>r.map(x=>String(x).replace(/[\t\n]/g,' ')).join('\t')).join('\n')}
function orOpen(){let d=document.getElementById('orDlg');if(!d){d=document.createElement('dialog');d.id='orDlg';d.style.width='min(760px,96vw)';document.body.appendChild(d);
 d.addEventListener('input',ev=>{const t=ev.target,o=orDraft();if(t.dataset.of){o[t.dataset.of]=t.value;if(t.dataset.of==='sup'&&SUP[t.value]&&!o.email){o.email=SUP[t.value];const em=d.querySelector('[data-of=email]');if(em)em.value=o.email}pmSave()}else if(t.dataset.oq){o.q[t.dataset.oq]=Math.max(0,+t.value||0);pmSave()}});
 d.addEventListener('change',ev=>{const t=ev.target,o=orDraft();if(t.dataset.oc){if(t.checked)delete o.ex[t.dataset.oc];else o.ex[t.dataset.oc]=1;pmSave();orDraw()}if(t.dataset.of==='ship'){orDraw()}});
 d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-ora]');if(!b)return;const a=b.dataset.ora,o=orDraft(),m=document.getElementById('orMsg'),say=x=>{if(m)m.textContent=x};
  if(a==='close'){d.close();return}
  if(a==='reset'){o.q={};o.ex={};pmSave();orDraw();return}
  const n=orLines().filter(l=>l.on&&l.q>0).length;if(!n){say('Nothing is checked to order.');return}
  if(o.sup&&o.email){SUP[o.sup]=o.email;store.set(SUPK,JSON.stringify(SUP))}
  if(a==='print'){const ok=await printDoc(orDoc());if(!ok)say('Printing is not available here. Use Download.')}
  if(a==='dl'){const ok=await dlSave('Material order'+(o.po?' '+o.po:'')+'.html',orDoc());say(ok?'Saved. Open it and print, or Save as PDF.':'Download is not available here.')}
  if(a==='csv'){const ok=await dlSave('Material order'+(o.po?' '+o.po:'')+'.csv','﻿'+toCsv(orTsv()));if(!ok)say('Download is not available here.')}
  if(a==='email'){const P=PM.proj||{},sub='Material order'+(o.po?' PO '+o.po:'')+(P.name?' – '+P.name:'');let body=orText();if(body.length>1800)body=body.slice(0,1700)+'\n\n(List continues. Full order attached.)';
   const href='mailto:'+encodeURIComponent(o.email||'')+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(body);const l=document.createElement('a');l.href=href;l.target='_blank';l.rel='noopener';document.body.appendChild(l);l.click();l.remove();
   say('Your email app should open with the order filled in. Check it, then send it yourself.'+(orText().length>1800?' The list is long, so attach the spreadsheet too.':''))}
  if(a==='deliv'){const L=orLines().filter(l=>l.on&&l.q>0);d.close();
   pmEdit('deliv',null,{status:'Ordered',title:'Material order'+(o.sup?' – '+o.sup:''),who:o.sup||'',po:o.po||'',qty:L.length+' line'+(L.length>1?'s':''),ord:today(),eta:o.need||'',loc:orShip(),notes:o.notes||'',items:L.map(l=>({t:fmt(l.q,l.q%1?2:0)+' '+l.u+' '+l.name,d:false}))});
   msg('Check it over and tap Save. It goes in Project, Deliveries, where you can check off each line as it arrives.')}});}
 orDraw();d.showModal()}
function orDraw(){const d=document.getElementById('orDlg'),o=orDraft(),e=esc,L=orLines(),n=L.filter(l=>l.on&&l.q>0).length;
 const fi=(k,lbl,ph,w,ty)=>'<label class="sub" style="font-weight:700;display:block;margin-top:8px">'+lbl+'<input data-of="'+k+'"'+(ty?' type="'+ty+'"':'')+(k==='sup'?' list="orSupL"':'')+' value="'+e(o[k]||'')+'" placeholder="'+e(ph||'')+'" style="display:block;width:'+(w||'100%')+';min-height:44px;font-size:16px;margin-top:3px"></label>';
 d.innerHTML='<h2 style="margin:0 0 4px">Material order</h2><p class="sub" style="margin:0 0 6px">Uncheck anything you do not need now and change quantities. '+PSN+' does not send it for you: print it, email it from your own email, or download it.</p><div style="max-height:62vh;overflow:auto;padding-right:4px">'+
 '<datalist id="orSupL">'+Object.keys(SUP).map(x=>'<option value="'+e(x)+'">').join('')+(PM.dir||[]).filter(x=>x.co).map(x=>'<option value="'+e(x.co)+'">').join('')+'</datalist>'+
 '<div style="display:flex;gap:10px;flex-wrap:wrap">'+fi('sup','Supplier','Supply house name','260px')+fi('email','Supplier email','','260px','email')+fi('po','PO / order #','','140px')+fi('need','Needed by','','170px','date')+'</div>'+
 '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end"><label class="sub" style="font-weight:700;display:block;margin-top:8px">Deliver to<select data-of="ship" style="display:block;min-height:44px;font-size:16px;margin-top:3px"><option value="job"'+(!o.ship||o.ship==='job'?' selected':'')+'>Job site</option><option value="wc"'+(o.ship==='wc'?' selected':'')+'>Will call (pick up)</option><option value="other"'+(o.ship==='other'?' selected':'')+'>Somewhere else</option></select></label>'+(o.ship==='other'?fi('shipTx','Address','','320px'):'')+'</div>'+
 fi('notes','Notes for the supplier','For example: call before delivery, gate code','100%')+
 '<div class="tbw" style="margin-top:10px"><table class="tb" style="min-width:0"><tr><th></th><th style="text-align:right">Order</th><th>Unit</th><th>Material</th></tr>'+(L.length?L.map(l=>'<tr'+(l.on?'':' style="opacity:.45"')+'><td><input type="checkbox" data-oc="'+e(l.k)+'"'+(l.on?' checked':'')+' style="width:24px;height:24px" aria-label="Order this"></td><td style="text-align:right"><input type="number" min="0" step="any" inputmode="decimal" data-oq="'+e(l.k)+'" value="'+(+l.q.toFixed(2))+'" style="width:84px;min-height:40px"></td><td>'+e(l.u)+'</td><td>'+icon(l.r.c,'sm')+e(l.name)+(l.each?' <span class="sub">('+fmt(l.each,0)+' '+e(l.eu)+')</span>':'')+'</td></tr>').join(''):'<tr><td colspan="4" class="sub">No material yet. Pick assemblies for your takeoff items.</td></tr>')+'</table></div><div class="sub" style="margin-top:4px">'+n+' of '+L.length+' lines checked. <button data-ora="reset" style="min-height:32px;padding:2px 10px">Start over from the material list</button></div></div>'+
 '<div id="orMsg" class="sub" style="margin-top:6px"></div><div class="bar" style="padding:10px 0 0;border:0;background:none;gap:8px;flex-wrap:wrap"><button data-ora="close">Close</button><span class="sp"></span><button data-qc="open">Compare quotes</button><button data-ora="csv">Spreadsheet</button><button data-ora="dl">Download</button><button data-ora="print">Print or PDF</button><button data-ora="email">Email</button><button data-ora="deliv" class="on">Add to Deliveries</button></div>'}
asmEl.addEventListener('click',e=>{const b=e.target.closest('[data-or]');if(b&&b.dataset.or==='open')orOpen()});
/* ---------- bid proposal (printable / Save as PDF) ---------- */
const COK='pullsheet:company';
let CO={};try{CO=JSON.parse(store.get(COK)||'{}')||{}}catch(e){CO={}}
const coSave=()=>store.set(COK,JSON.stringify(CO));
function bpGet(){if(!PM.bid||typeof PM.bid!=='object')PM.bid={};const b=PM.bid;if(!b.no)b.no='';if(!b.valid)b.valid=30;if(!b.show)b.show='lump';if(!b.round)b.round='0';return b}
function bpTotal(){const t=estTot(estRows()),b=bpGet(),r=+b.round||0;let tot=t.bid;if(r>0)tot=Math.ceil(tot/r-1e-9)*r;if(b.over!==undefined&&b.over!==''&&+b.over>0)tot=+b.over;return{t,tot}}
function bpDoc(){const b=bpGet(),P=PM.proj||{},e=x=>esc(x||''),{t,tot}=bpTotal(),acc=(getComputedStyle(document.documentElement).getPropertyValue('--acc')||'#f2b705').trim(),
 lines=x=>String(x||'').split('\n').map(l=>l.replace(/^\s*[-•*]\s*/,'').trim()).filter(Boolean),dt=b.date||today(),
 dShow=d=>{const m=String(d).match(/^(\d{4})-(\d\d)-(\d\d)$/);return m?new Date(+m[1],+m[2]-1,+m[3]).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}):d};
 const inc=lines(b.inc),exc=lines(b.exc);
 return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Proposal '+e(b.no||P.name)+'</title><style>'+
 '@page{size:letter;margin:14mm}body{font:13px/1.5 -apple-system,system-ui,Segoe UI,Helvetica,Arial,sans-serif;color:#1a1f26;margin:0 auto;max-width:760px;padding:24px}'+
 '.hd{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;border-bottom:4px solid '+acc+';padding-bottom:14px}.hd img{max-height:80px;max-width:240px}.co{text-align:right;font-size:12px;color:#444}.co b{font-size:16px;color:#111}'+
 'h1{font-size:26px;letter-spacing:.12em;margin:18px 0 4px}.meta{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px;margin:12px 0 16px}.meta div span{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:#666}'+
 'h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;margin:18px 0 6px;color:#333;border-bottom:1px solid #ddd;padding-bottom:3px}ul{margin:0;padding-left:20px}li{margin:2px 0}p{margin:0 0 6px;white-space:pre-wrap}'+
 '.price{margin:20px 0;border:2px solid #1a1f26;border-radius:8px;padding:14px 18px;display:flex;justify-content:space-between;align-items:center}.price .amt{font-size:26px;font-weight:800}.split td{padding:3px 14px 3px 0}'+
 '.sig{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:60px}.sig>div{border-top:1px solid #333;padding-top:4px;font-size:11.5px;color:#444}.sig .ln{height:0;border:0}'+
 '</style></head><body><div class="hd"><div>'+(CO.logo?'<img src="'+CO.logo+'" alt="">':'<div style="font-size:22px;font-weight:800">'+e(CO.name)+'</div>')+'</div><div class="co"><b>'+e(CO.name)+'</b><br>'+e(CO.addr).replace(/\n/g,'<br>')+(CO.phone?'<br>'+e(CO.phone):'')+(CO.email?'<br>'+e(CO.email):'')+(CO.lic?'<br>License '+e(CO.lic):'')+'</div></div>'+
 '<h1>PROPOSAL</h1><div class="meta"><div><span>Prepared for</span>'+e(b.to||P.gc)+(b.attn?'<br>Attn: '+e(b.attn):'')+'</div><div><span>Date</span>'+e(dShow(dt))+(b.no?' &nbsp; No. '+e(b.no):'')+'</div><div><span>Project</span>'+e(P.name)+(P.addr?'<br>'+e(P.addr):'')+'</div><div><span>Price good for</span>'+e(b.valid)+' days</div></div>'+
 (b.scope?'<h2>Scope of work</h2><p>'+e(b.scope)+'</p>':'')+(inc.length?'<h2>Included</h2><ul>'+inc.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'')+(exc.length?'<h2>Not included</h2><ul>'+exc.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'')+
 '<div class="price"><div><b>Total price</b>'+(b.show==='split'?'<table class="split" style="margin-top:6px;font-size:12px"><tr><td>Material (incl. tax)</td><td>'+money(t.mat+t.tax)+'</td></tr><tr><td>Labor</td><td>'+money(t.lab)+'</td></tr><tr><td>Overhead and profit</td><td>'+money(tot-(t.mat+t.tax+t.lab))+'</td></tr></table>':'<div style="font-size:12px;color:#555">Lump sum for the scope above</div>')+'</div><div class="amt">'+money(tot)+'</div></div>'+
 (b.terms?'<h2>Terms</h2><p>'+e(b.terms)+'</p>':'')+
 '<div class="sig"><div><div class="ln"></div>'+e(CO.name)+(CO.who?', '+e(CO.who):'')+' &nbsp; Date</div><div><div class="ln"></div>Accepted by '+e(b.to||P.gc)+' &nbsp; Date</div></div></body></html>'}
function bpOpen(){let d=document.getElementById('bpDlg');if(!d){d=document.createElement('dialog');d.id='bpDlg';d.style.width='min(720px,96vw)';document.body.appendChild(d);
 d.addEventListener('input',ev=>{const t=ev.target;if(t.dataset.co!==undefined&&t.dataset.co){CO[t.dataset.co]=t.value;coSave()}else if(t.dataset.bf){bpGet()[t.dataset.bf]=t.value;pmSave();if(t.dataset.bf==='over'||t.dataset.bf==='round')bpPaint()}});
 d.addEventListener('change',ev=>{const t=ev.target;if(t.dataset.bf){bpGet()[t.dataset.bf]=t.value;pmSave();bpPaint()}if(t.id==='bpLogo'&&t.files&&t.files[0]){const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,480/im.width,200/im.height),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);CO.logo=c.toDataURL('image/png');coSave();bpDraw()};im.src=fr.result};fr.readAsDataURL(t.files[0])}});
 d.addEventListener('click',async ev=>{const b=ev.target.closest('[data-bpa]');if(!b)return;const a=b.dataset.bpa,m=document.getElementById('bpMsg');
  if(a==='close')d.close();if(a==='nologo'){delete CO.logo;coSave();bpDraw()}
  if(a==='print'){const ok=await printDoc(bpDoc());if(!ok&&m)m.textContent='Printing is not available here. Use Download.'}
  if(a==='dl'){const P=PM.proj||{},ok=await dlSave('Proposal '+((bpGet().no||P.name||'').replace(/[\\/:*?"<>|]+/g,' ').trim()||''+PSN+'')+'.html',bpDoc());if(m)m.textContent=ok?'Saved. Open it and print, or Save as PDF.':'Download is not available here.'}});}
 bpDraw();d.showModal()}
function bpPaint(){const x=document.getElementById('bpTot');if(x){const{t,tot}=bpTotal();x.innerHTML='Estimate bid total '+money(t.bid)+(tot!==t.bid?' &nbsp;→&nbsp; <b>'+money(tot)+'</b> on the proposal':'')+(t.miss?'<div style="color:var(--warn)">'+t.miss+' parts have no price yet.</div>':'')}}
function bpDraw(){const d=document.getElementById('bpDlg'),b=bpGet(),P=PM.proj||{},e=esc;
 const fi=(src,k,lbl,ph,w)=>'<label class="sub" style="font-weight:700;display:block;margin-top:8px">'+lbl+'<input '+src+'="'+k+'" value="'+e((src==='data-co'?CO:b)[k]||'')+'" placeholder="'+e(ph||'')+'" style="display:block;width:'+(w||'100%')+';min-height:44px;font-size:16px;margin-top:3px"></label>',
  ta=(k,lbl,ph,rows)=>'<label class="sub" style="font-weight:700;display:block;margin-top:8px">'+lbl+'<textarea data-bf="'+k+'" rows="'+(rows||3)+'" placeholder="'+e(ph)+'" style="display:block;width:100%;font-size:16px;margin-top:3px;font-family:inherit;min-height:0;height:auto;resize:vertical">'+e(b[k]||'')+'</textarea></label>';
 d.innerHTML='<h2 style="margin:0 0 4px">Bid proposal</h2><p class="sub" style="margin:0 0 8px">Fill this in once. Your company details are kept for every project. The rest is kept with this project.</p><div style="max-height:66vh;overflow:auto;padding-right:4px">'+
 '<details'+(CO.name?'':' open')+'><summary style="font-weight:800;cursor:pointer;min-height:40px;display:flex;align-items:center">Your company'+(CO.name?': '+e(CO.name):'')+'</summary>'+
  fi('data-co','name','Company name','')+'<label class="sub" style="font-weight:700;display:block;margin-top:8px">Address<textarea data-co="addr" rows="2" style="display:block;width:100%;font-size:16px;margin-top:3px;font-family:inherit;min-height:0;height:auto;resize:vertical">'+e(CO.addr||'')+'</textarea></label>'+
  '<div style="display:flex;gap:10px;flex-wrap:wrap">'+fi('data-co','phone','Phone','','180px')+fi('data-co','email','Email','','240px')+fi('data-co','lic','License #','','150px')+fi('data-co','who','Signed by (name, title)','','260px')+'</div>'+
  '<div style="display:flex;gap:10px;align-items:center;margin-top:10px">'+(CO.logo?'<img src="'+CO.logo+'" style="max-height:56px;max-width:180px;border:1px solid var(--line);border-radius:6px;padding:4px;background:#fff">':'')+'<label class="btnlike">'+(CO.logo?'Change logo':'Add logo')+'<input id="bpLogo" type="file" accept="image/*" style="position:fixed;left:-9999px"></label>'+(CO.logo?'<button data-bpa="nologo">Remove logo</button>':'')+'</div></details>'+
 '<h3 style="margin:14px 0 0">This proposal</h3><div style="display:flex;gap:10px;flex-wrap:wrap">'+fi('data-bf','to','Prepared for',P.gc||'Customer or general contractor','300px')+fi('data-bf','attn','Attention','','200px')+fi('data-bf','no','Proposal #','','120px')+'</div>'+
 '<div style="display:flex;gap:10px;flex-wrap:wrap"><label class="sub" style="font-weight:700;display:block;margin-top:8px">Date<input type="date" data-bf="date" value="'+e(b.date||today())+'" style="display:block;min-height:44px;font-size:16px;margin-top:3px"></label>'+fi('data-bf','valid','Price good for (days)','30','150px')+'</div>'+
 ta('scope','Scope of work','Describe the work you are pricing.',4)+ta('inc','Included (one per line)','Type one item per line.',4)+ta('exc','Not included (one per line)','Type one item per line.',4)+
 '<h3 style="margin:14px 0 0">Price</h3><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end"><label class="sub" style="font-weight:700;display:block;margin-top:8px">Show<select data-bf="show" style="display:block;min-height:44px;font-size:16px;margin-top:3px"><option value="lump"'+(b.show==='lump'?' selected':'')+'>One lump sum</option><option value="split"'+(b.show==='split'?' selected':'')+'>Material, labor, overhead and profit</option></select></label>'+
  '<label class="sub" style="font-weight:700;display:block;margin-top:8px">Round up to<select data-bf="round" style="display:block;min-height:44px;font-size:16px;margin-top:3px">'+[['0','No rounding'],['10','Nearest $10'],['100','Nearest $100'],['1000','Nearest $1,000']].map(o=>'<option value="'+o[0]+'"'+(String(b.round)===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label>'+fi('data-bf','over','Or type your own total $','Leave blank to use the estimate','240px')+'</div><div id="bpTot" class="sub" style="margin-top:6px"></div>'+
 ta('terms','Terms','For example: payment terms, schedule, or anything else you want on the quote.',3)+'</div>'+
 '<div id="bpMsg" class="sub" style="margin-top:6px"></div><div class="bar" style="padding:12px 0 0;border:0;background:none;gap:8px;flex-wrap:wrap"><button data-bpa="close">Close</button><span class="sp"></span><button data-bpa="dl">Download</button><button data-bpa="print" class="on">Print or save PDF</button></div>';
 bpPaint()}
asmEl.addEventListener('click',e=>{const b=e.target.closest('[data-bp]');if(b&&b.dataset.bp==='open')bpOpen()});
/* ---------- wire pull schedule: one row per conduit run / linear run ---------- */
function pullMk(){return +((S.pull||{}).mk)||0}
function pullCond(a){const out=[];if(!a)return out;(a.comps||[]).forEach(c=>{if(c.r!=='perft')return;const w=sizeKind(c)===2||partCat(c)==='Wire and cable';if(!w||String(c.u).toUpperCase()!=='FT')return;
 const lbl=[c.s,c.d].filter(Boolean).join(' ');
 if(c.col&&c.col.length)c.col.forEach(k=>{if(+k.n>0)out.push({lbl,cl:k.c||'',n:+k.n})});else if(+c.n>0)out.push({lbl,cl:c.cl||'',n:+c.n})});return out}
function pullCondTxt(l){const g={};l.forEach(x=>{const e=g[x.lbl]||(g[x.lbl]={n:0,cl:[]});e.n+=x.n;if(x.cl)e.cl.push(x.n>1?x.cl+' x'+x.n:x.cl)});
 return Object.keys(g).map(k=>g[k].n+' × '+k+(g[k].cl.length?' ('+g[k].cl.join(', ')+')':''))}
function pullPipe(a){if(!a)return'';const c=(a.comps||[]).find(c=>sizeKind(c)===1&&String(c.u).toUpperCase()==='FT');return c?[c.s,c.d].filter(Boolean).join(' '):''}
function pullRoom(m,p){if(!p)return'';const id=zoneAt(m.page,p);const z=rooms().find(x=>x.id===id);return z?z.name:''}
function pullRows(){const out=[];let n=0;const mk=pullMk();
 S.items.forEach(it=>{if(it.type!=='route'&&it.type!=='linear')return;const a=A.list.find(x=>x.id===it.assemblyId);const cond0=pullCond(a);
  S.meas.filter(m=>m.item===it.id).sort((x,y)=>x.page-y.page).forEach(m=>{n++;const cond=Array.isArray(m.hrw)&&m.hrw.length?m.hrw:cond0;const pts=m.pts||[];const len=+m.qty||0,pl=len+2*mk,wires=cond.reduce((t,x)=>t+x.n,0);
   out.push({n,it,m,a,cond,ckt:m.ckt||'',from:m.from!==undefined?m.from:pullRoom(m,pts[0]),to:m.to!==undefined?m.to:pullRoom(m,pts[pts.length-1]),pipe:pullPipe(a),len,pl,wires,tot:pl*wires})})});return out}
function pullTotals(rows){const g={};rows.forEach(r=>r.cond.forEach(x=>{const k=x.lbl+'|'+x.cl;const e=g[k]||(g[k]={lbl:x.lbl,cl:x.cl,ft:0});e.ft+=x.n*r.pl}));return Object.values(g).sort((a,b)=>a.lbl.localeCompare(b.lbl,'en',{numeric:true})||a.cl.localeCompare(b.cl))}
function pullHtml(){const rows=pullRows(),mk=pullMk(),done=rows.filter(r=>r.m.pulled).length;
 let h='<div class="card"><h2>Wire pull schedule</h2><p class="sub" style="margin:0 0 8px">One line for every conduit run or linear run on your plans. Type the circuit and where it goes, then print it for the crew. Wires come from the item\'s assembly.</p>';
 h+='<div class="form" style="align-items:center"><label class="sub" style="font-weight:700">Makeup at each end '+lenIn('data-pl="mk"',mk)+'</label><span class="sub">Added to both ends of every pull.</span></div>';
 if(!rows.length)return h+'<div class="sub" style="margin-top:10px">No runs yet. On the Takeoff page add a Conduit run (90°) or Linear item, give it an assembly with wire, and draw the runs on the plan.</div></div>';
 h+='<div class="sub" style="margin:10px 0 6px"><b>'+done+' of '+rows.length+'</b> pulled</div><div class="tbw"><table class="tb pullT" style="min-width:980px"><tr><th>Pulled</th><th>#</th><th>Circuit</th><th>From</th><th>To</th><th>Conduit</th><th>Wires</th><th style="text-align:right">Run</th><th style="text-align:right">Pull length</th><th style="text-align:right">Total wire</th><th></th></tr>';
 let last='';rows.forEach(r=>{if(r.it.id!==last){last=r.it.id;h+='<tr><td colspan="11" style="padding-top:10px"><span class="dot" style="background:'+psCol(r.it.color)+';display:inline-block;vertical-align:middle;margin-right:6px"></span><b>'+esc(r.it.name)+'</b>'+(r.a?' <span class="sub">('+esc(r.a.once?'one-time: '+r.a.name:r.a.name)+')</span>':(r.m.hrw?' <span class="sub">(wires from the homerun tick marks)</span>':' <span class="sub" style="color:var(--warn)">no assembly picked, so no wires listed</span>'))+'</td></tr>'}
  const id=r.m.id,inp=(f,v,ph,w)=>'<input data-pl="'+f+'" data-id="'+id+'" value="'+esc(v)+'" placeholder="'+ph+'" style="width:'+w+'px;min-height:40px">';
  h+='<tr'+(r.m.pulled?' style="opacity:.6"':'')+'><td><input type="checkbox" data-pl="pulled" data-id="'+id+'"'+(r.m.pulled?' checked':'')+' aria-label="Pulled" style="width:26px;height:26px"></td><td>'+r.n+'<div class="sub">p'+r.m.page+'</div></td><td>'+inp('ckt',r.ckt,'Circuit',90)+'</td><td>'+inp('from',r.from,'From',120)+'</td><td>'+inp('to',r.to,'To',120)+'</td><td>'+esc(r.pipe||'')+'</td><td>'+(pullCondTxt(r.cond).map(esc).join('<br>')||'<span class="sub">none</span>')+'</td><td style="text-align:right">'+fiTxt(r.len)+'</td><td style="text-align:right"><b>'+fiTxt(r.pl)+'</b></td><td style="text-align:right">'+(r.wires?fiTxt(r.tot):'')+'</td><td><button data-pl="show" data-id="'+id+'">Show</button></td></tr>'});
 h+='</table></div>';
 const T=pullTotals(rows);if(T.length)h+='<h3 style="margin:14px 0 6px">Wire to pull, by size and color</h3><div class="tbw"><table class="tb" style="min-width:360px"><tr><th>Wire</th><th>Color</th><th style="text-align:right">Feet</th></tr>'+T.map(t=>'<tr><td>'+esc(t.lbl)+'</td><td>'+(t.cl?'<span class="sw" style="background:'+colHex(t.cl)+'"></span>'+esc(t.cl):'')+'</td><td style="text-align:right">'+fmt(t.ft,0)+'</td></tr>').join('')+'</table></div><p class="sub">Pull lengths include makeup. For ordering, use the Material list.</p>';
 h+='<div class="bar" style="padding:10px 0 0;border:0;background:none;flex-wrap:wrap;gap:8px"><button data-pl="print" class="on">Print</button><button data-pl="dlhtml">Download to print</button><button data-pl="csv">Download spreadsheet</button></div><div id="plMsg" class="sub"></div>';
 return h+'</div>'}
function pullTsv(){const L=[['#','Page','Item','Circuit','From','To','Conduit','Wires','Run (ft)','Pull length (ft)','Total wire (ft)','Pulled']];const f=n=>String(+(+n).toFixed(2));
 pullRows().forEach(r=>L.push([r.n,r.m.page,r.it.name,r.ckt,r.from,r.to,r.pipe,pullCondTxt(r.cond).join('; '),f(r.len),f(r.pl),f(r.tot),r.m.pulled?'Yes':''].map(x=>String(x).replace(/[\t\n]/g,' '))));return L.map(l=>l.join('\t')).join('\n')}
function pullPrintDoc(){const rows=pullRows(),T=pullTotals(rows),e=esc,pn=(typeof prjName==='function'?prjName():'')||($('#prjB')?$('#prjB').textContent.replace(/[▾▼]/g,'').trim():'');
 return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Wire pull schedule</title><style>body{font:13px -apple-system,system-ui,Segoe UI,sans-serif;color:#000;margin:24px}h1{font-size:20px;margin:0}table{border-collapse:collapse;width:100%;margin-top:12px}th,td{border:1px solid #888;padding:5px 6px;text-align:left;vertical-align:top}th{background:#eee}td.r,th.r{text-align:right}.g td{background:#f6f6f6;font-weight:700}.box{display:inline-block;width:14px;height:14px;border:1.5px solid #000}@page{size:landscape;margin:12mm}</style></head><body>'+
 '<h1>Wire pull schedule</h1><div>'+e(pn)+' &nbsp; Printed '+new Date().toLocaleDateString()+' &nbsp; Makeup each end: '+fiTxt(pullMk())+'</div>'+
 '<table><tr><th>Pulled</th><th>#</th><th>Circuit</th><th>From</th><th>To</th><th>Conduit</th><th>Wires</th><th class="r">Run</th><th class="r">Pull length</th><th class="r">Total wire</th></tr>'+
 (()=>{let last='',h='';rows.forEach(r=>{if(r.it.id!==last){last=r.it.id;h+='<tr class="g"><td colspan="10">'+e(r.it.name)+'</td></tr>'}h+='<tr><td>'+(r.m.pulled?'&#10003;':'<span class="box"></span>')+'</td><td>'+r.n+'</td><td>'+e(r.ckt)+'</td><td>'+e(r.from)+'</td><td>'+e(r.to)+'</td><td>'+e(r.pipe)+'</td><td>'+pullCondTxt(r.cond).map(e).join('<br>')+'</td><td class="r">'+fiTxt(r.len)+'</td><td class="r"><b>'+fiTxt(r.pl)+'</b></td><td class="r">'+(r.wires?fiTxt(r.tot):'')+'</td></tr>'});return h})()+'</table>'+
 (T.length?'<h2 style="font-size:15px;margin-top:18px">Wire to pull, by size and color</h2><table style="width:auto"><tr><th>Wire</th><th>Color</th><th class="r">Feet</th></tr>'+T.map(t=>'<tr><td>'+e(t.lbl)+'</td><td>'+e(t.cl)+'</td><td class="r">'+fmt(t.ft,0)+'</td></tr>').join('')+'</table>':'')+'</body></html>'}
asmEl.addEventListener('input',e=>{const t=e.target,f=t.dataset.pl;if(!f)return;
 if(f==='mk'){const v=parseLen(t.value);if(!isNaN(v)){S.pull=S.pull||{};S.pull.mk=Math.max(0,v);save()}return}
 const m=S.meas.find(x=>x.id===t.dataset.id);if(!m)return;if(f==='ckt'||f==='from'||f==='to'){m[f]=t.value;save()}});
asmEl.addEventListener('change',e=>{const t=e.target,f=t.dataset.pl;if(!f)return;if(f==='mk'){renderAsm();return}const m=S.meas.find(x=>x.id===t.dataset.id);if(f==='pulled'&&m){m.pulled=t.checked;save();renderAsm()}});
asmEl.addEventListener('click',async e=>{const b=e.target.closest('button[data-pl]');if(!b)return;const f=b.dataset.pl,msgEl=()=>document.getElementById('plMsg');
 if(f==='show'){const m=S.meas.find(x=>x.id===b.dataset.id);if(!m)return;showView('take');if(m.page!==S.page&&typeof go==='function')await go(m.page);const p=(m.pts||[])[0];if(p)centerOn(p.x,p.y);const it=S.items.find(i=>i.id===m.item);if(it)msg('Run '+fiTxt(m.qty)+' of <b>'+esc(it.name)+'</b>'+(m.ckt?', circuit '+esc(m.ckt):'')+'.');return}
 if(f==='csv'){const ok=await dlSave('Wire pull schedule.csv','﻿'+toCsv(pullTsv()));if(!ok&&msgEl())msgEl().textContent='Download is not available here.';return}
 if(f==='dlhtml'){const ok=await dlSave('Wire pull schedule.html',pullPrintDoc());if(msgEl())msgEl().textContent=ok?'Saved. Open the file and print it from there.':'Download is not available here.';return}
 if(f==='print'){let ok=false;try{const fr=document.createElement('iframe');fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(fr);fr.contentDocument.open();fr.contentDocument.write(pullPrintDoc());fr.contentDocument.close();
   await new Promise(r=>setTimeout(r,250));fr.contentWindow.focus();fr.contentWindow.print();ok=true;setTimeout(()=>fr.remove(),60000)}catch(err){}
  if(msgEl())msgEl().textContent=ok?'If no print window opened, use Download to print.':'Printing is not available here. Use Download to print.'}});
asmEl.addEventListener('input',e=>{const t=e.target,k=t.dataset.t;if(!k)return;const a=A.list.find(x=>x.id===A.sel);if(!a)return;const v=Math.max(0,parseFloat(t.value)||0);a.tm=k==='ft'?v/100:v/60;aSave();aprev()});
asmEl.addEventListener('input',e=>{const t=e.target,k=t.dataset.e;if(!k)return;const v=Math.max(0,parseFloat(t.value)||0);
 if(k==='set'){ES[t.dataset.f]=v;esSave();estPaint();return}
 if(k==='m'||k==='l'){const p=PB[t.dataset.k]||(PB[t.dataset.k]={});p[k]=v;if(k==='m')p.at=Date.now();pbSave();estPaint()}
 if(k==='pbm'){const p=PB[t.dataset.k]||(PB[t.dataset.k]={});p.m=v;p.at=Date.now();pbSave();estPaint()}
 if(k==='pbq'){A.pbq=t.value;const r=document.getElementById('pbRes');if(r)r.innerHTML=pbResHtml()}});
asmEl.addEventListener('change',e=>{const t=e.target;if(t.dataset.e==='pbm'){renderAsm();return}if(t.dataset.e!=='pbfile'||!t.files||!t.files[0])return;const fr=new FileReader();fr.onload=()=>{A.pbMsg=pbImport(String(fr.result||''));renderAsm()};fr.onerror=()=>{A.pbMsg='Could not read that file.';renderAsm()};fr.readAsText(t.files[0])});
asmEl.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act;
 if(act==='pbdl'){e.stopImmediatePropagation();dlSave(''+PSN+' price list.csv','\ufeff'+toCsv(pbTsv())).then(ok=>{if(!ok){A.pbMsg='Download is not available here. Use Export, Backup to keep your prices.';renderAsm()}});return}
 if(act==='pbdel'){e.stopImmediatePropagation();const k=b.dataset.k;if(A.pbConfirm===k){delete PB[k];pbSave();A.pbConfirm=null}else A.pbConfirm=k;renderAsm()}},true);
asmEl.addEventListener('change',e=>{const t=e.target;if(t.dataset.e!=='per')return;const p=PB[t.dataset.k]||(PB[t.dataset.k]={});p.per=+t.value;pbSave();renderAsm()});
asmEl.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.a==='ncol'){e.preventDefault();const b=asmEl.querySelector('button[data-act="coladd"][data-i="'+e.target.dataset.i+'"]');if(b)b.click()}});
asmEl.addEventListener('input',e=>{const t=e.target,k=t.dataset.a;if(!k||t.tagName==='SELECT')return;const a=A.list.find(x=>x.id===A.sel);
 if(k==='tq'){A.tq=t.dataset.len?(isNaN(parseLen(t.value))?A.tq:parseLen(t.value)):t.value;aprev();return}if(!a)return;
 if(k==='name')a.name=t.value;
 else if(k==='pipe')a.pipe[t.dataset.f]=t.dataset.len?(isNaN(parseLen(t.value))?a.pipe[t.dataset.f]:parseLen(t.value)):(parseFloat(t.value)||0);
 else if(k==='comp'){const c=a.comps[+t.dataset.i],f=t.dataset.f;c[f]=t.dataset.len?(isNaN(parseLen(t.value))?c[f]:parseLen(t.value)):(f==='w'||f==='p'||f==='n'||f==='xb')?(parseFloat(t.value)||0):t.value}
 aSave();aprev()});
asmEl.addEventListener('change',e=>{const t=e.target,act=t.dataset.act,k=t.dataset.a;if(act==='mzone'){M.zone=t.value;renderAsm();return}if(t.dataset.len){const v=parseLen(t.value);if(!isNaN(v))t.value=fmtLen(v)}const a=A.list.find(x=>x.id===A.sel);
 if(act==='sold'&&a){const c=a.comps[+t.dataset.i];if(t.value==='custom'){c.cust=true;if(!(+c.p>0)){c.p=10;c.pu=c.pu||'box'}}else{c.cust=false;const x=PACKS.find(y=>y[0]===t.value);c.p=x[2];c.pu=x[3]}aSave();renderAsm();return}
 if(act==='gw'){A.waste=Math.max(0,parseFloat(t.value)||0);store.set('takeoff:waste',String(A.waste));renderAsm();return}
 if(k==='name'){fillAsm();renderAsm();return}
 if(k==='pt'&&a){a.pipe.t=t.value;aSave();renderAsm();return}
 if(k==='comp'&&a&&t.tagName==='SELECT'){a.comps[+t.dataset.i][t.dataset.f]=t.value;aSave();renderAsm();return}
 if(k==='comp'&&a&&t.dataset.f==='p'){renderAsm();return}
 if(act==='asel'){const it=S.items.find(i=>i.id===t.dataset.id);const old=A.list.find(x=>x.id===it.assemblyId);
  if(t.value==='__once'||t.value==='__oncecopy'){let n;if(t.value==='__oncecopy'&&old){n=JSON.parse(JSON.stringify(old));n.name=it.name}else{n=newAsm();n.name=it.name;if(it.type!=='count')n.mode='ft'}
   n.id=uid();(n.comps||[]).forEach(c=>c.id=c.id||uid());n.once=true;n.item=it.id;if(old&&old.once&&old!==n)A.list=A.list.filter(x=>x!==old);A.list.push(n);it.assemblyId=n.id;save();aSave();A.sel=n.id;A.view='edit';A.tab='lib';A.back='mat';renderAsm();$('#asm').scrollTop=0;return}
  if(old&&old.once&&old.id!==t.value){A.list=A.list.filter(x=>x!==old);aSave()}it.assemblyId=t.value||null;save();renderAsm()}
 else if(act==='ivar'){const it=S.items.find(i=>i.id===t.dataset.id);it.vars=it.vars||{};it.vars[t.dataset.n]=t.value===''?null:(isNaN(parseLen(t.value))?null:parseLen(t.value));save();renderAsm()}
 else if(act==='lsel'){A.sel=t.value;A.confirm=null;renderAsm()}});
asmEl.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.tagName==='SELECT'||b.tagName==='INPUT')return;const act=b.dataset.act,i=+b.dataset.i;const a=A.list.find(x=>x.id===A.sel);
 if(act==='tab')A.tab=b.dataset.v;
 else if(act==='new'){nwOpen();return}
 else if(act==='open'){A.sel=b.dataset.id;A.view='edit';A.confirm=null}
 else if(act==='back'){const cur=A.list.find(x=>x.id===A.sel);if(cur&&cur.once){A.tab='mat';A.view='list'}else A.view='list';A.confirm=null}
 else if(act==='oedit'){A.sel=b.dataset.id;A.view='edit';A.tab='lib';A.confirm=null}
 else if(act==='okeep'&&a){delete a.once;delete a.item;aSave();fillAsm()}
 else if(act==='dup'&&a){const n=JSON.parse(JSON.stringify(a));n.id=uid();delete n.once;delete n.item;n.name=a.name.replace(/^SAMPLE – /,'')+' (copy)';A.list.push(n);A.sel=n.id;A.view='edit'}
 else if(act==='del'&&a){if(A.confirm===a.id){A.list=A.list.filter(x=>x.id!==a.id);S.items.forEach(it=>{if(it.assemblyId===a.id)it.assemblyId=null});save();A.sel=A.list[0]?A.list[0].id:null;A.confirm=null;A.view='list'}else A.confirm=a.id}
 else if(act==='mode'&&a)a.mode=b.dataset.v;
 else if(act==='col'&&a){const c=a.comps[i];c.col=c.col||[];const j=c.col.findIndex(x=>x.c===b.dataset.c);if(j>=0)c.col.splice(j,1);else c.col.push({c:b.dataset.c,n:1})}
 else if(act==='coladd'&&a){const inp=asmEl.querySelector('input[data-a="ncol"][data-i="'+i+'"]'),v=inp?inp.value.trim():'';if(!v)return;const c=a.comps[i];c.col=c.col||[];if(!c.col.some(x=>x.c.toLowerCase()===v.toLowerCase()))c.col.push({c:v,n:1})}
 else if(act==='cstep'&&a){const k=a.comps[i].col.find(x=>x.c===b.dataset.c);if(k)k.n=Math.max(1,(+k.n||1)+(+b.dataset.d))}
 else if(act==='pick'&&a){pkOpen();return}
 else if(act==='step'&&a){const c=a.comps[i];c.n=Math.max(0,Math.round(((+c.n||0)+(+b.dataset.d))*1000)/1000)}
 else if(act==='rmcomp'&&a)a.comps.splice(i,1);
 else if(act==='mexp'){dlg('mat');$('#dlg').showModal();return}
 else return;
 aSave();fillAsm();renderAsm()});
/* ---------- new-assembly wizard ---------- */
const ASM_START=[
 {n:'Duplex receptacle',d:'Box, pipe drop, wire, receptacle and plate',mk:()=>sampleAsm()},
 {n:'Switch',d:'Box, pipe drop, wire, switch and plate',mk:()=>({id:uid(),v:3,name:'Switch',mode:'each',pipe:{t:'drop',ceiling:10,device:4,extra:1,fixed:0},comps:[mk('EMT conduit','FT','perft',1,0,10,'stick'),mk('Device box (1-gang)','EA','per',1,0,0,''),mk('Ceiling-end box','EA','per',1,0,0,''),mk('EMT connector','EA','per',2,0,0,''),mk('EMT coupling','EA','joints',10,0,0,''),mk('One-hole strap','EA','per_len',5,0,0,''),mk('THHN wire','FT','perft',3,0,0,'','',2),mk('Switch','EA','per',1,0,0,''),mk('Cover plate (switch)','EA','per',1,0,0,'')]})},
 {n:'Ceiling light on a flex whip',d:'Box, flex whip, connectors and wire',mk:()=>({id:uid(),v:3,name:'Ceiling light on a flex whip',mode:'each',pipe:{t:'fixed',ceiling:10,device:1.5,extra:1,fixed:6},comps:[mk('Flex conduit (FMC)','FT','perft',1,0,0,''),mk('Octagon box','EA','per',1,0,0,''),mk('Flex connector (straight)','EA','per',2,0,0,''),mk('THHN wire','FT','perft',3,0,0,'','',2)]})},
 {n:'Conduit run (by the foot)',d:'Pipe, couplings, straps and wire for every foot',mk:()=>({id:uid(),v:3,name:'Conduit run',mode:'ft',pipe:{t:'none',ceiling:10,device:1.5,extra:1,fixed:0},comps:[mk('EMT conduit','FT','perft',1,0,10,'stick'),mk('EMT coupling','EA','joints',10,0,0,''),mk('One-hole strap','EA','per_len',5,0,0,''),mk('THHN wire','FT','perft',3,0,0,'','',2)]})},
 {n:'Start blank',d:'Add your own parts from scratch',mk:()=>newAsm()}];
function nwOpen(){const d=$('#nwDlg');$('#nwName').value='';$('#nwList').innerHTML=ASM_START.map((x,i)=>'<button class="asc" data-nw="'+i+'"><b>'+esc(x.n)+'</b><span>'+esc(x.d)+'</span><i aria-hidden="true">›</i></button>').join('');d.showModal()}
$('#nwList').addEventListener('click',e=>{const b=e.target.closest('[data-nw]');if(!b)return;const x=ASM_START[+b.dataset.nw],n=x.mk();n.id=uid();(n.comps||[]).forEach(c=>{if(!c.id)c.id=uid()});
 const nm=$('#nwName').value.trim();n.name=nm||n.name.replace(/^SAMPLE – /,'').replace(/ \(change anything\)$/,'');
 A.list.push(n);A.sel=n.id;A.view='edit';A.tab='lib';aSave();fillAsm();$('#nwDlg').close();renderAsm();$('#asm').scrollTop=0});
$('#nwCancel').onclick=()=>$('#nwDlg').close();
/* ---------- parts picker ---------- */
const P={sel:{},q:'',cat:'',size:'',wsize:'',bsize:'',jsize:'',own:[],edit:false};
const HIDK='pullsheet:hidden';function hidList(){try{const l=JSON.parse(store.get(HIDK)||'[]');return Array.isArray(l)?l:[]}catch(e){return[]}}
function isHid(d){return hidList().includes(d)}function hidSet(d,on){let l=hidList().filter(x=>x!==d);if(on)l.push(d);store.set(HIDK,JSON.stringify(l))}
const pkEl=$('#pick');
function myTemplate(c,d){const f=CAT.find(x=>x.c===c);if(!f)return{ic:iconFor(d),r:'per',n:1,pk:'exact',u:'EA',k:-1};const i=iconFor(d);return{ic:i==='gen'?f.ic:i,r:f.r,n:f.n,pk:f.pk,u:f.u,k:f.k}}
function pkItems(){const mine=myParts(),my=mine.concat(P.own.filter(o=>!mine.some(x=>x.d===o.d&&x.c===o.c)));
 const cats=[];CAT.forEach(x=>{if(!cats.includes(x.c))cats.push(x.c)});my.forEach(x=>{if(!cats.includes(x.c))cats.push(x.c)});
 const out=[],hid=hidList();cats.forEach(c=>{CAT.forEach((x,i)=>{if(x.c===c&&!hid.includes(x.d))out.push({k:'c'+i,c,it:x})});my.forEach(m=>{if(m.c===c&&!hid.includes(m.d))out.push({k:'m'+c+'|'+m.d,c,it:Object.assign({d:m.d,t:'Your own part',a:''},myTemplate(c,m.d))})})});return out}
function pkSz(it){return it.k===1?P.size:it.k===2?P.wsize:it.k===3?P.bsize:it.k===4?P.jsize:''}
function pkName(it){const z=pkSz(it);return (z?z+' ':'')+it.d}
function pkCats(){$('#pkOwn').placeholder=P.cat?'Not listed? Type a name to add it to '+P.cat:'Not listed? Type a name';const cs=[];pkItems().forEach(x=>{if(!cs.includes(x.c))cs.push(x.c)});$('#pkCats').innerHTML=['All'].concat(cs).map(c=>{const v=c==='All'?'':c;return '<button data-cat="'+esc(v)+'" class="'+(P.cat===v?'on':'')+'">'+esc(c)+'</button>'}).join('')}
function pkDraw(){
 const L=$('#pkList'),st=L.scrollTop,q=P.q.trim().toLowerCase();let h='',last='';
 pkItems().forEach(x=>{if(P.cat&&x.c!==P.cat)return;if(q&&!q.split(/\s+/).every(w=>(pkName(x.it)+' '+x.it.t+' '+x.c+' '+(x.it.a||'')).toLowerCase().includes(w)))return;
  if(x.c!==last){h+='<div class="ph2">'+esc(x.c)+'</div>';last=x.c}
  const on=!P.edit&&!!P.sel[x.k];
  h+='<button class="prow'+(on?' on':'')+'" data-k="'+esc(x.k)+'" data-d="'+esc(x.it.d)+'" aria-pressed="'+on+'">'+icon(x.it)+'<span class="pt"><b>'+esc(P.edit?x.it.d:pkName(x.it))+'</b><small>'+esc(x.it.t||'')+'</small>'+(!P.edit&&x.it.a?'<small style="opacity:.75">Also: '+esc(x.it.a.split(', ').slice(0,5).join(', '))+'</small>':'')+'</span><span class="ck"'+(P.edit?' style="width:auto;padding:0 10px;font-size:13px;font-weight:700"':'')+'>'+(P.edit?'Hide':on?'✓':'+')+'</span></button>'});
 if(P.edit){const hd=hidList();h='<div class="sub" style="padding:6px 4px 10px;font-weight:700">Tap a part to hide it from this list. Hidden parts stay in your assemblies and prices. Bring them back any time below.</div>'+h;
  if(hd.length)h+='<div class="ph2">Hidden parts ('+hd.length+')</div>'+hd.slice().sort().map(d=>'<button class="prow" data-un="'+esc(d)+'"><span class="pt"><b>'+esc(d)+'</b></span><span class="ck" style="width:auto;padding:0 10px;font-size:13px;font-weight:700">Bring back</span></button>').join('')}
 if(!h)h='<div class="sub" style="padding:10px">Nothing matches. Type the name below to add your own.</div>';
 L.innerHTML=h;L.scrollTop=st;$('#pkEdit').textContent=P.edit?'Done':'Hide parts';$('#pkEdit').classList.toggle('on',P.edit);$('#pkGo').classList.toggle('hide',P.edit);const n=Object.keys(P.sel).length;$('#pkGo').textContent=n?'Add '+n+' part'+(n>1?'s':''):'Tap parts to select';$('#pkGo').disabled=!n}
function pkFill(){const f=(id,label,arr,cur)=>{$(id).innerHTML='<option value="">'+label+'</option>'+optList(arr,cur)};f('#pkSize','Conduit size',CSIZES,P.size);f('#pkWSize','Wire size',WSIZES,P.wsize);f('#pkBSize','Box size',BSIZES,P.bsize);f('#pkJSize','Junction box size',JSIZES,P.jsize)}
function pkOpen(){P.edit=false;P.sel={};P.q='';P.cat='';P.own=[];$('#pkQ').value='';$('#pkOwn').value='';pkFill();pkCats();pkDraw();$('#pkList').scrollTop=0;pkEl.showModal()}
$('#pkEdit').onclick=()=>{P.edit=!P.edit;pkCats();pkDraw()};
$('#pkList').addEventListener('click',e=>{const u=e.target.closest('button[data-un]');if(u){hidSet(u.dataset.un,false);pkCats();pkDraw();return}const b=e.target.closest('button[data-k]');if(!b)return;if(P.edit){hidSet(b.dataset.d,true);Object.keys(P.sel).forEach(k=>{if(k===b.dataset.k)delete P.sel[k]});pkCats();pkDraw();return}const k=b.dataset.k;if(P.sel[k])delete P.sel[k];else P.sel[k]=1;pkDraw()});
$('#pkCats').addEventListener('click',e=>{const b=e.target.closest('button[data-cat]');if(!b)return;P.cat=b.dataset.cat;pkCats();$('#pkList').scrollTop=0;pkDraw()});
$('#pkQ').addEventListener('input',e=>{P.q=e.target.value;pkDraw()});
[['#pkSize','size'],['#pkWSize','wsize'],['#pkBSize','bsize'],['#pkJSize','jsize']].forEach(x=>$(x[0]).addEventListener('change',e=>{P[x[1]]=e.target.value;pkDraw()}));
function pkOwnAdd(){const v=$('#pkOwn').value.trim();if(!v)return;const c=P.cat||'My parts';if(!P.own.some(o=>o.d===v&&o.c===c)&&!myParts().some(o=>o.d===v&&o.c===c))P.own.push({d:v,c});P.sel['m'+c+'|'+v]=1;$('#pkOwn').value='';P.q='';$('#pkQ').value='';pkCats();pkDraw()}
$('#pkOwnAdd').onclick=pkOwnAdd;$('#pkOwn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();pkOwnAdd()}};
$('#pkX').onclick=()=>pkEl.close();
$('#pkGo').onclick=()=>{const a=A.list.find(x=>x.id===A.sel);if(!a)return;
 pkItems().forEach(x=>{if(!P.sel[x.k])return;const it=x.it,pack=PACKS.find(y=>y[0]===it.pk)||PACKS[0];
  a.comps.push(mk(it.d,it.u,it.r,it.n,0,pack[2],pack[3],pkSz(it),it.k,it.ic));a.comps[a.comps.length-1].cat=x.c;if(x.k.charAt(0)==='m')saveMy(it.d,x.c)});
 aSave();pkEl.close();renderAsm()};
function showView(v){const a=v==='asm',p=v==='pm',t=!a&&!p;$('main').classList.toggle('hide',!t);$('#msg').classList.toggle('hide',!t);if(!t){$('#markbar').classList.add('hide');$('#mubar').classList.add('hide')}else updateMark();$('#asm').classList.toggle('hide',!a);$('#pm').classList.toggle('hide',!p);$('#vTake').classList.toggle('on',t);$('#vAsm').classList.toggle('on',a);$('#vPm').classList.toggle('on',p);if(a)renderAsm();if(p)pmRender();const want=a?'#assemblies':p?'#project':'';if(location.hash!==want)location.hash=want.slice(1);if(window.zpSync)zpSync()}
const hashView=()=>location.hash==='#assemblies'?'asm':location.hash==='#project'?'pm':'take';
function updateMark(){const bar=$('#markbar');if(!bar)return;const on=S.tool!=='mu'&&$('#asm').classList.contains('hide')&&$('#pm').classList.contains('hide')&&S.tool!=='pan'&&S.tool!=='cal';bar.classList.toggle('hide',!on);if(!on)return;
 $('#zDraw').classList.toggle('on',S.tool==='zone');const multi=S.tool==='linear'||S.tool==='route'||S.tool==='area'||S.tool==='zone',need=S.tool==='area'?3:2;
 $('#mkDone').classList.toggle('hide',!multi);$('#mkDone').textContent=S.tool==='area'?'Finish area':S.tool==='zone'?'Finish room':'Finish run';$('#mkDone').disabled=S.pts.length<need;$('#mkClear').classList.toggle('hide',!multi||!S.pts.length)}
$('#mkDone').onclick=commit;$('#undo2').onclick=()=>undo();
$('#mkClear').onclick=()=>{S.pts=[];S.hover=null;draw();msg('Cleared. Tap to start again.')};
$('#mkStop').onclick=()=>{const need=S.tool==='area'?3:2;if((S.tool==='linear'||S.tool==='route'||S.tool==='area'||S.tool==='zone')&&S.pts.length>=need)commit();setTool('pan');panel()};
/* ---------- projects + file storage ---------- */
const PRJK='takeoff:projects';
let PRJ={list:[],cur:''};
(function(){try{const d=JSON.parse(store.get(PRJK)||'null');if(d&&Array.isArray(d.list)&&d.list.length)PRJ=d}catch(e){}
 if(!PRJ.list.length){let nm='My project';try{const o=JSON.parse(store.get('takeoff:pm')||'null');if(o&&o.proj&&o.proj.name)nm=o.proj.name}catch(e){}PRJ={list:[{id:'p1',name:nm,legacy:true}],cur:'p1'};store.set(PRJK,JSON.stringify(PRJ))}
 if(!PRJ.list.some(x=>x.id===PRJ.cur))PRJ.cur=PRJ.list[0].id})();
const prjSave=()=>store.set(PRJK,JSON.stringify(PRJ));
const prjCur=()=>PRJ.list.find(x=>x.id===PRJ.cur)||PRJ.list[0];
const pmKey=()=>prjCur().legacy?'takeoff:pm':'takeoff:pm:'+PRJ.cur;
const drawKey=(n,s)=>(prjCur().legacy?'takeoff:':'takeoff:@'+PRJ.cur+':')+n+':'+s;
const safeName=s=>String(s||'file').replace(/[^A-Za-z0-9 ._-]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80)||'file';
const mbs=n=>(n/1048576).toFixed(n>10485760?0:1)+' MB';
/* file storage (IndexedDB) */
let _fsdb=null;
function fsDb(){return _fsdb||(_fsdb=new Promise((res,rej)=>{try{const r=indexedDB.open('takeoff-files',1);r.onupgradeneeded=()=>{r.result.createObjectStore('files',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}))}
async function fsTx(mode,fn){const db=await fsDb();return new Promise((res,rej)=>{const tx=db.transaction('files',mode),rq=fn(tx.objectStore('files'));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)})}
/* Files are stored as raw bytes (not File objects): storing File objects crashed the tab on iPad. */
const fsPack=async r=>{const o=Object.assign({},r);if(o.blob&&o.blob.arrayBuffer){o.buf=await o.blob.arrayBuffer();o.btype=o.blob.type||o.type||'';o.blob=null}return o};
const fsUnpack=r=>{if(r&&r.buf&&!r.blob){r.blob=new Blob([r.buf],{type:r.btype||r.type||''})}return r};
const fsPut=async r=>{try{const o=await fsPack(r);return await fsTx('readwrite',s=>s.put(o)).then(()=>true)}catch(e){dbg('idb put failed',e);return false}};
const fsGet=id=>fsTx('readonly',s=>s.get(id)).then(fsUnpack).catch(()=>null);
const fsDel=id=>fsTx('readwrite',s=>s.delete(id)).then(()=>true).catch(()=>false);
const fsAll=async pred=>{try{return ((await fsTx('readonly',s=>s.getAll()))||[]).map(fsUnpack).filter(pred)}catch(e){return null}};
let NOIDB=!!store.get('takeoff:noidb2');if(store.get('takeoff:idb')){NOIDB=true;store.set('takeoff:noidb2','1');store.set('takeoff:idb','');dbg('saving a plan copy crashed the tab; copies switched off')}
async function fsKeepPlan(f){if(NOIDB)return;await new Promise(r=>setTimeout(r,5000));if(NOIDB)return;dbg('idb: save start');store.set('takeoff:idb','1');try{await fsKeepPlan0(f)}finally{dbg('idb: save done');setTimeout(()=>store.set('takeoff:idb',''),6000)}}
async function fsKeepPlan0(f){const l=await fsAll(r=>r.kind==='plan'&&r.pid===PRJ.cur&&r.name===f.name&&r.size===f.size);if(l===null||l.length)return;await fsPut({id:uid()+uid(),pid:PRJ.cur,kind:'plan',name:f.name,size:f.size,type:f.type,blob:f,t:Date.now()})}
/* downloads */
let DL=null;
(async()=>{try{if(window.claude&&claude.use)DL=await claude.use('downloads')}catch(e){DL=null}dlSync()})();
function dlSync(){['dDl','muPng'].forEach(i=>{const b=$('#'+i);if(b)b.classList.toggle('hide',!DL)})}
async function dlSave(name,data){if(!DL)return false;try{await DL.save({filename:name,data});return true}catch(e){if(!e||e.code!=='declined')alert_(e&&(e.message||e.code)||'Could not save the file.');return false}}
function alert_(t){const m=$('#msg');if(m){m.textContent=t;m.classList.remove('hide')}}
function toCsv(tsv){return tsv.split('\n').map(l=>l.split('\t').map(c=>/[",\n]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c).join(',')).join('\r\n')}
async function pageBlob(k){k=k||2.5;if(!S.doc&&!S.img)return null;const bw=S.base.w,bh=S.base.h;let kk=k;while(bw*bh*kk*kk>16e6&&kk>1)kk-=.25;
 const c=document.createElement('canvas');c.width=Math.round(bw*kk);c.height=Math.round(bh*kk);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
 if(S.doc){const pg=await S.doc.getPage(S.page);await pg.render({canvasContext:g,viewport:pg.getViewport({scale:kk})}).promise}else g.drawImage(S.img,0,0,c.width,c.height);
 const sz=S.zoom,ow=ov.width,oh=ov.height,hv=S.hover,sel=MU.sel;MU.sel=null;S.hover=null;S.zoom=kk;muZ=sz;ov.width=c.width;ov.height=c.height;draw();muZ=null;g.drawImage(ov,0,0);S.zoom=sz;ov.width=ow;ov.height=oh;S.hover=hv;MU.sel=sel;draw();
 return new Promise(r=>c.toBlob(r,'image/png'))}
/* projects */
function prjLabel(){const b=$('#prjB');if(b)b.querySelector('span').textContent=prjCur().name}
function prjReset(){S.items=[];S.meas=[];S.zones=[];S.notes=[];S.marks=[];S.scales={};S.page=1;S.pages=0;S.pts=[];S.cal=[];S.doc=null;S.img=null;S.key=null;S.ovl={};S.cad={};S.item=null;S.hover=null;S.formName='';MU.sel=null;MU.d=null;
 $('#empty').classList.remove('hide');$('#stage').style.display='';if(typeof M!=='undefined')M.zone='all';hud.getContext('2d').clearRect(0,0,hud.width,hud.height);setTool('pan');$('#pg').textContent='–';scaleInfo();msg('Open a PDF or image drawing to begin.')}
function prjSwitch(id){if(id===PRJ.cur)return;pmSave();PRJ.cur=id;prjSave();prjAfter()}
function prjAfter(){prjReset();PM=pmBlank();pmLoad();setTimeout(()=>{if(window.psPhotos)psPhotos.phBoot()},300);PT='dash';PF={q:'',st:''};prjLabel();panel();if(!$('#pm').classList.contains('hide'))pmRender()}
function prjNew(name){const id='p'+uid();pmSave();PRJ.list.push({id,name});PRJ.cur=id;prjSave();prjAfter()}
async function prjDelete(id){const p=PRJ.list.find(x=>x.id===id);if(!p||PRJ.list.length<2)return;
 try{if(p.legacy)localStorage.removeItem('takeoff:pm');else{const del=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k===('takeoff:pm:'+id)||k.indexOf('takeoff:@'+id+':')===0)del.push(k)}del.forEach(k=>localStorage.removeItem(k))}}catch(e){}
 const fl=await fsAll(r=>r.pid===id);if(fl)for(const r of fl){if(r.kind==='filled')try{localStorage.removeItem('takeoff:form:'+r.id)}catch(e){}await fsDel(r.id)}
 PRJ.list=PRJ.list.filter(x=>x.id!==id);if(PRJ.cur===id){PRJ.cur=PRJ.list[0].id;prjSave();prjAfter()}else prjSave()}
function askName(title,val,ok){const d=$('#pmDlg');d.innerHTML='<h2 style="margin:0 0 8px">'+esc(title)+'</h2><input id="anIn" style="width:100%;font-size:16px" value="'+esc(val||'')+'"><div class="bar" style="padding:10px 0 0;border:0;background:none"><span class="sp"></span><button id="anC">Cancel</button><button id="anOk" class="on">OK</button></div>';d.showModal();
 const go=()=>{const v=$('#anIn').value.trim();if(!v)return;d.close();ok(v)};$('#anOk').onclick=go;$('#anC').onclick=()=>d.close();$('#anIn').onkeydown=e=>{if(e.key==='Enter')go()};setTimeout(()=>{$('#anIn').focus();$('#anIn').select()},50)}
function prjDlg(){const d=$('#prjDlg'),cC=window.psCo&&window.PSYNC&&PSYNC.co.get(),cB=!!cC&&PSYNC.co.boss(),cO=!!cC&&cC.role==='owner';
 d.innerHTML='<h2 style="margin:0 0 4px">Projects</h2><div class="sub" style="margin-bottom:8px">Each project keeps its own plans, takeoffs, markups and every Project tab. Assemblies, parts and company forms are shared.</div><div style="max-height:46vh;overflow:auto">'+
  PRJ.list.map(p=>'<div class="pmr prow'+(p.id===PRJ.cur?' cur':'')+'" data-pid="'+p.id+'"><span class="grow"><span class="nm">'+esc(p.name)+(p.co?'<span class="prjCo">Company</span>':'')+'</span><span class="sub">'+(p.moved?'Moved to company · ':'')+(p.id===PRJ.cur?'Open now':'Tap to open')+'</span></span>'+(!p.co||cB?'<button data-pa="ren">Rename</button>':'')+(cB&&!p.co&&!p.moved?'<button data-pa="mv">Move to company</button>':'')+(PRJ.list.length>1&&(!p.co||cO)?'<button data-pa="del" class="danger">Delete</button>':'')+'</div>').join('')+
  '</div><div id="prjM" class="sub" style="margin-top:6px"></div><div class="form" style="margin-top:10px"><input id="prjNew" class="full" placeholder="New project name"><button id="prjAdd" class="full on">Create project</button>'+(cB?'<button id="prjCoAdd" class="full">Create company project</button>':'')+'</div><div class="bar" style="padding:10px 0 0;border:0;background:none"><span class="sp"></span><button id="prjClose">Close</button></div>';
 if(!d.open)d.showModal()}
$('#prjDlg').addEventListener('click',e=>{const d=$('#prjDlg'),t=e.target;
 if(t.id==='prjClose'){d.close();return}
 if(t.id==='prjAdd'){const v=$('#prjNew').value.trim();if(v){d.close();prjNew(v)}return}
 if(t.id==='prjCoAdd'){const v=$('#prjNew').value.trim();if(!v){$('#prjM').textContent='Type the project name first.';return}d.close();psCo.newProject(v);return}
 const a=t.closest('[data-pa]'),row=t.closest('[data-pid]');if(!row)return;const id=row.dataset.pid;
 if(a&&a.dataset.pa==='ren'){const p=PRJ.list.find(x=>x.id===id);askName('Rename project',p.name,v=>{p.name=v;if(p.co&&window.psCo)psCo.rename(id,v);if(id===PRJ.cur){PM.proj.name=v;pmSave()}prjSave();prjLabel();prjDlg()});return}
 if(a&&a.dataset.pa==='mv'){if(!a.dataset.s){a.dataset.s=1;a.textContent='Tap again to move';$('#prjM').textContent='This copies the project, its plans and photos into the company. Your own copy stays until you delete it.';return}
  a.disabled=true;a.textContent='Moving…';psCo.move(id,(t,bad)=>{const m=$('#prjM');if(m){m.textContent=t;m.style.color=bad?'var(--warn)':''}}).then(()=>{const m=$('#prjM'),x=m&&m.textContent;prjDlg();const n=$('#prjM');if(n&&x)n.textContent=x});return}
 if(a&&a.dataset.pa==='del'){const p=PRJ.list.find(x=>x.id===id);if(a.dataset.s){a.textContent='Deleting…';(p&&p.co&&window.psCo?psCo.removeProject(id):Promise.resolve(true)).then(ok=>ok?prjDelete(id):0).then(prjDlg)}else{a.dataset.s=1;a.textContent=p&&p.co?'Tap again: deletes it for everyone':'Tap again to delete'}return}
 d.close();prjSwitch(id)});
$('#prjB').onclick=prjDlg;prjLabel();
/* opening a drawing */
const PDFFONTS='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/';
/* pdf.js: newest first (4.10.38, ES module), then the older 3.11.174 if a device cannot load it */
const PDFSRC=[{b:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/',m:'pdf.min.mjs',w:'pdf.worker.min.mjs',mod:1},{b:'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/',m:'pdf.min.mjs',w:'pdf.worker.min.mjs',mod:1},{b:'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/',m:'pdf.min.js',w:'pdf.worker.min.js'},{b:'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/',m:'pdf.min.js',w:'pdf.worker.min.js'}].concat(window.psDesk||window.NL_OS?[{b:'/pdfjs/',m:'pdf.min.js',w:'pdf.worker.min.js'}]:[]);
const PDFCDN=PDFSRC;
function pdfWorker(){const s=PDFSRC[PDFSRC.cur||0];return s.b+s.w}
function ensurePdf(){if(window.pdfjsLib&&pdfjsLib.getDocument){if(!pdfjsLib.GlobalWorkerOptions.workerSrc)pdfjsLib.GlobalWorkerOptions.workerSrc=pdfWorker();return Promise.resolve()}
  if(ensurePdf.p)return ensurePdf.p;
  const load=async i=>{if(i>=PDFSRC.length)throw new Error('PDF library did not load. Check your connection and try again.');const s=PDFSRC[i];
    try{if(s.mod){window.pdfjsLib=await import(s.b+s.m)}else{await new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=s.b+s.m;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})}
      if(!window.pdfjsLib||!pdfjsLib.getDocument)throw new Error('no pdfjsLib');PDFSRC.cur=i;pdfjsLib.GlobalWorkerOptions.workerSrc=s.b+s.w;dbg('pdf.js',pdfjsLib.version||'','from',s.b)}
    catch(err){dbg('pdf.js failed from',s.b,err&&err.message);try{window.pdfjsLib=undefined}catch(x){}return load(i+1)}};
  return ensurePdf.p=load(0).catch(err=>{ensurePdf.p=null;throw err})}
setTimeout(()=>ensurePdf().catch(()=>{}),50)
async function openDrawing(f,o){o=o||{};if(!f)return;dbg('open',f.name,'type='+f.type,'size='+f.size,'pdfjsLib='+!!window.pdfjsLib);
  S.key=o.key||drawKey(f.name,f.size);S.file=f;if(window.psPF)psPF.clear();if(window.psPV)psPV.show(S.key,1);S.formName=o.label||'';S.items=[];S.meas=[];S.zones=[];S.notes=[];S.marks=[];S.scales={};S.page=1;S.pts=[];S.cal=[];S.doc=null;S.img=null;
  try{
    if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){
      await ensurePdf();dbg('pdf lib ready, worker',pdfjsLib.GlobalWorkerOptions.workerSrc);const buf=new Uint8Array(await f.arrayBuffer());dbg('read bytes',buf.length);
      try{S.doc=await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:buf.slice(),disableFontFace:true,isOffscreenCanvasSupported:false,isImageDecoderSupported:false,useSystemFonts:false}).promise}
      catch(e1){dbg('getDocument failed',e1);try{const wt=await (await fetch(pdfWorker())).text();pdfjsLib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([wt],{type:'text/javascript'}));S.doc=await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:buf.slice()}).promise}
        catch(e2){dbg('worker blob retry failed',e2);try{S.doc=await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:buf.slice(),disableWorker:true}).promise}catch(e3){dbg('no-worker retry failed',e3);throw new Error('Could not open this PDF ('+((e1&&e1.message)||e1)+'). Try again, or export it as an image.')}}}
      S.pages=S.doc.numPages;dbg('pdf opened, pages',S.pages);
    }else{
      const url=URL.createObjectURL(f);const im=new Image();await new Promise((res,rej)=>{im.onload=res;im.onerror=()=>rej(new Error('Could not read that image.'));im.src=url});S.img=im;S.pages=1;
    }
  }catch(err){dbg('OPEN FAILED',err);msg(err.message+' <a href="#" data-log style="text-decoration:underline">Show log</a>',true);return}
  load();$('#empty').classList.add('hide');$('#stage').style.display='block';
  try{await fit()}catch(err){dbg('FIT FAILED',err);msg('Could not size the page: '+err.message+' <a href="#" data-log style="text-decoration:underline">Show log</a>',true);return}
  setTool('pan');renderAll();dbg('drawing shown, base',S.base.w+'x'+S.base.h);
  if(!o.key&&!o.noStore)fsKeepPlan(f);if(!o.key&&!o.fromCloud)cloudKeep(f);
  msg(o.msg||(S.items.length?'Restored your saved takeoff for this file.':'Set the scale, then add an item to start measuring.'));
}
{const fi=$('#file');let busy=false;const go=async e=>{const n=e.target.files?e.target.files.length:-1;dbg('file input',e.type,'files='+n,n>0?e.target.files[0].name:'');if(busy||!(n>0))return;busy=true;const f=e.target.files[0];try{await openDrawing(f)}catch(err){dbg('openDrawing threw',err);msg('Could not open: '+err.message+' <a href="#" data-log style="text-decoration:underline">Show log</a>',true)}finally{busy=false;try{e.target.value=''}catch(x){}}};
fi.addEventListener('change',go);fi.addEventListener('input',go);fi.addEventListener('cancel',()=>dbg('file picker cancelled'))}

/* ---------- project management ---------- */
const pmBlank=()=>({proj:{name:prjCur().name,no:'',addr:'',gc:'',owner:''},seq:{},dir:[],task:[],rfi:[],sub:[],draw:[],punch:[],insp:[],chk:[],safety:[],co:[],tm:[],deliv:[],close:[],sched:[],meet:[],log:[],time:[],photos:[]});
let PM=pmBlank(),PT='dash',PF={q:'',st:''};
function pmLoad(){try{const d=JSON.parse(store.get(pmKey())||'null');if(d&&typeof d==='object')PM=Object.assign(PM,d)}catch(e){}}
let pmOk=true;
function pmSave(){try{localStorage.setItem(pmKey(),JSON.stringify(PM));pmOk=true}catch(e){pmOk=false}const w=$('#pmWarn');if(w)w.classList.toggle('hide',pmOk);return pmOk}
const dstr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dstr(new Date());
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return dstr(d)};
const dayNum=s=>Math.round(new Date(s+'T12:00:00').getTime()/864e5);
const F=(k,l,t,o,full)=>({k,l,t:t||'text',o,full});
const CHK_TPL={'Rough-in':['Boxes set at the correct height and plumb','Conduit supported and secured to code spacing','Bushings and connectors tight','Wire pulled, labeled and tails left','Equipment grounding verified','Firestopping at every penetration','Rough-in inspection requested','Ready to close walls'],
 'Panel installation':['Panel mounted level and secure','Working clearance kept clear','Directory filled out','Breakers installed and torqued to spec','Neutral and ground bars landed correctly','Feeder and branch circuits labeled','Equipment labels and placards installed','Insulation resistance test recorded'],
 'Pre-energization':['All terminations torqued','Insulation resistance tests complete','Phase rotation verified','Covers and trim installed','Grounding continuity verified','Panel schedules complete','Loads isolated as required','Owner and GC notified'],
 'Final and closeout':['All devices installed with plates','All circuits tested and labeled','GFCI and AFCI devices tested','Lighting controls programmed','Fire alarm tested and signed off','Equipment labels complete','Punch list closed','As-builts turned in']};
const PMT={
 task:{n:'Tasks',one:'Task',pre:'TSK',st:[['To do','n'],['In progress','w'],['Blocked','b'],['Done','g']],def:'To do',done:['Done'],title:'title',who:'who',due:'due',
  f:[F('title','Task','text',0,1),F('who','Assigned to','who'),F('due','Due','date'),F('pri','Priority','sel',['Low','Medium','High']),F('loc','Area / room','loc'),F('notes','Notes','area',0,1)]},
 sched:{n:'Schedule',one:'Activity',pre:'ACT',st:[['Not started','n'],['In progress','w'],['Delayed','b'],['Complete','g']],def:'Not started',done:['Complete'],title:'title',who:'who',due:'finish',sortd:'start',asc:1,
  f:[F('title','Activity','text',0,1),F('start','Start','date'),F('finish','Finish','date'),F('who','Crew / foreman','who'),F('pct','Percent complete','num'),F('loc','Area / room','loc'),F('notes','Notes','area',0,1)]},
 log:{n:'Daily log',one:'Daily log',pre:'LOG',st:null,title:'date',who:'',due:'',sortd:'date',
  f:[F('date','Date','date'),F('wx','Weather'),F('crew','Workers on site','num'),F('hrs','Total hours','num'),F('work','Work performed','area',0,1),F('delay','Delays / issues','area',0,1),F('deliv','Deliveries','area',0,1),F('vis','Visitors / inspectors','area',0,1),F('safe','Safety notes','area',0,1)]},
 time:{n:'Timesheets',one:'Time entry',pre:'TIM',st:null,title:'who',who:'',due:'',sortd:'date',
  f:[F('date','Date','date'),F('who','Worker','who'),F('reg','Regular hours','num'),F('ot','Overtime hours','num'),F('loc','Area / task','loc'),F('notes','Notes','area',0,1)]},
 punch:{n:'Punch list',one:'Punch item',pre:'PL',st:[['Open','w'],['Ready to review','n'],['Closed','g']],def:'Open',done:['Closed'],title:'title',who:'who',due:'due',
  f:[F('title','What needs fixing','text',0,1),F('loc','Location / room','loc'),F('who','Assigned to','who'),F('due','Due','date'),F('pri','Priority','sel',['Low','Medium','High']),F('trade','Trade'),F('notes','Notes','area',0,1)]},
 insp:{n:'Inspections',one:'Inspection',pre:'INS',st:[['Scheduled','n'],['Passed','g'],['Partial','w'],['Failed','b']],def:'Scheduled',done:['Passed','Failed','Partial'],title:'title',who:'who',due:'date',sortd:'date',
  f:[F('title','Inspection','text',0,1),F('kind','Type','sel',['Rough-in','Underground','Above ceiling','Service / meter','Fire alarm','Final','Other']),F('date','Date','date'),F('who','Inspector','who'),F('loc','Area / location','loc'),F('notes','Results / corrections','area',0,1)]},
 chk:{n:'Checklists',one:'Checklist',pre:'CHK',st:[['Open','w'],['Complete','g']],def:'Open',done:['Complete'],title:'title',who:'who',due:'',
  f:[F('title','Checklist name','text',0,1),F('tpl','Start from','sel',['Blank'].concat(Object.keys(CHK_TPL))),F('loc','Area / equipment','loc'),F('who','Checked by','who'),F('date','Date','date'),F('items','Items','checks',0,1)]},
 safety:{n:'Safety',one:'Safety report',pre:'SAF',st:[['Open','w'],['Corrected','g'],['Closed','n']],def:'Open',done:['Corrected','Closed'],title:'title',who:'who',due:'due',
  f:[F('title','What happened / was seen','text',0,1),F('kind','Type','sel',['Observation','Hazard','Near miss','Incident','Toolbox talk','Corrective action']),F('sev','Severity','sel',['Low','Medium','High']),F('date','Date','date'),F('loc','Location','loc'),F('who','Reported by','who'),F('due','Fix by','date'),F('act','Action taken / needed','area',0,1)]},
 rfi:{n:'RFIs',one:'RFI',pre:'RFI',st:[['Draft','n'],['Open','w'],['Answered','g'],['Closed','n']],def:'Open',done:['Closed'],title:'subject',who:'to',due:'due',
  f:[F('subject','Subject','text',0,1),F('to','Assigned to','who'),F('due','Response due','date'),F('ref','Drawing / spec reference'),F('from','Submitted by','who'),F('question','Question','area',0,1),F('answer','Answer','area',0,1),F('cost','Cost impact','sel',['None','Yes','TBD']),F('sched','Schedule impact','sel',['None','Yes','TBD'])]},
 sub:{n:'Submittals',one:'Submittal',pre:'SUB',st:[['Pending','n'],['Submitted','w'],['Approved','g'],['Approved as noted','g'],['Revise and resubmit','b'],['Rejected','b']],def:'Pending',done:['Approved','Approved as noted','Rejected'],title:'title',who:'who',due:'req',
  f:[F('title','Title','text',0,1),F('spec','Spec section'),F('kind','Type','sel',['Product data','Shop drawing','Sample','O&M manual','Certificate','Other']),F('who','Responsible','who'),F('req','Required by','date'),F('sent','Date submitted','date'),F('back','Date returned','date'),F('notes','Notes','area',0,1)]},
 draw:{n:'Drawings',one:'Drawing',pre:'DWG',st:[['Current','g'],['Pending','w'],['Superseded','n']],def:'Current',done:['Superseded'],title:'title',who:'',due:'',sortd:'sheet',asc:1,tl:r=>(r.sheet?r.sheet+'  ':'')+(r.title||''),
  f:[F('sheet','Sheet number'),F('title','Sheet title','text'),F('disc','Discipline','sel',['Electrical','Architectural','Mechanical','Plumbing','Fire protection','Structural','Civil','Other']),F('rev','Revision'),F('rdate','Revision date','date'),F('recv','Date received','date'),F('notes','Notes','area',0,1)]},
 meet:{n:'Meetings',one:'Meeting',pre:'MTG',st:null,title:'title',who:'',due:'',sortd:'date',
  f:[F('title','Meeting','text',0,1),F('date','Date','date'),F('kind','Type','sel',['Coordination','Foreman','Safety / toolbox','Pre-construction','Owner meeting','Other']),F('att','Attendees','area',0,1),F('agenda','Agenda','area',0,1),F('min','Minutes / notes','area',0,1),F('act','Action items (who, what, when)','area',0,1)]},
 co:{n:'Change requests',one:'Change request',pre:'CR',st:[['Open','w'],['Pending approval','n'],['Approved','g'],['Rejected','b'],['Void','n']],def:'Open',done:['Approved','Rejected','Void'],title:'title',who:'who',due:'',
  f:[F('title','Title','text',0,1),F('why','Reason','sel',['Owner request','Design change','Field condition','Code requirement','Unforeseen','Other']),F('who','Raised by','who'),F('date','Date','date'),F('hrs','Extra labor hours','num'),F('amt','Est. amount','num'),F('ref','Linked RFI / drawing'),F('desc','Description of change','area',0,1)]},
 tm:{n:'T&M tickets',one:'T&M ticket',pre:'TM',st:[['Draft','n'],['Submitted','w'],['Signed','g'],['Billed','n']],def:'Draft',done:['Signed','Billed'],title:'title',who:'who',due:'',
  f:[F('title','Work description','text',0,1),F('date','Date','date'),F('who','Foreman','who'),F('loc','Area','loc'),F('ref','Linked change request / RFI'),F('hrs','Labor hours','num'),F('men','Number of workers','num'),F('mat','Materials used','area',0,1),F('eq','Equipment used','area',0,1),F('sign','Signed by (name)')]},
 deliv:{n:'Deliveries',one:'Delivery',pre:'DEL',st:[['To order','n'],['Ordered','w'],['Shipped','w'],['Backordered','b'],['Delivered','g']],def:'To order',done:['Delivered'],title:'title',who:'who',due:'eta',
  f:[F('title','Item / material','text',0,1),F('who','Vendor','who'),F('po','PO / order number'),F('qty','Quantity'),F('items','Items to check off when they arrive','checks'),F('ord','Date ordered','date'),F('eta','Expected delivery','date'),F('loc','Deliver to','loc'),F('notes','Notes','area',0,1)]},
 close:{n:'Closeout',one:'Closeout item',pre:'CLO',st:[['Not started','n'],['In progress','w'],['Submitted','w'],['Accepted','g']],def:'Not started',done:['Accepted'],title:'title',who:'who',due:'due',
  f:[F('title','Item','text',0,1),F('kind','Type','sel',['As-builts','O&M manuals','Warranty','Test reports','Attic stock','Owner training','Permit sign-off','Lien waiver','Other']),F('who','Responsible','who'),F('due','Due','date'),F('notes','Notes','area',0,1)]},
 dir:{n:'Directory',one:'Contact',pre:'',st:null,title:'name',who:'',due:'',nonum:1,
  f:[F('name','Name','text'),F('co','Company'),F('role','Role / trade'),F('ph','Phone','tel'),F('em','Email','email'),F('notes','Notes','area',0,1)]}
};
const PMG=[['Documents',['plans','forms','panels','r3']],['Field',['task','sched','look','log','dr','time','punch','insp','chk','safety','photos']],['Coordination',['rfi','sub','draw','meet','dir']],['Commercial',['gcr','bva','co','tm','deliv','close']],['Tools',['calc']]];
const pmTone={n:'chip',w:'chip w',g:'chip g',b:'chip b'};
const isDone=(k,r)=>{const T=PMT[k];return T.st?T.done.includes(r.status):false};
const isOver=(k,r)=>{const T=PMT[k];if(!T.st||isDone(k,r))return false;const d=T.due&&r[T.due];return !!d&&d<today()};
function pmCount(k){const l=PM[k]||[];const T=PMT[k];const open=T&&T.st?l.filter(r=>!isDone(k,r)).length:l.length;return{open,over:T&&T.st?l.filter(r=>isOver(k,r)).length:0,all:l.length}}
const NAV_IC={dr:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7M9 8h3',r3:'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',gcr:'M6 3h9l4 4v14H6zM14 3v5h5M9 17v-3M12 17v-6M15 17v-4',look:'M3 5h18v15H3zM3 10h18M8 3v4M16 3v4M7 14h3M12 14h3M7 17h3',bva:'M4 20V10M10 20V4M16 20v-7M3 20h18',calc:'M6 3h12v18H6zM9 7h6M9 11h1M12 11h1M15 11h0M9 15h1M12 15h1M9 18h1M12 18h1M15 14v4',panels:'M5 3h14v18H5zM12 3v18M8 7h2M8 11h2M8 15h2M14 7h2M14 11h2M14 15h2',plans:'M4 5h16v14H4zM4 10h16M9 10v9',forms:'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5',dash:'M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-5H4zM14 9h6V4h-6z',task:'M5 12l4 4 10-10',sched:'M4 6h10M4 12h14M4 18h8',log:'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',time:'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',punch:'M5 4v16M5 5h12l-2 4 2 4H5',insp:'M9 11l3 3 8-8M4 4h10v4M4 8v12h14v-6',chk:'M4 6l2 2 3-3M4 14l2 2 3-3M12 7h8M12 15h8',safety:'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 8v5M12 16h.01',photos:'M4 7h4l2-2h4l2 2h4v12H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',rfi:'M12 17h.01M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M4 4h16v12H9l-5 4z',sub:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',draw:'M3 5h18v14H3zM3 9h18M9 9v10',meet:'M4 20v-2a4 4 0 0 1 4-4h2M16 20v-2a4 4 0 0 0-4-4M9 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM15 10a3 3 0 1 0 0-6',dir:'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9a2 2 0 1 0 4 0 2 2 0 0 0-4 0zM8 15c1-2 5-2 6 0',co:'M4 12a8 8 0 0 1 14-5l2-2v6h-6l2-2a5 5 0 1 0 1 5',tm:'M4 6h16v12H4zM8 10h8M8 14h5',deliv:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',close:'M5 4h14v16H5zM9 12l2 2 4-4'};
function pmTabs(){const nm=k=>k==='dash'?'Overview':k==='photos'?'Photos':k==='plans'?'Plan sets':k==='forms'?'Forms':k==='panels'?'Panel schedules':k==='calc'?'Field calculators':k==='bva'?'Budget vs actual':k==='look'?'Crew lookahead':k==='gcr'?'Weekly GC report':k==='r3'?'3D room layout':k==='dr'?'Daily report':PMT[k].n;
 const btn=k=>{const c=k==='dash'||k==='photos'||k==='plans'||k==='forms'||k==='panels'||k==='calc'||k==='bva'||k==='look'||k==='gcr'||k==='r3'||k==='dr'?null:pmCount(k);const bd=k==='photos'?(PM.photos.length?'<i>'+PM.photos.length+'</i>':''):c&&c.open?'<i'+(c.over?' class="red"':'')+'>'+c.open+'</i>':'';return '<button data-pt="'+k+'" class="'+(PT===k?'on':'')+'"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+NAV_IC[k]+'"/></svg><span>'+nm(k)+'</span>'+bd+'</button>'};
 return '<nav class="pmtabs">'+btn('dash')+PMG.map(([g,ks])=>'<span class="pgl">'+g+'</span>'+ks.map(btn).join('')).join('')+'</nav>'}
function pmNames(){return [...new Set(PM.dir.map(d=>d.name).filter(Boolean))]}
function pmRender(){if(window.psField&&psField()&&['gcr','bva','panels','r3'].includes(PT))PT='dash';const el=$('#pm');let h='<div class="pmwrap">'+pmTabs()+'<div class="pmmain"><div id="pmWarn" class="warn'+(pmOk?' hide':'')+'">Browser storage is full, so the last change was not saved. Export what you need and delete old photos.</div>';
 if(PT==='dash')h+=pmDash();else if(PT==='photos')h+=pmPhotos();else if(PT==='plans')h+=pmPlans();else if(PT==='forms')h+=pmForms();else if(PT==='panels')h+=pnHtml();else if(PT==='calc')h+=fcHtml();else if(PT==='bva')h+=bvHtml();else if(PT==='look')h+=lkHtml();else if(PT==='gcr')h+=grHtml();else if(PT==='r3')h+=(window.r3Html?r3Html():'');else if(PT==='dr')h+=(window.drHtml?drHtml():'');else h+=pmList(PT);
 el.innerHTML=h+'</div></div><datalist id="dlWho">'+pmNames().map(n=>'<option value="'+esc(n)+'">').join('')+'</datalist><datalist id="dlLoc">'+(typeof rooms==='function'?rooms().map(z=>'<option value="'+esc(z.name)+'">').join(''):'')+'</datalist>';if(PT==='plans')pmPlansFill();else if(PT==='forms')pmFormsFill();else if(PT==='calc')fcRes()}
function pmDash(){const p=PM.proj;
 let h='<div class="card"><h2>Project</h2><div class="form">'+[['name','Project name'],['no','Job number'],['addr','Address'],['gc','General contractor'],['owner','Owner']].map(([k,l])=>'<label class="sub">'+l+'<input data-pj="'+k+'" value="'+esc(p[k]||'')+'"></label>').join('')+'</div></div>';
 h+='<div class="qadd"><span class="sub">Quick add</span>'+[['task','Task'],['punch','Punch item'],['rfi','RFI'],['tm','T&M ticket'],['safety','Safety report'],['deliv','Delivery']].map(([k,l])=>'<button data-pnew="'+k+'">+ '+l+'</button>').join('')+'<button data-plog="1">+ Today’s log</button></div>';
 const tiles=['task','rfi','sub','punch','insp','safety','deliv','co','tm','close','chk','sched'];
 h+='<div class="pmgrid">'+tiles.map(k=>{const c=pmCount(k);return '<button class="pmstat" data-pt="'+k+'"><b>'+c.open+'</b><span>'+PMT[k].n+'</span>'+(c.over?'<em>'+c.over+' overdue</em>':'<em class="ok">'+c.all+' total</em>')+'</button>'}).join('')+
  '<button class="pmstat" data-go="take"><b>'+S.notes.filter(n=>!n.done).length+'</b><span>Plan notes</span><em class="ok">open on drawings</em></button></div>';
 const od=[],soon=[],t0=today(),t7=addDays(t0,7);
 Object.keys(PMT).forEach(k=>{const T=PMT[k];if(!T.st||!T.due)return;PM[k].forEach(r=>{if(isDone(k,r))return;const d=r[T.due];if(!d)return;if(d<t0)od.push([k,r,d]);else if(d<=t7)soon.push([k,r,d])})});
 const byD=(a,b)=>a[2].localeCompare(b[2]);
 h+='<div class="pm2"><div class="card"><h2>Overdue</h2>'+(od.length?od.sort(byD).map(([k,r])=>pmRow(k,r,1)).join(''):'<div class="sub">Nothing is overdue.</div>')+'</div>';
 h+='<div class="card"><h2>Due in the next 7 days</h2>'+(soon.length?soon.sort(byD).map(([k,r])=>pmRow(k,r,1)).join(''):'<div class="sub">Nothing due this week.</div>')+'</div></div>';
 h+=pmLook();return h+'<div class="about"><button data-acct>Account and sync</button> <button data-tour>App tour</button> <button data-news>What&rsquo;s new</button> <button data-colors>App colors</button> <button data-log>Diagnostic log</button> <button data-crash>Problems and crash reports</button> <button data-about>About and updates</button> <button data-mode>Mode</button></div>'}
function pmLook(){const t0=today(),d0=new Date(t0+'T12:00:00'),mon=addDays(t0,-((d0.getDay()+6)%7)),end=addDays(mon,20),n0=dayNum(mon);
 const l=PM.sched.filter(r=>r.start&&(r.finish||r.start)&&!isDone('sched',r)&&(r.finish||r.start)>=mon&&r.start<=end).sort((a,b)=>a.start.localeCompare(b.start));
 let h='<div class="card"><h2>3-week look-ahead</h2><div class="la"><div class="lah"><span class="lal"></span><div class="lat">'+[0,1,2].map(i=>'<b>Week of '+addDays(mon,i*7).slice(5)+'</b>').join('')+'</div></div>';
 h+=l.length?l.map(r=>{const s=Math.max(dayNum(r.start)-n0,0),e=Math.min(dayNum(r.finish||r.start)-n0,20),tone=(PMT.sched.st.find(x=>x[0]===r.status)||[0,'n'])[1];
  return '<div class="lar" data-k="sched" data-id="'+r.id+'"><span class="lal">'+esc(r.title||'')+'<small>'+esc(r.who||'')+'</small></span><div class="lat"><i class="t'+tone+'" style="left:'+(s/21*100)+'%;width:'+((e-s+1)/21*100)+'%"><u style="width:'+Math.min(100,+r.pct||0)+'%"></u></i></div></div>'}).join(''):'<div class="sub" style="padding:8px 0">Add schedule activities with start and finish dates and they will show here.</div>';
 return h+'</div></div>'}
function pmRow(k,r,showTool){const T=PMT[k];const st=T.st?'<span class="'+(pmTone[(T.st.find(s=>s[0]===r.status)||[0,'n'])[1]])+'">'+esc(r.status||'')+'</span>':'';
 const no=T.nonum?'':'<span class="pno">'+T.pre+'-'+String(r.no||0).padStart(3,'0')+'</span>';
 let ttl=T.tl?T.tl(r):(r[T.title]||'(untitled)');if(k==='log')ttl=r.date+(r.wx?' · '+r.wx:'');if(k==='time')ttl=(r.who||'(no name)')+' · '+r.date;if(k==='dir')ttl=r.name||'(no name)';
 const bits=[];if(k==='dir'){[r.co,r.role,r.ph].forEach(x=>x&&bits.push(x))}else{if(showTool)bits.push(T.n);if(T.who&&r[T.who])bits.push(r[T.who]);if(r.loc)bits.push(r.loc);
  if(k==='sched'){if(r.start)bits.push(r.start+' to '+(r.finish||'?'));if(r.pct)bits.push(r.pct+'%')}
  else{const dk=T.due||(k==='meet'||k==='time'||k==='tm'?'date':'');if(dk&&r[dk])bits.push((k==='insp'||dk==='date'?'':'due ')+r[dk]);else if(T.sortd&&r[T.sortd]&&!bits.length)bits.push(r[T.sortd])}
  if(k==='log'){if(r.crew)bits.push(r.crew+' workers');if(r.hrs)bits.push(r.hrs+' hrs')}
  if(k==='time'){const h=(+r.reg||0)+(+r.ot||0);if(h)bits.push(h+' hrs')}
  if(k==='chk'){const it=r.items||[];if(it.length)bits.push(it.filter(x=>x.d).length+' of '+it.length+' done')}}
 return '<div class="pmr'+(isOver(k,r)?' over':'')+'" data-k="'+k+'" data-id="'+r.id+'">'+no+'<span class="grow"><span class="nm">'+esc(ttl)+'</span><span class="sub">'+esc(bits.join('  ·  '))+'</span></span>'+st+'</div>'}
function pmFiltered(k){const T=PMT[k];let l=PM[k].slice();const q=PF.q.toLowerCase();if(q)l=l.filter(r=>JSON.stringify(r).toLowerCase().includes(q));
 if(PF.st==='__open')l=l.filter(r=>!isDone(k,r));else if(PF.st==='__over')l=l.filter(r=>isOver(k,r));else if(PF.st)l=l.filter(r=>r.status===PF.st);
 if(T.sortd){const s=T.asc?1:-1;l.sort((a,b)=>s*String(a[T.sortd]||'').localeCompare(String(b[T.sortd]||''),'en',{numeric:true}))}else if(T.nonum)l.sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));else l.sort((a,b)=>(b.no||0)-(a.no||0));return l}
function pmList(k){const T=PMT[k];const l=pmFiltered(k);
 let h='<div class="card"><div class="pmhead"><h2>'+T.n+'</h2><span class="sp"></span>'+(k==='sub'?'<button data-spopen>From spec book</button>':'')+(k==='close'?'<button data-cpopen>Closeout package</button>':'')+'<button data-pexp="'+k+'">Copy to Excel</button><button class="on" data-pnew="'+k+'">+ New '+(/^[A-Z]{2,}/.test(T.one)||/^T&M/.test(T.one)?T.one:T.one.toLowerCase())+'</button></div>'+
  '<div class="pmfil"><input id="pmQ" placeholder="Search" value="'+esc(PF.q)+'">'+(T.st?'<select id="pmS"><option value="">All</option><option value="__open"'+(PF.st==='__open'?' selected':'')+'>Open items</option><option value="__over"'+(PF.st==='__over'?' selected':'')+'>Overdue</option>'+T.st.map(s=>'<option'+(PF.st===s[0]?' selected':'')+'>'+s[0]+'</option>').join('')+'</select>':'')+'</div>';
 h+=l.length?l.map(r=>pmRow(k,r)).join(''):'<div class="sub" style="padding:14px 4px">'+(PM[k].length?'Nothing matches.':'No '+(/^[A-Z]{2,}|^T&M/.test(T.n)?T.n:T.n.toLowerCase())+' yet. Tap “+ New” to add one.')+'</div>';return h+'</div>'}
function pmCkHtml(items){return (items.length?items.map((x,i)=>'<label class="ckr"><input type="checkbox" data-ci="'+i+'"'+(x.d?' checked':'')+'><span>'+esc(x.t)+'</span><button type="button" class="x" data-cx="'+i+'" aria-label="Remove">×</button></label>').join(''):'<div class="sub">No items yet.</div>')+'<div class="ckadd"><input id="ckNew" placeholder="Add an item"><button type="button" id="ckAdd">Add</button></div>'}
function pmField(f,v){const a='data-f="'+f.k+'"';v=v==null?'':v;let c;
 if(f.t==='checks')return '<div class="full"><span class="sub">'+f.l+'</span><div id="pmCk" class="ck"></div></div>';
 if(f.t==='area')c='<textarea '+a+' rows="3">'+esc(v)+'</textarea>';
 else if(f.t==='sel')c='<select '+a+'>'+f.o.map(o=>'<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>').join('')+'</select>';
 else if(f.t==='who'||f.t==='loc')c='<input '+a+' list="'+(f.t==='who'?'dlWho':'dlLoc')+'" value="'+esc(v)+'">';
 else if(f.t==='num')c='<input '+a+' type="number" step="any" inputmode="decimal" value="'+esc(v)+'">';
 else c='<input '+a+' type="'+(f.t==='date'?'date':f.t==='tel'?'tel':f.t==='email'?'email':'text')+'" value="'+esc(v)+'">';
 return '<label class="sub'+(f.full?' full':'')+'">'+f.l+c+'</label>'}
let pmCur=null;
function pmEdit(k,id,pre){const T=PMT[k];let r=id?PM[k].find(x=>x.id===id):null;const nw=!r;
 if(!r){r={id:uid()};if(T.st)r.status=T.def;T.f.forEach(f=>{if(f.t==='date'&&f.k==='date')r[f.k]=today();if(f.t==='sel'&&!r[f.k])r[f.k]=f.o[0]});if(pre)Object.assign(r,pre)}
 pmCur={k,r,nw,items:(r.items||[]).map(x=>({t:x.t,d:!!x.d}))};const d=$('#pmDlg');
 d.innerHTML='<h2 style="margin:0 0 8px">'+(nw?'New ':'')+T.one+(!nw&&!T.nonum?' '+T.pre+'-'+String(r.no||0).padStart(3,'0'):'')+'</h2><div class="form" style="max-height:62vh;overflow:auto">'+
  (T.st?'<label class="sub full">Status<select data-f="status">'+T.st.map(s=>'<option'+(s[0]===r.status?' selected':'')+'>'+s[0]+'</option>').join('')+'</select></label>':'')+T.f.map(f=>pmField(f,r[f.k])).join('')+'</div>'+
  (k==='tm'&&window.tmExtraHtml?tmExtraHtml(r):'')+(k==='rfi'&&window.rfiPinBar?rfiPinBar(r,nw):'')+'<div class="bar" style="padding:10px 0 0;border:0;background:none">'+(nw?'':'<button id="pmDel" class="danger">Delete</button>')+'<span class="sp"></span><button id="pmCancel">Cancel</button><button id="pmSaveB" class="on">Save</button></div>';
 d.showModal();
 const ck=$('#pmCk');if(ck){const draw=()=>{ck.innerHTML=pmCkHtml(pmCur.items)};draw();
  ck.onclick=e=>{const x=e.target.closest('[data-cx]');if(x){pmCur.items.splice(+x.dataset.cx,1);draw();return}if(e.target.id==='ckAdd'){const i=$('#ckNew');if(i.value.trim()){pmCur.items.push({t:i.value.trim(),d:false});draw();$('#ckNew').focus()}}};
  ck.onchange=e=>{const i=e.target.dataset.ci;if(i!==undefined)pmCur.items[+i].d=e.target.checked};
  ck.onkeydown=e=>{if(e.key==='Enter'&&e.target.id==='ckNew'){e.preventDefault();$('#ckAdd').click()}};
  const tp=d.querySelector('[data-f=tpl]');if(tp)tp.onchange=()=>{if(!pmCur.items.length&&CHK_TPL[tp.value]){pmCur.items=CHK_TPL[tp.value].map(t=>({t,d:false}));const ti=d.querySelector('[data-f=title]');if(!ti.value)ti.value=tp.value;draw()}}}
 $('#pmCancel').onclick=()=>d.close();
 if(!nw)$('#pmDel').onclick=()=>{if($('#pmDel').dataset.s){PM[k]=PM[k].filter(x=>x.id!==r.id);pmSave();d.close();pmRender()}else{$('#pmDel').dataset.s=1;$('#pmDel').textContent='Tap again to delete'}};
 $('#pmSaveB').onclick=()=>{d.querySelectorAll('[data-f]').forEach(el=>{r[el.dataset.f]=el.value.trim()});if(ck)r.items=pmCur.items;
  if(k==='chk'&&r.items&&r.items.length&&r.items.every(x=>x.d)&&r.status==='Open')r.status='Complete';if(k==='deliv'&&r.items&&r.items.length&&r.items.every(x=>x.d)&&r.status!=='Delivered')r.status='Delivered';
  if(nw){if(!T.nonum){PM.seq[k]=(PM.seq[k]||0)+1;r.no=PM.seq[k]}r.t=Date.now();PM[k].push(r)}pmSave();d.close();pmRender()}}
function pmExport(k){const T=PMT[k];const cols=(T.nonum?[]:['No.']).concat(T.st?['Status']:[],T.f.map(f=>f.l));
 const cl=v=>String(v==null?'':v).replace(/[\t\r\n]+/g,' ');
 const rows=pmFiltered(k).slice().map(r=>(T.nonum?[]:[T.pre+'-'+String(r.no||0).padStart(3,'0')]).concat(T.st?[r.status]:[],T.f.map(f=>f.t==='checks'?(r.items||[]).map(x=>(x.d?'[x] ':'[ ] ')+x.t).join('; '):r[f.k])).map(cl));
 openText(T.n+' export','Copy this text and paste it into a spreadsheet.',[cols].concat(rows).map(r=>r.join('\t')).join('\n'))}
function openText(t,sub,txt){dmode='text';$('#dDl').textContent='Download CSV';dlSync();['#dTsv','#dMat','#dJson'].forEach(b=>$(b).classList.remove('on'));$('#dLay').classList.add('hide');$('#dRestore').classList.add('hide');$('#dlgT').textContent=t;$('#dlgS').textContent=sub;$('#dlgTa').value=txt;$('#dlg').showModal()}
/* documents: plan sets and forms */
const fsRow=(r,acts)=>'<div class="pmr" style="cursor:default" data-fid="'+esc(r.id)+'"><span class="grow"><span class="nm">'+esc(r.name)+'</span><span class="sub">'+mbs(r.size||0)+' · '+new Date(r.t||Date.now()).toLocaleDateString()+'</span></span>'+acts.map(([a,l,c])=>'<button data-fa="'+a+'" class="'+(c||'')+'">'+l+'</button>').join('')+'</div>';
const fsNone='<div class="sub">File storage is not available in this browser, so files cannot be kept here.</div>';
function pmPlans(){return '<div class="card"><div class="pmhead"><h2>Plan sets</h2><span class="sp"></span><button data-cbopen="">Combine PDFs</button><label class="btnlike on">+ Add plans<input id="fsPlanIn" type="file" accept="application/pdf,image/*" multiple class="hide"></label></div><div class="sub" style="margin-bottom:6px">Drawings you open are kept here for this project, so you can reopen them in one tap. Takeoffs and markups are saved with each one.</div><div id="fsBox"></div><div id="fsCloud" style="margin-top:12px"></div></div>'}
async function pmPlansFill(){const box=$('#fsBox');if(!box)return;const l=await fsAll(r=>r.kind==='plan'&&r.pid===PRJ.cur);if(!$('#fsBox'))return;cloudFill(l||[]);
 if(l===null){box.innerHTML=fsNone;return}l.sort((a,b)=>b.t-a.t);box.innerHTML=l.length?l.map(r=>fsRow(r,[['open','Open','on'],['del','Remove','danger']])).join(''):'<div class="sub" style="padding:10px 0">No plans yet. Tap + Add plans to add a PDF or image.</div>'}
function pmForms(){return '<div class="card"><div class="pmhead"><h2>Company form templates</h2><span class="sp"></span><label class="btnlike on">+ Upload forms<input id="fsTplIn" type="file" accept="application/pdf,image/*" multiple class="hide"></label></div><div class="sub" style="margin-bottom:6px">Upload your T&amp;M ticket and other forms once. Every project in this browser can use them. Tap Fill out to make a copy for this project and type on it with the Text tool.</div><div id="fsTpl"></div></div><div class="card"><div class="pmhead"><h2>Filled forms</h2></div><div id="fsFilled"></div></div>'}
async function pmFormsFill(){const a=await fsAll(r=>r.kind==='tpl'),b=await fsAll(r=>r.kind==='filled'&&r.pid===PRJ.cur);if(!$('#fsTpl'))return;
 if(a===null){$('#fsTpl').innerHTML=fsNone;$('#fsFilled').innerHTML='';return}
 a.sort((x,y)=>x.name.localeCompare(y.name));b.sort((x,y)=>y.t-x.t);
 $('#fsTpl').innerHTML=a.length?a.map(r=>fsRow(r,[['fill','Fill out','on'],['ren','Rename'],['del','Delete','danger']])).join(''):'<div class="sub" style="padding:10px 0">No templates yet. Upload your forms as PDF or image files.</div>';
 $('#fsFilled').innerHTML=b.length?b.map(r=>fsRow(r,[['openf','Open','on'],['ren','Rename'],['del','Delete','danger']])).join(''):'<div class="sub" style="padding:10px 0">Nothing filled out yet for this project.</div>'}
async function fsAddFiles(files,kind){let bad=0;for(const f of files){const ok=await fsPut({id:uid()+uid(),pid:kind==='tpl'?'*':PRJ.cur,kind,name:kind==='tpl'?f.name.replace(/\.[^.]+$/,''):f.name,fname:f.name,size:f.size,type:f.type,blob:f,t:Date.now()});if(!ok)bad++;if(kind==='plan')cloudKeep(f)}
 pmRender();if(bad)alert_('Some files could not be stored. Your browser may be out of space.')}
async function fsOpenPlan(id){const r=await fsGet(id);if(!r)return;showView('take');await openDrawing(new File([r.blob],r.name,{type:r.type}),{noStore:true})}
async function fsOpenFilled(id){const r=await fsGet(id);if(!r)return;showView('take');await openDrawing(new File([r.blob],r.fname||r.name,{type:r.type}),{key:'takeoff:form:'+id,label:r.name,msg:'<b>'+esc(r.name)+'</b> – tap the form where you want to type, or pick a Check or Stamp. Use Save image when you are done.'});muOn();muTool('text')}
async function fsFill(id){const t=await fsGet(id);if(!t)return;const nid=uid()+uid();const ok=await fsPut({id:nid,pid:PRJ.cur,kind:'filled',name:t.name+' - '+today(),fname:t.fname||t.name,size:t.size,type:t.type,blob:t.blob,t:Date.now(),tpl:t.id});if(!ok){alert_('Could not store the filled copy.');return}fsOpenFilled(nid)}
/* plan sets in the person's account (cloud) */
const CL={list:null,pid:null,busy:{}};
const clSame=(c,f)=>c.size===f.size&&c.name===PSYNC.fname(f.name);
async function cloudList(force){if(!window.PSYNC||!PSYNC.signedIn())return null;if(force||!CL.list||CL.pid!==PRJ.cur){CL.list=await PSYNC.fList(PRJ.cur);CL.pid=PRJ.cur}return CL.list}
async function cloudKeep(f){try{if(!window.PSYNC||!PSYNC.signedIn()||!/pdf|image/.test(f.type||'')&&!/\.pdf$/i.test(f.name))return;const l=await cloudList();if(!l||l.some(c=>clSame(c,f)))return;
  const k=f.name+':'+f.size;if(CL.busy[k])return;CL.busy[k]=1;dbg('cloud: upload',f.name,f.size);await PSYNC.fUp(PRJ.cur,f);CL.list=null;dbg('cloud: uploaded',f.name);if($('#fsCloud'))pmPlansFill()}
 catch(e){dbg('cloud upload failed',e);msg('Drawing is open, but it was not saved to your account: '+esc(e.message),true)}finally{delete CL.busy[f.name+':'+f.size]}}
async function cloudFill(local){const box=$('#fsCloud');if(!box)return;
 if(!window.PSYNC||!PSYNC.signedIn()){box.innerHTML='<div class="sub">Sign in with the cloud button at the top to keep plan sets in your account and open them on any device.</div>';return}
 box.innerHTML='<div class="sub">Checking your account…</div>';let l;try{l=await cloudList(true)}catch(e){box.innerHTML='<div class="sub" style="color:var(--warn)">'+esc(e.message)+'</div>';return}if(!$('#fsCloud'))return;
 const up=local.filter(r=>!l.some(c=>clSame(c,r)));
 let h='<div class="pmhead" style="margin:0 0 4px"><h3 style="margin:0;font-size:13px">In your account (any device)</h3><span class="sp"></span>'+(up.length?'<button data-ca="upall" class="on">Save '+up.length+' to account</button>':'')+'</div>';
 h+=l.length?l.map(c=>{const here=local.some(r=>clSame(c,r));return '<div class="pmr" style="cursor:default"><span class="grow"><span class="nm">'+esc(c.name)+'</span><span class="sub">'+mbs(c.size)+(c.at?' · '+new Date(c.at).toLocaleDateString():'')+(here?' · also on this device':'')+'</span></span><button data-ca="open" data-p="'+esc(c.path)+'" data-n="'+esc(c.name)+'" class="on">Open</button><button data-ca="del" data-p="'+esc(c.path)+'" class="danger">Remove</button></div>'}).join(''):'<div class="sub">Nothing saved in your account yet. Drawings you open are saved here by themselves.</div>';
 box.innerHTML=h}
document.addEventListener('click',async e=>{const b=e.target.closest('#fsCloud [data-ca]');if(!b)return;const a=b.dataset.ca;
 try{if(a==='open'){b.textContent='Downloading…';b.disabled=true;const bl=await PSYNC.fDown(b.dataset.p);const n=b.dataset.n,f=new File([bl],n,{type:bl.type||(/\.pdf$/i.test(n)?'application/pdf':'')});showView('take');await openDrawing(f,{fromCloud:true})}
  else if(a==='del'){if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again';return}b.textContent='Removing…';await PSYNC.fDel(b.dataset.p);CL.list=null;pmPlansFill()}
  else if(a==='upall'){b.disabled=true;const local=(await fsAll(r=>r.kind==='plan'&&r.pid===PRJ.cur))||[];const l=await cloudList(true);const todo=local.filter(r=>!l.some(c=>clSame(c,r)));let n=0;
   for(const r of todo){b.textContent='Saving '+(++n)+' of '+todo.length+'…';await PSYNC.fUp(PRJ.cur,new File([r.blob],r.name,{type:r.type}))}CL.list=null;pmPlansFill()}}
 catch(err){b.disabled=false;b.textContent='Try again';msg(esc(err.message),true)}});
async function fsAct(a,id,btn){
 if(a==='open')return fsOpenPlan(id);if(a==='openf')return fsOpenFilled(id);if(a==='fill')return fsFill(id);
 if(a==='ren'){const r=await fsGet(id);if(!r)return;askName('Rename',r.name,async v=>{r.name=v;await fsPut(r);pmRender()});return}
 if(a==='del'){if(!btn.dataset.s){btn.dataset.s=1;btn.textContent='Tap again';return}const r=await fsGet(id);if(r&&r.kind==='filled')try{localStorage.removeItem('takeoff:form:'+id)}catch(e){}await fsDel(id);pmRender()}}
/* photos */
function pmPhotos(){const inAcct=window.PSYNC&&PSYNC.signedIn();
 let h='<div class="card"><div class="pmhead"><h2>Photos</h2><span class="sp"></span><label class="btnlike on">+ Add photos<input id="pmPhIn" type="file" accept="image/*" multiple class="hide"></label></div><div class="sub">Photos are shrunk to save space and kept in this device\'s file storage'+(inAcct?' and in your account, so your other devices get them too':'. Sign in to save them to your account')+'.</div>';
 h+=PM.photos.length?'<div class="phgrid">'+PM.photos.slice().reverse().map(p=>'<button class="ph" data-ph="'+p.id+'"><img data-phid="'+esc(p.id)+'" src="'+phSrc(p)+'" alt=""><span>'+(p.pin?'📍 ':'')+esc(p.cap||p.loc||p.date||'')+'</span></button>').join('')+'</div>':'<div class="sub" style="padding:14px 4px">No photos yet.</div>';return h+'</div>'}

/* ===== photo store (build 14b): photo pictures live in this device's file storage (IndexedDB), not the small app storage.
   The project keeps only the photo's details. When signed in, each photo is also saved to the account's private file storage (p.cp). ===== */
const PH_BLANK='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const PHC={},PHW={};let PHDB=null;
function phdb(){if(PHDB)return PHDB;PHDB=new Promise(res=>{try{const q=indexedDB.open('pullsheet-photos',1);q.onupgradeneeded=()=>q.result.createObjectStore('ph');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}catch(e){res(null)}});return PHDB}
async function phIdb(mode,fn){const d=await phdb();if(!d)throw new Error('no file storage');return new Promise((res,rej)=>{try{const t=d.transaction('ph',mode),st=t.objectStore('ph');let out;const q=fn(st);if(q)q.onsuccess=()=>{out=q.result};t.oncomplete=()=>res(out);t.onerror=t.onabort=()=>rej(t.error||new Error('file storage error'))}catch(e){rej(e)}})}
const phPut=(id,src)=>phIdb('readwrite',st=>st.put(src,String(id)));
const phGet=id=>phIdb('readonly',st=>st.get(String(id))).catch(()=>undefined);
const phDelL=id=>phIdb('readwrite',st=>st.delete(String(id))).catch(()=>{});
function phSrc(p){if(!p)return PH_BLANK;if(p.src)return psPic(p.src);const v=PHC[p.id];if(v)return v;phWant(p);return PH_BLANK}
function phShow(id){const v=PHC[id];if(!v)return;document.querySelectorAll('img[data-phid]').forEach(i=>{if(i.dataset.phid===String(id)&&i.getAttribute('src')!==v)i.src=v})}
const b2d=b=>new Promise(res=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>res(null);r.readAsDataURL(b)});
async function phWant(p){const id=p&&p.id;if(!id||PHC[id]||PHW[id])return;PHW[id]=1;let v;try{v=await phGet(id);
  if(!v&&p.cp&&window.PSYNC&&PSYNC.signedIn()){try{const bl=await PSYNC.fDown(p.cp);const d=await b2d(bl);if(d&&/^data:image\//.test(d)){v=d;try{await phPut(id,d)}catch(e){}}}catch(e){dbg('photo download failed',id,e.message)}}
  if(v&&typeof v==='string'){PHC[id]=psPic(v);phShow(id)}}finally{setTimeout(()=>{delete PHW[id]},PHC[id]?0:30000)}}
/* a new photo: picture to file storage first; only if that fails is it kept in the project as before */
async function phNew(src){const rec={id:uid(),cap:'',loc:'',date:today()};try{await phPut(rec.id,src);if(await phGet(rec.id)===src){PHC[rec.id]=src;return rec}}catch(e){dbg('photo file storage failed',e.message)}rec.src=src;return rec}
async function phForget(p){if(!p)return;delete PHC[p.id];phDelL(p.id);if(p.cp&&window.PSYNC&&PSYNC.signedIn())PSYNC.fDel(p.cp).catch(e=>dbg('photo cloud remove failed',e.message))}
/* move pictures still kept inside project data (older builds) into file storage; only removed from the project once safely stored */
async function phMoveList(list){let n=0;for(const p of list||[]){if(!p||!p.id||!p.src||!/^data:image\//.test(p.src))continue;try{await phPut(p.id,p.src);if(await phGet(p.id)===p.src){PHC[p.id]=p.src;delete p.src;n++}}catch(e){dbg('photo move failed',e.message);break}}return n}
let phBusy=false;
async function phBoot(){if(phBusy)return;phBusy=true;try{
  const cur=pmKey();let n=await phMoveList(PM.photos);if(n){pmSave();dbg('moved photos to file storage',n)}
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||k===cur||!/^takeoff:pm(:|$)/.test(k))continue;let d;try{d=JSON.parse(localStorage.getItem(k))}catch(e){continue}
   if(d&&Array.isArray(d.photos)&&d.photos.some(p=>p&&p.src)){const m=await phMoveList(d.photos);if(m){try{localStorage.setItem(k,JSON.stringify(d));dbg('moved photos to file storage',k,m)}catch(e){}}}}
  (PM.photos||[]).forEach(p=>{if(!p.src&&!PHC[p.id])phWant(p)});
  await phUpAll()}finally{phBusy=false}}
/* send this project's photos to the account's file storage (signed in only) */
let phUpT=null;function phUpSoon(){clearTimeout(phUpT);phUpT=setTimeout(phUpAll,3000)}
async function phUpAll(){if(!window.PSYNC||!PSYNC.signedIn()||!navigator.onLine)return;const k=pmKey();let ch=0;
  for(const p of (PM.photos||[]).slice()){if(p.cp||p.src)continue;const v=PHC[p.id]||await phGet(p.id);if(!v)continue;
   try{const bl=await (await fetch(v)).blob();const f=new File([bl],p.id+'.jpg',{type:bl.type||'image/jpeg'});const path=await PSYNC.fUp(/^cp_/.test(PRJ.cur)?PRJ.cur+'/photos':'photos',f);
    if(pmKey()!==k)return;const q=PM.photos.find(x=>x.id===p.id);if(q){q.cp=path;ch=1}}catch(e){dbg('photo upload failed',e.message);break}}
  if(ch)pmSave()}
window.psPhotos={phSrc,phNew,phForget,phBoot,phUpAll,phGet,PHC};
addEventListener('load',()=>setTimeout(()=>{phBoot().catch(e=>dbg('photo boot failed',e.message))},600));
addEventListener('online',()=>phUpSoon());
function pmShrink(file){return new Promise(res=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const m=1000,sc=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*sc);c.height=Math.round(im.height*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',0.7))};im.onerror=()=>res(null);im.src=fr.result};fr.onerror=()=>res(null);fr.readAsDataURL(file)})}
async function pmAddPhotos(files){for(const f of files){const src=await pmShrink(f);if(!src)continue;PM.seq.photos=(PM.seq.photos||0)+1;const rec=await phNew(src);rec.no=PM.seq.photos;PM.photos.push(rec);if(!pmSave()){PM.photos.pop();phForget(rec);break}}pmRender();phUpSoon()}
function pmPhotoView(id){const p=PM.photos.find(x=>x.id===id);if(!p)return;const d=$('#pmDlg');
 d.innerHTML='<img data-phid="'+esc(p.id)+'" src="'+phSrc(p)+'" alt="" style="width:100%;max-height:50vh;object-fit:contain;border-radius:10px;background:#000">'+(window.phPinBar?phPinBar(p):'')+'<div class="form" style="margin-top:8px">'+pmField(F('cap','Caption','text',0,1),p.cap)+pmField(F('loc','Location / room','loc'),p.loc)+pmField(F('date','Date','date'),p.date)+'</div><div class="bar" style="padding:10px 0 0;border:0;background:none"><button id="pmDel" class="danger">Delete</button><span class="sp"></span><button id="pmCancel">Close</button><button id="pmSaveB" class="on">Save</button></div>';
 d.showModal();$('#pmCancel').onclick=()=>d.close();
 $('#pmDel').onclick=()=>{if($('#pmDel').dataset.s){phForget(p);PM.photos=PM.photos.filter(x=>x.id!==id);pmSave();d.close();pmRender()}else{$('#pmDel').dataset.s=1;$('#pmDel').textContent='Tap again to delete'}};
 $('#pmSaveB').onclick=()=>{d.querySelectorAll('[data-f]').forEach(el=>{p[el.dataset.f]=el.value.trim()});pmSave();d.close();pmRender()}}
const pmEl=$('#pm');
pmEl.addEventListener('click',e=>{const fa=e.target.closest('[data-fa]');if(fa){const row=fa.closest('[data-fid]');if(row)fsAct(fa.dataset.fa,row.dataset.fid,fa);return}
 const t=e.target.closest('[data-pt],[data-pnew],[data-pexp],[data-go],[data-plog],.pmr,.lar,[data-ph]');if(!t)return;
 if(t.dataset.pt){PT=t.dataset.pt;PF={q:'',st:''};pmRender()}else if(t.dataset.plog){const ex=PM.log.find(r=>r.date===today());if(ex)pmEdit('log',ex.id);else pmEdit('log')}else if(t.dataset.pnew)pmEdit(t.dataset.pnew);else if(t.dataset.pexp)pmExport(t.dataset.pexp);else if(t.dataset.go)showView(t.dataset.go);else if(t.dataset.ph)pmPhotoView(t.dataset.ph);else if(t.dataset.k)pmEdit(t.dataset.k,t.dataset.id)});
pmEl.addEventListener('input',e=>{const t=e.target;if(t.id==='pmQ'){PF.q=t.value;const pos=t.selectionStart;pmRender();const q=$('#pmQ');q.focus();q.setSelectionRange(pos,pos)}else if(t.dataset.pj){PM.proj[t.dataset.pj]=t.value;if(t.dataset.pj==='name'&&t.value.trim()){prjCur().name=t.value.trim();prjSave();prjLabel()}pmSave()}});
pmEl.addEventListener('change',e=>{const t=e.target;if(t.id==='pmS'){PF.st=t.value;pmRender()}else if(t.id==='pmPhIn'){pmAddPhotos([...t.files])}else if(t.id==='fsPlanIn'){const f=[...t.files];t.value='';fsAddFiles(f,'plan')}else if(t.id==='fsTplIn'){const f=[...t.files];t.value='';fsAddFiles(f,'tpl')}});
pmLoad();



/* ---------- budget vs actual hours ---------- */
function bvB(){if(!PM.budget||typeof PM.budget!=='object')PM.budget={};return PM.budget}
function bvDays(){const d={};(PM.time||[]).forEach(r=>{if(!r.date)return;const h=(+r.reg||0)+(+r.ot||0);if(!h)return;const e=d[r.date]||(d[r.date]={ts:0,lg:0});e.ts+=h});
 (PM.log||[]).forEach(r=>{if(!r.date)return;const h=+r.hrs||0;if(!h)return;const e=d[r.date]||(d[r.date]={ts:0,lg:0});e.lg+=h});
 return Object.keys(d).sort().map(k=>({date:k,ts:d[k].ts,lg:d[k].lg,h:d[k].ts>0?d[k].ts:d[k].lg,src:d[k].ts>0?'Timesheets':'Daily log'}))}
function bvWeek(ds){const m=String(ds).match(/^(\d{4})-(\d\d)-(\d\d)$/);if(!m)return ds;const d=new Date(+m[1],+m[2]-1,+m[3]);d.setDate(d.getDate()-((d.getDay()+6)%7));return dstr(d)}
function bvHtml(){const B=bvB(),days=bvDays(),act=days.reduce((t,d)=>t+d.h,0),bud=+B.hrs||0,pc=B.auto&&window.instProg?+instProg().pct.toFixed(1):(+B.pc||0),est=asmHrsAll()+(typeof estRows==='function'?estRows().reduce((t,r)=>t+r.lx,0):0),e=esc;
 const used=bud?act/bud*100:0,proj=pc>0?act/(pc/100):0,earned=bud*pc/100;
 const bar=(v,max,col)=>'<div style="height:16px;border-radius:8px;background:color-mix(in srgb,var(--ink) 10%,transparent);overflow:hidden"><div style="height:100%;width:'+Math.min(100,max?v/max*100:0)+'%;background:'+col+'"></div></div>';
 let h='<div class="card"><div class="pmhead"><h2>Budget vs actual hours</h2></div>';
 h+='<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end"><label class="sub" style="font-weight:700">Budget hours<input data-bv="hrs" type="number" inputmode="decimal" min="0" step="any" value="'+e(B.hrs||'')+'" placeholder="0" style="display:block;width:130px;min-height:44px;font-size:17px;margin-top:3px"></label>'+
  (est>0?'<button data-bva="est" style="min-height:44px">Use the estimate ('+fmt(est,1)+' hrs)</button>':'<span class="sub">Open a drawing with assemblies to copy hours from the Estimate.</span>')+
  '<label class="sub" style="font-weight:700">Percent complete<input data-bv="pc" type="number" inputmode="decimal" min="0" max="100" step="any" value="'+e(B.auto?pc:(B.pc||''))+'"'+(B.auto?' disabled title="From installed marks"':'')+' placeholder="0" style="display:block;width:110px;min-height:44px;font-size:17px;margin-top:3px"></label></div>';
 if(B.src)h+='<div class="sub" style="margin-top:4px">'+e(B.src)+'</div>';
 h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:14px">'+
  [['Budget',bud?fmt(bud,1)+' hrs':'Not set'],['Used so far',fmt(act,1)+' hrs'+(bud?' ('+fmt(used,0)+'%)':'')],['Left',bud?fmt(bud-act,1)+' hrs':'–'],pc>0?['On track to finish at',fmt(proj,0)+' hrs']:['Percent complete','Type it above']].map(x=>'<div style="border:1px solid var(--line);border-radius:12px;padding:10px 12px"><div class="sub">'+x[0]+'</div><div style="font-size:22px;font-weight:800">'+x[1]+'</div></div>').join('')+'</div>';
 if(bud){h+='<div style="margin-top:14px"><div class="sub" style="margin-bottom:4px">Hours used</div>'+bar(act,bud,act>bud?'var(--warn)':'var(--acc)')+(pc>0?'<div class="sub" style="margin:8px 0 4px">Work done ('+fmt(pc,0)+'%)</div>'+bar(earned,bud,'var(--ok,#2f9e5b)'):'')+'</div>';
  if(pc>0){const diff=proj-bud;h+='<p style="margin:12px 0 0;font-size:17px">'+(Math.abs(diff)<bud*.02?'<b>Right on budget.</b>':diff>0?'<b style="color:var(--warn)">'+fmt(diff,0)+' hrs over</b> if the rest goes like it has so far.':'<b style="color:var(--ok,#2f9e5b)">'+fmt(-diff,0)+' hrs under</b> if the rest goes like it has so far.')+'</p>'}}
 h+='<p class="sub" style="margin-top:12px">Hours come from Timesheets (regular plus overtime). On days with no timesheets, the Daily log total hours are used, so nothing counts twice.</p></div>';
 if(days.length){const wk={};days.forEach(d=>{const w=bvWeek(d.date);wk[w]=(wk[w]||0)+d.h});let cum=0;
  h+='<div class="card"><h2>By week</h2><div class="tbw"><table class="tb" style="min-width:0"><tr><th>Week of</th><th style="text-align:right">Hours</th><th style="text-align:right">Total so far</th>'+(bud?'<th style="text-align:right">Of budget</th>':'')+'</tr>'+Object.keys(wk).sort().map(w=>{cum+=wk[w];return '<tr><td>'+e(w)+'</td><td style="text-align:right">'+fmt(wk[w],1)+'</td><td style="text-align:right">'+fmt(cum,1)+'</td>'+(bud?'<td style="text-align:right">'+fmt(cum/bud*100,0)+'%</td>':'')+'</tr>'}).join('')+'</table></div></div>';
  const by=(f)=>{const m={};(PM.time||[]).forEach(r=>{const h=(+r.reg||0)+(+r.ot||0);if(!h)return;const k=(r[f]||'').trim()||'(blank)';m[k]=(m[k]||0)+h});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  const bw=by('who'),bl=by('loc');if(bw.length)h+='<div class="card"><h2>By worker and by area</h2><div style="display:flex;gap:20px;flex-wrap:wrap"><div style="flex:1;min-width:220px"><table class="tb" style="min-width:0"><tr><th>Worker</th><th style="text-align:right">Hours</th></tr>'+bw.map(x=>'<tr><td>'+e(x[0])+'</td><td style="text-align:right">'+fmt(x[1],1)+'</td></tr>').join('')+'</table></div><div style="flex:1;min-width:220px"><table class="tb" style="min-width:0"><tr><th>Area / task</th><th style="text-align:right">Hours</th></tr>'+bl.map(x=>'<tr><td>'+e(x[0])+'</td><td style="text-align:right">'+fmt(x[1],1)+'</td></tr>').join('')+'</table></div></div></div>'}
 else h+='<div class="card"><p class="sub" style="margin:0">No hours yet. Add Timesheets or Daily logs and they show up here.</p></div>';
 if(window.instCard)h+=instCard();
 return h}
pmEl.addEventListener('change',e=>{const t=e.target;if(!t.dataset.bv)return;bvB()[t.dataset.bv]=t.value;if(t.dataset.bv==='hrs')delete bvB().src;pmSave();pmRender()});
pmEl.addEventListener('click',e=>{const b=e.target.closest('[data-bva]');if(!b)return;e.stopPropagation();const est=asmHrsAll()+estRows().reduce((t,r)=>t+r.lx,0);const B=bvB();B.hrs=+est.toFixed(1);B.src='From the Estimate for '+(S.formName||'the open drawing')+' on '+today()+'.';pmSave();pmRender()},true);

/* ---------- crew lookahead (2-3 weeks, who is where, manpower totals) ---------- */
const LK_OFF=['Off','Vacation','Sick','Other job'];
function lkD(ds){const m=String(ds||'').match(/^(\d{4})-(\d\d)-(\d\d)$/);return m?new Date(+m[1],+m[2]-1,+m[3]):new Date()}
function lkMon(d){d=new Date(d);d.setDate(d.getDate()-((d.getDay()+6)%7));return d}
function lkNow(){const d=new Date();if(d.getDay()===6||d.getDay()===0)d.setDate(d.getDate()+(d.getDay()===6?2:1));return lkMon(d)}
function lkL(){if(!PM.look||typeof PM.look!=='object')PM.look={};const L=PM.look;L.ppl=L.ppl||[];L.a=L.a||{};L.acts=L.acts||[];L.wk=+L.wk||3;if(L.sat===undefined)L.sat=false;if(!L.start)L.start=dstr(lkNow());return L}
function lkDays(){const L=lkL(),s=lkD(L.start),o=[];for(let i=0;i<L.wk*7;i++){const d=new Date(s);d.setDate(s.getDate()+i);const w=d.getDay();if(w===0||(w===6&&!L.sat))continue;o.push(dstr(d))}return o}
function lkSched(){return (PM.sched||[]).filter(r=>r.title&&r.status!=='Complete')}
function lkActs(){const L=lkL(),o=[];lkSched().forEach(r=>{if(!o.includes(r.title))o.push(r.title)});L.acts.forEach(a=>{if(a&&!o.includes(a))o.push(a)});return o}
function lkCnt(v){return !!v&&!LK_OFF.includes(v)}
const LK_COL=['#2a9d8f','#e76f51','#457b9d','#f4a261','#8e6bbf','#43aa8b','#d1495b','#3a86ff','#b08968','#6a994e'];
function lkColor(v){if(!v)return'';if(LK_OFF.includes(v))return'#9aa3ab';const i=lkActs().indexOf(v);return LK_COL[(i<0?lkActs().length:i)%LK_COL.length]}
function lkHtml(){const L=lkL(),D=lkDays(),A=lkActs(),e=esc,td=today();
 const dn=ds=>{const d=lkD(ds);return['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]+'<br>'+(d.getMonth()+1)+'/'+d.getDate()};
 const opts=v=>'<option value=""></option>'+A.map(a=>'<option'+(a===v?' selected':'')+'>'+e(a)+'</option>').join('')+'<option disabled>──────</option>'+LK_OFF.map(a=>'<option'+(a===v?' selected':'')+'>'+a+'</option>').join('')+(v&&!A.includes(v)&&!LK_OFF.includes(v)?'<option selected>'+e(v)+'</option>':'');
 const wkS=i=>{const d=lkD(D[0]||L.start);return i};
 let h='<div class="card"><div class="pmhead"><h2>Crew lookahead</h2></div>'+
  '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button data-lk="prev" style="min-height:44px">◀ Earlier</button><button data-lk="now" style="min-height:44px">This week</button><button data-lk="next" style="min-height:44px">Later ▶</button>'+
  '<select data-lkf="wk" style="min-height:44px;font-size:16px"><option value="2"'+(L.wk===2?' selected':'')+'>2 weeks</option><option value="3"'+(L.wk===3?' selected':'')+'>3 weeks</option></select>'+
  '<label class="sub" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-lkf="sat"'+(L.sat?' checked':'')+' style="width:22px;height:22px"> Saturdays</label><span style="flex:1"></span>'+
  '<button data-lk="copy" style="min-height:44px">Copy week 1 into empty days</button><button data-lk="csv" style="min-height:44px">Spreadsheet</button><button data-lk="print" class="on" style="min-height:44px">Print</button></div>';
 if(!L.ppl.length)h+='<p style="margin:14px 0 4px">Add your crew below to start. Then pick what each person is on for each day.</p>';
 const tot=D.map(d=>L.ppl.filter(p=>lkCnt(L.a[p+'|'+d])).length);
 h+='<div id="lkW" class="tbw" style="margin-top:10px;overflow:auto"><table class="tb" id="lkT" style="min-width:0;border-collapse:separate;border-spacing:0"><tr><th style="position:sticky;left:0;background:var(--panel);z-index:1;min-width:150px">Crew</th>'+D.map((d,i)=>'<th style="text-align:center;font-size:12px;min-width:136px;'+(d===td?'color:var(--acc);':'')+(i&&lkD(d).getDay()===1?'border-left:2px solid var(--line);':'')+'">'+dn(d)+'</th>').join('')+'</tr>';
 lkSched().filter(r=>r.start||r.finish).forEach(r=>{const s0=r.start||r.finish,f0=r.finish||r.start;if(!D.some(d=>d>=s0&&d<=f0))return;
  h+='<tr><td style="position:sticky;left:0;background:var(--panel);font-size:12px;color:var(--mut,#667)">'+e(r.title)+(r.loc?' · '+e(r.loc):'')+'</td>'+D.map(d=>'<td style="padding:3px 2px">'+(d>=s0&&d<=f0?'<div style="height:10px;border-radius:5px;background:'+lkColor(r.title)+';opacity:.8"></div>':'')+'</td>').join('')+'</tr>'});
 L.ppl.forEach((p,pi)=>{h+='<tr><td style="position:sticky;left:0;background:var(--panel);font-weight:700;white-space:nowrap">'+e(p)+' <button data-lk="rm" data-p="'+pi+'" title="Remove from lookahead" style="min-height:32px;padding:2px 8px;font-size:12px">✕</button></td>'+
  D.map((d,i)=>{const v=L.a[p+'|'+d]||'',c=lkColor(v);return '<td style="padding:3px;'+(i&&lkD(d).getDay()===1?'border-left:2px solid var(--line);':'')+'"><select data-lkc="'+pi+'|'+d+'" style="width:132px;min-height:40px;font-size:13px;'+(c?'background:color-mix(in srgb,'+c+' 22%,var(--panel));border-color:'+c+';':'')+'">'+opts(v)+'</select></td>'}).join('')+'</tr>'});
 h+='<tr><td style="position:sticky;left:0;background:var(--panel);font-weight:800">Manpower</td>'+tot.map(n=>'<td style="text-align:center;font-weight:800;font-size:18px">'+(n||'–')+'</td>').join('')+'</tr>';
 const used=A.filter(a=>D.some(d=>L.ppl.some(p=>L.a[p+'|'+d]===a)));
 used.forEach(a=>{h+='<tr><td style="position:sticky;left:0;background:var(--panel);font-size:13px"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:'+lkColor(a)+';margin-right:6px"></span>'+e(a)+'</td>'+D.map(d=>{const n=L.ppl.filter(p=>L.a[p+'|'+d]===a).length;return '<td style="text-align:center;font-size:13px">'+(n||'')+'</td>'}).join('')+'</tr>'});
 h+='</table></div>';
 const tw=[];for(let w=0;w<L.wk;w++){const ds=D.filter(d=>{const k=Math.floor((lkD(d)-lkD(L.start))/864e5/7);return k===w});tw.push(ds.reduce((t,d)=>t+L.ppl.filter(p=>lkCnt(L.a[p+'|'+d])).length,0))}
 h+='<div class="sub" style="margin-top:8px">Man-days: '+tw.map((n,i)=>'week '+(i+1)+' <b>'+n+'</b>').join(' · ')+' · total <b>'+tw.reduce((a,b)=>a+b,0)+'</b>. Off, Vacation, Sick and Other job do not count.</div></div>';
 const dir=pmNames().filter(n=>!L.ppl.includes(n));
 h+='<div class="card"><h2>Crew and activities</h2><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="lkNew" placeholder="Add a person" style="min-height:44px;font-size:16px;width:200px"><button data-lk="add" class="on" style="min-height:44px">Add person</button>'+(dir.length?'<select id="lkDir" style="min-height:44px;font-size:16px"><option value="">From Directory…</option>'+dir.map(n=>'<option>'+e(n)+'</option>').join('')+'</select>':'')+'</div>'+
  '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px"><input id="lkAct" placeholder="Add an activity (e.g. Rough-in L2)" style="min-height:44px;font-size:16px;width:260px"><button data-lk="act" style="min-height:44px">Add activity</button></div>'+
  '<div class="sub" style="margin-top:8px">Activities come from your Schedule (not complete) plus any you add here.'+(L.acts.length?' Yours: '+L.acts.map((a,i)=>e(a)+' <button data-lk="ract" data-i="'+i+'" style="min-height:28px;padding:0 6px;font-size:12px">✕</button>').join(' '):'')+'</div></div>';
 return h}
function lkTsv(){const L=lkL(),D=lkDays(),R=[['Crew'].concat(D)];L.ppl.forEach(p=>R.push([p].concat(D.map(d=>L.a[p+'|'+d]||''))));R.push(['Manpower'].concat(D.map(d=>String(L.ppl.filter(p=>lkCnt(L.a[p+'|'+d])).length))));
 lkActs().forEach(a=>{const r=D.map(d=>L.ppl.filter(p=>L.a[p+'|'+d]===a).length);if(r.some(Boolean))R.push([a].concat(r.map(String)))});return R.map(r=>r.map(x=>String(x).replace(/[\t\n]/g,' ')).join('\t')).join('\n')}
function lkDoc(){const L=lkL(),D=lkDays(),P=PM.proj||{},e=esc;const dn=ds=>{const d=lkD(ds);return['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()]+' '+(d.getMonth()+1)+'/'+d.getDate()};
 let h='<!DOCTYPE html><html><head><meta charset="utf-8"><title>Crew lookahead</title><style>@page{size:landscape;margin:8mm}body{font:11px/1.3 -apple-system,system-ui,Segoe UI,Arial,sans-serif;color:#111;margin:0}h1{font-size:18px;margin:0}table{width:100%;border-collapse:collapse;margin-top:8px;table-layout:fixed}td,th{border:1px solid #bbb;padding:3px;text-align:center;overflow:hidden}th:first-child,td:first-child{text-align:left;width:110px;font-weight:700}.wk{border-left:2.5px solid #111}.tot td{font-weight:800;font-size:13px;background:#eee}</style></head><body>'+
  '<div style="display:flex;justify-content:space-between;align-items:flex-end"><div><h1>Crew lookahead</h1>'+e(P.name||'')+'</div><div>'+(CO.name?e(CO.name)+' · ':'')+'Printed '+e(today())+'</div></div><table><tr><th>Crew</th>'+D.map((d,i)=>'<th'+(i&&lkD(d).getDay()===1?' class="wk"':'')+'>'+dn(d)+'</th>').join('')+'</tr>';
 L.ppl.forEach(p=>{h+='<tr><td>'+e(p)+'</td>'+D.map((d,i)=>{const v=L.a[p+'|'+d]||'',c=lkColor(v);return '<td'+(i&&lkD(d).getDay()===1?' class="wk"':'')+' style="'+(c?'background:'+c+'33':'')+'">'+e(v)+'</td>'}).join('')+'</tr>'});
 h+='<tr class="tot"><td>Manpower</td>'+D.map((d,i)=>'<td'+(i&&lkD(d).getDay()===1?' class="wk"':'')+'>'+L.ppl.filter(p=>lkCnt(L.a[p+'|'+d])).length+'</td>').join('')+'</tr>';
 lkActs().forEach(a=>{const r=D.map(d=>L.ppl.filter(p=>L.a[p+'|'+d]===a).length);if(r.some(Boolean))h+='<tr><td style="font-weight:400">'+e(a)+'</td>'+r.map((n,i)=>'<td'+(i&&lkD(D[i]).getDay()===1?' class="wk"':'')+'>'+(n||'')+'</td>').join('')+'</tr>'});
 return h+'</table></body></html>'}
function lkRe(){const w=document.getElementById('lkW'),x=w?w.scrollLeft:0,y=window.scrollY;pmRender();const w2=document.getElementById('lkW');if(w2)w2.scrollLeft=x}
pmEl.addEventListener('change',e=>{const t=e.target,L=lkL();
 if(t.dataset.lkc){const [pi,d]=t.dataset.lkc.split('|'),p=L.ppl[+pi];if(p===undefined)return;if(t.value)L.a[p+'|'+d]=t.value;else delete L.a[p+'|'+d];pmSave();lkRe();return}
 if(t.dataset.lkf==='wk'){L.wk=+t.value;pmSave();lkRe();return}if(t.dataset.lkf==='sat'){L.sat=t.checked;pmSave();lkRe();return}
 if(t.id==='lkDir'&&t.value){if(!L.ppl.includes(t.value))L.ppl.push(t.value);pmSave();lkRe()}});
pmEl.addEventListener('click',async e=>{const b=e.target.closest('[data-lk]');if(!b)return;e.stopPropagation();const L=lkL(),a=b.dataset.lk;
 if(a==='prev'||a==='next'){const d=lkD(L.start);d.setDate(d.getDate()+(a==='prev'?-7:7));L.start=dstr(d)}
 if(a==='now')L.start=dstr(lkNow());
 if(a==='add'){const v=(document.getElementById('lkNew').value||'').trim();if(!v)return;if(!L.ppl.includes(v))L.ppl.push(v)}
 if(a==='rm'){const p=L.ppl[+b.dataset.p];if(p===undefined)return;if(L._rm!==p){L._rm=p;msg('Tap ✕ again to take '+esc(p)+' off the lookahead (their days are kept if you add them back).');return}delete L._rm;L.ppl.splice(+b.dataset.p,1)}
 if(a==='act'){const v=(document.getElementById('lkAct').value||'').trim();if(!v)return;if(!L.acts.includes(v))L.acts.push(v)}
 if(a==='ract'){L.acts.splice(+b.dataset.i,1)}
 if(a==='copy'){const D=lkDays(),w1=D.filter(d=>(lkD(d)-lkD(L.start))/864e5<7);let n=0;D.forEach(d=>{if(w1.includes(d))return;const src=w1.find(x=>lkD(x).getDay()===lkD(d).getDay());if(!src)return;L.ppl.forEach(p=>{const v=L.a[p+'|'+src];if(v&&!L.a[p+'|'+d]){L.a[p+'|'+d]=v;n++}})});msg(n?'Filled '+n+' empty day'+(n===1?'':'s')+' from week 1.':'Nothing to copy. Week 1 is empty or the other days are already filled.')}
 if(a==='csv'){await dlSave(safeName('Crew lookahead '+((PM.proj||{}).name||''))+'.csv',toCsv(lkTsv()));return}
 if(a==='print'){const ok=await printDoc(lkDoc());if(!ok)await dlSave(safeName('Crew lookahead')+'.html',lkDoc());return}
 delete PM.look._rm;pmSave();lkRe()});
window.psLook={lkL,lkDays,lkTsv,lkDoc};

/* ---------- weekly GC report (one page from daily logs, manpower, photos, open RFIs) ---------- */
function grG(){if(!PM.gcr||typeof PM.gcr!=='object')PM.gcr={};const g=PM.gcr;g.n=g.n||{};if(!g.wk){const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7));g.wk=dstr(d)}if(g.ph===undefined)g.ph=true;return g}
function grDays(){const g=grG(),m=String(g.wk).match(/^(\d{4})-(\d\d)-(\d\d)$/),s=m?new Date(+m[1],+m[2]-1,+m[3]):new Date(),o=[];for(let i=0;i<7;i++){const d=new Date(s);d.setDate(s.getDate()+i);o.push(dstr(d))}return o}
function grData(){const D=grDays(),a=D[0],b=D[6],inW=x=>x&&x>=a&&x<=b,P=PM.proj||{};
 const logs=(PM.log||[]).filter(r=>inW(r.date)).sort((x,y)=>x.date<y.date?-1:1);
 const ts=(PM.time||[]).filter(r=>inW(r.date));
 const man=D.map(d=>{const t=ts.filter(r=>r.date===d),who=new Set(t.map(r=>(r.who||'').trim()).filter(Boolean)),h=t.reduce((s,r)=>s+(+r.reg||0)+(+r.ot||0),0),lg=logs.find(r=>r.date===d);return{d,n:who.size||(lg?+lg.crew||0:0),h:h||(lg?+lg.hrs||0:0)}});
 const openR=(PM.rfi||[]).filter(r=>!isDone('rfi',r)&&r.status!=='Answered'),ans=(PM.rfi||[]).filter(r=>r.status==='Answered');
 const cr=(PM.co||[]).filter(r=>!isDone('co',r)),insp=(PM.insp||[]).filter(r=>inW(r.date)),saf=(PM.safety||[]).filter(r=>inW(r.date)),dl=(PM.deliv||[]).filter(r=>inW(r.ord)||inW(r.eta)||inW(r.recv));
 const ph=(PM.photos||[]).filter(r=>inW(r.date)).slice(-6);
 const n0=new Date(+D[6].slice(0,4),+D[6].slice(5,7)-1,+D[6].slice(8,10));n0.setDate(n0.getDate()+1);const na=dstr(n0);n0.setDate(n0.getDate()+6);const nb=dstr(n0);
 const next=(PM.sched||[]).filter(r=>r.status!=='Complete'&&(r.start||r.finish)&&(r.start||r.finish)<=nb&&(r.finish||r.start)>=na);
 let la=null;if(PM.look&&PM.look.ppl&&PM.look.ppl.length){const L=PM.look,dd=[];const x=new Date(+na.slice(0,4),+na.slice(5,7)-1,+na.slice(8,10));for(let i=0;i<7;i++){const y=new Date(x);y.setDate(x.getDate()+i);if(y.getDay()===0||(y.getDay()===6&&!L.sat))continue;dd.push(dstr(y))}
  la=dd.map(d=>({d,n:L.ppl.filter(p=>{const v=L.a[p+'|'+d];return v&&!['Off','Vacation','Sick','Other job'].includes(v)}).length}))}
 const prog=window.instProg?instProg():null;
 return{D,a,b,P,logs,man,openR,ans,cr,insp,saf,dl,ph,next,na,nb,la,prog}}
function grDoc(){const g=grG(),R=grData(),e=x=>esc(x==null?'':String(x)),acc=(getComputedStyle(document.documentElement).getPropertyValue('--acc')||'#f2b705').trim();
 const dn=d=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10)).getDay()]+' '+(+d.slice(5,7))+'/'+(+d.slice(8,10));
 const age=d=>{if(!d)return'';const x=new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10));return Math.max(0,Math.round((new Date()-x)/864e5))};
 const sec=(t,b)=>b?'<h3>'+t+'</h3>'+b:'';const md=R.man.reduce((s,m)=>s+m.n,0),mh=R.man.reduce((s,m)=>s+m.h,0);
 let h='<!DOCTYPE html><html><head><meta charset="utf-8"><title>Weekly report '+e(R.a)+'</title><style>@page{size:letter;margin:10mm}body{font:11px/1.35 -apple-system,system-ui,Segoe UI,Arial,sans-serif;color:#1a1f26;margin:0}'+
  '.hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid '+acc+';padding-bottom:6px}.hd img{max-height:46px;max-width:180px}h1{font-size:17px;margin:0}h3{font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;margin:9px 0 3px;color:#333}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:2px 4px;text-align:left;vertical-align:top}th{font-size:9.5px;text-transform:uppercase;color:#666}.c{text-align:center}.cols{display:flex;gap:14px}.cols>div{flex:1;min-width:0}.ph{display:flex;gap:6px;flex-wrap:wrap}.ph figure{margin:0;width:31.5%}.ph img{width:100%;height:110px;object-fit:cover;border-radius:4px}.ph figcaption{font-size:9px;color:#555}ul{margin:0;padding-left:16px}.big{font-size:15px;font-weight:800}</style></head><body>'+
  '<div class="hd"><div>'+(CO.logo?'<img src="'+CO.logo+'">':'<b style="font-size:15px">'+e(CO.name)+'</b>')+'<h1>Weekly report: '+e(R.P.name||'Project')+'</h1><div>Week of '+e(dn(R.a))+' to '+e(dn(R.b))+(R.P.addr?' · '+e(R.P.addr):'')+'</div></div><div style="text-align:right">'+e(CO.name)+'<br>'+(g.by?'Prepared by '+e(g.by)+'<br>':'')+e(today())+'</div></div>';
 h+='<h3>Manpower</h3><table><tr><th></th>'+R.man.map(m=>'<th class="c">'+e(dn(m.d))+'</th>').join('')+'<th class="c">Week</th></tr><tr><td>Workers</td>'+R.man.map(m=>'<td class="c">'+(m.n||'')+'</td>').join('')+'<td class="c"><b>'+md+'</b> man-days</td></tr><tr><td>Hours</td>'+R.man.map(m=>'<td class="c">'+(m.h?fmt(m.h,0):'')+'</td>').join('')+'<td class="c"><b>'+fmt(mh,0)+'</b></td></tr></table>';
 if(R.prog&&R.prog.any)h+='<div style="margin-top:4px">Installed to date (from the plans): <b>'+fmt(R.prog.pct,0)+'%</b>'+(R.prog.byHrs?' · '+fmt(R.prog.dH,0)+' of '+fmt(R.prog.tH,0)+' hrs earned':'')+'</div>';
 const note=g.n[R.a];if(note)h+=sec('Summary','<div>'+e(note).replace(/\n/g,'<br>')+'</div>');
 h+=sec('Work performed',R.logs.filter(l=>l.work).length?'<table>'+R.logs.filter(l=>l.work).map(l=>'<tr><td style="width:62px"><b>'+e(dn(l.date))+'</b></td><td>'+e(l.work)+(l.wx?' <span style="color:#666">('+e(l.wx)+')</span>':'')+'</td></tr>').join('')+'</table>':'<div style="color:#666">No daily logs this week.</div>');
 const dly=R.logs.filter(l=>l.delay);h+=sec('Delays and issues',dly.length?'<ul>'+dly.map(l=>'<li><b>'+e(dn(l.date))+':</b> '+e(l.delay)+'</li>').join('')+'</ul>':'');
 h+='<div class="cols"><div>'+sec('Open RFIs ('+R.openR.length+')',R.openR.length?'<table><tr><th>#</th><th>Subject</th><th>To</th><th>Due</th><th class="c">Days</th></tr>'+R.openR.map(r=>'<tr><td>RFI-'+String(r.no||'').padStart(3,'0')+'</td><td>'+e(r.subject)+'</td><td>'+e(r.to)+'</td><td'+(r.due&&r.due<today()?' style="color:#c1121f;font-weight:700"':'')+'>'+e(r.due||'')+'</td><td class="c">'+age(new Date(r.t||Date.now()).toISOString().slice(0,10))+'</td></tr>').join('')+'</table>':'<div style="color:#666">None open.</div>')+
  (R.ans.length?sec('RFIs answered, not closed','<ul>'+R.ans.map(r=>'<li>RFI-'+String(r.no||'').padStart(3,'0')+' '+e(r.subject)+'</li>').join('')+'</ul>'):'')+'</div><div>'+
  sec('Change requests pending ('+R.cr.length+')',R.cr.length?'<table><tr><th>#</th><th>Title</th><th>Status</th><th style="text-align:right">Amount</th></tr>'+R.cr.map(r=>'<tr><td>CR-'+String(r.no||'').padStart(3,'0')+'</td><td>'+e(r.title)+'</td><td>'+e(r.status)+'</td><td style="text-align:right">'+(r.amt?money(+r.amt):'')+'</td></tr>').join('')+'</table>':'<div style="color:#666">None pending.</div>')+
  sec('Inspections',R.insp.length?'<ul>'+R.insp.map(r=>'<li>'+e(dn(r.date))+' '+e(r.title||r.kind)+': <b>'+e(r.status)+'</b></li>').join('')+'</ul>':'')+
  sec('Safety',R.saf.length?'<ul>'+R.saf.map(r=>'<li>'+e(dn(r.date))+' '+e(r.kind||'')+': '+e(r.title)+'</li>').join('')+'</ul>':'')+'</div></div>';
 h+='<div class="cols"><div>'+sec('Next week ('+e(dn(R.na))+' to '+e(dn(R.nb))+')',(R.next.length?'<ul>'+R.next.map(r=>'<li>'+e(r.title)+(r.loc?' ('+e(r.loc)+')':'')+'</li>').join('')+'</ul>':'<div style="color:#666">Nothing on the schedule.</div>')+(R.la?'<div style="margin-top:3px">Planned crew: '+R.la.map(x=>e(dn(x.d).split(' ')[0])+' <b>'+x.n+'</b>').join(' · ')+'</div>':''))+'</div><div>'+
  sec('Deliveries',R.dl.length?'<ul>'+R.dl.map(r=>'<li>'+e(r.title)+' – '+e(r.status)+'</li>').join('')+'</ul>':'')+'</div></div>';
 if(g.ph&&R.ph.length)h+=sec('Photos','<div class="ph">'+R.ph.map(p=>'<figure><img data-phid="'+esc(p.id)+'" src="'+phSrc(p)+'"><figcaption>'+e(dn(p.date))+(p.cap?' · '+e(p.cap):'')+'</figcaption></figure>').join('')+'</div>');
 return h+'</body></html>'}
function grHtml(){const g=grG(),R=grData(),e=esc;
 let h='<div class="card"><div class="pmhead"><h2>Weekly GC report</h2></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end"><button data-gr="prev" style="min-height:44px">◀ Earlier</button><label class="sub" style="font-weight:700">Week starting<input type="date" data-grf="wk" value="'+e(g.wk)+'" style="display:block;min-height:44px;font-size:16px"></label><button data-gr="next" style="min-height:44px">Later ▶</button>'+
  '<label class="sub" style="font-weight:700">Prepared by<input data-grf="by" value="'+e(g.by||'')+'" style="display:block;min-height:44px;font-size:16px;width:180px"></label><label class="sub" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-grf="ph"'+(g.ph?' checked':'')+' style="width:22px;height:22px"> Photos</label><span style="flex:1"></span><button data-gr="dl" style="min-height:44px">Download</button><button data-gr="print" class="on" style="min-height:44px">Print or PDF</button></div>'+
  '<label class="sub" style="font-weight:700;display:block;margin-top:8px">Summary for this week (optional)<textarea data-grf="note" rows="3" style="display:block;width:100%;height:76px;min-height:0;font-size:16px;font-family:inherit;margin-top:3px">'+e(g.n[g.wk]||'')+'</textarea></label>'+
  '<p class="sub" style="margin:6px 0">This week: '+R.logs.length+' daily log'+(R.logs.length===1?'':'s')+', '+R.man.reduce((s,m)=>s+m.n,0)+' man-days, '+R.openR.length+' open RFI'+(R.openR.length===1?'':'s')+', '+R.ph.length+' photo'+(R.ph.length===1?'':'s')+'. It pulls from Daily log, Timesheets, RFIs, Change requests, Inspections, Safety, Deliveries, Photos, Schedule and Crew lookahead.</p>'+
  '<div id="grMsg" class="sub"></div><iframe id="grPrev" title="Preview" style="width:100%;height:720px;border:1px solid var(--line);border-radius:10px;background:#fff;margin-top:6px"></iframe></div>';
 setTimeout(()=>{const f=document.getElementById('grPrev');if(f)f.srcdoc=grDoc()},0);return h}
pmEl.addEventListener('change',ev=>{const t=ev.target;if(!t.dataset.grf)return;const g=grG(),k=t.dataset.grf;if(k==='wk'){const m=String(t.value).match(/^(\d{4})-(\d\d)-(\d\d)$/);if(m){const d=new Date(+m[1],+m[2]-1,+m[3]);d.setDate(d.getDate()-((d.getDay()+6)%7));g.wk=dstr(d)}}else if(k==='ph')g.ph=t.checked;else if(k==='note'){if(t.value.trim())g.n[g.wk]=t.value;else delete g.n[g.wk]}else g[k]=t.value;pmSave();if(k==='note'||k==='by'){const f=document.getElementById('grPrev');if(f)f.srcdoc=grDoc()}else pmRender()});
pmEl.addEventListener('click',async ev=>{const b=ev.target.closest('[data-gr]');if(!b)return;ev.stopPropagation();const g=grG(),a=b.dataset.gr,m=document.getElementById('grMsg'),say=x=>{if(m)m.textContent=x};
 if(a==='prev'||a==='next'){const x=new Date(+g.wk.slice(0,4),+g.wk.slice(5,7)-1,+g.wk.slice(8,10));x.setDate(x.getDate()+(a==='prev'?-7:7));g.wk=dstr(x);pmSave();pmRender();return}
 if(a==='print'){const ok=await printDoc(grDoc());say(ok?'Ready. Pick Save as PDF in the print window to keep it.':'Printing is not available here. Use Download.')}
 if(a==='dl'){const ok=await dlSave(safeName('Weekly report '+((PM.proj||{}).name||'')+' '+g.wk)+'.html',grDoc());say(ok?'Saved. Open it and print, or Save as PDF.':'Download is not available here.')}});
/* ---------- field calculators. Values from NEC Chapter 9 Tables 1, 4, 5, 8 and Table 314.16(A)/(B). ---------- */
const FC_SZ=['14','12','10','8','6','4','3','2','1','1/0','2/0','3/0','4/0','250','300','350','400','500'];
const FC_CM={'14':4110,'12':6530,'10':10380,'8':16510,'6':26240,'4':41740,'3':52620,'2':66360,'1':83690,'1/0':105600,'2/0':133100,'3/0':167800,'4/0':211600,'250':250000,'300':300000,'350':350000,'400':400000,'500':500000}; /* Ch. 9 Table 8, circular mils */
const FC_THHN={'14':.0097,'12':.0133,'10':.0211,'8':.0366,'6':.0507,'4':.0824,'3':.0973,'2':.1158,'1':.1562,'1/0':.1855,'2/0':.2223,'3/0':.2679,'4/0':.3237,'250':.3970,'300':.4608,'350':.5242,'400':.5863,'500':.7073}; /* Ch. 9 Table 5, THHN/THWN-2, sq in */
const FC_EMT=[['1/2"',.304],['3/4"',.533],['1"',.864],['1-1/4"',1.496],['1-1/2"',2.036],['2"',3.356],['2-1/2"',5.858],['3"',8.846],['3-1/2"',11.545],['4"',14.753]]; /* Ch. 9 Table 4, EMT total area 100%, sq in */
const FC_BV={'18':1.5,'16':1.75,'14':2,'12':2.25,'10':2.5,'8':3,'6':5}; /* Table 314.16(B), cu in per conductor */
const FC_BOX=[['4" round/octagon x 1-1/4"',12.5],['4" round/octagon x 1-1/2"',15.5],['4" round/octagon x 2-1/8"',21.5],['4" square x 1-1/4"',18],['4" square x 1-1/2"',21],['4" square x 2-1/8"',30.3],['4-11/16" square x 1-1/4"',25.5],['4-11/16" square x 1-1/2"',29.5],['4-11/16" square x 2-1/8"',42],
 ['3x2 device x 1-1/2"',7.5],['3x2 device x 2"',10],['3x2 device x 2-1/4"',10.5],['3x2 device x 2-1/2"',12.5],['3x2 device x 2-3/4"',14],['3x2 device x 3-1/2"',18],['4x2-1/8 device x 1-1/2"',10.3],['4x2-1/8 device x 1-7/8"',13],['4x2-1/8 device x 2-1/8"',14.5],['3-3/4x2 masonry x 2-1/2"',14],['3-3/4x2 masonry x 3-1/2"',21]]; /* Table 314.16(A), cu in */
const FCK='pullsheet:calc';let FC={};try{FC=JSON.parse(store.get(FCK)||'{}')||{}}catch(e){FC={}}
const fcD={tab:'vd',vph:'1',vv:'120',vi:'16',vl:'100',vs:'12',vm:'cu',vp:'1',cs:'auto',cw:[{n:3,s:'12'},{n:1,s:'12'}],bb:'5',bx:'',br:'0',bc:{'14':0,'12':6,'10':0},bdv:'1',bds:'12',bcl:'0',bst:'0',bg:'2',bgs:'12'};
Object.keys(fcD).forEach(k=>{if(FC[k]===undefined)FC[k]=fcD[k]});const fcSave=()=>store.set(FCK,JSON.stringify(FC));
function fcVD(o){const I=+o.vi||0,L=+o.vl||0,V=+o.vv||0,cm=FC_CM[o.vs]*(+o.vp||1),K=o.vm==='al'?21.2:12.9,m=o.vph==='3'?Math.sqrt(3):2;if(!cm||!V)return null;const vd=m*K*I*L/cm;return{vd,pct:vd/V*100,end:V-vd}}
function fcVDmin(o,lim){for(const s of FC_SZ){const r=fcVD(Object.assign({},o,{vs:s}));if(r&&r.pct<=lim)return s}return null}
function fcFill(){const W=FC.cw.filter(w=>+w.n>0&&FC_THHN[w.s]),n=W.reduce((t,w)=>t+(+w.n),0),A=W.reduce((t,w)=>t+(+w.n)*FC_THHN[w.s],0),pct=n===1?53:n===2?31:40;
 const fits=FC_EMT.find(e=>A<=e[1]*pct/100+1e-9);const pick=FC.cs==='auto'?fits:FC_EMT.find(e=>e[0]===FC.cs);return{n,A,pct,fits,pick,fill:pick?A/pick[1]*100:0,ok:pick?A<=pick[1]*pct/100+1e-9:false}}
function fcBox(){const b=FC_BOX[+FC.bb],vol=(FC.bb==='x'?+FC.bx||0:(b?b[1]:0))+(+FC.br||0);let need=0,lines=[];
 Object.keys(FC.bc).forEach(s=>{const n=+FC.bc[s]||0;if(n>0){need+=n*FC_BV[s];lines.push(n+' × #'+s+' conductors = '+fmt(n*FC_BV[s],2))}});
 const big=Object.keys(FC.bc).filter(s=>+FC.bc[s]>0).sort((a,b)=>FC_BV[b]-FC_BV[a])[0]||FC.bds;
 const dv=+FC.bdv||0;if(dv){need+=dv*2*FC_BV[FC.bds];lines.push(dv+' device yoke'+(dv>1?'s':'')+' × 2 × #'+FC.bds+' = '+fmt(dv*2*FC_BV[FC.bds],2))}
 if(+FC.bcl){need+=FC_BV[big];lines.push('Internal cable clamps (1 × #'+big+') = '+fmt(FC_BV[big],2))}
 const st=Math.min(2,+FC.bst||0);if(st){need+=st*FC_BV[big];lines.push((st>1?'Fixture stud and hickey (1 each)':'Fixture stud or hickey (1 for the type)')+' × #'+big+' = '+fmt(st*FC_BV[big],2))}
 const g=+FC.bg||0;if(g){const q=1+Math.max(0,g-4)*.25;need+=q*FC_BV[FC.bgs];lines.push(g+' ground wire'+(g>1?'s':'')+' (counts as '+fmt(q,2)+') × #'+FC.bgs+' = '+fmt(q*FC_BV[FC.bgs],2))}
 return{vol,need,lines,ok:vol>=need-1e-9}}
const fcSel=(k,opts,cur)=>'<select data-fc="'+k+'" style="min-height:44px;font-size:16px">'+opts.map(o=>{const[v,l]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(v)+'"'+(String(v)===String(cur)?' selected':'')+'>'+esc(l)+'</option>'}).join('')+'</select>';
const fcNum=(k,v,w)=>'<input data-fc="'+k+'" type="number" inputmode="decimal" min="0" step="any" value="'+esc(v==null?'':v)+'" style="width:'+(w||100)+'px;min-height:44px;font-size:16px">';
const fcL=(l,x)=>'<label class="sub" style="font-weight:700;display:block">'+l+'<div style="margin-top:3px">'+x+'</div></label>';
function fcRes(){const el=document.getElementById('fcRes');if(!el)return;let h='';const good=t=>'<b style="color:var(--ok,#2f9e5b)">'+t+'</b>',bad=t=>'<b style="color:var(--warn)">'+t+'</b>';
 if(FC.tab==='vd'){const r=fcVD(FC);if(!r){el.innerHTML='';return}const m3=fcVDmin(FC,3),m5=fcVDmin(FC,5);
  h='<div style="font-size:28px;font-weight:800">'+fmt(r.vd,2)+' V <span style="font-size:18px">('+fmt(r.pct,2)+'%)</span></div><div>Voltage at the end: <b>'+fmt(r.end,1)+' V</b>. '+(r.pct<=3?good('Within 3%.'):r.pct<=5?'Over 3%, within 5%.':bad('Over 5%.'))+'</div>'+
  '<div class="sub" style="margin-top:6px">Smallest size for 3% or less: <b>'+(m3?'#'+m3:'over 500')+'</b>. For 5% or less: <b>'+(m5?'#'+m5:'over 500')+'</b>'+((+FC.vp||1)>1?' (per set, '+FC.vp+' sets)':'')+'.</div>'}
 if(FC.tab==='fill'){const r=fcFill();if(!r.n){el.innerHTML='<div class="sub">Add some wires.</div>';return}
  h='<div style="font-size:28px;font-weight:800">'+(r.pick?r.pick[0]+' EMT: '+fmt(r.fill,1)+'% full <span style="font-size:18px">(limit '+r.pct+'%)</span>':'Too much wire for 4" EMT')+'</div><div>'+r.n+' wire'+(r.n>1?'s':'')+', '+fmt(r.A,4)+' sq in. Allowed fill: '+r.pct+'% ('+(r.n===1?'1 wire':r.n===2?'2 wires':'over 2 wires')+').</div>'+
  (r.pick?'<div>'+(r.ok?good('Fits.'):bad('Too full for '+r.pick[0]+'.'))+' Smallest EMT that works: <b>'+(r.fits?r.fits[0]:'over 4"')+'</b></div>':'')}
 if(FC.tab==='bend'){el.innerHTML=bnRes();return}
 if(FC.tab==='box'){const r=fcBox();h='<div style="font-size:28px;font-weight:800">'+fmt(r.need,2)+' of '+fmt(r.vol,2)+' cu in</div><div>'+(r.ok?good('This box is big enough.'):bad('Too small. You need '+fmt(r.need-r.vol,2)+' cu in more.'))+'</div><div class="sub" style="margin-top:6px">'+r.lines.map(esc).join('<br>')+'</div>'}
 el.innerHTML=h}
function fcHtml(){const t=FC.tab;let h='<div class="card"><div class="pmhead"><h2>Field calculators</h2></div><div class="seg" style="margin-bottom:12px"><button data-fct="vd" class="'+(t==='vd'?'on':'')+'">Voltage drop</button><button data-fct="fill" class="'+(t==='fill'?'on':'')+'">Conduit fill</button><button data-fct="box" class="'+(t==='box'?'on':'')+'">Box fill</button><button data-fct="bend" class="'+(t==='bend'?'on':'')+'">Conduit bending</button></div>';
 const row=x=>'<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">'+x+'</div>';
 if(t==='vd'){h+=row(fcL('System',fcSel('vph',[['1','Single phase'],['3','Three phase']],FC.vph))+fcL('Volts',fcNum('vv',FC.vv,90))+fcL('Amps',fcNum('vi',FC.vi,90))+fcL('One-way length (ft)',fcNum('vl',FC.vl,110)))+
  row(fcL('Wire size',fcSel('vs',FC_SZ.map(x=>[x,'#'+x]),FC.vs))+fcL('Wire',fcSel('vm',[['cu','Copper'],['al','Aluminum']],FC.vm))+fcL('Sets in parallel',fcSel('vp',['1','2','3','4'],FC.vp)));
  h+='<div id="fcRes" style="margin:6px 0 10px"></div><p class="sub">VD = 2 (single phase) or 1.732 (three phase) × K × amps × length ÷ circular mils. K = 12.9 for copper and 21.2 for aluminum (an approximation). Circular mils are from NEC Chapter 9, Table 8. The 3% and 5% marks come from the informational notes to NEC 210.19(A) and 215.2(A). They are recommendations, not requirements.</p>'}
 if(t==='fill'){h+=row(fcL('Conduit',fcSel('cs',[['auto','Find the smallest EMT']].concat(FC_EMT.map(e=>[e[0],e[0]+' EMT'])),FC.cs)));
  h+='<div class="sub" style="font-weight:700;margin-bottom:4px">THHN / THWN-2 wires</div>'+FC.cw.map((w,i)=>'<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px"><input data-fcw="n" data-i="'+i+'" type="number" inputmode="numeric" min="0" value="'+esc(w.n)+'" style="width:80px;min-height:44px;font-size:16px"><span>×</span><select data-fcw="s" data-i="'+i+'" style="min-height:44px;font-size:16px">'+FC_SZ.map(x=>'<option value="'+x+'"'+(x===w.s?' selected':'')+'>#'+x+'</option>').join('')+'</select><button data-fcx="'+i+'" aria-label="Remove">Remove</button></div>').join('')+'<button data-fca="1">+ Add wire size</button>';
  h+='<div id="fcRes" style="margin:12px 0 10px"></div><p class="sub">Wire areas from NEC Chapter 9, Table 5 (THHN/THWN-2). EMT areas from Chapter 9, Table 4. Fill limits from Chapter 9, Table 1: 53% for 1 wire, 31% for 2, 40% for more than 2. Count every wire, grounds included. For bare grounds, nipples 24 inches or shorter, or other conduit types, check the tables yourself.</p>'}
 if(t==='bend')h+=bnHtml(row);
 if(t==='box'){h+=row(fcL('Box',fcSel('bb',FC_BOX.map((b,i)=>[String(i),b[0]+' ('+b[1]+' cu in)']).concat([['x','Other (type the volume)']]),FC.bb))+(FC.bb==='x'?fcL('Box volume (cu in)',fcNum('bx',FC.bx,100)):'')+fcL('Ring or extension (cu in, marked on it)',fcNum('br',FC.br,100)));
  h+='<div class="sub" style="font-weight:700;margin-bottom:4px">Wires coming into the box (not grounds, not pigtails)</div>'+row(['14','12','10','8','6'].map(s=>fcL('#'+s,'<input data-fcb="'+s+'" type="number" inputmode="numeric" min="0" value="'+esc(FC.bc[s]||0)+'" style="width:80px;min-height:44px;font-size:16px">')).join(''));
  h+=row(fcL('Devices (switch or receptacle yokes)',fcNum('bdv',FC.bdv,80))+fcL('Biggest wire on the devices',fcSel('bds',['14','12','10'].map(x=>[x,'#'+x]),FC.bds))+fcL('Internal cable clamps',fcSel('bcl',[['0','No'],['1','Yes']],FC.bcl))+fcL('Fixture stud / hickey',fcSel('bst',[['0','None'],['1','Stud or hickey'],['2','Both']],String(Math.min(2,+FC.bst||0)))));
  h+=row(fcL('Ground wires',fcNum('bg',FC.bg,80))+fcL('Biggest ground',fcSel('bgs',['14','12','10','8','6'].map(x=>[x,'#'+x]),FC.bgs)));
  h+='<div id="fcRes" style="margin:6px 0 10px"></div><p class="sub">Box volumes from NEC Table 314.16(A). Volume per wire from Table 314.16(B). Counting follows 314.16(B): each wire in counts once, each device yoke counts twice (biggest wire on it), all clamps count once, each stud or hickey counts once, and up to 4 grounds count once with each extra ground counting 1/4 (2020 and later NEC). Wires that start and end in the box (pigtails) do not count. Use the volume stamped on the box if it is different.</p>'}
 return h+'</div>'}
pmEl.addEventListener('click',e=>{const b=e.target.closest('[data-fct],[data-fca],[data-fcx]');if(!b)return;e.stopPropagation();
 if(b.dataset.fct){FC.tab=b.dataset.fct}else if(b.dataset.fca){FC.cw.push({n:1,s:'12'})}else{FC.cw.splice(+b.dataset.fcx,1)}fcSave();pmRender();fcRes()},true);
pmEl.addEventListener('input',e=>{const t=e.target;if(t.dataset.fc){FC[t.dataset.fc]=t.value;fcSave();fcRes()}else if(t.dataset.fcw){FC.cw[+t.dataset.i][t.dataset.fcw]=t.value;fcSave();fcRes()}else if(t.dataset.fcb){FC.bc[t.dataset.fcb]=t.value;fcSave();fcRes()}});
pmEl.addEventListener('change',e=>{const t=e.target;if(t.dataset.fc==='bb'||t.dataset.fc==='bt'||t.dataset.fc==='bsa'){pmRender();fcRes()}});

/* ---------- conduit bending (offsets, saddles, kicks, stubs, rolling offsets) ---------- */
/* multipliers are exact cosecants; shrink per inch of offset uses the common field constants (Bamford / Mike Holt; bender guides) */
const BN_ANG=[['10',1/16],['15',1/8],['22.5',3/16],['30',1/4],['45',3/8],['60',1/2]];
const BN_DED={'1/2"':5,'3/4"':6,'1"':8,'1-1/4"':11};/* EMT hand bender take-up; check the mark on your own bender */
const bnCsc=a=>1/Math.sin(a*Math.PI/180);
function bnFr(v){let w=Math.floor(v),f=Math.round((v-w)*16);if(f===16){w++;f=0}let fr='';if(f){let n=f,d=16;while(n%2===0){n/=2;d/=2}fr=n+'/'+d}return (w?String(w):'')+(w&&fr?' ':'')+(fr||(!w?'0':''))+'"'}
function bnIn(v){v=+v||0;const neg=v<0;v=Math.abs(v);const r=Math.round(v*16)/16;const ft=Math.floor(r/12);return (neg?'−':'')+bnFr(r)+(r>=24?" ("+ft+"' "+bnFr(r-ft*12)+")":'')}
function bnHtml(row){if(!FC.bt)FC.bt='off';if(!FC.ba)FC.ba='30';if(!FC.bsa)FC.bsa='45';if(!FC.bsz)FC.bsz='1/2"';
 const T=[['off','Offset'],['s3','3-point saddle'],['s4','4-point saddle'],['kick','Kick'],['stub','90° stub-up'],['roll','Rolling offset']];
 let h=row(fcL('What are you bending?',fcSel('bt',T,FC.bt)));const t=FC.bt;
 if(t==='off')h+=row(fcL('Offset depth (in)',fcNum('bd',FC.bd,100))+fcL('Bend angle',fcSel('ba',BN_ANG.map(a=>[a[0],a[0]+'°']),FC.ba))+fcL('Pipe end to the obstruction (in, optional)',fcNum('bD',FC.bD,120)));
 if(t==='s3')h+=row(fcL('Saddle height (in)',fcNum('bd',FC.bd,100))+fcL('Bends',fcSel('bsa',[['45','45° center, 22.5° sides'],['60','60° center, 30° sides']],FC.bsa))+fcL('Pipe end to the center of the obstruction (in, optional)',fcNum('bD',FC.bD,120)));
 if(t==='s4')h+=row(fcL('Saddle height (in)',fcNum('bd',FC.bd,100))+fcL('Obstruction width (in)',fcNum('bw',FC.bw,100))+fcL('Bend angle',fcSel('ba',BN_ANG.map(a=>[a[0],a[0]+'°']),FC.ba))+fcL('Pipe end to the near side of the obstruction (in, optional)',fcNum('bD',FC.bD,120)));
 if(t==='kick')h+=row(fcL('How far it needs to kick out (in)',fcNum('bd',FC.bd,100))+fcL('Bend angle',fcSel('ba',BN_ANG.map(a=>[a[0],a[0]+'°']),FC.ba))+fcL('Or: length of pipe past the bend (in), to find the angle',fcNum('bkl',FC.bkl,120)));
 if(t==='stub')h+=row(fcL('Stub height, back of the 90 (in)',fcNum('bH',FC.bH,100))+fcL('EMT size',fcSel('bsz',Object.keys(BN_DED).concat(['other']),FC.bsz))+(FC.bsz==='other'?fcL('Take-up on your bender (in)',fcNum('bdx',FC.bdx,100)):''));
 if(t==='roll')h+=row(fcL('Rise (in)',fcNum('bd',FC.bd,90))+fcL('Roll (in)',fcNum('brl',FC.brl,90))+fcL('Bend angle',fcSel('ba',BN_ANG.map(a=>[a[0],a[0]+'°']),FC.ba)));
 h+='<div id="fcRes" style="margin:6px 0 10px"></div><p class="sub">Distance between bends = depth × multiplier. Multipliers are exact (cosecant of the angle): 10° 5.76, 15° 3.86, 22.5° 2.61, 30° 2.00, 45° 1.41, 60° 1.15. Shrink per inch of depth uses the usual field numbers: 10° 1/16", 15° 1/8", 22.5° 3/16", 30° 1/4", 45° 3/8", 60° 1/2". 3-point saddle: 45°/22.5° puts the side marks 2.5 × height from center with 3/16" shrink per inch; 60°/30° uses 2 × height and 1/4" per inch. EMT take-up: 1/2" 5", 3/4" 6", 1" 8", 1-1/4" 11". Benders differ, so check the marks on yours. Sources: Bill Bamford, Hand Bending Conduit and Tubing (Mike Holt); NAVEDTRA Construction Electrician manual.</p>';
 return h}
function bnRes(){const t=FC.bt,d=+FC.bd||0,D=+FC.bD||0,A=BN_ANG.find(a=>a[0]===FC.ba)||BN_ANG[3],ang=+A[0],big=x=>'<div style="font-size:26px;font-weight:800">'+x+'</div>',li=a=>'<div style="margin-top:4px">'+a+'</div>';
 if(t==='stub'){const H=+FC.bH||0,k=FC.bsz==='other'?+FC.bdx||0:BN_DED[FC.bsz];if(!H||!k)return '<div class="sub">Type the stub height.</div>';return big('Mark at '+bnIn(H-k))+li('Stub height '+bnIn(H)+' minus take-up '+bnIn(k)+'. Line the mark up with the arrow on the bender and bend to 90°.')}
 if(t==='roll'){const r=+FC.brl||0;if(!d||!r)return '<div class="sub">Type the rise and the roll.</div>';const tr=Math.hypot(d,r),m=bnCsc(ang);return big('True offset '+bnIn(tr))+li('Bend it as an offset of '+bnIn(tr)+' at '+ang+'°: '+bnIn(tr*m)+' between bends, shrink '+bnIn(tr*A[1])+'.')+li('Roll the second bend so the offset lines up with the rise and the roll (square root of rise² + roll²).')}
 if(!d)return '<div class="sub">Type the depth.</div>';
 if(t==='off'){const m=bnCsc(ang),dist=d*m,sh=d*A[1];let h=big(bnIn(dist)+' between bends')+li('Two '+ang+'° bends in opposite directions. Shrink: <b>'+bnIn(sh)+'</b> (multiplier '+m.toFixed(2)+').');
  if(D)h+=li('Mark 1 (bend nearest the obstruction): <b>'+bnIn(D+sh)+'</b> from the pipe end. Mark 2: <b>'+bnIn(D+sh-dist)+'</b> from the pipe end.');return h}
 if(t==='s3'){const c=FC.bsa==='60',sd=d*(c?2:2.5),sh=d*(c?.25:3/16);let h=big('Side marks '+bnIn(sd)+' each side of center')+li((c?'60°':'45°')+' at the center mark, '+(c?'30°':'22.5°')+' at each side mark, the sides bent the opposite way. Shrink: <b>'+bnIn(sh)+'</b>.');
  if(D)h+=li('Center mark: <b>'+bnIn(D+sh)+'</b> from the pipe end. Side marks: <b>'+bnIn(D+sh-sd)+'</b> and <b>'+bnIn(D+sh+sd)+'</b>.');return h}
 if(t==='s4'){const w=+FC.bw||0,m=bnCsc(ang),dist=d*m,sh=d*A[1];let h=big(bnIn(dist)+' between each pair of bends')+li('Two '+ang+'° offsets, '+bnIn(w)+' apart (the obstruction width), going up and then back down. Shrink: '+bnIn(sh)+' per offset, <b>'+bnIn(sh*2)+'</b> total.');
  if(D){const m1=D+sh;h+=li('From the pipe end: mark 2 <b>'+bnIn(m1-dist)+'</b>, mark 1 <b>'+bnIn(m1)+'</b>, mark 3 <b>'+bnIn(m1+w)+'</b>, mark 4 <b>'+bnIn(m1+w+dist)+'</b>.')}return h}
 if(t==='kick'){const L=+FC.bkl||0;if(L){if(L<=d)return '<div class="sub">The pipe past the bend has to be longer than the kick.</div>';const a=Math.asin(d/L)*180/Math.PI;return big('Bend to '+a.toFixed(1)+'°')+li('A '+bnIn(d)+' kick over '+bnIn(L)+' of pipe. Check it with a level or angle finder as you bend.')}
  return big(bnIn(d*bnCsc(ang))+' past the bend')+li('After a '+ang+'° kick, the pipe is '+bnIn(d)+' out at '+bnIn(d*bnCsc(ang))+' past the bend.')}
 return ''}
/* ---------- panel schedules (project level, PM.panels) ---------- */
const PNV=[['208','120/208V 3-phase 4-wire',3,208,120],['240','120/240V 1-phase 3-wire',1,240,120],['480','277/480V 3-phase 4-wire',3,480,277]];
let PNS=null,PNmsg='';
const pnV=p=>PNV.find(v=>v[0]===p.v)||PNV[0];
function pnList(){if(!Array.isArray(PM.panels))PM.panels=[];return PM.panels}
function pnCur(){const l=pnList();return l.find(p=>p.id===PNS)||l[0]||null}
function pnPhase(p,n){const r=Math.floor((n-1)/2);return pnV(p)[2]===3?'ABC'[r%3]:'AB'[r%2]}
function pnOwner(p,n){for(const k of[n-2,n-4]){const c=p.ck[k];if(c&&+c.p>1&&(n-k)/2<+c.p)return k}return 0}
function pnLoad(p){const ph={A:0,B:0,C:0};Object.keys(p.ck).forEach(k=>{const n=+k,c=p.ck[k],va=+c.va||0,P=Math.max(1,+c.p||1);if(!va||n>p.sp)return;for(let j=0;j<P;j++)ph[pnPhase(p,n+2*j)]+=va/P});
 const V=pnV(p),tot=ph.A+ph.B+ph.C,amps=V[2]===3?tot/(V[3]*Math.sqrt(3)):tot/V[3];return{ph,tot,amps,ln:V[4],three:V[2]===3}}

/* ---------- demand load (2023 NEC Article 220 Part III/IV, 430.24) ---------- */
const PND_T=[['','Other (100%)'],['L','General lighting'],['R','Receptacles'],['M','Motor / HVAC'],['K','Kitchen equipment']];
const PND_OCC=[['other','Office, store, school, other (100%)'],['dwelling','Dwelling units'],['hospital','Hospital'],['hotel','Hotel / motel (no cooking in rooms)'],['warehouse','Warehouse (storage)']];
function pndGuess(d){d=String(d||'').toLowerCase();if(!d)return'';if(/light|ltg|fixture|lumin|lamp|exit|emerg/.test(d))return'L';if(/recep|rcpt|recp|\brec\b|outlet|gfci|duplex|quad/.test(d))return'R';if(/motor|rtu|ahu|\bhp\b|pump|fan|hvac|\bef-?\d|\bcu-?\d|compressor|condens|elevator|unit heater|\buh-?\d/.test(d))return'M';if(/kitchen|oven|fryer|dish|warmer|range|grill|griddle|steamer|kettle|mixer|cooler|freezer/.test(d))return'K';return''}
function pndTier(va,tiers){let left=va,out=0,prev=0;for(const [upto,f] of tiers){const span=Math.max(0,Math.min(left,upto-prev));out+=span*f;left-=span;prev=upto;if(left<=0)break}return out}
function pnDemand(p){const occ=p.occ||'other',C={L:[],R:[],M:[],K:[],'':[]};Object.keys(p.ck).forEach(k=>{const n=+k,c=p.ck[k],va=+c.va||0;if(!va||n>p.sp)return;const t=c.t!==undefined?c.t:pndGuess(c.d);C[t in C?t:''].push({n,va,cont:!!c.cont,d:c.d||''})});
 const sum=a=>a.reduce((s,x)=>s+x.va,0),rows=[];let tot=0,cont=0;
 const add=(nm,ref,conn,dem,list)=>{if(!conn)return;rows.push({nm,ref,conn,dem});tot+=dem;const cv=list.filter(x=>x.cont).reduce((s,x)=>s+x.va,0);if(cv)cont+=cv*(dem/conn)};
 let Lc=sum(C.L),Rc=sum(C.R);
 const LT={dwelling:[[3000,1],[120000,.35],[1e12,.25]],hospital:[[50000,.4],[1e12,.2]],hotel:[[20000,.5],[100000,.4],[1e12,.3]],warehouse:[[12500,1],[1e12,.5]],other:[[1e12,1]]}[occ];
 if(occ==='dwelling'){add('General lighting and receptacles','Table 220.45',Lc+Rc,pndTier(Lc+Rc,LT),C.L.concat(C.R))}
 else{add('General lighting','Table 220.45',Lc,pndTier(Lc,LT),C.L);add('Receptacles','220.47, Table 220.47',Rc,pndTier(Rc,[[10000,1],[1e12,.5]]),C.R)}
 const K=C.K,Kc=sum(K);if(Kc){const n=K.length,f=n<=2?1:n===3?.9:n===4?.8:n===5?.7:.65,two=K.map(x=>x.va).sort((a,b)=>b-a).slice(0,2).reduce((a,b)=>a+b,0);add('Kitchen equipment ('+n+' unit'+(n>1?'s':'')+', '+Math.round(f*100)+'%)','Table 220.56',Kc,Math.max(Kc*f,two),K)}
 const M=C.M,Mc=sum(M);if(Mc){const big=Math.max(...M.map(x=>x.va));add('Motors / HVAC (+25% of the largest)','430.24',Mc,Mc+big*.25,[])}
 add('Other loads','100%',sum(C['']),sum(C['']),C['']);
 const V=pnV(p),A=x=>V[2]===3?x/(V[3]*Math.sqrt(3)):x/V[3];const extra=cont*.25;
 return{rows,tot,cont,extra,feed:tot+extra,amps:A(tot),famps:A(tot+extra),occ,C}}
function pnDemHtml(p){const D=pnDemand(p),e=esc,f=v=>fmt(v,0);const list=Object.keys(p.ck).map(Number).filter(n=>n<=p.sp&&+p.ck[n].va>0).sort((a,b)=>a-b);
 let h='<div class="card"><div class="pmhead"><h2>Demand load (2023 NEC)</h2></div>';
 if(!list.length)return h+'<p class="sub" style="margin:0">Type VA on some circuits first.</p></div>';
 h+='<label class="sub" style="font-weight:700">Occupancy (for the lighting demand factors)<select data-pnocc style="display:block;min-height:44px;font-size:16px;margin-top:3px">'+PND_OCC.map(o=>'<option value="'+o[0]+'"'+((p.occ||'other')===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></label>';
 h+='<details style="margin-top:10px"><summary class="sub" style="font-weight:700;cursor:pointer;min-height:36px">Load type of each circuit (guessed from the name, change any that are wrong)</summary><div class="tbw"><table class="tb" style="min-width:0"><tr><th>#</th><th>Circuit</th><th style="text-align:right">VA</th><th>Type</th><th>Continuous (3 hrs+)</th></tr>'+
  list.map(n=>{const c=p.ck[n],t=c.t!==undefined?c.t:pndGuess(c.d);return '<tr><td>'+n+'</td><td>'+e(c.d||'')+'</td><td style="text-align:right">'+f(+c.va)+'</td><td><select data-pnt="'+n+'" style="min-height:38px">'+PND_T.map(o=>'<option value="'+o[0]+'"'+(t===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select></td><td><input type="checkbox" data-pncont="'+n+'"'+(c.cont?' checked':'')+' style="width:22px;height:22px"></td></tr>'}).join('')+'</table></div></details>';
 h+='<div class="tbw" style="margin-top:10px"><table class="tb" style="min-width:0"><tr><th>Load</th><th>NEC</th><th style="text-align:right">Connected VA</th><th style="text-align:right">Demand VA</th></tr>'+D.rows.map(r=>'<tr><td>'+e(r.nm)+'</td><td class="sub">'+e(r.ref)+'</td><td style="text-align:right">'+f(r.conn)+'</td><td style="text-align:right">'+f(r.dem)+'</td></tr>').join('')+
  '<tr style="font-weight:800"><td>Demand load</td><td></td><td></td><td style="text-align:right">'+f(D.tot)+'</td></tr>'+(D.extra?'<tr><td>Plus 25% of continuous loads</td><td class="sub">215.2(A)(1), 215.3</td><td></td><td style="text-align:right">'+f(D.extra)+'</td></tr>':'')+'</table></div>';
 h+='<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:10px"><div><div class="sub">Demand load</div><b style="font-size:20px">'+f(D.tot)+' VA</b><div class="sub">'+fmt(D.amps,1)+' A</div></div><div><div class="sub">For sizing the feeder and its breaker</div><b style="font-size:20px">'+fmt(D.famps,1)+' A</b><div class="sub">'+f(D.feed)+' VA at '+pnV(p)[3]+'V'+(pnV(p)[2]===3?' 3-phase':'')+'</div></div></div>';
 h+='<p class="sub">2023 NEC: lighting demand from Table 220.45 (dwelling 100% of the first 3,000 VA, 35% to 120,000, 25% over; hospital 40% of the first 50,000, 20% over; hotel/motel 50% of the first 20,000, 40% to 100,000, 30% over; warehouse 100% of the first 12,500, 50% over; all others 100%). Non-dwelling receptacles: Table 220.47, 100% of the first 10 kVA and 50% of the rest. Kitchen equipment: Table 220.56 (3 units 90%, 4 units 80%, 5 units 70%, 6 or more 65%), never less than the two largest. Motors: 430.24, 125% of the largest motor. Continuous loads add 25%. The lighting load must also be at least the unit load for the building area (220.42), which this does not check. Not for dwelling unit services (use the 220.82 optional method or the full standard method). Check the result before you size anything.</p>';
 return h+'</div>'}
pmEl.addEventListener('change',ev=>{const t=ev.target,p=typeof pnCur==='function'?pnCur():null;if(!p)return;
 if(t.matches('[data-pnocc]')){p.occ=t.value;pmSave();pmRender();return}
 if(t.dataset.pnt){const c=p.ck[+t.dataset.pnt];if(c){c.t=t.value;pmSave();const o=t.closest('details');pmRender();const d=document.querySelector('#pm details');if(d&&o)d.open=true}return}
 if(t.dataset.pncont){const c=p.ck[+t.dataset.pncont];if(c){c.cont=t.checked;pmSave();pmRender();const d=document.querySelector('#pm details');if(d)d.open=true}return}});
/* circuits typed on runs in the pull schedule, from every drawing in this project, like "LP1-1,3" */
function pnRuns(){const out=[],seen={};const pre=prjCur().legacy?'takeoff:':'takeoff:@'+PRJ.cur+':';
 const take=(d,key)=>{if(!d||!Array.isArray(d.items)||!Array.isArray(d.meas))return;d.meas.forEach(m=>{if(!m.ckt)return;const it=d.items.find(i=>i.id===m.item);out.push({ckt:m.ckt,name:it?it.name:'',to:m.to||'',a:it?A.list.find(x=>x.id===it.assemblyId):null})})};
 take(S,S.key);if(S.key)seen[S.key]=1;
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!k||seen[k]||!k.startsWith(pre))continue;if(prjCur().legacy&&k.startsWith('takeoff:@'))continue;try{take(JSON.parse(localStorage.getItem(k)),k)}catch(e){}}return out}
function pnParse(txt,pname){const m=String(txt).trim().match(/^(.+?)[\s\-:#]+(\d+(?:\s*[,\/&]\s*\d+)*)\s*$/);if(!m)return null;if(m[1].trim().toUpperCase()!==String(pname).trim().toUpperCase())return null;return m[2].split(/[,\/&]/).map(x=>+x.trim()).filter(x=>x>0).sort((a,b)=>a-b)}
function pnFill(p){let n=0,f=0;pnRuns().forEach(r=>{const ns=pnParse(r.ckt,p.name);if(!ns||!ns.length)return;f++;const k=ns[0],c=p.ck[k]||(p.ck[k]={});if(!c.d){c.d=r.name+(r.to?' – '+r.to:'');n++}if(ns.length>1&&!(+c.p>1))c.p=Math.min(3,ns.length);c.tk=1});return[f,n]}
function pnHtml(){const l=pnList(),p=pnCur(),e=esc;
 let h='<div class="card"><div class="pmhead"><h2>Panel schedules</h2><span class="sp"></span><button data-pn="new" class="on">+ New panel</button></div>';
 if(!l.length)return h+'<p class="sub">Add a panel, then fill in its circuits. If you type circuits like <b>LP1-1,3</b> in the Pull schedule, tap <b>Fill from takeoff</b> and they show up here.</p></div>';
 h+='<div class="seg" style="flex-wrap:wrap;margin-bottom:10px">'+l.map(x=>'<button data-pn="pick" data-id="'+x.id+'" class="'+(x===p?'on':'')+'">'+e(x.name||'Panel')+'</button>').join('')+'</div>';
 const V=pnV(p),L=pnLoad(p),f=(k,lbl,w)=>'<label class="sub" style="font-weight:700">'+lbl+'<input data-pf="'+k+'" value="'+e(p[k]||'')+'" style="display:block;width:'+w+'px;min-height:42px"></label>';
 h+='<div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap">'+f('name','Panel name',110)+'<label class="sub" style="font-weight:700">Voltage<select data-pf="v" style="display:block;min-height:42px">'+PNV.map(v=>'<option value="'+v[0]+'"'+(v===V?' selected':'')+'>'+v[1]+'</option>').join('')+'</select></label>'+
  '<label class="sub" style="font-weight:700">Spaces<select data-pf="sp" style="display:block;min-height:42px">'+[12,18,24,30,42,54,60,84].map(n=>'<option'+(n===+p.sp?' selected':'')+'>'+n+'</option>').join('')+'</select></label>'+f('main','Main (A or MLO)',110)+f('bus','Bus (A)',80)+f('loc','Location',140)+f('fed','Fed from',120)+'</div>';
 h+='<div class="bar" style="padding:10px 0;border:0;background:none;flex-wrap:wrap;gap:8px"><button data-pn="fill">Fill from takeoff</button><button data-pn="print" class="on">Print</button><button data-pn="dl">Download to print</button><button data-pn="csv">Download spreadsheet</button><span class="sp"></span><button data-pn="del" class="danger">'+(PNS==='del:'+p.id?'Tap again to delete':'Delete panel')+'</button></div>'+(PNmsg?'<div class="sub" style="margin-bottom:8px">'+e(PNmsg)+'</div>':'');
 const cell=(n,side)=>{if(n>p.sp)return'<td colspan="4"></td><td></td>';const own=pnOwner(p,n),c=p.ck[n]||{};
  const num='<td class="pnN">'+n+'</td>';
  if(own){const t='<td colspan="4" class="sub" style="text-align:center">same breaker as '+own+'</td>';return side?num+t:t+num}
  const ins='<input data-pc="d" data-n="'+n+'" value="'+e(c.d||'')+'" placeholder="Spare" style="width:100%;min-width:120px;min-height:38px">'+(c.tk?'<div class="sub" style="font-size:11px">from takeoff</div>':''),
   va='<input data-pc="va" data-n="'+n+'" type="number" inputmode="numeric" min="0" value="'+(c.va||'')+'" placeholder="VA" style="width:72px;min-height:38px">',
   po='<select data-pc="p" data-n="'+n+'" style="min-height:38px">'+[1,2,3].filter(k=>k<=V[2]||k===1||(V[2]===1&&k===2)).map(k=>'<option'+(k===(+c.p||1)?' selected':'')+'>'+k+'</option>').join('')+'</select>',
   am='<input data-pc="a" data-n="'+n+'" type="number" inputmode="numeric" min="0" value="'+(c.a||'')+'" placeholder="A" style="width:56px;min-height:38px">';
  const tds=['<td>'+ins+'</td>','<td>'+va+'</td>','<td>'+po+'</td>','<td>'+am+'</td>'];return side?num+tds.reverse().join(''):tds.join('')+num};
 h+='<div class="tbw"><table class="tb pnT" style="min-width:900px"><tr><th>Circuit</th><th>VA</th><th>Poles</th><th>Amps</th><th>#</th><th style="text-align:center">Phase</th><th>#</th><th>Amps</th><th>Poles</th><th>VA</th><th>Circuit</th></tr>';
 for(let r=0;r<Math.ceil(p.sp/2);r++){const a=2*r+1,b=2*r+2;h+='<tr>'+cell(a,0)+'<td style="text-align:center;font-weight:800">'+pnPhase(p,a)+'</td>'+cell(b,1)+'</tr>'}
 h+='</table></div>';
 h+='<div class="pnLoad" style="margin-top:12px;display:flex;gap:18px;flex-wrap:wrap"><div><div class="sub">Phase A</div><b>'+fmt(L.ph.A,0)+' VA</b><div class="sub">'+fmt(L.ph.A/L.ln,1)+' A</div></div><div><div class="sub">Phase B</div><b>'+fmt(L.ph.B,0)+' VA</b><div class="sub">'+fmt(L.ph.B/L.ln,1)+' A</div></div>'+(L.three?'<div><div class="sub">Phase C</div><b>'+fmt(L.ph.C,0)+' VA</b><div class="sub">'+fmt(L.ph.C/L.ln,1)+' A</div></div>':'')+
  '<div><div class="sub">Total connected load</div><b style="font-size:20px">'+fmt(L.tot,0)+' VA</b><div class="sub">'+fmt(L.amps,1)+' A at '+V[3]+'V'+(L.three?' 3-phase':'')+'</div></div></div><p class="sub">Connected load, as typed. The demand load (NEC demand factors) is below.</p>';
 return h+'</div>'+pnDemHtml(p)}
function pnTsv(p){const L=[['Panel',p.name],['Voltage',pnV(p)[1]],['Main',p.main||''],['Bus',p.bus||''],['Location',p.loc||''],['Fed from',p.fed||''],[],['#','Phase','Circuit','VA','Poles','Amps']];
 for(let n=1;n<=p.sp;n++){const own=pnOwner(p,n),c=p.ck[n]||{};L.push([n,pnPhase(p,n),own?'(same breaker as '+own+')':(c.d||''),own?'':(c.va||''),own?'':(c.p||(c.d?1:'')),own?'':(c.a||'')])}
 const T=pnLoad(p);L.push([],['Phase A VA',Math.round(T.ph.A)],['Phase B VA',Math.round(T.ph.B)]);if(T.three)L.push(['Phase C VA',Math.round(T.ph.C)]);L.push(['Total VA',Math.round(T.tot)],['Total A',T.amps.toFixed(1)]);
 return L.map(r=>r.map(x=>String(x).replace(/[\t\n]/g,' ')).join('\t')).join('\n')}
function pnDoc(p){const e=esc,V=pnV(p),T=pnLoad(p);const cell=(n,side)=>{if(n>p.sp)return side?'<td></td><td></td><td></td><td></td><td></td>':'<td></td><td></td><td></td><td></td><td></td>';const own=pnOwner(p,n),c=p.ck[n]||{};
  const t=own?['<td colspan="4" style="text-align:center;color:#555">↳ '+own+'</td>']:['<td>'+e(c.d||'Spare')+'</td>','<td class="r">'+(c.va||'')+'</td>','<td class="c">'+(c.d||c.a?(c.p||1):'')+'</td>','<td class="c">'+(c.a||'')+'</td>'];return side?'<td class="c n">'+n+'</td>'+t.reverse().join(''):t.join('')+'<td class="c n">'+n+'</td>'};
 let rows='';for(let r=0;r<Math.ceil(p.sp/2);r++){const a=2*r+1;rows+='<tr>'+cell(a,0)+'<td class="c"><b>'+pnPhase(p,a)+'</b></td>'+cell(a+1,1)+'</tr>'}
 return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Panel '+e(p.name)+'</title><style>body{font:12px -apple-system,system-ui,Segoe UI,sans-serif;color:#000;margin:20px}h1{font-size:22px;margin:0}table{border-collapse:collapse;width:100%;margin-top:10px}th,td{border:1px solid #777;padding:4px 5px}th{background:#eee}.r{text-align:right}.c{text-align:center}.n{background:#f4f4f4;font-weight:700}.hd td{border:0;padding:2px 12px 2px 0}@page{margin:10mm}</style></head><body>'+
 '<h1>Panel '+e(p.name)+'</h1><table class="hd" style="width:auto;margin-top:4px"><tr><td><b>Voltage:</b> '+e(V[1])+'</td><td><b>Main:</b> '+e(p.main||'')+'</td><td><b>Bus:</b> '+e(p.bus||'')+'</td></tr><tr><td><b>Location:</b> '+e(p.loc||'')+'</td><td><b>Fed from:</b> '+e(p.fed||'')+'</td><td><b>Spaces:</b> '+p.sp+'</td></tr></table>'+
 '<table><tr><th>Circuit</th><th>VA</th><th>P</th><th>A</th><th>#</th><th>Ph</th><th>#</th><th>A</th><th>P</th><th>VA</th><th>Circuit</th></tr>'+rows+'</table>'+
 '<table style="width:auto;margin-top:12px"><tr><th>Phase A</th><th>Phase B</th>'+(T.three?'<th>Phase C</th>':'')+'<th>Total connected</th></tr><tr><td class="r">'+fmt(T.ph.A,0)+' VA</td><td class="r">'+fmt(T.ph.B,0)+' VA</td>'+(T.three?'<td class="r">'+fmt(T.ph.C,0)+' VA</td>':'')+'<td class="r"><b>'+fmt(T.tot,0)+' VA, '+fmt(T.amps,1)+' A</b></td></tr></table><p style="color:#555">Connected load as entered. No demand factors applied.</p></body></html>'}
async function printDoc(html){try{const fr=document.createElement('iframe');fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(fr);fr.contentDocument.open();fr.contentDocument.write(html);fr.contentDocument.close();await new Promise(r=>setTimeout(r,250));fr.contentWindow.focus();fr.contentWindow.print();setTimeout(()=>fr.remove(),60000);return true}catch(e){return false}}
pmEl.addEventListener('click',async e=>{const b=e.target.closest('[data-pn]');if(!b)return;e.stopPropagation();const k=b.dataset.pn,p=pnCur();PNmsg='';
 if(k==='new'){const l=pnList(),id=uid();l.push({id,name:'LP'+(l.length+1),v:'208',sp:42,main:'',bus:'',loc:'',fed:'',ck:{}});PNS=id;pmSave();pmRender();return}
 if(k==='pick'){PNS=b.dataset.id;pmRender();return}if(!p)return;
 if(k==='del'){if(PNS==='del:'+p.id){PM.panels=pnList().filter(x=>x!==p);PNS=null;pmSave()}else PNS='del:'+p.id;pmRender();if(PNS&&PNS.startsWith('del:'))setTimeout(()=>{if(PNS==='del:'+p.id){PNS=p.id;if(PT==='panels')pmRender()}},4000);return}
 if(k==='fill'){const[f,n]=pnFill(p);pmSave();PNmsg=f?'Found '+f+' run'+(f>1?'s':'')+' on panel '+p.name+'. Filled '+n+' empty circuit'+(n===1?'':'s')+'.':'No runs found for panel '+p.name+'. In the Pull schedule, type circuits like '+p.name+'-1 or '+p.name+'-2,4.';pmRender();return}
 if(k==='print'){const ok=await printDoc(pnDoc(p));if(!ok){PNmsg='Printing is not available here. Use Download to print.';pmRender()}return}
 if(k==='dl'){const ok=await dlSave('Panel '+(p.name||'')+'.html',pnDoc(p));PNmsg=ok?'Saved. Open the file and print it from there.':'Download is not available here.';pmRender();return}
 if(k==='csv'){const ok=await dlSave('Panel '+(p.name||'')+'.csv','﻿'+toCsv(pnTsv(p)));if(!ok){PNmsg='Download is not available here.';pmRender()}return}},true);
pmEl.addEventListener('input',e=>{const t=e.target,p=pnCur();if(!p)return;
 if(t.dataset.pf&&t.tagName==='INPUT'){p[t.dataset.pf]=t.value;pmSave();if(t.dataset.pf==='name'){const btn=pmEl.querySelector('[data-pn=pick].on');if(btn)btn.textContent=t.value||'Panel'}return}
 if(t.dataset.pc&&t.tagName==='INPUT'){const n=+t.dataset.n,c=p.ck[n]||(p.ck[n]={});c[t.dataset.pc]=t.dataset.pc==='d'?t.value:(+t.value||0);if(t.dataset.pc==='d')delete c.tk;pmSave()}});
pmEl.addEventListener('change',e=>{const t=e.target,p=pnCur();if(!p)return;
 if(t.dataset.pf&&t.tagName==='SELECT'){p[t.dataset.pf]=t.dataset.pf==='sp'?+t.value:t.value;pmSave();pmRender();return}
 if(t.dataset.pc==='p'){const n=+t.dataset.n,c=p.ck[n]||(p.ck[n]={});c.p=+t.value;pmSave();pmRender();return}
 if(t.dataset.pc==='va'){pmRender()}});

$('#vPm').onclick=()=>showView('pm');$('#vTake').onclick=()=>showView('take');$('#vAsm').onclick=()=>showView('asm');
addEventListener('hashchange',()=>showView(hashView()));
aLoad();fillAsm();
panel();msg('Open a PDF or image drawing to begin.');
showView(hashView());
