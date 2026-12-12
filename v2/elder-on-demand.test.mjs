import test from "node:test";import assert from "node:assert/strict";
import {elderPropertyBounds,screenElderCandidates,detectElderPotentials,ELDER_MODEL} from "./elder-on-demand.mjs";
test("worldwide locations are not limited to pilot polygons",()=>{
 for(const [lat,lon] of [[34.21568,-111.93066],[18.79,98.99],[10.05,105.75],[43.6,-72.9],[-33.86,151.2]]){
  const b=elderPropertyBounds(lat,lon);
  assert.ok(b[0]<lon&&lon<b[2]&&b[1]<lat&&lat<b[3]);
 }
});
test("source score is retained and structural size and spacing metrics exposed",()=>{
 const feature=(lon,height,crown,cohort="CURRENT_ELDER_CANDIDATE")=>({
  geometry:{type:"Point",coordinates:[lon,34.2]},properties:{
   source_class:"MODELED_CHMV2",elder_cohort:cohort,height_m:height,
   crown_area_proxy_m2:crown,emergent_height_m:8,
   open_context_fraction:.6,elder_tree_confidence_pct:79,quadkey:"023123"
  }
 });
 const o=screenElderCandidates({features:[feature(-111.93,28,314),feature(-111.9297,23,80),feature(-111.929,12,20,"FUTURE_ELDER_CANDIDATE")],earthline:{candidate_pool_count:152}});
 assert.equal(o.displayCount,2);assert.equal(o.candidatePoolCount,152);
 assert.ok(o.trees[0].crownDiameterProxyM>19);
 assert.ok(o.trees[0].nearestDisplayedSpacingM>10);
 assert.equal(o.trees[0].confidence,79);
 assert.match(o.reason,/not a tree census/);
});
test("invalid records and future candidates are excluded",()=>{
 const r=screenElderCandidates({features:[{geometry:{type:"Point",coordinates:[0,0]},properties:{source_class:"MODELED_CHMV2",height_m:12,elder_cohort:"FUTURE_ELDER_CANDIDATE"}}]});
 assert.equal(r.displayCount,0);
});
test("asynchronous worker messages resolve candidate pools without fake age verification",async()=>{
 const worker={terminate(){},postMessage(message){this.onmessage({data:{id:message.id,ok:true,result:{features:[],earthline:{candidate_pool_count:7}}}});}};
 const result=await detectElderPotentials({lat:34.2,lon:-111.9,workerFactory:()=>worker});
 assert.equal(result.status,"preliminary");assert.equal(result.candidatePoolCount,7);
 assert.equal(result.displayCount,0);assert.notEqual(result.status,"verified");
});
test("source error and cancellation fail closed",async()=>{
 const worker={terminate(){},postMessage(message){this.onmessage({data:{id:message.id,ok:false,error:"source blocked"}});}};
 assert.equal((await detectElderPotentials({lat:34.2,lon:-111.9,workerFactory:()=>worker})).status,"unavailable");
 const controller=new AbortController();controller.abort();
 assert.equal((await detectElderPotentials({lat:34.2,lon:-111.9,workerFactory:()=>worker,signal:controller.signal})).status,"unavailable");
});
test("source research weights and spacing retained",()=>{
 assert.equal(ELDER_MODEL.heightWeight+ELDER_MODEL.prominenceWeight+ELDER_MODEL.openContextWeight,1);
 assert.equal(ELDER_MODEL.refinedMinimumSpacingM,10);
 assert.equal(ELDER_MODEL.currentCandidatePriorPerCanopyHa,15);
});

test("reused CHMv2 worker does not publish a previous selection's late response",async()=>{
 const messages=[],worker={terminated:0,terminate(){this.terminated++},
  postMessage(m){messages.push(m);}
 };
 const workerFactory=()=>worker;
 const firstAbort=new AbortController();
 const first=detectElderPotentials({
  lat:34.2,lon:-111.9,requestId:"first",signal:firstAbort.signal,reuseWorker:true,workerFactory
 });
 firstAbort.abort();
 assert.equal((await first).status,"unavailable");
 const second=detectElderPotentials({
  lat:18.79,lon:98.99,requestId:"second",reuseWorker:true,workerFactory
 });
 worker.onmessage({data:{id:"first",ok:true,result:{features:[],earthline:{candidate_pool_count:400}}}});
 worker.onmessage({data:{id:"second",ok:true,result:{features:[],earthline:{candidate_pool_count:3}}}});
 const result=await second;
 assert.equal(result.status,"preliminary");
 assert.equal(result.candidatePoolCount,3);
 assert.equal(worker.terminated,0);
 assert.deepEqual(messages.map(m=>m.id),["first","second"]);
});
