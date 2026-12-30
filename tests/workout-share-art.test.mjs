import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {workoutCalendar,packExercisePages,containedRect,drawContained,drawWorkoutShareArt,SHARE_IMAGE_SIZE,shareCardModels,drawBrandMark,shareFormat,drawShareExport} from "../js/workouts/workout-share-art.js";
const read=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("monthly calendar uses local training dates, deduplicates IDs, counts multiple sessions per date, and respects month boundaries",()=>{
 const current={id:"a",date:"2026-12-30",completedAt:"2026-12-31T04:00:00Z"};
 const c=workoutCalendar(current,[current,{id:"b",date:"2026-12-30",completedAt:"2026-12-30T01:00:00Z"},{id:"c",date:"2026-12-02",completedAt:"2026-12-02T15:00:00Z"},{id:"d",date:"2027-01-01",completedAt:"2027-01-01T15:00:00Z"},{id:"draft",date:"2026-12-01"}]);
 assert.equal(c.total,3);assert.equal(c.cells.length,42);assert.equal(c.cells[0],null);assert.equal(c.cells[1],null);
 assert.equal(c.cells.find(x=>x?.day===30).count,2);assert.equal(c.cells.find(x=>x?.day===30).current,true);
 assert.equal(c.cells.find(x=>x?.day===2).count,1);assert.equal(c.cells.find(x=>x?.day===1).count,0);
 const leap=workoutCalendar({id:"leap",date:"2028-02-29",completedAt:"2028-03-01T00:00:00Z"});
 assert.equal(leap.cells.filter(Boolean).length,29);
});
test("all exercises and set detail survive pagination without exceeding square card body",()=>{
 const rows=Array.from({length:9},(_,i)=>({name:"Exercise "+i,sets:17,lines:Array.from({length:i+8},(_,j)=>"Load "+i+"/"+j),prLabels:["Rep PR"],prDetails:["Previous 8 → 9"]}));
 const pages=packExercisePages(rows);assert.ok(pages.length>3);
 assert.ok(pages.every(p=>p.reduce((sum,row)=>sum+row.height,0)<=690));
 const actual=pages.flat().flatMap(row=>row.lines.map(x=>x.text));
 const expected=rows.flatMap(r=>[r.prLabels.join(" · "),...r.lines,...r.prDetails]);
 assert.deepEqual(actual,expected);
 assert.equal(shareCardModels(rows).filter(c=>c.kind==="exercises").length,pages.length);
 assert.ok(shareCardModels([]).some(c=>c.kind==="calendar"));
});
test("containment keeps portrait muscles, logos and landscape artwork proportionate",()=>{
 for(const [w,h] of [[960,1920],[1254,1254],[420,350],[1920,960]]) {
  const r=containedRect(w,h,25,50,300,500);
  assert.ok(Math.abs(r.width/r.height-w/h)<1e-9);
  assert.ok(r.x>=25-1e-9&&r.y>=50-1e-9&&r.x+r.width<=325+1e-9&&r.y+r.height<=550+1e-9);
 }
 const calls=[];const ctx={drawImage:(...a)=>calls.push(a)};
 assert.equal(drawContained(ctx,{naturalWidth:960,naturalHeight:1920},0,0,240,510),true);
 assert.deepEqual(calls[0].slice(1),[0,15,240,480]);
});
test("all card renderers draw within a fixed square canvas",()=>{
 assert.equal(SHARE_IMAGE_SIZE,1080);
 const draws=[],ctx={save(){},restore(){},clip(){},clearRect(){},fillRect(){},beginPath(){},roundRect(){},fill(){},stroke(){},moveTo(){},lineTo(){},measureText(s){return {width:s.length*19};},fillText(s,x,y){draws.push({s,x,y});},drawImage(){}};
 const rows=[{name:"A long test exercise name",sets:3,lines:["100 lb × 8 reps","80 lb × 10 reps"],prLabels:["Rep PR"],prDetails:["8 → 10"]}];
 const data={dayName:"Full body",calendar:workoutCalendar({date:"2026-12-30"}),workoutNumber:5,stats:{workingSets:12,totalReps:60,exerciseCount:4},duration:"42 min",volume:"5,400 lb",trained:["Back"],muscleRows:[{muscle:"Back",sets:"3"}],prCount:1,wins:[{type:"Rep PR",title:"Lat pulldown",value:"10 reps"}],topSets:[{name:"Row",load:"100 lb × 10 reps",e1rm:"133 lb e1RM"}],profileName:"John"};
 const p={bg:"#fff",text:"#111",muted:"#666",accent:"#175bb5",onAccent:"#fff",line:"#ddd"};
 for(const card of shareCardModels(rows)){
  draws.length=0;drawWorkoutShareArt(ctx,card,data,p,{logo:{width:1254,height:1254},hero:{width:420,height:350},front:{width:960,height:1920},back:{width:960,height:1920}});
  assert.ok(draws.length>1);assert.ok(draws.every(d=>d.x>=0&&d.x<=1080&&d.y>=0&&d.y<=1080),card.kind);
  assert.ok(draws.some(d=>d.s==="LEVEL UP"));
 }
});
test("share and save use the preview bitmap and explicit format, with cache registration",()=>{
 const recap=read("js/workouts/workout-complete-recap.js"),css=read("css/workout-complete-recap.css"),sw=read("service-worker.js");
 assert.match(recap,/width="\$\{SHARE_IMAGE_SIZE\}" height="\$\{SHARE_IMAGE_SIZE\}"/);
 assert.match(recap,/const preview=await paintPreview\(overlay,data,index\)/);
 assert.match(recap,/drawShareExport\(ctx,preview,format,getSharePalette/);
 assert.match(recap,/createShareImage\(payload,index,overlay,format\)/);
 assert.match(recap,/action==="instagram"\?"story":"square"/);
 assert.doesNotMatch(recap,/data-recap-format|payload\.shareFormat/);
 assert.match(recap,/canvas\.toBlob\(/);
 assert.match(recap,/activeSlideIndex\(carousel,\[\.\.\.carousel\.children\]\)/);
 assert.doesNotMatch(recap,/canvas\.height=1350|ctx\.drawImage\(front/);
 assert.match(css,/aspect-ratio:1 \/ 1/);assert.match(css,/object-fit:contain/);
 assert.match(sw,/workout-share-art\.js\?v=2/);
});

test("brand icon clips its dark exterior and preserves logo proportions",()=>{
 const calls=[],ctx={save(){calls.push("save");},restore(){calls.push("restore");},beginPath(){},roundRect(...args){calls.push(args);},clip(){calls.push("clip");},drawImage(...args){calls.push(args);}};
 const logo={naturalWidth:1254,naturalHeight:1254};
 assert.equal(drawBrandMark(ctx,logo,64,981,60),true);
 assert.deepEqual(calls[1],[64,981,60,60,60*.29]);
 assert.equal(calls[2],"clip");
 assert.equal(calls[3][3],calls[3][4]); // square source
 assert.ok(calls[3][1]>0&&calls[3][2]>0); // removes opaque rim
 assert.deepEqual(calls[3].slice(5),[64,981,60,60]);
 assert.equal(calls.at(-1),"restore");
});
test("all export dimensions and safe bounds match intended Instagram placement",()=>{
 const expected={feed:[1080,1350],story:[1080,1920],square:[1080,1080]};
 for(const [format,[width,height]] of Object.entries(expected)){
  const draws=[],fills=[],ctx={clearRect(){},fillRect(...args){fills.push(args);},drawImage(...args){draws.push(args);}};
  assert.deepEqual([shareFormat(format).width,shareFormat(format).height],[width,height]);
  assert.equal(drawShareExport(ctx,{width:1080,height:1080},format,{bg:"#fff"}),true);
  assert.deepEqual(fills,[[0,0,width,height]]);
  const [x,y,w,h]=draws[0].slice(1);
  assert.equal(w,h); // no distortion
  assert.equal(x+w/2,width/2);assert.equal(y+h/2,height/2);
  assert.ok(x>=0&&x+w<=width&&y>=0&&y+h<=height);
  if(format==="feed")assert.ok(y>=(height-width)/2&&y+h<=(height+width)/2); // safe centered square crop
  if(format==="story")assert.ok(y>=250&&y+h<=height-250); // protect native story chrome
 }
});
