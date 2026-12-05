#!/usr/bin/env python3
"""Build a versioned, read-only Massachusetts place lookup from official MassGIS.
The index supplies town/city search centers, NOT property boundaries or swale evidence.
No external service is called from Earthline's runtime by this data extraction.
"""
import json, math, pathlib, datetime, urllib.parse, urllib.request

SERVICE="https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Municipalities/FeatureServer/1/query"
params={
  "where":"1=1",
  "outFields":"TOWN,TOWN_ID",
  "returnGeometry":"false",
  "returnCentroid":"true",
  "outSR":"4326",
  "geometryPrecision":"5",
  "maxAllowableOffset":"0.001",
  "resultRecordCount":"1000",
  "f":"json"
}
request=urllib.request.Request(SERVICE+"?"+urllib.parse.urlencode(params),headers={"User-Agent":"Earthline-public-good-municipality-index/1.0","Accept":"application/json"})
with urllib.request.urlopen(request,timeout=65) as r:
    data=json.loads(r.read())
if "error" in data: raise SystemExit("MassGIS responded with error: "+str(data["error"])[:300])
if data.get("exceededTransferLimit"): raise SystemExit("MassGIS response truncated")
features=data.get("features",[])
if len(features)!=351: raise SystemExit(f"Expected 351 municipal features; got {len(features)}")

def coordinates(feat):
    c=feat.get("centroid") or feat.get("geometry",{}).get("centroid")
    if isinstance(c,dict) and isinstance(c.get("x"),(float,int)) and isinstance(c.get("y"),(float,int)):
        return float(c["x"]),float(c["y"])
    # Fail closed for a missing authoritative centroid. No geometric guess.
    raise ValueError("MassGIS centroid absent")

rows=[]
for feature in features:
    a=feature.get("attributes") or {}
    raw=str(a.get("TOWN") or "").strip()
    ident=a.get("TOWN_ID")
    if not raw or not isinstance(ident,(int,float)):
        raise SystemExit("Missing municipality identity in MassGIS")
    try: lon,lat=coordinates(feature)
    except Exception as e: raise SystemExit(f"{raw}: {e}")
    if not (math.isfinite(lon) and math.isfinite(lat) and -73.6<lon<-69.7 and 41.0<lat<43.0):
        raise SystemExit(f"{raw}: implausible center {lon}, {lat}")
    rows.append({"id":int(ident),"name":raw.title(),"lng":round(lon,5),"lat":round(lat,5)})
rows.sort(key=lambda r:r["id"])
if len({r["id"] for r in rows})!=351 or len({r["name"].lower() for r in rows})!=351:
    raise SystemExit("Duplicate official municipal ID/name")
if not any(r["name"].lower()=="haverhill" for r in rows):
    raise SystemExit("Haverhill is absent from official registry")
out={
 "source":"MassGIS Massachusetts Municipalities, Featureserver 1; cities/towns only",
 "source_url":SERVICE,
 "retrieved_at_utc":datetime.datetime.now(datetime.timezone.utc).isoformat(),
 "count":len(rows),
 "purpose":"verified municipal center lookup for Regional search, not scientific geometry",
 "places":rows
}
path=pathlib.Path("data/massgis-351-municipalities-20261204.json")
path.parent.mkdir(parents=True,exist_ok=True)
path.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+"\n",encoding="utf8")
print("MASSGIS VERIFIED MUNICIPALITY INDEX PASS",len(rows),"Haverhill",next(r for r in rows if r["name"].lower()=="haverhill"))
