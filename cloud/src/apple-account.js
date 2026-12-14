export async function accountUUID(id){
 const b=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("levelup:storekit:v1:"+id)));
 b[6]=(b[6]&15)|80;b[8]=(b[8]&63)|128;
 return Array.from(b.slice(0,16),(x,i)=>([4,6,8,10].includes(i)?"-":"")+x.toString(16).padStart(2,"0")).join("");
}
