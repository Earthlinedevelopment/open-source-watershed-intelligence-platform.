import test from "node:test";
import assert from "node:assert/strict";
import {createWatershedSnapshot,viewFromSnapshot,assertSameAnalysis,WATER_TOPICS} from "./watershed-model.mjs";
const e={status:"verified",source:"fixture",version:"v1",license:"test-only",
 method:"synthetic acceptance fixture",value:0};
const sample=(runId="run-1",observations={})=>createWatershedSnapshot({
 location:{lat:18.79,lon:98.99},selectionId:"chiang-mai",runId,observations
});
test("map, water presentation and report are the same analysis",()=>{
 const snapshot=sample("r2",Object.fromEntries(WATER_TOPICS.map(topic=>[topic,e])));
 const views=["map","water","report"].map(mode=>viewFromSnapshot(snapshot,mode));
 assert.equal(snapshot.status,"verified");
 assert.equal(assertSameAnalysis(...views),true);
 assert.strictEqual(views[0].topics,views[1].topics);
 assert.strictEqual(views[1].topics,views[2].topics);
});
test("a partial record never generates inferred water values",()=>{
 const snapshot=sample("r3",{rainfall:e});
 assert.equal(snapshot.status,"partial");
 assert.equal(snapshot.topics.rainfall.value,0);
 assert.equal(snapshot.topics.aquifer.value,null);
 assert.equal(snapshot.topics.aquifer.status,"unavailable");
 assert.equal(snapshot.missing.length,WATER_TOPICS.length-1);
});
test("new run cannot reuse stale water panel",()=>{
 const a=viewFromSnapshot(sample("before"),"map");
 const b=viewFromSnapshot(sample("after"),"water");
 assert.equal(assertSameAnalysis(a,b),false);
});
test("source and method required for all verified topic values",()=>{
 for(const missing of ["source","license","version","method","value"]){
  const invalid={...e};delete invalid[missing];
  assert.equal(sample("run",{aquifer:invalid}).topics.aquifer.status,"unavailable");
 }
});
test("known value zero is not confused with unavailable",()=>{
 assert.equal(sample("r",{waterStress:e}).topics.waterStress.value,0);
});

test("provisional terrain evidence stays visible in unified snapshot without certifying coverage",()=>{
 const preliminary={...e,status:"preliminary",reason:"Regional data accuracy not certified",value:{elevationM:331.5}};
 const snapshot=sample("terrain-preview",{terrain:preliminary});
 const map=viewFromSnapshot(snapshot,"map");
 const water=viewFromSnapshot(snapshot,"water");
 const report=viewFromSnapshot(snapshot,"report");
 assert.equal(snapshot.status,"partial");
 assert.equal(map.topics.terrain.status,"preliminary");
 assert.equal(water.topics.terrain.value.elevationM,331.5);
 assert.equal(report.topics.terrain.reason,"Regional data accuracy not certified");
 assert.equal(assertSameAnalysis(map,water,report),true);
});
