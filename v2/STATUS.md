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
