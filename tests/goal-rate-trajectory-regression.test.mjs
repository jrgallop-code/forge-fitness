import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const authority = readFileSync('js/nutrition/nutrition-authority-sync.js','utf8');
const source = readFileSync('js/progress/goal-trajectory-card.js','utf8');
test('Goals rate is independent of the preserved expenditure rate', () => {
  const body=authority.slice(authority.indexOf('function getAuthoritySignals()'),authority.indexOf('function setText'));
  const context={getCalculatedMaintenanceEstimate:()=>({weightRateLbPerWeek:1.07,liveMaintenanceCalories:2335}),getActiveNutritionPhase:()=>({currentCalories:2700}),getActivePhaseMetrics:()=>({actualRateLbPerWeek:1.01}),currentExpenditure:e=>e.liveMaintenanceCalories,positive:Number,finite:v=>v==null?null:Number(v)};
  vm.createContext(context);vm.runInContext(body+';result=getAuthoritySignals();',context);
  assert.equal(context.result.weightRate,1.01);
  assert.equal(context.result.expenditure,2335);
});
test('original target and updated forecast are independent paths with a dashed forecast', () => {
  const body=source.slice(source.indexOf('function goalEndMs'),source.indexOf('function projectedEndDate'));
  const context={Date,finite:v=>v==null?null:Number(v),dateValue:v=>new Date(v+'T12:00:00').getTime(),format:v=>v.toFixed(1)};
  vm.createContext(context);vm.runInContext(body,context);
  const data={startMs:context.dateValue("2026-09-17"),goal:{startWeight:160.1,currentWeight:170.4,selectedRateLbPerWeek:.5,projectionRateLbPerWeek:.48,goalWeight:175,status:'scheduled',projectionStartDate:"2026-12-22",estimatedDate:"2027-02-28"},points:[{date:"2026-12-21",weight:170.4}]};
  for(const range of ['all','1m','1w']) {
    const html=context.graph(data,range);
    const target=html.match(/<path d="([^"]+)" stroke="#f25265"/)[1];
    const forecast=html.match(/<path d="([^"]+)" stroke="#3979db" stroke-width="2.4" stroke-dasharray="6 4"/)[1];
    for(const path of [target,forecast]){
      assert.equal((path.match(/M/g)||[]).length,1);
      assert.equal((path.match(/L/g)||[]).length,1);
      assert.ok(!/NaN|Infinity/.test(path));
      const [start,end]=path.match(/[\d.]+,[\d.]+/g).map(p=>Number(p.split(',')[0]));assert.ok(end>start);
    }
    if(range==='all')assert.match(html,/<circle cx="344"/);
    else assert.doesNotMatch(html,/<circle/);
  }
  assert.match(source,/border-top:3px dashed #3979db/);
  assert.doesNotMatch(context.graph({...data,goal:{...data.goal,status:"wrong_direction",estimatedDate:null}},"all"),/stroke="#3979db"/);
});
