import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { BACKUP_UPLOAD_JOURNAL_KEY, backupAccountId, backupFingerprint, prepareBackupUpload, verifyPendingBackup, forgetBackupUpload, invalidateBackupUploadJournal } from "../js/account/backup-upload-journal.js";

const source = fs.readFileSync("js/account/cloud-background-sync.js","utf8");
const sessionKey = "level_up_cloud_session", accountKey = "level_up_cloud_account", stateKey = "level_up_cloud_auto_backup_state", syncKey = "level_up_cloud_last_sync";
function storageStub() {
    const map = new Map();
    return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
}
const read=(storage,key)=>JSON.parse(storage.getItem(key)||"null");
function snapshot(weights, exportedAt="2026-12-29T12:00:00.000Z") {
    const data={forge_weight_entries:weights.map((v,i)=>({date:"2026-12-"+String(i+1).padStart(2,"0"),weight:v})),forge_workout_sessions:[{id:"workout-1"}]};
    const keys=Object.keys(data).sort();
    return {app:"level-up",formatVersion:6,exportedAt,storageMode:"complete-local-storage-plus-providers",storageKeyCount:keys.length,coverage:{localStorage:{mode:"all-current-keys",keyCount:keys.length,keys}},summary:{savedSections:keys.length},data,externalData:{}};
}
async function setup(){
    const storage=storageStub();
    storage.setItem(sessionKey,JSON.stringify({token:"session"}));
    storage.setItem(accountKey,JSON.stringify({id:"member-A"}));
    const b=snapshot([160]);
    const fp=await backupFingerprint(b);
    storage.setItem(stateKey,JSON.stringify({version:1,fingerprint:fp,status:"synced",completedAt:"2026-12-29T11:00:00Z"}));
    storage.setItem(syncKey,JSON.stringify({version:1,direction:"automatic-upload",completedAt:"2026-12-29T11:00:00Z"}));
    const cloud={version:1,backup:b,updatedAt:"2026-12-29T11:00:00Z",puts:0,loseAck:false};
    return {storage,cloud};
}
function runtime(storage,cloud,getSnapshot){
    const script=source.replace(/^import\s[\s\S]*?;\n/gm,"").replace("initializeCloudBackgroundSync();\ninstallStorageBackupTriggers();","");
    const runtime=vm.createContext({
        localStorage:storage,Date,URLSearchParams,crypto,TextEncoder,structuredClone,CustomEvent,
        navigator:{onLine:true},
        document:{visibilityState:"visible",documentElement:{dataset:{}},querySelector:()=>null},
        window:{location:{search:""},setTimeout:()=>1,clearTimeout:()=>{},dispatchEvent:()=>{}},
        console:{warn:()=>{},info:()=>{}},
        createBackupSnapshot:async()=>structuredClone(getSnapshot()),
        verifyBackupSnapshot:b=>assert.equal(b.app,"level-up"),
        BACKUP_UPLOAD_JOURNAL_KEY,backupFingerprint,
        backupAccountId:()=>backupAccountId(storage),
        prepareBackupUpload:o=>prepareBackupUpload(o,storage),
        verifyPendingBackup:o=>verifyPendingBackup(o,storage),
        forgetBackupUpload:o=>forgetBackupUpload(o,storage),
        mockApi:async (path,{method="GET",body}={})=>{
            if(path==="/v1/backup/meta")return {backup:{version:cloud.version,updated_at:cloud.updatedAt}};
            if(path==="/v1/backup"&&method==="GET")return {version:cloud.version,backup:structuredClone(cloud.backup),updatedAt:cloud.updatedAt};
            assert.equal(method,"PUT");
            assert.equal(body.expectedVersion,cloud.version);
            const receipts=read(storage,BACKUP_UPLOAD_JOURNAL_KEY);
            assert.ok(receipts.some(a=>a.id===body.backup.uploadAttemptId&&a.nextVersion===cloud.version+1),"persist receipt before network write");
            cloud.backup=structuredClone(body.backup);
            cloud.version++;cloud.puts++;
            cloud.updatedAt="2026-12-29T12:01:00Z";
            if(cloud.loseAck){cloud.loseAck=false;throw new Error("Connection lost after committed write");}
            return {version:cloud.version,updatedAt:cloud.updatedAt};
        }
    });
    vm.runInContext(script+"\napi=mockApi;",runtime);
    return ()=>vm.runInContext("runAutomaticBackup()",runtime);
}
test("lost acknowledgement, relaunch and new weigh-in recover own upload and resume at newest cloud version",async()=>{
    const {storage,cloud}=await setup();
    cloud.loseAck=true;
    await runtime(storage,cloud,()=>snapshot([160,161]))();
    assert.equal(cloud.version,2);
    assert.equal(read(storage,stateKey).version,1);
    assert.equal(read(storage,stateKey).status,"retry-pending");
    assert.equal(read(storage,BACKUP_UPLOAD_JOURNAL_KEY).length,1);
    // Fresh client runtime, same physical device storage, extra offline log.
    await runtime(storage,cloud,()=>snapshot([160,161,162]))();
    assert.equal(cloud.version,3);
    assert.equal(cloud.puts,2);
    assert.equal(cloud.backup.data.forge_weight_entries.length,3);
    assert.equal(read(storage,stateKey).version,3);
    assert.equal(read(storage,stateKey).status,"synced");
    assert.equal(storage.getItem(BACKUP_UPLOAD_JOURNAL_KEY),null);
});

test("lost acknowledgement with no further change adopts version without a duplicate upload",async()=>{
    const {storage,cloud}=await setup();
    cloud.loseAck=true;
    await runtime(storage,cloud,()=>snapshot([160,161]))();
    await runtime(storage,cloud,()=>snapshot([160,161],"2026-12-29T12:10:00Z"))();
    assert.equal(cloud.version,2);
    assert.equal(cloud.puts,1);
    assert.equal(read(storage,stateKey).version,2);
    assert.equal(read(storage,stateKey).status,"synced");
    assert.equal(storage.getItem(BACKUP_UPLOAD_JOURNAL_KEY),null);
});

test("a genuinely newer cloud copy from another device remains protected",async()=>{
    const {storage,cloud}=await setup();
    const lost=snapshot([160,161]), fp=await backupFingerprint(lost);
    prepareBackupUpload({backup:lost,expectedVersion:1,accountId:"member-A",fingerprint:fp},storage);
    const other=snapshot([160,170]);other.uploadAttemptId="other-device-upload";cloud.backup=other;cloud.version=2;
    await runtime(storage,cloud,()=>snapshot([160,161,162]))();
    assert.equal(cloud.puts,0);
    assert.equal(read(storage,stateKey).status,"newer-cloud-backup");
    assert.equal(cloud.backup.data.forge_weight_entries[1].weight,170);
});

test("receipt requires exact account, expected version, identifier AND snapshot fingerprint",async()=>{
    const storage=storageStub(), backup=snapshot([160,161]);
    const fp=await backupFingerprint(backup);
    const a=prepareBackupUpload({backup,expectedVersion:8,accountId:"member-A",fingerprint:fp},storage);
    const saved={backup,version:9};
    assert.equal(await backupFingerprint(backup),fp,"upload ID is not content");
    assert.equal(verifyPendingBackup({saved,accountId:"member-A",fingerprint:fp},storage).id,a.id);
    assert.equal(verifyPendingBackup({saved,accountId:"member-B",fingerprint:fp},storage),null);
    assert.equal(verifyPendingBackup({saved:{...saved,version:10},accountId:"member-A",fingerprint:fp},storage),null);
    assert.equal(verifyPendingBackup({saved,accountId:"member-A",fingerprint:"0".repeat(64)},storage),null);
    assert.equal(verifyPendingBackup({saved:{...saved,backup:{...backup,uploadAttemptId:"different"}},accountId:"member-A",fingerprint:fp},storage),null);
    invalidateBackupUploadJournal(storage);
    assert.equal(verifyPendingBackup({saved,accountId:"member-A",fingerprint:fp},storage),null);
});

test("receipt is private bookkeeping and restores invalidate it",()=>{
    const manager=fs.readFileSync("js/core/backup-manager.js","utf8");
    const ui=fs.readFileSync("js/more/account-cloud-ui.js","utf8");
    const login=fs.readFileSync("js/account/first-launch-login.js","utf8");
    assert.match(manager,/INVALID_STORAGE_KEYS = new Set\(\[[\s\S]*BACKUP_UPLOAD_JOURNAL_KEY/);
    assert.match(manager,/invalidateBackupUploadJournal\(\);\s*Object\.keys\(backup\.data\)/);
    assert.match(source,/NON_TRIGGER_KEYS = new Set\(\[[^\n]*BACKUP_UPLOAD_JOURNAL_KEY/);
    assert.match(ui,/prepareBackupUpload\([\s\S]*method: "PUT"/);
    assert.doesNotMatch(login,/await uploadPreservedLocalData/);
    assert.match(source,/prepareBackupUpload\([\s\S]*method: "PUT"/);
    assert.match(source,/document.getElementById\?\.\("level-up-login-gate"\)/);
});

test("write-ahead receipt failure must prevent the request",async()=>{
    const backup=snapshot([160,161]), fingerprint=await backupFingerprint(backup);
    const storage={getItem:()=>null,setItem:()=>{throw new Error("disk full")}};
    assert.throws(()=>prepareBackupUpload({backup,expectedVersion:1,accountId:"member-A",fingerprint},storage),/disk full/);
    assert.equal(backup.uploadAttemptId,undefined);
});

test("recognizing an interrupted own upload does not bypass the history reduction guard",async()=>{
    const {storage,cloud}=await setup();
    const prior=snapshot(Array.from({length:12},(_,i)=>160+i));
    const fingerprint=await backupFingerprint(prior);
    prepareBackupUpload({backup:prior,expectedVersion:1,accountId:"member-A",fingerprint},storage);
    cloud.backup=prior;cloud.version=2;
    await runtime(storage,cloud,()=>snapshot([160]))();
    assert.equal(cloud.puts,0);
    assert.equal(cloud.version,2);
    assert.equal(read(storage,stateKey).status,"safety-blocked");
    assert.equal(cloud.backup.data.forge_weight_entries.length,12);
});

