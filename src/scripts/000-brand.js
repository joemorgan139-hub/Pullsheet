/* ===== App name and look, in ONE place (rebrand prep, 2026-12-22).
   Change BRAND_ON to switch every visible name, the logo, title, tab icon, colors and tagline.
   Saved data, sign-in, sync, update address and app IDs do NOT use this name, so they keep working through a rename.
   Original code for Pullsheet. ===== */
var PS_BRANDS={
 pullsheet:{name:'Pullsheet',a:'Pull',b:'sheet',tag:'',logo:null,colors:null},
 /* Conduit Cowboy (Joseph's pick, 2026-12-22): saddle brown, sunset orange, EMT steel; cowboy hat over a bent piece of conduit. Own drawing. */
 cowboy:{name:'Conduit Cowboy',a:'Conduit ',b:'Cowboy',tag:'Wrangle every job.',
  logo:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#3A1F14"/><g transform="translate(4 10) scale(.78)"><path d="M4 34c8 8 56 8 64 0" fill="none" stroke="#F4F3EF" stroke-width="5" stroke-linecap="round"/><path d="M20 36c0-14 2-26 8-26 4 0 5 4 8 4s4-4 8-4c6 0 8 12 8 26" fill="#E4864A"/><path d="M8 50h36c10 0 16-6 16-16" fill="none" stroke="#C9CCD1" stroke-width="5" stroke-linecap="round"/></g></svg>',
  colors:{acc:'#E4864A',accInk:'#2A160D',accDeep:'#B8612F',steel:'#3A1F14',steel2:'#4A2A1C'}}
};
var BRAND_ON='cowboy';
var PS_BRAND=PS_BRANDS[BRAND_ON]||PS_BRANDS.pullsheet,PSN=PS_BRAND.name;
(function(){const B=PS_BRAND;
 function apply(){try{
  document.title=B.name;
  const bb=document.getElementById('brandB');if(bb){const b=bb.querySelector('b');if(b)b.innerHTML=B.a.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'<span>'+B.b.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span>';if(B.logo){const s=bb.querySelector('svg');if(s)s.outerHTML=B.logo}if(B.tag)bb.title=B.tag+' (Project overview)'}
  document.querySelectorAll('#empty .lockup').forEach(L=>{const b=L.querySelector('b');if(b)b.innerHTML=B.a.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'<span>'+B.b.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span>';const sm=L.querySelector('small');if(sm&&B.tag)sm.textContent=B.tag;if(B.logo){const s=L.querySelector('svg');if(s)s.outerHTML=B.logo}});
  const u=document.getElementById('updNote');if(u&&/^A \S+ update is ready/.test(u.textContent))u.textContent='A '+B.name+' update is ready. Tap to load it.';
  if(B.logo){const l=document.querySelector('link[rel="icon"]');if(l)l.href='data:image/svg+xml,'+encodeURIComponent(B.logo.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))}
  if(B.colors){const c=B.colors,st=document.createElement('style');st.id='psBrandCol';st.textContent=':root,:root[data-theme]{'+Object.keys(c).map(k=>'--'+k+':'+c[k]).join(';')+'}';document.head.appendChild(st)}
 }catch(e){}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();
})();
