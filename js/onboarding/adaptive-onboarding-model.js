export const trainingSelected=intent=>intent==="training"||intent==="both";
export const nutritionSelected=intent=>intent==="nutrition"||intent==="both";
export function onboardingScreens(intent){return ["welcome","intent",...(trainingSelected(intent)?["goal","experience","schedule","equipment"]:[]),...(nutritionSelected(intent)?["nutrition-profile","nutrition-activity","nutrition-goal","nutrition-mode"]:[]),"reviews"];}
