import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

let assertions=0;
for(const path of ['index.html','v2/index.html']){
 const html=readFileSync(path,'utf8');
 const start=html.indexOf('  function regionalCorridorDistance20261230(');
 const finish=html.indexOf('  async function makeSwales(',start);
 assert.ok(start>=0&&finish>start);
 const grid=html.match(/  function llGrid\(hy,ll\)\{[\s\S]*?\n  \}/)[0];
 const {sample,length}=Function(grid+html.slice(start,finish)+'\nreturn {sample:regionalCorridor20261230,length:regionalCorridorLength20261230};')();
 const check=(v,m)=>{assert.ok(v,m);assertions++};
 for(let round=0;round<7;round++){
  for(const lat of [0,20,42,55,68,-35,-55]){
   const hy={bounds:[-104,lat,-100,lat+3],w:17,h:13,
    slope:new Float64Array(17*13).fill(4),acc:new Float64Array(17*13).fill(1),
    validityMask16584:new Uint8Array(17*13).fill(1)};
   const line=[[-104,lat+1.4],[-102,lat+1.4],[-100,lat+1.6]];
   const s=sample(hy,line,99,.05);
   check(s&&s.slope===4,'exactly 4% remains eligible');
   check(length(s.segment)>1&&length(s.segment)<=4000,'physical length, independent of latitude');
   hy.slope.fill(4.00001);
   check(sample(hy,line,99,.05)===null,'slope above 4% fails closed');
   hy.slope.fill(1);hy.acc.fill(100);
   check(sample(hy,line,99,.05)===null,'channels excluded');
   hy.acc.fill(1);hy.validityMask16584.fill(0);
   check(sample(hy,line,99,.05)===null,'invalid land excluded');
   hy.validityMask16584.fill(1);hy.slope.fill(NaN);
   check(sample(hy,line,99,.05)===null,'unknown slope excluded');
   hy.slope.fill(9);
   for(let y=0;y<hy.h;y++)hy.slope[y*hy.w+8]=2;
   const isolated=sample(hy,line,99,.05);
   check(isolated&&isolated.slope===2,'find isolated eligible terrain without averaging steep cells');
   check(isolated.segment.every(p=>Math.round((p[0]+104)/4*16)===8),'published path stays within qualifying DEM cell');
   check(length(isolated.segment)<=4000,'isolated segment length cap');
   hy.slope.fill(0);check(sample(hy,line,99,.05)===null,'flat terrain not treated as sloped opportunity');
  }
 }
}
console.log('Regional physical corridor and slope fixtures passed: '+assertions+' assertions');
