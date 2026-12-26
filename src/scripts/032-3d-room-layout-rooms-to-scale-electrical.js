/* ===== 3D room layout: rooms to scale, electrical equipment, conduit runs, NEC 2023 working-space helper (Office mode) ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
const IN=v=>Math.round(v*100)/100;
function ftin(v){const U=window.psU;if(U==='in')return IN(v)+'"';if(U==='mm')return Math.round(v*25.4)+' mm';if(U==='m')return (v*.0254).toFixed(3)+' m';v=Math.round(v);const f=Math.floor(v/12),i=v-f*12;return f?(f+"'"+(i?'-'+i+'"':'')):i+'"'}
function ftNum(s){s=String(s==null?'':s).trim();const U=window.psU;return /^\d+(\.\d+)?$/.test(s)?s+(U==='in'?'"':U==='mm'?' mm':U==='m'?' m':"'"):s}
function parseIn(s,def){if(s==null||s==='')return def;s=String(s).trim();let m=s.match(/^(-?\d+(?:\.\d+)?)\s*'\s*-?\s*(\d+(?:\.\d+)?)?\s*"?$/);if(m)return (+m[1])*12+(+(m[2]||0));m=s.match(/^(-?\d+(?:\.\d+)?)\s*"?$/);if(m)return +m[1];m=s.match(/^(-?\d+(?:\.\d+)?)\s*ft$/i);if(m)return +m[1]*12;m=s.match(/^(-?\d+(?:\.\d+)?)\s*mm$/i);if(m)return +m[1]/25.4;m=s.match(/^(-?\d+(?:\.\d+)?)\s*m$/i);if(m)return +m[1]/.0254;return def}
/* ---------- data (saved with the project) ---------- */
function rooms(){if(!Array.isArray(PM.r3))PM.r3=[];return PM.r3}
const TYPES={
 panel:{n:'Panelboard',w:20,d:6,h:48,y:30,v:120,a:225,live:1,ded:1,col:'#9aa4ad',door:20},
 swbd:{n:'Switchboard',w:36,d:30,h:90,y:0,v:277,a:1200,live:1,ded:1,col:'#8b96a0'},
 xfmr:{n:'Transformer',w:30,d:24,h:40,y:0,v:277,a:0,live:1,col:'#7d8b80'},
 disc:{n:'Disconnect',w:12,d:8,h:24,y:48,v:277,a:100,live:1,col:'#a7a097',door:12},
 mcc:{n:'Motor control center',w:20,d:20,h:90,y:0,v:277,a:600,live:1,ded:1,col:'#8d99a6'},
 jbox:{n:'Pull or junction box',w:12,d:6,h:12,y:84,v:0,a:0,live:0,col:'#b3b8bd'},
 beam:{n:'Beam',w:120,d:8,h:14,y:94,v:0,a:0,live:0,col:'#b08d63',struct:1},
 col:{n:'Column or support',w:12,d:12,h:108,y:0,v:0,a:0,live:0,col:'#a9a39a',struct:1},
 wall:{n:'Wall',w:120,d:5,h:108,y:0,v:0,a:0,live:0,col:'#c3c9d0',struct:1,wall:1},
 pad:{n:'Housekeeping pad',w:32,d:14,h:4,y:0,v:0,a:0,live:0,col:'#cfc9bc',pad:1},
 other:{n:'Pipe, duct or shelf (not electrical)',w:48,d:12,h:8,y:96,v:0,a:0,live:0,col:'#c8a46a',foreign:1},
 recep:{n:'Receptacle',w:4,d:2.5,h:4,y:16,v:0,a:0,live:0,col:'#efe9dc',dev:1},
 sw:{n:'Switch',w:4,d:2.5,h:4,y:46,v:0,a:0,live:0,col:'#efe9dc',dev:1},
 light:{n:'Light fixture',w:24,d:48,h:5,y:0,v:0,a:0,live:0,col:'#f4f1e6',dev:1,ceil:1},
 rack:{n:'Strut rack',w:36,d:1.625,h:1.625,y:96,v:0,a:0,live:0,col:'#8a9299',rack:1}};
const SIZES=['1/2"','3/4"','1"','1-1/4"','1-1/2"','2"','2-1/2"','3"','3-1/2"','4"'];
const OD={'1/2"':.706,'3/4"':.922,'1"':1.163,'1-1/4"':1.51,'1-1/2"':1.74,'2"':2.197,'2-1/2"':2.875,'3"':3.5,'3-1/2"':4,'4"':4.5};
const CT={EMT:{n:'EMT',col:'#b9c0c6',art:'358.26',ba:'358.24',sa:'358.30'},RMC:{n:'Rigid (RMC)',col:'#7f878e',art:'344.26',ba:'344.24',sa:'344.30'},PVC:{n:'PVC Sch 40',col:'#d9dcd6',art:'352.26',ba:'352.24',sa:'352.30'},IMC:{n:'IMC',col:'#8f979e',art:'342.26',ba:'342.24',sa:'342.30'},FMC:{n:'Flex (FMC)',col:'#a7adb2',art:'348.26',ba:'348.24',sa:'348.30',flex:1},LFMC:{n:'Liquid-tight flex (LFMC)',col:'#4f5a66',art:'350.26',ba:'350.24',sa:'350.30',flex:1}};
/* NEC 2023 Chapter 9 Table 2, radius to the centerline (inches): one-shot and full-shoe benders (also standard factory 90s), and other bends */
const STD_R={'1/2"':4,'3/4"':4.5,'1"':5.75,'1-1/4"':7.25,'1-1/2"':8.25,'2"':9.5,'2-1/2"':10.5,'3"':13,'3-1/2"':15,'4"':16};
const OTH_R={'1/2"':4,'3/4"':5,'1"':6,'1-1/4"':8,'1-1/2"':10,'2"':12,'2-1/2"':15,'3"':18,'3-1/2"':21,'4"':24};
function stdR(run){return STD_R[run.size||'3/4"']||6}
function radOf(run){return +run.rad>0?+run.rad:stdR(run)}
function bendMode(run){return run.bm||((run.t||'EMT')==='EMT'||(CT[run.t]||{}).flex?'field':'elbow')}
/* most allowed between supports: EMT 358.30 and RMC 344.30 = 10 ft; PVC Table 352.30 by size */
function supMax(run){const t=run.t||'EMT',i=SIZES.indexOf(run.size||'3/4"');if((CT[t]||{}).flex)return 54;if(t!=='PVC')return 120;return i<=2?36:i<=5?60:i<=7?72:84}
let R=null,V=null,SEL=null,UNDO=[],REDO=[],TOOL=null,PICK=null,SHOWWS=true,SIDE='sel',DRAW=[],PATHY=0;
function room(){return rooms().find(r=>r.id===R)}
function obj(id){const r=room();return r&&r.objs.find(o=>o.id===id)}
function snap(){const r=room();if(!r)return;UNDO.push(JSON.stringify(r));if(UNDO.length>40)UNDO.shift();REDO=[]}
function swapRoom(from,to,none){const j=from.pop();if(!j){msg(none);return false}const cur=room();if(cur)to.push(JSON.stringify(cur));const o=JSON.parse(j),i=rooms().findIndex(x=>x.id===o.id);if(i>=0)rooms()[i]=o;if(SEL&&!obj(SEL)&&!o.runs.some(x=>x.id===SEL))SEL=null;save();scene();side();return true}
function undo(){return swapRoom(UNDO,REDO,'Nothing to undo.')}
function redo(){return swapRoom(REDO,UNDO,'Nothing to redo.')}
let svT=0;function save(){clearTimeout(svT);svT=setTimeout(()=>pmSave(),250)}
function newRoom(name,w,l,h){const r={id:uid(),name:name||'Electrical room',w:w||144,l:l||120,h:h||108,wall:'c2',doors:[{id:uid(),wall:'S',at:24,w:36,h:84,swing:'out',panic:false}],objs:[],runs:[]};rooms().push(r);pmSave();return r}
/* ---------- geometry helpers (inches; x across, z deep, y up) ---------- */
function front(o){const a=(o.rot||0)*Math.PI/180;return{x:Math.round(Math.sin(a)*1e6)/1e6,z:Math.round(Math.cos(a)*1e6)/1e6}}
function foot(o){const r=((o.rot||0)%180+180)%180;if(r%90){const a=r*Math.PI/180,c=Math.abs(Math.cos(a)),n=Math.abs(Math.sin(a));return{w:o.w*c+o.d*n,d:o.w*n+o.d*c}}return r===90?{w:o.d,d:o.w}:{w:o.w,d:o.d}}
function bb(o){const f=foot(o);return{x0:o.x-f.w/2,x1:o.x+f.w/2,z0:o.z-f.d/2,z1:o.z+f.d/2,y0:o.y,y1:o.y+o.h}}
function hit(a,b){return a.x0<b.x1-.01&&a.x1>b.x0+.01&&a.z0<b.z1-.01&&a.z1>b.z0+.01&&a.y0<b.y1-.01&&a.y1>b.y0+.01}
/* ---------- room outline: r.pts = corners [[x,z],...] (inches, counter-clockwise on paper); no pts = plain rectangle ---------- */
function poly(r){return Array.isArray(r.pts)&&r.pts.length>=3?r.pts:[[0,0],[r.w,0],[r.w,r.l],[0,r.l]]}
function edges(r){const P=poly(r),n=P.length,out=[];for(let i=0;i<n;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1;out.push({i,ax:a[0],az:a[1],bx:b[0],bz:b[1],len:L,ux:dx/L,uz:dz/L,nx:-dz/L,nz:dx/L})}return out}
function areaOf(P){let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2}
function inPoly(x,z,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function segBox(ax,az,bx,bz,b){let t0=0,t1=1;const dx=bx-ax,dz=bz-az,p=[-dx,dx,-dz,dz],q=[ax-b.x0,b.x1-ax,az-b.z0,b.z1-az];for(let i=0;i<4;i++){if(Math.abs(p[i])<1e-9){if(q[i]<0)return false}else{const t=q[i]/p[i];if(p[i]<0){if(t>t0)t0=t}else if(t<t1)t1=t;if(t0>t1)return false}}return t1-t0>1e-6}
/* footprint inside the walls (touching a wall is fine) */
function boxIn(b,r){const P=poly(r),cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,s=.5,k={x0:b.x0+s,x1:b.x1-s,z0:b.z0+s,z1:b.z1-s};if(!inPoly(cx,cz,P))return false;if(k.x0>=k.x1||k.z0>=k.z1)return true;return !edges(r).some(E=>segBox(E.ax,E.az,E.bx,E.bz,k))}
/* distance from a point to the first wall straight ahead */
/* inside walls (wall objects): both long faces, shaped like room edges (normal points away from the wall) */
function wallFaces(r){const out=[];(r.objs||[]).forEach(o=>{if(o.type!=='wall')return;const a=(o.rot||0)*Math.PI/180,ux=Math.cos(a),uz=-Math.sin(a),nx=-uz,nz=ux,h=o.w/2,t=o.d/2;[1,-1].forEach(sg=>{const cx=o.x+nx*t*sg,cz=o.z+nz*t*sg;let ax=cx-ux*h,az=cz-uz*h,bx=cx+ux*h,bz=cz+uz*h;if(sg<0){[ax,bx]=[bx,ax];[az,bz]=[bz,az]}const L=o.w,vx=(bx-ax)/L,vz=(bz-az)/L;out.push({i:-1,wall:o.id,ax,az,bx,bz,len:L,ux:vx,uz:vz,nx:-vz,nz:vx})})});return out}
function rayWall(x,z,dx,dz,r){let best=1e9;edges(r).concat(wallFaces(r)).forEach(E=>{const ex=E.bx-E.ax,ez=E.bz-E.az,den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)return;const t=((E.ax-x)*ez-(E.az-z)*ex)/den,u=((E.ax-x)*dz-(E.az-z)*dx)/den;if(t>1e-3&&u>=-1e-6&&u<=1+1e-6&&t<best)best=t});return best}
function segX(a,b,c,d){const o=(p,q,s)=>Math.sign((q[0]-p[0])*(s[1]-p[1])-(q[1]-p[1])*(s[0]-p[0]));return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0}
/* set a new outline: checks it, moves everything so the corner nearest the back left is 0,0, keeps doors on the nearest wall */
function setShape(r,P){P=P.map(p=>[Math.round(+p[0]*2)/2,Math.round(+p[1]*2)/2]);P=P.filter((p,i)=>{const q=P[(i+1)%P.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>=.5});
 if(P.length<3)return 'A room needs at least 3 corners.';const n=P.length;
 for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;if(segX(P[i],P[(i+1)%n],P[j],P[(j+1)%n]))return 'Two walls cross each other. Move a corner.'}
 const A=areaOf(P);if(Math.abs(A)<144*16)return 'That room is too small (under 16 sq ft).';if(A<0)P.reverse();
 const cs=r.doors.map(d=>doorPt(d,r)),mx=Math.min(...P.map(p=>p[0])),mz=Math.min(...P.map(p=>p[1]));
 P=P.map(p=>[p[0]-mx,p[1]-mz]);if(mx||mz){r.objs.forEach(o=>{o.x-=mx;o.z-=mz});cs.forEach(c=>{c.x-=mx;c.z-=mz});r.runs.forEach(u=>(u.pts||[]).forEach(q=>{q[0]-=mx;q[2]-=mz}))}
 r.pts=P;r.w=Math.max(...P.map(p=>p[0]));r.l=Math.max(...P.map(p=>p[1]));attachDoors(r,cs);return null}
function attachDoors(r,cs){const EG=edges(r);r.doors.forEach((d,i)=>{const c=cs[i];if(!c)return;let best=null;EG.forEach(E=>{let s=(c.x-E.ax)*E.ux+(c.z-E.az)*E.uz;s=Math.max(0,Math.min(E.len,s));const dd=Math.hypot(E.ax+E.ux*s-c.x,E.az+E.uz*s-c.z);if(!best||dd<best.dd)best={E,s,dd}});
 const dw=+d.w||36,L=best.E.len;if(r.pts){d.e=best.E.i;d.at=Math.round(Math.max(0,Math.min(L-dw,best.s-dw/2)))}else{delete d.e;d.wall=['N','E','S','W'][best.E.i];const s=d.wall==='S'||d.wall==='W'?L-best.s:best.s;d.at=Math.round(Math.max(0,Math.min(L-dw,s-dw/2)))}})}
/* floor triangles (ear clipping) and grid lines cut to the outline */
function earcut2(P){const s=areaOf(P)>0?1:-1,X=(a,b,c)=>((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))*s,idx=P.map((_,i)=>i),out=[];let guard=0;
 while(idx.length>3&&guard++<500){let cut=false;for(let k=0;k<idx.length;k++){const i0=idx[(k+idx.length-1)%idx.length],i1=idx[k],i2=idx[(k+1)%idx.length],a=P[i0],b=P[i1],c=P[i2];if(X(a,b,c)<=1e-9)continue;if(idx.some(j=>j!==i0&&j!==i1&&j!==i2&&X(a,b,P[j])>1e-9&&X(b,c,P[j])>1e-9&&X(c,a,P[j])>1e-9))continue;out.push(i0,i1,i2);idx.splice(k,1);cut=true;break}if(!cut)break}
 for(let k=1;k+1<idx.length;k++)out.push(idx[0],idx[k],idx[k+1]);return out}
function cutLine(P,c,ax){const o=ax?0:1,a=ax?1:0,v=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];if((p[a]<=c)!==(q[a]<=c))v.push(p[o]+(c-p[a])*(q[o]-p[o])/(q[a]-p[a]))}v.sort((x,y)=>x-y);const out=[];for(let i=0;i+1<v.length;i+=2)out.push([v[i],v[i+1]]);return out}
function structOf(o){return !!(TYPES[o.type]||{}).struct}
/* beams and columns block equipment (and the other way round) */
function blockers(o,r){const s=structOf(o),b=bb(o);return r.objs.filter(p=>p.id!==o.id&&TYPES[p.type]&&structOf(p)!==s&&!(o.fl&&p.type==='wall')&&!(p.fl&&o.type==='wall')&&hit(b,bb(p)))}
/* NEC 2023 Table 110.26(A)(1): depth in inches by voltage to ground and condition */
function depthFor(v,c){const row=v<=150?[36,36,36]:v<=600?[36,42,48]:[36,48,60];return row[c-1]}
function wsBox(o,depth){const f=front(o),W=Math.max(30,o.w),H=Math.max(78,o.y+o.h),fx=o.x+f.x*(o.d/2),fz=o.z+f.z*(o.d/2),px=-f.z,pz=f.x;
 const ax=[fx+px*W/2,fx-px*W/2,fx+px*W/2+f.x*depth,fx-px*W/2+f.x*depth],az=[fz+pz*W/2,fz-pz*W/2,fz+pz*W/2+f.z*depth,fz-pz*W/2+f.z*depth];
 return{x0:Math.min(...ax),x1:Math.max(...ax),z0:Math.min(...az),z1:Math.max(...az),y0:0,y1:H,W,H,depth}}
/* what is across the working space: another live front (Condition 3), a grounded wall (2) or not (1) */
function condOf(o,r){if(o.cond&&o.cond!=='auto')return{c:+o.cond,why:'set by you'};const f=front(o),fx=o.x+f.x*(o.d/2),fz=o.z+f.z*(o.d/2);
 let wallD=rayWall(fx,fz,f.x,f.z,r);if(wallD>1e8)wallD=0;let best={d:wallD,what:'wall'};
 const probe=wsBox(o,wallD);r.objs.forEach(p=>{if(p.id===o.id||!TYPES[p.type]||!TYPES[p.type].live)return;const g=front(p);if(g.x*f.x+g.z*f.z>-.5)return;const b=bb(p);if(!hit(probe,b))return;const d=Math.abs(f.x?(f.x>0?b.x0-fx:fx-b.x1):(f.z>0?b.z0-fz:fz-b.z1));if(d<best.d)best={d,what:'eq',p}});
 if(best.what==='eq')return{c:3,why:'faces '+(best.p.name||TYPES[best.p.type].n),clear:best.d};
 return r.wall==='c2'?{c:2,why:'faces a concrete, block or grounded wall',clear:best.d}:{c:1,why:'faces a drywall or insulated wall',clear:best.d}}

/* corners -> straight pieces and true arcs of radius R; length is the developed length (straights + R x angle) */
function bendPath(p,R){const n=p.length,sub=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],len3=v=>Math.hypot(v[0],v[1],v[2]),nrm=v=>{const l=len3(v)||1;return[v[0]/l,v[1]/l,v[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const seg=[],U=[];for(let i=1;i<n;i++){const v=sub(p[i-1],p[i]);seg.push(len3(v));U.push(nrm(v))}
 const RA=Array.isArray(R),Ri=i=>RA?R[i]:R;const th=new Array(n).fill(0),tr=new Array(n).fill(0),f=new Array(n).fill(1);for(let i=1;i<n-1;i++){th[i]=Math.acos(Math.max(-1,Math.min(1,dot(U[i-1],U[i]))));tr[i]=th[i]>1e-3?Ri(i)*Math.tan(Math.min(th[i],3)/2):0}
 for(let k=0;k<n-1;k++){const need=tr[k]+tr[k+1];if(need>seg[k]+1e-6){const s=seg[k]/need;f[k]=Math.min(f[k],s);f[k+1]=Math.min(f[k+1],s)}}
 const pl=[],degs=[],rads=[];let len=0,cur=p[0].slice(),tight=false;
 for(let i=1;i<n;i++){if(i<n-1&&th[i]>1e-3){const t=tr[i]*f[i],u1=U[i-1],u2=U[i],rr=Ri(i)*f[i],S=[p[i][0]-u1[0]*t,p[i][1]-u1[1]*t,p[i][2]-u1[2]*t];pl.push([cur,S,0]);len+=len3(sub(cur,S));
   const c=dot(u1,u2),n1=nrm([u2[0]-u1[0]*c,u2[1]-u1[1]*c,u2[2]-u1[2]*c]),C=[S[0]+n1[0]*rr,S[1]+n1[1]*rr,S[2]+n1[2]*rr],m=Math.max(3,Math.ceil(th[i]/(Math.PI/16)));let prev=S;
   for(let k=1;k<=m;k++){const ph=th[i]*k/m,cs=Math.cos(ph),sn=Math.sin(ph),q=[C[0]+(-n1[0]*cs+u1[0]*sn)*rr,C[1]+(-n1[1]*cs+u1[1]*sn)*rr,C[2]+(-n1[2]*cs+u1[2]*sn)*rr];pl.push([prev,q,1]);prev=q}
   len+=rr*th[i];cur=prev;degs.push(Math.round(th[i]*1800/Math.PI)/10);rads.push(rr);if(f[i]<.999)tight=true}
  else if(i===n-1){pl.push([cur,p[i].slice(),0]);len+=len3(sub(cur,p[i]))}}
 return{pts:p,pl,len,bends:degs.length,degs,rads,tight}}
/* ---------- 14l: faces, 3D pen drawing, conduit groups, pads, lineups ---------- */
const vA=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],vS=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],vM=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],vD=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 vX=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],vL=a=>Math.hypot(a[0],a[1],a[2]),vN=a=>{const l=vL(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
/* F = out the front (into the room), Rt = to the right of someone standing in front of it */
function axes(o){const f=front(o);return{F:[f.x,0,f.z],Rt:[f.z,0,-f.x],U:[0,1,0]}}
const SIDEF=f=>f==='left'||f==='right';
const FACES=[['top','Top'],['bottom','Bottom'],['left','Left side'],['right','Right side'],['back','Back (through the wall)']];const OUTF=f=>SIDEF(f)||f==='back';
/* where a conduit leaves (or lands on) a face; off = along the width (top/bottom) or the depth (sides); dn = down from the top on a side */
function facePt(o,face,off,dn,bk){const X=axes(o),c=[o.x,o.y,o.z];off=+off||0;face=face||'top';const fb=bk!=null&&bk!==''?vM(X.F,-o.d/2+(+bk)):[0,0,0];
 if(face==='back')return{p:vA(vA([o.x,o.y+o.h-(dn!=null?+dn:6),o.z],vM(X.F,-o.d/2)),vM(X.Rt,off)),d:vM(X.F,-1)};
 if(face==='bottom')return{p:vA(vA([o.x,o.y,o.z],vM(X.Rt,off)),fb),d:[0,-1,0]};
 if(SIDEF(face)){const s=face==='right'?1:-1;return{p:vA(vA([o.x,o.y+o.h-(dn!=null?+dn:6),o.z],vM(X.Rt,s*o.w/2)),vM(X.F,off)),d:vM(X.Rt,s)}}
 return{p:vA(vA([o.x,o.y+o.h,o.z],vM(X.Rt,off)),fb),d:[0,1,0]}}
/* the corner points of a run before bends are rounded (also used for the middle line of a group) */
function routePts(run,r){if(run.fol&&window.psFollowPts)try{psFollowPts(run,r)}catch(e){console.warn(e)}const A=r.objs.find(o=>o.id===run.a),B=run.b?r.objs.find(o=>o.id===run.b):null;if(!A)return null;if(!run._vf&&window.psConnVF){const vf=psConnVF(run,r,A,B);if(vf)return routePts(Object.assign({},run,vf),r)}const hasP=Array.isArray(run.pts)&&run.pts.length;if(!B&&!hasP&&!run.stub)return null;
 let sa=facePt(A,run.af,run.ao,run.adn,run.ad),sb=B?facePt(B,run.bf,run.bo,run.bdn,run.bd):null;if(run._vf){if(run._vf.a)sa=run._vf.a;if(run._vf.b&&sb)sb=run._vf.b}
 const S=sa.p,S2=OUTF(run.af)?vA(S,vM(sa.d,6)):S,Bp=sb?sb.p:null,B2=sb?(OUTF(run.bf)?vA(Bp,vM(sb.d,6)):Bp):null;
 const ta=S2[1],tb=B2?B2[1]:ta,under=run.af==='bottom'&&(!B||run.bf==='bottom');
 const E=run.e!=null?+run.e:under?-12:Math.max(r.h-12,Math.max(ta,tb)+6);let p=[S.slice()];if(S2!==S)p.push(S2.slice());
 if(run.rt==='direct'){if(hasP)run.pts.forEach(q=>p.push([+q[0],+q[1],+q[2]]));else if(!B&&run.stub)p.push(vA(S2,vM(sa.d,run.stub)));if(B){if(B2!==Bp)p.push(B2.slice());p.push(Bp.slice())}}
 else if(hasP){const W=run.pts,f=W[0],l=W[W.length-1];p.push([S2[0],+f[1],S2[2]]);W.forEach(q=>p.push([+q[0],+q[1],+q[2]]));if(B){p.push([B2[0],+l[1],B2[2]]);if(B2!==Bp)p.push(B2.slice());p.push(Bp.slice())}}
 else if(!B){p.push(vA(S2,vM(sa.d,run.stub||12)))}
 else{if(!(run.af||'top').match(/^(top)$/)||E>ta+.5||OUTF(run.af)){if(Math.abs(E-ta)>.5)p.push([S2[0],E,S2[2]])}else p[0][1]=E;
  if(Math.abs(B2[0]-S2[0])>.5)p.push([B2[0],E,S2[2]]);if(Math.abs(B2[2]-S2[2])>.5)p.push([B2[0],E,B2[2]]);
  if((run.bf||'top')==='top'&&!SIDEF(run.bf)&&E<=tb+.5){}else if(Math.abs(E-B2[1])>.5)p.push(B2.slice());
  if((run.bf||'top')==='top'&&E>tb+.5)p.push(B2.slice());if(B2!==Bp)p.push(Bp.slice())}
 return{p:cleanPts(p),E}}
function cleanPts(p){const q0=[];p.forEach(q=>{const a=q0[q0.length-1];if(!a||Math.hypot(q[0]-a[0],q[1]-a[1],q[2]-a[2])>.25)q0.push(q)});
 for(let k=1;k<q0.length-1;){const a=q0[k-1],q=q0[k],c=q0[k+1],u=vS(q,a),v=vS(c,q),cr=vL(vX(u,v));if(cr<=1e-6*vL(u)*vL(v)&&vD(u,v)>0)q0.splice(k,1);else k++}return q0}
/* ---------- groups of conduits out of one face, run side by side ---------- */
function banks(r){if(!Array.isArray(r.banks))r.banks=[];return r.banks}
function bankOf(run,r){return run&&run.bk?banks(r).find(b=>b.id===run.bk):null}
function members(bk,r){return r.runs.filter(x=>x.bk===bk.id).sort((a,b)=>(a.ix||0)-(b.ix||0))}
function bankOffsets(bk,A,n){const X=axes(A),side=SIDEF(bk.face),u1=side?X.F:X.Rt,u2=side?X.U:X.F,rows=Math.max(1,Math.min(n,+bk.rows||1)),per=Math.ceil(n/rows),cc=+bk.cc||2,rc=+bk.rcc||cc;
 const out=[];for(let i=0;i<n;i++){const c=i%per,w=Math.floor(i/per),inRow=Math.min(per,n-w*per);out.push(vA(vM(u1,(c-(inRow-1)/2)*cc),vM(u2,(w-(rows-1)/2)*rc*(side?-1:1))))}return out}
/* offset a corner path sideways by v; bends stay concentric (in-plane turns) or side by side (out-of-plane turns) */
function offsetPath(P,v){const n=P.length,out=[vA(P[0],v)],dr=new Array(n).fill(0);if(n<2)return{pts:out,dr};let d1=vN(vS(P[1],P[0]));v=vS(v,vM(d1,vD(v,d1)));
 for(let k=1;k<n-1;k++){const d2=vN(vS(P[k+1],P[k])),ax=vX(d1,d2),sn=vL(ax),cs=vD(d1,d2);if(sn<1e-6){out.push(vA(P[k],v));d1=d2;continue}
  const a=vM(ax,1/sn),va=vM(a,vD(v,a)),vp=vS(v,va),vp2=vA(vM(vp,cs),vM(vX(a,vp),sn)),m=vM(vA(vp,vp2),1/(1+cs));out.push(vA(P[k],vA(va,m)));
  const u=vN(vS(d2,vM(d1,cs)));dr[k]=vD(vp,u);v=vA(va,vp2);d1=d2}
 out.push(vA(P[n-1],v));return{pts:out,dr}}
/* ---------- conduit engine hookup: panel face layout + strut stand-off (dev) ---------- */
const STRUTS=[['free','No wall'],['wall','Flat on wall'],['shallow','7/8" thin strut'],['deep','1-5/8" thick strut']];
const SPACES=[['locknut','Locknuts'],['strap','Strut straps'],['custom','My own']];
const ALIGNS=[['center','Center'],['left','Left'],['right','Right']];
function layFace(bk,A){return SIDEF(bk.face)?{W:A.d,D:A.h}:{W:A.w,D:A.d}}
function layOf(bk,A,M){const L=bk.lay||{},n=v=>v==null||v===''?null:+v;
 return psCE.faceLayout(layFace(bk,A),M.map(m=>({size:m.size||'3/4"',type:m.t||'EMT'})),{mode:L.mode||'locknut',gap:n(L.gap)!=null?n(L.gap):.25,strapGap:n(L.sg)!=null?n(L.sg):.5,cc:bk.cc,rows:+bk.rows||1,align:L.align||'center',back:n(L.back),edge:n(L.edge)!=null?n(L.edge):1,strut:L.strut==='free'||!L.strut?'none':L.strut==='wall'?'none':L.strut,boxOff:boxOff(A)})}
/* how far the back of the box sits off the wall behind it (0 when tight to it, big when out in the room) */
function boxOff(A){const r=rooms().find(x=>x.objs.includes(A))||room(),f=front(A),k=Math.min(.5,A.d/2);return Math.max(0,rayWall(A.x-f.x*(A.d/2-k),A.z-f.z*(A.d/2-k),-f.x,-f.z,r)-k)}
/* member offsets from the center line, from the layout slots */
function layOffsets(bk,A,M){const X=axes(A),side=SIDEF(bk.face),Lr=layOf(bk,A,M),F=layFace(bk,A),sh=+bk.sh||0,dn0=bk.dn!=null?+bk.dn:6;
 return{lay:Lr,offs:Lr.slots.map(s=>side?vA(vM(X.F,s.u-F.W/2-sh),vM(X.U,dn0-s.v)):vA(vM(X.Rt,s.u-F.W/2-sh),vM(X.F,s.v-F.D/2)))}}
/* strut stand-off: the conduit on the wall sits strut depth + OD/2 off the wall; the knockout is box offset + v.
   An offset right above (or below) the box brings each conduit from its knockout to the wall line. */
function layKick(bk,A,M,Lr,O,R){const L=bk.lay||{};if(!L.strut||L.strut==='free'||SIDEF(bk.face))return null;const X=axes(A),ang=(+L.ka||30)*Math.PI/180,stub=L.stub!=null?+L.stub:3,bo=boxOff(A);
 if(bo>12)return{note:'The '+e(A.name||TYPES[A.type].n)+' is not against a wall, so the strut setting is not used.'};
 const dep=(psCE.STRUT[L.strut]||{depth:0}).depth,out=[];
 M.forEach((m,i)=>{const P=O[i].pts,Ri=R[i],s=Lr.slots[i];const runOff=dep+s.od/2,ko=bo+s.v,dl=runOff-ko;if(Math.abs(dl)<.05||P.length<2){out.push({pts:P,R:Ri,dl:0});return}
  const up=vN(vS(P[1],P[0]));if(Math.abs(up[1])<.99){out.push({pts:P,R:Ri,dl,skip:true});return}
  const run=Math.abs(dl)/Math.tan(ang),need=stub+run+2*radOf(m)*Math.tan(ang/2)+1,L1=vL(vS(P[1],P[0]));if(L1<need){out.push({pts:P,R:Ri,dl,skip:true,need});return}
  const sh=vM(X.F,dl),a=vA(P[0],vM(up,stub)),b=vA(vA(a,vM(up,run)),sh),Q=[P[0],a,b],RR=[0,radOf(m),radOf(m)];
  const last=P.length-1,openEnd=!bk.b;for(let k=1;k<=last;k++){const mv=k<last||openEnd;Q.push(mv?vA(P[k],sh):P[k]);RR.push(k<last?Ri[k]:0)}
  let end=null;if(!openEnd&&L.kickB!==false)end=kickEnd(Q,RR,X.F,ang,stub,radOf(m));
  out.push({pts:end?end.Q:Q,R:end?end.R:RR,dl,dlB:end?end.d:0,needB:end&&end.need})});return{list:out,dep,bo}}
/* two bends just before the landing knockout: Q[last] stays put, the leg above it moves by the wall-ward difference */
function kickEnd(Q,RR,F,ang,stub,rad){const n=Q.length;if(n<3)return null;const E=Q[n-1],pv=Q[n-2],v=vS(pv,E),Lv=Math.abs(v[1]);if(Lv<1e-6)return null;
 const up=[0,Math.sign(v[1]),0],d=vD(v,F),hz=vL(vS(v,vA(vM(F,d),[0,v[1],0])));if(Math.abs(d)<.05||hz>.05)return null;
 const run=Math.abs(d)/Math.tan(ang),need=stub+run+2*rad*Math.tan(ang/2)+1;if(Lv<need)return{Q,R:RR,d,need,skip:true};
 const a2=vA(E,vM(up,stub)),b2=vA(vA(a2,vM(up,run)),vM(F,d)),Q2=Q.slice(0,n-1).concat([b2,a2,E]),R2=RR.slice(0,n-1).concat([rad,rad,0]);return{Q:Q2,R:R2,d}}
function layText(bk,A,M){if(!bk.lay)return '';const L=bk.lay,{lay}=layOffsets(bk,A,M),F=layFace(bk,A),side=SIDEF(bk.face);let h='';
 if(!lay.fits)h+='<p class="sub" style="color:#c1121f;font-weight:700">'+lay.notes.map(e).join(' ')+'</p>';
 const xs=lay.slots;if(xs.length){const cc=xs.length>1&&xs[1].row===xs[0].row?IN(xs[1].u-xs[0].u)+'"':'';h+='<p class="sub">'+(cc?'First two on '+cc+' centers. ':'')+'Leftmost '+IN(xs[0].u)+'" from the left edge, '+IN(xs[0].v)+'" '+(side?'down from the top':'from the back')+'.</p>'}
 if(L.strut&&L.strut!=='free'&&!side){const dep=(psCE.STRUT[L.strut]||{depth:0}).depth,bo=boxOff(A);if(bo>12)h+='<p class="sub">Not against a wall, so the strut setting does nothing here.</p>';else{const s=xs[0];if(s){const runOff=dep+s.od/2,ko=bo+s.v,dl=runOff-ko;h+='<p class="sub">On the wall the conduits sit '+IN(runOff)+'" off the wall (center). The '+(bo>.05?'box is '+IN(bo)+'" off the wall, so the ':'')+'knockouts are '+IN(ko)+'" off it. '+(Math.abs(dl)<.05?'They line up, no offset needed.':'Each one gets a '+IN(Math.abs(dl))+'" offset at '+(+L.ka||30)+'° just '+(bk.face==='bottom'?'under':'above')+' the box, '+(dl<0?'toward':'away from')+' the wall.')+'</p>'}}}
 return h}
function layFields(pfx,L,cc,isK){L=L||{};return '<div class="r3row">'+fld('Spacing',sel(pfx+'.lmode',L.mode||'locknut',SPACES))+(L.mode==='custom'?fld('Center to center',tin(pfx+'.cc',cc)):L.mode==='strap'?fld('Gap between straps',tin(pfx+'.lsg',IN(L.sg!=null?+L.sg:.5)+'"')):fld('Gap between locknuts',tin(pfx+'.lgap',IN(L.gap!=null?+L.gap:.25)+'"')))+fld('Line up',sel(pfx+'.lalign',L.align||'center',ALIGNS))+'</div>'+
 '<div class="r3row">'+fld('Mounted',sel(pfx+'.lstrut',L.strut||'free',STRUTS))+fld('From back',tin(pfx+'.lback',L.back!=null&&L.back!==''?IN(+L.back)+'"':''))+fld('Offset angle',sel(pfx+'.lka',String(L.ka||30),[['10','10°'],['22.5','22.5°'],['30','30°'],['45','45°']]))+'</div>'}
function laySet(L,f,v){if(f==='lmode')L.mode=v;else if(f==='lalign')L.align=v;else if(f==='lstrut')L.strut=v;else if(f==='lka')L.ka=+v;else{const x=v===''?'':parseIn(v,null);if(x==null)return false;({lgap:'gap',lsg:'sg',lback:'back'})[f]&&(L[({lgap:'gap',lsg:'sg',lback:'back'})[f]]=x)}return true}

function bankCL(bk,r){const ps={a:bk.a,b:bk.b,af:bk.face,ao:bk.sh,adn:bk.dn,bf:bk.bf,bo:bk.bo,e:bk.e,pts:bk.pts,rt:bk.rt||'direct',stub:12};return routePts(ps,r)}
function bankGeo(bk,r){const A=r.objs.find(o=>o.id===bk.a);if(!A)return null;const M=members(bk,r);if(!M.length)return null;const CL=bankCL(bk,r);if(!CL)return null;
 const LO=bk.lay&&window.psCE?layOffsets(bk,A,M):null,offs=LO?LO.offs:bankOffsets(bk,A,M.length),O=offs.map(v=>offsetPath(CL.p,v)),n=CL.p.length,R0=Math.max(...M.map(m=>radOf(m))),out={};
 const Rc=new Array(n).fill(R0);for(let k=1;k<n-1;k++)Rc[k]=R0+Math.max(...O.map(o=>o.dr[k]));
 const Rm=M.map((m,i)=>Rc.map((x,k)=>x-O[i].dr[k])),K=LO?layKick(bk,A,M,LO.lay,O,Rm):null;
 M.forEach((m,i)=>{const kk=K&&K.list&&K.list[i],use=kk&&!kk.skip&&kk.dl;out[m.id]=Object.assign(bendPath(use?kk.pts:O[i].pts,use?kk.R:Rm[i]),{E:CL.E,bank:bk.id,kick:kk||null})});return out}
function route(run,r){if(run.bk){const bk=bankOf(run,r);if(bk){const G=bankGeo(bk,r);return G&&G[run.id]||null}}const R=routePts(run,r);if(!R)return null;const X=run.ops&&run.ops.length&&window.psRules?psRules.ops(R.p,run):null;let Pp=X?X.p:R.p;if(run.jogs&&run.jogs.length&&window.psJogs)try{Pp=psJogs(Pp,run,radOf(run))}catch(e){}if(run.ofs&&window.psSoften)try{Pp=psSoften(Pp,run,radOf(run))}catch(e){}return Object.assign(bendPath(Pp,radOf(run)),{E:R.E,ops:X?X.info:null})}
/* ---------- 3D pen: drag up, down or across; each turn becomes a bend ---------- */
let PEN=null;
function penTarget(){const r=room();if(!PEN)return null;return PEN.kind==='bank'?banks(r).find(b=>b.id===PEN.id):r.runs.find(x=>x.id===PEN.id)}
function penStartPt(){const r=room(),t=penTarget();if(!t)return null;const A=obj(t.a);if(!A)return null;const af=PEN.kind==='bank'?t.face:t.af,f=facePt(A,af,PEN.kind==='bank'?t.sh:t.ao,PEN.kind==='bank'?t.dn:t.adn,PEN.kind==='bank'?null:t.ad);return OUTF(af)?vA(f.p,vM(f.d,6)):f.p}
function penLast(){return PEN.pts.length?PEN.pts[PEN.pts.length-1]:penStartPt()}
function penWrite(){const t=penTarget();if(!t)return;t.pts=PEN.pts.map(p=>p.slice());t.rt='direct'}
function penStart(kind,id,noSnap){const r=room();if(!noSnap)snap();PEN={kind,id,pts:[],free:false,cur:null};const t=penTarget();if(!t){PEN=null;return}PEN.oldB=t.b;t.b=null;t.pts=[];t.rt='direct';delete t.stub;TOOL='pen';SIDE='sel';
 if(kind==='run')SEL=id;else{const m=members(t,r)[0];if(m)SEL=m.id}tip('Drag from anywhere on the view: up or down to rise or drop, sideways to run across. Let go to place it. Tap a panel or box to end there.');scene();side()}
function penCancel(){const j=UNDO.pop();PEN=null;TOOL=null;tip('');if(j){const o=JSON.parse(j),i=rooms().findIndex(x=>x.id===o.id);if(i>=0)rooms()[i]=o}if(SEL&&!obj(SEL)&&!room().runs.some(x=>x.id===SEL))SEL=null;save();scene();side()}
function penDone(){const t=penTarget();if(t&&!PEN.pts.length&&!t.b){if(PEN.kind==='bank')t.rt='direct',t.pts=[];else{penCancel();msg('Nothing drawn, so nothing was changed.');return}}PEN=null;TOOL=null;tip('');save();scene();side()}
function scr(p){const c=$$('r3c'),T=V.T,v=new T.Vector3(p[0],p[1],p[2]).project(V.cam);return[(v.x+1)/2*c.clientWidth,(1-v.y)/2*c.clientHeight]}
function pxPer(L,ax){const a=scr(L),b=scr(vA(L,vM(ax,12)));return[(b[0]-a[0])/12,(b[1]-a[1])/12]}
const DIRS={up:[0,1,0],down:[0,-1,0],left:[-1,0,0],right:[1,0,0],back:[0,0,-1],front:[0,0,1]};
const DIRN={up:'Up',down:'Down',left:'Left',right:'Right',back:'Back',front:'Front'};
function dirName(d){let best='',bd=-2;Object.keys(DIRS).forEach(k=>{const x=vD(DIRS[k],d);if(x>bd){bd=x;best=k}});return bd>.999?DIRN[best]:null}
function penDown(ev){PEN.d0=[ev.clientX,ev.clientY];PEN.cur=null}
function penMove(ev){if(!PEN||!PEN.d0)return;const L=penLast();if(!L)return;const dv=[ev.clientX-PEN.d0[0],ev.clientY-PEN.d0[1]],dl=Math.hypot(dv[0],dv[1]);if(dl<6){PEN.cur=null;return}
 const AX=[[1,0,0],[0,1,0],[0,0,1]].map(a=>{const p=pxPer(L,a),k=Math.hypot(p[0],p[1]);return{a,p,k,sc:k>.02?Math.abs(dv[0]*p[0]+dv[1]*p[1])/(k*dl):0}});
 let cand=null;const solve=(P,Q)=>{const det=P[0]*Q[1]-P[1]*Q[0];if(Math.abs(det)<1e-4)return null;return[(dv[0]*Q[1]-dv[1]*Q[0])/det,(P[0]*dv[1]-P[1]*dv[0])/det]};
 const axisPick=()=>{const b=AX.slice().sort((x,y)=>y.sc-x.sc)[0];const len=Math.round((dv[0]*b.p[0]+dv[1]*b.p[1])/(b.k*b.k));return vA(L,vM(b.a,len))};
 if(!PEN.free||AX[1].sc>.94)cand=axisPick();
 else{const last=PEN.pts.length?vN(vS(L,PEN.pts.length>1?PEN.pts[PEN.pts.length-2]:penStartPt())):null,lh=last&&Math.abs(last[1])<.2?vN([last[0],0,last[2]]):null;
  let w=null;if(lh&&AX[1].sc>.45){const s=solve(pxPer(L,lh),AX[1].p);if(s){let ang=Math.atan2(s[1],s[0]),len=Math.hypot(s[0],s[1]);ang=Math.round(ang/(Math.PI/24))*(Math.PI/24);len=Math.round(len);w=vA(vM(lh,Math.cos(ang)*len),[0,Math.sin(ang)*len,0])}}
  if(!w){const s=solve(AX[0].p,AX[2].p);if(s){let ang=Math.atan2(s[1],s[0]),len=Math.hypot(s[0],s[1]);ang=Math.round(ang/(Math.PI/24))*(Math.PI/24);len=Math.round(len);w=[Math.cos(ang)*len,0,Math.sin(ang)*len]}}
  cand=w?vA(L,w):axisPick()}
 cand=cand.map(x=>Math.round(x*2)/2);cand[1]=Math.max(-48,Math.min(room().h-1,cand[1]));PEN.cur=cand;const d=vS(cand,L),len=vL(d);
 const nm=len>0?(dirName(vN(d))||(Math.abs(d[1])>.5?(d[1]>0?'Up ':'Down ')+Math.round(Math.asin(Math.min(1,Math.abs(d[1])/len))*180/Math.PI)+'°':'Across at an angle')):'';
 penRead(nm+' '+ftin(len)+' · height '+ftin(cand[1]));if(!PEN.raf)PEN.raf=requestAnimationFrame(()=>{if(PEN)PEN.raf=0;scene()})}
function penRead(t){const el=$$('penRd');if(el)el.textContent=t}
function penAdd(p){p=p.slice();p[1]=Math.max(-48,Math.min(room().h-1,p[1]));const L=penLast();if(!L||vL(vS(p,L))<1.5)return false;{const d=vS(p,L),m=Math.max(Math.abs(d[0]),Math.abs(d[1]),Math.abs(d[2])),ang=m<vL(d)*.999;if(ang)PEN.pts.push(p.map(x=>Math.round(x*1000)/1000));else{/* straight along one axis: keep the other two exactly in line with the last point */const ax=[0,1,2].find(k=>Math.abs(d[k])===m),q=L.slice();q[ax]=Math.round(p[ax]*2)/2;PEN.pts.push(q)}}PEN.cur=null;penWrite();return true}
function penUp(){if(!PEN)return;const c=PEN.cur;PEN.d0=null;if(c)penAdd(c);PEN.cur=null;scene();side()}
function penType(dk){const el=$$('penLen');const x=parseIn(ftNum(el&&el.value),null);if(x==null||x<=0){msg('Type a length, like 4 or 3\'-6".',true);return}const L=penLast();let d=DIRS[dk];
 if(dk==='on'){if(!PEN.pts.length){d=penTarget()&&facePt(obj(penTarget().a),PEN.kind==='bank'?penTarget().face:penTarget().af).d}else d=vN(vS(L,PEN.pts.length>1?PEN.pts[PEN.pts.length-2]:penStartPt()))}
 if(!d)return;penAdd(vA(L,vM(d,x)));scene();side()}
/* end the run in a panel or box: work out the face from where the pen is */
function penEnd(id){const r=room(),t=penTarget(),B=obj(id);if(!t||!B)return;if(id===t.a&&!PEN.pts.length)return;const L=penLast(),X=axes(B),rel=vS(L,[B.x,B.y,B.z]);
 let bf='top';if(L[1]>=B.y+B.h-.5)bf='top';else if(L[1]<=B.y+.5)bf='bottom';else bf=vD(rel,X.Rt)>=0?'right':'left';
 const lim=(SIDEF(bf)?B.d:B.w)/2-1,bo=Math.round(Math.max(-lim,Math.min(lim,vD(rel,SIDEF(bf)?X.F:X.Rt))));
 const ent=facePt(B,bf,PEN.kind==='bank'?0:bo),E2=SIDEF(bf)?vA(ent.p,vM(ent.d,6)):ent.p;
 if(!PEN.free){const y=L[1],last=PEN.pts.length?vS(L,PEN.pts.length>1?PEN.pts[PEN.pts.length-2]:penStartPt()):[0,1,0],alongX=Math.abs(last[0])>Math.abs(last[2]);
  if(Math.abs(L[0]-E2[0])>.5&&Math.abs(L[2]-E2[2])>.5)PEN.pts.push(alongX?[E2[0],y,L[2]]:[L[0],y,E2[2]]);if(Math.abs(L[0]-E2[0])>.5||Math.abs(L[2]-E2[2])>.5)PEN.pts.push([E2[0],y,E2[2]])}
 penWrite();t.b=id;t.bf=bf;t.bo=PEN.kind==='bank'?0:bo;penDone()}
function penDraw(g){const T=V.T,st=penStartPt();if(!st)return;const pts=[st].concat(PEN.pts),M=mat('#e8590c');
 const cyl=(a,b,rad,mm)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),L=A.distanceTo(B);if(L<.01)return;const c=new T.Mesh(new T.CylinderGeometry(rad,rad,L,10),mm);c.position.copy(A).add(B).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());c.raycast=()=>{};g.add(c)};
 if(window.psPenX&&psPenX(g,pts,PEN,cyl)){if(PEN.cur){const L=pts[pts.length-1];cyl(L,PEN.cur,1.1,M);cyl(PEN.cur,[PEN.cur[0],0,PEN.cur[2]],.3,mat('#e8590c',.5))}return}
 pts.forEach(p=>{const s=boxMesh(3,3,3,'#e8590c',1,false);s.position.set(p[0],p[1],p[2]);s.raycast=()=>{};g.add(s)});
 if(PEN.cur){const L=pts[pts.length-1];cyl(L,PEN.cur,1.1,M);cyl(PEN.cur,[PEN.cur[0],0,PEN.cur[2]],.3,mat('#e8590c',.5));const s=boxMesh(4,4,4,'#c92a2a',1,false);s.position.set(...PEN.cur);s.raycast=()=>{};g.add(s)}}
function penCard(){if(TOOL!=='pen'||!PEN)return '';const t=penTarget();let len=0;const pts=[penStartPt()].concat(PEN.pts);for(let i=1;i<pts.length;i++)len+=vL(vS(pts[i],pts[i-1]));
 return '<div class="r3card"><b>Drawing in 3D'+(PEN.kind==='bank'?' (the whole group)':'')+'</b><p class="sub">Drag from anywhere on the view. Drag up or down to rise or drop, drag sideways to run across. Let go to place that piece. Each change of direction adds a bend at the bend radius. Tap a panel or box to end the run in it. To turn the view while drawing: right-drag the mouse (or hold Alt and drag), or use the turn buttons at the bottom right. Two fingers or Shift-drag move it, the wheel zooms.</p>'+
  '<div class="r3row"><button data-r3a="pfree" data-v="0"'+(PEN.free?'':' class="on"')+'>Square (90s only)</button><button data-r3a="pfree" data-v="1"'+(PEN.free?' class="on"':'')+'>Any angle</button></div>'+
  '<p style="font-weight:700" id="penRd">'+(PEN.pts.length?'Height now '+ftin(penLast()[1]):'Start: '+ftin(penLast()[1])+' high')+'</p><p class="sub">'+PEN.pts.length+' piece'+(PEN.pts.length===1?'':'s')+', '+ftin(len)+' drawn.</p>'+
  '<div class="r3row">'+fld('Or type a length',tin('pen.len','','e.g. 4 or 3\'-6"').replace('data-r3f="pen.len"','id="penLen"'))+'</div><div class="r3row"><button data-r3a="pty" data-d="up">Up</button><button data-r3a="pty" data-d="down">Down</button><button data-r3a="pty" data-d="on">Keep going</button></div>'+
  '<div class="r3row"><button data-r3a="pty" data-d="left">Left</button><button data-r3a="pty" data-d="right">Right</button><button data-r3a="pty" data-d="back">Back</button><button data-r3a="pty" data-d="front">To front</button></div>'+
  '<div class="r3row"><button data-r3a="pundo"'+(PEN.pts.length?'':' disabled')+'>Undo last piece</button><button data-r3a="pend" class="on">End here (open end)</button><button data-r3a="pcan">Cancel</button></div></div>'}
/* ---------- face layout: where conduits enter each face of a panel ---------- */
function faceEntries(o,r){const out=[];r.runs.forEach((run,i)=>{const g=route(run,r);if(!g)return;const bk=bankOf(run,r);
  const af=bk?bk.face:run.af,bf=bk?bk.bf:run.bf;
  if(run.a===o.id)out.push({run,i,face:af||'top',p:g.pts[0]});if((bk?bk.b:run.b)===o.id&&g.pts.length)out.push({run,i,face:bf||'top',p:g.pts[g.pts.length-1]})});
 const X=axes(o);return out.map(e=>{const rel=vS(e.p,[o.x,o.y,o.z]),side=SIDEF(e.face);const u=side?vD(rel,X.F)+o.d/2:vD(rel,X.Rt)+o.w/2,v=side?o.y+o.h-e.p[1]:vD(rel,X.F)+o.d/2;
  return Object.assign(e,{u,v,W:side?o.d:o.w,H:side?o.h:o.d,od:OD[e.run.size||'3/4"']||1})})}
function faceSvg(o,face,E){const W=E[0].W,H=E[0].H,k=Math.min(260/W,140/Math.max(H,4)),pw=W*k,ph=H*k;let s='<svg viewBox="-34 -22 '+(pw+68)+' '+(ph+44+E.length*0)+'" style="width:100%;max-width:340px;background:#fff;border:1px solid #d0d5da;border-radius:8px"><rect x="0" y="0" width="'+pw+'" height="'+ph+'" fill="#eef1f4" stroke="#334"/>';
 s+='<text x="'+pw/2+'" y="-8" font-size="10" text-anchor="middle" fill="#334">'+e(ftin(W))+' wide</text><text x="-6" y="'+ph/2+'" font-size="10" text-anchor="end" fill="#334">'+e(ftin(H))+'</text>';
 E.forEach((x,j)=>{const cx=x.u*k,cy=x.v*k,rr=Math.max(3,x.od/2*k);s+='<circle cx="'+cx+'" cy="'+cy+'" r="'+rr+'" fill="#fff" stroke="'+(x.u<x.od/2||x.u>W-x.od/2||x.v<x.od/2||x.v>H-x.od/2?'#c1121f':'#1f4e79')+'" stroke-width="1.5"/><text x="'+cx+'" y="'+(cy+3)+'" font-size="8" text-anchor="middle">'+(j+1)+'</text>'});
 return s+'<text x="0" y="'+(ph+14)+'" font-size="9" fill="#555">'+(SIDEF(face)?'Seen from the '+(face==='left'?'left':'right')+' side, top up':'Seen from above, front of the '+e(TYPES[o.type].n.toLowerCase())+' at the bottom')+'</text></svg>'}
function faceHtml(o,r,print){const E=faceEntries(o,r);if(!E.length)return print?'':'<p class="sub">No conduits on this yet.</p>';let h='';
 FACES.forEach(([f,fn])=>{const L=E.filter(x=>x.face===f).sort((a,b)=>a.v-b.v||a.u-b.u);if(!L.length)return;
  h+='<div class="r3card"><b>'+fn+': '+L.length+' conduit'+(L.length===1?'':'s')+'</b>'+faceSvg(o,f,L)+'<table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:6px"><tr><th style="text-align:left">#</th><th style="text-align:left">Conduit</th><th style="text-align:left">From left edge</th><th style="text-align:left">'+(SIDEF(f)?'Down from top':'From back')+'</th><th style="text-align:left">Center to next</th></tr>'+
   L.map((x,j)=>{const n=L[j+1],cc=n&&Math.abs(n.v-x.v)<.5?Math.abs(n.u-x.u):null;return '<tr><td>'+(j+1)+'</td><td>Run '+(x.i+1)+', '+e(x.run.size||'3/4"')+' '+e(x.run.t||'EMT')+'</td><td>'+IN(x.u)+'"</td><td>'+IN(x.v)+'"</td><td>'+(cc!=null?IN(cc)+'"':'')+'</td></tr>'}).join('')+'</table></div>'});return h}
function faceDoc(o,r){return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+e(o.name||'Panel')+' conduit layout</title><style>@page{size:letter;margin:12mm}body{font:13px/1.4 system-ui,Segoe UI,Arial;color:#111}.r3card{border:1px solid #ccc;border-radius:8px;padding:10px;margin:10px 0;page-break-inside:avoid}td,th{border-bottom:1px solid #ddd;padding:3px 4px}svg{max-width:520px!important}</style></head><body><h2>'+e(o.name||TYPES[o.type].n)+': conduit layout</h2><p>'+e(room().name)+' · '+ftin(o.w)+' wide, '+ftin(o.d)+' deep, '+ftin(o.h)+' high. Measured to conduit centers. Check knockouts against the actual enclosure.</p>'+faceHtml(o,r,true)+'</body></html>'}
function faceCheck(r,add){r.objs.forEach(o=>{const T=TYPES[o.type];if(!T||T.struct||T.foreign||T.pad)return;const E=faceEntries(o,r);
 E.forEach(x=>{if(x.u<x.od/2-.05||x.u>x.W-x.od/2+.05||x.v<x.od/2-.05||x.v>x.H-x.od/2+.05)add('bad',o,'—','Run '+(x.i+1)+' lands off the '+x.face+' of it ('+IN(x.u)+'" from the left edge). Move the run or narrow the spacing.')});
 FACES.forEach(([f])=>{const L=E.filter(x=>x.face===f);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j],d=Math.hypot(a.u-b.u,a.v-b.v),need=(a.od+b.od)/2+.5;if(d<need-.01)add('chk',o,'—','Runs '+(a.i+1)+' and '+(b.i+1)+' are '+IN(d)+'" apart on center at the '+f+'. Check the knockouts, locknuts and connectors fit ('+IN(need)+'" or more is safer).');else if(window.psCE){const ln=(psCE.locknut(a.run.size||'3/4"')+psCE.locknut(b.run.size||'3/4"'))/2;if(d<ln-.01)add('chk',o,'Clearance','Runs '+(a.i+1)+' and '+(b.i+1)+' are '+IN(d)+'" on center at the '+f+'; their locknuts need '+IN(ln)+'". Measured '+IN(d)+'", required '+IN(ln)+'". Spread them (Spacing: Locknuts clear) or use a smaller gap fitting.')}}})})}
/* ---------- housekeeping pads ---------- */
function padMembers(pad,r){return r.objs.filter(o=>o.pad===pad.id)}
function padFit(pad,r){const M=padMembers(pad,r);if(!M.length)return;const o=M[0],X=axes(o);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
 M.forEach(m=>{const c=[m.x,0,m.z],cu=vD(c,X.Rt),cf=vD(c,X.F),fw=m.w/2,fd=m.d/2;a0=Math.min(a0,cu-fw);a1=Math.max(a1,cu+fw);b0=Math.min(b0,cf-fd);b1=Math.max(b1,cf+fd)});
 const ov=pad.ov!=null?+pad.ov:4,back=[o.x-X.F[0]*o.d/2,0,o.z-X.F[2]*o.d/2],wallBack=rayWall(back[0]-X.F[0]*.5,back[2]-X.F[2]*.5,-X.F[0],-X.F[2],r)<2;
 a0-=ov;a1+=ov;b1+=ov;if(!wallBack)b0-=ov;const cu=(a0+a1)/2,cf=(b0+b1)/2,c=vA(vM(X.Rt,cu),vM(X.F,cf));pad.x=Math.round(c[0]*2)/2;pad.z=Math.round(c[2]*2)/2;pad.w=a1-a0;pad.d=b1-b0;pad.rot=o.rot||0;pad.y=0}
function padOn(o,r,h,ov){if(o.pad&&obj(o.pad))return;const LU=lineup(o,r)||[o];const pad={id:uid(),type:'pad',name:'Pad '+(r.objs.filter(x=>x.type==='pad').length+1),w:1,d:1,h:h||4,y:0,x:o.x,z:o.z,rot:o.rot||0,v:0,a:'',cond:'auto',ov:ov!=null?ov:4};
 LU.forEach(m=>{m.pad=pad.id;if(m.y<pad.h-.01&&m.y<1){const dy=pad.h-m.y;m.y+=dy;if(m.handle!=null&&m.handle!=='')m.handle=+m.handle+dy}});r.objs.unshift(pad);padFit(pad,r)}
function padOff(pad,r){padMembers(pad,r).forEach(m=>{if(Math.abs(m.y-(pad.y+pad.h))<.5){m.y=pad.y;if(m.handle!=null&&m.handle!=='')m.handle=+m.handle-pad.h}delete m.pad});r.objs=r.objs.filter(x=>x!==pad)}
function padRaise(pad,r,oldTop){const nt=pad.y+pad.h;padMembers(pad,r).forEach(m=>{if(Math.abs(m.y-oldTop)<.5){const dy=nt-m.y;m.y=nt;if(m.handle!=null&&m.handle!=='')m.handle=+m.handle+dy}})}
/* ---------- lineups: sections 1, 2, 3 side by side ---------- */
function lineup(o,r){if(!o||!o.lu)return null;const L=r.objs.filter(p=>p.lu===o.lu).sort((a,b)=>(a.sec||0)-(b.sec||0));return L.length>1?L:null}
function relay(anchor,r){const L=lineup(anchor,r);if(!L)return;const X=axes(anchor),back=vS([anchor.x,0,anchor.z],vM(X.F,anchor.d/2));let cum=[],s=0;L.forEach(m=>{cum.push(s+m.w/2);s+=m.w});const k=L.indexOf(anchor);
 L.forEach((m,i)=>{if(m===anchor)return;const c=vA(vA(back,vM(X.F,m.d/2)),vM(X.Rt,cum[i]-cum[k]));m.x=Math.round(c[0]*2)/2;m.z=Math.round(c[2]*2)/2;m.rot=anchor.rot||0})}
function renumber(lu,r){const L=r.objs.filter(p=>p.lu===lu).sort((a,b)=>(a.sec||0)-(b.sec||0));if(L.length<2){L.forEach(m=>{delete m.lu;delete m.sec});return}L.forEach((m,i)=>m.sec=i+1)}
function joinTo(o,t,r){const lu=o.lu||uid();if(!o.lu){o.lu=lu;o.sec=1}const L=r.objs.filter(p=>p.lu===lu);t.lu=lu;t.sec=Math.max(...L.map(p=>p.sec||1))+1;t.rot=o.rot||0;relay(o,r);
 const pads=new Set(lineup(o,r).map(m=>m.pad).filter(Boolean));if(pads.size){const pid=[...pads][0],pad=obj(pid);if(pad){if(!t.pad){t.pad=pid;if(t.y<1){const dy=pad.y+pad.h-t.y;t.y+=dy;if(t.handle!=null&&t.handle!=='')t.handle=+t.handle+dy}}padFit(pad,r)}}}
function wsLU(L,D){const B=L.map(p=>wsBox(p,D));return{x0:Math.min(...B.map(b=>b.x0)),x1:Math.max(...B.map(b=>b.x1)),z0:Math.min(...B.map(b=>b.z0)),z1:Math.max(...B.map(b=>b.z1)),y0:0,y1:Math.max(...B.map(b=>b.y1)),W:L.reduce((a,p)=>a+p.w,0),H:Math.max(...B.map(b=>b.H)),depth:D}}
function handleChk(o,add){if(o.handle!=null&&o.handle!==''&&+o.handle>79)add('bad',o,'240.24(A), 404.8(A)','Highest handle is '+ftin(+o.handle)+' above the floor. Keep it at 6\'-7" or lower.',{meas:+o.handle,req:79});else if(o.handle!=null&&o.handle!=='')add('ok',o,'240.24(A), 404.8(A)','Highest handle '+ftin(+o.handle)+' is at or under 6\'-7".')}
/* move what goes with o (other sections, its pad) after o moved by dx,dz or turned */
function follow(o,r,dx,dz,turned){if(o.type==='pad'){padMembers(o,r).forEach(m=>{m.x+=dx;m.z+=dz});const seen=new Set();padMembers(o,r).forEach(m=>{const L=lineup(m,r);if(L)L.forEach(x=>{if(!x.pad&&!seen.has(x.id)){x.x+=dx;x.z+=dz;seen.add(x.id)}})});return}
 const L=lineup(o,r);if(L){if(turned)relay(o,r);else L.forEach(m=>{if(m!==o){m.x+=dx;m.z+=dz}})}
 const pads=new Set((L||[o]).map(m=>m.pad).filter(Boolean));pads.forEach(id=>{const p=obj(id);if(p)padFit(p,r)})}
let KD={face:'top',n:'4',size:'3/4"',t:'EMT',cc:'',rows:'1',ph:'4"',po:'4"',lay:{mode:'locknut',gap:.25,strut:'free',align:'center'}};
function defCC(size){const od=OD[size]||1;return Math.ceil((od*1.25+.75)*4)/4}
function groupCard(o,r){const T=TYPES[o.type];if(T.struct||T.foreign||T.pad)return '';const cc=KD.cc||IN(defCC(KD.size))+'"';
 return '<h3>Conduits on it</h3>'+faceHtml(o,r)+(faceEntries(o,r).length?'<div class="r3row"><button data-r3a="fprint">Print the conduit layout</button></div>':'')+
  '<div class="r3card"><b>Add a group of conduits</b><p class="sub">Several conduits out of one face, run together side by side. Bends stay even (concentric where they turn in line).</p>'+
  '<div class="r3row">'+fld('Out of the',sel('k.face',KD.face,FACES))+fld('How many',tin('k.n',KD.n))+fld('Rows',sel('k.rows',KD.rows,[['1','1 row'],['2','2 rows'],['3','3 rows']]))+'</div>'+
  '<div class="r3row">'+fld('Size',sel('k.size',KD.size,SIZES.map(s=>[s,s])))+fld('Type',sel('k.t',KD.t,Object.keys(CT).map(k=>[k,CT[k].n])))+'</div>'+layFields('k',KD.lay,cc)+
  '<div class="r3row"><button data-r3a="gmake" class="on">Make the group and draw it</button></div></div>'}
function padCard(o,r){const T=TYPES[o.type];if(T.struct||T.foreign)return '';if(T.pad){const M=padMembers(o,r);return '<p class="sub">Concrete pad '+ftin(o.w)+' × '+ftin(o.d)+', '+IN(o.h)+'" high'+(M.length?', under '+M.map(m=>e(m.name||TYPES[m.type].n)).join(', '):'')+'. Change Height to raise what sits on it. Edge past the equipment: '+IN(o.ov!=null?o.ov:4)+'".</p>'+(M.length?'<div class="r3row">'+fld('Edge past equipment',tin('o.ov',IN(o.ov!=null?o.ov:4)+'"'))+'</div>':'')}
 if(o.pad&&obj(o.pad))return '<div class="r3row"><span class="sub" style="align-self:center">On '+e(obj(o.pad).name||'a pad')+' ('+IN(obj(o.pad).h)+'" high).</span><button data-r3a="padoff">Take off the pad</button></div>';
 return '<div class="r3card"><b>Housekeeping pad</b><div class="r3row">'+fld('Pad height',sel('k.ph',KD.ph,[['3.5"','3-1/2"'],['4"','4"'],['6"','6"'],['8"','8"']]))+fld('Edge past equipment',sel('k.po',KD.po,[['3"','3"'],['4"','4"'],['6"','6"']]))+'</div><div class="r3row"><button data-r3a="padon">Put it on a pad</button></div><p class="sub">Floor-standing gear goes up by the pad height. A wall-hung panel stays where it is. Against a wall the pad stops at the wall.</p></div>'}
function luCard(o,r){const T=TYPES[o.type];if(!T.live)return '';const L=lineup(o,r);
 return '<div class="r3card"><b>Sections</b>'+(L?'<p class="sub">Section '+o.sec+' of '+L.length+': '+L.map(m=>e(m.name||TYPES[m.type].n)).join(' + ')+' ('+ftin(L.reduce((a,m)=>a+m.w,0))+' wide). They move together and the working space is checked as one.</p>':'<p class="sub">Join panels or switchboard sections that stand side by side so they count as one lineup for working space.</p>')+
  '<div class="r3row"><button data-r3a="join">Join a section on the right</button>'+(L?'<button data-r3a="unjoin">Take this one out</button>':'')+'</div></div>'}
function concrete(r){const P=r.objs.filter(o=>o.type==='pad');if(!P.length)return null;const ci=P.reduce((a,p)=>a+p.w*p.d*p.h,0);return{n:P.length,cy:Math.ceil(ci/46656*4-1e-9)/4}}
function objEdited(o,f,old,r){if(o.type==='pad'){if(f==='h')padRaise(o,r,o.y+old);else if(f==='y')padRaise(o,r,old+o.h);else if(f==='ov')padFit(o,r);else if(f==='x'||f==='z')follow(o,r,f==='x'?o.x-old:0,f==='z'?o.z-old:0,false);return}
 if(f==='x'||f==='z')follow(o,r,f==='x'?o.x-old:0,f==='z'?o.z-old:0,false);
 if(f==='w'||f==='d'){if(lineup(o,r))relay(o,r);if(o.pad&&obj(o.pad))padFit(obj(o.pad),r)}}
function objGone(o,r){if(o.type==='pad'){padOff(o,r);return}r.banks=banks(r).filter(k=>k.a!==o.id);banks(r).forEach(k=>{if(k.b===o.id)k.b=null});
 if(o.lu){const lu=o.lu;delete o.lu;delete o.sec;renumber(lu,r)}if(o.pad){const p=obj(o.pad);delete o.pad;if(p)padFit(p,r)}}
function selBk(){const s=room().runs.find(x=>x.id===SEL);return s&&s.bk}
function sideExtra(r){let h=penCard();if(TOOL==='run'&&PICK&&obj(PICK))h+='<div class="r3card"><b>New conduit run from '+e(obj(PICK).name||'here')+'</b><p class="sub">Tap the panel or box it goes to for an automatic run (up, across, down). Or draw it yourself in 3D.</p><div class="r3row"><button data-r3a="pennew" class="on">Draw it in 3D</button></div></div>';
 if(TOOL!=='pen'&&SIDE==='sel'){const run=r.runs.find(x=>x.id===SEL),bk=bankOf(run,r);if(bk){const M=members(bk,r),A=obj(bk.a),B=obj(bk.b);
  h+='<div class="r3card"><b>Group of '+M.length+' out of the '+(FACES.find(f=>f[0]===bk.face)||['','top'])[1].toLowerCase()+' of '+e(A?A.name||TYPES[A.type].n:'?')+'</b><p class="sub">'+(B?'Lands on '+e(B.name||TYPES[B.type].n)+'.':'Open end.')+(bk.lay?'':' They run side by side '+IN(bk.cc)+'" on center.')+'</p>'+(A?layText(bk,A,M):'')+
   '<div class="r3row">'+fld('Out of the',sel('g.face',bk.face,FACES))+fld('Rows',sel('g.rows',String(bk.rows||1),[['1','1 row'],['2','2 rows'],['3','3 rows']]))+'</div>'+layFields('g',bk.lay||{mode:'custom'},IN(bk.cc)+'"')+
   '<div class="r3row">'+fld('Size (all)',sel('g.size',(M[0]||{}).size||'3/4"',SIZES.map(s=>[s,s])))+fld('Type (all)',sel('g.t',(M[0]||{}).t||'EMT',Object.keys(CT).map(k=>[k,CT[k].n])))+fld('Shift along the face',tin('g.sh',IN(bk.sh||0)+'"'))+'</div>'+
   '<div class="r3row"><button data-r3a="gpen" class="on">Draw the group in 3D</button><button data-r3a="gdel">Remove the group</button></div></div>'}}
 return h}

function pathAt(g,s){let acc=0;const last=g.pl[g.pl.length-1];for(const sg of g.pl){const L=Math.hypot(sg[1][0]-sg[0][0],sg[1][1]-sg[0][1],sg[1][2]-sg[0][2]);if(acc+L>=s||sg===last){const t=L?Math.max(0,Math.min(1,(s-acc)/L)):0;return{p:[sg[0][0]+(sg[1][0]-sg[0][0])*t,sg[0][1]+(sg[1][1]-sg[0][1])*t,sg[0][2]+(sg[1][2]-sg[0][2])*t],d:L?[(sg[1][0]-sg[0][0])/L,(sg[1][1]-sg[0][1])/L,(sg[1][2]-sg[0][2])/L]:[1,0,0]}}acc+=L}return null}
/* what a hanger rod reaches: the ceiling, or the bottom of a beam above */
function ceilAt(x,z,y,r){let c=r.h;r.objs.forEach(o=>{if(o.type!=='beam')return;const b=bb(o);if(x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1&&b.y0>=y-.1&&b.y0<c)c=b.y0});return c}
/* supports: within 12" of each end, then evenly no more than the allowed spacing */
function autoSup(run,g,t){const L=g.len,mx=supMax(run),a=Math.min(12,L/2),b=Math.max(a,L-12),n=Math.ceil((b-a)/mx-1e-9),out=[];for(let k=0;k<=n;k++)out.push(n?a+(b-a)*k/n:a);run.sup=out.map(s=>({id:uid(),s:Math.round(s),t}))}
function supCheck(run,g,o,add){const t=run.t||'EMT',C=CT[t]||CT.EMT,L=g.len,mx=supMax(run),flex=!!C.flex,E=flex?12:36,S=(run.sup||[]).map(s=>+s.s||0).sort((a,b)=>a-b),at=x=>{const q=pathAt(g,x);return q?q.p.map(v=>Math.round(v*100)/100):null},thr=t==='RMC'||t==='IMC'||t==='EMT';
 /* flex exceptions: up to 3/4/5 ft at a terminal where flexibility is needed (Ex. 2), up to 6 ft to a light fixture in an accessible ceiling (Ex. 3) */
 const fFree=()=>{const i=SIZES.indexOf(run.size||'3/4"');return i<=3?36:i<=5?48:60};
 if(!S.length){if(flex&&L<=fFree()+.5){add('chk',o,C.sa+'(A) Ex. 2','No supports, '+ftin(L)+' long. Flex up to '+ftin(fFree())+' may be unsupported at a terminal where flexibility is needed. Check that applies here.',{loc:at(L/2),meas:IN(L),req:IN(fFree()),fix:'Add straps within 12" of each end and every 4\'-6", or confirm the exception.'});return}
  if(flex&&L<=72.5){add('chk',o,C.sa+'(A) Ex. 3','No supports, '+ftin(L)+' long. A whip up to 6 ft from the last support to a light fixture in an accessible ceiling is allowed. Check that applies here.',{loc:at(L/2),meas:IN(L),req:72,fix:'Add straps within 12" of each end and every 4\'-6", or confirm it is a fixture whip.'});return}
  add(L>72?'bad':'chk',o,C.sa,'No supports yet. Open the run and tap Place supports (within '+ftin(E)+' of each end, then every '+ftin(mx)+' or closer).',{loc:at(L/2),meas:'none',req:'within '+ftin(E)+' of each end, every '+ftin(mx),fix:'Tap Place straps, Place strut trapezes or Place rod hangers on the run.'});return}
 const bad=[],soft=[];let loc=null,meas=null,req=null;const hit=(arr,txt,p,m,q)=>{arr.push(txt);if(!loc||arr===bad){loc=p;meas=m;req=q}};
 if(S[0]>E+.5)hit(thr&&S[0]<=60.5?soft:bad,'the first one is '+ftin(S[0])+' from the start'+(thr&&S[0]<=60.5?' (5 ft is allowed where framing does not permit 3 ft)':''),at(S[0]/2),IN(S[0]),E);
 if(L-S[S.length-1]>E+.5){const d=L-S[S.length-1];hit(thr&&d<=60.5?soft:bad,'the last one is '+ftin(d)+' from the end'+(thr&&d<=60.5?' (5 ft is allowed where framing does not permit 3 ft)':''),at(L-d/2),IN(d),E)}
 const tbl=(t==='RMC'||t==='IMC')?[120,120,144,168,168,192,192,240,240,240][Math.max(0,SIZES.indexOf(run.size||'3/4"'))]:mx;
 for(let i=1;i<S.length;i++){const d=S[i]-S[i-1];if(d>mx+.5){hit(d<=tbl+.5?soft:bad,'two are '+ftin(d)+' apart'+(d<=tbl+.5?' (allowed on straight runs with threaded couplings, Table '+(t==='IMC'?'342':'344')+'.30(B)(2))':''),at((S[i]+S[i-1])/2),IN(d),d<=tbl+.5?IN(tbl):mx);if(!(d<=tbl+.5))break}}
 if(bad.length)add('bad',o,C.sa,'Supports: '+bad.join(', ')+'. Needed: within '+ftin(E)+' of each end and no more than '+ftin(mx)+' apart.',{loc,meas,req,fix:'Add a support at the spot shown, or move one closer.'});
 else if(soft.length)add('chk',o,C.sa,'Supports: '+soft.join(', ')+'. Check the exception applies.',{loc,meas,req,fix:'Move the support within '+ftin(E)+', or confirm the exception with your inspector.'});
 else add('ok',o,C.sa,S.length+' support'+(S.length===1?'':'s')+', within '+ftin(E)+' of each end and no more than '+ftin(mx)+' apart.',{meas:IN(Math.max(S[0],L-S[S.length-1])),req:E})}
/* path drawing: a tap near a wall puts the run tight to that wall */
function hugWall(x,z,off,r){let best=null;edges(r).forEach(E=>{const s=(x-E.ax)*E.ux+(z-E.az)*E.uz;if(s<-1||s>E.len+1)return;const d=(x-E.ax)*E.nx+(z-E.az)*E.nz;if(d<-12||d>8)return;if(!best||Math.abs(d)<Math.abs(best.d))best={E,d}});if(!best)return[x,z];const k=off-best.d;return[Math.round((x+best.E.nx*k)*4)/4,Math.round((z+best.E.nz*k)*4)/4]}
function finishPath(){const r=room(),run=r.runs.find(x=>x.id===SEL);if(!run||!DRAW.length){TOOL=null;DRAW=[];tip('');scene();side();return}snap();run.pts=DRAW.map(p=>[p[0],PATHY,p[1]]);if(run.sup&&run.sup.length&&run.supt){const g=route(run,r);if(g)autoSup(run,g,run.supt)}TOOL=null;DRAW=[];tip('');save();scene();view('3d');side()}
function supMesh(g,run,s,r,grp,rad){const T=V.T,q=pathAt(g,+s.s||0);if(!q)return;const x=q.p[0],y=q.p[1],z=q.p[2],d=q.d,dv=new T.Vector3(d[0],d[1],d[2]),gray='#5c6670',add=m=>{m.userData={run:run.id,sup:s.id||1};grp.add(m);V.meshes.push(m)},t=s.t||'strap';
 const rod=(px,pz,y0)=>{const top=ceilAt(px,pz,y0,r),L=top-y0;if(L<=.5)return;const m=new T.Mesh(new T.CylinderGeometry(.19,.19,L,6),mat('#7a838c'));m.position.set(px,y0+L/2,pz);add(m)};
 if(window.psSupMesh&&psSupMesh(t,q,run,s,r,add,rad,boxMesh,mat))return;if(t==='hang'&&Math.abs(d[1])<.7){const m=boxMesh(rad*2+1,1,1.2,gray,1,false);m.position.set(x,y+rad+.5,z);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dv);add(m);rod(x,z,y+rad+1);return}
 let px=-d[2],pz=d[0];const pn=Math.hypot(px,pz);if(t==='trap'&&pn>.3){px/=pn;pz/=pn;const sy=y-rad-.82,m=boxMesh(1.625,1.625,12,'#8a9299',1,'#4b555e');m.position.set(x,sy,z);m.rotation.y=Math.atan2(px,pz);add(m);rod(x+px*5,z+pz*5,sy);rod(x-px*5,z-pz*5,sy);return}
 const m=boxMesh(rad*2+1.2,rad*2+1.2,1.4,gray,1,false);m.position.set(x,y,z);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dv);add(m)}
/* ---------- NEC 2023 helper ---------- */
/* a flush (in the wall) item is fine when its front face sits on a wall line */
function flushOK(o,r){const f=front(o),fx=o.x+f.x*o.d/2,fz=o.z+f.z*o.d/2;return edges(r).concat(wallFaces(r)).some(E=>{const L=E.len||Math.hypot(E.bx-E.ax,E.bz-E.az);const s2=(fx-E.ax)*E.ux+(fz-E.az)*E.uz;if(s2<-.5||s2>L+.5)return false;return Math.hypot(E.ax+E.ux*s2-fx,E.az+E.uz*s2-fz)<1})}
function check(r){const out=[];const add=(st,o,art,t,x)=>out.push(Object.assign({st,id:o&&o.id,name:o?(o.name||TYPES[o.type].n):'',art,t},x||{}));
 r.objs.forEach(o=>{const T=TYPES[o.type];if(!T)return;const b=bb(o);
  if(!T.struct&&!(o.fl&&flushOK(o,r))&&(!boxIn(b,r)||b.y1>r.h+.5))add('bad',o,'—','Sits outside the room or goes through a wall or the ceiling. Move it inside.');
  if(!T.struct)blockers(o,r).forEach(p=>add('bad',o,'—','Runs into "'+(p.name||TYPES[p.type].n)+'". Move it clear of the '+(p.type==='beam'?'beam':p.type==='wall'?'wall':'column')+'.'));
  if(T.live&&(+o.v>0)){const LU=lineup(o,r);if(LU&&LU[0]!==o){add('info',o,'110.26','Section '+o.sec+' of the lineup with "'+(LU[0].name||'Section 1')+'": working space is checked once for the whole lineup.');handleChk(o,add);return}const cd=LU?LU.map(p=>condOf(p,r)).sort((a,b)=>b.c-a.c)[0]:condOf(o,r),D=LU?Math.max(...LU.map(p=>depthFor(+p.v||0,condOf(p,r).c))):depthFor(+o.v,cd.c),ws=LU?wsLU(LU,D):wsBox(o,D);
   add('info',o,'110.26(A)(1)',(LU?'Lineup of '+LU.length+' sections, '+ftin(ws.W)+' wide. ':'')+'Condition '+cd.c+' ('+cd.why+'), '+(+o.v)+'V to ground: needs '+ftin(D)+' clear in front.');
   if(!boxIn(ws,r)){const wf=front(o),wd=rayWall(o.x+wf.x*o.d/2,o.z+wf.z*o.d/2,wf.x,wf.z,r);add('bad',o,'110.26(A)(1)',wd<D-.5?'Not enough room in front: '+ftin(D)+' deep is needed, the wall is '+ftin(wd)+' away.':'The working space ('+ftin(ws.W)+' wide, '+ftin(D)+' deep) runs into a wall at the side. Move it or turn it.')}
   else if(cd.c===3&&cd.clear<D-.5)add('bad',o,'110.26(A)(1)','Only '+ftin(cd.clear)+' to the equipment across from it. '+ftin(D)+' is needed (Condition 3).');
   else add('ok',o,'110.26(A)(1)','Depth '+ftin(D)+' is clear.');
   if(ws.y1>r.h+.5)add('bad',o,'110.26(A)(3)','Ceiling is lower than the '+ftin(ws.H)+' working space height.');
   const inws=r.objs.filter(p=>p.id!==o.id&&!(LU&&LU.includes(p))&&hit(ws,bb(p)));
   inws.forEach(p=>{if(p.type==='pad'){add('chk',o,'110.26(A)','The edge of "'+(p.name||'pad')+'" reaches into the working space. A small pad edge is common; check it with your inspector, or measure the working space from the pad top.');return}if(cd.c===3&&cd.p&&p.id===cd.p.id&&cd.clear>=D-.5)return;add('bad',o,'110.26(A)','"'+(p.name||TYPES[p.type].n)+'"'+(p.type==='beam'?' (beam, bottom at '+ftin(p.y)+')':p.type==='col'?' (column)':'')+' is inside the working space ('+ftin(ws.W)+' wide, '+ftin(ws.H)+' high, '+ftin(D)+' deep).'+(p.type==='beam'?' It must be clear up to '+ftin(ws.H)+'.':''))});
   if(!inws.filter(p=>p.type!=='pad').length)add('ok',o,'110.26(A)(2)','Width '+ftin(ws.W)+' and height '+ftin(ws.H)+' are clear.');
   if(o.handle!=null&&o.handle!==''&&+o.handle>79)add('bad',o,'240.24(A), 404.8(A)','Highest handle is '+ftin(+o.handle)+' above the floor. Keep it at 6\'-7" or lower.',{meas:+o.handle,req:79});
   else if(o.handle!=null&&o.handle!=='')add('ok',o,'240.24(A), 404.8(A)','Highest handle '+ftin(+o.handle)+' is at or under 6\'-7".');
   const A=+o.a||0,AL=LU?Math.max(...LU.map(p=>+p.a||0)):A,WL=LU?ws.W:o.w;
   if(o.pid&&typeof pnDemand==='function'){const pn=(PM.panels||[]).find(p=>p.id===o.pid);if(pn){let D=null;try{D=pnDemand(pn)}catch(err){}if(D&&D.tot>0){const fa=D.famps;add(A&&fa>A?'bad':A?'ok':'info',o,'220.40, 408.30','Calculated load from panel schedule "'+(pn.name||'Panel')+'": '+Math.round(fa)+'A (demand, plus 25% of continuous loads)'+(A?(fa>A?', more than the '+A+'A rating.':', within the '+A+'A rating.'):'. Type the amps to compare.'))}}}
   if(AL>=1200&&WL>72){const n=r.doors.length;add(n>=2?'chk':'bad',o,'110.26(C)(2)',n>=2?'1200A or more and over 6 ft wide: check there is an entrance at each end of the working space (24" wide, 6\'-6" high), or a clear exit.':'1200A or more and over 6 ft wide: needs an entrance at each end of the working space. This room has '+n+' door'+(n===1?'':'s')+'.')}
   if(AL>=800){r.doors.forEach(d=>{const dp=doorPt(d,r),dist=Math.max(0,Math.max(ws.x0-dp.x,dp.x-ws.x1,0)**2+Math.max(ws.z0-dp.z,dp.z-ws.z1,0)**2)**.5;if(dist<=300){if(d.swing!=='out'||!d.panic)add('bad',o,'110.26(C)(3)','Door '+(r.doors.indexOf(d)+1)+' is within 25 ft of the working space of '+AL+'A equipment: it must swing out and have listed panic hardware.');else add('ok',o,'110.26(C)(3)','Door '+(r.doors.indexOf(d)+1)+' swings out with panic hardware.')}})}
   if(T.ded){const top=Math.min(r.h,o.y+o.h+72),z={x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y0:0,y1:top};const f=r.objs.filter(p=>p.id!==o.id&&TYPES[p.type]&&TYPES[p.type].foreign&&hit(z,bb(p)));
    f.forEach(p=>add('bad',o,'110.26(E)(1)','"'+(p.name||TYPES[p.type].n)+'" (not electrical) is in the dedicated space above the equipment (up to 6 ft above it).'));
    r.objs.filter(p=>p.type==='beam'&&hit(z,bb(p))).forEach(p=>add('chk',o,'110.26(E)(1)(a)','"'+(p.name||'Beam')+'" is above it. The dedicated space stops at the structural ceiling, so a beam is usually fine. Check nothing foreign runs along it.'));if(!f.length)add('ok',o,'110.26(E)(1)','Dedicated space above is free of pipes and ducts.')}
  }});
 faceCheck(r,add);
 r.runs.forEach((run,i)=>{const g=route(run,r);if(!g)return;const nm='Run '+(i+1)+' ('+(run.size||'3/4"')+' '+(run.t||'EMT')+')',o={id:run.id,name:nm,type:'jbox'};const deg=Math.round(g.degs.reduce((a,b)=>a+b,0)+(+run.xb||0));
  (window.psSecDeg?psSecDeg(run,g,deg):[{deg,lab:''}]).forEach(S=>{const deg=S.deg,L=S.lab||'';add(deg>360?'bad':'ok',o,CT[run.t||'EMT'].art,L+(deg>360?deg+'° of bends: more than 360° between pull points. Add a pull box.':deg+'° of bends (360° or less between pull points).'),{meas:deg+'°',req:'360° or less',unit:''})});
  {const C=CT[run.t||'EMT'],mn=((run.t||'EMT')==='PVC'||C.flex?OTH_R:STD_R)[run.size||'3/4"']||4,fm=bendMode(run)==='field';if(g.bends){const lo=Math.min(...g.rads);if(fm&&radOf(run)<mn-.05)add('bad',o,C.ba,'Bend radius '+IN(radOf(run))+'" is under the '+mn+'" minimum for '+(run.size||'3/4"')+' (Chapter 9, Table 2).',{meas:IN(radOf(run)),req:mn});else if(g.tight)add('chk',o,C.ba,'Bends are too close together for a '+IN(radOf(run))+'" radius (tightest drawn is '+IN(lo)+'"). Leave more straight between them.');else add('ok',o,C.ba,'Bend radius '+IN(radOf(run))+'", '+(fm?'bent in the field':'factory elbows')+'.')}}
  supCheck(run,g,o,add);if(window.psCeil)try{psCeil.check(r,run,g,o,add)}catch(x){}
  r.objs.filter(p=>TYPES[p.type]&&TYPES[p.type].struct).forEach(p=>{const B=bb(p);let thru=false;for(let i=1;i<g.pts.length&&!thru;i++){const a=g.pts[i-1],c=g.pts[i],n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2])/2);for(let k=0;k<=n;k++){const t=n?k/n:0,x=a[0]+(c[0]-a[0])*t,y=a[1]+(c[1]-a[1])*t,z=a[2]+(c[2]-a[2])*t;if(x>B.x0+.1&&x<B.x1-.1&&y>B.y0+.1&&y<B.y1-.1&&z>B.z0+.1&&z<B.z1-.1){thru=true;break}}}
   if(thru)add('chk',o,p.type==='wall'?'300.21':'—',p.type==='wall'?'Goes through "'+(p.name||'Wall')+'". Sleeve or core it, and firestop it if the wall is fire rated.':'Goes through "'+(p.name||TYPES[p.type].n)+'". Change the run height or draw a path around it, or get an OK to core or sleeve it.')});
  const W=(run.wires||[]).filter(w=>+w.n>0&&FC_THHN[w.s]);const FT=(run.t||'EMT')==='EMT'?FC_EMT:(window.psFillT||{})[run.t||'EMT'];if(W.length&&FT){const n=W.reduce((t,w)=>t+(+w.n),0),A=W.reduce((t,w)=>t+(+w.n)*FC_THHN[w.s],0),pct=n===1?53:n===2?31:40,c=FT.find(x=>x[0]===(run.size||'3/4"'));if(c){const f=A/c[1]*100;add(f<=pct+1e-6?'ok':'bad',o,'Ch. 9 Table 1','Fill '+f.toFixed(1)+'% of '+pct+'% allowed ('+n+' THHN).',{meas:f.toFixed(1)+'%',req:pct+'% or less'})}}
  const vd=runVD(run,r,g);if(vd)add(vd.pct>3?'chk':'ok',o,'210.19(A), 215.2(A) notes','Voltage drop '+vd.pct.toFixed(1)+'% ('+vd.vd.toFixed(1)+'V) at '+Math.round(vd.I)+'A over '+ftin(g.len)+' of #'+vd.s+' copper'+(vd.from?' (load: '+vd.from+')':'')+(vd.pct>3?'. Over the 3% the code recommends. Consider a bigger wire.':'.'));
  else if((run.wires||[]).length)add('info',o,'210.19(A), 215.2(A) notes','Type the load amps (or link the panel at either end to its schedule) to check voltage drop.')});
 return window.psRules?psRules.enrich(out,r):out}
function runVD(run,r,g){if(typeof fcVD!=='function'||typeof FC_CM==='undefined')return null;const W=(run.wires||[]).filter(w=>+w.n>0&&FC_CM[w.s]);if(!W.length)return null;
 const s=W.map(w=>w.s).sort((a,b)=>FC_CM[b]-FC_CM[a])[0];let I=+run.amps||0,V=+run.vv||0,ph=run.ph||'',from='';
 const pn=[run.b,run.a].map(id=>r.objs.find(o=>o.id===id)).map(o=>o&&o.pid&&(PM.panels||[]).find(p=>p.id===o.pid)).find(Boolean);
 if(pn){let pv=null;try{pv=pnV(pn)}catch(err){}if(pv){if(!I){try{I=pnDemand(pn).famps;from=(pn.name||'panel')+' demand load'}catch(err){}}if(!V)V=pv[3];if(!ph)ph=String(pv[2])}}
 if(!I||!V)return null;const x=fcVD({vi:I,vl:g.len/12,vv:V,vs:s,vp:1,vm:'cu',vph:ph==='3'?'3':'1'});return x?Object.assign(x,{I,s,from}):null}
function doorGeo(d,r){const dw=+d.w||36,at=(+d.at||0)+dw/2;if(r.pts&&d.e!=null){const E=edges(r)[(+d.e||0)%r.pts.length];return{x:E.ax+E.ux*at,z:E.az+E.uz*at,ux:E.ux,uz:E.uz,ox:-E.nx,oz:-E.nz}}
 return d.wall==='N'?{x:at,z:0,ux:1,uz:0,ox:0,oz:-1}:d.wall==='S'?{x:at,z:r.l,ux:1,uz:0,ox:0,oz:1}:d.wall==='W'?{x:0,z:at,ux:0,uz:1,ox:-1,oz:0}:{x:r.w,z:at,ux:0,uz:1,ox:1,oz:0}}
function doorPt(d,r){const q=doorGeo(d,r);return{x:q.x,z:q.z}}
function status(r){const c=check(r);return{bad:c.filter(x=>x.st==='bad').length,chk:c.filter(x=>x.st==='chk').length,ok:c.filter(x=>x.st==='ok').length}}
/* ---------- material list (exact, no extra) ---------- */
function mats(r){const M={},eq={},G={sft:0,rod:0,an:0,bc:0,nut:0,wa:0};r.runs.forEach(run=>{const g=route(run,r);if(!g)return;const size=run.size||'3/4"',k=size+' '+(run.t||'EMT'),m=M[k]||(M[k]={k,size,t:run.t||'EMT',ft:0,el:{},cp:0,cn:0,st:0,hg:0,tz:0,runs:0});const ft=g.len/12;m.ft+=ft;m.runs++;const sticks=Math.ceil(ft/10-1e-9);m.cp+=(CT[run.t]||{}).flex?0:Math.max(0,sticks-1);const nE=2;if((CT[run.t]||{}).flex){const n9=(run.ca==='90'?1:0)+(run.cb==='90'?1:0),n4=(run.ca==='45'?1:0)+(run.cb==='45'?1:0);m.c90=(m.c90||0)+n9;m.c45=(m.c45||0)+n4;m.cn+=nE-n9-n4}else{const nc=(run.t||'EMT')==='EMT'?(run.ca==='comp'?1:0)+(run.cb==='comp'?1:0):0;m.cc=(m.cc||0)+nc;m.cn+=nE-nc}
  if(bendMode(run)==='elbow')g.degs.forEach((d,i)=>{if(window.psFitAt&&psFitAt(run,i))return;const a=[90,45,30,22.5,15].find(x=>Math.abs(d-x)<=2);if(!a){if(d>=2){const kk=Math.round(d)+'° bend (no stock elbow: bend in field)';m.el[kk]=(m.el[kk]||0)+1}return}const kk=a+'° elbow'+(Math.abs(g.rads[i]-stdR(run))>.25?', '+IN(g.rads[i])+'" radius':'');m.el[kk]=(m.el[kk]||0)+1;m.cp++});
  const rad=(OD[size]||1)/2;(run.sup||[]).forEach(s=>{const q=pathAt(g,+s.s||0);if(!q)return;const t=s.t||'strap',flat=Math.abs(q.d[1])<.7;if(window.psSupX&&psSupX(t,m,G,q,run,r,rad))return;if(t==='rack'){m.tz++;return}if(t==='strap'||!flat){m.st++;return}const y0=t==='hang'?q.p[1]+rad+1:q.p[1]-rad-.82,n=t==='hang'?1:2;let top=r.h;
   if(t==='hang')top=ceilAt(q.p[0],q.p[2],y0,r);else{const px=-q.d[2],pz=q.d[0],pn=Math.hypot(px,pz)||1;top=Math.min(ceilAt(q.p[0]+px/pn*5,q.p[2]+pz/pn*5,y0,r),ceilAt(q.p[0]-px/pn*5,q.p[2]-pz/pn*5,y0,r))}
   G.rod+=n*Math.max(0,top-y0);if(top<r.h-.1)G.bc+=n;else G.an+=n;if(t==='hang'){m.hg++;G.nut+=2}else{m.tz++;G.sft+=1;G.nut+=4;G.wa+=4}})});
 r.objs.forEach(o=>{if(TYPES[o.type].rack&&window.psRackX&&psRackX(o,r,G))return;if(TYPES[o.type].rack){const n=Math.max(1,+o.tiers||1),y0=o.y-(n-1)*(+o.tsp||12),top=ceilAt(o.x,o.z,y0,r);G.sft+=o.w*n/12;G.rod+=2*Math.max(0,top-y0);if(top<r.h-.1)G.bc+=2;else G.an+=2;G.nut+=4*n;G.wa+=4*n;return}if(TYPES[o.type].foreign||TYPES[o.type].struct||TYPES[o.type].pad||TYPES[o.type].pen)return;const k=(o.name||TYPES[o.type].n)+'|'+o.type;eq[k]=(eq[k]||0)+1});
 const rows=[];Object.keys(eq).forEach(k=>{const [n,t]=k.split('|');rows.push(['Equipment',eq[k],'EA',n+(t!=='other'&&n!==TYPES[t].n?' ('+TYPES[t].n+')':'')])});
 Object.values(M).forEach(m=>{const t=CT[m.t].n;rows.push(['Conduit',Math.ceil(m.ft-1e-9),'FT',m.size+' '+t]);Object.keys(m.el).forEach(a=>rows.push(['Conduit',m.el[a],'EA',m.size+' '+t+' '+a]));if(m.cp)rows.push(['Conduit',m.cp,'EA',m.size+' '+t+' coupling']);if(CT[m.t].flex){if(m.cn)rows.push(['Conduit',m.cn,'EA',m.size+' '+t+' straight connector']);if(m.c45)rows.push(['Conduit',m.c45,'EA',m.size+' '+t+' 45° connector']);if(m.c90)rows.push(['Conduit',m.c90,'EA',m.size+' '+t+' 90° connector'])}else{if(m.cn)rows.push(['Conduit',m.cn,'EA',m.size+' '+t+(m.t==='PVC'?' male adapter':(m.t==='RMC'||m.t==='IMC')?' locknut + bushing':' connector')]);if(m.cc)rows.push(['Conduit',m.cc,'EA',m.size+' '+t+' compression connector'])}
  if(m.st)rows.push(['Supports',m.st,'EA',m.size+' '+(m.t==='PVC'?'PVC strap':'one-hole strap')]);if(m.hg)rows.push(['Supports',m.hg,'EA',m.size+' conduit hanger for 3/8" rod']);if(m.tz)rows.push(['Supports',m.tz,'EA',m.size+' strut strap for 1-5/8" strut']);if(m.xs)Object.keys(m.xs).forEach(d=>rows.push(['Supports',m.xs[d],'EA',m.size+' '+d]))});
 if(G.sft)rows.push(['Supports',Math.ceil(G.sft),'FT','1-5/8" strut']);if(G.rod)rows.push(['Supports',Math.ceil(G.rod/12-1e-9),'FT','3/8" all-thread rod']);if(G.an)rows.push(['Supports',G.an,'EA','3/8" ceiling anchor']);if(G.bc)rows.push(['Supports',G.bc,'EA','3/8" beam clamp']);if(G.nut)rows.push(['Supports',G.nut,'EA','3/8" hex nut']);if(G.wa)rows.push(['Supports',G.wa,'EA','3/8" flat washer']);
 {const c=concrete(r);if(c)rows.push(['Concrete',c.cy,'CY','Concrete for housekeeping pads ('+c.n+')'])}
 if(window.psMatX)psMatX(r,rows,G);return rows}
/* ---------- list page inside Project ---------- */
window.r3Html=function(){const L=rooms();let h='<div class="card"><div class="pmhead"><h2>3D room layout</h2><span class="sp"></span><button data-r3="new" class="on">+ New room</button></div><p class="sub" style="margin:4px 0 10px">Lay out an electrical room to scale in 3D: panels, switchboards, transformers, boxes and conduit. It checks working space and other NEC 2023 rules as a helper, and lists the material.</p>';
 if(!L.length)h+='<p>No rooms yet. Tap New room to start one.</p>';
 L.forEach(r=>{const s=status(r);h+='<div style="border:1px solid var(--line);border-radius:12px;padding:10px;margin:8px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="flex:1;min-width:160px">'+e(r.name)+'</b><span class="sub">'+ftin(r.w)+' × '+ftin(r.l)+(r.pts?' ('+r.pts.length+' corners)':'')+', '+ftin(r.h)+' high · '+r.objs.length+' item'+(r.objs.length===1?'':'s')+' · '+r.runs.length+' run'+(r.runs.length===1?'':'s')+'</span>'+
  '<span class="sub" style="font-weight:700;color:'+(s.bad?'#c1121f':'#2b8a3e')+'">'+(s.bad?s.bad+' to fix':'No problems found')+'</span><button data-r3="open" data-id="'+r.id+'" class="on" style="min-height:44px">Open 3D</button><button data-r3="del" data-id="'+r.id+'" style="min-height:44px">'+(DEL===r.id?'Tap again to delete':'Delete')+'</button></div>'});
 return h+'<p class="sub" style="margin-top:10px">NEC 2023 helper, not an inspection. Article numbers are for reference: check the code book and your inspector.</p></div>'};
let DEL=null;
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-r3]');if(!b)return;const a=b.dataset.r3;
 if(a==='new'){const r=newRoom('Electrical room '+(rooms().length+1));open(r.id);return}
 if(a==='open'){open(b.dataset.id);return}
 if(a==='del'){const id=b.dataset.id;if(DEL===id){PM.r3=rooms().filter(r=>r.id!==id);DEL=null;pmSave()}else{DEL=id;setTimeout(()=>{if(DEL===id){DEL=null;if(PT==='r3')pmRender()}},4000)}pmRender()}});
/* ---------- 3D view ---------- */
function open(id,raw){if(!window.THREE3){msg('3D is not available on this device.',true);return}if(!raw&&window.psFloorGo&&psFloorGo(id))return;R=id;SEL=null;UNDO=[];TOOL=null;PICK=null;SIDE='room';build();msg('')}
function close(){if(V){try{V.ro&&V.ro.disconnect();V.ren.dispose();V.ren.forceContextLoss()}catch(err){}V=null}const d=$$('r3v');if(d)d.remove();R=null;document.body.classList.remove('r3on');pmSave();if(typeof pmRender==='function'&&typeof PT!=='undefined'&&PT==='r3')pmRender()}
function build(){const old=$$('r3v');if(old)old.remove();const r=room();if(!r)return;const d=document.createElement('div');d.id='r3v';
 d.innerHTML='<div class="r3top"><button data-r3a="close">Close</button><b class="r3nm">'+e(r.name)+'</b><span class="sp"></span>'+
  '<div class="r3seg"><button data-r3a="v3d" class="on">3D</button><button data-r3a="vtop">Top</button><button data-r3a="vfront">Front</button><button data-r3a="vside">Side</button><button data-r3a="viso">Iso</button></div>'+
  '<button data-r3a="undo">Undo</button><button data-r3a="redo">Redo</button><button data-r3a="ws" class="'+(SHOWWS?'on':'')+'">Working space</button></div><div id="r3cad" class="r3cad"></div>'+
  '<div class="r3body"><div class="r3cv"><canvas id="r3c"></canvas><div id="r3lb"></div><div class="r3add"><span class="sub">Add</span>'+Object.keys(TYPES).map(k=>'<button data-r3add="'+k+'">'+e(k==='other'?'Pipe/duct':TYPES[k].n.replace('Pull or junction box','Box').replace('Column or support','Column').replace('Housekeeping pad','Pad').replace('Light fixture','Light').replace('Strut rack','Rack'))+'</button>').join('')+'<button data-r3a="run">Conduit run</button><button data-r3a="door">Door</button></div><div id="r3tip" class="r3tip"></div></div>'+
  '<div class="r3side"><div class="r3tabs"><button data-r3s="room">Room</button><button data-r3s="sel">Selected</button><button data-r3s="nec">NEC check</button><button data-r3s="mat">Material</button></div><div id="r3p"></div></div></div>';
 document.body.appendChild(d);document.body.classList.add('r3on');init3d();side()}
function init3d(){const T=window.THREE3,cv=$$('r3c'),ren=new T.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(Math.min(2,devicePixelRatio||1));if(T.SRGBColorSpace)ren.outputColorSpace=T.SRGBColorSpace;
 const sc=new T.Scene();sc.background=new T.Color('#eef1f4');const cam=new T.PerspectiveCamera(32,1,1,40000);
 sc.add(new T.HemisphereLight(0xffffff,0x8a8f96,1.6));const dl=new T.DirectionalLight(0xffffff,1.6);dl.position.set(300,600,400);sc.add(dl);
 const grp=new T.Group();sc.add(grp);V={T,ren,sc,cam,grp,yaw:-.7,pit:.6,dist:0,tgt:new T.Vector3(),meshes:[],ortho:false};
 V.vk='3d';const ro=new ResizeObserver(()=>{resize();draw3()});ro.observe(cv.parentElement);V.ro=ro;resize();view('3d');scene();pointer(cv);if(window.psCAD)psCAD.built(cv)}
function resize(){if(!V)return;const p=$$('r3c').parentElement,w=p.clientWidth,h=p.clientHeight;if(!w||!h)return;const a0=V.cam.aspect,f0=V.dist&&a0?fitDist(V.vk||'3d',a0):0;V.ren.setSize(w,h,false);/* the Add bar covers the bottom: fit the room to the part above it */const ab=Math.min(h*.4,(p.querySelector('.r3add')||{}).offsetHeight||0),vh=Math.max(1,h-ab);V.cam.aspect=w/vh;V.cam.setViewOffset(w,vh,0,0,w,h);V.cam.updateProjectionMatrix();if(f0)V.dist*=fitDist(V.vk||'3d',V.cam.aspect)/f0}
/* how far back the camera must be to show the whole room on this screen shape */
function fitDist(k,asp){const r=room(),vf=V.cam.fov*Math.PI/180,hf=2*Math.atan(Math.tan(vf/2)*(asp||V.cam.aspect||1)),t=Math.tan(vf/2),th=Math.tan(hf/2);
 if(k==='top')return Math.max(r.l/2/t,r.w/2/th)*1.12+r.h;if(k==='front')return Math.max(r.h/2/t,r.w/2/th)*1.12+r.l;if(k==='side')return Math.max(r.h/2/t,r.l/2/th)*1.12+r.w;
 const rad=Math.sqrt(r.w*r.w+r.l*r.l+r.h*r.h)/2;return rad/Math.sin(Math.min(vf,hf)/2)*1.02}
let raf=0;function draw3(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!V)return;const c=V.cam,t=V.tgt;c.position.set(t.x+V.dist*Math.cos(V.pit)*Math.sin(V.yaw),t.y+V.dist*Math.sin(V.pit),t.z+V.dist*Math.cos(V.pit)*Math.cos(V.yaw));c.lookAt(t);if(V.floor){const u=c.position.y<-.5;V.floor.material.transparent=u;V.floor.material.opacity=u?.15:1;V.floor.material.depthWrite=!u}(V.walls||[]).forEach(w=>{const out=(c.position.x-w.x)*w.nx+(c.position.z-w.z)*w.nz>0&&V.pit<1.4;w.m.material.opacity=out?.05:.28;w.m.material.depthWrite=false;w.m.children.forEach(l=>{l.material.opacity=out?.15:.7})});V.ren.render(V.sc,c);labels()})}
function mat(col,op){const T=V.T;return new T.MeshStandardMaterial({color:col,roughness:.6,metalness:.15,transparent:op<1,opacity:op==null?1:op,depthWrite:!(op<1)})}
function boxMesh(w,h,d,col,op,edge){const T=V.T,m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(col,op));if(edge!==false){const l=new T.LineSegments(new T.EdgesGeometry(m.geometry),new T.LineBasicMaterial({color:edge||'#4b555e',transparent:true,opacity:.7}));m.add(l)}return m}
function scene(){if(!V)return;const T=V.T,g=V.grp,r=room();while(g.children.length){const c=g.children.pop();c.traverse&&c.traverse(x=>{x.geometry&&!x.geometry.userData.keep&&x.geometry.dispose();/* materials are not disposed: three.js then keeps their compiled shaders, so redraws do not recompile */})}V.meshes=[];
 const P=poly(r),EG=edges(r);{const tri=earcut2(P),pos=[];tri.forEach(i=>pos.push(P[i][0],0,P[i][1]));const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));ge.computeVertexNormals();const fl=new T.Mesh(ge,new T.MeshStandardMaterial({color:'#d9dde1',roughness:.9,side:T.DoubleSide}));fl.raycast=()=>{};g.add(fl);V.floor=fl;
  const gl=[];if(!r.flr)for(let x=12;x<r.w;x+=12)cutLine(P,x,0).forEach(([a,b])=>gl.push(x,.15,a,x,.15,b));if(!r.flr)for(let z=12;z<r.l;z+=12)cutLine(P,z,1).forEach(([a,b])=>gl.push(a,.15,z,b,.15,z));
  if(gl.length){const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(gl,3));const gm=new T.LineSegments(gg,new T.LineBasicMaterial({color:0xbcc3ca}));gm.raycast=()=>{};gm.userData={k:'grid'};g.add(gm)}}
  if(window.psUnder&&r.src)psUnder.room(r,g,T,draw3).catch(()=>{});
  const t=4,wc='#c6ccd2';V.walls=[];if(!r.flr)EG.forEach((E,i)=>{const pv=EG[(i+EG.length-1)%EG.length],nx=EG[(i+1)%EG.length],vx=(a,b)=>a.ux*b.uz-a.uz*b.ux>1e-6,e0=vx(pv,E)?t:0,e1=vx(E,nx)?t:0,cx=(E.ax+E.bx)/2-E.nx*t/2+E.ux*(e1-e0)/2,cz=(E.az+E.bz)/2-E.nz*t/2+E.uz*(e1-e0)/2,m=boxMesh(E.len+e0+e1,r.h,t,wc,.28);m.position.set(cx,r.h/2,cz);m.rotation.y=Math.atan2(-E.uz,E.ux);m.raycast=()=>{};g.add(m);V.walls.push({m,x:cx,z:cz,nx:-E.nx,nz:-E.nz})});
 if(r.flr&&r.flr.doors)r.flr.doors.forEach(d=>{const hh=Math.min(84,r.h-2),m=boxMesh(Math.max(12,d.w-2),hh,1.5,'#9c6b3f',.9,'#6b4423');m.position.set(d.x,hh/2,d.z);m.rotation.y=d.rot*Math.PI/180;m.raycast=()=>{};m.userData={k:'fdoor'};g.add(m)});
 r.doors.forEach(d=>{const q=doorGeo(d,r),m=boxMesh(+d.w||36,+d.h||84,t+1,d.panic?'#3a7d44':'#8a6a4a',.85);m.position.set(q.x+q.ox*t/2,(+d.h||84)/2,q.z+q.oz*t/2);m.rotation.y=Math.atan2(-q.uz,q.ux);m.userData={door:d.id};g.add(m);V.meshes.push(m)});
 const cks=check(r);
 r.objs.forEach(o=>{const Ty=TYPES[o.type]||TYPES.jbox;if(Ty.wall){/* inside wall: solid to 4 ft so you can see into the rooms, faint above */const cut=Math.min(o.h,48),on=SEL===o.id,m=boxMesh(o.w,cut,o.d,on?'#f0812f':(o.col||Ty.col),1,on?'#c25a10':'#8d99a6');m.position.set(o.x,o.y+cut/2,o.z);m.rotation.y=(o.rot||0)*Math.PI/180;m.userData={id:o.id};g.add(m);V.meshes.push(m);
   if(o.h>cut+.5){const u=boxMesh(o.w,o.h-cut,o.d,'#c3c9d0',.12,false);u.position.set(o.x,o.y+cut+(o.h-cut)/2,o.z);u.rotation.y=m.rotation.y;u.raycast=()=>{};g.add(u)}return}
  const m=boxMesh(o.w,o.h,o.d,SEL===o.id?'#f0812f':(o.col||Ty.col),1,SEL===o.id?'#c25a10':'#3d464e');m.position.set(o.x,o.y+o.h/2,o.z);m.rotation.y=(o.rot||0)*Math.PI/180;
  if(Ty.live){const f=boxMesh(o.w*.8,Math.min(o.h*.8,o.h-2),.6,'#3d4650',1,false);f.position.set(0,0,o.d/2+.3);m.add(f)}
  m.userData={id:o.id};g.add(m);V.meshes.push(m);
  const LUx=lineup(o,r);if(SHOWWS&&(!window.psWSShow||psWSShow(o,r))&&Ty.live&&+o.v>0&&(!LUx||LUx[0]===o)){const cd=condOf(o,r),D=LUx?Math.max(...LUx.map(p=>depthFor(+p.v||0,condOf(p,r).c))):depthFor(+o.v,cd.c),ws=LUx?wsLU(LUx,D):wsBox(o,D),bad=cks.some(c=>c.id===o.id&&c.st==='bad'&&/^110\.26\(A/.test(c.art));const w=boxMesh(ws.x1-ws.x0,ws.H,ws.z1-ws.z0,bad?'#e03131':'#2f9e44',.13,bad?'#e03131':'#2f9e44');w.position.set((ws.x0+ws.x1)/2,ws.H/2,(ws.z0+ws.z1)/2);w.raycast=()=>{};w.userData={k:'ws'};g.add(w)}});
 r.runs.forEach(run=>{const gm=route(run,r);if(!gm)return;const rad=(OD[run.size||'3/4"']||1)/2,col=(SEL===run.id||(run.bk&&selBk()===run.bk))?'#f0812f':((window.psRunCol&&psRunCol(run,r))||CT[run.t||'EMT'].col),M=mat(col);
  gm.pl.forEach(sg=>{const a=new T.Vector3(...sg[0]),b=new T.Vector3(...sg[1]),L=a.distanceTo(b);if(L<.01)return;const c=new T.Mesh(V.uc||(V.uc=(()=>{const q=new T.CylinderGeometry(1,1,1,14);q.userData.keep=1;return q})()),M);c.scale.set(rad,L+(sg[2]?rad*.1:0),rad);c.position.copy(a).add(b).multiplyScalar(.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());c.userData={run:run.id};g.add(c);V.meshes.push(c)});
  (run.sup||[]).forEach(s=>supMesh(gm,run,s,r,g,rad))});
 if(window.psCeil)try{psCeil.draw(g,r,T)}catch(x){console.warn('ceiling',x)}
 if(TOOL==='outline'||TOOL==='path'){const DY=TOOL==='path'?PATHY:1,S=Math.max(r.w,r.l)*3,gh=new T.GridHelper(S,Math.round(S/12),0xd3d8dd,0xd3d8dd);gh.position.set(r.w/2,.05,r.l/2);gh.raycast=()=>{};g.add(gh);
  DRAW.forEach((p,i)=>{const s=boxMesh(6,2,6,'#e8590c',1,false);s.position.set(p[0],DY,p[1]);s.raycast=()=>{};g.add(s);if(i){const q=DRAW[i-1],dx=p[0]-q[0],dz=p[1]-q[1],L=Math.hypot(dx,dz),m=boxMesh(L,1.5,2.5,'#e8590c',1,false);m.position.set((p[0]+q[0])/2,DY,(p[1]+q[1])/2);m.rotation.y=Math.atan2(-dz,dx);m.raycast=()=>{};g.add(m)}})}
 if(TOOL==='pen'&&PEN)penDraw(g);
 if(window.psCAD)try{psCAD.after(g,r)}catch(x){console.warn('3D tools',x)}
 draw3()}
function labels(){const lb=$$('r3lb');if(!lb||!V)return;const r=room(),c=$$('r3c');/* canvas size comes from a resize watcher, so moving the camera never makes the page re-measure itself */if(V.cwc!==c){V.cwc=c;V.cw=c.clientWidth;V.ch=c.clientHeight;try{new ResizeObserver(()=>{if(V&&V.cwc===c){V.cw=c.clientWidth;V.ch=c.clientHeight}}).observe(c)}catch(x){V.cwc=null}}const W=V.cw,H=V.ch,T=V.T;let h='';
 if(r.flr&&r.flr.rooms)r.flr.rooms.forEach(q=>{const v=new T.Vector3(q.cx,2,q.cz).project(V.cam);if(v.z>1)return;const x=(v.x+1)/2*W,y=(1-v.y)/2*H;if(x<-50||y<-20||x>W+50||y>H+20)return;h+='<span class="rmn" style="left:'+x+'px;top:'+y+'px;background:rgba(31,78,121,.82);color:#fff;border-color:#1f4e79">'+e(q.name)+'</span>'});
 r.objs.forEach(o=>{if(o.type==='wall'&&SEL!==o.id)return;const v=new T.Vector3(o.x,o.y+o.h+4,o.z).project(V.cam);if(v.z>1)return;const x=(v.x+1)/2*W,y=(1-v.y)/2*H;if(x<-50||y<-20||x>W+50||y>H+20)return;h+='<span style="left:'+x+'px;top:'+y+'px" class="'+(SEL===o.id?'on':'')+'">'+e((o.name||TYPES[o.type].n)+(o.lu&&o.sec?' · Sec '+o.sec:''))+'</span>'});
 if(SIDE==='room'&&(r.pts||TOOL==='outline')){const pl=(x,z,t,st)=>{const v=new T.Vector3(x,2,z).project(V.cam);if(v.z>1)return;h+='<span style="left:'+((v.x+1)/2*W)+'px;top:'+((1-v.y)/2*H)+'px;'+st+'">'+t+'</span>'};
  (TOOL==='outline'?DRAW:r.pts).forEach((p,i)=>pl(p[0],p[1],i+1,'background:#1f4e79;color:#fff;border-color:#1f4e79'));if(r.pts&&TOOL!=='outline')edges(r).forEach(E=>pl((E.ax+E.bx)/2,(E.az+E.bz)/2,'Wall '+(E.i+1),'opacity:.85'))}
 lb.innerHTML=h;if(window.psLabX)try{psLabX(lb,r,V)}catch(x){console.warn(x)}}
/* ---------- pointer: orbit, pan, zoom, pick, drag on floor ---------- */
function pointer(cv){const P=new Map();let mode=null,st=null,drag=null,moved=false,pinch=null;const T=V.T,rc=new T.Raycaster(),ndc=new T.Vector2();
 const at=ev=>{const b=cv.getBoundingClientRect();ndc.set((ev.clientX-b.left)/b.width*2-1,-(ev.clientY-b.top)/b.height*2+1);rc.setFromCamera(ndc,V.cam);return rc};
 const floorAt=(ev,y)=>{const ray=at(ev).ray,pl=new T.Plane(new T.Vector3(0,1,0),-(y||0)),p=new T.Vector3();return ray.intersectPlane(pl,p)?p:null};
 cv.addEventListener('mousedown',ev=>{if(ev.button===1)ev.preventDefault()});
 cv.addEventListener('pointerdown',ev=>{cv.setPointerCapture(ev.pointerId);P.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});moved=false;
  if(P.size===2){const [a,b]=[...P.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),dist:V.dist,mx:(a.x+b.x)/2,my:(a.y+b.y)/2};drag=null;mode='pinch';return}
  st={x:ev.clientX,y:ev.clientY,yaw:V.yaw,pit:V.pit};/* Shift + middle drag always turns the camera; while drawing, right-drag or Alt-drag too */const rot=(ev.button===1&&ev.shiftKey)||(TOOL==='pen'&&(ev.button===2||ev.altKey));mode=rot?'orbit':(ev.button===2||ev.shiftKey||ev.button===1)?'pan':'orbit';if(TOOL==='pen'&&mode==='orbit'&&!rot){mode='pen';penDown(ev)}
  if(mode==='orbit'&&!TOOL&&!rot){const hits=at(ev).intersectObjects(V.meshes,false);const h=hits.find(x=>x.object.userData.id);if(h){const o=obj(h.object.userData.id);if(o&&o.id===SEL){const p=floorAt(ev,0);if(p){drag={o,dx:o.x-p.x,dz:o.z-p.z,snapped:false};mode='drag'}}}}});
 cv.addEventListener('pointermove',ev=>{if(!P.has(ev.pointerId))return;const pv=P.get(ev.pointerId);P.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  if(mode==='pinch'&&P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y);V.dist=Math.max(24,Math.min(V.dmax||8000,pinch.dist*pinch.d/Math.max(d,1)));const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;panBy(mx-pinch.mx,my-pinch.my);pinch.mx=mx;pinch.my=my;moved=true;draw3();return}
  if(!st)return;const dx=ev.clientX-st.x,dy=ev.clientY-st.y;if(Math.hypot(dx,dy)>4)moved=true;if(!moved)return;
  if(mode==='pen'){penMove(ev)}else if(mode==='orbit'){V.yaw=st.yaw-dx*.008;V.pit=Math.max(window.psPitMin!=null?psPitMin:.05,Math.min(1.55,st.pit+dy*.006));draw3()}
  else if(mode==='pan'){panBy(ev.clientX-pv.x,ev.clientY-pv.y);draw3()}
  else if(mode==='drag'&&drag){const p=floorAt(ev,0);if(!p)return;if(!drag.snapped){snap();drag.snapped=true}const o=drag.o,r=room();if(!drag.skip)drag.skip=blockers(o,r).map(q=>q.id);const px=o.x,pz=o.z,pr=o.rot;o.x=Math.round(p.x+drag.dx);o.z=Math.round(p.z+drag.dz);if(o.type!=='beam'&&!(o.type==='pad'&&padMembers(o,r).length))wallSnap(o,r);const bl=blockers(o,r).find(q=>!drag.skip.includes(q.id));if(bl){o.x=px;o.z=pz;o.rot=pr;tip('Blocked by '+(bl.name||TYPES[bl.type].n)+'.');drag.bl=1;return}if(drag.bl){tip('');drag.bl=0}follow(o,r,o.x-px,o.z-pz,o.rot!==pr);scene();if(SIDE==='sel')side()}});
 const up=ev=>{const was=mode;P.delete(ev.pointerId);if(P.size<2&&mode==='pinch'){mode=null;st=null;return}if(!st){return}st=null;mode=null;
  if(was==='drag'){drag=null;save();side();return}if(was==='pen'&&moved){penUp();return}if(moved)return;
  const hits=at(ev).intersectObjects(V.meshes,false),h=hits[0];
  if(window.psCAD&&psCAD.tap(ev,h,y=>floorAt(ev,y)))return;
  if(TOOL==='pen'){const id=h&&h.object.userData.id,t=id&&obj(id);if(t&&!TYPES[t.type].struct&&t.type!=='pad'&&!TYPES[t.type].foreign)penEnd(id);return}
  if(TOOL==='join'){const id=h&&h.object.userData.id,t=id&&obj(id),o=obj(PICK);if(!t||!o||t===o||!TYPES[t.type].live){tip('Tap a panel or other electrical equipment.');return}if(t.lu&&t.lu===o.lu)return;snap();const rr=room();if(t.lu){const lu=t.lu;delete t.lu;delete t.sec;renumber(lu,rr)}joinTo(o,t,rr);TOOL=null;PICK=null;tip('');SEL=o.id;save();scene();side();return}
  if(TOOL==='path'){const pt=floorAt(ev,PATHY);if(!pt)return;const r0=room(),run=r0.runs.find(q=>q.id===SEL),A=run&&obj(run.a);let x=Math.round(pt.x/3)*3,z=Math.round(pt.z/3)*3;const L=DRAW[DRAW.length-1]||(A?[A.x,A.z]:null);if(L&&run.rt!=='direct'){if(Math.abs(x-L[0])<Math.abs(z-L[1])*.15)x=L[0];else if(Math.abs(z-L[1])<Math.abs(x-L[0])*.15)z=L[1]}
   [x,z]=hugWall(x,z,(OD[(run&&run.size)||'3/4"']||1)/2+.25,r0);if(DRAW.length&&L[0]===x&&L[1]===z)return;DRAW.push([x,z]);scene();side();return}
  if(TOOL==='outline'){const pt=floorAt(ev,0);if(!pt)return;let x=Math.round(pt.x/6)*6,z=Math.round(pt.z/6)*6;const L=DRAW[DRAW.length-1];if(L){if(Math.abs(x-L[0])<Math.abs(z-L[1])*.15)x=L[0];else if(Math.abs(z-L[1])<Math.abs(x-L[0])*.15)z=L[1]}
   if(DRAW.length>=3&&Math.hypot(x-DRAW[0][0],z-DRAW[0][1])<=12){finishDraw();return}if(L&&L[0]===x&&L[1]===z)return;DRAW.push([x,z]);scene();side();return}
  if(TOOL==='run'){const id=h&&h.object.userData.id;if(!id){tip('Tap a piece of equipment or a box.');return}if(!PICK){PICK=id;tip('Now tap where it goes for an automatic run, or tap Draw it in 3D.');SEL=id;SIDE='sel';scene();side();return}if(PICK===id)return;snap();const r=room(),run={id:uid(),a:PICK,b:id,size:'3/4"',t:'EMT',wires:[]};r.runs.push(run);if(window.psNewRun)try{psNewRun(run,r)}catch(x){console.warn(x)}PICK=null;TOOL=null;SEL=run.id;SIDE='sel';tip('');save();scene();side();return}
  SEL=h?(h.object.userData.id||h.object.userData.run||null):null;if(h&&h.object.userData.door){SIDE='room';SEL=null}else if(SEL)SIDE='sel';scene();side()};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',ev=>{P.delete(ev.pointerId);mode=null;st=null;drag=null});
 cv.addEventListener('wheel',ev=>{ev.preventDefault();V.dist=Math.max(24,Math.min(V.dmax||8000,V.dist*Math.exp(ev.deltaY*.0012)));draw3()},{passive:false});
 cv.addEventListener('contextmenu',ev=>ev.preventDefault())}
function panBy(dx,dy){const T=V.T,c=V.cam,s=V.dist*Math.tan(c.fov*Math.PI/360)*.00558,rt=new T.Vector3().setFromMatrixColumn(c.matrix,0),upv=new T.Vector3().setFromMatrixColumn(c.matrix,1);V.tgt.addScaledVector(rt,-dx*s).addScaledVector(upv,dy*s)}
/* flush against the nearest wall within 8", front facing into the room */
function wallSnap(o,r){if(o.type==='wall')return;const b=bb(o);let best=null;edges(r).concat(wallFaces(r)).forEach(E=>{const hz=Math.abs(E.uz)<1e-6,vt=Math.abs(E.ux)<1e-6;if(!hz&&!vt)return;let d,ov,th;
  if(hz){d=E.nz>0?b.z0-E.az:E.az-b.z1;ov=Math.min(b.x1,Math.max(E.ax,E.bx))-Math.max(b.x0,Math.min(E.ax,E.bx));th=b.z1-b.z0}else{d=E.nx>0?b.x0-E.ax:E.ax-b.x1;ov=Math.min(b.z1,Math.max(E.az,E.bz))-Math.max(b.z0,Math.min(E.az,E.bz));th=b.x1-b.x0}
  if(ov<=0||d>8||d<-Math.max(12,th))return;if(!best||Math.abs(d)<Math.abs(best.d))best={E,d,hz}});if(!best)return;const E=best.E;
 o.rot=E.nz>.5?0:E.nz<-.5?180:E.nx>.5?90:270;const g=foot(o);
 const fl=o.fl?-1:1;/* flush (in the wall): front face on the wall line, body behind it */
 if(best.hz){o.z=E.az+(E.nz>0?fl*g.d/2:-fl*g.d/2);const lo=Math.min(E.ax,E.bx),hi=Math.max(E.ax,E.bx);if(hi-lo>=g.w)o.x=Math.min(Math.max(o.x,lo+g.w/2),hi-g.w/2)}
 else{o.x=E.ax+(E.nx>0?fl*g.w/2:-fl*g.w/2);const lo=Math.min(E.az,E.bz),hi=Math.max(E.az,E.bz);if(hi-lo>=g.d)o.z=Math.min(Math.max(o.z,lo+g.d/2),hi-g.d/2)}}
function finishDraw(){const r=room();let P=DRAW.map(p=>p.slice());P=P.filter((p,i)=>{const a=P[(i+P.length-1)%P.length],c=P[(i+1)%P.length];return Math.abs((p[0]-a[0])*(c[1]-a[1])-(p[1]-a[1])*(c[0]-a[0]))>1e-6});
 if(P.length<3){msg('Tap at least 3 corners.',true);return}snap();const er=setShape(r,P);if(er){UNDO.pop();msg(er,true);return}TOOL=null;DRAW=[];tip('');save();scene();view('3d');side()}
function shapeHtml(r){if(TOOL==='outline')return '<div class="r3card"><b>Drawing the outline</b><p class="sub">Tap each corner on the floor, going around the room. Tap the first corner again, or Finish, to close it. Corners snap to 6" and to straight lines.</p><p><b>'+DRAW.length+'</b> corner'+(DRAW.length===1?'':'s')+' so far.</p><div class="r3row"><button data-r3a="dfin" class="on"'+(DRAW.length<3?' disabled':'')+'>Finish</button><button data-r3a="dback">Undo last corner</button><button data-r3a="dcancel">Cancel</button></div></div>';
 let h='<h3>Room shape</h3><div class="r3row"><button data-r3a="sh" data-k="rect"'+(r.pts?'':' class="on"')+'>Rectangle</button><button data-r3a="sh" data-k="L">L-shape</button><button data-r3a="sh" data-k="notch">Notch</button><button data-r3a="sh" data-k="cut">Angled corner</button></div><div class="r3row"><button data-r3a="draw">Draw the outline</button></div>';
 if(r.pts)h+='<p class="sub">Corners, in feet from the left wall and the back wall. The numbers show on the floor.</p>'+r.pts.map((p,i)=>'<div class="r3row"><b style="min-width:22px;align-self:center">'+(i+1)+'</b>'+fld('From left',tin('p.'+i+'.x',ftin(p[0])))+fld('From back',tin('p.'+i+'.z',ftin(p[1])))+'<button data-r3a="padd" data-i="'+i+'" title="Add a corner after this one">+ Add</button>'+(r.pts.length>3?'<button data-r3a="pdel" data-i="'+i+'" title="Remove this corner" aria-label="Remove corner">✕</button>':'')+'</div>').join('');
 return h}
function tip(t){const el=$$('r3tip');if(el){el.textContent=t;el.style.display=t?'block':'none'}}
function view(k){if(!V)return;const r=room();V.vk=k;V.tgt.set(r.w/2,k==='top'?0:r.h/2.4,r.l/2);if(window.psCAD)psCAD.view(k);if(k==='top'){V.yaw=0;V.pit=1.5699}else if(k==='front'){V.yaw=0;V.pit=.08}else if(k==='side'){V.yaw=Math.PI/2;V.pit=.08}else if(k==='iso'){V.yaw=-Math.PI/4;V.pit=.6155}else{V.yaw=-.7;V.pit=.55}V.dist=fitDist(k)
 document.querySelectorAll('#r3v .r3seg button').forEach(b=>b.classList.toggle('on',b.dataset.r3a==='v'+k));draw3()}
/* ---------- side panel ---------- */
const fld=(l,inp)=>'<label class="sub r3f">'+l+inp+'</label>';
const tin=(k,v,ph)=>'<input data-r3f="'+k+'" value="'+e(v)+'"'+(ph?' placeholder="'+e(ph)+'"':'')+'>';
const sel=(k,v,opts)=>'<select data-r3f="'+k+'">'+opts.map(([a,b])=>'<option value="'+e(a)+'"'+(String(v)===String(a)?' selected':'')+'>'+e(b)+'</option>').join('')+'</select>';
function side(){const p=$$('r3p');if(!p)return;const r=room();document.querySelectorAll('#r3v [data-r3s]').forEach(b=>b.classList.toggle('on',b.dataset.r3s===SIDE));let h='';
 if(SIDE==='room'){h='<h3>Room</h3>'+fld('Name',tin('r.name',r.name))+(r.pts?'<div class="r3row">'+(window.psCeil?psCeil.fields(r):fld('Ceiling height',tin('r.h',ftin(r.h))))+'</div><p class="sub">Overall '+ftin(r.w)+' × '+ftin(r.l)+', '+r.pts.length+' corners.</p>':'<div class="r3row">'+fld('Width (across)',tin('r.w',ftin(r.w)))+fld('Length (deep)',tin('r.l',ftin(r.l)))+(window.psCeil?'':fld('Ceiling height',tin('r.h',ftin(r.h))))+'</div>'+(window.psCeil?'<div class="r3row">'+psCeil.fields(r)+'</div>':''))+shapeHtml(r)+
  fld('Walls',sel('r.wall',r.wall,[['c2','Concrete, block or tile (grounded)'],['c1','Drywall or insulated']]))+'<p class="sub">Type sizes in feet, like 12 or 12\'-6" (add " for inches, like 150"). Walls set the working space condition when equipment faces a wall.</p>'+
  '<h3>Doors</h3>'+r.doors.map((d,i)=>'<div class="r3card"><b>Door '+(i+1)+'</b><div class="r3row">'+(r.pts?fld('Wall',sel('d.'+i+'.e',d.e,edges(r).map(E=>[E.i,'Wall '+(E.i+1)+' ('+ftin(E.len)+')']))):fld('Wall',sel('d.'+i+'.wall',d.wall,[['N','Back'],['S','Front'],['W','Left'],['E','Right']])))+fld(r.pts?'From corner '+((+d.e||0)+1):'From corner',tin('d.'+i+'.at',ftin(d.at)))+fld('Width',tin('d.'+i+'.w',ftin(d.w)))+'</div><div class="r3row">'+fld('Swings',sel('d.'+i+'.swing',d.swing,[['out','Out of the room'],['in','Into the room']]))+'<label class="sub r3chk"><input type="checkbox" data-r3f="d.'+i+'.panic"'+(d.panic?' checked':'')+'> Panic hardware</label><button data-r3a="ddel" data-i="'+i+'">Remove</button></div></div>').join('')+'<button data-r3a="door">+ Add a door</button>'}
 else if(SIDE==='sel'){const o=obj(SEL),run=r.runs.find(x=>x.id===SEL);
  if(o){const Ty=TYPES[o.type];h='<h3>'+e(Ty.n)+'</h3>'+fld('Name',tin('o.name',o.name||''))+'<div class="r3row">'+fld('Width',tin('o.w',ftin(o.w)))+fld('Depth',tin('o.d',ftin(o.d)))+fld('Height',tin('o.h',ftin(o.h)))+'</div>'+
   '<div class="r3row">'+fld('Bottom above floor',tin('o.y',ftin(o.y)))+fld('From left wall',tin('o.x',ftin(o.x)))+fld('From back wall',tin('o.z',ftin(o.z)))+'</div>'+
   '<div class="r3row"><button data-r3a="rot">Turn 90°</button><button data-r3a="copy">Copy</button><button data-r3a="odel">Delete</button></div>';
   if(Ty.live){const pls=(PM.panels||[]);h+='<div class="r3row">'+fld('Volts to ground',sel('o.v',o.v,[['120','120V (120/208, 120/240)'],['277','277V (277/480)'],['347','347V (347/600)'],['1000','601 to 1000V']]))+fld('Amps',tin('o.a',o.a||''))+'</div>'+
    '<div class="r3row">'+fld('Working space',sel('o.cond',o.cond||'auto',[['auto','Work it out (Condition '+condOf(o,r).c+')'],['1','Condition 1'],['2','Condition 2'],['3','Condition 3']]))+fld('Highest handle above floor',tin('o.handle',o.handle!=null&&o.handle!==''?ftin(o.handle):'','e.g. 6\'-4"'))+'</div>'+
    (pls.length&&o.type==='panel'?fld('Panel schedule',sel('o.pid',o.pid||'',[['','Not linked']].concat(pls.map(p=>[p.id,p.name||'Panel'])))):'')}
   h+=Ty.struct?'<p class="sub">'+(o.type==='beam'?'Beams are overhead. Set the bottom height. Turn 90° to run it the other way. Equipment can sit under it but not into it.':o.type==='wall'?'A wall inside the floor. W is its length, D its thickness. Equipment lines up against it. Conduit through it shows in the code check as a sleeve or core.':'Columns block equipment. The NEC check flags one in a working space.')+'</p>':'<p class="sub">Drag it on the plan to move it. Near a square wall it lines up flat against the wall, facing into the room.</p>';h+=luCard(o,r)+padCard(o,r)+groupCard(o,r)}
  else if(run){const g=route(run,r),A=obj(run.a),B=obj(run.b||(bankOf(run,r)||{}).b),sd=g?g.degs.reduce((a,b)=>a+b,0):0;h=(TOOL==='path'?'<div class="r3card"><b>Drawing the path</b><p class="sub">Tap each turn on the plan, in order. The run stays '+ftin(PATHY)+' high (change heights after to rise or drop). A tap near a wall puts it tight to the wall. '+(run.rt==='direct'?'Direct route: lines go at any angle.':'Turns snap to 3" and straight lines.')+'</p><p><b>'+DRAW.length+'</b> point'+(DRAW.length===1?'':'s')+'.</p><div class="r3row"><button data-r3a="pfin" class="on"'+(DRAW.length?'':' disabled')+'>Finish</button><button data-r3a="dback">Undo last point</button><button data-r3a="dcancel">Cancel</button></div></div>':'')+'<h3>Conduit run</h3><p class="sub">'+e(A?(A.name||TYPES[A.type].n):'?')+' to '+e(B?(B.name||TYPES[B.type].n):'open end')+(g?' · '+ftin(g.len)+' · '+g.bends+' bend'+(g.bends===1?'':'s')+(g.bends?' ('+Math.round(sd)+'°)':''):'')+'</p>'+
   '<div class="r3row">'+fld('Size',sel('u.size',run.size||'3/4"',SIZES.map(s=>[s,s])))+fld('Type',sel('u.t',run.t||'EMT',Object.keys(CT).map(k=>[k,CT[k].n])))+fld('Run height',tin('u.e',g?ftin(g.E):'',''))+'</div>'+
   '<div class="r3row">'+(run.bk?'':fld('Route',sel('u.rt',run.rt||'square',[['square','Automatic: up, across, down'],['direct','As drawn (any angle)']]))+'</div><div class="r3row">'+fld('Leaves from',sel('u.af',run.af||'top',FACES))+fld('Lands on',sel('u.bf',run.bf||'top',FACES))+'</div><div class="r3row">')+fld('Bends',sel('u.bm',bendMode(run),[['field','Bent in the field'],['elbow','Factory elbows']]))+fld('Bend radius',sel('u.rad',run.rad||'',[['','Standard '+IN(stdR(run))+'"'],['12','12"'],['18','18"'],['24','24" sweep'],['36','36" sweep'],['48','48" sweep']]))+'</div>'+
   (run.bk?'':'<h3>Path</h3><p class="sub">'+(run.rt==='direct'?(run.pts&&run.pts.length?'As drawn: straight from point to point through '+run.pts.length+' point'+(run.pts.length===1?'':'s')+', bends at the true angle. Give points heights to go up or down.':'As drawn: one straight run from box to box, no 90s. Tap Draw in 3D to add rises, drops and turns.'):run.pts&&run.pts.length?'Follows '+run.pts.length+' point'+(run.pts.length===1?'':'s')+'. Give points different heights to rise or drop.':'Automatic: up, across and down. Draw a path to follow walls, go around things or add offsets.')+'</p>'+(run.pts||[]).map((q,i)=>'<div class="r3row"><b style="min-width:22px;align-self:center">'+(i+1)+'</b>'+fld('From left',tin('q.'+i+'.x',ftin(q[0])))+fld('From back',tin('q.'+i+'.z',ftin(q[2])))+fld('Height',tin('q.'+i+'.y',ftin(q[1])))+'<button data-r3a="qadd" data-i="'+i+'">Add after</button><button data-r3a="qdel" data-i="'+i+'">Remove</button></div>').join('')+
   '<div class="r3row"><button data-r3a="pen" class="on">Draw in 3D</button><button data-r3a="pdraw">Draw on the floor plan</button>'+(run.pts&&run.pts.length?'<button data-r3a="pauto">Back to automatic</button>':'')+'</div>')+
   '<h3>Supports</h3>'+(g?(()=>{let t='';check(r).filter(x=>x.id===run.id&&x.art===CT[run.t||'EMT'].sa).forEach(x=>t+='<p class="sub" style="font-weight:700;color:'+(x.st==='ok'?'#2b8a3e':x.st==='chk'?'#b26b00':'#c1121f')+'">'+e(x.t)+'</p>');return t})():'')+
   '<div class="r3row"><button data-r3a="sauto" data-t="strap">Place straps</button><button data-r3a="sauto" data-t="trap">Place strut trapezes</button><button data-r3a="sauto" data-t="hang">Place rod hangers</button></div>'+
   (run.sup||[]).slice().sort((a,b)=>a.s-b.s).map(s=>'<div class="r3row">'+fld('Along the run',tin('s.'+s.id+'.s',ftin(s.s)))+fld('Kind',sel('s.'+s.id+'.t',s.t||'strap',[['strap','Strap'],['strap2','Two-hole strap'],['trap','Strut trapeze'],['hang','Rod hanger'],['wallb','Wall bracket (strut)'],['floor','Floor stand (strut post)']]))+'<button data-r3a="sdel" data-id="'+s.id+'">Remove</button></div>').join('')+'<button data-r3a="sadd">+ Add a support</button>'+
   fld('Extra bends not shown (degrees, offsets and kicks)',tin('u.xb',run.xb||'','0'))+
   '<h3>Load (for voltage drop)</h3><div class="r3row">'+fld('Load amps',tin('u.amps',run.amps||'','From the panel schedule'))+fld('Volts',sel('u.vv',run.vv||'',[['','From the panel'],['120','120V'],['208','208V'],['240','240V'],['277','277V'],['480','480V']]))+fld('Phase',sel('u.ph',run.ph||'',[['','From the panel'],['1','Single phase'],['3','Three phase']]))+'</div>'+(()=>{const v=g&&runVD(run,r,g);return v?'<p class="sub">Voltage drop '+v.pct.toFixed(1)+'% at '+Math.round(v.I)+'A on #'+v.s+(v.from?' ('+e(v.from)+')':'')+'.</p>':''})()+
   '<h3>Wires (THHN, for fill)</h3>'+(run.wires||[]).map((w,i)=>'<div class="r3row">'+fld('How many',tin('w.'+i+'.n',w.n))+fld('Size',sel('w.'+i+'.s',w.s,Object.keys(FC_THHN).map(s=>[s,'#'+s])))+'<button data-r3a="wdel" data-i="'+i+'">Remove</button></div>').join('')+'<button data-r3a="wadd">+ Add wires</button> <button data-r3a="udel">Delete run</button>'}
  else h='<p class="sub" style="margin-top:8px">Tap something in the room to change it, or add equipment with the buttons under the view.</p>'}
 else if(SIDE==='nec'&&window.psRules)h=psRules.necHtml(r);
 else if(SIDE==='nec'){const c=check(r),ic={bad:'✗',ok:'✓',chk:'?',info:'•'},cl={bad:'#c1121f',ok:'#2b8a3e',chk:'#b26b00',info:'#55606a'};const by={};c.forEach(x=>{(by[x.name]=by[x.name]||[]).push(x)});
  h='<h3>NEC 2023 check</h3><p class="sub">A helper, not an inspection. Article numbers are for reference: check the code book and your inspector. Tap an item to select it.</p>'+(c.length?Object.keys(by).map(n=>'<div class="r3card" data-r3go="'+e(by[n][0].id)+'"><b>'+e(n)+'</b>'+by[n].map(x=>'<div class="r3ck" style="color:'+cl[x.st]+'"><i>'+ic[x.st]+'</i><span><small>'+e(x.art)+'</small> '+e(x.t)+'</span></div>').join('')+'</div>').join(''):'<p>Add equipment to check it.</p>')+
  '<p class="sub">Checks: working space depth, width and height (110.26(A)), things in the working space, entrance for large equipment (110.26(C)(2)), doors near 800A equipment (110.26(C)(3)), dedicated space above panels and switchboards (110.26(E)(1)), handle height (240.24(A), 404.8(A)), beams and columns in the way, bends between pull points (358.26, 344.26, 352.26), EMT fill (Chapter 9), voltage drop on runs with wires (informational notes to 210.19(A) and 215.2(A), recommendations only) and the calculated load from the panel schedule against the panel rating (220.40, 408.30).</p><button data-r3a="print">Print or PDF</button>'}
 else if(SIDE==='mat'){const rows=mats(r);h='<h3>Material for this room</h3><p class="sub">Exact quantities, no extra added. Conduit lengths follow the runs as drawn. Lengths include the bends at their real radius. Couplings are one per 10 ft stick plus one per factory elbow. Supports are the ones placed on each run.</p>'+(rows.length?'<table class="r3t"><tr><th>Qty</th><th></th><th>Item</th></tr>'+rows.map(x=>'<tr><td><b>'+x[1]+'</b></td><td>'+x[2]+'</td><td>'+e(x[3])+'</td></tr>').join('')+'</table><div class="r3row"><button data-r3a="csv">Spreadsheet</button><button data-r3a="print">Print or PDF</button></div>':'<p>Nothing placed yet.</p>')}
 if(window.psCAD)h=psCAD.side(SIDE,r,h);p.innerHTML=sideExtra(r)+h;if(V)draw3()}
function setF(k,v,t){const r=room();const parts=k.split('.');let changed=true;
 if(parts[0]==='r'){const f=parts[1];if(f==='name'){r.name=v;const n=document.querySelector('#r3v .r3nm');if(n)n.textContent=v}else if(f==='wall')r.wall=v;else{const x=parseIn(ftNum(v),null);if(x==null||x<24){changed=false;msg('Type the size in feet, like 12 or 12\'-6".',true)}else{const oh=r.h;r[f]=Math.min(x,1200);if(f==='h')r.objs.forEach(o=>{if(Math.abs(o.y+o.h-oh)<.5){if(o.type==='col')o.h=r.h-o.y;if(o.type==='beam')o.y=r.h-o.h}});setTimeout(()=>view(V&&V.vk||'3d'),0)}}}
 else if(parts[0]==='d'){const d=r.doors[+parts[1]],f=parts[2];if(!d)return;if(f==='panic')d.panic=t.checked;else if(f==='e'){d.e=+v;d.at=0}else if(f==='wall'||f==='swing')d[f]=v;else{const x=parseIn(f==='h'?v:ftNum(v),null);if(x==null)changed=false;else d[f]=Math.max(0,x)}}
 else if(parts[0]==='p'){const i=+parts[1],f=parts[2];if(!r.pts||!r.pts[i])return;const x=parseIn(ftNum(v),null);if(x==null){changed=false;msg('Type feet, like 12 or 12\'-6".',true)}else{const P=r.pts.map(q=>q.slice());P[i][f==='x'?0:1]=x;const er=setShape(r,P);if(er){changed=false;msg(er,true);setTimeout(side,0)}else setTimeout(()=>view(V&&V.vk||'3d'),0)}}
 else if(parts[0]==='o'){const o=obj(SEL),f=parts[1];if(!o)return;if(f==='name')o.name=v;else if(f==='cond'||f==='pid'){o[f]=v;if(f==='pid'&&v){const pn=(PM.panels||[]).find(p=>p.id===v);if(pn){o.name=pn.name||o.name;try{o.v=pnV(pn)[4]}catch(err){}const a=parseFloat(pn.bus||pn.main);if(a)o.a=a}}}else if(f==='v')o.v=+v;else if(f==='a')o.a=v===''?'':(+v||0);else if(f==='handle'){o.handle=v===''?'':parseIn(v,o.handle)}else{const x=parseIn(v,null);if(x==null||((f==='w'||f==='d'||f==='h')&&x<=0))changed=false;else{const ov=o[f];o[f]=x;objEdited(o,f,ov,r)}}}
 else if(parts[0]==='k'){if(/^l/.test(parts[1]))laySet(KD.lay,parts[1],v);else KD[parts[1]]=v;if(parts[1]==='size')KD.cc='';changed=false;if(parts[1]==='lmode')side()}
 else if(parts[0]==='g'){const run=r.runs.find(x=>x.id===SEL),bk=bankOf(run,r);if(!bk)return;const f=parts[1];if(/^l/.test(f)){if(!bk.lay)bk.lay={mode:'custom',strut:'free',align:'center'};if(!laySet(bk.lay,f,v))changed=false}else if(f==='size'||f==='t')members(bk,r).forEach(m=>m[f]=v);else if(f==='cc'||f==='rcc'||f==='sh'||f==='dn'){const x=parseIn(v,null);if(x==null||(f==='cc'&&x<=0))changed=false;else{bk[f]=x;if(f==='cc')bk.rcc=x}}else bk[f]=v}
 else if(parts[0]==='u'){const run=r.runs.find(x=>x.id===SEL),f=parts[1];if(!run)return;if(f==='e'){const x=parseIn(ftNum(v),null);run.e=x==null?null:x;if(x!=null&&run.pts)run.pts.forEach(q=>q[1]=x)}else if(f==='xb')run.xb=+v||0;else run[f]=v}
 else if(parts[0]==='q'){const run=r.runs.find(x=>x.id===SEL),q=run&&run.pts&&run.pts[+parts[1]];if(!q)return;const x=parseIn(ftNum(v),null);if(x==null)changed=false;else q[{x:0,y:1,z:2}[parts[2]]]=x}
 else if(parts[0]==='s'){const run=r.runs.find(x=>x.id===SEL),s=run&&(run.sup||[]).find(x=>x.id===parts[1]);if(!s)return;if(parts[2]==='t')s.t=v;else{const x=parseIn(ftNum(v),null);if(x==null)changed=false;else s.s=Math.max(0,x)}}
 else if(parts[0]==='w'){const run=r.runs.find(x=>x.id===SEL),w=run&&run.wires[+parts[1]];if(!w)return;w[parts[2]]=parts[2]==='n'?(+v||0):v}
 if(changed){save();scene()}}
function addObj(type){const r=room(),T=TYPES[type];snap();const n=r.objs.filter(o=>o.type===type).length+1;const o={id:uid(),type,name:(type==='panel'?'Panel ':type==='swbd'?'MSB ':type==='xfmr'?'T':type==='disc'?'Disc ':type==='mcc'?'MCC ':type==='jbox'?'Box ':type==='pad'?'Pad ':type==='beam'?'Beam ':type==='col'?'Column ':type==='recep'?'Receptacle ':type==='sw'?'Switch ':type==='light'?'Light ':type==='rack'?'Strut ':type==='wall'?'Wall ':'Duct ')+n,w:T.w,d:T.d,h:T.h,y:T.y,x:r.w/2,z:T.foreign?r.l/2:T.d/2,rot:0,v:T.v,a:T.a||'',cond:'auto'};
 if(T.live&&o.type!=='xfmr'&&o.type!=='swbd'&&o.type!=='mcc')o.handle=o.y+o.h-6;
 if(type==='beam'){o.w=Math.round(r.w);o.y=Math.max(0,r.h-o.h);o.x=r.w/2;o.z=r.l/2}if(T.ceil){o.y=Math.max(0,r.h-o.h);o.x=r.w/2;o.z=r.l/2}if(type==='col'){o.h=r.h;o.x=o.w/2+24;o.z=r.l/2}
 /* find a free spot inside the walls */const busy=()=>r.objs.some(p=>hit(bb(o),bb(p)))||(type!=='beam'&&!boxIn(bb(o),r));let tries=0;while(tries<80&&busy()){o.x+=Math.max(type==='beam'?0:o.w,12)+6;if(o.x>r.w-o.w/2){o.x=type==='beam'?r.w/2:o.w/2+6;o.z+=24;if(o.z>r.l)o.z=12}tries++}
 r.objs.push(o);SEL=o.id;SIDE='sel';save();scene();side();tip('Drag it to move it. Tap Turn 90° to turn it.');setTimeout(()=>tip(''),3500)}
function doc(){const r=room();draw3();const img=$$('r3c').toDataURL('image/jpeg',.9),c=check(r),rows=mats(r);
 return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>'+e(r.name)+'</title><style>@page{size:letter;margin:12mm}body{font:13px/1.4 system-ui,Segoe UI,Arial;color:#111}img{width:100%;border:1px solid #ccc}td,th{border-bottom:1px solid #ddd;padding:3px 6px;text-align:left}table{border-collapse:collapse;width:100%}.bad{color:#c1121f}.ok{color:#2b8a3e}.chk{color:#b26b00}</style></head><body><h2>'+e(r.name)+'</h2><p>'+e((PM.proj||{}).name||'')+' · '+ftin(r.w)+' × '+ftin(r.l)+', '+ftin(r.h)+' high · '+today()+'</p><img src="'+img+'">'+
  '<h3>NEC 2023 check (helper, not an inspection)</h3><table>'+c.filter(x=>x.st!=='info').map(x=>'<tr class="'+x.st+'"><td>'+(x.st==='bad'?'Fix':x.st==='ok'?'OK':'Check')+'</td><td>'+e(x.name)+'</td><td>'+e(x.art)+'</td><td>'+e(x.t)+'</td></tr>').join('')+'</table>'+
  '<h3>Material (exact, no extra)</h3><table>'+rows.map(x=>'<tr><td><b>'+x[1]+'</b></td><td>'+x[2]+'</td><td>'+e(x[3])+'</td></tr>').join('')+'</table></body></html>'}
document.addEventListener('click',async ev=>{if(!$$('r3v'))return;const t=ev.target;
 const s=t.closest('[data-r3s]');if(s){SIDE=s.dataset.r3s;side();return}
 const g=t.closest('[data-r3go]');if(g){const id=g.dataset.r3go;if(obj(id)||room().runs.some(x=>x.id===id)){SEL=id;SIDE='sel';scene();side()}return}
 const ad=t.closest('[data-r3add]');if(ad){addObj(ad.dataset.r3add);return}
 const b=t.closest('[data-r3a]');if(!b)return;const a=b.dataset.r3a,r=room();
 if(a==='close')close();else if(a==='v3d')view('3d');else if(a==='vtop')view('top');else if(a==='vfront')view('front');else if(a==='vside')view('side');else if(a==='viso')view('iso');
 else if(a==='ws'){SHOWWS=!SHOWWS;b.classList.toggle('on',SHOWWS);scene()}
 else if(a==='undo')undo();else if(a==='redo')redo();
 else if(a==='run'){if(r.objs.length<2){tip('Add at least two pieces of equipment or boxes first.');return}TOOL='run';PICK=null;tip('Tap where the run starts (a panel, box or other equipment).')}
 else if(a==='door'){snap();r.doors.push(r.pts?{id:uid(),e:0,at:Math.max(0,Math.round(edges(r)[0].len-60)),w:36,h:84,swing:'out',panic:false}:{id:uid(),wall:'S',at:Math.max(0,r.w-60),w:36,h:84,swing:'out',panic:false});SIDE='room';save();scene();side()}
 else if(a==='sh'){snap();const k=b.dataset.k,w=r.w,l=r.l,R6=v=>Math.round(v/6)*6;let er=null;if(k==='rect'){const cs=r.doors.map(d=>doorPt(d,r));delete r.pts;attachDoors(r,cs)}else er=setShape(r,k==='L'?[[0,0],[w,0],[w,R6(l/2)],[R6(w/2),R6(l/2)],[R6(w/2),l],[0,l]]:k==='notch'?[[0,0],[w,0],[w,l],[R6(w*.65),l],[R6(w*.65),R6(l*.7)],[R6(w*.35),R6(l*.7)],[R6(w*.35),l],[0,l]]:[[0,0],[w,0],[w,R6(l*.6)],[R6(w*.6),l],[0,l]]);if(er){UNDO.pop();msg(er,true)}else{save();scene();view(V.vk||'3d')}side()}
 else if(a==='draw'){TOOL='outline';DRAW=[];SEL=null;SIDE='room';view('top');scene();side();tip('Tap each corner on the floor.')}
 else if(a==='dback'){DRAW.pop();scene();side()}
 else if(a==='dcancel'){TOOL=null;DRAW=[];tip('');scene();side()}
 else if(a==='dfin')finishDraw();
 else if(a==='padd'||a==='pdel'){const i=+b.dataset.i,P=r.pts.map(q=>q.slice());if(a==='padd'){const q=P[(i+1)%P.length];P.splice(i+1,0,[Math.round((P[i][0]+q[0])/2),Math.round((P[i][1]+q[1])/2)])}else{if(P.length<=3)return;P.splice(i,1)}snap();const er=setShape(r,P);if(er){UNDO.pop();msg(er,true)}else{save();scene()}side()}
 else if(a==='pdraw'){const run=r.runs.find(x=>x.id===SEL);if(!run)return;const g=route(run,r);TOOL='path';DRAW=[];PATHY=g?g.E:r.h-12;view('top');scene();side();tip('Tap each turn on the plan.')}
 else if(a==='pfin')finishPath();
 else if(a==='pauto'){const run=r.runs.find(x=>x.id===SEL);if(!run)return;snap();delete run.pts;run.rt='square';if(run.sup&&run.sup.length&&run.supt){const g=route(run,r);if(g)autoSup(run,g,run.supt)}save();scene();side()}
 else if(a==='qadd'||a==='qdel'){const run=r.runs.find(x=>x.id===SEL);if(!run||!run.pts)return;snap();const i=+b.dataset.i;if(a==='qdel'){run.pts.splice(i,1);if(!run.pts.length)delete run.pts}else{const q=run.pts[i],B=obj(run.b),n=run.pts[i+1]||(B?[B.x,q[1],B.z]:q);run.pts.splice(i+1,0,[Math.round((q[0]+n[0])/2),q[1],Math.round((q[2]+n[2])/2)])}save();scene();side()}
 else if(a==='sauto'){const run=r.runs.find(x=>x.id===SEL),g=run&&route(run,r);if(!g)return;snap();run.supt=b.dataset.t;autoSup(run,g,b.dataset.t);save();scene();side()}
 else if(a==='sadd'){const run=r.runs.find(x=>x.id===SEL),g=run&&route(run,r);if(!g)return;snap();const S=[0,...(run.sup||[]).map(s=>+s.s||0).sort((a,b)=>a-b),g.len];let bi=0;for(let i=1;i<S.length-1;i++)if(S[i+1]-S[i]>S[bi+1]-S[bi])bi=i;(run.sup=run.sup||[]).push({id:uid(),s:Math.round((S[bi]+S[bi+1])/2),t:run.supt||'strap'});save();scene();side()}
 else if(a==='sdel'){const run=r.runs.find(x=>x.id===SEL);if(!run)return;snap();run.sup=(run.sup||[]).filter(s=>s.id!==b.dataset.id);save();scene();side()}
 else if(a==='ddel'){snap();r.doors.splice(+b.dataset.i,1);save();scene();side()}
 else if(a==='pen'){const run=r.runs.find(x=>x.id===SEL);if(!run)return;if(run.bk)penStart('bank',run.bk);else penStart('run',run.id)}
 else if(a==='pennew'){if(!PICK)return;snap();const run={id:uid(),a:PICK,b:null,size:'3/4"',t:'EMT',wires:[],rt:'direct',pts:[]};r.runs.push(run);if(window.psNewRun)try{psNewRun(run,r,1)}catch(x){console.warn(x)}PICK=null;penStart('run',run.id,true)}
 else if(a==='pfree'){if(PEN){PEN.free=b.dataset.v==='1';side()}}
 else if(a==='pty'){if(PEN)penType(b.dataset.d)}
 else if(a==='pundo'){if(PEN&&PEN.pts.length){PEN.pts.pop();penWrite();scene();side()}}
 else if(a==='pend'){if(PEN)penDone()}
 else if(a==='pcan'){if(PEN)penCancel()}
 else if(a==='gpen'){const run=r.runs.find(x=>x.id===SEL);if(run&&run.bk)penStart('bank',run.bk)}
 else if(a==='gdel'){const run=r.runs.find(x=>x.id===SEL),bk=bankOf(run,r);if(!bk)return;snap();r.runs=r.runs.filter(x=>x.bk!==bk.id);r.banks=banks(r).filter(x=>x!==bk);SEL=null;save();scene();side()}
 else if(a==='gmake'){const o=obj(SEL);if(!o)return;const n=Math.max(1,Math.min(24,parseInt(KD.n)||1)),cc=parseIn(String(KD.cc||'').trim(),null)||defCC(KD.size);snap();const bk={id:uid(),a:o.id,face:KD.face,cc,rows:+KD.rows||1,rcc:cc,sh:0,pts:[],rt:'direct',b:null,lay:JSON.parse(JSON.stringify(KD.lay))};banks(r).push(bk);for(let i=0;i<n;i++)r.runs.push({id:uid(),a:o.id,b:null,bk:bk.id,ix:i,size:KD.size,t:KD.t,wires:[]});penStart('bank',bk.id,true)}
 else if(a==='fprint'){const o=obj(SEL);if(!o)return;const ok=await printDoc(faceDoc(o,r));if(!ok){const ok2=await dlSave(safeName((o.name||'Panel')+' conduit layout')+'.html',faceDoc(o,r));msg(ok2?'Saved. Open it to print.':'Printing is not available here.')}}
 else if(a==='padon'){const o=obj(SEL);if(!o)return;snap();padOn(o,r,parseIn(KD.ph,4),parseIn(KD.po,4));save();scene();side()}
 else if(a==='padoff'){const o=obj(SEL),p=o&&obj(o.pad);if(!p)return;snap();padOff(p,r);save();scene();side()}
 else if(a==='join'){const o=obj(SEL);if(!o)return;TOOL='join';PICK=o.id;tip('Tap the panel or section to join on the right of "'+(o.name||'this')+'".')}
 else if(a==='unjoin'){const o=obj(SEL);if(!o||!o.lu)return;snap();const lu=o.lu;delete o.lu;delete o.sec;renumber(lu,r);save();scene();side()}
 else if(a==='rot'){const o=obj(SEL);if(!o)return;snap();o.rot=((o.rot||0)+90)%360;if(o.type!=='pad')follow(o,r,0,0,true);save();scene();side()}
 else if(a==='copy'){const o=obj(SEL);if(!o)return;snap();const c=JSON.parse(JSON.stringify(o));c.id=uid();c.name=(o.name||'')+' copy';const f=front(o);c.x+=Math.abs(f.z)>.5?o.w+6:0;c.z+=Math.abs(f.x)>.5?o.w+6:0;r.objs.push(c);SEL=c.id;save();scene();side()}
 else if(a==='odel'){const o=obj(SEL);if(!o)return;snap();objGone(o,r);r.objs=r.objs.filter(x=>x!==o);r.runs=r.runs.filter(x=>x.a!==o.id&&x.b!==o.id);SEL=null;save();scene();side()}
 else if(a==='udel'){snap();r.runs=r.runs.filter(x=>x.id!==SEL);SEL=null;save();scene();side()}
 else if(a==='wadd'){const run=r.runs.find(x=>x.id===SEL);if(!run)return;(run.wires=run.wires||[]).push({n:4,s:'12'});save();side();scene()}
 else if(a==='wdel'){const run=r.runs.find(x=>x.id===SEL);if(!run)return;run.wires.splice(+b.dataset.i,1);save();side();scene()}
 else if(a==='csv'){const tsv=[['Group','Qty','Unit','Item']].concat(mats(r)).map(x=>x.map(v=>String(v).replace(/[\t\n]/g,' ')).join('\t')).join('\n');const ok=await dlSave(safeName('Material '+r.name)+'.csv',toCsv(tsv));msg(ok?'Saved.':'Download is not available here.')}
 else if(a==='print'){const ok=await printDoc(doc());if(!ok){const ok2=await dlSave(safeName(r.name)+'.html',doc());msg(ok2?'Saved. Open it to print.':'Printing is not available here.')}}});
document.addEventListener('change',ev=>{if(!$$('r3v'))return;const t=ev.target;if(t.dataset&&t.dataset.r3f){snap();setF(t.dataset.r3f,t.value,t);if(/^(o\.(pid|cond|v|h|w|d|ov)|g\.|k\.size|u\.|r\.wall|d\.|w\.|q\.|s\.|p\.)/.test(t.dataset.r3f)||SIDE==='room')side()}});
addEventListener('keydown',ev=>{if(!$$('r3v'))return;if(ev.target.closest&&ev.target.closest('input,select,textarea'))return;if(ev.key==='Escape'){if(TOOL==='pen'){penCancel()}else if(TOOL){TOOL=null;PICK=null;DRAW=[];tip('');scene();side()}else close()}if((ev.key==='Delete'||ev.key==='Backspace')&&SEL){const r=room(),o=obj(SEL);snap();if(o){objGone(o,r);r.objs=r.objs.filter(x=>x!==o);r.runs=r.runs.filter(x=>x.a!==o.id&&x.b!==o.id)}else r.runs=r.runs.filter(x=>x.id!==SEL);SEL=null;save();scene();side()}});
/* aim the camera at one part of the room (inches) */
function focus(x0,z0,x1,z1){if(!V)return;const w=Math.max(60,x1-x0),l=Math.max(60,z1-z0);V.vk='3d';V.tgt.set((x0+x1)/2,24,(z0+z1)/2);V.yaw=-.5;V.pit=.8;V.dist=Math.min(V.dmax||1e6,Math.max(w,l)*1.7+180);draw3();labels()}
window.ps3D={inPoly,focus,wallFaces,earcut2,routePts,bankGeo,offsetPath,facePt,faceEntries,lineup,padOn,padOff,joinTo,penStart,penAdd,penEnd,penDone,penType,penCancel,concrete,banks,get PEN(){return PEN},get KD(){return KD},select(id){SEL=id;SIDE='sel';scene();side()},attachDoors,wallSnap,bendPath,pathAt,autoSup,supMax,radOf,finishPath,poly,edges,setShape,boxIn,blockers,rooms,newRoom,open,close,check,mats,route,condOf,depthFor,wsBox,TYPES,get V(){return V},view,addObj,side,scene,pathAt,bb,foot,ceilAt,bankCL,STD_R,OTH_R,undo,redo,snap,save,room,obj,draw3,tip,get TOOL(){return TOOL},set TOOL(v){TOOL=v},get PICK(){return PICK},FACES,OUTF,set PICK(v){PICK=v},autoSupRun:(run,t)=>{const g=route(run,room());if(g)autoSup(run,g,t)},get SEL(){return SEL},set SEL(v){SEL=v},get SIDE(){return SIDE},set SIDE(v){SIDE=v},get UNDO(){return UNDO},get REDO(){return REDO},ftin,parseIn,ftNum,IN,esc:e,OD,CT,SIZES,fld,tin,sel,front,axes,bankOf,members,stdR,bendMode,boxOff,SIDEF,uid};
})();
