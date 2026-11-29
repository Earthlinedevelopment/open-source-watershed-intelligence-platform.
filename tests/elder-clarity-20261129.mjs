import {chromium} from 'playwright';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';

/* Candidate code is routed over the deployed page: no public production mutation. */
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1600,height:950}});
const errors=[];
page.on('pageerror',e=>errors.push(String(e)));
page.route('**/earthline-elder-restored-17097.js*',route=>route.fulfill({
  status:200,contentType:'application/javascript',body:readFileSync('earthline-elder-restored-17097.js')
}));
page.route('**/earthline-elder-worker-17129.js*',route=>route.fulfill({
  status:200,contentType:'application/javascript',body:readFileSync('earthline-elder-worker-17129.js')
}));
mkdirSync('artifacts/elder-clarity-20261129',{recursive:true});
const report={url:'https://earthlinedevelopment.org/',candidateScripts:true,tests:{},errors};
try{
  await page.goto(report.url+'?elder_candidate_20261129='+Date.now(),{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForSelector('#searchInput',{timeout:30000});
  await page.evaluate(()=>{
    const i=document.getElementById('searchInput');
    i.value='New York';i.dispatchEvent(new Event('input',{bubbles:true}));
    i.dispatchEvent(new Event('change',{bubbles:true}));
    document.getElementById('runBtn').click();
  });
  await page.waitForFunction(()=>Number(window.EARTHLINE_CORRIDOR_PUBLICATION_AUDIT_16167?.generated||0)>0,null,{timeout:65000});
  const target={lng:-75.77435,lat:42.78177};
  const prep=await page.evaluate(async target=>{
    if(typeof M==='undefined')return false;
    const site=window.earthlineSelectedSiteFromCenter?.(M?.loc||null,target.lng,target.lat,20);
    if(!site||!await window.applyLocation?.(site,null,M.searchGen,{analyzeNow:false,preserveMapView:false}))return false;
    await new Promise(r=>setTimeout(r,700));
    return !!window.earthlineSetPropertyTarget16201?.({lng:target.lng,lat:target.lat,source:'elder-clarity-candidate'},{openPanel:false});
  },target);
  if(!prep)throw Error('Could not select owner screenshot parcel');
  await page.evaluate(()=>{
    window.__elderM29StatusHistory=[];
    const note=()=>{
      const text=document.getElementById('earthlineElderProgressM29')?.textContent||'';
      if(text&&window.__elderM29StatusHistory.at(-1)!==text)window.__elderM29StatusHistory.push(text);
    };
    new MutationObserver(note).observe(document.body,{subtree:true,childList:true,characterData:true});
    const b=document.getElementById('earthlineDeclareProperty16169');
    if(!b)throw Error('Property control missing');
    b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
  });
  await page.waitForFunction(()=>window.__elderM29StatusHistory?.some(t=>t.includes('Finding trees')),null,{timeout:4000});
  const pending=await page.evaluate(()=>window.__elderM29StatusHistory.find(t=>t.includes('Finding trees')));
  if(!pending)throw Error('Temporary Elder progress message missing');
  report.tests.immediateStatus=true;
  const started=Date.now();
  await page.evaluate(async()=>await window.earthlineDeclarePropertyAtCrosshair16169?.());
  await page.waitForFunction(()=>window.EARTHLINE_PROPERTY_RUN_AUDIT_16173?.settled===true,null,{timeout:65000});
  const scene=await page.evaluate(()=>{
    const map=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
    const id='earthline-swale-planting-layer-15806';
    const l=map?.getLayer?.(id);
    const eid='earthline-elder-tree-points-17097',e=map?.getLayer?.(eid);
    return {propertyCount:Number(M?.authoritativeSafeSwales15815?.features?.length||0),
      plantingType:l?.type||'missing',
      plantingOpacity:l?.type==='circle'?map.getPaintProperty(id,'circle-opacity'):null,
      plantingOverlap:l?.type==='symbol'?map.getLayoutProperty(id,'icon-allow-overlap'):null,
      elderOverlap:e?map.getLayoutProperty(eid,'icon-allow-overlap'):null,
      elderIconSize:e?map.getLayoutProperty(eid,'icon-size'):null
    };
  });
  report.scene=scene;
  if(!(scene.propertyCount>0))throw Error('Property safe swales missing; cannot validate clutter independently');
  if(scene.plantingType==='circle'&&scene.plantingOpacity!==0.30)throw Error('Planting opacity is not reduced');
  if(scene.plantingType==='symbol'&&scene.plantingOverlap!==false)throw Error('Planting icon overlap remains enabled');
  if(scene.elderOverlap!==false)throw Error('Elder icon overlap remains enabled');
  report.tests.scientificSwalesPreserved=true;
  report.tests.mapDeclutter=scene.plantingType!=='missing';
  await page.screenshot({path:'artifacts/elder-clarity-20261129/property.png'});
  await page.waitForFunction(()=>{
    const s=window.EARTHLINE_ELDER_TREE_LAST_17097?.state;
    return s==='committed'||s==='failed';
  },null,{timeout:120000,polling:250});
  const elder=await page.evaluate(()=>{
    const s=window.EARTHLINE_ELDER_TREE_LAST_17097||{};
    return {state:s.state,points:s.featureCount,identity:s.propertyRunIdentity,workerTimings:s.workerTimings};
  });
  report.elder=elder;
  report.elapsedMs=Date.now()-started;
  if(elder.state!=='committed'||!(elder.points>0))throw Error('Candidate Elder model did not commit positive points');
  if(!String(elder.identity||'').startsWith(target.lng.toFixed(6)+'|'+target.lat.toFixed(6)+'|'))throw Error('Elder result belongs to wrong parcel');
  await page.waitForFunction(()=>window.__elderM29StatusHistory?.some(t=>t.includes('modeled display points')),null,{timeout:5000});
  const finished=await page.evaluate(()=>window.__elderM29StatusHistory.find(t=>t.includes('modeled display points')));
  if(!finished)throw Error('Temporary Elder popup did not report completion');
  report.tests.completedStatus=true;
  if(errors.length)throw Error('Browser errors '+errors.slice(0,3).join('; '));
  report.pass=true;
  console.log('EARTHLINE_ELDER_CLARITY_PASS '+JSON.stringify(report));
}catch(e){report.pass=false;report.error=String(e);console.log('EARTHLINE_ELDER_CLARITY_FAILURE '+JSON.stringify(report));process.exitCode=1;
}finally{
  writeFileSync('artifacts/elder-clarity-20261129/results.json',JSON.stringify(report,null,2));
  await browser.close();
}