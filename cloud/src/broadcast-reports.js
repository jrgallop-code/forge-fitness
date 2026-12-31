import {requestProvider} from "./reactivation-campaign.js";

const BASE="/v1/admin/email/mass/broadcasts";
const NEW_ID="5bdd50e0-d83c-43c4-9e9f-e12b3f2daaad";
const OLD_ID="3cff67b0-908a-476c-bb05-5cf8acdf4657";
const REVIEW="https://apps.apple.com/app/id6810024008?action=write-review";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const KEYS=["sent","delivered","bounced","suppressed","unsubscribed","complained","failed","delivery_delayed","unique_opened","unique_clicked","opened","clicked"];
const count=n=>Number.isSafeInteger(n)&&n>=0?n:null;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const fail=(message,status=502)=>Object.assign(Error(message),{status});
const date=x=>typeof x==="string"&&Number.isFinite(Date.parse(x))?x:null;
const meta=b=>({id:b.id,name:String(b.name||b.subject||"Untitled campaign"),status:String(b.status||"unknown"),createdAt:date(b.created_at),sentAt:date(b.sent_at)});
function page(p){
 if(!Array.isArray(p?.data)||typeof p.has_more!=="boolean")throw fail("Resend returned an incomplete report.");
 return p;
}
function cursor(p){const id=p.data.at(-1)?.id;return p.has_more&&typeof id==="string"?id:null;}
function knownTracking(id){return id===NEW_ID?"enabled":id===OLD_ID?"disabled":"unknown";}
function linkLabel(url){
 if(url===REVIEW)return "App Store review";
 try{const u=new URL(url);if(!["http:","https:"].includes(u.protocol)||/unsubscribe/i.test(u.pathname))return null;return u.origin+u.pathname;}catch{return null;}
}
function linksFrom(data){return data.flatMap(item=>{
 const label=linkLabel(item.url);
 return label?[{label,review:item.url===REVIEW,clicks:count(item.clicks),uniqueClickers:count(item.unique_clicks)}]:[];
 });}
export async function broadcastReportRoute({request,env,user,isAdmin,json}){
 if(!user||isAdmin!==true)return json({error:"Admin access required."},403,request,env);
 const url=new URL(request.url),parts=url.pathname.slice(BASE.length).split("/").filter(Boolean);
 if(request.method!=="GET")return json({error:"Read-only reports."},405,request,env);
 try{
  if(url.pathname===BASE){
   const p=page(await requestProvider(env,"/broadcasts?limit=100"));
   return json({campaigns:p.data.filter(b=>UUID.test(b.id)).map(meta),hasMore:p.has_more},200,request,env);
  }
  if(!UUID.test(parts[0]||"")||parts.length>2||!["performance","recipients"].includes(parts[1]))throw fail("Unknown campaign report.",404);
  const [id,action]=parts,tracking=knownTracking(id);
  if(action==="recipients"){
   const type=url.searchParams.get("type");
   if(!["opened","clicked"].includes(type))throw fail("Invalid event type.",400);
   if(tracking==="disabled")throw fail("Tracking was disabled for this campaign.",409);
   const after=url.searchParams.get("after");
   if(after&&(after.length>256||!/^[A-Za-z0-9_+=/-]+$/.test(after)))throw fail("Invalid page cursor.",400);
   const q=new URLSearchParams({type,limit:"100"});if(after)q.set("after",after);
   const p=page(await requestProvider(env,"/broadcasts/"+id+"/recipients?"+q));
   return json({campaignId:id,type,tracking,recipients:p.data.map(r=>({email:String(r.email||""),count:count(r.count),clickedLinks:type==="clicked"?linksFrom(Array.isArray(r.clicked_links)?r.clicked_links:[]):[]})),next:cursor(p)},200,request,env);
  }
  const b=await requestProvider(env,"/broadcasts/"+id);
  if(b.id!==id)throw fail("Unexpected broadcast ID.");
  const counts=Object.fromEntries(KEYS.map(k=>[k,null]));
  let metricsAvailable=false,linksAvailable=false,links=[],notes=[];
  if(date(b.created_at)){
   try{
    await wait(650);
    const q=new URLSearchParams({broadcast_id:id,dimensions:"broadcast",start_date:new Date(b.created_at).toISOString(),metrics:KEYS.join(",")});
    const r=await requestProvider(env,"/emails/metrics?"+q);
    const rows=Array.isArray(r.data)?r.data.filter(x=>x.broadcast_id===id):[];
    if(rows.length===1){
     for(const k of KEYS){const n=count(rows[0][k]);counts[k]=(["unique_opened","unique_clicked","opened","clicked"].includes(k)&&tracking!=="enabled"&&(tracking==="disabled"||n===0))?null:n;}
     metricsAvailable=KEYS.some(k=>counts[k]!==null);
     if(b.status==="sent"&&!["sent","delivered","bounced","suppressed","failed"].some(k=>counts[k]>0)){for(const k of KEYS)counts[k]=null;metricsAvailable=false;}
    }
   }catch{}
  }
  if(!metricsAvailable)notes.push("Aggregate metrics are not available from Resend yet. Missing counts are not zero.");
  if(tracking!=="disabled"){
   try{
    await wait(650);
    const p=page(await requestProvider(env,"/broadcasts/"+id+"/clicked-links?limit=100"));
    links=linksFrom(p.data);linksAvailable=true;
    if(id===NEW_ID&&!p.has_more&&!links.some(l=>l.review))links.unshift({label:"App Store review",review:true,clicks:0,uniqueClickers:0});
    if(p.has_more)notes.push("Only the first 100 clicked links are shown.");
   }catch{notes.push("Link metrics are temporarily unavailable.");}
  }
  return json({campaign:{...meta(b),subject:String(b.subject||"")},tracking,counts,metricsAvailable,linksAvailable,links,notes,recipientCount:id===NEW_ID?496:null},200,request,env);
 }catch(e){return json({error:e.status?e.message:"Campaign reporting failed. Try again."},e.status||502,request,env);}
}
