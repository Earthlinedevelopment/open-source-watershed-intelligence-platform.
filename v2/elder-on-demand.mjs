/**
 * Earthline V2 bounded on-demand Elder potential screening.
 * Preserves accepted CHMv2 research process (17118/17129) and keeps sparse
 * pilot records separate. Height, crown structure, open context and spacing
 * are structural EVIDENCE, never a measurement of age.
 */
export const ELDER_MODEL=Object.freeze({
 worker:"./chmv2-worker.mjs",
 source:"WRI/Meta CHMv2 remote-sensing canopy-height model",
 version:"earthline-elder-tree-aoi-chmv2-v0.7-high-recall-plateau-collapse",
 license:"CC BY 4.0 (source attribution required)",
 heightWeight:.40,prominenceWeight:.35,openContextWeight:.25,
 peakSpacingM:8,refinedMinimumSpacingM:10,nativeRefinementRadiusM:15,
 currentCandidatePriorPerCanopyHa:15,
 reportLimit:"Modeled structural potential, not verified age, exact stem position or veteran condition."
});
export function elderPropertyBounds(lat,lon,acres=20){
 if(!Number.isFinite(lat)||Math.abs(lat)>85||!Number.isFinite(lon)||Math.abs(lon)>180||
 !Number.isFinite(acres)||acres<1||acres>100)
 throw new RangeError("Invalid bounded Elder property selection");
 const area=acres*4046.8564224,w=Math.sqrt(area*1.15),h=area/w;
 const dLat=h/(2*111320),dLon=w/(2*111320*Math.cos(lat*Math.PI/180));
 const b=[lon-dLon,lat-dLat,lon+dLon,lat+dLat];
 if(b[0]<-180||b[2]>180)throw new RangeError("Antimeridian AOI requires specialized handling");
 return b;
}
export function elderDistanceMetres(a,b){
 const R=6371008.8,rad=Math.PI/180;
 const x=Math.sin((b.lat-a.lat)*rad/2)**2+
 Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((b.lon-a.lon)*rad/2)**2;
 return 2*R*Math.asin(Math.min(1,Math.sqrt(x)));
}
const safe=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
export function screenElderCandidates(result){
 const features=Array.isArray(result?.features)?result.features:[];
 const pool=Number(result?.earthline?.candidate_pool_count);
 const out=[];
 for(const f of features){
  if(f?.geometry?.type!=="Point")continue;
  const [lon,lat]=f.geometry.coordinates||[];
  if(!safe(lon,-180,180)||!safe(lat,-90,90))continue;
  const p=f.properties||{};
  if(p.source_class!=="MODELED_CHMV2")continue;
  const cohort=String(p.elder_cohort||"").toUpperCase();
  if(cohort==="FUTURE_ELDER_CANDIDATE")continue;
  const height=Number(p.height_m);
  if(!safe(height,1.5,80))continue;
  const crown=Number(p.crown_area_proxy_m2);
  const conf=Number(p.elder_tree_confidence_pct);
  const prominence=Number(p.emergent_height_m);
  const open=Number(p.open_context_fraction);
  out.push({
   id:"modeled:"+String(p.quadkey||"")+":"+out.length,
   lon,lat,classification:"candidate",
   evidenceLabel:cohort==="CURRENT_ELDER_CANDIDATE"
     ?"Modeled current Elder structural potential (age unverified)"
     :"Structurally eligible canopy candidate (age unverified)",
   cohort:String(p.elder_cohort||"").toUpperCase(),
   heightM:height,
   crownAreaProxyM2:safe(crown,0,100000)&&crown>0?crown:null,
   crownDiameterProxyM:safe(crown,0,100000)&&crown>0?2*Math.sqrt(crown/Math.PI):null,
   prominenceM:safe(prominence,0,80)?prominence:null,
   openContextFraction:safe(open,0,1)?open:null,
   confidence:safe(conf,0,100)?conf:null,
   source:ELDER_MODEL.source
  });
 }
 // The approved detector already uses 10 m deduplication. Expose nearest
 // spacing as a descriptive metric, not a new suppression threshold.
 for(let i=0;i<out.length;i++){
  let min=Infinity;
  for(let j=0;j<out.length;j++)if(j!==i)
   min=Math.min(min,elderDistanceMetres(out[i],out[j]));
  out[i].nearestDisplayedSpacingM=Number.isFinite(min)?min:null;
  Object.freeze(out[i]);
 }
 return Object.freeze({
  trees:out,displayCount:out.length,
  candidatePoolCount:safe(pool,0,1e9)?pool:null,
  coverageComplete:false,
  method:ELDER_MODEL.version,source:ELDER_MODEL.source,license:ELDER_MODEL.license,
  reason:"CHMv2 structural screening: height, canopy size, prominence, open context and spacing. Display is thinned, not a tree census."
 });
}
export async function detectElderPotentials({lat,lon,acres=20,workerFactory,signal,timeoutMs=45000,requestId="elder-selected",reuseWorker=false}){
 const bbox=elderPropertyBounds(lat,lon,acres);
 if(typeof workerFactory!=="function")return {status:"unavailable",reason:"Worker unsupported",trees:[]};
 if(signal?.aborted)return {status:"unavailable",reason:"Cancelled",trees:[]};
 let worker;
 try{worker=workerFactory(ELDER_MODEL.worker);}
 catch(e){return {status:"unavailable",reason:"Detector unavailable: "+String(e.message||e),trees:[]};}
 return await new Promise(resolve=>{
  let settled=false;
  const finish=(value)=>{
   if(settled)return;settled=true;
   clearTimeout(timeout);signal?.removeEventListener("abort",abort);
   if(!reuseWorker)worker.terminate?.();resolve(value);
  };
  const abort=()=>finish({status:"unavailable",reason:"Cancelled",trees:[]});
  const timeout=setTimeout(()=>finish({status:"unavailable",reason:"Detector timed out; no tree absence inferred",trees:[]}),timeoutMs);
  signal?.addEventListener("abort",abort,{once:true});
  worker.onerror=e=>finish({status:"unavailable",reason:"Detector failed: "+String(e?.message||"worker error"),trees:[]});
  worker.onmessage=e=>{
   if(e.data?.id!==requestId)return;
   if(!e.data.ok){finish({status:"unavailable",reason:"CHMv2 unavailable: "+String(e.data.error||"data source failure"),trees:[]});return;}
   const normalized=screenElderCandidates(e.data.result);
   finish({status:"preliminary",...normalized});
  };
  if(signal?.aborted){abort();return;}
  try{worker.postMessage({id:requestId,bbox,options:{displayPerTile:24,maxPerTile:240}})}
  catch(e){finish({status:"unavailable",reason:"Detector could not start: "+String(e.message||e),trees:[]});}
 });
}

/**
 * One evidence hierarchy, not two competing Elder layers. CHMv2 supplies
 * regional structural potentials; observed verified/LiDAR records always win.
 * The display is a subset and its count is not a tree census.
 */
export function mergeElderEvidence(modeled,pilot){
 const hasModel=modeled?.status==="preliminary";
 const hasPilot=pilot?.status==="preliminary";
 if(!hasModel&&!hasPilot)return {
  status:"unavailable",trees:[],reason:"CHMv2: "+String(modeled?.reason||"unavailable")+
   "; pilot records: "+String(pilot?.reason||"unavailable")
 };
 const stronger=hasPilot?pilot.trees.filter(x=>
  x.classification==="verified"||x.classification==="lidar-candidate"):[];
 const modelTrees=hasModel?modeled.trees:[];
 const filtered=modelTrees.filter(m=>
  !stronger.some(p=>elderDistanceMetres(m,p)<ELDER_MODEL.refinedMinimumSpacingM));
 const supplementary=hasPilot&&!hasModel?
  pilot.trees.filter(x=>x.classification!=="verified"&&x.classification!=="lidar-candidate"):[];
 return {
  status:"preliminary",
  trees:[...stronger,...filtered,...supplementary],
  displayCount:stronger.length+filtered.length+supplementary.length,
  candidatePoolCount:hasModel?modeled.candidatePoolCount:null,
  modelUsed:hasModel,
  source:[hasModel&&modeled.source,hasPilot&&pilot.source].filter(Boolean).join(" + "),
  version:[hasModel&&ELDER_MODEL.version,hasPilot&&pilot.version].filter(Boolean).join(" + "),
  license:[hasModel&&ELDER_MODEL.license,hasPilot&&pilot.license].filter(Boolean).join(" + "),
  method:[hasModel&&modeled.method,hasPilot&&pilot.method].filter(Boolean).join(" + "),
  coverageComplete:false,
  reason:hasModel?
   "On-demand CHMv2 structural candidate screening with verified/LiDAR pilot records retained; model age unverified; display not census.":
   "Only incomplete pilot evidence is available. On-demand CHMv2 screening failed: "+String(modeled?.reason||"unavailable")
 };
}
