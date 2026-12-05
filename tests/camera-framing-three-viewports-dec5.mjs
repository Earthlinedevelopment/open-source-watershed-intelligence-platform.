import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const candidate=readFileSync('index.html','utf8');
assert(candidate.includes('span>=.35&&span<=1.2?10.4:8.4'),'missing exact zoom patch');
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
async function check(width,height,query,patched){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
  if(patched){
    await page.route(/^https:\/\/(?:www\.)?earthlinedevelopment\.org\/(?:\?.*)?$/,route=>{
      const u=new URL(route.request().url());
      if(route.request().isNavigationRequest()&&u.pathname==='/')return route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:candidate});
      return route.continue();
    });
  }
  try{
    const response=await page.goto('https://earthlinedevelopment.org/?camera_candidate=20261205',{waitUntil:'domcontentloaded',timeout:45000});
    assert(response?.ok(),'page unavailable');
    const input=page.locator('#searchInput');await input.waitFor({state:'visible',timeout:20000});
    await input.fill(query);await input.press('Enter');
    await page.waitForFunction(q=>{
      const a=window.EARTHLINE_REGIONAL_CAMERA_AUDIT_16147;
      return a&&String(a.query||'').toLowerCase().includes(q.toLowerCase().split(',')[0])&&Array.isArray(a.cameraBounds);
    },query,{timeout:85000});
    await page.waitForTimeout(1200);
    const result=await page.evaluate(()=>{
      const m=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
      const a=window.EARTHLINE_REGIONAL_CAMERA_AUDIT_16147;
      return {zoom:m?.getZoom?.(),coverage:a?.sampledAreaCoveredByCamera,runState:document.documentElement.dataset.earthlineRunState,query:a?.query};
    });
    console.log(JSON.stringify({viewport:[width,height],query,patched,result}));
    assert(result.coverage>=.94,'camera extent clipped');
    if(query.startsWith('Haverhill')&&width>=1200)assert(result.zoom>8.45,'desktop camera still constrained to 8.4');
    return result;
  }finally{await page.close();}
}
try{
  for(const [w,h] of [[1440,900],[1024,768],[390,844]])await check(w,h,'Haverhill, Massachusetts',true);
  const oldB=await check(1440,900,'Burlington, Vermont',false);
  const newB=await check(1440,900,'Burlington, Vermont',true);
  assert(Math.abs(oldB.zoom-newB.zoom)<.15,'Burlington camera regression');
  console.log('PASS_CAMERA_HAVERHILL_THREE_VIEWPORTS_AND_BURLINGTON_CONTROL');
}finally{await browser.close();}
