# Earthline V2 — Engineering failure register and final-release gates
Audit compiled 2026-12-12 from available original Earthline project records, GitHub repository inspection and documented user acceptance observations.

## Evidence boundaries
- Historical source: `Mantra 16.txt` (16401 second Property rerun: 108 verified swales and contours returned, aquifer evidence disappeared).
- Historical source: `Southeast Asia Water Crisis.txt` (15861L fail-closed exclusion enforcement, 53 inline scripts parsed, not a field verification).
- Project user reports from Mantras 23–47 and late-2026 UI/production discussions: known reported problems, NOT all independently reproducible today.
- Repository inspected: `Earthlinedevelopment/open-source-watershed-intelligence-platform.`, `main` at `d7839d1`, `pages-live` at `1567510` at audit. The root Next.js page was only an input and 'Future Hydrology Map' placeholder; V2 branch has separate preview files. `main` and `pages-live` both reported unprotected. Historical CI includes workflows focused on legacy named builds.
- Incomplete corpus: not every earlier chat, attachment, version or commit was accessible. This register is a verified starting inventory, not a claim to have read literally every day-one artifact.
- Markers: DOCUMENTED = present in named source, REPORTED = historical user observation, VERIFIED = checked from current repository or CI, UNPROVEN = requires instrumented browser/field/data test.

## P0 — Must not ship
| ID | Failure / evidence | Root-cause hypothesis to falsify | V2 owning mechanism | Required acceptance |
|---|---|---|---|---|
| P0-01 | Aquifer evidence disappears on second Property run (DOCUMENTED 16401) | shared layers owned by previous run | one immutable per-run snapshot, publish coordinator and explicit layer source binding | Property→Regional→Property repeat 20 times across source conditions, same current evidence, no stale label |
| P0-02 | No-build swales historically required final enforcement (DOCUMENTED 15861L) | generation and publication acceptance not independent | exact exclusion provenance, buffers, final corridor intersection gate | zero road/driveway/building/water/forest/protected intersections in verified vector tests |
| P0-03 | IA/AR/NE sparse; OK northern sparse; CO/FL/LA/TX coast gaps; NY water incomplete; CA Bay major issues (REPORTED) | holes in source coverage/tiling, flat-terrain gates, owner/lifecycle, land mask | country-blind source adapter, coverage counters, 0–4% inclusive scientific slope gate | standardized watershed fixtures for each failure location and 50 US states; no blanket repair that relocates swales to coast |
| P0-04 | V2 worldwide claims not evidenced (UNPROVEN) | conflation of basemap reach with scientific data coverage | per-layer source/version/license/extent provenance; partial coverage visible | real-country samples in every climate/terrain/basin class with field-independent source verification |
| P0-05 | Worm-like/curling thin swales (REPORTED) | invalid or low-quality corridor geometry and rendering | geometry QA, smoothing constraints, self-crossing/length and detour diagnostics | zero flagged worm artifacts in accepted rendered corridors; field review of contour-following geometry |
| P0-06 | Elder Trees unreliable or missing (REPORTED) | inferred vegetation presented as observed elder trees | source observation, confidence, positional uncertainty and elder qualification; never canopy-only classification | position/source/time/species or qualification audits; no duplicates; sample ground-truth in each selected region |
| P0-07 | Mobile panel covers map, desktop has diagnostic noise, earlier iterations regress (REPORTED) | conflicting UI layout ownership and CSS/JS overlays | one responsive view model, mobile viewport contract | Chrome Firefox Safari iPhone Android; map reachable, panel usable, search visible, layers not concealed |
| P0-08 | V1 water sidecart can diverge (USER LOCK) | parallel stores with independent refresh | unified watershed snapshot reused by map, water view, report | identical run/selection/topic reference and synchronous invalidation |
| P0-09 | Live code deployment/rollback uncertainty (REPORTED, VERIFIED unprotected branches) | multiple branches and workflow paths with no enforced promotion | V2 CI, protected promotion, release fingerprint, automated rollback | only tested tagged artifact can reach production; exact bytes verified on domain and devices |

## P1 — Quality and trust
| ID | Failure / evidence | V2 fix and test |
|---|---|---|
| P1-01 | Search region vs parcel lifecycle confusion | region-first; city zoom to watershed, property optional, deterministic tier and 20 reruns |
| P1-02 | Elevation contours/labels sparse or overlap | source coverage, legibility, non-overlap, units, zoom tests |
| P1-03 | Water arrows and tributaries insufficient (NY 12 features historical report) | topology/basin tracing with direction tests, coverage counts and uncertainty |
| P1-04 | Swales inconsistent between repeated parcel runs | versioned input fingerprint + deterministic candidate publication, owner guards |
| P1-05 | Dotted blue swale strips, visual hierarchy and exact brand repeatedly lost | approved logo/orb frozen, two blue dotted strips, two-stage visual snapshot review |
| P1-06 | Tree/forest conflicts | forest protection and elder tree exclusions with independent land-cover source checks |
| P1-07 | User confusion with nonessential panels/buttons | no extra dashboard, search-first map, integrated water information in same layout |
| P1-08 | Missing aquifers in Thailand/Vietnam, Switzerland/Netherlands/Iceland | missing evidence labeled UNKNOWN, not false 'no aquifer'; source coverage fallback prohibited |
| P1-09 | Report not tied to live selection | report data from identical snapshot and provenance, no unverified engineered certification |

## Immutable product constraints
- Brand Earthline; do NOT modify approved logo or search orb.
- Exact maxim: **Slow it. Sink it. Spread it.**
- Visual research outputs: water paths and direction, aquifers and evidence, elevation contours/labels, elder trees, optimal swale opportunities, integrated water information.
- Regional-first city search; optional 10–20 acre Property; native map pan/zoom and responsive device layouts.
- Swale slope accepted **0% through 4% inclusive**, not only 3–4%. No buildings, roads, driveways, significant waterways, dense forest or no-build zones. No invented swales when sources unavailable.
- Preserve simple and legible map; no extraneous panels. Avoid unapproved changes.
- Zero-cost infrastructure except domain. Source provider licenses, rate limits and data size must be verified before deploying publicly.
- Geographic initial verification: all 50 US states and Thailand, Vietnam, Laos, then a stratified worldwide set (arid, humid, mountainous, deltaic, coastal flat, island, high-latitude, transboundary).
- Every 'verified' layer demands documented source, permission, resolution, date/version and applicable extent; a basemap is not hydrology.
- Engineering conclusions and dataset unavailability must be clearly distinguished. Field validation remains necessary for engineered grading and elder age determination.

## V2 design owners, not patches
1. `global-core.mjs`: coordinate/source coverage contract and publish gate.
2. `watershed-model.mjs`: map, water information and report share one immutable selection/run evidence model.
3. `corridor-engine.mjs`: post-generation corridor mask, slope and validity checks.
4. `release-gates.mjs`: presentation geometry QA, Elder Tree evidence quality, async-run ownership.
5. `app.mjs`: early global map preview; NOT a real hydrology engine.
6. Source adapters, terrain raster pipeline, basin routing, contour/well/tree inputs and report generation are not implemented in V2.
7. Visual acceptance and worldwide connected field/data tests are not done. DO NOT LABEL WORLDWIDE CERTIFIED.

## Test strategy: when the final release can be called complete
- CI syntax, unit, fault-injection, edge/crossing, and property-based tests.
- Real downloadable/source verified data: at least one sample per country for 'every country' ambition, then multiple critical classes/catchments; data absence must remain explicit.
- Repeat runs, rate-limit/offline/network errors, stale response race, crosshair, Property→Regional→Property, deterministic source fingerprints.
- Global DEM hydrography, flow arrows, contour intersection rules, groundwater actual evidence and no invented 'aquifer-free' claims.
- QA all published corridors: no worms, no touching exclusions, surface tests for distance buffers and antimeridian.
- Field-grounded Elders: observed tree IDs, classifications and position accuracy with error radius; no canopy-only elder badges.
- Browser and visual screenshots on real iOS/Android, Firefox, Chromium, WebKit; report renders same data.
- Deploy only from protected release branch, keep immutable rollback and independently compare published bundle fingerprints.
- A no-cost production workload must be load/limits tested. Zero-cost aspiration is not proof of worldwide production scalability.

## Immediate status
- V2 is isolated and NOT deployed.
- CI passing on earlier V2 commits verifies code units, not data or UX.
- Current branch additions focus on early independent safety gates and reconciliation, NOT a final globally functioning site.
