import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html=readFileSync('index.html','utf8');
const match=html.match(/  function analysisBounds\(loc\)\{([\s\S]*?)\n  \}\n  function chooseTileZoom\(/);
assert(match,'production analysisBounds() source must be uniquely extractable');
const fn=vm.runInNewContext('(function analysisBounds(loc){'+match[1]+'\n})',{
  n:(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback,
  Math
});
const toKm=b=>({w:(b[2]-b[0])*111.32*Math.cos((b[1]+b[3])*Math.PI/360),h:(b[3]-b[1])*111.32});
const town=fn({name:'Haverhill',lat:42.776,lng:-71.078,placeType:'place',countryCode:'us'});
const km=toKm(town);
assert(Math.abs(km.w-70)<.2&&Math.abs(km.h-70)<.2,'town context must be about 70km square: '+JSON.stringify(km));
assert(Math.abs((town[0]+town[2])/2+71.078)<1e-8,'town must remain centered on verified longitude');
assert(Math.abs((town[1]+town[3])/2-42.776)<1e-8,'town must remain centered on verified latitude');
for(const type of ['locality','city','municipality']){
 const b=fn({lat:42.776,lng:-71.078,placeType:type}),k=toKm(b);
 assert(Math.abs(k.w-70)<.2&&Math.abs(k.h-70)<.2,type+' must use same town policy');
}
const state=fn({lat:42.3,lng:-71.1,placeType:'region',analysisBBox:true,bbox:[-73.5,41.1,-69.9,42.9]});
assert.deepEqual(Array.from(state),[-73.5,41.1,-69.9,42.9],'state/regional declared bounds unchanged');
const focus=fn({lat:42.776,lng:-71.078,placeType:'focus',focusMode:true,analysisBBox:true,bbox:[-71.09,42.76,-71.06,42.79]});
assert.deepEqual(Array.from(focus),[-71.09,42.76,-71.06,42.79],'focus bounds unchanged');
const country=fn({lat:17.4,lng:102.1,placeType:'country',analysisBBox:true,bbox:[100,13,106,21]});
assert.deepEqual(Array.from(country),[100,13,106,21],'atomic country bounds unchanged');
console.log('PASS town Regional ~70km; unchanged center, state, focus, country');
