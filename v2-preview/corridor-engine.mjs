/**
 * Earthline V2: geometry-based, fail-closed corridor publication.
 * This is a validator, NOT a terrain model or swale generator.
 * GeoJSON positions are [longitude, latitude]; all distances in metres.
 */
import {assessCoverage, normalizeLocation, STATUS} from "./global-core.mjs";

const R = 6371008.8;
const MAX_SPACING_M = 5;
const MAX_SLOPE_PERCENT = 4;
const requiredMasks = Object.freeze(["roads", "buildings", "driveways", "water", "protected", "elderTrees"]);

function fail(reason) {
  return {status: STATUS.UNAVAILABLE, publish: false, corridors: [], reason};
}
function pos(p) {
  return Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
    && p[0] >= -180 && p[0] <= 180 && p[1] >= -90 && p[1] <= 90;
}
function radians(x) {return x * Math.PI / 180;}
export function distanceMetres(a,b) {
  if(!pos(a)||!pos(b))throw new RangeError("Invalid lon/lat coordinate");
  const dlat=radians(b[1]-a[1]);
  let dlon=radians(b[0]-a[0]);
  dlon=Math.atan2(Math.sin(dlon),Math.cos(dlon));
  const h=Math.sin(dlat/2)**2+
    Math.cos(radians(a[1]))*Math.cos(radians(b[1]))*Math.sin(dlon/2)**2;
  return 2*R*Math.asin(Math.min(1,Math.sqrt(Math.max(0,h))));
}
function unwrap(lon,reference) {
  let x=lon;
  while(x-reference>180)x-=360;
  while(x-reference< -180)x+=360;
  return x;
}
function orientation(a,b,c) {
  const v=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  return Math.abs(v) < 1e-12 ? 0 : Math.sign(v);
}
function onSegment(a,b,c) {
  return b[0]>=Math.min(a[0],c[0])-1e-12 &&
    b[0]<=Math.max(a[0],c[0])+1e-12 &&
    b[1]>=Math.min(a[1],c[1])-1e-12 &&
    b[1]<=Math.max(a[1],c[1])+1e-12;
}
function intersects(a,b,c,d) {
  const o1=orientation(a,b,c),o2=orientation(a,b,d),
    o3=orientation(c,d,a),o4=orientation(c,d,b);
  if(o1!==o2 && o3!==o4)return true;
  return (o1===0&&onSegment(a,c,b)) ||
    (o2===0&&onSegment(a,d,b)) ||
    (o3===0&&onSegment(c,a,d)) ||
    (o4===0&&onSegment(c,b,d));
}
function ringIntersectsSegment(a,b,ring) {
  for(let i=0;i<ring.length-1;i++) {
    const c=[unwrap(ring[i][0],a[0]),ring[i][1]];
    const d=[unwrap(ring[i+1][0],c[0]),ring[i+1][1]];
    if(intersects(a,b,c,d))return true;
  }
  return false;
}
function insideRing(point,ring) {
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const a=[unwrap(ring[i][0],point[0]),ring[i][1]];
    const b=[unwrap(ring[j][0],a[0]),ring[j][1]];
    if(orientation(a,b,point)===0 && onSegment(a,point,b))return true;
    if((a[1]>point[1]) !== (b[1]>point[1]) &&
      point[0] < (b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}
function validateRing(ring) {
  return Array.isArray(ring) && ring.length>=4 &&
    ring.every(pos) &&
    ring[0][0]===ring.at(-1)[0] && ring[0][1]===ring.at(-1)[1];
}
function polygonValid(p) {
  return p && p.type==="Polygon" && Array.isArray(p.coordinates) &&
    p.coordinates.length>=1 && p.coordinates.every(validateRing);
}
function contains(point,poly) {
  if(!insideRing(point,poly.coordinates[0]))return false;
  for(let i=1;i<poly.coordinates.length;i++)
    if(insideRing(point,poly.coordinates[i]))return false;
  return true;
}
function blockedByPolygon(a,b,poly) {
  // Conservatively exclude outer ring, holes and all edge touches.
  for(const ring of poly.coordinates)
    if(ringIntersectsSegment(a,b,ring))return true;
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  return contains(a,poly)||contains(b,poly)||contains(mid,poly);
}
function recordValid(record) {
  return record && record.status==="available" &&
    typeof record.source==="string" && record.source.trim() &&
    typeof record.version==="string" && record.version.trim() &&
    typeof record.license==="string" && record.license.trim();
}
/**
 * masks must have explicit empty arrays when verified empty, never absent.
 * samples: [{lon,lat,elevationM}], measured/profile-provenance per corridor.
 * Clearance for width of actual excavation requires masks to be buffered
 * upstream; unbuffered masks are never valid for final site certification.
 */
export function publishCorridors({location, datasets, masks, candidates, maskBufferMetres}) {
  let coverage;
  try {coverage=assessCoverage(normalizeLocation(location),datasets);}
  catch {return fail("Invalid analysis location");}
  if(coverage.status!==STATUS.READY)return fail("Required geospatial datasets unverified");
  if(!Number.isFinite(maskBufferMetres)||maskBufferMetres<=0)
    return fail("Exclusion buffer width not established");
  if(!masks || typeof masks!=="object")return fail("Exclusion masks missing");
  for(const key of requiredMasks) {
    const mask=masks[key];
    if(!recordValid(mask)||!Array.isArray(mask.polygons)||!mask.polygons.every(polygonValid))
      return fail("Unverified exclusion category: "+key);
    if(mask.bufferMetres!==maskBufferMetres)
      return fail("Exclusion buffer mismatch: "+key);
  }
  if(!Array.isArray(candidates)||!candidates.length)return fail("No candidate corridors");
  const approved=[];
  for(const candidate of candidates) {
    if(!candidate || !recordValid(candidate.profile) ||
      !Array.isArray(candidate.samples)||candidate.samples.length<2 ||
      !candidate.samples.every(s=>s && pos([s.lon,s.lat]) && Number.isFinite(s.elevationM)))
      return fail("Invalid or unverified elevation profile");
    const points=candidate.samples.map(s=>[s.lon,s.lat]);
    for(let i=1;i<points.length;i++) {
      const a=points[i-1],b=points[i];
      const distance=distanceMetres(a,b);
      if(distance===0||distance>MAX_SPACING_M)
        return fail("Insufficient elevation profile resolution");
      const rise=Math.abs(candidate.samples[i].elevationM-candidate.samples[i-1].elevationM);
      if(rise/distance*100>MAX_SLOPE_PERCENT+1e-9)
        return fail("Candidate exceeds 4% local slope");
      // Correct antimeridian crossings for planar polygon comparisons.
      const aa=[a[0],a[1]],bb=[unwrap(b[0],a[0]),b[1]];
      for(const category of requiredMasks)
        for(const polygon of masks[category].polygons)
          if(blockedByPolygon(aa,bb,polygon))
            return fail("Candidate intersects no-build exclusion: "+category);
    }
    approved.push({id:String(candidate.id||approved.length+1),samples:candidate.samples});
  }
  return {status:STATUS.READY,publish:true,corridors:approved,reason:null};
}
export const V2_VALIDATION_LIMITS=Object.freeze({maxSlopePercent:MAX_SLOPE_PERCENT,maxProfileStepMetres:MAX_SPACING_M,requiredMasks});
