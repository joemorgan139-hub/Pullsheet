
var LOG=window.LOG=[];try{const o=JSON.parse(localStorage.getItem('takeoff:log')||'[]');if(o.length){LOG=o.slice(-120);LOG.push('---- PAGE RELOADED ----')}}catch(e){}window.dbg=function(){try{const t=new Date().toTimeString().slice(0,8);const m=[].slice.call(arguments).map(a=>a&&a.stack?String(a.stack).split('\n').slice(0,3).join(' | '):(typeof a==='object'?JSON.stringify(a):String(a))).join(' ');LOG.push(t+'  '+m);if(LOG.length>300)LOG.shift();clearTimeout(dbg.t);dbg.t=setTimeout(dbg.flush,400)}catch(e){}};
window.dbg.flush=function(){try{localStorage.setItem('takeoff:log',JSON.stringify(LOG))}catch(e){}};addEventListener('pagehide',()=>dbg.flush());
dbg('build 2026-12-19test-conduit1');(function(){try{const l=window.LOG||[];for(let i=l.length-1;i>=0;i--){const m=/build (\d{4}-\d\d-\d\d[a-z]*)/.exec(l[i]);if(m){window.PSBUILD=m[1];break}}}catch(e){}})();addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button,input,a,label');if(b)dbg('tap',b.id||b.dataset&&Object.keys(b.dataset)[0]||(b.textContent||'').trim().slice(0,24))},true);
dbg('start',navigator.userAgent,'| proto',location.protocol,'| online',navigator.onLine,'| dpr',window.devicePixelRatio,'| screen',screen.width+'x'+screen.height);
{let kn=0;addEventListener('keydown',e=>{if(kn++<8)dbg('keydown',e.key,'in',(e.target.tagName||'')+(e.target.id?'#'+e.target.id:''),'defaultPrevented='+e.defaultPrevented)},true);addEventListener('focusin',e=>dbg('focus',(e.target.tagName||'')+(e.target.id?'#'+e.target.id:'')),true)}
/* hardware-key fallback: the native iPad wrapper calls this only when the page never got a real keydown */
window.__lastKey=0;addEventListener('keydown',e=>{window.__lastKey=Date.now()},true);
window.__nativeKey=function(k){const t=Date.now();dbg('native key',k);setTimeout(()=>{if(window.__lastKey>t-250)return;
  const el=document.activeElement||document.body,ed=el&&(el.tagName==='TEXTAREA'||(el.tagName==='INPUT'&&!/^(checkbox|radio|button|submit|range|color|file)$/i.test(el.type))||el.isContentEditable);
  const fire=(key)=>{['keydown','keyup'].forEach(n=>el.dispatchEvent(new KeyboardEvent(n,{key,bubbles:true,cancelable:true})))};
  try{
    if(k==='Backspace'){if(ed)document.execCommand('delete')}
    else if(k==='Enter'){if(ed&&el.tagName==='TEXTAREA')document.execCommand('insertText',false,'\n');else fire('Enter')}
    else if(k==='Escape'){fire('Escape')}
    else if(k==='Tab'){const f=[...document.querySelectorAll('input,textarea,select,button,[tabindex]')].filter(x=>!x.disabled&&x.offsetParent!==null);const i=f.indexOf(el);if(f.length)f[(i+1)%f.length].focus()}
    else if(k==='ArrowLeft'||k==='ArrowRight'){if(ed&&el.setSelectionRange){const d=k==='ArrowLeft'?-1:1,a=el.selectionStart+d;el.setSelectionRange(Math.max(0,a),Math.max(0,a))}else fire(k)}
    else if(k==='ArrowUp'||k==='ArrowDown'){fire(k)}
    else if(k.length===1){if(ed)document.execCommand('insertText',false,k);else fire(k)}
  }catch(e){dbg('native key failed',e)}
},120)};
addEventListener('error',e=>dbg('ERROR',e.message,(e.filename||'').split('/').pop()+':'+e.lineno+':'+e.colno));
addEventListener('unhandledrejection',e=>dbg('REJECTION',e.reason&&e.reason.message?e.reason.message:String(e.reason)));
addEventListener('securitypolicyviolation',e=>dbg('CSP blocked',e.violatedDirective,e.blockedURI));
['error','warn'].forEach(k=>{const o=console[k];console[k]=function(){dbg('console.'+k,[].slice.call(arguments).join(' ').slice(0,300));return o.apply(console,arguments)}});
