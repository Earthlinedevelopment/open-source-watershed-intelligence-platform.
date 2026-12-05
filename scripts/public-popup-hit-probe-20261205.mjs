import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('/tmp/earthline-popup-probe/node_modules/playwright');
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});
for(const query of ['Arizona','Massachusetts','Concord, MA']){
 const context=await browser.newContext({viewport:{width:1280,height:900}});
 const page=await context.newPage();
 try{
  await page.goto('https://earthlinedevelopment.org/?popup_probe=20261205',{waitUntil:'domcontentloaded',timeout:35000});
  await page.locator('#searchInput').waitFor({timeout:12000});
  await page.locator('#searchInput').fill(query);
  await page.waitForTimeout(600);
  const snapshot=await page.evaluate(()=>{
   const run=document.getElementById('runBtn'), menu=document.getElementById('earthlineSearchSuggestions15970'),box=document.getElementById('searchInput')?.closest('.searchbox');
   const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}};
   const rr=run.getBoundingClientRect(),at=document.elementFromPoint(rr.x+rr.width/2,rr.y+rr.height/2);
   const ancestors=e=>{let out=[];while(e&&out.length<7){const cs=getComputedStyle(e);out.push({tag:e.tagName,id:e.id,cls:String(e.className||'').slice(0,65),position:cs.position,zIndex:cs.zIndex});e=e.parentElement}return out};
   return {run:rect(run),menu:rect(menu),box:rect(box),menuOpen:menu?.classList.contains('open'),topStyle:menu?.style.top,htmlMarker:document.documentElement.innerHTML.includes('runBtnRect16233'),underPointer:at?.outerHTML?.slice(0,250),runAncestors:ancestors(run),menuAncestors:ancestors(menu),buttonStyle:getComputedStyle(run).zIndex,menuStyle:getComputedStyle(menu).zIndex};
  });
  let clicked=false,err='';
  try{await page.locator('#runBtn').click({timeout:3000});clicked=true}catch(e){err=String(e?.message||e).split('\n').slice(0,6).join(' ').slice(0,500)}
  console.log('PROBE',JSON.stringify({query,clicked,error:err,snapshot}));
 }catch(e){console.log('PROBE_ERROR',query,String(e).slice(0,600));}
 finally{await context.close()}
}
await browser.close();
