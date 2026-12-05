import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('/tmp/earthline-public-smoke/node_modules/playwright');
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
const checks=[
 {query:'Arizona',label:'Arizona state',timeout:70000},
 {query:'Massachusetts',label:'Massachusetts state',timeout:70000},
 {query:'Concord, MA',label:'Massachusetts town absent from prior Census Places index',timeout:55000}
];
let failures=0;
for(const check of checks){
 const context=await browser.newContext({viewport:{width:1280,height:900},ignoreHTTPSErrors:false});
 const page=await context.newPage();const errors=[],failed=[];
 page.on('pageerror',e=>errors.push(String(e?.message||e).slice(0,240)));
 page.on('requestfailed',r=>{if(failed.length<12)failed.push({url:r.url().slice(0,180),failure:r.failure()?.errorText})});
 try{
  const response=await page.goto('https://earthlinedevelopment.org/?earthline_smoke=20261205',{waitUntil:'domcontentloaded',timeout:40000});
  await page.locator('#searchInput').waitFor({state:'visible',timeout:16000});
  await page.locator('#searchInput').fill(check.query);
  await page.locator('#runBtn').click({timeout:16000});
  try{
   await page.waitForFunction(()=>document.documentElement.dataset.earthlineRunState==='published',{timeout:check.timeout,polling:1000});
  }catch(e){errors.push('PUBLISH_TIMEOUT:'+String(e?.message||e).slice(0,120))}
  const audit=await page.evaluate(()=>{
   const r=window.earthlineRegional15778||{};
   const d=window.EARTHLINE_DISPLAYED_RUN_16151||{};
   const v=window.EARTHLINE_REGIONAL_VISUAL_DATA_16020||{};
   return {state:document.documentElement.dataset.earthlineRunState||'',
     query:d.query||'',tier:d.tier||d.extentClass||'',runToken:!!d.runToken,
     mode:r.mode||'',active:r.active,running:r.running,
     swales:(r.swales?.features||[]).length,visualSwales:(v.swales?.features||v.features||[]).length,
     water:(r.flow?.features||[]).length,contours:(r.contours?.features||[]).length,
     status:document.getElementById('earthlineVermontStatus16147')?.textContent?.slice(0,220)||'',
     mapReady:typeof earthlineMap!=='undefined'&&!!earthlineMap,
     center:(typeof earthlineMap!=='undefined'&&earthlineMap)?[earthlineMap.getCenter().lng,earthlineMap.getCenter().lat]:null
   };
  });
  const passed=audit.state==='published'&&audit.runToken&&audit.mapReady&&(audit.swales>0||audit.visualSwales>0);
  if(!passed)failures++;
  console.log('CASE',check.label,passed?'PASS':'FAIL',JSON.stringify({http:response?.status(),audit,errors:errors.slice(0,7),failed:failed.slice(0,6)}));
 }catch(e){failures++;console.log('CASE',check.label,'EXCEPTION',String(e?.stack||e).slice(0,1500),JSON.stringify({errors,failed}));}
 finally{await context.close();}
}
await browser.close();
console.log('SUMMARY',JSON.stringify({cases:checks.length,failures}));
if(failures)process.exitCode=1;
