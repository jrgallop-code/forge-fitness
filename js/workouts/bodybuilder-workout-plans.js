const exercise = (id, sets, reps) => ({ id, sets, reps });
const day = (name, exercises) => ({ name, exercises });

export const bodybuilderWorkoutPlans = [
    {
        id: "golden-era-antagonist-supersets", name: "The Austrian Blueprint", daysPerWeek: 4,
        estimatedMinutes: "60-75", level: "Advanced", trainingType: "Hypertrophy",
        catalogueCategory: "bodybuilding", sourceLabel: "Arnold Schwarzenegger • Level Up adaptation",
        sourceUrl: "https://www.muscleandfitness.com/workouts/workout-routines/ultimate-arnold-training-guide/",
        description: "Step into the golden era of bodybuilding. The Austrian Blueprint brings Arnold Schwarzenegger’s chest-and-back antagonist training into a recoverable four-day Level Up adaptation. Two chest-and-back sessions pair presses, pull-ups, rows and flyes, while dedicated leg and shoulder-and-arm days complete the physique. Built for advanced lifters who enjoy a substantial pump and focused volume. Alternate opposing movements as prescribed, maintain controlled technique and give yourself enough recovery to sustain the workload. This is an adaptation, not Arnold’s exact historical routine.",
        days: [
            day("Day 1 - Chest and Back Supersets", [exercise("barbell-bench-press",4,"6-10"),exercise("pull-up",4,"6-12"),exercise("incline-barbell-press",3,"8-12"),exercise("barbell-row",3,"8-12"),exercise("cable-fly",3,"12-15"),exercise("seated-cable-row",3,"10-15"),exercise("lat-pulldown",2,"12-15","Pump finisher: controlled stretch and squeeze; stop 1-2 reps before form breaks.")]),
            day("Day 2 - Legs", [exercise("back-squat",4,"6-10"),exercise("romanian-deadlift",3,"8-12"),exercise("leg-press",3,"10-15"),exercise("leg-curl",3,"10-15"),exercise("standing-calf-raise",4,"12-20","Calf finisher: use the final set as a controlled high-rep burn set.")]),
            day("Day 3 - Shoulders and Arms", [exercise("overhead-press",4,"6-10"),exercise("lateral-raise",4,"12-20"),exercise("rear-delt-fly",3,"12-20"),exercise("barbell-curl",3,"8-12"),exercise("close-grip-bench-press",3,"8-12"),exercise("dumbbell-curl",2,"12-15"),exercise("tricep-pushdown",2,"12-15","Arm finisher: alternate curls and pushdowns with short, controlled rests.")]),
            day("Day 4 - Chest and Back Volume", [exercise("incline-dumbbell-press",4,"8-12"),exercise("lat-pulldown",4,"8-12"),exercise("dumbbell-bench-press",3,"10-15"),exercise("barbell-row",3,"8-12"),exercise("pec-deck",3,"12-20"),exercise("chest-supported-row",3,"10-15","Back finisher: pause each final-set rep at peak contraction.")])
        ]
    },
    {
        id: "high-intensity-mass-rotation", name: "Shadow Protocol", daysPerWeek: 4,
        estimatedMinutes: "45-60", level: "Advanced", trainingType: "Hypertrophy",
        catalogueCategory: "bodybuilding", sourceLabel: "Dorian Yates • Level Up adaptation",
        sourceUrl: "https://www.boostcamp.app/users/6YxQD1-blood-and-guts-or-dorian-yates",
        description: "Make your hardest working sets count. Inspired by Dorian Yates, this four-day rotation favors a small number of purposeful working sets over piling on unnecessary volume. Chest and biceps, back, delts and triceps, and lower-body sessions each have a clear target. Advanced lifters should warm up thoroughly, select loads that allow controlled repetitions and finish before technique breaks down. No forced reps are required. The challenge is to bring focus and intensity to every set while recovering enough to repeat that performance.",
        days: [
            day("Day 1 - Chest and Biceps", [exercise("barbell-bench-press",2,"6-10"),exercise("incline-dumbbell-press",2,"8-10"),exercise("pec-deck",2,"10-12"),exercise("dumbbell-curl",2,"8-12"),exercise("barbell-curl",2,"8-12","Biceps finisher: one controlled final set near technical failure; no forced reps.")]),
            day("Day 2 - Back", [exercise("straight-arm-pulldown",2,"8-12"),exercise("lat-pulldown",2,"8-12"),exercise("single-arm-dumbbell-row",2,"8-12 each side"),exercise("chest-supported-row",2,"8-12"),exercise("conventional-deadlift",2,"5-8","Posterior-chain finisher: finish with clean reps only; do not grind through spinal-position loss.")]),
            day("Day 3 - Delts and Triceps", [exercise("dumbbell-shoulder-press",2,"6-10"),exercise("lateral-raise",2,"10-15"),exercise("reverse-pec-deck",2,"10-15"),exercise("tricep-pushdown",2,"8-12"),exercise("skull-crusher",2,"8-12","Triceps finisher: controlled eccentric on the final set.")]),
            day("Day 4 - Legs", [exercise("leg-extension",2,"10-15"),exercise("leg-press",2,"8-12"),exercise("hack-squat",2,"8-12"),exercise("leg-curl",2,"10-15"),exercise("romanian-deadlift",2,"8-12"),exercise("standing-calf-raise",2,"10-15","Calf finisher: one rest-pause only after a safe technical-failure set.")])
        ]
    },
    {
        id: "eight-time-heavy-mass", name: "King of Mass", daysPerWeek: 5,
        estimatedMinutes: "60-75", level: "Advanced", trainingType: "Hypertrophy",
        catalogueCategory: "bodybuilding", sourceLabel: "Ronnie Coleman • Level Up adaptation",
        sourceUrl: "https://www.youtube.com/@RonnieColeman8",
        description: "Bring the spirit of heavy old-school bodybuilding to a structured five-day split. Inspired by Ronnie Coleman’s training style, this Level Up adaptation separates back thickness, chest and triceps, quads and calves, shoulders and arms, and hamstrings and back width. It is designed for advanced lifters who enjoy demanding compound work and physique-focused accessories. Build loads gradually, use clean repetitions and respect recovery; professional-level weights and training volume are not the goal.",
        days: [
            day("Day 1 - Back Thickness", [exercise("conventional-deadlift",3,"5-8"),exercise("barbell-row",4,"6-10"),exercise("chest-supported-row",3,"8-12"),exercise("single-arm-dumbbell-row",3,"8-12 each side"),exercise("lat-pulldown",3,"10-15","Lat finisher: strict reps with a full stretch—no torso swinging.")]),
            day("Day 2 - Chest and Triceps", [exercise("barbell-bench-press",4,"6-10"),exercise("incline-dumbbell-press",4,"8-12"),exercise("machine-chest-press",3,"8-12"),exercise("cable-fly",3,"12-15"),exercise("skull-crusher",3,"8-12"),exercise("tricep-pushdown",2,"12-20","Chest/triceps finisher: pair the final fly and pushdown sets with a short rest.")]),
            day("Day 3 - Quads and Calves", [exercise("back-squat",4,"5-10"),exercise("leg-press",4,"10-15"),exercise("hack-squat",3,"8-12"),exercise("leg-extension",3,"12-20"),exercise("standing-calf-raise",4,"10-20","Quad finisher: final leg-extension set uses slow, controlled reps.")]),
            day("Day 4 - Shoulders and Arms", [exercise("dumbbell-shoulder-press",4,"6-10"),exercise("lateral-raise",4,"12-20"),exercise("reverse-pec-deck",3,"12-20"),exercise("barbell-curl",3,"8-12"),exercise("close-grip-bench-press",3,"8-12"),exercise("hammer-curl",2,"12-15","Arm finisher: strict hammer curls without momentum.")]),
            day("Day 5 - Hamstrings and Back Width", [exercise("romanian-deadlift",4,"6-10"),exercise("leg-curl",4,"10-15"),exercise("pull-up",4,"6-12"),exercise("lat-pulldown",3,"8-12"),exercise("seated-cable-row",3,"10-15","Back finisher: final cable-row set with a one-second squeeze.")])
        ]
    },
    {
        id: "classic-physique-ppl", name: "The Classic Blueprint", daysPerWeek: 6,
        estimatedMinutes: "50-70", level: "Intermediate / Advanced", trainingType: "Hypertrophy",
        catalogueCategory: "bodybuilding", sourceLabel: "Chris Bumstead • Level Up adaptation",
        sourceUrl: "https://www.youtube.com/channel/UC4514FwdRy5gI6CdC9GPb0w",
        description: "Train for the timeless look of classic bodybuilding: broad shoulders, balanced proportions and a powerful lower body. This six-day push/pull/legs rotation draws inspiration from Chris Bumstead’s off-season training, with complementary A and B sessions and additional emphasis on upper chest, back and hamstrings. Intermediate and advanced lifters can use the repeated weekly structure to refine technique and track progression. Keep recovery and sustainable volume in mind. This is a Level Up adaptation, not Chris Bumstead’s exact routine.",
        days: [
            day("Day 1 - Push A", [exercise("incline-dumbbell-press",4,"6-10"),exercise("machine-chest-press",3,"8-12"),exercise("dumbbell-shoulder-press",3,"8-12"),exercise("lateral-raise",4,"12-20"),exercise("tricep-pushdown",3,"10-15","Delt finisher: final lateral-raise set uses partials only after full-ROM reps.")]),
            day("Day 2 - Pull A", [exercise("pull-up",4,"6-12"),exercise("barbell-row",3,"6-10"),exercise("single-arm-dumbbell-row",3,"8-12"),exercise("reverse-pec-deck",3,"12-20"),exercise("dumbbell-curl",3,"10-15","Biceps finisher: alternate arms without swinging.")]),
            day("Day 3 - Legs A", [exercise("back-squat",4,"6-10"),exercise("romanian-deadlift",4,"8-12"),exercise("leg-press",3,"10-15"),exercise("leg-curl",3,"10-15"),exercise("standing-calf-raise",4,"12-20","Calf finisher: pause in the stretched and shortened positions.")]),
            day("Day 4 - Push B", [exercise("incline-barbell-press",4,"6-10"),exercise("dumbbell-bench-press",3,"8-12"),exercise("machine-shoulder-press",3,"8-12"),exercise("cable-lateral-raise",3,"12-20"),exercise("overhead-tricep-extension",3,"10-15","Triceps finisher: one high-rep cable set with strict form.")]),
            day("Day 5 - Pull B", [exercise("lat-pulldown",4,"8-12"),exercise("chest-supported-row",4,"8-12"),exercise("seated-cable-row",3,"10-15"),exercise("face-pull",3,"12-20"),exercise("preacher-curl",3,"8-12","Back finisher: final row set includes a one-second peak contraction.")]),
            day("Day 6 - Legs B", [exercise("hack-squat",4,"8-12"),exercise("bulgarian-split-squat",3,"8-12 each leg"),exercise("seated-leg-curl",4,"10-15"),exercise("hip-thrust",3,"8-12"),exercise("seated-calf-raise",4,"12-20"),exercise("leg-extension",1,"15-25","Leg finisher: one controlled high-rep leg-extension set.")])
        ]
    },
    {
        id: "olympia-delt-specialization", name: "Delts of Steel", daysPerWeek: 4,
        estimatedMinutes: "45-60", level: "Intermediate / Advanced", trainingType: "Hypertrophy",
        catalogueCategory: "bodybuilding", sourceLabel: "Dana Linn Bailey • Level Up adaptation",
        sourceUrl: "https://www.youtube.com/watch?v=dFpzAhDWQus",
        description: "Give your shoulders a starring role. Delts of Steel draws inspiration from Dana Linn Bailey’s shoulder training, pairing a dedicated delt session with a second chest-and-delts day. Shoulder presses, cable lateral raises and rear-delt work target the different regions of the shoulders, while lower-body and back-and-arm days keep the physique balanced. Built for intermediate and advanced lifters who want a more developed shoulder silhouette. Favor deliberate repetitions and controlled supersets rather than momentum.",
        days: [
            day("Day 1 - Delt Specialization", [exercise("cable-lateral-raise",4,"10-15"),exercise("machine-shoulder-press",4,"8-12"),exercise("lateral-raise",3,"12-20"),exercise("chest-supported-row",3,"10-15"),exercise("reverse-pec-deck",4,"12-20","Rear-delt finisher: after full-ROM reps, add only controlled partials if pain-free.")]),
            day("Day 2 - Lower Body", [exercise("back-squat",4,"6-10"),exercise("romanian-deadlift",3,"8-12"),exercise("bulgarian-split-squat",3,"8-12 each leg"),exercise("leg-curl",3,"10-15"),exercise("standing-calf-raise",3,"12-20","Leg finisher: final calf set uses a slow stretch and pause.")]),
            day("Day 3 - Back and Arms", [exercise("pull-up",4,"6-12"),exercise("chest-supported-row",4,"8-12"),exercise("lat-pulldown",3,"8-12"),exercise("dumbbell-curl",3,"10-15"),exercise("tricep-pushdown",3,"10-15","Arm finisher: alternate the final curl and pushdown sets.")]),
            day("Day 4 - Chest and Delts", [exercise("incline-dumbbell-press",4,"8-12"),exercise("machine-chest-press",3,"8-12"),exercise("cable-fly",3,"12-15"),exercise("cable-lateral-raise",3,"12-20"),exercise("rear-delt-fly",3,"12-20","Delt finisher: controlled rear-delt reps with no upper-trap shrugging.")])
        ]
    }
];
