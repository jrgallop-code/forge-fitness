// Versioned metadata in existing draft rows; legacy rows remain readable.
const draftPrefix = "LEVEL_UP_DRAFT_V1\n";
export function draftMetadata({title, description, days}, includeDefaultTitle = true) {
  const clean = (value, limit) => {
    if (value === undefined) return "";
    if (typeof value !== "string" || value.length > limit) throw Error("Invalid workout metadata");
    return value.trim();
  };
  const name = clean(title, 120), detail = clean(description, 1000);
  const count = days.length, sets = days.reduce((n,d)=>n+d.reduce((s,e)=>s+e.sets,0),0);
  return { ...(name || includeDefaultTitle ? {title:(name || "Level Up workout plan").slice(0,80)} : {}), description:detail || (name ? name+" includes " : "This resistance training routine includes ")+count+" training "+(count===1?"day":"days")+" and "+sets+" working sets with prescribed rep ranges." };
}
export function encodeDraftMetadata(body, metadata) {
  return draftPrefix+JSON.stringify({body,...metadata});
}
export function decodeDraftMetadata(row) {
  if (typeof row?.body !== "string" || !row.body.startsWith(draftPrefix)) return row;
  try {
    const x=JSON.parse(row.body.slice(draftPrefix.length));
    if(typeof x.body!=="string" || !x.body || typeof x.description!=="string" || !x.description.trim() || x.description.length>1000 || (x.title!==undefined && (typeof x.title!=="string"||x.title.length>80))) return row;
    return {...row,body:x.body,...(x.title?{title:x.title}:{}),description:x.description};
  } catch {return row;}
}
