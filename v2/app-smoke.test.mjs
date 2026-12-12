import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {LAYERS} from "./global-core.mjs";
import {createWatershedSnapshot,viewFromSnapshot,assertSameAnalysis} from "./watershed-model.mjs";
import {createRunCoordinator} from "./release-gates.mjs";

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
      append(child){this.children.push(child);}};}
  };
  const mapListeners={};
  const map={zoom:4,setView(){return this;},getZoom(){return this.zoom;},
    on(event,fn){mapListeners[event]=fn;return this;}};
  const L={
    map(){return map;},
    tileLayer(){return {addTo(){return this;}};},
    circleMarker(){return {addTo(){return this;},setLatLng(){return this;}};}
  };
  const source=readFileSync(new URL("./app.mjs",import.meta.url),"utf8")
    .replace(/^import\s+[^\n]+;?\s*$/gm,"");
  // Evaluate actual browser entry point with minimal browser/map doubles;
  // catching startup reference errors and selection lifecycle errors.
  const run=new Function(
    "LAYERS","createWatershedSnapshot","viewFromSnapshot","assertSameAnalysis",
    "createRunCoordinator","sampleTerrainPoint","browserTerrainPixel",
    "document","window","L",source);
  run(LAYERS,createWatershedSnapshot,viewFromSnapshot,assertSameAnalysis,
    createRunCoordinator,
    async()=>({status:"unavailable",reason:"Preview network intentionally disabled in test"}),
    async()=>{throw Error("network disabled")},
    document,{L},L);
  return {node,mapListeners,listeners};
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
