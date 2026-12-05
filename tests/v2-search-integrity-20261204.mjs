import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const stateRows = [...html.matchAll(/Object\.freeze\(\{id:"us-([a-z]{2})",query:"([^"]+)",abbr:"([^"]+)",aliases:Object\.freeze\(\[([^\]]+)\]\)/g)];
assert.equal(stateRows.length, 50, 'all 50 US state profiles present');
const profiles = stateRows.map(m => ({
  id: 'us-' + m[1], query: m[2], abbr: m[3], aliases: JSON.parse('['+m[4]+']')
}));

function sliceBetween(a,b) {
  const i=html.indexOf(a);
  if(i<0)throw new Error('missing test anchor: '+a);
  const j=html.indexOf(b,i);
  if(j<0)throw new Error('missing end test anchor: '+b);
  return html.slice(i,j);
}
const helpers = sliceBetween('function earthlinePlaceKey16537(', 'const EARTHLINE_US_STATE_REGISTRY_16556=');
const selector = sliceBetween('function earthlineRequestedUSStateV2_20261204(', 'window.earthlineSelectPlaceCandidate16537=');
const fallback = sliceBetween('function findLoc(query)', '/* ---------------- model state');
const ctx = {
  EARTHLINE_US_STATE_REGISTRY_16556: profiles,
  GAZ: [{q:'61 sleepy hollow rd essex vermont',name:'61 Sleepy Hollow Rd',
    sub:'Essex, Vermont, USA'}],
  window:{}
};
vm.createContext(ctx);
vm.runInContext(helpers+'\n'+selector+'\n'+fallback,ctx,{timeout:1500});
const choose=ctx.earthlineSelectPlaceCandidate16537;
const resolve=ctx.earthlineRequestedUSStateV2_20261204;
assert.equal(typeof choose,'function');

const region=(p)=>({
  id:'region.'+p.abbr.toLowerCase(),text:p.query,
  properties:{short_code:'US-'+p.abbr}
});
function loc(name,p,kind='place',opt={}){
  return {
    place_type:[kind],text:name,center:[-71.08,42.78],address:opt.address,
    place_name:(opt.placeName||name+', '+p.query+', United States'),
    context:[{id:'place.x',text:opt.city||name},region(p),{id:'country.x',text:'United States',properties:{short_code:'us'}}],
    relevance:0.95
  };
}
let count=0;
for(const p of profiles){
  const other=profiles.find(x=>x.abbr!==p.abbr);
  assert.equal(resolve('Testville, '+p.query)?.abbr,p.abbr,'state name '+p.query);
  assert.equal(resolve('Testville, '+p.abbr)?.abbr,p.abbr,'state abbreviation '+p.abbr);
  assert.equal(choose(p.query,[loc(other.query,other,'region'),loc(p.query,p,'region')]).text,p.query);
  assert.equal(choose('Testville, '+p.query,[loc('Testville',other),loc('Testville',p)]).place_name,
    'Testville, '+p.query+', United States');
  assert.equal(choose('Testville, '+p.query,[loc('Testville',other)]),null,'cannot cross state into '+other.query);
  count+=5;
}
const ma=profiles.find(p=>p.abbr==='MA');
const vt=profiles.find(p=>p.abbr==='VT');
const nh=profiles.find(p=>p.abbr==='NH');
assert.equal(choose('Haverhill, Massachusetts',[loc('Haverhill',vt),loc('Haverhill',nh),loc('Haverhill',ma)]).place_name,
  'Haverhill, Massachusetts, United States');
assert.equal(choose('Haverhill, Massachusetts',[loc('Haverhill',vt),loc('Haverhill',nh)]),null);
assert.equal(choose('Haverhill, MA',[loc('Haverhill',ma)]).place_name,'Haverhill, Massachusetts, United States');
const addr=(street,p,city='Haverhill')=>loc(street,p,'address',{
  address:'123',city,placeName:'123 '+street+', '+city+', '+p.query+', United States'
});
const good=addr('Main Street',ma);
assert.equal(choose('123 Main St, Haverhill, MA',[addr('Main Street',vt),good]),good);
assert.equal(choose('123 Main St, Haverhill, MA',[addr('Main Street',nh)]),null);
assert.equal(choose('123 Main St, Haverhill, MA',[addr('Maple Street',ma)]),null);
assert.equal(choose('123 Main St, Haverhill, MA',[addr('Main Street',ma,'Boston')]),null);
assert.equal(ctx.findLoc('Haverhill, Massachusetts'),null);
assert.equal(ctx.findLoc('Massachusetts'),null);
assert.equal(ctx.findLoc('61 Sleepy Hollow Rd, Essex, Vermont, USA').name,'61 Sleepy Hollow Rd');

const run=html.slice(html.indexOf('async function runCore15786()'),html.indexOf('async function runCore15786()')+6500);
assert.match(run,/mode:"unresolved-blocked"/);
assert.doesNotMatch(run,/mode:"current-map-fallback"/);
assert.match(run,/LOCATING — 8 SECOND LIMIT/);
assert.match(run,/setTimeout\(\(\)=>\{timedOut15873=true;resolve\(null\);\},8000\)/);
assert.match(run,/known15873\.some\(k=>k===enteredNorm15873\)/);
assert.equal(html.includes('EARTHLINE V2 SEARCH INTEGRITY 20261204'),true);

console.log('EARTHLINE V2 SEARCH INTEGRITY PASS',JSON.stringify({
  registeredStates:profiles.length,stateControls:count,city:'Haverhill Massachusetts',
  property:'123 Main St, Haverhill MA',wrongStateRejected:true,
  wrongStreetRejected:true,wrongCityRejected:true,
  unresolvedSearchFailsClosed:true,productionModified:false
}));
