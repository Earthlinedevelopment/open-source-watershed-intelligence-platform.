# Earthline V2 — Global Core (isolated build branch)

V2 is a new implementation line, not a patch or deployment of V1. The production branch and logo/orb remain untouched.

## Architecture rule
One geospatial analysis contract for every country, including oceans and antimeridian coordinates. The data adapter determines whether a source covers a point; no region-specific fallback invents groundwater, contours, water paths, elder trees or swales.

Inputs MUST carry source, license and version metadata. Missing inputs produce PARTIAL coverage and block swale publication. No default recharge score; no invented aquifer polygon; no substitution of a global placeholder for observed evidence.

## Non-negotiable integrated water architecture
The V1 water sidecart MUST NOT be copied, attached, embedded independently, or patched onto V2. V2 is one all-encompassing watershed intelligence product. Search, map layers, flow directions, aquifer evidence, recharge, rainfall, water stress, upstream/downstream implications, elevation contours, elder trees, prescribed interventions, provenance, the water information display and reports MUST derive from the same per-selection/per-run analysis snapshot. Presentation components may differ, but data ownership and lifecycle may not.

A partial or unavailable source must appear consistently as unavailable on map, information display and report. A fresh region/property selection invalidates all stale outputs together. Acceptance requires proof that all views share an identical run ID, selection ID and evidence object. The new `watershed-model.mjs` expresses this contract; source adapters and visual integration remain pending.

## Verification order
1. Coordinates and watershed search/geocoding are separate steps.
2. Fetch source-specific datasets for terrain, flow, contours, aquifer, elder trees and exclusions, preserving provenance.
3. Validate resolution, freshness, extent, permissions and failure modes for each data source before claiming coverage.
4. Generate corridor candidates ONLY with verified terrain and water routing; enforce <=4% slope, protect existing forest, roads, structures, driveways, water and no-build masks.
5. Publish ONLY after independent final corridor intersection checks; never turn missing evidence into visible "good" sites.
6. Show map, directions and scientific uncertainty distinctly in responsive desktop and mobile views.
7. Cross-browser, fixture, repeat-run, region-to-property and worldwide representative watershed tests must pass before production promotion.

## Current outcome
This branch contains the initial pure V2 validation module and regression tests only. It does NOT contain a deployed global data pipeline, map UI, validated local coverage or global acceptance result. Do not merge or deploy based on these tests alone.

Run: `node --test v2/global-core.test.mjs`
