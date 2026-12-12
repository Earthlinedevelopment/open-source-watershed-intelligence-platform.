/**
 * Earthline V2 — global, evidence-gated analysis contract.
 * No data = no scientific prescription. Country boundaries are not algorithm branches.
 */
export const LAYERS = Object.freeze(["terrain", "flow", "contours", "aquifer", "elderTrees", "exclusions"]);
export const STATUS = Object.freeze({ READY:"ready", PARTIAL:"partial", UNAVAILABLE:"unavailable", INVALID:"invalid" });

export function normalizeLocation(location) {
  if (!location || !Number.isFinite(location.lat) || !Number.isFinite(location.lon)
    || location.lat < -90 || location.lat > 90 || location.lon < -180 || location.lon > 180) {
    throw new RangeError("Valid latitude (-90..90) and longitude (-180..180) required");
  }
  return {lat:location.lat, lon:location.lon};
}

export function dataset(name, input) {
  const available = input && input.status === "available"
    && typeof input.source === "string" && input.source.trim().length > 0
    && typeof input.license === "string" && input.license.trim().length > 0
    && typeof input.version === "string" && input.version.trim().length > 0;
  return {
    name, available:!!available,
    source:available ? input.source : null,
    license:available ? input.license : null,
    version:available ? input.version : null,
    reason: available ? null : (input?.reason || "Verified source, license or version unavailable")
  };
}
export function assessCoverage(location, inputs={}) {
  const point=normalizeLocation(location);
  const layers=Object.fromEntries(LAYERS.map(name=>[name,dataset(name,inputs[name])]));
  const missing=Object.values(layers).filter(x=>!x.available).map(x=>x.name);
  return {location:point, layers, missing, status:missing.length===0?STATUS.READY:STATUS.PARTIAL};
}

export function validateSwales({coverage, slopePercent, corridors, exclusionCheck, landCheck, waterCheck}) {
  const fail = reason => ({status:STATUS.UNAVAILABLE, publish:false, corridors:[], reason});
  if (!coverage || coverage.status!==STATUS.READY) return fail("Required datasets unverified");
  if (!Number.isFinite(slopePercent) || slopePercent < 0 || slopePercent > 4)
    return fail("Slope outside verified swale suitability range (0–4%)");
  if (!Array.isArray(corridors) || corridors.length===0)
    return fail("No verified candidate corridors");
  if (exclusionCheck!==true || landCheck!==true || waterCheck!==true)
    return fail("Road, building, water or land exclusions unverified");
  for(const corridor of corridors) {
    if (!corridor || corridor.verified!==true || !Array.isArray(corridor.coordinates)
      || corridor.coordinates.length<2 || corridor.coordinates.some(
       pt=>!Array.isArray(pt)||pt.length!==2||!Number.isFinite(pt[0])||!Number.isFinite(pt[1])))
      return fail("Unverified candidate geometry");
  }
  return {status:STATUS.READY,publish:true,corridors,reason:null};
}
