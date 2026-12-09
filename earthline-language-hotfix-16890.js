(function(){
'use strict';
const KEY='earthlineLanguage16488';
const OPTIONS=[
  {value:'en',label:'Eng'},
  {value:'th',label:'Thai'},
  {value:'vi',label:'Vietnamese'},
  {value:'lo',label:'Laotian'}
];
function ensureLanguageOptions(){
  const sel=document.getElementById('earthlineLanguage16488');
  if(!sel)return;
  const box=document.getElementById('earthlineLanguageWrap16488');if(box)box.style.setProperty('display','none','important');
  const current=Array.from(sel.options||[]).map(o=>({value:String(o.value||''),label:String(o.textContent||'')}));
  const same=current.length===OPTIONS.length&&current.every((o,i)=>o.value===OPTIONS[i].value&&o.label===OPTIONS[i].label);
  if(!same){
    sel.replaceChildren();
    for(const item of OPTIONS){
      const opt=document.createElement('option');
      opt.value=item.value;
      opt.textContent=item.label;
      sel.appendChild(opt);
    }
  }
  let saved='en';
  try{saved=localStorage.getItem(KEY)||'en'}catch(_){}
  if(!OPTIONS.some(o=>o.value===saved))saved='en';
  try{sel.value=saved}catch(_){}
  sel.disabled=false;
  sel.removeAttribute('disabled');
  sel.setAttribute('aria-disabled','false');
  sel.setAttribute('title','Language');
  sel.style.pointerEvents='auto';
  sel.style.opacity='1';
}
function boot(){
  ensureLanguageOptions();
  const root=document.documentElement||document.body;
  if(root&&typeof MutationObserver==='function'){
    let queued=false;
    const observer=new MutationObserver(()=>{
      if(queued)return;
      queued=true;
      queueMicrotask(()=>{queued=false;ensureLanguageOptions()});
    });
    observer.observe(root,{subtree:true,childList:true});
  }
  setTimeout(ensureLanguageOptions,0);
  setTimeout(ensureLanguageOptions,250);
  setTimeout(ensureLanguageOptions,1000);
}
window.earthlineLanguageOwner16890=Object.freeze({build:'EARTHLINE 16908',rule:'language pulldown options visible: Eng, Thai, Vietnamese, Laotian'});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();

/* 2026-12-09 mobile map-first fix: presentation only; desktop, hydrology, logo and orb untouched. */
(function(){
  if(document.getElementById('earthlineMobileMapFirst20261209'))return;
  const style=document.createElement('style');
  style.id='earthlineMobileMapFirst20261209';
  style.textContent="@media screen and (max-width:900px){html,body{max-width:100%;overflow-x:hidden!important}.main{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(420px,72dvh) auto auto!important;height:auto!important;min-height:0!important;overflow:visible!important;align-items:stretch!important}.main>.center{grid-column:1!important;grid-row:1!important;min-width:0!important;height:72dvh!important;min-height:420px!important;overflow:hidden!important}.main>.lp{grid-column:1!important;grid-row:2!important;min-width:0!important;height:auto!important;max-height:none!important;overflow:visible!important}.main>.rp{grid-column:1!important;grid-row:3!important;min-width:0!important;height:auto!important;max-height:none!important;overflow:visible!important}.main>.center .map-area{height:100%!important;min-height:0!important}.topbar,.topbar .searchwrap{max-width:100%!important;min-width:0!important}.topbar .searchbox.grow{min-width:0!important}}@media screen and (max-width:560px){.main{grid-template-rows:minmax(390px,68dvh) auto auto!important;padding:5px!important}.main>.center{height:68dvh!important;min-height:390px!important}}";
  document.head.appendChild(style);
})();
