#!/usr/bin/env python3
"""One-owner, source-anchored candidate wiring; never change scientific owners."""
from pathlib import Path
p=Path("index.html")
s=p.read_text(encoding="utf-8")
old='  if(!loc)loc=earthlineRegionOverride(q);'
new='''  /* Free nationwide Census place centers; never equate these with street addresses. */
  if(!loc&&window.EARTHLINE_US_SEARCH_20261205){
    const usRequest20261205=window.EARTHLINE_US_SEARCH_20261205.parse(q);
    if(usRequest20261205){
      try{loc=await window.EARTHLINE_US_SEARCH_20261205.resolve(usRequest20261205);}
      catch(e){console.warn('[Earthline US search] Census lookup unavailable:',String(e&&e.message||e));loc=null;}
      if(earthlineIsStale(myGen))return false;
    }
  }
  if(!loc)loc=earthlineRegionOverride(q);'''
anchor='<script src="earthline-ma-search-20261205.js?v=20261205"></script>'
if s.count(old)!=1 or s.count(anchor)!=1 or "earthline-us-search-20261205.js" in s:
    raise SystemExit("FAIL CLOSED: search owner or script tag differs")
s=s.replace(old,new).replace(anchor,anchor+'\n<script src="earthline-us-search-20261205.js?v=20261205"></script>')
p.write_text(s,encoding="utf-8")
assert s.count("EARTHLINE_US_SEARCH_20261205.resolve")==1
assert s.count("earthline-us-search-20261205.js")==1
print("PASS: isolated national place lookup wired; MA address owner and science untouched")
