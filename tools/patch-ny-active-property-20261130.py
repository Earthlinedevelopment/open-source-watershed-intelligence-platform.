#!/usr/bin/env python3
"""One-time exact-parent patch for Earthline's ACTIVE, inline Property prescriber.

Runs only on isolated repair/ny-elder-swale-20261130 and never deploys.
Rejects unexpected source or ambiguous matches; protects all other page owners.
"""
from pathlib import Path
import hashlib
import subprocess

root=Path(__file__).resolve().parent.parent
page=root/'index.html'
raw=page.read_bytes()
BASELINE='7c8ffafe87469f83bd0ce793a222d205086d6028fce5c32c5c1ab2084249681c'
actual=hashlib.sha256(raw).hexdigest()
if actual!=BASELINE:
    raise SystemExit(f'REFUSE: wrong parent HTML SHA256 {actual}; expected {BASELINE}')
s=raw.decode('utf-8')
old_len=len(s)

def replace_one(old,new):
    global s
    occurrences=s.count(old)
    if occurrences!=1:
        raise SystemExit(f'REFUSE: expected one occurrence ({occurrences}) of {old[:130]!r}')
    s=s.replace(old,new,1)

replace_one(
    '  const TARGET_M=6.096, MIN_M=4.572, MAX_M=7.620;',
    '  const TARGET_M=7.620, MIN_M=6.096, MAX_M=7.620; // Conservative Property 20–25 ft spacing within approved 15–25 ft'
)
start=s.index('  async function earthlineBuildCanopyField15791')
end=s.index('  /* BUILD-CHECK-15876',start)
fn=s[start:end]
if fn.count('return true;')!=2:
    raise SystemExit('REFUSE: unexpected canopy field owner')
fn=fn.replace('if(!(M.realMode&&M.satCanvas))return true;',
              'if(!(M.realMode&&M.satCanvas))return false; // No classification is not proof of open land')
fn=fn.replace('      return true;\n    }\n  }',
              '      return false; // Canopy classification failed; report unavailable\n    }\n  }')
if 'return true;' in fn:
    raise SystemExit('REFUSE: canopy failure branch still claims success')
s=s[:start]+fn+s[end:]

replace_one(
    '  if(!M.inP[i]||M.pond[i])return false;\n  if(slopePct(cx,cy)>maxS)return false;',
    '  if(!M.inP[i]||M.pond[i])return false;\n  if(slopePct(cx,cy)>maxS)return false;\n  if(_canopyData&&canopyAt(cx,cy)>=0.60)return false; // Exclude observed closed forest'
)
replace_one(
    '  const forested=canopy>0.40;\n  const avgSlope=slopeSum/n;',
    '  const forested=canopy>0.40;\n  if(_canopyData&&forested)return null; // Dense woods must not become swale proposals\n  const avgSlope=slopeSum/n;'
)
replace_one(
    '  if(slopePct(gx,gy)>maxS)return false;\n  if(earthlineNoBuildBuffered(gx,gy))return false;',
    '  if(slopePct(gx,gy)>maxS)return false;\n  if(_canopyData&&canopyAt(gx,gy)>=0.60)return false; // Do not clip through wooded cells\n  if(earthlineNoBuildBuffered(gx,gy))return false;'
)
replace_one(
    '    const thr=streamThreshold(),chanThr=thr*3.2,maxS=33;',
    '    const thr=streamThreshold(),chanThr=thr*3.2,maxS=isRegionalTile15769?33:4; // Approved 4% Property maximum'
)
replace_one(
    '    let segs=(typeof earthlineSplitUsableSegments==="function")?earthlineSplitUsableSegments(s.pts,33):[s.pts];',
    '    let segs=(typeof earthlineSplitUsableSegments==="function")?earthlineSplitUsableSegments(s.pts,4):[s.pts];'
)
replace_one(
    '      for(const safeDisplay of earthlineFinalSafeSegments15771(displaySeg,33)){',
    '      for(const safeDisplay of earthlineFinalSafeSegments15771(displaySeg,4)){'
)
replace_one(
    '      targetSpacingM:targetSpacingM15771,acceptedSpacingM:[minSpacingM15771,maxSpacingM15771],',
    '      targetSpacingM:targetSpacingM15771,acceptedSpacingM:[minSpacingM15771,maxSpacingM15771],\n      canopyEvidence:(_canopyData&&_canopyData.length===N)?"satellite-classified":"unavailable",'
)

if abs(len(s)-old_len)>1800:
    raise SystemExit('REFUSE: patch exceeds expected small edit size')
if 'prescribeSwales=prescribeSwales15778;' not in s:
    raise SystemExit('REFUSE: authoritative prescriber owner missing')
if 'earthlineFinalSafeSegments15771(displaySeg,4)' not in s:
    raise SystemExit('REFUSE: displayed Property slope gate missing')
page.write_bytes(s.encode('utf-8'))
print('ACTIVE_NY_PROPERTY_PATCH_APPLIED', 'original_sha256='+BASELINE,
      'new_sha256='+hashlib.sha256(page.read_bytes()).hexdigest(),
      'net_chars='+str(len(s)-old_len),
      'active_prescriber=prescribeSwales15778','slope_max_property=4',
      'spacing_min_m=6.096','closed_canopy_veto=when-classified',
      flush=True)
