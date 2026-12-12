import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveGlobalSources,createCoverageRecord,GLOBAL_SOURCE_PRIORITIES} from '../v2/global-source-contract.mjs';
const verified=id=>createCoverageRecord('verified',id+': location-specific coverage confirmed');
function coverage(overrides={}){
 const result={};
 for(const candidates of Object.values(GLOBAL_SOURCE_PRIORITIES)) for(const id of candidates)
  result[id]=createCoverageRecord('outside-coverage','coverage not confirmed');
 return {...result,...overrides};
}
const locations=[
 {name:'Vermont',latitude:44,longitude:-73},
 {name:'Iowa',latitude:42,longitude:-93},
 {name:'Thailand',latitude:18.8,longitude:99},
 {name:'Vietnam',latitude:10,longitude:105.8},
 {name:'Laos',latitude:18,longitude:103},
 {name:'Netherlands',latitude:52,longitude:5},
 {name:'Peru',latitude:-12,longitude:-77}
];
test('same global plan independent of device, for representative locations',()=>{
 for(const place of locations){
  const args={...place,coverage:coverage({
   copernicus_glo30:verified('copernicus_glo30'),
   esa_worldcover_10m:verified('esa_worldcover_10m'),
   sentinel_2:verified('sentinel_2')})};
  const desktop=resolveGlobalSources(args),mobile=resolveGlobalSources(args);
  assert.deepEqual(desktop,mobile);
  assert.equal(desktop.layers.elevation.source,'copernicus_glo30');
  assert.equal(desktop.layers.hydrogeology.status,'unavailable');
  assert.equal(desktop.aquiferInterpretation,'GROUNDWATER_UNDETERMINED');
 }
});
test('local evidence overrides global only when proven for requested area',()=>{
 const x=resolveGlobalSources({latitude:16,longitude:100,coverage:coverage({
  local_verified_dem:verified('local_verified_dem'),
  copernicus_glo30:verified('copernicus_glo30'),
  local_verified_hydrogeology:verified('local_verified_hydrogeology')})});
 assert.equal(x.layers.elevation.source,'local_verified_dem');
 assert.equal(x.layers.hydrogeology.source,'local_verified_hydrogeology');
});
test('never promote an unverified aquifer or call missing evidence no groundwater',()=>{
 const x=resolveGlobalSources({latitude:10,longitude:106,coverage:coverage({
  usgs_principal_aquifers:createCoverageRecord('outside-coverage','outside verified coverage')})});
 assert.equal(x.layers.hydrogeology.status,'unavailable');
 assert.equal(x.aquiferInterpretation,'GROUNDWATER_UNDETERMINED');
});
test('reject alleged coverage without provenance or confirmation',()=>{
 assert.throws(()=>resolveGlobalSources({latitude:0,longitude:0,coverage:coverage({
  copernicus_glo30:{status:'verified',provenance:'name only'}})}),/SOURCE_PROVENANCE_REQUIRED/);
});
test('invalid location cannot silently select source',()=>{
 assert.throws(()=>resolveGlobalSources({latitude:91,longitude:0,coverage:{}}),/INVALID_COORDINATES/);
 assert.throws(()=>resolveGlobalSources({latitude:0,longitude:200,coverage:{}}),/INVALID_COORDINATES/);
});
test('selected plan is immutable',()=>{
 const x=resolveGlobalSources({latitude:0,longitude:0,coverage:coverage()});
 assert.throws(()=>{x.layers.elevation.status='verified';},TypeError);
});
