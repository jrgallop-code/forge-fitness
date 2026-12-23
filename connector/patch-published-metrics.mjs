import fs from 'node:fs';import assert from 'node:assert/strict';
const helper="// Only forward the metric object published by the Level Up app in its own account backup.\n// No workout, calorie or weight calculations are allowed here.\nfunction publishedMetricResponse(row, name) {\n  const backup=JSON.parse(row.payload);\n  const snapshot=backup?.summary?.publishedAppMetrics;\n  const base={source:\"Level Up app\",backupUpdated:row.updated_at??null};\n  if(snapshot?.schemaVersion!==1||snapshot?.source!==\"level-up-app\"||typeof snapshot.asOfDate!==\"string\"){\n    return {...base,status:\"not_published\",message:\"No app-published metric snapshot is available. Open the updated Level Up app and sync; do not estimate these values.\"};\n  }\n  const data=name===\"training_summary\"?{training:snapshot.training??null}:{weight:snapshot.weight??null,nutrition:snapshot.nutrition??null};\n  return {...base,status:\"app_published\",asOfDate:snapshot.asOfDate,appPublishedMetrics:data,message:\"Display these app-published fields verbatim, including dates and units. Do not recalculate, fill missing values or reinterpret totals.\"};\n}\n";
const file=process.argv[2];let src=fs.readFileSync(file,'utf8');
assert(!src.includes('function publishedMetricResponse('),'Already patched.');
// Preserve the existing authenticated account checks and existing backup fetch. Only replace its final summary calculation.
const pattern=/return\s+(\w+)\s*===\s*"training_summary"\s*\?\s*history\(row(?:,[^;]*?)?\)\s*:\s*nutritionHistory\(row(?:,[^;]*?)?\);/g;
const matches=[...src.matchAll(pattern)];
assert.equal(matches.length,1,'Expected exactly one authenticated backup summary return; no deployment.');
const match=matches[0];const section=src.slice(Math.max(0,match.index-1400),match.index);
assert(section.includes('JSON.stringify')&&section.includes('backup')&&section.includes('verifiedUser'),'Expected verified account backup fetch before summary; no deployment.');
src=src.replace(pattern,(_,name)=>'return publishedMetricResponse(row, '+name+');');
fs.writeFileSync(file,helper+'\n'+src,{mode:0o600});
console.log('Authoritative app snapshot patch applied; no authentication or draft writes changed.');
