import { hotelTravelDescription, hotelTravelWorkouts } from "./hotel-travel-workouts.js";
import { getExerciseById } from "./exercise-library.js?v=exercise-library-catalogue-2";
import { exerciseThumbnail } from "./exercise-thumbnails.js";
import { openWorkoutLogger } from "./workout-session.js?v=native-navigation-stability-1";
import { programTierBadge } from "./program-access.js";

const artVersion = "?v=hotel-card-parity-1";
const cover = "assets/program-covers/hotel-travel/series.webp"+artVersion;
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const setLabel = e => e.cardioTarget?.durationMinutes ? e.cardioTarget.durationMinutes + " min" : e.sets + " × " + e.reps;
const makeId = () => crypto.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2);
const currentScroll = () => document.getElementById("app")?.scrollTop ?? window.scrollY;
const scroll = y => { const app=document.getElementById("app"); if(app)app.scrollTop=y; window.scrollTo({top:y,behavior:"instant"}); };

function startWorkout(workout) {
    const plan = JSON.parse(JSON.stringify(workout));
    openWorkoutLogger({...plan, id:"one-off-"+makeId(), sourceTemplateId:workout.id, isOneOff:true},0,{startImmediately:true});
}

// Standalone collections use the same card primitives as the regular Explore
// shelves and Series browser, with one-session metadata instead of days/week.
export function renderHotelSeriesCard() {
    return '<button type="button" class="lu-explore-series-card" data-explore-series="Hotel Travel Series" aria-label="Explore Hotel Travel Series"><img src="'+cover+'" alt="" loading="lazy" decoding="async"><span><strong>Hotel Travel Series</strong><small>'+hotelTravelWorkouts.length+' workouts · 20–35 min</small></span></button>';
}

export function renderHotelWorkoutRow(w) {
    const id = esc(w.id);
    return '<article class="workout-live-plan-row" data-art-family="hotel-travel">'+programTierBadge(w)+
        '<button type="button" class="workout-live-row-main" data-hotel-workout="'+id+'" aria-label="Open '+esc(w.name)+'"><img src="'+esc(w.coverImage+artVersion)+'" alt="" loading="lazy" decoding="async" width="640" height="800"><span class="workout-live-row-copy"><small>LEVEL UP</small><strong>'+esc(w.name)+'</strong><em>'+esc(w.equipmentLabel)+'</em><span class="workout-live-row-meta lu-fixed-meta"><b>'+w.minutes+' min</b><b>'+w.days[0].exercises.length+' exercises</b><b>'+esc(w.level)+'</b></span></span></button>'+
        '<button type="button" class="workout-live-row-action" data-hotel-workout="'+id+'" aria-label="View '+esc(w.name)+'">View</button></article>';
}

// Individual sessions appear in the same 4:5 rail as program cards, but never
// enter the weekly-plan recommendation pool.
export function renderHotelStandaloneShelf() {
    return '<section class="lu-explore-shelf" data-hotel-travel-shelf><div class="workout-live-section-heading lu-explore-heading"><h2>Standalone Workouts</h2><button type="button" data-explore-series="Hotel Travel Series">See all</button></div><div class="lu-explore-rail">'+hotelTravelWorkouts.map(w=>'<button type="button" class="lu-explore-card" data-hotel-workout-shortcut="'+esc(w.id)+'" aria-label="Open '+esc(w.name)+'"><div class="lu-explore-art"><img src="'+esc(w.coverImage+artVersion)+'" alt="" loading="lazy" decoding="async">'+programTierBadge(w)+'</div><strong>'+esc(w.name)+'</strong><small>'+w.minutes+' min · '+esc(w.level)+'</small></button>').join("")+'</div></section>';
}

export function openHotelTravelCollection(landing, {initialWorkoutId="",onBack=null,backLabel="Workout Plans",returnFocus=null}={}) {
    if (!landing || landing.querySelector("[data-lu-series]")) return;
    const host = document.createElement("section");
    host.dataset.luSeries = "";
    host.dataset.hotelTravelCollection = "";
    host.className = "lu-series lu-hotel-collection";
    const returnY = currentScroll();
    let collectionY = 0, selected = null;
    const header = (back,title) => '<header class="lu-series-header"><button type="button" data-hotel-back aria-label="'+esc(back)+'">‹ <span>'+esc(back)+'</span></button><h1>'+esc(title)+'</h1></header>';
    const collection = () => {
        selected = null;
        host.innerHTML = header(backLabel,"Hotel Travel Series")+
            '<img class="lu-hotel-series-hero" src="'+cover+'" alt="Hotel Travel Series comic illustration" width="960" height="540">'+
            '<p class="lu-series-intro">'+esc(hotelTravelDescription)+'</p>'+
            '<div class="lu-series-label"><h2>Explore Workouts</h2><small>'+hotelTravelWorkouts.length+' workouts</small></div>'+
            '<div class="workout-live-plan-list">'+hotelTravelWorkouts.map(renderHotelWorkoutRow).join("")+'</div>';
    };
    const detail = workout => {
        selected = workout;
        host.innerHTML = header("Hotel Travel Series",workout.name)+
            '<img class="lu-hotel-detail-cover" src="'+esc(workout.coverImage+artVersion)+'" alt="" width="640" height="800">'+
            '<div class="lu-series-stats"><span><strong>'+workout.minutes+'</strong> Minutes</span><span><strong>'+workout.days[0].exercises.length+'</strong> Exercises</span><span><strong>'+esc(workout.level)+'</strong> Level</span></div>'+
            '<section class="lu-series-about"><h3>Equipment</h3><p>'+esc(workout.equipmentLabel)+'</p><h3>About this workout</h3><p>'+esc(workout.description)+'</p></section>'+
            '<div class="lu-series-label"><h2>Exercises</h2></div><div class="plan-detail-exercise-list lu-hotel-exercises">'+workout.days[0].exercises.map(e=>{
                const exercise=getExerciseById(e.id);
                return '<div class="plan-detail-exercise-row"><span class="plan-detail-exercise-thumb" aria-hidden="true">'+exerciseThumbnail(exercise||e)+'</span><span class="plan-detail-exercise-copy"><span class="plan-detail-exercise-name">'+esc(exercise?.name||e.id)+'</span><span class="plan-detail-exercise-target">'+esc(setLabel(e))+'</span>'+(e.notes?'<small class="lu-hotel-exercise-note">'+esc(e.notes)+'</small>':'')+'</span></div>';
            }).join("")+'</div><p class="lu-series-intro">Log this session without saving or scheduling a routine.</p><button class="primary-btn lu-hotel-start" type="button" data-hotel-start>Start Workout</button>';
        scroll(0);
    };
    const close = () => {
        host.remove();
        landing.classList.remove("lu-series-open");
    };
    host.addEventListener("click",event=>{
        const button=event.target.closest("button");
        if(!button)return;
        if(button.hasAttribute("data-hotel-back")){
            if(selected){collection();scroll(collectionY);}
            else{close();if(onBack)onBack();else{scroll(returnY);returnFocus?.focus({preventScroll:true});}}
        } else if(button.dataset.hotelWorkout){
            const workout=hotelTravelWorkouts.find(w=>w.id===button.dataset.hotelWorkout);
            if(workout){collectionY=currentScroll();detail(workout);}
        } else if(button.hasAttribute("data-hotel-start")&&selected){
            const workout=selected;close();startWorkout(workout);
        }
    });
    landing.append(host);
    landing.classList.add("lu-series-open");
    collection();
    const initial=hotelTravelWorkouts.find(w=>w.id===initialWorkoutId);
    if(initial)detail(initial);else scroll(0);
}
