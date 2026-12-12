import test from 'node:test';
import assert from 'node:assert/strict';
import {EarthlineLifecycle} from '../v2/core-lifecycle.mjs';
import {EARTHLINE_VIEWPORTS,requireViewportPair} from '../v2/viewport-parity.mjs';

function result() {
 return {boundary:{type:'Polygon',coordinates:[]},waterPaths:[{id:'flow'}],
 contours:[{id:'contour'}],aquiferEvidence:{status:'verified',source:'fixture'},
 swales:[{id:'swale'}],exclusions:{status:'verified',swaleIntersections:0}};
}
test('mobile and desktop are simultaneously required',()=>{
 assert.equal(EARTHLINE_VIEWPORTS.mobile.width,390);
 assert.equal(EARTHLINE_VIEWPORTS.desktop.width,1440);
 const c=new EarthlineLifecycle();
 for(const tier of ['regional','property','regional','property']){
  const token=c.begin(tier,{name:'repeat'});
  requireViewportPair(c.snapshot());
  assert.equal(c.commit(token,result()),true);
  const both=requireViewportPair(c.snapshot());
  assert.deepEqual(both.desktop.layers,both.mobile.layers);
  assert.equal(both.mobile.resultsDrawerDefaultOpen,false);
  assert.equal(both.mobile.mapVisible,true);
 }
});
test('failed analysis displays same science error on both devices',()=>{
 const c=new EarthlineLifecycle(),token=c.begin('property',{name:'failure'});
 c.fail(token,'SOURCE_UNAVAILABLE');
 const both=requireViewportPair(c.snapshot());
 assert.equal(both.desktop.error,'SOURCE_UNAVAILABLE');
 assert.equal(both.mobile.error,'SOURCE_UNAVAILABLE');
});
test('old location cannot appear on either viewport',()=>{
 const c=new EarthlineLifecycle(),first=c.begin('regional',{name:'old'});
 const latest=c.begin('property',{name:'new'});
 assert.equal(c.commit(first,result()),false);
 assert.equal(c.commit(latest,result()),true);
 const both=requireViewportPair(c.snapshot());
 assert.equal(both.desktop.runToken,latest);
 assert.equal(both.mobile.runToken,latest);
});
