import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const signing = readFileSync("scripts/app-store-signing.mjs", "utf8");
const workflow = readFileSync(".github/workflows/ios-app-store.yml", "utf8");

test("distribution certificate limit cannot trigger bulk revocation", () => {
  assert.doesNotMatch(signing, /for\s*\(const item of distributionCertificates\)/);
  assert.match(signing, /LEVEL_UP_CI_CERTIFICATE_ID_TO_REVOKE/);
  assert.match(signing, /selectedCertificateId/);
  assert.match(signing, /No certificates were revoked/);
});
test("upload failure retains certificates while App Store processes builds", () => {
  assert.match(workflow, /Leaving server-side signing assets intact/);
  assert.doesNotMatch(workflow, /node scripts\/app-store-signing\.mjs cleanup/);
});
test("failed uploads save ITMS diagnosis for review", () => {
  assert.match(workflow, /appstore-upload-error/);
  assert.match(workflow, /GITHUB_STEP_SUMMARY/);
  assert.match(workflow, /ITMS-/);
});
test("the signed binary and profile must contain HealthKit", () => {
  assert.match(workflow, /signed-entitlements\.plist/);
  assert.match(workflow, /embedded\.mobileprovision/);
  assert.match(workflow, /com\.apple\.developer\.healthkit/);
});

test("the release verifies Apple credentials independently of IPA upload", () => {
  assert.match(signing, /command === 'verify-auth'/);
  assert.match(signing, /App Store Connect API authentication verified/);
  assert.match(workflow, /Verify App Store Connect authentication/);
  assert.match(workflow, /app-store-signing\.mjs verify-auth/);
  assert.match(workflow, /transporter authentication or upload authorization failed/);
});

test("closed-train rejection recovery uses the exact verified build 881 profile and retains safety guards", () => {
  assert.match(signing, /verifiedRejected881 = '52756727068-1'/);
  assert.match(signing, /verifiedRuns\.unshift\(verifiedRejected881\)/);
  assert.match(signing, /Prior profile bundle mismatch/);
  assert.match(signing, /serialNumber === expectedSerial/);
  assert.match(signing, /expirationDate === expectedExpiration/);
  assert.match(signing, /pending\.length/);
  assert.match(signing, /\['2PQXW64273', '4VZXM6R4DW'\]/);
  assert.match(workflow, /MARKETING_VERSION="1\.0\.13"/);
});


test("certificate recovery reads prior attempts and treats a missing historical certificate as ineligible", () => {
  assert.match(signing, /attempts\/\$\{attempt\}\/jobs/);
  assert.match(signing, /historical certificate no longer exists/);
  assert.match(signing, /uploads.every\(neverStarted\)/);
  assert.match(signing, /recentCancelled = '52907929948-1'/);
  assert.match(signing, /if \(verifiedRuns.includes\(recentCancelled\)\)/);
  assert.match(signing, /pending\.length/);
});
test("the signed binary and provisioning profile contain Sign in with Apple", () => {
  assert.match(workflow, /Print :com.apple.developer.applesignin:0/);
  assert.match(workflow, /Print :Entitlements:com.apple.developer.applesignin:0/);
});
