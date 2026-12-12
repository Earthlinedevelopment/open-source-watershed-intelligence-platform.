import { chromium, firefox, webkit } from "playwright";
import { mkdir } from "node:fs/promises";

const BASE=process.env.V2_BASE_URL || "http://127.0.0.1:8765/v2/";
const SCOPE=process.env.V2_TEST_SCOPE || "local";
const scenarios=[
 {name:"desktop-1440",width:1440,height:900,isMobile:false,hasTouch:false},
 {name:"desktop-1366",width:1366,height:768,isMobile:false,hasTouch:false},
 {name:"mobile-390",width:390,height:844,isMobile:true,hasTouch:true},
 {name:"mobile-430",width:430,height:932,isMobile:true,hasTouch:true},
 {name:"tablet-768",width:768,height:1024,isMobile:false,hasTouch:true}
];
let failures=[];
await mkdir("v2/screenshots",{recursive:true});
for(const [engineName,engine] of Object.entries({chromium,firefox,webkit})){
 const browser=await engine.launch({headless:true});
 try {
  for(const scenario of scenarios){
   const context=await browser.newContext({
    viewport:{width:scenario.width,height:scenario.height},
    isMobile:engineName==="firefox"?false:scenario.isMobile,
    hasTouch:scenario.hasTouch,deviceScaleFactor:1
   });
   const page=await context.newPage();
   const errors=[];
   page.on("pageerror",err=>errors.push(err.message));
   try{
    await page.goto(BASE,{waitUntil:"domcontentloaded",timeout:30000});
    await page.locator("#map").waitFor({state:"visible",timeout:20000});
    // Requires actual usable map startup, not merely markup existing.
    await page.getByText("Map ready.",{exact:false}).first().waitFor({timeout:20000});
    const result=await page.evaluate(()=>{
      const map=document.querySelector("#map").getBoundingClientRect();
      const panel=document.querySelector("aside").getBoundingClientRect();
      const input=document.querySelector("#place").getBoundingClientRect();
      return {
        mapHeight:map.height,
        mapWidth:map.width,
        panelHeight:panel.height,
        inputWidth:input.width,
        windowWidth:innerWidth,
        windowHeight:innerHeight,
        horizontalOverflow:document.documentElement.scrollWidth>innerWidth+2
      };
    });
    if(result.horizontalOverflow)throw Error("Unexpected horizontal scroll");
    if(result.mapWidth<220||result.inputWidth<120)throw Error("Map or input too narrow");
    if(scenario.width<=900 && result.mapHeight<scenario.height*0.6)
      throw Error("Mobile map uses less than 60% of viewport height");
    if(scenario.width>900&&result.mapWidth<scenario.width*.65)
      throw Error("Desktop map uses less than 65% of viewport width");
    await page.locator("#place").fill("34.21403, -111.93889");
    await page.getByRole("button",{name:"Locate"}).click();
    await page.waitForFunction(() => document.querySelector("#coords")?.textContent?.includes("34.21403, -111.93889"),null,{timeout:10000});
    const logo=page.locator(".approved-logo");
    await logo.waitFor({state:"visible",timeout:10000});
    if(!await logo.evaluate(x=>x instanceof HTMLImageElement && x.naturalWidth>0))
      throw Error("Approved original logo not loaded");
    if(!await page.locator("svg symbol#orb").count())
      throw Error("Original Search Orb SVG definition missing");
    if(!await page.getByRole("button",{name:"Analyze property at map crosshair"}).isVisible())
      throw Error("Approved Property analysis action unavailable");
    // The approved crosshair interaction must actually appear when selecting map land.
    const bounds=await page.locator("#map").boundingBox();
    if(!bounds)throw Error("Map has no interactive bounds");
    await page.mouse.click(bounds.x+bounds.width*.52,bounds.y+bounds.height*.48);
    await page.getByText("Crosshair · selected location",{exact:true}).waitFor({timeout:10000});
    // A missing Elder pilot is unknown coverage, not a conclusion of zero trees.
    if(!await page.locator("#elder-status").isVisible())throw Error("Elder evidence status missing");
    if(SCOPE==="public"){
      await page.locator("#place").fill("14.35, 101.43");
      await page.getByRole("button",{name:"Locate"}).click();
      await page.waitForFunction(()=>{
        const s=document.querySelector("#elder-status")?.textContent||"";
        return s.includes("pilot display points") || s.includes("pilot display point");
      },null,{timeout:15000});
      const message=await page.locator("#elder-status").textContent();
      if(!/partial coverage, not a census/.test(message))
        throw Error("Elder pilot is not accurately qualified");
    }
    if(errors.length)throw Error("Uncaught browser exception: "+errors.join("; "));
    await page.screenshot({path:"v2/screenshots/"+SCOPE+"-"+engineName+"-"+scenario.name+".png",fullPage:true});
    process.stdout.write("PASS "+engineName+" "+scenario.name+"\n");
   }catch(e){
    failures.push(engineName+" "+scenario.name+": "+e.message);
    process.stderr.write("FAIL "+engineName+" "+scenario.name+": "+e.message+"\n");
    await page.screenshot({path:"v2/screenshots/"+SCOPE+"-"+engineName+"-"+scenario.name+"-failure.png"}).catch(()=>{});
   }finally{await context.close();}
  }
 }finally{await browser.close();}
}
if(failures.length){process.stderr.write(failures.join("\n")+"\n");process.exitCode=1;}
