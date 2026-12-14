import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("founder display uses verified membership",()=>{
 const source=read("js/core/membership-simulator.js");
 assert.ok(source.includes('membershipMode()==="founder"'));
 assert.ok(!source.includes("Membership Simulator"));
});
test("founder card and account badge are connected to More",()=>{
 const more=read("js/more/more-ui-v2.js");
 assert.ok(more.includes('${renderFounderCard()}'));
 assert.ok(more.includes('page === "founder-membership"'));
 assert.ok(read("js/more/account-cloud-ui.js").includes('account-membership'));
});
test("membership card states and dates",()=>{
 const source=read("js/more/account-cloud-ui.js");
 const card=Function(source.slice(source.indexOf("const displayDate="),source.indexOf("export function membershipBadge")).replace("export function","function")+"; return cardInfo")();
 const expires=Date.now()+1.5*86400000;
 for(const [mode,title] of Object.entries({founder:"Founding Member",free:"Free",referral:"Referral Pro",lifetime:"Lifetime Pro",pro:"Pro"})){
  assert.equal(card({mode}).title,title);
 }
 for(const plan of ["Monthly","Annual"])assert.equal(card({mode:"pro",product:"levelup.pro."+plan.toLowerCase()}).title,"Pro · "+plan);
 assert.match(card({mode:"pro",expires,trial:true}).detail,/2 days left/);
 assert.match(card({mode:"referral",expires}).detail,/Complimentary until/);
 assert.match(card({mode:"founder",since:"2026-09-15",testing:true}).caption,/Sandbox test · Member since/);
 assert.equal(card({mode:"free",since:"invalid"}).caption,"");
 assert.ok(read("js/more/more-ui-v2.js").includes('${membershipBadge()}'));
});
