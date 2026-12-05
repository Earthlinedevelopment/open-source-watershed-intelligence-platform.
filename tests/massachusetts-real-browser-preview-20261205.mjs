import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync,existsSync,statSync} from 'node:fs';
import path from 'node:path';
const root=process.cwd(), original='https://earthlinedevelopment.org/';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage();
const problems=[],geocoders=[];
page.on('pageerror',e=>problems.push(String(e).slice(0,220)));
page.on('request',r=>{
  if(/api\.mapbox\.com\/(?:geocoding|search)\//.test(r.url()))geocoders.push(r.url().split('?')[0]);
  if(/arcgisserver\.digital\.mass\.gov/.test(r.url())&&/GeocodeServer\/findAddressCandidates/.test(r.url()))geocoders.push('massgis:'+r.url().split('?')[0]);
});
const contentType={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.geojson':'application/geo+json; charset=utf-8'};
await page.route(original+'**',async route=>{
  const u=new URL(route.request().url());
  const rel=decodeURIComponent(u.pathname.slice(1))||'index.html';
  const file=path.resolve(root,rel);
  if(!file.startsWith(root+path.sep)||!existsSync(file)||!statSync(file).isFile())return route.continue();
  return route.fulfill({status:200,body:readFileSync(file),headers:{'content-type':contentType[path.extname(file)]||'application/octet-stream','cache-control':'no-store','x-earthline-ma-preview':'20261205'}});
});
const capture=()=>page.evaluate(()=>{
  const map=typeof earthlineMap!=='undefined'?earthlineMap:window.earthlineMap;
  const c=map?.getCenter?.();
  return {input:document.getElementById('searchInput')?.value||'',
    name:document.getElementById('locName')?.textContent||'',
    sub:document.getElementById('locSub')?.textContent||'',
    runtime:!!window.EARTHLINE_MA_SEARCH_20261205,
    loc:typeof M!=='undefined'&&M.loc?{name:M.loc.name,lat:M.loc.lat,lng:M.loc.lng,placeType:M.loc.placeType}:null,
    center:c?{lat:c.lat,lng:c.lng}:null,
    directAddressState:document.documentElement.dataset.earthlineDirectAddress16291||'',
    propertyTarget:window.EARTHLINE_PROPERTY_TARGET_16201?{
      lat:Number(window.EARTHLINE_PROPERTY_TARGET_16201.lat),
      lng:Number(window.EARTHLINE_PROPERTY_TARGET_16201.lng),
      query:window.EARTHLINE_PROPERTY_TARGET_16201.query||''
    }:null};
});
try {
  await page.goto(original+'?earthline_ma_preview=20261205',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('#searchInput',{state:'visible',timeout:20000});
  await page.waitForFunction(()=>!!window.EARTHLINE_MA_SEARCH_20261205,{timeout:10000});
  async function search(query, expected,timeout=45000) {
    await page.locator('#searchInput').fill(query);
    await page.locator('#searchInput').press('Enter');
    const isAddress=/^\\d{1,6}\\s/.test(query);
    if(isAddress){
      await page.waitForFunction(({query})=>{
        const target=window.EARTHLINE_PROPERTY_TARGET_16201;
        const map=typeof earthlineMap!=='undefined'?earthlineMap:window.earthlineMap;
        const c=map?.getCenter?.();
        return document.getElementById('searchInput')?.value===query
          && target&&Math.abs(Number(target.lat)-42.778116703399)<.003
          && Math.abs(Number(target.lng)+71.07680865148)<.003
          && c&&Math.abs(c.lat-42.778116703399)<.003
          && Math.abs(c.lng+71.07680865148)<.003;
      },{query},{timeout});
    }else{
      await page.waitForFunction(name=>String(document.getElementById('locName')?.textContent||'').toLowerCase().includes(name.toLowerCase()),expected,{timeout});
    }
    const v=await capture();
    if(isAddress){
      assert(v.propertyTarget&&Math.abs(v.propertyTarget.lat-42.778116703399)<.003
        &&Math.abs(v.propertyTarget.lng+71.07680865148)<.003,JSON.stringify(v));
      assert(v.directAddressState!=='failed',JSON.stringify(v));
    }else{
      assert(/massachusetts/i.test(v.sub),JSON.stringify(v));
      assert(v.center&&Math.abs(v.center.lat-42.782945)<.24&&Math.abs(v.center.lng+71.087436)<.24,JSON.stringify(v));
    }
    return v;
  }
  const city=await search('Haverhill, Massachusetts','Haverhill');
  assert(!geocoders.some(u=>u.startsWith('https://api.mapbox.com/geocoding')), 'Massachusetts city used billable Mapbox geocoding');
  console.log('MA REAL CHROMIUM HAVERHILL CITY PASS',JSON.stringify({city,geocoders,problems}));
  const address=await search('4 Summer Street, Haverhill, Massachusetts, USA','4 Summer',50000);
  assert(!geocoders.some(u=>u.startsWith('https://api.mapbox.com/geocoding')), 'MA address used billable Mapbox geocoding');
  assert(geocoders.some(u=>u.startsWith('massgis:')),'MA address did not use official MassGIS point geocoder');
  assert(Math.abs(address.loc.lat-42.778116703399)<.003&&Math.abs(address.loc.lng+71.07680865148)<.003,
    '4 Summer Street did not resolve to the verified City Hall address point: '+JSON.stringify(address));
  console.log('MA REAL CHROMIUM ADDRESS PASS',JSON.stringify({address,geocoders,problems}));
} catch(e) {
  console.log('MA REAL CHROMIUM FAILURE',JSON.stringify({error:String(e),state:await capture().catch(()=>null),geocoders,problems}));
  throw e;
} finally {await browser.close();}
