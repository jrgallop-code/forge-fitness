import {gunzipSync} from "node:zlib";
import {readFileSync,writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {parseTSV} from "./import-apple-analytics.mjs";
import {ascToken,REFERENCE,SOURCE,AD_CODE} from "./create-apple-ad-offer.mjs";
const APP="6810024008",BASE="https://api.appstoreconnect.apple.com",START="2026-12-27",END="2027-01-31";
const DAY=86400000;
const quote=s=>"'"+String(s).replaceAll("'","''")+"'";
export const validDay=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const field=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,"");
export function pacificDay(instant){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date(instant));return ["year","month","day"].map(k=>p.find(x=>x.type===k).value).join("-");}
export function reportDays(now=Date.now()){
 const previous=new Date(Date.parse(pacificDay(now))-DAY).toISOString().slice(0,10);
 const end=previous<END?previous:END;
 const out=[];for(let t=Date.parse(START);t<=Date.parse(end);t+=DAY)out.push(new Date(t).toISOString().slice(0,10));return out;
}
export function parseOfferReport(input,requestedDay){
 if(!validDay(requestedDay))throw Error("Invalid report date");
 const [header,...rows]=parseTSV(input.replace(/^\uFEFF/,""));
 if(!header)throw Error("Empty report");
 const cols=new Map(header.map((v,i)=>[field(v),i]));
 for(const k of ["date","appappleid","offerreferencename","offercode","redemptions"])if(!cols.has(k))throw Error("Unexpected Apple offer report schema");
 const totals=new Map([[SOURCE,0],[AD_CODE,0],["OTHER",0]]);
 for(const row of rows){
  if(row.length!==header.length)throw Error("Malformed Apple report row");
  const get=k=>row[cols.get(k)];
  const rawDate=get("date");const parts=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(rawDate);const normalized=parts?parts[3]+"-"+parts[1].padStart(2,"0")+"-"+parts[2].padStart(2,"0"):rawDate;
  if(normalized!==requestedDay)throw Error("Report date mismatch");
  if(get("appappleid")!==APP||get("offerreferencename")!==REFERENCE)continue;
  const raw=get("redemptions");if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))throw Error("Invalid redemption count");
  const code=get("offercode");const bucket=[SOURCE,AD_CODE].includes(code)?code:"OTHER";
  const sum=totals.get(bucket)+Number(raw);if(!Number.isSafeInteger(sum))throw Error("Invalid redemption total");totals.set(bucket,sum);
 }
 return totals;
}
export function reportSQL(day,totals,checked){
 if(!validDay(day)||!totals||totals.size!==3)throw Error("Invalid day partition");
 const sql=[`INSERT INTO apple_offer_report_days(day,imported_at) VALUES(${quote(day)},${quote(checked)}) ON CONFLICT(day) DO UPDATE SET imported_at=excluded.imported_at WHERE excluded.imported_at>=apple_offer_report_days.imported_at;`];
 // One row per approved code/bucket/day; replace rather than add on retry.
 for(const code of [SOURCE,AD_CODE,"OTHER"]){const n=totals.get(code);if(!Number.isSafeInteger(n)||n<0)throw Error("Invalid aggregate");
 sql.push(`INSERT INTO apple_offer_report_totals(day,offer_reference,code,redemptions) VALUES(${quote(day)},${quote(REFERENCE)},${quote(code)},${n}) ON CONFLICT(day,offer_reference,code) DO UPDATE SET redemptions=excluded.redemptions;`);}
 return sql;
}
export async function getOfferReport(token,vendor,day,fetcher=fetch){
 if(!/^\d{5,20}$/.test(vendor)||!validDay(day))throw Error("Invalid report request");
 const u=new URL("/v1/salesReports",BASE);
 for(const [key,val] of Object.entries({frequency:"DAILY",reportDate:day,reportSubType:"SUMMARY",reportType:"SUBSCRIPTION_OFFER_CODE_REDEMPTION",vendorNumber:vendor,version:"1_0"}))u.searchParams.set("filter["+key+"]",val);
 const r=await fetcher(u,{redirect:"error",headers:{Authorization:"Bearer "+token(),"Accept":"application/a-gzip"},signal:AbortSignal.timeout(30000)});
 // Apple returns no report if no redemptions; a missing file alone cannot prove zero.
 if(r.status===404)return null;
 if(!r.ok)throw Object.assign(Error("Apple report HTTP "+r.status),{status:r.status});
 const data=Buffer.from(await r.arrayBuffer());if(data.length>10*1024*1024)throw Error("Apple report oversized");
 const decoded=data[0]===31&&data[1]===139?gunzipSync(data,{maxOutputLength:32*1024*1024}):data;
 return parseOfferReport(decoded.toString("utf8"),day);
}
export function chooseDays(days,imported){
 // Retry missing dates and the last seven report dates for Apple corrections;
 // cap first-run backfill at the complete 36-day approved campaign.
 const recent=new Set(days.slice(-7));return days.filter(d=>!imported.has(d)||recent.has(d));
}
function statusSQL(checked,state,count,missing,latest){return `INSERT INTO apple_offer_report_sync(id,checked_at,state,imported_days,unavailable_days,latest_report_day) VALUES(1,${quote(checked)},${quote(state)},${count},${missing},${latest?quote(latest):"NULL"}) ON CONFLICT(id) DO UPDATE SET checked_at=excluded.checked_at,state=excluded.state,imported_days=excluded.imported_days,unavailable_days=excluded.unavailable_days,latest_report_day=COALESCE(excluded.latest_report_day,apple_offer_report_sync.latest_report_day);`;}
async function main(){
 const [configFile,out]=process.argv.slice(2);if(!configFile||!out)throw Error("Specify private config and SQL paths");
 const config=JSON.parse(readFileSync(configFile,"utf8"));
 const results=Array.isArray(config)?config[0]?.results:config.results;
 if(!Array.isArray(results))throw Error("D1 configuration unavailable");
 const vendor=String(process.env.APP_STORE_CONNECT_VENDOR_NUMBER||results.find(r=>r.kind==="vendor")?.value||"").trim();
 const imported=new Set(results.filter(r=>r.kind==="day").map(r=>r.value));
 const checked=new Date().toISOString();const days=chooseDays(reportDays(),imported);
 const sql=[];let count=0,missing=0,latest=null,state="ready";
 try{
  if(!/^\d{5,20}$/.test(vendor)){state="missing_vendor";}
  else{
   const token=ascToken(process.env);
   for(const day of days){const totals=await getOfferReport(token,vendor,day);if(totals===null){missing++;continue;}sql.push(...reportSQL(day,totals,checked));count++;latest=day;}
   state=count?"ready":missing?"awaiting_reports":imported.size?"ready":"awaiting_reports";
  }
 }catch(e){state=e.message==="App Store Connect credentials missing"?"missing_credentials":e.status===401||e.status===403?"permission_required":"sync_error";process.exitCode=1;}
 sql.push(statusSQL(checked,state,count,missing,latest));
 writeFileSync(out,sql.join("\n")+"\n",{mode:0o600});
 console.log("Apple offer report sync: "+state+"; imported "+count+" day(s), "+missing+" unavailable.");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
