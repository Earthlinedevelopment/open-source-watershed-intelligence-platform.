#!/usr/bin/env python3
"""Apply only the approved December 5 town-camera cap change.
Refuse if source differs; never changes analysisBounds or hydrology."""
from pathlib import Path
p=Path("index.html")
source=p.read_text(encoding="utf-8")
old="const span=Math.max(Math.abs(b[2]-b[0]),Math.abs(b[3]-b[1])),maxZoom=span<.08?14.2:span<.35?12.5:8.4;"
new="const span=Math.max(Math.abs(b[2]-b[0]),Math.abs(b[3]-b[1])),maxZoom=span<.08?14.2:span<.35?12.5:span>=.35&&span<=1.2?10.4:8.4;"
assert source.count(old)==1, "Abort: production camera line changed"
assert new not in source, "Abort: already patched"
p.write_text(source.replace(old,new),encoding="utf-8")
print("Patched exactly one expression in settleRegionalCamera; verify git diff before deployment.")
