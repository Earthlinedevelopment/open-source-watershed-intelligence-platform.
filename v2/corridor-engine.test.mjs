import test from "node:test";
import assert from "node:assert/strict";
import {publishCorridors,distanceMetres,V2_VALIDATION_LIMITS} from "./corridor-engine.mjs";
import {LAYERS} from "./global-core.mjs";
const source={status:"available",source:"TEST FIXTURE ONLY",version:"1",license:"TEST FIXTURE"};
const datasets=Object.fromEntries(LAYERS.map(k=>[k,{...source}]));
const keys=V2_VALIDATION_LIMITS.requiredMasks;
const goodMasks=()=>Object.fromEntries(keys.map(k=>[k,{...source,bufferMetres:2,polygons:[]}]));
const samples=(lat,lon,elev=100)=>[
 {lon,lat,elevationM:elev},
 {lon:lon+0.000015,lat,elevationM:elev},
 {lon:lon+0.00003,lat,elevationM:elev}
];
const candidate=(lat=0,lon=0)=>({id:"A",profile:{...source},samples:samples(lat,lon)});
const request=(lat=0,lon=0)=>({location:{lat,lon},datasets,masks:goodMasks(),
 candidates:[candidate(lat,lon)],maskBufferMetres:2});
const square=(lon,lat,offset=0.00001)=>{
 const ring=[[lon-offset,lat-offset],[lon+offset,lat-offset],
   [lon+offset,lat+offset],[lon-offset,lat+offset],[lon-offset,lat-offset]];
 return {type:"Polygon",coordinates:[ring]};
};
test("geodesic distance: equator and antimeridian",()=>{
 assert.ok(Math.abs(distanceMetres([0,0],[1,0])-111195)<10);
 assert.ok(distanceMetres([179.999,0],[-179.999,0])<250);
});
test("one country-independent model across representative global locations",()=>{
 const locations=[
 ["US Vermont",43.61,-72.97],["US Arizona",34.21,-111.94],
 ["Canada",49.25,-123.1],["Mexico",19.43,-99.13],["Brazil",-23.55,-46.63],
 ["Colombia",4.71,-74.07],["Peru",-12.05,-77.04],["Chile",-33.45,-70.66],
 ["UK",51.51,-0.13],["France",48.86,2.35],["Germany",52.52,13.4],
 ["Iceland",64.15,-21.94],["Switzerland",46.95,7.45],["Netherlands",52.37,4.9],
 ["Spain",40.42,-3.7],["Morocco",33.97,-6.85],["Kenya",-1.29,36.82],
 ["Nigeria",6.52,3.38],["South Africa",-33.92,18.42],
 ["Egypt",30.05,31.24],["India",28.61,77.21],["Pakistan",33.69,73.06],
 ["Nepal",27.72,85.32],["Thailand",18.79,98.99],["Vietnam",10.05,105.75],
 ["Laos",17.97,102.63],["Cambodia",11.56,104.93],["Myanmar",16.84,96.17],
 ["Indonesia",-6.21,106.85],["Philippines",14.6,120.98],
 ["Japan",35.68,139.69],["China",39.9,116.41],["Mongolia",47.92,106.92],
 ["Australia",-33.87,151.21],["New Zealand",-41.29,174.78],
 ["Fiji",-18.14,178.42],["Samoa",-13.83,-171.77],
 ["Turkey",41.01,28.98],["UAE",25.2,55.27],["Saudi Arabia",24.71,46.68],
 ["Russia",55.75,37.62],["South Korea",37.56,126.98],["Antarctica",-77,166],
 ["Pacific west",0,179.5],["Pacific east",0,-179.5],["Equator",0,0]
 ];
 for(const [name,lat,lon] of locations){
   const r=request(lat,lon);
   assert.equal(publishCorridors(r).publish,true,name);
   assert.equal(publishCorridors({...r,datasets:{...datasets,aquifer:{status:"missing"}}}).publish,false,name);
 }
});
test("blocked polygons across every exclusion type",()=>{
 for(const category of keys){
   const r=request();
   r.masks[category].polygons=[square(0.000015,0)];
   const result=publishCorridors(r);
   assert.equal(result.publish,false,category);
   assert.match(result.reason,new RegExp(category));
 }
});
test("boundary touches fail closed",()=>{
 const r=request();
 r.masks.water.polygons=[square(0.00002,0.00001,0.00001)];
 assert.equal(publishCorridors(r).publish,false);
});
test("all exclusion categories required, even when no features exist",()=>{
 const r=request();delete r.masks.roads;
 assert.equal(publishCorridors(r).publish,false);
});
test("mask buffering and provenance must be verified",()=>{
 const r=request();
 assert.equal(publishCorridors({...r,maskBufferMetres:0}).publish,false);
 r.masks.water.bufferMetres=0;
 assert.equal(publishCorridors(r).publish,false);
 r.masks.water.bufferMetres=2;
 delete r.masks.water.license;
 assert.equal(publishCorridors(r).publish,false);
});
test("must have a dense local slope profile, not only average slope",()=>{
 const r=request();r.candidates[0].samples[1].elevationM=100.10;
 assert.equal(publishCorridors(r).publish,false);
 const s=request();s.candidates[0].samples[1].lon=0.0002;
 assert.equal(publishCorridors(s).publish,false);
});
test("flat slopes accepted; no zero length or missing readings",()=>{
 assert.equal(publishCorridors(request()).publish,true);
 const r=request();r.candidates[0].samples[1].lon=0;
 assert.equal(publishCorridors(r).publish,false);
 const n=request();n.candidates[0].samples[1].elevationM=NaN;
 assert.equal(publishCorridors(n).publish,false);
});
test("never publish a partial batch of corridors",()=>{
 const r=request();r.candidates.push(candidate());
 r.candidates[1].samples[1].elevationM=120;
 const result=publishCorridors(r);
 assert.equal(result.publish,false);
 assert.deepEqual(result.corridors,[]);
});
test("invalid locations and insufficient coverage fail closed",()=>{
 const r=request();r.location={lat:95,lon:0};
 assert.equal(publishCorridors(r).publish,false);
 const p=request();delete p.datasets.flow;
 assert.equal(publishCorridors(p).publish,false);
});
