#!/usr/bin/env python3
"""Report-only name repair. No hydrology, UI layout, or geometry alterations."""
from pathlib import Path
import sys

path=Path(sys.argv[1] if len(sys.argv)>1 else "index.html")
s=path.read_text(encoding="utf-8")
def one(old,new):
    global s
    n=s.count(old)
    if n!=1:
        raise SystemExit(f"FAIL CLOSED: anchor count {n}, expected 1: {old[:72]}")
    s=s.replace(old,new,1)

resolver=r'''  /* EARTHLINE 20261214: resolve the published run's coordinates, not camera position. */
  async function earthlineReportLocationName20261214(run){
    const original=String(run&&run.query||run&&run.normalizedQuery||'');
    const matches=[...original.matchAll(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/g)];
    const found=matches[matches.length-1];
    const lat=found?Number(found[1]):Number(run&&run.centerLat);
    const lng=found?Number(found[2]):Number(run&&run.centerLng);
    if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return '';
    if(typeof MAPBOX_TOKEN!=='string'||!MAPBOX_TOKEN||typeof fetch!=='function')return '';
    const controller=typeof AbortController==='function'?new AbortController():null;
    const timeout=controller?setTimeout(()=>controller.abort(),4500):null;
    try{
      const url='https://api.mapbox.com/geocoding/v5/mapbox.places/'+encodeURIComponent(lng+','+lat)+'.json?types=place,locality,district,region,country&limit=5&language=en&access_token='+encodeURIComponent(MAPBOX_TOKEN);
      const response=await fetch(url,controller?{signal:controller.signal}:{});
      if(!response.ok)return '';
      const json=await response.json();
      const feature=Array.isArray(json.features)?json.features.find(f=>f&&typeof f.place_name==='string'&&f.place_name.trim()):null;
      return feature?feature.place_name.trim():'';
    }catch(_){return ''}finally{if(timeout!==null)clearTimeout(timeout)}
  }
'''
one("  function reportData(){",resolver+"  function reportData(locationName){")
one("query=d.query||d.normalizedQuery||'Vermont',tier=",
    "query=(locationName?locationName+' · ':'')+(d.query||d.normalizedQuery||'Vermont'),tier=")
one("function openReport(){if(!valid()){","async function openReport(){if(!valid()){")
one("return false}capturePublishedSearch16388('report-open');const baseData=reportData(),",
    "return false}const runForLocation=snapshot(),runTokenForLocation=String(runForLocation&&runForLocation.runToken||'');const locationName=await earthlineReportLocationName20261214(runForLocation);if(!valid()||String(snapshot()&&snapshot().runToken||'')!==runTokenForLocation)return false;capturePublishedSearch16388('report-open');const baseData=reportData(locationName),")
assert 'EARTHLINE 20261214' in s
assert "function reportData(locationName)" in s
path.write_text(s,encoding="utf-8")
print("PATCH_OK",len(s))
