const services=[
  'MASSGIS_POINTS_PRO',
  'MassGISStatewideGeocodeService',
  'MASSGIS_COMPOSITE_PRO'
];
const base='https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/';
for(const svc of services){
  const u=new URL(base+svc+'/GeocodeServer/findAddressCandidates');
  u.search=new URLSearchParams({SingleLine:'4 Summer Street, Haverhill, MA 01830',
    outSR:'4326',outFields:'*',maxLocations:'5',f:'json'});
  const control=new AbortController();
  const timer=setTimeout(()=>control.abort(),12000);
  try{
    const r=await fetch(u,{signal:control.signal,headers:{Accept:'application/json'}});
    const raw=await r.text();
    const data=JSON.parse(raw);
    console.log('MASSGIS_SERVICE_PROBE',JSON.stringify({service:svc,http:r.status,
      cors:r.headers.get('access-control-allow-origin')||null,
      error:data.error||null,
      candidates:(data.candidates||[]).slice(0,5).map(x=>({
        address:x.address,score:x.score,location:x.location,
        attrs:{Match_addr:x.attributes?.Match_addr,City:x.attributes?.City,
          Region:x.attributes?.Region,Postal:x.attributes?.Postal,
          Addr_type:x.attributes?.Addr_type,MASTER_ADDRESS_ID:x.attributes?.MASTER_ADDRESS_ID,
          MUNICIPALITY:x.attributes?.MUNICIPALITY}
      }))}));
  }catch(e){console.log('MASSGIS_SERVICE_PROBE_ERROR',svc,String(e));}
  finally{clearTimeout(timer);}
}
