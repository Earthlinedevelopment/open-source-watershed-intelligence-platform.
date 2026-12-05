import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage();
const errors=[],requests=[];
page.on('pageerror',e=>errors.push(String(e).slice(0,220)));
page.on('request',r=>{
 const u=r.url();
 if(/api\.mapbox\.com\/(?:geocoding|search)\//.test(u))requests.push('billable:'+u.split('?')[0]);
 if(/arcgisserver\.digital\.mass\.gov/.test(u)&&/findAddressCandidates/.test(u))requests.push('massgis:'+u.split('?')[0]);
});
const site='https://earthlinedevelopment.org/';
const expected={lat:42.778116703399,lng:-71.07680865148};
async function capture(){
 return page.evaluate(()=>{
  const m=typeof earthlineMap!=='undefined'?earthlineMap:window.earthlineMap;
  const c=m?.getCenter?.(),target=window.EARTHLINE_PROPERTY_TARGET_16201;
  return {
   input:document.getElementById('searchInput')?.value||'',
   name:document.getElementById('locName')?.textContent||'',
   sub:document.getElementById('locSub')?.textContent||'',
   maModule:!!window.EARTHLINE_MA_SEARCH_20261205,
   selected:typeof M!=='undefined'&&M.loc?{name:M.loc.name,lat:M.loc.lat,lng:M.loc.lng,placeType:M.loc.placeType}:null,
   center:c?{lat:c.lat,lng:c.lng}:null,
   target:target?{lat:Number(target.lat),lng:Number(target.lng),query:target.query}:null,
   directAddressState:document.documentElement.dataset.earthlineDirectAddress16291||'',
   runState:document.documentElement.dataset.earthlineRunState||''
  };
 });
}
try{
 const resp=await page.goto(site+'?ma_public_source_test=20261205',{waitUntil:'domcontentloaded',timeout:60000});
 assert(resp?.ok(),'public Earthline page not served');
 await page.waitForSelector('#searchInput',{state:'visible',timeout:20000});
 await page.waitForFunction(()=>!!window.EARTHLINE_MA_SEARCH_20261205,{timeout:12000});
 await page.locator('#searchInput').fill('Haverhill, Massachusetts');
 await page.locator('#searchInput').press('Enter');
 await page.waitForFunction(()=>String(document.getElementById('locName')?.textContent||'').includes('Haverhill'),{timeout:45000});
 const city=await capture();
 assert(/Massachusetts/i.test(city.sub),JSON.stringify(city));
 assert(city.center&&Math.abs(city.center.lat-42.782945)<.24&&Math.abs(city.center.lng+71.087436)<.24,JSON.stringify(city));
 console.log('PUBLIC MA CITY ACCEPTED',JSON.stringify(city));
 const q='4 Summer Street, Haverhill, Massachusetts, USA';
 await page.locator('#searchInput').fill(q);
 await page.locator('#searchInput').press('Enter');
 await page.waitForFunction(({q,lat,lng})=>{
  const t=window.EARTHLINE_PROPERTY_TARGET_16201;
  const m=typeof earthlineMap!=='undefined'?earthlineMap:window.earthlineMap,c=m?.getCenter?.();
  return document.getElementById('searchInput')?.value===q &&
    t&&Math.abs(Number(t.lat)-lat)<.003&&Math.abs(Number(t.lng)-lng)<.003 &&
    c&&Math.abs(c.lat-lat)<.003&&Math.abs(c.lng-lng)<.003;
 },{q,...expected},{timeout:55000});
 const address=await capture();
 assert(address.directAddressState!=='failed',JSON.stringify(address));
 assert(requests.some(x=>x.startsWith('massgis:')),'official MassGIS address lookup was not performed');
 assert(!requests.some(x=>x.startsWith('billable:')),'unexpected billable geocoder request');
 assert(errors.length===0,'page errors: '+JSON.stringify(errors));
 console.log('PUBLIC MA ADDRESS ACCEPTED',JSON.stringify({address,requests,errors}));
}catch(e){
 console.log('PUBLIC MA VERIFICATION FAILED',JSON.stringify({error:String(e),state:await capture().catch(()=>null),requests,errors}));
 throw e;
}finally{await browser.close();}
