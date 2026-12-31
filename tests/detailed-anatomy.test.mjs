import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DETAILED_OVERLAY_OPACITY, BODY_WIDTH, BODY_HEIGHT, BODY_VIEWBOX, detailedMasks, detailedImagePath, detailedBodyMarkup, detailedExportSvg } from "../js/core/detailed-anatomy.js";
const groups = ["Adductors","Back","Biceps","Calves","Chest","Core","Forearms","Glutes","Hamstrings","Quads","Rear Delts","Shoulders","Triceps"];
test("all four maps use canonical Level Up muscle groups and distinct masks",()=>{
  for(const sex of ["male","female"]){
    const parts=["front","back"].flatMap(side=>detailedMasks(sex,side));
    assert.deepEqual([...new Set(parts.map(p=>p.muscle))].sort(),groups);
    assert.equal(new Set(parts.map(p=>p.id)).size,parts.length);
    for(const p of parts) assert.match(p.d,/^[mM]/);
    assert.ok(detailedMasks(sex,"back").some(m=>m.muscle==="Rear Delts"));
    assert.ok(!parts.some(m=>["neck","hip_flexors"].includes(m.group)));
    for(const side of ["front","back"]){
      const lowerLeg=detailedMasks(sex,side).filter(m=>m.muscle==="Calves");
      assert.ok(lowerLeg.some(m=>m.group==="calves"),`${sex} ${side} calf mask`);
      assert.ok(lowerLeg.some(m=>m.group==="tibialis"),`${sex} ${side} shin mask`);
    }
  }
});
test("eight bundled WebP images use the original 1365 by 2048 canvas",()=>{
  assert.equal(BODY_WIDTH,1365*25.4/96);
  assert.equal(BODY_HEIGHT,2048*25.4/96);
  for(const sex of ["male","female"])for(const side of ["front","back"])for(const theme of ["light","dark"]){
    const file=detailedImagePath(sex,side,theme), buf=readFileSync(file);
    assert.equal(buf.toString("ascii",0,4),"RIFF");
    assert.equal(buf.toString("ascii",8,12),"WEBP");
    assert.equal(buf.toString("ascii",12,16),"VP8X");
    assert.equal(buf.readUIntLE(24,3)+1,1365);
    assert.equal(buf.readUIntLE(27,3)+1,2048);
    assert.ok(buf[20]&16,"image must retain alpha channel");
    assert.ok(readFileSync("service-worker.js","utf8").includes(file));
  }
});
test("transparent layers preserve the metric's original attributes and are theme switchable",()=>{
  const s=detailedBodyMarkup("female","front","seven-day-volume-anatomy","Front",m=>`data-seven-day-muscle="${m}" fill="#2f80ff"`);
  assert.match(s,/class="seven-day-volume-anatomy levelup-detailed-anatomy"/);
  assert.ok(s.includes(`viewBox="${BODY_VIEWBOX}"`));
  assert.ok(s.includes(`opacity="${DETAILED_OVERLAY_OPACITY}"`));
  assert.ok(DETAILED_OVERLAY_OPACITY>=.6&&DETAILED_OVERLAY_OPACITY<=.7);
  assert.match(s,/female-front-light.webp/);assert.match(s,/female-front-dark.webp/);
  assert.match(s,/data-seven-day-muscle="Chest" fill="#2f80ff"/);
  assert.doesNotMatch(s,/<use\b/);
});
test("share/export embeds artwork and excludes untrained masks",()=>{
  const s=detailedExportSvg("male","back","data:image/webp;base64,AAA",m=>m==="Back"?'fill="#3788fa"':null);
  assert.match(s,/href="data:image\/webp;base64,AAA"/);
  assert.ok(s.includes(`opacity="${DETAILED_OVERLAY_OPACITY}"`));
  assert.doesNotMatch(s,/assets\/|data-detailed-mask="glutes"/);
  assert.match(s,/data-detailed-mask="upper_back"/);
});
