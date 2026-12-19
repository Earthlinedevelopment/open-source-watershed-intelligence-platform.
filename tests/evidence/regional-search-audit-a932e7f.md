# Earthline regional search audit

The live audit started on a932e7f. The state run overlapped the rollout of a66e929. [Workflow and logs](https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/50554640219). The checks cover the named searches below. Passing does not certify hydrogeology, correct geographic identity, or local property suitability. Country runs check regional publication and timing, generated versus displayed counts, and reported safety flags. The state test also uses a 15-second engine threshold.

## Netherlands follow-up on a66e929

[V1 and V2](https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/50555743214) passed the Netherlands, Amsterdam, Rotterdam, repeat Netherlands and Vermont checks. The Switzerland control failed on V2 only. [Additional V1 tests](https://github.com/Earthlinedevelopment/open-source-watershed-intelligence-platform./actions/runs/50556092844) passed in Groningen, Leeuwarden, Assen, Zwolle, Utrecht, Lelystad, Arnhem, The Hague, Middelburg, Eindhoven, Maastricht and Nuenen. The tests checked for rendered REGIS II symbols and the PDOK layer being enabled. All 2,503 qualified PDOK place names matched the source coordinates in a separate resolver test.

Source: [TNO Geological Survey of the Netherlands REGIS II](https://www.dinodata.nl/opendap/REGIS/REGIS.nc.html). First positive kD in model layer order at 5 km intervals, 1,625 samples. PDOK KRW areas are management units. Neither layer establishes local recharge suitability.

## U.S. states

50 of 50 passed.

|State|Result|Core ms|Generated|Visible|Timeout|Hard audit failure|Page errors|
|---|---|---:|---:|---:|---|---|---:|
Alabama | Pass | 10842 | 192 | 192 | false | false | 0
Alaska | Pass | 9493 | 158 | 158 | false | false | 0
Arizona | Pass | 8072 | 192 | 192 | false | false | 0
Arkansas | Pass | 11263 | 192 | 192 | false | false | 0
California | Pass | 7514 | 156 | 156 | false | false | 0
Colorado | Pass | 7910 | 192 | 192 | false | false | 0
Connecticut | Pass | 5269 | 151 | 151 | false | false | 0
Delaware | Pass | 4844 | 93 | 93 | false | false | 0
Florida | Pass | 7068 | 119 | 119 | false | false | 0
Georgia | Pass | 5897 | 192 | 192 | false | false | 0
Hawaii | Pass | 3281 | 77 | 77 | false | false | 0
Idaho | Pass | 8474 | 176 | 176 | false | false | 0
Illinois | Pass | 5650 | 192 | 192 | false | false | 0
Indiana | Pass | 8931 | 192 | 192 | false | false | 0
Iowa | Pass | 10331 | 192 | 192 | false | false | 0
Kansas | Pass | 7601 | 192 | 192 | false | false | 0
Kentucky | Pass | 9017 | 176 | 176 | false | false | 0
Louisiana | Pass | 9275 | 167 | 167 | false | false | 0
Maine | Pass | 7482 | 168 | 168 | false | false | 0
Maryland | Pass | 8334 | 134 | 134 | false | false | 0
Massachusetts | Pass | 5693 | 138 | 138 | false | false | 0
Michigan | Pass | 4470 | 138 | 138 | false | false | 0
Minnesota | Pass | 6312 | 180 | 180 | false | false | 0
Mississippi | Pass | 9025 | 192 | 192 | false | false | 0
Missouri | Pass | 9220 | 184 | 184 | false | false | 0
Montana | Pass | 10853 | 192 | 192 | false | false | 0
Nebraska | Pass | 8580 | 192 | 192 | false | false | 0
Nevada | Pass | 9028 | 188 | 188 | false | false | 0
New Hampshire | Pass | 6475 | 176 | 176 | false | false | 0
New Jersey | Pass | 7941 | 171 | 171 | false | false | 0
New Mexico | Pass | 8084 | 192 | 192 | false | false | 0
New York | Pass | 7714 | 146 | 146 | false | false | 0
North Carolina | Pass | 7027 | 176 | 176 | false | false | 0
North Dakota | Pass | 9958 | 192 | 192 | false | false | 0
Ohio | Pass | 7208 | 192 | 192 | false | false | 0
Oklahoma | Pass | 8198 | 172 | 172 | false | false | 0
Oregon | Pass | 9434 | 192 | 192 | false | false | 0
Pennsylvania | Pass | 11126 | 192 | 192 | false | false | 0
Rhode Island | Pass | 3738 | 80 | 80 | false | false | 0
South Carolina | Pass | 6317 | 180 | 180 | false | false | 0
South Dakota | Pass | 7439 | 192 | 192 | false | false | 0
Tennessee | Pass | 11125 | 192 | 192 | false | false | 0
Texas | Pass | 8607 | 175 | 175 | false | false | 0
Utah | Pass | 9151 | 192 | 192 | false | false | 0
Vermont | Pass | 7082 | 184 | 184 | false | false | 0
Virginia | Pass | 5581 | 168 | 168 | false | false | 0
Washington | Pass | 9329 | 192 | 192 | false | false | 0
West Virginia | Pass | 7937 | 157 | 157 | false | false | 0
Wisconsin | Pass | 7860 | 176 | 176 | false | false | 0
Wyoming | Pass | 9507 | 192 | 192 | false | false | 0

## Countries and territories

13 of 250 passed. The test used unqualified common names. A name match can be ambiguous, especially Georgia.

|Search|ISO|Result|Observed issue|
|---|---|---|---|
Afghanistan | AF | Fail | location search did not resolve
Åland Islands | AX | Fail | location search did not resolve
Albania | AL | Fail | location search did not resolve
Algeria | DZ | Fail | location search did not resolve
American Samoa | AS | Fail | location search did not resolve
Andorra | AD | Fail | location search did not resolve
Angola | AO | Fail | location search did not resolve
Anguilla | AI | Fail | location search did not resolve
Antarctica | AQ | Fail | location search did not resolve
Antigua and Barbuda | AG | Fail | Property analysis instead of regional
Argentina | AR | Fail | location search did not resolve
Armenia | AM | Fail | location search did not resolve
Aruba | AW | Fail | location search did not resolve
Australia | AU | Fail | location search did not resolve
Austria | AT | Fail | location search did not resolve
Azerbaijan | AZ | Fail | location search did not resolve
Bahamas | BS | Fail | location search did not resolve
Bahrain | BH | Fail | location search did not resolve
Bangladesh | BD | Fail | location search did not resolve
Barbados | BB | Fail | location search did not resolve
Belarus | BY | Fail | location search did not resolve
Belgium | BE | Fail | location search did not resolve
Belize | BZ | Fail | location search did not resolve
Benin | BJ | Fail | location search did not resolve
Bermuda | BM | Fail | location search did not resolve
Bhutan | BT | Fail | location search did not resolve
Bolivia | BO | Fail | location search did not resolve
Bosnia and Herzegovina | BA | Fail | Property analysis instead of regional
Botswana | BW | Fail | location search did not resolve
Bouvet Island | BV | Fail | Context timeout
Brazil | BR | Pass | —
British Indian Ocean Territory | IO | Fail | location search did not resolve
British Virgin Islands | VG | Fail | location search did not resolve
Brunei | BN | Fail | location search did not resolve
Bulgaria | BG | Fail | location search did not resolve
Burkina Faso | BF | Fail | location search did not resolve
Burundi | BI | Fail | location search did not resolve
Cambodia | KH | Pass | —
Cameroon | CM | Fail | location search did not resolve
Canada | CA | Fail | Context timeout
Cape Verde | CV | Fail | location search did not resolve
Caribbean Netherlands | BQ | Fail | location search did not resolve
Cayman Islands | KY | Fail | location search did not resolve
Central African Republic | CF | Fail | location search did not resolve
Chad | TD | Fail | location search did not resolve
Chile | CL | Fail | location search did not resolve
China | CN | Fail | location search did not resolve
Christmas Island | CX | Fail | Context timeout
Cocos (Keeling) Islands | CC | Fail | location search did not resolve
Colombia | CO | Pass | —
Comoros | KM | Fail | location search did not resolve
Cook Islands | CK | Fail | location search did not resolve
Costa Rica | CR | Fail | location search did not resolve
Croatia | HR | Fail | location search did not resolve
Cuba | CU | Fail | location search did not resolve
Curaçao | CW | Fail | location search did not resolve
Cyprus | CY | Fail | location search did not resolve
Czechia | CZ | Fail | location search did not resolve
Denmark | DK | Fail | location search did not resolve
Djibouti | DJ | Fail | location search did not resolve
Dominica | DM | Fail | location search did not resolve
Dominican Republic | DO | Fail | location search did not resolve
DR Congo | CD | Fail | location search did not resolve
Ecuador | EC | Fail | location search did not resolve
Egypt | EG | Pass | —
El Salvador | SV | Fail | location search did not resolve
Equatorial Guinea | GQ | Fail | location search did not resolve
Eritrea | ER | Fail | location search did not resolve
Estonia | EE | Fail | location search did not resolve
Eswatini | SZ | Fail | location search did not resolve
Ethiopia | ET | Fail | location search did not resolve
Falkland Islands | FK | Fail | location search did not resolve
Faroe Islands | FO | Fail | location search did not resolve
Fiji | FJ | Fail | location search did not resolve
Finland | FI | Fail | location search did not resolve
France | FR | Fail | location search did not resolve
French Guiana | GF | Fail | location search did not resolve
French Polynesia | PF | Fail | location search did not resolve
French Southern and Antarctic Lands | TF | Fail | Context timeout
Gabon | GA | Fail | location search did not resolve
Gambia | GM | Fail | location search did not resolve
Georgia | GE | Pass | —
Germany | DE | Fail | location search did not resolve
Ghana | GH | Fail | location search did not resolve
Gibraltar | GI | Fail | location search did not resolve
Greece | GR | Fail | location search did not resolve
Greenland | GL | Fail | location search did not resolve
Grenada | GD | Fail | location search did not resolve
Guadeloupe | GP | Fail | location search did not resolve
Guam | GU | Fail | location search did not resolve
Guatemala | GT | Fail | location search did not resolve
Guernsey | GG | Fail | location search did not resolve
Guinea | GN | Fail | location search did not resolve
Guinea-Bissau | GW | Fail | location search did not resolve
Guyana | GY | Fail | location search did not resolve
Haiti | HT | Fail | location search did not resolve
Heard Island and McDonald Islands | HM | Fail | Context timeout
Honduras | HN | Fail | location search did not resolve
Hong Kong | HK | Fail | location search did not resolve
Hungary | HU | Fail | location search did not resolve
Iceland | IS | Pass | —
India | IN | Fail | location search did not resolve
Indonesia | ID | Fail | location search did not resolve
Iran | IR | Fail | location search did not resolve
Iraq | IQ | Fail | location search did not resolve
Ireland | IE | Fail | location search did not resolve
Isle of Man | IM | Fail | location search did not resolve
Israel | IL | Fail | location search did not resolve
Italy | IT | Fail | location search did not resolve
Ivory Coast | CI | Fail | location search did not resolve
Jamaica | JM | Fail | location search did not resolve
Japan | JP | Pass | —
Jersey | JE | Fail | location search did not resolve
Jordan | JO | Fail | location search did not resolve
Kazakhstan | KZ | Fail | location search did not resolve
Kenya | KE | Fail | location search did not resolve
Kiribati | KI | Fail | location search did not resolve
Kosovo | XK | Fail | location search did not resolve
Kuwait | KW | Fail | location search did not resolve
Kyrgyzstan | KG | Fail | location search did not resolve
Laos | LA | Pass | —
Latvia | LV | Fail | location search did not resolve
Lebanon | LB | Fail | location search did not resolve
Lesotho | LS | Fail | location search did not resolve
Liberia | LR | Fail | location search did not resolve
Libya | LY | Fail | location search did not resolve
Liechtenstein | LI | Fail | location search did not resolve
Lithuania | LT | Fail | location search did not resolve
Luxembourg | LU | Fail | location search did not resolve
Macau | MO | Fail | location search did not resolve
Madagascar | MG | Fail | location search did not resolve
Malawi | MW | Fail | location search did not resolve
Malaysia | MY | Fail | location search did not resolve
Maldives | MV | Fail | location search did not resolve
Mali | ML | Fail | location search did not resolve
Malta | MT | Fail | location search did not resolve
Marshall Islands | MH | Fail | location search did not resolve
Martinique | MQ | Fail | location search did not resolve
Mauritania | MR | Fail | location search did not resolve
Mauritius | MU | Fail | location search did not resolve
Mayotte | YT | Fail | location search did not resolve
Mexico | MX | Fail | location search did not resolve
Micronesia | FM | Fail | location search did not resolve
Moldova | MD | Fail | location search did not resolve
Monaco | MC | Fail | location search did not resolve
Mongolia | MN | Fail | location search did not resolve
Montenegro | ME | Fail | location search did not resolve
Montserrat | MS | Fail | location search did not resolve
Morocco | MA | Fail | location search did not resolve
Mozambique | MZ | Fail | location search did not resolve
Myanmar | MM | Fail | location search did not resolve
Namibia | NA | Fail | location search did not resolve
Nauru | NR | Fail | location search did not resolve
Nepal | NP | Fail | location search did not resolve
Netherlands | NL | Pass | —
New Caledonia | NC | Fail | location search did not resolve
New Zealand | NZ | Fail | location search did not resolve
Nicaragua | NI | Fail | location search did not resolve
Niger | NE | Fail | location search did not resolve
Nigeria | NG | Fail | location search did not resolve
Niue | NU | Fail | location search did not resolve
Norfolk Island | NF | Fail | Context timeout
North Korea | KP | Fail | location search did not resolve
North Macedonia | MK | Fail | location search did not resolve
Northern Mariana Islands | MP | Fail | location search did not resolve
Norway | NO | Fail | location search did not resolve
Oman | OM | Fail | location search did not resolve
Pakistan | PK | Fail | location search did not resolve
Palau | PW | Fail | location search did not resolve
Palestine | PS | Fail | location search did not resolve
Panama | PA | Fail | location search did not resolve
Papua New Guinea | PG | Fail | location search did not resolve
Paraguay | PY | Fail | location search did not resolve
Peru | PE | Fail | location search did not resolve
Philippines | PH | Pass | —
Pitcairn Islands | PN | Fail | location search did not resolve
Poland | PL | Fail | location search did not resolve
Portugal | PT | Fail | location search did not resolve
Puerto Rico | PR | Fail | location search did not resolve
Qatar | QA | Fail | location search did not resolve
Republic of the Congo | CG | Fail | location search did not resolve
Réunion | RE | Fail | location search did not resolve
Romania | RO | Fail | location search did not resolve
Russia | RU | Fail | location search did not resolve
Rwanda | RW | Fail | location search did not resolve
Saint Barthélemy | BL | Fail | location search did not resolve
Saint Helena, Ascension and Tristan da Cunha | SH | Fail | Property analysis instead of regional
Saint Kitts and Nevis | KN | Fail | Property analysis instead of regional
Saint Lucia | LC | Fail | location search did not resolve
Saint Martin | MF | Fail | location search did not resolve
Saint Pierre and Miquelon | PM | Fail | Property analysis instead of regional
Saint Vincent and the Grenadines | VC | Fail | Property analysis instead of regional
Samoa | WS | Fail | location search did not resolve
San Marino | SM | Fail | Context timeout
São Tomé and Príncipe | ST | Fail | Property analysis instead of regional
Saudi Arabia | SA | Fail | location search did not resolve
Senegal | SN | Fail | location search did not resolve
Serbia | RS | Fail | location search did not resolve
Seychelles | SC | Fail | location search did not resolve
Sierra Leone | SL | Fail | location search did not resolve
Singapore | SG | Fail | location search did not resolve
Sint Maarten | SX | Fail | location search did not resolve
Slovakia | SK | Fail | location search did not resolve
Slovenia | SI | Fail | location search did not resolve
Solomon Islands | SB | Fail | location search did not resolve
Somalia | SO | Fail | location search did not resolve
South Africa | ZA | Fail | location search did not resolve
South Georgia | GS | Fail | location search did not resolve
South Korea | KR | Fail | location search did not resolve
South Sudan | SS | Fail | location search did not resolve
Spain | ES | Fail | location search did not resolve
Sri Lanka | LK | Fail | location search did not resolve
Sudan | SD | Fail | location search did not resolve
Suriname | SR | Fail | location search did not resolve
Svalbard and Jan Mayen | SJ | Fail | Property analysis instead of regional
Sweden | SE | Fail | location search did not resolve
Switzerland | CH | Pass | —
Syria | SY | Fail | location search did not resolve
Taiwan | TW | Fail | location search did not resolve
Tajikistan | TJ | Fail | location search did not resolve
Tanzania | TZ | Fail | location search did not resolve
Thailand | TH | Pass | —
Timor-Leste | TL | Fail | location search did not resolve
Togo | TG | Fail | location search did not resolve
Tokelau | TK | Fail | location search did not resolve
Tonga | TO | Fail | location search did not resolve
Trinidad and Tobago | TT | Fail | Property analysis instead of regional
Tunisia | TN | Fail | location search did not resolve
Türkiye | TR | Fail | location search did not resolve
Turkmenistan | TM | Fail | location search did not resolve
Turks and Caicos Islands | TC | Fail | Property analysis instead of regional
Tuvalu | TV | Fail | location search did not resolve
Uganda | UG | Fail | location search did not resolve
Ukraine | UA | Fail | location search did not resolve
United Arab Emirates | AE | Fail | location search did not resolve
United Kingdom | GB | Fail | location search did not resolve
United States | US | Fail | location search did not resolve
United States Minor Outlying Islands | UM | Fail | location search did not resolve
United States Virgin Islands | VI | Fail | location search did not resolve
Uruguay | UY | Fail | location search did not resolve
Uzbekistan | UZ | Fail | location search did not resolve
Vanuatu | VU | Fail | location search did not resolve
Vatican City | VA | Fail | location search did not resolve
Venezuela | VE | Fail | location search did not resolve
Vietnam | VN | Pass | —
Wallis and Futuna | WF | Fail | Property analysis instead of regional
Western Sahara | EH | Fail | location search did not resolve
Yemen | YE | Fail | location search did not resolve
Zambia | ZM | Fail | location search did not resolve
Zimbabwe | ZW | Fail | location search did not resolve