// OAuth primitives only; not wired to production accounts.
const encoder = new TextEncoder();
export function randomToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function tokenHash(value){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value))),x=>x.toString(16).padStart(2,'0')).join('')}
export async function verifyPKCE(verifier,challenge){
 if(typeof verifier!=='string'||!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)||typeof challenge!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(challenge))return false;
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(verifier)));
 const actual=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 let diff=0;for(let i=0;i<43;i++)diff|=actual.charCodeAt(i)^challenge.charCodeAt(i);return diff===0;
}
export const ACCESS_TOKEN_SECONDS=900;
export const AUTHORIZATION_CODE_SECONDS=120;
