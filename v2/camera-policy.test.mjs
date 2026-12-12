import test from "node:test";
import assert from "node:assert/strict";
import {selectTier,cameraInstruction,applyCamera} from "./camera-policy.mjs";
const location={lat:34.21403,lon:-111.93889};
test("Arizona and city searches are regional even after property zoom",()=>{
  const r=cameraInstruction({kind:"state",location,currentZoom:17});
  assert.equal(r.tier,"regional");assert.equal(r.action,"setView");
  assert.ok(r.zoom<=10);
  const city=cameraInstruction({kind:"city",location,currentZoom:18});
  assert.equal(city.tier,"regional");
});
test("crosshair and parcel modes respect actual map detail",()=>{
 const p=cameraInstruction({kind:"crosshair",location,currentZoom:17});
 assert.equal(p.tier,"property");assert.equal(p.zoom,17);
 assert.equal(selectTier({kind:"coordinates",areaAcres:20}),"property");
});
test("text coordinates do not silently mean a 20-acre parcel",()=>{
 assert.equal(selectTier({kind:"coordinates"}),null);
 assert.equal(cameraInstruction({kind:"unknown",location}).action,"hold");
});
test("boundary only fitted when valid, not invented",()=>{
 const bounds=[[34.1,-112.1],[34.3,-111.8]];
 const cmd=cameraInstruction({kind:"watershed",location,bounds});
 assert.equal(cmd.action,"fitBounds");
 assert.deepEqual(cmd.bounds,bounds);
 assert.equal(cameraInstruction({kind:"watershed",location,bounds:[[40,1],[39,2]]}).action,"hold");
});
test("region >100 acres regardless of prior zoom",()=>{
 assert.equal(selectTier({kind:"property",areaAcres:150}),"property"); // explicit parcel identity wins
 assert.equal(selectTier({kind:"unspecified",areaAcres:150}),"regional");
});
test("camera moves only on analysis selections, never when panel reflows",()=>{
 const calls=[],map={setView(...x){calls.push(["setView",...x]);},fitBounds(...x){calls.push(["fitBounds",...x]);}};
 const command=cameraInstruction({kind:"city",location,currentZoom:18});
 assert.equal(applyCamera(map,command),true);
 assert.equal(applyCamera(map,{action:"hold"}),false);
 assert.equal(calls.length,1);
});
test("global coordinate edge conditions",()=>{
 for(const loc of [{lat:0,lon:179.99},{lat:0,lon:-179.99},{lat:-45,lon:170}]){
  assert.equal(cameraInstruction({kind:"city",location:loc}).action,"setView");
 }
});
