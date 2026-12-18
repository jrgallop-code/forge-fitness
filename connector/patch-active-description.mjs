// Apply a narrow, fail-closed patch to the exact currently deployed module.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const helpers = "// Versioned metadata in existing draft rows; legacy rows remain readable.\nconst draftPrefix = \"LEVEL_UP_DRAFT_V1\\n\";\nfunction draftMetadata({title, description, days}, includeDefaultTitle = true) {\n  const clean = (value, limit) => {\n    if (value === undefined) return \"\";\n    if (typeof value !== \"string\" || value.length > limit) throw Error(\"Invalid workout metadata\");\n    return value.trim();\n  };\n  const name = clean(title, 120), detail = clean(description, 1000);\n  const count = days.length, sets = days.reduce((n,d)=>n+d.reduce((s,e)=>s+e.sets,0),0);\n  return { ...(name || includeDefaultTitle ? {title:(name || \"Level Up workout plan\").slice(0,80)} : {}), description:detail || (name ? name+\" includes \" : \"This resistance training routine includes \")+count+\" training \"+(count===1?\"day\":\"days\")+\" and \"+sets+\" working sets with prescribed rep ranges.\" };\n}\nfunction encodeDraftMetadata(body, metadata) {\n  return draftPrefix+JSON.stringify({body,...metadata});\n}\nfunction decodeDraftMetadata(row) {\n  if (typeof row?.body !== \"string\" || !row.body.startsWith(draftPrefix)) return row;\n  try {\n    const x=JSON.parse(row.body.slice(draftPrefix.length));\n    if(typeof x.body!==\"string\" || !x.body || typeof x.description!==\"string\" || !x.description.trim() || x.description.length>1000 || (x.title!==undefined && (typeof x.title!==\"string\"||x.title.length>80))) return row;\n    return {...row,body:x.body,...(x.title?{title:x.title}:{}),description:x.description};\n  } catch {return row;}\n}\n";
const detail = ' Always write a concise, specific 1–2 sentence description of the goal, muscle focus and training structure. Include duration only when requested.';
const saveDetail = ' Preserve the approved title and description; pass both from the preview draft. Never activates it.';
export function patchActiveDescription(src) {
  assert(!src.includes('LEVEL_UP_DRAFT_V1'),'Metadata already present; refusing automatic patch.');
  function replace(from,to,count=1) {
    const parts=src.split(from);
    assert.equal(parts.length-1,count,'Unexpected active source anchor: '+from.slice(0,90));
    src=parts.join(to);
  }
  replace('Save an importable 7-day draft after user approval. Never activates it.", { days:', 'Save an importable 7-day draft after user approval.'+saveDetail+'", { title: { type: "string", maxLength: 120 }, description: { type: "string", maxLength: 1000 }, days:',2);
  replace('Never use a custom or guessed exercise ID.", { title: { type: "string", maxLength: 120 }, days:', 'Never use a custom or guessed exercise ID.'+detail+'", { title: { type: "string", maxLength: 120 }, description: { type: "string", maxLength: 1000 }, days:');
  replace('function previewPlan({ title, days }) {','function previewPlan({ title, description, days }) {');
  replace('return { title: String(title || "Level Up workout plan").trim().slice(0, 120), draft: { days }, routines:', 'const metadata = draftMetadata({title,description,days});\n  return { ...metadata, draft: { days, ...metadata }, routines:');
  replace('.bind(props.uid, body).run();\n  return { status: "Draft saved for review", body };', '.bind(props.uid, encodeDraftMetadata(body, draftMetadata(args,false))).run();\n  return { status: "Draft saved for review", body, ...draftMetadata(args,false) };');
  replace('ORDER BY created DESC LIMIT 10").bind(uid).all()).results);','ORDER BY created DESC LIMIT 10").bind(uid).all()).results.map(decodeDraftMetadata));');
  replace('required: Object.keys(properties), additionalProperties: false','required: name === "save_draft" ? ["days"] : Object.keys(properties), additionalProperties: false');
  replace('created: typeof x.created === "string" ? x.created : null }))','created: typeof x.created === "string" ? x.created : null, ...(typeof x.title === "string" ? {title:x.title} : {}), ...(typeof x.description === "string" ? {description:x.description} : {}) }))');
  replace('header.append(title);root.append(header);','header.append(title);root.append(header);if(data.description)root.append(el(\'p\',data.description));');
  return helpers+'\n'+src;
}
if(process.argv[2]) {
  const path=process.argv[2];
  const patched=patchActiveDescription(readFileSync(path,'utf8'));
  writeFileSync(path,patched,{mode:0o600});
  console.log('Workout description patch applied; all source anchors validated.');
}
