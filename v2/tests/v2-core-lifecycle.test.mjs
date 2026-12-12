import test from 'node:test';
import assert from 'node:assert/strict';
import {EarthlineLifecycle,deriveViewport} from '../v2/core-lifecycle.mjs';
const valid = () => ({
  boundary:{type:'Polygon',coordinates:[]},waterPaths:[{id:'w1'}],contours:[{id:'c1'}],
  aquiferEvidence:{status:'verified',source:'fixture'},swales:[{id:'s1'}],
  exclusions:{status:'verified',swaleIntersections:0}
});
test('desktop/mobile share identical layers and mobile retains visible map',()=>{
  const c=new EarthlineLifecycle(),t=c.begin('regional',{place:'Haverhill'});
  assert.equal(c.commit(t,valid()),true);
  const d=deriveViewport(c.snapshot(),'desktop'),m=deriveViewport(c.snapshot(),'mobile');
  assert.deepEqual(d.layers,m.layers);
  assert.equal(m.mapVisible,true);
  assert.equal(m.resultsDrawerDefaultOpen,false);
  assert.equal(d.resultsDrawerDefaultOpen,true);
});
test('stale in-flight job cannot replace current location',()=>{
  const c=new EarthlineLifecycle(),old=c.begin('property',{id:1}),now=c.begin('regional',{id:2});
  assert.equal(c.commit(old,valid()),false);
  assert.equal(c.commit(now,valid()),true);
  assert.equal(c.snapshot().tier,'regional');
});
test('Property Regional Property retains freshly published aquifer evidence',()=>{
  const c=new EarthlineLifecycle();
  for(const tier of ['property','regional','property']){
    const t=c.begin(tier,{id:'site'});
    assert.equal(c.commit(t,valid()),true);
    assert.equal(c.snapshot().result.aquiferEvidence.status,'verified');
  }
});
test('unverified or missing aquifer fails closed',()=>{
  for(const a of [undefined,{status:'unknown'},{status:'no-data'}]){
    const c=new EarthlineLifecycle(),t=c.begin('property',{id:1}),v=valid();
    v.aquiferEvidence=a;
    assert.equal(c.commit(t,v),false);
    assert.equal(c.snapshot().result,null);
  }
});
test('unverified exclusions and overlaps fail closed',()=>{
  for(const e of [undefined,{status:'unknown'},{status:'verified',swaleIntersections:1}]){
    const c=new EarthlineLifecycle(),t=c.begin('property',{id:1}),v=valid();
    v.exclusions=e;
    assert.equal(c.commit(t,v),false);
    assert.equal(c.snapshot().phase,'FAILED');
  }
});
test('explicit no-data evidence is permitted without inventing an aquifer',()=>{
  const c=new EarthlineLifecycle(),t=c.begin('regional',{id:1}),v=valid();
  v.aquiferEvidence={status:'no-data',reason:'source unavailable'};
  assert.equal(c.commit(t,v),true);
});
test('published data detached from mutable inputs and immutable',()=>{
  const c=new EarthlineLifecycle(),t=c.begin('property',{id:1}),v=valid();
  c.commit(t,v);
  v.swales.push({id:'s2'});
  assert.equal(c.snapshot().result.swales.length,1);
  assert.throws(()=>c.snapshot().result.swales.push({id:'s3'}));
});
test('reset invalidates old run',()=>{
  const c=new EarthlineLifecycle(),t=c.begin('regional',{id:1});
  c.reset();
  assert.equal(c.commit(t,valid()),false);
  assert.equal(c.snapshot().phase,'IDLE');
});
