import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {equipmentArtFor,orderedEquipmentOptions,setEquipmentSelection} from "../js/workouts/equipment-visual-picker.js";

const read = p => readFileSync(new URL("../"+p,import.meta.url),"utf8");
const labels = ["Dumbbells","Barbell","Cable","Machine","Bodyweight","Kettlebell","Resistance Band","EZ Bar","Battle Ropes","Jump Rope","Landmine","Medicine Ball","Smith Machine","Stability Ball","Weighted Bodyweight","Other"];
const options = [{value:"",textContent:"All equipment"}, ...labels.toReversed().map(value=>({value,textContent:value})), {value:"Custom setup",textContent:"Custom setup"},{value:"Disabled",disabled:true}];

test("all equipment options use their own original compact WebP, in the intended order",()=>{
 const ordered=orderedEquipmentOptions(options);
 assert.deepEqual(ordered.map(x=>x.value),[...labels,"Custom setup"]);
 const slugs=labels.map(equipmentArtFor);
 assert.equal(new Set(slugs).size,16);
 for (const slug of slugs) {
  const name="assets/equipment-art/"+slug+"-v1.webp";
  const file=readFileSync(new URL("../"+name,import.meta.url));
  assert.equal(file.subarray(0,4).toString(),"RIFF");
  assert.equal(file.subarray(8,12).toString(),"WEBP");
  assert.ok(file.length<40000,name+" must stay lightweight");
  assert.ok(read("service-worker.js").includes("./"+name),name+" is available offline");
 }
 assert.equal(equipmentArtFor("Custom setup"),"other");
 assert.equal(equipmentArtFor("__proto__"),"other");
});
test("visual selection sends an ordinary change to the native filter, never substitutes category names",()=>{
 const select={value:"",options,events:[],dispatchEvent(event){this.events.push(event);}};
 assert.equal(setEquipmentSelection(select,"Dumbbells"),true);
 assert.equal(select.value,"Dumbbells");
 assert.equal(select.events.length,1);
 assert.equal(select.events[0].type,"change");
 assert.equal(select.events[0].bubbles,true);
 assert.equal(setEquipmentSelection(select,"Dumbbells"),true);
 assert.equal(select.events.length,1);
 assert.equal(setEquipmentSelection(select,"dumbbells"),false);
 assert.equal(setEquipmentSelection(select,"Disabled"),false);
 assert.equal(select.value,"Dumbbells");
 assert.equal(setEquipmentSelection(select,"Custom setup"),true);
 assert.equal(select.value,"Custom setup");
 assert.equal(setEquipmentSelection(select,""),true);
 assert.equal(select.value,"");
 assert.equal(select.events.length,3);
});
test("Library and Program Builder use the same accessible control and retain search and exercise thumbnails",()=>{
 for(const [file,attr] of [["exercise-library-page.js","data-library-equipment"],["manual-builder-catalogue.js","data-manual-equipment"]]){
  const js=read("js/workouts/"+file);
  assert.ok(js.includes('mountEquipmentPicker(section.querySelector("['+attr+']"))'));
  assert.match(js,/matchesExerciseBrowser\(x/);
  assert.match(js,/equipment:\s*state\.equipment/);
  assert.match(js,/exerciseThumbnail\(x\)/);
 }
 assert.match(read("js/workouts/exercise-library-page.js"),/syncEquipmentPicker\(section\.querySelector/);
 const picker=read("js/workouts/equipment-visual-picker.js");
 assert.match(picker,/aria-pressed/);
 assert.match(picker,/aria-expanded/);
 assert.match(picker,/img\.width = img\.height = 256/);
 assert.match(picker,/object-fit:contain/);
 assert.match(picker,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
 assert.match(picker,/var\(--accent/);
 assert.match(read("service-worker.js"),/equipment-visual-picker\.js/);
});

test("equipment art is circular while the labels remain outside the circle",()=>{
 const picker=read("js/workouts/equipment-visual-picker.js");
 assert.match(picker,/\.equipment-art-disc\{[^}]*aspect-ratio:1;[^}]*border-radius:50%/);
 assert.match(picker,/button\.append\(disc,label,check\)/);
 assert.match(picker,/\[aria-pressed="true"\] \.equipment-art-disc/);
 const onboarding=read("js/onboarding/onboarding.js"),styles=read("css/onboarding.css");
 assert.match(onboarding,/full_gym:"cable",home_gym:"barbell",minimal:"dumbbells",bodyweight:"bodyweight"/);
 assert.match(onboarding,/data-training-setup="\$\{v\}" aria-pressed="\$\{answers\.trainingSetup===v\}"/);
 assert.match(styles,/\.onboarding-setup-card \.ob-equipment-art\{[^}]*aspect-ratio:1;[^}]*border-radius:50%/);
 assert.match(styles,/\.onboarding-setup-grid \.onboarding-setup-card\{[^}]*background:transparent;border:0/);
});
