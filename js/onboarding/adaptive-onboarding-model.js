export const trainingSelected=intent=>intent==="training"||intent==="both";
export const nutritionSelected=intent=>intent==="nutrition"||intent==="both";
export function onboardingScreens(intent){return ["welcome","intent","name",...(trainingSelected(intent)?["goal","experience","schedule","duration","equipment","priorities","preferences"]:[]),...(trainingSelected(intent)||nutritionSelected(intent)?["units"]:[]),...(nutritionSelected(intent)?["nutrition-profile","measurements","nutrition-activity","nutrition-goal","nutrition-mode"]:[]),"referral","acquisition","reviews","build"];}

export const referralCodeValid=value=>{const code=String(value||"").trim().toUpperCase();return !code||/^[A-Z0-9-]{6,32}$/.test(code);};
