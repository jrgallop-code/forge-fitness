/* Lossless, transparent capacity recovery. Keep the same storage keys and the
 * same JSON presented to app, backups and sync. Never delete a user's data. */
(function () {
    'use strict';
    if (window.__levelUpStorageCapacity) return;
    const MAGIC = 'LEVELUP:LZW15:1:';
    const LIMIT = 32768;
    const MIN_LENGTH = 4096;
    const KEYS = new Set([
        'forge_workout_sessions', 'forge_workout_plans', 'level_up_active_workout',
        'level_up_circuit_sessions_v1', 'forge_custom_exercises', 'forge_weight_entries',
        'level_up_food_log_v1', 'level_up_food_log_complete_days_v1', 'level_up_custom_foods_v1',
        'level_up_saved_meals_v1', 'level_up_nutrition_habits', 'level_up_nutrition_phases',
        'level_up_nutrition_plan', 'level_up_body_measurements', 'level_up_sleep_entries',
        'level_up_water_entries', 'level_up_training_badges_v1', 'level_up_lifting_goals_v1',
        'level_up_instagram_videos_v1'
    ]);
    const encoder = new TextEncoder();
    const decoder = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true});
    function toBase64(bytes) {
        let out = '';
        for (let i=0; i<bytes.length; i+=8192) out += String.fromCharCode(...bytes.subarray(i,i+8192));
        return btoa(out);
    }
    function compress(value) {
        const input = encoder.encode(value);
        if (!input.length) return value;
        const output = new Uint8Array(input.length * 2);
        const dict = new Map(); let next=256, prefix=input[0], pos=0;
        const emit = code => { output[pos++]=code >>> 8; output[pos++]=code & 255; };
        for (let i=1; i<input.length; i++) {
            const byte=input[i], key=prefix*256+byte;
            const found=dict.get(key);
            if (found !== undefined) { prefix=found; continue; }
            emit(prefix);
            if (next < LIMIT) dict.set(key,next++);
            prefix=byte;
        }
        emit(prefix);
        // ASCII envelope works consistently with both UTF-8 and UTF-16 quota accounting.
        return MAGIC + input.length + ':' + toBase64(output.subarray(0,pos));
    }
    function decompress(value) {
        if (!value.startsWith(MAGIC)) return value;
        const sep=value.indexOf(':',MAGIC.length);
        if (sep<0) throw Error('Invalid compressed storage header');
        const length=Number(value.slice(MAGIC.length,sep));
        if (!Number.isSafeInteger(length)||length<1||length>100*1024*1024) throw Error('Invalid compressed storage size');
        const bytes=atob(value.slice(sep+1));
        if (!bytes.length||bytes.length%2) throw Error('Invalid compressed storage payload');
        const output=new Uint8Array(length), parents=new Uint16Array(LIMIT), tails=new Uint8Array(LIMIT), stack=new Uint8Array(LIMIT);
        let next=256, pos=0;
        const read=i=>bytes.charCodeAt(i)*256+bytes.charCodeAt(i+1);
        let previous=read(0);
        if(previous>=256) throw Error('Invalid initial dictionary code');
        let first=previous; output[pos++]=first;
        for(let i=2;i<bytes.length;i+=2){
            const incoming=read(i); let code=incoming, top=0;
            if(code===next && next<LIMIT){stack[top++]=first;code=previous;}
            else if(code>=next)throw Error('Invalid compressed dictionary code');
            while(code>=256){if(code>=next||top>=LIMIT)throw Error('Invalid dictionary chain');stack[top++]=tails[code];code=parents[code];}
            first=code; stack[top++]=first;
            if(pos+top>length)throw Error('Compressed storage size mismatch');
            while(top)output[pos++]=stack[--top];
            if(next<LIMIT){parents[next]=previous;tails[next]=first;next++;}
            previous=incoming;
        }
        if(pos!==length)throw Error('Compressed storage length mismatch');
        return decoder.decode(output);
    }
    function encodeIfUseful(value, minLength=MIN_LENGTH) {
        if(value.length<minLength || value.startsWith(MAGIC)) return value;
        const compressed=compress(value);
        // Never transform data unless a complete lossless round-trip succeeds.
        if(compressed.length>=value.length-256 || compressed.length>value.length*0.9) return value;
        return decompress(compressed)===value ? compressed : value;
    }
    const proto=Storage.prototype, rawGet=proto.getItem, rawSet=proto.setItem;
    const cache=new Map();
    function decodeCached(key, raw) {
        if(raw===null || !raw.startsWith(MAGIC)){cache.delete(key);return raw;}
        const entry=cache.get(key);
        if(entry?.raw===raw)return entry.value;
        const value=decompress(raw); cache.set(key,{raw,value}); return value;
    }
    let compacting=false;
    function compactNow() {
        if(compacting)return {saved:0,keys:0};
        compacting=true;let saved=0, count=0;
        try {
            const candidates=[];
            for(const key of KEYS){ const raw=rawGet.call(localStorage,key); if(raw && !raw.startsWith(MAGIC) && raw.length>=MIN_LENGTH)candidates.push([key,raw]); }
            candidates.sort((a,b)=>b[1].length-a[1].length);
            for(const [key,raw] of candidates){
                try{
                    const packed=encodeIfUseful(raw);
                    if(packed===raw || rawGet.call(localStorage,key)!==raw)continue;
                    // Replacing the same key atomically frees space, with no remove step.
                    rawSet.call(localStorage,key,packed);
                    if(rawGet.call(localStorage,key)!==packed)throw Error('Storage compaction verification failed');
                    cache.set(key,{raw:packed,value:raw}); saved+=raw.length-packed.length;count++;
                }catch(error){console.warn('Storage compaction skipped a record:',key,error?.name||'Error');}
            }
        }finally{compacting=false;}
        return {saved,keys:count};
    }
    function quotaError(error){return error?.name==='QuotaExceededError'||error?.code===22||error?.code===1014||/quota/i.test(String(error?.message||''));}
    // Patch the prototype, never assign methods to a Storage instance: Safari
    // interprets instance assignment as a persistent named data property.
    proto.getItem=function(key){
        const raw=rawGet.apply(this,arguments);
        return this===localStorage && KEYS.has(String(key)) ? decodeCached(String(key),raw) : raw;
    };
    proto.setItem=function(key,value){
        if(this!==localStorage)return rawSet.apply(this,arguments);
        const name=String(key), logical=String(value);
        let packed=logical;
        if(KEYS.has(name)){
            try{packed=encodeIfUseful(logical);}catch(error){console.warn('Storage compression unavailable:',name,error?.name||'Error');}
        }
        try{rawSet.call(this,name,packed);}
        catch(error){if(!quotaError(error))throw error; compactNow(); rawSet.call(this,name,packed);}
        if(KEYS.has(name)){
            if(packed!==logical)cache.set(name,{raw:packed,value:logical});else cache.delete(name);
        }
    };
    window.__levelUpStorageCapacity={compactNow,compress,decompress,encodeIfUseful,managedKeys:[...KEYS]};
    // Run before app modules, so history can be read and saved even on a full device.
    try{compactNow();}catch(error){console.warn('Initial storage capacity recovery unavailable',error?.name||'Error');}
})();
