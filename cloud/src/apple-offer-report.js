// Official Sales and Trends aggregates have Pacific calendar dates, not customer IDs.
const REFERENCE="New Year 2027 - LEVELUP30";
const START="2026-12-27",END="2027-01-31",DAY=86400000;
const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Los_Angeles",year:"numeric",month:"2-digit",day:"2-digit"});
const pt=ms=>fmt.format(ms);
export async function saveOfferReportConfig(db,vendor){
 if(typeof vendor!=="string"||!/^\d{5,20}$/.test(vendor.trim()))return false;
 await db.prepare("INSERT INTO apple_offer_report_config(id,vendor_number,updated_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET vendor_number=excluded.vendor_number,updated_at=excluded.updated_at").bind(vendor.trim(),new Date().toISOString()).run();
 return true;
}
export async function reconcileOffers(db,live,now=Date.now()){
 const [{results:reports},{results:config},{results:sync}]=await Promise.all([
 db.prepare("SELECT d.day,d.imported_at,t.code,t.redemptions FROM apple_offer_report_days d LEFT JOIN apple_offer_report_totals t ON t.day=d.day AND t.offer_reference=? WHERE d.day BETWEEN ? AND ? ORDER BY d.day").bind(REFERENCE,START,END).all(),
 db.prepare("SELECT id FROM apple_offer_report_config WHERE id=1").all(),
 db.prepare("SELECT checked_at,state,latest_report_day FROM apple_offer_report_sync WHERE id=1").all()
 ]);
 const days=new Map(), codes={"LEVELUP30":0,"LEVELUPADS30":0,"OTHER":0};
 for(const row of reports){
  if(!days.has(row.day))days.set(row.day,{day:row.day,live:0,official:0});
  if(row.code&&Object.hasOwn(codes,row.code)){const n=Number(row.redemptions);codes[row.code]+=n;days.get(row.day).official+=n;}
 }
 const available=days.size;
 for(const t of live){const day=pt(t.redeemed_ms);if(!days.has(day))days.set(day,{day,live:0,official:null});days.get(day).live++;}
 const last=pt(now);
 let missing=0;
 for(let d=Date.parse(START);d<=Date.parse(END)&&d<Date.parse(last);d+=DAY){
  const day=new Date(d).toISOString().slice(0,10);
  if(!days.has(day))days.set(day,{day,live:0,official:null});
  if(days.get(day).official===null)missing++;
 }
 const official=available?Object.values(codes).reduce((a,b)=>a+b,0):null;
 return {confirmedMinimum:Math.max(live.length,official??0),official,live:live.length,codes:available?codes:null,availableDays:available,unavailableDays:missing,latestReport:reports.at(-1)?.day??null,checkedAt:sync[0]?.checked_at??null,state:sync[0]?.state??(config.length?"awaiting_reports":"missing_vendor"),vendorConfigured:config.length>0,days:[...days.values()].sort((a,b)=>b.day.localeCompare(a.day))};
}
