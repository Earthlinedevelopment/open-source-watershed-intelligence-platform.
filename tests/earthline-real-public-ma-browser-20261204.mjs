import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage();
const network=[];
const errors=[];
page.on('pageerror',e=>errors.push(String(e).slice(0,180)));
page.on('response',r=>{
  if(r.url().includes('/geocoding/v5/mapbox.places/'))network.push({provider:'mapbox-v5',status:r.status()});
});
const capture=async()=>page.evaluate(()=>{
  const input=document.getElementById('searchInput');
  const loc=typeof M!=='undefined'?M.loc:null;
  const map=typeof earthlineMap!=='undefined'?earthlineMap:window.earthlineMap;
  const c=map?.getCenter?.();
  return {
    input:input?.value||'',panelName:document.getElementById('locName')?.textContent||'',
    panelSub:document.getElementById('locSub')?.textContent||'',
    loc:loc?{name:loc.name,fullName:loc.fullName,lat:loc.lat,lng:loc.lng,placeType:loc.placeType}:null,
    center:c?{lat:c.lat,lng:c.lng}:null,
    runState:document.documentElement.dataset.earthlineRunState||'',
    directAddressState:document.documentElement.dataset.earthlineDirectAddress16291||''
  };
});
async function search(query,word,deadline=38000) {
  const input=page.locator('#searchInput');
  await input.fill(query);
  await input.press('Enter');
  await page.waitForFunction(term=> {
    const name=String(document.getElementById('locName')?.textContent||'').toLowerCase();
    const sub=String(document.getElementById('locSub')?.textContent||'').toLowerCase();
    return name.includes(term)||((typeof M!=='undefined')&&String(M.loc?.fullName||'').toLowerCase().includes(term)&&sub.includes('massachusetts'));
  },word.toLowerCase(),{timeout:deadline});
  await page.waitForTimeout(800);
  const v=await capture();
  assert((v.panelName+' '+v.panelSub+' '+v.loc?.fullName).toLowerCase().includes('massachusetts'),
    'state does not say Massachusetts: '+JSON.stringify(v));
  assert(v.center&&Math.abs(v.center.lat-42.78)<.26&&Math.abs(v.center.lng+71.078)<.26,
    'map center not near Haverhill: '+JSON.stringify(v));
  return v;
}
try {
  const response=await page.goto('https://earthlinedevelopment.org/?earthline_real_ma_browser_check=20261204',
    {waitUntil:'domcontentloaded',timeout:45000});
  assert(response?.ok(),'public site HTTP failure');
  await page.waitForSelector('#searchInput',{state:'visible',timeout:20000});
  const city=await search('Haverhill, Massachusetts','Haverhill');
  console.log('PUBLIC MA CITY SEARCH PASS',JSON.stringify(city));
  // City Clerk/City Hall location published by the City of Haverhill:
  // https://www.haverhillma.gov/government/city-clerk/
  const address=await search('4 Summer Street, Haverhill, Massachusetts, USA','4 Summer',55000);
  console.log('PUBLIC MA ADDRESS SEARCH PASS',JSON.stringify(address));
  console.log('PUBLIC MA SEARCH ACCEPTED',JSON.stringify({network,errors}));
} catch(e) {
  console.log('PUBLIC MA SEARCH FAILED',JSON.stringify({error:String(e),state:await capture(),network,errors}));
  throw e;
} finally {
  await browser.close();
}
