import test from "node:test";
import assert from "node:assert/strict";
import {inspectSwaleShape,validateElderTrees,createRunCoordinator} from "./release-gates.mjs";
const p=(lon,lat=0)=>[lon,lat];
const source={status:"verified",source:"field survey",version:"2026-12",license:"CC BY 4.0",
 method:"field_observation",observedAt:"2026-12-01"};
const tree=(id="tree-1")=>({id,elderStatus:"verified",qualification:"field-confirmed mature veteran tree",
 position:{lat:43.6,lon:-72.9,uncertaintyMetres:2},evidence:{...source}});
test("smooth, meaningful contour-following corridor is accepted",()=>{
 const r=inspectSwaleShape([p(0),p(0.00005),p(0.0001),p(0.00015)]);
 assert.equal(r.pass,true);assert.ok(r.lengthMetres>5);
});
test("worm-like closed loop is rejected before rendering",()=>{
 const r=inspectSwaleShape([p(0,0),p(0.0001,0),p(0.0001,0.0001),p(0,0.0001),p(0,0)]);
 assert.equal(r.pass,false);assert.ok(r.problems.includes("worm_or_loop_shape"));
});
test("tiny artifacts and vertex reversals are rejected",()=>{
 assert.equal(inspectSwaleShape([p(0),p(0.000001)]).pass,false);
 assert.equal(inspectSwaleShape([p(0),p(0.0001),p(0.000002)]).pass,false);
});
test("elder trees require verified observations, classification and uncertainty",()=>{
 assert.equal(validateElderTrees([tree()]).pass,true);
 const inferred=tree();inferred.evidence.method="canopy_assumption";
 assert.equal(validateElderTrees([inferred]).pass,false);
 const unknown=tree();delete unknown.position.uncertaintyMetres;
 assert.equal(validateElderTrees([unknown]).pass,false);
 const generic=tree();generic.elderStatus="candidate";
 assert.equal(validateElderTrees([generic]).pass,false);
});
test("duplicate elders do not become two published markers",()=>{
 const r=validateElderTrees([tree(),tree()]);
 assert.equal(r.pass,false);assert.equal(r.trees.length,1);
});
test("old Regional and Property analysis cannot publish over current run",()=>{
 const c=createRunCoordinator();
 const a=c.begin({runId:"property-1",selectionId:"parcel"});
 const b=c.begin({runId:"regional-2",selectionId:"basin"});
 assert.equal(c.publish(a,{runId:"property-1",selectionId:"parcel"}),false);
 assert.equal(c.publish(b,{runId:"regional-2",selectionId:"basin"}),true);
 c.invalidate();assert.equal(c.current(),null);
});
test("same run identifier in a new generation cannot override the newer run",()=>{
 const c=createRunCoordinator();
 const a=c.begin({runId:"r",selectionId:"site"});
 const b=c.begin({runId:"r",selectionId:"site"});
 assert.equal(c.publish(a,{runId:"r",selectionId:"site"}),false);
 assert.equal(c.publish(b,{runId:"r",selectionId:"site"}),true);
});
