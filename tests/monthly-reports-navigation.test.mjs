import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const router = read("js/core/router.js");
const reports = read("js/progress/monthly-report.js");
const more = read("js/more/more-ui-v2.js");
const app = read("js/app.js");
const strip = source => source.replace(/^import .*;\s*$/gm, "").replace(/^export /gm, "");

test("More opens a dedicated reports route and Progress no longer mounts reports", () => {
    assert.match(more, /if \(page === "monthly-reports"\) \{\s*navigate\("monthly-reports"\);\s*return;/);
    assert.doesNotMatch(more, /level_up_monthly_report_open_hub_v1/);
    const progress = router.slice(router.indexOf('case "progress":'), router.indexOf('case "monthly-reports":'));
    assert.ok(progress.includes("renderProgress"));
    assert.doesNotMatch(progress, /initializeMonthlyReports/);
    assert.match(router, /case "monthly-reports":\s*\{[\s\S]*?initializeMonthlyReports\(content,/);
    assert.doesNotMatch(reports, /refreshProgressReportPrompt|progressPage\.hidden|data-monthly-report-prompt|level_up_monthly_report_open_hub_v1|level_up_monthly_report_pending_v1/);
    assert.match(reports, /page: "monthly-reports", reportMonth: previous, reportOrigin: "home"/);
    assert.match(app, /reportMonth: event\.detail\?\.reportMonth/);
    assert.match(app, /reportOrigin: event\.detail\?\.reportOrigin/);
});

// Minimal DOM adapter for actual report hub, report detail and router callbacks.
// No network, native bridges, production accounts or stored user data are needed.
function fixture() {
    const scrolls = [];
    class Element {
        constructor() { this.dataset = {}; this.style = {}; this.scrollTop = 99; this.children = []; this.attrs = {}; this.classList = {add(){},remove(){},contains(){return false;},toggle(){}}; this.html = ""; }
        set innerHTML(value) { this.html = value; this.children = []; this.matchesByAttr = new Map(); }
        get innerHTML() { return this.html; }
        get firstElementChild() { return this.children[0] || null; }
        replaceChildren(...children) { this.innerHTML = ""; this.children = children; }
        insertAdjacentElement(_, element) { this.children.push(element); }
        prepend(child) { this.children.unshift(child); }
        appendChild(child) { this.children.push(child); }
        setAttribute(name, value) { this.attrs[name] = value; }
        removeAttribute(name) { delete this.attrs[name]; }
        addEventListener(event, callback) { if (event === "click") this.click = callback; }
        querySelectorAll(selector) {
            if (this.children.length) return this.children.flatMap(child=>child.querySelectorAll(selector));
            const attr = selector.match(/^\[(data-[\w-]+)\]$/)?.[1];
            if (!attr) return [];
            this.matchesByAttr ||= new Map();
            if (!this.matchesByAttr.has(attr)) {
                const matches = [...this.html.matchAll(new RegExp('<(?:button|div)\\b[^>]*\\s' + attr + '(?:="([^"]*)")?(?=[\\s>])[^>]*>', 'g'))];
                const key = attr.slice(5).replace(/-([a-z])/g, (_, letter)=>letter.toUpperCase());
                this.matchesByAttr.set(attr, matches.map(match=> { const element=new Element(); element.dataset[key]=match[1] || ""; return element; }));
            }
            return this.matchesByAttr.get(attr);
        }
        querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    }
    const content = new Element(), appRoot = new Element(), docRoot = new Element(), body = new Element(), head = new Element();
    const store = new Map([["forge_workout_sessions", JSON.stringify([{id:"recent",date:"2026-12-02",exercises:[]},{id:"previous",date:"2026-11-02",exercises:[]}])]]);
    const localStorage = {getItem:key=>store.get(key)||null,setItem:(key,value)=>store.set(key,String(value))};
    const nav = ["home","progress","more"].map(page=>({dataset:{page},active:false,classList:{toggle(_name, value){this.owner.active=value;}}}));
    nav.forEach(button=>button.classList.owner=button);
    const events = [];
    const doc = {documentElement:docRoot,scrollingElement:docRoot,body,head,
        getElementById:id=>({"content":content,app:appRoot}[id] || head.children.find(child=>child.id===id) || null),
        createElement:()=>new Element(),querySelector:()=>null,querySelectorAll:selector=>selector===".nav-btn[data-page]"?nav:[],
        addEventListener(){}, dispatchEvent:event=>events.push(event)};
    class FixedDate extends Date { constructor(...args){super(...(args.length?args:["2026-12-03T12:00:00"]));} }
    const noop = ()=>{};
    const context = vm.createContext({
        document:doc,window:{scrollTo:arg=>scrolls.push(arg),dispatchEvent:event=>events.push(event)},history:{scrollRestoration:"auto"},performance:{now:()=>0},
        console,Date:FixedDate,localStorage,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail;}},
        requestAnimationFrame:noop,getCurrentGoal:noop,disposeWeightCarbsChartV3:noop,measureProgress:(_name,fn)=>fn(),isSimulatedLocked:()=>false,
        readFoodLog:()=>({}),calculatePrCounts:()=>new Map(),getAnatomyConfig:()=>({regions:{}}),normalizeWeightEntries:rows=>rows,isNutritionEnabled:()=>false,
        renderMore:()=>"<h2>More</h2>",initializeMore:noop, renderProgress:()=>{throw Error("Progress must not be mounted");},
        renderFirstWeekChecklist:()=>"",renderDashboard:()=>"<h2>Dashboard</h2>",renderDashboardSchedule:()=>"",renderWorkoutPerformanceDashboard:()=>"",
        initializeDashboardNutritionTargets:noop,initializeWorkoutPerformance:noop,initializeWorkoutSchedule:noop,initializeBackupManager:noop,
        initializeGoogleDriveSync:noop,showWhatsNewIfEligible:()=>true,showPWAReleaseIfEligible:()=>true,showSatisfactionSurveyIfEligible:noop,setTimeout:noop
    });
    // Each production source has module-local bindings. Keep them separate as in the app.
    context.initializeAnnualReviewCard = () => {};
    context.openAnnualReview = trigger => events.push({type:"annual-review-opened",trigger});
    vm.runInContext("(()=>{\n"+strip(reports)+"\nObject.assign(this,{initializeMonthlyReports,initializeMonthlyReportDashboardPrompt});\n})()",context);
    vm.runInContext("(()=>{\n"+strip(router)+"\nthis.navigate=navigate;\n})()",context);
    return {context,content,appRoot,nav,events,store,scrolls};
}

test("More opens current and historical reports immediately; back returns to More", () => {
    const {context,content,appRoot,nav,store,events}=fixture();
    context.navigate("monthly-reports");
    const screen=content.firstElementChild;
    assert.ok(screen);
    assert.equal(screen.dataset.monthlyReportScreen,"");
    assert.match(screen.innerHTML, /<h2>Reports<\/h2>/);
    assert.match(screen.innerHTML, /December 2026/);
    assert.match(screen.innerHTML, /November 2026/);
    assert.match(screen.innerHTML, /← More/);
    assert.match(screen.innerHTML, /2026 Year in Review/);
    const annual=screen.querySelector("[data-annual-review-reopen]");
    assert.ok(annual);
    annual.click();
    assert.equal(events.find(event=>event.type==="annual-review-opened").trigger,annual);
    assert.equal(appRoot.scrollTop,0);
    assert.equal(nav.find(b=>b.dataset.page==="more").active,true);

    const previous=screen.querySelectorAll("[data-monthly-view]").find(b=>b.dataset.monthlyView==="2026-11");
    assert.ok(previous);
    appRoot.scrollTop=500;
    previous.click();
    assert.match(screen.innerHTML,/data-monthly-report-back/);
    assert.match(screen.querySelector("[data-monthly-report-panel]").innerHTML,/November 2026/);
    assert.equal(appRoot.scrollTop,0);
    assert.ok(JSON.parse(store.get("level_up_monthly_report_seen_v1")).includes("2026-11"));
    appRoot.scrollTop=300;
    screen.querySelector("[data-monthly-report-back]").click();
    assert.match(screen.innerHTML,/<h2>Reports<\/h2>/);
    assert.equal(appRoot.scrollTop,0);
    screen.querySelector("[data-monthly-hub-back]").click();
    assert.equal(content.innerHTML,"<h2>More</h2>");
    assert.equal(content.firstElementChild,null);
});

test("Dashboard report prompt deep-links to the completed month, without mounting Progress", () => {
    const {context,content,events,nav}=fixture();
    context.initializeMonthlyReportDashboardPrompt(content);
    const card=content.firstElementChild;
    assert.match(card.innerHTML,/November 2026/);
    card.querySelector("[data-monthly-dashboard-view]").click();
    const event=events.find(event=>event.type==="levelup:navigate");
    assert.equal(event.detail.page,"monthly-reports");
    assert.equal(event.detail.reportMonth,"2026-11");
    assert.equal(event.detail.reportOrigin,"home");
    context.navigate(event.detail.page,event.detail);
    const screen=content.firstElementChild;
    assert.match(screen.querySelector("[data-monthly-report-panel]").innerHTML,/November 2026/);
    screen.querySelector("[data-monthly-report-back]").click();
    assert.match(screen.innerHTML,/← Dashboard/);
    screen.querySelector("[data-monthly-hub-back]").click();
    assert.match(content.innerHTML,/Dashboard/);
    assert.equal(nav.find(b=>b.dataset.page==="home").active,true);
});

test("annual replay is absent without 2026 history and appears after historical restore",()=>{
 const {context,content,store}=fixture();
 store.delete("forge_workout_sessions");
 context.navigate("monthly-reports");
 assert.doesNotMatch(content.firstElementChild.innerHTML,/2026 Year in Review/);
 store.set("forge_workout_sessions",JSON.stringify([{date:"2027-01-01",exercises:[]}]));
 context.navigate("monthly-reports");
 assert.doesNotMatch(content.firstElementChild.innerHTML,/2026 Year in Review/);
 store.set("forge_workout_sessions",JSON.stringify([{date:"2026-01-01",exercises:[]}]));
 store.set("level_up_annual_review_dismissed_2026:guest","1");
 context.navigate("monthly-reports");
 assert.match(content.firstElementChild.innerHTML,/2026 Year in Review/);
});
