/** Synthetic Mapbox v5 geocoder fixture for isolated browser tests.
 * Test-only; not imported by Earthline production code. */
function earthlineFixtureIntercept() {
    window.__earthlineGeocoderMockInstalled = true;
    const originalFetch = window.fetch.bind(window);
    window.fetch = async function(input, init) {
      const raw = typeof input === 'string' ? input : String(input?.url || input);
      let url = null;
      try { url = new URL(raw, window.location.href); } catch (_) {}
      if (!url || url.hostname !== 'api.mapbox.com' ||
          !url.pathname.startsWith('/geocoding/v5/mapbox.places/'))
        return originalFetch(input, init);
      const pathSegment = url.pathname.split('/').pop() || '';
      const query = decodeURIComponent(pathSegment.replace(/\.json$/, ''));
      const isAddress = /^\s*\d{1,6}\s/.test(query);
      const mk = (state, abbr, wrong) => ({
        type: 'Feature',
        id: (isAddress ? 'address.' : 'place.') + (wrong ? 'vt' : 'ma'),
        place_type: [isAddress ? 'address' : 'place'],
        text: isAddress ? 'Main Street' : 'Haverhill',
        address: isAddress ? '123' : undefined,
        center: wrong ? [-72.8, 42.78] : [-71.078, 42.78],
        place_name: (isAddress ? '123 Main Street' : 'Haverhill') + ', Haverhill, ' + state + ', United States',
        context: [
          {id:'place.haverhill',text:'Haverhill'},
          {id:'region.'+abbr.toLowerCase(),text:state,properties:{short_code:'US-'+abbr}},
          {id:'country.us',text:'United States',properties:{short_code:'us'}}
        ],
        relevance: .95
      });
      const body = JSON.stringify({type:'FeatureCollection',features:[
        mk('Vermont','VT',true),mk('Massachusetts','MA',false)
      ]});
      return new Response(body,{status:200,headers:{'content-type':'application/json'}});
    };
}
export async function installEarthlineGeocoderFixture(context) {
  await context.addInitScript(earthlineFixtureIntercept);
}
export async function activateEarthlineGeocoderFixture(page) {
  await page.evaluate(earthlineFixtureIntercept);
  return page.evaluate(() => ({installed:!!window.__earthlineGeocoderMockInstalled,source:String(window.fetch).slice(0,110)}));
}
