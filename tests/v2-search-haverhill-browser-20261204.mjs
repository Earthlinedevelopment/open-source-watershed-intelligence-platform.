import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, extname } from 'node:path';

const root=process.cwd();
const index=readFileSync(resolve(root,'index.html'),'utf8');
const states=[...index.matchAll(/Object\.freeze\(\{id:"us-[a-z]{2}",query:"([^"]+)",abbr:"[^"]+",aliases:/g)].map(m=>m[1]);
assert.equal(states.length,50);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.geojson':'application/geo+json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'};
const MA={id:'region.ma',text:'Massachusetts',properties:{short_code:'US-MA'}};
const VT={id:'region.vt',text:'Vermont',properties:{short_code:'US-VT'}};
const result=(name,state,region,{type='place',house=null,city='Haverhill'}={})=>({
  place_type:[type],text:name,center:[state==='Massachusetts'?-71.078:-72.8,42.78],address:house,
  place_name:(house?house+' ':'')+name+', '+city+', '+state+', United States',
  context:[{id:'place.haverhill',text:city},region,{id:'country.us',text:'United States',properties:{short_code:'us'}}],relevance:.95
});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--disable-gpu-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage();
const errors=[];
page.on('pageerror',error=>errors.push(String(error).slice(0,240)));
await page.route('https://earthlinedevelopment.org/**',async route=>{
  const url=new URL(route.request().url());
  let rel=decodeURIComponent(url.pathname.replace(/^\/+/,''));
  if(!rel||rel.endsWith('/'))rel+='index.html';
  const file=resolve(root,rel);
  if(!file.startsWith(root+'/')||!existsSync(file)||!statSync(file).isFile())
    return route.fulfill({status:404,contentType:'text/plain',body:'isolated file unavailable'});
  return route.fulfill({status:200,headers:{'content-type':mime[extname(file).toLowerCase()]||'application/octet-stream','cache-control':'no-store','x-earthline-v2-isolated':'yes'},body:readFileSync(file)});
});
await page.route('https://api.mapbox.com/geocoding/v5/mapbox.places/**',route=>{
  const url=new URL(route.request().url());
  const query=decodeURIComponent(url.pathname.split('/').pop().replace(/\.json$/,'')).toLowerCase();
  const address=/^\d+\s/.test(query);
  const features=address
    ?[result('Main Street','Vermont',VT,{type:'address',house:'123'}),
      result('Main Street','Massachusetts',MA,{type:'address',house:'123'})]
    :[result('Haverhill','Vermont',VT),result('Haverhill','Massachusetts',MA)];
  return route.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({type:'FeatureCollection',features,query})});
});
try{
  await page.goto('https://earthlinedevelopment.org/?v2-haverhill-integrity=20261204',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>typeof window.earthlineSelectPlaceCandidate16537==='function',{timeout:25000});
  await page.waitForSelector('#earthlineSearchSuggestions15970',{state:'attached',timeout:25000});
  const input=page.locator('#searchInput');
  let uiChecks=0;
  for(const state of states){
    await input.fill(state);
    const choices=await page.locator('#earthlineSearchSuggestions15970 [role="option"]').allTextContents();
    assert(choices.some(x=>x.includes(state+' — State')),state+' not presented as a state');
    uiChecks++;
  }
  await input.fill('Haverhill, Massachusetts');
  const haverhillChoices=await page.locator('#earthlineSearchSuggestions15970 [role="option"]').allTextContents();
  assert(haverhillChoices.some(x=>x.includes('Search exact name: Haverhill, Massachusetts')));
  assert(!haverhillChoices.some(x=>/\bVermont\b|\bNew Hampshire\b/.test(x)));
  const browserSelector=await page.evaluate(()=>{
    const ma={id:'region.ma',text:'Massachusetts',properties:{short_code:'US-MA'}};
    const vt={id:'region.vt',text:'Vermont',properties:{short_code:'US-VT'}};
    function f(state,r){return {place_type:['place'],text:'Haverhill',center:[-71,42],place_name:'Haverhill, '+state+', United States',context:[r],relevance:.95}}
    const hit=window.earthlineSelectPlaceCandidate16537('Haverhill, Massachusetts',[f('Vermont',vt),f('Massachusetts',ma)]);
    const miss=window.earthlineSelectPlaceCandidate16537('Haverhill, Massachusetts',[f('Vermont',vt)]);
    return {hit:hit?.place_name||null,miss};
  });
  assert.equal(browserSelector.hit,'Haverhill, Massachusetts, United States');
  assert.equal(browserSelector.miss,null);
  const geocoder=await page.evaluate(async()=>{
    if(typeof window.earthlineDirectGeocode15778!=='function')return {available:false};
    const city=await window.earthlineDirectGeocode15778('Haverhill, Massachusetts');
    const property=await window.earthlineDirectGeocode15778('123 Main St, Haverhill, MA');
    return {available:true,city:city&&{name:city.name,lat:city.lat,lng:city.lng},property:property&&{name:property.name,lat:property.lat,lng:property.lng}};
  });
  assert(geocoder.available&&geocoder.city?.name==='Haverhill','runtime geocoder did not return verified Haverhill');
  assert(geocoder.property?.name==='Main Street','runtime geocoder did not verify property address');
  // End-to-end user action: real click on the approved Search Orb.
  await input.fill('Haverhill, Massachusetts');
  await page.locator('#searchOrb').click();
  await page.waitForFunction(()=>String(document.getElementById('locName')?.textContent||'').includes('Haverhill'),null,{timeout:30000});
  await page.waitForTimeout(950);
  const cityUi=await page.evaluate(()=>{
    const m=(typeof earthlineMap!=='undefined'?earthlineMap:window.earthlineMap);
    const c=m?.getCenter?.();
    return {name:document.getElementById('locName')?.textContent||'',sub:document.getElementById('locSub')?.textContent||'',center:c?{lat:c.lat,lng:c.lng}:null};
  });
  assert(cityUi.center&&Math.abs(cityUi.center.lat-42.78)<0.25&&Math.abs(cityUi.center.lng+71.078)<0.25,
    'Search Orb did not center the map on Haverhill: '+JSON.stringify(cityUi));
  await input.fill('123 Main St, Haverhill, MA');
  await page.locator('#searchOrb').click();
  await page.waitForFunction(()=>String(document.getElementById('locName')?.textContent||'').includes('Main Street'),null,{timeout:30000});
  await page.waitForTimeout(950);
  const propertyUi=await page.evaluate(()=>{
    const m=(typeof earthlineMap!=='undefined'?earthlineMap:window.earthlineMap);
    const c=m?.getCenter?.();
    return {name:document.getElementById('locName')?.textContent||'',sub:document.getElementById('locSub')?.textContent||'',center:c?{lat:c.lat,lng:c.lng}:null};
  });
  assert(propertyUi.center&&Math.abs(propertyUi.center.lat-42.78)<0.25&&Math.abs(propertyUi.center.lng+71.078)<0.25,
    'Property Search Orb did not center on verified Haverhill address: '+JSON.stringify(propertyUi));
  console.log('V2 Haverhill SEARCH ORB MAP PASS',JSON.stringify({cityUi,propertyUi}));
  console.log('V2 Haverhill REAL BROWSER TEST PASS',JSON.stringify({stateDropdowns:uiChecks,haverhillSuggestions:haverhillChoices.length,wrongStateRejected:true,geocoder,pageErrors:errors.slice(0,4)}));
}finally{
  await browser.close();
}
