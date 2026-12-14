/* Earthline Save Location — approved optional UI, no science or map-layer changes. */
(()=>{
  'use strict';
  if(window.EARTHLINE_SAVE_LOCATION_20261214)return;
  const KEY='earthline.saved.locations.v1';
  const PARAMS=['el_lat','el_lng','el_zoom','el_name','el_mode'];
  function read(){try{const a=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lng)).slice(0,30):[]}catch{return []}}
  function write(a){try{localStorage.setItem(KEY,JSON.stringify(a.slice(0,30)));return true}catch{return false}}
  function map(){try{return typeof earthlineMap!=='undefined'&&earthlineMap&&typeof earthlineMap.getCenter==='function'?earthlineMap:window.earthlineMap||null}catch{return null}}
  const valid=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a)<=90&&Math.abs(b)<=180;
  const css=document.createElement('style');
  css.id='earthline-save-location-style-20261214';
  css.textContent=`
#earthlineSaveBookmark20261214{float:right;display:inline-flex;align-items:center;justify-content:center;width:30px;height:27px;padding:0;margin:-5px 0 0 8px;background:#142028;color:#d6ac52;border:1px solid #a68842;border-radius:8px;cursor:pointer;font:700 21px/1 Georgia,serif}
#earthlineSaveBookmark20261214:focus-visible,#earthlineSavedLocations20261214 button:focus-visible{outline:2px solid #71c8ee;outline-offset:2px}
#earthlineSavedLocations20261214{margin:7px 0 9px;padding:11px;border:1px solid #a68842;border-radius:9px;background:#101b24;color:#e4e8e9;font:12px/1.4 "Noto Sans",Arial,sans-serif}
#earthlineSavedLocations20261214[hidden]{display:none!important}
#earthlineSavedLocations20261214 .el-save-row{display:flex;align-items:center;gap:6px;margin:6px 0}
#earthlineSavedLocations20261214 input{flex:1;min-width:0;background:#0b1520;color:#fff;border:1px solid #7e835f;border-radius:5px;padding:7px;font:inherit}
#earthlineSavedLocations20261214 button{color:#ecf3f6;background:#1d4234;border:1px solid #ac8c49;border-radius:6px;padding:6px 8px;font:700 11px "Noto Sans",Arial,sans-serif;cursor:pointer}
#earthlineSavedLocations20261214 .el-save-item{padding:8px 0;border-top:1px solid #30424a}
#earthlineSavedLocations20261214 .el-save-note{color:#a7b7bb;font-size:10px}
`;
  document.head.appendChild(css);
  let panel=null,input=null,list=null,notice=null;
  function snapshot(){
    const mp=map(),d=window.EARTHLINE_DISPLAYED_RUN_16151||{};
    const p=window.EARTHLINE_PROPERTY_TARGET_16201||{};
    const center=d.tier==='property'&&d.center&&valid(+d.center.lat,+d.center.lng)?d.center:
      valid(+p.lat,+p.lng)?p:mp?.getCenter?.();
    if(!center||!valid(+center.lat,+center.lng))return null;
    const zoom=Number(mp?.getZoom?.()??13);
    const query=document.getElementById('searchInput')?.value||d.query||'Saved Earthline location';
    return {name:String(query).trim().slice(0,100)||'Saved Earthline location',lat:+center.lat,lng:+center.lng,zoom:Number.isFinite(zoom)?Math.min(20,Math.max(2,zoom)):13,mode:String(d.tier||'property'),acres:20,createdAt:new Date().toISOString()};
  }
  function show(msg){if(notice)notice.textContent=msg}
  function link(x){
    const u=new URL(location.origin+location.pathname);
    u.searchParams.set('el_lat',String(x.lat));u.searchParams.set('el_lng',String(x.lng));
    u.searchParams.set('el_zoom',String(x.zoom));u.searchParams.set('el_mode',x.mode||'property');
    u.searchParams.set('el_name',x.name||'Saved Earthline location');
    return u.href;
  }
  function open(x){
    if(!valid(+x.lat,+x.lng))return false;
    const mp=map();
    if(!mp){show('Map not ready. Try again.');return false}
    mp.jumpTo({center:[+x.lng,+x.lat],zoom:Number.isFinite(+x.zoom)?+x.zoom:13});
    const input=document.getElementById('searchInput');
    if(input)input.value=x.name||'';
    show('Location restored. Run Analysis to calculate current results.');
    return true;
  }
  function draw(){
    if(!list)return;
    list.replaceChildren();
    read().forEach((x,i)=>{
      const item=document.createElement('div');item.className='el-save-item';
      const name=document.createElement('div');name.textContent=x.name;name.style.fontWeight='700';
      const meta=document.createElement('div');meta.className='el-save-note';meta.textContent=x.lat.toFixed(5)+', '+x.lng.toFixed(5)+' · '+x.mode;
      const controls=document.createElement('div');controls.className='el-save-row';
      function btn(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);controls.appendChild(b)}
      btn('Open',()=>open(x));
      btn('Copy Link',()=>{const l=link(x);if(navigator.clipboard?.writeText){navigator.clipboard.writeText(l).then(()=>show('Location link copied.'),()=>show(l))}else show(l)});
      btn('Delete',()=>{const a=read();a.splice(i,1);write(a);draw();show('Saved location deleted.')});
      item.append(name,meta,controls);list.appendChild(item);
    });
    if(!read().length){const empty=document.createElement('div');empty.className='el-save-note';empty.textContent='No saved locations on this device.';list.appendChild(empty)}
  }
  function mount(){
    if(document.getElementById('earthlineSaveBookmark20261214'))return true;
    const section=document.getElementById('earthlinePropertySection16188');
    const title=section?.querySelector('.el-panel-label-16188');
    if(!title)return false;
    const button=document.createElement('button');button.id='earthlineSaveBookmark20261214';button.type='button';button.setAttribute('aria-label','Save or reopen an Earthline location');button.title='Save Location';button.innerHTML='<svg width="17" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
    title.appendChild(button);
    panel=document.createElement('div');panel.id='earthlineSavedLocations20261214';panel.hidden=true;
    const heading=document.createElement('strong');heading.textContent='MY LOCATIONS';
    const row=document.createElement('div');row.className='el-save-row';
    input=document.createElement('input');input.type='text';input.maxLength=100;input.setAttribute('aria-label','Saved location name');input.placeholder='Location name';
    const save=document.createElement('button');save.type='button';save.textContent='Save';
    save.onclick=()=>{const x=snapshot();if(!x){show('Select a location before saving.');return}
      x.name=input.value.trim().slice(0,100)||x.name;const a=read();a.unshift(x);if(!write(a)){show('This browser blocked storage. Use Copy Link instead.');return}show('Saved on this device.');draw()};
    row.append(input,save);
    notice=document.createElement('div');notice.className='el-save-note';notice.setAttribute('role','status');
    list=document.createElement('div');
    const caveat=document.createElement('div');caveat.className='el-save-note';caveat.textContent='Stores the location, not old scientific results. Links work across devices; bookmarks stay in this browser.';
    panel.append(heading,row,notice,list,caveat);section.insertBefore(panel,section.querySelector('#earthlinePropertySlot16188'));
    button.onclick=()=>{panel.hidden=!panel.hidden;if(!panel.hidden){const s=snapshot();input.value=s?.name||'';draw()}};
    return true;
  }
  function initUrl(){
    const p=new URLSearchParams(location.search);if(!p.has('el_lat')||!p.has('el_lng'))return;
    const lat=Number(p.get('el_lat')),lng=Number(p.get('el_lng')),zoom=Number(p.get('el_zoom')||13);
    if(!valid(lat,lng)||!Number.isFinite(zoom)||zoom<0||zoom>22)return;
    const x={lat,lng,zoom,name:(p.get('el_name')||'Saved Earthline location').slice(0,100),mode:p.get('el_mode')||'property'};
    let attempts=0;const timer=setInterval(()=>{attempts++;if(open(x)||attempts>100)clearInterval(timer)},100);
  }
  let count=0;const timer=setInterval(()=>{count++;if(mount()||count>180)clearInterval(timer)},150);
  initUrl();
  window.EARTHLINE_SAVE_LOCATION_20261214={read,snapshot,link,open,mount};
})();
