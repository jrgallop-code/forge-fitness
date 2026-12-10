// Strict public projection: never copy arbitrary private routine properties.
const text=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
const integer=(v,min,max)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.floor(Number(v)))):min;
export function validatePublicWorkout(input){
 const p=input?.plan;
 if(!p||!text(p.name,120))return {error:"Enter a program name."};
 if(!Array.isArray(p.days)||!p.days.length||p.days.length>14)return {error:"Your routine must contain 1–14 training days."};
 const custom=new Map();
 for(const e of Array.isArray(input.customExercises)?input.customExercises.slice(0,100):[]){
  if(!/^custom-[-a-zA-Z0-9_]{1,153}$/.test(e?.id||"")||!text(e.name,120))continue;
  custom.set(e.id,{id:e.id,name:text(e.name,120),muscleGroup:text(e.muscleGroup,80)||"Other",equipment:text(e.equipment,80)||"Other",type:text(e.type,40)||"compound",recommendedReps:text(e.recommendedReps,40),defaultSets:integer(e.defaultSets??3,1,20),trackingType:text(e.trackingType,40)||"reps",isCustom:true});
 }
 const used=new Map(),days=[];
 for(const [i,d] of p.days.entries()){
  const name=text(d?.name,120)||"Day "+(i+1);
  if(!Array.isArray(d?.exercises)||!d.exercises.length||d.exercises.length>60)return {error:name+" must contain 1–60 exercises."};
  const exercises=[];
  for(const e of d.exercises){
   if(!text(e?.id,160)||!/^[-a-zA-Z0-9_]{1,160}$/.test(e.id))return {error:name+" contains an invalid exercise. Edit the routine and select the exercise again."};
   let id=e.id;
   if(id.startsWith("custom-")){
    const definition=custom.get(id);
    if(!definition)return {error:name+" contains a missing custom exercise ("+id+"). Restore or replace that exercise before publishing."};
    // Namespace the public definition by its content to avoid overriding another user's exercise.
    const serialized=JSON.stringify(definition);let hash=2166136261;for(let j=0;j<serialized.length;j++)hash=Math.imul(hash^serialized.charCodeAt(j),16777619);
    id="custom-community-"+(hash>>>0).toString(16)+"-"+definition.id.slice(7,130);
    used.set(id,{...definition,id});
   }
   exercises.push({id,sets:integer(e.sets,1,30),reps:text(String(e.reps??""),80)});
  }
  days.push({name,exercises});
 }
 const m=p.programDetails||{},cover=typeof m.coverImage==="string"&&((/^assets\/program-covers\/custom\/custom-(0[1-9]|10)\.webp$/.test(m.coverImage)||/^assets\/program-covers\/covers\/[a-z0-9-]+\.webp(?:\?v=[a-zA-Z0-9-]+)?$/.test(m.coverImage))||(m.coverImage.length<=45000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(m.coverImage)))?m.coverImage:"";
 return {workout:{kind:"levelup-workout",version:1,plan:{name:text(p.name,120),description:text(p.description,2000),days,programDetails:{focus:text(m.focus,60),difficulty:text(m.difficulty,60),equipment:text(m.equipment,60),coverImage:cover}},customExercises:[...used.values()]}};
}
export function publicWorkout(input){return validatePublicWorkout(input).workout||null;}
export async function communityRoute({request,env,url,user,json,readJson,isAdmin}){
 const reply=(v,s=200)=>json(v,s,request,env),db=env.DB,method=request.method;
 const match=url.pathname.match(/^\/v1\/community-programs(?:\/([a-z0-9-]+))?(?:\/(report|moderate))?$/);
 if(!match)return reply({error:"Not found"},404);
 const [,id,action]=match;
 const profileFields="public_id,username,display_name,bio,instagram,youtube,website,photo";
 const profileFor=owner=>db.prepare("SELECT "+profileFields+" FROM community_creator_profiles WHERE owner_id=?").bind(owner).first();
 const profileView=p=>p?{id:p.public_id,username:p.username,displayName:p.display_name,bio:p.bio,instagram:p.instagram,youtube:p.youtube,website:p.website,photo:p.photo}:null;
 if(id==="profile"&&!action){
  if(!user)return reply({error:"Sign in required"},401);
  if(method==="GET")return reply({profile:profileView(await profileFor(user.id))});
  if(method==="PUT"){
   const b=await readJson(request,150000),username=text(b?.username,30).toLowerCase(),name=text(b?.displayName,40),bio=text(b?.bio,500);
   if(!/^[a-z0-9_]{3,30}$/.test(username)||!name)return reply({error:"Enter a display name and a username of 3–30 letters, numbers or underscores."},400);
   const links=[];
   for(const k of ["instagram","youtube","website"]){const s=text(b?.[k],500);if(s){try{const u=new URL(s);if(u.protocol!=="https:"||u.username||u.password)throw Error();if(k==="instagram"&&!["instagram.com","www.instagram.com"].includes(u.hostname))throw Error();if(k==="youtube"&&!["youtube.com","www.youtube.com","youtu.be"].includes(u.hostname))throw Error();}catch{return reply({error:"Use valid HTTPS social links."},400)}}links.push(s);}
   const photo=typeof b?.photo==="string"?b.photo:"";
   if(photo&&(photo.length>120000||!photo.startsWith("data:image/jpeg;base64,")||!/^[A-Za-z0-9+/]+={0,2}$/.test(photo.slice(23))))return reply({error:"Invalid profile photograph."},400);
   const existing=await profileFor(user.id),taken=await db.prepare("SELECT owner_id FROM community_creator_profiles WHERE username=? COLLATE NOCASE").bind(username).first();
   if(taken&&taken.owner_id!==user.id)return reply({error:"Username already taken."},409);
   try{await db.prepare("INSERT INTO community_creator_profiles(owner_id,public_id,username,display_name,bio,instagram,youtube,website,photo,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(owner_id) DO UPDATE SET username=excluded.username,display_name=excluded.display_name,bio=excluded.bio,instagram=excluded.instagram,youtube=excluded.youtube,website=excluded.website,photo=excluded.photo,updated_at=excluded.updated_at").bind(user.id,existing?.public_id||crypto.randomUUID(),username,name,bio,...links,photo,new Date().toISOString()).run();}catch(e){if(/unique/i.test(String(e)))return reply({error:"Username already taken."},409);throw e;}
   return reply({profile:profileView(await profileFor(user.id))});
  }
  return reply({error:"Not found"},404);
 }
 if(id?.startsWith("creator-")&&!action&&method==="GET"){
  const p=await db.prepare("SELECT "+profileFields+" FROM community_creator_profiles WHERE public_id=? AND EXISTS(SELECT 1 FROM community_programs WHERE owner_id=community_creator_profiles.owner_id AND status='public')").bind(id.slice(8)).first();
  if(!p)return reply({error:"Creator not found"},404);
  const rows=await db.prepare("SELECT id,creator_name,payload_json,created_at,updated_at FROM community_programs WHERE owner_id=(SELECT owner_id FROM community_creator_profiles WHERE public_id=?) AND status='public' ORDER BY created_at DESC LIMIT 100").bind(p.public_id).all();
  return reply({profile:profileView(p),programs:(rows.results||[]).map(r=>({id:r.id,creatorName:p.display_name,creatorId:p.public_id,workout:JSON.parse(r.payload_json),createdAt:r.created_at,updatedAt:r.updated_at}))});
 }
 const cols="id,creator_name,payload_json,created_at,updated_at,(SELECT display_name FROM community_creator_profiles WHERE owner_id=community_programs.owner_id) AS profile_name,(SELECT public_id FROM community_creator_profiles WHERE owner_id=community_programs.owner_id) AS creator_id";
 const project=r=>({id:r.id,creatorName:r.profile_name||r.creator_name,creatorId:r.creator_id||null,workout:JSON.parse(r.payload_json),createdAt:r.created_at,updatedAt:r.updated_at});
 if(!id&&method==="GET"){
  const offset=integer(url.searchParams.get("offset"),0,10000);
  const rows=await db.prepare("SELECT "+cols+" FROM community_programs WHERE status='public' ORDER BY created_at DESC,id LIMIT 21 OFFSET ?").bind(offset).all();
  return reply({programs:(rows.results||[]).slice(0,20).map(project),hasMore:(rows.results||[]).length>20});
 }
 if(id==="mine"&&method==="GET"){
  if(!user)return reply({error:"Sign in required"},401);
  const rows=await db.prepare("SELECT "+cols+",status FROM community_programs WHERE owner_id=? ORDER BY updated_at DESC LIMIT 100").bind(user.id).all();
  return reply({programs:(rows.results||[]).map(r=>({...project(r),status:r.status}))});
 }
 if(id&&!action&&method==="GET"){
  const r=await db.prepare("SELECT "+cols+" FROM community_programs WHERE id=? AND status='public'").bind(id).first();
  return r?reply({program:project(r)}):reply({error:"Not found"},404);
 }
 if(!user)return reply({error:"Sign in required"},401);
 if(!id&&method==="POST"){
  const b=await readJson(request,200000),profile=await profileFor(user.id),name=profile?.display_name;
  if(!name)return reply({error:"Save your creator profile before submitting."},400);
  if(b?.permissionConfirmed!==true)return reply({error:"Confirm you have permission to distribute this program."},400);
  const result=validatePublicWorkout(b?.workout),workout=result.workout;
  if(!workout)return reply({error:result.error},400);
  const count=await db.prepare("SELECT COUNT(*) AS n FROM community_programs WHERE owner_id=?").bind(user.id).first();
  if(Number(count?.n)>=20)return reply({error:"Publication limit reached"},429);
  const id="community-"+crypto.randomUUID(),now=new Date().toISOString();
  await db.prepare("INSERT INTO community_programs(id,owner_id,creator_name,payload_json,status,created_at,updated_at) VALUES(?,?,?,?,'pending',?,?)").bind(id,user.id,name,JSON.stringify(workout),now,now).run();
  return reply({id,status:"pending"},201);
 }
 if(id&&!action&&method==="DELETE"){
  await db.prepare("UPDATE community_programs SET status='withdrawn',updated_at=? WHERE id=? AND owner_id=?").bind(new Date().toISOString(),id,user.id).run();
  return reply({ok:true});
 }
 if(id&&action==="report"&&method==="POST"){
  const row=await db.prepare("SELECT id FROM community_programs WHERE id=? AND status='public'").bind(id).first();
  if(!row)return reply({error:"Not found"},404);
  await db.prepare("INSERT OR IGNORE INTO community_program_reports(program_id,reporter_id,created_at) VALUES(?,?,?)").bind(id,user.id,new Date().toISOString()).run();
  return reply({ok:true});
 }
 if(action==="moderate"&&!isAdmin)return reply({error:"Administrator access required. Sign in with your authorized owner account."},403);
 if(id==="queue"&&action==="moderate"&&method==="GET"&&isAdmin){
  const filter=url.searchParams.get("status")||"review";
  const clauses={review:"(status='pending' OR (status='public' AND EXISTS(SELECT 1 FROM community_program_reports WHERE program_id=community_programs.id)))",pending:"status='pending'",public:"status='public'",hidden:"status='hidden'",withdrawn:"status='withdrawn'",reported:"status='public' AND EXISTS(SELECT 1 FROM community_program_reports WHERE program_id=community_programs.id)",all:"1=1"};
  if(!Object.prototype.hasOwnProperty.call(clauses,filter))return reply({error:"Invalid status filter"},400);
  const offset=integer(url.searchParams.get("offset"),0,100000);
  const counts=await db.prepare("SELECT status,COUNT(*) AS n FROM community_programs GROUP BY status").all();
  const reported=await db.prepare("SELECT COUNT(*) AS n FROM community_programs WHERE status='public' AND EXISTS(SELECT 1 FROM community_program_reports WHERE program_id=community_programs.id)").first();
  const rows=await db.prepare("SELECT "+cols+",status,(SELECT COUNT(*) FROM community_program_reports WHERE program_id=community_programs.id) AS reports FROM community_programs WHERE "+clauses[filter]+" ORDER BY updated_at DESC,id LIMIT 101 OFFSET ?").bind(offset).all();
  return reply({programs:(rows.results||[]).slice(0,100).map(r=>({...project(r),status:r.status,reports:Number(r.reports)||0})),counts:{...Object.fromEntries((counts.results||[]).map(r=>[r.status,Number(r.n)])),reported:Number(reported?.n)||0},hasMore:(rows.results||[]).length>100});
 }
 if(id&&action==="moderate"&&method==="PUT"&&isAdmin){
  const b=await readJson(request,1024);
  if(!["public","hidden"].includes(b?.status))return reply({error:"Invalid status"},400);
  const result=await db.prepare("UPDATE community_programs SET status=?,updated_at=? WHERE id=? AND status IN ('pending','public','hidden')").bind(b.status,new Date().toISOString(),id).run();
  if(!result.meta?.changes)return reply({error:"Publication not found or already withdrawn."},409);
  return reply({ok:true});
 }
 return reply({error:"Not found"},404);
}
