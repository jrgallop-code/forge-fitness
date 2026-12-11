// Original Level Up hybrid training templates. Cardio uses existing notes tracking.
const s=(id,sets,reps)=>({id,sets,reps:String(reps)});
const c=(id,minutes,notes)=>({id,sets:1,reps:minutes+' min',durationMinutes:minutes,cardioTarget:{durationMinutes:minutes,details:notes},notes});
const d=(name,...exercises)=>({name,exercises});
const p=(id,name,level,estimatedMinutes,description,days)=>({id,name,level,estimatedMinutes,description,days,daysPerWeek:days.length,trainingType:'Hybrid',collection:'Hybrid Athlete Series',sourceLabel:'Level Up Original',accessTier:'free',equipment:['barbell','dumbbells','machine','bodyweight'],progression:'Start at 2–3 reps in reserve. Build gradually through weeks 1–4, reduce volume in week 5, then build through weeks 6–7 and reassess in week 8. Keep easy cardio conversational; warm up and cool down for intervals.',durationWeeks:8});
export const hybridAthletePlans=[
p('hybrid-foundations','Hybrid Foundations','Beginner','40-55','Start concurrent training with manageable strength sessions and conversational cardio.',[
d('Full Body A',s('goblet-squat',3,10),s('machine-chest-press',3,10),s('seated-cable-row',3,12),c('stationary-bike',15,'Easy')),
d('Endurance',c('running',25,'Easy run/walk'),s('bird-dog',2,'10 / side'),s('pallof-press',2,'10 / side')),
d('Full Body B',s('romanian-deadlift',3,10),s('dumbbell-shoulder-press',3,10),s('lat-pulldown',3,12),s('standing-calf-raise',2,15),c('stationary-bike',10,'Easy'))]),
p('lift-and-run','Lift & Run','Intermediate','35-65','Balance lifting and running with three strength days and two conversational runs.',[
d('Lower',s('back-squat',3,6),s('romanian-deadlift',3,8),s('seated-leg-curl',3,12),s('standing-calf-raise',3,15)),
d('Easy Run',c('running',30,'25–40 min conversational')),
d('Upper',s('barbell-bench-press',3,8),s('seated-cable-row',3,10),s('dumbbell-shoulder-press',3,10),s('lat-pulldown',3,10)),
d('Full Body',s('trap-bar-deadlift',3,5),s('incline-dumbbell-press',3,10),s('machine-row',3,10),s('lunge',2,'10 / side')),
d('Long Run',c('running',45,'35–60 min conversational'))]),
p('hybrid-hypertrophy','Hybrid Hypertrophy','Intermediate','45-70','Prioritize muscle growth while building aerobic capacity with low-impact cycling.',[
d('Upper A',s('barbell-bench-press',3,8),s('machine-row',3,10),s('lateral-raise',3,15),s('lat-pulldown',3,10),s('dumbbell-curl',2,12)),
d('Lower A',s('back-squat',3,8),s('romanian-deadlift',3,10),s('leg-extension',3,12),s('standing-calf-raise',3,15)),
d('Aerobic',c('stationary-bike',35,'30–45 min easy')),
d('Upper B',s('incline-dumbbell-press',3,10),s('seated-cable-row',3,12),s('dumbbell-shoulder-press',3,10),s('lateral-raise',3,15),s('hammer-curl',2,12)),
d('Lower B',s('leg-press',3,12),s('hip-thrust',3,10),s('seated-leg-curl',3,12),s('standing-calf-raise',3,15),c('stationary-bike',15,'Easy'))]),
p('strength-for-runners','Strength for Runners','Intermediate','30-60','Build complementary lower-body and trunk strength without sacrificing running recovery.',[
d('Strength A',s('back-squat',3,5),s('romanian-deadlift',3,8),s('standing-calf-raise',3,12),s('pallof-press',2,'10 / side')),
d('Easy Run',c('running',35,'30–40 min easy')),
d('Strength B',s('trap-bar-deadlift',3,5),s('bulgarian-split-squat',3,'8 / side'),s('seated-leg-curl',3,10),s('seated-calf-raise',3,15),s('bird-dog',2,'10 / side')),
d('Endurance Run',c('running',45,'40–60 min easy'))]),
p('the-hybrid-engine','The Hybrid Engine','Intermediate','35-60','Build aerobic capacity and work capacity with lifting, cycling and rowing.',[
d('Strength A',s('back-squat',3,6),s('barbell-bench-press',3,8),s('seated-cable-row',3,10)),
d('Aerobic Base',c('stationary-bike',40,'35–45 min easy')),
d('Strength B',s('trap-bar-deadlift',3,5),s('dumbbell-shoulder-press',3,8),s('lat-pulldown',3,10),s('lunge',2,'10 / side')),
d('Intervals',c('indoor-rower',32,'Warm up; 6 x 2 min hard, 2 min easy between; cool down')),
d('Aerobic Endurance',c('running',45,'40–60 min easy; bike alternative'))]),
p('tactical-hybrid','Tactical Hybrid','Intermediate','45-60','General physical preparedness with strength, running and a four-round conditioning day.',[
d('Strength',s('trap-bar-deadlift',3,5),s('barbell-bench-press',3,8),s('machine-row',3,10),s('pallof-press',3,'10 / side')),
d('Conditioning',c('running',30,'25–35 min easy')),
d('Functional Strength',s('goblet-squat',3,12),s('lunge',3,'10 / side'),s('dumbbell-shoulder-press',3,10),s('single-arm-dumbbell-row',3,'12 / side')),
{...d('Work Capacity',s('bodyweight-squat',4,15),s('push-up',4,10),{...s('indoor-rower',4,'120 sec'),trackingType:'duration'}),trainingContext:'circuit',rounds:4,circuitRestSeconds:120}]),
p('hybrid-30','Hybrid 30','Beginner / Intermediate','30','Short strength and conditioning workouts for busy athletes.',[
d('Strength & Bike',s('goblet-squat',2,10),s('dumbbell-bench-press',2,10),s('single-arm-dumbbell-row',2,'10 / side'),c('stationary-bike',8,'Easy')),
d('Conditioning',c('running',25,'Include warm-up and cooldown; bike alternative')),
d('Strength & Row',s('romanian-deadlift',2,10),s('dumbbell-shoulder-press',2,10),s('lat-pulldown',2,10),c('indoor-rower',8,'Easy'))]),
p('hybrid-performance','Hybrid Performance','Advanced','45-75','Higher-frequency concurrent training for experienced athletes with an established aerobic base.',[
d('Lower Strength',s('back-squat',4,5),s('romanian-deadlift',3,8),s('seated-leg-curl',3,10),s('standing-calf-raise',3,12)),
d('Aerobic Base',c('running',40,'35–45 min easy')),
d('Upper Strength',s('barbell-bench-press',4,5),s('barbell-row',4,8),s('dumbbell-shoulder-press',3,8),s('lat-pulldown',3,10)),
d('Intervals',c('running',35,'Warm up; 5 x 3 min hard with 2 min easy between; cool down')),
d('Full Body',s('trap-bar-deadlift',3,5),s('incline-dumbbell-press',3,10),s('bulgarian-split-squat',3,'8 / side'),s('seated-cable-row',3,10)),
d('Long Endurance',c('running',55,'45–75 min easy; cycle alternative'))])
];
