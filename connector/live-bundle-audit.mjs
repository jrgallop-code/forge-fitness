// Read-only comparison of the currently active connector. No raw source, credentials,
// bindings, account data, or bearer tokens are printed or saved as artifacts.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const a=process.env.CLOUDFLARE_ACCOUNT_ID,t=process.env.CLOUDFLARE_API_TOKEN;
assert(a&&t,'Missing Cloudflare audit authorization');
const root='https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(a)+'/workers/';
const worker='level-up-connect-staging';
async function get(path){
 const r=await fetch(root+path,{headers:{Authorization:'Bearer '+t}});
 if(!r.ok)throw Error('Cloudflare metadata request failed: '+r.status);
 const x=await r.json();if(!x.success)throw Error('Cloudflare metadata request unsuccessful');return x.result;
}
const versions=(await get('scripts/'+worker+'/deployments')).deployments[0].versions;
assert(versions.length===1&&versions[0].percentage===100,'Expected single active version');
const id=versions[0].version_id;
assert(/^[0-9a-f-]{36}$/.test(id),'Unexpected version identifier');
const active=await get('workers/'+worker+'/versions/'+id+'?include=modules');
assert(active.modules?.length===1&&active.modules[0].content_base64,'Unexpected active module layout');
const source=Buffer.from(active.modules[0].content_base64,'base64').toString('utf8');
const count=re=>[...source.matchAll(re)].length;
const checks={
 activeVersion:id,bundleSha256:createHash('sha256').update(source).digest('hex'),
 verifiedUserFunctions:count(/(?:async\s+)?function verifiedUser\s*\(/g),
 summaryFunctions:count(/(?:async\s+)?function getSummary\s*\(/g),
 publishedResponseFunctions:count(/function publishedMetricResponse\s*\(/g),
 backupPathReferences:count(/["']\/v1\/backup["']/g),
 accountPathReferences:count(/["']\/v1\/me["']/g),
 containsCombinedSnapshot:source.includes('analysis_snapshot'),
 containsSnapshotEndpoint:source.includes('/v1/ai-coach/snapshot'),
 containsPilotIdentityCheck:source.includes('PILOT_USER_ID')&&source.includes('betaStatus'),
 containsReadScopes:source.includes('training.read')&&source.includes('nutrition.read'),
 containsDraftWrite:source.includes('save_draft'),
 containsNativeDraftBridge:source.includes('/ios-drafts'),
 containsPublishedMetrics:source.includes('publishedAppMetrics'),
 containsPauseWrapper:source.includes('temporarily paused for maintenance'),
};
console.log(JSON.stringify(checks,null,2));
assert(checks.containsReadScopes&&checks.containsPilotIdentityCheck&&checks.containsDraftWrite,'Active bundle lacks required markers, do not deploy');
console.log('Read-only audit complete. No Worker deployment or data retrieval performed.');
