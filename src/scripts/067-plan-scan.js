/* ===== 067 (beta09s): scan a scaled plan sheet and make the 3D rooms from it =====
   Free and on the device: the sheet is drawn to pixels (1 px = 1 inch), walls are found as thick
   straight strokes (double wall lines are closed up first; thin lines, text, furniture and door swings drop out),
   rooms are the closed spaces between walls (door gaps up to 44" are sealed while looking), each room outline
   is traced and squared up, door openings are read off the walls, and on PDF sheets the text layer gives room
   names and gear tags (LP-1, MDP, T-1...). Every room found is shown on the plan; tap one to leave it out,
   then "Make 3D rooms". Each room keeps r.src (sheet, page, outline) like a traced room, plus r.set (the sheet). */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
let SC=null;/* {key,page,K,k,busy,box,pick,rooms:[{poly,name,on,doors:[{x,y,w}],gear:[{t,n,x,y}],cols:[{x,y,s}],area}]} */
const K=()=>ppf()||0;
const css=document.createElement('style');css.textContent='#scBar .scrow{flex-basis:100%;display:flex;gap:8px;align-items:center;flex-wrap:wrap}#scBar .scmiss{color:#c1121f;font-weight:700}#scBar .scseg{display:flex;gap:4px}#scBar input{min-height:40px;font-size:16px}#scBar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:40;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--panel,#fff);color:var(--ink,#111);border:1px solid var(--line,#ccc);border-radius:14px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.25);width:max-content;max-width:min(1040px,94vw);font:14px system-ui}#scBar .sp{flex:1}#scBar label{display:flex;gap:6px;align-items:center}#scBar button{min-height:46px;padding:0 14px;font-size:15px}#scBar button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}#scBar .sub{color:#555;font-size:13px}#scBar input{min-height:42px;font-size:15px}';document.head.appendChild(css);
function bar(){let b=$$('scBar');if(!SC){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='scBar';document.body.appendChild(b)}let h='';
 if(SC.busy)h='<b>Scanning the plan…</b><span class="sub">'+e(SC.busy)+'</span>';
 else if(!SC.rooms){h='<b>Scan the plan for 3D</b><span class="sub">Finds the walls, rooms and doors'+(S.doc?', room names and gear tags':'')+'.</span><span class="sp"></span><button data-sc="all" class="on">Scan the whole sheet</button><button data-sc="box" class="'+(SC.pick?'on':'')+'">'+(SC.pick?'Tap 2 corners of the area…':'Box an area first')+'</button><button data-sc="x">Cancel</button>'}
 else if(SC.mode==='wall'||SC.mode==='erase'){const n=(SC.edits||[]).length;h='<b>Fix the walls</b><span class="sub">'+(SC.mode==='wall'?'Draw a wall: tap one end, then the other.':'Rub out furniture or a wrong wall: tap one end of it, then the other.')+(SC.ept?' Now tap the other end.':'')+' Blue = walls the scan sees.</span><span class="sp"></span><span class="scseg"><button data-sc="mwall" class="'+(SC.mode==='wall'?'on':'')+'">Draw a wall</button><button data-sc="merase" class="'+(SC.mode==='erase'?'on':'')+'">Rub out</button></span>'+(n?'<button data-sc="eundo">Undo last fix</button>':'')+'<button data-sc="rescan" class="on">Scan again with '+n+' fix'+(n===1?'':'es')+'</button><button data-sc="mdone">Back</button>'}
 else if(SC.mode==='add'){h='<b>Add a missed room</b><span class="sub">Tap inside the room on the plan.</span><span class="sp"></span><button data-sc="mdone">Done</button>'}
 else{const on=SC.rooms.filter(r=>r.on),nd=on.reduce((s,r)=>s+r.doors.length,0),ng=on.reduce((s,r)=>s+r.gear.length,0),ms=missed(),sel=SC.sel&&SC.rooms.includes(SC.sel)?SC.sel:null;
  h='<b>'+SC.rooms.length+' room'+(SC.rooms.length===1?'':'s')+' found</b><span class="sub">'+on.length+' picked · '+nd+' door'+(nd===1?'':'s')+(ng?' · '+ng+' gear tag'+(ng===1?'':'s'):'')+(SC.tags&&SC.tags.length?' · '+(SC.tags.length-ms.length)+' of '+SC.tags.length+' room numbers have a room':'')+'. Drag any white dot to move a room corner. Tap a room to rename it or leave it out.</span><label class="sub">Ceiling<input id="scH" value="'+e(SC.hgt||"10'")+'" style="width:70px"></label><span class="sp"></span><button data-sc="make" class="on"'+(on.length?'':' disabled')+'>Make '+on.length+' 3D room'+(on.length===1?'':'s')+'</button><button data-sc="again">Scan again</button><button data-sc="x">Cancel</button>'+
   '<div class="scrow">'+(SC.plugs&&SC.plugs.length?'<span class="sub"><b style="color:#7b2cbf">'+SC.plugs.filter(q=>q.on).length+' of '+SC.plugs.length+' plugs</b> go in the 3D rooms (tap a purple ring to leave one out)</span>':(SC.plugs?'<span class="sub">No plug symbols read. Count them first (Count from legend), then scan again.</span>':''))+(ms.length?'<span class="scmiss">No room found for: '+ms.slice(0,8).map(t=>e(t.s)).join(', ')+(ms.length>8?' and '+(ms.length-8)+' more':'')+'</span>':'')+(SC.ocr?(SC.ocrErr?'<span class="scmiss">'+e(SC.ocrErr)+'</span>':'<span class="sub">Word reader read '+(SC.ocrN||0)+' words.</span>'):(SC.fewText||!(SC.tags&&SC.tags.length)?'<button data-sc="ocr" title="Free, runs on this device. Downloads about 7 MB the first time.">Read room names from the picture</button>':''))+'<button data-sc="madd">Add a missed room</button><button data-sc="mwall">Fix walls</button><button data-sc="showw" class="'+(SC.showW?'on':'')+'">'+(SC.showW?'Hide walls':'Show walls')+'</button></div>'+
   (sel?'<div class="scrow"><b>Room '+(SC.rooms.indexOf(sel)+1)+'</b><label class="sub">Name <input id="scNm" value="'+e(sel.name)+'" style="width:220px"></label><button data-sc="tog">'+(sel.on?'Leave it out':'Put it back')+'</button>'+(sel.cp!=null&&sel.poly.length>3?'<button data-sc="cdel" class="on">Delete this corner</button>':'')+'<button data-sc="usel">Close</button></div>':'')}
 b.innerHTML=h}
function start(){if(!(S.doc||S.img)){msg('Open a drawing first.',true);return}if(!K()){msg('Set the scale for this sheet first, then scan it.',true);return}SC={key:S.key,page:S.page,K:K(),rooms:null,box:null,pick:false};bar();draw()}
function stop(){SC=null;bar();draw()}
function wallImg(Wm,W,H,box,k){const f=Math.max(1,Math.ceil(Math.max(W,H)/2400)),w=Math.ceil(W/f),h=Math.ceil(H/f),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),im=g.createImageData(w,h),d=im.data;
 for(let y=0;y<H;y+=f)for(let x=0;x<W;x+=f)if(Wm[y*W+x]){const q=((y/f|0)*w+(x/f|0))*4;d[q]=29;d[q+1]=111;d[q+2]=214;d[q+3]=150}g.putImageData(im,0,0);return{c,x:box.x0,y:box.y0,w:W/k,h:H/k}}
/* names typed and rooms left out stay put when the sheet is scanned again */
function keep(r){const pt=r._pt||(()=>{const xs=r.poly.map(p=>p[0]),ys=r.poly.map(p=>p[1]);return[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2]})();SC.keep=(SC.keep||[]).filter(k=>!inPoly(k.pt[0],k.pt[1],r.poly));SC.keep.push({pt,name:r.renamed?r.name:null,off:!r.on})}
function applyKeep(){(SC.keep||[]).forEach(k=>{const r=SC.rooms.find(r=>inPoly(k.pt[0],k.pt[1],r.poly));if(!r)return;if(k.name){r.name=k.name;r.renamed=1}if(k.off)r.on=false})}
function missed(){return SC&&SC.rooms&&SC.tags?SC.tags.filter((t,i,a)=>!SC.rooms.some(r=>inPoly(t.x,t.y,r.poly))&&a.findIndex(u=>u.s===t.s)===i):[]}
const tick=()=>new Promise(r=>setTimeout(r,0));
/* ---- binary morphology (box kernels, separable, by running counts) ---- */
function pass1(src,W,H,r,horiz,dil){const out=new Uint8Array(W*H),n=2*r+1;if(r<=0){out.set(src);return out}
 if(!horiz){/* up and down: keep a running count per column, row by row (reads memory in order) */const c=new Int32Array(W);for(let y=0;y<=r&&y<H;y++){const b=y*W;for(let x=0;x<W;x++)if(src[b+x])c[x]++}
  for(let y=0;y<H;y++){const b=y*W;if(dil){for(let x=0;x<W;x++)out[b+x]=c[x]>0?1:0}else{for(let x=0;x<W;x++)out[b+x]=c[x]===n?1:0}
   const ad=y+r+1,rm=y-r;if(ad<H){const q=ad*W;for(let x=0;x<W;x++)if(src[q+x])c[x]++}if(rm>=0){const q=rm*W;for(let x=0;x<W;x++)if(src[q+x])c[x]--}}return out}
 const L=horiz?H:W,M=horiz?W:H,st=horiz?1:W,ls=horiz?W:1;
 for(let l=0;l<L;l++){const b=l*ls;let c=0;for(let i=-r;i<=r;i++){const j=i<0?-1:i>=M?-1:i;if(j>=0&&src[b+j*st])c++;else if(j<0&&!dil)c+=0}
  for(let m=0;m<M;m++){/* window [m-r,m+r] clipped; erosion treats outside as empty */const lo=m-r,hi=m+r,cnt=hi-lo+1-(lo<0?-lo:0)-(hi>=M?hi-M+1:0);
   out[b+m*st]=dil?(c>0?1:0):(c===n?1:0);
   const add=m+r+1,rem=m-r;if(add<M&&src[b+add*st])c++;if(rem>=0&&src[b+rem*st])c--;void cnt}}
 return out}
const dil=(a,W,H,r)=>pass1(pass1(a,W,H,r,true,true),W,H,r,false,true),ero=(a,W,H,r)=>pass1(pass1(a,W,H,r,true,false),W,H,r,false,false);
/* ---- page to pixels (1 px = 1 inch at the sheet scale, smaller on huge sheets) ---- */
async function render(){const Kp=SC.K;let pxft=12;const bw=S.base.w,bh=S.base.h;
 const box=SC.box?{x0:Math.min(SC.box[0][0],SC.box[1][0]),y0:Math.min(SC.box[0][1],SC.box[1][1]),x1:Math.max(SC.box[0][0],SC.box[1][0]),y1:Math.max(SC.box[0][1],SC.box[1][1])}:{x0:0,y0:0,x1:bw,y1:bh};
 const area=(box.x1-box.x0)*(box.y1-box.y0)/(Kp*Kp)*144;if(area>14e6)pxft=Math.max(6,12*Math.sqrt(14e6/area));
 const k=pxft/Kp,W=Math.max(1,Math.round((box.x1-box.x0)*k)),H=Math.max(1,Math.round((box.y1-box.y0)*k)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,W,H);
 let texts=[],cap=null;
 if(S.doc){const pg=await S.doc.getPage(S.page),vp=pg.getViewport({scale:k,offsetX:-box.x0*k,offsetY:-box.y0*k});let ok=false;
  /* draw every line solid black and at least ~1 px wide (screened gray backgrounds and hairlines), skip text */
  CAP={c:[],l:[]};const un=inkAll(c);try{await pg.render({canvasContext:inkCtx(g),viewport:vp}).promise;ok=true}catch(er){console.warn('scan ink',er)}finally{un()}cap=CAP;CAP=null;try{const c2=await capOps(pg,vp);if(window.psScanDbg)psScanDbg.ops=[c2.c.length,c2.l.length,cap.c.length,cap.l.length];if(c2&&c2.c.length+c2.l.length>=cap.c.length+cap.l.length)cap=c2}catch(er){console.warn('scan ops',er)}
  if(!ok){g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.fillRect(0,0,W,H);await pg.render({canvasContext:g,viewport:vp}).promise}
  try{const tc=await pg.getTextContent(),v1=pg.getViewport({scale:1});tc.items.forEach(it=>{const s=(it.str||'').trim();if(!s)return;const t=it.transform,a=Math.hypot(t[0],t[1])||1,hgt=Math.hypot(t[2],t[3])||a,ux=t[0]/a,uy=t[1]/a,w=it.width||a*s.length*.5;
   const P=[[t[4],t[5]],[t[4]+ux*w,t[5]+uy*w],[t[4]-uy*hgt,t[5]+ux*hgt],[t[4]+ux*w-uy*hgt,t[5]+uy*w+ux*hgt]].map(q=>v1.convertToViewportPoint(q[0],q[1]));const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);
   texts.push({s,x0:Math.min(...xs),y0:Math.min(...ys),x1:Math.max(...xs),y1:Math.max(...ys)})})}catch(er){}}
 else g.drawImage(S.img,-box.x0*k,-box.y0*k,bw*k,bh*k);
 const d=g.getImageData(0,0,W,H).data,D=new Uint8Array(W*H),Y=new Uint8Array(W*H);for(let i=0,j=0;j<D.length;i+=4,j++)Y[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;
 /* ink = clearly darker than the paper (pictures and scans can be gray or yellowed) */
 /* PDF: every mark is drawn black, so any coverage at all is ink (hairline fills only partly cover a pixel) */let thr=S.doc?246:185;if(!S.doc){const hs=new Uint32Array(256);for(let j=0;j<Y.length;j+=7)hs[Y[j]]++;let tot=0,acc=0;hs.forEach(v=>tot+=v);let paper=255;for(let v=255;v>=0;v--){acc+=hs[v];if(acc>=tot*.5){paper=v;break}}thr=Math.max(110,Math.min(235,paper-28))}
 for(let j=0;j<D.length;j++)D[j]=Y[j]<thr?1:0;
 /* words drawn as lines or pictures: read them with the word reader when asked (downloaded the first time) */
 {const inB=t=>t.x1>box.x0&&t.x0<box.x1&&t.y1>box.y0&&t.y0<box.y1;SC.fewText=texts.filter(inB).length<8;
  if(SC.ocr&&window.psOCR&&window.psRead){const me=SC;try{const ws=await psOCR.read({x:box.x0,y:box.y0,w:bw,h:bh},{say:t=>{if(SC===me){SC.busy=t;bar()}},stop:()=>SC!==me});
   ws.forEach(q=>{if(!texts.some(t=>t.x0<q.x1&&t.x1>q.x0&&t.y0<q.y1&&t.y1>q.y0))texts.push({s:q.s,x0:q.x0,y0:q.y0,x1:q.x1,y1:q.y1,ocr:1})});SC.ocrN=ws.length}catch(er){SC.ocrErr=er.message}}}
 /* text is not wall: blank it out */
 texts.forEach(t=>{if(t.ocr)return;const a=Math.max(0,Math.floor((t.x0-box.x0)*k)-1),b=Math.min(W-1,Math.ceil((t.x1-box.x0)*k)+1),c2=Math.max(0,Math.floor((t.y0-box.y0)*k)-1),d2=Math.min(H-1,Math.ceil((t.y1-box.y0)*k)+1);for(let y=c2;y<=d2;y++)D.fill(0,y*W+a,y*W+b+1)});
 return{W,H,D,Y,k,pxft,box,texts,pdf:!!S.doc,cap,/* a scanned picture, even inside a PDF: hardly any drawn lines */pic:!S.doc||!!(cap&&cap.l.length+cap.c.length<300)}}
/* a drawing context that makes every stroke solid black and at least ~1.3 px, dark fills black, and skips text */
let CAP=null;
/* lines and circles straight from the PDF's drawing steps (paths inside forms and groups included), in scan pixels */
async function capOps(pg,vp){const O=pdfjsLib.OPS;if(!O)return null;const ol=await pg.getOperatorList(),F=ol.fnArray,A=ol.argsArray,out={c:[],l:[]};
 const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
 let M=vp.transform.slice();const st=[];let subs=[],cur=null;const T=(x,y)=>[M[0]*x+M[2]*y+M[4],M[1]*x+M[3]*y+M[5]],sc=()=>Math.sqrt(Math.abs(M[0]*M[3]-M[1]*M[2]));
 const end=()=>{if(cur&&cur.n)subs.push(cur);cur=null},mid=(a,b,c,d)=>[(a[0]+3*b[0]+3*c[0]+d[0])/8,(a[1]+3*b[1]+3*c[1]+d[1])/8];
 const DN=window.psScanDbg&&psScanDbg.near;if(DN)out.raw=[];
 const paint=fill=>{end();if(DN)subs.forEach(q=>{if(q.p.some(p=>Math.hypot(p[0]-DN[0],p[1]-DN[1])<DN[2])&&out.raw.length<60)out.raw.push({fill,bz:q.bz,seg:q.seg.length,p:q.p.map(p=>[Math.round(p[0]),Math.round(p[1])])})});for(const q of subs){if(q.bz>=2&&q.seg.length<=1){const c=circ(q.p);if(c&&out.c.length<3e5)out.c.push([c[0],c[1],c[2],fill?1:0])}
  else if(q.seg.length>=8&&circ(q.p)){const c=circ(q.p);if(out.c.length<3e5)out.c.push([c[0],c[1],c[2],fill?1:0])}
  else if(!fill&&out.l.length<1e6)q.seg.forEach(g=>out.l.push(g))}subs=[]};
 /* a circle drawn as many short straight pieces: closed, round, every corner the same distance from the middle */
 const circ=P=>{const n=P.length,a=P[0],b=P[n-1];const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);if(!(w>0)||Math.abs(w-h)>Math.max(w,h)*.15||Math.hypot(a[0]-b[0],a[1]-b[1])>w*.12)return null;
  const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2,r=(w+h)/4;for(const p of P)if(Math.abs(Math.hypot(p[0]-cx,p[1]-cy)-r)>r*.15)return null;return[cx,cy,r]};
 const STROKE=new Set([O.stroke,O.closeStroke,O.fillStroke,O.eoFillStroke,O.closeFillStroke,O.closeEOFillStroke]),FILL=new Set([O.fill,O.eoFill]);
 for(let i=0;i<F.length;i++){const f=F[i],a=A[i];
  if(f===O.save)st.push(M.slice());else if(f===O.restore){if(st.length)M=st.pop()}else if(f===O.transform)M=mul(M,a);
  else if(f===O.paintFormXObjectBegin){st.push(M.slice());if(a&&a[0])M=mul(M,a[0])}else if(f===O.paintFormXObjectEnd){if(st.length)M=st.pop()}
  else if(f===O.constructPath){const ops=a[0],xy=a[1];let j=0;for(const o of ops){
    if(o===O.moveTo){end();cur={p:[T(xy[j],xy[j+1])],seg:[],bz:0,n:0};j+=2}
    else if(o===O.lineTo){const q=T(xy[j],xy[j+1]);j+=2;if(!cur){cur={p:[q],seg:[],bz:0,n:0};continue}cur.seg.push([cur.p[cur.p.length-1],q]);cur.p.push(q);cur.n++}
    else if(o===O.curveTo){if(cur){const p0=cur.p[cur.p.length-1],c1=T(xy[j],xy[j+1]),c2=T(xy[j+2],xy[j+3]),p3=T(xy[j+4],xy[j+5]);cur.p.push(mid(p0,c1,c2,p3),p3);cur.bz++;cur.n++}j+=6}
    else if(o===O.curveTo2||o===O.curveTo3){if(cur){const p0=cur.p[cur.p.length-1],c=T(xy[j],xy[j+1]),p3=T(xy[j+2],xy[j+3]),c1=o===O.curveTo2?p0:c,c2=o===O.curveTo2?c:p3;cur.p.push(mid(p0,c1,c2,p3),p3);cur.bz++;cur.n++}j+=4}
    else if(o===O.rectangle){end();const x=xy[j],y=xy[j+1],w=xy[j+2],h=xy[j+3];j+=4;const P4=[T(x,y),T(x+w,y),T(x+w,y+h),T(x,y+h)];subs.push({p:P4,seg:[[P4[0],P4[1]],[P4[1],P4[2]],[P4[2],P4[3]],[P4[3],P4[0]]],bz:0,n:4})}
    else if(o===O.closePath){if(cur&&cur.p.length>1){const a0=cur.p[0],b0=cur.p[cur.p.length-1];if(Math.hypot(a0[0]-b0[0],a0[1]-b0[1])>.5&&!cur.bz){cur.seg.push([b0,a0]);cur.n++}}}}
   /* pdf.js may put the paint step inside constructPath (newer builds) */}
  else if(STROKE.has(f))paint(false);else if(FILL.has(f))paint(true);else if(f===O.endPath){end();subs=[]}}
 return out}
function inkCtx(real){const lum=v=>{if(typeof v!=='string')return null;let m=v.match(/^#([0-9a-f]{6})$/i);if(m){const n=parseInt(m[1],16);return((n>>16)*77+((n>>8)&255)*150+(n&255)*29)>>8}m=v.match(/^rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i);if(m)return(+m[1]*77+ +m[2]*150+ +m[3]*29)>>8;return null};
 const minW=fn=>function(){const t=real.getTransform(),sc=Math.sqrt(Math.abs(t.a*t.d-t.b*t.c))||1,lw=real.lineWidth;if(lw*sc<1.3)real.lineWidth=1.3/sc;const r=fn.apply(real,arguments);real.lineWidth=lw;return r};
 const noop=()=>{},F={stroke:minW(real.stroke),strokeRect:minW(real.strokeRect),fillText:noop,strokeText:noop};
 /* keep the drawn lines and circles too (for symbols such as receptacles): device pixels */
 if(CAP){let sub=[],cur=null;const T=(x,y)=>{const t=real.getTransform();return[t.a*x+t.c*y+t.e,t.b*x+t.d*y+t.f]},end=()=>{if(cur&&cur.n>0)sub.push(cur);cur=null};
  const wrap=(k,f)=>{const o=real[k];F[k]=function(){try{f.apply(null,arguments)}catch(e){}return o.apply(real,arguments)}};
  wrap('beginPath',()=>{sub=[];cur=null});wrap('moveTo',(x,y)=>{end();cur={p:[T(x,y)],seg:[],bz:0,n:0}});
  wrap('lineTo',(x,y)=>{if(!cur)return;const q=T(x,y);cur.seg.push([cur.p[cur.p.length-1],q]);cur.p.push(q);cur.n++});
  wrap('bezierCurveTo',(a,b,c2,d,x,y)=>{if(!cur)return;cur.p.push(T(c2,d),T(x,y));cur.bz++;cur.n++});
  wrap('ellipse',(x,y,rx,ry,ro,a0,a1)=>{if(Math.abs(a1-a0)>6&&Math.abs(rx-ry)<Math.max(rx,ry)*.15){const q=T(x,y),t=real.getTransform(),sc=Math.sqrt(Math.abs(t.a*t.d-t.b*t.c));if(CAP.c.length<2e5)CAP.c.push([q[0],q[1],(rx+ry)/2*sc,0])}});
  wrap('arc',(x,y,r,a0,a1)=>{const q=T(x,y),t=real.getTransform(),sc=Math.sqrt(Math.abs(t.a*t.d-t.b*t.c));if(Math.abs(a1-a0)>6&&CAP.c.length<2e5)CAP.c.push([q[0],q[1],r*sc,0])});
  wrap('closePath',()=>{});
  const fin=fill=>{end();for(const q of sub){if(q.bz>=4&&q.seg.length===0){const xs=q.p.map(p=>p[0]),ys=q.p.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);if(w>0&&Math.abs(w-h)<Math.max(w,h)*.15&&CAP.c.length<2e5)CAP.c.push([(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...ys)+Math.min(...ys))/2,(w+h)/4,fill?1:0])}
   else if(!fill&&CAP.l.length<6e5)q.seg.forEach(g=>CAP.l.push(g))}sub=[]};
  /* pdf.js may build the path as a Path2D and stroke that: replay its recorded steps with the transform in force now */
  const fromP=P=>{if(!(P instanceof Path2D)||!P._ps)return false;sub=[];cur=null;for(const [k,a] of P._ps){if(k==='moveTo'){end();cur={p:[T(a[0],a[1])],seg:[],bz:0,n:0}}else if(k==='lineTo'&&cur){const q=T(a[0],a[1]);cur.seg.push([cur.p[cur.p.length-1],q]);cur.p.push(q);cur.n++}else if(k==='bezierCurveTo'&&cur){cur.p.push(T(a[2],a[3]),T(a[4],a[5]));cur.bz++;cur.n++}
   else if((k==='arc'||k==='ellipse')&&Math.abs((k==='arc'?a[4]:a[6])-(k==='arc'?a[3]:a[5]))>6){const q=T(a[0],a[1]),t=real.getTransform(),sc=Math.sqrt(Math.abs(t.a*t.d-t.b*t.c)),rr=k==='arc'?a[2]:(a[2]+a[3])/2;if(CAP.c.length<2e5)CAP.c.push([q[0],q[1],rr*sc,0])}
   else if(k==='rect'){end();const [x,y,w,h]=a,P4=[T(x,y),T(x+w,y),T(x+w,y+h),T(x,y+h)];sub.push({p:P4,seg:[[P4[0],P4[1]],[P4[1],P4[2]],[P4[2],P4[3]],[P4[3],P4[0]]],bz:0,n:4})}}return true};
  const st=F.stroke,fl=real.fill;F.stroke=function(P){if(fromP(P)){fin(false);sub=[]}else fin(false);return st.apply(null,arguments)};F.fill=function(P){if(fromP(P)){fin(true);sub=[]}else fin(true);return fl.apply(real,arguments)}}
 return new Proxy(real,{get(t,k){if(k in F)return F[k];const v=t[k];return typeof v==='function'?v.bind(t):v},
  set(t,k,v){if(k==='strokeStyle'){const L=lum(v);t[k]=L!=null&&L<248?'#000':v;return true}if(k==='fillStyle'){const L=lum(v);t[k]=L!=null&&L<245?'#000':v;return true}if(k==='globalAlpha'){t[k]=v>0.02?1:v;return true}if(k==='globalCompositeOperation'){t[k]='source-over';return true}t[k]=v;return true}})}
/* pdf.js draws transparency groups and patterns on its own scratch canvases: while scanning, make every
   off-screen canvas (never the app's on-screen ones) draw ink the same way. Returns the undo. */
function inkAll(own){const P=CanvasRenderingContext2D.prototype,mine=t=>t&&t.canvas&&(t.canvas===own||!t.canvas.isConnected);const lum=v=>{if(typeof v!=='string')return null;let m=v.match(/^#([0-9a-f]{6})$/i);if(m){const n=parseInt(m[1],16);return((n>>16)*77+((n>>8)&255)*150+(n&255)*29)>>8}m=v.match(/^rgba?\(([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i);if(m)return(+m[1]*77+ +m[2]*150+ +m[3]*29)>>8;return null};
 const keep=[];const prop=(k,f)=>{const d=Object.getOwnPropertyDescriptor(P,k);if(!d||!d.set)return;keep.push([k,d]);Object.defineProperty(P,k,{configurable:true,enumerable:d.enumerable,get:d.get,set(v){d.set.call(this,mine(this)?f(v):v)}})};
 const meth=(k,f)=>{const o=P[k];keep.push([k,{value:o,writable:true,configurable:true}]);P[k]=function(){return mine(this)?f.call(this,o,arguments):o.apply(this,arguments)}};
 prop('strokeStyle',v=>{const L=lum(v);return L!=null&&L<248?'#000':v});prop('fillStyle',v=>{const L=lum(v);return L!=null&&L<245?'#000':v});prop('globalAlpha',v=>v>0.02?1:v);
 meth('stroke',function(o,a){const t=this.getTransform(),sc=Math.sqrt(Math.abs(t.a*t.d-t.b*t.c))||1,lw=this.lineWidth;if(lw*sc<1.3)this.lineWidth=1.3/sc;const r=o.apply(this,a);this.lineWidth=lw;return r});meth('fillText',()=>{});meth('strokeText',()=>{});
 return()=>{keep.reverse().forEach(([k,d])=>Object.defineProperty(P,k,d))}}
/* ---- walls: thick, straight, not too thick ---- */
function walls(R){const {W,H,D,pxft}=R,pi=pxft/12,ri=x=>Math.max(1,Math.round(x*pi));
 let T=ero(dil(D,W,H,ri(6)),W,H,ri(6));/* close double wall lines up to ~12" apart */
 T=dil(ero(T,W,H,ri(1.5)),W,H,ri(1.5));/* drop lines thinner than ~3" */
 const len=ri(15),Hm=pass1(pass1(T,W,H,len,true,false),W,H,len,true,true),Vm=pass1(pass1(T,W,H,len,false,false),W,H,len,false,true);
 /* too thick to be a wall (filled areas, hatch, big symbols): run across the stroke over 18" */
 /* PDFs have no text drawn, so thick bands (lockers, casework against a wall) can stay; pictures still drop word blobs */
 const mx=R.pdf?ri(60):ri(18),Wm=new Uint8Array(W*H);
 for(let x=0;x<W;x++){let y=0;while(y<H){if(!Hm[y*W+x]){y++;continue}let y2=y;while(y2<H&&Hm[y2*W+x])y2++;const ok=y2-y<=mx;for(let q=y;q<y2;q++)if(Hm[q*W+x]&&ok)Wm[q*W+x]=1;y=y2}}
 for(let y=0;y<H;y++){let x=0;const b=y*W;while(x<W){if(!Vm[b+x]){x++;continue}let x2=x;while(x2<W&&Vm[b+x2])x2++;const ok=x2-x<=mx;for(let q=x;q<x2;q++)if(Vm[b+q]&&ok)Wm[b+q]=1;x=x2}}
 /* short pieces standing alone are words or furniture, not walls */
 {const lb=label(Wm,W,H),drop=new Uint8Array(lb.comps.length+1);lb.comps.forEach(c=>{const a=c.x1-c.x0+1,b=c.y1-c.y0+1,mx2=Math.max(a,b),mn=Math.min(a,b);if(mx2<ri(R.pdf?36:96))drop[c.id]=1;
  /* a small blob standing alone in a room (desk, table, bench, bed) is furniture: walls run long or join other walls */
  else if(R.pdf&&(mx2<ri(72)||mx2<ri(144)&&mn>ri(24)))drop[c.id]=1});
  /* the walls of a building join up into one network. A thick island that touches no wall (a row of lockers, a bench, casework)
     is marked; it comes out of the walls only on sheets where the outside floods in through glass fronts (see rooms) */
  var ISL=new Uint8Array(0);const isl=new Uint8Array(lb.comps.length+1);if(lb.comps.length){let mxA=0;lb.comps.forEach(c=>{if(!drop[c.id]&&c.area>mxA)mxA=c.area});const big=new Uint8Array(lb.comps.length+1);lb.comps.forEach(c=>{if(!drop[c.id]&&c.area>=mxA*.1)big[c.id]=1});
   const N=new Uint8Array(W*H);for(let i=0;i<N.length;i++)if(Wm[i]&&big[lb.L[i]])N[i]=1;const ND=dil(N,W,H,ri(4)),near=new Uint8Array(lb.comps.length+1);for(let i=0;i<N.length;i++)if(Wm[i]&&!big[lb.L[i]]&&ND[i])near[lb.L[i]]=1;
   lb.comps.forEach(c=>{if(big[c.id])return;const a=c.x1-c.x0+1,b=c.y1-c.y0+1,mx2=Math.max(a,b),mn=Math.min(a,b);if(!near[c.id])if(mx2<ri(360)&&mn>=ri(14))isl[c.id]=1})}
  for(let i=0;i<Wm.length;i++)if(Wm[i]&&drop[lb.L[i]])Wm[i]=0;
  /* islands are only taken out on sheets where the outside floods in (see rooms) */R.ISL=null;if(isl.some(v=>v)){ISL=new Uint8Array(W*H);for(let i=0;i<Wm.length;i++)if(Wm[i]&&isl[lb.L[i]])ISL[i]=1;R.ISL=ISL}}
 /* the person's fixes: walls drawn in, furniture rubbed out */
 (R.edits||[]).forEach(E=>{const ax=(E.a[0]-R.box.x0)*R.k,ay=(E.a[1]-R.box.y0)*R.k,bx=(E.b[0]-R.box.x0)*R.k,by=(E.b[1]-R.box.y0)*R.k,L=Math.hypot(bx-ax,by-ay),r=E.k==='add'?ri(3):ri(10),v=E.k==='add'?1:0;
  for(let t=0;t<=L;t+=.5){const cx=Math.round(ax+(bx-ax)*t/(L||1)),cy=Math.round(ay+(by-ay)*t/(L||1));for(let y=cy-r;y<=cy+r;y++)for(let x=cx-r;x<=cx+r;x++)if(x>=0&&y>=0&&x<W&&y<H)Wm[y*W+x]=v}});
 return{Wm,T}}
/* ---- rooms: closed spaces with door gaps sealed ---- */
function label(F,W,H){const L=new Int32Array(W*H),Q=[],comps=[];let n=0;
 /* span fill: whole runs of a row at a time (same result as a pixel flood, 4-connected) */
 for(let s=0;s<W*H;s++){if(!F[s]||L[s])continue;n++;let area=0,x0=W,y0=H,x1=0,y1=0,edge=false;Q.push(s);
  while(Q.length){const p=Q.pop();if(L[p])continue;const y=(p/W)|0,r0=y*W;let a=p,b=p;while(a>r0&&F[a-1]&&!L[a-1])a--;while(b<r0+W-1&&F[b+1]&&!L[b+1])b++;
   for(let q=a;q<=b;q++)L[q]=n;area+=b-a+1;const xa=a-r0,xb=b-r0;if(xa<x0)x0=xa;if(xb>x1)x1=xb;if(y<y0)y0=y;if(y>y1)y1=y;if(xa===0||xb===W-1||y===0||y===H-1)edge=true;
   if(y>0){let q=a-W;const e=b-W;while(q<=e){if(F[q]&&!L[q]){Q.push(q);while(q<=e&&F[q]&&!L[q])q++}else q++}}
   if(y<H-1){let q=a+W;const e=b+W;while(q<=e){if(F[q]&&!L[q]){Q.push(q);while(q<=e&&F[q]&&!L[q])q++}else q++}}}
  comps.push({id:n,area,x0,y0,x1,y1,edge})}
 return{L,comps}}
/* outline of a pixel region: walk the cracks between in and out pixels, then square it up */
function outline(M,W,H){let s=-1;for(let i=0;i<W*H;i++)if(M[i]){s=i;break}if(s<0)return null;const inn=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&M[y*W+x]===1;
 /* corners are pixel corners; walk with the region on the right (y down): right of heading (dx,dy) is (-dy,dx) */
 const sx=s%W,sy=(s-sx)/W;let x=sx,y=sy,dx=1,dy=0;const pts=[[x,y]];
 for(let g=0;g<4*(W+H)*(W+H);g++){x+=dx;y+=dy;const rx=-dy,ry=dx,pa=(qx,qy)=>inn(x+(qx>0?0:-1),y+(qy>0?0:-1));
  const AR=pa(dx+rx,dy+ry),AL=pa(dx-rx,dy-ry);let ndx=dx,ndy=dy;if(!AR){ndx=rx;ndy=ry}else if(AL){ndx=-rx;ndy=-ry}
  if(x===sx&&y===sy&&ndx===1&&ndy===0)break;if(ndx!==dx||ndy!==dy){pts.push([x,y]);dx=ndx;dy=ndy}}
 return pts}
function simplify(P,tol){if(P.length<4)return P;const keep=new Uint8Array(P.length);keep[0]=1;keep[P.length-1]=1;const st=[[0,P.length-1]];
 while(st.length){const [a,b]=st.pop();let md=0,mi=-1;const [ax,ay]=P[a],[bx,by]=P[b],L=Math.hypot(bx-ax,by-ay)||1;for(let i=a+1;i<b;i++){const d=Math.abs((bx-ax)*(ay-P[i][1])-(ax-P[i][0])*(by-ay))/L;if(d>md){md=d;mi=i}}if(md>tol){keep[mi]=1;st.push([a,mi],[mi,b])}}
 return P.filter((_,i)=>keep[i])}
/* 22t: long edges keep their angle unless they are within ~3 degrees of square; short ones (tracing noise) snap within ~11 */
let SQL=60;function sqTol(L){return L>SQL?.055:.2}
function square(P,minE){/* axis-snap each edge, drop short jogs and straight-through corners */let Q=P.map(p=>p.slice());
 for(let it=0;it<3;it++){const n=Q.length;for(let i=0;i<n;i++){const a=Q[i],b=Q[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],tl=sqTol(Math.hypot(dx,dy));if(Math.abs(dy)<=Math.abs(dx)*tl){const m=(a[1]+b[1])/2;a[1]=m;b[1]=m}else if(Math.abs(dx)<=Math.abs(dy)*tl){const m=(a[0]+b[0])/2;a[0]=m;b[0]=m}}
  Q=Q.filter((p,i)=>{const q=Q[(i+1)%Q.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>=minE});
  Q=Q.filter((p,i)=>{const a=Q[(i-1+Q.length)%Q.length],b=Q[(i+1)%Q.length];return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-6})}
 return Q}
/* split a space where wider sealing separates it into big pieces; each piece takes the space within reach,
   and what no piece reaches (a corridor joining them) is a space of its own */
function split(M,w,h,x0,y0,sealed2,W,reach,minBig,minA){const B=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=y*w+x;B[q]=M[q]&&!sealed2[(y+y0)*W+x+x0]?1:0}
 const lb=label(B,w,h),big=lb.comps.filter(c=>c.area>=minBig);if(big.length<2)return[M];
 const own=new Int32Array(w*h),dist=new Int32Array(w*h).fill(-1),Q=new Int32Array(w*h);let qh=0,qt=0;
 big.forEach((c,i)=>{for(let j=0;j<B.length;j++)if(lb.L[j]===c.id){own[j]=i+1;dist[j]=0;Q[qt++]=j}});
 while(qh<qt){const p=Q[qh++],x=p%w,d=dist[p];if(d>=reach)continue;for(const n of [x>0?p-1:-1,x<w-1?p+1:-1,p-w,p+w,x>0?p-w-1:-1,x<w-1?p-w+1:-1,x>0?p+w-1:-1,x<w-1?p+w+1:-1]){/* 8 ways: square corners */if(n<0||n>=w*h||!M[n]||dist[n]>=0)continue;dist[n]=d+1;own[n]=own[p];Q[qt++]=n}}
 const out=big.map((c,i)=>{const R=new Uint8Array(w*h);for(let j=0;j<R.length;j++)if(own[j]===i+1)R[j]=1;return R});
 const rest=new Uint8Array(w*h);for(let j=0;j<rest.length;j++)rest[j]=M[j]&&!own[j]?1:0;const lr=label(rest,w,h);lr.comps.forEach(c=>{if(c.area<minA)return;const R=new Uint8Array(w*h);for(let j=0;j<R.length;j++)if(lr.L[j]===c.id)R[j]=1;out.push(R)});
 return out}
const inPoly=(x,y,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const GEAR=[[/^(MDP|MSB|SWBD|SB|MDB)([-\s]?[A-Z0-9]{1,4})?$/i,'swbd'],[/^(MCC)([-\s]?[A-Z0-9]{1,4})?$/i,'mcc'],[/^(T|TX|XFMR|TR|XF)[-\s]?\d{1,3}[A-Z]?$/i,'xfmr'],[/^(DS|DISC|FDS|NFDS)[-\s]?[A-Z0-9]{1,4}$/i,'disc'],[/^(LP|PP|RP|HP|DP|LDP|HDP|PNL|EP|ELP|CP|EM|L|H|P)[-\s]?[A-Z0-9]{1,4}$/i,'panel']];
/* words that can be part of a room name: not circuit tags (2LB-33, LP1-2,4), mounting heights (+60"), notes or device marks */
function isName(s){s=s.trim();if(!s||s.length>30)return false;if(/^\d*[A-Z]{1,4}\d*-[\d,\s]+[A-Z]?$/i.test(s))return false;if(/^[+\-]?\d+(\s*("|'|AFF|IN))/i.test(s))return false;if(/^[\d\W]+$/.test(s)&&!/^\d{2,4}$/.test(s))return false;if(/^(GFI|GFCI|WP|USB|EX|EM|TYP|NL|IG|AFF|UON|NTS)$/i.test(s))return false;if(s.length<=2&&!/^\d{2}$/.test(s))return false;/* 22u: plan notes are not room names (CONNECT LIGHTING FIXTURE TO SWITCH, WIRE UP TO ...) */if(/^(connect|provide|install|route|extend|wire|run|mount|see|refer|verify|coordinate|feed|relocate|remove|reconnect|furnish|to|from|above|below)\b/i.test(s)||s.split(/\s+/).length>=3&&/\b(to|from|above|below|with|into)\b/i.test(s))return false;return true}
/* room numbers: 101, A224, B-102, A206-A ... A number counts when a room name sits just above it, or when it looks like the named ones (same letters, same size) */
const TAGRE=/^[A-Z]{0,2}[-.]?\d{2,4}[A-Z]?(-[A-Z0-9]{1,2})?$/i;
function roomTags(texts){const T2=(texts||[]).map(t=>({s:t.s.trim(),x:(t.x0+t.x1)/2,y:(t.y0+t.y1)/2,h:t.y1-t.y0}));
 const cand=T2.filter(t=>t.s.length>=3&&TAGRE.test(t.s)&&/\d{2}/.test(t.s)&&!gearOf(t.s)&&!/^\d+[A-Z]$/i.test(t.s)||/^\d{3,4}$/.test(t.s)&&TAGRE.test(t.s));
 /* not room numbers: sheet and project numbers in the title block (near words like SHEET, PROJECT, ASSET) */
 const TB=T2.filter(u=>/^(sheet|project|proj\.?|asset|site|drawing|dwg|job|comm\.?|file)\b|sheet (number|no)|project (number|no|#)/i.test(u.s));
 for(let i=cand.length-1;i>=0;i--){const t=cand[i];if(TB.some(u=>Math.abs(u.y-t.y)<Math.max(u.h,t.h)*4&&t.x>u.x-u.h*2&&t.x-u.x<u.h*30||u.y<t.y&&t.y-u.y<Math.max(u.h,t.h)*5&&Math.abs(u.x-t.x)<u.h*25))cand.splice(i,1)}
 const named=cand.filter(t=>T2.some(u=>u!==t&&/[A-Z]{3,}/i.test(u.s)&&isName(u.s)&&!TAGRE.test(u.s)&&!gearOf(u.s)&&Math.abs(u.x-t.x)<t.h*6&&u.y<t.y-t.h*.4&&u.y>t.y-t.h*3.2&&Math.abs(u.h-t.h)<t.h*.6));
 const cnt={};cand.forEach(t=>{cnt[t.s.toUpperCase()]=(cnt[t.s.toUpperCase()]||0)+1});/* room numbers are (nearly) unique on a sheet; fixture and device types repeat */
 const uq=t=>cnt[t.s.toUpperCase()]<=2;if(named.filter(uq).length<2)return named.filter(uq);const shape=s=>s.replace(/\d/g,'9').replace(/[A-Z]/gi,'A').replace(/-AA?$|-9$/,''),sh=new Set(named.map(t=>shape(t.s))),hs=named.map(t=>t.h).sort((a,b)=>a-b),hm=hs[hs.length>>1];
 return cand.filter(t=>uq(t)&&(named.includes(t)||sh.has(shape(t.s))&&Math.abs(t.h-hm)<hm*.25))}
/* receptacle symbols from the drawn lines: a circle (about 4-20" across on the floor) with 1-3 straight lines
   through it that run past it, parallel (duplex = 2, single = 1, 3 = special), or two crossing pairs (quad).
   A circle with an X inside it (a light) or with nothing through it (J-box, detector) is not a plug. */
/* plugs you already counted (Count tools) or marked with a receptacle symbol on this sheet count too:
   that covers sheets where the symbol is a picture the scan cannot read */
const RECRE=/recep|outlet|duplex|quad|fourplex|4-?plex|gfci|gfi|\bplug|convenience/i,RECSYM={duplex:'duplex',single:'single',quad:'quad',gfci:'duplex',wp:'duplex',usb:'duplex',half:'duplex',emdup:'duplex',r240:'special',floor:'duplex'};
function addCounted(){const P=SC.plugs,box=SC.box?{x0:Math.min(SC.box[0][0],SC.box[1][0]),y0:Math.min(SC.box[0][1],SC.box[1][1]),x1:Math.max(SC.box[0][0],SC.box[1][0]),y1:Math.max(SC.box[0][1],SC.box[1][1])}:null,inB=p=>!box||p.x>=box.x0&&p.x<=box.x1&&p.y>=box.y0&&p.y<=box.y1,near=p=>P.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<SC.K*1.2);
 const add=(p,kind,note,src)=>{if(!p||!inB(p)||near(p))return;P.push({x:p.x,y:p.y,kind,note:note||'',an:0,on:true,src})};
 (S.meas||[]).forEach(m=>{if(m.page!==S.page||m.type!=='count'||!m.pts||!m.pts[0])return;const it=(S.items||[]).find(i=>i.id===m.item);const nm=it?(it.name||'')+' '+(it.desc||''):'';if(!RECRE.test(nm))return;add(m.pts[0],/quad|four|4-?plex/i.test(nm)?'quad':/single/i.test(nm)?'single':'duplex',/gfci|gfi/i.test(nm)?'GFI':/\bwp\b|weather/i.test(nm)?'WP':/usb/i.test(nm)?'USB':'','count')});
 (S.marks||[]).forEach(m=>{if(m.page!==S.page||m.type!=='sym'||!RECSYM[m.sym]||!m.pts)return;add(m.pts[0],RECSYM[m.sym],{gfci:'GFI',wp:'WP',usb:'USB'}[m.sym]||'','mark')})}
/* plugs drawn as pictures (scanned sheets, or plan areas pasted in as images): look at the sheet closer (2.5 px per inch),
   find small round rings (about 6-16" across) and keep the ones with two lines running out past both sides (duplex), or two crossed pairs (quad) */
async function rasterPlugs(box,Kp,onTick){const s=2.5,k3=s*12/Kp,W=Math.round((box.x1-box.x0)*k3),H=Math.round((box.y1-box.y0)*k3),T=1600,ov=60,out=[];
 const rMin=Math.round(3*s),rMax=Math.round(8.5*s),pg=S.doc?await S.doc.getPage(S.page):null;
 for(let ty=0;ty<H;ty+=T-ov)for(let tx=0;tx<W;tx+=T-ov){const w=Math.min(T,W-tx),h=Math.min(T,H-ty);if(w<rMax*3||h<rMax*3)continue;
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,w,h);
  if(pg){const vp=pg.getViewport({scale:k3,offsetX:-box.x0*k3-tx,offsetY:-box.y0*k3-ty});await pg.render({canvasContext:g,viewport:vp}).promise}else g.drawImage(S.img,-box.x0*k3-tx,-box.y0*k3-ty,S.base.w*k3,S.base.h*k3);
  const d=g.getImageData(0,0,w,h).data,I=new Uint8Array(w*h);for(let i=0,j=0;j<I.length;i+=4,j++){const L=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;I[j]=L<170?(L<120?2:1):0}
  const ink=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<w&&y<h&&I[y*w+x]>0},dark=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<w&&y<h&&I[y*w+x]===2},darkL=(x,y,vx,vy)=>dark(x,y)||dark(x+vx,y+vy)||dark(x-vx,y-vy),inkN=(x,y)=>ink(x,y)||ink(x+1,y)||ink(x-1,y)||ink(x,y+1)||ink(x,y-1);
  /* candidates: small closed white spots (the inside of a ring, or a piece of it) */
  const Wt=new Uint8Array(w*h);for(let i=0;i<Wt.length;i++)Wt[i]=I[i]?0:1;const lb=label(Wt,w,h);const N=24,cs=[],sn=[];for(let a=0;a<N;a++){cs.push(Math.cos(a*2*Math.PI/N));sn.push(Math.sin(a*2*Math.PI/N))}
  const found=[];for(const cp of lb.comps){if(cp.edge||cp.area<6||cp.area>Math.PI*rMax*rMax)continue;const bw=cp.x1-cp.x0+1,bh=cp.y1-cp.y0+1;if(bw>2*rMax+2||bh>2*rMax+2)continue;
   const mx=(cp.x0+cp.x1)/2,my=(cp.y0+cp.y1)/2;if(found.some(f=>Math.hypot(f.x-mx,f.y-my)<f.r))continue;let best=null;
   for(let dy=-rMax+2;dy<=rMax-2;dy+=2)for(let dx=-rMax+2;dx<=rMax-2;dx+=2){const cx=mx+dx,cy=my+dy;for(let r=rMin;r<=rMax;r++){let n=0;for(let a=0;a<N;a++){if(inkN(cx+cs[a]*r,cy+sn[a]*r))n++;else if(a-n>3)break}if(n>=N-2&&(!best||n>best.n||n===best.n&&r>best.r))best={x:cx,y:cy,r,n}}}
   if(!best)continue;/* refine the middle to 1 px */{let b2=best;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const cx=best.x+dx,cy=best.y+dy;let n=0;for(let a=0;a<N;a++)if(inkN(cx+cs[a]*best.r,cy+sn[a]*best.r))n++;if(n>b2.n)b2={x:cx,y:cy,r:best.r,n}}best=b2}
   /* two straight lines through the ring and out past both sides that then stop (not a long grid or wall line), paper between them and inside the ring */
   const r=best.r,inkL=(x,y,vx,vy)=>ink(x,y)||ink(x+vx,y+vy)||ink(x-vx,y-vy);
   const lineAt=(ux,uy,o,lo)=>{const vx=-uy,vy=ux,P=t=>[best.x+ux*r*t+vx*o,best.y+uy*r*t+vy*o];for(const t of [-1.25,-1.12,-.7,-.35,0,.35,.7,1.12,1.25]){const q=P(t);if(!inkL(q[0],q[1],vx,vy))return false}if(!lo)for(const t of [-1.95,1.95]){const q=P(t);if(inkL(q[0],q[1],vx,vy))return false}return true};
   const pair=(ux,uy,lo)=>{const vx=-uy,vy=ux;let got=null;for(let f=.18;f<=.57&&!got;f+=.04){const o=Math.max(2,r*f);if(lineAt(ux,uy,o,lo)&&lineAt(ux,uy,-o,lo))got=o}if(!got)return false;
    /* paper: the middle between the lines, and between each line and the ring */const W0=(x,y)=>!ink(x,y);for(const t of [0])if(!W0(best.x+ux*r*t,best.y+uy*r*t))return false;
    for(const sd of [1,-1]){const o2=sd*(got+r)/2;if(!W0(best.x+vx*o2,best.y+vy*o2))return false}return true};
   /* stems on one side only (through the ring and out one side; paper past the other side) */
   const lineOne=(ux,uy,o,sd)=>{const vx=-uy,vy=ux,P=t=>[best.x+(ux*r*t+vx*o)*1,best.y+(uy*r*t+vy*o)*1];for(const t of [-.6,-.3,0,.3,.6,1.12,1.3,1.5]){const q=P(t*sd);if(!darkL(q[0],q[1],vx,vy))return false}for(const t of [-1.25,-1.45]){const q=P(t*sd);if(ink(q[0],q[1]))return false}return true};
   const one=(ux,uy)=>{const vx=-uy,vy=ux;for(const sd of [1,-1])for(let f=.18;f<=.5;f+=.04){const o=Math.max(2,r*f);if(lineOne(ux,uy,o,sd)&&lineOne(ux,uy,-o,sd)&&!ink(best.x,best.y)&&!ink(best.x-ux*r*1.25*sd,best.y-uy*r*1.25*sd)&&[[2.4,0],[1.35,o+r*.45],[1.35,-o-r*.45],[1.35,0]].every(([t,w])=>!ink(best.x+ux*r*t*sd+vx*w,best.y+uy*r*t*sd+vy*w))&&/* not a letter in a word: words have letters on both sides */!([1.6,1.9,2.3].some(m=>ink(best.x+vx*r*m,best.y+vy*r*m))&&[1.6,1.9,2.3].some(m=>ink(best.x-vx*r*m,best.y-vy*r*m))))return sd}return 0};
   let H2=pair(1,0),V2=pair(0,1);if(window.psScanDbg&&psScanDbg.rp)psScanDbg.rp.push({x:best.x,y:best.y,r,n:best.n,H2,V2,h1:[.22,.3,.38,.46,.54].map(f=>[lineAt(1,0,r*f),lineAt(1,0,-r*f),lineAt(0,1,r*f,1),lineAt(0,1,-r*f,1)].map(Number).join(''))});/* a quad: once one pair is clear, the crossing pair only has to run through */if(H2&&!V2)V2=pair(0,1,1);else if(V2&&!H2)H2=pair(1,0,1);let kind=H2&&V2?'quad':H2||V2?'duplex':null;let oneAn=null;if(!kind){if(one(0,1))oneAn=90;else if(one(1,0))oneAn=0;if(oneAn!==null)kind='duplex'}if(!kind)continue;
   /* a light (X inside) has lines only inside; a ring on a wall line has one line, not two: both ruled out above */
   found.push({x:best.x,y:best.y,r,kind,an:oneAn!==null?oneAn:H2&&!V2?0:90});}
  found.forEach(f=>{const X=f.x+tx,Y=f.y+ty;if(!out.some(o=>Math.hypot(o.X-X,o.Y-Y)<f.r))out.push({X,Y,x:box.x0+X/k3,y:box.y0+Y/k3,kind:f.kind,an:f.an,r:f.r/s})});
  if(onTick)await onTick()}
 return out}
/* plugs in any drawing style: find the receptacle rows of the sheet's own legend, take the symbol left of each name,
   and look for that same picture on the plan (the Auto-count matcher, turned both ways) */
let LGU=[];
async function legendPlugs(texts,box,Kp){if(!window.psRead||!psRead.legendSymbols||!window.psAuto||!psAuto.core)return[];
 const bad=/^(provide|connect|install|all|each|verify|see|refer|mount|where|notes?|contractor)\b/i;
 const NOTREC=/\b(data|tele|phone|comm|tv|catv|cable|speaker|fire|smoke|light|fixture|switch|j-?box|junction|floor box|microphone|av)\b/i,isRec=t=>RECRE.test(t.s)&&!NOTREC.test(t.s);
 let rows=texts.filter(t=>isRec(t)&&t.s.trim().length>=6&&t.s.trim().length<=60&&!bad.test(t.s.trim())&&!/^["'(*]|=/.test(t.s.trim())&&!/\b(shall|must|be|is|are|per|existing to remain)\b/i.test(t.s));if(window.psScanDbg)psScanDbg.rows=rows.map(t=>[t.s,Math.round(t.x0),Math.round(t.y0)]);/* only rows under a real legend heading; numbered keyed-note lists are not legends */
 const heads=texts.filter(t=>/legend|symbol(s)?\b/i.test(t.s)&&t.s.trim().length<=60);
 rows=rows.filter(t=>t.s.trim().length<=45&&!/coordinate|provide|install|contractor|architect|verify/i.test(t.s)&&heads.some(H=>{const h=Math.max(2,H.y1-H.y0);return t.y0>H.y0&&t.y0-H.y0<h*60&&t.x0>H.x0-h*25&&t.x0-H.x0<h*40}));
 LGU=rows.map(t=>{const h=Math.max(2,t.y1-t.y0);return{x0:t.x0-Math.max(h*9,Kp*3),y0:t.y0-h,x1:t.x1+h,y1:t.y1+h}});if(!rows.length)return[];
 const cache={},defs=[],seenB=[];
 const symLeft=async t=>{const h=Math.max(2,t.y1-t.y0),sz=Math.max(h*6,Kp*4.5),W0=Math.max(h*9,Kp*3),bx={x:t.x0-W0,y:(t.y0+t.y1)/2-sz/2,w:W0-.5,h:sz};let syms=[];try{syms=await psRead.legendSymbols(bx)}catch(er){return null}
  const yc=(t.y0+t.y1)/2,sm=syms.filter(q=>q.b.x+q.b.w<=t.x0+1&&Math.abs(q.b.y+q.b.h/2-yc)<Math.max(h*.9,q.b.h*.5)).sort((a,b)=>Math.abs(a.b.y+a.b.h/2-yc)-Math.abs(b.b.y+b.b.h/2-yc))[0];if(!sm)return null;const inch=Math.max(sm.b.w,sm.b.h)/Kp*12;const thin=Math.min(sm.b.w,sm.b.h)/Kp*12;return inch>=3&&inch<=30&&thin>=2?sm:null};
 const t0=Date.now();for(const t of rows.slice(0,8)){if(Date.now()-t0>20000)break;const sm=await symLeft(t);if(!sm||seenB.some(b=>Math.abs(b.x-sm.b.x)<1&&Math.abs(b.y-sm.b.y)<1))continue;seenB.push(sm.b);const nm=t.s;
  defs.push({rec:true,t,sm,kind:/quad|four|4-?plex/i.test(nm)?'quad':/single/i.test(nm)?'single':'duplex',note:/gfci|gfi|ground.?fault/i.test(nm)?'GFI':/\bwp\b|weather/i.test(nm)?'WP':/usb/i.test(nm)?'USB':''});
  /* the other rows of the same legend column, so look-alike symbols (data, phone, J-box) can claim their own spots */
  const h=Math.max(2,t.y1-t.y0);const col=texts.filter(u=>u!==t&&Math.abs(u.x0-t.x0)<h*2&&Math.abs(u.y0-t.y0)<h*30&&!isRec(u)&&u.s.trim().length>=3&&u.s.trim().length<=45).slice(0,8);
  for(const u of col){const so=await symLeft(u);if(so&&!seenB.some(b=>Math.abs(b.x-so.b.x)<1&&Math.abs(b.y-so.b.y)<1)){seenB.push(so.b);defs.push({rec:false,t:u,sm:so})}}}
 if(!defs.some(d=>d.rec))return[];
 /* check each find against the legend picture itself, closer up (any of 4 turns), so wall hatching and look-alikes drop out */
 const bw=box.x1-box.x0,bh=box.y1-box.y0,kv=Math.min(3,Math.sqrt(12e6/Math.max(1,bw*bh)));let BIG=null;try{BIG=await psRead.renderCrop({x:box.x0,y:box.y0,w:bw,h:bh},kv)}catch(er){BIG=null}
 const rot=(a,W,H)=>{const o=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)o[x*H+(H-1-y)]=a[y*W+x];return o};
 for(const d of defs){try{const T=await psRead.renderCrop(d.sm.b,kv);const R4=[{a:T.a,W:T.W,H:T.H}];for(let i=1;i<4;i++){const p=R4[i-1];R4.push({a:rot(p.a,p.W,p.H),W:p.H,H:p.W})}
   R4.forEach(t=>{let m=0;for(const v of t.a)m+=v;t.m=m/t.a.length;let q=0;for(const v of t.a)q+=(v-t.m)*(v-t.m);t.q=Math.sqrt(q)});d.T=R4}catch(er){d.T=null}}
 const verify=(d,f)=>{if(!BIG||!d.T)return 0;let best=0;const cx=(f.x-box.x0)*kv,cy=(f.y-box.y0)*kv;for(const t of d.T){if(t.q<1)continue;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const x0=Math.round(cx-t.W/2)+dx,y0=Math.round(cy-t.H/2)+dy;if(x0<0||y0<0||x0+t.W>BIG.W||y0+t.H>BIG.H)continue;
   let sb=0;for(let y=0;y<t.H;y++){const r=(y0+y)*BIG.W+x0;for(let x=0;x<t.W;x++)sb+=BIG.a[r+x]}const mb=sb/(t.W*t.H);let ab=0,bb=0;for(let y=0;y<t.H;y++){const r=(y0+y)*BIG.W+x0,rt=y*t.W;for(let x=0;x<t.W;x++){const b=BIG.a[r+x]-mb,a=t.a[rt+x]-t.m;ab+=a*b;bb+=b*b}}const v=bb>1?ab/(t.q*Math.sqrt(bb)):0;if(v>best)best=v}}return best};
 const all=[],used=defs.map(d=>({x0:d.sm.b.x-Kp,y0:d.sm.b.y-Kp,x1:d.t.x1+Kp,y1:d.sm.b.y+d.sm.b.h+Kp}));
 for(const d of defs.slice(0,14)){if(Date.now()-t0>90000)break;let m=null;try{m=await psAuto.core(d.sm.b,{quiet:1,rot:true,cache})}catch(er){m=null}if(!m)continue;const hits=m.filter(f=>f.s>=.74&&f.x>=box.x0&&f.x<=box.x1&&f.y>=box.y0&&f.y<=box.y1);if(d.rec&&hits.length>400)continue;hits.sort((a,b)=>b.s-a.s).slice(0,300).forEach(f=>{const v=verify(d,f);if(v>=.6)all.push({f:Object.assign({},f,{s:v}),d})})}
 LGU=LGU.concat(used);
 if(window.psScanDbg)psScanDbg.lg=defs.map(d=>({n:d.t.s,rec:d.rec,b:d.sm.b,hits:all.filter(a=>a.d===d).length}));
 /* a plug is never drawn on top of words */const onText=f=>texts.some(t=>f.x>=t.x0&&f.x<=t.x1&&f.y>=t.y0&&f.y<=t.y1);
 const out=[];all.sort((a,b)=>b.f.s-a.f.s).forEach(({f,d})=>{if(used.some(L=>f.x>=L.x0&&f.x<=L.x1&&f.y>=L.y0&&f.y<=L.y1))return;if(onText(f))return;if(out.some(o=>Math.hypot(o.x-f.x,o.y-f.y)<Math.max(o.r,f.r)*1.2))return;
  out.push({x:f.x,y:f.y,r:f.r,s:f.s,rec:d.rec,kind:d.kind,note:d.note,an:f.w>f.h*1.15?0:f.h>f.w*1.15?90:0})});
 return out.filter(o=>o.rec&&o.s>=.72)}
function findPlugs(cap,pi,tin){const out=[],L=cap.l,cell=Math.max(8,Math.round(24*pi)),G=new Map(),key=(x,y)=>Math.floor(x/cell)+','+Math.floor(y/cell);
 L.forEach((g,i)=>{const mx=(g[0][0]+g[1][0])/2,my=(g[0][1]+g[1][1])/2,k=key(mx,my);let a=G.get(k);if(!a)G.set(k,a=[]);a.push(i)});
 const seen=[];for(const [cx,cy,r,filled] of cap.c){if(r<2*pi||r>10*pi)continue;if(seen.some(q=>Math.hypot(q[0]-cx,q[1]-cy)<r*.5))continue;
  const near=[];for(let gx=-1;gx<=1;gx++)for(let gy=-1;gy<=1;gy++){const a=G.get(key(cx+gx*cell,cy+gy*cell));if(a)near.push(...a)}
  const thru=[];for(const i of near){const [a,b]=L[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<r*.5||len>r*4.2)continue;const ux=dx/len,uy=dy/len,t=(cx-a[0])*ux+(cy-a[1])*uy,dd=Math.abs((cx-a[0])*uy-(cy-a[1])*ux);
   /* through the circle and out both sides, or (another common style) stems on one side only: through or starting at the circle edge */const both=len>=r*2.25&&t>=r*.9&&t<=len-r*.9,one=!both&&dd<=r*.6&&len<=r*3.2&&(t>=r*.75&&t<=r*1.15&&len-t>=r*1.4||t<=len-r*.75&&t>=len-r*1.15&&t>=r*1.4||t<=-r*.8&&t>=-r*1.15&&len>=r*.6||t>=len+r*.8&&t<=len+r*1.15&&len>=r*.6);
   if(dd>r*.75||!both&&!one)continue;/* passes through the circle and comes out both sides */let vx=ux,vy=uy;if(vy<0||vy===0&&vx<0){vx=-vx;vy=-vy}const an=Math.atan2(vy,vx)*180/Math.PI%180;thru.push({an,one,dd:(cx-a[0])*vy-(cy-a[1])*vx})}
  if(!thru.length)continue;const grp=[];thru.forEach(q=>{const g=grp.find(g=>Math.min(Math.abs(g.an-q.an),180-Math.abs(g.an-q.an))<8);if(g)g.n.push(q);else grp.push({an:q.an,n:[q]})});
  /* drop a doubled line (same offset drawn twice) */grp.forEach(g=>{const u=[];g.n.forEach(q=>{if(!u.some(v=>Math.abs(v.dd-q.dd)<r*.08))u.push(q)});g.n=u});
  let kind=null;if(grp.length===1)kind=grp[0].n.some(q=>q.one)?(grp[0].n.length===2&&grp[0].n.every(q=>q.one)&&Math.abs(grp[0].n[0].dd+grp[0].n[1].dd)<r*.25?'duplex':null):g1(grp[0].n.length);else if(grp.length===2&&grp.every(g=>g.n.length===2)&&Math.abs(Math.abs(grp[0].an-grp[1].an)-90)<10)kind='quad';
  function g1(n){return n===1?'single':n===2?'duplex':n===3?'special':null}
  if(!kind)continue;seen.push([cx,cy]);const an=grp[0].an;
  out.push({x:cx,y:cy,r,kind,filled:!!filled,an})}
 return out}
function gearOf(s){s=s.trim();if(s.length>9)return null;for(const [re,t] of GEAR)if(re.test(s))return t;return null}
async function scan(){const R0=SC;SC.busy='Drawing the sheet';SC.rooms=null;bar();await tick();let R;try{R=await render()}catch(er){SC.busy=null;bar();msg('Could not read this sheet: '+er.message,true);return}if(SC!==R0)return;
 SC.busy='Finding walls';bar();await tick();const {W,H,k,pxft,box,texts}=R,pi=pxft/12,ri=x=>Math.max(1,Math.round(x*pi));R.edits=SC.edits||[];const {Wm,T}=walls(R);SC.wimg=wallImg(Wm,W,H,box,k);if(window.psScanDbg)psScanDbg.last={W,H,D:R.D,Y:R.Y,T,Wm,texts,k,box,cap:R.cap};
 SC.busy='Finding rooms';bar();await tick();const rooms=[],claimed=new Uint8Array(W*H),base=(x,y)=>[box.x0+x/k,box.y0+y/k];
 /* door swing: ink along a quarter circle hinged at either jamb, on either side; for wide gaps, two half-width leaves */
 const DI=R.D,EI=(()=>{const e=new Uint8Array(W*H);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const q=y*W+x;if(DI[q]&&!Wm[q]){e[q]=e[q-1]=e[q+1]=e[q-W]=e[q+W]=e[q-W-1]=e[q-W+1]=e[q+W-1]=e[q+W+1]=1}}return e})();
 const inkAt=(X,Y)=>{const xx=Math.round(X),yy=Math.round(Y);return xx>=0&&yy>=0&&xx<W&&yy<H&&EI[yy*W+xx]};
 function lineInk(hx,hy,sx,sy,r0,r1){let hit=0,n=0;for(let d=r0;d<=r1;d++){n++;if(inkAt(hx+sx*d,hy+sy*d))hit++}return n?hit/n:0}
 function arcInk2(hx,hy,ux,uy,sx,sy,rad){let hit=0,n=0;const st=Math.max(8,Math.round(rad*1.3));for(let i=1;i<st;i++){const th=i/st*Math.PI/2;n++;if(inkAt(hx+rad*(Math.cos(th)*ux+Math.sin(th)*sx),hy+rad*(Math.cos(th)*uy+Math.sin(th)*sy)))hit++}return n?hit/n:0}
 /* doors found by their drawn swing along one room edge (a=start, unit u, outward normal n, length len, window offset x0,y0) */
 function swings(a,ux,uy,nx,ny,len,x0,y0){const T0=performance.now();try{return swings0(a,ux,uy,nx,ny,len,x0,y0)}finally{if(window.psScanDbg)psScanDbg.swt=(psScanDbg.swt||0)+performance.now()-T0}}
 function swings0(a,ux,uy,nx,ny,len,x0,y0){const out=[],RS=[],q6=ri(6),q12=ri(12),q18=ri(18);for(let r=28;r<=42;r+=2)RS.push(ri(r));const sides=[[-1,0],[-1,ri(2)],[1,0],[1,ri(4)],[1,ri(8)]];
  for(let t=0;t<=len;t++){const bx=a[0]+ux*t+x0,by=a[1]+uy*t+y0;let best=null;
   for(const [sg2,off] of sides){const sx=nx*sg2,sy=ny*sg2,hx=bx+sx*off,hy=by+sy*off;/* quick look first: a leaf is ink straight out from the hinge */if((inkAt(hx+sx*q6,hy+sy*q6)?1:0)+(inkAt(hx+sx*q12,hy+sy*q12)?1:0)+(inkAt(hx+sx*q18,hy+sy*q18)?1:0)<2)continue;const lf=lineInk(hx,hy,sx,sy,ri(5),ri(24));if(lf<.7)continue;
    for(const r of RS)for(const dir of [1,-1]){const e=t+dir*r;if(e<-ri(6)||e>len+ri(6))continue;const lf2=lineInk(hx,hy,sx,sy,ri(5),Math.round(r*.92));if(lf2<.7)continue;const ar=arcInk2(hx,hy,ux*dir,uy*dir,sx,sy,r);if(ar<.6)continue;
     /* not a circle (light, tank, column): the curve stops at the leaf, and the swing area inside is clear */
     {let o=0,m=0;for(let th=100;th<=160;th+=10){const T=th*Math.PI/180;m++;if(inkAt(hx+r*(Math.cos(T)*ux*dir+Math.sin(T)*sx),hy+r*(Math.cos(T)*uy*dir+Math.sin(T)*sy)))o++}if(o/m>.45)continue;
      let c=0,k=0;for(const f of [.3,.45,.6,.75])for(let th=20;th<=70;th+=10){const T=th*Math.PI/180;k++;if(inkAt(hx+r*f*(Math.cos(T)*ux*dir+Math.sin(T)*sx),hy+r*f*(Math.cos(T)*uy*dir+Math.sin(T)*sy)))c++}if(c/k>.3)continue}
     const sc=Math.min(ar,lf2);if(!best||sc>best.sc)best={sc,t,e,r,side:sg2}}}
   if(best)out.push(best)}
  /* one door per spot: keep the strongest, drop the others that overlap it */
  out.sort((p,q)=>q.sc-p.sc);const keep=[];out.forEach(o=>{const lo=Math.min(o.t,o.e),hi=Math.max(o.t,o.e);if(keep.every(k=>hi<Math.min(k.t,k.e)+ri(4)||lo>Math.max(k.t,k.e)-ri(4)))keep.push(o)});return keep}
 function arcInk(hx,hy,ux,uy,sx,sy,rad){let hit=0,n=0;const st=Math.max(6,Math.round(rad*1.2));for(let i=2;i<=st-1;i++){const th=i/st*Math.PI/2,X=hx+rad*(Math.cos(th)*ux+Math.sin(th)*sx),Y=hy+rad*(Math.cos(th)*uy+Math.sin(th)*sy);n++;let f=0;for(let dy=-1;dy<=1&&!f;dy++)for(let dx=-1;dx<=1&&!f;dx++){const xx=Math.round(X)+dx,yy=Math.round(Y)+dy;if(xx>=0&&yy>=0&&xx<W&&yy<H&&DI[yy*W+xx]&&!Wm[yy*W+xx])f=1}hit+=f}return n?hit/n:0}
 function swing(A0,B0,N){let A=A0,B=B0;const L=Math.hypot(B0[0]-A0[0],B0[1]-A0[1]);if(L<2)return 0;const ux=(B0[0]-A0[0])/L,uy=(B0[1]-A0[1])/L;let best=0;
  for(const s of [1,-1])for(const of of (s>0?[0,4,8,12,16]:[0])){const sx=N[0]*s,sy=N[1]*s,ox=sx*ri(of),oy=sy*ri(of);A=[A0[0]+ox,A0[1]+oy];B=[B0[0]+ox,B0[1]+oy];best=Math.max(best,arcInk(A[0],A[1],ux,uy,sx,sy,L),arcInk(B[0],B[1],-ux,-uy,sx,sy,L));
   if(L>=ri(44)){const h=L/2;best=Math.max(best,Math.min(arcInk(A[0],A[1],ux,uy,sx,sy,h),arcInk(B[0],B[1],-ux,-uy,sx,sy,h)))}}
  if(window.psScanDbg)(psScanDbg.sw=psScanDbg.sw||[]).push(Math.round(best*100));return best>=.55?1:0}
 /* rooms are drawn square: a short slanted edge left by the tracing is a corner cut off; put the corner back on the side the room fills */
 function inkAlong(a,b,x0,y0){let k=0;const n=12;for(let t=1;t<=n;t++){const f=t/(n+1),X=a[0]+(b[0]-a[0])*f+x0,Y=a[1]+(b[1]-a[1])*f+y0;let hit=false;for(let dy=-ri(10);dy<=ri(10)&&!hit;dy+=1)for(let dx=-ri(10);dx<=ri(10)&&!hit;dx+=2){const xx=Math.round(X+dx),yy=Math.round(Y+dy);if(xx>=0&&yy>=0&&xx<W&&yy<H&&Wm[yy*W+xx])hit=true}if(hit)k++}return k/n}
 function rect(P,G,w,h,maxL,x0,y0){const n=P.length;let sl=0,tot=0;for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);tot+=L;if(a[0]!==b[0]&&a[1]!==b[1])sl+=L}if(!sl||sl>tot*.4)return P;
  const out=[];for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n];out.push(a);if(a[0]===b[0]||a[1]===b[1]||Math.hypot(b[0]-a[0],b[1]-a[1])>maxL)continue;if(x0!=null&&Math.hypot(b[0]-a[0],b[1]-a[1])>ri(30)&&inkAlong(a,b,x0,y0)>=.75)continue;/* 22t: a wall drawn on the slant stays slanted */
   const c1=[b[0],a[1]],c2=[a[0],b[1]],fill=c=>{let k=0,m=0;for(let t=1;t<6;t++)for(let u=1;u<6-t;u++){const X=Math.round(c[0]+(a[0]-c[0])*t/6+(b[0]-c[0])*u/6),Y=Math.round(c[1]+(a[1]-c[1])*t/6+(b[1]-c[1])*u/6);m++;if(X>=0&&Y>=0&&X<w&&Y<h&&G[Y*w+X])k++}return m?k/m:0};
   out.push(fill(c1)>=fill(c2)?c1:c2)}
  return square(out,1)}
 /* one room from a pixel region (local window): restore it up to the walls, outline it, find its doors */
 /* 22s: small bumps where the outline goes around a symbol drawn on the wall (receptacle, switch, data): two corners on one
    straight wall line, the walk between them no deeper than 30" and no wider than 36", and the ink in the bump is not solid
    (a solid square there is a column, which stays). The wall then runs straight past it. */
 function debump(P,x0,y0){let Q=P.map(p=>p.slice()),hit=true,guard=0;const sgA=A=>A.reduce((a,p,i)=>{const q=A[(i+1)%A.length],r0=a;return r0+p[0]*q[1]-q[0]*p[1]},0);
  while(hit&&guard++<60&&Q.length>4){hit=false;const n=Q.length,S0=sgA(Q);
   for(let i=0;i<n&&!hit;i++)for(let k=2;k<=10&&!hit&&k<n-2;k++){const j=(i+k)%n,A=Q[i],B=Q[j],pv=Q[(i-1+n)%n],nx=Q[(j+1)%n],e=ri(1.5);
    /* 22t: any angle: the wall before A, A, B and the wall after B lie on one line */const lu=Math.hypot(A[0]-pv[0],A[1]-pv[1]);if(lu<ri(6))continue;const ux=(A[0]-pv[0])/lu,uy=(A[1]-pv[1])/lu,off=q=>Math.abs((q[0]-pv[0])*uy-(q[1]-pv[1])*ux);
    const hz=Math.abs(uy)<1e-6,vt=Math.abs(ux)<1e-6;if(off(B)>e||off(nx)>e+ri(1))continue;{const lv=Math.hypot(nx[0]-B[0],nx[1]-B[1]);if(lv<1||((nx[0]-B[0])*ux+(nx[1]-B[1])*uy)/lv<.99)continue}
    const L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L>ri(36)||L<ri(3))continue;const mid=[];for(let t=1;t<k;t++)mid.push(Q[(i+t)%n]);
    const dep=Math.max(...mid.map(off));if(dep>ri(30)||dep<.5)continue;
    /* only bumps into the room (cutting it in) */const R=Q.filter((q,t)=>{const o=(t-i+n)%n;return o===0||o>=k});if(Math.abs(sgA(R))<=Math.abs(S0))continue;
    /* ink inside the bump: solid = column, keep it */const xs=[A[0],B[0]].concat(mid.map(q=>q[0])),ys=[A[1],B[1]].concat(mid.map(q=>q[1]));let tot=0,ink=0;
    for(let y=Math.floor(Math.min(...ys));y<=Math.ceil(Math.max(...ys));y++)for(let x=Math.floor(Math.min(...xs));x<=Math.ceil(Math.max(...xs));x++){const X=x+x0,Y=y+y0;if(X<0||Y<0||X>=W||Y>=H)continue;tot++;if(Wm[Y*W+X])ink++}
    if(tot&&ink/tot>.45&&dep>=ri(8)&&L>=ri(8))continue;/* small ones are never columns */
    const keep=[];for(let t=0;t<n;t++){const o=(t-i+n)%n;if(o===0||o>=k)keep.push(Q[t])}if(hz){const yv=(A[1]+B[1])/2;A[1]=yv;B[1]=yv}else if(vt){const xv=(A[0]+B[0])/2;A[0]=xv;B[0]=xv}Q=keep;hit=true}}
  /* straight-through corners left behind */Q=Q.filter((p,i)=>{const a=Q[(i-1+Q.length)%Q.length],b=Q[(i+1)%Q.length];return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-6});return Q.length>=4?Q:P}
 function addRoom(M,w,h,x0,y0,s){const G=s>1?dil(M,w,h,s-1):M.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=y*w+x;G[q]=G[q]&&!Wm[(y+y0)*W+x+x0]&&!claimed[(y+y0)*W+x+x0]?1:0}
  /* keep the biggest piece (the dilation can poke through a gap) */
  const lb=label(G,w,h);let big=null;lb.comps.forEach(q=>{if(!big||q.area>big.area)big=q});if(!big)return null;for(let i=0;i<G.length;i++)G[i]=lb.L[i]===big.id?1:0;
  SQL=ri(60);let P=outline(G,w,h);if(!P||P.length<4)return null;P=square(simplify(P,ri(2.5)),ri(4));if(P.length<4)return null;P=rect(P,G,w,h,ri(180),x0,y0);if(P.length<4)return null;P=debump(P,x0,y0);
  const area=Math.abs(P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2)/(pxft*pxft);if(area<20)return null;
  const poly=P.map(p=>base(p[0]+x0,p[1]+y0));
  /* doors: along each wall of the room, spans with no wall just outside it */
  const doors=[],sg=Math.sign(P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0))||1;
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<ri(24))continue;const ux=dx/len,uy=dy/len,nx=uy*sg,ny=-ux*sg;/* outward */
   let run=null;const runs=[],skip=ri(3);for(let t=skip;t<=len-skip;t++){let wall=false;for(let d=1;d<=ri(16)&&!wall;d++){const X=Math.round(a[0]+ux*t+nx*d)+x0,Y=Math.round(a[1]+uy*t+ny*d)+y0;if(X<0||Y<0||X>=W||Y>=H){wall=true;break}if(Wm[Y*W+X])wall=true}
    if(!wall){if(!run)run={t0:t,t1:t};else run.t1=t}else if(run){runs.push(run);run=null}}if(run)runs.push(run);
   runs.forEach(q=>{const wpx=q.t1-q.t0+1,wi=wpx/pi;if(wi<24||wi>66)return;const tm=(q.t0+q.t1)/2,X=a[0]+ux*tm+x0,Y=a[1]+uy*tm+y0;
    /* a real door has its swing drawn: a quarter circle from a jamb (or two, for a pair). A gap with no swing under 40" is a stall, a niche or a break in the drawing */
    const sw=swing([a[0]+ux*q.t0+x0,a[1]+uy*q.t0+y0],[a[0]+ux*q.t1+x0,a[1]+uy*q.t1+y0],[nx,ny]);if(!sw){if(wi<44)return;/* a window or glass wall has thin lines across the gap; an open passage is clear */let gl=0,gn=0;for(let t=q.t0;t<=q.t1;t+=2){gn++;for(let d=1;d<=ri(10);d++)if(inkAt(a[0]+ux*t+nx*d+x0,a[1]+uy*t+ny*d+y0)){gl++;break}}if(gn&&gl/gn>.4)return}
    const bp=base(X,Y);doors.push({x:bp[0],y:bp[1],w:Math.max(28,Math.min(72,Math.round(wi/2)*2)),sw:sw?1:0,t:tm,i})});
   swings(a,ux,uy,nx,ny,len,x0,y0).forEach(o=>{const tm=(o.t+o.e)/2;if(doors.some(d=>d.i===i&&Math.abs(d.t-tm)<o.r*.75))return;const X=a[0]+ux*tm+x0,Y=a[1]+uy*tm+y0,bp=base(X,Y);doors.push({x:bp[0],y:bp[1],w:Math.max(28,Math.min(48,Math.round(o.r/pi/2)*2)),sw:2,t:tm,i})})}
  doors.forEach(d=>{delete d.t;delete d.i});
  const r={poly,area,doors,gear:[],cols:[],name:'',on:true,cx:x0+w/2,cy:y0+h/2,_m:{G,w,h,x0,y0}};rooms.push(r);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(G[y*w+x])claimed[(y+y0)*W+x+x0]=1;return r}
 function unclaim(m){for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)if(m.G[y*m.w+x])claimed[(y+m.y0)*W+x+m.x0]=0}
 /* 22u: drawn-line sheets: read walls, doors and rooms from the page's own lines (073 psVec). Picture sheets, hand-fixed walls,
    or a poor result (under half the doors and room numbers land on a room) keep the picture method above. */
 let VEC=null;SC.vscale=null;if(S.doc&&window.psVec&&!(SC.edits&&SC.edits.length)&&localStorage.getItem('psscan:vec')!=='0'){SC.busy='Reading the drawn lines';bar();await tick();if(SC!==R0)return;
  try{const T0=performance.now(),pg=await S.doc.getPage(S.page),vp=pg.getViewport({scale:1}),ol=await pg.getOperatorList();let oc=null;try{oc=await S.doc.getOptionalContentConfig()}catch(er){}
   const gn=q=>{try{if(!oc||!q)return null;if(q.type==='OCG'){const g=oc.getGroup(q.id);return g?{name:g.name,hidden:!oc.isVisible(q)}:null}if(q.type==='OCMD')return{name:(q.ids||[]).map(i=>(oc.getGroup(i)||{}).name).join('+'),hidden:!oc.isVisible(q)}}catch(er){}return null};
   const D=psVec.read(ol,pdfjsLib.OPS,vp.transform,gn);
   if(D.L.length>=300){const nums=psVec.roomNums(texts),r=psVec.find(D,SC.K,vp.width,vp.height,texts,{tags:nums});
    const inB=(x,y)=>x>=box.x0&&x<=box.x1&&y>=box.y0&&y<=box.y1;
    VEC={D,r,nums,cover:r.dbg&&r.dbg.cover!=null?r.dbg.cover:0,rooms:r.rooms.filter(q=>{let cx=0,cy=0;q.poly.forEach(p=>{cx+=p[0];cy+=p[1]});return inB(cx/q.poly.length,cy/q.poly.length)}),ms:Math.round(performance.now()-T0)};
    try{VEC.scale=SC.vscale=psVec.doorScale(D,SC.K)}catch(er){}}
  }catch(er){console.warn('planvec',er);VEC=null}
  if(window.psScanDbg)psScanDbg.vec=VEC&&{cover:VEC.cover,rooms:VEC.rooms.length,ms:VEC.ms,scale:VEC.scale};
  if(VEC&&(!VEC.rooms.length||VEC.cover<.5))VEC=null}
 /* the building: the box around the main runs of walls. Title blocks, key plans and blown-up detail plans sit outside it */
 let bx0=0,by0=0,bx1=W-1,by1=H-1;
 /* outside the building: open space reachable from the sheet edge even with 6 ft openings closed */
 const T1=performance.now();
 /* first look: does the outside flood well into the building? Then free-standing lockers and benches come out of the walls too */
 if(R.ISL&&!VEC){const so=ri(36),s6=dil(Wm,W,H,so),F6=new Uint8Array(W*H);for(let i=0;i<F6.length;i++)F6[i]=s6[i]?0:1;const lb=label(F6,W,H),ed=new Uint8Array(lb.comps.length+1);lb.comps.forEach(c=>{if(c.edge)ed[c.id]=1});const O=new Uint8Array(W*H);for(let i=0;i<O.length;i++)O[i]=ed[lb.L[i]]?1:0;const O2=dil(O,W,H,so-1);
  let x0b=W,y0b=H,x1b=0,y1b=0,oin=0,bin=0;const lw=label(Wm,W,H);let mA=0;lw.comps.forEach(c=>{if(c.area>mA)mA=c.area});lw.comps.forEach(c=>{if(c.area<mA*.2)return;x0b=Math.min(x0b,c.x0);y0b=Math.min(y0b,c.y0);x1b=Math.max(x1b,c.x1);y1b=Math.max(y1b,c.y1)});
  for(let y=y0b;y<=y1b;y+=3)for(let x=x0b;x<=x1b;x+=3){bin++;if(O2[y*W+x]&&!Wm[y*W+x])oin++}if(bin&&oin/bin>=.18)for(let i=0;i<Wm.length;i++)if(R.ISL[i])Wm[i]=0}
 if(window.psScanDbg)psScanDbg.pre=performance.now()-T1;const T2=performance.now();
 const S2=ri(42),sealed2=VEC?null:dil(Wm,W,H,S2),out=new Uint8Array(W*H);if(!VEC){const so=ri(36),s6=dil(Wm,W,H,so),F6=new Uint8Array(W*H);for(let i=0;i<F6.length;i++)F6[i]=s6[i]?0:1;const lb=label(F6,W,H),ed=new Uint8Array(lb.comps.length+1);lb.comps.forEach(c=>{if(c.edge)ed[c.id]=1});const O=new Uint8Array(W*H);for(let i=0;i<O.length;i++)O[i]=ed[lb.L[i]]?1:0;const O2=dil(O,W,H,so-1);/* old way first: the sheet edge floods in with 6 ft openings closed */let oin=0,bin=0;
  for(let i=0;i<O2.length;i++)out[i]=O2[i]&&!Wm[i]?1:0;
  const T3=performance.now();  {let x0b=W,y0b=H,x1b=0,y1b=0;const lw=label(Wm,W,H);let mA=0;lw.comps.forEach(c=>{if(c.area>mA)mA=c.area});lw.comps.forEach(c=>{if(c.area<mA*.2)return;x0b=Math.min(x0b,c.x0);y0b=Math.min(y0b,c.y0);x1b=Math.max(x1b,c.x1);y1b=Math.max(y1b,c.y1)});
   for(let y=y0b;y<=y1b;y+=3)for(let x=x0b;x<=x1b;x+=3){bin++;if(out[y*W+x])oin++}}
  if(window.psScanDbg)psScanDbg.leak=bin?oin/bin:0;if(window.psScanDbg)psScanDbg.lt=performance.now()-T3;
  /* when that floods well into the building (glass fronts and wide entries let it in), use the stricter way below */
  if(bin&&oin/bin<.18){bx0=0;by0=0;bx1=W-1;by1=H-1}
  else{
   /* glass fronts, door swings and thin walls are lines the outside cannot cross. Outside = open space (between any ink)
      that the far outside reaches without crossing a line or squeezing through less than 6 ft */
   const DD=dil(R.D,W,H,1),F7=new Uint8Array(W*H);for(let i=0;i<F7.length;i++){F7[i]=DD[i]||Wm[i]?0:1;if(F6[i]&&DD[i])F6[i]=0}
   /* the far outside: beyond the main block of walls (sheet borders and title blocks are lines too, so the sheet edge is not enough) */
   {const lw=label(Wm,W,H);let mA=0;lw.comps.forEach(c=>{if(c.area>mA)mA=c.area});let bg=null;lw.comps.forEach(c=>{if(c.area<mA*.2)return;if(!bg)bg={x0:c.x0,y0:c.y0,x1:c.x1,y1:c.y1};else{bg.x0=Math.min(bg.x0,c.x0);bg.y0=Math.min(bg.y0,c.y0);bg.x1=Math.max(bg.x1,c.x1);bg.y1=Math.max(bg.y1,c.y1)}});if(bg){const m=ri(24);bx0=Math.max(0,bg.x0-m);by0=Math.max(0,bg.y0-m);bx1=Math.min(W-1,bg.x1+m);by1=Math.min(H-1,bg.y1+m)}}
   if(window.psScanDbg)psScanDbg.mb=[bx0,by0,bx1,by1];
   const l6=label(F6,W,H),e6=new Uint8Array(l6.comps.length+1);l6.comps.forEach(c=>{if(c.edge||c.x0<bx0||c.y0<by0||c.x1>bx1||c.y1>by1)e6[c.id]=1});const l7=label(F7,W,H),o7=new Uint8Array(l7.comps.length+1);
   for(let i=0;i<F7.length;i++)if(F7[i]&&F6[i]&&e6[l6.L[i]])o7[l7.L[i]]=1;const O3=new Uint8Array(W*H);for(let i=0;i<O3.length;i++)O3[i]=F7[i]&&o7[l7.L[i]]?1:0;
   for(let i=0;i<O2.length;i++)out[i]=O2[i]&&!Wm[i]&&!(F7[i]&&!O3[i])?1:0}}
 if(window.psScanDbg)psScanDbg.out=out;
 if(window.psScanDbg)psScanDbg.outt=performance.now()-T2;
 /* pass 1 seals openings up to ~44" (doors); pass 2 seals up to ~84" (double doors, wide openings) for what is left.
    A pass-1 space that is really several rooms joined by wide openings is split where the 84" sealing pulls it apart. */
 for(const s of (VEC?[]:[ri(22),S2])){const sealed=s===S2?sealed2:dil(Wm,W,H,s),F=new Uint8Array(W*H);for(let i=0;i<F.length;i++)F[i]=sealed[i]||claimed[i]||out[i]?0:1;
 const {L,comps}=label(F,W,H),minA=(16*144)*pi*pi;/* at least ~16 sq ft once shrunk */
 for(const c of comps){if(c.edge||c.area<minA)continue;{const cx=(c.x0+c.x1)/2,cy=(c.y0+c.y1)/2;if(cx<bx0||cx>bx1||cy<by0||cy>by1)continue}if((c.x1-c.x0+1)*(c.y1-c.y0+1)>W*H*.9)continue;
  const pad=s+2,x0=Math.max(0,c.x0-pad),y0=Math.max(0,c.y0-pad),x1=Math.min(W-1,c.x1+pad),y1=Math.min(H-1,c.y1+pad),w=x1-x0+1,h=y1-y0+1,M0=new Uint8Array(w*h);
  for(let y=c.y0;y<=c.y1;y++)for(let x=c.x0;x<=c.x1;x++)if(L[y*W+x]===c.id)M0[(y-y0)*w+(x-x0)]=1;
  const parts=s===S2?[M0]:split(M0,w,h,x0,y0,sealed2,W,ri(20),(30*144)*pi*pi,minA);
  for(const M of parts)addRoom(M,w,h,x0,y0,s)}}
/* room tags: every room number on the sheet should end up in a room. A room holding two numbers is split; a number in no room is filled from where it sits */
 const tags=roomTags(texts).map(t=>Object.assign(t,{px:Math.round((t.x-box.x0)*k),py:Math.round((t.y-box.y0)*k)})).filter(t=>t.px>=0&&t.py>=0&&t.px<W&&t.py<H);
 if(tags.length&&!VEC){SC.busy='Checking room numbers';bar();await tick();if(SC!==R0)return;
  for(const r of rooms.slice()){const sd=[];tags.filter(t=>inPoly(t.x,t.y,r.poly)).forEach(t=>{if(!sd.some(u=>Math.hypot(u.px-t.px,u.py-t.py)<ri(72)))sd.push(t)});if(sd.length<2)continue;
   const m=r._m,parts=splitBy(m,sd);if(!parts||parts.length<2)continue;unclaim(m);rooms.splice(rooms.indexOf(r),1);parts.forEach(G=>addRoom(G,m.w,m.h,m.x0,m.y0,0))}
  for(const t of tags){if(rooms.some(r=>inPoly(t.x,t.y,r.poly)))continue;growAt(t.px,t.py,t)}}
 function nearL(L,w,h,x,y,rad){for(let d=0;d<=rad;d++)for(let j=-d;j<=d;j++)for(const [X,Y] of [[x+j,y-d],[x+j,y+d],[x-d,y+j],[x+d,y+j]]){if(X<0||Y<0||X>=w||Y>=h)continue;const v=L[Y*w+X];if(v)return v}return 0}
 /* grow each seed through the room (8 ways); every pixel goes to the nearest seed by walking distance */
 function grow(G,w,h,seeds){const own=new Int32Array(w*h),Q=new Int32Array(w*h);let qh=0,qt=0;seeds.forEach((S,i)=>S.forEach(j=>{if(G[j]&&!own[j]){own[j]=i+1;Q[qt++]=j}}));
  while(qh<qt){const p=Q[qh++],x=p%w;for(const n of [x>0?p-1:-1,x<w-1?p+1:-1,p-w,p+w,x>0?p-w-1:-1,x<w-1?p-w+1:-1,x>0?p+w-1:-1,x<w-1?p+w+1:-1]){if(n<0||n>=w*h||!G[n]||own[n])continue;own[n]=own[p];Q[qt++]=n}}
  return seeds.map((_,i)=>{const R2=new Uint8Array(w*h);for(let j=0;j<R2.length;j++)if(own[j]===i+1)R2[j]=1;return R2})}
 function splitBy(m,sd){const {G,w,h,x0,y0}=m,Wl=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)Wl[y*w+x]=Wm[(y+y0)*W+x+x0];const loc=sd.map(t=>[t.px-x0,t.py-y0]);
  for(const s of [ri(30),ri(42),ri(60),ri(84)]){const D=dil(Wl,w,h,s),B=new Uint8Array(w*h);for(let i=0;i<B.length;i++)B[i]=G[i]&&!D[i]?1:0;const lb=label(B,w,h);
   const ids=loc.map(([x,y])=>nearL(lb.L,w,h,x,y,s+ri(24)));if(ids.some(v=>!v)||new Set(ids).size<ids.length)continue;
   const S=ids.map(()=>[]);for(let i=0;i<B.length;i++){const k2=ids.indexOf(lb.L[i]);if(k2>=0&&lb.L[i])S[k2].push(i)}return grow(G,w,h,S)}
  /* no wall between the numbers: split the open space halfway */
  const L1=new Int32Array(w*h);for(let i=0;i<L1.length;i++)L1[i]=G[i]?i+1:0;return grow(G,w,h,loc.map(([x,y])=>{const v=nearL(L1,w,h,x,y,ri(36));return v?[v-1]:[]}))}
 /* fill a missed room from a point: the smallest closed space around it that holds no other room number */
 function growAt(px,py,t){const Rw=ri(1200),x0=Math.max(0,px-Rw),y0=Math.max(0,py-Rw),x1=Math.min(W-1,px+Rw),y1=Math.min(H-1,py+Rw),w=x1-x0+1,h=y1-y0+1,Wl=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=(y+y0)*W+x+x0;Wl[y*w+x]=Wm[q]||claimed[q]?1:0}
  for(const s of [ri(22),ri(10),ri(42),ri(60)]){const D=dil(Wl,w,h,s),F2=new Uint8Array(w*h);for(let i=0;i<F2.length;i++)F2[i]=D[i]?0:1;const lb=label(F2,w,h),id=nearL(lb.L,w,h,px-x0,py-y0,s+ri(24));if(!id)continue;const c=lb.comps[id-1];
   if(c.edge)continue;/* not closed within 100 ft */
   if(c.area<(4*144)*pi*pi)continue;const M=new Uint8Array(w*h);for(let i=0;i<M.length;i++)if(lb.L[i]===id)M[i]=1;
   if(tags.some(u=>u!==t&&u.s!==(t&&t.s)&&Math.hypot(u.px-px,u.py-py)>ri(72)&&u.px>=x0&&u.py>=y0&&u.px<=x1&&u.py<=y1&&M[(u.py-y0)*w+(u.px-x0)]))continue;
   const r=addRoom(M,w,h,x0,y0,s);if(r)return r}return null}
 SC.px={remove:r=>{const i=rooms.indexOf(r);if(i<0)return;if(r._m)unclaim(r._m);rooms.splice(i,1)},add:(x,y)=>{const r=growAt(Math.round((x-box.x0)*k),Math.round((y-box.y0)*k),null);if(r){nameRoom(r);r.added=1}return r}};
/* names and gear tags from the text layer */
 const tin=texts.map(t=>({s:t.s,x:(t.x0+t.x1)/2,y:(t.y0+t.y1)/2,h:t.y1-t.y0}));
 function nameRoom(r,i){const T2=tin.filter(t=>inPoly(t.x,t.y,r.poly));r.gear=[];
  /* a room number inside: the name is the lines of words right above it */
  const tg=tags.filter(t=>inPoly(t.x,t.y,r.poly));if(tg.length){const t=tg[0],L=[];let cur=t;for(let n=0;n<4;n++){const u=tin.filter(u=>u!==cur&&Math.abs(u.x-t.x)<t.h*6&&u.y<cur.y-cur.h*.4&&u.y>cur.y-cur.h*2.2&&isName(u.s)&&!TAGRE.test(u.s)&&!gearOf(u.s)&&/[A-Z]{2,}/i.test(u.s)).sort((a,b)=>Math.abs(a.x-t.x)-Math.abs(b.x-t.x))[0];if(!u)break;L.unshift(u.s);cur=u}
   T2.forEach(q=>{const g=gearOf(q.s);if(g)r.gear.push({t:g,n:q.s.toUpperCase().replace(/\s+/,'-'),x:q.x,y:q.y})});r.name=(L.join(' ')+' '+t.s).replace(/\s+/g,' ').trim().slice(0,40);r.tag=t.s;return}const nm=[];T2.forEach(t=>{const g=gearOf(t.s);if(g)r.gear.push({t:g,n:t.s.toUpperCase().replace(/\s+/,'-'),x:t.x,y:t.y});else if(isName(t.s))nm.push(t)});
  /* the room tag: words first (biggest text), then its number */nm.sort((a,b)=>b.h-a.h||a.y-b.y);const wd=nm.filter(t=>/[A-Z]{2,}/i.test(t.s)&&!/^[A-Z]?\d+[A-Z]?$/i.test(t.s)),num=nm.filter(t=>/^[A-Z]?\d{2,4}[A-Z]?$/i.test(t.s));const top=wd[0];
  const near=top?wd.filter(t=>Math.abs(t.y-top.y)<top.h*2.6&&Math.abs(t.x-top.x)<top.h*14&&Math.abs(t.h-top.h)<top.h*.35).sort((a,b)=>a.y-b.y||a.x-b.x):[];const nn=top?num.filter(t=>Math.hypot(t.x-top.x,t.y-top.y)<top.h*6).sort((a,b)=>Math.hypot(a.x-top.x,a.y-top.y)-Math.hypot(b.x-top.x,b.y-top.y))[0]:null;
  const parts=[];near.forEach(t=>{if(!parts.includes(t.s))parts.push(t.s)});if(nn)parts.push(nn.s);r.name=parts.join(' ').replace(/\s+/g,' ').trim().slice(0,40)||('Room '+((i==null?rooms.indexOf(r):i)+1))}
 rooms.forEach(nameRoom);
 if(VEC){const pxr=rooms.slice();pxr.forEach(r=>{if(r._m)unclaim(r._m)});rooms.length=0;
  /* room numbers: psVec.roomNums also reads 1 and 2 digit numbers and skips sheet note numbers */
  tags.length=0;VEC.nums.forEach(t=>{const tx=tin.find(u=>u.s===t.s&&Math.hypot(u.x-t.x,u.y-t.y)<SC.K)||{h:SC.K*.8};tags.push({s:t.s,x:t.x,y:t.y,h:tx.h,px:Math.round((t.x-box.x0)*k),py:Math.round((t.y-box.y0)*k)})});
  VEC.rooms.forEach(q=>{const P=q.poly.map(p=>[p[0],p[1]]);if(P.length<3)return;let cx=0,cy=0;P.forEach(p=>{cx+=p[0];cy+=p[1]});cx/=P.length;cy/=P.length;
   const doors=[];(q.doors||[]).forEach(d=>{if(d.ext)return;doors.push({x:d.x,y:d.y,w:Math.max(24,Math.min(96,Math.round((+d.w||36)/2)*2)),sw:d.swing?2:0})});
   rooms.push({poly:P,area:q.area,doors,gear:[],cols:[],name:'',on:true,cx:(cx-box.x0)*k,cy:(cy-box.y0)*k,vec:1})});
  /* mark their space taken, so Add a missed room does not fill over them */rooms.forEach(r=>{const xs=r.poly.map(p=>(p[0]-box.x0)*k),ys=r.poly.map(p=>(p[1]-box.y0)*k);for(let y=Math.max(0,Math.floor(Math.min(...ys)));y<=Math.min(H-1,Math.ceil(Math.max(...ys)));y++)for(let x=Math.max(0,Math.floor(Math.min(...xs)));x<=Math.min(W-1,Math.ceil(Math.max(...xs)));x++)if(inPoly(box.x0+(x+.5)/k,box.y0+(y+.5)/k,r.poly))claimed[y*W+x]=1});
  rooms.forEach(nameRoom);rooms.sort((a,b)=>a.cy-b.cy||a.cx-b.cx);SC.vec={cover:VEC.cover,ms:VEC.ms,scale:VEC.scale}}else SC.vec=null;
 /* columns: small solid square blobs inside rooms */
 {const lb=label(T,W,H);lb.comps.forEach(c=>{const w=c.x1-c.x0+1,h=c.y1-c.y0+1;if(w<ri(8)||h<ri(8)||w>ri(30)||h>ri(30)||Math.abs(w-h)>Math.max(w,h)*.35||c.area<w*h*.7)return;let onWall=0,ink=0;for(let y=c.y0;y<=c.y1;y++)for(let x=c.x0;x<=c.x1;x++){if(Wm[y*W+x])onWall++;if(R.D[y*W+x])ink++}if(onWall>c.area*.3||ink<w*h*.7)return;/* solid ink, not lines closed up */
  const bp=base((c.x0+c.x1+1)/2,(c.y0+c.y1+1)/2),r=rooms.find(q=>inPoly(bp[0],bp[1],q.poly));if(r)r.cols.push({x:bp[0],y:bp[1],s:Math.round(Math.max(w,h)/pi)})})}
 rooms.sort((a,b)=>a.cy-b.cy||a.cx-b.cx);
 SC.plugs=(R.cap?findPlugs(R.cap,pi).map(q=>{const bp=base(q.x,q.y);const w=tin.find(t=>/^(GFI|GFCI|WP|USB|EM|IG)$/i.test(t.s)&&Math.hypot(t.x-bp[0],t.y-bp[1])<SC.K*2.5);return Object.assign(q,{x:bp[0],y:bp[1],on:true,note:w?w.s.toUpperCase():''})}):[]);
 if(VEC){try{const fr=VEC.r.frame,inB=(x,y)=>x>=box.x0&&x<=box.x1&&y>=box.y0&&y<=box.y1;const vp=psVec.plugs(VEC.D,SC.K,texts,{frame:fr}).filter(q=>inB(q.x,q.y));if(window.psScanDbg)psScanDbg.vecPl=vp.length;
  if(vp.length||!SC.plugs.length)SC.plugs=vp.map(q=>{const w=q.tag?null:tin.find(t=>/^(GFI|GFCI|GF|WP|USB|EM|IG)$/i.test(t.s)&&Math.hypot(t.x-q.x,t.y-q.y)<SC.K*2.5);return{x:q.x,y:q.y,kind:q.k||'duplex',on:true,note:(q.tag||(w?w.s:'')).toUpperCase(),src:'vec'}})}catch(er){console.warn('planvec plugs',er)}}
 {SC.busy='Reading the legend';bar();await tick();if(SC!==R0)return;try{const lp=await legendPlugs(texts,box,SC.K);if(SC!==R0)return;lp.forEach(q=>{if(SC.plugs.some(o=>Math.hypot(o.x-q.x,o.y-q.y)<SC.K*1.5))return;const w=q.note?null:tin.find(t=>/^(GFI|GFCI|WP|USB|EM|IG)$/i.test(t.s)&&Math.hypot(t.x-q.x,t.y-q.y)<SC.K*2.5);SC.plugs.push({x:q.x,y:q.y,kind:q.kind,an:q.an,on:true,note:q.note||(w?w.s.toUpperCase():''),src:'legend'})})}catch(er){console.warn('legend plugs',er)}}
 /* the legend's own symbols are not plugs in a room */SC.plugs=SC.plugs.filter(q=>!LGU.some(L=>q.x>=L.x0&&q.x<=L.x1&&q.y>=L.y0&&q.y<=L.y1));
 /* 22v: when the lines were read, only pictures on the sheet can still hide plugs: look only there (none = a drawn sheet with no plugs, such as a lighting plan) */
 let PB=[box];if(VEC&&psVec.pictures){try{PB=psVec.pictures(VEC.D,SC.K,VEC.r.frame).map(q=>({x0:Math.max(box.x0,q[0]),y0:Math.max(box.y0,q[1]),x1:Math.min(box.x1,q[2]),y1:Math.min(box.y1,q[3])})).filter(q=>q.x1>q.x0&&q.y1>q.y0)}catch(er){PB=[box]}if(window.psScanDbg)psScanDbg.pics=PB.length}
 if(!SC.plugs.length)for(const pbx of PB){SC.busy='Looking for plug symbols';bar();await tick();if(SC!==R0)return;try{const rp=await rasterPlugs(pbx,SC.K,tick);if(SC!==R0)return;rp.forEach(q=>{if(LGU.some(L=>q.x>=L.x0&&q.x<=L.x1&&q.y>=L.y0&&q.y<=L.y1))return;const w=tin.find(t=>/^(GFI|GFCI|WP|USB|EM|IG)$/i.test(t.s)&&Math.hypot(t.x-q.x,t.y-q.y)<SC.K*2.5);SC.plugs.push({x:q.x,y:q.y,kind:q.kind,an:q.an,on:true,note:w?w.s.toUpperCase():'',src:'pic'})})}catch(er){console.warn('plug pictures',er)}}
 addCounted();
 try{plugBumps(rooms)}catch(er){console.warn('plug bumps',er)}
 try{slantFit(rooms)}catch(er){console.warn('slant walls',er)}
 SC.tags=tags.map(t=>({s:t.s,x:t.x,y:t.y}));SC.sel=null;SC.mode=null;
 if(SC!==R0)return;SC.busy=null;SC.rooms=rooms;applyKeep();bar();draw();/* 22u: most doors are about 3 ft; when they measure far off, the sheet scale is likely wrong */{const ds=SC.vscale;if(ds&&ds.ok===false&&ds.n>=5&&ds.mid>0){msg('Check the sheet scale: doors measure about '+Math.round(ds.mid)+'" wide at this scale, most doors are about 36". Use Set scale, then Scan again.',true);return}}msg(rooms.length?rooms.length+' room'+(rooms.length===1?'':'s')+' found. Check them on the plan, then Make 3D rooms.':'No closed rooms found. Try boxing just the floor plan, or trace the room by hand.',!rooms.length)}
/* 22s: a receptacle (or other ring symbol) drawn on a wall makes the room outline step around it. Corners close to a
   found plug are taken out and the wall runs straight past; where the two sides do not line up, one square corner is
   put back on the side that gives the room its space back. Only small spots change, and only rooms nobody has dragged. */
function plugBumps(rooms){const Z=SC.K*1.6,pl=(SC.plugs||[]).filter(q=>q.on!==false);if(!pl.length)return;
 const area=P=>P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2;
 rooms.forEach(r=>{if(r.dragged)return;let P=r.poly.map(p=>p.slice());const near=p=>pl.some(q=>Math.hypot(q.x-p[0],q.y-p[1])<Z);
  for(let pass=0;pass<4;pass++){const n=P.length;if(n<5)break;const mk=P.map(near);if(!mk.some(Boolean)||mk.every(Boolean))break;
   let s0=mk.findIndex((m,i)=>m&&!mk[(i-1+n)%n]);if(s0<0)break;let e=s0;while(mk[(e+1)%n]&&(e+1)%n!==s0)e=(e+1)%n;const cnt=((e-s0+n)%n)+1;if(cnt>10||n-cnt<4){break}
   const a=P[(s0-1+n)%n],b=P[(e+1)%n],keep=[];for(let t=0;t<n;t++){const o=(t-s0+n)%n;if(o>=cnt)keep.push(P[t])}
   /* where the run sat in the list: put the new corner (if any) between a and b */const ia=keep.indexOf(a),c1=[a[0],b[1]],c2=[b[0],a[1]],ax=Math.abs(a[0]-b[0])<1e-6||Math.abs(a[1]-b[1])<1e-6;
   const pre=keep[(ia-1+keep.length)%keep.length],du=[a[0]-pre[0],a[1]-pre[1]],dv=[b[0]-a[0],b[1]-a[1]],lin=Math.hypot(...du)>1e-6&&Math.hypot(...dv)>1e-6&&(du[0]*dv[0]+du[1]*dv[1])/Math.hypot(...du)/Math.hypot(...dv)>.985;/* 22t: on a slanted wall the wall just goes straight on */
   const tries=ax||lin?[null]:[c1,c2],A0=Math.abs(area(P));let best=null;
   tries.forEach(c=>{const Q=keep.slice();if(c)Q.splice(ia+1,0,c);const A1=Math.abs(area(Q));if(A1>=A0-1e-6&&A1-A0<=4*Z*Z&&(!best||A1>best.A))best={Q,A:A1}});
   if(!best)break;P=best.Q.filter((p,i,Q)=>{const u=Q[(i-1+Q.length)%Q.length],v=Q[(i+1)%Q.length];return Math.hypot(p[0]-v[0],p[1]-v[1])>1e-6&&Math.abs((p[0]-u[0])*(v[1]-p[1])-(p[1]-u[1])*(v[0]-p[0]))>1e-6})}
  if(P.length>=4&&P.length<r.poly.length){r.poly=P;r.area=Math.abs(area(P))/(SC.K*SC.K)}})}
/* 22t: walls at an angle. A long slanted edge is a real wall; the little steps after it (where the outline went around a
   symbol or the tracing squared a piece) are taken out: the wall line runs on until the next long edge. If that edge lies on
   the same line, the two join; otherwise the corner goes where the two wall lines meet. Small changes only. */
function slantFit(rooms){const K=SC.K,NEAR=K*2.5,LONG=K*4,area=P=>P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2;
 const slanted=(dx,dy)=>{const a=Math.abs(Math.atan2(dy,dx))%(Math.PI/2);return a>.06&&a<Math.PI/2-.06};
 rooms.forEach(r=>{if(r.dragged)return;let P=r.poly.map(p=>p.slice());
  for(let guard=0;guard<20;guard++){const n=P.length;if(n<4)break;let done=false;
   for(let i=0;i<n&&!done;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<LONG||!slanted(dx,dy))continue;const ux=dx/L,uy=dy/L,off=q=>(q[0]-a[0])*uy-(q[1]-a[1])*ux;
    /* walk on from b over short edges that stay near the line */let j=(i+1)%n,m=0;const mid=[];
    while(m<8){const q=P[j],q2=P[(j+1)%n],FL=Math.hypot(q2[0]-q[0],q2[1]-q[1]);if(FL>K*8||Math.abs(off(q2))>NEAR)break;const nj=(j+1)%n;if(nj===i)break;mid.push(nj);j=nj;m++}
    if(m>=8||!mid.length)continue;const q=P[j],q2=P[(j+1)%n],Fx=q2[0]-q[0],Fy=q2[1]-q[1],FL=Math.hypot(Fx,Fy),fx=Fx/FL,fy=Fy/FL;
    let rep=null;if(Math.abs(fx*uy-fy*ux)<.09&&Math.abs(off(q2))<NEAR){rep=[]}/* same line: join */
    else{const den=fx*uy-fy*ux;if(Math.abs(den)<1e-6)continue;/* point on F's line where off()=0 */const t=-off(q)/den,X=[q[0]+fx*t,q[1]+fy*t];if(Math.hypot(X[0]-q[0],X[1]-q[1])>NEAR*1.6)continue;rep=[X]}
    /* drop b's followers mid (the last of them is q = P[j]); b stays on the line */const drop=new Set(mid);const Q=[];for(let t=0;t<n;t++){if(drop.has(t)){if(t===j)rep.forEach(x=>Q.push(x));continue}Q.push(P[t])}
    const A0=Math.abs(area(P)),A1=Math.abs(area(Q));if(A1<A0-K*K*1.5||A1-A0>NEAR*Math.max(L,LONG)*1.5)continue;
    P=Q.filter((p,t,Z)=>{const u=Z[(t-1+Z.length)%Z.length],v=Z[(t+1)%Z.length];return Math.hypot(p[0]-v[0],p[1]-v[1])>1e-6&&Math.abs((p[0]-u[0])*(v[1]-p[1])-(p[1]-u[1])*(v[0]-p[0]))>1e-3*Math.hypot(p[0]-u[0],p[1]-u[1])*Math.hypot(v[0]-p[0],v[1]-p[1])});done=true}
   if(!done){/* the same walk backwards: reverse, run once more, reverse back */const R2=P.slice().reverse();let ch=false;
    for(let i=0;i<R2.length&&!ch;i++){const a=R2[i],b=R2[(i+1)%R2.length],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<LONG||!slanted(dx,dy))continue;const ux=dx/L,uy=dy/L,off=q=>(q[0]-a[0])*uy-(q[1]-a[1])*ux,n2=R2.length;
     let j=(i+1)%n2,m=0;const mid=[];while(m<8){const q=R2[j],q2=R2[(j+1)%n2],FL=Math.hypot(q2[0]-q[0],q2[1]-q[1]);if(FL>K*8||Math.abs(off(q2))>NEAR)break;const nj=(j+1)%n2;if(nj===i)break;mid.push(nj);j=nj;m++}
     if(m>=8||!mid.length)continue;const q=R2[j],q2=R2[(j+1)%n2],FL=Math.hypot(q2[0]-q[0],q2[1]-q[1]),fx=(q2[0]-q[0])/FL,fy=(q2[1]-q[1])/FL;let rep;
     if(Math.abs(fx*uy-fy*ux)<.09&&Math.abs(off(q2))<NEAR)rep=[];else{const den=fx*uy-fy*ux;if(Math.abs(den)<1e-6)continue;const t=-off(q)/den,X=[q[0]+fx*t,q[1]+fy*t];if(Math.hypot(X[0]-q[0],X[1]-q[1])>NEAR*1.6)continue;rep=[X]}
     const drop=new Set(mid),Q=[];for(let t=0;t<n2;t++){if(drop.has(t)){if(t===j)rep.forEach(x=>Q.push(x));continue}Q.push(R2[t])}
     const A0=Math.abs(area(R2)),A1=Math.abs(area(Q));if(A1<A0-K*K*1.5||A1-A0>NEAR*Math.max(L,LONG)*1.5)continue;P=Q.reverse();ch=true}
    if(!ch)break}}
  if(P.length>=4&&P.length<r.poly.length){r.poly=P;r.area=Math.abs(area(P))/(K*K)}})}
function make(){const r3=window.ps3D;if(!r3){msg('3D is not available here.',true);return}const Kp=SC.K,I=12/Kp;
 const hIn=(()=>{const v=String(($$('scH')||{}).value||"10'").trim();const f=parseLen(/^\d+(\.\d+)?$/.test(v)?v+"'":v);return f>0?f*12:120})();
 const made=[],bad=[],sheet=(()=>{try{return (S.pages&&S.pages[S.page-1]&&S.pages[S.page-1].name)||('Sheet '+S.page)}catch(er){return 'Sheet '+S.page}})(),setId=uid();
 /* 22t: each plug goes to the room it is in, or (drawn in the wall, outside the outline) the nearest room within 3 ft */
 const own=new Map(),ON=SC.rooms.filter(q=>q.on),segD=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/L2));return Math.hypot(a[0]+dx*t-x,a[1]+dy*t-y)};
 (SC.plugs||[]).forEach(pl=>{if(!pl.on)return;let r=ON.find(q=>inPoly(pl.x,pl.y,q.poly));if(!r){let bd=SC.K*3;ON.forEach(q=>q.poly.forEach((a,i)=>{const d=segD(pl.x,pl.y,a,q.poly[(i+1)%q.poly.length]);if(d<bd){bd=d;r=q}}))}if(r)own.set(pl,r)});
 SC.rooms.filter(q=>q.on).forEach(q=>{const pts=q.poly.map(p=>[Math.round(p[0]*I),Math.round(p[1]*I)]),mx=Math.min(...pts.map(p=>p[0])),mz=Math.min(...pts.map(p=>p[1])),sh=([x,y])=>[x*I-mx,y*I-mz];
  const r=r3.newRoom(q.name,100,100,Math.round(hIn));r.doors=[];const er=r3.setShape(r,pts);if(er){PM.r3=r3.rooms().filter(x=>x!==r);bad.push(q.name);return}
  r.doors=q.doors.map(d=>({id:uid(),w:d.w,h:84,swing:'out',panic:false}));try{r3.attachDoors(r,q.doors.map(d=>{const p=sh([d.x,d.y]);return{x:p[0],z:p[1]}}))}catch(er2){r.doors=[]}
  const cnt={};q.gear.forEach(g=>{const Ty=r3.TYPES[g.t]||r3.TYPES.panel,p=sh([g.x,g.y]),o={id:uid(),type:g.t,name:g.n,w:Ty.w,d:Ty.d,h:Ty.h,y:Ty.y,x:p[0],z:p[1],rot:0,v:Ty.v,a:Ty.a,cond:'auto'};if(g.t==='panel'||g.t==='disc')o.handle=o.y+o.h-6;try{r3.wallSnap(o,r)}catch(er3){}r.objs.push(o);cnt[g.t]=(cnt[g.t]||0)+1});
  /* receptacles: onto the nearest wall, 16" to center */(SC.plugs||[]).filter(pl=>pl.on&&own.get(pl)===q).forEach((pl,i)=>{const Ty=r3.TYPES.recep;if(!Ty)return;const p=sh([pl.x,pl.y]);let best=null;r3.edges(r).forEach(E=>{let t=(p[0]-E.ax)*E.ux+(p[1]-E.az)*E.uz;t=Math.max(0,Math.min(E.len,t));const x=E.ax+E.ux*t,z=E.az+E.uz*t,d=Math.hypot(x-p[0],z-p[1]);if(!best||d<best.d)best={d,x,z,E}});
   const nm=(pl.kind==='quad'?'Quad receptacle':pl.kind==='single'?'Single receptacle':pl.kind==='special'?'Special receptacle':'Receptacle')+(pl.note?' '+pl.note:'')+' '+(i+1),o={id:uid(),type:'recep',name:nm,w:pl.kind==='quad'?8:Ty.w,d:Ty.d,h:Ty.h,y:Ty.y,x:p[0],z:p[1],rot:0,v:Ty.v,a:Ty.a,cond:'auto',scan:1};
   if(best){const E=best.E;/* step in from the wall, toward the room middle */const cx=r.w/2,cz=r.l/2,nx=E.uz,nz=-E.ux,s2=((cx-best.x)*nx+(cz-best.z)*nz)>0?1:-1;o.x=best.x+nx*s2*(o.d/2+.5);o.z=best.z+nz*s2*(o.d/2+.5);o.rot=Math.round(Math.atan2(-nx*s2,-nz*s2)*180/Math.PI/90)*90%360;if(o.rot<0)o.rot+=360}
   try{r3.wallSnap(o,r)}catch(er4){}r.objs.push(o);cnt.recep=(cnt.recep||0)+1});
  q.cols.forEach((c,i)=>{const p=sh([c.x,c.y]),s2=Math.max(8,Math.min(30,c.s));r.objs.push({id:uid(),type:'col',name:'Column '+(i+1),w:s2,d:s2,h:r.h,y:0,x:p[0],z:p[1],rot:0,v:0,a:'',cond:'auto'})});
  r.src={k:SC.key,page:SC.page,uv:q.poly.map(p=>[p[0]/S.base.w,p[1]/S.base.h]),scale:Kp,scan:1};r.set={id:setId,sheet,page:SC.page,k:SC.key,ox:mx,oz:mz,bw:S.base.w,bh:S.base.h};made.push(r)});
 pmSave();const n=made.length,first=made.find(r=>r.objs.some(o=>r3.TYPES[o.type]&&r3.TYPES[o.type].live))||made[0];stop();draw();
 msg(n+' 3D room'+(n===1?'':'s')+' made from '+sheet+(n>1?'. Here is the whole floor: tap a room to open it':'')+(bad.length?'. Left out (outline too odd): '+bad.join(', '):'')+'.');if(n>1&&window.psFloor)psFloor.open(setId,first&&first.id);else if(first)r3.open(first.id)}
/* plan overlay + taps */
const prevClick=window.rfiClick;window.rfiClick=function(ev){if(!SC||S.page!==SC.page||S.key!==SC.key||SC.busy)return prevClick?prevClick(ev):false;const q=ptr(ev);
 if(SC.pick){SC.box=(SC.box&&SC.box.length===1)?[SC.box[0],[q.x,q.y]]:[[q.x,q.y]];if(SC.box.length===2){SC.pick=false;draw();scan()}else{bar();draw()}return true}
 if(SC.rooms&&(SC.mode==='wall'||SC.mode==='erase')){if(!SC.ept)SC.ept=[q.x,q.y];else{(SC.edits=SC.edits||[]).push({k:SC.mode==='wall'?'add':'del',a:SC.ept,b:[q.x,q.y]});SC.ept=null}bar();draw();return true}
 if(SC.rooms&&SC.mode==='add'){if(SC.rooms.some(r=>inPoly(q.x,q.y,r.poly))){msg('That spot is already in a room.',true);return true}const r=SC.px&&SC.px.add(q.x,q.y);if(r){SC.sel=r;SC.mode=null;msg('Added '+r.name+'. Check its outline.')}else msg('No closed room there. Use Fix walls to draw the missing wall, then scan again.',true);bar();draw();return true}
 if(SC.noTap&&Date.now()-SC.noTap<400)return true;
 if(SC.rooms&&!SC.mode&&SC.plugs){const pl=SC.plugs.find(pl=>Math.hypot(pl.x-q.x,pl.y-q.y)<14/S.zoom);if(pl){pl.on=!pl.on;bar();draw();return true}}
 if(SC.rooms){const r=SC.rooms.slice().reverse().find(r=>inPoly(q.x,q.y,r.poly));SC.sel=r||null;if(r)r._pt=[q.x,q.y];bar();draw();return true}return prevClick?prevClick(ev):false};
const prevDraw=window.acDraw;window.acDraw=function(c){if(prevDraw)prevDraw(c);if(!SC||S.page!==SC.page||S.key!==SC.key)return;const z=S.zoom;c.save();
 if(SC.box&&SC.box.length){const [a,b]=SC.box.length===2?SC.box:[SC.box[0],SC.box[0]];c.strokeStyle='#1d6fd6';c.lineWidth=2/z;c.setLineDash([8/z,5/z]);c.strokeRect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));c.setLineDash([]);if(SC.box.length===1){c.fillStyle='#1d6fd6';c.beginPath();c.arc(a[0],a[1],5/z,0,7);c.fill()}}
 if(SC.showW&&SC.wimg){c.globalAlpha=.8;c.drawImage(SC.wimg.c,SC.wimg.x,SC.wimg.y,SC.wimg.w,SC.wimg.h);c.globalAlpha=1}
 (SC.edits||[]).forEach(E=>{c.strokeStyle=E.k==='add'?'#1d6fd6':'#c1121f';c.lineWidth=(E.k==='add'?5:9)/z;c.setLineDash(E.k==='add'?[]:[6/z,4/z]);c.beginPath();c.moveTo(E.a[0],E.a[1]);c.lineTo(E.b[0],E.b[1]);c.stroke();c.setLineDash([])});
 if(SC.ept){c.fillStyle=SC.mode==='wall'?'#1d6fd6':'#c1121f';c.beginPath();c.arc(SC.ept[0],SC.ept[1],6/z,0,7);c.fill()}
 (SC.plugs||[]).forEach(pl=>{c.strokeStyle=pl.on?'#7b2cbf':'#adb5bd';c.lineWidth=3/z;c.beginPath();c.arc(pl.x,pl.y,10/z,0,7);c.stroke();if(pl.on){c.fillStyle='rgba(123,44,191,.25)';c.fill()}});
 missed().forEach(t=>{c.strokeStyle='#c1121f';c.lineWidth=3/z;c.beginPath();c.arc(t.x,t.y,18/z,0,7);c.stroke()});
 (SC.rooms||[]).forEach((r,i)=>{c.beginPath();r.poly.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=r===SC.sel?'rgba(255,212,59,.35)':r.on?'rgba(43,138,62,.16)':'rgba(120,120,120,.10)';c.fill();c.strokeStyle=r===SC.sel?'#b08900':r.on?'#2b8a3e':'#9aa0a6';c.lineWidth=(r===SC.sel?5:r.on?3:2)/z;if(!r.on)c.setLineDash([6/z,5/z]);c.stroke();c.setLineDash([]);
  r.doors.forEach(d=>{c.fillStyle=r.on?'#e8590c':'#adb5bd';c.beginPath();c.arc(d.x,d.y,5/z,0,7);c.fill()});
  r.gear.forEach(g=>{c.fillStyle=r.on?'#1d6fd6':'#adb5bd';c.fillRect(g.x-6/z,g.y-6/z,12/z,12/z)});
  const xs=r.poly.map(p=>p[0]),ys=r.poly.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,t=(i+1)+'. '+r.name+(r.on?'':' (left out)');c.font='800 '+(13/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=4/z;c.strokeStyle='#fff';c.strokeText(t,cx,cy);c.fillStyle=r.on?'#1e6b30':'#6c757d';c.fillText(t,cx,cy)});
 /* corner dots on top: every room's corners can be dragged */
 if(!SC.mode)(SC.rooms||[]).forEach(r=>{if(r===SC.sel)return;c.fillStyle='#fff';c.strokeStyle=r.on?'#2b8a3e':'#868e96';c.lineWidth=2/z;r.poly.forEach(p=>{c.beginPath();c.arc(p[0],p[1],5/z,0,7);c.fill();c.stroke()})});
 if(SC.sel&&!SC.mode){SC.sel.poly.forEach((p,i)=>{const pk=SC.sel.cp===i;c.fillStyle=pk?'#e8590c':'#fff';c.strokeStyle=pk?'#a33f06':'#b08900';c.lineWidth=3/z;c.beginPath();c.arc(p[0],p[1],(pk?12:9)/z,0,7);c.fill();c.stroke();const n=SC.sel.poly[(i+1)%SC.sel.poly.length];c.fillStyle='#b08900';c.beginPath();c.arc((p[0]+n[0])/2,(p[1]+n[1])/2,4/z,0,7);c.fill()})}
 c.restore()};
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('#scBar [data-sc]');if(!b||!SC)return;const a=b.dataset.sc;
 if(a==='x'){stop();msg('');return}if(a==='all'){SC.box=null;SC.pick=false;scan();return}if(a==='box'){SC.pick=!SC.pick;SC.box=null;bar();draw();if(SC.pick)msg('Tap two opposite corners around the floor plan.');return}
 if(a==='cdel'){delCorner();return}
 if(a==='again'){SC.rooms=null;SC.box=null;SC.edits=[];SC.keep=[];SC.mode=null;bar();draw();return}
 if(a==='madd'){SC.mode='add';SC.sel=null;bar();draw();return}if(a==='mwall'||a==='merase'){SC.mode=a==='mwall'?'wall':'erase';SC.ept=null;SC.showW=true;bar();draw();return}if(a==='mdone'){SC.mode=null;SC.ept=null;bar();draw();return}
 if(a==='eundo'){(SC.edits||[]).pop();bar();draw();return}if(a==='rescan'){SC.mode=null;SC.ept=null;scan();return}if(a==='ocr'){SC.ocr=1;SC.ocrErr='';SC.mode=null;SC.ept=null;scan();return}if(a==='showw'){SC.showW=!SC.showW;bar();draw();return}
 if(a==='tog'&&SC.sel){SC.sel.on=!SC.sel.on;keep(SC.sel);bar();draw();return}if(a==='usel'){SC.sel=null;bar();draw();return}if(a==='make'){SC.hgt=($$('scH')||{}).value;make()}});
/* drag a picked room's corners on the plan (mouse or finger) */
let CD=null;/* 22q: only on the plan itself, never through the 3D views that sit over it (that stole arrow pulls) */const onPlan=ev=>ev.target===ov&&!document.getElementById('r3v')&&!document.getElementById('flv')&&SC&&SC.rooms&&!SC.busy&&!SC.mode&&S.page===SC.page&&S.key===SC.key&&typeof ov!=='undefined'&&ev.target&&ev.target.closest&&!ev.target.closest('#scBar')&&(()=>{const b=ov.getBoundingClientRect();return ev.clientX>=b.left&&ev.clientX<=b.right&&ev.clientY>=b.top&&ev.clientY<=b.bottom})();
addEventListener('pointerdown',ev=>{if(!onPlan(ev)||ev.button>0)return;const q=ptr(ev),tol=(ev.pointerType==='touch'?26:16)/S.zoom;/* a plug ring under the pointer wins (tap = leave it out) */if((SC.plugs||[]).some(pl=>Math.hypot(pl.x-q.x,pl.y-q.y)<12/S.zoom))return;
 /* 22p: grab any room's corner straight away; that room becomes the picked one */
 if(!SC.sel||!SC.sel.poly.some(p=>Math.hypot(p[0]-q.x,p[1]-q.y)<tol)){let br=null,bd2=tol;SC.rooms.forEach(r=>r.poly.forEach(p=>{const d=Math.hypot(p[0]-q.x,p[1]-q.y);if(d<bd2){bd2=d;br=r}}));if(br&&br!==SC.sel){SC.sel=br;br._pt=null;bar()}}
 if(!SC.sel)return;const P=SC.sel.poly;let bi=-1,bd=tol;P.forEach((p,i)=>{const d=Math.hypot(p[0]-q.x,p[1]-q.y);if(d<bd){bd=d;bi=i}});
 const bi0=bi;let notch=null;if(bi<0){/* a wall's middle dot: square walls get a square notch (to go around a column), slanted walls get one more corner */P.forEach((p,i)=>{const n=P[(i+1)%P.length],m=[(p[0]+n[0])/2,(p[1]+n[1])/2],d=Math.hypot(m[0]-q.x,m[1]-q.y);if(d<bd){bd=d;bi=-2-i}});if(bi===-1)return;const i=-2-bi,a=P[i],n=P[(i+1)%P.length],L=Math.hypot(n[0]-a[0],n[1]-a[1]);
  const hz=Math.abs(n[1]-a[1])<.5,vt=Math.abs(n[0]-a[0])<.5,pf=(typeof ppf==='function'&&ppf()>0)?ppf():(12/SC.K||1),w=Math.min(2*pf,L*.4)/2;
  if((hz||vt)&&L>4*w){const ux=(n[0]-a[0])/L,uy=(n[1]-a[1])/L,m=[(a[0]+n[0])/2,(a[1]+n[1])/2],p1=[m[0]-ux*w,m[1]-uy*w],p2=[m[0]+ux*w,m[1]+uy*w];P.splice(i+1,0,p1,[p1[0],p1[1]],[p2[0],p2[1]],p2);notch={a:i+2,b:i+3,base:[p1.slice(),p2.slice()],nx:-uy,ny:ux,q0:[q.x,q.y]};bi=i+2}
  else{P.splice(i+1,0,[(a[0]+n[0])/2,(a[1]+n[1])/2]);bi=i+1}}
 CD={i:bi,id:ev.pointerId,moved:0,notch,free:ev.shiftKey,corner:bi0>=0};ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();draw()},true);
addEventListener('pointermove',ev=>{if(!CD||ev.pointerId!==CD.id)return;const q=ptr(ev),P=SC.sel.poly;let x=q.x,y=q.y;const pv=P[(CD.i+P.length-1)%P.length],nx=P[(CD.i+1)%P.length],sn=8/S.zoom;
 if(CD.notch){const N=CD.notch,d=(q.x-N.q0[0])*N.nx+(q.y-N.q0[1])*N.ny;P[N.a]=[N.base[0][0]+N.nx*d,N.base[0][1]+N.ny*d];P[N.b]=[N.base[1][0]+N.nx*d,N.base[1][1]+N.ny*d]}
 else if(!CD.free&&!ev.shiftKey){/* 22p: corners stay square: the two walls that meet here move with it (hold Shift to move just the corner) */const o=P[CD.i],e=.5;
  [pv,nx].forEach(k=>{if(Math.abs(k[0]-o[0])<e&&Math.abs(k[1]-o[1])>=e)k[0]=x;else if(Math.abs(k[1]-o[1])<e&&Math.abs(k[0]-o[0])>=e)k[1]=y});P[CD.i]=[x,y]}
 else{/* snap square to the neighbours */[pv,nx].forEach(o=>{if(Math.abs(o[0]-x)<sn)x=o[0];if(Math.abs(o[1]-y)<sn)y=o[1]});P[CD.i]=[x,y]}CD.moved++;SC.sel.dragged=1;ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();draw()},true);
addEventListener('pointerup',ev=>{if(!CD||ev.pointerId!==CD.id)return;const P=SC.sel.poly;/* tap on a corner (no drag) picks it so it can be deleted */if(!CD.moved&&!CD.notch&&CD.corner)SC.sel.cp=SC.sel.cp===CD.i?null:CD.i;else SC.sel.cp=null;if(CD.notch){const N=CD.notch;if(Math.hypot(P[N.a][0]-N.base[0][0],P[N.a][1]-N.base[0][1])<1)P.splice(N.a-1,4)}SC.sel.area=Math.abs(P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2)/Math.pow(12/SC.K,2)/144;CD=null;SC.noTap=Date.now();ev.stopPropagation();ev.stopImmediatePropagation();bar();draw()},true);
function delCorner(){const r=SC&&SC.sel;if(!r||r.cp==null||r.poly.length<=3)return;const P=r.poly;P.splice(r.cp,1);
 /* a corner left in a straight line (or on top of the next one) goes too */for(let k=0;k<P.length&&P.length>3;){const a=P[(k+P.length-1)%P.length],b=P[k],c=P[(k+1)%P.length],cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]),L=Math.hypot(b[0]-a[0],b[1]-a[1])*Math.hypot(c[0]-b[0],c[1]-b[1])||1;if(Math.abs(cr)/L<.02||Math.hypot(c[0]-b[0],c[1]-b[1])<1)P.splice(k,1);else k++}
 r.cp=null;r.dragged=1;r.area=Math.abs(P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2)/(SC.K*SC.K);bar();draw()}
addEventListener('keydown',ev=>{if(!SC||!SC.sel||SC.sel.cp==null||document.getElementById('r3v')||document.getElementById('flv'))return;if((ev.key==='Delete'||ev.key==='Backspace')&&!(ev.target.closest&&ev.target.closest('input,textarea,select'))){ev.preventDefault();ev.stopPropagation();delCorner()}},true);
document.addEventListener('input',ev=>{if(ev.target&&ev.target.id==='scNm'&&SC&&SC.sel){SC.sel.name=ev.target.value.slice(0,60);SC.sel.renamed=1;keep(SC.sel);draw()}});
addEventListener('keydown',ev=>{if(SC&&ev.key==='Escape'&&!(ev.target.closest&&ev.target.closest('input'))){stop();msg('')}});
function btn(){const t=$$('tr3B');if(!t||$$('scB'))return;const b=document.createElement('button');b.id='scB';b.textContent='Scan the plan for 3D';b.style.cssText=t.style.cssText;t.after(b);b.onclick=start}
btn();addEventListener('load',btn);
window.psScan3D={delCorner,start,stop,scan,make,bar,draw,get SC(){return SC},_t:{outline,simplify,square,walls,label,dil,ero,gearOf,rasterPlugs,plugBumps,slantFit}};
})();
