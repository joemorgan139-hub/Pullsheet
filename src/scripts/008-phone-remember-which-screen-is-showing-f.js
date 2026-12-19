/* phone: remember which screen is showing (for the top bar) and start with the menu tucked away */
(function(){const set=()=>{const v=!document.getElementById('asm').classList.contains('hide')?'asm':!document.getElementById('pm').classList.contains('hide')?'pm':'take';document.body.classList.remove('v-take','v-asm','v-pm');document.body.classList.add('v-'+v)};
 const o=window.showView;if(typeof o==='function'){window.showView=function(v){const r=o.apply(this,arguments);set();return r}}
 try{showView=window.showView}catch(e){}
 set();new MutationObserver(set).observe(document.getElementById('pm'),{attributes:true,attributeFilter:['class']});new MutationObserver(set).observe(document.getElementById('asm'),{attributes:true,attributeFilter:['class']});
 if(matchMedia('(max-width:600px)').matches&&typeof menu==='function')menu(false);
 /* tap the drawing area to tuck the menu away on a phone */
 document.getElementById('view').addEventListener('pointerdown',()=>{if(matchMedia('(max-width:600px)').matches&&!document.getElementById('side').classList.contains('hide')&&typeof menu==='function')menu(false)},true);
})();
