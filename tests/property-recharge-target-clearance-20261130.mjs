// Read-only regression: Property swale visualization obeys target clearance/4% and gauge naming.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync('index.html','utf8');
const matched=html.match(/function earthlineInsideRechargeTarget20261130\(px,py\)\{[\s\S]*?\n\}/);
assert.ok(matched,'Property target exclusion helper missing');
const ctx={M:{cellM:1,rechZones:[{gx:50,gy:50,rx:10,ry:5,a:0}]},earthlinePropertyTierActive16326:()=>true,Math,Number,Array};
vm.runInNewContext(matched[0],ctx,{timeout:1000});
const f=ctx.earthlineInsideRechargeTarget20261130;
assert.equal(f(50,50),true,'center must be excluded');
assert.equal(f(60,50),true,'ellipse boundary must be excluded');
assert.equal(f(50,55),true,'minor-axis boundary must be excluded');
assert.equal(f(70,70),false,'open ground not excluded by target');
// Sample a line across an entire target and verify the buffered center is vetoed.
const crossing=[];for(let x=20;x<=80;x+=0.25)crossing.push([x,50]);
const rejected=crossing.filter(p=>f(...p));
assert.ok(rejected.length>80,'crossing corridor center and buffer must be rejected');
assert.equal(f(20,50),false,'unaffected outer segment must remain eligible');
assert.equal(f(80,50),false,'opposite outer segment must remain eligible');
ctx.M.rechZones=[{gx:50,gy:50,rx:10,ry:5,a:Math.PI/2}];
assert.equal(f(50,59),true,'rotated major axis excluded');
assert.equal(f(70,50),false,'rotated minor axis not over-excluded');
ctx.earthlinePropertyTierActive16326=()=>false;
assert.equal(f(50,50),false,'regional screen not modified');
ctx.earthlinePropertyTierActive16326=()=>true;
ctx.M.rechZones=[];
assert.equal(f(50,50),false,'no targets means no false exclusion');
assert.match(html,/margin=12\/cellM/, 'twelve-metre clearance covers the miter-limited textured swale footprint');
assert.match(html,/function earthlineDisplaySafePropertyFC20261130\(fc\)/,'render-only authoritative clearance function exists');
assert.match(html,/return verified\?earthlineDisplaySafePropertyFC20261130\(fc\):SAFE_EMPTY_16221/,'safe authoritative fallback is clipped');
assert.match(html,/earthlineDisplaySafePropertyFC20261130\(fc\):EMPTY/,'texture authoritative source is clipped');
assert.match(html,/if\(earthlineInsideRechargeTarget20261130\(px,py\)\)return false;/,
  'final swale corridor sampler must veto target intersections');
assert.match(html,/earthlineSplitUsableSegments\(s\.pts,4\)/,
  'native Property display retains 4% slope ceiling');
assert.match(html,/earthlineFinalSafeSegments15771\(displaySeg,4\)/,
  'native Property final display retains 4% slope ceiling');
assert.match(html,/maxDrawSlope20261130=earthlinePropertyTierActive16326\(\)\?4:33/,
  'canvas display must use Property 4% and retain Regional screening');
assert.match(html,/earthlinePathPointUsable\(gx,gy,earthlinePropertyTierActive16326\(\)\?4:33\)/,
  'smoothing must not re-admit steep Property cells');
assert.equal(html.includes('Recharge Suitability'),false,
  'no stale Recharge Suitability label should survive');
assert.ok(html.includes('Recharge Potential'),'approved gauge label present');
console.log('PASS: 8 synthetic target/slope-scope checks plus gauge/renderer integration assertions');
