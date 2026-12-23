// Only forward the metric object published by the Level Up app in its own account backup.
// No workout, calorie or weight calculations are allowed here.
export function publishedMetricResponse(row, name) {
  const backup=JSON.parse(row.payload);
  const snapshot=backup?.summary?.publishedAppMetrics;
  const base={source:"Level Up app",backupUpdated:row.updated_at??null};
  if(snapshot?.schemaVersion!==1||snapshot?.source!=="level-up-app"||typeof snapshot.asOfDate!=="string"){
    return {...base,status:"not_published",message:"No app-published metric snapshot is available. Open the updated Level Up app and sync; do not estimate these values."};
  }
  const data=name==="analysis_snapshot"?{training:snapshot.training??null,weight:snapshot.weight??null,nutrition:snapshot.nutrition??null}:name==="training_summary"?{training:snapshot.training??null}:{weight:snapshot.weight??null,nutrition:snapshot.nutrition??null};
  return {...base,status:"app_published",asOfDate:snapshot.asOfDate,appPublishedMetrics:data,message:"Display these app-published fields verbatim, including dates and units. Do not recalculate, fill missing values or reinterpret totals."};
}
