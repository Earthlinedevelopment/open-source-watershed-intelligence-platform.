/* Earthline Massachusetts search, Dec 2026.
   Official US Census 2025 city centers (bundled, no billable API).
   Official MassGIS master address points are verified before property targeting.
   Strict exact city/state/address verification. Never guess an address
   or substitute an old map position. No hydrology changes. */
(function(){
  'use strict';
  const PLACE_FILE='data/jurisdiction/massachusetts-places-2025.json';
  const MASSGIS='https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/MASSGIS_POINTS_PRO/GeocodeServer/findAddressCandidates';
  let indexed=null;
  const clean=v=>String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
  const isMA=s=>/^(?:massachusetts|ma|state of massachusetts)$/i.test(String(s||'').trim());
  function parse(raw){
    const query=String(raw||'').trim();
    const parts=query.split(',').map(x=>x.trim()).filter(Boolean);
    if(parts.length>=2&&/^usa$|^united states(?: of america)?$/i.test(parts[parts.length-1]))parts.pop();
    let city='',street='',state='';
    if(parts.length===2){ city=parts[0];state=parts[1]; }
    else if(parts.length===3){street=parts[0];city=parts[1];state=parts[2];}
    else if(parts.length===1){
      const m=query.match(/^(.+?)\s+(Massachusetts|MA)$/i);
      if(m){city=m[1];state=m[2];}
    }
    if(!isMA(state)||!city||/^\d/.test(city))return null;
    if(street&&!/^\d{1,6}[a-z]?\s+\S/i.test(street))return null;
    /* Verified spelling correction: HARVERHILL is Haverhill in Massachusetts. */
    const verifiedCity=clean(city)==='harverhill'?'Haverhill':city.trim();
    return {query,city:verifiedCity,street:street.trim(),isAddress:!!street};
  }
  async function places(){
    if(!indexed)indexed=fetch(PLACE_FILE,{cache:'force-cache'}).then(async r=>{
      if(!r.ok)throw new Error('Census MA index HTTP '+r.status);
      const j=await r.json();
      if(j.source!=='US Census 2025 National Places Gazetteer'||j.scope!=='Massachusetts'||
         !Array.isArray(j.places)||j.places.length<240)
        throw new Error('Invalid official Massachusetts municipality index');
      return j.places;
    }).catch(e=>{indexed=null;throw e});
    return indexed;
  }

  /* MassGIS officially lists all 351 municipalities. The Census Places
     Gazetteer is not a complete list of Massachusetts towns. Fail closed
     unless an exact municipality name and source centroid are returned. */
  const MUNICIPALITIES='https://services1.arcgis.com/hGdibHYSPO59RG1h/arcgis/rest/services/Massachusetts_Municipalities/FeatureServer/1/query';
  async function municipality(p){
    const name=String(p.city||'').trim();
    if(!/^[A-Za-z][A-Za-z .'-]{1,59}$/.test(name))return null;
    const qs=new URLSearchParams({
      where:"UPPER(TOWN) = '"+name.toUpperCase().replace(/'/g,"''")+"'",
      outFields:'TOWN',returnGeometry:'true',returnCentroid:'true',
      outSR:'4326',f:'json'
    });
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),9000);
    try{
      const r=await fetch(MUNICIPALITIES+'?'+qs.toString(),{mode:'cors',cache:'force-cache',signal:ctl.signal});
      if(!r.ok)throw new Error('MassGIS municipalities HTTP '+r.status);
      const data=await r.json();
      const exact=(data.features||[]).filter(f=>clean(f.attributes?.TOWN)===clean(name));
      if(exact.length!==1)return null;
      const c=exact[0].centroid;
      if(!c)return null;
      const loc=result(p,name,Number(c.y),Number(c.x),'place');
      if(loc)loc.sourceEvidence='MassGIS · Massachusetts municipal boundaries (351 municipalities)';
      return loc;
    }finally{clearTimeout(timer);}
  }

  function result(p,name,lat,lng,placeType){
    if(!Number.isFinite(lat)||!Number.isFinite(lng)||
       lat<41.1||lat>43.0||lng< -73.6||lng> -69.7)
      return null;
    const sub=placeType==='address'?p.city+', Massachusetts, USA':'Massachusetts, USA';
    const fullName=placeType==='address'
      ? name+', '+p.city+', Massachusetts, USA'
      : name+', Massachusetts, USA';
    return {
      q:clean(p.query), name, sub, fullName,
      lat,lng, zoomHint:placeType==='address'?18:11, placeType,
      countryCode:'us',acres:20,elevM:0,precipIn:46.1,
      trendDeg:180,trendSlope:6,relief:8,rough:1,runC:0.35,
      zones:placeType==='address'?['Full Parcel']:['Full View']
    };
  }
  function streetKey(v){
    const suffix={st:'street',rd:'road',ave:'avenue',av:'avenue',
      blvd:'boulevard',dr:'drive',ln:'lane',ct:'court',pl:'place',
      pkwy:'parkway',hwy:'highway',ter:'terrace',cir:'circle',trl:'trail'};
    return clean(v).replace(/^\d+[a-z]?\s+/,'')
      .split(' ').map(x=>suffix[x]||x).join(' ');
  }
  function verifiedAddress(p,m){
    const fields=m?.attributes||{};
    const parts=String(fields.Match_addr||m?.address||'').split(',').map(x=>x.trim());
    if(parts.length<3||!m?.location||Number(m.score)<99||
       String(fields.Addr_type||'')!=='PointAddress'||
       !String(fields.MASTER_ADDRESS_ID||'').trim())return false;
    const wantHouse=clean(p.street).split(' ')[0],gotHouse=clean(parts[0]).split(' ')[0];
    if(wantHouse!==gotHouse||streetKey(p.street)!==streetKey(parts[0]))return false;
    if(clean(parts[1])!==clean(p.city)||clean(parts[2]).split(' ')[0]!=='ma')return false;
    if(clean(fields.City)!==clean(p.city)||clean(fields.MUNICIPALITY)!==clean(p.city))return false;
    if(String(fields.Region||'').trim().toUpperCase()!=='MA')return false;
    return Number.isFinite(Number(m.location.x))&&Number.isFinite(Number(m.location.y));
  }
  async function massgisCandidates(p){
    const qs=new URLSearchParams({
      SingleLine:p.street+', '+p.city+', MA',outSR:'4326',outFields:'*',
      maxLocations:'10',f:'json'
    });
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),11000);
    try{
      const r=await fetch(MASSGIS+'?'+qs.toString(),{mode:'cors',cache:'no-store',signal:ctl.signal});
      if(!r.ok)throw new Error('MassGIS address service HTTP '+r.status);
      const data=await r.json();
      if(!Array.isArray(data?.candidates))throw new Error('MassGIS address response malformed');
      return data.candidates;
    }finally{clearTimeout(timer);}
  }
  async function resolve(p){
    if(!p)return null;
    if(!p.isAddress){
      const list=await places();
      const matches=list.filter(x=>clean(x[0])===clean(p.city)||
        clean(x[0]).replace(/\s+(?:town|city|cdp)$/,'')===clean(p.city));
      if(matches.length!==1)return municipality(p); // Census Places omits many towns; exact MassGIS fallback
      const row=matches[0];
      return result(p,p.city,Number(row[1]),Number(row[2]),'place');
    }
    const matches=await massgisCandidates(p);
    const match=matches.find(m=>verifiedAddress(p,m));
    if(!match)return null;
    const lat=Number(match.location.y),lng=Number(match.location.x);
    const loc=result(p,p.street,lat,lng,'address');
    if(loc)loc.sourceEvidence='MassGIS Master Address Points · PointAddress';
    return loc;
  }
  window.EARTHLINE_MA_SEARCH_20261205=Object.freeze({parse,resolve,clean,streetKey,verifiedAddress});
})();