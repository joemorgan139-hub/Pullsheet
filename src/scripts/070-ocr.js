/* ===== Reading words from pictures (text recognition) for the plan scan, build 22l.
   Uses Tesseract.js 7.0.0 (Apache-2.0), tesseract.js-core 7.0.0 (Apache-2.0) and the English data
   @tesseract.js-data/eng 1.0.0 (MIT). Runs on this device; nothing is sent anywhere. Downloaded the first time it is
   used (about 7 MB, then kept by the browser), the same way the IFC reader loads. Pinned versions; the main script is
   checked with SRI. Only used to read room names and numbers when a sheet has no readable text.
   Original glue code for Pullsheet. ===== */
(function(){
const V={js:'7.0.0',core:'7.0.0',eng:'1.0.0'},SRI='sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM';
const CDNS=['https://cdn.jsdelivr.net/npm/','https://unpkg.com/'];
const ST={w:null,loading:null,cdn:null,err:''};
function addScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.integrity=SRI;s.crossOrigin='anonymous';s.onload=()=>ok();s.onerror=()=>{s.remove();no(new Error('load failed'))};document.head.appendChild(s)})}
async function load(say){if(ST.w)return ST.w;if(ST.loading)return ST.loading;
 ST.loading=(async()=>{let last=null;for(const c of CDNS){try{if(!window.Tesseract){say&&say('Getting the word reader (about 7 MB, first time only)');await addScript(c+'tesseract.js@'+V.js+'/dist/tesseract.min.js')}
   const w=await Tesseract.createWorker('eng',1,{workerPath:c+'tesseract.js@'+V.js+'/dist/worker.min.js',corePath:c+'tesseract.js-core@'+V.core,langPath:c+'@tesseract.js-data/eng@'+V.eng+'/4.0.0_best_int'});
   await w.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'});ST.w=w;ST.cdn=c;return w}catch(er){last=er}}
  ST.loading=null;ST.err=(last&&last.message)||'could not load';throw new Error('The word reader could not be downloaded. Check the internet connection and try again.')})();
 return ST.loading}
/* read words in a box of the sheet (base units); returns [{s,x0,y0,x1,y1,conf}] in base units */
async function read(bx,opt){opt=opt||{};const say=opt.say,w=await load(say);const k=opt.k||Math.min(4,Math.max(1.5,Math.sqrt(40e6/Math.max(1,bx.w*bx.h)))),T=2400,ov=200;
 const W=Math.round(bx.w*k),H=Math.round(bx.h*k),out=[];const tiles=[];for(let y=0;y<H;y+=T-ov)for(let x=0;x<W;x+=T-ov)tiles.push([x,y]);
 let n=0;for(const [tx,ty] of tiles){n++;if(opt.stop&&opt.stop())return out;say&&say('Reading words '+n+' of '+tiles.length);
  const tw=Math.min(T,W-tx),th=Math.min(T,H-ty);if(tw<40||th<40)continue;const R=await psRead.renderCrop({x:bx.x+tx/k,y:bx.y+ty/k,w:tw/k,h:th/k},k);
  const res=await w.recognize(R.c,{},{blocks:true,text:false});const B=(res.data&&res.data.blocks)||[];
  B.forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>(l.words||[]).forEach(wd=>{const s=(wd.text||'').trim();if(!s||wd.confidence<(opt.minConf||55))return;if(!/[A-Z0-9]/i.test(s))return;
   /* the reader's boxes hug the letters; widen them to a font's line box like PDF text has */const pad=(wd.bbox.y1-wd.bbox.y0)*.3;const q={s,x0:bx.x+(tx+wd.bbox.x0)/k,y0:bx.y+(ty+wd.bbox.y0-pad)/k,x1:bx.x+(tx+wd.bbox.x1)/k,y1:bx.y+(ty+wd.bbox.y1+pad)/k,conf:wd.confidence};
   if(!out.some(o=>o.s===q.s&&Math.abs(o.x0-q.x0)<2&&Math.abs(o.y0-q.y0)<2))out.push(q)}))))}
 return out}
window.psOCR={load,read,ST,V,SRI};
})();
