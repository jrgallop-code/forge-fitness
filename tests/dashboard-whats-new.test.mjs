import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(p,'utf8');
const feature = read('js/dashboard/whats-new.js');
const styles = read('css/dashboard-whats-new.css');
const router = read('js/core/router.js');
const menu = read('js/more/more-ui-v2.js');
const index = read('index.html');

test("iOS release notes are versioned, once per version, and native-only", () => {
  assert.match(feature, /RELEASE_VERSION = "1\.0\.8"/);
  assert.match(feature, /level_up_whats_new_seen_ios_/);
  assert.match(feature, /const MAX_VIEWS = 1/);
  assert.match(feature, /window\.Capacitor\?\.getPlatform\?\.\(\) === "ios"/);
  assert.match(feature, /if \(!isIOS\(\)\) return false/);
  assert.match(feature, /if \(!force && \(!isOnboarded\(\) \|\| alreadySeen\(\)\)\) return false/);
  assert.match(feature, /markSeen\(\)/);
  assert.match(feature, /aria-modal/);
  assert.match(feature, /data-whats-new-close/);
});

test("release page uses true iOS features and an authentic CSS Quick Log preview", () => {
  for (const heading of ['Apple Health integration','Meet Quick Log','Gym Tools','Better active workouts','Performance improvements']) {
    assert.ok(feature.includes(heading), heading);
  }
  assert.match(feature, /View your steps and sleep from Apple Health/);
  assert.match(feature, /logging workouts, food, and nutrition/);
  assert.match(feature, /Smart Build, manual workouts, imports, and photo logging/);
  assert.match(feature, /whats-new-plus/);
  assert.match(styles, /\.whats-new-preview-action/);
  assert.doesNotMatch(feature, /https?:\/\//);
  assert.match(feature, /assets\/home-icons\/elevate-gradient\.png/);
  assert.ok(fs.existsSync("assets/home-icons/elevate-gradient.png"), "Current Level Up logo must ship with the native app");
});

test("iOS entry is automatic on dashboard and reviewable from More", () => {
  assert.match(router,/showWhatsNewIfEligible/);
  assert.equal((router.match(/safeInitialize\("What's New", showWhatsNewIfEligible\)/g) || []).length,2);
  assert.match(menu,/data-more-page="whats-new-release"/);
  assert.match(menu,/openWhatsNew\(\{ force: true \}\)/);
  assert.match(index,/dashboard-whats-new\.css\?v=theme-sync-20261120/);
  assert.match(router,/whats-new\.js\?v=theme-sync-20261120/);
});

test("all What's New feature surfaces inherit the active appearance", () => {
  assert.match(styles, /whats-new-hero.*background:linear-gradient\(135deg,var\(--surface-raised\),var\(--surface\)/);
  assert.match(styles, /whats-new-quick-preview.*background:var\(--surface-raised\)/);
  assert.match(styles, /whats-new-done.*background:var\(--accent\);color:var\(--accent-contrast\)/);
  assert.match(styles, /whats-new-preview-row.*background:var\(--card\)/);
  assert.match(styles, /whats-new-version.*background:var\(--accent\)/);
  assert.doesNotMatch(feature, /new red \+ button/);
});

test("community release preserves previous notes",()=>{assert.match(feature,/Version 1\.0\.7/);assert.match(feature,/PREVIOUS_CHANGES.map\(renderCard\)/);assert.match(feature,/Publish your own workouts/);assert.match(feature,/Create your creator profile/);});
