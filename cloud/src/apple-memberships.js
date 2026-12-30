import {recordSale,recordTrialRenewal} from "./subscription-report.js";
import {recordCampaignRedemption,recordCampaignNotification} from "./apple-offer-campaign.js";
import {accountUUID} from "./apple-account.js";
export {accountUUID};
import { Buffer } from "node:buffer";

// Apple PKI, https://www.apple.com/certificateauthority/AppleRootCA-G3.cer
// SHA-256 63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179
const root=Buffer.from("MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwSQXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9uIEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcNMTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBSb290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9yaXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtfTjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySrMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gAMGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM6BgD56KyKA==","base64");
const bundle="com.leveluphypertrophy.app";
const products=new Set(["levelup.pro.annual","levelup.pro.monthly"]);
const verifiers=new Map();
export async function verifier(environment){
 const {SignedDataVerifier}=await import("@apple/app-store-server-library/dist/jws_verification.js");
 if(!verifiers.has(environment)){
  verifiers.set(environment,new SignedDataVerifier([root],false,environment,bundle,6810024008));
 }
 return verifiers.get(environment);
}
export async function appleAccess(db,id){
 const row=await db.prepare("SELECT expires_ms,transaction_id FROM apple_memberships WHERE account_token=? AND environment='Production' AND revoked=0 AND expires_ms>? ORDER BY expires_ms DESC LIMIT 1")
  .bind(await accountUUID(id),Date.now()).first();
 return row?{appleExpiresAt:row.expires_ms,appleTransactionId:row.transaction_id}:{};
}
export async function recordApple(db,t,owner,reversed=false){
 const account=t.appAccountToken?.toLowerCase();
 if(!account||!/^\w{8}-[a-f0-9]{4}-5[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(account)||
    (owner&&account!==owner)||t.bundleId!==bundle||!products.has(t.productId)||
    !["Sandbox","Production"].includes(t.environment)||!t.transactionId||!t.originalTransactionId||
    ![t.signedDate,t.purchaseDate,t.expiresDate].every(Number.isSafeInteger)||t.signedDate>Date.now()+300000)return false;
 const revoked=t.revocationDate!=null||t.isUpgraded===true;
 await db.prepare(`INSERT INTO apple_memberships
 (environment,original_id,account_token,transaction_id,product_id,purchased_ms,signed_ms,expires_ms,revoked)
 VALUES (?,?,?,?,?,?,?,?,?)
 ON CONFLICT(environment,original_id) DO UPDATE SET
 transaction_id=excluded.transaction_id, product_id=excluded.product_id,
 purchased_ms=excluded.purchased_ms,signed_ms=excluded.signed_ms,
 expires_ms=excluded.expires_ms,revoked=excluded.revoked
 WHERE account_token=excluded.account_token AND
 (excluded.purchased_ms>purchased_ms OR
 (excluded.transaction_id=transaction_id AND excluded.signed_ms>=signed_ms AND (excluded.revoked>=revoked OR ?=1)))`)
 .bind(t.environment,t.originalTransactionId,account,t.transactionId,t.productId,t.purchaseDate,t.signedDate,t.expiresDate,Number(revoked),Number(reversed)).run();
 const row=await db.prepare("SELECT account_token FROM apple_memberships WHERE environment=? AND original_id=?").bind(t.environment,t.originalTransactionId).first();
 if(row?.account_token!==account)return false;
 await recordSale(db,t,account,reversed);
 return true;
}
export async function acceptApple(db,body,userId){
 const push=userId===null;
 const signed=push?body?.signedPayload:body?.signedTransaction;
 if(typeof signed!=="string"||signed.length>65536||signed.split(".").length!==3)return false;
 let transaction, renewal, payload, reversed=false;
 try{
  // The hint selects only between two fixed verifiers. Both enforce the signed environment.
  const hint=JSON.parse(Buffer.from(signed.split(".")[1],"base64url").toString());
  const env=(push?hint.data?.environment:hint.environment)==="Sandbox"?"Sandbox":"Production";
  const verify=await verifier(env);
  payload=push?await verify.verifyAndDecodeNotification(signed):null;
  reversed=payload?.notificationType==="REFUND_REVERSED";
  if(push&&payload.notificationType==="TEST")return true;
  const jws=push?payload.data?.signedTransactionInfo:signed;
  if(push&&!jws)return true;
  transaction=await verify.verifyAndDecodeTransaction(jws);
  if(push&&(payload.notificationType==="OFFER_REDEEMED"||(transaction.offerDiscountType==="FREE_TRIAL"&&["SUBSCRIBED","DID_CHANGE_RENEWAL_STATUS"].includes(payload.notificationType)))){
   const signedRenewal=payload.data?.signedRenewalInfo;
   // A change notification needs its separately verified signed renewal payload.
   if(!signedRenewal&&payload.notificationType==="DID_CHANGE_RENEWAL_STATUS")return false;
   if(signedRenewal)renewal=await verify.verifyAndDecodeRenewalInfo(signedRenewal);
  }
 }catch{return false}
 // Capture verified push redemptions before account association; never grant access from this ledger.
 const tracked=push?await recordCampaignNotification(db,transaction,renewal,payload):null;
 const ok=await recordApple(db,transaction,push?null:await accountUUID(userId),reversed);
 if(ok&&!push)await recordCampaignRedemption(db,transaction);
 if(ok&&renewal)await recordTrialRenewal(db,transaction,renewal,payload);
 return ok||Boolean(push&&tracked?.matched&&!transaction.appAccountToken);
}
