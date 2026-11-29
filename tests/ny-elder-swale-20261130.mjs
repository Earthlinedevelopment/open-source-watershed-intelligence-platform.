import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';

const require=createRequire(import.meta.url);
const engine=require('../earthline-property-swales.js');
assert.equal(engine.LIMITS.slopeMaxPct,4,'approved 4% slope ceiling unchanged');
assert.equal(engine.LIMITS.spacingMinM,7.62,'conservative 25 ft spacing remains approved');
assert.equal(engine.LIMITS.gapSamplesAllowed,0,'excluded cells cannot be bridged');
const w=64,h=40,cellM=2,n=w*h;
const elev=new Float32Array(n),forest=new Uint8Array(n),built=new Uint8Array(n),water=new Uint8Array(n);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const i=y*w+x;
 elev[i]=100+x*0.020+y*0.050;  // 2.69% slope, eligible site
 if(x>=21&&x<=23)forest[i]=1;   // narrow closed-canopy strip in the middle
 if(x===36||x===37)built[i]=1;   // verified built exclusion
 if(x===48||x===49)water[i]=1;   // mapped water exclusion
}
const deg=cellM/111320;
const input={
 grid:{w,h,cellM,elev,bbox:[0,0,w*deg,h*deg]},
 inside:new Uint8Array(n).fill(1),
 exclusions:{status:'features-found',sourceTier:'authoritative-local',built,water},
 landcover:forest,soilGroup:'A',elevationSource:'synthetic-plane-20261130',
 channelThresholdCells:999999
};
const out=engine.run(input);
assert.ok(out.swales.length>0,'synthetic eligible open terrain still produces legitimate swales');
let vertices=0;
for(const f of out.swales){
 const cs=f.geometry.coordinates;
 assert.ok(cs.length>=2);
 for(const [lon,lat] of cs){
  const x=Math.round(lon/deg-0.5),y=Math.round((h*deg-lat)/deg-0.5);
  const xx=Math.max(0,Math.min(w-1,x)),yy=Math.max(0,Math.min(h-1,y));
  const i=yy*w+xx;
  assert.equal(forest[i],0,'no approved corridor may touch intact closed canopy');
  assert.equal(built[i],0,'no corridor may touch built cells');
  assert.equal(water[i],0,'no corridor may touch water cells');
  vertices++;
 }
 assert.ok(f.properties.mean_slope_pct<=4,'mean slope <=4%');
 assert.ok(f.properties.max_5pt_median_slope_pct<=4,'sustained slope <=4%');
}
assert.ok(vertices>0);
const steep=structuredClone(input);
steep.grid={...input.grid,elev:Float32Array.from(input.grid.elev)};
for(let y=0;y<h;y++)for(let x=25;x<=28;x++)steep.grid.elev[y*w+x]+=1.3;
const steepOut=engine.run(steep);
for(const f of steepOut.swales){
 assert.ok(f.properties.max_5pt_median_slope_pct<=4,'steep spike must never pass 4% threshold');
}

const src=readFileSync('earthline-elder-restored-17097.js','utf8');
assert.match(src,/m\.on\('click',LAYER,e=>\{const f=e\?\.features\?\.\[0\];if\(f\)openElderPopup20261130\(f,m\);\}\)/);
assert.match(src,/installElderPopupCapture20261130\(m\)/);
const a=src.indexOf('  /* 2026-11-30: one Popup body');
const b=src.indexOf('  function publishMap(features){',a);
assert.ok(a>=0&&b>a,'popup owner and capture helper exist');
const fragment=src.slice(a,b);
let handler=null,handlers=0,opened=[],prevented=0,stopped=0;
const Popup=class{
 constructor(){this.element={style:{}};}
 setLngLat(coords){this.coords=coords;return this;}
 setHTML(body){this.body=body;return this;}
 addTo(m){opened.push({coords:this.coords,body:this.body,map:m});return this;}
 getElement(){return this.element;}
};
const mapObj={
 getContainer(){return {getBoundingClientRect:()=>({left:100,top:60,width:700,height:500})}},
 getLayer:()=>({id:'elder'}),getZoom:()=>16,project:()=>({x:120,y:150})
};
const tree={geometry:{coordinates:[-75.76996,42.78781]},properties:{record_class:'ELDER_TREE_CANDIDATE',height_m:12.5,source_name:'Synthetic candidate'}};
const context={
 LAYER:'earthline-elder-tree-points-17097',
 state:{active:[tree]},
 map:()=>mapObj,
 window:{mapboxgl:{Popup}},
 document:{addEventListener:(name,fn,capture)=>{if(name==='click'){assert.equal(capture,true);handler=fn;handlers++}}},
 esc:v=>String(v),isVerified:()=>false,elderConfidence:()=>45,classify:()=> 'MODELED CANDIDATE',
 Number,Date,WeakSet
};
const api=runInNewContext(fragment+';({install:installElderPopupCapture20261130,open:openElderPopup20261130})',context);
assert.equal(api.install(mapObj),true);
assert.equal(api.install(mapObj),false,'one owner per map; no duplicate listeners');
assert.equal(handlers,1);
const target={closest:()=>null};
handler({clientX:220,clientY:210,target,preventDefault:()=>prevented++,stopImmediatePropagation:()=>stopped++});
assert.equal(opened.length,1,'tree click over another map overlay opens evidence');
assert.match(opened[0].body,/MODEL(?:ED)? CANDIDATE|Elder Tree Confidence/);
assert.equal(prevented,1);assert.equal(stopped,1);
handler({clientX:450,clientY:400,target});
assert.equal(opened.length,1,'background click does not misfire Elder popup');
handler({clientX:220,clientY:210,target:{closest:()=>({id:'toolbar'})}});
assert.equal(opened.length,1,'map controls retain their own clicks');

console.log('EARTHLINE_NY_ELDER_SWALE_PASS '+JSON.stringify({swales:out.swales.length,vertices,elderPopup:opened.length}));
