import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const places=JSON.parse(readFileSync('data/jurisdiction/massachusetts-places-2025.json','utf8'));
assert.equal(places.scope,'Massachusetts');
assert.equal(places.places.length,248);
const c={window:{},fetch:async()=>({ok:true,json:async()=>places})};
vm.createContext(c);
vm.runInContext(readFileSync('earthline-ma-search-20261205.js','utf8'),c);
const ma=c.window.EARTHLINE_MA_SEARCH_20261205;
for(const q of ['Haverhill, Massachusetts','Haverhill, MA','Haverhill MA','Haverhill, Massachusetts, USA']){
  const r=ma.parse(q);assert(r&&!r.isAddress,q);
  const loc=await ma.resolve(r);
  assert(loc&&loc.name==='Haverhill'&&loc.placeType==='place',q);
  assert(Math.abs(loc.lat-42.782945)<0.0001&&Math.abs(loc.lng+71.087436)<0.0001,q);
}
for(const q of ['Boston, MA','Worcester, Massachusetts','Springfield, MA','Lowell, MA','Cambridge, MA','Pittsfield, MA','Salem, MA','Quincy, MA']){
  const p=ma.parse(q);assert(p,q);
  const loc=await ma.resolve(p);assert(loc?.placeType==='place'&&loc.fullName.endsWith('Massachusetts, USA'),q);
}
assert.equal(ma.parse('Haverhill, New Hampshire'),null);
assert.equal(ma.parse('4 Summer Street, New York, NY'),null);
assert.equal(await ma.resolve(ma.parse('There Is No Such City, Massachusetts')),null);
const p=ma.parse('4 Summer Street, Haverhill, Massachusetts, USA');
assert(p?.isAddress);
const point=(address,attrs={})=>({
  address,score:100,location:{x:-71.07680865148,y:42.778116703399},
  attributes:{Match_addr:address,City:'HAVERHILL',Region:'MA',MUNICIPALITY:'HAVERHILL',
    MASTER_ADDRESS_ID:'2233789',Addr_type:'PointAddress',...attrs}
});
assert(ma.verifiedAddress(p,point('4 SUMMER STREET, HAVERHILL, MA, 01830')));
assert(!ma.verifiedAddress(p,point('5 SUMMER STREET, HAVERHILL, MA, 01830')));
assert(!ma.verifiedAddress(p,point('4 SUMMER STREET, SALEM, MA, 01970')));
assert(!ma.verifiedAddress(p,point('4 SUMMER STREET, HAVERHILL, NH, 03765')));
assert(!ma.verifiedAddress(p,point('4 SUMMER STREET, HAVERHILL, MA, 01830',{Addr_type:'StreetAddress'})));
assert(!ma.verifiedAddress(p,point('4 SUMMER STREET, HAVERHILL, MA, 01830',{MASTER_ADDRESS_ID:''})));
assert(!ma.verifiedAddress(p,{...point('4 SUMMER STREET, HAVERHILL, MA, 01830'),score:97.1}));

const html=readFileSync('index.html','utf8');
assert(html.includes('const maRequest20261205='));
assert(html.includes('earthline-ma-search-20261205.js?v=20261205'));
console.log('MA OFFICIAL CENSUS CITY/ADDRESS SAFETY UNIT PASS',{places:places.places.length,Haverhill:[42.782945,-71.087436]});
