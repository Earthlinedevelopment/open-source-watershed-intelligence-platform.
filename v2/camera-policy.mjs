/**
 * Earthline V2 camera policy.
 * The camera visualizes the user's selected analysis tier; it never decides
 * the scientific tier based on whatever zoom the map happened to be at.
 * No fabricated watershed boundaries or automatic side-panel zoom changes.
 */
import {normalizeLocation} from "./global-core.mjs";

export const CAMERA_TIERS=Object.freeze({
  regional:"regional",property:"property"
});
const LIMITS=Object.freeze({
  regional:{maxZoom:10,defaultZoom:7},
  property:{maxZoom:19,defaultZoom:16}
});
const validBounds=bound=>Array.isArray(bound)&&bound.length===2 &&
  bound.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))&&
  bound[0][0]>=-90&&bound[0][0]<=90&&bound[1][0]>=-90&&bound[1][0]<=90&&
  bound[0][1]>=-180&&bound[0][1]<=180&&bound[1][1]>=-180&&bound[1][1]<=180&&
  bound[0][0]<bound[1][0]&&bound[0][1]<bound[1][1];
export function selectTier({kind,areaAcres}){
  if(Number.isFinite(areaAcres)&&areaAcres>100)return CAMERA_TIERS.regional;
  if(["country","state","province","county","city","watershed","basin","region"].includes(kind))
    return CAMERA_TIERS.regional;
  if(kind==="property"||kind==="parcel"||kind==="crosshair"||
     kind==="coordinates" && Number.isFinite(areaAcres)&&areaAcres<=100)
    return CAMERA_TIERS.property;
  return null; // Uncertain input must not silently assume 20 acres.
}
export function cameraInstruction({kind,areaAcres,location,bounds,currentZoom}){
  const tier=selectTier({kind,areaAcres});
  if(!tier)return {action:"hold",reason:"Unresolved selection tier"};
  let center;
  try{center=normalizeLocation(location);}
  catch{return {action:"hold",reason:"Unverified selected point"};}
  const limits=LIMITS[tier];
  // Only externally sourced/verified watershed or parcel bounds may frame an
  // actual extent; never generate an arbitrary bounding box.
  if(bounds!==undefined&&bounds!==null){
    if(!validBounds(bounds))return {action:"hold",reason:"Invalid verified selection bounds"};
    return {action:"fitBounds",tier,bounds,maxZoom:limits.maxZoom,
      padding:[24,24]};
  }
  // A point is only an approximate regional OR property camera; it does not
  // certify the watershed extent or parcel boundary.
  const zoom=tier==="property" && Number.isFinite(currentZoom)?
    Math.min(limits.maxZoom,Math.max(12,currentZoom)):limits.defaultZoom;
  return {action:"setView",tier,center:[center.lat,center.lon],zoom,
    extentVerified:false};
}
export function applyCamera(map,instruction){
  if(!map||!instruction)throw new TypeError("Camera and instruction required");
  if(instruction.action==="hold")return false;
  if(instruction.action==="fitBounds"){
    map.fitBounds(instruction.bounds,{padding:instruction.padding,maxZoom:instruction.maxZoom,animate:false});
  }else if(instruction.action==="setView"){
    map.setView(instruction.center,instruction.zoom,{animate:false});
  }else throw new Error("Unknown camera action");
  return true;
}
