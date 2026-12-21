// Dutch parcel inputs: PDOK/Rijkswaterstaat AHN DTM and TNO REGIS II.
// RD New (EPSG:28992). Model cells are indexed by their lower left corner.
const rd = import('https://cdn.jsdelivr.net/npm/proj4@2.15.0/+esm').then(({default:p})=>p('EPSG:4326','+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.4171,50.3319,465.5524,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs'));
async function request(url){
  const r=await fetch(url,{signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('Dutch model '+r.status);
  return r;
}
export async function water(lon,lat){
  const proj=await rd,[X,Y]=proj.forward([lon,lat]),i=Math.floor(X/100),j=Math.floor(Y/100);
  if(i<2||i>2797||j<3002||j>6247)return null;
  const response=await request('https://www.dinodata.nl/opendap/REGIS/REGIS.nc.ascii?kD[0:1:131]['+(j-3002)+':1:'+(j-2998)+']['+(i-2)+':1:'+(i+2)+']');
  const rows=(await response.text()).split('\n'),cells=new Map();
  for(const line of rows){
    const m=line.match(/^kD\.kD\[kD\.layer="([^"]+[zq]\d*)"\]\[kD\.y=(\d+)\], (.+)/);
    if(!m)continue;
    m[3].split(',').forEach((v,n)=>{
      const x=(i-2+n)*100,y=+m[2],k=x+','+y;
      if(cells.has(k)||!(+v>0&&+v<1e7))return;
      const coordinates=[[x,y],[x+100,y],[x+100,y+100],[x,y+100],[x,y]].map(p=>proj.inverse(p));
      cells.set(k,{type:'Feature',geometry:{type:'Polygon',coordinates:[coordinates]},properties:{unit:m[1],kd:+v}});
    });
  }
  const centre=cells.get(i*100+','+j*100);
  if(!centre)return null;
  return {grid:{type:'FeatureCollection',features:[...cells.values()]},...centre.properties};
}
export async function terrain(lon,lat){
  const proj=await rd,[x,y]=proj.forward([lon,lat]),west=Math.floor(x)-300,south=Math.floor(y)-300;
  const [response,tiff]=await Promise.all([request('https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&VERSION=1.0.0&REQUEST=GetCoverage&COVERAGE=dtm_05m&CRS=EPSG:28992&BBOX='+[west,south,west+600,south+600]+'&WIDTH=1200&HEIGHT=1200&FORMAT=GEOTIFF'),import('https://cdn.jsdelivr.net/npm/geotiff@3.0.5/+esm')]);
  const image=await (await tiff.fromArrayBuffer(await response.arrayBuffer())).getImage();
  if(image.getWidth()!==1200||image.getHeight()!==1200)throw Error('AHN size');
  const data=await image.readRasters({samples:[0],interleave:true});
  return function sample(width,height,cell){
    const z=new Float32Array(width*height),missing=new Uint8Array(z.length);
    const r=Math.max(1,Math.round(cell)),c=111320*Math.cos(lat*Math.PI/180);
    let valid=0;
    for(let gy=0;gy<height;gy++)for(let gx=0;gx<width;gx++){
      const [a,b]=proj.forward([lon+(gx-width/2)*cell/c,lat-(gy-height/2)*cell/111320]);
      const xx=Math.floor((a-west)*2),yy=Math.floor((south+600-b)*2);
      let sum=0,n=0;
      for(let v=yy-r;v<=yy+r;v++)for(let u=xx-r;u<=xx+r;u++){
        if(u<0||u>=1200||v<0||v>=1200)continue;
        const h=data[v*1200+u];
        if(h>=-20&&h<=350){sum+=h;n++}
      }
      const k=gy*width+gx;
      if(n){z[k]=sum/n;valid++}else missing[k]=1;
    }
    if(valid<z.length*.8)return null;
    return {z,missing,valid};
  }
}
  function stitchContourSegments(segments){
    const used=new Uint8Array(segments.length),adj=new Map(),factor=10000;
    const key=p=>Math.round(p[0]*factor)+','+Math.round(p[1]*factor);
    function add(k,i){let a=adj.get(k);if(!a)adj.set(k,a=[]);a.push(i);}
    segments.forEach((s,i)=>{add(key(s[0]),i);add(key(s[1]),i);});
    const paths=[];
    function walk(startKey,startIndex){
      let currentKey=startKey,index=startIndex,guard=0,path=[];
      while(index!=null&&!used[index]&&guard++<segments.length+8){
        used[index]=1;const s=segments[index],forward=key(s[0])===currentKey,from=forward?s[0]:s[1],to=forward?s[1]:s[0];
        if(!path.length)path.push(from);path.push(to);currentKey=key(to);
        const next=(adj.get(currentKey)||[]).find(i=>!used[i]);index=next==null?null:next;
      }
      if(path.length>=4)paths.push(path);
    }
    for(const [k,list] of adj)if(list.length===1&&!used[list[0]])walk(k,list[0]);
    for(let i=0;i<segments.length;i++)if(!used[i])walk(key(segments[i][0]),i);
    return paths;
  }

export function contours(mp,grid){
  const {w,h,z,inside,ll,missing}=grid,features=[];
  let lo=Infinity,hi=-Infinity;
  for(let k=0;k<z.length;k++)if(inside[k]&&!missing[k]){lo=Math.min(lo,z[k]);hi=Math.max(hi,z[k])}
  const step=hi-lo>24?5:hi-lo>12?2:hi-lo>5?1:0.5;
  for(let L=Math.ceil(lo/step)*step;L<=hi;L+=step){
    const segments=[];
    for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
      const k=y*w+x,ids=[k,k+1,k+w+1,k+w];
      if(ids.some(i=>!inside[i]||missing[i]))continue;
      const pts=[];
      for(let j=0;j<4;j++){
        const a=ids[j],b=ids[(j+1)%4];
        if((z[a]<L)===(z[b]<L))continue;
        const t=(L-z[a])/(z[b]-z[a]);
        pts.push([a%w+(b%w-a%w)*t,Math.floor(a/w)+(Math.floor(b/w)-Math.floor(a/w))*t]);
      }
      if(pts.length===2)segments.push(pts);
    }
    for(const path of stitchContourSegments(segments)){
      if(path.length<8)continue;
      features.push({type:'Feature',properties:{elev:L,label:(grid.ahn?'':'≈')+L+' m'},geometry:{type:'LineString',coordinates:path.map(p=>ll(...p))}});
    }
  }
  const id='nl-dtm-contours',label=id+'-text',fc={type:'FeatureCollection',features};
  if(mp.getSource(id))mp.getSource(id).setData(fc);else mp.addSource(id,{type:'geojson',data:fc,tolerance:0.15,attribution:'Derived contours · PDOK / Rijkswaterstaat AHN DTM where available, otherwise Mapbox Terrain-RGB'});
  if(!mp.getLayer(id))mp.addLayer({id,type:'line',source:id,paint:{'line-color':'#f1ede2','line-width':1.15,'line-opacity':0.7}},mp.getStyle().layers.find(l=>l.type==='symbol')?.id);
  if(!mp.getLayer(label))mp.addLayer({id:label,source:id,type:'symbol',layout:{'symbol-placement':'line','symbol-spacing':280,'text-field':['get','label'],'text-size':12,'text-padding':10},paint:{'text-color':'#fff','text-halo-color':'#142333','text-halo-width':1.7}});
  for(const layer of [id,label])mp.setLayoutProperty(layer,'visibility','visible');
}
