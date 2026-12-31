"""Read-only ownership check: the consolidated application has one inline Property owner."""
from pathlib import Path
import re

page = Path('index.html').read_text(encoding='utf-8')
separate = re.findall(r'<script\b[^>]*\bsrc\s*=\s*["\'][^"\']*earthline-property-swales\.js[^"\']*["\']', page, re.I)
if separate:
    raise SystemExit('FAIL: separate swale runtime would duplicate the consolidated inline owner')
if len(re.findall(r'async function prescribeSwales15778\s*\(', page)) != 1:
    raise SystemExit('FAIL: expected exactly one canonical inline Property prescriber')
if len(re.findall(r'async function vectorNoBuild15778\s*\(', page)) != 1:
    raise SystemExit('FAIL: expected exactly one canonical inline exclusion owner')
print('PASS: canonical inline engine; no external swale cache-version update applies')
