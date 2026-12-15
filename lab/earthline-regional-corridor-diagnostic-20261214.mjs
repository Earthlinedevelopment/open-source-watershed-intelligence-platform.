import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true});
for(const query of ['Netherlands','Thailand','Vietnam']){
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  let error=null;
  try{
    await page.goto('https://earthlinedevelopment.org/',{waitUntil:'domcontentloaded',timeout:45000});
    await page.waitForSelector('#searchInput',{timeout:25000});
    await page.evaluate(q=>{const input=document.getElementById('searchInput');input.value=q;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));document.getElementById('runBtn').click();},query);
    await page.waitForFunction(q=>{
      const d=window.EARTHLINE_DISPLAYED_RUN_16151||window.EARTHLINE_LAST_LIVE_REGIONAL_RUN_15970||{};
      const e=window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970||{};
      return String(d.query||'').toLowerCase()===q.toLowerCase()||String(e.query||'').toLowerCase()===q.toLowerCase();
    },query,{timeout:60000});
    await page.waitForTimeout(1500);
  }catch(e){error=String(e).slice(0,450)}
  const result=await page.evaluate(q=>{
    const a=window.EARTHLINE_CORRIDOR_PUBLICATION_AUDIT_16167||{};
    const d=window.EARTHLINE_REGIONAL_DISPLAY_AUDIT_16040||{};
    const map=(typeof earthlineMap!=='undefined'?earthlineMap:window.earthlineMap)||null;
    const f=window.EARTHLINE_REGIONAL_VISUAL_DATA_16020?.swales?.features||[];
    const rejected=[];
    for(const [idx,v] of f.entries()){
      if(!v.geometry||v.geometry.type!=='LineString'){rejected.push({index:idx,cause:'geometry',geometry:v.geometry?.type});continue}
      const pts=[];
      for(const ll of v.geometry.coordinates||[]){
        try{
          const p=map?.project([Number(ll[0]),Number(ll[1])]);
          if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&(!pts.length||Math.hypot(pts.at(-1).x-p.x,pts.at(-1).y-p.y)>.35))pts.push(p);
        }catch{}
      }
      let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);
      if(pts.length<2||len<22)rejected.push({index:idx,cause:'threshold',points:pts.length,lenPx:Math.round(len*10)/10,featureId:v.id||null});
    }
    return {query:q,publishedGenerated:a.generated,displayed:d.swaleLines,featureCount:f.length,rejected,rendererThresholdPx:22,mapAvailable:!!map,runError:window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970?.error||null};
  },query).catch(e=>({query,error:String(e)}));
  console.log('CORRIDOR_DIAGNOSTIC '+JSON.stringify({error,...result}));
  await page.close();
}
await browser.close();
