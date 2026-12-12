# Earthline V2 — Camera and presentation defect register
Recorded 2026-12-12. Evidence basis: user-provided Arizona screenshot (1799 × 832), documented project failure reports, V2 preview source and production repository tree. Screenshots and user reports establish symptoms, not unverified underlying causes.

## Camera — P0
| ID | Observable failure / reproduction | Required invariant and test |
| --- | --- | --- |
| CAM-01 | Arizona shown in Search while a 20-acre property remains selected at z16.59. Region and parcel intent are mixed. | City/state/country/basin selection always activates Regional view. For a known watershed use verified bounds and fit, otherwise explicitly approximate a regional center. Property layer must not persist as authoritative after Regional selection. |
| CAM-02 | Old Property→Regional→Property sequences once lost aquifer overlays. | Selection/run owns BOTH camera and associated scientific layers; no stale events or old asynchronous callback can repaint previous selection. Repeat sequence with real data. |
| CAM-03 | Map is overly magnified for users who search a state or city. | Do not preserve a property zoom for Regional searches. For actual watershed source bounds, prefer fitBounds. Do not fabricate watershed extent. |
| CAM-04 | Crosshair and direct parcel analyses have historically been difficult to frame. | Native pan, wheel/pinch/double click/box zoom; crosshair preserves current map context until intentional selection; selected 10–20-acre parcel is framed with verified parcel bounds if available. |
| CAM-05 | Panel open/close and reflows can move or cover the target. | Presentation open/close does not change camera state. Map.invalidateSize / resize is a layout concern and must not perform a new analysis or camera selection. |
| CAM-06 | Labels and targets get clipped near dashed property boundary at bottom/right. | Screen-space tests verify clip margins, layer priority, labels and full parcel visibility at desktop and mobile viewport sizes. |
| CAM-07 | Geographic antimeridian / polar regions can break map/tile camera assumptions. | Coordinate validation and Mercator-tile coverage status are explicit; no silently clamped polar scientific claims. |
| CAM-08 | User action can be overwritten by late geocoder or data response. | Generation/abort token for every search and analysis; no stale location response may recenter map. |

## Presentation — P0
| ID | Observable failure / reproduction | Acceptance test |
| --- | --- | --- |
| UI-01 | Desktop screenshot: left panel occupies approx 35% (631/1799 px). Large header/status area, crucial controls below fold. | Map is principal visual area. Desktop narrow information column, scroll independently and keep search visible; screenshot tests at 1366, 1440 and 1799 widths. |
| UI-02 | Previous phone panel covered most of map (documented Nov failure); old V2 prototype gave map only 42dvh. | Default mobile first viewport shows >=60% map and independently scrollable information; no forced full-screen data panel on load or after analysis. |
| UI-03 | Map clutter: competing blue flow lines and swales, black/white arrows, white contours, orange targets, yellow dashed boundary. | Distinct scientific styles and z-order for hydrography, contours, swales, recharge targets, elder trees, labels; screenshot comparison and user review. |
| UI-04 | “MODELED RECHARGE TARGETS” label collides with parcel border and map content. | Label placement collision rejection at every supported zoom, safe inset, no overlap with high-priority marks. |
| UI-05 | Green Elder Trees diagnostic paragraph is too dark and compressed to read. | No engine diagnostics in user-facing scientific legend; if coverage unavailable use short, accessible explanatory text with sufficient contrast. |
| UI-06 | Gauge reads '40%' although accepted suitablity metric is score 0–100. | Explicit 0–100 score, without percent symbol or needle; component weights, rainfall units and data source integrity; no number from an unverified driver. |
| UI-07 | Side nav includes low-priority merch/login/donate ahead of core science controls and user action. | Keep approved controls but do not let peripheral functions displace the scientific map/search in primary workflow. Removal/additions need user approval. |
| UI-08 | Approved logo/orb, heading, fonts, gauge, swale blue double-dotted strips frequently regress. | Preserve exact approved assets, “Slow it. Sink it. Spread it.” order, and visually review against accepted baseline. Do not redraw logo/orb. |
| UI-09 | Panel/screen interaction can hide maps, rerun controls, data or reports. | iOS Safari, Android Chromium, desktop Chrome/Firefox/Safari screenshot and keyboard/pointer tests. |
| UI-10 | Water sidecart and report can show different results than map. | One immutable snapshot data owner with the same run/selection ID, no independent water cart or stale results. |

## Verified V2 work in this pass
- `camera-policy.mjs` creates deliberate Regional vs Property camera instructions, accepts verified bounds, and holds uncertain classifications instead of fabricating parcels.
- `app.mjs` invokes camera policy for geocoded city, coordinate and crosshair paths; a State/City search no longer inherits the previous Property zoom in this preview.
- `index.html` mobile grid has 65dvh map and scrollable 35dvh scientific information zone, replacing 42dvh map.
- `app-smoke.test.mjs` tests the actual preview entrypoint for Property→Regional framing and no spurious movement from async evidence.
- Actual V1 production page has NOT been modified. Full desktop/mobile screenshot and production-camera acceptance remains pending.

## Acceptance before final V2 release
1. Verify search result place type (region, city, property), watershed extent, and camera fit in instrumented browser.
2. Camera test sequences: city→parcel→city; Property→Regional→Property; same-parcel 20 repeats; rotate phone; pinch/drag; change water display; no stale jumps or clipped target.
3. Visual review on 390×844, 430×932, 768×1024, 1366×768, 1440×900, 1799×832. Include landscape orientation, long language translations, large text/accessibility.
4. No water-layer/elder/aquifer visibility regression after reruns and zoom changes.
5. Full-science overlay density/collision test with real data, not merely CSS contract or synthetic fixtures.
6. Approval of final presentation against frozen Earthline assets and no unsupported extra controls.
