/* ---------- conduit engine hookup: panel face layout + strut stand-off (dev) ---------- */
const STRUTS=[['free','No wall'],['wall','Flat on wall'],['shallow','7/8" thin strut'],['deep','1-5/8" thick strut']];
const SPACES=[['locknut','Locknuts'],['strap','Strut straps'],['custom','My own']];
const ALIGNS=[['center','Center'],['left','Left'],['right','Right']];
function layFace(bk,A){return SIDEF(bk.face)?{W:A.d,D:A.h}:{W:A.w,D:A.d}}
function layOf(bk,A,M){const L=bk.lay||{},n=v=>v==null||v===''?null:+v;
 return psCE.faceLayout(layFace(bk,A),M.map(m=>({size:m.size||'3/4"',type:m.t||'EMT'})),{mode:L.mode||'locknut',gap:n(L.gap)!=null?n(L.gap):.25,strapGap:n(L.sg)!=null?n(L.sg):.5,cc:bk.cc,rows:+bk.rows||1,align:L.align||'center',back:n(L.back),edge:n(L.edge)!=null?n(L.edge):1,strut:L.strut==='free'||!L.strut?'none':L.strut==='wall'?'none':L.strut,boxOff:boxOff(A)})}
/* how far the back of the box sits off the wall behind it (0 when tight to it, big when out in the room) */
function boxOff(A){const r=room(),f=front(A),k=Math.min(.5,A.d/2);return Math.max(0,rayWall(A.x-f.x*(A.d/2-k),A.z-f.z*(A.d/2-k),-f.x,-f.z,r)-k)}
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
  out.push({pts:Q,R:RR,dl})});return{list:out,dep,bo}}
function layText(bk,A,M){if(!bk.lay)return '';const L=bk.lay,{lay}=layOffsets(bk,A,M),F=layFace(bk,A),side=SIDEF(bk.face);let h='';
 if(!lay.fits)h+='<p class="sub" style="color:#c1121f;font-weight:700">'+lay.notes.map(e).join(' ')+'</p>';
 const xs=lay.slots;if(xs.length){const cc=xs.length>1&&xs[1].row===xs[0].row?IN(xs[1].u-xs[0].u)+'"':'';h+='<p class="sub">'+(cc?'First two on '+cc+' centers. ':'')+'Leftmost '+IN(xs[0].u)+'" from the left edge, '+IN(xs[0].v)+'" '+(side?'down from the top':'from the back')+'.</p>'}
 if(L.strut&&L.strut!=='free'&&!side){const dep=(psCE.STRUT[L.strut]||{depth:0}).depth,bo=boxOff(A);if(bo>12)h+='<p class="sub">Not against a wall, so the strut setting does nothing here.</p>';else{const s=xs[0];if(s){const runOff=dep+s.od/2,ko=bo+s.v,dl=runOff-ko;h+='<p class="sub">On the wall the conduits sit '+IN(runOff)+'" off the wall (center). The '+(bo>.05?'box is '+IN(bo)+'" off the wall, so the ':'')+'knockouts are '+IN(ko)+'" off it. '+(Math.abs(dl)<.05?'They line up, no offset needed.':'Each one gets a '+IN(Math.abs(dl))+'" offset at '+(+L.ka||30)+'° just '+(bk.face==='bottom'?'under':'above')+' the box, '+(dl<0?'toward':'away from')+' the wall.')+'</p>'}}}
 return h}
function layFields(pfx,L,cc,isK){L=L||{};return '<div class="r3row">'+fld('Spacing',sel(pfx+'.lmode',L.mode||'locknut',SPACES))+(L.mode==='custom'?fld('Center to center',tin(pfx+'.cc',cc)):L.mode==='strap'?fld('Gap between straps',tin(pfx+'.lsg',IN(L.sg!=null?+L.sg:.5)+'"')):fld('Gap between locknuts',tin(pfx+'.lgap',IN(L.gap!=null?+L.gap:.25)+'"')))+fld('Line up',sel(pfx+'.lalign',L.align||'center',ALIGNS))+'</div>'+
 '<div class="r3row">'+fld('Mounted',sel(pfx+'.lstrut',L.strut||'free',STRUTS))+fld('From back',tin(pfx+'.lback',L.back!=null&&L.back!==''?IN(+L.back)+'"':''))+fld('Offset angle',sel(pfx+'.lka',String(L.ka||30),[['10','10°'],['22.5','22.5°'],['30','30°'],['45','45°']]))+'</div>'}
function laySet(L,f,v){if(f==='lmode')L.mode=v;else if(f==='lalign')L.align=v;else if(f==='lstrut')L.strut=v;else if(f==='lka')L.ka=+v;else{const x=v===''?'':parseIn(v,null);if(x==null)return false;({lgap:'gap',lsg:'sg',lback:'back'})[f]&&(L[({lgap:'gap',lsg:'sg',lback:'back'})[f]]=x)}return true}
