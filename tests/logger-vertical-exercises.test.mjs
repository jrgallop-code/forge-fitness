import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('active logger starts collapsed, toggles cards, and advances only after all planned sets',()=>{
 const source=read('js/workouts/workout-logger-compact.js');
 const start=source.indexOf('let expansionSessionId');
 const end=source.indexOf('function createEffortGuide()',start);
 const makeButton=()=>{const count={textContent:''};return {className:'',attributes:{},querySelector:()=>count,getAttribute(k){return this.attributes[k]??null},setAttribute(k,v){this.attributes[k]=v},focus(){this.focused=true},closest:()=>null};};
 const setup=vm.runInNewContext(source.slice(start,end)+'\nsetupExerciseList',{document:{createElement:makeButton},CustomEvent:class {constructor(type){this.type=type;}}});
 const makeCard=i=>{
  const classes=new Set(), completed=[false,false,false];const rows=completed.map((_,j)=>({classList:{contains:k=>k==='completed'&&completed[j]}}));
  let button=null;const header={querySelector:()=>button,appendChild(node){button=node},closest:()=>card};
  const card={hidden:i>0,dataset:{exerciseIndex:String(i),exerciseId:'exercise-'+i,trackingType:'reps'},completed,rows,header,
    classList:{contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)},
    querySelector(sel){if(sel.includes('compact-exercise-header'))return header;if(sel==='.logger-exercise-collapse-toggle')return button;if(sel==='h4')return {textContent:'Exercise '+i};return null},
    querySelectorAll:()=>rows,getBoundingClientRect:()=>({top:120+400*i})};return card;
 };
 const cards=[makeCard(0),makeCard(1),makeCard(2)];let currentCards=cards;
 const listeners={};const mode={scrollTop:0,getBoundingClientRect:()=>({top:0})};
 let removed=0,dispatched=0,cancelled=0;
 const container={dataset:{},querySelectorAll:()=>currentCards,querySelector:()=>({remove:()=>removed++}),addEventListener:(type,fn)=>{listeners[type]=fn;}};
 const logger={dataset:{},__levelUpSession:{id:'test-session',currentExerciseIndex:0},querySelector:s=>s==='#session-exercises'?container:{getBoundingClientRect:()=>({height:80})},closest:()=>mode,dispatchEvent:()=>dispatched++,__levelUpCancelSetScrollRestore:()=>cancelled++};
 setup(logger);
 assert.equal(logger.dataset.exerciseLayout,'scroll');
 assert.ok(cards.every(c=>!c.hidden&&c.dataset.exerciseCollapsed==='true'));
 assert.equal(mode.scrollTop,0);
 // Open the first exercise by tapping its header.
 listeners.click({target:{closest:sel=>sel.includes('compact-exercise-header')?cards[0].header:null}});
 assert.equal(cards[0].dataset.exerciseCollapsed,'false');
 assert.equal(cards[1].dataset.exerciseCollapsed,'true');
 cards[0].completed[0]=true;
 logger.__levelUpAdvanceExercise(cards[0]);
 assert.equal(cards[0].dataset.exerciseCollapsed,'false');
 assert.equal(cards[0].querySelector('.logger-exercise-collapse-toggle').querySelector().textContent,'1/3');
 cards[0].completed.fill(true);
 logger.__levelUpAdvanceExercise(cards[0]);
 assert.equal(cards[0].dataset.exerciseCollapsed,'true');
 assert.equal(cards[1].dataset.exerciseCollapsed,'false');
 assert.ok(cards[1].classList.contains('active-exercise-card'));
 assert.ok(cards[1].querySelector('.logger-exercise-collapse-toggle').focused);
 assert.equal(mode.scrollTop,428);
 assert.equal(dispatched,1);
 // A rerender keeps current expansion; a new session resets it.
 currentCards=[makeCard(0),makeCard(1),makeCard(2)];
 setup(logger);
 assert.equal(currentCards[1].dataset.exerciseCollapsed,'false');
 logger.__levelUpShowExercise(2);
 assert.equal(currentCards[2].dataset.exerciseCollapsed,'false');
 assert.ok(currentCards.every(c=>!c.hidden));
 logger.__levelUpSession={id:'new-session',currentExerciseIndex:0};
 currentCards=[makeCard(0),makeCard(1),makeCard(2)];setup(logger);
 assert.ok(currentCards.every(c=>c.dataset.exerciseCollapsed==='true'));
 assert.ok(cancelled>=2);
});

test('collapsed cards hide only their body and leave the completion hook after validated set logging',()=>{
 const css=read('css/logger-swipe-navigation.css');
 assert.match(css,/data-exercise-collapsed="true"\] > :not\(\.compact-exercise-header,\.cardio-session-action-header\)/);
 const core=read('js/workouts/workout-session.js');
 assert.match(core,/row\.classList\.contains\('completed'\)\) logger\.__levelUpAdvanceExercise/);
 assert.match(core,/__levelUpCancelSetScrollRestore = cancel/);
});

test('iOS entrypoint uses one vertical navigation path and retains existing workout actions',()=>{
 const html=read('index.html');
 assert.doesNotMatch(html,/src="js\/workouts\/logger-swipe-navigation\.js/);
 assert.match(html,/workout-logger-compact\.js\?v=vertical-exercises-1/);
 assert.match(read('js/workouts/superset-runtime.js'),/logger\.__levelUpShowExercise\(targetPosition\)/);
 assert.match(read('js/workouts/session-exercise-actions.js'),/completion\.insertAdjacentElement\('beforebegin', button\)/);
 assert.match(read('js/workouts/logger-compact-header.js'),/logger\.querySelector\("#save-session-btn"\)\?\.click\(\)/);
 assert.match(read('js/workouts/workout-session.js'),/anchorOffset/);
});

test('workout headers use compact full titles, consistent thumbnails and a separate expanded action row',()=>{
 const css=read('css/logger-swipe-navigation.css');
 assert.match(css,/grid-template-areas: "thumb title disclosure" "thumb actions actions"/);
 assert.match(css,/grid-template-areas: "thumb title actions disclosure"/);
 assert.match(css,/font-size: 16px !important;/);
 assert.match(css,/-webkit-line-clamp: unset !important;/);
 assert.match(css,/padding-inline: 0 !important;/);
 assert.match(css,/grid-template-columns: 34px minmax\(0,1fr\) minmax\(52px,76px\)/);
});

test('strength overflow remains anchored with rest timer beside it, without reparenting controls',()=>{
 const css=read('css/logger-swipe-navigation.css');
 assert.match(css,/grid-template-areas: "thumb title menu disclosure"/);
 assert.match(css,/grid-template-areas: "thumb title timer menu disclosure"/);
 assert.match(css,/grid-template-areas: "thumb title timer menu disclosure" "\. machine machine machine machine"/);
 assert.match(css,/display: contents !important;/);
 assert.match(css,/grid-area: menu;/);
 assert.match(css,/grid-area: timer;/);
 assert.match(css,/grid-area: machine;/);
});
