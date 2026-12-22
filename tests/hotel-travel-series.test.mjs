import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hotelTravelDescription,hotelTravelWorkouts} from '../js/workouts/hotel-travel-workouts.js';
import {getExerciseById} from '../js/workouts/exercise-library.js';
import {getPlanArtwork} from '../js/workouts/workout-art-manifest.js';
import {getWeeklyPlanVolume} from '../js/workouts/plan-muscle-volume.js';
import {runInNewContext} from 'node:vm';
function dimensions(data){
 assert.equal(data.toString('ascii',0,4),'RIFF');
 assert.equal(data.toString('ascii',8,12),'WEBP');
 for(let p=12;p+8<=data.length;){
  const type=data.toString('ascii',p,p+4),length=data.readUInt32LE(p+4),i=p+8;
  if(type==='VP8X')return [1+data.readUIntLE(i+4,3),1+data.readUIntLE(i+7,3)];
  if(type==='VP8 '){assert.deepEqual([...data.subarray(i+3,i+6)],[0x9d,0x01,0x2a]);return [data.readUInt16LE(i+6)&0x3fff,data.readUInt16LE(i+8)&0x3fff]}
  if(type==='VP8L'){assert.equal(data[i],0x2f);const v=data.readUInt32LE(i+1);return [1+(v&0x3fff),1+((v>>>14)&0x3fff)]}
  p=i+length+(length%2);
 }
 throw Error('WebP dimensions missing');
}
test('hotel travel workouts are one-off and only use existing basic equipment',()=>{
 assert.equal(hotelTravelWorkouts.length,9);
 assert.equal(new Set(hotelTravelWorkouts.map(w=>w.id)).size,9);
 assert.match(hotelTravelDescription,/20–35 minute/);
 for(const w of hotelTravelWorkouts){
  assert.equal(w.days.length,1);assert.equal(w.standaloneWorkout,true);assert.ok(w.minutes>=20&&w.minutes<=35);
  assert.equal(w.accessTier,'free');
  for(const e of w.days[0].exercises){const info=getExerciseById(e.id);assert.ok(info,e.id);assert.ok(['Dumbbells','Bodyweight'].includes(info.equipment),info.name);assert.ok(e.sets>0)}
 }
});
test('series tile is native 16:9 and individual comic covers are native 4:5',()=>{
 const paths=['assets/program-covers/hotel-travel/series.webp',...hotelTravelWorkouts.map(w=>w.coverImage)];
 assert.equal(new Set(paths).size,10);
 for(const p of paths)assert.deepEqual(dimensions(readFileSync(new URL('../'+p,import.meta.url))),p.endsWith('/series.webp')?[960,540]:[640,800],p);
});
test('hotel collection is wired into Explore and starts single sessions',()=>{
 const landing=readFileSync(new URL('../js/workouts/workout-landing-live.js',import.meta.url),'utf8');
 const series=readFileSync(new URL('../js/workouts/workout-series-browser.js',import.meta.url),'utf8');
 const ui=readFileSync(new URL('../js/workouts/hotel-travel-series.js',import.meta.url),'utf8');
 assert.match(landing,/renderHotelSeriesCard\(\)/);
 assert.match(landing,/renderHotelStandaloneShelf\(\)/);
 assert.match(landing,/\[\.\.\.allCataloguePlans,\.\.\.hotelTravelWorkouts\]/);
 assert.match(series,/standalone:true/);
 assert.match(series,/g\.standalone\?' workouts/);
 assert.match(ui,/isOneOff:true/);
 assert.match(ui,/openWorkoutLogger/);
 assert.match(ui,/class="lu-explore-series-card"/);
 assert.match(ui,/class="lu-explore-rail"/);
 assert.match(ui,/data-explore-series="Hotel Travel Series"/);
 assert.match(ui,/data-hotel-workout-shortcut/);
 assert.match(ui,/startImmediately:true/);
 assert.match(ui,/class="workout-live-plan-row"/);
 assert.match(ui,/class="workout-live-row-main"/);
 assert.doesNotMatch(ui,/object-fit:contain|#e6cba0|lu-hotel-dialog/);
 assert.match(ui,/width="640" height="800"/);
});

test('every hotel workout has complete session metadata, artwork, and actual muscle credits',()=>{
 const src=readFileSync(new URL('../js/workouts/workout-plan-details.js',import.meta.url),'utf8');
 const info=src.slice(src.indexOf('function planInfoIcon('),src.indexOf('function renderProgramAbout('));
 const stats=src.slice(src.indexOf('function getPlanStats('),src.indexOf('function exerciseName('));
 const render=runInNewContext(info+stats+'; (plan)=>renderPlanInfo(plan,getPlanStats(plan))',{
  inferredProgramDetails:()=>({equipment:"Not specified",difficulty:"Not specified"}),
  getExerciseById,escapeHtml:String
 });
 for(const w of hotelTravelWorkouts){
  const markup=render(w);
  for(const expected of ["Sessions","Workout type","Standalone","Exercises","Working sets","Training focus","Experience","Session estimate","Equipment",w.trainingType,w.equipmentLabel,w.minutes+" min"])
   assert.ok(markup.includes(expected),w.name+" missing "+expected);
  assert.doesNotMatch(markup,/Days \/ week|Program length/);
  assert.equal(getPlanArtwork(w).src.split("?")[0],w.coverImage);
  assert.ok(getWeeklyPlanVolume(w).size>0,w.name+" has no muscle groups");
 }
 assert.match(src,/export function openStandaloneWorkoutDetails/);
 assert.match(src,/if \(standalone\) \{ closePlanDetails\(\); onStandaloneStart\(\); return; \}/);
 assert.match(src,/enhancePlanDetails\(screen\)/);
 assert.match(src,/renderSimilarPlans\(plan\)/);
 const hotel=readFileSync(new URL('../js/workouts/hotel-travel-series.js',import.meta.url),'utf8');
 assert.match(hotel,/openStandaloneWorkoutDetails\(workout/);
 assert.doesNotMatch(hotel,/lu-hotel-detail-cover|data-hotel-start/);
});
