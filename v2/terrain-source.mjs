/**
 * Earthline V2 — Mapzen/Terrain Tiles DEM point sampler (PRELIMINARY).
 *
 * Source: public AWS Terrain Tiles, Terrarium format.
 * Underlying elevation mosaic includes multiple datasets and attribution terms.
 * A value returned here is NOT a field measurement, validated slope profile,
 * confirmed land feature, aquifer result, or swale prescription.
 * NEVER convert it into an "available" site-grade source without a separate
 * coverage/resolution/license/vertical-datum verification stage.
 *
 * No bulk downloads: one 256x256 tile per user-selected point, bounded zoom.
 */
export const TERRAIN_PROVIDER=Object.freeze({
  id:"mapzen-aws-terrarium",
  endpoint:"https://s3.amazonaws.com/elevation-tiles-prod/terrarium",
  tileSize:256,
  source:"Mapzen Terrain Tiles / AWS Open Data",
  attribution:"Mapzen/Tilezen and original elevation providers — check joerd attribution",
  license:"MIXED_SOURCE_TERMS_NOT_SITE_VERIFIED",
  reference:"https://registry.opendata.aws/terrain-tiles/"
});

export function terrariumElevation(red,green,blue) {
  if (![red,green,blue].every(n=>Number.isInteger(n)&&n>=0&&n<=255))
    throw new RangeError("Terrarium color bytes must be integers 0–255");
  return red*256+green+blue/256-32768;
}
export function terrainTileFor(lat,lon,zoom=11) {
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat< -90||lat>90||lon< -180||lon>180)
    throw new RangeError("Invalid geographic coordinates");
  if(!Number.isInteger(zoom)||zoom<0||zoom>15)throw new RangeError("Unsupported terrain zoom");
  // EPSG:3857 cannot represent extreme latitudes: never silently clamp and
  // pretend a polar sample was taken at the requested point.
  if(Math.abs(lat)>85.0511287798066)
    throw new RangeError("Outside Web Mercator terrain tile extent");
  const n=2**zoom;
  // Treat +180 as the antimeridian seam (same longitude as -180).
  const wrap=((lon+180)%360+360)%360;
  const fx=wrap/360*n;
  const latRad=lat*Math.PI/180;
  const fy=(1-Math.asinh(Math.tan(latRad))/Math.PI)/2*n;
  const x=Math.min(n-1,Math.floor(fx));
  const y=Math.max(0,Math.min(n-1,Math.floor(fy)));
  const pixelX=Math.min(255,Math.floor((fx-x)*256));
  const pixelY=Math.min(255,Math.floor((fy-y)*256));
  return Object.freeze({zoom,x,y,pixelX,pixelY,
    url:TERRAIN_PROVIDER.endpoint+"/"+zoom+"/"+x+"/"+y+".png"});
}
export async function sampleTerrainPoint({lat,lon,zoom=11,loadPixel,signal}){
  if(typeof loadPixel!=="function")throw new TypeError("Tile pixel loader required");
  let tile;
  try{tile=terrainTileFor(lat,lon,zoom);}
  catch(e){return {status:"unavailable",reason:e.message,elevationM:null};}
  if(signal?.aborted)return {status:"unavailable",reason:"Cancelled",elevationM:null};
  try{
    const rgb=await loadPixel({...tile,signal});
    if(signal?.aborted)return {status:"unavailable",reason:"Cancelled",elevationM:null};
    if(!Array.isArray(rgb)||rgb.length<3)
      throw new TypeError("Terrain pixel not decoded");
    const elevationM=terrariumElevation(rgb[0],rgb[1],rgb[2]);
    if(!Number.isFinite(elevationM))throw new RangeError("Nonfinite DEM elevation");
    return Object.freeze({
      status:"preliminary",elevationM,
      source:TERRAIN_PROVIDER.source,
      attribution:TERRAIN_PROVIDER.attribution,
      license:TERRAIN_PROVIDER.license,
      tile:{zoom:tile.zoom,x:tile.x,y:tile.y},
      reason:"DEM point elevation only. Resolution, local datum, source license and accuracy not certified."
    });
  }catch(e){
    return {status:"unavailable",reason:String(e?.message||"DEM tile failed"),
      elevationM:null,source:TERRAIN_PROVIDER.source};
  }
}
export async function browserTerrainPixel({url,pixelX,pixelY,signal}){
  if(typeof document==="undefined"||typeof Image==="undefined")
    throw new Error("Browser canvas image decoding unavailable");
  if(signal?.aborted)throw new Error("Cancelled");
  const image=new Image();
  image.crossOrigin="anonymous";
  await new Promise((resolve,reject)=>{
    let finished=false;
    const done=(error)=>{
      if(finished)return;finished=true;
      image.onload=null;image.onerror=null;
      signal?.removeEventListener("abort",abort);
      if(error)reject(error);else resolve();
    };
    const abort=()=>{image.src="";done(new Error("Cancelled"));};
    signal?.addEventListener("abort",abort,{once:true});
    image.onload=()=>done();
    image.onerror=()=>done(new Error("Terrain tile unavailable or CORS rejected"));
    image.src=url;
  });
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Terrain canvas unavailable");
  ctx.drawImage(image,0,0,256,256);
  const data=ctx.getImageData(pixelX,pixelY,1,1).data;
  if(data[3]!==255)throw new Error("Missing or transparent terrain pixel");
  return [data[0],data[1],data[2]];
}
