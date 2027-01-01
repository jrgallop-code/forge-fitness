import {calendarDay,dateKey,indexCompletedSessions,parseDate,shiftDate,weekDates,WEEKDAYS} from "./workout-calendar-model.js?v=3";

const mounted=new WeakMap();
const BEFORE=8, AFTER=16;
const fmt=(date,options)=>parseDate(date).toLocaleDateString(undefined,options);
const rangeLabel=start=>{
    const end=shiftDate(start,6);
    const months=start.slice(0,7)===end.slice(0,7);
    return (months?`${fmt(start,{month:"short",day:"numeric"})}–${parseDate(end).getDate()}`:
        `${fmt(start,{month:"short",day:"numeric"})} – ${fmt(end,{month:"short",day:"numeric"})}`)+` · ${parseDate(end).getFullYear()}`;
};

export function mountWorkoutDateCarousel(host,api) {
    if(!host)return;
    const previous=mounted.get(host);
    if(previous){previous.refresh();return previous;}
    host.classList.add("lu-routine-calendar-strip");
    host.setAttribute("aria-label","Workout dates");
    host.innerHTML='<div class="lu-routine-date-header"><span data-routine-calendar-range></span><button type="button" data-routine-calendar-today>Today</button></div><div class="lu-routine-date-viewport" data-routine-calendar-viewport role="group" aria-label="Swipe left or right to browse workout dates"></div>';
    const viewport=host.querySelector("[data-routine-calendar-viewport]"),caption=host.querySelector("[data-routine-calendar-range]");
    let today=dateKey(),selected=today,first=shiftDate(weekDates(today)[0],-7*BEFORE);
    let count=BEFORE+AFTER+1,shown=BEFORE,frame=0,snapshot=null;
    let historyByDate=new Map(),rendered=false;
    const weekAt=index=>shiftDate(first,index*7);
    const label=()=>{caption.textContent=rangeLabel(weekAt(shown));caption.setAttribute("title",fmt(weekAt(shown),{month:"long",year:"numeric"}));};
    function weekMarkup(start){
        return `<div class="lu-routine-date-week">${weekDates(start).map(d=>`<button type="button" class="lu-routine-date" data-routine-calendar-date="${d}"><span class="lu-routine-date-weekday">${WEEKDAYS[parseDate(d).getDay()]}</span><span class="lu-routine-date-number">${parseDate(d).getDate()}</span><span class="lu-routine-date-markers" aria-hidden="true"><i class="lu-routine-date-planned"></i><i class="lu-routine-date-complete"></i></span></button>`).join("")}</div>`;
    }
    function updateButton(b){
        const date=b.dataset.routineCalendarDate;
        const day=calendarDay(date,snapshot.schedule,snapshot.plans,historyByDate.get(date)||[],today);
        const state=day.pending?(date<today?"unlogged":"scheduled"):"none";
        b.dataset.planned=state;
        b.dataset.completed=String(day.completed.length>0);
        b.classList.toggle("is-today",date===today);
        b.classList.toggle("is-selected",date===selected);
        b.setAttribute("aria-pressed",String(date===selected));
        if(date===today)b.setAttribute("aria-current","date");else b.removeAttribute("aria-current");
        const details=[day.pending?(day.day?.name||"Workout")+", "+(state==="unlogged"?"not logged":"scheduled"):null,
            day.completed.length?`${day.completed.length} completed workout${day.completed.length===1?"":"s"}`:null].filter(Boolean);
        b.setAttribute("aria-label",fmt(date,{weekday:"long",month:"long",day:"numeric",year:"numeric"})+(details.length?", "+details.join(", "):", no workout scheduled"));
    }
    function refreshButtons(){for(const b of viewport.querySelectorAll("[data-routine-calendar-date]"))updateButton(b);}
    function position(index){
        shown=Math.max(0,Math.min(count-1,index));label();
        if(viewport.clientWidth>0)viewport.scrollLeft=shown*viewport.clientWidth;
    }
    function read(){
        snapshot=api.read();historyByDate=indexCompletedSessions(snapshot.sessions||[]);
        today=dateKey();
    }
    function refresh(){
        read();
        // Keep the existing DOM and scroll location when a schedule changes.
        // The date tapped by the user remains a valid focus destination.
        if(!rendered){
            const anchor=weekDates(today)[0];
            first=shiftDate(anchor,-7*BEFORE);count=BEFORE+AFTER+1;
            viewport.innerHTML=Array.from({length:count},(_,i)=>weekMarkup(weekAt(i))).join("");
            selected=today;rendered=true;
            position(BEFORE);
            requestAnimationFrame(()=>{if(host.isConnected&&viewport.clientWidth>0&&!viewport.scrollLeft)position(BEFORE);});
        }
        refreshButtons();label();
    }
    function readVisible(){
        if(!viewport.clientWidth)return;
        shown=Math.max(0,Math.min(count-1,Math.round(viewport.scrollLeft/viewport.clientWidth)));
        label();
        // Extend the future range without a layout jump if a user browses
        // beyond the initial range of dates.
        if(shown>=count-3){
            const add=12,from=count;
            viewport.insertAdjacentHTML("beforeend",Array.from({length:add},(_,i)=>weekMarkup(weekAt(from+i))).join(""));
            count+=add;
            for(let i=from;i<count;i++)for(const b of viewport.children[i].querySelectorAll("[data-routine-calendar-date]"))updateButton(b);
        }
    }
    viewport.addEventListener("scroll",()=>{
        if(frame)return;
        frame=requestAnimationFrame(()=>{frame=0;readVisible();});
    },{passive:true});
    host.addEventListener("click",event=>{
        const b=event.target.closest?.("[data-routine-calendar-date]");
        if(b&&host.contains(b)){
            selected=b.dataset.routineCalendarDate;
            for(const item of viewport.querySelectorAll(".is-selected")){item.classList.remove("is-selected");item.setAttribute("aria-pressed","false");}
            b.classList.add("is-selected");b.setAttribute("aria-pressed","true");
            api.open(selected);
            return;
        }
        if(event.target.closest?.("[data-routine-calendar-today]")){
            selected=dateKey();
            const current=viewport.querySelector(`[data-routine-calendar-date="${selected}"]`);
            if(!current){
                rendered=false;refresh();return;
            }
            for(const item of viewport.querySelectorAll(".is-selected")){item.classList.remove("is-selected");item.setAttribute("aria-pressed","false");}
            current.classList.add("is-selected");current.setAttribute("aria-pressed","true");
            position(Array.prototype.indexOf.call(viewport.children,current.parentElement));
        }
    });
    viewport.addEventListener("keydown",event=>{
        if(!["ArrowLeft","ArrowRight"].includes(event.key))return;
        const b=event.target.closest?.("[data-routine-calendar-date]");
        if(!b)return;event.preventDefault();
        const date=shiftDate(b.dataset.routineCalendarDate,event.key==="ArrowLeft"?-1:1);
        viewport.querySelector(`[data-routine-calendar-date="${date}"]`)?.focus({preventScroll:false});
    });
    const state={refresh};
    mounted.set(host,state);refresh();return state;
}
