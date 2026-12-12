/**
 * Earthline V2 single authoritative lifecycle.
 * UI adapters on desktop and mobile subscribe to one immutable snapshot.
 * No dependency on DOM, map, geography or networks. This is an isolated core,
 * NOT a verified connection to live hydrology sources.
 */
const TIERS = new Set(['regional', 'property']);
const REQUIRED = ['boundary','waterPaths','contours','aquiferEvidence','swales'];
const copy = value => JSON.parse(JSON.stringify(value));
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
export class EarthlineLifecycle {
  #sequence = 0;
  #state = freeze({phase:'IDLE',tier:null,runToken:null,result:null,error:null});
  #listeners = new Set();
  snapshot() { return this.#state; }
  subscribe(listener) {
    if (typeof listener !== 'function') throw new TypeError('listener required');
    this.#listeners.add(listener);
    listener(this.#state);
    return () => this.#listeners.delete(listener);
  }
  #publish(next) {
    this.#state = freeze(next);
    for (const listener of Array.from(this.#listeners)) listener(this.#state);
  }
  begin(tier,target) {
    if (!TIERS.has(tier)) throw new Error('Invalid tier');
    if (!target || typeof target !== 'object') throw new Error('Search target required');
    const runToken = ++this.#sequence;
    this.#publish({phase:tier === 'regional' ? 'REGIONAL_RUNNING' : 'PROPERTY_RUNNING',
      tier,runToken,target:copy(target),result:null,error:null});
    return runToken;
  }
  isCurrent(token) { return token === this.#state.runToken; }
  commit(token,result) {
    if (!this.isCurrent(token) || !this.#state.phase.endsWith('_RUNNING')) return false;
    if (!result || typeof result !== 'object') return this.fail(token,'MISSING_RESULT');
    const missing = REQUIRED.filter(k => !Object.hasOwn(result,k) || result[k] == null);
    if (missing.length) return this.fail(token,'MISSING_REQUIRED_EVIDENCE: '+missing.join(','));
    if (!['verified','no-data'].includes(result.aquiferEvidence.status))
      return this.fail(token,'AQUIFER_EVIDENCE_UNVERIFIED');
    if (result.aquiferEvidence.status === 'no-data' && !result.aquiferEvidence.reason)
      return this.fail(token,'AQUIFER_NO_DATA_REASON_REQUIRED');
    if (![result.swales,result.contours,result.waterPaths].every(Array.isArray))
      return this.fail(token,'INVALID_GEOMETRY_COLLECTION');
    if (result.exclusions?.status !== 'verified')
      return this.fail(token,'EXCLUSIONS_UNVERIFIED');
    if (result.exclusions.swaleIntersections !== 0)
      return this.fail(token,'SWALE_EXCLUSION_INTERSECTION');
    const {tier,target} = this.#state;
    this.#publish({phase:tier === 'regional' ? 'REGIONAL_COMMITTED' : 'PROPERTY_COMMITTED',
      tier,runToken:token,target,result:copy(result),error:null});
    return true;
  }
  fail(token,reason) {
    if (!this.isCurrent(token)) return false;
    const {tier,target} = this.#state;
    this.#publish({phase:'FAILED',tier,runToken:token,target,result:null,error:String(reason)});
    return false;
  }
  reset() {
    ++this.#sequence;
    this.#publish({phase:'IDLE',tier:null,runToken:null,result:null,error:null});
  }
}
export function deriveViewport(snapshot,viewport) {
  if (!['mobile','desktop'].includes(viewport)) throw new Error('Unknown viewport');
  return freeze({
    viewport,
    mapVisible:true,
    resultsDrawerDefaultOpen:viewport === 'desktop' && snapshot.phase.endsWith('_COMMITTED'),
    status:snapshot.phase,
    runToken:snapshot.runToken,
    layers:snapshot.result ? {
      waterPaths:snapshot.result.waterPaths,
      contours:snapshot.result.contours,
      aquiferEvidence:snapshot.result.aquiferEvidence,
      swales:snapshot.result.swales
    } : null,
    error:snapshot.error
  });
}
