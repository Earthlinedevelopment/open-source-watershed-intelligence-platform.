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
