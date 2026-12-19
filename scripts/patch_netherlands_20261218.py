from pathlib import Path
import re
p=Path("index.html")
s=p.read_text(encoding="utf-8")
before=s
old="/* NL country screen already presents location evidence; omit the obstructive tutorial. */if(/^(?:(?:country|nation) of )?(?:the )?(?:netherlands|nederland|nederlanden|holland)(?: (?:country|nation|europe))?$/i.test(String(document.getElementById('searchInput')?.value||'').trim().replace(/\\s+/g,' '))){document.getElementById('earthlineCorridorTip16248')?.classList.remove('open');return false;}"
assert s.count(old)==1,"Netherlands help-tip code not uniquely located"
s=s.replace(old,"/* Netherlands uses the same regional corridor help as other regions. */")
needle="    return loadIGRACAquifers(b,runToken);\n  }\n  async function sourceReady"
assert s.count(needle)==1,"Regional IGRAC loader not uniquely located"
replacement=r'''    /* Netherlands: official Dutch Water Framework Directive groundwater bodies,
       NOT the continental WHYMAP polygons displayed over neighboring Belgium.
       Groundwater-body management polygons do not claim geological aquifer limits. */
    if(/(?:^|-)netherlands(?:-|$)|(?:^|-)nederland(?:-|$)|(?:^|-)holland(?:-|$)/i.test(String(runToken||''))){
      return loadDutchGroundwater20261218(runToken);
    }
    try{const mm=map();if(mm?.getLayer('earthline-nl-pdok-groundwater-20261218'))mm.setLayoutProperty('earthline-nl-pdok-groundwater-20261218','visibility','none')}catch(_){}
    return loadIGRACAquifers(b,runToken);
  }
  async function loadDutchGroundwater20261218(runToken){
    const mm=map(),layerId='earthline-nl-pdok-groundwater-20261218',sourceId='earthline-nl-pdok-source-20261218';
    if(!mm||!isCurrentRun(runToken))return 0;
    const bases=[
      'https://service.pdok.nl/ihw/gebiedsbeheer/krw-grondwaterlichamen/wms/v1_0',
      'https://service.pdok.nl/ihw/krw-grondwaterlichamen-geharmoniseerd/wms/v1_0'
    ];
    let chosen=null,reason='';
    for(const base of bases){
      try{
        const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
        let r;
        try{r=await fetch(base+'?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetCapabilities',{mode:'cors',cache:'default',signal:ctl.signal})}
        finally{clearTimeout(timer)}
        if(!r.ok)throw Error('PDOK HTTP '+r.status);
        const doc=new DOMParser().parseFromString(await r.text(),'application/xml');
        if(doc.getElementsByTagName('parsererror').length)throw Error('PDOK capabilities XML error');
        const candidates=Array.from(doc.getElementsByTagName('Layer')).map(el=>{
          const field=k=>Array.from(el.children).find(x=>x.localName===k)?.textContent?.trim()||'';
          return {name:field('Name'),title:field('Title')};
        }).filter(x=>x.name);
        const match=candidates.find(x=>/groundwater|grondwater/i.test(x.name+' '+x.title))||candidates[0];
        if(!match)throw Error('PDOK service has no named map layer');
        chosen={base,layer:match.name,title:match.title};break;
      }catch(error){reason=String(error&&error.message||error)}
    }
    if(!isCurrentRun(runToken))return 0;
    guardedSetGeo(runToken,mm,IDS.aquifer,EMPTY,'nl-no-continental-polygons');
    if(!chosen){
      const audit={runToken,state:'official-source-unavailable',error:reason,
        source:'PDOK / Informatiehuis Water',note:'Dutch groundwater bodies unavailable. No Belgian polygons substituted.'};
      window.EARTHLINE_NL_GROUNDWATER_AUDIT_20261218=audit;
      recordRun('nl_dutch_groundwater_source_failed',runToken,audit);
      return 0;
    }
    try{
      ensureLayers();
      const tiles=chosen.base+'?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS='+
        encodeURIComponent(chosen.layer)+'&STYLES=&FORMAT=image%2Fpng&TRANSPARENT=TRUE&SRS=EPSG%3A3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256';
      if(mm.getLayer(layerId))mm.removeLayer(layerId);
      if(mm.getSource(sourceId))mm.removeSource(sourceId);
      mm.addSource(sourceId,{type:'raster',tiles:[tiles],tileSize:256});
      mm.addLayer({id:layerId,type:'raster',source:sourceId,
        layout:{visibility:'visible'},paint:{'raster-opacity':0.58,'raster-fade-duration':0}},beforeLabels(mm));
      regionalAquiferSource='PDOK / Informatiehuis Water — Dutch KRW groundwater bodies';
      regionalAquiferBoundaryClass='official groundwater management bodies; not geological aquifer boundaries';
      const audit={runToken,state:'official-pdok-map-layer-added',endpoint:chosen.base,
        layer:chosen.layer,title:chosen.title,source:regionalAquiferSource,
        boundaryClass:regionalAquiferBoundaryClass,at:new Date().toISOString()};
      window.EARTHLINE_NL_GROUNDWATER_AUDIT_20261218=audit;
      window.EARTHLINE_REGIONAL_AQUIFER_AUDIT_16126={
        source:regionalAquiferSource,boundaryClass:regionalAquiferBoundaryClass,
        transport:'pdok-wms',features:null,loadedAt:audit.at};
      recordRun('nl_dutch_groundwater_published',runToken,audit);
      return 1; /* one official source layer, not a count of aquifer polygons */
    }catch(error){
      const audit={runToken,state:'pdok-map-layer-error',error:String(error&&error.message||error)};
      window.EARTHLINE_NL_GROUNDWATER_AUDIT_20261218=audit;
      recordRun('nl_dutch_groundwater_layer_failed',runToken,audit);
      return 0;
    }
  }
  async function sourceReady'''
s=s.replace(needle,replacement)
assert s!=before and s.count("loadDutchGroundwater20261218")==2
assert s.count("NL country screen already presents")==0
p.write_text(s,encoding="utf-8")
print("Repair changed only Netherlands groundwater source and regional popup suppression:",len(before),len(s))
