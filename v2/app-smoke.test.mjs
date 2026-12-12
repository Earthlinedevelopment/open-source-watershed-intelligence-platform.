import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {LAYERS} from "./global-core.mjs";
import {createWatershedSnapshot,viewFromSnapshot,assertSameAnalysis} from "./watershed-model.mjs";
import {createRunCoordinator} from "./release-gates.mjs";
import {cameraInstruction,applyCamera} from "./camera-policy.mjs";

function boot(){
  const nodes=new Map(), listeners=new Map();
  function node(id){
    if(!nodes.has(id))nodes.set(id,{
      id,textContent:"",className:"",value:"",
      children:[],replaceChildren(...items){this.children=items;},
      append(child){this.children.push(child);},
      addEventListener(event,fn){listeners.set(id+":"+event,fn);}
    });
    return nodes.get(id);
  }
  const document={
    getElementById:node,
    createElement(tag){return {tag,textContent:"",children:[],
      append(...items){this.children.push(...items);}};}
  };
  const mapListeners={},cameraCalls=[],elderRuns=[];
  const map={zoom:4,removeLayer(){},closePopup(){},setView(center,zoom){cameraCalls.push({center,zoom});this.zoom=zoom;this.center=center;return this;},getZoom(){return this.zoom;},getCenter(){return {lat:this.center?.[0]??13.7563,lng:this.center?.[1]??100.5018};},
    on(event,fn){mapListeners[event]=fn;return this;}};
  const L={
    map(){return map;},
    tileLayer(){return {addTo(){return this;}};},
    circleMarker(){return {addTo(){return this;},setLatLng(){return this;},bindPopup(){return this;}};},
    popup(){return {setLatLng(){return this;},setContent(){return this;},openOn(){return this;}};}
  };
  const source=readFileSync(new URL("./app.mjs",import.meta.url),"utf8")
    .replace(/^import\s+[^\n]+;?\s*$/gm,"");
  // Evaluate actual browser entry point with minimal browser/map doubles;
  // catching startup reference errors and selection lifecycle errors.
  const run=new Function(
    "LAYERS","createWatershedSnapshot","viewFromSnapshot","assertSameAnalysis",
    "createRunCoordinator","cameraInstruction","applyCamera","sampleTerrainPoint","browserTerrainPixel","readElderContext","detectElderPotentials","mergeElderEvidence",
    "document","window","L",source);
  run(LAYERS,createWatershedSnapshot,viewFromSnapshot,assertSameAnalysis,
    createRunCoordinator,cameraInstruction,applyCamera,
    async()=>({status:"unavailable",reason:"Preview network intentionally disabled in test"}),
    async()=>{throw Error("network disabled")},
    async()=>{elderRuns.push("pilot");return {status:"unavailable",reason:"No pilot coverage here",trees:[]};},
    async()=>{elderRuns.push("on-demand");return {status:"unavailable",reason:"Synthetic detector not connected to actual worker",trees:[]};},
    (modeled,pilot)=>modeled.status==="preliminary"?modeled:pilot,
    document,{L},L);
  return {node,mapListeners,listeners,map,cameraCalls,elderRuns};
}
test("preview starts and renders an honest unverified watershed snapshot",()=>{
  const ui=boot();
  assert.match(ui.node("coverage-status").textContent,/unverified/);
  assert.equal(ui.node("layer-status").children[0].children.length,LAYERS.length);
  assert.match(ui.node("prescription").textContent,/No swales published/);
});
test("map click changes site without stale deleted coverage variable",()=>{
  const ui=boot();
  ui.mapListeners.click({latlng:{lat:10.05,lng:105.75}});
  assert.match(ui.node("coords").textContent,/10\.05000, 105\.75000/);
});
test("coordinate search selects arbitrary globally valid site",()=>{
  const ui=boot();
  ui.node("place").value="-41.2900, 174.7800";
  ui.listeners.get("locator:submit")({preventDefault(){}});
  assert.match(ui.node("coords").textContent,/-41\.29000, 174\.78000/);
});

test("newer place lookup supersedes an unfinished lookup without stale camera movement",async()=>{
 const pending=[];
 const originalFetch=globalThis.fetch;
 globalThis.fetch=(url,{signal})=>new Promise((resolve,reject)=>{
   pending.push({url,signal,resolve,reject});
 });
 try{
   const ui=boot();
   ui.node("place").value="Rutland, Vermont";
   ui.listeners.get("locator:submit")({preventDefault(){}});
   assert.equal(pending.length,1);
   ui.node("place").value="Chiang Mai, Thailand";
   ui.listeners.get("locator:submit")({preventDefault(){}});
   assert.equal(pending.length,2,"second search must start immediately");
   assert.equal(pending[0].signal.aborted,true,"old request must be cancelled");
   pending[1].resolve({ok:true,json:async()=>[{lat:"18.79",lon:"98.99",display_name:"Chiang Mai"}]});
   await new Promise(resolve=>setImmediate(resolve));
   assert.match(ui.node("coords").textContent,/18\\.79000, 98\\.99000/);
   const settled=ui.cameraCalls.length;
   pending[0].resolve({ok:true,json:async()=>[{lat:"43.61",lon:"-72.97",display_name:"Rutland"}]});
   await new Promise(resolve=>setImmediate(resolve));
   assert.equal(ui.cameraCalls.length,settled,"stale search cannot change camera");
 }finally{globalThis.fetch=originalFetch;}
});

test("camera reverts to regional framing after Property crosshair selection",()=>{
 const ui=boot();
 ui.map.zoom=17;
 ui.mapListeners.click({latlng:{lat:34.21403,lng:-111.93889}});
 assert.equal(ui.cameraCalls.at(-1).zoom,17);
 ui.node("place").value="34.21403, -111.93889";
 ui.listeners.get("locator:submit")({preventDefault(){}});
 assert.ok(ui.cameraCalls.at(-1).zoom<=10);
});
test("one map camera does not move just because evidence updates asynchronously",async()=>{
 const ui=boot();
 const initial=ui.cameraCalls.length;
 await Promise.resolve();
 await Promise.resolve();
 assert.equal(ui.cameraCalls.length,initial);
});

test("crosshair selection produces navigation popup without changing map zoom",()=>{
 const ui=boot();
 ui.map.zoom=16;
 ui.mapListeners.click({latlng:{lat:34.21568,lng:-111.93066}});
 assert.equal(ui.map.zoom,16);
 assert.match(ui.node("elder-status").textContent,/checking structural evidence/);
});

test("Property crosshair invokes global CHMv2 instead of pilot-only evidence",()=>{
 const ui=boot();
 ui.mapListeners.click({latlng:{lat:34.21568,lng:-111.93066}});
 assert.ok(ui.elderRuns.includes("on-demand"),"Property must invoke global CHMv2");
 assert.ok(ui.elderRuns.includes("pilot"),"Property must preserve existing verified evidence");
 ui.node("place").value="34.21568, -111.93066";
 ui.listeners.get("locator:submit")({preventDefault(){}});
 assert.equal(ui.elderRuns.at(-1),"pilot");
});

test("approved Property Orb analyzes current crosshair map center",()=>{
 const ui=boot();
 ui.map.center=[18.79,98.99];
 ui.listeners.get("property-action:click")();
 assert.match(ui.node("coords").textContent,/18\.79000, 98\.99000/);
 assert.match(ui.node("map-status").textContent,/Property-scale inspection/);
});
