import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const quickLog = readFileSync('js/core/ios-quick-log.js', 'utf8');
const tracker = readFileSync('js/progress/weight-tracker.js', 'utf8');

function takeFunction(source, start, end) {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, 'Expected source block not found: ' + start);
  return source.slice(a, b).replace(/^export /, '');
}

test('iOS Log Photos opens the dedicated Progress Photos destination', () => {
  const open = takeFunction(quickLog, 'function openExisting(destination) {', '\nfunction ensureNavigation()');
  const source = readFileSync('js/progress/progress-ui.js', 'utf8');
  const iconSource = source.slice(0, source.indexOf('import { renderCalorieStats'));
  assert.ok(iconSource.includes('function progressIcon'));
  // Evaluate the shared category renderer as well as the destination itself.
  const renderSource = source.replace(/^import .*;\s*$/gm, '').replace(/^export /gm, '');
  const router = readFileSync('js/core/router.js', 'utf8');
  const app = readFileSync('js/app.js', 'utf8');
  const tabs = {};
  const document = {
    querySelectorAll() { return [
      { dataset: { page:'progress' }, classList: { toggle(name, value) { tabs.progress = value; } } }
    ]; },
    dispatchEvent(event) { this.navigation = event.detail; }
  };
  const context = vm.createContext({
    document, closeSheet(){},
    CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options.detail; } }
  });
  vm.runInContext(open + '\nopenExisting("photos");', context);
  assert.equal(document.navigation.page, 'progress-photos', 'Log shortcut must not navigate to generic Progress');
  assert.equal(tabs.progress, true, 'Bottom Progress tab should be active');

  const html = vm.runInNewContext(renderSource + '\nrenderPhotosProgressDestination()', {
    renderPhotoJournal: () => '<section class="photo-journal"><input id="photo-journal-date"><button id="save-photo-journal-btn">Save Photo</button></section>'
  });
  assert.match(html, /data-progress-destination="photo"/);
  assert.match(html, /data-progress-category/);
  assert.match(html, /<option value="photo" selected>Photos<\/option>/);
  assert.match(html, /id="photo-log-tab"/);
  assert.ok(html.includes('class="progress-tab active"'), 'Photos tab should be active initially');
  assert.match(html, /id="photo-log-progress"/);
  assert.match(html, /id="save-photo-journal-btn"/);
  assert.match(html, /<svg class="app-inline-icon"/);
  assert.doesNotMatch(html, /📈|⚖️|🏋️|📷/);
  assert.doesNotMatch(html, /id="lifting-progress"|id="weight-progress"/, 'The overview panels must not be rendered first');
  assert.match(router, /case "progress-photos":/);
  assert.ok(router.includes('content.innerHTML = renderPhotosProgressDestination()'));
  assert.ok(router.includes('safeInitialize("Progress photos", initializePhotoJournal)'));
  assert.ok(app.includes('page==="progress-photos"'), 'The navigation bar should recognize the Photos destination');
});

test('Quick Workout reuses existing workout functions and preserves the PWA gate', () => {
  assert.match(quickLog, /window\.Capacitor\?\.isNativePlatform/);
  assert.match(quickLog, /getPlatform\?\.\(\) === "ios"/);
  assert.match(quickLog, /data-ql-workout="resume"/);
  assert.match(quickLog, /data-ql-workout="today"/);
  assert.match(quickLog, /data-ql-workout="repeat"/);
  assert.doesNotMatch(quickLog, /data-ql-workout="empty"/);
  assert.match(quickLog, /data-ql-workout="smart"/);
  assert.match(quickLog, /data-ql-workout="manual"/);
  assert.match(quickLog, /data-ql-workout="import"/);
  assert.match(quickLog, /data-ql-workout="routine"/);
  assert.match(quickLog, /openActiveWorkout\(\)/);
  assert.match(quickLog, /openWorkoutLogger\(plan\)/);
  assert.match(quickLog, /data-workout-live-new-plan/);
  assert.match(quickLog, /data-workout-live-create-action/);
  assert.match(quickLog, /levelup:navigate/);
});


test('Quick Log Nutrition respects the existing feature toggle and balances five tiles', () => {
  const css = readFileSync('css/ios-quick-log.css', 'utf8');
  assert.match(quickLog, /import \{ isNutritionEnabled \} from "\.\/app-feature-preferences\.js/);
  assert.match(quickLog, /const showNutrition = isNutritionEnabled\(\)/);
  assert.match(quickLog, /ios-quick-log-grid\$\{showNutrition \? "" : " is-five"\}/);
  assert.match(quickLog, /showNutrition \? `<button type="button" data-ql-action="food"/);
  assert.match(css, /\.ios-quick-log-grid\.is-five\s*\{\s*grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(css, /\.ios-quick-log-grid\.is-five > button:nth-child\(4\)/);
});

test("iOS Finisher Series uses seven approved workouts, existing exercises and logger features",async()=>{
  const {standaloneWorkouts}=await import("../js/workouts/standalone-workout-catalogue.js");
  await import("../js/workouts/exercise-library-expansion.js?v=exercise-library-expansion-1");
  const {getExerciseById}=await import("../js/workouts/exercise-library.js?v=exercise-library-catalogue-2");
  const {sessionTargetState}=await import("../js/workouts/routine-builder-model.js");
  const plans=standaloneWorkouts.filter(p=>p.finisherSeries);
  const byName=name=>plans.find(p=>p.name===name);
  assert.equal(plans.length,7);
  assert.equal(new Set(plans.map(p=>p.id)).size,7);
  assert.deepEqual(plans.map(p=>p.finisherArtSlot),[0,1,2,3,4,5,6]);
  assert.equal(plans.filter(p=>p.accessTier==="pro").length,3);
  for(const p of plans){
    assert.equal(p.category,"Finisher Series");
    assert.equal(p.standaloneWorkout,true);
    assert.equal(p.days.length,1);
    assert.ok(!/AMRAP|EMOM|rest-pause/i.test(p.finisherMethod));
    for(const e of p.days[0].exercises){
      assert.ok(getExerciseById(e.id),e.id);
      assert.ok(e.sets>0&&e.reps);
      if(e.trackingType==="duration")assert.equal(getExerciseById(e.id).trackingType,"duration");
    }
  }
  for(const [name,counts] of [["Armageddon",[2,2]],["Delt Destroyer",[4]],["Quad Apocalypse",[2,2]],["Back Attack",[2,2]],["Glute Inferno",[3]]]){
    const groups=new Map();
    for(const e of byName(name).days[0].exercises){
      assert.ok(e.supersetGroup);
      assert.ok([60,90,120,180].includes(e.restSetting.seconds));
      const members=groups.get(e.supersetGroup)||[];members.push(e);groups.set(e.supersetGroup,members);
    }
    assert.deepEqual([...groups.values()].map(g=>g.length),counts);
    for(const members of groups.values())assert.equal(new Set(members.map(e=>e.sets)).size,1);
  }
  for(const e of byName("Chest Meltdown").days[0].exercises)for(let i=0;i<e.sets;i++){
    const state=sessionTargetState(e,i);
    assert.equal(state.dropSets.length,1);
    assert.equal(state.dropSets[0].completed,false);
    assert.equal(state.dropSets[0].weight,null);
    assert.equal(state.dropSets[0].reps,null);
    assert.equal(state.dropSets[0].draftReps,8);
  }
  const {existsSync}=await import("node:fs");
  const paths=["assets/program-covers/finisher-series.webp"];
  if(existsSync("www/index.html"))paths.push("www/assets/program-covers/finisher-series.webp");
  for(const path of paths){
    const b=readFileSync(path);
    assert.equal(b.toString("ascii",0,4),"RIFF");
    assert.equal(b.toString("ascii",8,12),"WEBP");
    assert.ok(b.length>10000&&b.length<400000);
  }
  const {spawnSync}=await import("node:child_process");
  const check=spawnSync(process.execPath,["--check","js/workouts/standalone-workouts.js"],{encoding:"utf8"});
  assert.equal(check.status,0,check.stderr);
});
