/* ===== App name and look, in ONE place (rebrand prep, 2026-12-22).
   Change BRAND_ON to switch every visible name, the logo, title, tab icon, colors and tagline.
   Saved data, sign-in, sync, update address and app IDs do NOT use this name, so they keep working through a rename.
   Original code for Pullsheet. ===== */
var PS_BRANDS={
 pullsheet:{name:'Pullsheet',a:'Pull',b:'sheet',tag:'',logo:null,colors:null},
 /* draft look (navy, spark yellow, saddle brown; hat with a spark over a circuit trace). The first word is set once the name is confirmed. */
 cowboy:{name:'Conduit Cowboy',a:'Conduit ',b:'Cowboy',tag:'Tame every takeoff.',
  logo:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="15" fill="#172033"/><g transform="translate(5 9) scale(.45)"><path d="M6 60c14 14 94 14 108 0" fill="none" stroke="#F4F3EF" stroke-width="9" stroke-linecap="round"/><path d="M30 62c0-24 4-46 16-46 7 0 8 7 14 7s7-7 14-7c12 0 16 22 16 46" fill="#B8733E"/><path d="M64 26l-8 14h9l-6 13" fill="none" stroke="#FFC83D" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 84h22l6-6h24l6 6h22" fill="none" stroke="#FFC83D" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
  colors:{acc:'#FFC83D',accInk:'#172033',accDeep:'#B8733E',steel:'#172033',steel2:'#1F2B44'}}
};
var BRAND_ON='pullsheet';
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
