from pathlib import Path
p=Path('index.html')
s=p.read_text(encoding='utf-8')
old='</article></div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:20px">'
assert s.count(old)==1, 'precedent card insertion point is not unique'
case='''</article><article id="earthline-la-stormwater-case-20261219" style="padding:18px;border:1px solid #315364;border-radius:16px;background:#132731"><h3 style="margin:0 0 8px;color:#86e3b5">Los Angeles — stormwater capture and groundwater recharge (2026)</h3><p style="margin:0;color:#c0d2d9">Following December storms, Los Angeles reported capturing and storing approximately 3.3 billion gallons of stormwater. Spreading grounds and distributed green infrastructure illustrate how retaining runoff can support groundwater replenishment where conditions allow. Captured water is not the same as a measured volume of aquifer recharge. <a href="https://www.theguardian.com/environment/2026/dec/18/los-angeles-el-nino-rain-water" target="_blank" rel="noopener noreferrer" style="color:#86e3b5;text-decoration:underline">Source: The Guardian, December 18, 2026</a>.</p></article></div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:20px">'''
s=s.replace(old,case)
assert s.count('earthline-la-stormwater-case-20261219')==1
assert s.count('Amunas water harvesting')>=1
assert s.count('Ifugao terrace systems')>=1
assert s.count('Belford Burn catchment measures')>=1
assert s.count('Loess Plateau restoration')>=1
assert s.count('Banded vegetation')>=1
assert s.count('async function loadDutchGroundwater20261218')==1
p.write_text(s,encoding='utf-8')
print('Added one sourced Los Angeles precedent; other project examples remain present.')
