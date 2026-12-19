/* ===== Compare two revisions of a drawing: red = only on the old one, blue = only on the new one ===== */
(function(){
const C={old:null,neu:null,dx:0,dy:0,mode:'diff',z:1,W:0,H:0,newDoc:null,newImg:null,newPage:1,newPages:1,newName:''};
async function pdfOpen(buf){await ensurePdf();try{return await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:buf.slice(),disableFontFace:true,isOffscreenCanvasSupported:false}).promise}catch(e){return await pdfjsLib.getDocument({isEvalSupported:false,standardFontDataUrl:PDFFONTS,data:buf.slice(),disableWorker:true}).promise}}
function lumOf(cv){const g=cv.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,cv.width,cv.height).data,L=new Uint8ClampedArray(cv.width*cv.height);for(let i=0,j=0;j<L.length;i+=4,j++)L[j]=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;return L}
async function renderTo(doc,img,page,W){const c=document.createElement('canvas');let w,h;
 if(doc){const pg=await doc.getPage(page),v1=pg.getViewport({scale:1}),k=W/v1.width;w=W;h=Math.round(v1.height*k);c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);await pg.render({canvasContext:g,viewport:pg.getViewport({scale:k})}).promise}
 else{const k=W/img.naturalWidth;w=W;h=Math.round(img.naturalHeight*k);c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h)}return c}
function sizeW(){const pw=S.doc?null:S.img;let W=2400;return W}
async function loadOld(){C.old=await renderTo(S.doc,S.img,S.page,sizeW());C.W=C.old.width;C.H=C.old.height;C.oL=lumOf(C.old)}
async function loadNew(){if(!C.newDoc&&!C.newImg)return;C.neu=await renderTo(C.newDoc,C.newImg,C.newPage,C.W||sizeW());C.nL=lumOf(C.neu)}
function compose(){const cv=document.getElementById('cmpC');if(!cv||!C.old)return;const W=C.W,H=C.H;cv.width=W;cv.height=H;const g=cv.getContext('2d');
 if(!C.neu||C.mode==='old'){g.drawImage(C.old,0,0);return}
 if(C.mode==='new'){g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(C.neu,C.dx,C.dy);return}
 const out=g.createImageData(W,H),o=out.data,A=C.oL,B=C.nL,nw=C.neu.width,nh=C.neu.height,dx=C.dx,dy=C.dy;
 for(let y=0;y<H;y++){const sy=y-dy,row=sy>=0&&sy<nh;for(let x=0;x<W;x++){const i=y*W+x,lo=A[i],sx=x-dx,ln=row&&sx>=0&&sx<nw?B[sy*nw+sx]:255,p=i*4;o[p]=ln;o[p+1]=lo<ln?lo:ln;o[p+2]=lo;o[p+3]=255}}
 g.putImageData(out,0,0)}
/* find the shift that lines the two sheets up best (coarse on a small copy, then fine) */
function align(){if(!C.oL||!C.nL)return;const W=C.W,H=C.H,nw=C.neu.width,nh=C.neu.height,A=C.oL,B=C.nL;
 const score=(dx,dy,st)=>{let s=0,n=0;for(let y=40;y<H-40;y+=st){const sy=y-dy;if(sy<0||sy>=nh)continue;for(let x=40;x<W-40;x+=st){const sx=x-dx;if(sx<0||sx>=nw)continue;const a=A[y*W+x],b=B[sy*nw+sx];if(a<160||b<160){s+=Math.abs(a-b);n++}}}return n?s/n:1e9};
 let best=[0,0],bs=score(0,0,6);for(let dy=-60;dy<=60;dy+=6)for(let dx=-60;dx<=60;dx+=6){const v=score(dx,dy,9);if(v<bs){bs=v;best=[dx,dy]}}
 let [bx,by]=best;bs=score(bx,by,4);for(let dy=by-6;dy<=by+6;dy++)for(let dx=bx-6;dx<=bx+6;dx++){const v=score(dx,dy,4);if(v<bs){bs=v;bx=dx;by=dy}}C.dx=bx;C.dy=by}
function zoomApply(){const cv=document.getElementById('cmpC');if(!cv)return;cv.style.width=Math.round(C.W*C.z)+'px';cv.style.height=Math.round(C.H*C.z)+'px'}
function fitZ(){const w=document.querySelector('#cmpV .cwrap');if(!w||!C.W)return;C.z=Math.min(w.clientWidth/C.W,w.clientHeight/C.H);zoomApply()}
function say(t){const m=document.getElementById('cmpMsg');if(m)m.textContent=t||''}
function bar(){const v=document.getElementById('cmpV'),e=esc,oldPages=S.pages||1;
 v.querySelector('.cbar').innerHTML='<b style="font-size:16px">Compare</b>'+'<button data-co="open" class="on">Price the change</button>'+
  '<span class="sub">Old: '+e(S.formName||'this drawing')+' p.</span><select data-c="opg">'+Array.from({length:oldPages},(_,i)=>'<option'+(i+1===S.page?' selected':'')+'>'+(i+1)+'</option>').join('')+'</select>'+
  '<label class="btnlike on">'+(C.newName?'New: '+e(C.newName.slice(0,24)):'Pick the new revision')+'<input id="cmpFile" type="file" accept="application/pdf,.pdf,image/*" style="position:fixed;left:-9999px"></label>'+
  (C.newName?'<span class="sub">p.</span><select data-c="npg">'+Array.from({length:C.newPages},(_,i)=>'<option'+(i+1===C.newPage?' selected':'')+'>'+(i+1)+'</option>').join('')+'</select>':'')+
  '<div class="seg"><button data-c="m" data-v="diff" class="'+(C.mode==='diff'?'on':'')+'">Changes</button><button data-c="m" data-v="old" class="'+(C.mode==='old'?'on':'')+'">Old</button><button data-c="m" data-v="new" class="'+(C.mode==='new'?'on':'')+'">New</button></div>'+
  '<div class="seg"><button data-c="zo">−</button><button data-c="zi">+</button><button data-c="fit">Fit</button></div>'+
  (C.neu?'<div class="seg nud"><button data-c="n" data-x="-1" data-y="0" aria-label="Move new left">←</button><button data-c="n" data-x="0" data-y="-1" aria-label="Move new up">↑</button><button data-c="n" data-x="0" data-y="1" aria-label="Move new down">↓</button><button data-c="n" data-x="1" data-y="0" aria-label="Move new right">→</button></div><button data-c="auto">Line up</button><button data-c="save">Save picture</button>':'')+
  '<span class="sp" style="flex:1"></span><button data-c="x" class="on">Close</button>'+
  '<div style="flex-basis:100%;display:flex;gap:14px;flex-wrap:wrap;align-items:center"><span class="leg"><span><i style="background:#e0201a"></i>Only on old (removed)</span><span><i style="background:#1a3ee0"></i>Only on new (added)</span><span><i style="background:#222"></i>Same on both</span></span><span id="cmpMsg" class="sub"></span></div>'}
async function open(){if(!S.doc&&!S.img){msg('Open the older drawing first, then tap Compare.',true);return}
 let v=document.getElementById('cmpV');if(!v){v=document.createElement('div');v.id='cmpV';v.innerHTML='<div class="cbar"></div><div class="cwrap"><canvas id="cmpC"></canvas></div>';document.body.appendChild(v);wire(v)}
 v.classList.remove('hide');C.mode='diff';bar();say('Getting the page ready…');await loadOld();if(C.newName)await loadNew();compose();fitZ();say(C.neu?'':'Now pick the new revision (PDF or picture).')}
function wire(v){
 v.addEventListener('change',async e=>{const t=e.target;
  if(t.id==='cmpFile'&&t.files&&t.files[0]){const f=t.files[0];t.value='';say('Opening '+f.name+'…');try{C.newDoc=null;C.newImg=null;
    if(/pdf/i.test(f.type)||/\.pdf$/i.test(f.name)){C.newDoc=await pdfOpen(new Uint8Array(await f.arrayBuffer()));C.newPages=C.newDoc.numPages}
    else{const im=new Image();await new Promise((r,j)=>{im.onload=r;im.onerror=()=>j(new Error('Could not read that picture.'));im.src=URL.createObjectURL(f)});C.newImg=im;C.newPages=1}
    C.newName=f.name;C.newPage=Math.min(S.page,C.newPages);C.dx=0;C.dy=0;await loadNew();align();C.mode='diff';bar();compose();say(C.dx||C.dy?'Lined up automatically (moved '+C.dx+', '+C.dy+'). Use the arrows to fine-tune.':'')}catch(err){say(String(err.message||err))}}
  if(t.dataset.c==='opg'){await go(+t.value);say('Getting the page ready…');await loadOld();compose();bar();say('')}
  if(t.dataset.c==='npg'){C.newPage=+t.value;say('Getting the page ready…');await loadNew();align();compose();say('')}});
 v.addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b||b.tagName==='SELECT')return;const c=b.dataset.c;
  if(c==='x'){v.classList.add('hide');return}
  if(c==='m'){C.mode=b.dataset.v;bar();compose();return}
  if(c==='zi'||c==='zo'){C.z=Math.max(.1,Math.min(4,C.z*(c==='zi'?1.4:1/1.4)));zoomApply();return}if(c==='fit'){fitZ();return}
  if(c==='n'){const st=e.shiftKey?10:2;C.dx+=(+b.dataset.x)*st;C.dy+=(+b.dataset.y)*st;compose();say('Moved '+C.dx+', '+C.dy);return}
  if(c==='auto'){say('Lining up…');await new Promise(r=>setTimeout(r,30));align();compose();say('Moved '+C.dx+', '+C.dy);return}
  if(c==='save'){const cv=document.getElementById('cmpC');const bl=await new Promise(r=>cv.toBlob(r,'image/png'));const ok=await dlSave(safeName('Compare '+(S.formName||'')+' p'+S.page+' vs '+C.newName)+'.png',bl);say(ok?'Picture saved.':'Not saved.')}});
 /* drag to pan with mouse or one finger is native scroll; mouse drag added here */
 const w=v.querySelector('.cwrap');let d=null;w.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;d={x:e.clientX,y:e.clientY,l:w.scrollLeft,t:w.scrollTop};w.style.cursor='grabbing'});
 addEventListener('pointermove',e=>{if(!d)return;w.scrollLeft=d.l-(e.clientX-d.x);w.scrollTop=d.t-(e.clientY-d.y)});addEventListener('pointerup',()=>{d=null;w.style.cursor=''});
 w.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();C.z=Math.max(.1,Math.min(4,C.z*(e.deltaY<0?1.1:1/1.1)));zoomApply()},{passive:false});
 addEventListener('keydown',e=>{if(v.classList.contains('hide')||!C.neu)return;const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(e.key==='Escape'){v.classList.add('hide');return}if(!m||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;e.preventDefault();const st=e.shiftKey?10:2;C.dx+=m[0]*st;C.dy+=m[1]*st;compose();say('Moved '+C.dx+', '+C.dy)})}
document.addEventListener('click',e=>{if(e.target.closest('#cmpB'))open()});
window.psCompare={open,C};
})();
