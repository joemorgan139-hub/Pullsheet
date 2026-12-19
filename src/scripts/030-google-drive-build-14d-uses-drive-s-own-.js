/* ===== Google Drive (build 14d): uses Drive's own apps, so no Google sign-in inside Pullsheet.
   iPad: the Files box (Browse > Google Drive) and the share box (Save to Files > Google Drive).
   Windows: a folder inside Google Drive for desktop that files open from and save into (window.psDesk). ===== */
(function(){
const $$=id=>document.getElementById(id);
const pad=()=>!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.save);
const desk=()=>!!window.psDesk;
async function openDrive(){
 if(desk()){try{const fs=await psDesk.openFiles(true);if(!fs.length)return;if(fs.length>1)await fsAddFiles(fs.slice(1),'plan');showView('take');await openDrawing(fs[0]);msg('Opened '+esc(fs[0].name)+' from Google Drive'+(fs.length>1?'. The other '+(fs.length-1)+' are in Project, Plan sets.':'.'))}catch(e){msg('Could not open from Drive: '+esc(e.message||String(e)),true)}return}
 const i=$$('file');if(!i)return;if(pad())msg('In the box that opens, tap <b>Browse</b>, then <b>Google Drive</b>.');i.click()}
function dlg(){let d=$$('gdDlg');if(!d){d=document.createElement('dialog');d.id='gdDlg';d.style.width='min(560px,94vw)';document.body.appendChild(d);
  d.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
   if(b.id==='gdClose')d.close();
   if(b.id==='gdOpen'){d.close();openDrive()}
   if(b.id==='gdPick'){await psDesk.pickDir();fill()}
   if(b.id==='gdClear'){psDesk.clearDir();fill()}});
  d.addEventListener('change',e=>{if(e.target.id==='gdAuto'){try{localStorage.setItem('psdrive:auto',e.target.checked?'1':'0')}catch(x){}}})}
 fill();d.showModal()}
function fill(){const d=$$('gdDlg');if(!d)return;let h='<h2 style="margin:0 0 6px">Google Drive</h2>';
 if(desk()){const dir=psDesk.driveDir(),auto=localStorage.getItem('psdrive:auto')==='1';
  h+='<p class="sub" style="margin:0 0 10px">Uses <b>Google Drive for desktop</b> (Google\'s free Windows app, signed in with your work account). It puts your Drive on this PC as a drive letter, usually G:.</p>'+
   '<h3 style="margin:12px 0 4px">Your Pullsheet folder in Drive</h3><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><code style="flex:1;min-width:200px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--bg)">'+(dir?esc(dir):'Not picked yet')+'</code><button id="gdPick" class="on" style="min-height:44px">'+(dir?'Change folder':'Pick folder')+'</button>'+(dir?'<button id="gdClear" style="min-height:44px">Clear</button>':'')+'</div>'+
   '<label class="fl" style="margin-top:10px;display:flex;gap:8px;align-items:center"><input type="checkbox" id="gdAuto"'+(auto?' checked':'')+(dir?'':' disabled')+'> Save files straight into this folder (no Save As box)</label>'+
   '<p class="sub">Exports, orders, CSVs and pictures save there. For proposals, T&amp;M tickets and reports, tap Print, pick <b>Microsoft Print to PDF</b>, and save into the same Drive folder.</p>'}
 else if(pad()){h+='<p class="sub" style="margin:0 0 10px">Install the free <b>Google Drive</b> app on this iPad and sign in with your work account. Pullsheet then reaches Drive through the iPad\'s own Files and Share boxes, so nothing else needs setting up.</p>'+
   '<h3 style="margin:12px 0 4px">Open plans and specs from Drive</h3><p class="sub" style="margin:0">Tap <b>Open from Google Drive</b>, then <b>Browse</b> &gt; <b>Google Drive</b>. If Google Drive is not listed, tap the ••• button, then Edit, and turn it on.</p>'+
   '<h3 style="margin:12px 0 4px">Save to Drive</h3><p class="sub" style="margin:0">When Pullsheet saves a file, the Share box opens: tap <b>Save to Files</b> &gt; <b>Google Drive</b> and pick the job folder. For proposals, T&amp;M tickets and reports: tap Print, then the Share button at the top, then Save to Files &gt; Google Drive. The iPad remembers the last folder you used.</p>'}
 else h+='<p class="sub" style="margin:0 0 10px">On a computer with <b>Google Drive for desktop</b>, your Drive shows as a drive letter (usually G:). Open plans from there, and pick your Drive folder in the Save box when you save. Without it, download files from drive.google.com first, then open them here.</p>';
 h+='<p class="sub" style="margin-top:10px">Only your job files go to Drive. Pullsheet\'s own data stays on this device and in your Pullsheet account.</p>';
 h+='<div class="bar" style="padding:10px 0 0;border:0;background:none"><button id="gdOpen" style="min-height:44px">Open from Google Drive</button><span class="sp"></span><button id="gdClose" class="on" style="min-height:44px">Close</button></div>';d.innerHTML=h}
/* buttons: footer, Plan sets, empty screen */
function addButtons(){const ab=document.querySelector('#side .about');if(ab&&!ab.querySelector('[data-gdrive]')){const b=document.createElement('button');b.dataset.gdrive='1';b.textContent='Google Drive';ab.insertBefore(b,ab.querySelector('[data-about]'))}}
document.addEventListener('click',e=>{if(e.target.closest('[data-gdrive]')){dlg();return}if(e.target.closest('[data-gdopen]')){openDrive()}});
const oPl=window.pmPlans;if(typeof oPl==='function'){window.pmPlans=function(){return oPl.apply(this,arguments).replace('<span class="sp"></span><label class="btnlike on">+ Add plans','<span class="sp"></span><button data-gdopen style="min-height:40px">Open from Google Drive</button><button data-gdrive style="min-height:40px">Drive help</button><label class="btnlike on">+ Add plans')};try{pmPlans=window.pmPlans}catch(e){}}
if(document.readyState==='complete')addButtons();else addEventListener('load',addButtons);
window.psDrive={openDrive,dlg};
})();
