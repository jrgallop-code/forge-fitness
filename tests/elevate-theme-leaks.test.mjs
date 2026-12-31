import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const rule=(css,selector)=>{
  const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const found=rules.find(([,s])=>s.trim()===selector);
  assert.ok(found,selector);
  return found[2];
};
test('Smart Swap reasons and the dashboard phase badge use theme accent, not legacy reds',()=>{
  for(const [file,sel] of [['session-exercise-actions.css','.session-smart-option-reasons em'],['dashboard-weight-trend-card.css','.dashboard-weight-phase-badge'],['unified-goals-calories.css','.nutrition-current-phase-head b']]){
    const body=rule(read('css/'+file),sel);
    assert.match(body,/color:\s*var\(--accent-text\)/);
    assert.match(body,/background:\s*var\(--accent-soft\)/);
    assert.match(body,/color-mix\(in srgb,\s*var\(--accent\)/);
    assert.doesNotMatch(body,/#(?:ef1821|ff5966|ff8a91)|rgba\(255,\s*(?:48|59|71)/i);
  }
});
test('workout performance uses accent for the score, improvement callout and PR; status colours remain semantic',()=>{
  const css=read('css/workout-performance.css');
  for(const sel of ['.performance-score','.performance-top','.performance-pr'])assert.match(rule(css,sel),/background:\s*var\(--accent-soft\)/);
  assert.match(rule(css,'.performance-score.performance-baseline'),/background:\s*var\(--surface-raised\)/);
  assert.match(rule(css,'.performance-pr'),/color:\s*var\(--accent-text\)/);
  assert.match(rule(css,'.performance-row-status.is-improved'),/var\(--success-text\)/);
  assert.match(rule(css,'.performance-row-status.is-declined'),/var\(--danger-text\)/);
  assert.match(rule(css,'.performance-row-status.is-maintained'),/var\(--text-secondary\)/);
  assert.doesNotMatch(css,/#ef1821|rgba\(239,24,33/);
});
test('dashboard muscle summary and Open affordance use readable semantic tokens',()=>{
  const css=read('css/dashboard-recovery-card.css');
  assert.match(rule(css,'.dashboard-muscle-card.is-volume .dashboard-muscle-status'),/var\(--success-text\)/);
  for(const sel of ['.dashboard-muscle-link','.dashboard-muscle-link b','.dashboard-muscle-card.is-volume .dashboard-muscle-link b'])assert.match(rule(css,sel),/var\(--accent-text\)/);
  // Preserve the anatomy overlay contract; this patch changes label styling, not training data.
  assert.match(css,/fill: var\(--dashboard-muscle-fill/);
});
test('late theme audit protects accents against generic muted span overrides and cache is refreshed',()=>{
  const css=read('css/theme-surface-audit.css'),html=read('index.html');
  assert.match(css,/\.performance-pr,[\s\S]*?color: var\(--accent-text\) !important/);
  assert.match(css,/\.performance-row-status\.is-improved,[\s\S]*?color: var\(--success-text\) !important/);
  assert.match(css,/\.performance-row-status\.is-declined \{[\s\S]*?color: var\(--danger-text\) !important/);
  assert.match(css,/\.dashboard-muscle-link b \{[\s\S]*?color: var\(--accent-text\) !important/);
  assert.ok(Number(html.match(/theme-surface-audit\.css\?v=theme-surface-audit-(\d+)/)?.[1])>=16);
  // The cache must be at least as new as the theme fix, not pinned to its release day.
  const version=read('service-worker.js').match(/CACHE_VERSION\s*=\s*"[^"\n]+-(\d{8})-([1-9]\d*)"/);
  assert.ok(version,'Cache version must include a release date and positive revision');
  const [,releaseDate,revision]=version;
  assert.ok(releaseDate>'20261226'||(releaseDate==='20261226'&&Number(revision)>=6),'Cache version must not predate the theme fix');
});

test('muscle strength legend names the Elevate map colours and retains semantic meanings',()=>{
  const source=read('js/progress/muscle-overview-v2.js');
  assert.match(source,/up:color\("--success"/);
  assert.match(source,/down:color\("--danger"/);
  assert.match(source,/stable:color\("--accent"/);
  assert.match(source,/group\.stale\?palette\.old:group\.change>3\?palette\.up:group\.change< -3\?palette\.down:palette\.stable/);
  assert.match(source,/Green: improving · Blue: stable · Red: declining · Grey: older or insufficient data/);
  assert.doesNotMatch(source,/Accent: stable/);
  for(const [skin,file] of [['elevate-light','css/appearance-themes.css'],['elevate-dark','css/elevate-dark-ui.css']]){
    const tokens=read(file).split('html[data-theme="'+skin+'"] {')[1]?.split('}')[0];
    assert.ok(tokens,skin);
    assert.match(tokens,/--accent:#3788fa/i);
    assert.match(tokens,/--danger:#ef4444/i);
  }
  assert.match(read('index.html'),/muscle-overview-v2\.js\?v=strength-legend-1/);
  assert.match(read('js/core/router.js'),/muscle-overview-v2\.js\?v=strength-legend-1/);
});
