// Earthline science contract, TEST ONLY. No application imports or writes.
// Tests the required classification behaviors, NOT the existing production engine.
import assert from 'node:assert/strict';

function classifyEvidence({dataAvailable, adequateResolution}) {
  return dataAvailable && adequateResolution ? 'MAP_SUPPORTED_EVIDENCE' : 'STATE_LIMITATION_OR_REFUSE';
}
function assessSwaleSlope(percent) {
  if (!Number.isFinite(percent)) return 'UNVERIFIED';
  if (percent < 0.2) return 'ALTERNATIVE_INTERVENTION';
  if (percent > 4) return 'NOT_SWALE_SUITABLE';
  return percent >= 3 ? 'PREFERRED' : 'ELIGIBLE';
}
function forestPreference(kind) {
  if (kind === 'intact_closed_forest') return 'LOW_PRIORITY';
  if (['degraded_woodland','plantation','agroforestry'].includes(kind)) return 'ELIGIBLE';
  return 'NO_BLANKET_EXCLUSION';
}
function certifyResult(r) {
  if (!r.sourceTrace || !r.runId || !r.servedHash) return 'BLOCKED';
  if (!r.evidenceSupported) return r.explainsLimitations ? 'SUPPORTED_REFUSAL' : 'FAIL';
  if (r.unsafeCorridors > 0 || !r.waterFlowChecked || !r.contoursChecked ||
      !r.navigationChecked || !r.mobileChecked ||
      !Number.isFinite(r.durationMs) || r.durationMs >= (r.mode==='Property'?10000:30000)) return 'FAIL';
  return 'PASS';
}
assert.equal(classifyEvidence({dataAvailable:false,adequateResolution:false}),'STATE_LIMITATION_OR_REFUSE');
assert.equal(classifyEvidence({dataAvailable:true,adequateResolution:false}),'STATE_LIMITATION_OR_REFUSE');
assert.equal(classifyEvidence({dataAvailable:true,adequateResolution:true}),'MAP_SUPPORTED_EVIDENCE');
for (const [s,expect] of [[0,'ALTERNATIVE_INTERVENTION'],[0.19,'ALTERNATIVE_INTERVENTION'],[0.2,'ELIGIBLE'],[2.99,'ELIGIBLE'],[3,'PREFERRED'],[4,'PREFERRED'],[4.01,'NOT_SWALE_SUITABLE']]) assert.equal(assessSwaleSlope(s),expect);
assert.equal(assessSwaleSlope(NaN),'UNVERIFIED');
assert.equal(forestPreference('intact_closed_forest'),'LOW_PRIORITY');
for(const k of ['degraded_woodland','plantation','agroforestry']) assert.equal(forestPreference(k),'ELIGIBLE');
const base={sourceTrace:'USGS',runId:'test-only-1',servedHash:'example',evidenceSupported:true,explainsLimitations:false,unsafeCorridors:0,waterFlowChecked:true,contoursChecked:true,navigationChecked:true,mobileChecked:true,mode:'Property',durationMs:9000};
assert.equal(certifyResult(base),'PASS');
assert.equal(certifyResult({...base,unsafeCorridors:1}),'FAIL');
assert.equal(certifyResult({...base,mobileChecked:false}),'FAIL');
assert.equal(certifyResult({...base,durationMs:10000}),'FAIL');
assert.equal(certifyResult({...base,sourceTrace:''}),'BLOCKED');
assert.equal(certifyResult({...base,evidenceSupported:false,explainsLimitations:true}),'SUPPORTED_REFUSAL');
assert.equal(certifyResult({...base,evidenceSupported:false,explainsLimitations:false}),'FAIL');
console.log('PASS: scientific contract examples. PRODUCTION ENGINE NOT TESTED.');
export {classifyEvidence, assessSwaleSlope, forestPreference, certifyResult};
