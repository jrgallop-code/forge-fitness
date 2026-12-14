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
 assert.ok(read("js/more/account-cloud-ui.js").includes('${founderBadgeMarkup()}'));
});
