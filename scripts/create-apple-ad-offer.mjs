import {createPrivateKey,sign} from "node:crypto";
import {pathToFileURL} from "node:url";
const BASE="https://api.appstoreconnect.apple.com",APP="6810024008",PRODUCT="levelup.pro.monthly";
export const AD_CODE="LEVELUPADS30",SOURCE="LEVELUP30",REFERENCE="New Year 2027 - LEVELUP30",EXPIRY="2027-01-31",LIMIT=500;
const encode=x=>Buffer.from(JSON.stringify(x)).toString("base64url");
export function ascToken(env){
 const id=env.APP_STORE_CONNECT_KEY_ID,issuer=env.APP_STORE_CONNECT_ISSUER_ID,pem=env.APP_STORE_CONNECT_PRIVATE_KEY;
 if(!id||!issuer||!pem)throw Error("App Store Connect credentials missing");
 const key=createPrivateKey(pem.replace(/\\n/g,"\n"));
 return ()=>{const iat=Math.floor(Date.now()/1000);const data=encode({alg:"ES256",kid:id,typ:"JWT"})+"."+encode({iss:issuer,iat,exp:iat+600,aud:"appstoreconnect-v1"});return data+"."+sign("sha256",Buffer.from(data),{key,dsaEncoding:"ieee-p1363"}).toString("base64url");};
}
export function ascClient(token){
 return async(path,body)=>{
  const u=new URL(path,BASE);if(u.origin!==BASE)throw Error("Unexpected Apple API origin");
  const res=await fetch(u,{method:body?"POST":"GET",redirect:"error",headers:{Authorization:"Bearer "+token(),"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Object.assign(Error("Apple API HTTP "+res.status),{status:res.status});
  return res.json();
 };
}
async function list(request,path){
 const rows=[];let next=path;
 for(let i=0;next&&i<20;i++){const res=await request(next);if(!Array.isArray(res.data))throw Error("Unexpected Apple list response");rows.push(...res.data);next=res.links?.next||null;}
 if(next)throw Error("Apple pagination limit reached");
 return rows;
}
export async function provisionAdCode(request){
 const groups=await list(request,`/v1/apps/${APP}/subscriptionGroups?limit=200`);
 const plans=[];for(const group of groups)plans.push(...await list(request,`/v1/subscriptionGroups/${encodeURIComponent(group.id)}/subscriptions?limit=200`));
 const eligible=plans.filter(p=>p.attributes?.productId===PRODUCT);
 if(eligible.length!==1)throw Error("Expected one Level Up monthly product");
 const offers=await list(request,`/v1/subscriptions/${encodeURIComponent(eligible[0].id)}/offerCodes?limit=200`);
 const selected=offers.filter(o=>o.attributes?.name===REFERENCE&&o.attributes?.active===true);
 if(selected.length!==1)throw Error("Existing live campaign not verified");
 const offer=selected[0],attributes=offer.attributes;
 // Never create a different discount or duration.
 if(attributes.offerMode!=="FREE_TRIAL"||attributes.duration!=="ONE_MONTH"||Number(attributes.numberOfPeriods)!==1)throw Error("Existing campaign does not match approved one-month free offer");
 const path=`/v1/subscriptionOfferCodes/${encodeURIComponent(offer.id)}/customCodes?limit=200`;
 const codes=await list(request,path);
 if(!codes.some(c=>c.attributes?.customCode===SOURCE&&c.attributes?.active===true&&c.attributes?.expirationDate===EXPIRY))throw Error("Original active code/expiry not verified");
 const existing=codes.filter(c=>c.attributes?.customCode===AD_CODE);
 if(existing.length){
  if(existing.length===1&&existing[0].attributes.active===true&&existing[0].attributes.expirationDate===EXPIRY&&existing[0].attributes.numberOfCodes===LIMIT)return {state:"already_verified",code:AD_CODE};
  throw Error("Ad code already exists with different settings; no changes made");
 }
 await request("/v1/subscriptionOfferCodeCustomCodes",{data:{type:"subscriptionOfferCodeCustomCodes",attributes:{customCode:AD_CODE,numberOfCodes:LIMIT,expirationDate:EXPIRY},relationships:{offerCode:{data:{type:"subscriptionOfferCodes",id:offer.id}}}}});
 const rec=await list(request,path);
 if(!rec.some(c=>c.attributes?.customCode===AD_CODE&&c.attributes?.active===true&&c.attributes?.expirationDate===EXPIRY&&c.attributes?.numberOfCodes===LIMIT))throw Error("Created code not yet verified; check before sharing");
 return {state:"created_verified",code:AD_CODE};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const r=await provisionAdCode(ascClient(ascToken(process.env)));console.log("Apple ad offer: "+r.state+" "+r.code+" (500, expires 2027-01-31)");}
 catch(e){console.error("Apple ad offer not verified: "+e.message);process.exitCode=1;}
}
