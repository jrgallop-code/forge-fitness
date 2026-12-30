import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const recap=read('js/workouts/workout-complete-recap.js');
const router=read('js/core/router.js');
const details=read('js/workouts/workout-plan-details.js');
const css=read('css/workout-plan-details.css');
test('Instagram shares the selected card directly to Stories, never the generic share sheet',async()=>{
  const fn=recap.slice(recap.indexOf('function initializeShareActions('),recap.indexOf('async function saveImageToPhotos('));
  const seen=[],status={textContent:''},button={dataset:{recapShare:'instagram'},addEventListener(_,f){this.tap=f;}};
  const overlay={querySelectorAll:()=>[button],querySelector:s=>s==='[data-recap-share-status]'?status:{children:[{},{}]}};
  const payload={cards:[{kind:'calendar'},{kind:'muscles'}],dayName:'Upper Body'};
  const plugin={openInstagramStories:async data=>{seen.push(['stories',data.imageData]);return {opened:true};}};
  const c=vm.createContext({window:{Capacitor:{isNativePlatform:()=>true,Plugins:{LevelUpInstagramShare:plugin}}},navigator:{share:()=>{throw Error('Generic share sheet must not open for Instagram');}},activeSlideIndex:()=>1,createShareImage:async(_p,index,_o,format)=>{seen.push([index,format]);return {}},blobToBase64:async()=> 'image-data',File:class{},slug:s=>s});
  vm.runInContext(fn,c);c.initializeShareActions(overlay,payload);await button.tap();
  assert.deepEqual(seen,[[1,'story'],['stories','image-data']]);assert.equal(status.textContent,'Instagram Stories opened.');assert.equal(button.disabled,false);
  plugin.openInstagramStories=async()=>({opened:false});await button.tap();assert.match(status.textContent,/unavailable/);
  assert.doesNotMatch(recap,/data-recap-format|initializeFormatChoices/);
  const native=read('ios/App/App/LevelUpInstagramSharePlugin.swift');
  const method=native.slice(native.indexOf('@objc func openInstagramStories'),native.indexOf('private func inboxQuery'));
  assert.match(native,/CAPPluginMethod\(name: "openInstagramStories"/);
  assert.match(method,/instagram-stories:\/\/share\?source_application=/);
  assert.match(method,/com\.instagram\.sharedSticker\.backgroundImage/);
  assert.match(method,/expirationDate/);
  assert.doesNotMatch(method,/PHPhotoLibrary|ATTrackingManager|IDFA/);
  const plist=read('ios/App/App/Info.plist');
  assert.match(plist,/<string>instagram-stories<\/string>/);
  assert.match(plist,/<key>InstagramStoriesAppID<\/key>\s*<string>\d+<\/string>/);
});
test('muscle shortcut preserves the chosen view but does not assign a scroll destination',()=>{
  assert.match(router,/if \(muscleMode\) initializeMuscleOverviewDestination\(muscleMode\)/);
  assert.doesNotMatch(router,/routeDestination\s*=\s*initializeMuscleOverviewDestination/);
  const code=router.slice(router.indexOf('let navigationEpoch'),router.indexOf('if ("scrollRestoration"'));
  const root={scrollTop:350,style:{},classList:{contains:()=>true,add(){},remove(){}},dataset:{theme:'elevate-dark'}};
  const app={scrollTop:550},body={scrollTop:120};let windows=0;
  const c=vm.createContext({document:{scrollingElement:root,documentElement:root,body,getElementById:()=>app},window:{scrollTo(){windows++;}}});
  vm.runInContext(code,c);
  for(const mode of ['recovery','volume']){
    const finish=c.beginRouteChange({setAttribute(){},removeAttribute(){}});
    root.scrollTop=90;app.scrollTop=200;body.scrollTop=100;
    finish();
    assert.equal(app.scrollTop,0,mode);assert.equal(root.scrollTop,0);assert.equal(body.scrollTop,0);
  }
  assert.equal(windows,4);
});
test('program days remain sequential with exercise details, muscle map and dedicated day starts',()=>{
  assert.match(details,/class="plan-detail-days is-day-list"/);
  assert.match(details,/days\.map\(\(day,index\)=>renderDay/);
  assert.match(details,/enhancePlanDetails\(screen\)/);
  assert.doesNotMatch(details,/initializeDayCarousel|data-plan-day-dot|Swipe left or right to view each day/);
  assert.match(details,/openWorkoutLogger\(plan, index, \{ startImmediately: true \}\)/);
  assert.match(details,/data-exercise-guide/);
  assert.match(details,/plan-overview-superset-label/);
  assert.match(css,/\.plan-detail-days\.is-day-list[^\{]+\{[\s\S]*?flex-direction:column/);
  assert.match(css,/border-top:3px solid var\(--line\)!important/);
});
test('exercise library uses the active theme canvas with flat rows, retaining filtering, thumbnails and custom exercise tools',()=>{
  const lib=read('js/workouts/exercise-library-page.js');
  assert.match(lib,/background:var\(--bg,var\(--body-background\)\)!important/);
  assert.match(lib,/\.exercise-library-row \{background:transparent!important;border:0!important;border-bottom:1px solid var\(--line\)!important/);
  for(const feature of ['data-library-search','data-library-category','data-library-equipment','data-library-guide','exerciseThumbnail','data-library-create','data-library-edit','data-library-delete','mountEquipmentPicker']) assert.ok(lib.includes(feature),feature);
});

test('day-list thumbnail overrides the inline 44px component and fills a single outer frame',()=>{
 assert.match(css,/\.is-day-list \.plan-detail-exercise-thumb \.routine-thumbnail \{[\s\S]*?width:100%!important;height:100%!important/);
 assert.match(css,/\.is-day-list \.plan-detail-exercise-thumb \.routine-thumbnail img \{[\s\S]*?object-fit:cover!important/);
 assert.match(read('service-worker.js'),/workout-plan-details\.css\?v=day-list-2-full-thumbs/);
});
