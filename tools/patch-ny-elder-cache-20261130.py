#!/usr/bin/env python3
"""Strict one-time change to load the newly repaired Elder popup script, not stale cache."""
from pathlib import Path
from hashlib import sha256
page=Path('index.html')
raw=page.read_bytes()
expected='80988f838942275f46bc0305208ab6825f0001b6a7da2f8c6eabba3c13965417'
actual=sha256(raw).hexdigest()
if actual!=expected:raise SystemExit('REFUSE unexpected Property candidate SHA256 '+actual)
old=b'earthline-elder-restored-17097.js?v=20261128-retry'
new=b'earthline-elder-restored-17097.js?v=20261130-ny-property-popup'
if raw.count(old)!=1:raise SystemExit('REFUSE ambiguous Elder asset cache key')
updated=raw.replace(old,new,1)
if len(updated)-len(raw)!=len(new)-len(old):raise SystemExit('REFUSE unrelated HTML delta')
page.write_bytes(updated)
print('NY_ELDER_ASSET_CACHE_KEY_PATCHED',sha256(updated).hexdigest())
