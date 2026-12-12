# Earthline V2 — Durable engineering status
Updated 2026-12-12 UTC. This file is the cross-chat resume point.

## Verified repository state
- Working branch: `v2/global-core-2026-12-11`.
- Last validated commit: `31d7c91cba43e43f37968244b31a5d9617f65f32`.
- GitHub Actions run: https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/48918755040 — **success**.
- Latest workflow runs the V2 test suite (`node --test v2/*.test.mjs`) and checks V2 JavaScript syntax.
- Production branch and accepted assets have NOT been promoted or modified by V2 actions.

## Newly implemented in branch
- `global-core.mjs`: worldwide coordinate validation and fail-closed scientific coverage.
- `watershed-model.mjs`: integrated water topics from one run/selection snapshot, no external water sidecart.
- `corridor-engine.mjs`: dense-profile slope and buffered exclusion validation for publication.
- `release-gates.mjs`: worm-like geometry diagnostics, Elder Tree evidence/position constraints, stale analysis owner rejection. Test-discovered false-collinear-intersection regression was fixed before this passing run.
- `app.mjs`: engineering map preview wired to the same analysis snapshot and run ownership, but **no real scientific data providers yet**.
- `FAILURE-REGISTER.md`: history-based failure catalogue and acceptance gates.

## What is NOT finished
- Global terrain and hydrology datasets, provenance-backed source adapters, basin delineation, map contour/water-path rendering, validated bioswale generator, verified elder tree registry/field evidence, report PDF, original-approved logo/orb UI integration, real browser/device acceptance, all-country testing, and public release.
- The current preview deliberately shows unverified coverage; it is NOT a worldwide scientific analysis service.
- Passing unit/fixture tests is not evidence that worms are removed from a live map or that elders have been field-verified.
- Production deployment and DNS identity have not been validated in this V2 branch.

## Next integrated engineering unit of work
1. Implement global free/licensed terrain and hydrography source adapters with data provenance, spatial extent, failure handling and rate-limit compliance. No claim of universal source coverage.
2. Basin routing, contour generation and property-scale candidate swale generation from real inputs, with `corridor-engine` publication gate and geometry diagnostics.
3. Elder Tree verified evidence input and separated confidence labels; never infer a confirmed elder from canopy alone.
4. Finish one responsive map UI and reporting view driven by `watershed-model`; preserve exact approved logo/orb and “Slow it. Sink it. Spread it.”
5. Run actual representative-country/source tests and all 50 US state regressions plus Thailand/Vietnam/Laos, followed by real browser/mobile screenshots.
6. Release only after rollback and exact production artifact certification, with protected deployment.

## Safety
Do not push this V2 branch to production or merge solely because CI is green. Before release, require real-world hydrology and device evidence. No invented results or additional app features.

## Preview deployment check — 2026-12-12
- Latest independently verified CI success before this check: `c74c950498ab7888adc5604b2f73cda402d84d62`, https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/48921238481. The automated Chromium/Firefox/WebKit matrix passed all 15 desktop/mobile/tablet combinations. This is browser emulation, not physical-device certification.
- Read-only Vercel project listing for the connected account returned zero projects; branch deployment listing returned none.
- Attempt to create separate **isolated V2 preview project** `earthline-v2-isolated-preview` with root directory `v2` and `deploy:false` returned HTTP **403 forbidden**. No new Vercel project or preview URL was created.
- This account does not currently authorize that Vercel project creation. Do not retry unchanged, do not relink a live project, do not modify the production pages-live branch, and do not claim preview readiness.
- **Release gate** remains blocked pending an explicitly authorized separate zero-cost preview environment and a live desktop/mobile URL check. GitHub source file URLs are not deployed previews.

## Public engineering preview verified — 2026-12-12 UTC
- **Preview URL**: https://earthlinedevelopment.org/v2-preview/
- Published as an isolated `v2-preview/` static path on the existing GitHub Pages `pages-live` branch. New commit `681bed50e496da533d42f75bee88ec76c1b52a81` added only eight new preview files; no original `index.html`, CNAME, logo, orb, CSS or V1 script changes.
- Root homepage blob SHA before and after deployment was **`e17e39c9274be7ddd8233e8db3ddf15126ca97fd`**, verified.
- GitHub Pages deployment succeeded: https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/48926595036
- **Public preview and local browser matrix both passed**: https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/48926644270 ; 30/30 checks total (15 local + 15 public, Chromium/Firefox/WebKit across 1366×768, 1440×900, 390×844, 430×932 and 768×1024).
- Public preview HTTP content was verified to include the V2 engineering preview marker before remote browser tests.
- Vercel project/deployment creation returned 403; this GitHub Pages subpath was the verified zero-additional-cost fallback. The preview shares the *domain* with V1 but not V1's page entrypoint or files. Do not call it an entirely separate hosting environment.
- **Invitation to manual testing**: inspect desktop and phone rendering, city/state → crosshair → city camera cycle, responsive panel, source coverage honesty and map zoom/pan. Report browser/device and concrete failures.
- **Not final V2**: no validated watershed routes, aquifers, observed Elder Trees, contour-based swale generator, branded final production assets, real-device acceptance or all-country hydrologic science. Do not promote preview to main Earthline homepage without full scientific and device acceptance.

## ACCEPTANCE HOLD — user review is suspended (2026-12-12)
**Do not invite the user to test merely because the static preview passes a browser matrix.** The actual V1 screenshots submitted after invitation are not screenshots of the V2 engineering preview, and they expose unresolved product failures. Previous "ready for your review" statements were premature; browser startup and a reachable static URL are *infrastructure* gates, not Earthline functional acceptance.
- **Crosshair/navigation guidance popup**: confirmed in live V1 `earthline-launch-16872.js`, `installEarthlineCrosshairMoveHint17093` (lines 294–372). It constructs an intrusive fixed, centered, ultra-high-z-index popup after `earthline:analysis-complete` for Regional. A separate `earthlineCorridorTip16248` is also referenced in mobile CSS. This is observed source behavior, not a proven V2 regression. V2 must not reproduce these obstructive onboarding/popup interactions. Acceptance: click and drag on map, use crosshair and search region→property→region with no popup obstruction at desktop and mobile; screenshots inspected.
- **Elder Tree absence**: confirmed V1 `earthline-elder-restored-17097.js` lines 139–189. Code computes elder coverage over filtered active datasets and may explicitly display “No Elder Tree display points fall inside this area in the current thinned map subset.” This is **not** evidence that a parcel has no elders. The actual map markers' completeness and positions are not verified. V2 must use a provenance-backed Elder source with coverage/eligibility, positional uncertainty, separate observed/current candidate statuses and a definitive `unknown` state when evidence is incomplete. Acceptance requires correct rendered markers and field-grounded evidence; no false zero.
- **Screenshot provenance**: compare exact URL, displayed build fingerprint and screenshot to V2 branch. The supplied screenshots show V1 logo, brass gauges, old controls and satellite overlays; the V2 static preview at `/v2-preview/` is a Leaflet engineering page with explicit "V2 preview" and unverified-data notices. A screenshot of V1 is not proof of V2 acceptance and vice versa.
- **No changed result = no retest request**: require deployed commit/blob SHA, a reproducible defect-to-fix trace, before/after desktop and mobile screenshots, browser matrix, layer/source audit and honest release verdict before asking the user for additional acceptance testing.
- **State**: preview infrastructure is deployed and 30 browser smoke checks passed, but **product is NOT READY FOR USER ACCEPTANCE**. Do not promote V2 to production or claim Elder/worm hydrology complete.

## User correction — crosshair navigation popup (2026-12-12)
**OVERRIDES the immediately preceding incorrect popup diagnosis.**
The user explicitly states: **"THE CROSS NAVIGATION POP UP IS NOT BLOCKING THE MAP, IT IS MISSING."**
- Correct symptom: a crosshair/navigation popup the user expects is **absent** in the reported experience, not present and obstructing.
- Do **not** remove that requested interaction on the premise that it is intrusive. Previous recommendation to eliminate it is withdrawn.
- The current historical source inspection found a V1 crosshair-movement hint in `earthline-launch-16872.js`; this does NOT establish that it is the specific missing popup. Distinguish expected crosshair navigation popup from generic onboarding hints and regional corridor detail bubbles.
- Acceptance: identify the approved popup's exact trigger, message, anchoring and behavior from the accepted baseline/user evidence; restore correct desktop/mobile availability without camera jumps or covering critical map controls, and verify by screenshots plus automated interaction tests.
- Elder Tree data completeness remains a separate unresolved issue.

## Crosshair + Elder evidence REPAIR verified on deployed V2 preview (2026-12-12 UTC)
- **Public preview:** https://earthlinedevelopment.org/v2-preview/
- **Deployment commit:** `13f05045eda18410e66978a9371006d8605e359f` on `pages-live`, editing only `v2-preview/app.mjs`, `v2-preview/index.html`, and adding `v2-preview/elder-source.mjs`.
- **Functional change:** crosshair map click opens a location-anchored, closeable native Leaflet navigation popup with `autoPan:false`; no camera movement from the popup. V2 no longer silently omits this interaction.
- **Elder evidence change:** V2 reads the existing Earthline `data/elder-trees/v2/manifest.json` and relevant pilot GeoJSON from the same origin, renders location-grounded point markers as verified vs candidate according to source record class, excludes future candidates and treats sparse/unknown coverage honestly. No modeled candidate is presented as an age-verified elder. As of source review, the screenshot's Arizona location at 34.21568,-111.93066 is outside the manifest's existing Arizona San Francisco Peaks pilot bbox [-111.75,35.27,-111.63,35.39]; an absence of markers there is **unknown coverage**, not proof of no Elders.
- **CI:** https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/48928764241 — **success**; V2 code/evidence suite passed; browser job passed **30/30** (15 local and 15 public, 3 browser engines × 5 desktop/tablet/mobile dimensions) including actual click-to-popup checks on each viewport and Thai pilot Elder display evidence in each public browser scenario.
- **GitHub Pages publication:** https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/48928818020 — success.
- **V1 homepage file preserved:** source blob SHA `e17e39c9274be7ddd8233e8db3ddf15126ca97fd` unchanged. This is a V2 preview repair only; the user's V1 screenshots continue to show a different build.
- **Still NOT certified:** no property-specific Arizona Elder completeness, verified tree ages, worldwide Elder dataset coverage, actual phones, final visual signoff, or production V2 hydrology. Do not present 30/30 browser smoke tests as these certifications.

## Camera and code-governance requirement — 2026-12-12
- **Reorganize, never scab**: existing accepted functions, tests and data sources are the baseline. Camera, hydrology, Elder Tree, branding and report functions each have one canonical V2 owner. Do not attach parallel camera controllers or synthetic perimeters.
- Camera policy source: `v2/camera-policy.mjs`; search/map/property actions all submit the same camera command.
- A precise **watershed** or **parcel** perimeter may be shown only from an independently verified polygon with source, version and spatial validity; bounding boxes are viewport aids only. Never label a city/place geocoder rectangle as a watershed or cadastral perimeter. No GPS point or arbitrary acre-sized box is a property boundary.
- Camera commands require typed source extents and a center within them, with a matching analysis tier. Invalid or mismatched extents fail closed and never invent boundaries.
- Map panning, wheel/pinch zoom and panel reflow do not alter analysis ownership. Only intentional selection changes move the camera.
- Desktop + tablet + phone test gate and no production promotion without real visual/source evidence remain mandatory.
