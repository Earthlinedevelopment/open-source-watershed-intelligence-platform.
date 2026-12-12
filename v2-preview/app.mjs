import {LAYERS} from "./global-core.mjs";
import {createWatershedSnapshot,viewFromSnapshot,assertSameAnalysis} from "./watershed-model.mjs";
import {createRunCoordinator} from "./release-gates.mjs";
import {sampleTerrainPoint,browserTerrainPixel} from "./terrain-source.mjs";
import {cameraInstruction,applyCamera} from "./camera-policy.mjs";
import {readElderContext} from "./elder-source.mjs";
import {detectElderPotentials,mergeElderEvidence} from "./elder-on-demand.mjs";
const el=id=>document.getElementById(id);
const names={terrain:"Terrain",flow:"Water paths",contours:"Elevation contours",aquifer:"Aquifer evidence",elderTrees:"Elder trees",exclusions:"No-build exclusions"};
let map,marker,lookupController=null,selectionSequence=0,activeTerrain=null,activeElders=null,elderMarkers=[],sharedElderWorker=null;
function reuseElderWorker(url){
  if(!sharedElderWorker){
    const worker=new Worker(url,{type:"module"});
    worker.addEventListener("error",()=>{if(sharedElderWorker===worker)sharedElderWorker=null;},{once:true});
    sharedElderWorker=worker;
  }
  return sharedElderWorker;
}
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
      : name==="elderTrees"&&topic?.status==="preliminary"
      ? "structural evidence "+topic.value.displayCount+" display points (partial coverage)"
      : topic?.status==="verified"?"verified":"unverified");
    list.append(item);
  }
  el("layer-status").replaceChildren(list);
  el("prescription").textContent="No swales published: scientific source verification, corridor checks and exclusions are incomplete.";
}
function showCrosshairNavigation(lat,lon){
  // Native Leaflet popup with autoPan disabled: never change user-selected camera.
  const content=document.createElement("div");
  const title=document.createElement("strong");
  title.textContent="Crosshair · selected location";
  const details=document.createElement("p");
  details.textContent=lat.toFixed(5)+", "+lon.toFixed(5)+" · Property-scale inspection; scientific analysis not yet verified.";
  const hint=document.createElement("p");
  hint.textContent="Drag to move the map, use pinch or wheel to zoom, and search a place to return to Regional view.";
  content.append(title,details,hint);
  L.popup({autoPan:false,closeButton:true,maxWidth:270})
    .setLatLng([lat,lon]).setContent(content).openOn(map);
}
function clearElders(){
  for(const m of elderMarkers)map.removeLayer(m);
  elderMarkers=[];
}
async function readElders(token,lat,lon,kind,controller){
  // Property selection invokes the bounded on-demand CHMv2 detector globally.
  // Never treat failed CHMv2 transport as absence of trees.
  const context=kind==="property"
    ?mergeElderEvidence(...await Promise.all([
      detectElderPotentials({lat,lon,signal:controller.signal,
        workerFactory:reuseElderWorker,requestId:token.runId,reuseWorker:true}),
      readElderContext({lat,lon,kind,signal:controller.signal})
     ]))
    :await readElderContext({lat,lon,kind,signal:controller.signal});
  if(!runOwner.isCurrent(token)||controller.signal.aborted)return;
  if(context.status!=="preliminary"){
    el("elder-status").textContent="Elder Trees: "+context.reason;
    return;
  }
  const rows=context.trees;
  for(const tree of rows){
    const verified=tree.classification==="verified",lidar=tree.classification==="lidar-candidate";
    const m=L.circleMarker([tree.lat,tree.lon],{
      radius:verified?7:lidar?6:5,color:verified?"#7f5f30":lidar?"#478c63":"#567b4d",
      weight:2,fillColor:verified?"#28713e":lidar?"#408d64":"#83b475",fillOpacity:.9
    }).addTo(map);
    const div=document.createElement("div");
    const label=document.createElement("strong");label.textContent=tree.evidenceLabel;
    const src=document.createElement("p");
    src.textContent="Source: "+tree.source+". Structural candidates do not verify age."+
      (tree.heightM!=null?" Height "+tree.heightM.toFixed(1)+" m.":"")+
      (tree.crownDiameterProxyM!=null?" Crown proxy "+tree.crownDiameterProxyM.toFixed(1)+" m.":"")+
      (tree.nearestDisplayedSpacingM!=null?" Nearest displayed spacing "+tree.nearestDisplayedSpacingM.toFixed(1)+" m.":"");
    div.append(label,src);
    m.bindPopup(div,{autoPan:false});
    elderMarkers.push(m);
  }
  el("elder-status").textContent="Elder Trees: "+rows.length+
    (kind==="property"?(context.modelUsed?" structural candidate display points":" pilot evidence points (on-demand unavailable)"):" pilot display points")+
    (Number.isFinite(context.candidatePoolCount)?" · screened pool "+context.candidatePoolCount:"")+
    "; partial coverage, not a census.";
  const current=runOwner.current();
  if(!current||current.runId!==token.runId)return;
  const observations={elderTrees:{
    status:"preliminary",source:context.source,version:context.version,
    license:context.license,method:context.method,
    value:{displayCount:rows.length,coverageComplete:context.coverageComplete},
    reason:context.reason
  }};
  const terrain=current.topics.terrain;
  if(terrain?.status==="preliminary")observations.terrain={
    status:"preliminary",source:terrain.source,version:terrain.version,
    license:terrain.license,method:terrain.method,value:terrain.value,
    reason:terrain.reason
  };
  const snapshot=createWatershedSnapshot({
    location:{lat,lon},runId:token.runId,selectionId:token.selectionId,observations});
  if(runOwner.publish(token,snapshot))renderEvidence(snapshot);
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
  const observations={terrain:observation};
  const current=runOwner.current();
  const elder=current?.topics.elderTrees;
  if(current?.runId===token.runId && elder?.status==="preliminary")
    observations.elderTrees={
      status:"preliminary",source:elder.source,version:elder.version,
      license:elder.license,method:elder.method,value:elder.value,
      reason:elder.reason
    };
  const snapshot=createWatershedSnapshot({
    location:{lat,lon},runId:token.runId,selectionId:token.selectionId,
    observations
  });
  if(!runOwner.publish(token,snapshot))return;
  renderEvidence(snapshot);
}
function showPoint(lat,lon,kind="city",extent=null){
  activeTerrain?.abort();
  activeElders?.abort();
  clearElders();
  map.closePopup?.();
  el("elder-status").textContent="Elder Trees: checking structural evidence and existing records…";
  selectionSequence++;
  const runId="preview-"+selectionSequence, selectionId=lat.toFixed(6)+","+lon.toFixed(6);
  const token=runOwner.begin({runId,selectionId});
  const snapshot=createWatershedSnapshot({location:{lat,lon},runId,selectionId});
  if(!runOwner.publish(token,snapshot))return;
  renderEvidence(snapshot);
  const camera=cameraInstruction({kind,location:{lat,lon},extent,currentZoom:map.getZoom()});
  applyCamera(map,camera);
  if(marker)marker.setLatLng([lat,lon]);
  else marker=L.circleMarker([lat,lon],{radius:9,color:"#ffffff",weight:2,fillColor:"#19b2e5",fillOpacity:.9}).addTo(map);
  if(kind==="crosshair")showCrosshairNavigation(lat,lon);
  activeElders=new AbortController();
  void readElders(token,lat,lon,kind==="crosshair"?"property":"regional",activeElders).catch(e=>{
    if(runOwner.isCurrent(token))el("elder-status").textContent="Elder Trees unavailable: "+e.message;
  });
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
  lookupController?.abort();
  const ctrl=new AbortController();
  lookupController=ctrl;
  const requestGeneration=selectionSequence;
  try{
    el("map-status").textContent="Looking up place…";
    const timeout=setTimeout(()=>ctrl.abort(),9000);
    let response;
    try{response=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q="+encodeURIComponent(query),{signal:ctrl.signal,headers:{Accept:"application/json"}})}
    finally{clearTimeout(timeout)}
    if(!response.ok)throw new Error("Place lookup unavailable");
    const places=await response.json();
    if(!Array.isArray(places)||!places.length)throw new Error("Place not found; try latitude, longitude");
    const lat=Number(places[0].lat),lon=Number(places[0].lon);
    if(ctrl!==lookupController || requestGeneration!==selectionSequence)return;
    const p=places[0], bb=p.boundingbox;
    // Nominatim bounding boxes describe the place result, NOT a watershed
    // or cadastral boundary. Invalid/unavailable geometry falls back to point.
    const values=Array.isArray(bb)&&bb.length===4?bb.map(Number):[];
    const bounds=values.length===4&&values.every(Number.isFinite)
      ?[[values[0],values[2]],[values[1],values[3]]]:null;
    const fit=bounds&&bounds[0][0]<bounds[1][0]&&bounds[0][1]<bounds[1][1]&&
      lat>=bounds[0][0]&&lat<=bounds[1][0]&&lon>=bounds[0][1]&&lon<=bounds[1][1];
    const extent=fit?{
      bounds,tier:"regional",kind:"geocoder-area",
      source:"OpenStreetMap Nominatim place bounds",
      version:String(p.osm_type||"place")+":"+String(p.osm_id||p.place_id||"unknown")
    }:null;
    showPoint(lat,lon,"city",extent);
    el("map-status").textContent="Located "+String(p.display_name||query).slice(0,130)+
      ". Place bounds are not a verified watershed perimeter.";
  }catch(e){if(ctrl!==lookupController || requestGeneration!==selectionSequence)return;
    el("map-status").textContent=e.name==="AbortError"?"Place lookup timed out":e.message}
  finally{if(ctrl===lookupController)lookupController=null}
}
function start(){
  if(!window.L){el("map-status").textContent="Map library did not load";return}
  map=L.map("map",{worldCopyJump:true,zoomControl:true}).setView([13.7563,100.5018],4);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{
    maxZoom:19,
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map);
  map.on("click",e=>showPoint(e.latlng.lat,e.latlng.lng,"crosshair"));
  el("property-action").addEventListener("click",()=>{
    const center=map.getCenter();
    showPoint(center.lat,center.lng,"crosshair");
    el("map-status").textContent="Property-scale inspection at map crosshair; evidence remains preliminary.";
  });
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
