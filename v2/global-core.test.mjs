import test from "node:test";
import assert from "node:assert/strict";
import {assessCoverage,validateSwales,LAYERS} from "./global-core.mjs";
const source={status:"available",source:"test fixture",license:"test fixture",version:"1"};
const complete=Object.fromEntries(LAYERS.map(x=>[x,source]));
const candidate=[{verified:true,coordinates:[[0,0],[0.01,0.01]]}];
test("all world quadrants and antimeridian accepted",()=>{
 for(const [lat,lon] of [[0,0],[85,179.99],[-85,-179.99],[25,-110],[-20,120]])
   assert.equal(assessCoverage({lat,lon},complete).status,"ready");
});
test("unverified aquifers cannot produce global ready",()=>{
 const r=assessCoverage({lat:15,lon:105},{...complete,aquifer:{status:"missing"}});
 assert.equal(r.status,"partial");assert.ok(r.missing.includes("aquifer"));
 assert.equal(validateSwales({coverage:r,slopePercent:1,corridors:candidate,exclusionCheck:true,landCheck:true,waterCheck:true}).publish,false);
});
test("range and slope gates",()=>{
 assert.throws(()=>assessCoverage({lat:91,lon:0},complete),RangeError);
 const c=assessCoverage({lat:0,lon:0},complete);
 for(const slopePercent of [4.01,10,-1,NaN])
  assert.equal(validateSwales({coverage:c,slopePercent,corridors:candidate,exclusionCheck:true,landCheck:true,waterCheck:true}).publish,false);
 assert.equal(validateSwales({coverage:c,slopePercent:0,corridors:candidate,exclusionCheck:true,landCheck:true,waterCheck:true}).publish,true);
 assert.equal(validateSwales({coverage:c,slopePercent:4,corridors:candidate,exclusionCheck:true,landCheck:true,waterCheck:true}).publish,true);
});
test("exclusions and bad geometry fail closed",()=>{
 const c=assessCoverage({lat:0,lon:0},complete);
 for(const exclusionCheck of [false,null,undefined])
  assert.equal(validateSwales({coverage:c,slopePercent:2,corridors:candidate,exclusionCheck,landCheck:true,waterCheck:true}).publish,false);
 assert.equal(validateSwales({coverage:c,slopePercent:2,corridors:[{verified:false,coordinates:[[0,0],[1,1]]}],exclusionCheck:true,landCheck:true,waterCheck:true}).publish,false);
});
