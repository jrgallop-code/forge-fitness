import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {oauthStorage} from './oauth-storage.js';import {readFileSync} from 'node:fs';
const raw=new DatabaseSync(':memory:');raw.exec(readFileSync('staging-schema.sql','utf8'));
const db={prepare:s=>({bind:(...v)=>({first:async()=>raw.prepare(s).get(...v),run:async()=>raw.prepare(s).run(...v),all:async()=>({results:raw.prepare(s).all(...v)})})})};
const kv=oauthStorage(db);await kv.put('a:1','{"a":1}',{metadata:{x:2}});await kv.put('a:2','two');await kv.put('b:1','three');await kv.put('a:expired','old',{expiration:1});
assert.deepEqual(await kv.get('a:1','json'),{a:1});assert.equal(await kv.get('a:expired'),null);assert.deepEqual(await kv.getWithMetadata('a:1','json'),{value:{a:1},metadata:{x:2}});
const first=await kv.list({prefix:'a:',limit:1});assert.equal(first.list_complete,false);assert.equal(first.keys[0].name,'a:1');assert.deepEqual((await kv.list({prefix:'a:',cursor:first.cursor})).keys.map(k=>k.name),['a:2']);await kv.delete('a:1');assert.equal(await kv.get('a:1'),null);
console.log('D1 OAuth adapter passed');
