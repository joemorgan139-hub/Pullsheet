/* unit tests for psCE: values worked out by hand, independent of the engine */
const C=require('../src/scripts/046-pullsheet-conduit-engine-psce.js');let pass=0,fail=0;
const near=(a,b,t=1e-3)=>Math.abs(a-b)<=t;
function ok(n,v,x){if(v){pass++}else{fail++;console.log('FAIL',n,x!==undefined?JSON.stringify(x):'')}}
// straight
let c=C.centerline([[0,0,0],[120,0,0]],5);ok('straight length',near(c.len,120),c.len);ok('straight no bends',c.bends.length===0);
// 90 with radius R: legs 60 + 48, developed = 108 - 2R + pi R/2
c=C.centerline([[0,0,0],[60,0,0],[60,48,0]],4.5);ok('90 developed',near(c.len,108-9+Math.PI*4.5/2),c.len);ok('90 angle',near(c.bends[0].deg,90),c.bends[0]);ok('90 setback = R',near(c.bends[0].t,4.5));
// 45: legs 40 along x, then 40 at 45 deg; setback R tan(22.5)
const r=6,s45=Math.SQRT1_2;c=C.centerline([[0,0,0],[40,0,0],[40+40*s45,40*s45,0]],r);const t45=r*Math.tan(Math.PI/8);
ok('45 angle',near(c.bends[0].deg,45),c.bends[0].deg);ok('45 developed',near(c.len,80-2*t45+r*Math.PI/4),c.len);
// arc midpoint lies at distance R from center and inside the corner
const mid=C.at(c,40-t45+r*Math.PI/8);ok('arc point on radius',near(C.V.dist(mid.p,c.pieces[1].c),r),mid);
// tight bends: back-to-back 90s 6" apart with R 4.5 (needs 9")
c=C.centerline([[0,0,0],[30,0,0],[30,6,0],[60,6,0]],4.5);ok('tight flagged',c.tight===true&&c.bends.every(b=>b.tight),c.bends);
c=C.centerline([[0,0,0],[30,0,0],[30,12,0],[60,12,0]],4.5);ok('not tight at 12"',c.tight===false);
// per-corner radii
c=C.centerline([[0,0,0],[50,0,0],[50,50,0],[100,50,0]],[4,8]);ok('per-corner radius',near(c.bends[0].r,4)&&near(c.bends[1].r,8));
ok('two 90s developed',near(c.len,150-2*4-2*8+Math.PI*(4+8)/2),c.len);
// 3D: rise then turn (out of plane)
c=C.centerline([[0,0,0],[0,0,40],[0,30,40],[50,30,40]],5);ok('3D two 90s',c.bends.every(b=>near(b.deg,90))&&near(c.len,120-20+Math.PI*5),c.len);
// offsets: 6" at 30 deg -> 12" between, shrink 6*tan15
let o=C.offset(6,30);ok('offset 30 between',near(o.between,12));ok('offset 30 shrink',near(o.shrink,6*Math.tan(15*Math.PI/180)));
o=C.offset(10,45);ok('offset 45 between',near(o.between,10*Math.SQRT2));ok('offset 45 shrink ~3/8 per inch',near(o.shrink/10,0.4142,1e-3));
// geometry check of offset: build it and compare run length lost
{const H=8,a=30,th=a*Math.PI/180,trav=H/Math.tan(th),cl=C.centerline([[0,0,0],[20,0,0],[20+trav,H,0],[60+trav,H,0]],0);ok('offset shrink matches built geometry',near(cl.len-(60+trav)+0,C.offset(H,a).between-trav,1e-6)&&near(C.offset(H,a).between-trav,C.offset(H,a).shrink,1e-9))}
// rolling: rise 6 roll 8 -> true 10
o=C.rolling(6,8,45);ok('rolling true offset',near(o.true,10));ok('rolling between',near(o.between,10*Math.SQRT2));
// saddles
o=C.saddle3(2,22.5);ok('3pt saddle center 45',o.center===45&&near(o.toOuter,2/Math.sin(22.5*Math.PI/180)));
o=C.saddle4(4,30,10);ok('4pt saddle shrink',near(o.shrink,2*4*Math.tan(15*Math.PI/180)));
// distance to box
c=C.centerline([[0,10,0],[100,10,0]],0);let d=C.distToBox(c,{x0:40,x1:60,y0:20,y1:30,z0:-5,z1:5},1);ok('distance to box above',near(d.d,9.5,1e-6),d);
d=C.distToBox(c,{x0:40,x1:60,y0:5,y1:15,z0:-5,z1:5},1);ok('clash inside box negative',d.d<0,d);
// distance between runs
const c2=C.centerline([[0,10,3],[100,10,3]],0);d=C.distRuns(c,0.922,c2,0.922);ok('run to run clearance',near(d.d,3-0.922,1e-6),d);
// face layout: 3 x 3/4 EMT, locknut mode, gap 1/4 -> cc = 1.390625+0.25
let L=C.faceLayout({W:20,D:5.75},[{size:'3/4"'},{size:'3/4"'},{size:'3/4"'}],{mode:'locknut',gap:.25});
ok('locknut cc',near(L.slots[1].u-L.slots[0].u,1.640625),L.slots);ok('centered on face',near((L.slots[0].u+L.slots[2].u)/2,10));ok('fits',L.fits,L.notes);
// mixed sizes: cc = (LN1+LN2)/2 + gap
L=C.faceLayout({W:20,D:5.75},[{size:'1/2"'},{size:'2"'}],{mode:'locknut',gap:.5});ok('mixed sizes cc',near(L.slots[1].u-L.slots[0].u,(1.125+2.890625)/2+.5),L.slots);
// strap mode on strut: (OD+OD)/2 + strapGap
L=C.faceLayout({W:20,D:5.75},[{size:'1"'},{size:'1"'}],{mode:'strap',strapGap:.75});ok('strap cc',near(L.slots[1].u-L.slots[0].u,1.163+.75));
// too wide
L=C.faceLayout({W:6,D:5.75},[{size:'1"'},{size:'1"'},{size:'1"'},{size:'1"'}],{mode:'locknut'});ok('too wide flagged',!L.fits&&L.notes.length,L.notes);
// two rows fit and step forward
L=C.faceLayout({W:20,D:5.75},[{size:'3/4"'},{size:'3/4"'},{size:'3/4"'},{size:'3/4"'}],{mode:'locknut',rows:2,gap:.25});ok('two rows',L.slots[2].row===1&&L.slots[2].v>L.slots[0].v,L.slots);
// strut stand-off: deep strut, box on the same strut: run center 1.625+OD/2 off wall; knockout at 1.625+v; offset = v-OD/2
L=C.faceLayout({W:20,D:5.75},[{size:'3/4"'}],{mode:'locknut',strut:'deep'});const s0=L.slots[0];ok('deep strut run off wall',near(s0.wall.run,1.625+.922/2));ok('offset into knockout',near(s0.wall.offset,s0.v-.922/2),s0);
L=C.faceLayout({W:20,D:5.75},[{size:'3/4"'}],{mode:'locknut',strut:'shallow'});ok('shallow strut run off wall',near(L.slots[0].wall.run,.875+.461));
// box on deep strut, conduit on shallow strut: offset grows by the depth difference
L=C.faceLayout({W:20,D:5.75},[{size:'3/4"'}],{mode:'locknut',strut:'shallow',boxOff:1.625});ok('mixed strut offset',near(L.slots[0].wall.offset,1.625+L.slots[0].v-(.875+.461)));
// A*: open 10x10 grid, corner to corner: one turn with a big turn cost, length 18 steps
{const W=10,H=10,B=new Uint8Array(100);let p=C.astar2(W,H,B,null,[0,0],[9,9],50);ok('astar finds a path',p&&p.length===19,p&&p.length);ok('astar one turn when turns cost a lot',C.corners(p).length===3,C.corners(p));
 // wall across the middle with a gap at the top row: path must go through the gap
 for(let j=1;j<10;j++)B[5+j*10]=1;p=C.astar2(W,H,B,null,[0,9],[9,9],1);ok('astar goes through the gap',p&&p.some(q=>q[0]===5&&q[1]===0),p);ok('astar never steps on a blocked cell',p.every(q=>!B[q[0]+q[1]*10]));
 for(let j=0;j<10;j++)B[5+j*10]=1;ok('astar null when blocked',C.astar2(W,H,B,null,[0,9],[9,9],1)===null);
 // extra cost steers it: cost on row 0 makes it take row 9 instead
 const B2=new Uint8Array(100),X=new Float32Array(100);for(let i=0;i<10;i++)X[i]=5;p=C.astar2(W,H,B2,X,[0,0],[9,0],1);ok('extra cost steers the path',p&&!p.slice(1,-1).every(q=>q[1]===0),p)}
// segment distance: parallel 3" apart, crossing, skew
ok('segDist parallel',near(C.segDist([0,0,0],[10,0,0],[0,3,0],[10,3,0]).d,3));ok('segDist crossing',near(C.segDist([0,0,0],[10,0,0],[5,-5,0],[5,5,0]).d,0));ok('segDist skew',near(C.segDist([0,0,0],[10,0,0],[5,2,-5],[5,2,5]).d,2));
ok('segDist past the end',near(C.segDist([0,0,0],[10,0,0],[13,4,0],[20,4,0]).d,5));
console.log(pass+' pass, '+fail+' fail');process.exit(fail?1:0);
