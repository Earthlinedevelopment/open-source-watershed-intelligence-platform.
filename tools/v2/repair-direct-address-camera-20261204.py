#!/usr/bin/env python3
"""Isolated V2 only: synchronize searched Property address with the visible map."""
import os
from pathlib import Path

BRANCH="repair/v2-isolated-stability-20261203"
if os.environ.get("GITHUB_ACTIONS")=="true" and os.environ.get("GITHUB_REF_NAME")!=BRANCH:
    raise SystemExit("REFUSE: wrong branch")
p=Path("index.html")
s=p.read_text(encoding="utf8")
marker="EARTHLINE_V2_DIRECT_ADDRESS_CAMERA_20261204"
if marker in s:
    print("V2 direct-address camera repair already applied")
    raise SystemExit(0)

start=s.index("async function runDirectAddressProperty16291(")
end=s.index("\n  async function action(e){",start)
owner=s[start:end]
old="""      st.loc=loc;st.appliedSearchText=q;st.centerLng=Number(loc.lng);st.centerLat=Number(loc.lat);
      if(input)input.value=q;
"""
new="""      st.loc=loc;st.appliedSearchText=q;st.centerLng=Number(loc.lng);st.centerLat=Number(loc.lat);
      if(input)input.value=q;
      /* EARTHLINE_V2_DIRECT_ADDRESS_CAMERA_20261204:
         A verified address is not a usable Property target until the visible
         map and location panel have moved to the same coordinates.
         Reuse the existing V1 owner; do not add listeners or change science. */
      const moveOwnerV2=window.earthlineMoveMapToLoc15778;
      if(typeof moveOwnerV2!=='function')throw new Error('verified Property map mover unavailable');
      const movedV2=await moveOwnerV2(loc,{immediateForAnalysis:true});
      if(!isCurrentRun(runToken)){
        recordRun('direct_address_map_move_discarded',runToken,{query:q,reason:'superseded_run'});
        return false;
      }
      if(movedV2!==true)throw new Error('verified address did not move the map');
      const mapV2=map(),centerV2=mapV2&&mapV2.getCenter&&mapV2.getCenter();
      if(!centerV2||!Number.isFinite(centerV2.lat)||!Number.isFinite(centerV2.lng)||
         Math.abs(Number(centerV2.lat)-Number(loc.lat))>0.003||
         Math.abs(Number(centerV2.lng)-Number(loc.lng))>0.003){
        throw new Error('map camera is not centered on the verified Property address');
      }
      recordRun('direct_address_camera_verified',runToken,{query:q,lng:centerV2.lng,lat:centerV2.lat});
"""
if owner.count(old)!=1:
    raise SystemExit("REFUSE: direct-address exact anchor missing or duplicated")
owner=owner.replace(old,new,1)
s=s[:start]+owner+s[end:]
if s.count(marker)!=1:
    raise SystemExit("REFUSE: property camera owner drift")
p.write_text(s,encoding="utf8")
print("V2 Property address now requires verified visible map movement before analysis")
