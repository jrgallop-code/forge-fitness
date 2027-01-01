import { ART_LABELS, WEEKDAYS, dateKey, parseDate, shiftDate, weekDates, monthDates, shiftMonth, workoutArt, calendarDay, saveScheduledWorkout, removeScheduledWorkout, clearFutureSchedule, previewProgramSchedule, saveProgramSchedule, defaultProgramAssignments, toggleProgramWeekday, assignProgramWorkout, MAX_REPEAT_WEEKS } from "./workout-calendar-model.js?v=5";
import { getExerciseById } from "./exercise-library.js?v=exercise-library-catalogue-2";

const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const format=(date,opts)=>parseDate(date).toLocaleDateString(undefined,opts);
const fullDate=d=>format(d,{weekday:"long",month:"long",day:"numeric",year:"numeric"});
const shortDate=d=>format(d,{month:"short",day:"numeric"});
const image=k=>`<img class="lu-cal-art" src="assets/calendar-art/${k}.webp" width="256" height="256" alt="" decoding="async" loading="lazy">`;
const icon=(name)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${({back:'<path d="m15 18-6-6 6-6"/>',next:'<path d="m9 18 6-6-6-6"/>',down:'<path d="m6 9 6 6 6-6"/>',plus:'<path d="M12 5v14M5 12h14"/>',check:'<path d="m5 12 4 4 10-10"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>'})[name]||""}</svg>`;
const button=(action,label,attrs="")=>`<button type="button" data-cal-action="${action}" ${attrs}>${label}</button>`;
const timeLabel=t=>{if(!t)return ""; const [h,m]=t.split(":").map(Number);const d=new Date(2027,0,1,h,m);return d.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"});};
const stateLabels={completed:"Completed",scheduled:"Scheduled",unlogged:"Not logged"};

export function openWorkoutCalendar(api, initialDate=dateKey(), initialEditor=false, initialDetail=false) {
    const old=document.getElementById("lu-workout-calendar");
    if(old){old.__calendarOpen?.(initialDate,initialEditor,initialDetail);return;}
    const opener=document.activeElement;
    const root=document.createElement("section");
    root.id="lu-workout-calendar";root.className="lu-workout-calendar";
    root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");root.setAttribute("aria-label","Workout calendar");
    const content=document.getElementById("content"),oldInert=content?.inert;
    if(content)content.inert=true;
    document.body.classList.add("lu-calendar-open");document.body.appendChild(root);

    let selected=initialDate,mode="month",monthAnchor=initialDate,monthCount=6,sheet=null,draft=null,programFilter="",showPrograms=false,pickerMonth=initialDate,message="",confirmRemove=false,notice="",bulkDraft=null,bulkMenu=false,bulkWorkoutMenu=null;
    let plans=[],schedule=null,sessions=[],byDate=new Map(),today=dateKey();
    function refresh(){
        today=dateKey();const data=api.read();({plans,schedule,sessions}=data);
        plans=plans.filter(p=>p?.id!=null&&Array.isArray(p.days)&&p.days.length);
        byDate=new Map();
        for(const s of sessions){if(!s?.date)continue;if(!byDate.has(s.date))byDate.set(s.date,[]);byDate.get(s.date).push(s);}
    }
    const model=d=>calendarDay(d,schedule,plans,byDate.get(d)||[],today);
    const artCache={planned:new WeakMap(),completed:new WeakMap()};
    const art=(ex,completed=false)=>{
        if(!Array.isArray(ex))return "full";
        const cache=completed?artCache.completed:artCache.planned;
        if(!cache.has(ex))cache.set(ex,workoutArt(ex,getExerciseById,{completed}));
        return cache.get(ex);
    };
    const findPlan=id=>plans.find(p=>String(p.id)===String(id));
    function close(restore=true){root.remove();if(content)content.inert=oldInert;document.body.classList.remove("lu-calendar-open");if(restore&&opener?.isConnected)opener.focus({preventScroll:true});}
    function choose(date,edit=false){
        selected=date;const event=model(date);
        if(date<today||event.completed.length)return;
        message="";confirmRemove=false;showPrograms=false;
        if(edit&&event.pending){
            draft={date,originalDate:date,planId:event.planId,dayIndex:event.dayIndex,time:event.time,weeks:1,scope:"one"};
            sheet="options";
        }else{draft={date,originalDate:null,planId:null,dayIndex:null,time:null,weeks:1,scope:"one"};programFilter="";sheet="choose";}
    }
    function sheetClose(){sheet=null;draft=null;bulkDraft=null;bulkMenu=false;bulkWorkoutMenu=null;message="";confirmRemove=false;showPrograms=false;}
    function row(session,event){
        const isDone=Boolean(session), d=event.date;
        const key=isDone?art(session.exercises,true):art(event.day.exercises);
        const title=isDone?(session.trainingDayName||session.planName||"Workout"):(event.day.name||"Workout");
        const subtitle=(isDone?[session.planName!==title?session.planName:null,Number(session.durationMinutes)>0?Number(session.durationMinutes)+" min":null]:[event.plan?.name!==title?event.plan?.name:null,event.time?timeLabel(event.time):null,event.day.exercises?.length?`${event.day.exercises.length} exercises`:null]).filter(Boolean).join(" · ");
        const state=isDone?"completed":d<today?"unlogged":"scheduled";
        const action=isDone?"history":d>=today&&!event.completed.length?"edit":"";
        const body=`${image(key)}<span class="lu-cal-row-copy"><strong>${esc(title)}</strong><small>${esc(subtitle||ART_LABELS[key])}</small></span><span class="lu-cal-row-end is-${state}">${isDone?icon("check"):state==="unlogged"?'<span class="lu-cal-status">Not logged</span>':icon("next")}</span>`;
        return action?button(action,body,`class="lu-cal-workout-row is-${state}" data-cal-date="${d}" data-cal-id="${esc(session?.id||"")}" aria-label="${esc((isDone?"View completed ":"Edit scheduled ")+title)}"`):`<div class="lu-cal-workout-row is-${state}">${body}</div>`;
    }
    function dayRows(d,showLabel=false){
        const rows=d.completed.map(s=>row(s,d));
        if(d.pending)rows.push(row(null,d));
        if(!rows.length&&d.date>=today)rows.push(button("choose",`${icon("plus")} <span>Schedule workout</span>`,`data-cal-date="${d.date}" class="lu-cal-empty-slot"`));
        if(!rows.length&&showLabel)rows.push('<span class="lu-cal-no-record">No workout logged</span>');
        if(d.pending&&d.date===today)rows.push(button("start","Start workout",`data-cal-date="${d.date}" class="lu-cal-start"`));
        return rows.join("");
    }
    function week(){
        const dates=weekDates(selected),days=dates.map(model);
        const done=days.reduce((n,d)=>n+d.completed.length,0);
        const pending=days.filter(d=>d.pending).length;
        return `<div class="lu-cal-week-review"><strong>${weekDates(today)[0]===dates[0]?"This week":"Week overview"}</strong><span>${done} completed · ${pending} planned</span></div>
        <div class="lu-cal-agenda">${days.map(d=>`<section class="lu-cal-agenda-day ${d.date===today?"is-today":""}"><div class="lu-cal-agenda-label"><span>${WEEKDAYS[parseDate(d.date).getDay()]}</span><strong>${parseDate(d.date).getDate()}</strong></div><div class="lu-cal-agenda-rows">${dayRows(d)}</div></section>`).join("")}</div>`;
    }
    function dayName(d){
        if(d.completed.length) return d.completed[0].trainingDayName||d.completed[0].planName||"Workout";
        return d.pending?(d.day.name||"Workout"):"";
    }
    function monthSection(anchor,index) {
        const dates=monthDates(anchor);
        return `<section class="lu-cal-month-section" data-calendar-month="${anchor.slice(0,7)}">
        <div class="lu-cal-month-title"><h2>${esc(format(anchor,{month:"long",year:"numeric"}))}</h2>${index===0?`<div class="lu-cal-month-nav">${button("prev-month",icon("back"),'aria-label="Previous month"')}${button("next-month",icon("next"),'aria-label="Next month"')}</div>`:""}</div>
        <div class="lu-cal-month-grid">${dates.map(date=>{
            if(date.slice(0,7)!==anchor.slice(0,7))return '<span class="lu-cal-month-spacer" aria-hidden="true"></span>';
            const d=model(date),title=dayName(d),state=d.state,more=Math.max(0,d.completed.length+(d.pending?1:0)-1);
            const workout=d.completed[0],key=title?art(workout?.exercises||d.day?.exercises,Boolean(workout)):"";
            return button("select-date",`<strong class="lu-cal-month-number">${parseDate(date).getDate()}</strong>${title?`<span class="lu-cal-month-marker is-${state}">${image(key)}${state==="completed"?`<span class="lu-cal-marker-check">${icon("check")}</span>`:""}</span><span class="lu-cal-month-name">${esc(title)}${more?` +${more}`:""}</span>`:""}`,`data-cal-date="${date}" class="lu-cal-month-cell ${title?"has-workout":""} ${date===selected?"is-selected":""} ${date===today?"is-today":""}" aria-pressed="${date===selected}" aria-label="${esc(fullDate(date)+(title?", "+title+", "+(stateLabels[state]||""):""))}"`);
        }).join("")}</div></section>`;
    }
    function month(){
        return `<div class="lu-cal-month-sticky"><div class="lu-cal-month-head">${WEEKDAYS.map(d=>`<span>${d}</span>`).join("")}</div></div>
        <div class="lu-cal-legend"><span><i class="lu-cal-dot is-scheduled"></i> Scheduled</span><span><i class="lu-cal-dot is-completed"></i> Completed</span><span><i class="lu-cal-dot is-unlogged"></i> Not logged</span></div>
        ${Array.from({length:monthCount},(_,i)=>monthSection(shiftMonth(monthAnchor,i),i)).join("")}
        ${button("more-months","Show more months",'class="lu-cal-more-months"')}`;
    }
    function dayDetails(){
        return `<div class="lu-cal-sheet-heading"><div><h2>${esc(format(selected,{weekday:"long",month:"short",day:"numeric"}))}</h2><p>${parseDate(selected).getFullYear()}</p></div>${button("sheet-close",icon("close"),'class="lu-cal-icon-button" aria-label="Close date"')}</div><div class="lu-cal-selected-day">${dayRows(model(selected),true)}</div>`;
    }
    function headerPeriod(){
        if(mode==="month")return format(selected,{month:"long",year:"numeric"});
        const dates=weekDates(selected);
        return `${shortDate(dates[0])} – ${shortDate(dates[6])}, ${parseDate(dates[6]).getFullYear()}`;
    }
    function chooser(){
        const filter=findPlan(programFilter);
        const programOptions=showPrograms?`<div class="lu-cal-program-menu" role="group" aria-label="Choose program">${button("program","All routines"+(!programFilter?icon("check"):""),'data-program="" class="lu-cal-program-option"')}${plans.map(p=>button("program",`${esc(p.name||"Workout plan")}${String(p.id)===programFilter?icon("check"):""}`,`data-program="${esc(p.id)}" class="lu-cal-program-option"`)).join("")}</div>`:"";
        const shown=filter?[filter]:plans;
        return `<div class="lu-cal-sheet-heading"><div><h2>Choose workout</h2><p>${esc(fullDate(draft.date))}</p></div>${button("sheet-close",icon("close"),'class="lu-cal-icon-button" aria-label="Cancel"')}</div>
        ${button("program-menu",`<span>${esc(filter?.name||"All routines")}</span>${icon("down")}`,'class="lu-cal-program-select" aria-expanded="'+showPrograms+'"')}${programOptions}
        <div class="lu-cal-workout-picker">${shown.length?shown.map(p=>`<section><h3>${esc(p.name||"Workout plan")}</h3>${p.days.map((d,i)=>button("pick-workout",`${image(art(d.exercises))}<span><strong>${esc(d.name||"Day "+(i+1))}</strong><small>${d.exercises?.length||0} exercises</small></span>${icon("next")}`,`class="lu-cal-pick-row" data-program="${esc(p.id)}" data-day-index="${i}"`)).join("")}</section>`).join(""):'<p class="lu-cal-no-record">Save a workout routine first, then schedule it here.</p>'}</div>`;
    }
    function datePicker(bulk=false){
        const activeDate=bulk?bulkDraft.date:draft.date;
        return `<div class="lu-cal-date-picker"><div class="lu-cal-period">${button(bulk?"bulk-pick-prev":"pick-prev",icon("back"),'aria-label="Previous month"')}<strong>${format(pickerMonth,{month:"long",year:"numeric"})}</strong>${button(bulk?"bulk-pick-next":"pick-next",icon("next"),'aria-label="Next month"')}</div><div class="lu-cal-month-head">${WEEKDAYS.map(d=>`<span>${d}</span>`).join("")}</div><div class="lu-cal-date-picker-grid">${monthDates(pickerMonth).map(d=>button(bulk?"bulk-pick-date":"pick-date",parseDate(d).getDate(),`data-cal-date="${d}" ${d<today?"disabled":""} aria-pressed="${d===activeDate}" class="${d.slice(0,7)!==pickerMonth.slice(0,7)?"is-other":""}"`)).join("")}</div></div>`;
    }
    function options(){
        const plan=findPlan(draft.planId),day=plan?.days?.[draft.dayIndex];
        if(!day)return '<p>Workout is no longer available.</p>'+button("sheet-close","Close");
        const original=draft.originalDate?model(draft.originalDate):null;
        const repeating=original&&(original.seriesId||original.source==="weekly");
        const repeatEnds=shiftDate(draft.date,7*(draft.weeks-1));
        return `<div class="lu-cal-sheet-heading"><div><h2>${draft.originalDate?"Edit workout":"Schedule workout"}</h2><p>${esc(plan.name||"Workout plan")}</p></div>${button("sheet-close",icon("close"),'class="lu-cal-icon-button" aria-label="Cancel"')}</div>
        ${button("change-workout",`${image(art(day.exercises))}<span><strong>${esc(day.name||"Workout")}</strong><small>${day.exercises?.length||0} exercises · ${esc(ART_LABELS[art(day.exercises)])}</small></span>${icon("next")}`,'class="lu-cal-selected-workout" aria-label="Change workout"')}
        <div class="lu-cal-settings">
          <div class="lu-cal-setting"><span>Date</span>${button("date-picker",esc(shortDate(draft.date))+" "+parseDate(draft.date).getFullYear()+" "+icon("down"),'class="lu-cal-value"')}</div>
          ${sheet==="date"?datePicker():""}
          <div class="lu-cal-setting"><span>Time <small>Optional</small></span>${draft.time===null?button("time-on","Any time "+icon("down"),'class="lu-cal-value"'):`<div class="lu-cal-time"><input type="time" aria-label="Workout time" value="${esc(draft.time)}" data-cal-time>${button("time-off",icon("close"),'aria-label="Remove workout time" class="lu-cal-icon-button"')}</div>`}</div>
          ${repeating?`<div class="lu-cal-setting lu-cal-setting-stack"><span>Apply changes to</span><div class="lu-cal-segments">${button("scope-one","This date",`aria-pressed="${draft.scope==="one"}"`)}${button("scope-future","This & future",`aria-pressed="${draft.scope==="future"}"`)}</div></div>`:""}
          <div class="lu-cal-setting lu-cal-setting-stack"><span>Repeat</span><div class="lu-cal-segments">${button("repeat-once","Once",`aria-pressed="${draft.weeks===1}"`)}${button("repeat-weekly","Weekly",`aria-pressed="${draft.weeks>1}"`)}</div></div>
          ${draft.weeks>1?`<div class="lu-cal-setting"><div><span>Duration</span><small>Last workout ${esc(shortDate(repeatEnds))}</small></div><div class="lu-cal-duration">${button("weeks-minus","−",`aria-label="One fewer week" ${draft.weeks<=2?"disabled":""}`)}<strong>${draft.weeks} weeks</strong>${button("weeks-plus","+",`aria-label="One more week" ${draft.weeks>=MAX_REPEAT_WEEKS?"disabled":""}`)}</div></div>`:""}
        </div>
        ${repeating&&draft.scope==="future"&&original.source==="weekly"?'<p class="lu-cal-note">This replaces the existing weekly repeat from this date onward.</p>':""}
        ${message?`<p class="lu-cal-message" role="alert">${esc(message)}</p>`:""}
        ${button("save","Save schedule",'class="lu-cal-primary"')}
        ${draft.originalDate?confirmRemove?`<div class="lu-cal-confirm"><p>Remove ${draft.scope==="future"?"this and future occurrences":"this scheduled workout"}?</p>${button("remove-confirm","Remove",'class="lu-cal-danger"')}${button("remove-cancel","Cancel")}</div>`:button("remove","Remove workout",'class="lu-cal-remove"'):""}`;
    }
    const bulkWeekdays=[1,2,3,4,5,6,0];
    const defaultDays=n=>({1:[1],2:[1,4],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,5,6],6:[1,2,3,4,5,6],7:[1,2,3,4,5,6,0]})[n]||[];
    function openBulk(){
        sheetClose();refresh();
        const available=plans.filter(p=>p.days.length<=7);
        const current=available.find(p=>String(p.id)===String(schedule?.planId))||available[0];
        const weekdays=defaultDays(current?.days.length);
        bulkDraft={date:selected<today?today:selected,planId:current?.id??null,weeks:6,weekdays,weekdayAssignments:defaultProgramAssignments(weekdays,current?.days.length||0),skipConflicts:false};
        sheet="bulk";
    }
    function bulkPlanner(){
        const plan=findPlan(bulkDraft.planId),n=plan?.days.length||0;
        const result=previewProgramSchedule(schedule,plans,sessions,bulkDraft,today);
        const chosen=bulkWeekdays.filter(d=>bulkDraft.weekdays.includes(d));
        const assigned=bulkDraft.weekdayAssignments;
        const longWeekday=d=>["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][d];
        const choices=plans.filter(p=>p.days.length<=7);
        const picker=bulkMenu?`<div class="lu-cal-program-menu lu-cal-bulk-menu" role="group" aria-label="Choose saved routine">${choices.map(p=>button("bulk-program",`<span><strong>${esc(p.name||"Workout plan")}</strong><small>${p.days.length} workout${p.days.length===1?"":"s"} per week</small></span>${String(p.id)===String(bulkDraft.planId)?icon("check"):""}`,`class="lu-cal-program-option" data-program="${esc(p.id)}" aria-pressed="${String(p.id)===String(bulkDraft.planId)}"`)).join("")}</div>`:"";
        const assignments=plan?chosen.map(weekday=>{
            const index=assigned[weekday],day=plan.days[index],opened=bulkWorkoutMenu===weekday;
            const menu=opened?`<div class="lu-cal-program-menu lu-cal-workout-assignment-menu" data-bulk-workout-menu="${weekday}" role="group" aria-label="Choose ${longWeekday(weekday)} workout">${plan.days.map((option,i)=>{
                const other=chosen.find(d=>d!==weekday&&assigned[d]===i);
                const hint=other!==undefined?(day?"Swap with ":"Move from ")+longWeekday(other):`${option.exercises?.length||0} exercises`;
                return button("bulk-assign-workout",`${image(art(option.exercises))}<span class="lu-cal-row-copy"><strong>${esc(option.name||"Day "+(i+1))}</strong><small>${esc(hint)}</small></span>${index===i?icon("check"):""}`,`class="lu-cal-program-option lu-cal-workout-assignment-option" data-weekday="${weekday}" data-day-index="${i}" aria-pressed="${index===i}"`);
            }).join("")}</div>`:"";
            return `<div class="lu-cal-bulk-edit-row"><span class="lu-cal-bulk-day-label">${WEEKDAYS[weekday]}</span>${button("bulk-workout-menu",`${day?image(art(day.exercises)):`<span class="lu-cal-bulk-empty-art">${icon("plus")}</span>`}<span class="lu-cal-row-copy"><strong>${esc(day?(day.name||"Day "+(index+1)):"Choose workout")}</strong><small>${day?`${day.exercises?.length||0} exercises`:"Not assigned"}</small></span>${icon("down")}`,`class="lu-cal-bulk-workout-select" data-weekday="${weekday}" aria-expanded="${opened}" aria-label="${esc(longWeekday(weekday)+": "+(day?(day.name||"Day "+(index+1)):"Choose workout"))}"`)}</div>${menu}`;
        }).join(""):"";
        return `<div class="lu-cal-sheet-heading"><div><h2>Schedule a program</h2></div>${button("sheet-close",icon("close"),'class="lu-cal-icon-button" aria-label="Cancel"')}</div>
        ${!choices.length?'<p class="lu-cal-no-record">Save a routine with 1–7 workout days first.</p>':`
        <div class="lu-cal-bulk-settings">
        <div class="lu-cal-setting lu-cal-bulk-routine"><span>Routine</span>${button("bulk-program-menu",`<span>${esc(plan?.name||"Choose routine")}</span>${icon("down")}`,'class="lu-cal-program-select lu-cal-bulk-select" aria-expanded="'+bulkMenu+'"')}</div>${picker}
        <div class="lu-cal-setting"><span>Start date</span>${button("bulk-date",esc(shortDate(bulkDraft.date))+" "+parseDate(bulkDraft.date).getFullYear()+" "+icon("down"),'class="lu-cal-value"')}</div>
        ${sheet==="bulk-date"?datePicker(true):""}
        <div class="lu-cal-setting"><span>Repeat for</span><div class="lu-cal-duration">${button("bulk-minus","−",`aria-label="One fewer week" ${bulkDraft.weeks<=1?"disabled":""}`)}<strong>${bulkDraft.weeks} week${bulkDraft.weeks===1?"":"s"}</strong>${button("bulk-plus","+",`aria-label="One more week" ${bulkDraft.weeks>=MAX_REPEAT_WEEKS?"disabled":""}`)}</div></div>
        </div>
        <div class="lu-cal-bulk-heading"><h3>Training days</h3><span>${bulkDraft.weekdays.length} of ${n} selected</span></div>
        <div class="lu-cal-bulk-week" role="group" aria-label="Choose training weekdays">${bulkWeekdays.map(d=>button("bulk-weekday",`<span>${WEEKDAYS[d]}</span><strong>${bulkDraft.weekdays.includes(d)?icon("check"):icon("plus")}</strong>`,`class="lu-cal-bulk-weekday" data-weekday="${d}" aria-pressed="${bulkDraft.weekdays.includes(d)}" aria-label="${WEEKDAYS[d]}"`)).join("")}</div>
        <div class="lu-cal-bulk-assignment-header"><span>Day</span><span>Workout</span><span>Tap to change</span></div>
        <div class="lu-cal-bulk-assignments">${assignments||'<p class="lu-cal-no-record">Choose training days to assign workouts.</p>'}</div>
        <div class="lu-cal-bulk-summary" aria-live="polite">${result.error?`<strong>${chosen.length===n?"Assign each workout":`Choose ${n} training day${n===1?"":"s"}`}</strong><small>One weekday per workout</small>`:`<strong>${result.appointments.length} workouts · ${bulkDraft.weeks} week${bulkDraft.weeks===1?"":"s"}</strong><small>${esc(shortDate(result.appointments[0].date))} – ${esc(shortDate(result.appointments.at(-1).date))}</small>`}</div>
        ${button("bulk-preview",result.error?"Preview schedule":"Preview "+result.appointments.length+" workouts",`class="lu-cal-primary" ${result.error?"disabled":""}`)}`}`;
    }
    function bulkReview(){
        const result=previewProgramSchedule(schedule,plans,sessions,bulkDraft,today);
        if(result.error)return `<p class="lu-cal-message" role="alert">${esc(result.error)}</p>${button("bulk-back","Back to editing",'class="lu-cal-primary"')}`;
        const rows=week=>result.appointments.filter((_,i)=>Math.floor(i/result.assignments.length)===week).map(a=>`<div class="lu-cal-bulk-assignment"><span class="lu-cal-bulk-day-label">${WEEKDAYS[a.weekday]}<small>${parseDate(a.date).getDate()}</small></span>${image(art(result.plan.days[a.dayIndex].exercises))}<span class="lu-cal-row-copy"><strong>${esc(result.plan.days[a.dayIndex].name||"Workout")}</strong><small>${esc(shortDate(a.date))}${a.conflict?" · Already "+esc(a.conflict):""}</small></span><span class="${a.conflict?"lu-cal-conflict-mark":"lu-cal-bulk-check"}">${a.conflict?"!":icon("check")}</span></div>`).join("");
        return `<div class="lu-cal-sheet-heading"><div><h2>Review schedule</h2><p>${esc(result.plan.name||"Workout plan")}</p></div>${button("sheet-close",icon("close"),'class="lu-cal-icon-button" aria-label="Cancel"')}</div>
        <div class="lu-cal-bulk-summary"><strong>${result.appointments.length} workouts · ${bulkDraft.weeks} week${bulkDraft.weeks===1?"":"s"}</strong><small>${esc(fullDate(result.appointments[0].date))} – ${esc(shortDate(result.appointments.at(-1).date))} ${parseDate(result.appointments.at(-1).date).getFullYear()}</small></div>
        <div class="lu-cal-bulk-heading"><h3>First week</h3></div><div class="lu-cal-bulk-assignments">${rows(0)}</div>
        ${bulkDraft.weeks>1?`<div class="lu-cal-bulk-heading"><h3>Final week</h3></div><div class="lu-cal-bulk-assignments">${rows(bulkDraft.weeks-1)}</div>`:""}
        ${result.conflicts.length?`<div class="lu-cal-bulk-conflicts" role="status"><strong>${result.conflicts.length} occupied date${result.conflicts.length===1?"":"s"}</strong><p>${esc(result.conflicts.slice(0,5).map(a=>shortDate(a.date)).join(", "))}${result.conflicts.length>5?" and "+(result.conflicts.length-5)+" more":""}. Existing scheduled and completed workouts will not be overwritten.</p>${result.available?button("bulk-skip",`${bulkDraft.skipConflicts?icon("check"):icon("plus")} <span>Skip occupied dates</span>`,`class="lu-cal-bulk-skip" aria-pressed="${bulkDraft.skipConflicts}"`):'<p>No free dates. Change the start date or clear upcoming workouts first.</p>'}</div>`:""}
        ${message?`<p class="lu-cal-message" role="alert">${esc(message)}</p>`:""}
        ${button("bulk-confirm","Add "+result.available+" workouts",`class="lu-cal-primary" ${(!result.available||(result.conflicts.length&&!bulkDraft.skipConflicts))?"disabled":""}`)}
        ${button("bulk-back","Back to editing",'class="lu-cal-clear-cancel"')}`;
    }
    function clearConfirmation(){
        return `<div class="lu-cal-sheet-heading"><h2>Clear upcoming workouts?</h2>${button("sheet-close",icon("close"),'class="lu-cal-icon-button" aria-label="Cancel"')}</div>
        <p class="lu-cal-clear-copy">Remove all scheduled workouts from today onward, including weekly repeats across every routine. Your completed workouts and saved routines will stay intact.</p>
        ${message?`<p class="lu-cal-message" role="alert">${esc(message)}</p>`:""}
        ${button("clear-confirm","Clear schedule",'class="lu-cal-clear-confirm"')}
        ${button("sheet-close","Cancel",'class="lu-cal-clear-cancel"')}`;
    }
    function render({focus=false,keepScroll=true}={}){
        refresh();const scroll=root.querySelector(".lu-cal-content")?.scrollTop||0;
        const sheetScroll=root.querySelector(".lu-cal-sheet-body")?.scrollTop||0;
        root.innerHTML=`<header class="lu-cal-header">${button("close",icon("back"),'class="lu-cal-icon-button" aria-label="Close calendar"')}<h1>Calendar</h1><div class="lu-cal-header-actions">${button("today","Today",'class="lu-cal-text-button"')}${button("clear-all","Clear",'class="lu-cal-clear-button" aria-label="Clear schedule"')}</div></header>
        <div class="lu-cal-view-controls" ${sheet?"inert":""}><div class="lu-cal-tabs" role="group" aria-label="Calendar view">${button("week","Week",`aria-pressed="${mode==="week"}"`)}${button("month","Month",`aria-pressed="${mode==="month"}"`)}</div>${button("bulk-open",icon("plus")+" Schedule program",'class="lu-cal-bulk-open" aria-label="Schedule entire program"')}</div>
        <main class="lu-cal-content ${mode==="month"?"is-month":""}" ${sheet?"inert":""}>
          ${notice?`<p class="lu-cal-notice" role="status">${esc(notice)}</p>`:""}
          ${mode==="week"?`<div class="lu-cal-period">${button("prev",icon("back"),'class="lu-cal-icon-button" aria-label="Previous week"')}<h2>${esc(headerPeriod())}</h2>${button("next",icon("next"),'class="lu-cal-icon-button" aria-label="Next week"')}</div>${week()}`:month()}
        </main>
        ${sheet?`<div class="lu-cal-scrim"><section class="lu-cal-sheet" role="dialog" aria-modal="true" aria-label="${sheet==="choose"?"Choose workout":sheet==="day"?"Workout date":sheet==="clear"?"Clear schedule":sheet?.startsWith("bulk")?"Schedule a program":"Schedule options"}"><div class="lu-cal-sheet-body">${sheet==="choose"?chooser():sheet==="day"?dayDetails():sheet==="clear"?clearConfirmation():sheet==="bulk-review"?bulkReview():sheet?.startsWith("bulk")?bulkPlanner():options()}</div></section></div>`:""}`;
        if(keepScroll){const c=root.querySelector(".lu-cal-content");if(c)c.scrollTop=scroll;const s=root.querySelector(".lu-cal-sheet-body");if(s)s.scrollTop=sheetScroll;}
        const h=root.querySelector(".lu-cal-header");if(h)h.inert=Boolean(sheet);
        if(focus)root.querySelector(sheet?".lu-cal-sheet [data-cal-action=sheet-close]":"[data-cal-action=close]")?.focus({preventScroll:true});
    }
    function persist(next){
        try{api.save(next);return true;}catch{message="Unable to save the schedule. Please try again.";return false;}
    }
    root.__calendarOpen=(date,edit,detail)=>{selected=date;monthAnchor=date;monthCount=6;mode="month";sheetClose();refresh();if(detail)sheet="day";else if(edit)choose(date,model(date).pending);render({focus:true,keepScroll:false});};
    root.addEventListener("input",e=>{if(e.target.matches("[data-cal-time]")&&draft)draft.time=e.target.value||null;});
    root.addEventListener("click",async e=>{
        const b=e.target.closest("button[data-cal-action]");if(!b||b.disabled)return;
        const action=b.dataset.calAction,date=b.dataset.calDate;
        if(action==="close"){close();return;}
        if(action==="history"){close(false);await api.history(b.dataset.calId);return;}
        if(action==="start"){const d=model(date);if(date===today&&d.pending&&d.plan){close(false);api.start(d.plan,d.dayIndex);}return;}
        if(action==="today"){selected=today;monthAnchor=today;monthCount=6;sheetClose();render({keepScroll:false});return;}
        if(action==="week"||action==="month"){mode=action;if(mode==="month"){monthAnchor=selected;monthCount=6;}sheetClose();render({keepScroll:false});return;}
        if(action==="prev"||action==="next"){const delta=action==="prev"?-1:1;selected=mode==="month"?shiftMonth(selected,delta):shiftDate(selected,delta*7);render({keepScroll:false});return;}
        if(action==="prev-month"||action==="next-month"){monthAnchor=shiftMonth(monthAnchor,action==="prev-month"?-1:1);selected=monthAnchor;render({keepScroll:false});return;}
        if(action==="more-months"){monthCount+=6;render();return;}
        if(action==="select-date"){selected=date;const d=model(date);if(date>=today&&!d.pending&&!d.completed.length)choose(date);else sheet="day";render({focus:true});return;}
        if(action==="choose"||action==="edit"){choose(date,action==="edit");render({focus:true});return;}
        if(action==="sheet-close"){sheetClose();render({focus:true});return;}
        if(action==="clear-all"){notice="";sheetClose();sheet="clear";render({focus:true});return;}
        if(action==="clear-confirm"){
            refresh();
            const next=clearFutureSchedule(schedule,plans,sessions,today);
            if(next&&persist(next)){sheetClose();notice="Upcoming workouts cleared.";}
            render({focus:true});return;
        }
        if(action==="bulk-open"){openBulk();render({focus:true,keepScroll:false});return;}
        if(bulkDraft&&action.startsWith("bulk-")){
            message="";
            if(action==="bulk-program-menu"){bulkMenu=!bulkMenu;bulkWorkoutMenu=null;if(sheet==="bulk-date")sheet="bulk";}
            if(action==="bulk-program"){const plan=findPlan(b.dataset.program);if(plan){bulkDraft.planId=plan.id;bulkDraft.weekdays=defaultDays(plan.days.length);bulkDraft.weekdayAssignments=defaultProgramAssignments(bulkDraft.weekdays,plan.days.length);}bulkMenu=false;bulkWorkoutMenu=null;}
            if(action==="bulk-date"){sheet=sheet==="bulk-date"?"bulk":"bulk-date";pickerMonth=bulkDraft.date;bulkMenu=false;bulkWorkoutMenu=null;}
            if(action==="bulk-pick-prev"||action==="bulk-pick-next")pickerMonth=shiftMonth(pickerMonth,action==="bulk-pick-prev"?-1:1);
            if(action==="bulk-pick-date"){bulkDraft.date=date;sheet="bulk";}
            if(action==="bulk-minus")bulkDraft.weeks=Math.max(1,bulkDraft.weeks-1);
            if(action==="bulk-plus")bulkDraft.weeks=Math.min(MAX_REPEAT_WEEKS,bulkDraft.weeks+1);
            if(action==="bulk-weekday"){
                const day=Number(b.dataset.weekday),count=findPlan(bulkDraft.planId)?.days.length||0;
                const adding=!bulkDraft.weekdays.includes(day);
                Object.assign(bulkDraft,toggleProgramWeekday(bulkDraft.weekdays,bulkDraft.weekdayAssignments,day,count));
                bulkWorkoutMenu=adding?day:null;
                bulkMenu=false;
            }
            if(action==="bulk-workout-menu"){
                const day=Number(b.dataset.weekday);
                bulkWorkoutMenu=bulkWorkoutMenu===day?null:day;bulkMenu=false;
                if(sheet==="bulk-date")sheet="bulk";
            }
            if(action==="bulk-assign-workout"){
                const day=Number(b.dataset.weekday),index=Number(b.dataset.dayIndex),count=findPlan(bulkDraft.planId)?.days.length||0;
                bulkDraft.weekdayAssignments=assignProgramWorkout(bulkDraft.weekdays,bulkDraft.weekdayAssignments,day,index,count);
                bulkWorkoutMenu=null;
            }
            if(action==="bulk-preview"){bulkMenu=false;bulkWorkoutMenu=null;bulkDraft.skipConflicts=false;sheet="bulk-review";render({focus:true,keepScroll:false});return;}
            if(action==="bulk-back"){bulkDraft.skipConflicts=false;sheet="bulk";render({focus:true,keepScroll:false});return;}
            if(action==="bulk-skip")bulkDraft.skipConflicts=!bulkDraft.skipConflicts;
            if(action==="bulk-confirm"){
                refresh();
                const result=saveProgramSchedule(schedule,plans,sessions,bulkDraft,today);
                if(result.schedule&&persist(result.schedule)){
                    selected=result.dates[0];monthAnchor=selected;monthCount=6;notice=result.dates.length+" workouts scheduled.";sheetClose();render({focus:true,keepScroll:false});return;
                }
                if(result.error)message=result.error;
            }
            render();
            if(bulkWorkoutMenu!==null&&(action==="bulk-weekday"||action==="bulk-workout-menu")){
                root.querySelector(`[data-bulk-workout-menu="${bulkWorkoutMenu}"]`)?.scrollIntoView({block:"nearest"});
            }else if(action==="bulk-assign-workout"){
                root.querySelector(`[data-cal-action="bulk-workout-menu"][data-weekday="${b.dataset.weekday}"]`)?.focus({preventScroll:true});
            }
            return;
        }
        if(!draft)return;
        if(action==="program-menu")showPrograms=!showPrograms;
        if(action==="program"){programFilter=b.dataset.program;showPrograms=false;}
        if(action==="pick-workout"){draft.planId=b.dataset.program;draft.dayIndex=Number(b.dataset.dayIndex);sheet="options";message="";render({focus:true,keepScroll:false});return;}
        if(action==="change-workout"){programFilter=String(draft.planId);sheet="choose";showPrograms=false;}
        if(action==="date-picker"){sheet=sheet==="date"?"options":"date";pickerMonth=draft.date;}
        if(action==="pick-prev"||action==="pick-next")pickerMonth=shiftMonth(pickerMonth,action==="pick-prev"?-1:1);
        if(action==="pick-date"){draft.date=date;sheet="options";}
        if(action==="time-on")draft.time="08:00";
        if(action==="time-off")draft.time=null;
        if(action==="scope-one"){draft.scope="one";draft.weeks=1;confirmRemove=false;}
        if(action==="scope-future"){
            const original=model(draft.originalDate);
            draft.scope="future";confirmRemove=false;
            const remaining=original.seriesId?Object.entries(schedule?.exceptions||{}).filter(([key,v])=>key>=draft.originalDate&&v?.seriesId===original.seriesId).length:6;
            draft.weeks=Math.max(1,Math.min(MAX_REPEAT_WEEKS,remaining));
        }
        if(action==="repeat-once")draft.weeks=1;
        if(action==="repeat-weekly")draft.weeks=Math.max(6,draft.weeks);
        if(action==="weeks-minus")draft.weeks=Math.max(2,draft.weeks-1);
        if(action==="weeks-plus")draft.weeks=Math.min(MAX_REPEAT_WEEKS,draft.weeks+1);
        if(action==="remove")confirmRemove=true;
        if(action==="remove-cancel")confirmRemove=false;
        if(action==="remove-confirm"){
            refresh();const next=removeScheduledWorkout(schedule,plans,sessions,draft.originalDate,draft.scope,today);
            if(next&&persist(next)){selected=draft.originalDate;sheetClose();}
            else if(!next)message="This scheduled workout can no longer be removed.";
        }
        if(action==="save"){
            refresh();
            const original=draft.originalDate?model(draft.originalDate):null;
            const result=saveScheduledWorkout(schedule,plans,sessions,{...draft,seriesId:draft.scope==="future"?original?.seriesId:null},today);
            if(result.schedule&&persist(result.schedule)){notice="";selected=draft.date;if(mode==="month"&&(selected.slice(0,7)<monthAnchor.slice(0,7)||selected.slice(0,7)>shiftMonth(monthAnchor,monthCount-1).slice(0,7))){monthAnchor=selected;monthCount=6;}sheetClose();}
            else if(result.error)message=result.conflicts?.length?`Already scheduled: ${result.conflicts.slice(0,4).map(shortDate).join(", ")}${result.conflicts.length>4?" and more":""}. Choose a free date or shorter repeat duration.`:result.error;
        }
        render();
    });
    root.addEventListener("keydown",e=>{
        if(e.key==="Escape"){e.preventDefault();if(sheet){sheetClose();render({focus:true});}else close();}
        if(e.key==="Tab"){
            const container=sheet?root.querySelector(".lu-cal-sheet"):root;
            const focusable=[...container.querySelectorAll("button:not([disabled]),input:not([disabled])")].filter(el=>!el.closest("[inert]"));
            const first=focusable[0],last=focusable.at(-1);
            if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
        }
    });
    refresh();if(initialDetail)sheet="day";else if(initialEditor)choose(selected,model(selected).pending);render({focus:true});
}
