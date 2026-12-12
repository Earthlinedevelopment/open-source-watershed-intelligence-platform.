import test from "node:test";
import assert from "node:assert/strict";
import {terrariumElevation,terrainTileFor,sampleTerrainPoint,TERRAIN_PROVIDER} from "./terrain-source.mjs";
test("Terrarium numerical decoding including negative and fractional elevations",()=>{
 assert.equal(terrariumElevation(128,0,0),0);
 assert.equal(terrariumElevation(127,255,0),-1);
 assert.equal(terrariumElevation(128,0,128),0.5);
 assert.throws(()=>terrariumElevation(256,0,0),RangeError);
});
test("tile positions in different continents and correct antimeridian",()=>{
 for(const [lat,lon] of [[0,0],[18.79,98.99],[10.05,105.75],[-33.87,151.2],[45,-72],[-1.2,36.8],[64,-21],[0,179.999],[0,-179.999]]){
   const t=terrainTileFor(lat,lon,12);
   assert.ok(t.x>=0&&t.x<4096&&t.y>=0&&t.y<4096);
   assert.ok(t.pixelX>=0&&t.pixelX<=255&&t.pixelY>=0&&t.pixelY<=255);
   assert.match(t.url,/\/12\/\d+\/\d+\.png$/);
 }
 assert.equal(terrainTileFor(0,180).x,terrainTileFor(0,-180).x);
});
test("reject polar Web Mercator, invalid coordinates and excessive zoom",()=>{
 assert.throws(()=>terrainTileFor(87,0),RangeError);
 assert.throws(()=>terrainTileFor(-89,0),RangeError);
 assert.throws(()=>terrainTileFor(10,20,16),RangeError);
 assert.throws(()=>terrainTileFor(0,200),RangeError);
});
test("one point sample remains preliminary, never site-grade verified",async()=>{
 const r=await sampleTerrainPoint({lat:18.79,lon:98.99,loadPixel:async()=>[128,1,0]});
 assert.equal(r.status,"preliminary");
 assert.equal(r.elevationM,1);
 assert.equal(r.license,TERRAIN_PROVIDER.license);
 assert.notEqual(r.status,"verified");
});
test("tile network, decoding and CORS errors all fail closed",async()=>{
 for(const loader of [async()=>{throw Error("HTTP 503")},async()=>null,async()=>[300,0,0]]){
   const r=await sampleTerrainPoint({lat:0,lon:0,loadPixel:loader});
   assert.equal(r.status,"unavailable");
   assert.equal(r.elevationM,null);
 }
});
test("pending tile cannot overwrite selection after cancellation",async()=>{
 const controller=new AbortController();
 const r=await sampleTerrainPoint({lat:0,lon:0,signal:controller.signal,loadPixel:async()=>{
   controller.abort();return [128,0,0];
 }});
 assert.equal(r.status,"unavailable");assert.equal(r.elevationM,null);
});
