#!/usr/bin/env python3
"""Read-only official Dutch groundwater evidence endpoint probe; no production changes."""
import json, urllib.parse, urllib.request
base="https://api.pdok.nl/tno/bro-grondwatermonitoring-in-samenhang-karakteristieken/ogc/v1/collections/gm_gmw/items"
params=urllib.parse.urlencode({"bbox":"4.8,52.0,5.0,52.2","limit":"10","f":"json"})
request=urllib.request.Request(base+"?"+params,headers={"Accept":"application/geo+json","User-Agent":"Earthline-source-validation/1.0"})
with urllib.request.urlopen(request,timeout=25) as response:
    obj=json.load(response)
features=obj.get("features",[])
assert isinstance(features,list), "No features list"
valid=[f for f in features if f.get("geometry",{}).get("type")=="Point" and len(f["geometry"].get("coordinates",[]))>=2]
assert valid, "No verified Point observations returned: do not publish"
print(json.dumps({"source":"BRO/PDOK gm_gmw","returned":len(features),"point_features":len(valid),"note":"Groundwater monitoring points are NOT aquifer boundaries"}))
