/**
 * Global source planning: deterministic, same on all devices, no geography patches.
 * Source availability is a verified input, never inferred from country names.
 * The regional registry identifies preferred candidates; this planner does not
 * claim live coverage or convert missing groundwater evidence into zero groundwater.
 */
const SOURCES=Object.freeze({
  elevation:Object.freeze(['local_verified_dem','copernicus_glo30']),
  landCover:Object.freeze(['local_verified_land_cover','esa_worldcover_10m']),
  imagery:Object.freeze(['local_verified_imagery','sentinel_2']),
  hydrography:Object.freeze(['local_verified_hydrography','global_verified_hydrography']),
  hydrogeology:Object.freeze(['local_verified_hydrogeology','usgs_hydrogeologic_regions_2025','usgs_principal_aquifers'])
});
const VALID_STATES=new Set(['verified','unavailable','outside-coverage','error']);
function validCoordinate(lat,lon) {
  return typeof lat==='number' && Number.isFinite(lat) && lat>=-90 && lat<=90 &&
    typeof lon==='number' && Number.isFinite(lon) && lon>=-180 && lon<=180;
}
function immutable(value) {
  if(value && typeof value==='object' && !Object.isFrozen(value)){
    for(const v of Object.values(value)) immutable(v);
    Object.freeze(value);
  }
  return value;
}
function normalizeEvidence(record,id) {
  if(!record || !VALID_STATES.has(record.status))
    throw new Error('INVALID_SOURCE_STATUS: '+id);
  if(record.status==='verified' && (!record.provenance || !record.coverageVerified))
    throw new Error('SOURCE_PROVENANCE_REQUIRED: '+id);
  if(record.status!=='verified' && !record.reason)
    throw new Error('SOURCE_FAILURE_REASON_REQUIRED: '+id);
  return record;
}
/**
 * @param {{latitude:number,longitude:number,coverage:Record<string,{status:string,provenance?:string,coverageVerified?:boolean,reason?:string}>}} input
 * coverage is assessed externally for the specific requested AOI and run.
 * No worldwide coverage guarantee is inferred from a provider's advertised scope.
 */
export function resolveGlobalSources(input){
  if(!input || !validCoordinate(input.latitude,input.longitude))
    throw new Error('INVALID_COORDINATES');
  if(!input.coverage || typeof input.coverage!=='object')
    throw new Error('COVERAGE_ASSESSMENT_REQUIRED');
  const result={latitude:input.latitude,longitude:input.longitude,layers:{},issues:[]};
  for(const [layer,candidates] of Object.entries(SOURCES)){
    const observations=candidates.map(id=>({
      id,record:normalizeEvidence(input.coverage[id] ?? {
        status:'unavailable',reason:'not assessed for this AOI'
      },id)
    }));
    const selected=observations.find(x=>x.record.status==='verified');
    if(selected){
      result.layers[layer]={
        status:'verified',source:selected.id,provenance:selected.record.provenance,
        role:layer==='hydrogeology'?'groundwater_context':'spatial_context'
      };
    }else{
      result.layers[layer]={
        status:'unavailable',source:null,reason:observations.map(x=>x.id+': '+x.record.reason).join('; ')
      };
      result.issues.push(layer.toUpperCase()+'_EVIDENCE_UNAVAILABLE');
    }
  }
  result.aquiferInterpretation = result.layers.hydrogeology.status==='verified'
    ? 'SOURCE_CLASSIFICATION_REQUIRED'
    : 'GROUNDWATER_UNDETERMINED';
  result.readiness = result.issues.length===0 ? 'SOURCES_IDENTIFIED' : 'DEGRADED_EVIDENCE';
  return immutable(result);
}
export function createCoverageRecord(status,provenanceOrReason){
  if(status==='verified') return {status,provenance:provenanceOrReason,coverageVerified:true};
  return {status,reason:provenanceOrReason};
}
export const GLOBAL_SOURCE_PRIORITIES=SOURCES;
