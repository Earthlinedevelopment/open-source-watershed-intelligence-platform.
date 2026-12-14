#!/usr/bin/env python3
"""Earthline: repair search dropdown overlap with stacked RUN ANALYSIS button."""
from pathlib import Path
import re, subprocess, tempfile
path=Path('index.html')
s=path.read_text(encoding='utf-8')
needle="menu.style.top=Math.round(r.bottom+7)+'px';"
replacement=("const runBtnRect16233=document.getElementById('runBtn')?.getBoundingClientRect();"
  "menu.style.top=Math.round(Math.max(r.bottom+7,runBtnRect16233?runBtnRect16233.bottom+7:r.bottom+7))+'px';")
if s.count(needle)!=1 or s.count("function positionSuggestions16233()")!=1:
 raise SystemExit("FAIL CLOSED: menu position owner unexpected")
s=s.replace(needle,replacement,1)
assert s.count(replacement)==1
with tempfile.TemporaryDirectory() as temp:
 for idx,m in enumerate(re.finditer(r"<script\b[^>]*>(.*?)</script\s*>",s,re.I|re.S)):
  body=m.group(1)
  if not body.strip(): continue
  f=Path(temp)/f"script-{idx:03d}.js"
  f.write_text(body,encoding="utf-8")
  result=subprocess.run(["node","--check",str(f)],capture_output=True,text=True)
  if result.returncode:raise SystemExit("FAIL CLOSED: inline JS syntax script "+str(idx)+": "+result.stderr[:400])
path.write_text(s,encoding="utf-8")
print("PASS: one menu placement owner, all inline JavaScript parsed")
