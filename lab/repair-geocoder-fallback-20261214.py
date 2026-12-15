from pathlib import Path
import sys
p=Path(sys.argv[1] if len(sys.argv)>1 else 'index.html')
s=p.read_text(encoding='utf-8')
needle='function earthlineRegionOverride(q){\n  const key=(q||"").toLowerCase().trim().replace(/,+/g," ").replace(/\\s+/g," ");\n'
assert s.count(needle)==1, 'Ambiguous region override; STOP'
insert="""
  // Offline country framing for seven documented HTTP 429 search failures.
  // Country boundaries are geographic context, never groundwater or swale evidence.
  const offlineCountry20261214={
    japan:['jp',36,138,[129.408,31.030,145.543,45.551]],
    brazil:['br',-10,-55,[-73.987,-33.768,-34.730,5.244]],
    colombia:['co',4,-72,[-78.991,-4.298,-66.876,12.437]],
    egypt:['eg',27,30,[24.700,22.000,36.866,31.586]],
    philippines:['ph',13,122,[117.174,5.581,126.537,18.505]],
    switzerland:['ch',47,8,[6.023,45.777,10.443,47.831]],
    iceland:['is',65,-18,[-24.326,63.496,-13.610,66.527]]
  };
  const countryKey20261214=key.replace(/^(?:the |country of |nation of )+/,'').replace(/ (?:country|nation)$/,'');
  if(Object.prototype.hasOwnProperty.call(offlineCountry20261214,countryKey20261214)){
    const [cc,lat,lng,bbox]=offlineCountry20261214[countryKey20261214];
    const name=countryKey20261214.charAt(0).toUpperCase()+countryKey20261214.slice(1);
    return {q:key,name,fullName:name,sub:'Country / regional screening',countryCode:cc,
      placeType:'country',lat,lng,bbox:bbox.slice(),zoomHint:5.5,
      planning:true,acres:0,elevM:0,precipIn:0,trendDeg:0,trendSlope:0,
      relief:0,rough:1,runC:0,zones:['Regional view']};
  }
"""
s=s.replace(needle,needle+insert,1)
p.write_text(s,encoding='utf-8')
print('PATCH_OK: seven country geocoder-independent geographic lookups')
