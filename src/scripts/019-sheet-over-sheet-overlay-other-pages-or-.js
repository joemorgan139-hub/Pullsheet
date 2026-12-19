/* ===== Sheet-over-sheet overlay: other pages or other trades' files laid over this page ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
const COLS=[['#1d6fe0','Blue'],['#16a34a','Green'],['#d11fb5','Magenta'],['#ea7a00','Orange'],['#7c3aed','Purple'],['#5b6570','Gray'],['','Own colors']];
const FILES={},SRC=new Map(),OL={edit:null,al:null,tilt:false,busy:false,again:false,sig:''};
function cur(){return (S.ovl&&S.ovl[S.page])||[]}
function list(){if(!S.ovl||typeof S.ovl!=='object')S.ovl={};return S.ovl[S.page]||(S.ovl[S.page]=[])}
function byId(id){return cur().find(o=>o.id===id)}
async function openSrc(f){if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){await ensurePdf();const buf=new Uint8Array(await f.arrayBuffer());let doc;
  try{doc=await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:buf.slice(),disableFontFace:true,isOffscreenCanvasSupported:false,isImageDecoderSupported:false}).promise}catch(x){doc=await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:buf.slice(),disableWorker:true}).promise}
  return{doc,pages:doc.numPages,name:f.name,size:f.size}}
 const url=URL.createObjectURL(f),im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=()=>j(new Error('Could not open that image.'));im.src=url});return{img:im,pages:1,name:f.name,size:f.size}}
async function savedList(){if(typeof fsAll!=='function'||NOIDB)return[];const l=await fsAll(r=>(r.kind==='plan'||r.kind==='ovl')&&r.pid===PRJ.cur);return l||[]}
async function srcDoc(o){if(o.src==='page')return S.doc||S.img?{doc:S.doc,img:S.img}:null;if(FILES[o.fk])return FILES[o.fk];
 try{const l=await savedList(),r=l.find(x=>x.name+'|'+x.size===o.fk);if(r&&r.blob){const d=await openSrc(new File([r.blob],r.name,{type:r.btype||r.type||''}));FILES[o.fk]=d;return d}}catch(x){dbg('overlay saved copy failed',x)}
 return null}
function tint(cv,col){const g=cv.getContext('2d'),id=g.getImageData(0,0,cv.width,cv.height),d=id.data;const R=col?parseInt(col.slice(1,3),16):0,G=col?parseInt(col.slice(3,5),16):0,B=col?parseInt(col.slice(5,7),16):0;
 for(let i=0;i<d.length;i+=4){const l=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8,a=255-l;if(a<14){d[i+3]=0;continue}if(col){d[i]=R;d[i+1]=G;d[i+2]=B}d[i+3]=a>180?255:Math.round(a*1.4)}g.putImageData(id,0,0)}
async function srcCanvas(o){const key=(o.src==='page'?'p:'+S.key:'f:'+o.fk)+':'+o.pg+':'+(o.col||'own');if(SRC.has(key))return SRC.get(key);
 const D=await srcDoc(o);if(!D)return null;const cv=document.createElement('canvas'),cap=Math.min(typeof PCAP==='function'?PCAP()*1.6:4e6,8e6);let w,h,sc;
 if(D.doc){const pg=await D.doc.getPage(Math.min(o.pg,D.doc.numPages));const v1=pg.getViewport({scale:1});w=v1.width;h=v1.height;sc=Math.min(3,Math.sqrt(cap/(w*h)));const vp=pg.getViewport({scale:sc});cv.width=Math.floor(vp.width);cv.height=Math.floor(vp.height);const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);await pg.render({canvasContext:g,viewport:vp}).promise}
 else{w=D.img.naturalWidth;h=D.img.naturalHeight;sc=Math.min(1,Math.sqrt(cap/(w*h)));cv.width=Math.round(w*sc);cv.height=Math.round(h*sc);const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(D.img,0,0,cv.width,cv.height)}
 tint(cv,o.col);const r={cv,sc,w,h};while(SRC.size>=4){const k0=SRC.keys().next().value,o0=SRC.get(k0);o0.cv.width=o0.cv.height=0;SRC.delete(k0)}SRC.set(key,r);return r}
async function sync(){if(OL.busy){OL.again=true;return}OL.busy=true;try{do{OL.again=false;await sync0()}while(OL.again)}catch(x){dbg('overlay draw failed',x)}finally{OL.busy=false}}
async function sync0(){const st=$$('stage'),pcv=$$('pc'),ovc=$$('ov');if(!st||!pcv)return;const os=(S.doc||S.img)?cur().filter(o=>o.on!==false):[];
 [...st.querySelectorAll('canvas.olc')].forEach(c=>{if(!os.find(o=>o.id===c.dataset.id)){c.width=c.height=0;c.remove()}});
 for(const o of os){let c=st.querySelector('canvas.olc[data-id="'+o.id+'"]');if(!c){c=document.createElement('canvas');c.className='olc';c.dataset.id=o.id;st.insertBefore(c,ovc)}
  c.style.width=pcv.style.width;c.style.height=pcv.style.height;c.style.opacity=String(o.op==null?.7:o.op);
  const sig=[S.key,pcv.width,pcv.height,S.base.w,o.t.join(','),o.col||'',o.pg,o.fk||''].join('|');if(c.dataset.sig===sig)continue;
  const r=await srcCanvas(o);if(!r){o.miss=1;c.width=c.height=1;c.dataset.sig=sig;continue}o.miss=0;
  if(c.width!==pcv.width||c.height!==pcv.height){c.width=pcv.width;c.height=pcv.height}const g=c.getContext('2d'),k=pcv.width/S.base.w,t=o.t;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);
  g.setTransform(k*t[0]/r.sc,k*t[1]/r.sc,k*t[2]/r.sc,k*t[3]/r.sc,k*t[4],k*t[5]);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(r.cv,0,0);g.setTransform(1,0,0,1,0,0);c.dataset.sig=sig}
 side()}
const fwd=(t,p)=>({x:t[0]*p.x+t[2]*p.y+t[4],y:t[1]*p.x+t[3]*p.y+t[5]});
const inv=(t,p)=>{const dt=t[0]*t[3]-t[1]*t[2],x=p.x-t[4],y=p.y-t[5];return{x:(t[3]*x-t[2]*y)/dt,y:(-t[1]*x+t[0]*y)/dt}};
function label(o){return o.src==='page'?'Page '+o.pg+' of this set':(o.name||'File')+(o.pages>1?' p.'+o.pg:'')}
function side(){const L=$$('olList');if(!L)return;const os=cur(),sg=S.key+'|'+S.page+'|'+JSON.stringify(os.map(o=>[o.id,o.on,o.col,o.miss,o.pg]))+'|'+(OL.edit||'');if(sg===OL.sig)return;OL.sig=sg;
 L.innerHTML=os.length?os.map(o=>'<div class="olrow"><input type="checkbox" data-olv="'+e(o.id)+'"'+(o.on!==false?' checked':'')+' style="width:22px;height:22px" aria-label="Show"><span class="oldot" style="background:'+(o.col?psCol(o.col):'conic-gradient(#d62828,#1d6fe0,#16a34a,#d62828)')+'"></span><span class="olnm">'+e(label(o))+(o.miss?' <span class="w">(pick the file again)</span>':'')+'</span><button data-ole="'+e(o.id)+'" style="min-height:40px"'+(OL.edit===o.id?' class="on"':'')+'>Adjust</button><button data-olx="'+e(o.id)+'" style="min-height:40px" aria-label="Remove">✕</button></div>').join(''):'<div class="sub">Lay the architectural, mechanical or another trade&rsquo;s sheet over this one to check for conflicts.</div>'}
function bar(){let b=$$('olBar');const o=OL.edit&&byId(OL.edit);if(!o){if(b)b.remove();OL.edit=null;OL.al=null;side();return}
 if(!b){b=document.createElement('div');b.id='olBar';document.body.appendChild(b);
  b.addEventListener('input',ev=>{const t=ev.target,o=byId(OL.edit);if(!o)return;if(t.dataset.olop!==undefined){o.op=(+t.value)/100;const c=document.querySelector('#stage canvas.olc[data-id="'+o.id+'"]');if(c)c.style.opacity=String(o.op)}});
  b.addEventListener('change',ev=>{const t=ev.target,o=byId(OL.edit);if(!o)return;if(t.dataset.olop!==undefined){save()}if(t.dataset.oltilt!==undefined)OL.tilt=t.checked});
  b.addEventListener('click',ev=>{const x=ev.target.closest('button');if(!x)return;const o=byId(OL.edit);if(!o)return;const a=x.dataset.ola;
   if(x.dataset.olc!==undefined){o.col=x.dataset.olc;save();sync();bar();return}
   if(a==='done'){OL.edit=null;OL.al=null;bar();draw();return}
   if(a==='al'){OL.al={st:0};if(typeof setTool==='function')setTool('pan');bar();draw();return}
   if(a==='alx'){OL.al=null;bar();draw();return}
   if(a==='mv'&&OL.al&&OL.al.q1){const p=fwd(o.t,OL.al.u1);o.t[4]+=OL.al.q1.x-p.x;o.t[5]+=OL.al.q1.y-p.y;OL.al=null;save();sync();bar();draw();msg('Moved into place.');return}
   if(x.dataset.dx!==undefined){const st=(ev.shiftKey?10:2)/S.zoom;o.t[4]+=(+x.dataset.dx)*st;o.t[5]+=(+x.dataset.dy)*st;save();sync();return}
   if(a==='rot'){const cx=S.base.w/2,cy=S.base.h/2,t=o.t;o.t=[-t[1],t[0],-t[3],t[2],cx+cy-t[5],cy-cx+t[4]];save();sync();return}
   if(a==='fit'){fitT(o).then(()=>{save();sync()});return}})}
 const A=OL.al,step=!A?'':['Tap a point on the <b>colored</b> sheet. A column grid crossing or a building corner works best.','Now tap the <b>same point</b> on your sheet.','Tap a second point on the colored sheet, far from the first one.','Now tap that same point on your sheet.'][A.st];
 b.innerHTML=A?'<b>Line up</b><span style="max-width:420px">'+step+'</span>'+(A.st>=2?'<button data-ola="mv">Move only</button>':'')+'<label class="sub" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-oltilt'+(OL.tilt?' checked':'')+' style="width:22px;height:22px"> Sheets are tilted</label><button data-ola="alx">Cancel</button>'
  :'<b style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+e(label(o))+'</b>'+COLS.map(([c,n])=>'<button class="olsw'+((o.col||'')===c?' on':'')+'" data-olc="'+c+'" title="'+n+'" aria-label="'+n+'" style="background:'+(c||'conic-gradient(#d62828,#1d6fe0,#16a34a,#f2b705,#d62828)')+'"></button>').join('')+
  '<label class="sub" style="display:flex;gap:6px;align-items:center">Strength<input type="range" min="10" max="100" step="5" data-olop value="'+Math.round((o.op==null?.7:o.op)*100)+'" style="width:110px"></label>'+
  '<button data-ola="al" class="on">Line up (2 points)</button><span class="seg olnud"><button data-dx="-1" data-dy="0" aria-label="Left">←</button><button data-dx="1" data-dy="0" aria-label="Right">→</button><button data-dx="0" data-dy="-1" aria-label="Up">↑</button><button data-dx="0" data-dy="1" aria-label="Down">↓</button></span><button data-ola="rot">Turn 90°</button><button data-ola="fit">Reset</button><button data-ola="done" class="on">Done</button>';
 side()}
async function fitT(o){const r=await srcCanvas(o);if(!r){o.t=[1,0,0,1,0,0];return}const a1=S.base.w/S.base.h,a2=r.w/r.h,s=Math.abs(a1-a2)/a1<.06?S.base.w/r.w:Math.min(S.base.w/r.w,S.base.h/r.h);o.t=[s,0,0,s,0,0]}
window.olClick=function(ev){const A=OL.al,o=OL.edit&&byId(OL.edit);if(!A||!o)return false;const q=ptr(ev);
 if(A.st===0)A.u1=inv(o.t,q);else if(A.st===1)A.q1=q;else if(A.st===2)A.u2=inv(o.t,q);else{A.q2=q;
  const du={x:A.u2.x-A.u1.x,y:A.u2.y-A.u1.y},dq={x:A.q2.x-A.q1.x,y:A.q2.y-A.q1.y},lu=Math.hypot(du.x,du.y),lq=Math.hypot(dq.x,dq.y);
  if(lu<1e-6||lq<4/S.zoom){msg('Those two points are too close together. Try again with points farther apart.',true);OL.al={st:0};bar();draw();return true}
  const s=lq/lu;let th=Math.atan2(dq.y,dq.x)-Math.atan2(du.y,du.x);if(!OL.tilt)th=Math.round(th/(Math.PI/2))*(Math.PI/2);const a=s*Math.cos(th),b=s*Math.sin(th);
  const um={x:(A.u1.x+A.u2.x)/2,y:(A.u1.y+A.u2.y)/2},qm={x:(A.q1.x+A.q2.x)/2,y:(A.q1.y+A.q2.y)/2};
  o.t=[a,b,-b,a,qm.x-(a*um.x-b*um.y),qm.y-(b*um.x+a*um.y)];OL.al=null;save();sync();bar();draw();msg('Lined up. Use the arrows to fine-tune.');return true}
 A.st++;bar();draw();return true};
const prev=window.acDraw;window.acDraw=function(c){if(prev)prev(c);sync();const A=OL.al,o=OL.edit&&byId(OL.edit);if(!A||!o)return;const z=S.zoom,X=(p,col)=>{c.save();c.strokeStyle=col;c.lineWidth=2.5/z;const r=12/z;c.beginPath();c.moveTo(p.x-r,p.y);c.lineTo(p.x+r,p.y);c.moveTo(p.x,p.y-r);c.lineTo(p.x,p.y+r);c.stroke();c.beginPath();c.arc(p.x,p.y,r*.6,0,7);c.stroke();c.restore()};
 const oc=o.col||'#d11fb5';if(A.u1)X(fwd(o.t,A.u1),oc);if(A.q1)X(A.q1,'#111');if(A.u2)X(fwd(o.t,A.u2),oc);};
async function add(srcO){const o=Object.assign({id:uid(),on:true,op:.7,col:COLS[cur().length%6][0],t:[1,0,0,1,0,0]},srcO);await fitT(o);list().push(o);save();OL.edit=o.id;sync();bar();draw();msg('Laid over this page. Pick a color and strength, then tap <b>Line up</b> if it is not in the right place.')}
async function pick(){let d=$$('olDlg');if(!d){d=document.createElement('dialog');d.id='olDlg';d.style.width='min(560px,96vw)';document.body.appendChild(d);
  d.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.olq==='x'){d.close();return}
   if(b.dataset.olpg){d.close();add({src:'page',pg:+b.dataset.olpg});return}
   if(b.dataset.olsv){const l=await savedList(),r=l.find(x=>x.id===b.dataset.olsv);if(!r)return;const m=$$('olM');m.textContent='Opening…';try{const D=await openSrc(new File([r.blob],r.name,{type:r.btype||r.type||''}));FILES[r.name+'|'+r.size]=D;pages(d,D)}catch(x){m.textContent=x.message}return}
   if(b.dataset.olfp){const D=FILES[d.dataset.fk];d.close();add({src:'file',fk:d.dataset.fk,name:D.name,pages:D.pages,pg:+b.dataset.olfp});return}});
  d.addEventListener('change',async ev=>{if(ev.target.id!=='olFile')return;const f=ev.target.files[0];ev.target.value='';if(!f)return;const m=$$('olM');m.textContent='Opening '+f.name+'…';
   try{const D=await openSrc(f);const fk=f.name+'|'+f.size;FILES[fk]=D;
    if(!NOIDB&&typeof fsPut==='function'){const have=(await savedList()).some(x=>x.name+'|'+x.size===fk);if(!have){store.set('takeoff:idb','1');try{await fsPut({id:uid()+uid(),pid:PRJ.cur,kind:'ovl',name:f.name,size:f.size,type:f.type,blob:f,t:Date.now()})}finally{setTimeout(()=>store.set('takeoff:idb',''),6000)}}}
    pages(d,D)}catch(x){m.textContent=x.message||'Could not open that file.'}})}
 const sv=await savedList(),n=S.pages||1,e2=x=>e(x);
 d.innerHTML='<h2 style="margin-top:0">Lay another sheet over page '+S.page+'</h2><p class="sub" style="margin-top:0">It shows in color on top of your sheet. Your takeoff is not changed.</p>'+
  (n>1?'<h3>A page of this plan set</h3><div class="olpick">'+Array.from({length:n},(_,i)=>i+1).filter(p=>p!==S.page).map(p=>'<button data-olpg="'+p+'"><span>Page '+p+'</span><span class="sub">'+(cur().some(o=>o.src==='page'&&o.pg===p)?'already on':'')+'</span></button>').join('')+'</div>':'')+
  (sv.length?'<h3>Saved on this device</h3><div class="olpick">'+sv.filter(r=>!(typeof drawKey==='function'&&drawKey(r.name,r.size)===S.key)&&!(S.formName&&r.name===S.formName)).map(r=>'<button data-olsv="'+e2(r.id)+'"><span>'+e2(r.name)+'</span><span class="sub">'+(r.kind==='ovl'?'other trade':'plan set')+'</span></button>').join('')+'</div>':'')+
  '<h3>Another file</h3><label class="btnlike on" style="display:flex;align-items:center;justify-content:center;min-height:48px">Pick a PDF or picture<input id="olFile" type="file" accept="application/pdf,.pdf,image/*" style="position:fixed;left:-9999px"></label>'+
  '<div id="olM" class="sub" style="margin-top:6px"></div><div style="text-align:right;margin-top:10px"><button data-olq="x" style="min-height:44px">Cancel</button></div>';
 if(!d.open)d.showModal()}
function pages(d,D){const fk=D.name+'|'+D.size;d.dataset.fk=fk;if(D.pages<=1){d.close();add({src:'file',fk,name:D.name,pages:1,pg:1});return}
 d.innerHTML='<h2 style="margin-top:0">'+e(D.name)+'</h2><p class="sub" style="margin-top:0">Which page?</p><div class="olpick">'+Array.from({length:D.pages},(_,i)=>'<button data-olfp="'+(i+1)+'"><span>Page '+(i+1)+'</span></button>').join('')+'</div><div style="text-align:right;margin-top:10px"><button data-olq="x" style="min-height:44px">Cancel</button></div>'}
document.addEventListener('click',ev=>{const t=ev.target;
 if(t.closest('#olAdd')){if(!S.doc&&!S.img){msg('Open a drawing first.',true);return}pick();return}
 const ed=t.closest('[data-ole]');if(ed){const o=byId(ed.dataset.ole);if(!o)return;if(o.miss){OL.edit=null;pick();msg('Pick '+e(o.name||'the file')+' again to show it.');return}OL.edit=OL.edit===o.id?null:o.id;OL.al=null;bar();draw();return}
 const x=t.closest('[data-olx]');if(x){if(!x.dataset.s){x.dataset.s=1;x.textContent='Remove?';setTimeout(()=>{if(x.isConnected){delete x.dataset.s;x.textContent='✕'}},3000);return}const l=list(),i=l.findIndex(o=>o.id===x.dataset.olx);if(i>=0)l.splice(i,1);if(OL.edit===x.dataset.olx)OL.edit=null;save();OL.sig='';bar();sync();draw()}});
document.addEventListener('change',ev=>{const t=ev.target;if(t.dataset&&t.dataset.olv){const o=byId(t.dataset.olv);if(o){o.on=t.checked;save();sync()}}});
window.psOverlay={OL,cur,sync,fwd,inv,add,srcCanvas,FILES};
})();
