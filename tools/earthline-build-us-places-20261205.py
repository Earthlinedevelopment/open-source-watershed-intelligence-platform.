#!/usr/bin/env python3
"""Build static, no-key US place centers from the official Census 2025 Gazetteer."""
import csv, io, json, re, sys, urllib.request, zipfile
from pathlib import Path
URL="https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_place_national.zip"
target=Path("data/jurisdiction/us-places-2025.json")
req=urllib.request.Request(URL,headers={"User-Agent":"Earthline-open-source-watershed/1.0 (+https://earthlinedevelopment.org/)"})
raw=urllib.request.urlopen(req,timeout=35).read()
assert len(raw)>200000,"Census ZIP incomplete"
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    names=[x for x in z.namelist() if x.lower().endswith(".txt")]
    if not names: raise SystemExit("Census Gazetteer ZIP has no text records")
    source=z.read(names[0]).decode("utf-8-sig")
header=source.splitlines()[0]
delimiter="\t" if "\t" in header else "|"
rows=list(csv.DictReader(io.StringIO(source),delimiter=delimiter))
names={"AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","DC"}
out=[]
seen=set()
for r in rows:
    state=(r.get("USPS") or "").strip().upper()
    rawname=(r.get("NAME") or "").strip()
    if state not in names or not rawname: continue
    n=re.sub(r"\\s+(?:city|town|village|CDP|borough|municipality)$","",rawname,flags=re.I).strip()
    if not n: continue
    try: lat=float(r["INTPTLAT"]); lon=float(r["INTPTLONG"])
    except (ValueError,TypeError,KeyError): continue
    if not (-180<=lon<=-65 and 17<=lat<=72): continue
    record=(n,state,round(lat,6),round(lon,6),r.get("LSAD",""))
    if record in seen: continue
    seen.add(record)
    out.append(list(record))
out.sort(key=lambda v:(v[1],v[0].lower(),v[4]))
h=[x for x in out if x[0].lower()=="haverhill" and x[1]=="MA"]
assert len(out)>15000,f"Only {len(out)} US places"
assert {x[1] for x in out} >= names,"Missing states"
assert any(abs(x[2]-42.782945)<.01 and abs(x[3]+71.087436)<.01 for x in h),"Missing official Haverhill center"
target.parent.mkdir(parents=True,exist_ok=True)
target.write_text(json.dumps({"source":"US Census 2025 National Places Gazetteer","url":URL,"year":2025,"fields":["name","state","lat","lng","lsad"],"places":out},separators=(",",":")),encoding="utf-8")
print(json.dumps({"PASS":True,"count":len(out),"Haverhill":h,"bytes":target.stat().st_size,"states":len({x[1] for x in out})}))
