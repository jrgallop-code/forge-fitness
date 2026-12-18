// Published Level Up metric payload. A cloud consumer may display these fields but must never reconstruct them from logs.
import {publishedMuscleVolume} from "../progress/muscle-breakdown-metrics.js?v=app-metric-authority-1";
import {calculateTrendWeight, calculateVisibleWeightTrend, normalizeWeightEntries} from "./weight-trend.js?v=smoothed-visible-trend-1";

export function publishedWeightMetrics(entries, today) {
    if (!Array.isArray(entries)) return null;
    const weights = normalizeWeightEntries(entries).filter(entry => entry.date <= today);
    const latest = weights.at(-1);
    if (!latest) return null;
    const trend = calculateVisibleWeightTrend(weights, {endDate:latest.date});
    const trendWeight = Number.isFinite(trend.trendWeight) ? trend.trendWeight : calculateTrendWeight(weights,{endDate:latest.date});
    const rate = Number.isFinite(trend.weeklyChange) ? trend.weeklyChange : null;
    const rateDisplay = rate===null ? "Need more data" : (rate>0?"+":rate<0?"−":"")+Math.abs(rate).toFixed(2)+" lb/wk";
    return {latestWeighIn:latest,trendWeight:Number.isFinite(trendWeight)?trendWeight:null,trendWeightDisplay:Number.isFinite(trendWeight)?trendWeight.toFixed(1)+" lb":"--",weeklyTrend:rate,weeklyTrendDisplay:rateDisplay,weeklyTrendLabel:trend.label||"Weekly Trend",asOfDate:latest.date};
}
export function buildPublishedAppMetrics(data) {
    const now=new Date();
    const today=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");
    const metrics={schemaVersion:1,source:"level-up-app",asOfDate:today,training:null,weight:null,nutrition:null};
    // Failure to publish one metric must not prevent the user's regular backup.
    try{metrics.training=publishedMuscleVolume(data.forge_workout_sessions);}catch{}
    try{metrics.weight=publishedWeightMetrics(data.forge_weight_entries,today);}catch{}
    return metrics;
}
