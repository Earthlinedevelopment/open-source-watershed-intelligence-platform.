import test from "node:test";import assert from "node:assert/strict";
import {matchingElderDatasets,normalizeElderFeatures,readElderContext} from "./elder-source.mjs";
const d={id:"pilot",label:"Pilot",path:"data/elder-trees/v2/thailand.geojson",bbox:[101.42,14.34,101.44,14.355],coverage_complete:false};
const fc={type:"FeatureCollection",features:[
 {type:"Feature",geometry:{type:"Point",coordinates:[101.43,14.35]},properties:{record_class:"VERIFIED_ELDER_TREE"}},
 {type:"Feature",geometry:{type:"Point",coordinates:[101.431,14.351]},properties:{record_class:"CURRENT_ELDER_CANDIDATE",elder_tree_confidence_pct:94}},
 {type:"Feature",geometry:{type:"Point",coordinates:[101.432,14.352]},properties:{record_class:"CURRENT_ELDER_CANDIDATE",elder_cohort:"FUTURE_ELDER_CANDIDATE"}},
 {type:"Feature",geometry:{type:"Point",coordinates:[-72,44]},properties:{record_class:"VERIFIED_ELDER_TREE"}}
]};
test("does not claim Arizona crosshair has no Elders when pilot is elsewhere",()=>{
 assert.deepEqual(matchingElderDatasets({datasets:[d]},{lat:34.21568,lon:-111.93066}),[]);
});
test("property datasets exclude regional-only maps",()=>{
 assert.deepEqual(matchingElderDatasets({datasets:[{...d,property_eligible:false}]},{lat:14.35,lon:101.43,kind:"property"}),[]);
});
test("verified, modeled and future Elders are kept scientifically separate",()=>{
 const a=normalizeElderFeatures(fc,d);assert.equal(a.length,2);
 assert.equal(a[0].classification,"verified");assert.equal(a[1].classification,"candidate");
 assert.equal(a[1].confidence,94);assert.equal(a[0].confidence,null);
});
test("out-of-coverage site says unknown, never no trees",async()=>{
 const fetcher=async()=>({ok:true,json:async()=>({datasets:[d]})});
 const x=await readElderContext({lat:34.215,lon:-111.930,fetcher});
 assert.equal(x.status,"unavailable");assert.match(x.reason,/absence cannot be inferred/);
});
test("partial pilot remains preliminary and no census asserted",async()=>{
 const fetcher=async url=>({ok:true,json:async()=>url.includes("manifest")?{datasets:[d],version:"17118",science_baseline:"17118"}:fc});
 const r=await readElderContext({lat:14.35,lon:101.43,fetcher});
 assert.equal(r.status,"preliminary");assert.equal(r.trees.length,2);
 assert.equal(r.coverageComplete,false);assert.match(r.reason,/not a census/);
});
test("failed dataset and abort fail closed",async()=>{
 const manifest=async()=>({ok:true,json:async()=>({datasets:[d]})});
 const x=await readElderContext({lat:14.35,lon:101.43,fetcher:async url=>url.includes("manifest")?manifest():{ok:false,status:503}});
 assert.equal(x.status,"unavailable");assert.equal(x.trees.length,0);
 const ctl=new AbortController();ctl.abort();
 const y=await readElderContext({lat:14.35,lon:101.43,signal:ctl.signal,fetcher:manifest});
 assert.equal(y.status,"unavailable");
});
