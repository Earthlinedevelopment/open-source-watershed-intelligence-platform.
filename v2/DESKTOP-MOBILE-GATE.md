# Earthline V2 — desktop and mobile are a single release gate

Standing product requirement (2026-12-12): **Never decide, accept, promote or deploy a change without verifying desktop AND mobile behavior.** This includes hydrology, camera, layer, panel, report, and site-data changes; a code-only change can still break the client.

## Mandatory checks before V2 release
- Every development commit runs unit and preview browser smoke tests against desktop and mobile viewport dimensions.
- Desktop Chrome/Chromium, Firefox and Safari/WebKit. Emulated phone sizes 390×844 and 430×932 in Chromium and WebKit, and equivalent responsive viewport in Firefox; tablet 768×1024. Record screenshots for every browser + viewport.
- Verify map visibly loads, source selection actually updates, inputs remain usable, no horizontal overflow, mobile map dominates the viewport, and desktop map retains primary width.
- For final acceptance, test **actual iOS Safari and Android Chrome devices**, panel open/close, keyboard, rotation, pinch zoom, pointer drag, swale overlays, Elder Tree legibility, contour/label collisions, scientific-data integrity and repeat-run results. Emulation is necessary but not sufficient.
- If any browser/viewport is untested, blocked or failing, verdict is **NOT ACCEPTED**. Never silently substitute a desktop success for mobile evidence.
- The approval/locked logo and orb cannot change through either responsive layout.
- Every run must retain raw test logs, images, source SHA and explicit acceptance status. Never infer success from code syntax alone.

## CI reality
GitHub Actions checks browser emulation with Playwright and saves screenshots. This is not proof of physical-device behavior or real-world hydrology. Any production promotion requires separate human-observed physical-device acceptance and published-byte checks.
