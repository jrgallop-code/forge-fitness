import { createPrivateKey, sign } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const APP_ID="6810024008", BASE="https://api.appstoreconnect.apple.com";
const isoDay=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v));
const key=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,"");
const day=86400000;
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
const b64=x=>Buffer.from(JSON.stringify(x)).toString("base64url");

export function parseTSV(input){
 const rows=[];let row=[],field="",quoted=false;
 for(let i=0;i<input.length;i++){
  const ch=input[i];
  if(quoted){if(ch==='"'&&input[i+1]==='"'){field+='"';i++;}else if(ch==='"')quoted=false;else field+=ch;continue;}
  if(ch==='"'&&!field){quoted=true;continue;}
  if(ch==="\t"){row.push(field);field="";continue;}
  if(ch==="\n"){row.push(field.replace(/\r$/,""));rows.push(row);row=[];field="";continue;}
  field+=ch;
 }
 if(quoted)throw Error("Malformed Apple report.");
 if(field||row.length){row.push(field.replace(/\r$/,""));rows.push(row);}
 return rows.filter(r=>r.some(Boolean));
}
function count(v){if(!/^\d+$/.test(String(v)))throw Error("Missing or invalid Apple count.");const n=Number(v);if(!Number.isSafeInteger(n))throw Error("Invalid Apple count.");return n;}
export function reportKind(name){
 const n=name.toLowerCase().trim();if(/detailed|context|performance/.test(n))return null;
 if(/^app sessions(?: standard)?$/.test(n))return "sessions";
 if(/^app store installations and deletions(?: standard)?$/.test(n))return "installs";
 if(/^app store opt[- ]in(?: standard)?$/.test(n))return "optin";
 return null;
}
export function aggregateSegments(kind,segments){
 const out=new Map();
 for(const text of segments){
  const [head,...rows]=parseTSV(text);if(!head)continue;
  const cols=new Map(head.map((v,i)=>[key(v),i]));
  const required=kind==="sessions"?["date","appappleidentifier","sessions","totalsessionduration","uniquedevices"]:kind==="installs"?["date","appappleidentifier","event","counts"]:["date","appappleidentifier","downloadingusers","usersoptingin"];
  if(required.some(k=>!cols.has(k)))throw Error("Unexpected Apple report schema: "+kind);
  for(const row of rows){
   if(row.length!==head.length)throw Error("Malformed Apple report row.");
   const get=k=>row[cols.get(k)];
   if(get("appappleidentifier")!==APP_ID)throw Error("Apple report app mismatch.");
   const d=get("date");if(!isoDay(d))throw Error("Invalid Apple date.");
   if(!out.has(d))out.set(d,kind==="sessions"?{sessions:0,durationSeconds:0,deviceRowSum:0,rows:0}:kind==="installs"?{installs:null,deletions:null}:{downloadingUsers:0,usersOptingIn:0,rows:0});
   const m=out.get(d);
   if(kind==="sessions"){m.sessions+=count(get("sessions"));m.durationSeconds+=count(get("totalsessionduration"));m.deviceRowSum+=count(get("uniquedevices"));m.rows++;}
   else if(kind==="installs"){const event=get("event").toLowerCase();if(event==="install")m.installs=(m.installs??0)+count(get("counts"));else if(event==="delete")m.deletions=(m.deletions??0)+count(get("counts"));else throw Error("Unexpected Apple installation event.");}
   else {m.downloadingUsers+=count(get("downloadingusers"));m.usersOptingIn+=count(get("usersoptingin"));m.rows++;}
  }
 }
 return out;
}
export function upsert(kind,granularity,date,processing,metrics){
 if(!["sessions","installs","optin"].includes(kind)||!["DAILY","WEEKLY","MONTHLY"].includes(granularity)||!isoDay(date)||!isoDay(processing))throw Error("Invalid report key.");
 return "INSERT INTO apple_aggregate_analytics(report,granularity,day,processing_day,metrics_json) VALUES("+[kind,granularity,date,processing,JSON.stringify(metrics)].map(quote).join(",")+") ON CONFLICT(report,granularity,day) DO UPDATE SET processing_day=excluded.processing_day,metrics_json=excluded.metrics_json WHERE excluded.processing_day>=apple_aggregate_analytics.processing_day;";
}
function auth(env){
 const id=env.APP_STORE_CONNECT_KEY_ID,issuer=env.APP_STORE_CONNECT_ISSUER_ID,pem=env.APP_STORE_CONNECT_PRIVATE_KEY;
 if(!id||!issuer||!pem)throw Error("missing_credentials");
 const k=createPrivateKey(pem.replace(/\\n/g,"\n"));
 return ()=>{const now=Math.floor(Date.now()/1000);const body=b64({alg:"ES256",kid:id,typ:"JWT"})+"."+b64({iss:issuer,iat:now,exp:now+600,aud:"appstoreconnect-v1"});return body+"."+sign("sha256",Buffer.from(body),{key:k,dsaEncoding:"ieee-p1363"}).toString("base64url");};
}
async function api(token,path,body){
 const u=new URL(path,BASE);if(u.origin!==BASE)throw Error("Unexpected Apple API origin.");
 const r=await fetch(u,{method:body?"POST":"GET",redirect:"error",headers:{Authorization:"Bearer "+token(),"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Object.assign(Error("Apple API HTTP "+r.status),{status:r.status});
 return r.json();
}
async function list(token,path){
 let next=path;const data=[];
 for(let page=0;next&&page<20;page++){const r=await api(token,next);data.push(...(r.data||[]));next=r.links?.next||null;}
 if(next)throw Error("Apple report pagination limit reached.");
 return data;
}
async function segmentText(segment){
 const u=new URL(segment.attributes.url);if(u.protocol!=="https:")throw Error("Invalid report download URL.");
 if(Number(segment.attributes.sizeInBytes)>16*1024*1024)throw Error("Report segment too large.");
 // The signed URL is used only for the download. Never send API credentials to it.
 const r=await fetch(u,{redirect:"error",signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error("Apple report download failed.");
 const buf=Buffer.from(await r.arrayBuffer());if(buf.length>16*1024*1024)throw Error("Report segment too large.");
 return (buf[0]===31&&buf[1]===139?gunzipSync(buf,{maxOutputLength:64*1024*1024}):buf).toString("utf8").replace(/^\uFEFF/,"");
}
export async function fetchReports(env,now=Date.now()){
 const token=auth(env),sql=[];
 const requests=await list(token,"/v1/apps/"+APP_ID+"/analyticsReportRequests?filter%5BaccessType%5D=ONGOING&limit=200");
 let request=requests.find(r=>r.attributes?.accessType==="ONGOING"&&!r.attributes?.stoppedDueToInactivity);
 if(!request){
  const created=await api(token,"/v1/analyticsReportRequests",{data:{type:"analyticsReportRequests",attributes:{accessType:"ONGOING"},relationships:{app:{data:{type:"apps",id:APP_ID}}}}});
  request=created.data;
 }
 const reports=await list(token,"/v1/analyticsReportRequests/"+encodeURIComponent(request.id)+"/reports?limit=200");
 const found=new Set();let count=0;
 for(const report of reports){
  const kind=reportKind(report.attributes?.name||"");if(!kind||found.has(kind))continue;found.add(kind);
  for(const granularity of kind==="sessions"?["DAILY","WEEKLY","MONTHLY"]:["DAILY"]){
   const all=await list(token,"/v1/analyticsReports/"+encodeURIComponent(report.id)+"/instances?filter%5Bgranularity%5D="+granularity+"&limit=200");
   const cutoff=new Date(now-(granularity==="DAILY"?14:60)*day).toISOString().slice(0,10);
   const instances=all.filter(i=>isoDay(i.attributes?.processingDate)&&i.attributes.processingDate>=cutoff).sort((a,b)=>b.attributes.processingDate.localeCompare(a.attributes.processingDate)).slice(0,granularity==="DAILY"?14:8);
   const seen=new Set();
   for(const instance of instances){
    const parts=await list(token,"/v1/analyticsReportInstances/"+encodeURIComponent(instance.id)+"/segments?limit=200");
    if(!parts.length)continue;
    const segments=[];for(const part of parts)segments.push(await segmentText(part));
    for(const [d,m] of aggregateSegments(kind,segments)){
     if(seen.has(d))continue;seen.add(d);sql.push(upsert(kind,granularity,d,instance.attributes.processingDate,m));count++;
    }
   }
  }
 }
 return {sql,count,state:count?"ready":"awaiting_reports"};
}
async function main(){
 const out=process.argv[2];if(!out)throw Error("Specify a private SQL output path.");
 let result;
 try{result=await fetchReports(process.env);}
 catch(e){result={sql:[],count:0,state:e.message==="missing_credentials"?"missing_credentials":e.status===401||e.status===403?"permission_required":"sync_error"};console.error("Apple analytics sync state: "+result.state);process.exitCode=1;}
 const status="INSERT INTO apple_analytics_sync_status(id,checked_at,state,report_count) VALUES(1,"+quote(new Date().toISOString())+","+quote(result.state)+","+result.count+") ON CONFLICT(id) DO UPDATE SET checked_at=excluded.checked_at,state=excluded.state,report_count=excluded.report_count;";
 writeFileSync(out,[...result.sql,status].join("\n")+"\n",{mode:0o600});
 console.log("Apple aggregate report partitions processed: "+result.count+" ("+result.state+")");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
