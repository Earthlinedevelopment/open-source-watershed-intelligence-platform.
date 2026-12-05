import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const src=await readFile(new URL('../index.html',import.meta.url),'utf8');
const start=src.indexOf('async function runDirectAddressProperty16291(');
const end=src.indexOf('\n  async function action(e){',start);
assert(start>=0&&end>start,'Property address controller exists');
const run=src.slice(start,end);
const marker='EARTHLINE_V2_DIRECT_ADDRESS_CAMERA_20261204';
assert.equal(run.split(marker).length-1,1);
const idxMove=run.indexOf('await moveOwnerV2(loc,{immediateForAnalysis:true})');
const idxChecked=run.indexOf('direct_address_camera_verified');
const idxGoverned=run.indexOf('const governed=window.earthlineDeclarePropertyAtCrosshair16173');
assert(idxMove>=0&&idxChecked>idxMove&&idxGoverned>idxChecked,
  'visible camera must be verified BEFORE Property lifecycle');
assert.match(run,/Math\.abs\(Number\(centerV2\.lat\)-Number\(loc\.lat\)\)>0\.003/);
assert.match(run,/Math\.abs\(Number\(centerV2\.lng\)-Number\(loc\.lng\)\)>0\.003/);
assert.match(run,/if\(!isCurrentRun\(runToken\)\)/);
assert.match(run,/verified address did not move the map/);
assert.match(run,/map camera is not centered on the verified Property address/);
assert.equal((src.match(/id:"us-[a-z]{2}",query:/g)||[]).length,50);
console.log('V2 DIRECT ADDRESS MAP SYNCHRONIZATION CONTRACT PASS',{
  oneOwner:true,visibleMoveBeforeProperty:true,runTokenChecked:true,
  cameraCoordinatesVerified:true,all50ProfilesPreserved:true
});
