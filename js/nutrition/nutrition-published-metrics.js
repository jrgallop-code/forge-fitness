// Shared presentation values for Nutrition Progress and its app-owned cloud export.
// Only aggregate metrics are returned, never individual food or provider records.
export function macroMetric(label,key,days,target,average,formatNumber) {
    const value=average(days,key);
    const percent=target ? Math.round(value/target*100) : null;
    return {label,key,averageGrams:value,averageDisplay:formatNumber(value)+" g",goalGrams:target||null,goalDisplay:target?formatNumber(target)+" g":"No goal set",percent,percentDisplay:percent===null?"—":percent+"%"};
}
export function buildNutritionSnapshot(days,targets,average,calorieAverage,formatNumber) {
    const logged=days.filter(day=>day.logged);
    const range={range:"7D",startDate:days[0]?.date??null,endDate:days.at(-1)?.date??null};
    if(!logged.length)return {...range,status:"not_logged",loggedDays:0,calories:null,macros:null};
    // Never publish a partial day whose live provider values are not yet hydrated
    // and for which the app has no matching previously verified aggregate.
    if(logged.some(day=>day.nutritionPending))return {...range,status:"refreshing",loggedDays:logged.length,calories:null,macros:null};
    const calorieState=calorieAverage(days);
    return {...range,status:"available",loggedDays:logged.length,calorieDays:calorieState.included.length,
      calories:{average:calorieState.included.length?calorieState.value:null,averageDisplay:calorieState.included.length?formatNumber(calorieState.value)+" cal":"No data",goal:targets.calories||null,goalDisplay:targets.calories?formatNumber(targets.calories)+" cal":"No calorie goal set"},
      macros:[macroMetric("Protein","protein",days,targets.protein,average,formatNumber),macroMetric("Carbohydrates","carbs",days,targets.carbs,average,formatNumber),macroMetric("Fat","fat",days,targets.fat,average,formatNumber)]};
}
