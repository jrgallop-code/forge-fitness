// Public program feedback is independent of subscription and workout history.
const choices = new Set(["","below","met","above","early"]);
const modifications = new Set(["","none","minor","major"]);
const validId = s => /^[a-z0-9][a-z0-9-]{0,95}$/.test(s);
export async function programReviewRoute({request,env,url,user,json,readJson,isAdmin}) {
 const reply=(value,status=200)=>json(value,status,request,env);
 const match=url.pathname.match(/^\/v1\/program-reviews(?:\/([a-z0-9-]+))?(?:\/(mine|report|moderate))?$/);
 if(!match)return reply({error:"Not found."},404);
 const [,program,action]=match;
 const method=request.method;
 const db=env.DB;
 if(program==="usage" && !action && method==="POST"){
   if(!user)return reply({error:"Sign in to view program participation."},401);
   const body=await readJson(request,24000);
   if(!Array.isArray(body?.programs)||body.programs.length>100)return reply({error:"Invalid programs."},400);
   const programs=body.programs.filter(p=>p&&validId(String(p.id||""))&&typeof p.name==="string"&&p.name.length<=160).map(p=>({id:p.id,name:p.name.trim().toLowerCase()}));
   if(!programs.length)return reply({usage:[]});
   const rows=await db.prepare(`WITH requested AS (
 SELECT json_extract(value,'$.id') AS id,json_extract(value,'$.name') AS name FROM json_each(?)
), matches AS (
 SELECT r.id AS program_id,e.user_id FROM requested r CROSS JOIN product_events e
 WHERE e.event_name='workout_completed' AND json_valid(e.metadata_json)
 AND coalesce(json_extract(e.metadata_json,'$.workoutSource'),'') NOT IN ('one_off','manual_builder','coach_builder','imported_routine')
 AND json_extract(e.metadata_json,'$.sourceTemplateId')=r.id
 UNION ALL
 SELECT r.id,e.user_id FROM requested r CROSS JOIN product_events e
 WHERE e.event_name='workout_completed' AND json_valid(e.metadata_json)
 AND coalesce(json_extract(e.metadata_json,'$.workoutSource'),'') NOT IN ('one_off','manual_builder','coach_builder','imported_routine')
 AND coalesce(json_extract(e.metadata_json,'$.sourceTemplateId'),'')=''
 AND json_extract(e.metadata_json,'$.planId')=r.id
 UNION ALL
 SELECT r.id,e.user_id FROM requested r CROSS JOIN product_events e
 WHERE e.event_name='workout_completed' AND json_valid(e.metadata_json)
 AND coalesce(json_extract(e.metadata_json,'$.sourceTemplateId'),'')=''
 AND coalesce(json_extract(e.metadata_json,'$.workoutSource'),'') IN ('','legacy_unknown','template_library')
 AND r.name<>'' AND lower(trim(json_extract(e.metadata_json,'$.planName')))=r.name
)
SELECT program_id,COUNT(DISTINCT user_id) AS users FROM matches GROUP BY program_id`).bind(JSON.stringify(programs)).all();
   if(rows.meta)console.log(JSON.stringify({event:'d1_row_usage',query:'program_participation',rows_read:rows.meta.rows_read,rows_returned:rows.results?.length||0}));
   return reply({usage:rows.results||[]});
 }
 if(!program && method==="GET"){
   const r=await db.prepare("SELECT program_id,COUNT(*) AS count,AVG(stars) AS average FROM program_reviews WHERE status='visible' GROUP BY program_id").all();
   return reply({summaries:r.results||[]});
 }
 if(!program||!validId(program))return reply({error:"Invalid program."},400);
 if(!action&&method==="GET"){
   const offset=Math.max(0,Math.min(10000,Number.parseInt(url.searchParams.get("offset")||"0",10)||0));
   const [summary,rows]=await Promise.all([
    db.prepare("SELECT COUNT(*) AS count,AVG(stars) AS average FROM program_reviews WHERE program_id=? AND status='visible'").bind(program).first(),
    db.prepare("SELECT id,stars,strength,muscle,modifications,comment,public_name,updated_at FROM program_reviews WHERE program_id=? AND status='visible' ORDER BY updated_at DESC,id LIMIT 21 OFFSET ?").bind(program,offset).all()
   ]);
   return reply({summary,reviews:(rows.results||[]).slice(0,20),hasMore:(rows.results||[]).length>20});
 }
 if(!user)return reply({error:"Sign in to leave or manage a review."},401);
 if(action==="mine"&&method==="GET"){
  const row=await db.prepare("SELECT stars,strength,muscle,modifications,comment,public_name,status FROM program_reviews WHERE program_id=? AND user_id=?").bind(program,user.id).first();
  return reply({review:row||null});
 }
 if(action==="mine"&&method==="DELETE"){
  await db.prepare("DELETE FROM program_reviews WHERE program_id=? AND user_id=?").bind(program,user.id).run();return reply({ok:true});
 }
 if(action==="mine"&&method==="PUT"){
  const b=await readJson(request,4096);
  if(!b||!Number.isInteger(b.stars)||b.stars<1||b.stars>5||!choices.has(b.strength||"")||!choices.has(b.muscle||"")||!modifications.has(b.modifications||"")||typeof (b.comment??"")!=="string"||(b.comment||"").length>1000)return reply({error:"Invalid rating or review."},400);
  const comment=(b.comment||"").trim();
  if(/https?:\/\/|www\.|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(comment))return reply({error:"Please remove links and email addresses from your review."},400);
  const previous=await db.prepare("SELECT status,updated_at FROM program_reviews WHERE program_id=? AND user_id=?").bind(program,user.id).first();
  if(previous?.status==="hidden")return reply({error:"This review is under moderation."},403);
  if(previous&&Date.now()-Date.parse(previous.updated_at)<15000)return reply({error:"Please wait before updating your review again."},429);
  const publicName=b.showName===true?String(user.display_name||"Athlete").trim().split(/\s+/).slice(0,1).join("").slice(0,32)||"Athlete":"Anonymous athlete";
  const now=new Date().toISOString();
  await db.prepare("INSERT INTO program_reviews(id,program_id,user_id,stars,strength,muscle,modifications,comment,public_name,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(program_id,user_id) DO UPDATE SET stars=excluded.stars,strength=excluded.strength,muscle=excluded.muscle,modifications=excluded.modifications,comment=excluded.comment,public_name=excluded.public_name,updated_at=excluded.updated_at WHERE program_reviews.status='visible'").bind(crypto.randomUUID(),program,user.id,b.stars,b.strength||"",b.muscle||"",b.modifications||"",comment,publicName,now,now).run();
  return reply({ok:true});
 }
 if(action==="report"&&method==="POST"){
  const b=await readJson(request,1024);
  const row=await db.prepare("SELECT id FROM program_reviews WHERE id=? AND program_id=? AND user_id<>? AND status='visible'").bind(String(b?.id||""),program,user.id).first();
  if(!row)return reply({error:"Review not found."},404);
  await db.prepare("INSERT OR IGNORE INTO program_review_reports(review_id,reporter_id,created_at) VALUES(?,?,?)").bind(row.id,user.id,new Date().toISOString()).run();
  return reply({ok:true});
 }
 if(action==="moderate"&&isAdmin){
  if(method==="GET"){
   const r=await db.prepare("SELECT r.id,r.program_id,r.stars,r.comment,r.status,COUNT(p.reporter_id) AS reports FROM program_reviews r JOIN program_review_reports p ON p.review_id=r.id WHERE r.program_id=? GROUP BY r.id ORDER BY reports DESC LIMIT 100").bind(program).all();return reply({reviews:r.results||[]});
  }
  if(method==="PUT"){
   const b=await readJson(request,1024);if(!["visible","hidden"].includes(b?.status))return reply({error:"Invalid status."},400);
   await db.prepare("UPDATE program_reviews SET status=? WHERE id=? AND program_id=?").bind(b.status,String(b.id||""),program).run();return reply({ok:true});
  }
 }
 return reply({error:"Not found."},404);
}
