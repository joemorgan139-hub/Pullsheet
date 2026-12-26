// Renders the Conduit Cowboy app icon (own drawing, same as 000-brand.js logo) to /tmp/icon/app_1024.png and ipad_1024.png. Run from tests/.
import {chromium} from 'playwright-core';
const inner='<g transform="translate(4 10) scale(.78)"><path d="M4 34c8 8 56 8 64 0" fill="none" stroke="#F4F3EF" stroke-width="5" stroke-linecap="round"/><path d="M20 36c0-14 2-26 8-26 4 0 5 4 8 4s4-4 8-4c6 0 8 12 8 26" fill="#E4864A"/><path d="M8 50h36c10 0 16-6 16-16" fill="none" stroke="#C9CCD1" stroke-width="5" stroke-linecap="round"/></g>';
const svg=(rx,sz)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${sz}" height="${sz}"><rect width="64" height="64" rx="${rx}" fill="#3A1F14"/>${inner}</svg>`;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage({viewport:{width:1024,height:1024}});
for(const [f,rx,sz] of [['app_1024.png',14,1024],['ipad_1024.png',0,1024]]){await p.setContent(`<html><body style="margin:0;background:transparent">${svg(rx,sz)}</body></html>`);await p.screenshot({path:'/tmp/icon/'+f,clip:{x:0,y:0,width:sz,height:sz},omitBackground:true})}
await b.close();
