// Read-only Earthline served-byte identity probe. Node >=18.
// No writes to GitHub, server, or production. Redirects followed and recorded.
import {createHash} from "node:crypto";
const urls=["https://earthlinedevelopment.org/","https://www.earthlinedevelopment.org/"];
async function main(){
 const results=[];
 for(const url of urls){
  const started=Date.now();
  try{
   const response=await fetch(url,{redirect:"follow",headers:{"cache-control":"no-cache"},signal:AbortSignal.timeout(20000)});
   const bytes=Buffer.from(await response.arrayBuffer());
   results.push({requested:url,served:response.url,status:response.status,ok:response.ok,contentType:response.headers.get("content-type"),bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex"),elapsed_ms:Date.now()-started});
  }catch(e){results.push({requested:url,status:"BLOCKED",reason:String(e),elapsed_ms:Date.now()-started});}
 }
 const identical=results.every(x=>x.sha256)&&results[0].sha256===results[1].sha256;
 console.log(JSON.stringify({test:"served-byte-identity",timestamp:new Date().toISOString(),host_html_identical:identical,results},null,2));
 if(results.some(x=>!x.ok))process.exitCode=2;
}
await main();
