# Haverhill Regional → Property handoff candidate (not deployed)

Base: pages-live c05949c4349fc3bc28c317627b28deeff5baba85.

Exact production guard at index.html ~34424 compares five identities and requires document.documentElement.dataset.earthlineRunState === 'published'. A separate UI owner may change that state to idle after a successful regional commit. This is a hypothesis pending a browser audit.

Repair: preserve ALL existing identity checks; allow the published-state condition to be satisfied by BOTH window.EARTHLINE_REGIONAL_TIER_COMMIT_16327 and window.EARTHLINE_REGIONAL_TERMINAL_16539 only when both have the exact displayed runToken and terminal.status === 'published'. Never accept a stale target, an older live report, a wrong displayed tier, or a superseded active run. Record committedPublished, terminalStatus in EARTHLINE_REGIONAL_PROPERTY_HANDOFF_AUDIT_16347.

Tests required before any release: (1) published normal Regional → A1 Property; (2) same-generation UI idle recovery; (3) prior-run A1 still fails; (4) failed terminal still fails; (5) Regional → Property → Regional → Property; (6) desktop and phone; (7) no changes to hydrology/exclusions. Deployment requires owner release authorization. Full candidate patch and 10-case model guard test were provided as conversation artifacts. No production change.
