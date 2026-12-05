#!/usr/bin/env python3
"""Non-production town search repair. Run in the repository root. Fail closed."""
from pathlib import Path
import math
import re
import subprocess
import tempfile

page = Path("index.html")
s = page.read_text(encoding="utf-8")
old = """    const focusMode=!!(loc&&loc.focusMode===true);
    const locked=!!(loc&&loc.analysisBBox&&b);
    if(!b||(!locked&&(pt==='place'||pt==='locality'||pt==='district'||pt==='region'))){
      const halfLat=2.25,halfLng=2.25/Math.max(0.35,Math.cos(lat*Math.PI/180));
      b=[lng-halfLng,lat-halfLat,lng+halfLng,lat+halfLat];
    }"""
new = """    const focusMode=!!(loc&&loc.focusMode===true);
    const locked=!!(loc&&loc.analysisBBox&&b);
    /* 2026-12-05: verified town/city searches without declared bounds get a
       35 km radius regional screening window, not a ~500 km multi-state area.
       This square is context, not a claimed official watershed delineation.
       Explicit basin, state, country, Focus and Property extents are unchanged. */
    const townWithoutBounds=!focusMode&&!b&&['place','locality','city','municipality'].includes(pt);
    if(townWithoutBounds){
      const halfLat=35/111.32,halfLng=35/(111.32*Math.max(0.35,Math.cos(lat*Math.PI/180)));
      b=[lng-halfLng,lat-halfLat,lng+halfLng,lat+halfLat];
    }
    if(!b||(!locked&&!townWithoutBounds&&(pt==='place'||pt==='locality'||pt==='district'||pt==='region'))){
      const halfLat=2.25,halfLng=2.25/Math.max(0.35,Math.cos(lat*Math.PI/180));
      b=[lng-halfLng,lat-halfLat,lng+halfLng,lat+halfLat];
    }"""
old_min = "    if(!focusMode&&!governedCountryExtent16908){"
new_min = "    if(!focusMode&&!governedCountryExtent16908&&!townWithoutBounds){"
for label, original in [("town extent owner",old),("regional minimum",old_min)]:
    if s.count(original) != 1:
        raise SystemExit(f"FAIL CLOSED: expected one {label}; found {s.count(original)}")
s = s.replace(old,new,1).replace(old_min,new_min,1)
if s.count("const townWithoutBounds=") != 1:
    raise SystemExit("FAIL CLOSED: ambiguous town-window declaration")
lat = 42.776
half_lat = 35 / 111.32
half_lng = 35 / (111.32 * max(.35,math.cos(math.radians(lat))))
assert abs(2*half_lat*111.32-70)<.001
assert abs(2*half_lng*111.32*math.cos(math.radians(lat))-70)<.001
with tempfile.TemporaryDirectory() as tmp:
    for i, match in enumerate(re.finditer(r"<script\\b[^>]*>(.*?)</script\\s*>",s,re.I|re.S)):
        body = match.group(1)
        if not body.strip(): continue
        filename = Path(tmp) / f"inline-{i:03d}.js"
        filename.write_text(body,encoding="utf-8")
        done = subprocess.run(["node","--check",str(filename)],text=True,capture_output=True)
        if done.returncode:
            raise SystemExit(f"FAIL CLOSED: JS syntax error in inline script {i}: {done.stderr[:300]}")
page.write_text(s,encoding="utf-8")
print("PASS: exact 2-owner source patch, ~70 km town context, all inline JS parse")
