from pathlib import Path
p=Path('index.html')
s=p.read_text(encoding='utf-8')
old="""    try{const mm=map();if(mm?.getLayer('earthline-nl-pdok-groundwater-20261218'))mm.setLayoutProperty('earthline-nl-pdok-groundwater-20261218','visibility','none')}catch(_){}"""
new="""    try{const mm=map();for(const id of ['earthline-nl-pdok-groundwater-20261218','earthline-nl-groundwater-name-labels-20261219'])if(mm?.getLayer(id))mm.setLayoutProperty(id,'visibility','none')}catch(_){}"""
assert s.count(old)==1, 'Netherlands layer reset not uniquely found'
s=s.replace(old,new)
needle="""        layout:{visibility:'visible'},paint:{'raster-opacity':0.58,'raster-fade-duration':0}},beforeLabels(mm));
      regionalAquiferSource='PDOK / Informatiehuis Water — Dutch KRW groundwater bodies';"""
assert s.count(needle)==1, 'Dutch raster insertion point not unique'
replacement="""        layout:{visibility:'visible'},paint:{'raster-opacity':0.58,'raster-fade-duration':0}},beforeLabels(mm));
      /* Names and point locations verified against PDOK GetFeatureInfo on
         2026-12-19. Points identify the groundwater management body present
         at each sample, NOT its exact boundary, hydrostratigraphy or recharge
         potential. Existing WMS remains the sole source of mapped extent. */
      const labelId='earthline-nl-groundwater-name-labels-20261219';
      const labelSourceId='earthline-nl-groundwater-name-source-20261219';
      const pdokNames=[
        {name:'Zout Rijn-West',code:'NLGW0011',point:[4.90,52.37]},
        {name:'Deklaag Rijn-West',code:'NLGW0012',point:[5.12,52.09]},
        {name:'Zand Eems',code:'NLGW0001',point:[6.57,53.22]},
        {name:'Zand Rijn-Oost',code:'NLGW0003',point:[6.10,52.51]},
        {name:'Zand Maas',code:'NLGW0006',point:[5.48,51.44]}
      ];
      const labels={type:'FeatureCollection',features:pdokNames.map(x=>({
        type:'Feature',geometry:{type:'Point',coordinates:x.point},
        properties:{name:x.name,code:x.code,classification:'KRW groundwater body · PDOK/IHW'}
      }))};
      if(!mm.getSource(labelSourceId))mm.addSource(labelSourceId,{type:'geojson',data:labels});
      else mm.getSource(labelSourceId).setData(labels);
      if(!mm.getLayer(labelId))mm.addLayer({
        id:labelId,type:'symbol',source:labelSourceId,
        layout:{visibility:'visible','text-field':['get','name'],
          'text-font':['Open Sans Semibold','Arial Unicode MS Bold'],
          'text-size':['interpolate',['linear'],['zoom'],5,11,8,14],
          'text-offset':[0,0],'text-anchor':'center',
          'text-allow-overlap':false,'text-ignore-placement':false},
        paint:{'text-color':'#ffe1a1','text-halo-color':'#09202d',
          'text-halo-width':2.5,'text-halo-blur':0.25}
      });
      else mm.setLayoutProperty(labelId,'visibility','visible');
      mm.moveLayer(labelId);
      window.EARTHLINE_NL_GROUNDWATER_LABEL_AUDIT_20261219={
        runToken,source:'PDOK GetFeatureInfo verified 2026-12-19',count:labels.features.length,
        classification:'Official groundwater-body management units; not aquifer boundaries',
        codes:pdokNames.map(x=>x.code)
      };
      regionalAquiferSource='PDOK / Informatiehuis Water — Dutch KRW groundwater bodies';"""
s=s.replace(needle,replacement)
assert s.count('earthline-nl-groundwater-name-labels-20261219')==2
assert s.count('earthline-la-stormwater-case-20261219')==1
assert s.count('async function loadDutchGroundwater20261218')==1
assert s.count('Regional corridors are clickable')>=1
p.write_text(s,encoding='utf-8')
print('Netherlands sourced labels inserted; LA citation and corridor tip preserved.')
