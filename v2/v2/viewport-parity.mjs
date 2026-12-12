import { deriveViewport } from './core-lifecycle.mjs';

/**
 * One acceptance gate for both screen sizes.
 * The viewport is presentation only; scientific layers always come from
 * the same authoritative lifecycle snapshot. Do not fork engines by device.
 */
export const EARTHLINE_VIEWPORTS = Object.freeze({
  mobile: Object.freeze({width:390,height:844}),
  desktop: Object.freeze({width:1440,height:900})
});

export function inspectViewportPair(snapshot) {
  const desktop=deriveViewport(snapshot,'desktop');
  const mobile=deriveViewport(snapshot,'mobile');
  const errors=[];
  if (!desktop.mapVisible || !mobile.mapVisible) errors.push('MAP_HIDDEN');
  if (mobile.resultsDrawerDefaultOpen) errors.push('MOBILE_MAP_OBSCURED');
  if (desktop.runToken !== mobile.runToken) errors.push('RUN_TOKEN_DIVERGENCE');
  if (desktop.status !== mobile.status) errors.push('LIFECYCLE_DIVERGENCE');
  if (JSON.stringify(desktop.layers) !== JSON.stringify(mobile.layers))
    errors.push('SCIENCE_OUTPUT_DIVERGENCE');
  return Object.freeze({pass:errors.length===0,errors,desktop,mobile});
}

export function requireViewportPair(snapshot) {
  const verdict=inspectViewportPair(snapshot);
  if (!verdict.pass) throw new Error('V2_DESKTOP_MOBILE_PARITY: '+verdict.errors.join(','));
  return verdict;
}
