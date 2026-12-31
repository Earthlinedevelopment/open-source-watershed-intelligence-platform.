import {chromium} from 'playwright';
import {readFileSync,existsSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

// Pinned checkout: every Earthline same-origin asset that exists in the candidate
// is served from THAT checkout, never silently substituted with current live JS.
// Mapbox and scientific upstream hosts still use the public Earthline HTTPS origin.
const BASE='https://earthlinedevelopment.org/';
const ROOT=path.resolve(process.env.EARTHLINE_SITE_ROOT||process.cwd());
const html=readFileSync(path.join(ROOT,'index.html'));
const sha256=createHash('sha256').update(html).digest('hex');
const critical=['Michigan','Vermont','Arizona','New Mexico','Colorado','Texas','California','New York'];
const ids={"Alabama":"us-al","Alaska":"us-ak","Arizona":"us-az","Arkansas":"us-ar","California":"us-ca","Colorado":"us-co","Connecticut":"us-ct","Delaware":"us-de","Florida":"us-fl","Georgia":"us-ga","Hawaii":"us-hi","Idaho":"us-id","Illinois":"us-il","Indiana":"us-in","Iowa":"us-ia","Kansas":"us-ks","Kentucky":"us-ky","Louisiana":"us-la","Maine":"us-me","Maryland":"us-md","Massachusetts":"us-ma","Michigan":"us-mi","Minnesota":"us-mn","Mississippi":"us-ms","Missouri":"us-mo","Montana":"us-mt","Nebraska":"us-ne","Nevada":"us-nv","New Hampshire":"us-nh","New Jersey":"us-nj","New Mexico":"us-nm","New York":"us-ny","North Carolina":"us-nc","North Dakota":"us-nd","Ohio":"us-oh","Oklahoma":"us-ok","Oregon":"us-or","Pennsylvania":"us-pa","Rhode Island":"us-ri","South Carolina":"us-sc","South Dakota":"us-sd","Tennessee":"us-tn","Texas":"us-tx","Utah":"us-ut","Vermont":"us-vt","Virginia":"us-va","Washington":"us-wa","West Virginia":"us-wv","Wisconsin":"us-wi","Wyoming":"us-wy"};
const shard=Number(process.env.EARTHLINE_AUDIT_SHARD);
const device=process.env.EARTHLINE_AUDIT_DEVICE||'desktop';
const mobile=device==='mobile';
const live=process.env.EARTHLINE_AUDIT_LIVE==='1';
const all=critical.concat(Object.keys(ids).filter(q=>!critical.includes(q)));
if(!Number.isInteger(shard)||shard<0||shard>9||!['desktop','mobile'].includes(device))throw Error('Invalid audit shard or device');
const cases=['St. Albans, VT'];
const artifacts='artifacts/st-albans-'+device+'-'+(process.env.EARTHLINE_VARIANT||'current');
mkdirSync(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true});
const rows=[];
function haversine(a,b){
 const R=6371008.8,rad=Math.PI/180,p1=Number(a[1])*rad,p2=Number(b[1])*rad,
 dp=(Number(b[1])-Number(a[1]))*rad,dl=(Number(b[0])-Number(a[0]))*rad;
 const q=Math.sin(dp/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;
 return 2*R*Math.asin(Math.min(1,Math.sqrt(q)));
}
async function pinnedPage(){
 const ctx=await browser.newContext(mobile?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1}:{viewport:{width:1600,height:950}});
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 if(!live)await page.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!==new URL(BASE).origin)return route.continue();
   let rel;
   try{rel=decodeURIComponent(url.pathname).replace(/^\/+/, '')}catch{return route.abort()}
   if(!rel||rel.endsWith('/'))rel+='index.html';
   const local=path.resolve(ROOT,rel);
   if(local!==ROOT&&!local.startsWith(ROOT+path.sep))return route.abort();
   if(existsSync(local)&&statSync(local).isFile()){
     const ext=path.extname(local).toLowerCase();
     const mime={'.js':'application/javascript','.mjs':'application/javascript','.json':'application/json',
       '.geojson':'application/geo+json','.html':'text/html; charset=utf-8','.css':'text/css',
       '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml'};
     return route.fulfill({status:200,contentType:mime[ext]||'application/octet-stream',body:readFileSync(local)});
   }
   return route.continue();
 });
 return {ctx,page,errors};
}
async function region(query){
 const {ctx,page,errors}=await pinnedPage();let error=null;
 const t=Date.now();
 const fallbackControl=mobile&&query==='New Mexico';
 if(fallbackControl)await page.route('https://tigerweb.geo.census.gov/**',r=>r.abort('failed'));
 try{
   const address=BASE+(mobile&&query==='Michigan'?'v2/index.html':'')+'?earthline_state_audit='+encodeURIComponent(query)+'_'+Date.now();
   await page.goto(address,{waitUntil:'domcontentloaded',timeout:45000});
   if(mobile&&query==='Michigan')await page.waitForURL(u=>u.origin===new URL(BASE).origin&&u.pathname==='/'&&u.searchParams.has('earthline_state_audit'),{timeout:15000});
   await page.waitForSelector('#searchInput',{timeout:15000});
   await page.locator('#searchInput').fill(query); await page.locator('#runBtn').click();
   await page.waitForFunction(()=>!!window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970||
     !!window.EARTHLINE_REGIONAL_PERFORMANCE_16191?.runToken,null,{timeout:90000,polling:200});
 }catch(e){error=String(e)}
 const snap=await page.evaluate(()=>{
   const p=window.EARTHLINE_REGIONAL_PERFORMANCE_16191||null;
   const u=window.EARTHLINE_CORRIDOR_PUBLICATION_AUDIT_16167||null;
   const pkg=window.EARTHLINE_LAST_ATOMIC_STATE_PACKAGE_16556||null;
   const a=window.EARTHLINE_LAND_VALIDITY_FLOW_AUDIT_16584||null;
   const b=[window.EARTHLINE_REGIONAL_JURISDICTION_BOUNDARY_AUDIT_16539,window.EARTHLINE_VERMONT_PRODUCT_BOUNDARY_AUDIT_16178].find(x=>x?.runToken===p?.runToken&&x?.outsideAfterClip)||null;
   let fc=null;
   try{
     const map=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
     const s=map?.getSource?.('el-live-swales-15970');
     fc=s?._data||s?.serialize?.()?.data||null;
   }catch{}
   return {profileId:pkg?.profileId||null,boundarySource:pkg?.boundary?.source||null,boundaryCenter:pkg?.center||null,boundaryBbox:pkg?.regionalExtent?.bbox||null,fallback:window.EARTHLINE_STATE_BOUNDARY_FALLBACK_20261231||null,coreMs:p?.phaseTotalsMs?.coreTotalMs??null,
     swales:u?.generated??null,sourceFeatures:u?.sourceFeatures??null,
     visible:u?.overlaySwaleLines??null,domPaths:document.querySelectorAll('#earthlineRegionalVectorOverlay16020 [data-layer="swale-opportunities"] > path.earthline-swale-core-16168').length,flowPaths:p?.waterPaths??null,
     unsafe:a?.unsafeSegments??null,outside:b?.outsideAfterClip?.swales??null,
     features:Array.isArray(fc?.features)?fc.features.map(f=>({
       coords:f?.geometry?.coordinates||null,slope:Number(f?.properties?.slope_pct)
     })):null,
     tier:document.documentElement.dataset.earthlineAnalysisTier||null,
     failure:window.EARTHLINE_LAST_LIVE_REGIONAL_ERROR_15970||null};
 });
 const features=snap.features||[];
 const lengths=features.map(f=>Array.isArray(f.coords)?
   f.coords.reduce((m,v,i)=>m+(i?haversine(f.coords[i-1],v):0),0):NaN);
 const maxLength=lengths.length?Math.max(...lengths):null;
 const slopes=features.map(f=>f.slope),maxSlope=slopes.length?Math.max(...slopes):null;
 const fails=[];
 if(error||snap.failure)fails.push('engine failed: '+String(error||snap.failure?.error||JSON.stringify(snap.failure)).slice(0,240));
 if(errors.length)fails.push('uncaught JavaScript error');
 if(snap.tier!=='regional')fails.push('wrong run tier/target');
 if(fallbackControl&&(!/Cartographic Boundary/.test(snap.boundarySource||'')||snap.fallback?.abbr!=='NM'))fails.push('official local Census boundary fallback did not verify');
 if(snap.fallback){const c=snap.boundaryCenter,b=snap.boundaryBbox;if(!c||!Array.isArray(b)||!Number.isFinite(c.lng)||!Number.isFinite(c.lat)||c.lng<b[0]||c.lng>b[2]||c.lat<b[1]||c.lat>b[3])fails.push('fallback reference center outside regional extent');}
 if(!Number.isFinite(snap.coreMs)||snap.coreMs>15000)fails.push('core exceeds 15-second ceiling');
 if(!Number.isInteger(snap.swales)||snap.swales<=0||
    snap.swales!==snap.sourceFeatures||snap.swales!==snap.visible||snap.swales!==snap.domPaths||snap.swales!==features.length)
   fails.push('no swales or publication/source/display disagreement');
 if(!Number.isFinite(maxLength)||maxLength>4005)fails.push('invalid or overlong source corridor');
 if(!Number.isFinite(maxSlope)||maxSlope>4.0001||slopes.some(x=>!Number.isFinite(x)||x<0))
   fails.push('slope >4% or unverified');
 // Fail closed: absent safety evidence is not proof of safe corridors.
 if(!Number.isInteger(snap.unsafe)||snap.unsafe!==0)
   fails.push(snap.unsafe===null?'missing mapped-water safety audit':'unsafe mapped segment');
 if(!Number.isInteger(snap.outside)||snap.outside!==0)
   fails.push(snap.outside===null?'missing jurisdiction boundary audit':'out-of-jurisdiction swale');
 const regionalWallMs=Date.now()-t;
 const row={query,device,sha256,live,boundarySource:snap.boundarySource,boundaryCenter:snap.boundaryCenter,fallbackControl,fallback:snap.fallback,runWallMs:regionalWallMs,coreMs:snap.coreMs,waterPaths:snap.flowPaths,
   count:snap.swales,source:snap.sourceFeatures,rendered:snap.visible,domPaths:snap.domPaths,maxLengthM:maxLength,maxSlope,unsafe:snap.unsafe,outside:snap.outside,
   errors:errors.slice(-5),fails,pass:fails.length===0};

 // Record optional context separately from the core. Missing context must never be
 // represented as evidence of absence, nor be used to relabel a failed core.
 let context=null;
 if(snap.tier==='regional'){
   try{
     await page.waitForFunction(()=>window.EARTHLINE_REGIONAL_CONTEXT_16198?.runToken===window.EARTHLINE_REGIONAL_PERFORMANCE_16191?.runToken,null,{timeout:25000,polling:150});
     context=await page.evaluate(()=>({...window.EARTHLINE_REGIONAL_CONTEXT_16198,containment:window.EARTHLINE_OPTIONAL_CONTEXT_CONTAINMENT_16565||null,aquiferAudit:window.EARTHLINE_REGIONAL_AQUIFER_AUDIT_16126||null,watershedAudit:window.EARTHLINE_WATERSHED_SOURCE_20261231||null}));
   }catch(e){context={error:String(e)};}
 }
 row.context=context;
 const slug=query.toLowerCase().replace(/\s+/g,'-');
 await page.screenshot({path:artifacts+'/'+slug+'-regional.png'}).catch(()=>{});
 let property={pass:false,reason:'Regional failed; Property not run'};
 if(snap.tier==='regional'){
   const candidates=[{lng:-73.11374,lat:44.81419,source:'owner-St-Albans-screenshot'}];
   const attempts=[];
   for(const target of candidates){
     const p=await propertyAttempt(page,target,errors);
     attempts.push(p);
     // A real mapped-water refusal is correct; choose a different published
     // corridor sample, not an invented or unscreened parcel.
     if(!p.waterBlocked||query==='Vermont'){property=p;break;}
   }
   if(!attempts.length||attempts.every(p=>p.waterBlocked))property={pass:false,reason:'No dry Property target among the screened samples'};
   property.attempts=attempts.map(a=>({target:a.target,waterBlocked:a.waterBlocked,pass:a.pass,failures:a.failures,elapsedMs:a.elapsedMs}));
   if(property.pass){
     const again=await propertyAttempt(page,property.target,errors);
     property.repeat={pass:again.pass&&again.safeCount===property.safeCount&&again.engineCount===property.engineCount&&again.scientificFingerprint===property.scientificFingerprint&&again.noBuildHash===property.noBuildHash&&again.sourceFingerprint===property.sourceFingerprint,
       observed:again,firstCount:property.safeCount,secondCount:again.safeCount};
     property.pass=property.pass&&property.repeat.pass;
   }
   await page.screenshot({path:artifacts+'/'+slug+'-property.png'}).catch(()=>{});
 }
 const contextPass=Number(context?.basinCount)>0&&Number(context?.aquiferCount)>0&&!context?.failures?.length;
 const combined={...row,regionalPass:row.pass,contextPass,property,propertyPass:property.pass,pass:row.pass&&property.pass&&contextPass};
 rows.push(combined);console.log('EARTHLINE_STATE_FULL '+JSON.stringify(combined));
 await ctx.close();
}
async function propertyAttempt(page,target,errors){
 const start=Date.now(),beforeErrors=errors.length;
 let out=null,runError=null,settleError=null,elderWaitError=null;
 try{
   const prep=await page.evaluate(async t=>{
     if(typeof M==='undefined')return {ok:false,reason:'model unavailable'};
     const fn=window.earthlineSelectedSiteFromCenter,apply=window.applyLocation,set=window.earthlineSetPropertyTarget16201;
     if(typeof fn!=='function'||typeof apply!=='function'||typeof set!=='function')return {ok:false,reason:'Property UI owner unavailable'};
     const site=fn(M.loc||null,t.lng,t.lat,20);if(!site)return {ok:false,reason:'scientific frame unavailable'};
     const applied=await apply(site,null,M.searchGen,{analyzeNow:false,preserveMapView:false});
     if(!applied)return {ok:false,reason:'Property frame application failed'};
     await new Promise(r=>setTimeout(r,800));
     return {ok:!!set({lng:t.lng,lat:t.lat,source:'all-state-acceptance'},{openPanel:false})};
   },target);
   if(!prep.ok)throw Error(prep.reason||'Property target rejected');
   out=await page.evaluate(async()=>await Promise.race([Promise.resolve(window.earthlineDeclarePropertyAtCrosshair16169?.()),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Property promise exceeded 55 seconds')),55000))]));
 }catch(e){runError=String(e)}
 const water=await page.evaluate(()=>window.EARTHLINE_PROPERTY_WATER_BODY_GATE_16529||null).catch(()=>null);
 const waterBlocked=out===false&&water?.hit===true&&Math.abs(water.center?.lng-target.lng)<1e-5&&Math.abs(water.center?.lat-target.lat)<1e-5;
 if(waterBlocked)return {target,waterBlocked:true,pass:false,water,elapsedMs:Date.now()-start};
 try{await page.waitForFunction(()=>{const a=window.EARTHLINE_PROPERTY_RUN_AUDIT_16173||{};return a.settled===true&&document.documentElement.dataset.earthlinePropertyRunState!=='running'},null,{timeout:35000,polling:120})}catch(e){settleError=String(e)}
 const coreElapsedMs=Date.now()-start;
 if(!runError&&!settleError&&out!==false)try{
   await page.waitForFunction(t=>{const e=window.EARTHLINE_ELDER_TREE_LAST_17097||{};return String(e.propertyRunIdentity||'').startsWith(t.lng.toFixed(6)+'|'+t.lat.toFixed(6)+'|')&&['committed','failed'].includes(e.state)},target,{timeout:30000,polling:200});
 }catch(e){elderWaitError=String(e)}
 const p=await page.evaluate(()=>{
   const m=(typeof M!=='undefined'&&M)||window.M||{},a=window.EARTHLINE_PROPERTY_RUN_AUDIT_16173||{},p=window.EARTHLINE_PROPERTY_PUBLICATION_AUDIT_16220||{},v=window.EARTHLINE_PROPERTY_SAFE_VISIBILITY_AUDIT_16221||{},e=window.EARTHLINE_ELDER_TREE_LAST_17097||{},d=window.EARTHLINE_DISPLAYED_RUN_16151||window.EARTHLINE_DISPLAYED_RUN_16147||{},map=(typeof earthlineMap!=='undefined'&&earthlineMap)||window.earthlineMap;
   const layers=['earthline-property-safe-casing-16221','earthline-property-safe-earth-16221','earthline-property-safe-life-16221','earthline-property-safe-water-16221','earthline-property-swale-footprint-16174','earthline-property-swale-natural-casing-16174','earthline-property-swale-natural-up-16174','earthline-property-swale-natural-flip-16174','earthline-property-swale-neutral-16177','earthline-swale-planting-shadow-15806','earthline-swale-planting-layer-15806'];
   const vis=layers.map(id=>{try{return map?.getLayer?.(id)?map.getLayoutProperty(id,'visibility')||'visible':'missing'}catch{return 'error'}});
   const mbox=map?.getContainer?.()?.getBoundingClientRect?.();
   const src=m.noBuildProvenance15843||{},c=m.vectorNoBuildCoverage||{};
   const geos=m.authoritativeSafeSwales15815?.features||[];
   const zones=(m.rechZones||[]).map(({gx,gy,rx,ry,a})=>({gx,gy,rx,ry,a}));
   const geometry=geos.map(f=>f.geometry?.type==='LineString'?f.geometry.coordinates.map(c=>earthlineLngLatToGrid(c[0],c[1])):[]);
   const grid={width:typeof GW==='number'?GW:0,height:typeof GH==='number'?GH:0,cellM:m.cellM};
   let rechargeIntersections=0,forestHits=0,maskHits=0,points=0,waterHits=0,steepAlong=0,steepTerrain=0;
   const covered=new Set(),zoneHits=new Set();
   for(let k=0;k<geometry.length;k++){const pts=geometry[k];for(let j=1;j<pts.length;j++){
     const a=pts[j-1],b=pts[j],steps=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*3));
     for(let s=0;s<=steps;s++){const t=s/steps,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,ix=Math.round(x),iy=Math.round(y),i=iy*grid.width+ix;if(ix<0||iy<0||ix>=grid.width||iy>=grid.height)continue;
       points++;if(m.propertyGroundScreen?.woodland?.[i]===1)forestHits++;if(m.noBuildMask?.[i])maskHits++;if(m.pond?.[i])waterHits++;
       if(typeof gradAt==='function'){const g=gradAt(ix,iy);if(Math.hypot(...g)>.04+1e-6)steepTerrain++;const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>0&&Math.abs(g[0]*(b[0]-a[0])+g[1]*(b[1]-a[1]))/l>.004)steepAlong++;}
       for(let z=0;z<zones.length;z++){const r=zones[z],dx=x-r.gx,dy=y-r.gy,c=Math.cos(r.a||0),s=Math.sin(r.a||0);if(((dx*c+dy*s)/r.rx)**2+((-dx*s+dy*c)/r.ry)**2<=1){covered.add(k);zoneHits.add(z);rechargeIntersections++;}}
     }
   }}
   const elderSource=map?.getSource?.('earthline-elder-trees-17097');
   const parcelGeometry={grid,geometryCount:geometry.length,totalPoints:points,forestHits,maskHits,waterHits,steepAlong,steepTerrain,rechargeIntersections,swalesCrossingRecharge:covered.size,overlappingRechargeZones:zoneHits.size,zones,swaleMeta:m.swaleMeta,spacing:m.swaleSpacingStats||m.spacingStats||null,ground:{woodlandCells:m.propertyGroundScreen?.woodland?.reduce((a,b)=>a+(b?1:0),0),mask:m.noBuildProvenance15843?.sourceStateFingerprint},elderDiagnostics:{pool:e.dynamicCandidatePoolCount,workerTimings:e.workerTimingsMs||e.workerTimings,sourceCount:elderSource?._data?.features?.length,screenAudit:e.screenAudit||null},extent:m.analysisBoundaryLngLat};
   return {parcelGeometry,published:p.published===true,settled:a.settled===true,result:a.result===true,renderVerified:a.renderVerified===true,center:a.center,runError:a.error||null,stage:a.stage,stageTimings:a.stageTimings||null,
      displayedTier:String(d.tier||d.mode||''),documentTier:document.documentElement.dataset.earthlineAnalysisTier,
      sourceTier:c.sourceTier||null,acquisitionResult:c.acquisitionResult||null,publicationAllowed:c.publicationAllowed===true||c.verified===true,verified:c.verified===true,exclusionVerified:c.exclusionVerified===true,
      observation:{frame:src.observationFrame,woodlandReused:src.observationWoodlandReused,woodlandHash:src.woodlandRasterHash,vectorReused:c.observationReused||false,readiness:c.readinessWait,maskAudit:m.prescriptionMaskAudit15870?.valid,clearance:m.safetyAudit15806?.frozenClearance16255,sourcePath:c.portableEvidencePath16550},noBuildHash:src.noBuildMaskHash||null,scientificFingerprint:src.scientificInputFingerprint||null,sourceFingerprint:src.sourceStateFingerprint||null,
      publicationHashes:{noBuild:p.noBuildMaskHash,scientific:p.scientificInputFingerprint,source:p.sourceStateFingerprint},
      safeCount:Number(m.authoritativeSafeSwales15815?.features?.length||0),engineCount:Number(m.swales?.length||0),visible:v.visible===true,visibleCount:Number(v.count||0),publicationCount:Number(p.publicationCount||0),declaredSafeCount:p.safeCount,
      zero:m.prescriptionZeroReason15870||null,halt:m.prescriptionHalt15870||null,propertyFailure:m.propertyRunFailure16539||null,filter:m.safetyAudit15806?.filter||null,
      safetyVerified:m.safetyAudit15806?.verified===true,lockVerified:m.propertyResultLock15815?.safetyVerified===true,
      recharge:Number(m.rechZones?.length||0),elder:{state:e.state||null,mapPublished:e.mapPublished,coverageKnown:e.summary?.coverageKnown,count:e.featureCount,identity:e.propertyRunIdentity,error:e.error||e.dynamicError||null},layers:vis,
      mapVisible:!!(mbox&&mbox.width>0&&mbox.height>0&&mbox.bottom>0&&mbox.top<innerHeight),status:String(document.getElementById('earthlineVermontStatus16147')?.textContent||'').slice(0,250)};
 }).catch(e=>({snapshotError:String(e)}));
 const failures=[];
 if(runError||settleError||out===false||p.snapshotError)failures.push(runError||settleError||p.snapshotError||p.runError||'Property call declined');
 if(!p.published||!p.settled||!p.result||!p.renderVerified)failures.push('Property publication/settlement/render not verified');
 if(Math.abs(Number(p.center?.lng)-target.lng)>=1e-5||Math.abs(Number(p.center?.lat)-target.lat)>=1e-5||!Number.isFinite(p.center?.lng)||!Number.isFinite(p.center?.lat))failures.push('wrong Property target');
 if(p.displayedTier!=='property'||p.documentTier!=='property'||!p.mapVisible)failures.push('Property not visible or wrong mode');
 const maskPass=p.noBuildHash&&p.scientificFingerprint&&p.sourceFingerprint&&p.publicationHashes?.noBuild===p.noBuildHash&&p.publicationHashes?.scientific===p.scientificFingerprint&&p.publicationHashes?.source===p.sourceFingerprint&&p.publicationAllowed&&(p.sourceTier==='open-data'?!p.exclusionVerified&&['screened-clear','features-found'].includes(p.acquisitionResult):p.verified);
 if(!maskPass)failures.push('unverified Property exclusion evidence');
 const zeroPass=p.safeCount===0&&p.engineCount===0&&p.zero&&!p.halt&&!p.propertyFailure&&p.publicationCount===0&&p.layers?.every(x=>x==='none'||x==='missing');
 const positivePass=p.safeCount>0&&p.visible&&p.visibleCount===p.safeCount&&p.publicationCount===p.safeCount&&p.declaredSafeCount===p.safeCount&&(p.sourceTier==='authoritative-local'?(p.verified&&p.exclusionVerified&&p.safetyVerified&&p.lockVerified):p.filter?.sourceOwner==='frozen-scientific-input')&&p.safetyVerified&&p.lockVerified;
 if(!(zeroPass||positivePass))failures.push('swale publication/visibility/zero reason mismatch');
 const elderPass=p.elder?.state==='committed'&&p.elder.mapPublished===true&&p.elder.coverageKnown===true&&Number.isInteger(p.elder.count)&&p.elder.count>=0&&String(p.elder.identity||'').startsWith(target.lng.toFixed(6)+'|'+target.lat.toFixed(6)+'|');
 if(!elderPass)failures.push('Elder evidence not committed for this parcel');
 if(errors.length>beforeErrors)failures.push('uncaught JavaScript error');
 return {target,waterBlocked:false,elapsedMs:Date.now()-start,coreElapsedMs,runError,settleError,elderWaitError,...p,failures,pass:!failures.length};
}
for(const q of cases){
 try{await region(q)}catch(e){rows.push({query:q,device,sha256,pass:false,regionalPass:false,propertyPass:false,error:String(e)});console.log('EARTHLINE_STATE_FULL '+JSON.stringify(rows.at(-1)));}
}
await browser.close();
const result={sha256,device,live,shard,commit:process.env.GITHUB_SHA||null,rows,total:rows.length,regionalPassed:rows.filter(r=>r.regionalPass).length,propertyPassed:rows.filter(r=>r.propertyPass).length,contextPassed:rows.filter(r=>r.contextPass).length,failed:rows.filter(r=>!r.pass).map(r=>r.query)};
writeFileSync(artifacts+'/results.json',JSON.stringify(result,null,2));
console.log('EARTHLINE_STATE_FULL_SUMMARY '+JSON.stringify({sha256,device,live,shard,total:result.total,regionalPassed:result.regionalPassed,propertyPassed:result.propertyPassed,contextPassed:result.contextPassed,failed:result.failed}));
// Diagnostic: never relabel fail as a pass. Observations are logged even where older versions do not export the current audit contract.
if(rows.length!==cases.length)process.exitCode=1;
