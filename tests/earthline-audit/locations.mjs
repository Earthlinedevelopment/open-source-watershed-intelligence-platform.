// Earthline test-only, diagnostic location registry. No application modifications.
const states = "Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming".split("|");
const sites = [
  {name:"Rutland, Vermont",mode:"regional"},
  {name:"Essex, Vermont",mode:"property"},
  {name:"Haverhill, Massachusetts",mode:"regional"},
  {name:"Boston, Massachusetts",mode:"regional"},
  {name:"Glenwood Springs, Colorado",mode:"regional"},
  {name:"New York, New York",mode:"property"},
  {name:"Arizona",mode:"property"},
  {name:"Autauga County, Alabama",coordinates:[32.60936,-86.68074],mode:"regional",check:"inland-coast-classification"},
  {name:"Bay Area, California",mode:"regional"},
  {name:"Can Tho, Vietnam",mode:"regional"},
  {name:"Chiang Mai, Thailand",mode:"regional"},
  {name:"Laos",mode:"regional"}
];
const registry = [...states.map(name=>({name,region:"US",mode:"regional"})),...sites.map(s=>({...s,region:"diagnostic"}))];
if(states.length!==50||new Set(states).size!==50) throw Error("US state registry incomplete");
if(registry.length!==62) throw Error("Diagnostic registry incomplete");
if(import.meta.url===`file://${process.argv[1]}`) {
  process.stdout.write(JSON.stringify({status:"FIXTURES_ONLY_NOT_BROWSER_CERTIFICATION",us_states:states.length,diagnostics:sites.length,locations:registry},null,2)+"\n");
}
export {states, sites, registry};
