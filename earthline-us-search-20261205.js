/* Earthline — free official US Census place search.
   2025 national places Gazetteer: populated place centers, NOT property addresses.
   Ambiguous or unmatched names fail closed. Paid geocoding is not enabled. */
(function(root){
'use strict';
const INDEX='data/jurisdiction/us-places-2025.json';
const STATES=Object.freeze({AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming',DC:'District of Columbia'});
const normalize=v=>String(v||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
let promise=null;
function stateCode(v){const s=normalize(v);return Object.keys(STATES).find(k=>normalize(k)===s||normalize(STATES[k])===s)||null;}
function parse(raw){
 const query=String(raw||'').trim();if(!query||/^\d/.test(query))return null;
 const parts=query.split(',').map(x=>x.trim()).filter(Boolean);
 if(parts.length>1&&/^(?:usa|us|united states(?: of america)?)$/i.test(parts[parts.length-1]))parts.pop();
 let city='',state=null;
 if(parts.length===2){city=parts[0];state=stateCode(parts[1]);if(!state)return null;}
 else if(parts.length===1){
   let s=parts[0];
   if(/\b\d{5}(?:-\d{4})?\b/.test(s))return null;
   const suffix=Object.entries(STATES).sort((a,b)=>b[1].length-a[1].length);
   for(const [abbr,full] of suffix){
     const f=full.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
     const m=s.match(new RegExp('^(.+?)\\s+(?:'+f+'|'+abbr+')$','i'));
     if(m){city=m[1].trim();state=abbr;break;}
   }
   if(!state)city=s;
 }else return null;
 if(!/^[\p{L}][\p{L} .'\-]{0,89}$/u.test(city))return null;
 return {query,city,state};
}
async function places(){
 if(!promise)promise=fetch(INDEX,{cache:'force-cache'}).then(async r=>{
  if(!r.ok)throw Error('Census US places HTTP '+r.status);
  const j=await r.json();
  if(j.source!=='US Census 2025 National Places Gazetteer'||!Array.isArray(j.places)||j.places.length<30000)
    throw Error('Census US place index verification failed');
  const states=new Set(j.places.map(x=>x[1]));if(states.size<50)throw Error('Census US states incomplete');
  return j.places;
 }).catch(e=>{promise=null;throw e;});
 return promise;
}
async function resolve(p){
 if(!p)return null;
 const rows=(await places()).filter(x=>normalize(x[0])===normalize(p.city)&&(!p.state||x[1]===p.state));
 if(!rows.length)return null;
 const distinct=new Map(rows.map(x=>[x[1]+'|'+x[2]+'|'+x[3],x]));
 if(distinct.size!==1)return null; // Never guess between same-name places.
 const row=[...distinct.values()][0],lat=Number(row[2]),lng=Number(row[3]),code=row[1];
 if(!Number.isFinite(lat)||!Number.isFinite(lng)||!STATES[code])return null;
 const fullName=row[0]+', '+STATES[code]+', USA';
 return {q:normalize(p.query),name:row[0],sub:STATES[code]+', USA',fullName,
  lat,lng,zoomHint:11,placeType:'place',countryCode:'us',stateCode:code,
  regionalMode:true,propertyMode:false,planning:true,
  acres:0,elevM:0,precipIn:30,trendDeg:180,trendSlope:6,relief:8,rough:1,runC:0.35,
  zones:['Full View'],sourceEvidence:'US Census 2025 National Places Gazetteer · place center (not a street address)'};
}
root.EARTHLINE_US_SEARCH_20261205=Object.freeze({parse,resolve,normalize,stateCode});
})(typeof window!=='undefined'?window:globalThis);
