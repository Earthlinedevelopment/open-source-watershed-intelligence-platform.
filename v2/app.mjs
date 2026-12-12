import {LAYERS} from "./global-core.mjs";
import {createWatershedSnapshot,viewFromSnapshot,assertSameAnalysis} from "./watershed-model.mjs";
import {createRunCoordinator} from "./release-gates.mjs";
import {sampleTerrainPoint,browserTerrainPixel} from "./terrain-source.mjs";
import {cameraInstruction,applyCamera} from "./camera-policy.mjs";
const el=id=>document.getElementById(id);
const names={terrain:"Terrain",flow:"Water paths",contours:"Elevation contours",aquifer:"Aquifer evidence",elderTrees:"Elder trees",exclusions:"No-build exclusions"};
let map,marker,lookupBusy=false,selectionSequence=0,activeTerrain=null;
const runOwner=createRunCoordinator();
const viewTopic={terrain:"terrain",flow:"flowDirection",contours:"contours",aquifer:"aquifer",elderTrees:"elderTrees",exclusions:"exclusions"};
function renderEvidence(snapshot){
  const mapView=viewFromSnapshot(snapshot,"map");
  const waterView=viewFromSnapshot(snapshot,"water");
  if(!assertSameAnalysis(mapView,waterView))throw new Error("Earthline V2 analysis view mismatch");
  el("coords").textContent=snapshot.location.lat.toFixed(5)+", "+snapshot.location.lon.toFixed(5);
  el("coverage-status").textContent=snapshot.status==="verified"?"Verified coverage":"Scientific coverage unverified";
  el("coverage-status").className=snapshot.status==="verified"?"chip good":"chip bad";
  const list=document.createElement("ul");
  for(const name of LAYERS){
    const item=document.createElement("li");
    const topic=waterView.topics[viewTopic[name]];
    const terrainPreview=name==="terrain" && topic?.status==="preliminary";
    item.textContent=names[name]+": "+(terrainPreview
      ? "preliminary DEM point "+Number(topic.value.elevationM).toFixed(1)+" m (not site verified)"
      : topic?.status==="verified"?"verified":"unverified");
    list.append(item);
  }
  el("layer-status").replaceChildren(list);
  el("prescription").textContent="No swales published: scientific source verification, corridor checks and exclusions are incomplete.";
}
async function readPreliminaryTerrain(token,lat,lon,controller){
  const sampled=await sampleTerrainPoint({
    lat,lon,zoom:11,signal:controller.signal,loadPixel:browserTerrainPixel
  });
  if(!runOwner.isCurrent(token) || controller.signal.aborted)return;
  if(sampled.status!=="preliminary"){
    el("map-status").textContent="Map ready. DEM point sample unavailable: "+sampled.reason;
    return;
  }
  const observation={status:"preliminary",source:sampled.source,
    version:"Mapzen AWS Terrarium tile "+sampled.tile.zoom+"/"+sampled.tile.x+"/"+sampled.tile.y,
    license:sampled.license,method:"Terrarium RGB pixel decoding",
    value:{elevationM:sampled.elevationM},reason:sampled.reason};
  const snapshot=createWatershedSnapshot({
    location:{lat,lon},runId:token.runId,selectionId:token.selectionId,
    observations:{terrain:observation}
  });
  if(!runOwner.publish(token,snapshot))return;
  renderEvidence(snapshot);
}
function showPoint(lat,lon,kind="city"){
  activeTerrain?.abort();
  selectionSequence++;
  const runId="preview-"+selectionSequence, selectionId=lat.toFixed(6)+","+lon.toFixed(6);
  const token=runOwner.begin({runId,selectionId});
  const snapshot=createWatershedSnapshot({location:{lat,lon},runId,selectionId});
  if(!runOwner.publish(token,snapshot))return;
  renderEvidence(snapshot);
  const camera=cameraInstruction({kind,location:{lat,lon},currentZoom:map.getZoom()});
  applyCamera(map,camera);
  if(marker)marker.setLatLng([lat,lon]);
  else marker=L.circleMarker([lat,lon],{radius:9,color:"#ffffff",weight:2,fillColor:"#19b2e5",fillOpacity:.9}).addTo(map);
  activeTerrain=new AbortController();
  void readPreliminaryTerrain(token,lat,lon,activeTerrain).catch(e=>{
    if(runOwner.isCurrent(token))el("map-status").textContent="DEM sampling unavailable: "+e.message;
  });
}
function coordinates(query){
  const m=query.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*[, ]\s*([+-]?\d+(?:\.\d+)?)$/);
  if(!m)return null;
  const lat=Number(m[1]),lon=Number(m[2]);
  if(lat< -90||lat>90||lon< -180||lon>180)return null;
  return {lat,lon};
}
async function lookup(query){
  // Single explicit lookup; no autocomplete, systematic scraping or bulk requests.
  if(lookupBusy)return;
  lookupBusy=true;
  const requestGeneration=selectionSequence;
  try{
    el("map-status").textContent="Looking up place…";
    const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),9000);
    let response;
    try{response=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+encodeURIComponent(query),{signal:ctrl.signal,headers:{Accept:"application/json"}})}
    finally{clearTimeout(timeout)}
    if(!response.ok)throw new Error("Place lookup unavailable");
    const places=await response.json();
    if(!Array.isArray(places)||!places.length)throw new Error("Place not found; try latitude, longitude");
    const lat=Number(places[0].lat),lon=Number(places[0].lon);
    if(requestGeneration!==selectionSequence)return;
    showPoint(lat,lon,"city");el("map-status").textContent="Located "+String(places[0].display_name||query).slice(0,130);
  }catch(e){if(requestGeneration!==selectionSequence)return;
    el("map-status").textContent=e.name==="AbortError"?"Place lookup timed out":e.message}
  finally{lookupBusy=false}
}
function start(){
  if(!window.L){el("map-status").textContent="Map library did not load";return}
  map=L.map("map",{worldCopyJump:true,zoomControl:true}).setView([13.7563,100.5018],4);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
    maxZoom:19,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map);
  map.on("click",e=>showPoint(e.latlng.lat,e.latlng.lng,"crosshair"));
  map.on("tileerror",()=>{el("map-status").textContent="Map tiles unavailable; coordinates can still be inspected"});
  el("locator").addEventListener("submit",e=>{
    e.preventDefault();
    const q=el("place").value.trim();
    const point=coordinates(q);
    if(point){showPoint(point.lat,point.lon,"region");el("map-status").textContent="Coordinates located";return}
    if(/^[-+\d., ]+$/.test(q)){el("map-status").textContent="Invalid coordinates. Use latitude, longitude.";return}
    lookup(q);
  });
  showPoint(13.7563,100.5018,"region");
  el("map-status").textContent="Map ready. Select a point or locate a place.";
}
start();
