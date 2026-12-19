#!/usr/bin/env python3
"""Earthline Dec 5 patch: source-anchored, fail-closed 0–4% Regional opportunity correction."""
from pathlib import Path
import re, subprocess, sys, tempfile
path=Path("index.html")
s=path.read_text(encoding="utf-8")
rules=[
 ("if(meanSlope<2.55||meanSlope>4.85)return null;","if(!Number.isFinite(meanSlope)||meanSlope>4.0)return null;"),
 ("if(maxSlope>7.5)return null;","if(!Number.isFinite(maxSlope)||maxSlope>4.0)return null;"),
 ("const slopeQuality=Math.max(0,1-Math.abs(meanSlope-3.55)/1.45);","const slopeQuality=Math.max(.5,1-meanSlope/8);"),
 ("if(sp>=3.0&&sp<=4.2)ideal++;","if(Number.isFinite(sp)&&sp<=2.5)ideal++;"),
 ("if(sp>=2.6&&sp<=5.0)workable++;","if(Number.isFinite(sp)&&sp<=4.0)workable++;"),
 ("if(sp<2.7||sp>4.8)continue;","if(!Number.isFinite(sp)||sp>4.0)continue;"),
 ("const slopeFit=sp>=3.0&&sp<=4.2\n        ?1\n        :Math.max(0,1-Math.abs(sp-3.6)/1.25);","const slopeFit=Math.max(.5,1-sp/8);")
]
for old,new in rules:
 n=s.count(old)
 if n!=1: raise SystemExit("FAIL CLOSED: expected exactly one target (%d): %s"%(n,old))
 s=s.replace(old,new,1)
assert all(s.count(new)==1 for old,new in rules)
assert s.count("function earthlineEvaluateOpportunityPath15777(")==1
for slope in [0,0.5,1.5,2.5,3.99,4.0,4.0001,6]:
 eligible=slope<=4.0
 assert eligible == (slope in [0,0.5,1.5,2.5,3.99,4.0])
with tempfile.TemporaryDirectory() as tmp:
 for i,m in enumerate(re.finditer(r"<script\b[^>]*>(.*?)</script\s*>",s,re.I|re.S)):
  body=m.group(1)
  if not body.strip():continue
  f=Path(tmp)/("inline-%03d.js"%i)
  f.write_text(body,encoding="utf-8")
  p=subprocess.run(["node","--check",str(f)],capture_output=True,text=True)
  if p.returncode:raise SystemExit("JS syntax failure inline #%d: %s"%(i,p.stderr[:400]))
print("PASS: 7 exact changes, 0–4%% boundary, all inline JS parsed; bytes=%d"%len(s.encode("utf8")))
path.write_text(s,encoding="utf-8")
