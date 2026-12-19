
/* ===== Build number + Check for updates (About and updates) ===== */
(function(){
const has=()=>!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.update);
const isPadOld=()=>!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.save)&&!has();
const isWin=()=>typeof window.Neutralino!=='undefined'||!!window.psDir;
let ready='';
function box(){return document.getElementById('abVer')}
function say(t,cls){const e=document.getElementById('abUpdMsg');if(!e)return;e.textContent=t;e.className=cls||''}
function fill(){const b=box();if(!b)return;
 const where=has()||isPadOld()?'iPad app':isWin()?'Windows app':'web version';
 document.getElementById('abBuild').textContent=(window.PSBUILD||'unknown');
 document.getElementById('abWhere').textContent=where;
 const btn=document.getElementById('abUpd');
 if(ready){say('Update '+ready+' is downloaded. Tap "Load it now".','ok');btn.textContent='Load it now';btn.dataset.go='1'}
 else{btn.textContent='Check for updates';delete btn.dataset.go;
  if(!has()&&!window.psCheckUpdate){
   if(isPadOld())say('This iPad app looks for updates only when it starts fresh. To check now: swipe Pullsheet closed in the app switcher, open it, and when the green bar shows, tap it. Rebuild the iPad app once from the newest Pullsheet.swiftpm.zip to get this button and checks every time you open it.','');
   else if(isWin())say('The Windows app checks each time it starts. Close it and open it again to check now.','');
   else say('The web version is always the newest build.','');
  }else say('','')}}
function check(){const btn=document.getElementById('abUpd');
 if(btn&&btn.dataset.go){location.reload();return}
 if(has()){say('Checking…','');try{window.webkit.messageHandlers.update.postMessage('check')}catch(e){say('Could not check: '+e.message,'bad')}return}
 if(window.psCheckUpdate){say('Checking…','');Promise.resolve(window.psCheckUpdate()).then(r=>window.psUpdateResult(r&&r.status||r||'error',r&&r.build||'')).catch(()=>window.psUpdateResult('offline',''));return}
 fill()}
window.psUpdateResult=function(st,b){if(typeof dbg==='function')dbg('update check',st,b);
 if(st==='ready'||st==='new'){ready=b||ready;fill();return}
 const m={test:'This is the test copy. It does not update itself: Claude sends a new test copy when there are changes.',same:'You are on the newest build'+(b?' ('+b+')':'')+'.',offline:'Could not reach the update server. Check the internet connection and try again.',unsigned:'An update was found but its signature did not match, so it was ignored.',busy:'Already checking…',error:'Something went wrong while checking. Try again in a minute.'};
 say(m[st]||String(st),st==='same'?'ok':st==='busy'?'':'bad')};
const oReady=window.psUpdateReady;
window.psUpdateReady=function(b){ready=b||ready;try{oReady&&oReady(b)}catch(e){}if(document.getElementById('abDlg')&&document.getElementById('abDlg').open)fill()};
document.addEventListener('click',e=>{if(e.target.closest('[data-about]'))setTimeout(fill,0);if(e.target.closest('#abUpd'))check()});
})();

