import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Verify the ONLY active Property owner inside production HTML, not the unused
// earthline-property-swales.js module that the public page never loads.
const html=readFileSync('index.html','utf8');
assert.match(html,/prescribeSwales=prescribeSwales15778;/,'authoritative inline prescriber retained');
assert.match(html,/const thr=streamThreshold\(\),chanThr=thr\*3\.2,maxS=isRegionalTile15769\?33:4;/,'Property slope <=4%; unchanged regional tile owner');
assert.match(html,/const TARGET_M=7\.620, MIN_M=6\.096, MAX_M=7\.620;/,'20-25 foot density inside approved 15-25 foot range');
assert.match(html,/if\(_canopyData&&forested\)return null;/,'classified dense forest cannot be proposed');
assert.match(html,/if\(_canopyData&&canopyAt\(cx,cy\)>=0\.60\)return false;/,'closed forest excluded during trace');
assert.match(html,/if\(_canopyData&&canopyAt\(gx,gy\)>=0\.60\)return false;/,'closed forest excluded during final corridor clip');
assert.match(html,/earthlineSplitUsableSegments\(s\.pts,4\)/,'final Property corridor clipping enforces <=4%');
assert.match(html,/earthlineFinalSafeSegments15771\(displaySeg,4\)/,'display cannot restore >4% path');
assert.match(html,/canopyEvidence:\(_canopyData&&_canopyData\.length===N\)\?"satellite-classified":"unavailable"/,'missing canopy evidence is reported, never invented');
assert.doesNotMatch(html,/earthline-property-swales\.js[?"' ]/,'dead pure-function swale module is not a page owner');

const indexOfSafe=html.indexOf('function earthlineSafeCell(cx,cy,maxS){');
const endOfSafe=html.indexOf('function earthlineSafeCellCached16320',indexOfSafe);
const indexOfClip=html.indexOf('function earthlineInsideRechargeTarget20261130(px,py){');
const endOfClip=html.indexOf('function drawRegionalPriority',indexOfClip);
assert.ok(indexOfSafe>=0&&endOfSafe>indexOfSafe&&indexOfClip>=0&&endOfClip>indexOfClip);
const forestMask=new Float32Array(64);
forestMask[3*8+3]=.8;
const noBuild=new Uint8Array(64);noBuild[5*8+2]=1;
const pond=new Uint8Array(64);pond[4*8+2]=1;
const M={inP:new Uint8Array(64).fill(1),pond,noBuildMask:noBuild,acc:new Float32Array(64),
  cellM:2,searchGen:7,prescriptionNoBuildRun15843:{active:true,searchGen:7}};
const safetyContext={
 GW:8,GH:8,N:64,M,_canopyData:forestMask,
 earthlinePropertyTierActive16326:()=>true,
 idx:(x,y)=>y*8+x,canopyAt:(x,y)=>forestMask[y*8+x]||0,
 slopePct:(x,y)=>x===4&&y===3?6:2,
 earthlineBuildNoBuildMask:()=>{throw Error('frozen mask unexpectedly rebuilt')},
 earthlineMajorChannelUnsafeAt16288:()=>false,
 earthlineNoBuildBuffered:()=>false,streamThreshold:()=>10,
 Math,Number
};
const safeFns=runInNewContext(html.slice(indexOfSafe,endOfSafe)+html.slice(indexOfClip,endOfClip)+
  ';({safe:earthlineSafeCell,clip:earthlinePathPointUsable})',safetyContext);
assert.equal(safeFns.safe(2,3,4),true,'open <=4% land remains eligible');
assert.equal(safeFns.safe(3,3,4),false,'closed forest is ineligible');
assert.equal(safeFns.safe(4,3,4),false,'>4% cells are ineligible');
assert.equal(safeFns.safe(2,4,4),false,'pond exclusion retained');
assert.equal(safeFns.safe(2,5,4),false,'frozen no-build exclusion retained');
assert.equal(safeFns.clip(2,3,4),true,'open final corridor retained');
assert.equal(safeFns.clip(3,3,4),false,'closed forest cannot reappear at publication');
assert.equal(safeFns.clip(4,3,4),false,'>4% cannot reappear at publication');
assert.equal(safeFns.clip(2,5,4),true,'mock physical exclusion is tested by safe() with actual frozen mask');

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

console.log('EARTHLINE_NY_ELDER_SWALE_PASS '+JSON.stringify({activePropertyOwner:true,openLand:true,forestVeto:true,slopeLimit:4,elderPopup:opened.length}));
