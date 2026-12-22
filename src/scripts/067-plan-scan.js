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
const css=document.createElement('style');css.textContent='#scBar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:40;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:var(--panel,#fff);color:var(--ink,#111);border:1px solid var(--line,#ccc);border-radius:14px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.25);width:max-content;max-width:min(1040px,94vw);font:14px system-ui}#scBar .sp{flex:1}#scBar label{display:flex;gap:6px;align-items:center}#scBar button{min-height:46px;padding:0 14px;font-size:15px}#scBar button.on{background:#1d6fd6;color:#fff;border-color:#1557a8}#scBar .sub{color:#555;font-size:13px}#scBar input{min-height:42px;font-size:15px}';document.head.appendChild(css);
function bar(){let b=$$('scBar');if(!SC){if(b)b.remove();return}if(!b){b=document.createElement('div');b.id='scBar';document.body.appendChild(b)}let h='';
 if(SC.busy)h='<b>Scanning the plan…</b><span class="sub">'+e(SC.busy)+'</span>';
 else if(!SC.rooms){h='<b>Scan the plan for 3D</b><span class="sub">Finds the walls, rooms and doors'+(S.doc?', room names and gear tags':'')+'.</span><span class="sp"></span><button data-sc="all" class="on">Scan the whole sheet</button><button data-sc="box" class="'+(SC.pick?'on':'')+'">'+(SC.pick?'Tap 2 corners of the area…':'Box an area first')+'</button><button data-sc="x">Cancel</button>'}
 else{const on=SC.rooms.filter(r=>r.on),nd=on.reduce((s,r)=>s+r.doors.length,0),ng=on.reduce((s,r)=>s+r.gear.length,0);
  h='<b>'+SC.rooms.length+' room'+(SC.rooms.length===1?'':'s')+' found</b><span class="sub">'+on.length+' picked · '+nd+' door'+(nd===1?'':'s')+(ng?' · '+ng+' gear tag'+(ng===1?'':'s'):'')+'. Tap a room on the plan to leave it out or put it back.</span><label class="sub">Ceiling<input id="scH" value="'+e(SC.hgt||"10'")+'" style="width:70px"></label><span class="sp"></span><button data-sc="make" class="on"'+(on.length?'':' disabled')+'>Make '+on.length+' 3D room'+(on.length===1?'':'s')+'</button><button data-sc="again">Scan again</button><button data-sc="x">Cancel</button>'}
 b.innerHTML=h}
function start(){if(!(S.doc||S.img)){msg('Open a drawing first.',true);return}if(!K()){msg('Set the scale for this sheet first, then scan it.',true);return}SC={key:S.key,page:S.page,K:K(),rooms:null,box:null,pick:false};bar();draw()}
function stop(){SC=null;bar();draw()}
const tick=()=>new Promise(r=>setTimeout(r,0));
/* ---- binary morphology (box kernels, separable, by running counts) ---- */
function pass1(src,W,H,r,horiz,dil){const out=new Uint8Array(W*H),n=2*r+1;if(r<=0){out.set(src);return out}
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
 let texts=[];
 if(S.doc){const pg=await S.doc.getPage(S.page),vp=pg.getViewport({scale:k,offsetX:-box.x0*k,offsetY:-box.y0*k});await pg.render({canvasContext:g,viewport:vp}).promise;
  try{const tc=await pg.getTextContent(),v1=pg.getViewport({scale:1});tc.items.forEach(it=>{const s=(it.str||'').trim();if(!s)return;const t=it.transform,a=Math.hypot(t[0],t[1])||1,hgt=Math.hypot(t[2],t[3])||a,ux=t[0]/a,uy=t[1]/a,w=it.width||a*s.length*.5;
   const P=[[t[4],t[5]],[t[4]+ux*w,t[5]+uy*w],[t[4]-uy*hgt,t[5]+ux*hgt],[t[4]+ux*w-uy*hgt,t[5]+uy*w+ux*hgt]].map(q=>v1.convertToViewportPoint(q[0],q[1]));const xs=P.map(q=>q[0]),ys=P.map(q=>q[1]);
   texts.push({s,x0:Math.min(...xs),y0:Math.min(...ys),x1:Math.max(...xs),y1:Math.max(...ys)})})}catch(er){}}
 else g.drawImage(S.img,-box.x0*k,-box.y0*k,bw*k,bh*k);
 const d=g.getImageData(0,0,W,H).data,D=new Uint8Array(W*H);for(let i=0,j=0;j<D.length;i+=4,j++)D[j]=((d[i]*77+d[i+1]*150+d[i+2]*29)>>8)<185?1:0;
 /* text is not wall: blank it out */
 texts.forEach(t=>{const a=Math.max(0,Math.floor((t.x0-box.x0)*k)-1),b=Math.min(W-1,Math.ceil((t.x1-box.x0)*k)+1),c2=Math.max(0,Math.floor((t.y0-box.y0)*k)-1),d2=Math.min(H-1,Math.ceil((t.y1-box.y0)*k)+1);for(let y=c2;y<=d2;y++)D.fill(0,y*W+a,y*W+b+1)});
 return{W,H,D,k,pxft,box,texts}}
/* ---- walls: thick, straight, not too thick ---- */
function walls(R){const {W,H,D,pxft}=R,pi=pxft/12,ri=x=>Math.max(1,Math.round(x*pi));
 let T=ero(dil(D,W,H,ri(6)),W,H,ri(6));/* close double wall lines up to ~12" apart */
 T=dil(ero(T,W,H,ri(1.5)),W,H,ri(1.5));/* drop lines thinner than ~3" */
 const len=ri(15),Hm=pass1(pass1(T,W,H,len,true,false),W,H,len,true,true),Vm=pass1(pass1(T,W,H,len,false,false),W,H,len,false,true);
 /* too thick to be a wall (filled areas, hatch, big symbols): run across the stroke over 18" */
 const mx=ri(18),Wm=new Uint8Array(W*H);
 for(let x=0;x<W;x++){let y=0;while(y<H){if(!Hm[y*W+x]){y++;continue}let y2=y;while(y2<H&&Hm[y2*W+x])y2++;const ok=y2-y<=mx;for(let q=y;q<y2;q++)if(Hm[q*W+x]&&ok)Wm[q*W+x]=1;y=y2}}
 for(let y=0;y<H;y++){let x=0;const b=y*W;while(x<W){if(!Vm[b+x]){x++;continue}let x2=x;while(x2<W&&Vm[b+x2])x2++;const ok=x2-x<=mx;for(let q=x;q<x2;q++)if(Vm[b+q]&&ok)Wm[b+q]=1;x=x2}}
 /* short pieces standing alone are words or furniture, not walls */
 {const lb=label(Wm,W,H),drop=new Uint8Array(lb.comps.length+1);lb.comps.forEach(c=>{if(Math.max(c.x1-c.x0+1,c.y1-c.y0+1)<ri(96))drop[c.id]=1});for(let i=0;i<Wm.length;i++)if(Wm[i]&&drop[lb.L[i]])Wm[i]=0}
 return{Wm,T}}
/* ---- rooms: closed spaces with door gaps sealed ---- */
function label(F,W,H){const L=new Int32Array(W*H),Q=new Int32Array(W*H),comps=[];let n=0;
 for(let s=0;s<W*H;s++){if(!F[s]||L[s])continue;n++;let qh=0,qt=0,area=0,x0=W,y0=H,x1=0,y1=0,edge=false;L[s]=n;Q[qt++]=s;
  while(qh<qt){const p=Q[qh++],x=p%W,y=(p-x)/W;area++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(x===0||y===0||x===W-1||y===H-1)edge=true;
   if(x>0&&F[p-1]&&!L[p-1]){L[p-1]=n;Q[qt++]=p-1}if(x<W-1&&F[p+1]&&!L[p+1]){L[p+1]=n;Q[qt++]=p+1}if(y>0&&F[p-W]&&!L[p-W]){L[p-W]=n;Q[qt++]=p-W}if(y<H-1&&F[p+W]&&!L[p+W]){L[p+W]=n;Q[qt++]=p+W}}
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
function square(P,minE){/* axis-snap each edge, drop short jogs and straight-through corners */let Q=P.map(p=>p.slice());
 for(let it=0;it<3;it++){const n=Q.length;for(let i=0;i<n;i++){const a=Q[i],b=Q[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1];if(Math.abs(dy)<=Math.abs(dx)*.2){const m=(a[1]+b[1])/2;a[1]=m;b[1]=m}else if(Math.abs(dx)<=Math.abs(dy)*.2){const m=(a[0]+b[0])/2;a[0]=m;b[0]=m}}
  Q=Q.filter((p,i)=>{const q=Q[(i+1)%Q.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>=minE});
  Q=Q.filter((p,i)=>{const a=Q[(i-1+Q.length)%Q.length],b=Q[(i+1)%Q.length];return Math.abs((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]))>1e-6})}
 return Q}
const inPoly=(x,y,P)=>{let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const [xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
const GEAR=[[/^(MDP|MSB|SWBD|SB|MDB)([-\s]?[A-Z0-9]{1,4})?$/i,'swbd'],[/^(MCC)([-\s]?[A-Z0-9]{1,4})?$/i,'mcc'],[/^(T|TX|XFMR|TR|XF)[-\s]?\d{1,3}[A-Z]?$/i,'xfmr'],[/^(DS|DISC|FDS|NFDS)[-\s]?[A-Z0-9]{1,4}$/i,'disc'],[/^(LP|PP|RP|HP|DP|LDP|HDP|PNL|EP|ELP|CP|EM|L|H|P)[-\s]?[A-Z0-9]{1,4}$/i,'panel']];
function gearOf(s){s=s.trim();if(s.length>9)return null;for(const [re,t] of GEAR)if(re.test(s))return t;return null}
async function scan(){const R0=SC;SC.busy='Drawing the sheet';SC.rooms=null;bar();await tick();let R;try{R=await render()}catch(er){SC.busy=null;bar();msg('Could not read this sheet: '+er.message,true);return}if(SC!==R0)return;
 SC.busy='Finding walls';bar();await tick();const {W,H,k,pxft,box,texts}=R,pi=pxft/12,ri=x=>Math.max(1,Math.round(x*pi));const {Wm,T}=walls(R);
 SC.busy='Finding rooms';bar();await tick();const s=ri(22),sealed=dil(Wm,W,H,s),F=new Uint8Array(W*H);for(let i=0;i<F.length;i++)F[i]=sealed[i]?0:1;
 const {L,comps}=label(F,W,H),rooms=[],minA=(16*144)*pi*pi;/* at least ~16 sq ft once shrunk */
 const base=(x,y)=>[box.x0+x/k,box.y0+y/k];
 for(const c of comps){if(c.edge||c.area<minA)continue;if((c.x1-c.x0+1)*(c.y1-c.y0+1)>W*H*.9)continue;
  const pad=s+2,x0=Math.max(0,c.x0-pad),y0=Math.max(0,c.y0-pad),x1=Math.min(W-1,c.x1+pad),y1=Math.min(H-1,c.y1+pad),w=x1-x0+1,h=y1-y0+1,M=new Uint8Array(w*h);
  for(let y=c.y0;y<=c.y1;y++)for(let x=c.x0;x<=c.x1;x++)if(L[y*W+x]===c.id)M[(y-y0)*w+(x-x0)]=1;
  const G=dil(M,w,h,s-1);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=y*w+x;G[q]=G[q]&&!Wm[(y+y0)*W+x+x0]?1:0}
  /* keep the biggest piece (the dilation can poke through a gap) */
  const lb=label(G,w,h);let big=null;lb.comps.forEach(q=>{if(!big||q.area>big.area)big=q});if(!big)continue;for(let i=0;i<G.length;i++)G[i]=lb.L[i]===big.id?1:0;
  let P=outline(G,w,h);if(!P||P.length<4)continue;P=square(simplify(P,ri(2.5)),ri(4));if(P.length<4)continue;
  const area=Math.abs(P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0)/2)/(pxft*pxft);if(area<20)continue;
  const poly=P.map(p=>base(p[0]+x0,p[1]+y0));
  /* doors: along each wall of the room, spans with no wall just outside it */
  const doors=[],sg=Math.sign(P.reduce((a,p,i)=>{const q=P[(i+1)%P.length];return a+p[0]*q[1]-q[0]*p[1]},0))||1;
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(len<ri(24))continue;const ux=dx/len,uy=dy/len,nx=uy*sg,ny=-ux*sg;/* outward */
   let run=null;const runs=[],skip=ri(3);for(let t=skip;t<=len-skip;t++){let wall=false;for(let d=1;d<=ri(16)&&!wall;d++){const X=Math.round(a[0]+ux*t+nx*d)+x0,Y=Math.round(a[1]+uy*t+ny*d)+y0;if(X<0||Y<0||X>=W||Y>=H){wall=true;break}if(Wm[Y*W+X])wall=true}
    if(!wall){if(!run)run={t0:t,t1:t};else run.t1=t}else if(run){runs.push(run);run=null}}if(run)runs.push(run);
   runs.forEach(q=>{const wpx=q.t1-q.t0+1,wi=wpx/pi;if(wi<24||wi>66)return;const tm=(q.t0+q.t1)/2,X=a[0]+ux*tm+x0,Y=a[1]+uy*tm+y0;const bp=base(X,Y);doors.push({x:bp[0],y:bp[1],w:Math.max(28,Math.min(72,Math.round(wi/2)*2))})})}
  rooms.push({poly,area,doors,gear:[],cols:[],name:'',on:true,cx:(c.x0+c.x1)/2,cy:(c.y0+c.y1)/2})}
 /* names and gear tags from the text layer */
 const tin=texts.map(t=>({s:t.s,x:(t.x0+t.x1)/2,y:(t.y0+t.y1)/2,h:t.y1-t.y0}));
 rooms.forEach((r,i)=>{const T2=tin.filter(t=>inPoly(t.x,t.y,r.poly));const nm=[];T2.forEach(t=>{const g=gearOf(t.s);if(g)r.gear.push({t:g,n:t.s.toUpperCase().replace(/\s+/,'-'),x:t.x,y:t.y});else if(/[A-Za-z0-9]/.test(t.s)&&t.s.length<=30)nm.push(t)});
  nm.sort((a,b)=>a.y-b.y||a.x-b.x);r.name=nm.slice(0,3).map(t=>t.s).join(' ').replace(/\s+/g,' ').trim().slice(0,40)||('Room '+(i+1))});
 /* columns: small solid square blobs inside rooms */
 {const lb=label(T,W,H);lb.comps.forEach(c=>{const w=c.x1-c.x0+1,h=c.y1-c.y0+1;if(w<ri(8)||h<ri(8)||w>ri(30)||h>ri(30)||Math.abs(w-h)>Math.max(w,h)*.35||c.area<w*h*.7)return;let onWall=0,ink=0;for(let y=c.y0;y<=c.y1;y++)for(let x=c.x0;x<=c.x1;x++){if(Wm[y*W+x])onWall++;if(R.D[y*W+x])ink++}if(onWall>c.area*.3||ink<w*h*.7)return;/* solid ink, not lines closed up */
  const bp=base((c.x0+c.x1+1)/2,(c.y0+c.y1+1)/2),r=rooms.find(q=>inPoly(bp[0],bp[1],q.poly));if(r)r.cols.push({x:bp[0],y:bp[1],s:Math.round(Math.max(w,h)/pi)})})}
 rooms.sort((a,b)=>a.cy-b.cy||a.cx-b.cx);
 if(SC!==R0)return;SC.busy=null;SC.rooms=rooms;bar();draw();msg(rooms.length?rooms.length+' room'+(rooms.length===1?'':'s')+' found. Check them on the plan, then Make 3D rooms.':'No closed rooms found. Try boxing just the floor plan, or trace the room by hand.',!rooms.length)}
function make(){const r3=window.ps3D;if(!r3){msg('3D is not available here.',true);return}const Kp=SC.K,I=12/Kp;
 const hIn=(()=>{const v=String(($$('scH')||{}).value||"10'").trim();const f=parseLen(/^\d+(\.\d+)?$/.test(v)?v+"'":v);return f>0?f*12:120})();
 const made=[],bad=[],sheet=(()=>{try{return (S.pages&&S.pages[S.page-1]&&S.pages[S.page-1].name)||('Sheet '+S.page)}catch(er){return 'Sheet '+S.page}})(),setId=uid();
 SC.rooms.filter(q=>q.on).forEach(q=>{const pts=q.poly.map(p=>[Math.round(p[0]*I),Math.round(p[1]*I)]),mx=Math.min(...pts.map(p=>p[0])),mz=Math.min(...pts.map(p=>p[1])),sh=([x,y])=>[x*I-mx,y*I-mz];
  const r=r3.newRoom(q.name,100,100,Math.round(hIn));r.doors=[];const er=r3.setShape(r,pts);if(er){PM.r3=r3.rooms().filter(x=>x!==r);bad.push(q.name);return}
  r.doors=q.doors.map(d=>({id:uid(),w:d.w,h:84,swing:'out',panic:false}));try{r3.attachDoors(r,q.doors.map(d=>{const p=sh([d.x,d.y]);return{x:p[0],z:p[1]}}))}catch(er2){r.doors=[]}
  const cnt={};q.gear.forEach(g=>{const Ty=r3.TYPES[g.t]||r3.TYPES.panel,p=sh([g.x,g.y]),o={id:uid(),type:g.t,name:g.n,w:Ty.w,d:Ty.d,h:Ty.h,y:Ty.y,x:p[0],z:p[1],rot:0,v:Ty.v,a:Ty.a,cond:'auto'};if(g.t==='panel'||g.t==='disc')o.handle=o.y+o.h-6;try{r3.wallSnap(o,r)}catch(er3){}r.objs.push(o);cnt[g.t]=(cnt[g.t]||0)+1});
  q.cols.forEach((c,i)=>{const p=sh([c.x,c.y]),s2=Math.max(8,Math.min(30,c.s));r.objs.push({id:uid(),type:'col',name:'Column '+(i+1),w:s2,d:s2,h:r.h,y:0,x:p[0],z:p[1],rot:0,v:0,a:'',cond:'auto'})});
  r.src={k:SC.key,page:SC.page,uv:q.poly.map(p=>[p[0]/S.base.w,p[1]/S.base.h]),scale:Kp,scan:1};r.set={id:setId,sheet,page:SC.page,k:SC.key};made.push(r)});
 pmSave();const n=made.length,first=made.find(r=>r.objs.some(o=>r3.TYPES[o.type]&&r3.TYPES[o.type].live))||made[0];stop();draw();
 msg(n+' 3D room'+(n===1?'':'s')+' made from '+sheet+(bad.length?'. Left out (outline too odd): '+bad.join(', '):'')+'.');if(first)r3.open(first.id)}
/* plan overlay + taps */
const prevClick=window.rfiClick;window.rfiClick=function(ev){if(!SC||S.page!==SC.page||S.key!==SC.key||SC.busy)return prevClick?prevClick(ev):false;const q=ptr(ev);
 if(SC.pick){SC.box=(SC.box&&SC.box.length===1)?[SC.box[0],[q.x,q.y]]:[[q.x,q.y]];if(SC.box.length===2){SC.pick=false;draw();scan()}else{bar();draw()}return true}
 if(SC.rooms){const r=SC.rooms.slice().reverse().find(r=>inPoly(q.x,q.y,r.poly));if(r){r.on=!r.on;bar();draw()}return true}return prevClick?prevClick(ev):false};
const prevDraw=window.acDraw;window.acDraw=function(c){if(prevDraw)prevDraw(c);if(!SC||S.page!==SC.page||S.key!==SC.key)return;const z=S.zoom;c.save();
 if(SC.box&&SC.box.length){const [a,b]=SC.box.length===2?SC.box:[SC.box[0],SC.box[0]];c.strokeStyle='#1d6fd6';c.lineWidth=2/z;c.setLineDash([8/z,5/z]);c.strokeRect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));c.setLineDash([]);if(SC.box.length===1){c.fillStyle='#1d6fd6';c.beginPath();c.arc(a[0],a[1],5/z,0,7);c.fill()}}
 (SC.rooms||[]).forEach((r,i)=>{c.beginPath();r.poly.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=r.on?'rgba(43,138,62,.16)':'rgba(120,120,120,.10)';c.fill();c.strokeStyle=r.on?'#2b8a3e':'#9aa0a6';c.lineWidth=(r.on?3:2)/z;if(!r.on)c.setLineDash([6/z,5/z]);c.stroke();c.setLineDash([]);
  r.doors.forEach(d=>{c.fillStyle=r.on?'#e8590c':'#adb5bd';c.beginPath();c.arc(d.x,d.y,5/z,0,7);c.fill()});
  r.gear.forEach(g=>{c.fillStyle=r.on?'#1d6fd6':'#adb5bd';c.fillRect(g.x-6/z,g.y-6/z,12/z,12/z)});
  const xs=r.poly.map(p=>p[0]),ys=r.poly.map(p=>p[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2,t=(i+1)+'. '+r.name+(r.on?'':' (left out)');c.font='800 '+(13/z)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=4/z;c.strokeStyle='#fff';c.strokeText(t,cx,cy);c.fillStyle=r.on?'#1e6b30':'#6c757d';c.fillText(t,cx,cy)});
 c.restore()};
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('#scBar [data-sc]');if(!b||!SC)return;const a=b.dataset.sc;
 if(a==='x'){stop();msg('');return}if(a==='all'){SC.box=null;SC.pick=false;scan();return}if(a==='box'){SC.pick=!SC.pick;SC.box=null;bar();draw();if(SC.pick)msg('Tap two opposite corners around the floor plan.');return}
 if(a==='again'){SC.rooms=null;SC.box=null;bar();draw();return}if(a==='make'){SC.hgt=($$('scH')||{}).value;make()}});
addEventListener('keydown',ev=>{if(SC&&ev.key==='Escape'&&!(ev.target.closest&&ev.target.closest('input'))){stop();msg('')}});
function btn(){const t=$$('tr3B');if(!t||$$('scB'))return;const b=document.createElement('button');b.id='scB';b.textContent='Scan the plan for 3D';b.style.cssText=t.style.cssText;t.after(b);b.onclick=start}
btn();addEventListener('load',btn);
window.psScan3D={start,stop,scan,make,get SC(){return SC},_t:{outline,simplify,square,walls,label,dil,ero,gearOf}};
})();
