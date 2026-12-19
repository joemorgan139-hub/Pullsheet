/* ===== Company: members, invite codes, roles, company projects (enforced on the server with row-level security) ===== */
(function(){
const $$=id=>document.getElementById(id),e=x=>esc(x==null?'':String(x));
const ROLE={owner:'Owner',pm:'Project manager / office',super:'Superintendent / foreman',crew:'Field crew'};
const P=()=>window.PSYNC,CO=()=>P()&&P().co.get();
const ok=()=>P()&&P().signedIn();
const uidMe=()=>P().SY.ses&&P().SY.ses.uid;
const LIST={members:null,invites:null,projects:null,assign:null,err:'',busy:false};
async function api(path,o){if(!await P().fresh())throw new Error('Please sign in again.');return P().api(path,o)}
const rnd=(n,abc)=>{const a=new Uint32Array(n);crypto.getRandomValues(a);return Array.from(a,x=>abc[x%abc.length]).join('')};
async function backup(){try{if(window.psBk&&psBk.backup){await psBk.backup();return true}}catch(err){dbg&&dbg('company backup failed',err.message)}return false}
/* ---------- who am I in a company ---------- */
async function load(){if(!ok())return;try{const me=await api('/rest/v1/ps_member?select=company_id,role,perms&user_id=eq.'+uidMe());
  const c=CO();if(!me.length){if(c){gone(c);}return}
  const m=me[0];let name=c&&c.cid===m.company_id?c.name:'';try{const r=await api('/rest/v1/ps_company?select=name&id=eq.'+m.company_id);if(r[0])name=r[0].name}catch(err){}
  const n=Object.assign({},c&&c.cid===m.company_id?c:{lib:true},{cid:m.company_id,name,role:m.role,perms:m.perms||{}});if(JSON.stringify(n)!==JSON.stringify(c)){if(c&&(c.role!==n.role||JSON.stringify(c.perms||{})!==JSON.stringify(n.perms)))P().co.rescan();P().co.set(n)}
  await projects();apply()}catch(err){LIST.err=err.message}}
function gone(c){P().co.set(null);const was=PRJ.list.filter(p=>p.co===c.cid);if(was.length){PRJ.list=PRJ.list.filter(p=>p.co!==c.cid);if(!PRJ.list.length)PRJ.list=[{id:'p'+uid(),name:'My project'}];if(!PRJ.list.some(p=>p.id===PRJ.cur)){PRJ.cur=PRJ.list[0].id;prjSave();prjAfter()}else prjSave();prjLabel()}apply();msg('You are no longer in the company '+e(c.name||'')+'. Its projects were taken off your list.',true)}
/* company projects I can see go in the project list */
async function projects(){const c=CO();if(!c)return;const l=await api('/rest/v1/ps_project?select=id,name,deleted&company_id=eq.'+c.cid);const vis=l.filter(p=>!p.deleted);LIST.projects=l;
 let ch=false;vis.forEach(p=>{const x=PRJ.list.find(q=>q.id===p.id);if(!x){PRJ.list.push({id:p.id,name:p.name,co:c.cid});ch=true;P().co.rescan()}else if(x.name!==p.name||x.co!==c.cid){x.name=p.name;x.co=c.cid;ch=true}});
 const ids=new Set(vis.map(p=>p.id)),before=PRJ.list.length;PRJ.list=PRJ.list.filter(p=>!(p.co&&!ids.has(p.id)));if(PRJ.list.length!==before)ch=true;
 if(!PRJ.list.length)PRJ.list=[{id:'p'+uid(),name:'My project'}];
 if(ch){if(!PRJ.list.some(p=>p.id===PRJ.cur)){PRJ.cur=PRJ.list[0].id;prjSave();prjAfter()}else prjSave();prjLabel()}}
function apply(){const c=CO(),noP=!!c&&!P().co.price();document.body.classList.toggle('noprice',noP);document.body.classList.toggle('crew',!!c&&c.role==='crew');
 if(c&&c.role==='crew'&&window.psField&&!psField()&&window.psMode)psMode.set('field')}
/* ---------- account dialog section ---------- */
function html(){if(!ok())return'';const c=CO();let h='<div style="border-top:1px solid var(--line);margin-top:12px;padding-top:10px"><h3 style="margin:0 0 4px">Company</h3>';
 if(!c)h+='<p class="sub" style="margin:0 0 8px">Share projects with your crew. Start a company if you run it, or join one with the code you were sent.</p><div class="bar" style="padding:0;border:0;background:none;gap:8px;flex-wrap:wrap"><button data-co2="start">Start a company</button><button data-co2="join" class="on">Join with a code</button></div>';
 else h+='<p style="margin:0 0 6px"><b>'+e(c.name)+'</b> · '+e(ROLE[c.role]||c.role)+(P().co.price()?'':' · prices hidden')+'</p><div class="bar" style="padding:0;border:0;background:none;gap:8px;flex-wrap:wrap">'+(P().co.boss()?'<button data-co2="open" class="on">Members and projects</button>':'')+(c.role!=='owner'?'<button data-co2="leave">Leave company</button>':'')+'</div>';
 return h+'<div id="coM" class="sub" style="margin-top:6px"></div></div>'}
function say(t,bad){const m=$$('coM')||$$('coDM');if(m){m.textContent=t;m.style.color=bad?'var(--warn)':''}}
async function start(){const name=await prompt_('Company name','');if(!name)return;say('Saving a backup first…');await backup();
 try{const r=await api('/rest/v1/ps_company',{m:'POST',b:{name,owner:uidMe()},h:{Prefer:'return=representation'}});const id=r&&r[0]&&r[0].id;if(!id)throw new Error('The company was not made.');
  P().co.set({cid:id,name,role:'owner',perms:{},lib:true,seed:1});apply();say('Company started. Your assemblies and price list are now the company library.');await P().sync(false);if($$('acctDlg').open)P().ui()}
 catch(err){say(/schema cache|ps_company/.test(err.message)?'The company setup file has not been run in Supabase yet. Run "Pullsheet company setup.sql" first.':err.message,true)}}
async function join(){const code=await prompt_('Invite code (8 letters and numbers)','');if(!code)return;say('Saving a backup first…');await backup();
 try{await api('/rest/v1/rpc/ps_join',{m:'POST',b:{code:code.trim().toUpperCase()}});await load();say('Joined. Loading the company projects…');try{sessionStorage.setItem('pullsheet:reloaded',String(Date.now()))}catch(err){}await P().sync(false);setTimeout(()=>location.reload(),300)}
 catch(err){say(err.message,true)}}
async function leave(b){if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again to leave';return}const c=CO();try{await api('/rest/v1/ps_member?company_id=eq.'+c.cid+'&user_id=eq.'+uidMe(),{m:'DELETE'});gone(c);P().ui()}catch(err){say(err.message,true)}}
/* simple text input dialog (no browser prompt, it can freeze the iPad app) */
function prompt_(title,val){return new Promise(res=>{let d=$$('coAsk');if(!d){d=document.createElement('dialog');d.id='coAsk';d.style.width='min(420px,94vw)';document.body.appendChild(d)}
 d.innerHTML='<h3 style="margin:0 0 8px">'+e(title)+'</h3><input id="coAskI" value="'+e(val)+'" style="width:100%;font-size:17px;min-height:46px" autocapitalize="'+(/code/i.test(title)?'characters':'words')+'"><div class="bar" style="padding:10px 0 0;border:0;background:none"><span class="sp"></span><button id="coAskC">Cancel</button><button id="coAskOk" class="on">OK</button></div>';
 const done=v=>{d.close();res(v)};d.querySelector('#coAskOk').onclick=()=>done(d.querySelector('#coAskI').value.trim());d.querySelector('#coAskC').onclick=()=>done('');d.querySelector('#coAskI').onkeydown=ev=>{if(ev.key==='Enter')done(d.querySelector('#coAskI').value.trim())};d.showModal();setTimeout(()=>d.querySelector('#coAskI').focus(),50)})}
/* ---------- members and projects dialog (owner and project managers) ---------- */
async function refresh(){const c=CO();LIST.busy=true;try{const [m,i,a]=await Promise.all([api('/rest/v1/ps_member?select=user_id,email,role,perms&company_id=eq.'+c.cid),c.role==='owner'?api('/rest/v1/ps_invite?select=code,email,role,perms,expires_at,used_at&company_id=eq.'+c.cid):Promise.resolve([]),api('/rest/v1/ps_assign?select=project_id,user_id&company_id=eq.'+c.cid)]);
 LIST.members=m;LIST.invites=i;LIST.assign=a;await projects();LIST.err=''}catch(err){LIST.err=err.message}LIST.busy=false}
function dlgHtml(){const c=CO(),own=c.role==='owner',M=LIST.members||[],I=(LIST.invites||[]).filter(x=>!x.used_at),Pj=(LIST.projects||[]).filter(p=>!p.deleted),A=LIST.assign||[];
 let h='<h2 style="margin:0 0 4px">'+e(c.name)+'</h2><p class="sub" style="margin:0 0 8px">The server checks every read and write, so people only get the projects and prices their role allows.</p>'+(LIST.err?'<p class="sub" style="color:var(--warn)">'+e(LIST.err)+'</p>':'');
 h+='<h3>Members</h3><div class="coL">'+M.map(m=>{const me=m.user_id===uidMe(),pr=!!(m.perms&&m.perms.prices),al=!!(m.perms&&m.perms.all),fld=m.role==='super'||m.role==='crew';
  return '<div class="coR" data-uid="'+e(m.user_id)+'"><span class="grow"><b>'+e(m.email||'Member')+'</b>'+(me?' (you)':'')+'</span>'+
   (own&&m.role!=='owner'?'<select data-cor="role">'+['pm','super','crew'].map(r=>'<option value="'+r+'"'+(m.role===r?' selected':'')+'>'+e(ROLE[r])+'</option>').join('')+'</select>':'<span class="sub">'+e(ROLE[m.role]||m.role)+'</span>')+
   (own&&fld?'<label class="sub coChk"><input type="checkbox" data-cor="prices"'+(pr?' checked':'')+'> Prices</label><label class="sub coChk"><input type="checkbox" data-cor="all"'+(al?' checked':'')+'> All projects</label>':'')+
   (own&&m.role!=='owner'?'<button data-cor="rm">Remove</button>':'')+'</div>'}).join('')+'</div>';
 if(own){h+='<h3>Invite someone</h3><div class="coR" style="flex-wrap:wrap"><input id="coIE" type="email" placeholder="Their email" style="flex:1;min-width:180px;min-height:44px;font-size:16px"><select id="coIR">'+['super','crew','pm'].map(r=>'<option value="'+r+'">'+e(ROLE[r])+'</option>').join('')+'</select><label class="sub coChk"><input type="checkbox" id="coIP"> Can see prices</label><button data-co2="inv" class="on">Make invite code</button></div><div id="coCode"></div>';
  if(I.length)h+='<div class="sub" style="margin-top:6px">Waiting to join:</div>'+I.map(x=>'<div class="coR" data-code="'+e(x.code)+'"><span class="grow">'+e(x.email)+' · '+e(ROLE[x.role])+' · code <b style="letter-spacing:.08em">'+e(x.code)+'</b>'+(new Date(x.expires_at)<new Date()?' (expired)':'')+'</span><button data-cor="unv">Cancel invite</button></div>').join('')}
 h+='<h3>Company projects</h3><p class="sub" style="margin:0 0 6px">Owners and project managers see every company project. Tick the superintendents and crew who work on each one: they only see the projects ticked for them, and the server enforces it.</p>'+(Pj.length?Pj.map(p=>'<div class="coP" data-pj="'+e(p.id)+'"><b>'+e(p.name||'Project')+'</b><div class="coW">'+M.filter(m=>m.role==='super'||m.role==='crew').map(m=>'<label class="sub coChk"><input type="checkbox" data-coa="'+e(m.user_id)+'"'+(A.some(a=>a.project_id===p.id&&a.user_id===m.user_id)?' checked':'')+'> '+e(m.email||'Member')+' <span style="opacity:.7">('+e(ROLE[m.role]||m.role)+')</span></label>').join('')+'</div>'+(()=>{const who=A.filter(a=>a.project_id===p.id).map(a=>(M.find(m=>m.user_id===a.user_id)||{}).email).filter(Boolean);return '<div class="sub" style="margin-top:2px">'+(who.length?'Assigned: '+e(who.join(', ')):'Nobody assigned yet. Owners and project managers still see it.')+'</div>'})()+'</div>').join(''):'<p class="sub">No company projects yet. In Projects, tap Move to company on a project, or Create company project.</p>');
 return h+'<div id="coDM" class="sub" style="margin-top:8px"></div><div class="bar" style="padding:10px 0 0;border:0;background:none"><button data-co2="re">Refresh</button><span class="sp"></span><button data-co2="x" class="on">Close</button></div>'}
async function openDlg(){let d=$$('coDlg');if(!d){d=document.createElement('dialog');d.id='coDlg';d.style.width='min(760px,96vw)';document.body.appendChild(d);
  d.addEventListener('change',async ev=>{const t=ev.target,row=t.closest('[data-uid]'),c=CO();
   try{if(row&&t.dataset.cor==='role'){await api('/rest/v1/ps_member?company_id=eq.'+c.cid+'&user_id=eq.'+row.dataset.uid,{m:'PATCH',b:{role:t.value},h:{Prefer:'return=minimal'}})}
    else if(row&&(t.dataset.cor==='prices'||t.dataset.cor==='all')){const m=LIST.members.find(x=>x.user_id===row.dataset.uid),pm=Object.assign({},m.perms||{});pm[t.dataset.cor]=t.checked;await api('/rest/v1/ps_member?company_id=eq.'+c.cid+'&user_id=eq.'+row.dataset.uid,{m:'PATCH',b:{perms:pm},h:{Prefer:'return=minimal'}})}
    else if(t.dataset.coa){const pid=t.closest('[data-pj]').dataset.pj;if(t.checked)await api('/rest/v1/ps_assign',{m:'POST',b:{project_id:pid,user_id:t.dataset.coa,company_id:c.cid},h:{Prefer:'return=minimal'}});else await api('/rest/v1/ps_assign?project_id=eq.'+pid+'&user_id=eq.'+t.dataset.coa,{m:'DELETE'})}
    else return;await refresh();d.innerHTML=dlgHtml();say('Saved.')}catch(err){say(err.message,true)}});
  d.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const c=CO();
   if(b.dataset.co2==='x'){d.close();return}if(b.dataset.co2==='re'){await refresh();d.innerHTML=dlgHtml();return}
   if(b.dataset.co2==='inv'){const em=($$('coIE').value||'').trim(),role=$$('coIR').value,pr=$$('coIP').checked;if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){say('Type their email address.',true);return}
    const code=rnd(8,'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');try{await api('/rest/v1/ps_invite',{m:'POST',b:{code,company_id:c.cid,email:em,role,perms:pr?{prices:true}:{},created_by:uidMe()},h:{Prefer:'return=minimal'}});
     const txt='You are invited to '+c.name+' in Pullsheet. Sign up or sign in with '+em+' (cloud button at the top, then Account and sync), tap Join with a code, and type: '+code+' . The code works for 7 days.';
     await refresh();d.innerHTML=dlgHtml();$$('coCode').innerHTML='<div class="coCode"><div class="sub">Send this code to '+e(em)+':</div><b>'+code+'</b><div class="bar" style="padding:6px 0 0;border:0;background:none;gap:8px"><button data-co2="cp" data-t="'+e(txt)+'">Copy message</button>'+(navigator.share?'<button data-co2="sh" data-t="'+e(txt)+'">Share</button>':'')+'</div></div>'}catch(err){say(err.message,true)}return}
   if(b.dataset.co2==='cp'){try{await navigator.clipboard.writeText(b.dataset.t);say('Copied. Paste it in a text or email.')}catch(err){say('Copy did not work here. The code is shown above.',true)}return}
   if(b.dataset.co2==='sh'){try{await navigator.share({text:b.dataset.t})}catch(err){}return}
   const row=b.closest('[data-uid]');if(row&&b.dataset.cor==='rm'){if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again to remove';return}try{await api('/rest/v1/ps_member?company_id=eq.'+c.cid+'&user_id=eq.'+row.dataset.uid,{m:'DELETE'});await refresh();d.innerHTML=dlgHtml();say('Removed. They lose company projects at their next sync.')}catch(err){say(err.message,true)}return}
   const ir=b.closest('[data-code]');if(ir&&b.dataset.cor==='unv'){try{await api('/rest/v1/ps_invite?code=eq.'+ir.dataset.code,{m:'DELETE'});await refresh();d.innerHTML=dlgHtml()}catch(err){say(err.message,true)}}})}
 d.innerHTML='<p>Loading…</p>';d.showModal();await refresh();d.innerHTML=dlgHtml()}
/* ---------- company projects: new, move, rename, remove ---------- */
const newId=()=>'cp_'+rnd(10,'abcdefghijklmnopqrstuvwxyz0123456789');
async function newProject(name){const c=CO();if(!c||!P().co.boss())return;const id=newId();try{await api('/rest/v1/ps_project',{m:'POST',b:{id,company_id:c.cid,name,created_by:uidMe()},h:{Prefer:'return=minimal'}})}catch(err){msg('Could not make the company project: '+e(err.message),true);return}
 pmSave();PRJ.list.push({id,name,co:c.cid});PRJ.cur=id;prjSave();prjAfter();PM.proj.name=name;pmSave();msg('Company project <b>'+e(name)+'</b> made. Assign people in Account and sync, Company.')}
const LEGACY=/^takeoff:(?!pm$|pm:|@|projects$|assemblies2$|myparts2?$|log$|rend$|idb$|noidb2$|pl3$|mu$|waste$|form:).+:\d+$/;
async function move(pid,say_){const c=CO(),p=PRJ.list.find(x=>x.id===pid);if(!c||!p||p.co||!P().co.boss())return;say_=say_||msg;say_('Saving a backup first…');await backup();
 const id=newId(),oldPm=p.legacy?'takeoff:pm':'takeoff:pm:'+pid,oldPre=p.legacy?'takeoff:':'takeoff:@'+pid+':',newPre='takeoff:@'+id+':';
 try{await api('/rest/v1/ps_project',{m:'POST',b:{id,company_id:c.cid,name:p.name,created_by:uidMe()},h:{Prefer:'return=minimal'}})}catch(err){say_('Could not make the company project: '+err.message,true);return}
 if(pid===PRJ.cur)pmSave();
 /* 1. copy this project's takeoffs and records */const keys=[];for(let i=0;i<localStorage.length;i++)keys.push(localStorage.key(i));let n=0;
 const mapK=k=>{if(k===oldPm)return'takeoff:pm:'+id;if(p.legacy?LEGACY.test(k):k.indexOf(oldPre)===0)return newPre+k.slice(oldPre.length);const fx='pullsheet:fix:';if(k.indexOf(fx)===0){const r=mapK(k.slice(fx.length));return r?fx+r:null}return null};
 /* 2. drawings, photos and other files kept on this device */const fl=await fsAll(r=>r.pid===pid)||[];for(const r of fl){await fsPut(Object.assign({},r,{id:uid()+uid(),pid:id}))}
 /* 3. files in the account: copy into the company folder */let pmv=localStorage.getItem(oldPm);
 if(P().signedIn()){try{const L=await P().fList(pid);for(const f of L){say_('Copying plans '+(++n)+' of '+L.length+'…');try{await P().fCopy(f.path,P().fBase(id)+'/'+f.path.split('/').pop())}catch(err){dbg&&dbg('copy plan failed',err.message)}}}catch(err){}
  try{const o=JSON.parse(pmv||'null');if(o&&Array.isArray(o.photos))for(const ph of o.photos){if(ph.cp){const to=P().fBase(id+'/photos')+'/'+ph.cp.split('/').pop();try{await P().fCopy(ph.cp,to);ph.cp=to}catch(err){}}}if(o){if(o.proj)o.proj.name=p.name;pmv=JSON.stringify(o)}}catch(err){}}
 keys.forEach(k=>{const t=mapK(k);if(!t)return;let v=k===oldPm?pmv:localStorage.getItem(k);if(typeof v==='string'&&k!==oldPm)v=v.split(oldPre).join(newPre);localStorage.setItem(t,v)});
 p.moved=id;PRJ.list.push({id,name:p.name,co:c.cid});PRJ.cur=id;prjSave();prjAfter();
 say_('Moved. "'+p.name+'" is now a company project. Your personal copy is still in the list; delete it once you have checked the company one.');P().sync(false)}
async function rename(pid,name){const c=CO();if(!c)return;try{await api('/rest/v1/ps_project?id=eq.'+pid,{m:'PATCH',b:{name},h:{Prefer:'return=minimal'}})}catch(err){msg(e(err.message),true)}}
async function removeProject(pid){const c=CO();if(!c||c.role!=='owner')return false;try{await api('/rest/v1/ps_project?id=eq.'+pid,{m:'PATCH',b:{deleted:true},h:{Prefer:'return=minimal'}});return true}catch(err){msg(e(err.message),true);return false}}
document.addEventListener('click',async ev=>{const b=ev.target.closest('[data-co2]');if(!b||b.closest('#coDlg'))return;const a=b.dataset.co2;
 if(a==='start')start();else if(a==='join')join();else if(a==='open')openDlg();else if(a==='leave')leave(b)});
window.psCo={load,html,openDlg,newProject,move,rename,removeProject,apply,projects,LIST};
addEventListener('load',()=>{apply();setTimeout(load,1500)});document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
})();
