/* ===== The plan sheet under the 3D model (2026-12-22n). Original code.
   Joseph: "when showing the 3d model it should show the plan underneath for reference".
   When the plan scan makes rooms, a picture of that part of the sheet is kept on this device (IndexedDB "pullsheet-under",
   one per scan). The whole-floor view and each scanned or traced room lay it on the floor at true size, lined up with the walls.
   Rooms scanned before this build: the picture is made on the fly when their sheet is the one open.
   localStorage ps3d:under = '0' hides it. ===== */
(function(){
const DBN='pullsheet-under';let dbp=null;
function db(){if(dbp)return dbp;dbp=new Promise((ok,no)=>{try{const q=indexedDB.open(DBN,1);q.onupgradeneeded=()=>{q.result.createObjectStore('u')};q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)}catch(e){no(e)}});return dbp}
async function tx(mode,f){const d=await db();return new Promise((ok,no)=>{const t=d.transaction('u',mode),r=f(t.objectStore('u'));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})}
const on=()=>localStorage.getItem('ps3d:under')!=='0';
const MAXPX=4096,MAXA=12e6;
/* picture of the sheet box bx (base units) on the open sheet; returns canvas */
async function shot(bx){if(!window.psRead||typeof S==='undefined'||(!S.doc&&!S.img))return null;
 let k=Math.min(3,MAXPX/Math.max(bx.w,bx.h),Math.sqrt(MAXA/(bx.w*bx.h)));if(!(k>0))return null;
 const R=await psRead.renderCrop(bx,k);return R&&R.c}
function toBlob(c){return new Promise(ok=>{try{c.toBlob(b=>ok(b),'image/jpeg',.82)}catch(e){ok(null)}})}
/* keep a picture for a scan set: box in base units, Kp = base units per foot */
async function keep(setId,bx,Kp){try{const c=await shot(bx);if(!c)return false;const b=await toBlob(c);c.width=c.height=0;if(!b)return false;const I=12/Kp;
 await tx('readwrite',s=>s.put({blob:b,x0:bx.x*I,z0:bx.y*I,w:bx.w*I,h:bx.h*I,t:Date.now()},setId));return true}catch(e){return false}}
async function stored(setId){try{return await tx('readonly',s=>s.get(setId))}catch(e){return null}}
const cache=new Map();
/* sheet picture for a room or set: {img,x0,z0,w,h} in sheet inches, or null */
async function forSet(setId,r){const key=setId||('r:'+(r&&r.id));if(cache.has(key))return cache.get(key);
 let e=setId?await stored(setId):null,out=null;
 if(e&&e.blob){try{const bm=await createImageBitmap(e.blob),img=document.createElement('canvas');img.width=bm.width;img.height=bm.height;img.getContext('2d').drawImage(bm,0,0);bm.close&&bm.close();/* a canvas, not the bitmap: three.js does not flip bitmaps, so the sheet would lie upside down */out={img,x0:e.x0,z0:e.z0,w:e.w,h:e.h}}catch(er){}}
 if(!out&&r&&r.src&&r.src.scale&&typeof S!=='undefined'&&S.key===r.src.k&&S.page===r.src.page&&S.base&&S.base.w){
  /* older scan or a traced room: make it now from the open sheet (whole floor = all rooms of the set) */
  const Kp=r.src.scale,rooms=setId&&window.ps3D?ps3D.rooms().filter(q=>q.set&&q.set.id===setId&&q.src&&q.src.uv):[r];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  rooms.forEach(q=>q.src.uv.forEach(p=>{const x=p[0]*S.base.w,y=p[1]*S.base.h;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}));
  const m=5*Kp;x0=Math.max(0,x0-m);y0=Math.max(0,y0-m);x1=Math.min(S.base.w,x1+m);y1=Math.min(S.base.h,y1+m);
  if(x1>x0&&y1>y0){const bx={x:x0,y:y0,w:x1-x0,h:y1-y0},c=await shot(bx);if(c){const I=12/Kp;out={img:c,x0:bx.x*I,z0:bx.y*I,w:bx.w*I,h:bx.h*I};if(setId)keep(setId,bx,Kp)}}}
 if(out)cache.set(key,out);return out}
/* a flat picture at height y; dx,dz shift sheet inches into the scene's own coordinates */
function mesh(T,P,dx,dz,y,op){const tx=new T.CanvasTexture(P.img);if(T.SRGBColorSpace)tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;
 const m=new T.Mesh(new T.PlaneGeometry(P.w,P.h),new T.MeshBasicMaterial({map:tx,transparent:op<1,opacity:op,depthWrite:false,side:T.DoubleSide}));
 m.rotation.x=-Math.PI/2;m.position.set(P.x0+P.w/2-dx,y,P.z0+P.h/2-dz);m.raycast=()=>{};m.renderOrder=-1;m.userData={k:'under'};return m}
/* whole-floor view: rooms sit at their sheet spots, so no shift */
async function floor(F,setId,redraw){if(!on()||!F||!F.L||!F.L.length)return null;const P=await forSet(setId,F.L[0].r);if(!P||!F.sc)return null;
 const m=mesh(F.T,P,0,0,.9,.82);F.sc.add(m);F.under=m;redraw&&redraw();return m}
/* one room: its corner sits at sheet spot (ox,oz) */
function roomSpot(r){if(r.set&&r.set.ox!=null)return[r.set.ox,r.set.oz];
 if(r.src&&Array.isArray(r.src.uv)&&r.src.scale){const bw=(r.set&&r.set.bw)||(typeof S!=='undefined'&&S.key===r.src.k&&S.base?S.base.w:0),bh=(r.set&&r.set.bh)||(typeof S!=='undefined'&&S.key===r.src.k&&S.base?S.base.h:0);
  if(bw&&bh){const I=12/r.src.scale;return[Math.round(Math.min(...r.src.uv.map(p=>p[0]*bw))*I),Math.round(Math.min(...r.src.uv.map(p=>p[1]*bh))*I)]}}return null}
async function room(r,g,T,redraw){if(!on()||!r||!r.src)return null;const sp=roomSpot(r);if(!sp)return null;const P=await forSet(r.set&&r.set.id,r);if(!P||!g.parent)return null;
 const m=mesh(T,P,sp[0],sp[1],.1,.85);g.add(m);redraw&&redraw();return m}
function toggle(){localStorage.setItem('ps3d:under',on()?'0':'1');return on()}
window.psUnder={keep,forSet,floor,room,mesh,on,toggle,roomSpot,cache};
})();
