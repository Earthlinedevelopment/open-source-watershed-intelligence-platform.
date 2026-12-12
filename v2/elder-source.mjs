/**
 * Earthline V2: read the existing evidence manifest without equating its
 * sparse map display with a population census or treating candidate trees
 * as verified veterans. No invented Elder Tree coordinates or ages.
 */
const ROOT="/data/elder-trees/v2/manifest.json";
const validPoint=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite)&&
 p[0]>=-180&&p[0]<=180&&p[1]>=-90&&p[1]<=90;
export function insideBounds(lon,lat,b){
 return Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&
 lon>=b[0]&&lon<=b[2]&&lat>=b[1]&&lat<=b[3];
}
export function matchingElderDatasets(manifest,{lat,lon,kind="regional"}){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)
  return [];
 return (Array.isArray(manifest?.datasets)?manifest.datasets:[]).filter(d=>
  typeof d?.path==="string" && /^data\/elder-trees\/v[12]\/[\w-]+\.geojson$/.test(d.path) &&
  (kind!=="property"||d.property_eligible!==false) &&
  insideBounds(lon,lat,d.bbox));
}
export function normalizeElderFeatures(fc,dataset){
 if(fc?.type!=="FeatureCollection"||!Array.isArray(fc.features))
  throw new TypeError("Invalid Elder GeoJSON FeatureCollection");
 const output=[];
 for(const f of fc.features){
  const point=f?.geometry?.type==="Point"?f.geometry.coordinates:null;
  if(!validPoint(point)||!insideBounds(point[0],point[1],dataset?.bbox))continue;
  const p=f.properties||{};
  if(String(p.elder_cohort||"").toUpperCase()==="FUTURE_ELDER_CANDIDATE")continue;
  const record=String(p.record_class||"").toUpperCase();
  const verified=["VERIFIED_ELDER_TREE","VERIFIED_EXTERNAL_TREE"].includes(record);
  const lidar=!verified&&(record==="LIDAR_CONFIRMED_ELDER_TREE_CANDIDATE"||String(p.source_class||"").toUpperCase()==="LIDAR");
  const confidence=Number(p.elder_tree_confidence_pct??p.confidence_pct);
  output.push(Object.freeze({
   id:String(p.tree_id??p.id??f.id??dataset.id+":"+output.length),
   lat:point[1],lon:point[0],datasetId:dataset.id,
   classification:verified?"verified":lidar?"lidar-candidate":"candidate",
   evidenceLabel:verified?"Verified Elder Tree":lidar?"LiDAR-confirmed structural candidate (age unverified)":"Elder Tree candidate (not age-verified)",
   confidence:!verified&&Number.isFinite(confidence)&&confidence>=0&&confidence<=100?confidence:null,
   source:dataset.label||dataset.id,
   coverageComplete:dataset.coverage_complete===true
  }));
 }
 return output;
}
export async function readElderContext({lat,lon,kind="regional",fetcher=fetch,signal,root=ROOT}){
 const unavailable=(reason,datasets=[])=>({status:"unavailable",reason,trees:[],datasets,coverageComplete:false});
 try{
  if(signal?.aborted)return unavailable("Cancelled");
  const response=await fetcher(root,{signal,cache:"no-store"});
  if(!response.ok)throw new Error("Elder manifest HTTP "+response.status);
  const manifest=await response.json();
  if(!Array.isArray(manifest.datasets))throw new TypeError("Invalid Elder manifest");
  const matched=matchingElderDatasets(manifest,{lat,lon,kind});
  if(!matched.length)return unavailable("No Elder dataset coverage at this location; tree absence cannot be inferred");
  const trees=[],problems=[];
  for(const d of matched){
   try{
    if(signal?.aborted)return unavailable("Cancelled");
    const resp=await fetcher("/"+d.path,{signal,cache:"no-store"});
    if(!resp.ok)throw new Error("Elder data HTTP "+resp.status);
    const parsed=normalizeElderFeatures(await resp.json(),d);
    trees.push(...parsed);
   }catch(e){if(signal?.aborted)return unavailable("Cancelled");problems.push(d.id+": "+e.message);}
  }
  if(signal?.aborted)return unavailable("Cancelled");
  if(problems.length)return unavailable("Elder data incomplete: "+problems.join("; "),matched.map(d=>d.id));
  return Object.freeze({
   status:"preliminary",trees,datasets:matched.map(d=>d.id),
   coverageComplete:matched.every(d=>d.coverage_complete===true),
   reason:"Sparse pilot display only; counts are not a census or proof of tree age.",
   source:"Earthline Elder Tree display manifest "+String(manifest.version||"unversioned"),
   version:String(manifest.science_baseline||manifest.version||"unknown"),
   license:"SOURCE_TERMS_NOT_YET_CERTIFIED",
   method:String(manifest.method_version||"pilot evidence display")
  });
 }catch(e){return unavailable("Elder evidence unavailable: "+e.message);}
}
