import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {gzipSync} from "node:zlib";
import {readFileSync} from "node:fs";
import {parseOfferReport,getOfferReport,reportSQL,reportDays,chooseDays} from "../../scripts/import-apple-offer-reports.mjs";
import {reconcileOffers,saveOfferReportConfig} from "../src/apple-offer-report.js";
import {provisionAdCode,REFERENCE} from "../../scripts/create-apple-ad-offer.mjs";
const day="2026-12-28";
const header="Date\tApp Apple ID\tOffer Reference Name\tOffer Code\tTerritory\tRedemptions\n";
const row=(code,count,territory="CA",app="6810024008",reference=REFERENCE,d=day)=>[d,app,reference,code,territory,count].join("\t")+"\n";
const input=header+row("LEVELUP30",2)+row("LEVELUP30",3,"US")+row("LEVELUPADS30",4)+row("LEVELUPADS30",20,"CA","1")+row("other",2);
test("official report aggregates by approved codes, not accounts, and validates report schema and date",async()=>{
 const totals=parseOfferReport(input,day);
 assert.deepEqual(Object.fromEntries(totals),{LEVELUP30:5,LEVELUPADS30:4,OTHER:2});
 assert.throws(()=>parseOfferReport(input,"2026-12-29"),/date mismatch/);
 assert.throws(()=>parseOfferReport("unexpected",day),/schema/);
 assert.equal(await getOfferReport(()=>"token","123456",day,async()=>new Response("",{status:404})),null);
 const r=await getOfferReport(()=>"token","123456",day,async u=>{assert.equal(u.searchParams.get("filter[reportType]"),"SUBSCRIPTION_OFFER_CODE_REDEMPTION");return new Response(gzipSync(input));});
 assert.deepEqual(r,totals);
});
test("repeat imports replace daily aggregates; official and live totals are never added",async()=>{
 const sql=new DatabaseSync(":memory:");
 sql.exec(readFileSync(new URL("../migrations/20261230_zz_apple_offer_reports.sql",import.meta.url),"utf8"));
 const db={prepare:q=>{const f=(...a)=>({all:()=>({results:sql.prepare(q).all(...a)}),run:()=>sql.prepare(q).run(...a)});return {...f(),bind:f};}};
 assert.equal(await saveOfferReportConfig(db,"invalid"),false);
 assert.equal(await saveOfferReportConfig(db,"123456"),true);
 const totals=parseOfferReport(input,day);
 for(let i=0;i<2;i++)sql.exec(reportSQL(day,totals,"2026-12-30T17:00:00Z").join("\n"));
 const live=[{redeemed_ms:Date.parse("2026-12-29T04:00:00Z")},{redeemed_ms:Date.parse("2026-12-30T12:00:00Z")}];
 const r=await reconcileOffers(db,live,Date.parse("2026-12-30T18:00:00Z"));
 assert.equal(r.official,11);assert.equal(r.live,2);assert.equal(r.confirmedMinimum,11);
 assert.equal(r.days.find(x=>x.day===day).live,1);
 assert.equal(r.days.find(x=>x.day==="2026-12-30").official,null);
 assert.equal(r.vendorConfigured,true);assert.ok(!JSON.stringify(r).includes("123456"));
 assert.deepEqual(reportDays(Date.parse("2026-12-29T04:00:00Z")),["2026-12-27"]);
 assert.equal(chooseDays(["2026-12-27",day],new Set([day])).length,2);
});
test("ad code creation only adds approved code to existing offer and never changes original",async()=>{
 const original={attributes:{customCode:"LEVELUP30",active:true,expirationDate:"2027-01-31",numberOfCodes:500}};
 const ad={attributes:{customCode:"LEVELUPADS30",active:true,expirationDate:"2027-01-31",numberOfCodes:500}};
 let created=false,posts=0;
 const request=async(path,body)=>{
  if(body){assert.equal(path,"/v1/subscriptionOfferCodeCustomCodes");assert.deepEqual(body.data.attributes,{customCode:"LEVELUPADS30",numberOfCodes:500,expirationDate:"2027-01-31"});posts++;created=true;return {};}
  if(path.includes("subscriptionGroups?"))return {data:[{id:"group"}]};
  if(path.includes("/subscriptions?"))return {data:[{id:"plan",attributes:{productId:"levelup.pro.monthly"}}]};
  if(path.includes("/offerCodes?"))return {data:[{id:"offer",attributes:{name:REFERENCE,active:true,offerMode:"FREE_TRIAL",duration:"ONE_MONTH",numberOfPeriods:1}}]};
  if(path.includes("/customCodes?"))return {data:created?[original,ad]:[original]};
  throw Error("Unexpected path");
 };
 assert.equal((await provisionAdCode(request)).state,"created_verified");
 assert.equal((await provisionAdCode(request)).state,"already_verified");assert.equal(posts,1);
});
