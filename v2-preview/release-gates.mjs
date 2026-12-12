/**
 * Earthline V2 publication and evidence safeguards.
 * Non-scientific quality diagnostics are blockers for an unverified candidate,
 * not grounds for inventing a replacement site or adjusting hydrology.
 */
import {distanceMetres} from "./corridor-engine.mjs";
import {normalizeLocation} from "./global-core.mjs";

const ID=/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/;
const isText=x=>typeof x==="string"&&x.trim().length>0;
const verified=o=>o&&o.status==="verified"&&isText(o.source)&&isText(o.version)&&isText(o.license)&&isText(o.method);
function geodesicSignedAngle(a,b,c){
  // Local tangent plane, small geographic corridor only.
  const lonDiff=(u,v)=>{let d=v-u;while(d>180)d-=360;while(d< -180)d+=360;return d;};
  const latScale=Math.PI/180*6371008.8;
  const makeVector=(p,q)=>{
    const mid=(p[1]+q[1])/2*Math.PI/180;
    return [lonDiff(p[0],q[0])*Math.cos(mid)*latScale,(q[1]-p[1])*latScale];
  };
  const u=makeVector(a,b),v=makeVector(b,c);
  const ux=u[0]*v[0]+u[1]*v[1];
  const cross=u[0]*v[1]-u[1]*v[0];
  return Math.atan2(Math.abs(cross),ux)*180/Math.PI;
}
function segmentCross(a,b,c,d){
  // Only true intersections or touching endpoints; non-overlapping collinear
  // segments are NOT self-crossings.
  const origin=a[0],shift=lon=>{let x=lon;while(x-origin>180)x-=360;while(x-origin< -180)x+=360;return x;};
  const A=[shift(a[0]),a[1]],B=[shift(b[0]),b[1]],C=[shift(c[0]),c[1]],D=[shift(d[0]),d[1]];
  const orient=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  const on=(p,q,r)=>q[0]>=Math.min(p[0],r[0])-1e-12 &&
    q[0]<=Math.max(p[0],r[0])+1e-12 &&
    q[1]>=Math.min(p[1],r[1])-1e-12 &&
    q[1]<=Math.max(p[1],r[1])+1e-12;
  const x=orient(A,B,C),y=orient(A,B,D),z=orient(C,D,A),w=orient(C,D,B);
  const sign=v=>Math.abs(v)<1e-12?0:Math.sign(v);
  if(sign(x)!==sign(y)&&sign(z)!==sign(w))return true;
  return (sign(x)===0&&on(A,C,B)) || (sign(y)===0&&on(A,D,B)) ||
    (sign(z)===0&&on(C,A,D)) || (sign(w)===0&&on(C,B,D));
}
export function inspectSwaleShape(coordinates,{
  minimumLengthMetres=5, maximumDetourRatio=3, maximumTurnDegrees=135
}={}){
  const problems=[];
  if(!Array.isArray(coordinates)||coordinates.length<2 ||
    coordinates.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!Number.isFinite(v)) ||
    p[0]< -180||p[0]>180||p[1]< -90||p[1]>90))
    return {pass:false,problems:["invalid_geometry"]};
  const lengths=[];
  for(let i=1;i<coordinates.length;i++){
    let length;
    try{length=distanceMetres(coordinates[i-1],coordinates[i]);}
    catch{return {pass:false,problems:["invalid_geometry"]};}
    if(length<0.05)problems.push("duplicate_or_near_duplicate_vertices");
    lengths.push(length);
  }
  const lengthMetres=lengths.reduce((a,b)=>a+b,0);
  const directMetres=distanceMetres(coordinates[0],coordinates.at(-1));
  if(lengthMetres<minimumLengthMetres)problems.push("very_short_artifact");
  if(directMetres<0.5||lengthMetres/Math.max(directMetres,0.5)>maximumDetourRatio)
    problems.push("worm_or_loop_shape");
  for(let i=1;i<coordinates.length-1;i++)
    if(geodesicSignedAngle(coordinates[i-1],coordinates[i],coordinates[i+1])>maximumTurnDegrees)
      problems.push("abrupt_reversal");
  for(let i=0;i<coordinates.length-1;i++)
    for(let j=i+2;j<coordinates.length-1;j++)
      if(segmentCross(coordinates[i],coordinates[i+1],coordinates[j],coordinates[j+1]))
        problems.push("self_crossing");
  return {pass:problems.length===0,problems:[...new Set(problems)],
    lengthMetres,detourRatio:lengthMetres/Math.max(directMetres,0.5)};
}
export function validateElderTrees(features){
  if(!Array.isArray(features))return {pass:false,trees:[],rejected:[{reason:"missing_evidence_collection"}]};
  const trees=[],rejected=[],ids=new Set();
  for(const tree of features){
    let reason=null;
    if(!tree||!ID.test(String(tree.id||"")))reason="missing_tree_identifier";
    else if(ids.has(tree.id))reason="duplicate_tree_identifier";
    else if(!tree.position||!Number.isFinite(tree.position.lat)||!Number.isFinite(tree.position.lon))
      reason="missing_position";
    else if(!verified(tree.evidence)||!isText(tree.evidence.observedAt))
      reason="missing_observed_tree_evidence";
    else if(tree.evidence.method==="canopy_assumption"||tree.evidence.method==="model_only")
      reason="model_inference_not_verified_elder";
    else if(!Number.isFinite(tree.position.uncertaintyMetres)||tree.position.uncertaintyMetres<0)
      reason="missing_positional_uncertainty";
    else if(tree.elderStatus!=="verified"||!isText(tree.qualification))
      reason="elder_classification_unverified";
    else {
      try{normalizeLocation(tree.position);}catch{reason="invalid_position";}
    }
    if(reason)rejected.push({id:tree?.id??null,reason});
    else {ids.add(tree.id);trees.push(tree);}
  }
  return {pass:rejected.length===0,trees,rejected};
}
/**
 * A new run invalidates any pending old run. The returned capability token
 * must be compared at EACH asynchronous publish boundary, not only at start.
 */
export function createRunCoordinator(){
  let version=0;
  let last=null;
  return Object.freeze({
    begin({runId,selectionId}){
      if(!isText(runId)||!isText(selectionId))throw new TypeError("Run and selection IDs required");
      const token=Object.freeze({version:++version,runId,selectionId});
      last=null;return token;
    },
    publish(token,snapshot){
      if(!token||token.version!==version||token.runId!==snapshot?.runId||
        token.selectionId!==snapshot?.selectionId)return false;
      last=snapshot;return true;
    },
    current(){return last;},
    invalidate(){version++;last=null;},
    isCurrent(token){return token?.version===version;}
  });
}
