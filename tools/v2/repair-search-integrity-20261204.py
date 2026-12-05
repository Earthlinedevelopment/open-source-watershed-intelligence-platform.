#!/usr/bin/env python3
"""Fail-closed universal Earthline V2 search repair. ONLY for isolated V2 branch."""
import os
from pathlib import Path

BRANCH = "repair/v2-isolated-stability-20261203"
if os.environ.get("GITHUB_ACTIONS") == "true" and os.environ.get("GITHUB_REF_NAME") != BRANCH:
    raise SystemExit("REFUSE: not on the authorized isolated V2 branch")

p = Path("index.html")
src = p.read_text(encoding="utf-8")
if "EARTHLINE V2 SEARCH INTEGRITY 20261204" in src:
    print("Already repaired; verifying existing result.")
    assert "mode:\"unresolved-blocked\"" in src
    raise SystemExit(0)

def once(old, new, label):
    global src
    n = src.count(old)
    if n != 1:
        raise SystemExit(f"REFUSE: {label}: expected one anchor, got {n}")
    src = src.replace(old, new, 1)

helpers = r'''
/* EARTHLINE V2 SEARCH INTEGRITY 20261204
   Validate state, place and property address against geocoder evidence.
   Do not invent or silently substitute a map-center location. */
function earthlineRequestedUSStateV2_20261204(query){
  const key=earthlinePlaceKey16537(query).replace(/ (?:usa|us|united states|united states of america)$/,'');
  if(!key)return null;
  const rows=[];
  for(const profile of EARTHLINE_US_STATE_REGISTRY_16556)
    for(const item of profile.aliases){
      const alias=earthlinePlaceKey16537(item);
      if(alias.length>=2)rows.push({profile,alias});
    }
  rows.sort((a,b)=>b.alias.length-a.alias.length);
  const hit=rows.find(r=>key===r.alias||key.endsWith(' '+r.alias));
  return hit?hit.profile:null;
}
function earthlineCandidateInUSStateV2_20261204(f,profile){
  if(!f||!profile)return false;
  const name=earthlinePlaceKey16537(profile.query);
  const code='us-'+String(profile.abbr||'').toLowerCase();
  const regions=[...(Array.isArray(f.context)?f.context:[])];
  if((f.place_type||[]).includes('region'))regions.push(f);
  for(const r of regions){
    if(!r)continue;
    const short=String(r.properties&&r.properties.short_code||r.short_code||'').toLowerCase();
    const rn=earthlinePlaceKey16537(r.text||'');
    const id=String(r.id||'').toLowerCase();
    if(short===code||((id.startsWith('region.')||!id)&&rn===name))return true;
  }
  // Only a complete comma-delimited state field is acceptable without context.
  return String(f.place_name||'').split(',').map(earthlinePlaceKey16537).includes(name);
}
function earthlineStreetKeyV2_20261204(text){
  const words=earthlinePlaceKey16537(text).replace(/^\d+[a-z]?\s+/,'').split(' ').filter(Boolean);
  const suffix={st:'street',rd:'road',ave:'avenue',blvd:'boulevard',dr:'drive',ln:'lane',ct:'court',hwy:'highway',trl:'trail',pkwy:'parkway',pl:'place'};
  return words.map(w=>suffix[w]||w).join(' ');
}
function earthlineCandidateMatchesV2_20261204(query,f,profile){
  if(!f||!Array.isArray(f.center)||!Number.isFinite(f.center[0])||!Number.isFinite(f.center[1])||
    Math.abs(f.center[0])>180||Math.abs(f.center[1])>90)return false;
  if(profile&&!earthlineCandidateInUSStateV2_20261204(f,profile))return false;
  const parts=String(query||'').split(',').map(x=>x.trim()).filter(Boolean);
  const house=(String(query||'').match(/^\s*(\d{1,6})\b/)||[])[1];
  if(house){
    if(earthlinePlaceType16537(f)!=='address')return false;
    const actual=String(f.address||'').trim()||(String(f.place_name||'').match(/^\s*(\d{1,6})\b/)||[])[1]||'';
    if(actual!==house)return false;
    const street=earthlineStreetKeyV2_20261204(parts[0]||query);
    const matched=earthlineStreetKeyV2_20261204(f.text||String(f.place_name||'').split(',')[0]);
    if(!street||!matched||!(street===matched||street.startsWith(matched+' ')))return false;
    if(parts.length>=3){
      const city=earthlinePlaceKey16537(parts[1]);
      const ctx=earthlinePlaceKey16537([f.place_name||'',...(f.context||[]).map(x=>x&&x.text||'')].join(' '));
      if(city&&!(' '+ctx+' ').includes(' '+city+' '))return false;
    }
    return true;
  }
  if(profile){
    const norm=earthlinePlaceKey16537(query).replace(/ (?:usa|us|united states|united states of america)$/,'');
    const isStateOnly=profile.aliases.some(a=>norm===earthlinePlaceKey16537(a));
    if(isStateOnly)
      return earthlinePlaceType16537(f)==='region'&&earthlinePlaceKey16537(f.text||'')===earthlinePlaceKey16537(profile.query);
    let city=parts.length>=2?earthlinePlaceKey16537(parts[0]):norm;
    for(const a of profile.aliases){
      const alias=earthlinePlaceKey16537(a);
      if(city.endsWith(' '+alias))city=city.slice(0,-alias.length-1);
    }
    if(city&&earthlinePlaceKey16537(f.text||'')!==city&&
      earthlinePlaceKey16537(String(f.place_name||'').split(',')[0])!==city)return false;
  }
  return true;
}
'''
once("window.earthlinePlaceLookupQuery16541=earthlinePlaceLookupQuery16541;\nfunction earthlineSelectPlaceCandidate16537(",
     "window.earthlinePlaceLookupQuery16541=earthlinePlaceLookupQuery16541;\n"+helpers+"function earthlineSelectPlaceCandidate16537(",
     "insert universal search guard")
once("""  const rows16537=Array.isArray(features16537)?features16537.filter(Boolean):[];
  if(!rows16537.length)return null;
  const raw16537=earthlinePlaceKey16537(query16537);""",
     """  const expectedState16537=earthlineRequestedUSStateV2_20261204(query16537);
  const rows16537=(Array.isArray(features16537)?features16537:[])
    .filter(candidate16537=>earthlineCandidateMatchesV2_20261204(query16537,candidate16537,expectedState16537));
  if(!rows16537.length)return null;
  const raw16537=earthlinePlaceKey16537(query16537);""",
     "validate every candidate before selecting any place or address")
once("""function findLoc(query){
  const q=query.trim().toLowerCase();
  if(!q)return null;
  let best=null,score=0;
  for(const g of GAZ){
    const hay=(g.q+" "+g.name+" "+g.sub).toLowerCase();
    let s=0;
    for(const w of q.split(/\\s+/))if(w.length>2&&hay.includes(w))s++;
    if(hay.includes(q))s+=4;
    if(s>score){score=s;best=g;}
  }
  return score>0?best:null;
}""".replace(r"/\\s+/", r"/\s+/"),
     """function findLoc(query){
  // Strict known-preset lookup: no fuzzy intersections across state boundaries.
  const q=earthlinePlaceKey16537(query);
  if(!q)return null;
  for(const g of GAZ){
    const aliases=[g.q,g.name,g.name+', '+g.sub,g.name+' '+g.sub]
      .filter(Boolean).map(earthlinePlaceKey16537);
    if(aliases.includes(q))return g;
  }
  return null;
}""",
     "remove unsafe legacy fuzzy location match")
once("const sameKnown15873=known15873.some(k=>k===enteredNorm15873||k.includes(enteredNorm15873)||enteredNorm15873.includes(k));",
     "const sameKnown15873=known15873.some(k=>k===enteredNorm15873);",
     "prevent partial reuse of a previous location")
once('setBusy(true,"LOCATING — 3 SECOND LIMIT");','setBusy(true,"LOCATING — 8 SECOND LIMIT");',"correct lookup time label")
once("new Promise(resolve=>setTimeout(()=>{timedOut15873=true;resolve(null);},3000))",
     "new Promise(resolve=>setTimeout(()=>{timedOut15873=true;resolve(null);},8000))",
     "give geocoder a bounded eight-second opportunity")
start_run=src.index("async function runCore15786()")
start=src.index("            }else if(mapReady()){", start_run)
end_marker="            }\n          }\n        }\n      }\n\n      if(!mapReady()){"
end=src.index(end_marker, start)
old=src[start:end+len("            }\n")]
if len(old)>2800 or 'mode:"current-map-fallback"' not in old or "search-and-map-unavailable" not in old:
    raise SystemExit("REFUSE: ambiguous old-map-center fallback")
src=src[:start]+'''            }else{
              clearAllAnalysisOutput15801("search-unresolved-fail-closed");
              M.runLocationDecision15873={mode:"unresolved-blocked",entered,timedOut:timedOut15873,at:Date.now()};
              earthlineNotice("Search could not verify this location. No analysis was run. Check the city, state and full address, then retry.");
              return false;
            }
'''+src[end+len("            }\n"):]
if src.count('id:"us-') < 50 or 'mode:"current-map-fallback"' in src[src.index('async function runCore15786()'):src.index('async function runCore15786()')+6200]:
    raise SystemExit("REFUSE: 50-state or fail-closed invariants failed")

p.write_text(src, encoding="utf-8")
print("V2 SEARCH REPAIR APPLIED: 50-state identity check, exact known places, verified address/street, no stale map fallback.")
