from pathlib import Path
p=Path('index.html')
s=p.read_text(encoding='utf-8')
old="""    const swalesOpen=location.hash==='#swales-explained';     document.documentElement.classList.toggle('earthline-swales-open-16947',swalesOpen);     for(const id of ['earthlineLaunchLogin16872','earthlineLaunchDonate16872','earthlineLaunchMerch16872'])"""
new="""    const swalesOpen=location.hash==='#swales-explained';     document.documentElement.classList.toggle('earthline-swales-open-16947',swalesOpen);     /* On the reading page, suppress map-only tutorial popups without changing
       their map behavior or dismissing the user's map guidance permanently. */
    if(swalesOpen){
      document.getElementById('earthlineCorridorTip16248')?.classList.remove('open');
      for(const el of document.querySelectorAll('body > aside, body > div')){
        if(el.id==='earthlineSwalesPage16125')continue;
        const content=String(el.textContent||'').trim().slice(0,160);
        if(/^(?:Place hand cursor over bare land to move map|Regional corridors are clickable)/i.test(content)){
          el.classList.add('earthline-swales-map-tip-hidden-20261219');
        }
      }
    }else{
      document.querySelectorAll('.earthline-swales-map-tip-hidden-20261219').forEach(el=>el.classList.remove('earthline-swales-map-tip-hidden-20261219'));
    }
    for(const id of ['earthlineLaunchLogin16872','earthlineLaunchDonate16872','earthlineLaunchMerch16872'])"""
assert s.count(old)==1,'swales page route not unique'
s=s.replace(old,new)
before='''  function syncSwalesPage(){'''
assert s.count(before)==1
css='''  /* Swales Explained is for reading, not map interaction. Map tutorials must not overlay it. */
  const swalesPagePopupStyle20261219=document.createElement('style');
  swalesPagePopupStyle20261219.id='earthline-swales-map-popup-suppression-20261219';
  swalesPagePopupStyle20261219.textContent='html.earthline-swales-open-16947 #earthlineCorridorTip16248,html.earthline-swales-open-16947 #earthline-nl-guidance,html.earthline-swales-open-16947 #toast,html.earthline-swales-open-16947 #earthlineTierNotice16173,html.earthline-swales-open-16947 .earthline-swales-map-tip-hidden-20261219{display:none!important;visibility:hidden!important;pointer-events:none!important}';
  document.head.appendChild(swalesPagePopupStyle20261219);
'''
s=s.replace(before,css+before)
assert s.count('earthline-swales-map-popup-suppression-20261219')==1
assert s.count('earthline-la-stormwater-case-20261219')==1
assert s.count('earthline-nl-groundwater-name-labels-20261219')>=1
p.write_text(s,encoding='utf-8')
print('Map-only overlays hidden on Swales Explained; current map popups and both accepted updates retained.')
