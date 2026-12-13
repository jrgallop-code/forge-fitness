import {earnedMilestones} from "./growth-program.js";
export default {async fetch(request){
 const url=new URL(request.url);
 if(request.method!=="GET"||url.pathname!=="/simulate")return Response.json({error:"Not found"},{status:404});
 const raw=url.searchParams.get("count")??"0";
 if(!/^\d{1,2}$/.test(raw)||Number(raw)>25)return Response.json({error:"Count must be 0–25"},{status:400});
 const count=Number(raw);
 return Response.json({simulation:true,qualifiedReferrals:count,earned:earnedMilestones(count),next:[3,10,25].find(n=>n>count)??null,realRewardsGranted:false},{headers:{"Cache-Control":"no-store"}});
}};