import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Import as data URL, as the repository keeps legacy Node package settings.
const source = await readFile(new URL('../v2/hydrogeology-source-adapter.js', import.meta.url), 'utf8');
const mod = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

const valid = {
  HR_Type: 'PA',
  HR_Name: 'Test principal aquifer',
  HR_Code: 'TEST-PA',
  HR_ID: 'P01',
  HR_Litholo: 'sandstone'
};
const shr = { ...valid, HR_Type: 'SHR', HR_Name: 'Test secondary region' };
assert.equal(mod.classifyHydrogeologicRegion(valid), 'principal_aquifer');
assert.equal(mod.classifyHydrogeologicRegion(shr), 'secondary_hydrogeologic_region');

for (const field of ['HR_Name', 'HR_Code', 'HR_ID', 'HR_Litholo']) {
  const missing = { ...valid };
  delete missing[field];
  assert.equal(mod.validateHydrogeologicRegionProperties(missing).valid, false);
  assert.equal(mod.classifyHydrogeologicRegion(missing), 'hydrogeologic_region',
    field + ' omission must not be presented as an aquifer');
  const feature = mod.normalizeHydrogeologicRegionFeature({
    type: 'Feature', geometry: { type: 'Polygon', coordinates: [] }, properties: missing
  });
  assert.equal(feature.properties.earthline_source_schema_valid, false);
  assert.equal(feature.properties.earthline_context_class, 'hydrogeologic_region');
  assert.equal(feature.properties.earthline_source_schema_reason, 'missing-required-usgs-fields');
}
const unknown = { ...valid, HR_Type: 'INVALID' };
assert.equal(mod.classifyHydrogeologicRegion(unknown), 'hydrogeologic_region');

console.log('Earthline V2 malformed USGS classification fail-closed: PASS');
