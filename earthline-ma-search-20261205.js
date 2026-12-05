/* Earthline Massachusetts search, Dec 2026.
   Official US Census 2025 city centers (bundled, no billable API).
   Official Census address geocoder uses documented JSONP (no CORS).
   Strict exact city/state/address verification. Never guess an address
   or substitute an old map position. No hydrology changes. */
(function(){
  'use strict';
  const PLACE_FILE='data/jurisdiction/massachusetts-places-2025.json';
  const CENSUS='https://geocoding.geo.census.gov/geocoder/locations/address';
  let indexed=null, requestId=0;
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
    return {query,city:city.trim(),street:street.trim(),isAddress:!!street};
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
    const parts=String(m?.matchedAddress||'').split(',').map(x=>x.trim());
    if(parts.length<3||!m?.coordinates)return false;
    const wantHouse=clean(p.street).split(' ')[0], gotHouse=clean(parts[0]).split(' ')[0];
    if(wantHouse!==gotHouse)return false;
    if(streetKey(p.street)!==streetKey(parts[0]))return false;
    const state=clean(parts[2]).split(' ')[0];
    if(state!=='ma'&&state!=='massachusetts')return false;
    return clean(parts[1])===clean(p.city);
  }
  function jsonp(url,timeout=11000){
    return new Promise((resolve,reject)=>{
      const id=++requestId, name='earthlineMaCensusReply'+id;
      const script=document.createElement('script');
      let done=false,timer;
      const finish=(error,data)=>{
        if(done)return;
        done=true;clearTimeout(timer);script.remove();
        try{delete window[name]}catch(_){window[name]=undefined}
        if(error)reject(error);else resolve(data);
      };
      window[name]=data=>finish(null,data);
      script.onerror=()=>finish(new Error('Census address geocoder unavailable'));
      script.src=url+'&format=jsonp&callback='+encodeURIComponent(name);
      timer=setTimeout(()=>finish(new Error('Census address geocoder timeout')),timeout);
      document.head.appendChild(script);
    });
  }
  async function resolve(p){
    if(!p)return null;
    if(!p.isAddress){
      const list=await places();
      const matches=list.filter(x=>clean(x[0])===clean(p.city)||
        clean(x[0]).replace(/\s+(?:town|city|cdp)$/,'')===clean(p.city));
      if(matches.length!==1)return null; // Ambiguous/no-match: fail closed
      const row=matches[0];
      return result(p,p.city,Number(row[1]),Number(row[2]),'place');
    }
    const qs=new URLSearchParams({
      street:p.street, city:p.city, state:'MA', benchmark:'Public_AR_Current'
    });
    const j=await jsonp(CENSUS+'?'+qs.toString());
    const matches=j?.result?.addressMatches;
    if(!Array.isArray(matches))return null;
    const match=matches.find(m=>verifiedAddress(p,m));
    if(!match)return null;
    const lat=Number(match.coordinates.y),lng=Number(match.coordinates.x);
    return result(p,p.street,lat,lng,'address');
  }
  window.EARTHLINE_MA_SEARCH_20261205=Object.freeze({parse,resolve,clean,streetKey,verifiedAddress});
})();