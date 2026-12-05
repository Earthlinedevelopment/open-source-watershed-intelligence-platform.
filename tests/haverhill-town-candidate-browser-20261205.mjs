import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const candidate=readFileSync('index.html','utf8');
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push(String(e).slice(0,240)));
page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text().slice(0,200));});
const allowed=new Set(['earthlinedevelopment.org','www.earthlinedevelopment.org']);
await page.route(/^https:\/\/(?:www\.)?earthlinedevelopment\.org\/(?:\?.*)?$/,async route=>{
 const req=route.request(),u=new URL(req.url());
 if(req.isNavigationRequest()&&req.resourceType()==='document'&&allowed.has(u.hostname)&&u.pathname==='/')
   return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:candidate});
 return route.continue();
});
const output='tests/evidence/haverhill-town-candidate-browser.png';
try{
 const response=await page.goto('https://earthlinedevelopment.org/?earthline_haverhill_candidate=20261205',{waitUntil:'domcontentloaded',timeout:45000});
 assert(response?.ok(),'browser candidate origin failed');
 await page.locator('#searchInput').waitFor({state:'visible',timeout:20000});
 const input=page.locator('#searchInput');
 await input.fill('Haverhill, Massachusetts');
 await input.press('Enter');
 await page.waitForFunction(()=>{
  const a=window.EARTHLINE_REGIONAL_CAMERA_AUDIT_16147;
  return a&&String(a.query||'').toLowerCase().includes('haverhill')&&Array.isArray(a.cameraBounds);
 },undefined,{timeout:80000});
 await page.waitForTimeout(600);
 const r=await page.evaluate(()=>{
  const a=window.EARTHLINE_REGIONAL_CAMERA_AUDIT_16147;
  const h=window.__EARTHLINE_REGIONAL_TEST_HOOKS_16147;
  const b=h?.analysisBounds?.({lat:42.782945,lng:-71.087436,placeType:'place',countryCode:'us'});
  const m=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
  const c=m?.getCenter?.();
  return {audit:a,bounds:b,zoom:m?.getZoom?.(),center:c?{lng:c.lng,lat:c.lat}:null,
   runState:document.documentElement.dataset.earthlineRunState,
   name:document.getElementById('locName')?.textContent,
   tileSources:m?.getStyle?.()?.sources&&Object.keys(m.getStyle().sources).length};
 });
 console.log('HAVERHILL_CANDIDATE_BROWSER',JSON.stringify({r,errors}));
 assert(Array.isArray(r.bounds),'City analysis extent missing');
 const mid=(r.bounds[1]+r.bounds[3])/2;
 const kmh=(r.bounds[3]-r.bounds[1])*111.32;
 const kmw=(r.bounds[2]-r.bounds[0])*111.32*Math.cos(mid*Math.PI/180);
 assert(Math.abs(kmw-70)<.3&&Math.abs(kmh-70)<.3,'City extent not 70km: '+JSON.stringify({kmw,kmh}));
 assert(r.center&&Math.abs(r.center.lat-42.782945)<.15&&Math.abs(r.center.lng+71.087436)<.15,
  'Map camera not centered near Haverhill');
 assert(Number(r.zoom)>6&&Number(r.zoom)<10,'Map camera did not reach regional zoom');
 assert(r.audit.sampledAreaCoveredByCamera>.94,'Map does not cover chosen City analysis area');
 console.log('PASS: Haverhill candidate map and analysis framing match on real public-origin WebGL.');
}finally{
 mkdirSync('tests/evidence',{recursive:true});
 await page.screenshot({path:output,fullPage:false}).catch(()=>{});
 console.log('SCREENSHOT',output);
 await browser.close();
}
