/* ===== 14j: faster plan PDFs. Sheets you have seen open at once, the next sheet is drawn ahead, sheet thumbnails wait their turn ===== */
(function(){
const ipad=/iPad|iPhone/.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent));
window.psIpad=ipad;
const busy=()=>(typeof rBusy!=='undefined'&&rBusy)||(typeof dtBusy!=='undefined'&&dtBusy);
let lastDraw=0;
/* ---- drawn sheets kept in memory (2 on iPad, 4 on a PC), plus the next sheet drawn ahead ---- */
window.psPF=(()=>{const M=[];let task=null,T=0,pf=false;const max=()=>ipad||(typeof PL!=='undefined'&&PL>1)?2:4;
 const find=(doc,pg)=>M.findIndex(x=>x.doc===doc&&x.pg===pg&&x.pl===PL);
 function trim(keep){while(M.length>max()){const i=M.findIndex(x=>x!==keep);if(i<0)break;const o=M.splice(i,1)[0];o.c.width=o.c.height=0}}
 function get(doc,pg){const i=find(doc,pg);if(i<0)return null;const e=M.splice(i,1)[0];M.push(e);return e}
 function put(doc,pg,src,base){lastDraw=Date.now();if(find(doc,pg)>=0)return;const c=document.createElement('canvas');c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);const e={doc,pg,pl:PL,c,w:base.w,h:base.h};M.push(e);trim(e)}
 function stop(){if(task){try{task.cancel()}catch(e){}task=null}sched()}
 function sched(ms){clearTimeout(T);T=setTimeout(run,ms||1200)}
 async function run(){const doc=S.doc;if(!doc||pf)return;if(busy()||Date.now()-lastDraw<800){sched(800);return}
  const cur=S.page,want=[cur+1,cur-1].filter(n=>n>=1&&n<=S.pages&&find(doc,n)<0);if(!want.length)return;const n=want[0];pf=true;let c=null;
  try{const p=await doc.getPage(n),b=p.getViewport({scale:1}),vp=p.getViewport({scale:rs(b.width,b.height)});c=document.createElement('canvas');c.width=Math.floor(vp.width);c.height=Math.floor(vp.height);
   const sv=window.psPC?await psPC.get(S.key,n,c.width,c.height):null;if(sv){c.getContext('2d').drawImage(sv.bm,0,0);sv.bm.close&&sv.bm.close()}else{task=p.render({canvasContext:c.getContext('2d'),viewport:vp});await task.promise;task=null;if(window.psPC&&doc===S.doc)psPC.save(S.key,n,c,{w:b.width,h:b.height})}
   if(doc===S.doc&&find(doc,n)<0){const e={doc,pg:n,pl:PL,c,w:b.width,h:b.height};const keep=M.find(x=>x.doc===doc&&x.pg===S.page);M.push(e);if(keep){M.splice(M.indexOf(keep),1);M.push(keep)}trim(keep);c=null;dbg('sheet',n,'drawn ahead');if(window.psPV)psPV.save(S.key,n,e.c,{w:b.width,h:b.height})}}
  catch(e){task=null}finally{pf=false;if(c)c.width=c.height=0}
  if(doc===S.doc&&S.page===cur&&want.length>1&&max()>2)sched(400)}
 return{get,put,stop,sched,busy:()=>pf,clear(){M.forEach(o=>o.c.width=o.c.height=0);M.length=0}}})();

/* ---- a small picture of each sheet you have opened, kept on this device, shown at once while the sharp sheet draws ---- */
window.psPV=(()=>{let db=null;const N='pullsheet-pview',MAXN=60;
 const open=()=>db||(db=new Promise(res=>{try{const r=indexedDB.open(N,1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('p')}catch(e){}};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}}));
 const tx=async(m,f)=>{const d=await open();if(!d)return null;return new Promise(res=>{try{const t=d.transaction('p',m),s=t.objectStore('p');const q=f(s);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>res(null)}catch(e){res(null)}})};
 async function get(key,pg){if(!key)return null;return tx('readonly',s=>s.get(key+'|'+pg))}
 let el=null,want=null;
 function hide(){want=null;if(el){el.remove();el=null}}
 async function show(key,pg){hide();const k=key+'|'+pg;want=k;const r=await get(key,pg);if(want!==k||!r||!r.blob)return;if(typeof PCK!=='undefined'&&PCK&&PCK.doc===S.doc&&PCK.page===pg&&S.doc)return;
  const v=document.getElementById('view');if(!v||!v.offsetParent)return;const R=v.getBoundingClientRect(),w=Math.max(100,v.clientWidth-30),h=w*r.h/r.w;
  el=document.createElement('div');el.id='psPv';el.style.cssText='position:fixed;z-index:5;pointer-events:none;left:'+(R.left+15)+'px;top:'+(R.top+15)+'px;width:'+w+'px;height:'+Math.min(h,R.height-20)+'px;overflow:hidden;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.2)';
  const im=new Image();im.style.cssText='width:100%;display:block';im.src=URL.createObjectURL(r.blob);im.onload=()=>URL.revokeObjectURL(im.src);el.appendChild(im);
  const t=document.createElement('div');t.textContent='Sharpening…';t.style.cssText='position:absolute;right:8px;top:8px;background:rgba(31,78,121,.9);color:#fff;font:600 13px system-ui;padding:4px 10px;border-radius:999px';el.appendChild(t);document.body.appendChild(el)}
 const q=[];let saving=false;
 function save(key,pg,src,base){if(!key||!src||!src.width)return;const k=key+'|'+pg;if(q.some(x=>x.k===k))return;
  const sc=Math.min(1,Math.sqrt(1.4e6/(src.width*src.height))),c=document.createElement('canvas');c.width=Math.round(src.width*sc);c.height=Math.round(src.height*sc);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(src,0,0,c.width,c.height);
  q.push({k,c,w:base.w,h:base.h});drain()}
 async function drain(){if(saving)return;saving=true;try{while(q.length){const it=q.shift();const blob=await new Promise(r=>it.c.toBlob(r,'image/jpeg',.72));it.c.width=0;if(!blob)continue;
   await tx('readwrite',s=>s.put({blob,w:it.w,h:it.h,t:Date.now()},it.k));}
  const keys=await tx('readonly',s=>s.getAllKeys());if(keys&&keys.length>MAXN){const all=await tx('readonly',s=>s.getAll());const L=keys.map((k,i)=>[k,(all&&all[i]&&all[i].t)||0]).sort((a,b)=>a[1]-b[1]);await tx('readwrite',s=>{L.slice(0,keys.length-MAXN).forEach(x=>s.delete(x[0]))})}}
  catch(e){}finally{saving=false}}
 return{get,show,hide,save}})();

/* ---- sheet thumbnails: only the ones you can see, after the sheet itself is drawn, using the saved pictures when there are some ---- */
window.psThumbWait=async function(el,box){for(let i=0;i<600;i++){if(!busy()&&!psPF.busy()&&Date.now()-lastDraw>600)break;await new Promise(r=>setTimeout(r,150))}
 const a=el.getBoundingClientRect(),bx=el.closest('.shb'),b=bx?bx.getBoundingClientRect():{top:0,bottom:innerHeight};if(!el.offsetParent||!a.height||a.bottom<Math.max(0,b.top)-150||a.top>Math.min(innerHeight,b.bottom)+150)return false;return true};
window.psThumbPic=async function(pg,cv,W){try{const r=await psPV.get(S.key,pg);if(!r||!r.blob)return false;const bm=await createImageBitmap(r.blob);cv.width=W;cv.height=Math.round(W*bm.height/bm.width);cv.getContext('2d').drawImage(bm,0,0,cv.width,cv.height);bm.close&&bm.close();return true}catch(e){return false}};
window.psDrawn=()=>{lastDraw=Date.now()};
/* ---- 22o: the whole sheet as drawn, kept on this device (lossless). A sheet you have opened before shows at once instead of being redrawn from the PDF ---- */
window.psPC=(()=>{let db=null;const N='pullsheet-pagepic',MAXN=40;
 const open=()=>db||(db=new Promise(res=>{try{const r=indexedDB.open(N,1);r.onupgradeneeded=()=>{try{r.result.createObjectStore('p')}catch(e){}};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}}));
 const tx=async(m,f)=>{const d=await open();if(!d)return null;return new Promise(res=>{try{const t=d.transaction('p',m),s=t.objectStore('p');const q=f(s);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>res(null);t.onabort=()=>res(null)}catch(e){res(null)}})};
 const K=(key,pg)=>key+'|'+pg+'|'+(typeof PL!=='undefined'?PL:0);
 /* returns {bm,w,h} (picture + page size) or null */
 async function get(key,pg,cw,ch){if(!key||!window.createImageBitmap)return null;try{const r=await tx('readonly',s=>s.get(K(key,pg)));if(!r||!r.blob||r.cw!==cw||r.ch!==ch)return null;const bm=await createImageBitmap(r.blob);if(bm.width!==cw||bm.height!==ch){bm.close&&bm.close();return null}
  r.t=Date.now();tx('readwrite',s=>s.put(r,K(key,pg)));return{bm,w:r.w,h:r.h}}catch(e){return null}}
 const q=[];let saving=false;
 function save(key,pg,src,base){if(!key||!src||!src.width)return;const k=K(key,pg);if(q.some(x=>x.k===k))return;const c=document.createElement('canvas');c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);q.push({k,c,w:base.w,h:base.h});setTimeout(drain,1500)}
 async function drain(){if(saving)return;saving=true;try{while(q.length){/* wait until nothing is being drawn, so saving never makes the screen stutter */for(let i=0;i<200&&(busy()||Date.now()-lastDraw<1200);i++)await new Promise(r=>setTimeout(r,300));
   const it=q.shift();const blob=await new Promise(r=>it.c.toBlob(r,'image/png'));const cw=it.c.width,ch=it.c.height;it.c.width=0;if(!blob)continue;
   await tx('readwrite',s=>s.put({blob,w:it.w,h:it.h,cw,ch,t:Date.now()},it.k))}
  const keys=await tx('readonly',s=>s.getAllKeys());if(keys&&keys.length>MAXN){const ts=[];for(const k of keys){const r=await tx('readonly',s=>s.get(k));ts.push([k,(r&&r.t)||0])}ts.sort((a,b)=>a[1]-b[1]);await tx('readwrite',s=>{ts.slice(0,keys.length-MAXN).forEach(x=>s.delete(x[0]))})}}
  catch(e){}finally{saving=false}}
 function has(key,pg){return tx('readonly',s=>s.getKey(K(key,pg))).then(x=>!!x,()=>false)}
 return{get,save,has,K}})();
})();
