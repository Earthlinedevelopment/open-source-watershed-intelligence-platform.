#!/usr/bin/env python3
"""One-shot candidate-only patch. NEVER runs on pages-live. Parent index blob ddfa8da."""
from pathlib import Path
p=Path("index.html")
s=p.read_text(encoding="utf-8")
def change_once(old,new):
    global s
    n=s.count(old)
    if n!=1: raise SystemExit(f"REFUSE: expected one anchor, found {n}: {old[:75]}")
    s=s.replace(old,new,1)

helper='''/* 2026-11-30 Property-only safety: modeled recharge ellipses are reserved.
   Clip displayed corridors against the original target footprints. Original
   footprints are never smaller than contained visible footprints. */
function earthlineInsideRechargeTarget20261130(px,py){
  if(!earthlinePropertyTierActive16326()||!Array.isArray(M.rechZones))return false;
  const cellM=Math.max(0.25,Number(M.cellM)||1),margin=1/cellM;
  for(const z of M.rechZones){
    const cx=Number(z&&z.gx),cy=Number(z&&z.gy);
    const rx=Number(z&&z.rx),ry=Number(z&&z.ry);
    const a=Number(z&&z.a||0);
    if(![cx,cy,rx,ry,a].every(Number.isFinite)||rx<=0||ry<=0)continue;
    const dx=px-cx,dy=py-cy,ca=Math.cos(a),sa=Math.sin(a);
    const ex=dx*ca+dy*sa,ey=-dx*sa+dy*ca;
    if((ex*ex)/((rx+margin)*(rx+margin))+
       (ey*ey)/((ry+margin)*(ry+margin))<=1)return true;
  }
  return false;
}
'''
change_once("function earthlinePathPointUsable(px,py,maxS){",helper+"function earthlinePathPointUsable(px,py,maxS){")
change_once("  if(slopePct(gx,gy)>maxS)return false;\n  if(_canopyData&&canopyAt(gx,gy)>=0.60)return false; // Do not clip through wooded cells",
"  if(slopePct(gx,gy)>maxS)return false;\n  if(earthlineInsideRechargeTarget20261130(px,py))return false;\n  if(_canopyData&&canopyAt(gx,gy)>=0.60)return false; // Do not clip through wooded cells")
change_once("    return earthlinePathPointUsable(gx,gy,33)?q:p;",
"    return earthlinePathPointUsable(gx,gy,earthlinePropertyTierActive16326()?4:33)?q:p;")
change_once('  M.swales.forEach((s)=>{\n    const segs=(typeof earthlineSplitUsableSegments==="function")?earthlineSplitUsableSegments(s.pts,33):[s.pts];',
'  M.swales.forEach((s)=>{\n    const maxDrawSlope20261130=earthlinePropertyTierActive16326()?4:33;\n    const segs=(typeof earthlineSplitUsableSegments==="function")?earthlineSplitUsableSegments(s.pts,maxDrawSlope20261130):[s.pts];')
n=s.count("Recharge Suitability")
if n!=6: raise SystemExit(f"REFUSE: expected 6 gauge labels, got {n}")
s=s.replace("Recharge Suitability","Recharge Potential")
assert s.count("function earthlineInsideRechargeTarget20261130")==1
assert s.count("earthlineSplitUsableSegments(s.pts,4)")==1
p.write_text(s,encoding="utf-8")
print("PASS: Property target clearance, 4% canvas render, restored gauge wording. No Regional algorithm changed.")
