import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const dataset=JSON.parse(readFileSync('data/jurisdiction/us-places-2025.json','utf8'));
let count=0;
const context={window:{},fetch:async url=>{assert.equal(url,'data/jurisdiction/us-places-2025.json');count++;return {ok:true,json:async()=>dataset}}};
vm.runInNewContext(readFileSync('earthline-us-search-20261205.js','utf8'),context,{filename:'earthline-us-search-20261205.js'});
const api=context.window.EARTHLINE_US_SEARCH_20261205;
assert.ok(api);
const cases=[['Phoenix, AZ','AZ'],['Phoenix, Arizona','AZ'],['Tucson, Arizona, USA','AZ'],['Haverhill, Massachusetts','MA'],['Burlington, Vermont','VT'],['Des Moines, Iowa','IA'],['Little Rock, AR','AR'],['Albany, New York','NY'],['Austin Texas','TX'],['Miami, Florida','FL']];
for(const [term,expected] of cases){
 const parsed=api.parse(term);assert.ok(parsed,'parse '+term);
 const loc=await api.resolve(parsed);
 assert.ok(loc,'resolve '+term);
 assert.equal(loc.stateCode,expected,term);
 assert.equal(loc.placeType,'place');
 assert.equal(loc.regionalMode,true);
 assert.match(loc.sourceEvidence,/not a street address/);
}
for(const term of ['123 Main Street, Phoenix, Arizona','02138','42.78737, -75.77471','Boston, Massachusetts 02110','Fakezzville, AZ']){
 const p=api.parse(term);const loc=p?await api.resolve(p):null;assert.equal(loc,null,'no invented address/unknown: '+term);
}
assert.equal(count,1,'load static Gazetteer once');
console.log('PASS free US search exact city/state cases, rejected address guesses, cached one index request');
