// iDE Global country-program coverage, source: https://www.ideglobal.org/where-we-work
// TEST-ONLY registry. These are countries, not verified project-site coordinates.
const ideCountries = [
 {country:"Ethiopia",continent:"Africa"},
 {country:"Ghana",continent:"Africa"},
 {country:"Kenya",continent:"Africa"},
 {country:"Madagascar",continent:"Africa"},
 {country:"Mozambique",continent:"Africa"},
 {country:"Zambia",continent:"Africa"},
 {country:"Bangladesh",continent:"Asia"},
 {country:"Cambodia",continent:"Asia"},
 {country:"Nepal",continent:"Asia"},
 {country:"Vietnam",continent:"Asia"},
 {country:"Honduras",continent:"Central America"},
 {country:"Nicaragua",continent:"Central America"}
];
if (ideCountries.length!==12 || new Set(ideCountries.map(x=>x.country)).size!==12) throw Error("iDE registry incomplete");
if (import.meta.url===`file://${process.argv[1]}`) {
 console.log(JSON.stringify({status:"COUNTRY_FIXTURES_ONLY_NOT_EARTHLINE_RUNTIME_TESTED",source:"https://www.ideglobal.org/where-we-work",countries:ideCountries},null,2));
}
export {ideCountries};
