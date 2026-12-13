import {referralStatus,claimCode,normalizeCode,queueReferralRewards,grantReferralAccess} from "./growth-program.js";
export async function growthApi(request,env,userId){
 const path=new URL(request.url).pathname;
 const origin=request.headers.get("Origin")||"";
 const allowed=String(env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).includes(origin);
 const headers={"Cache-Control":"no-store","Vary":"Origin","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Access-Control-Allow-Headers":"Authorization, Content-Type"};
 if(allowed)headers["Access-Control-Allow-Origin"]=origin;
 const json=(body,status=200)=>Response.json(body,{status,headers});
 if(request.method==="OPTIONS")return new Response(null,{status:allowed?204:403,headers});
 if(env.GROWTH_REFERRALS_ENABLED!=="true")return json({error:"Referrals not enabled"},503);
 if(!userId)return json({error:"Authentication required"},401);
 try{
 if(path==="/v1/growth/referral"&&request.method==="GET")return json(await referralStatus(env.DB,userId));
 if(path==="/v1/growth/referral/redeem"&&request.method==="POST"){
 const raw=await request.text();
 if(raw.length>1024)return json({error:"Invalid request"},400);
 let code;try{code=normalizeCode(JSON.parse(raw).code)}catch{return json({error:"Invalid referral code"},400)}
 const result=await claimCode(env.DB,userId,code);
 if(result.meta?.changes!==1){
 const existing=await env.DB.prepare("SELECT code FROM growth_attributions WHERE referred_user_id=?").bind(userId).first();
 if(existing?.code!==code)return json({error:"Code unavailable or account ineligible"},409);
 }
 await queueReferralRewards(env.DB,userId);
 const granted=await grantReferralAccess(env.DB,userId);
 return json({accepted:true,proGranted:granted,rewardStatus:granted?"granted":"pending"});
 }
 return json({error:"Not found"},404);
 }catch{return json({error:"Referral service unavailable"},503)}
}
