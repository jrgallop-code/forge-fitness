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
    const start = signingScript.indexOf("const archive = steps.find");
    const end = signingScript.indexOf("if (uploadedAndVerified || abandonedWithoutUpload || interruptedBeforeArchive)", start);
    assert.ok(start >= 0 && end > start);
    const check = new Function("run", "job", "steps", "signing", "uploads", signingScript.slice(start, end) + "\nreturn Boolean(interruptedBeforeArchive);");
    const run = { conclusion: "cancelled" }, job = { conclusion: "cancelled" };
    const archive = { name: "Archive signed Level Up app", status: "pending", conclusion: null };
    const upload = { name: "Upload build to App Store Connect", status: "pending", conclusion: null };
    const signing = { status: "in_progress", conclusion: null };
    assert.equal(check(run, job, [archive], signing, [upload]), true);
    assert.equal(check(run, job, [archive], { conclusion: "cancelled" }, [upload]), true);
    assert.equal(check(run, job, [{ ...archive, started_at: "2026-12-28T22:45:00Z" }], signing, [upload]), false);
    assert.equal(check(run, job, [archive], signing, [{ ...upload, status: "in_progress", started_at: "2026-12-28T22:45:00Z" }]), false);
    assert.equal(check(run, job, [], signing, [upload]), false);
    assert.equal(check(run, job, [archive], signing, []), false);
    assert.equal(check({ conclusion: "failure" }, job, [archive], signing, [upload]), false);
    assert.equal(check(run, job, [archive], { conclusion: "failure" }, [upload]), false);
    assert.match(signingScript, /Prior profile bundle mismatch/);
    assert.match(signingScript, /candidates\.length !== 1/);
    assert.match(signingScript, /item\.attributes\?\.serialNumber === expectedSerial/);
    assert.match(signingScript, /if \(pending\.length\)/);
});
