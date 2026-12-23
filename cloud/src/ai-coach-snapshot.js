// One indexed, authenticated lookup. The connector may only expose scopes it
// has been granted; this API is owned-account-only just like /v1/backup.
export const SNAPSHOT_SQL = `SELECT u.id AS user_id, b.updated_at,
    CASE WHEN json_valid(b.payload) THEN json_extract(b.payload, '$.summary.publishedAppMetrics') END AS snapshot
    FROM sessions s JOIN users u ON u.id = s.user_id
    LEFT JOIN backups b ON b.user_id = u.id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.beta_status = 'active'`;
export async function readAiCoachSnapshot(db, tokenHash, now, scope) {
    if (!['training','nutrition','combined'].includes(scope)) return {status:400, body:{error:'Invalid snapshot scope.'}};
    if (!tokenHash) return {status:401, body:{error:'Sign in required.'}};
    const result=await db.prepare(SNAPSHOT_SQL).bind(tokenHash, now).all();
    if(result.meta) console.log(JSON.stringify({event:'d1_row_usage',query:'ai_coach_snapshot',caller:'ai-coach',rows_read:result.meta.rows_read,rows_returned:result.results?.length||0}));
    const row=result.results?.[0];
    if(!row) return {status:401,body:{error:'Sign in required.'}};
    let snapshot;try{snapshot=JSON.parse(row.snapshot)}catch{}
    const base={userId:row.user_id,source:'Level Up app',backupUpdated:row.updated_at??null};
    if(snapshot?.schemaVersion!==1||snapshot?.source!=='level-up-app'||typeof snapshot.asOfDate!=='string'){
        return {status:200,body:{...base,status:'not_published',message:'No app-published metric snapshot is available. Open Level Up and sync.'}};
    }
    const data=scope==='training'?{training:snapshot.training??null}:scope==='nutrition'?{weight:snapshot.weight??null,nutrition:snapshot.nutrition??null}:{training:snapshot.training??null,weight:snapshot.weight??null,nutrition:snapshot.nutrition??null};
    return {status:200,body:{...base,status:'app_published',asOfDate:snapshot.asOfDate,appPublishedMetrics:data,message:'Display these app-published fields verbatim, including dates and units. Do not recalculate or fill missing values.'}};
}
