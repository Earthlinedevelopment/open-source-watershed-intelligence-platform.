import {chromium} from 'playwright';
import {readFileSync,existsSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
const BASE='https://earthlinedevelopment.org/';
const ROOT=process.cwd();
const TARGET={lat:42.78781,lng:-75.76996,acres:20};
mkdirSync('artifacts/ny-property-20261130',{recursive:true});
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1800,height:950},deviceScaleFactor:1});
const page=await context.newPage(),errors=[],requests=[];
page.on('pageerror',e=>errors.push(String(e)));
page.on('requestfailed',r=>{if(requests.length<40)requests.push({url:r.url().slice(0,200),failure:r.failure()?.errorText})});
await page.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!==new URL(BASE).origin)return route.continue();
  let rel=decodeURIComponent(url.pathname).replace(/^\/+/, '')||'index.html';
  const local=path.resolve(ROOT,rel);
  if(local!==ROOT&&!local.startsWith(ROOT+path.sep))return route.abort();
  if(existsSync(local)&&statSync(local).isFile()){
    const ext=path.extname(local).toLowerCase();
    const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.geojson':'application/geo+json'};
    return route.fulfill({status:200,contentType:mime[ext]||'application/octet-stream',body:readFileSync(local)});
  }
  return route.continue();
});
const steps=[],runTimes={};
function pass(name,ok,detail=null){steps.push({name,pass:!!ok,detail});console.log('NY_PROPERTY_BROWSER_STEP '+JSON.stringify(steps.at(-1)))}
const t=Date.now();
let fatal=null,regional=null,model=null,tree=null,click=null;
try {
 await page.goto(BASE+'?ny_owner_20261130='+Date.now(),{waitUntil:'domcontentloaded',timeout:65000});
 await page.waitForSelector('#searchInput',{timeout:30000});
 await page.evaluate(()=>{
   const i=document.getElementById('searchInput'),b=document.getElementById('runBtn');
   i.value='new york state';i.dispatchEvent(new Event('input',{bubbles:true}));
   i.dispatchEvent(new Event('change',{bubbles:true}));b.click();
 });
 try{
   await page.waitForFunction(()=>!!window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970||
     !!window.EARTHLINE_REGIONAL_PERFORMANCE_16191?.runToken,null,{timeout:55000,polling:250});
 }catch(_){}
 regional=await page.evaluate(()=>({
   failure:window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970||null,
   region:window.EARTHLINE_LAST_ATOMIC_STATE_PACKAGE_16556?.profileId||null
 }));
 pass('new york regional initialized',!regional.failure,regional);
 const prep=await page.evaluate(async target=>{
   const md=typeof M!=='undefined'?M:window.M;
   if(!md||typeof window.earthlineSelectedSiteFromCenter!=='function')return {ok:false,reason:'model/site owner unavailable'};
   const site=window.earthlineSelectedSiteFromCenter(md.loc||null,target.lng,target.lat,20);
   if(!site)return {ok:false,reason:'site construction failed'};
   const ok=await window.applyLocation?.(site,null,md.searchGen,{analyzeNow:false,preserveMapView:false});
   if(!ok)return {ok:false,reason:'site application failed'};
   await new Promise(resolve=>setTimeout(resolve,500));
   const p=window.earthlineSetPropertyTarget16201?.({lng:target.lng,lat:target.lat,source:'ny-elder-density-regression'},{openPanel:false});
   return {ok:!!p};
 },TARGET);
 pass('exact screenshot property target prepared',prep.ok,prep);
 if(!prep.ok)throw new Error('Property preparation failed: '+prep.reason);
 const propStart=Date.now();
 try{await page.evaluate(async()=>await window.earthlineDeclarePropertyAtCrosshair16169?.())}catch(e){pass('property function invocation',false,String(e))}
 try{
   await page.waitForFunction(()=>window.EARTHLINE_PROPERTY_RUN_AUDIT_16173?.settled===true&&
     String(document.documentElement.dataset.earthlinePropertyRunState||'')!=='running',null,{timeout:95000,polling:250});
 }catch(e){pass('property settlement',false,String(e))}
 runTimes.propertyMs=Date.now()-propStart;
 model=await page.evaluate(()=>{
   const md=typeof M!=='undefined'?M:window.M;
   const swales=Array.isArray(md?.swales)?md.swales:[];
   return {
     count:swales.length,maxSlope:swales.length?Math.max(...swales.map(s=>Number(s.slope))):null,
     over4:swales.filter(s=>!Number.isFinite(Number(s.slope))||Number(s.slope)>4.0001).length,
     maxLengthM:swales.length?Math.max(...swales.map(s=>Number(s.lenM)||0)):null,
     canopyEvidence:md?.swaleMeta?.canopyEvidence||'missing',
     targetSpacingM:md?.swaleMeta?.targetSpacingM||null,
     acceptedSpacingM:md?.swaleMeta?.acceptedSpacingM||null,
     publication:window.EARTHLINE_PROPERTY_PUBLICATION_AUDIT_16220||null,
     halt:md?.prescriptionHalt15870||null,
     run:window.EARTHLINE_PROPERTY_RUN_AUDIT_16173||null,
     displayed:window.EARTHLINE_DISPLAYED_RUN_16151?.tier||null
   };
 });
 const woodedData=await page.evaluate(()=>{
   const m=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
   const style=m?.getStyle?.()||{};
   const layers=(style.layers||[]).filter(l=>/landcover|landuse|forest|wood|vegetation|tree|park/i.test(String(l.id||'')+' '+String(l['source-layer']||'')));
   const records=[];
   const sources=[...new Set(layers.map(l=>l.source).filter(Boolean))];
   for(const source of sources){
     for(const sourceLayer of [...new Set(layers.filter(l=>l.source===source).map(l=>l['source-layer']).filter(Boolean))]){
       try {
         const all=m.querySourceFeatures(source,{sourceLayer})||[];
         records.push({source,sourceLayer,total:all.length,
          samples:all.slice(0,10).map(f=>({type:f.geometry?.type,properties:f.properties}))});
       }catch(e){records.push({source,sourceLayer,error:String(e).slice(0,130)})}
     }
   }
   // Check already-loaded vector tile landcover even if no style layer renders it.
   // querySourceFeatures is local to the existing map; no new paid requests.
   const direct=[];
   for(const source of Object.keys(style.sources||{})){
     for(const sourceLayer of ['landuse_overlay','landuse','landcover']){
       try{
         const all=m.querySourceFeatures(source,{sourceLayer})||[];
         const woods=all.filter(f=>/wood|forest/i.test(String(f.properties?.class||'')+' '+String(f.properties?.type||'')));
         direct.push({source,sourceLayer,total:all.length,wooded:woods.length,
           sample:woods.slice(0,3).map(f=>({geometry:f.geometry?.type,properties:f.properties}))});
       }catch(e){direct.push({source,sourceLayer,error:String(e).slice(0,120)})}
     }
   }
   return {direct,layers:layers.map(l=>({id:l.id,source:l.source,sourceLayer:l['source-layer'],filter:l.filter})).slice(0,35),
     records,styleSourceIds:Object.keys(style.sources||{}),satCanvas:!!(typeof M!=='undefined'&&M.satCanvas),
     mapCanvasReady:!!m?.getCanvas?.(),zoom:m?.getZoom?.()};
 });
 console.log('NY_PROPERTY_BROWSER_WOODED_LAYERS '+JSON.stringify(woodedData).slice(0,13000));

 console.log('NY_PROPERTY_BROWSER_MODEL '+JSON.stringify(model).slice(0,12000));
 const clearance=await page.evaluate(()=>{
  try{
   const md=(typeof M!=='undefined'&&M)||window.M;
   const mp=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
   const recharge=earthlineRechargeGeoJSON();
   const targets=(recharge.features||[]).map(f=>f.geometry?.coordinates?.[0]).filter(Array.isArray);
   const fromSource=id=>{const src=mp?.getSource?.(id);const data=src?._data||src?._options?.data;
     return data&&Array.isArray(data.features)?data:{type:'FeatureCollection',features:[]}};
   const inside=(p,ring)=>{
     let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){
       const a=ring[i],b=ring[j];
       if((a[1]>p[1])!==(b[1]>p[1])&&
         p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
     }return hit;
   };
   const bySource={};let total=0,overlaps=0;
   for(const [name,fc] of Object.entries({
     native:earthlineSwaleGeoJSON(),
     authoritativeSafe:fromSource('earthline-property-safe-visible-16221'),
     texture:fromSource('earthline-property-swale-texture-16174')
   })){
     let inspected=0,over=0;
     for(const f of fc.features||[]){
       const g=f.geometry||{};
       const parts=g.type==='LineString'?[g.coordinates]:
         g.type==='MultiLineString'?g.coordinates:
         g.type==='Polygon'?g.coordinates:
         g.type==='MultiPolygon'?g.coordinates.flat():[];
       for(const cs of parts){
         if(!Array.isArray(cs))continue;
         for(let i=1;i<cs.length;i++){
           const a=cs[i-1],b=cs[i];
           const len=Math.hypot((b[0]-a[0])*111320*Math.cos(a[1]*Math.PI/180),
             (b[1]-a[1])*111320);
           const n=Math.max(1,Math.ceil(len/0.75));
           for(let k=0;k<=n;k++){
             const t=k/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
             inspected++;if(targets.some(ring=>inside(p,ring)))over++;
           }
         }
       }
     }
     bySource[name]={features:fc.features?.length||0,inspected,overlaps:over};
     total+=inspected;overlaps+=over;
   }
   return {rawAuthoritativeCount:md?.authoritativeSafeSwales15815?.features?.length||0,
     targets:targets.length,bySource,inspected:total,overlaps,
     visualAudit:window.EARTHLINE_PROPERTY_DISPLAY_CLEARANCE_AUDIT_20261130||null};
  }catch(e){return {error:String(e)}}
 });
 console.log('NY_PROPERTY_RECHARGE_CLEARANCE '+JSON.stringify(clearance));
 pass('displayed Property swales avoid orange recharge polygons',
   !clearance.error&&clearance.targets>0&&clearance.overlaps===0&&
   clearance.bySource?.authoritativeSafe?.features>0&&
   clearance.bySource?.texture?.features>0&&clearance.visualAudit?.ok===true,clearance);
 pass('some verified Property swales survive',model.count>0&&!model.halt,{count:model.count,halt:model.halt});
 pass('accepted Property corridors have mean slope <= 4%',model.over4===0&&model.count>0,{maxSlope:model.maxSlope,violations:model.over4});
 pass('approved 20-25ft density selected',Math.abs(Number(model.targetSpacingM)-7.62)<.01,model.acceptedSpacingM);
 pass('forest evidence is available for wooded NY property',model.canopyEvidence==='satellite-classified',model.canopyEvidence);
 try{
   await page.waitForFunction(target=>{
     const e=window.EARTHLINE_ELDER_TREE_LAST_17097;
     const identity=target.lng.toFixed(6)+'|'+target.lat.toFixed(6)+'|';
     return String(e?.propertyRunIdentity||'').startsWith(identity)&&['committed','failed'].includes(String(e?.state||''));
   },TARGET,{timeout:95000,polling:300});
 }catch(e){pass('Elder evidence settlement',false,String(e))}
 tree=await page.evaluate(()=>{
   const m=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
   const controller=window.EARTHLINE_ELDER_TREES_V1_17097;
   const entries=controller?.features?.()||[];
   const bounds=m?.getContainer?.()?.getBoundingClientRect?.();
   const points=entries.map(f=>{
     try{const p=m.project(f.geometry.coordinates);return {x:p.x,y:p.y,coordinates:f.geometry.coordinates}}catch(_){return null}
   }).filter(p=>p&&p.x>25&&p.y>25&&p.x<bounds.width-25&&p.y<bounds.height-25);
   return {state:window.EARTHLINE_ELDER_TREE_LAST_17097||null,visiblePoints:points.length,total:entries.length,clickPoint:points[0]||null,
     container:bounds?{x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height}:null};
 });
 console.log('NY_PROPERTY_BROWSER_ELDER '+JSON.stringify(tree).slice(0,9000));
 pass('Elder evidence committed and displayed',tree.state?.state==='committed'&&tree.visiblePoints>0,{state:tree.state?.state,count:tree.visiblePoints});
 if(tree.clickPoint&&tree.container){
   await page.mouse.click(tree.container.x+tree.clickPoint.x,tree.container.y+tree.clickPoint.y);
   await page.waitForTimeout(250);
   click=await page.evaluate(()=>({last:window.EARTHLINE_ELDER_POPUP_LAST_17097||null,
     popupCount:document.querySelectorAll('.mapboxgl-popup').length,
     popupText:document.querySelector('.mapboxgl-popup')?.textContent?.slice(0,280)||''}));
   pass('Elder tree marker shows clickable evidence popup',click.last?.state==='opened'&&click.popupCount>0,click);
 }else pass('Elder tree marker shows clickable evidence popup',false,'No visible Elder marker available to click');
 await page.screenshot({path:'artifacts/ny-property-20261130/ny-owner-20261130.png'});
}catch(e){fatal=String(e);console.log('NY_PROPERTY_BROWSER_FATAL '+fatal)}
const report={at:new Date().toISOString(),target:TARGET,elapsedMs:Date.now()-t,runTimes,regional,model,tree,click,steps,
  fatal,errors:errors.slice(-15),failedRequests:requests.slice(-30),pass:!fatal&&steps.length>=7&&steps.every(r=>r.pass)};
writeFileSync('artifacts/ny-property-20261130/results.json',JSON.stringify(report,null,2));
console.log('NY_PROPERTY_BROWSER_SUMMARY '+JSON.stringify({pass:report.pass,fatal,steps:steps.map(x=>({name:x.name,pass:x.pass})),count:model?.count,canopyEvidence:model?.canopyEvidence,elder:tree?.state?.state,popup:click?.last?.state,errors:report.errors}).slice(0,12000));
await browser.close();
if(!report.pass)process.exitCode=1;
