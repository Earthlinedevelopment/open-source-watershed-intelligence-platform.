import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const path=process.argv[2]||'index.html';
const bytes=readFileSync(path);
const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
if(hash!=='cbe5cb610dae75b0b15f52af8a18f59969e9cbb6')throw Error('Parent mismatch: '+hash);
let s=bytes.toString('utf8');
function replaceOnce(old,next){if(s.split(old).length!==2)throw Error('Expected exactly one anchor: '+old);s=s.replace(old,next)}
replaceOnce("bindPropertyTargetMove16201();setPanel16188(true);reconcilePanel16188();","bindPropertyTargetMove16201();setPanel16188(!window.matchMedia('(max-width:760px)').matches);reconcilePanel16188();");
replaceOnce("if(mode==='regional'||shown==='regional')corridorTipRegionalReady16252=true;setTimeout(syncRegionalOrb16233,50);","if(mode==='regional'||shown==='regional')corridorTipRegionalReady16252=true;if(window.matchMedia('(max-width:760px)').matches&&(mode==='regional'||mode==='property'))setPanel16188(false);setTimeout(syncRegionalOrb16233,50);");
const css=`<!-- 2026-12-06 MOBILE MAP REPAIR CANDIDATE: presentation only. -->
<style id="earthline-mobile-map-repair-20261206">
@media(max-width:760px){
  #earthlineSwaleLegend16050,#earthlineAquiferLegend16070,#earthlineDiagramLegend16080{
    left:calc(var(--el-rail-16188) + 8px)!important;
    right:auto!important;
    max-width:calc(100vw - var(--el-rail-16188) - 16px)!important;
    box-sizing:border-box!important;
    font-size:10px!important;
    letter-spacing:0!important;
    min-height:24px!important;
    padding:5px 8px!important;
    line-height:1.2!important;
  }
  #earthlineSwaleLegend16050{top:72px!important;gap:6px!important;flex-wrap:wrap!important}
  #earthlineSwaleLegend16050 strong{display:none!important}
  #earthlineSwaleLegend16050 .el-grade{gap:4px!important}
  #earthlineSwaleLegend16050 .el-dot{width:8px!important;height:8px!important;flex:none}
  #earthlineAquiferLegend16070{top:118px!important;white-space:normal!important}
  #earthlineAquiferLegend16070 .el-aquifer-shape{flex:none}
  #earthlineDiagramLegend16080{top:165px!important}
  #earthlineRail16188,#earthlinePanel16188{box-sizing:border-box!important}
  #earthlinePanelBody16188{overscroll-behavior:contain}
}
</style>

`;
const anchor='<!-- MANTRA3: load the Elder Trees engine';
replaceOnce(anchor,css+anchor);
writeFileSync(path,s,'utf8');
console.log('Candidate applied to pinned parent; browser verification required before deployment.');
