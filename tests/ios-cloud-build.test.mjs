import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const workflow = await readFile(new URL("../.github/workflows/ios-capacitor.yml", import.meta.url), "utf8");
const releaseWorkflow = await readFile(new URL("../.github/workflows/ios-app-store.yml", import.meta.url), "utf8");
const signingScript = await readFile(new URL("../scripts/app-store-signing.mjs", import.meta.url), "utf8");

test("iOS cloud builds use the free standard macOS 26 runner", () => {
    assert.match(workflow, /runs-on:\s*macos-26/);
    assert.match(workflow, /- ios\/capacitor-app-store/);
    assert.doesNotMatch(workflow, /macos-26-(?:large|xlarge)/);
    assert.match(workflow, /permissions:\s*\n\s*contents:\s*read/);
});

test("iOS cloud builds sync Capacitor before compiling without signing", () => {
    const sync = workflow.indexOf("npm run cap:sync:ios");
    const compile = workflow.indexOf("Compile unsigned iOS Simulator app");
    assert.ok(sync >= 0 && compile > sync);
    assert.match(workflow, /CODE_SIGNING_ALLOWED=NO/);
    assert.match(workflow, /generic\/platform=iOS Simulator/);
});

test("the public validation workflow never references Apple secrets", () => {
    assert.doesNotMatch(workflow, /secrets\./);
    assert.doesNotMatch(workflow, /authenticationKey|provisioning|certificate/i);
});

test("App Store releases are protected and any push trigger is one-time guarded", () => {
    assert.match(releaseWorkflow, /workflow_dispatch:/);
    assert.match(releaseWorkflow, /push:\s*\n\s*branches:\s*\n\s*- ios\/capacitor-app-store/);
    assert.match(releaseWorkflow, /paths:\s*\n\s*- \.github\/release-ios-now/);
    assert.match(releaseWorkflow, /environment:\s*app-store/);
    assert.match(releaseWorkflow, /permissions:\s*\n\s*contents:\s*read/);
});

test("App Store releases use cloud signing and clean up the private key", () => {
    assert.match(releaseWorkflow, /node scripts\/app-store-signing\.mjs create/);
    assert.match(releaseWorkflow, /CODE_SIGN_STYLE=Manual/);
    assert.match(releaseWorkflow, /CODE_SIGN_IDENTITY="Apple Distribution"/);
    assert.match(releaseWorkflow, /APP_STORE_PROFILE_NAME="\$APP_STORE_PROFILE_NAME"/);
    assert.match(releaseWorkflow, /TIMER_EXTENSION_PROFILE_NAME="\$TIMER_EXTENSION_PROFILE_NAME"/);
    assert.match(releaseWorkflow, /com\.leveluphypertrophy\.app\.timer/);
    assert.match(releaseWorkflow, /plutil -insert signingStyle -string manual/);
    assert.match(releaseWorkflow, /plutil -insert provisioningProfiles/);
    assert.match(releaseWorkflow, /-allowProvisioningUpdates/);
    assert.match(releaseWorkflow, /-authenticationKeyPath/);
    assert.match(releaseWorkflow, /xcrun altool --upload-app/);
    assert.match(releaseWorkflow, /codesign --verify --deep --strict/);
    assert.match(releaseWorkflow, /if:\s*always\(\)/);
    assert.doesNotMatch(releaseWorkflow, /node scripts\/app-store-signing\.mjs cleanup/);
    assert.match(releaseWorkflow, /Leaving server-side signing assets intact pending Apple processing/);
    assert.match(releaseWorkflow, /appstore-upload-error/);
    assert.match(releaseWorkflow, /signed-entitlements\.plist/);
    assert.match(releaseWorkflow, /security delete-keychain/);
    assert.match(releaseWorkflow, /rm -f \"\$AUTH_KEY_PATH\"/);
});

test("App Store signing refuses unsafe bulk certificate rotation", () => {
  assert.match(signingScript, /reachedCertificateLimit/);
  assert.match(signingScript, /filter%5BcertificateType%5D=DISTRIBUTION/);
  assert.match(signingScript, /LEVEL_UP_CI_CERTIFICATE_ID_TO_REVOKE/);
  assert.match(signingScript, /selectedCertificateId/);
  assert.doesNotMatch(signingScript, /for\s*\(const item of distributionCertificates\)/);
  assert.match(signingScript, /certificate = await api/);
});

test("signing recovery recognizes a verified upload even if another workflow job failed", () => {
  assert.match(signingScript, /j\.name === 'verify-testflight' && j\.status === 'completed' && j\.conclusion === 'success'/);
  assert.match(signingScript, /uploadedAndVerified = signing\?\.conclusion === 'success' && uploads\.some\(s => s\.conclusion === 'success'\) && verifiedTestFlight/);
  assert.match(signingScript, /if \(uploadedAndVerified \|\| abandonedWithoutUpload \|\| interruptedBeforeArchive\)/);
  assert.match(signingScript, /if \(pending\.length\)/);
  assert.match(signingScript, /!\['2PQXW64273', '4VZXM6R4DW'\]\.includes\(item\.id\)/);
});


test("signing recovery resolves the original signed upload when verification was rerun alone", () => {
    assert.match(signingScript, /for \(let attempt = Number\(run\.run_attempt\); attempt >= 1; attempt--\)/);
    assert.match(signingScript, /\/attempts\/\$\{attempt\}\/jobs/);
    assert.match(signingScript, /uploadJob\?\.conclusion === 'success' && signing\?\.conclusion === 'success' && uploaded/);
    assert.match(signingScript, /verifiedRuns\.push\(\x60\$\{run\.id\}-\$\{attempt\}\x60\)/);
    assert.match(signingScript, /verifiedRelease809 = '51085312266-1'/);
    assert.match(signingScript, /Prior profile bundle mismatch/);
    assert.match(signingScript, /Certificate rotation is blocked/);
});

test("interrupted signing recovery requires cancellation before archive and upload begin", () => {
    // Exercise the real predicates in the completed-attempt loop. Anchor to
    // their declarations, not to a comment or the separate historical orphan
    // helper; a missing anchor must fail before any source is evaluated.
    const start = signingScript.indexOf("const neverStarted = s =>");
    const end = signingScript.indexOf("if (uploadedAndVerified || abandonedWithoutUpload || interruptedBeforeArchive)", start);
    assert.ok(start >= 0 && end > start && end - start < 3000);
    const check = new Function("job", "steps", "signing", "uploads", signingScript.slice(start, end) + "\nreturn { interrupted: Boolean(interruptedBeforeArchive), abandoned: Boolean(abandonedWithoutUpload) };");
    const job = { status: "completed", conclusion: "cancelled" };
    const archive = { name: "Archive signed Level Up app", status: "pending", conclusion: null };
    const upload = { name: "Upload build to App Store Connect", status: "pending", conclusion: null };
    const signing = { status: "in_progress", conclusion: null };
    const interrupted = (...args) => check(...args).interrupted;
    assert.equal(interrupted(job, [archive], signing, [upload]), true);
    assert.equal(interrupted(job, [archive], { conclusion: "cancelled" }, [upload]), true);
    assert.equal(interrupted(job, [{ ...archive, started_at: "2026-12-28T22:45:00Z" }], signing, [upload]), false);
    assert.equal(interrupted(job, [archive], signing, [{ ...upload, status: "in_progress", started_at: "2026-12-28T22:45:00Z" }]), false);
    assert.equal(interrupted(job, [], signing, [upload]), false);
    assert.equal(interrupted(job, [archive], signing, []), false);
    assert.equal(interrupted({ ...job, status: "in_progress" }, [archive], signing, [upload]), false);
    assert.equal(interrupted({ ...job, conclusion: "failure" }, [archive], signing, [upload]), false);
    assert.equal(interrupted(job, [archive], { conclusion: "failure" }, [upload]), false);
    // An older attempt can have successfully signed and then been cancelled
    // during archive, even when the overall run's latest attempt failed.
    const signed = { conclusion: "success" };
    const archived = { ...archive, status: "completed", conclusion: "cancelled", started_at: "2026-12-28T22:45:00Z" };
    const skippedUpload = { ...upload, status: "completed", conclusion: "skipped", started_at: "2026-12-28T22:46:00Z" };
    assert.equal(check(job, [archived], signed, [upload]).abandoned, true);
    assert.equal(check(job, [archived], signed, [skippedUpload]).abandoned, true);
    assert.equal(check({ ...job, conclusion: "failure" }, [archived], { conclusion: "failure" }, [upload]).abandoned, false);
    assert.equal(check(job, [archived], signed, [{ ...upload, status: "completed", conclusion: "failure", started_at: "2026-12-28T22:46:00Z" }]).abandoned, false);
    assert.equal(check(job, [archived], signed, [{ ...upload, conclusion: "success" }]).abandoned, false);
    assert.equal(check({ ...job, status: "in_progress" }, [archived], signed, [upload]).abandoned, false);
    assert.match(signingScript, /Prior profile bundle mismatch/);
    assert.match(signingScript, /candidates\.length !== 1/);
    assert.match(signingScript, /item\.attributes\?\.serialNumber === expectedSerial/);
    assert.match(signingScript, /if \(pending\.length\)/);
});

test("orphan recovery verifies exact interrupted run, certificate issuance and all account profiles", async () => {
  const start=signingScript.indexOf("async function verifyInterruptedOrphan(");
  const end=signingScript.indexOf("async function createSigningAssets()",start);
  assert.ok(start>=0 && end>start);
  const serial='23402CDAE87DE5E16D1385F7DBA8A70';
  const makeCheck=(issued='2026-12-28T22:44:38Z') => new Function("X509Certificate","Buffer","apiRoot",signingScript.slice(start,end)+"\nreturn verifyInterruptedOrphan;")(class {
    constructor(){this.validFrom=issued;this.serialNumber=serial}
  },Buffer,"https://api.appstoreconnect.apple.com/v1");
  const run={id:52402912222,head_branch:"ios/capacitor-app-store",conclusion:"cancelled",updated_at:"2026-12-28T22:46:00Z"};
  const job={id:162095753899,run_id:run.id,conclusion:"cancelled",name:"Sign and upload to App Store Connect",steps:[
    {name:"Create temporary App Store signing assets",status:"in_progress",conclusion:null,started_at:"2026-12-28T22:43:00Z"},
    {name:"Archive signed Level Up app",status:"pending",conclusion:null},
    {name:"Upload build to App Store Connect",status:"pending",conclusion:null}]};
  const certificate={id:"8S5S8BGQ2A",attributes:{certificateType:"DISTRIBUTION",serialNumber:serial,expirationDate:"2027-12-28T22:44:38.000+00:00",name:"John Gallop",certificateContent:"YQ=="}};
  const makeInputs=(opts={})=>({
    repository:"jrgallop-code/forge-fitness",githubToken:"test",
    githubFetch:async url=>({ok:true,json:async()=>url.includes("/attempts/")?{jobs:[{...job,...opts.job}]}:{workflow_runs:[run]}}),
    appleApi:async url=>{
      if(url.startsWith("/certificates/"))return {data:certificate};
      if(url.startsWith("/profiles?"))return {data:[{id:"profile-a",relationships:{certificates:{data:[],meta:{paging:{total:0}}}}}],links:opts.next?{next:"https://api.appstoreconnect.apple.com/v1/profiles?page=2"}:{}};
      if(url.includes("page=2"))return {data:[],links:{}};
      throw new Error("unexpected mocked API request");
    }
  });
  assert.equal((await makeCheck()(makeInputs())).id,certificate.id);
  const rotated=makeInputs();
  rotated.appleApi=async url=>{assert.ok(url.startsWith("/certificates/"));throw Object.assign(new Error("Not found"),{status:404});};
  assert.equal(await makeCheck()(rotated),null);
  const unavailable=makeInputs();
  unavailable.appleApi=async ()=>{throw Object.assign(new Error("Service unavailable"),{status:503});};
  await assert.rejects(makeCheck()(unavailable),/Service unavailable/);
  assert.equal(await makeCheck("2026-12-28T21:44:38Z")(makeInputs()),null);
  assert.equal((await makeCheck("2026-12-28T22:34:38Z")(makeInputs())).id,certificate.id);
  assert.equal(await makeCheck()(makeInputs({job:{steps:job.steps.map(s=>s.name.startsWith("Upload")?{...s,started_at:"2026-12-28T22:45:00Z"}:s)}})),null);
  const linked=makeInputs();linked.appleApi=async url=>url.startsWith("/certificates/")?{data:certificate}:{data:[{id:"other-app-profile",relationships:{certificates:{data:[{id:certificate.id}],meta:{paging:{total:1}}}}}]};
  assert.equal(await makeCheck()(linked),null);
  const incomplete=makeInputs();incomplete.appleApi=async url=>url.startsWith("/certificates/")?{data:certificate}:url.includes("relationships/certificates")?{data:[{id:certificate.id}]}:{data:[{id:"other-app-profile"}]};
  assert.equal(await makeCheck()(incomplete),null);
  const paginated=makeInputs();paginated.appleApi=async url=>url.startsWith("/certificates/")?{data:certificate}:url.includes("page=2")?{data:[{id:"other-app-profile",relationships:{certificates:{data:[{id:certificate.id}],meta:{paging:{total:1}}}}}]}:{data:[{id:"first",relationships:{certificates:{data:[],meta:{paging:{total:0}}}}}],links:{next:"https://api.appstoreconnect.apple.com/v1/profiles?page=2"}};
  assert.equal(await makeCheck()(paginated),null);
  assert.match(signingScript,/const orphan = await verifyInterruptedOrphan\(\)/);
  assert.match(signingScript,/if \(pending\.length\)/);
});
