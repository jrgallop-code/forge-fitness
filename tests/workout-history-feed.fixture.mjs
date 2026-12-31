// Exercise the production history renderer/event bindings with deterministic
// session/storage/navigation adapters rather than touching saved user data.
import {readFileSync} from 'node:fs';
export const source=readFileSync(new URL('../js/workouts/workout-history.js',import.meta.url),'utf8')
    .replace(/^import .*;\s*$/gm,'')
    .replace(/\bexport function /g,'function ');
export const sessions=[
    {id:'older',date:'2026-12-20',completedAt:'2026-12-20T14:00:00Z',planName:'Travel',trainingDayName:'Hotel workout',durationMinutes:22,exercises:[{exerciseId:'push-up',name:'Push-Up',sets:[{weight:0,reps:8,completed:true}]}]},
    {id:'newest',date:'2026-12-30',completedAt:'2026-12-30T14:00:00Z',planName:'Strength Program',trainingDayName:'Day 1 — Back / Chest',durationMinutes:42,exercises:[
        {exerciseId:'lat-pulldown',name:'Lat Pulldown',muscleGroup:'Back',equipment:'Cable',sets:[{weight:25,reps:20,rir:2,completed:true,dropSets:[{weight:15,reps:6}]},{weight:25,reps:12,completed:true}]},
        {exerciseId:'cable-row',name:'Seated Cable Row — V Grip',sets:[{weight:30,reps:10,completed:true}]},
        {exerciseId:'rower',name:'Rower',type:'cardio',trackingType:'notes',durationMinutes:5,distance:'900 m',notes:'Easy <steady> pace'},
        {exerciseId:'plank',name:'Plank',sets:[{weight:null,reps:null,durationSeconds:40,completed:true}]},
        {exerciseId:'custom',name:'Custom <exercise>',sets:[{weight:0,reps:10,completed:true}]},
        {exerciseId:'blank',name:'Not recorded',sets:[{weight:null,reps:null,completed:false}]}
    ]},
    {id:'middle',date:'2026-12-24',completedAt:'2026-12-24T14:00:00Z',planName:'Circuit',trainingDayName:'Circuit day',isCircuit:true,exercises:[{exerciseId:'squat',name:'Squat',sets:[{weight:0,reps:10,completed:true}]}]}
];
export const adapters=`
const calls=[];
let fixtureSessions=${JSON.stringify(sessions)};
let active=null;
const UNIT_KINDS={LIFTING_WEIGHT:"lifting"};
function isCircuit(s){return !!s.isCircuit}
const CIRCUIT_PROGRESS_NOTE="Circuit progress";
function circuitRoundsCompleted(){return 3}
function navigate(page){calls.push(["navigate",page])}
function calculatePrCounts(){return new Map([["newest",2]])}
function getActiveWorkout(){return active}
function getWorkoutSessions(){return fixtureSessions}
function discardActiveWorkout(){calls.push(["discard"]);active=null;return true}
function openActiveWorkout(){calls.push(["openActive"])}
function openCompletedWorkoutForEdit(id){calls.push(["edit",id]);return true}
function resumeCompletedWorkout(id){calls.push(["resume",id]);return true}
function deleteCompletedWorkout(id){calls.push(["delete",id]);fixtureSessions=fixtureSessions.filter(s=>s.id!==id);return true}
function calculateWorkoutVolume(s){return s.id==="newest"?800:0}
function formatUnitMass(value){return value+" kg"}
function resolveSessionExerciseIdentity(exercise){return {...exercise,name:exercise.name||"Exercise",exerciseId:exercise.exerciseId}}
function exerciseThumbnail(exercise,{loading="eager"}={}){return '<span class="routine-thumbnail" aria-hidden="true" data-test-thumbnail="'+exercise.exerciseId+'" data-loading="'+loading+'"><svg width="24" height="24"></svg></span>'}
`;
export function createRenderer(){
    return new Function(adapters+'\n'+source+'\nreturn {renderWorkoutHistory,renderWorkoutPreview,renderHistoryCard, calls, setActive(value){active=value}, fixtureSessions}')();
}
export const browserSource=adapters+'\n'+source+'\nwindow.historyTest={calls, initialize(){document.getElementById("content").innerHTML=renderWorkoutHistory();initializeWorkoutHistory()}};window.historyTest.initialize();';
