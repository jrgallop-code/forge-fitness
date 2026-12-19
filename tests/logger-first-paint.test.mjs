import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('progression initialises all visible cards once, and single-card updates stay isolated',()=>{
 const src=read('js/workouts/progression-prompt-v2.js');
 const fragment=src.slice(src.indexOf('const initialized = new WeakSet()'),src.indexOf('function queueRefresh(')).replace('export function','function');
 const calls=[];let sorts=0;
 const render=vm.runInNewContext(fragment+'\nrenderProgressionPrompts',{renderCard:(card,history)=>calls.push([card,history]),prepareHistory:()=>({sort:++sorts})});
 const cards=[{}, {}, {}];
 const logger={isConnected:true,dataset:{},querySelectorAll:()=>cards};
 render(logger,{initialOnly:true}); assert.equal(calls.length,3); assert.equal(sorts,1);
 render(logger,{initialOnly:true}); assert.equal(calls.length,3); assert.equal(sorts,1);
 render(logger,{card:cards[1]}); assert.equal(calls.length,4); assert.equal(calls.at(-1)[0],cards[1]); assert.equal(sorts,2);
});
test('thumbnail opens the existing guide, and video starts without deferred mutation handling',()=>{
 const compact=read('js/workouts/workout-logger-compact.js');
 assert.match(compact,/button\.innerHTML = exerciseThumbnail\(exercise\)/);
 assert.match(compact,/levelup:open-exercise-guide/);
 assert.match(compact,/renderProgressionPrompts\(logger, \{initialOnly:true\}\)/);
 const video=read('js/workouts/exercise-guide-videos.js');
 assert.ok(video.indexOf('video.muted = true')<video.indexOf('video.src = config.src'));
 assert.match(video,/screens\.forEach\(enhanceGuide\)/);
 assert.match(video,/video\.poster = poster/);
 assert.match(read('index.html'),/rel="preconnect" href="https:\/\/media\.leveluphypertrophy\.com"/);
});