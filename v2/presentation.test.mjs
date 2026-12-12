import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
test("mobile map remains the main surface, with independent information scroll",()=>{
  assert.match(html,/grid-template-rows:minmax\(0,65dvh\) minmax\(0,35dvh\)/);
  assert.match(html,/#map\{height:65dvh\}/);
  assert.match(html,/overscroll-behavior:contain/);
  assert.match(html,/aside\{[^}]*overflow:auto/);
});
test("desktop map and sidebar are separate elements, with no forced overlay",()=>{
  assert.match(html,/grid-template-columns:minmax\(270px,355px\) minmax\(0,1fr\)/);
  assert.match(html,/class="map-wrap"/);
  assert.match(html,/id="map"/);
  assert.match(html,/aria-label="Earthline analysis"/);
});
test("warning and scientific uncertainty cannot be hidden from preview",()=>{
 assert.match(html,/Engineering preview/);
 assert.match(html,/scientific coverage is NOT yet certified/);
 assert.match(html,/Swale prescriptions blocked/);
});

test("tablet widths receive the map-first layout rather than a cramped desktop sidebar",()=>{
 assert.ok(html.includes("@media(max-width:900px)"));
});
