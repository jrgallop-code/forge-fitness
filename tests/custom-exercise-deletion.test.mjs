import test from 'node:test';
import assert from 'node:assert/strict';
const data=new Map();
globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value))};
const library=await import('../js/workouts/exercise-library.js?v=exercise-library-catalogue-2');
test('delete removes custom exercise from choices but preserves its definition and recorded data',()=>{
 const item=library.addCustomExercise({name:'Typo test',muscleGroup:'Chest',equipment:'Cable'});
 data.set('history-fixture',JSON.stringify([{exerciseId:item.id,sets:[{weight:40,reps:10}]}]));
 assert.ok(library.getSelectableExercises().some(x=>x.id===item.id));
 assert.equal(library.deleteCustomExercise(item.id),true);
 assert.equal(library.getSelectableExercises().some(x=>x.id===item.id),false);
 assert.equal(library.getExerciseById(item.id).name,'Typo test');
 assert.ok(library.getExerciseById(item.id).archivedAt);
 assert.equal(JSON.parse(data.get('history-fixture'))[0].exerciseId,item.id);
 assert.equal(library.deleteCustomExercise(item.id),false);
});
test('built-in exercises cannot be deleted',()=>{
 const item=library.exercises[0];
 assert.equal(library.deleteCustomExercise(item.id),false);
 assert.ok(library.getSelectableExercises().some(x=>x.id===item.id));
});
