from pathlib import Path
p=Path("index.html")
s=p.read_text(encoding="utf-8")
old="""              precedent.querySelectorAll('h3').forEach(h=>{if(String(h.textContent||'').trim()==='Shared hydrologic mechanism')h.textContent='Candidate sites for blind validation';});
              precedentBlock=precedent.outerHTML;precedent.remove()"""
new="""              precedent.querySelectorAll('h3').forEach(h=>{if(String(h.textContent||'').trim()==='Shared hydrologic mechanism')h.textContent='Candidate sites for blind validation';});
              /* LA 2026: insert into the canonical on-screen evidence cards, not
                 the legacy section which the canonical merger suppresses. */
              if(!precedent.querySelector('#earthline-la-stormwater-visible-20261219')){
                const existing=precedent.querySelector('.el-case');
                const host=existing&&existing.parentElement||precedent;
                const card=document.createElement('article');
                card.className='el-case';
                card.id='earthline-la-stormwater-visible-20261219';
                card.innerHTML='<h3>Los Angeles — Stormwater capture and groundwater replenishment (2026)</h3><p>Los Angeles reported capturing and storing about 3.3 billion gallons of stormwater after December storms. Its spreading grounds and distributed green infrastructure show how holding runoff can support groundwater recharge where suitable soils and geology permit. Capture and storage volumes are not a measurement of aquifer recharge.</p><p><a href="https://www.theguardian.com/environment/2026/dec/18/los-angeles-el-nino-rain-water" target="_blank" rel="noopener noreferrer">Source: The Guardian, December 18, 2026</a></p>';
                host.appendChild(card);
              }
              precedentBlock=precedent.outerHTML;precedent.remove()"""
assert s.count(old)==1,'Canonical precedent insertion location is not unique'
s=s.replace(old,new)
assert s.count("earthline-la-stormwater-visible-20261219")==1
assert s.count("earthline-la-stormwater-case-20261219")==1
assert s.count("earthline-swales-map-popup-suppression-20261219")==1
assert s.count("earthline-nl-groundwater-name-labels-20261219")>=1
p.write_text(s,encoding="utf-8")
print('LA added to rendered canonical evidence cards. Legacy text, NL, and popup suppression preserved.')
