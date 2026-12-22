import { hotelTravelDescription, hotelTravelWorkouts } from "./hotel-travel-workouts.js";
import { getExerciseById } from "./exercise-library.js?v=exercise-library-catalogue-2";
import { openWorkoutLogger } from "./workout-session.js?v=native-navigation-stability-1";

const cover = "assets/program-covers/hotel-travel/series.webp";
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const setLabel = e => e.cardioTarget?.durationMinutes ? e.cardioTarget.durationMinutes + " min" : e.sets + " × " + e.reps;
const makeId = () => crypto.randomUUID?.() || Date.now() + "-" + Math.random().toString(36).slice(2);
function startWorkout(workout) {
    const plan = JSON.parse(JSON.stringify(workout));
    openWorkoutLogger({...plan, id:"one-off-"+makeId(), sourceTemplateId:workout.id, isOneOff:true},0);
}
function showCollection() {
    if (document.querySelector("[data-hotel-travel-dialog]")) return;
    const dialog = document.createElement("dialog");
    dialog.dataset.hotelTravelDialog = "";
    dialog.className = "lu-hotel-dialog";
    dialog.setAttribute("aria-label", "Hotel Travel Series");
    dialog.innerHTML = '<header><button type="button" data-hotel-back class="secondary-btn">‹ Back</button><h2>Hotel Travel Series</h2></header><main></main>';
    document.body.append(dialog);
    const body = dialog.querySelector("main");
    const heading = dialog.querySelector("h2");
    let selected = null;
    const collection = () => {
        selected = null; heading.textContent = "Hotel Travel Series";
        body.innerHTML = '<img class="lu-hotel-hero" src="'+cover+'" alt="Hotel Travel Series illustrated comic cover"><p class="lu-hotel-description">'+esc(hotelTravelDescription)+'</p><div class="lu-hotel-grid">'+hotelTravelWorkouts.map(w=>'<button type="button" class="lu-hotel-workout-card" data-hotel-workout="'+esc(w.id)+'"><img class="lu-hotel-art" src="'+esc(w.coverImage)+'" alt="" loading="lazy" decoding="async" width="640" height="800"><strong>'+esc(w.name)+'</strong><small>'+w.minutes+' min · '+esc(w.equipmentLabel)+'</small></button>').join("")+'</div>';
        body.scrollTop = 0;
    };
    const detail = workout => {
        selected = workout; heading.textContent = workout.name;
        body.innerHTML = '<img class="lu-hotel-hero lu-hotel-art" src="'+esc(workout.coverImage)+'" alt="'+esc(workout.name)+' illustrated cover" width="640" height="800"><p class="lu-hotel-meta">'+workout.minutes+' min · '+esc(workout.level)+' · '+esc(workout.equipmentLabel)+'</p><p>'+esc(workout.description)+'</p><h3>Exercises</h3><div class="lu-hotel-list">'+workout.days[0].exercises.map(e=>'<div class="lu-hotel-exercise"><span><strong>'+esc(getExerciseById(e.id)?.name || e.id)+'</strong>'+(e.notes?'<small>'+esc(e.notes)+'</small>':'')+'</span><span>'+esc(setLabel(e))+'</span></div>').join("")+'</div><p class="lu-hotel-meta">Log this session in your workout history without saving or scheduling a routine.</p><button class="primary-btn lu-hotel-start" type="button" data-hotel-start>Start Workout</button>';
        body.scrollTop = 0;
    };
    dialog.querySelector("[data-hotel-back]").onclick = () => selected ? collection() : dialog.close();
    body.onclick = event => {
        const button = event.target.closest("button");
        if (!button) return;
        if (button.dataset.hotelWorkout) {
            const workout = hotelTravelWorkouts.find(w=>w.id===button.dataset.hotelWorkout);
            if(workout) detail(workout);
        } else if (button.hasAttribute("data-hotel-start") && selected) {
            const workout = selected;
            dialog.close(); startWorkout(workout);
        }
    };
    dialog.addEventListener("close",()=>dialog.remove(),{once:true});
    collection(); dialog.showModal();
}
export function mountHotelTravelSeries(panel) {
    if (!panel || panel.querySelector("[data-hotel-travel-shelf]")) return;
    if (!document.getElementById("lu-hotel-travel-styles")) {
        const css=document.createElement("style");
        css.id="lu-hotel-travel-styles";
        css.textContent=`
        .lu-hotel-shelf{margin:16px 0;color:inherit}.lu-hotel-shelf h3{font-size:17px;margin:0 0 10px}
        .lu-hotel-card{width:100%;display:grid;grid-template-columns:102px minmax(0,1fr) auto;align-items:center;text-align:left;gap:14px;padding:10px;border:1px solid currentColor;border-color:color-mix(in srgb,currentColor 18%,transparent);border-radius:13px;background:transparent;color:inherit;cursor:pointer}
        .lu-hotel-card img{width:100%;aspect-ratio:4/5;object-fit:contain;border-radius:8px;display:block}
        .lu-hotel-card strong,.lu-hotel-row strong,.lu-hotel-exercise strong{display:block;font-size:15px}
        .lu-hotel-card small,.lu-hotel-row small,.lu-hotel-exercise small{display:block;font-size:12px;opacity:.78;margin-top:5px;line-height:1.4}
        .lu-hotel-dialog{width:min(100% - 22px,580px);max-height:90dvh;overflow:hidden;border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:16px;background:var(--card,var(--surface,Canvas));color:var(--text,CanvasText);padding:0}
        .lu-hotel-dialog::backdrop{background:rgba(0,0,0,.65)}.lu-hotel-dialog header{display:flex;align-items:center;gap:12px;padding:14px;border-bottom:1px solid color-mix(in srgb,currentColor 16%,transparent)}
        .lu-hotel-dialog header h2{font-size:17px;line-height:1.3;margin:0}.lu-hotel-dialog main{padding:16px;overflow:auto;max-height:calc(90dvh - 75px);box-sizing:border-box}
        .lu-hotel-dialog p{line-height:1.5}.lu-hotel-hero{display:block;width:min(100%,280px);height:auto;margin:auto;border-radius:10px}
        .lu-hotel-description{color:var(--text,inherit)}.lu-hotel-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 12px;align-items:start}.lu-hotel-workout-card{display:flex;flex-direction:column;gap:5px;min-width:0;text-align:left;padding:0;overflow:hidden;border:1px solid var(--card-border,color-mix(in srgb,currentColor 16%,transparent));border-radius:12px;color:inherit;background:var(--card,transparent);cursor:pointer}.lu-hotel-workout-card strong{font-size:14px;margin:0 8px;line-height:1.25}.lu-hotel-workout-card small{font-size:11px;color:var(--muted,inherit);margin:0 8px 10px;line-height:1.3}.lu-hotel-art{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:contain;background:#e6cba0;border-radius:10px}.lu-hotel-hero.lu-hotel-art{width:min(100%,280px);height:auto}.lu-hotel-list{display:grid;gap:8px}.lu-hotel-row,.lu-hotel-exercise{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;padding:12px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:9px;background:transparent;color:inherit}
        .lu-hotel-row{cursor:pointer}.lu-hotel-exercise>span:last-child{white-space:nowrap;font-size:13px}.lu-hotel-meta{font-size:13px;opacity:.8}.lu-hotel-start{width:100%;margin:12px 0 6px}
        `;
        document.head.append(css);
    }
    const shelf=document.createElement("section");
    shelf.dataset.hotelTravelShelf="";
    shelf.className="lu-hotel-shelf";
    shelf.innerHTML='<h3>Standalone Workouts</h3><button type="button" class="lu-hotel-card" aria-label="Explore Hotel Travel Series"><img src="'+cover+'" alt="" loading="lazy" decoding="async" width="640" height="800"><span><strong>Hotel Travel Series</strong><small>'+hotelTravelWorkouts.length+' workouts · 20–35 min</small><small>Dumbbells, bench, treadmill or bodyweight</small></span><span aria-hidden="true">›</span></button>';
    shelf.querySelector("button").onclick=showCollection;
    const recommended=panel.querySelector(".workout-live-recommended")?.closest(".workout-live-section");
    if(recommended && recommended.parentElement===panel) recommended.after(shelf); else panel.prepend(shelf);
}
