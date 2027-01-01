import { ART_LABELS, WEEKDAYS, dateKey, parseDate, shiftDate, weekDates, monthDates, shiftMonth, workoutArt, calendarDay, editDate, moveDate, withWeeklySchedule } from "./workout-calendar-model.js?v=1";
import { getExerciseById } from "./exercise-library.js?v=exercise-library-catalogue-2";

const esc = v => String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const format = (date, options) => parseDate(date).toLocaleDateString(undefined, options);
const dayLabel = date => format(date,{weekday:"long",month:"long",day:"numeric"});
const image = key => `<img class="lu-cal-art" src="assets/calendar-art/${key}.webp" width="256" height="256" alt="" decoding="async">`;
const states = {completed:"Completed",scheduled:"Scheduled",rest:"Recovery",unlogged:"Not logged",skipped:"Skipped",moved:"Moved",unscheduled:"No record"};
const button = (action,label,extra="") => `<button type="button" data-cal-action="${action}" ${extra}>${label}</button>`;
const options = (plan,selected,empty="Recovery day") => `<option value="">${empty}</option>`+(plan?.days||[]).map((d,i)=>`<option value="${i}" ${selected===i?"selected":""}>${esc(d.name||"Day "+(i+1))}</option>`).join("");

export function openWorkoutCalendar(api, initialDate=dateKey(), initialEditor=false) {
    const existing=document.getElementById("lu-workout-calendar");
    if (existing) { existing.__calendarOpen?.(initialDate,initialEditor); return; }
    const opener=document.activeElement;
    const root=document.createElement("section");
    root.id="lu-workout-calendar";
    root.className="lu-workout-calendar";
    root.setAttribute("role","dialog"); root.setAttribute("aria-modal","true"); root.setAttribute("aria-label","Workout calendar");
    const content=document.getElementById("content");
    const oldInert=content?.inert;
    if(content) content.inert=true;
    document.body.classList.add("lu-calendar-open"); document.body.appendChild(root);
    let selected=initialDate, mode="day", editor=initialEditor?"weekly":null, message="", draftPlan="";
    let snapshot, plans, schedule, plan, sessions, byDate, today;
    function refresh() {
        today=dateKey(); snapshot=api.read();
        ({plans,schedule,sessions}=snapshot); plan=plans.find(p=>String(p.id)===String(schedule?.planId));
        byDate=new Map();
        for(const s of sessions) { if(!s?.date) continue; if(!byDate.has(s.date)) byDate.set(s.date,[]); byDate.get(s.date).push(s); }
    }
    const model=date=>calendarDay(date,schedule,plan,byDate.get(date)||[],today);
    const art=(exercises,completed=false)=>workoutArt(exercises,getExerciseById,{completed});
    function close(restore=true) {
        root.remove(); if(content) content.inert=oldInert; document.body.classList.remove("lu-calendar-open");
        if(restore&&opener?.isConnected) opener.focus({preventScroll:true});
    }
    function dateButton(date,month=false) {
        const d=model(date), other=month&&date.slice(0,7)!==selected.slice(0,7);
        return `<button type="button" class="lu-cal-date ${other?"is-other":""} ${date===selected?"is-selected":""} ${date===today?"is-today":""}" data-cal-date="${date}" aria-pressed="${date===selected}" aria-label="${esc(dayLabel(date)+", "+states[d.state])}">${month?"":`<small>${WEEKDAYS[parseDate(date).getDay()]}</small>`}<strong>${parseDate(date).getDate()}</strong><span class="lu-cal-dot is-${d.state}" aria-hidden="true"></span></button>`;
    }
    function row({title,subtitle,key,state,action="",id="",date=""}) {
        const body=`${image(key)}<span class="lu-cal-row-copy"><strong>${esc(title)}</strong><small>${esc(subtitle)}</small><span class="lu-cal-status is-${state}">${states[state]}</span></span>${action?'<span class="lu-cal-chevron" aria-hidden="true">›</span>':""}`;
        return action?`<button type="button" class="lu-cal-row" data-cal-action="${action}" data-cal-id="${esc(id)}" data-cal-target="${esc(date)}">${body}</button>`:`<div class="lu-cal-row">${body}</div>`;
    }
    function dayRows(d,compact=false) {
        const rows=d.completed.map(s=>row({title:s.trainingDayName||s.planName||"Workout",subtitle:[s.planName!==s.trainingDayName?s.planName:null,Number(s.durationMinutes)>0?Number(s.durationMinutes)+" min":null].filter(Boolean).join(" · "),key:art(s.exercises,true),state:"completed",action:"history",id:s.id}));
        if(d.pending) {
            const key=art(d.day.exercises);
            rows.push(row({title:d.day.name||"Workout",subtitle:`${d.day.exercises?.length||0} exercises · ${ART_LABELS[key]}`,key,state:d.date<today?"unlogged":"scheduled",action:compact?"select":"",date:d.date}));
        }
        if(!rows.length) {
            const title={rest:"Recovery day",skipped:"Workout skipped",moved:"Workout moved",unscheduled:d.date<today?"No workout recorded":"No workout scheduled"}[d.kind]||"No workout recorded";
            if(d.kind==="unscheduled") rows.push(`<div class="lu-cal-quiet">${title}</div>`);
            else rows.push(row({title,subtitle:d.kind==="rest"?"No training scheduled":d.kind==="skipped"?"One-day schedule exception":d.kind==="moved"?"Rescheduled to another day":"",key:"recovery",state:d.kind,action:compact?"select":"",date:d.date}));
        }
        return rows.join("");
    }
    function daily() {
        const d=model(selected), canEdit=selected>=today&&!d.completed.length&&!!plan;
        return `<section class="lu-cal-details"><div class="lu-cal-section-header"><h2>${esc(dayLabel(selected))}</h2>${selected===today?'<span>Today</span>':""}</div><div class="lu-cal-rows">${dayRows(d)}</div>
        ${d.pending&&selected===today?button("start","Start workout",'class="lu-cal-primary"'):""}
        ${canEdit?`<div class="lu-cal-actions">${button("assign",d.pending?"Change workout":"Assign workout")}${d.pending?button("move","Reschedule")+button("skip","Skip"):""}${schedule.exceptions?.[selected]?button("restore","Restore weekly schedule"):""}</div>`:""}
        ${!plan&&selected>=today?button("weekly","Set weekly schedule",'class="lu-cal-primary"'):""}
        </section>`;
    }
    function weekly() {
        return `<section class="lu-cal-agenda">${weekDates(selected).map(date=>`<div class="lu-cal-agenda-day"><button type="button" class="lu-cal-agenda-label" data-cal-action="select" data-cal-target="${date}"><strong>${esc(format(date,{weekday:"short"}))}</strong><span>${parseDate(date).getDate()}</span></button><div class="lu-cal-agenda-rows">${dayRows(model(date),true)}</div></div>`).join("")}</section>`;
    }
    function editorMarkup() {
        if(editor==="weekly") {
            const current=plans.find(p=>String(p.id)===draftPlan)||plan||plans[0];
            if(!current) return `<div class="lu-cal-editor"><h2>Weekly schedule</h2><p>Create or save a workout program first.</p>${button("cancel","Back")}</div>`;
            draftPlan=String(current.id);
            const assigned=String(schedule?.planId)===draftPlan?schedule.weekly:{};
            return `<form class="lu-cal-editor" data-cal-form="weekly"><h2>Weekly schedule</h2><p>Choose a program and assign its workouts to days of the week. This repeats each week.</p><label>Program<select name="program">${plans.map(p=>`<option value="${esc(p.id)}" ${String(p.id)===draftPlan?"selected":""}>${esc(p.name||"Workout plan")}</option>`).join("")}</select></label>
            <div class="lu-cal-editor-days">${[1,2,3,4,5,6,0].map(i=>{const n=assigned?.[i],d=n==null?null:current.days?.[n];return `<label>${image(d?art(d.exercises):"recovery")}<span><strong>${WEEKDAYS[i]}</strong><select data-weekday="${i}" name="day-${i}">${options(current,n==null?null:Number(n))}</select></span></label>`;}).join("")}</div>
            <button type="submit" class="lu-cal-primary">Save schedule</button>${button("cancel","Cancel")}</form>`;
        }
        if(editor==="assign") return `<form data-cal-form="assign" class="lu-cal-editor"><h2>Assign workout</h2><p>${esc(dayLabel(selected))} · this date only</p><label>Workout<select name="day">${options(plan,model(selected).dayIndex)}</select></label><button type="submit" class="lu-cal-primary">Save</button>${button("cancel","Cancel")}</form>`;
        if(editor==="move") return `<form data-cal-form="move" class="lu-cal-editor"><h2>Reschedule workout</h2><p>Choose a free date. Existing workouts will not be overwritten.</p><label>New date<input type="date" name="date" min="${today}" value="${shiftDate(selected,1)}" required></label><button type="submit" class="lu-cal-primary">Move workout</button>${button("cancel","Cancel")}</form>`;
        return "";
    }
    function render({focus=false}={}) {
        refresh();
        const period=mode==="month"?format(selected,{month:"long",year:"numeric"}):mode==="week"?`${format(weekDates(selected)[0],{month:"short",day:"numeric"})} – ${format(weekDates(selected)[6],{month:"short",day:"numeric",year:"numeric"})}`:format(selected,{month:"long",year:"numeric"});
        root.innerHTML=`<header class="lu-cal-header">${button("close","‹",'class="lu-cal-back" aria-label="Close calendar"')}<h1>Calendar</h1>${button("weekly","Edit schedule",'class="lu-cal-edit"')}</header>
        <main class="lu-cal-content">
        <div class="lu-cal-program"><span>${esc(plan?.name||"No program scheduled")}</span>${button("today","Today")}</div>
        <div class="lu-cal-tabs" role="group" aria-label="Calendar view">${["day","week","month"].map(m=>button("view",m[0].toUpperCase()+m.slice(1),`data-cal-mode="${m}" aria-pressed="${mode===m}"`)).join("")}</div>
        <div class="lu-cal-period">${button("prev","‹",'aria-label="Previous period"')}<h2>${esc(period)}</h2>${button("next","›",'aria-label="Next period"')}</div>
        ${mode==="month"?`<div class="lu-cal-weekdays">${WEEKDAYS.map(d=>`<span>${d}</span>`).join("")}</div><div class="lu-cal-month">${monthDates(selected).map(d=>dateButton(d,true)).join("")}</div><div class="lu-cal-legend"><span><i class="lu-cal-dot is-completed"></i>Completed</span><span><i class="lu-cal-dot is-scheduled"></i>Scheduled</span><span><i class="lu-cal-dot is-unlogged"></i>Not logged</span></div>`: `<div class="lu-cal-week">${weekDates(selected).map(d=>dateButton(d)).join("")}</div>`}
        ${message?`<p class="lu-cal-message" role="status">${esc(message)}</p>`:""}
        ${editor?editorMarkup():mode==="week"?weekly():daily()}
        </main>`;
        if(focus) root.querySelector(editor?".lu-cal-editor select,.lu-cal-editor input,.lu-cal-editor button":"[data-cal-action=close]")?.focus({preventScroll:true});
    }
    function save(next) {
        if(!next) return false;
        try { api.save(next); return true; } catch { message="Unable to save the schedule. Please try again."; return false; }
    }
    root.__calendarOpen=(date,edit)=>{selected=date;mode="day";editor=edit?"weekly":null;message="";render({focus:true});};
    root.addEventListener("click",async event=>{
        const target=event.target.closest("button"); if(!target)return;
        if(target.dataset.calDate) { selected=target.dataset.calDate; if(mode==="week") mode="day"; editor=null;message="";render();return; }
        const {calAction:action,calMode,calTarget,calId}=target.dataset;
        if(!action)return;
        message="";
        if(action==="close"){close();return;}
        if(action==="history"){close(false);await api.history(calId);return;}
        if(action==="start"){const d=model(selected);if(selected===today&&d.pending&&plan){close(false);api.start(plan,d.dayIndex);}return;}
        if(action==="view"){mode=calMode;editor=null;}
        if(action==="today"){selected=today;editor=null;}
        if(action==="select"){selected=calTarget;mode="day";editor=null;}
        if(action==="prev"||action==="next"){const delta=action==="prev"?-1:1;selected=mode==="month"?shiftMonth(selected,delta):shiftDate(selected,delta*7);editor=null;}
        if(action==="weekly"){editor="weekly";draftPlan=String(plan?.id||"");}
        if(action==="assign"||action==="move"){if(selected>=today&&!model(selected).completed.length)editor=action;}
        if(action==="cancel")editor=null;
        if(action==="skip"||action==="restore"){if(!model(selected).completed.length&&save(editDate(schedule,selected,action==="restore"?"restore":null,today)))editor=null;}
        render({focus:action==="weekly"||action==="assign"||action==="move"});
    });
    root.addEventListener("change",event=>{
        if(event.target.name==="program"&&editor==="weekly"){draftPlan=event.target.value;render();}
        if(event.target.matches("[data-weekday]")) {
            const current=plans.find(p=>String(p.id)===draftPlan);
            const d=event.target.value===""?null:current?.days?.[Number(event.target.value)];
            const img=event.target.closest("label")?.querySelector("img");
            if(img)img.src="assets/calendar-art/"+(d?art(d.exercises):"recovery")+".webp";
        }
    });
    root.addEventListener("submit",event=>{
        event.preventDefault();
        const form=event.target, type=form.dataset.calForm, data=new FormData(form); refresh();
        if(type==="weekly"){
            const selectedPlan=plans.find(p=>String(p.id)===String(data.get("program")));
            if(!selectedPlan)return;
            const weekly=Object.fromEntries(WEEKDAYS.map((_,i)=>{const v=data.get("day-"+i);return [i,v===""||v==null||!selectedPlan.days?.[Number(v)]?null:Number(v)];}));
            if(save(withWeeklySchedule(schedule,selectedPlan.id,weekly,today)))editor=null;
        }
        if(type==="assign"){
            const v=data.get("day"), n=v===""?null:Number(v);
            if(!plan||model(selected).completed.length||(n!=null&&!plan.days?.[n]))return;
            if(save(editDate(schedule,selected,n,today)))editor=null;
        }
        if(type==="move"){
            const to=String(data.get("date")||"");
            const next=/^\d{4}-\d{2}-\d{2}$/.test(to)&&moveDate(schedule,plan,sessions,selected,to,today);
            if(!next)message="That date is unavailable. Choose another date without a scheduled or completed workout.";
            else if(save(next)){selected=to;editor=null;}
        }
        render();
    });
    root.addEventListener("keydown",event=>{
        if(event.key==="Escape"){event.preventDefault();close();}
        if(event.key==="Tab"){
            const controls=[...root.querySelectorAll("button:not([disabled]), select:not([disabled]), input:not([disabled])")],first=controls[0],last=controls.at(-1);
            if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
            else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
        }
    });
    render({focus:true});
}
