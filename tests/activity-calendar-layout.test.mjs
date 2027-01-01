import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const source = read("js/dashboard/activity-calendar.js").replace(/^import .*;\s*$/gm, "").replace(/^export /gm, "");

function fixture() {
    class Element {
        constructor() {
            this.dataset = {}; this.attrs={}; this.listeners={}; this.innerHTML=""; this.children=[];
            this.textContent=""; this.style={}; this.value=""; this.isConnected=true;
        }
        setAttribute(key,value){this.attrs[key]=value;}
        addEventListener(name,fn){this.listeners[name]=fn;}
        appendChild(element){this.children.push(element);}
        replaceChildren(){this.children=[];}
        get firstElementChild(){return this.children[0]||null;}
        focus(){this.focused=true;}
    }
    const selectors=["month-label","month-input","previous","next","grid","details","legend","lock","close"];
    const nodes=Object.fromEntries(selectors.map(name=>[`[data-activity-calendar-${name}]`,new Element()]));
    const modes=["month","week"].map(mode=>{const button=new Element();button.dataset.activityCalendarMode=mode;return button;});
    const userFocus=new Element(); let page=null;
    const body=new Element(); body.style.overflow="auto";
    body.appendChild=element=>{page=element;};
    const document={
        body,activeElement:userFocus,
        querySelector:()=>page,
        createElement:()=>{
            const element=new Element();
            element.querySelector=selector=>nodes[selector]||null;
            element.querySelectorAll=()=>modes;
            element.remove=()=>{page=null;};
            return element;
        }
    };
    const windows={};
    const workouts=[
        {name:"Back & chest",date:"2026-12-30",status:"completed",durationMinutes:52,exercises:[{sets:[{completed:true,weight:55,reps:10}]}]},
        {name:"Shoulders",date:"2027-01-01",status:"completed",durationMinutes:44,exercises:[]},
        {name:"DRAFT SHOULD NOT DISPLAY",date:"2027-01-01",status:"in_progress",exercises:[]}
    ];
    const weights=[{date:"2026-12-30",weight:165},{date:"2027-01-01",weight:164.2},{date:"2027-01-02",weight:0}];
    const store=new Map([["forge_workout_sessions",JSON.stringify(workouts)],["forge_weight_entries",JSON.stringify(weights)]]);
    const calls=[];let locked=false;
    class FixedDate extends Date{constructor(...args){super(...(args.length?args:["2027-01-01T12:00:00"]));}}
    const context=vm.createContext({
        Date:FixedDate,Intl,document,window:{addEventListener:(name,fn)=>{windows[name]=fn;}},localStorage:{getItem:key=>store.get(key)||null},
        UNIT_KINDS:{BODY_WEIGHT:"body",LIFTING_WEIGHT:"lift"},formatUnitMass:(value,precision)=>Number(value).toFixed(precision)+" lb",
        calculateWorkoutVolume:()=>550,CHECK_IN_APPLE_SVG:'<svg class="level-up-checkin-apple"></svg>',
        isSimulatedLocked:()=>locked,compactProLock:()=>new Element(),
        getMonthlyCheckInEvents:date=>{
            calls.push(date.getFullYear()+"-"+(date.getMonth()+1));
            if(date.getFullYear()===2026&&date.getMonth()===11)return [{date:"2026-12-30",state:"handled",label:"Check-in completed"}];
            if(date.getFullYear()===2027&&date.getMonth()===0)return [{date:"2027-01-01",state:"waiting",label:"Check-in due · more data needed"}];
            return [];
        }
    });
    vm.runInContext(source+"\nthis.openActivityCalendar=openActivityCalendar;",context);
    const get=name=>nodes[`[data-activity-calendar-${name}]`];
    const click=(name,data={})=>{
        page.listeners.click({target:{closest:selector=>selector===`[data-activity-calendar-${name}]`?{dataset:data}:null}});
    };
    const select=date=>click("date",{activityCalendarDate:date});
    const mode=value=>click("mode",{activityCalendarMode:value});
    const changeMonth=value=>page.listeners.change({target:{closest:()=>({value})}});
    const swipe=(dx,dy)=>{let prevented=false;get("grid").listeners.touchstart({touches:[{clientX:120,clientY:120}]});get("grid").listeners.touchend({changedTouches:[{clientX:120+dx,clientY:120+dy}],cancelable:true,preventDefault:()=>{prevented=true;}});return prevented;};
    return {context,document,body,userFocus,get,click,select,mode,changeMonth,swipe,calls,modes,windows,setLocked:value=>{locked=value;},get page(){return page;}};
}

test("Dashboard opens the redesigned calendar on today with flat detail rows and independent activity markers",()=>{
    const f=fixture();f.context.openActivityCalendar();
    assert.equal(f.page.id,"lu-activity-calendar");
    assert.equal(f.page.dataset.activityViewMode,"month");
    assert.equal(f.body.style.overflow,"hidden");
    assert.match(f.get("month-label").textContent,/January 2027/);
    const today=f.get("grid").innerHTML.match(/<button[^>]+data-activity-calendar-date="2027-01-01"[\s\S]*?<\/button>/)?.[0];
    assert.ok(today);
    assert.match(today,/aria-pressed="true"/);
    assert.match(today,/aria-current="date"/);
    for(const kind of ["workout","weight"])assert.match(today,new RegExp("lu-activity-dot lu-activity-"+kind));
    assert.match(today,/lu-activity-check-marker lu-activity-checkin is-waiting[^>]*><svg/);
    assert.doesNotMatch(today,/lu-activity-dot lu-activity-checkin/);
    assert.match(f.get("legend").innerHTML,/lu-activity-check-marker lu-activity-checkin[^>]*><svg/);
    assert.match(today,/is-waiting/);
    assert.match(f.get("details").innerHTML,/Shoulders/);
    assert.match(f.get("details").innerHTML,/164\.2 lb/);
    assert.match(f.get("details").innerHTML,/Check-in due/);
    assert.doesNotMatch(f.get("details").innerHTML,/DRAFT SHOULD NOT DISPLAY/);
    assert.match(f.get("legend").innerHTML,/>Due</);
    f.select("2027-01-02");
    assert.match(f.get("details").innerHTML,/No activity logged/);
    f.click("close");
    assert.equal(f.page,null);
    assert.equal(f.body.style.overflow,"auto");
    assert.equal(f.userFocus.focused,true);
});

test("Weekly view includes December and January without duplicating the selected date",()=>{
    const f=fixture();f.context.openActivityCalendar();f.calls.length=0;
    f.mode("week");
    assert.equal(f.page.dataset.activityViewMode,"week");
    assert.equal(f.modes[1].attrs["aria-pressed"],"true");
    assert.deepEqual(f.calls.sort(),["2026-12","2027-1"]);
    assert.equal([...f.get("grid").innerHTML.matchAll(/data-activity-calendar-date=/g)].length,7);
    assert.match(f.get("grid").innerHTML,/2026-12-27/);
    assert.match(f.get("grid").innerHTML,/2027-01-02/);
    assert.match(f.get("details").innerHTML,/Other activity this week/);
    assert.match(f.get("details").innerHTML,/Back &amp; chest/);
    assert.match(f.get("details").innerHTML,/Check-in completed/);
    assert.equal((f.get("details").innerHTML.match(/Shoulders/g)||[]).length,1);
    f.select("2026-12-30");
    assert.match(f.get("details").innerHTML,/December 30, 2026/);
    assert.equal((f.get("details").innerHTML.match(/Back &amp; chest/g)||[]).length,1);
    f.mode("month");
    assert.match(f.get("month-label").textContent,/December 2026/);
    assert.match(f.get("grid").innerHTML,/data-activity-calendar-date="2026-12-30"[^>]*[\s\S]*?aria-pressed="true"/);
});

test("Swiping or using arrows navigates the current date range; vertical scroll is not intercepted",()=>{
    const f=fixture();f.context.openActivityCalendar();
    f.mode("week");
    assert.equal(f.swipe(-100,8),true);
    assert.match(f.get("grid").innerHTML,/2027-01-03/);
    assert.match(f.get("grid").innerHTML,/2027-01-09/);
    assert.equal(f.swipe(12,110),false);
    assert.match(f.get("grid").innerHTML,/2027-01-03/);
    f.click("previous");
    assert.match(f.get("grid").innerHTML,/2026-12-27/);
    f.mode("month");f.changeMonth("2028-01");f.select("2028-01-31");f.click("next");
    assert.match(f.get("month-label").textContent,/February 2028/);
    assert.match(f.get("grid").innerHTML,/data-activity-calendar-date="2028-02-29"/);
    f.click("today");
    assert.match(f.get("month-label").textContent,/January 2027/);
    assert.match(f.get("details").innerHTML,/January 1, 2027/);
});

test("Free accounts do not read or reveal check-in events in either calendar view",()=>{
    const f=fixture();f.setLocked(true);f.context.openActivityCalendar();f.mode("week");
    assert.equal(f.calls.length,0);
    assert.doesNotMatch(f.get("grid").innerHTML,/lu-activity-checkin/);
    assert.doesNotMatch(f.get("details").innerHTML,/Check-in due|Check-in completed/);
    assert.doesNotMatch(f.get("legend").innerHTML,/>Check-in</);
    assert.ok(f.get("lock").firstElementChild);
    assert.match(f.get("details").innerHTML,/Back &amp; chest/);
    f.setLocked(false);f.windows["levelup:weekly-calorie-review-readiness"]();
    assert.ok(f.calls.length>0);
    assert.equal(f.get("lock").firstElementChild,null);
    assert.match(f.get("details").innerHTML,/Check-in completed/);
});

test("Redesign uses the current Elevate tokens and is versioned at the actual dashboard entry point",()=>{
    const css=read("css/activity-calendar.css");
    assert.match(css,/#lu-activity-calendar/);
    assert.match(css,/background: var\(--bg,/);
    assert.match(css,/grid-template-columns: repeat\(7, minmax\(0, 1fr\)\)/);
    assert.match(css,/border-radius: 50%/);
    assert.doesNotMatch(css,/radial-gradient|conic-gradient|activity-calendar-card/);
    const version="activity-calendar-20270101-3";
    assert.ok(read("index.html").includes("css/activity-calendar.css?v="+version));
    assert.ok(read("index.html").includes("js/dashboard/dashboard-habit-cards.js?v="+version));
    assert.ok(read("js/dashboard/dashboard-habit-cards.js").includes("activity-calendar.js?v="+version));
    assert.ok(read("service-worker.js").includes("js/dashboard/activity-calendar.js?v="+version));
});


test("Check-in markers use purple apples instead of circles, with amber due state and larger workout/weight markers",()=>{
    const css=read("css/activity-calendar.css");
    assert.match(css,/--activity-checkin-color: #c29aff/);
    assert.match(css,/--activity-checkin-color: #7839be/);
    assert.match(css,/\.lu-activity-dot\s*\{[^}]*width: 9px;[^}]*height: 9px;/);
    assert.match(css,/\.lu-activity-check-marker\s*\{[^}]*width: 15px;[^}]*height: 15px;/);
    assert.match(css,/\.lu-activity-checkin\.is-waiting\s*\{[^}]*--activity-due-color/);
    assert.match(css,/\.lu-activity-check-marker\.is-upcoming \.level-up-checkin-apple\s*\{[^}]*fill: none/);
    // All three markers plus the two gaps fit into a 320px screen cell.
    assert.ok(9+9+15+2*3 <= (320-20)/7);
});
