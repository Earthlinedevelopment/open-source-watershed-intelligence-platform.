import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(root,p),'utf8');
let checks=0;
function check(value,label){assert.ok(value,label);checks++}
function section(h,start,end){const a=h.indexOf(start),b=h.indexOf(end,a);assert.ok(a>=0&&b>a,start);return h.slice(a,b)}
const alias=read('v2/index.html');
const redirectScripts=[...alias.matchAll(/<script>([\s\S]*?)<\/script>/g)];
check(redirectScripts.length===1&&!alias.includes('async function makeSwales('),'V2 is an alias, not a second engine');
for(const href of ['https://earthlinedevelopment.org/v2/','https://earthlinedevelopment.org/v2/index.html?query=Michigan#swales-explained']){
  const u=new URL(href);let target=null;
  new Function('location','URL',redirectScripts[0][1])({href,search:u.search,hash:u.hash,replace:x=>{target=x}},URL);
  check(target==='https://earthlinedevelopment.org/'+u.search+u.hash,'canonical URL retains parameters and tab');
}
for(const path of ['index.html']){
  const h=read(path),files={};
  let scripts=0;
  for(const [,attrs,code] of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
    if(/\bsrc\s*=/.test(attrs)||/type=["'](?:application\/json|application\/ld\+json|importmap|text\/plain)/i.test(attrs))continue;
    new Function(code);scripts++;
  }
  check(scripts>0,path+' inline JavaScript');
  const {select,profile,states}=new Function('window',section(h,'function earthlinePlaceKey16537(','function earthlineRegionOverride(q)')+';return {select:earthlineSelectPlaceCandidate16537,profile:earthlineJurisdictionProfile16549,states:EARTHLINE_US_STATE_REGISTRY_16556};')({});
  check(states.length===50,'all 50 states');
  for(const p of states)if(!['VT','MI'].includes(p.abbr))files[p.abbr]=JSON.parse(read('census-2024/'+p.abbr+'.json'));
  const mockFetch=async url=>{const code=url.match(/\/([A-Z]{2})\.json$/)[1];return {ok:!!files[code],json:async()=>files[code]}};
  const {local,census,embedded,counts}=new Function('window','fetch','AbortSignal',section(h,'  const censusVTMI=','  async function resolveSearch(q,runToken)')+';return {local:censusPlaceVTMI,census:usPlaceByState,embedded:censusVTMI,counts:censusPlaceCounts2024};')({EARTHLINE_US_STATE_REGISTRY_16556:states},mockFetch,{timeout:()=>null});
  for(const code of ['MI','VT'])files[code]=embedded.filter(x=>x[0]===code);
  const ctx=(p,town='Example City')=>[{id:'place.1',text:town},{id:'region.1',text:p.query,short_code:'US-'+p.abbr},{id:'country.1',text:'United States',short_code:'us'}];
  const city=(name,p)=>({text:name,place_name:name+', '+p.query+', United States',place_type:['place'],context:ctx(p),relevance:.99});
  const address=(street,p,house='61',town='Example City')=>({text:street,address:house,place_name:house+' '+street+', '+town+', '+p.query+', United States',place_type:['address'],context:ctx(p,town),relevance:.97});
  for(const p of states)check(files[p.abbr].length>counts[p.abbr]&&files[p.abbr].every(r=>r[0]===p.abbr&&Number.isFinite(r[2])&&Number.isFinite(r[3])),p.abbr+' pinned Census data');
  for(let round=0;round<7;round++)for(let i=0;i<states.length;i++){
    const p=states[i],wrong=states[(i+1)%states.length],rows=files[p.abbr].slice(0,counts[p.abbr]),freq={};
    for(const r of rows)freq[r[1]]=(freq[r[1]]||0)+1;
    const [code,name,lat,lng]=rows.filter(r=>/ city$/i.test(r[1])&&freq[r[1]]===1)[round]||rows.find(r=>freq[r[1]]===1);
    const aliases=[p.query,p.abbr,p.query+', USA','State of '+p.query,p.query+' state',p.abbr+', United States',p.query+', United States of America'];
    check(profile(aliases[round])?.abbr===p.abbr,'state alias '+aliases[round]);
    const q=name+', '+(round%2?p.abbr:p.query)+(round%3===0?', USA':'');
    const found=await (['VT','MI'].includes(code)?local(q):census(q));
    check(found?.lat===lat&&found?.lng===lng&&found?.placeType==='place','Census '+q);
    const target=city('Example City',p),bad=city('Example City',wrong),unrelated=city('Unrelated',p),cq='Example City, '+p.query;
    check(select(cq,[bad,unrelated,target])===target,'correct state city '+cq);
    check(select(cq,[bad,unrelated])===null,'wrong state city rejected '+cq);
    const a=address('Main Street',p),otherState=address('Main Street',wrong),otherStreet=address('Oak Lane',p),otherTown=address('Main Street',p,'61','Other Town'),aq='61 Main St, Example City, '+p.abbr;
    check(select(aq,[otherState,otherStreet,otherTown,a])===a,'correct address '+aq);
    check(select(aq,[target,otherState,otherStreet,otherTown])===null,'wrong address rejected '+aq);
    check(select('61 Main St',[target])===null,'city not accepted as address');
  }
  for(const [q,lat,lng] of [['St. Albans, Vermont',44.811538,-73.084462],['Saint Albans, VT',44.811538,-73.084462],['Burlington, Vermont',44.491927,-73.238882],['Burlington, Michigan',42.103795,-85.077531],['Traverse City, Michigan',44.754309,-85.603011],['Traverse City city, MI',44.754309,-85.603011]]){
    const r=local(q);check(r?.lat===lat&&r?.lng===lng,q);
  }
  // Exercise the real resolver with delayed state responses, in reverse completion order.
  const resolverCode=section(h,'  async function resolveSearch(q,runToken)','  function setRasterOpacity');
  const clearCode=section(h,'  function clearForSubmission(token,q){','  async function withTimeout');
  for(let i=0;i<7;i++){
    const w={},model={searchGen:0};let active='old',release;
    const gate=new Promise(r=>release=r),pack=p=>({location:{name:p.query,lng:p.query==='Michigan'?-85:-72,lat:44,bbox:[-85,42,-80,45],zoomHint:5},profileId:p.id});
    const fn=new Function('window','state','key','PRESETS','earthlineJurisdictionProfile16549','censusPlaceVTMI','usPlaceByState','isCurrentRun','earthlineResolveAtomicUSStatePackage16556',resolverCode+';return resolveSearch;')(w,()=>model,q=>q.toLowerCase(),{},q=>({query:q,id:q}),()=>null,async()=>null,t=>t===active,p=>p.query==='Vermont'?gate.then(()=>pack(p)):Promise.resolve(pack(p)));
    const first=fn('Vermont','old').catch(e=>e.message);await Promise.resolve();active='new';const second=await fn('Michigan','new');release();const stale=await first;
    check(stale==='search superseded'&&second.name==='Michigan'&&model.loc.name==='Michigan'&&w.EARTHLINE_ACTIVE_JURISDICTION_PACKAGE_16556.profileId==='Michigan','late older state response must not take ownership');
    const w2={EARTHLINE_ACTIVE_JURISDICTION_PACKAGE_16556:{profileId:'us-vt'}},m2={searchGen:3,jurisdictionPackage16556:{profileId:'us-vt'}},doc={documentElement:{dataset:{}},getElementById:()=>null};
    const clear=new Function('window','state','map','document','earthlineSupersedePropertyForNewSearch16327','clearLive','setRasterOpacity','IDS','recordRun','setRunStatus','setTimeout',clearCode+';return clearForSubmission;')(w2,()=>m2,()=>({getLayer:()=>null,getSource:()=>null}),doc,()=>false,()=>{},()=>{},{},()=>{},()=>{},()=>{});
    clear('new','Traverse City, Michigan');
    check(w2.EARTHLINE_ACTIVE_JURISDICTION_PACKAGE_16556===null&&m2.jurisdictionPackage16556===null&&m2.searchGen===4&&w2.EARTHLINE_ACTIVE_RUN_TOKEN_16151==='new','clear prior jurisdiction clip and invalidate prior geocode');
  }
  console.log(path+': '+scripts+' scripts parse; 7 rounds across 50 states passed (Census and mocked geocoder/lifecycle).');
}
console.log(checks+' assertions passed. No live services or scientific-output certification in this test.');
