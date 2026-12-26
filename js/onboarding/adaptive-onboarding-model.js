export const trainingSelected=intent=>intent==="training"||intent==="both";
export const nutritionSelected=intent=>intent==="nutrition"||intent==="both";
export function onboardingScreens(intent){return ["welcome","intent","name",...(trainingSelected(intent)?["goal","experience","schedule","duration","equipment","priorities","preferences"]:[]),...(trainingSelected(intent)||nutritionSelected(intent)?["units","age","sex","height","current-weight"]:[]),...(nutritionSelected(intent)?["goal-weight","nutrition-activity","nutrition-goal","nutrition-mode"]:[]),"referral","acquisition","reviews","build"];}

export const referralCodeValid=value=>{const code=String(value||"").trim().toUpperCase();return !code||/^[A-Z0-9-]{6,32}$/.test(code);};

export function profileStepValid(key,answers,needsNutrition=nutritionSelected(answers.intent)){
 const u=answers.unitPreferences||{},metricHeight=u.length==="cm",metricWeight=u.bodyWeight==="kg";
 if(key==="age")return Number(answers.age)>=18&&Number(answers.age)<=100;
 if(key==="sex")return ["male","female"].includes(answers.sex);
 if(key==="height"){const cm=Number(answers.heightCm),ft=Number(answers.heightFeet),inc=Number(answers.heightInches);return metricHeight?cm>=90&&cm<=250:ft>=3&&ft<=8&&inc>=0&&inc<=11;}
 if(key==="current-weight"||key==="goal-weight"){const value=String((key==="goal-weight"?(metricWeight?answers.goalWeightKg:answers.goalWeightLb):(metricWeight?answers.weightKg:answers.weightLb))??"").trim();return (!value&&(key==="goal-weight"||!needsNutrition))||(!!value&&Number.isFinite(Number(value))&&Number(value)>0);}
 return true;
}
