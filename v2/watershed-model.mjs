/**
 * Earthline V2 integrated watershed intelligence contract.
 * No independent water "sidecart": map, results, cart-style presentation,
 * and reports read the SAME immutable analysis snapshot.
 * This module stores verified evidence only; it does not fabricate hydrology.
 */
import {normalizeLocation} from "./global-core.mjs";

export const WATER_TOPICS = Object.freeze([
  "watershed", "terrain", "exclusions", "upstreamDownstream", "surfaceWater", "flowDirection",
  "aquifer", "recharge", "rainfall", "waterStress",
  "contours", "swaleOpportunities", "elderTrees", "provenance"
]);

function isRecord(x) {return x !== null && typeof x==="object" && !Array.isArray(x);}
function evidence(topic, input) {
  const known=isRecord(input) && input.status==="verified" &&
    typeof input.source==="string" && input.source.trim().length>0 &&
    typeof input.version==="string" && input.version.trim().length>0 &&
    typeof input.license==="string" && input.license.trim().length>0 &&
    typeof input.method==="string" && input.method.trim().length>0 &&
    Object.hasOwn(input,"value") && input.value!==null && input.value!==undefined;
  return Object.freeze({
    topic, status:known?"verified":"unavailable",
    value:known?structuredClone(input.value):null,
    source:known?input.source:null,
    version:known?input.version:null,
    license:known?input.license:null,
    method:known?input.method:null,
    reason:known?null:(input?.reason||"No verified evidence")
  });
}
export function createWatershedSnapshot({location,selectionId,runId,observations={}}) {
  const point=normalizeLocation(location);
  if(typeof selectionId!=="string" || !selectionId.trim() ||
     typeof runId!=="string" || !runId.trim())
    throw new TypeError("Selection and run identifiers required");
  if(!isRecord(observations))throw new TypeError("Observations must be a keyed record");
  const topics=Object.fromEntries(WATER_TOPICS.map(topic=>[topic,evidence(topic,observations[topic])]));
  const missing=WATER_TOPICS.filter(topic=>topics[topic].status!=="verified");
  return Object.freeze({
    schema:"earthline-v2-watershed-v1",runId,selectionId,
    location:Object.freeze(point),topics:Object.freeze(topics),
    missing:Object.freeze(missing),
    status:missing.length?"partial":"verified"
  });
}
export function viewFromSnapshot(snapshot,mode) {
  if(!snapshot || snapshot.schema!=="earthline-v2-watershed-v1" ||
     !["map","water","report"].includes(mode))
    throw new TypeError("Invalid watershed snapshot or view");
  return {mode,runId:snapshot.runId,selectionId:snapshot.selectionId,
    location:snapshot.location,topics:snapshot.topics,
    missing:snapshot.missing,status:snapshot.status};
}
export function assertSameAnalysis(...views) {
  if(!views.length)return false;
  return views.every(v=>v?.runId===views[0].runId &&
    v?.selectionId===views[0].selectionId &&
    v?.topics===views[0].topics);
}
