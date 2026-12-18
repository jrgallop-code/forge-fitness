// D1 implementation of the OAuth provider's KV interface. No production binding.
export function oauthStorage(db){
 const now=()=>Math.floor(Date.now()/1000);
 return {
 async get(key,options){const row=await db.prepare("SELECT value FROM oauth_storage WHERE key=? AND (expires IS NULL OR expires>?)").bind(key,now()).first();if(!row)return null;const type=typeof options==="string"?options:options?.type;if(type==="json")return JSON.parse(row.value);if(type==="arrayBuffer")return new TextEncoder().encode(row.value).buffer;if(type==="stream")return new Response(row.value).body;return row.value;},
 async put(key,value,options={}){if(typeof value!=="string")throw Error("Unsupported OAuth storage value");const expires=options.expiration??(options.expirationTtl?now()+options.expirationTtl:null);await db.prepare("INSERT INTO oauth_storage(key,value,expires,metadata) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,expires=excluded.expires,metadata=excluded.metadata").bind(key,value,expires,options.metadata===undefined?null:JSON.stringify(options.metadata)).run();},
 async delete(key){await db.prepare("DELETE FROM oauth_storage WHERE key=?").bind(key).run();},
 async list(options={}){const prefix=options.prefix||"",cursor=options.cursor||"",limit=Math.min(1000,Math.max(1,options.limit||1000));// OAuth provider keys are ASCII. An indexed prefix range avoids scanning unrelated grants.
const ascii=prefix.length>0&&/^[\x20-\x7e]+$/.test(prefix);
const upper=ascii?prefix.slice(0,-1)+String.fromCharCode(prefix.charCodeAt(prefix.length-1)+1):null;
const q=ascii?db.prepare("SELECT key,expires,metadata FROM oauth_storage WHERE key>=? AND key<? AND key>? AND (expires IS NULL OR expires>?) ORDER BY key LIMIT ?").bind(prefix,upper,cursor,now(),limit+1):db.prepare("SELECT key,expires,metadata FROM oauth_storage WHERE substr(key,1,length(?))=? AND key>? AND (expires IS NULL OR expires>?) ORDER BY key LIMIT ?").bind(prefix,prefix,cursor,now(),limit+1);
const result=await q.all();const {results}=result;if(result.meta)console.log(JSON.stringify({event:"connector_oauth_list_usage",rows_read:result.meta.rows_read,rows_written:result.meta.rows_written}));const keys=results.slice(0,limit).map(r=>({name:r.key,...(r.expires===null?{}:{expiration:r.expires}),...(r.metadata===null?{}:{metadata:JSON.parse(r.metadata)})}));return {keys,list_complete:results.length<=limit,cursor:results.length>limit?keys.at(-1).name:""};},
 async getWithMetadata(key,options){const row=await db.prepare("SELECT value,metadata FROM oauth_storage WHERE key=? AND (expires IS NULL OR expires>?)").bind(key,now()).first();if(!row)return {value:null,metadata:null};return {value:(typeof options==="string"?options:options?.type)==="json"?JSON.parse(row.value):row.value,metadata:row.metadata===null?null:JSON.parse(row.metadata)};}
 };
}

