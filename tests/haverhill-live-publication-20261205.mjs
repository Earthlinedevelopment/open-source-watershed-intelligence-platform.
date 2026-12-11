import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[];
page.on('pageerror',e=>errors.push('page: '+String(e).slice(0,230)));
page.on('console',e=>{if(e.type()==='error')errors.push('console: '+e.text().slice(0,180));});
const get=()=>page.evaluate(()=>{
 const map=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
 const cam=map?.getCenter?.();
 const vis=window.EARTHLINE_REGIONAL_VISUAL_DATA_16020||null;
 const audit=window.EARTHLINE_REGIONAL_CAMERA_AUDIT_16147||null;
 const run=window.EARTHLINE_LAST_LIVE_REGIONAL_RUN_15970||null;
 const err=window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970||null;
 return {
  commitSentinel:document.documentElement.outerHTML.includes('townWithoutBounds'),
  center:cam?{lng:cam.lng,lat:cam.lat}:null,zoom:map?.getZoom?.(),
  tier:document.documentElement.dataset.earthlineAnalysisTier,
  state:document.documentElement.dataset.earthlineRunState,
  location:document.getElementById('locName')?.textContent||'',
  search:document.getElementById('searchInput')?.value||'',
  audit,
  hasVisual:!!vis,visualQuery:vis?.query,
  swales:vis?.swales?.features?.length||0,
  contours:vis?.contours?.features?.length||0,
  flows:vis?.flows?.features?.length||0,
  runQuery:run?.query,run,
  error:err,
 };
});
const path='tests/evidence/haverhill-live-20261205.png';
try{
 let loaded=false;
 for(let i=0;i<35;i++){
   const r=await page.goto('https://earthlinedevelopment.org/?haverhill_production_probe='+i,{waitUntil:'domcontentloaded',timeout:45000});
   if(r?.ok()&&(await page.content()).includes('const townWithoutBounds=')){loaded=true;break}
   await page.waitForTimeout(3000);
 }
 assert(loaded,'live primary domain does not yet serve the bounded City Search patch');
 await page.locator('#searchInput').fill('Haverhill, Massachusetts');
 await page.locator('#searchInput').press('Enter');
 await page.waitForFunction(()=>{
  const a=window.EARTHLINE_REGIONAL_CAMERA_AUDIT_16147;
  return a?.query==='Haverhill, Massachusetts'&&a?.sampledAreaCoveredByCamera>=.98;
 },undefined,{timeout:60000});
 await page.waitForFunction(()=>{
  const v=window.EARTHLINE_REGIONAL_VISUAL_DATA_16020;
  const state=document.documentElement.dataset.earthlineRunState;
  return state==='failed'||(v?.query==='Haverhill, Massachusetts'&&['published','complete','completed','success'].includes(state));
 },undefined,{timeout:120000});
 const v=await get();console.log('EARTHLINE_HAVERHILL_LIVE_RESULT',JSON.stringify({v,errors}));
 assert(v.state==='published'||v.state==='complete'||v.state==='completed'||v.state==='success','City screening not published: '+JSON.stringify(v.error));
 assert(v.center&&Math.abs(v.center.lat-42.783743)<.14&&Math.abs(v.center.lng+71.087436)<.14,'wrong map center');
 assert(v.audit?.sampledAreaCoveredByCamera>=.98,'camera does not cover analytical window');
 assert(v.swales>0,'zero regional swales');
 assert(v.contours>0&&v.flows>0,'missing terrain contour/flow layers');
 console.log('PASS: PUBLIC HAVERHILL CITY REGIONAL FULL PUBLICATION',JSON.stringify({swales:v.swales,contours:v.contours,flows:v.flows,state:v.state,center:v.center,zoom:v.zoom}));
}catch(e){
 console.log('FAIL Haverhill live',String(e),JSON.stringify({capture:await get().catch(()=>null),errors}));
 throw e;
}finally{
 mkdirSync('tests/evidence',{recursive:true});
 await page.screenshot({path,fullPage:false}).catch(()=>{});
 await browser.close();
}
