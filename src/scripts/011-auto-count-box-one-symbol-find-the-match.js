/* ===== Auto-count: box one symbol, find the matching ones on the page (runs on this device, no internet service) ===== */
(function(){
const AC={mode:null,box:null,cands:[],thr:.84,item:null,rot:false,rv:-1,bxs:[],neg:[],posItem:null,last:null};
const $$=id=>document.getElementById(id);
function it(){return S.items.find(i=>i.id===S.item)}
function showBtn(){const b=$$('acB');if(!b)return;const x=it();b.classList.toggle('hide',!(x&&x.type==='count'&&(S.doc||S.img)))}
const oP=window.panel;if(typeof oP==='function'){window.panel=function(){const r=oP.apply(this,arguments);showBtn();return r};try{panel=window.panel}catch(e){}}
async function renderGray(k){const W=Math.max(1,Math.round(S.base.w*k)),H=Math.max(1,Math.round(S.base.h*k)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,W,H);
 if(S.doc){const pg=await S.doc.getPage(S.page);await pg.render({canvasContext:g,viewport:pg.getViewport({scale:k})}).promise}else g.drawImage(S.img,0,0,W,H);
 const d=g.getImageData(0,0,W,H).data,a=new Float32Array(W*H);for(let i=0,j=0;j<a.length;i+=4,j++)a[j]=255-((d[i]*77+d[i+1]*150+d[i+2]*29)>>8);return{W,H,a}}
function integ(a,W,H,sq){const I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let r=0;for(let x=0;x<W;x++){const v=sq?a[y*W+x]*a[y*W+x]:a[y*W+x];r+=v;I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+r}}return I}
const box=(I,W,x,y,w,h)=>I[(y+h)*(W+1)+x+w]-I[y*(W+1)+x+w]-I[(y+h)*(W+1)+x]+I[y*(W+1)+x];
function crop(P,x,y,w,h){const t=new Float32Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++)t[j*w+i]=P.a[(y+j)*P.W+x+i];return{w,h,t}}
function rot90(T){const w=T.h,h=T.w,t=new Float32Array(w*h);for(let j=0;j<T.h;j++)for(let i=0;i<T.w;i++)t[i*w+(T.h-1-j)]=T.t[j*T.w+i];return{w,h,t}}
const TH=110;
function prep(T){const n=T.w*T.h;let m=0;for(let i=0;i<n;i++)m+=T.t[i];m/=n;const c=new Float32Array(n);let v=0;for(let i=0;i<n;i++){c[i]=T.t[i]-m;v+=c[i]*c[i]}let ink=0;const b=new Uint8Array(n),bd=new Uint8Array(n);for(let i=0;i<n;i++)if(T.t[i]>TH){ink++;b[i]=1}
 for(let j=0;j<T.h;j++)for(let i=0;i<T.w;i++){if(!b[j*T.w+i])continue;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const y=j+dj,x=i+di;if(x>=0&&y>=0&&x<T.w&&y<T.h)bd[y*T.w+x]=1}}
 return Object.assign({},T,{c,v,ink,n,b,bd})}
/* two-way ink check: is the sample's ink there (recall), and is the extra ink inside the symbol only what the sample has (precision)? Catches look-alikes with extra lines/letters (quad vs duplex, J-box vs plain circle). */
/* a straight line that runs right through and well past the box (a wall, a wire) is not part of the symbol */
function runs(P,x,y,len,vert){let n=0,t=0;for(let s=0;s<len;s++){const xx=vert?x:x+s,yy=vert?y+s:y;if(xx<0||yy<0||xx>=P.W||yy>=P.H)continue;t++;if(P.a[yy*P.W+xx]>TH)n++}return t>0&&n>=t*.95}
function agree(P,T,x,y){const W=P.W,H=P.H,a=P.a,mx=Math.round(T.w*.18),my=Math.round(T.h*.18);let tIn=0,tHit=0,cIn=0,cHit=0;
 const ex=Math.round(Math.max(T.w,T.h)*.5),cl=new Uint8Array(T.w),rl=new Uint8Array(T.h);for(let i=0;i<T.w;i++)cl[i]=runs(P,x+i,y-ex,T.h+2*ex,true)?1:0;for(let j=0;j<T.h;j++)rl[j]=runs(P,x-ex,y+j,T.w+2*ex,false)?1:0;
 for(let j=0;j<T.h;j++){const yy=y+j;for(let i=0;i<T.w;i++){const q=j*T.w+i,xx=x+i,v=a[yy*W+xx]>TH;
  if(T.b[q]){tIn++;let h=v;if(!h)for(let dj=-1;dj<=1&&!h;dj++){const y2=yy+dj;if(y2<0||y2>=H)continue;for(let di=-1;di<=1;di++){const x2=xx+di;if(x2>=0&&x2<W&&a[y2*W+x2]>TH){h=true;break}}}if(h)tHit++}
  if(v&&i>=mx&&i<T.w-mx&&j>=my&&j<T.h-my){if(T.bd[q]){cIn++;cHit++}else if(!cl[i]&&!rl[j])cIn++}}}
 const R=tIn?tHit/tIn:0,Pr=cIn?cHit/(cHit+3*(cIn-cHit)):1;return R+Pr>0?2*R*Pr/(R+Pr):0}
function ncc(P,I1,I2,T,x,y){const s1=box(I1,P.W,x,y,T.w,T.h),s2=box(I2,P.W,x,y,T.w,T.h),vw=s2-s1*s1/T.n;if(vw<=1e-6||T.v<=1e-6)return -1;let cr=0;const W=P.W,a=P.a,c=T.c;for(let j=0;j<T.h;j++){const o=(y+j)*W+x,q=j*T.w;for(let i=0;i<T.w;i++)cr+=a[o+i]*c[q+i]}return cr/Math.sqrt(vw*T.v)}
function cropB(P,bx,k){return crop(P,Math.max(0,Math.round(bx.x*k)),Math.max(0,Math.round(bx.y*k)),Math.min(P.W-1,Math.round(bx.w*k)),Math.min(P.H-1,Math.round(bx.h*k)))}
async function core(bx,o){o=o||{};const rotOn=o.rot!==undefined?o.rot:AC.rot,quiet=!!o.quiet,rc=o.cache;const rg=async kk=>{if(!rc)return renderGray(kk);const key=kk.toFixed(4);if(!rc[key])rc[key]=await renderGray(kk);return rc[key]};
 const bxs=(Array.isArray(bx)?bx:[bx]).filter(Boolean);if(!bxs.length)return null;
 const sz=Math.max(...bxs.map(b=>Math.max(b.w,b.h)));let k=Math.min(3,Math.max(.25,28/sz));while(S.base.w*S.base.h*k*k>9e6&&k>.2)k*=.9;const k1=k/2;
 if(!quiet){msg('Looking for matching symbols…');await new Promise(r=>setTimeout(r,30))}
 let k2=k*2;if(S.base.w*S.base.h*k2*k2>16e6)k2=k;const P=await rg(k),Q=await rg(k1),P2=k2===k?P:await rg(k2);
 const rots=[];for(const b of bxs){const T0=prep(cropB(P,b,k)),T1=prep(cropB(Q,b,k1)),T2=prep(cropB(P2,b,k2));if(T0.ink<4)continue;rots.push([T0,T1,T2]);if(rotOn){let a=T0,c=T1,d=T2;for(let r=0;r<3;r++){a=prep(rot90(a));c=prep(rot90(c));d=prep(rot90(d));rots.push([a,c,d])}}}
 if(!rots.length){if(!quiet)msg('There is not enough of a symbol in that box. Try again with the box tight around one symbol.',true);return null}
 const QI1=integ(Q.a,Q.W,Q.H),QI2=integ(Q.a,Q.W,Q.H,true),QB=new Float32Array(Q.a.length);for(let i=0;i<QB.length;i++)QB[i]=Q.a[i]>80?1:0;const QIB=integ(QB,Q.W,Q.H);
 const PI1=integ(P.a,P.W,P.H),PI2=integ(P.a,P.W,P.H,true);
 let found=[];const t0=Date.now();
 for(const [TT,Tq,T2] of rots){const lo=Tq.ink*.6-2,hi=Tq.ink*1.5+2,sc=new Float32Array(Q.W*Q.H).fill(-1);
  for(let y=0;y<=Q.H-Tq.h;y++){for(let x=0;x<=Q.W-Tq.w;x++){const ink=box(QIB,Q.W,x,y,Tq.w,Tq.h);if(ink<lo||ink>hi)continue;sc[y*Q.W+x]=ncc(Q,QI1,QI2,Tq,x,y)}
   if((y&63)===0&&Date.now()-t0>200){if(!quiet)msg('Looking for matching symbols… '+Math.round(y/Q.H*100)+'%');await new Promise(r=>setTimeout(r,0))}}
  const R=Math.max(2,Math.round(Math.min(Tq.w,Tq.h)*.6));
  for(let y=0;y<=Q.H-Tq.h;y++)for(let x=0;x<=Q.W-Tq.w;x++){const v=sc[y*Q.W+x];if(v<.45)continue;let mx=true;for(let j=-R;j<=R&&mx;j++){const yy=y+j;if(yy<0||yy>Q.H-Tq.h)continue;for(let i=-R;i<=R;i++){const xx=x+i;if(xx<0||xx>Q.W-Tq.w||(i===0&&j===0))continue;const u=sc[yy*Q.W+xx];if(u>v||(u===v&&(j<0||(j===0&&i<0)))){mx=false;break}}}
   if(!mx)continue;/* refine at full size */let bs=-1,bxp=0,byp=0;const cx=Math.round(x*2),cy=Math.round(y*2);for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const xx=cx+i,yy=cy+j;if(xx<0||yy<0||xx>P.W-TT.w||yy>P.H-TT.h)continue;const v2=ncc(P,PI1,PI2,TT,xx,yy);if(v2>bs){bs=v2;bxp=xx;byp=yy}}
   if(bs<.5)continue;const f2=k2/k;let F=0;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const xx=Math.round(bxp*f2)+i,yy=Math.round(byp*f2)+j;if(xx<0||yy<0||xx>P2.W-T2.w||yy>P2.H-T2.h)continue;const a2=agree(P2,T2,xx,yy);if(a2>F)F=a2}const s=.25*bs+.75*F;
   found.push({x:(bxp+TT.w/2)/k,y:(byp+TT.h/2)/k,s,n:bs,F,r:Math.max(TT.w,TT.h)/2/k,w:TT.w/k,h:TT.h/k,k})}}
 /* merge duplicates across turns and examples, best first */found.sort((a,b)=>b.s-a.s);const keep=[];found.forEach(f=>{if(!keep.some(g=>Math.hypot(g.x-f.x,g.y-f.y)<Math.max(f.r,g.r)*.8))keep.push(f)});
 AC.last={P,k,bxs};return keep}

/* "not this" learning: a find you remove hides the others that look like it (symbol plus what is around it, like a GFI label) */
function patchOf(f,P,k){const w=Math.max(8,Math.round(f.w*k*2.4)),h=Math.max(8,Math.round(f.h*k*2.4)),x0=Math.round(f.x*k-w/2),y0=Math.round(f.y*k-h/2),iw=f.w*k*.55,ih=f.h*k*.55,a=new Float32Array(w*h),b=new Float32Array(w*h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=x0+i,y=y0+j,v=(x<0||y<0||x>=P.W||y>=P.H)?0:P.a[y*P.W+x];if(Math.abs(i-w/2)<iw&&Math.abs(j-h/2)<ih)a[j*w+i]=v;else b[j*w+i]=v}
 return{w,h,sym:{w,h,t:a},ctx:{w,h,t:b}}}
function sim(A,B){if(!A||!B||A.w!==B.w||A.h!==B.h)return 0;const n=A.t.length;let ma=0,mb=0;for(let i=0;i<n;i++){ma+=A.t[i];mb+=B.t[i]}ma/=n;mb/=n;let ab=0,aa=0,bb=0;for(let i=0;i<n;i++){const a=A.t[i]-ma,b=B.t[i]-mb;ab+=a*b;aa+=a*a;bb+=b*b}return aa>1e-6&&bb>1e-6?ab/Math.sqrt(aa*bb):0}
async function pAt(k){if(AC.last&&Math.abs(AC.last.k-k)<1e-9)return AC.last.P;const P=await renderGray(k);AC.last={P,k,bxs:AC.last?AC.last.bxs:[]};return P}
function fW(f){return f.w||f.r*2}
async function pOf(f){if(f._p)return f._p;if(!f.k)return null;const P=await pAt(f.k);f._p=patchOf({x:f.x,y:f.y,w:fW(f),h:f.h||f.r*2},P,f.k);return f._p}
async function reapply(){if(!AC.neg.length){let n=0;AC.cands.forEach(c=>{if(c.auto){c.auto=0;c.off=false;n++}});return 0}
 const pos=[];for(const b of (AC.posItem===AC.item?AC.bxs:[])){const cx=b.x+b.w/2,cy=b.y+b.h/2;let m=null,md=1e9;AC.cands.forEach(c=>{const d=Math.hypot(c.x-cx,c.y-cy);if(d<md&&d<Math.max(c.r,8)){md=d;m=c}});
  /* the example itself, lined up the same way as the finds */if(m&&!m.off){m.user=m.user||2;const p=await pOf(m);if(p)pos.push(p)}}
 for(const c of AC.cands)if(c.user===1&&!c.off){const p=await pOf(c);if(p)pos.push(p)}
 let n=0;for(const c of AC.cands){if(c.user)continue;const p=await pOf(c);if(!p)continue;/* the symbol itself differs (quad vs duplex), or what is around it (a GFI label) */let hide=false;AC.neg.forEach(q=>{if(q.w!==p.w||q.h!==p.h)return;const ns=sim(p.sym,q.sym),nc=sim(p.ctx,q.ctx);let bs=0,bc=0;pos.forEach(r=>{bs=Math.max(bs,sim(p.sym,r.sym));bc=Math.max(bc,sim(p.ctx,r.ctx))});
   if((ns>.9&&ns>bs+.15)||(nc>.25&&nc>bc+.1&&ns>.6))hide=true});
  if(hide){if(!c.off){c.off=true;c.auto=1;n++}}else if(c.auto){c.auto=0;c.off=false}}
 return n}
async function learn(f){try{const p=await pOf(f);if(!p)return 0;AC.neg.push(p);return await reapply()}catch(err){if(typeof dbg==='function')dbg('autocount learn',err);return 0}}
async function toggle(f){f.off=!f.off;f.user=1;f.auto=0;let n=0;
 if(f.off)n=await learn(f);else{/* brought back: it is a good one, so stop hiding ones that look like it */await reapply()}
 upd();if(AC.rv>=0)rvBar();
 if(f.off)msg(n?'Skipped that one and <b>'+n+' more</b> that look like it. Tap any to bring it back.':'Skipped that one. Tap it again to bring it back.');return n}

async function find(bx,more){const it0=it();if(!it0)return;const bxs=more&&AC.item===it0.id?AC.bxs.concat([bx]):[bx],prev=more?AC.cands.slice():[];const keep=await core(bxs);if(!keep){if(more)bar();return}
 /* skip ones already counted for this item */const have=S.meas.filter(m=>m.item===it0.id&&m.page===S.page&&m.type==='count').map(m=>m.pts[0]);
 AC.cands=keep.filter(f=>!have.some(p=>Math.hypot(p.x-f.x,p.y-f.y)<f.r)).map(f=>{const o=prev.find(p=>Math.hypot(p.x-f.x,p.y-f.y)<Math.max(p.r,f.r)*.8);return Object.assign(f,{off:o?o.off:false,user:o?o.user:0,auto:o?o.auto:0})});
 AC.item=it0.id;AC.posItem=it0.id;AC.bxs=bxs;if(!more)AC.neg=[];AC.box=null;AC.rv=-1;if(more&&AC.neg.length)await reapply();draw();bar();
 if(more)msg('Now matching <b>'+bxs.length+' examples</b> of '+esc(it0.name)+'. Check them on the plan, then tap Add.')}
function shown(){return AC.cands.filter(c=>c.s>=AC.thr)}
function bar(){let b=$$('acBar');if(!AC.cands.length&&!b){msg('No matching symbols found. Try a tighter box, add another example, or turn on "also find turned symbols".',true);return}
 if(!b){b=document.createElement('div');b.id='acBar';document.body.appendChild(b);
  b.addEventListener('input',e=>{if(e.target.id==='acThr'){AC.thr=+e.target.value;upd()}});
  b.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.id==='acNo')end();if(t.id==='acAdd')add();if(t.id==='acMore')startBox(true);if(t.id==='acRv')rv(0);if(t.dataset.rv)rvAct(t.dataset.rv)})}
 const x=S.items.find(i=>i.id===AC.item);b.innerHTML='<b id="acN"></b><span class="sub">Tap a wrong one to skip it and others like it.</span><label class="sub" style="display:flex;align-items:center;gap:6px">Fewer<input id="acThr" type="range" min="0.5" max="0.95" step="0.01" value="'+AC.thr+'" style="direction:rtl">More</label><button id="acNo">Cancel</button><button id="acMore" title="Box another one, for example one turned the other way">Add another example</button><button id="acRv">Check one by one</button><button id="acAdd" class="on"></button>';upd();
 msg('Found matches for <b>'+esc(x?x.name:'')+'</b>. Check them on the plan, then tap Add.')}
function upd(){const l=shown(),n=l.filter(c=>!c.off).length,x=S.items.find(i=>i.id===AC.item);const N=$$('acN'),A=$$('acAdd');if(N)N.textContent=n+' found';if(A){A.textContent='Add '+n+' to '+(x?x.name:'item');A.disabled=!n}draw()}
function rv(i){const l=shown();if(!l.length)return;AC.rv=Math.max(0,Math.min(l.length-1,i));const f=l[AC.rv];const vr=$$('view').getBoundingClientRect();const want=Math.min(6,Math.max(S.zoom,50/Math.max(f.r,1)));if(want>S.zoom*1.05)zoomTo(want,vr.left+vr.width/2,vr.top+vr.height/2);centerOn(f.x,f.y);rvBar();draw()}
function rvBar(){const b=$$('acBar');if(!b)return;const l=shown(),f=l[AC.rv];b.innerHTML='<b>'+(AC.rv+1)+' of '+l.length+'</b><span class="sub">'+(f&&f.off?'Removed':'Kept')+' · tap Keep or Remove</span><button data-rv="prev"'+(AC.rv?'':' disabled')+'>Back</button><button data-rv="off" class="'+(f&&f.off?'on':'')+'" style="min-width:100px">Remove</button><button data-rv="keep" class="'+(f&&!f.off?'on':'')+'" style="min-width:100px">Keep</button><button data-rv="end">Done checking</button>'}
function rvAct(a){const l=shown();if(a==='end'){AC.rv=-1;bar();return}if(a==='prev'){rv(AC.rv-1);return}const f=l[AC.rv];
 const next=()=>{const L=shown();if(AC.rv<L.length-1)rv(AC.rv+1);else{AC.rv=-1;bar();msg('All '+L.length+' checked. Tap Add to put the kept ones in your count.')}};
 if(f&&a==='off'&&!f.off){toggle(f).then(next);return}if(f&&a==='keep'&&f.off){toggle(f).then(next);return}if(f){f.user=1}next()}
function add(){const x=S.items.find(i=>i.id===AC.item);if(!x){end();return}const l=shown().filter(c=>!c.off);l.forEach(c=>S.meas.push({id:uid(),item:x.id,page:S.page,type:'count',pts:[{x:c.x,y:c.y}],qty:1,auto:1}));save();const n=l.length;end();panel();draw();msg('Added '+n+' to <b>'+esc(x.name)+'</b>. Undo takes them off one at a time.')}
function end(){AC.cands=[];AC.mode=null;AC.box=null;AC.rv=-1;AC.last=null;AC.neg=[];AC.bxs=[];const b=$$('acBar');if(b)b.remove();const o=$$('acSel');if(o)o.remove();draw()}
window.acDraw=function(c){const z=S.zoom;if(!AC.cands.length)return;shown().forEach(f=>{c.save();c.lineWidth=2.5/z;c.strokeStyle=f.off?'#8a949d':'#f0812f';c.setLineDash(f.off?[4/z,4/z]:[]);c.beginPath();c.arc(f.x,f.y,Math.max(f.r*1.15,9/z),0,7);c.stroke();if(f.off){c.beginPath();c.moveTo(f.x-f.r*.7,f.y-f.r*.7);c.lineTo(f.x+f.r*.7,f.y+f.r*.7);c.stroke()}c.restore()});if(AC.rv>=0){const f=shown()[AC.rv];if(f){c.save();c.lineWidth=5/z;c.strokeStyle='#1e88e5';c.beginPath();c.arc(f.x,f.y,Math.max(f.r*1.7,18/z),0,7);c.stroke();c.restore()}}};
window.acClick=function(e){if(!AC.cands.length)return false;const q=ptr(e);let best=null,bd=1e9;shown().forEach(f=>{const d=Math.hypot(f.x-q.x,f.y-q.y);if(d<Math.max(f.r*1.3,22/S.zoom)&&d<bd){bd=d;best=f}});if(best){if(AC.rv>=0){const i=shown().indexOf(best);if(i>=0)AC.rv=i}toggle(best)}return true};
function startBox(more){more=more===true&&AC.cands.length>0;const x=it();if(!x||x.type!=='count'){msg('Pick a Count item first.',true);return}if(more){const ob=$$('acBar');if(ob)ob.style.display='none'}else end();if(typeof setTool==='function')setTool('pan');
 const v=$$('view').getBoundingClientRect(),o=document.createElement('div');o.id='acSel';o.style.left=v.left+'px';o.style.top=v.top+'px';o.style.width=v.width+'px';o.style.height=v.height+'px';
 o.innerHTML='<div class="bx" style="display:none"></div><div style="position:absolute;left:50%;top:10px;transform:translateX(-50%);background:var(--panel);color:var(--ink);border-radius:12px;padding:8px 12px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:94%"><span>'+(more?'Drag a box around <b>another example</b> of '+esc(x.name)+', for example one turned the other way.':'Drag a box tight around <b>one</b> '+esc(x.name)+' symbol. You can add more examples after.')+'</span><label class="sub" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="acRot"'+(AC.rot?' checked':'')+'> also find turned symbols</label><button id="acCx">Cancel</button></div>';
 document.body.appendChild(o);const bxEl=o.querySelector('.bx');let st=null;
 o.querySelector('#acCx').onclick=ev=>{ev.stopPropagation();if(more){o.remove();const ob=$$('acBar');if(ob)ob.style.display=''}else end()};o.querySelector('#acRot').onchange=ev=>{AC.rot=ev.target.checked};
 o.addEventListener('pointerdown',ev=>{if(ev.target.closest('button,label,input'))return;st={x:ev.clientX,y:ev.clientY};o.setPointerCapture(ev.pointerId);bxEl.style.display='block';ev.preventDefault()});
 o.addEventListener('pointermove',ev=>{if(!st)return;const l=Math.min(st.x,ev.clientX)-v.left,t=Math.min(st.y,ev.clientY)-v.top;bxEl.style.left=l+'px';bxEl.style.top=t+'px';bxEl.style.width=Math.abs(ev.clientX-st.x)+'px';bxEl.style.height=Math.abs(ev.clientY-st.y)+'px'});
 o.addEventListener('pointerup',async ev=>{if(!st)return;const r=ov.getBoundingClientRect(),a={x:(Math.min(st.x,ev.clientX)-r.left)/S.zoom,y:(Math.min(st.y,ev.clientY)-r.top)/S.zoom},w=Math.abs(ev.clientX-st.x)/S.zoom,h=Math.abs(ev.clientY-st.y)/S.zoom;st=null;
  if(w*S.zoom<8||h*S.zoom<8){bxEl.style.display='none';return}o.remove();if(more){const ob=$$('acBar');if(ob)ob.style.display=''}try{await find({x:a.x,y:a.y,w,h},more)}catch(err){if(typeof dbg==='function')dbg('autocount failed',err);msg('Auto-count could not finish: '+(err.message||err),true)}})}
document.addEventListener('click',e=>{if(e.target.closest('#acB'))startBox()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&(AC.cands.length||$$('acSel')))end()});
showBtn();window.psAuto={AC,find,core,renderGray,startBox,end,bar,toggle,reapply};
})();
