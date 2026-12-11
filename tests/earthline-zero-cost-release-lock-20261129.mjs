import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync('earthline-launch-16872.js','utf8');
const configFile=JSON.parse(readFileSync('earthline-cost-control-16872.json','utf8'));

assert.equal(configFile.paidSearchEnabled,false,'committed config must disallow paid search');
for(const key of ['guestDaily','accountDaily','hardDailyPerBrowser'])
  assert.equal(configFile[key],0,key+' cannot authorize a paid request');
assert.equal(configFile.failClosed,true,'search control must fail closed');

const fallback=source.match(/^const FALLBACK=(\{[^\n]*\});$/m)?.[1];
const loadConfig=source.split('\n').find(line=>line.startsWith('async function loadConfig(){'));
assert.ok(fallback&&loadConfig,'runtime config loading owner must remain present');
assert.match(fallback,/paidSearchEnabled:false/);
assert.match(fallback,/guestDaily:0,accountDaily:0,hardDailyPerBrowser:0/);
assert.match(loadConfig,/config=\{\.\.\.FALLBACK,\.\.\.j,paidSearchEnabled:false,guestDaily:0,accountDaily:0,hardDailyPerBrowser:0,failClosed:true\}/);
assert.match(source,/const daily=Math\.min\(Number\(config\.hardDailyPerBrowser\?\?0\),signed\?Number\(config\.accountDaily\?\?0\):Number\(config\.guestDaily\?\?0\)\)/);
assert.match(source,/billable\.test\(url\)/,'billable Mapbox search interception must persist');
assert.match(source,/const g=await allowPaidSearch\(\)/,'fetch requests still pass through fail-closed gate');

async function simulateConfig(json,ok=true){
  const context={
    rawFetch:async()=>({ok,json:async()=>json}),
    updateQuotaText:()=>{}
  };
  vm.createContext(context);
  vm.runInContext(
    "const CONFIG_URL='earthline-cost-control-16872.json'; "+
    'const FALLBACK='+fallback+'; let config={...FALLBACK},configReady=false; '+
    loadConfig+';globalThis.result=()=>({config,configReady});',context);
  await vm.runInContext('loadConfig()',context);
  return vm.runInContext('result()',context);
}
for(const test of [
  {name:'hostile remote config',config:{enabled:true,paidSearchEnabled:true,guestDaily:999,accountDaily:999,hardDailyPerBrowser:999,failClosed:false},ok:true},
  {name:'partial remote config',config:{enabled:true},ok:true},
  {name:'unavailable config',config:{},ok:false}
]){
  const {config,configReady}=await simulateConfig(test.config,test.ok);
  assert.equal(configReady,true,test.name+' settled');
  assert.equal(config.paidSearchEnabled,false,test.name+' cannot turn paid search on');
  assert.equal(config.failClosed,true,test.name+' retains fail-closed protection');
  for(const key of ['guestDaily','accountDaily','hardDailyPerBrowser'])
    assert.equal(config[key],0,test.name+' cannot raise '+key);
}

for(const path of [
  '.github/workflows/earthline-refresh-swale-cache-20261126.yml',
  '.github/workflows/phone-map-first-acceptance-20261128.yml',
  '.github/workflows/map-readiness-before-property-20261128.yml',
  '.github/workflows/frozen-clearance-owner-20261128.yml',
  '.github/workflows/exclusion-index-source-owner-20261128.yml'
]){
  const workflow=readFileSync(path,'utf8');
  assert.match(workflow,/^\s+contents: read\s*$/m,path+' must have read-only permissions');
  assert.doesNotMatch(workflow,/\bcontents:\s*write\b|\bgit\s+push\b|persist-credentials:\s*true\b/,path+' is a forbidden repository writer');
}
console.log('EARTHLINE_ZERO_COST_RELEASE_LOCK_PASS: 3 remote-config simulations, 5 read-only workflows, cost breaker intact');
