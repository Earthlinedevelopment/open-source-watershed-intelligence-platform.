import { chromium } from 'playwright';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true});
const url='https://earthlinedevelopment.org/';
const targets=['Netherlands','Thailand','Vietnam','Japan','Canada','Laos','United States'];
const results=[];
for(const query of targets){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const network=[];
  const requestCounts={};
  page.on('request',req=>{try{const u=new URL(req.url());const k=u.hostname;requestCounts[k]=(requestCounts[k]||0)+1;}catch{}});
  page.on('response',async response=>{
    if(!response.url().includes('api.mapbox.com/'))return;
    const status=response.status();
    let detail='';
    if(status!==200)try{detail=(await response.text()).slice(0,350).replace(/pk\\.[A-Za-z0-9._-]+/g,'[token redacted]');}catch{}
    const pathname=new URL(response.url()).pathname;
    if(/geocod|search|places/i.test(pathname)||status>=400)network.push({path:pathname,status,detail});
  });
  page.on('requestfailed',req=>{
    if(req.url().includes('api.mapbox.com/'))network.push({path:new URL(req.url()).pathname,failed:req.failure()?.errorText||'request failure'});
  });
  let error=null,output={};
  try{
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});
    await page.waitForSelector('#searchInput',{timeout:20000});
    await page.evaluate(q=>{
      const input=document.getElementById('searchInput');
      input.value=q;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      input.dispatchEvent(new Event('change',{bubbles:true}));
      document.getElementById('runBtn').click();
    },query);
    await page.waitForFunction(q=>{
      const e=window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970;
      const d=window.EARTHLINE_DISPLAYED_RUN_16151||window.EARTHLINE_LAST_LIVE_REGIONAL_RUN_15970;
      return !!e||String(d?.query||'').toLowerCase()===q.toLowerCase();
    },query,{timeout:55000});
    output=await page.evaluate(()=>({
      error:window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970?.error||null,
      publishedQuery:(window.EARTHLINE_DISPLAYED_RUN_16151||window.EARTHLINE_LAST_LIVE_REGIONAL_RUN_15970)?.query||null
    }));
  }catch(e){error=String(e).slice(0,350);}
  const row={query,network,requestCounts,error,...output};results.push(row);
  console.log('GEOCODE_DIAGNOSTIC '+JSON.stringify(row));
  await page.close();
}
await browser.close();
fs.writeFileSync('geocode-diagnostic-results.json',JSON.stringify(results,null,2));
