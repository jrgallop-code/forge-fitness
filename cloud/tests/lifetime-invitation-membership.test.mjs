import test from 'node:test';
import assert from 'node:assert/strict';
import {lifetimeEmailContent,sendLifetimeInvitation,LIFETIME_STORE_URL} from '../src/lifetime-invitation-email.js';
test('invitation uses hosted art, direct store link and verified signup instructions',()=>{
 const c=lifetimeEmailContent();
 assert.ok(c.html.includes("assets/lifetime-email-hero.jpg"));
 assert.ok(c.html.includes(LIFETIME_STORE_URL));
 assert.match(c.text,/verified email/);
 assert.match(c.html,/font-size:23px/);
 assert.match(c.html,/Training that fits you/);
 assert.match(lifetimeEmailContent({test:true}).subject,/^\[TEST\]/);
 assert.match(lifetimeEmailContent({test:true}).html,/no membership was granted/);
});
test('provider receives branded sender and test tag; missing credentials fail safely',async()=>{
 assert.equal((await sendLifetimeInvitation({},'test@example.com')).status,'failed');
 const old=globalThis.fetch;
 try{
 globalThis.fetch=async (url,options)=>{
 assert.equal(url,'https://api.resend.com/emails');
 const body=JSON.parse(options.body);
 assert.equal(body.from,'Level Up <support@leveluphypertrophy.com>');
 assert.deepEqual(body.to,['test@example.com']);
 assert.equal(body.tags[0].value,'lifetime_test');
 return Response.json({id:'mock-id'});
 };
 assert.deepEqual(await sendLifetimeInvitation({RESEND_API_KEY:'fake'},'test@example.com',{test:true}),{status:'accepted',id:'mock-id'});
 }finally{globalThis.fetch=old;}
});

test('community and Canadian founder note appear in both email formats without requiring promotion',()=>{
 const c=lifetimeEmailContent();
 for(const body of [c.html,c.text]){
  assert.match(body,/Publish your workout routines/);
  assert.match(body,/Canadian-owned/);
  assert.match(body,/no obligation to post/);
 }
});

test('email has exactly one App Store badge and retains activation instructions',()=>{
 const {html}=lifetimeEmailContent();
 assert.equal(html.split('href="'+LIFETIME_STORE_URL+'"').length-1,1);
 assert.match(html,/tools\.applemediaservices\.com\/api\/badges\/download-on-the-app-store/);
 assert.match(html,/alt="Download on the App Store"/);
 assert.match(html,/same verified email address/);
});
