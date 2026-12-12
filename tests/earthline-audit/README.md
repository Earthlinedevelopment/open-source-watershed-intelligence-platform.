# Earthline — TEST ONLY (2026-12-11)

This branch is isolated from `pages-live`. Its parent was **not proven identical to the HTML currently served** at earthlinedevelopment.org. Do not describe this branch as production certified.

## Authorization boundaries
- Test and diagnostic files only. No application code changes.
- No workflows, deployments, merging or production writes.
- No new feature implementation or scientific threshold changes.
- Any future repair needs its own approval; deployment requires explicit DEPLOY.

## Immediate tests
1. `node tests/earthline-audit/locations.mjs` — proves fixture coverage for every U.S. state and named regression sites.
2. `node tests/earthline-audit/live-identity.mjs` — **read-only** fetches the root HTML from the public and www hosts and reports SHA-256, redirects, size and HTTP status. This verifies *served bytes*, not their correspondence to a Git commit without a matched source hash.
3. Browser scenario testing remains unverified until a reproducible map interaction harness is run on those same served bytes, recording desktop/mobile results and measured durations.

## Required results schema
For each location: environment, served SHA-256, selected coordinates / query, Regional/Property mode, evidence availability, drainage, contours, aquifer status, swale geometry and exclusion safety, mobile visibility, navigation, runtime, screenshot / diagnostics, PASS/FAIL/BLOCKED. Missing data is never PASS.

## Scientific acceptance constraints
- Property swale slope 0.2%–4%, preference 3%–4%.
- Forest is ranking preference, *not* blanket exclusion.
- No unsupported aquifer or terrain claims. Explicit data-limit/refusal is acceptable.
- Property analysis <10 seconds; second Regional <=30 seconds.
- No production change under this branch.

## Baseline diagnostics
Vermont first; failures previously reported in New York, Arkansas, Iowa, Nebraska, Texas, Florida, Louisiana, Oklahoma, Colorado, Maryland, California Bay Area, Arizona, Haverhill and Boston (MA), Glenwood Springs (CO), and inland Autauga County (AL: 32.60936,-86.68074; previously reported 373 ocean/coast cells).

## Pending
- Served production checksum vs repository source must be verified.
- The December 5 onward commit and workflow audit is not yet complete.
- A precise authoritative definition of "water cart" is not established.
- Separate-clean-build status has not been certified.
