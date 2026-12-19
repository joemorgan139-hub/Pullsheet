/* ===== Crash catcher (build 13s): saves errors on this device, never sent anywhere unless the person sends them ===== */
(function(){
const K='pscrash',MAX=30;
const get=()=>{try{return JSON.parse(localStorage.getItem(K)||'[]')}catch(e){return[]}};
const put=a=>{try{localStorage.setItem(K,JSON.stringify(a.slice(-MAX)))}catch(e){}};
const build=()=>{const L=window.LOG||[];for(let i=L.length-1;i>=0;i--){const m=/build (\S+)/.exec(L[i]);if(m)return m[1]}return'?'};
const where=()=>{const v=['#asm','#pm'].find(s=>{const e=document.querySelector(s);return e&&!e.classList.contains('hide')});return v==='#asm'?'Assemblies':v==='#pm'?'Project':'Takeoff'};
let lastSig='',lastT=0;
function save(kind,m,stack,src){m=String(m||'Unknown error');if(/ResizeObserver loop|Script error\.?$/.test(m)&&!stack)return;
 const sig=m+'|'+src,now=Date.now();if(sig===lastSig&&now-lastT<5000)return;lastSig=sig;lastT=now;
 const r={t:now,kind,msg:m.slice(0,500),src:src||'',stack:String(stack||'').split('\n').slice(0,8).join('\n').slice(0,1500),build:build(),view:where(),mode:window.psField&&psField()?'Field':'Office',ua:navigator.userAgent,log:(window.LOG||[]).slice(-25)};
 const a=get();a.push(r);put(a);banner()}
addEventListener('error',e=>{if(!e||!e.message)return;save('Error',e.message,e.error&&e.error.stack,(e.filename||'').split('/').pop()+':'+e.lineno+':'+e.colno)});
addEventListener('unhandledrejection',e=>{const r=e&&e.reason;if(r&&r.name==='AbortError')return;save('Unfinished task',r&&r.message?r.message:String(r),r&&r.stack,'')});
function banner(){let b=document.getElementById('crB');if(!b){b=document.createElement('div');b.id='crB';b.setAttribute('role','alert');
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:9999;background:#1f2933;color:#fff;border-radius:12px;padding:10px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 6px 24px rgba(0,0,0,.3);font:600 15px system-ui;max-width:92vw';
  b.innerHTML='<span>Something went wrong. A report was saved on this device.</span><button data-crash style="min-height:40px">See report</button><button id="crX" aria-label="Close" style="min-height:40px">✕</button>';document.body.appendChild(b)}
 b.style.display='flex';clearTimeout(banner.t);banner.t=setTimeout(()=>{b.style.display='none'},12000)}
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const tm=t=>new Date(t).toLocaleString();
function text(a){return'Pullsheet problem report\n'+a.map((r,i)=>'\n#'+(i+1)+'  '+tm(r.t)+'\n'+r.kind+': '+r.msg+(r.src?'\nAt: '+r.src:'')+'\nBuild '+r.build+' | '+r.view+' | '+r.mode+' mode\nDevice: '+r.ua+(r.stack?'\nDetails:\n'+r.stack:'')+'\nLast steps:\n'+r.log.join('\n')).join('\n\n----')}
function dlg(){let d=document.getElementById('crDlg');if(!d){d=document.createElement('dialog');d.id='crDlg';d.style.maxWidth='640px';document.body.appendChild(d)}
 const a=get().slice().reverse();let h='<h2 style="margin:0 0 6px">Problems and crash reports</h2><p class="sub" style="margin:0 0 8px">When something goes wrong, Pullsheet saves what happened here, on this device only. Nothing is sent unless you send it. Send these to whoever is fixing the app.</p>';
 if(!a.length)h+='<p><b>No problems saved.</b> Everything has run without errors on this device.</p>';
 else h+='<div style="max-height:45vh;overflow:auto;border:1px solid var(--line);border-radius:10px">'+a.map(r=>'<div style="padding:8px 10px;border-bottom:1px solid var(--line)"><b>'+esc(tm(r.t))+'</b> · '+esc(r.view)+' · build '+esc(r.build)+'<div style="color:var(--warn);word-break:break-word">'+esc(r.kind+': '+r.msg)+'</div></div>').join('')+'</div>';
 h+='<p id="crM" class="sub" style="min-height:1.2em;margin:6px 0 0"></p><div class="bar" style="padding:8px 0 0;border:0;background:none;flex-wrap:wrap;gap:8px">'+(a.length?'<button id="crCopy">Copy report</button><button id="crDl">Save report file</button><button id="crMail">Email report</button><span class="sp"></span><button id="crClr">Clear</button>':'<span class="sp"></span>')+'<button id="crClose" class="on">Close</button></div>';
 d.innerHTML=h;if(!d.open)d.showModal()}
document.addEventListener('click',async ev=>{const t=ev.target,M=s=>{const m=document.getElementById('crM');if(m)m.textContent=s};
 if(t.closest('#crX')){document.getElementById('crB').style.display='none';return}
 if(t.closest('[data-crash]')){const b=document.getElementById('crB');if(b)b.style.display='none';document.querySelectorAll('dialog[open]').forEach(x=>{if(x.id!=='crDlg')x.close()});dlg();return}
 if(t.closest('#crClose')){document.getElementById('crDlg').close();return}
 const tx=()=>text(get());
 if(t.closest('#crCopy')){try{await navigator.clipboard.writeText(tx());M('Copied. Paste it into a message or email.')}catch(e){const ta=document.createElement('textarea');ta.value=tx();document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(x){}ta.remove();M(ok?'Copied. Paste it into a message or email.':'Could not copy here. Use Save report file instead.')}}
 if(t.closest('#crDl')){const name='Pullsheet problem report '+new Date().toISOString().slice(0,10)+'.txt';let ok=false;if(typeof dlSave==='function')ok=await dlSave(name,tx());
  if(!ok&&!(typeof DL!=='undefined'&&DL)){const u=URL.createObjectURL(new Blob([tx()],{type:'text/plain'})),l=document.createElement('a');l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);ok=true}if(ok)M('Saved '+name+'.')}
 if(t.closest('#crMail')){let b=tx();if(b.length>1800)b=b.slice(0,1800)+'\n… (shortened: use Save report file for the full report)';location.href='mailto:?subject='+encodeURIComponent('Pullsheet problem report')+'&body='+encodeURIComponent(b)}
 if(t.closest('#crClr')){const b=t.closest('#crClr');if(!b.dataset.s){b.dataset.s=1;b.textContent='Tap again to clear';return}put([]);dlg()}});
window.psCrash={get,save,text,open:dlg};
})();
