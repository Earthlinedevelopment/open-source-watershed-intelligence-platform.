#!/usr/bin/env python3
from pathlib import Path
import re,subprocess,tempfile
p=Path("index.html");s=p.read_text(encoding="utf-8")
old='    const vermontGate=await window.earthlineValidateVermontBoundary16178(M.analysisBoundaryLngLat,{requireAll:true,context:"property"});'
new='''    /* Disjoint from conservative enlarged Vermont envelope: do not request
       Vermont authority for New York, Arizona, or other non-Vermont properties.
       Sites intersecting the envelope keep the official fail-closed check. */
    const boundary20261205=Array.isArray(M.analysisBoundaryLngLat)?M.analysisBoundaryLngLat:[];
    const coords20261205=boundary20261205.filter(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(Number(p[0]))&&Number.isFinite(Number(p[1])));
    const valid20261205=coords20261205.length>=3&&coords20261205.length===boundary20261205.length;
    const nonVermont20261205=valid20261205&&(
      Math.max(...coords20261205.map(p=>Number(p[0]))) < -73.50 ||
      Math.min(...coords20261205.map(p=>Number(p[0]))) > -71.40 ||
      Math.max(...coords20261205.map(p=>Number(p[1]))) < 42.65 ||
      Math.min(...coords20261205.map(p=>Number(p[1]))) > 45.15
    );
    window.EARTHLINE_PROPERTY_BOUNDARY_ROUTING_20261205={outsideVermontEnvelope:!!nonVermont20261205,mode:nonVermont20261205?'portable-non-vermont':'official-vermont-validation',at:new Date().toISOString()};
    const vermontGate=nonVermont20261205
      ?{ok:false,context:'property',reason:'outside-vermont',source:'conservative-disjoint-vermont-envelope',message:'Property wholly outside Vermont geographic envelope.'}
      :await window.earthlineValidateVermontBoundary16178(M.analysisBoundaryLngLat,{requireAll:true,context:"property"});'''
assert s.count(old)==1,'FAIL CLOSED: source anchor must be unique'
s=s.replace(old,new,1)
for ring,expected in [([[-75.776,42.78],[-75.775,42.78],[-75.775,42.79]],True),([[-111.93,34.21],[-111.92,34.21],[-111.92,34.22]],True),([[-72.6,44],[-72.59,44],[-72.59,44.01]],False),([[-73.55,44],[-73.45,44],[-73.45,44.01]],False)]:
 outside=max(q[0] for q in ring)<-73.5 or min(q[0] for q in ring)>-71.4 or max(q[1] for q in ring)<42.65 or min(q[1] for q in ring)>45.15
 assert outside==expected
checks=0
with tempfile.TemporaryDirectory() as d:
 for i,m in enumerate(re.finditer(r'<script\b[^>]*>(.*?)</script\s*>',s,re.I|re.S)):
  if not m.group(1).strip():continue
  checks+=1
  f=Path(d)/f'inline-{i:03}.js';f.write_text(m.group(1),encoding="utf-8")
  c=subprocess.run(['node','--check',str(f)],capture_output=True,text=True)
  assert c.returncode==0,f'inline JS syntax failure {i}: '+c.stderr[:500]
assert checks>40,"FAIL CLOSED: inline script parser did not discover expected scripts"
p.write_text(s,encoding="utf-8")
print('PASS: conservative Vermont routing; all inline JS parsed')
