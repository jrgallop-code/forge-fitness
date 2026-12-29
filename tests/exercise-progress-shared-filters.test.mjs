import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { exerciseContext, eligibleStrengthSet } from "../js/workouts/strength-context.js";
import { supportsEquipmentProfiles } from "../js/workouts/equipment-profiles.js";

const source = readFileSync(new URL("../js/progress/exercise-progress-v2.js", import.meta.url), "utf8");
const strip = code => code.replace(/^import .*;\s*$/gm, "").replace(/^export /gm, "");
const exerciseId = "machine-chest-press";
const exercise = (id, name, context, type = "working") => ({
    exerciseId, equipmentProfileId:id, equipmentProfileName:name, strengthContext:context,
    sets:[{weight:60,reps:10,completed:true,type}]
});
const sessions = [
    {date:"2026-12-01",exercises:[exercise("a","Machine A","standalone")]},
    {date:"2026-12-02",exercises:[exercise("b","Machine B","superset")]},
    {date:"2026-12-03",exercises:[exercise("c","Machine C","standalone","drop")]}
];

function setup(data = sessions) {
    const byId = new Map();
    class Element {
        constructor(id = "") { this.id=id; this.dataset={}; this.attrs={}; this.children=[]; this.options=[]; this.value=""; this.handlers={}; this.classList={add(){},remove(){},toggle(){},contains(){return false;}}; this.label={hidden:false}; this.html=""; if(id)byId.set(id,this); }
        set innerHTML(value) { this.html=value; this.options=[...value.matchAll(/<option value="([^"]+)">([^<]*)<\/option>/g)].map(m=>({value:m[1],textContent:m[2]})); }
        get innerHTML(){return this.html;}
        querySelectorAll(selector){return selector==="button" ? this.children.filter(el=>el.dataset.context):[];}
        querySelector(selector){return null;}
        closest(selector){return selector==="label"?this.label:null;}
        setAttribute(name,value){this.attrs[name]=value;}
        getAttribute(name){return this.attrs[name];}
        addEventListener(name,handler){this.handlers[name]=handler;}
        dispatchEvent(event){this.handlers[event.type]?.({target:this,type:event.type});}
        click(){this.handlers.click?.({target:this});}
        appendChild(child){this.children.push(child);}
        before(child){if(child.id)byId.set(child.id,child);}
        remove(){byId.delete(this.id);}
        contains(){return false;}
    }
    const host=new Element("exercise-strength-chart-v2"), exerciseSelect=new Element("exercise-progress-select"), history=new Element("exercise-history-body"), machine=new Element("exercise-equipment-filter");
    const metric=new Element(), metricControls=new Element();
    metric.options=["volume","strength","weight"].map(value=>({value}));
    metricControls.querySelector=()=>metric;
    exerciseSelect.options=[{value:exerciseId,textContent:"Machine chest press"},{value:"barbell-curl",textContent:"Barbell curl"}];
    exerciseSelect.value=exerciseId;
    const document={
        getElementById:id=>byId.get(id)||null,
        querySelector:selector=>selector===".exercise-metric-controls"?metricControls:selector==="[data-exercise-metric-select]"?metric:null,
        querySelectorAll:()=>[],
        createElement:()=>new Element()
    };
    let chart, historyRows;
    const context=vm.createContext({
        document, Event:class{constructor(type){this.type=type;}}, localStorage:{getItem:key=>key==="forge_workout_sessions"?JSON.stringify(data):null},
        getExerciseById:id=>({id,name:id,equipment:id===exerciseId?"Machine":"Barbell"}),
        getEquipmentProfiles:()=>[{id:"default",name:"Default machine"}, {id:"a",name:"Machine A"},{id:"b",name:"Machine B"},{id:"c",name:"Machine C"},{id:"never-used",name:"Never used"}],
        supportsEquipmentProfiles,exerciseContext,eligibleStrengthSet,isStaticHold:()=>false,
        UNIT_KINDS:{LIFTING_WEIGHT:"lifting"},displayMass:n=>n,massUnit:()=>"lb",
        calculateSetVolume:set=>set.weight*set.reps,measureProgress:(_name,fn)=>fn(),
        mountExerciseChart:(_host,options)=>{chart=options;},
        captureHistory:rows=>{historyRows=rows;},window:{addEventListener(){}},requestAnimationFrame:fn=>fn()
    });
    // Actual event bindings, selection logic, record filtering and chart options;
    // stub only UI pieces irrelevant to choosing an exercise/graph.
    vm.runInContext(strip(source)+
        '\ninstallProgressExercisePicker=()=>{}; installExerciseDetailTabs=()=>{}; placeExerciseMetricStrip=()=>{}; finishExerciseDetail=()=>{}; renderEquipmentLegend=()=>{}; queueExerciseHistory=(_history,rows)=>captureHistory(rows); initializeExerciseProgressV2();',context);
    return {
        machine,metric, exerciseSelect,
        setMetric(value){metric.value=value;metric.dispatchEvent({type:"change"});},
        setMachine(value){machine.value=value;machine.dispatchEvent({type:"change"});},
        setContext(value){const button=byId.get("exercise-strength-context").children.find(b=>b.dataset.context===value);assert.ok(button);button.click();},
        context:()=>byId.get("exercise-strength-context")?.children.find(b=>b.attrs["aria-pressed"]==="true")?.dataset.context,
        chart:()=>chart,
        history:()=>historyRows,
        remount:()=>vm.runInContext("initializeExerciseProgressV2()",context),
        names:()=>machine.options.map(option=>option.value)
    };
}

test("All machines and all contexts are the shared initial selections on every metric",()=>{
    const app=setup();
    for(const metric of ["volume","strength","weight","volume"]){
        app.setMetric(metric);
        assert.equal(app.machine.value,"all");
        assert.equal(app.context(),"all");
        assert.ok(app.names().includes("__compare"));
        assert.ok(app.names().includes("__separate"));
        assert.equal(app.chart().records.length,metric==="weight"?2:3);
    }
});

test("Comparison and by-machine modes survive metric and context changes even when data disappears",()=>{
    const app=setup();
    for(const view of ["__compare","__separate"]){
        app.setMachine(view);
        app.setContext("standalone");
        for(const metric of ["volume","strength","weight","volume"]){
            app.setMetric(metric);
            assert.equal(app.machine.value,view);
            assert.equal(app.context(),"standalone");
            assert.equal(app.chart().normalize,view==="__compare");
            assert.ok(app.chart().groupNames.b, "Machine B stays a choice without matching standalone records");
            assert.equal(app.chart().records.some(r=>r.profileId==="b"),false);
            assert.equal(app.chart().records.length,metric==="weight"?1:2);
            assert.equal(app.history().length,app.chart().records.length);
        }
    }
});

test("Changing a graph or remounting cannot overwrite an individual machine or chosen context",()=>{
    const app=setup();
    app.setMachine("b");
    app.setContext("standalone");
    for(const metric of ["strength","volume","weight","strength"]){
        app.setMetric(metric);
        assert.equal(app.machine.value,"b");
        assert.equal(app.context(),"standalone");
        assert.equal(app.chart().records.length,0);
    }
    app.setContext("superset");
    for(const metric of ["strength","volume","weight"]){
        app.setMetric(metric);
        assert.equal(app.machine.value,"b");
        assert.equal(app.context(),"superset");
        assert.equal(app.chart().records.length,1);
        assert.equal(app.chart().records[0].profileId,"b");
    }
    app.remount();
    assert.equal(app.machine.value,"b");
    assert.equal(app.context(),"superset");
    app.exerciseSelect.value="barbell-curl";
    app.exerciseSelect.dispatchEvent({type:"change"});
    assert.equal(app.machine.value,"all");
    assert.equal(app.machine.label.hidden,true);
    assert.equal(app.context(),undefined);
});
