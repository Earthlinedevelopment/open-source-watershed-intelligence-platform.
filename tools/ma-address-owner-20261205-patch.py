#!/usr/bin/env python3
"""Route the existing numeric Property owner through free MA address verification."""
from pathlib import Path
import subprocess
p=Path("index.html")
assert subprocess.check_output(["git","branch","--show-current"],text=True).strip()=="repair/massachusetts-search-20261205"
before=p.read_text(encoding="utf-8")
anchor="""      if(!loc){
        const geoGen=++st.searchGen;
        loc=await withTimeout(geocodeMapbox(q,geoGen),15000,'exact address geocode');
      }
      if(!loc)throw new Error('exact address could not be confirmed for '+q);"""
patch="""      /* Massachusetts: route the existing numeric-address Property owner through
         official Census validation. Reject unmatched addresses instead of paying
         Mapbox, silently reusing the previous map, or substituting a city center. */
      const maAddress20261205=window.EARTHLINE_MA_SEARCH_20261205?.parse(q);
      if(!loc&&maAddress20261205?.isAddress){
        loc=await withTimeout(window.EARTHLINE_MA_SEARCH_20261205.resolve(maAddress20261205),
          13000,'Massachusetts official Census address lookup');
        if(!loc)throw new Error('Massachusetts street address is not verified: '+q);
      }
      if(!loc){
        const geoGen=++st.searchGen;
        loc=await withTimeout(geocodeMapbox(q,geoGen),15000,'exact address geocode');
      }
      if(!loc)throw new Error('exact address could not be confirmed for '+q);"""
assert before.count(anchor)==1,"Exact known Property geocoding owner mismatch"
assert 'const maAddress20261205=' not in before
result=before.replace(anchor,patch,1)
assert len(result)-len(before)<1000
p.write_text(result,encoding="utf-8")
assert subprocess.check_output(["git","diff","--name-only"],text=True).strip()=="index.html"
print("MA EXACT NUMERIC PROPERTY OWNER PATCH PASS")
