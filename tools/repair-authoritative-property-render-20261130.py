#!/usr/bin/env python3
"""Staged only. Unify all authoritative Property display layers behind final physical clearance."""
from pathlib import Path
p=Path('index.html')
s=p.read_text(encoding='utf-8')
def exactly(old,new):
 global s
 n=s.count(old)
 if n!=1:raise SystemExit('REFUSE unmatched anchor '+str(n)+': '+old[:90])
 s=s.replace(old,new,1)
helper='''/* 2026-11-30: render-safe view of accepted Property geometry. This is
   presentation-only; NEVER edits authoritativeSafeSwales15815 or safety audit.
   Native Property, verified-safe fallback and textured paths obey the same
   4% slope, frozen no-build, channel, canopy (where evidenced), and orange
   recharge-target exclusions. Geometry without valid grid evidence vanishes. */
function earthlineDisplaySafePropertyFC20261130(fc){
  const empty={type:"FeatureCollection",features:[]};
  if(!fc||fc.type!=="FeatureCollection"||!Array.isArray(fc.features))return empty;
  const safe=[];
  const audit={build:"2026-11-30",runGen:Number(M&&M.searchGen),sourceCount:fc.features.length,
    visibleCount:0,scope:"Property display only",rawScienceChanged:false};
  try{
    for(const feature of fc.features){
      const geometry=feature&&feature.geometry||{};
      const parts=geometry.type==="LineString"?[geometry.coordinates]:
                  geometry.type==="MultiLineString"?geometry.coordinates:[];
      for(const coords of parts){
        if(!Array.isArray(coords)||coords.length<2)continue;
        const grid=[];
        let valid=true;
        for(const pair of coords){
          if(!Array.isArray(pair)||pair.length<2||
             !Number.isFinite(Number(pair[0]))||!Number.isFinite(Number(pair[1]))){valid=false;break;}
          const point=lngLatToGrid(Number(pair[0]),Number(pair[1]));
          if(!Array.isArray(point)||!point.every(Number.isFinite)){valid=false;break;}
          grid.push(point);
        }
        if(!valid||grid.length<2)continue;
        for(const segment of earthlineFinalSafeSegments15771(grid,4)){
          if(segment.length<2)continue;
          safe.push({type:"Feature",properties:Object.assign({},feature.properties||{},
            {displayClearance20261130:true}),geometry:{type:"LineString",
            coordinates:segment.map(p=>earthlineGridToLngLat(p[0],p[1]))}});
        }
      }
    }
    audit.visibleCount=safe.length;audit.rejectedOrSplit=fc.features.length-safe.length;
    window.EARTHLINE_PROPERTY_DISPLAY_CLEARANCE_AUDIT_20261130=Object.assign(audit,{ok:true,at:new Date().toISOString()});
    return {type:"FeatureCollection",features:safe};
  }catch(e){
    window.EARTHLINE_PROPERTY_DISPLAY_CLEARANCE_AUDIT_20261130=Object.assign(audit,
      {ok:false,error:String(e&&e.message||e),at:new Date().toISOString()});
    return empty;
  }
}
'''
exactly("function earthlineSwaleGeoJSON(){",helper+"function earthlineSwaleGeoJSON(){")
exactly("const fc=m.authoritativeSafeSwales15815;return verified&&fc&&fc.type==='FeatureCollection'&&Array.isArray(fc.features)?fc:EMPTY}",
"const fc=m.authoritativeSafeSwales15815;return verified&&fc&&fc.type==='FeatureCollection'&&Array.isArray(fc.features)?earthlineDisplaySafePropertyFC20261130(fc):EMPTY}")
exactly("    return verified?fc:SAFE_EMPTY_16221;",
"    return verified?earthlineDisplaySafePropertyFC20261130(fc):SAFE_EMPTY_16221;")
exactly("const cellM=Math.max(0.25,Number(M.cellM)||1),margin=1/cellM;",
"const cellM=Math.max(0.25,Number(M.cellM)||1),margin=5/cellM;")
assert s.count("function earthlineDisplaySafePropertyFC20261130")==1
assert s.count("earthlineDisplaySafePropertyFC20261130(fc)")==3
assert s.count("margin=5/cellM")==1
p.write_text(s,encoding='utf-8')
print("PASS: unified Property authoritative safe and textured displays clipped; orange target buffer 5m; no raw science changes.")
