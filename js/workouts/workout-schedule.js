import { openWorkoutLogger, getWorkoutSessions, getActiveWorkout } from "../workouts/workout-session.js?v=native-navigation-stability-1";
import { getTrainingPreferences } from "../core/training-preferences.js?v=onboarding-training-days-1";
import { createOnboardingSchedule } from "./onboarding-schedule.js?v=onboarding-training-days-1";
import { openWorkoutCalendar } from "./workout-calendar.js?v=5";
import { mountWorkoutDateCarousel } from "./workout-date-carousel.js?v=3";
import { calendarDay, dateKey, nextPendingWorkout } from "./workout-calendar-model.js?v=5";

const PLAN_KEY = "forge_workout_plans";
const SCHEDULE_KEY = "level_up_workout_schedule_v1";
const START_FLAG = "level_up_start_scheduled_workout";
const boundPages = new WeakSet(), boundDashboard = new WeakSet();

export function renderDashboardSchedule() {
    const context = getTodayContext();
    if (!context.plan || !context.day) return "";
    const title=context.day.name||"Workout";
    const subtitle=context.matched?"Completed today":`${context.day.exercises?.length||0} exercises · ${context.plan.name||"Workout plan"}${context.time?" · "+formatTime(context.time):""}`;
    return `<section class="section-card schedule-dashboard-card">
        <div class="schedule-heading"><div><span class="eyebrow">TODAY'S WORKOUT</span><h2>${escapeHtml(title)}</h2></div><span class="schedule-day-label">${context.matched?"✓ Complete":"Today"}</span></div>
        <p>${escapeHtml(subtitle)}</p>
        <div class="schedule-actions">${context.matched?"":`<button class="primary-btn" type="button" data-schedule-start data-plan-id="${escapeHtml(context.plan.id)}">Start Workout</button>`}<button class="secondary-btn" type="button" data-schedule-open>View Calendar</button></div>
    </section>`;
}

export function initializeWorkoutSchedule(scope = document) {
    bindDashboardActions(scope);
    const page=scope.querySelector?.(".workout-page");
    if (!page) return;
    // Remove remnants from the prior UI. The single calendar icon is mounted
    // in the Workout navigation and is available from all library tabs.
    page.querySelectorAll(".workout-schedule-shell,[data-workout-live-schedule]").forEach(node=>node.remove());
    if(!boundPages.has(page)){
        boundPages.add(page);
        page.addEventListener("click",event=>{
            const trigger=event.target.closest?.("[data-workout-calendar-open]");
            if(trigger&&page.contains(trigger)){event.preventDefault();showCalendar();}
        });
    }
    const pending=sessionStorage.getItem(START_FLAG);
    if(pending){sessionStorage.removeItem(START_FLAG);startScheduledWorkout(pending);}
}

function bindDashboardActions(root) {
    root.querySelectorAll?.(".schedule-dashboard-card [data-schedule-open]").forEach(button=>{
        if(boundDashboard.has(button))return;boundDashboard.add(button);
        button.addEventListener("click", openMyRoutinesSchedule);
    });
    root.querySelectorAll?.("[data-schedule-start]").forEach(button=>{
        if(boundDashboard.has(button))return;boundDashboard.add(button);
        button.addEventListener("click",()=>{
            sessionStorage.setItem(START_FLAG, button.dataset.planId || "");
            openWorkoutTab();
        });
    });
}

function startScheduledWorkout(planId) {
    const context=getTodayContext();
    if (!context.pending || !context.plan || String(context.plan.id)!==String(planId)) return;
    openWorkoutLogger(context.plan, context.dayIndex, { startImmediately: true });
}

function getTodayContext() {
    const plans=getPlans(), schedule=ensureOnboardingSchedule(plans,getSchedule());
    return calendarDay(localDate(),schedule,plans,getSessions(),localDate());
}

function openMyRoutinesSchedule() {
    try { sessionStorage.setItem("level_up_open_my_routines_v1", "1"); } catch {}
    openWorkoutTab();
    requestAnimationFrame(()=>{
        const landing=document.querySelector("[data-workout-live-landing], .workout-live-landing");
        const tab=landing?.querySelector('[data-workout-library-tab="routines"]');
        if(tab&&tab.getAttribute("aria-selected")!=="true")tab.click();
        showCalendar();
    });
}
function openWorkoutTab(){document.querySelector('.nav-btn[data-page="workout"]')?.click();}
function getPlans(){try{const value=JSON.parse(localStorage.getItem(PLAN_KEY)||"[]");return Array.isArray(value)?value:[];}catch{return [];}}
function getSessions(){
    try{const active=getActiveWorkout();return getWorkoutSessions().filter(session=>session.id!==active?.resumedFromSessionId&&session.status!=="in_progress");}
    catch{return [];}
}
function readCalendarData(){const plans=getPlans();return {plans,schedule:ensureOnboardingSchedule(plans,getSchedule()),sessions:getSessions()};}
export function getScheduledRoutinePlanId(){
    const {plans,schedule,sessions}=readCalendarData();
    return nextPendingWorkout(schedule,plans,sessions)?.planId??"";
}
export function mountRoutineScheduleStrip(panel){
    if(!panel||panel.hidden)return;
    let host=panel.querySelector("[data-routine-calendar-strip]");
    if(!host){
        host=document.createElement("section");
        host.dataset.routineCalendarStrip="";
    }
    // Keep the date carousel directly above the routine creation shortcuts,
    // including after the routine list rebuilds. Avoid moving an already
    // positioned node so horizontal scroll and focus stay intact.
    const tools=panel.querySelector(".lu-routines-tools");
    if(tools){
        if(host.nextElementSibling!==tools)tools.insertAdjacentElement("beforebegin",host);
    }else if(!host.isConnected)panel.insertBefore(host,panel.querySelector(".workout-live-library-heading"));
    mountWorkoutDateCarousel(host,{read:readCalendarData,open:date=>showCalendar(date,true)});
}
function showCalendar(date=localDate(),openDate=false){
    openWorkoutCalendar({
        read:readCalendarData,
        save(next){
            saveSchedule(next);
            document.dispatchEvent(new CustomEvent("levelup:workout-schedule-changed"));
        },
        start(plan,index){openWorkoutLogger(plan,index,{startImmediately:true});},
        async history(id){const {openWorkoutPreview}=await import("./workout-history.js?v=history-feed-1-calendar-1");openWorkoutPreview(id);}
    },date,false,openDate);
}
function getSchedule(){try{const value=JSON.parse(localStorage.getItem(SCHEDULE_KEY)||"null");return value&&typeof value==="object"?value:null;}catch{return null;}}
function saveSchedule(value){localStorage.setItem(SCHEDULE_KEY,JSON.stringify(value));}
function ensureOnboardingSchedule(plans,schedule){
    let preferences;try{preferences=getTrainingPreferences();}catch{return schedule;}
    if(!preferences.onboardingComplete||!preferences.trainingDays.length)return schedule;
    if(schedule&&schedule.source!=="onboarding")return schedule;
    const plan=schedule?.planId?plans.find(item=>String(item.id)===String(schedule.planId)):[...plans].reverse().find(item=>Array.isArray(item?.days)&&item.days.length);
    if(!plan)return schedule;
    const next=createOnboardingSchedule(plan,preferences,schedule);
    if(!next)return schedule;
    if(schedule&&JSON.stringify(schedule.weekly)===JSON.stringify(next.weekly))return schedule;
    next.effectiveFrom=localDate();saveSchedule(next);return next;
}
function localDate(){return dateKey();}
function formatTime(value){const [h,m]=value.split(":").map(Number);return new Date(2027,0,1,h,m).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});}
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]));}
