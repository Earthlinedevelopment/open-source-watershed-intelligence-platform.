import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import countries from 'world-countries';

const URL=process.env.EARTHLINE_URL||'https://earthlinedevelopment.org/';
const BATCH=Number(process.env.BATCH||0);
const SHARDS=Number(process.env.SHARDS||16);
const OUTDIR=process.env.OUTDIR||`audit-countries-${BATCH}`;
const ordered=[...countries].filter(c=>c.cca2&&c.name?.common).sort((a,b)=>a.cca2.localeCompare(b.cca2));
const chosen=ordered.filter((_,i)=>i%SHARDS===BATCH);
if(!chosen.length)throw Error('Country shard empty: '+BATCH);
fs.mkdirSync(OUTDIR,{recursive:true});
const browser=await chromium.launch({headless:true});
const rows=[];
for(const c of chosen){
  const country=c.name.common;
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const started=Date.now();
  let error=null;
  const pageErrors=[];
  page.on('pageerror',e=>pageErrors.push(String(e).slice(0,400)));
  try{
    await page.goto(URL+`?country-audit=${encodeURIComponent(c.cca2)}-${Date.now()}`,{waitUntil:'domcontentloaded',timeout:35000});
    await page.waitForSelector('#searchInput',{timeout:20000});
    await page.evaluate(q=>{
      window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970=null;
      const input=document.getElementById('searchInput');
      const button=document.getElementById('runBtn');
      if(!button)throw Error('Run Analysis button absent');
      input.value=q;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
      button.click();
    },country);
    await page.waitForFunction(q=>{
      const e=window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970;
      const d=window.EARTHLINE_DISPLAYED_RUN_16151||window.EARTHLINE_DISPLAYED_RUN_16149||window.EARTHLINE_DISPLAYED_RUN_16147||window.EARTHLINE_LAST_LIVE_REGIONAL_RUN_15970;
      return !!e||String(d?.query||'').toLowerCase().trim()===q.toLowerCase().trim();
    },country,{timeout:75000,polling:200});
    await page.waitForTimeout(450);
  }catch(e){error=String(e?.message||e).slice(0,700);}
  const data=await page.evaluate(()=>{
    const d=window.EARTHLINE_DISPLAYED_RUN_16151||window.EARTHLINE_DISPLAYED_RUN_16149||window.EARTHLINE_DISPLAYED_RUN_16147||window.EARTHLINE_LAST_LIVE_REGIONAL_RUN_15970||{};
    const p=window.EARTHLINE_CORRIDOR_PUBLICATION_AUDIT_16167||{};
    const disp=window.EARTHLINE_REGIONAL_DISPLAY_AUDIT_16040||window.EARTHLINE_REGIONAL_DISPLAY_AUDIT_16020||{};
    const perf=window.EARTHLINE_REGIONAL_PERFORMANCE_16191||{};
    const f=window.EARTHLINE_LAND_VALIDITY_FLOW_AUDIT_16584||{};
    const r=d?.recharge||window.EARTHLINE_REGIONAL_VISUAL_DATA_16020?.recharge||{};
    const center=d?.center||{};
    return {
      displayedQuery:String(d?.query||''),tier:String(d?.tier||d?.mode||''),
      center:center,generated:Number(p?.generated||0),visible:Number(disp?.swaleLines||0),
      waterPaths:Number(d?.derived?.waterPaths??disp?.waterPaths??0),
      unsafe:Number(f?.unsafeSegments??NaN),outside:Number(p?.outsideJurisdiction??p?.outside??0),
      engineMs:Number(perf?.totalMs??NaN),aquiferStatus:String(d?.aquifers?.status||''),
      rechargeMode:String(r?.mode||''),rechargeScore:Number(r?.score??NaN),
      error:window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970||null
    };
  }).catch(e=>({probeError:String(e)}));
  const failures=[];
  const locationError=String(data.error?.error||'');
  const unresolvedLocation=locationError.includes('location search did not resolve');
  if(unresolvedLocation)failures.push('geocoding-unresolved');
  else if(error||data.error||data.probeError)failures.push('search-or-runtime');
  // A geocoder failure means no engine run occurred; do not mislabel its
  // downstream empty fields as independent hydrology or publication failures.
  if(!unresolvedLocation){
    if(data.displayedQuery.toLowerCase().trim()!==country.toLowerCase().trim())failures.push('wrong-result-query');
    if(data.tier!=='regional')failures.push('regional-not-published');
    if(data.generated!==data.visible)failures.push('generated-visible-mismatch');
    if(data.unsafe>0||data.outside>0)failures.push('safety-or-jurisdiction');
    if(data.generated>0&&data.waterPaths===0)failures.push('water-paths-missing');
    if(!Number.isFinite(data.engineMs))failures.push('engine-timing-missing');
  }
  const row={country,code:c.cca2,region:c.region,subregion:c.subregion,elapsedMs:Date.now()-started,error,pageErrors:pageErrors.slice(0,5),data,failures,pass:failures.length===0};
  rows.push(row);console.log('COUNTRY_RESULT '+JSON.stringify(row));
  await page.close();
}
await browser.close();
const failureCounts=Object.fromEntries([...new Set(rows.flatMap(r=>r.failures))].sort().map(k=>[k,rows.filter(r=>r.failures.includes(k)).length]));
const summary={at:new Date().toISOString(),url:URL,batch:BATCH,shards:SHARDS,totalListed:ordered.length,tested:rows.length,passed:rows.filter(x=>x.pass).length,failed:rows.filter(x=>!x.pass).length,failureCounts,rows};
fs.writeFileSync(path.join(OUTDIR,'results.json'),JSON.stringify(summary,null,2));
fs.writeFileSync(path.join(OUTDIR,'summary.csv'),['country,code,region,pass,failures,generated,visible,waterPaths,engineMs',...rows.map(r=>[JSON.stringify(r.country),r.code,r.region,r.pass,JSON.stringify(r.failures.join(';')),r.data.generated,r.data.visible,r.data.waterPaths,r.data.engineMs].join(','))].join('\n')+'\n');
console.log('COUNTRY_SUMMARY '+JSON.stringify({batch:BATCH,totalListed:ordered.length,tested:rows.length,passed:summary.passed,failed:summary.failed,failureCounts,failedCountries:rows.filter(x=>!x.pass).map(x=>x.country)}));
if(summary.failed)process.exitCode=1;
