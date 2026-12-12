# EARTHLINE — LOCKED V1 → V2 ENGINEERING CONTRACT
Version 1.0 | 2026-12-11 | Governing V2 engineering and release requirements

## Mandate
**Accepted Earthline engineering is the foundation. V2 must consolidate it, never replace working capabilities with simplified substitutes.**

**Why V2 replaces V1:** Eliminate accumulated patches, duplicated ownership, regressions and instability while retaining accepted scientific capabilities and improving reliability, presentation and maintainability.

**How V2 achieves this:** One concise, testable architecture for camera, analysis, layers, water information and reports, with source-based geographic precision, unified run ownership and regression gates.

**Current reality:** A V2 engineering preview and automated tests exist. Integration of the accepted production hydrology and full V1 capability parity is NOT complete; V2 has NOT replaced V1 on the public homepage. A green CI or preview is not a release certificate.

## Binding engineering rules
1. **Preserve accepted functionality.** Reuse or faithfully consolidate accepted scientific methods, data inputs, thresholds, presentation and user interactions; never swap in toy data, placeholders, approximations or simplified substitutes as if they were working features. When a capability is unavailable, mark it unavailable instead of inventing an outcome.
2. **No pasting, scabbing, or layered hotfixes.** Repair the underlying source of defects, unify code ownership, remove verified duplication, keep functions concise, and avoid parallel engines, duplicate controls or independent sidecars.
3. **Precise camera and perimeters.** City/state/watershed searches open Regional view; property/crosshair selections open Property view only when warranted. A watershed or parcel perimeter must come from verified geometry with provenance; search rectangles and arbitrary acre boxes are never presented as actual boundaries. Fit verified bounds with safe insets on desktop and mobile. Never let stale responses reposition the camera. Use native map interaction.
4. **One authoritative analysis snapshot.** Per selection/run, the map, hydrography, groundwater evidence, water information, recharge criteria, elder trees and report share one identity and source evidence. Re-entry and reruns must not lose or resurrect layers.
5. **Preserve the Earthline scientific product.** Water paths with flow directions; source-supported aquifer/well evidence; contours and elevation labels; Elder Tree evidence with uncertainty; suitability drivers; contour-following swale opportunities; connected water information and report. Do not claim scientific certainty from basemaps, canopy alone, or unsupported global coverage.
6. **Enforce no-build safety before publication.** Swale slope eligibility is 0–4% inclusive; protect roads, structures, driveways, waterways, protected ground and dense forest. Final independently checked corridor intersections must be zero. Missing exclusion or terrain evidence fails closed.
7. **Preserve approved identity and UX.** Never alter the approved Earthline logo or Search Orb. Use exactly “Slow it. Sink it. Spread it.” Preserve approved interactions, including the expected crosshair navigation popup, the brass gauge design and two dotted blue strips per swale. Do not add panels, controls, copy or features without approval.
8. **One desktop-and-mobile release gate.** Verify meaningful map display, camera, panels, layers, source evidence, report, search, popup and repeated runs on both form factors. Include actual device checks; emulator/browser smoke tests alone are insufficient.
9. **No silent regression or unilateral replacement.** Record the accepted baseline, changed files, checksums, known failures, test evidence and rollback artifact. No production promotion until accepted functional parity and scientific correctness are demonstrated. Keep V1 live and immediately restorable until V2 passes.
10. **Zero-cost constraint.** No new paid service, hosting, API or subscription; the domain is the only accepted paid infrastructure item.

## Release decision
**GO only if:** (a) all accepted V1 capabilities are demonstrably available in V2; (b) source-backed geography and hydrology are accurate and no-build safety passes; (c) desktop and mobile presentation and user journeys pass; (d) repeated Property → Regional → Property and broad geographic regressions pass; (e) exact deployment bytes, rollback and production configuration are verified.

**Otherwise: NO-GO.** Continue integration and tests without replacing the public V1 entrypoint.

## Status and interpretation
This file is the persistent project engineering contract, not evidence that the listed tasks have been completed. Every future Earthline V2 implementation, review and release decision should consult this document first. Changes to these rules require explicit user approval; do not silently supersede them.
