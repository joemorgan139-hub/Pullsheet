
/* ===== Pullsheet conduit engine (psCE) =====
   Written for Pullsheet from public geometry and published product dimensions (sources noted by each table).
   Pure functions: no DOM, no three.js, no storage. Units: inches and degrees unless noted.
   Coordinates: x/z on the floor, y up (same as the 3D room). */
(function(root){
'use strict';
const PI=Math.PI,RAD=PI/180;

/* ---------- data ---------- */
const SIZES=['1/2"','3/4"','1"','1-1/4"','1-1/2"','2"','2-1/2"','3"','3-1/2"','4"'];
/* EMT outside diameters: Unistrut P1425-P1431 EMT clamp page (1/2"-2"), larger sizes from the same EMT OD series already used in Pullsheet */
const OD_EMT={'1/2"':.706,'3/4"':.922,'1"':1.163,'1-1/4"':1.51,'1-1/2"':1.74,'2"':2.197,'2-1/2"':2.875,'3"':3.5,'3-1/2"':4,'4"':4.5};
/* RMC, IMC (close) and PVC Sch 40: standard pipe outside diameters for the trade size (ANSI/ASME pipe OD series) */
const OD_PIPE={'1/2"':.84,'3/4"':1.05,'1"':1.315,'1-1/4"':1.66,'1-1/2"':1.9,'2"':2.375,'2-1/2"':2.875,'3"':3.5,'3-1/2"':4,'4"':4.5};
/* steel conduit locknut outside diameters, one manufacturer's published table (media.onlinecomponents.com/productfiles/mf-hu/b39.pdf). A starting value, editable. */
const LOCKNUT={'1/2"':1.125,'3/4"':1.390625,'1"':1.71875,'1-1/4"':2.0625,'1-1/2"':2.375,'2"':2.890625,'2-1/2"':3.46875,'3"':4.1875,'3-1/2"':4.6875,'4"':5.28125};
/* generic strut channel profiles, depth off the mounting surface */
const STRUT={deep:{n:'1-5/8" deep strut',depth:1.625,width:1.625},shallow:{n:'7/8" thin strut',depth:.875,width:1.625},none:{n:'Strapped to the wall',depth:0,width:0}};
/* NEC 2023 Chapter 9 Table 2 radius to centerline: one-shot/full-shoe column and other-bends column */
const R_STD={'1/2"':4,'3/4"':4.5,'1"':5.75,'1-1/4"':7.25,'1-1/2"':8.25,'2"':9.5,'2-1/2"':10.5,'3"':13,'3-1/2"':15,'4"':16};
const R_OTH={'1/2"':4,'3/4"':5,'1"':6,'1-1/4"':8,'1-1/2"':10,'2"':12,'2-1/2"':15,'3"':18,'3-1/2"':21,'4"':24};
const TYPES={EMT:{n:'EMT',od:OD_EMT},RMC:{n:'Rigid (RMC)',od:OD_PIPE},IMC:{n:'IMC',od:OD_PIPE},PVC:{n:'PVC Sch 40',od:OD_PIPE}};
function od(size,type){const T=TYPES[type||'EMT']||TYPES.EMT;return T.od[size]||OD_EMT[size]||1}
function locknut(size,over){return (over&&over[size])||LOCKNUT[size]||od(size)*1.6}

/* ---------- vectors ---------- */
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len:a=>Math.hypot(a[0],a[1],a[2]),cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]};
V.norm=a=>{const l=V.len(a)||1;return V.mul(a,1/l)};V.dist=(a,b)=>V.len(V.sub(a,b));

/* ---------- centerline ---------- */
/* corners: [[x,y,z]...] (ends + intersection points of straight legs). R: radius (number) or array per inside corner.
   Returns pieces (line/arc), bends [{at,deg,r,t,tight}], developed length, straight total, arc total. */
function centerline(corners,R){
 const P=[];corners.forEach(p=>{if(!P.length||V.dist(P[P.length-1],p)>1e-6)P.push(p.slice())});
 const n=P.length,bends=[],pieces=[];if(n<2)return{pieces,bends,len:0,straight:0,arc:0,pts:P};
 const rad=i=>Array.isArray(R)?(+R[i-1]||0):(+R||0);
 const T=[];/* tangent setback at each inside corner */
 for(let i=1;i<n-1;i++){const a=V.norm(V.sub(P[i-1],P[i])),b=V.norm(V.sub(P[i+1],P[i]));const c=Math.max(-1,Math.min(1,V.dot(a,b)));const th=PI-Math.acos(c);/* turn angle */
  const r=rad(i),t=th<1e-6?0:r*Math.tan(th/2);T[i]={th,r,t,a,b}}
 let straight=0,arc=0;const negLegs=[];
 for(let i=1;i<n;i++){const L=V.dist(P[i-1],P[i]),t0=i-1>=1?T[i-1].t:0,t1=i<n-1?T[i].t:0,s=L-t0-t1,d=V.norm(V.sub(P[i],P[i-1]));
  const tight=s<-1e-6;const s0=V.add(P[i-1],V.mul(d,Math.min(t0,L))),s1=V.sub(P[i],V.mul(d,Math.min(t1,L)));
  pieces.push({k:'line',a:s0,b:s1,len:Math.max(0,s)});straight+=Math.max(0,s);
  if(i<n-1){const B=T[i];if(B.th>1e-6){const al=B.r*B.th;arc+=al;
    const p0=V.add(P[i],V.mul(B.a,B.t)),p1=V.add(P[i],V.mul(B.b,B.t));
    /* arc center: along the bisector, distance r/cos(th/2)... from corner = sqrt(t^2+r^2) */
    const bis=V.norm(V.add(B.a,B.b)),cd=Math.hypot(B.t,B.r),C=V.add(P[i],V.mul(bis,cd));
    pieces.push({k:'arc',a:p0,b:p1,c:C,r:B.r,th:B.th,len:al,at:P[i]});
    bends.push({at:P[i],i,deg:B.th/RAD,r:B.r,t:B.t,tight:false})}}
  if(tight)negLegs.push(i)}
 negLegs.forEach(i=>bends.forEach(b=>{if(b.i===i-1||b.i===i)b.tight=true}));
 return{pieces,bends,len:straight+arc,straight,arc,pts:P,tight:bends.some(b=>b.tight)}}

/* point and direction at distance s along the centerline */
function at(cl,s){let acc=0;for(const p of cl.pieces){if(s<=acc+p.len+1e-9||p===cl.pieces[cl.pieces.length-1]){const u=p.len?Math.max(0,Math.min(1,(s-acc)/p.len)):0;
  if(p.k==='line'){const d=V.norm(V.sub(p.b,p.a));return{p:V.add(p.a,V.mul(V.sub(p.b,p.a),u)),d}}
  const v0=V.sub(p.a,p.c),v1=V.sub(p.b,p.c),ax=V.norm(V.cross(v0,v1)),ang=p.th*u,pr=rot(v0,ax,ang);return{p:V.add(p.c,pr),d:V.norm(V.cross(ax,pr))}}
 acc+=p.len}return null}
function rot(v,k,a){const c=Math.cos(a),s=Math.sin(a);return V.add(V.add(V.mul(v,c),V.mul(V.cross(k,v),s)),V.mul(k,V.dot(k,v)*(1-c)))}
/* sample points every step inches (arcs included), for distance and clash checks */
function sample(cl,step){step=step||1;const out=[];for(let s=0;s<=cl.len+1e-9;s+=step){const q=at(cl,Math.min(s,cl.len));if(q)out.push({s:Math.min(s,cl.len),p:q.p})}const e=at(cl,cl.len);if(e&&(!out.length||out[out.length-1].s<cl.len-1e-6))out.push({s:cl.len,p:e.p});return out}
/* shortest distance from the conduit surface to an axis-aligned box {x0,x1,y0,y1,z0,z1}; negative = overlaps */
function distToBox(cl,box,odIn){const h=(odIn||0)/2;let best={d:Infinity};sample(cl,.5).forEach(q=>{const p=q.p,dx=Math.max(box.x0-p[0],0,p[0]-box.x1),dy=Math.max(box.y0-p[1],0,p[1]-box.y1),dz=Math.max(box.z0-p[2],0,p[2]-box.z1);
  let d=Math.hypot(dx,dy,dz);if(d===0)d=-Math.min(p[0]-box.x0,box.x1-p[0],p[1]-box.y0,box.y1-p[1],p[2]-box.z0,box.z1-p[2]);d-=h;if(d<best.d)best={d,s:q.s,p}});return best}
function distRuns(c1,od1,c2,od2){let best={d:Infinity};const A=sample(c1,.5),B=sample(c2,.5);A.forEach(a=>B.forEach(b=>{const d=V.dist(a.p,b.p)-(od1+od2)/2;if(d<best.d)best={d,s1:a.s,s2:b.s,p:a.p}}));return best}

/* ---------- field bending math (exact geometry) ---------- */
/* offset of height H with two bends of angle a: distance between bend marks, shrink (length lost along the run) */
function offset(H,a){const t=a*RAD;return{between:H/Math.sin(t),shrink:H*Math.tan(t/2),travel:H/Math.tan(t)}}
/* rolling offset: rise and roll at right angles */
function rolling(rise,roll,a){const H=Math.hypot(rise,roll);return Object.assign({true:H,rollDeg:Math.atan2(roll,rise)/RAD},offset(H,a))}
/* 3-point saddle over height H: center bend 2a, two outer bends a. Distance center to each outer mark = H/sin(a) (along the conduit) */
function saddle3(H,a){const t=a*RAD;return{center:2*a,outer:a,toOuter:H/Math.sin(t),shrink:2*H*Math.tan(t/2)}}
/* 4-point saddle = two offsets of height H with flat W between the inner bends */
function saddle4(H,a,W){const o=offset(H,a);return{between:o.between,flat:W,shrink:2*o.shrink}}

/* ---------- panel face layout ---------- */
/* face: {W width along the face, D depth (front to back for top/bottom, or height for a side), wall:true when the back is against a wall}
   items: [{size,type}] in order. opt: {mode:'locknut'|'strap'|'custom', gap, cc, rows, edge, back, front, strut:'deep'|'shallow'|'none', align:'center'|'left'|'right'}
   Returns slots [{u (from left edge), v (from back), cc to next}], fits, notes, and wall stand-off info for each run. */
function faceLayout(face,items,opt){opt=opt||{};const mode=opt.mode||'locknut',gap=opt.gap!=null?+opt.gap:.25,edge=opt.edge!=null?+opt.edge:1,back=opt.back!=null?+opt.back:null,front=opt.front!=null?+opt.front:1,rows=Math.max(1,Math.min(items.length||1,+opt.rows||1));
 const sz=i=>items[i].size,tp=i=>items[i].type||'EMT',half=i=>mode==='locknut'?locknut(sz(i),opt.ln)/2:od(sz(i),tp(i))/2;
 const ccPair=(i,j)=>mode==='custom'?(+opt.cc||2):half(i)+half(j)+(mode==='strap'?(opt.strapGap!=null?+opt.strapGap:.5):gap);
 const per=Math.ceil(items.length/rows),rowsOut=[];for(let r=0;r<rows;r++)rowsOut.push(items.map((x,i)=>i).slice(r*per,r*per+per));
 const slots=[],notes=[];let fits=true;
 /* rows run front to back; the back row sits at the back margin (or wall stand-off), others step forward */
 const st=STRUT[opt.strut||'none']||STRUT.none;let vBack=0;
 rowsOut.forEach((row,ri)=>{const w=row.reduce((t,i,k)=>t+(k?ccPair(row[k-1],i):0),0),hb=Math.max(...row.map(half)),lead=half(row[0]),tail=half(row[row.length-1]);
  let u0;const al=opt.align||'center';if(al==='left')u0=edge+lead;else if(al==='right')u0=face.W-edge-tail-w;else u0=face.W/2-w/2+(lead-tail)/2;
  if(ri===0)vBack=back!=null?back:hb+(opt.wallClear!=null?+opt.wallClear:.25);
  const v=ri===0?vBack:slots.filter(s=>s.row===ri-1).reduce((m,s)=>Math.max(m,s.v),0)+(opt.rowCC!=null?+opt.rowCC:Math.max(...rowsOut[ri-1].map(half))+hb+gap);
  let u=u0;row.forEach((i,k)=>{if(k)u+=ccPair(row[k-1],i);slots[i]={i,row:ri,u,v,size:sz(i),type:tp(i),half:half(i),od:od(sz(i),tp(i))}});
  const L=slots[row[0]],Rr=slots[row[row.length-1]];if(L.u-L.half<edge-1e-6||Rr.u+Rr.half>face.W-edge+1e-6){fits=false;notes.push('Row '+(ri+1)+' is wider than the face ('+r2(w+lead+tail+2*edge)+'" needed, '+r2(face.W)+'" there).')}});
 const maxV=Math.max(...slots.map(s=>s.v+s.half));if(maxV>face.D-front+1e-6){fits=false;notes.push('Rows need '+r2(maxV+front)+'" front to back; the face is '+r2(face.D)+'" deep.')}
 /* wall stand-off: a run strapped on strut against the same wall as the box centers at depth+OD/2 off the wall. The box back sits at boxOff (its own strut or 0). */
 const boxOff=opt.boxOff!=null?+opt.boxOff:st.depth;
 slots.forEach(s=>{const runOff=st.depth+s.od/2,koOff=boxOff+s.v;s.wall={run:runOff,ko:koOff,offset:koOff-runOff}});
 for(let i=0;i<slots.length;i++)for(let j=i+1;j<slots.length;j++){const a=slots[i],b=slots[j],d=Math.hypot(a.u-b.u,a.v-b.v),need=mode==='custom'?0:a.half+b.half;if(d<need-1e-6){fits=false;notes.push('Slots '+(i+1)+' and '+(j+1)+' overlap ('+r2(d)+'" on center, '+r2(need)+'" needed).')}}
 return{slots,fits,notes,mode,rows}}
function r2(v){return Math.round(v*100)/100}

/* ---------- automatic routing on a plan grid (A* with a cost per turn) ----------
   W x H cells; blocked[i+j*W] = 1 where the conduit cannot go; extra[i+j*W] = added cost (or null).
   turn = cost of each 90 (in cells). Returns the cells from s to t, or null. */
function astar2(W,H,blocked,extra,s,t,turn){const N=W*H,idx=(i,j)=>i+j*W,DI=[1,0,-1,0],DJ=[0,1,0,-1],G=new Float64Array(N*4).fill(Infinity),from=new Int32Array(N*4).fill(-1),done=new Uint8Array(N*4);
 const hp=[],push=(f,k)=>{hp.push([f,k]);let c=hp.length-1;while(c){const p=(c-1)>>1;if(hp[p][0]<=hp[c][0])break;[hp[p],hp[c]]=[hp[c],hp[p]];c=p}},
  pop=()=>{const top=hp[0],l=hp.pop();if(hp.length){hp[0]=l;let c=0;for(;;){const a=2*c+1,b=a+1;let m=c;if(a<hp.length&&hp[a][0]<hp[m][0])m=a;if(b<hp.length&&hp[b][0]<hp[m][0])m=b;if(m===c)break;[hp[m],hp[c]]=[hp[c],hp[m]];c=m}}return top};
 const h=(i,j)=>Math.abs(i-t[0])+Math.abs(j-t[1]),ok=(i,j)=>i>=0&&j>=0&&i<W&&j<H&&(!blocked[idx(i,j)]||(i===t[0]&&j===t[1]));
 for(let d=0;d<4;d++){const k=idx(s[0],s[1])*4+d;G[k]=0;push(h(s[0],s[1]),k)}
 while(hp.length){const [,k]=pop();if(done[k])continue;done[k]=1;const c=k>>2,d=k&3,i=c%W,j=(c-i)/W;
  if(i===t[0]&&j===t[1]){const out=[];let q=k;while(q>=0){const cc=q>>2,ii=cc%W;out.push([ii,(cc-ii)/W]);q=from[q]}out.reverse();return out.filter((p,n)=>!n||p[0]!==out[n-1][0]||p[1]!==out[n-1][1])}
  for(let nd=0;nd<4;nd++){if(nd===((d+2)&3))continue;const ni=i+DI[nd],nj=j+DJ[nd];if(!ok(ni,nj))continue;const nc=idx(ni,nj),nk=nc*4+nd,g=G[k]+1+(extra?extra[nc]:0)+(nd!==d&&from[k]>=0?turn:0);if(g<G[nk]){G[nk]=g;from[nk]=k;push(g+h(ni,nj),nk)}}}
 return null}
/* keep only the cells where the path turns */
function corners(cells){if(!cells||cells.length<3)return cells?cells.slice():null;const out=[cells[0]];for(let k=1;k<cells.length-1;k++){const a=cells[k-1],b=cells[k],c=cells[k+1];if((b[0]-a[0])!==(c[0]-b[0])||(b[1]-a[1])!==(c[1]-b[1]))out.push(b)}out.push(cells[cells.length-1]);return out}
/* shortest distance between two segments (for clash checks) */
function segDist(p1,q1,p2,q2){const d1=V.sub(q1,p1),d2=V.sub(q2,p2),r=V.sub(p1,p2),a=V.dot(d1,d1),e=V.dot(d2,d2),f=V.dot(d2,r);let s,t;
 if(a<=1e-12&&e<=1e-12){s=t=0}else if(a<=1e-12){s=0;t=Math.max(0,Math.min(1,f/e))}else{const c=V.dot(d1,r);if(e<=1e-12){t=0;s=Math.max(0,Math.min(1,-c/a))}else{const b=V.dot(d1,d2),dn=a*e-b*b;s=dn>1e-12?Math.max(0,Math.min(1,(b*f-c*e)/dn)):0;t=(b*s+f)/e;if(t<0){t=0;s=Math.max(0,Math.min(1,-c/a))}else if(t>1){t=1;s=Math.max(0,Math.min(1,(b-c)/a))}}}
 const A=V.add(p1,V.mul(d1,s)),B=V.add(p2,V.mul(d2,t));return{d:V.dist(A,B),a:A,b:B}}

const psCE={SIZES,OD_EMT,OD_PIPE,LOCKNUT,STRUT,R_STD,R_OTH,TYPES,od,locknut,V,centerline,at,sample,distToBox,distRuns,offset,rolling,saddle3,saddle4,faceLayout,astar2,corners,segDist,version:'2026-12-19b'};
if(typeof module!=='undefined'&&module.exports)module.exports=psCE;else root.psCE=psCE;
})(typeof window!=='undefined'?window:globalThis);

