#!/usr/bin/env python3
"""Precisely wire MA Census search into the existing live page in an isolated checkout."""
from pathlib import Path
import subprocess
p=Path("index.html")
assert subprocess.check_output(["git","branch","--show-current"],text=True).strip()=="repair/massachusetts-search-20261205"
before=p.read_text(encoding="utf-8")
anchor='  earthlineProgress("geocode");\n  if(!loc)loc=earthlineRegionOverride(q);'
patch='''  earthlineProgress("geocode");
  /* Massachusetts 20261205: official free Census location resolution before
     billable geocoding; never reuse a stale map position on failed lookup. */
  const maRequest20261205=!loc&&window.EARTHLINE_MA_SEARCH_20261205?.parse(q);
  if(maRequest20261205){
    try{loc=await window.EARTHLINE_MA_SEARCH_20261205.resolve(maRequest20261205);}
    catch(e){console.warn('[Earthline MA search] official lookup unavailable:',String(e&&e.message||e));loc=null;}
    if(earthlineIsStale(myGen))return false;
    if(!loc){earthlineReady("Massachusetts location not verified — check the city or full street address.");return false;}
  }
  if(!loc)loc=earthlineRegionOverride(q);'''
script='<script src="earthline-launch-16872.js?v=20261128-map-first"></script>'
injected=script+'\n<script src="earthline-ma-search-20261205.js?v=20261205"></script>'
assert before.count(anchor)==1,"MA search patch target not unique; refusing"
assert before.count(script)==1,"MA module insertion target not unique; refusing"
assert not "maRequest20261205" in before,"MA patch already installed; refusing"
result=before.replace(anchor,patch,1).replace(script,injected,1)
assert len(result)-len(before)<1500
p.write_text(result,encoding="utf-8")
assert subprocess.check_output(["git","diff","--name-only"],text=True).strip()=="index.html"
print("MASSACHUSETTS ONLY SEARCH PATCH PASS; diff bytes=",len(result)-len(before))
