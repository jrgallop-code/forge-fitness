import { finisherSeries } from "./finisher-series.js";
import { absCoreSeries } from "./abs-core-series.js";
import { hybridAthletePlans } from './hybrid-athlete-plans.js';
import { parenthoodSeries } from './parenthood-series.js';
import { heroSeries } from './hero-series.js';
import { newBeginningPrograms } from './new-beginning-programs.js';
import { bodyweightWorkoutPlans } from './bodyweight-workout-plans.js';
import { proOriginalPrograms } from './pro-original-programs.js';
import { signaturePrograms } from './signature-programs.js';
import { strengthSeries } from './strength-series.js';
export const presetPlans = [

    {
        id: "full-body-foundation",
        name: "Full Body Foundation",
        daysPerWeek: 3,
        estimatedMinutes: "45-60",
        level: "Beginner",
        trainingType: "Hypertrophy",
        description:
            "Build your first real foundation of strength, one confident session at a time. Three full-body workouts alternate squats, presses, rows and hip hinges so beginners can practice the major movement patterns without overwhelming their week. Lateral raises and arm work round out the physique. Start with manageable weights, leave a couple of good repetitions in reserve and record your performance. As technique becomes second nature, gradually build repetitions and load.",

        days: [

            {
                name: "Day 1 - Full Body A",

                exercises: [
                    {
                        id: "back-squat",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "barbell-bench-press",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "lat-pulldown",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "romanian-deadlift",
                        sets: 2,
                        reps: "8-10"
                    },
                    {
                        id: "lateral-raise",
                        sets: 2,
                        reps: "12-20"
                    }
                ]
            },


            {
                name: "Day 2 - Full Body B",

                exercises: [
                    {
                        id: "leg-press",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "dumbbell-bench-press",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "seated-cable-row",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "leg-curl",
                        sets: 2,
                        reps: "10-15"
                    },
                    {
                        id: "dumbbell-curl",
                        sets: 2,
                        reps: "10-15"
                    },
                    {
                        id: "tricep-pushdown",
                        sets: 2,
                        reps: "10-15"
                    }
                ]
            },


            {
                name: "Day 3 - Full Body C",

                exercises: [
                    {
                        id: "hack-squat",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "incline-dumbbell-press",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "chest-supported-row",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "hip-thrust",
                        sets: 2,
                        reps: "8-12"
                    },
                    {
                        id: "face-pull",
                        sets: 2,
                        reps: "12-20"
                    }
                ]
            }

        ]
    },


    {
        id: "upper-lower-balanced",
        name: "Upper / Lower Balanced",
        daysPerWeek: 4,
        estimatedMinutes: "50-60",
        level: "Beginner / Intermediate",
        trainingType: "Hypertrophy",
        description:
            "Give every major muscle group its moment to shine. This four-day split alternates two upper-body sessions with two lower-body sessions, pairing bench presses, rows and shoulder work with squats, Romanian deadlifts, leg presses and hip thrusts. Ideal for lifters ready to move beyond full-body training without sacrificing balance. Use the alternating sessions to recover between similar workouts and progress each lift at a pace your technique can support.",

        days: [

            {
                name: "Day 1 - Upper A",

                exercises: [
                    {
                        id: "barbell-bench-press",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "seated-cable-row",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "dumbbell-shoulder-press",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "lat-pulldown",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "lateral-raise",
                        sets: 2,
                        reps: "12-20"
                    },
                    {
                        id: "tricep-pushdown",
                        sets: 2,
                        reps: "10-15"
                    },
                    {
                        id: "dumbbell-curl",
                        sets: 2,
                        reps: "10-15"
                    }
                ]
            },


            {
                name: "Day 2 - Lower A",

                exercises: [
                    {
                        id: "back-squat",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "romanian-deadlift",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "leg-extension",
                        sets: 2,
                        reps: "10-15"
                    },
                    {
                        id: "leg-curl",
                        sets: 2,
                        reps: "10-15"
                    },
                    {
                        id: "standing-calf-raise",
                        sets: 3,
                        reps: "10-20"
                    }
                ]
            },


            {
                name: "Day 3 - Upper B",

                exercises: [
                    {
                        id: "incline-dumbbell-press",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "chest-supported-row",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "overhead-press",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "pull-up",
                        sets: 3,
                        reps: "6-12"
                    },
                    {
                        id: "cable-lateral-raise",
                        sets: 2,
                        reps: "12-20"
                    },
                    {
                        id: "overhead-tricep-extension",
                        sets: 2,
                        reps: "10-15"
                    },
                    {
                        id: "hammer-curl",
                        sets: 2,
                        reps: "10-15"
                    }
                ]
            },


            {
                name: "Day 4 - Lower B",

                exercises: [
                    {
                        id: "leg-press",
                        sets: 3,
                        reps: "8-15"
                    },
                    {
                        id: "hip-thrust",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "bulgarian-split-squat",
                        sets: 2,
                        reps: "8-12"
                    },
                    {
                        id: "leg-curl",
                        sets: 2,
                        reps: "10-15"
                    },
                    {
                        id: "seated-calf-raise",
                        sets: 3,
                        reps: "10-20"
                    }
                ]
            }

        ]
    },


    {
        id: "ppl-compact",
        name: "Push / Pull / Legs Compact",
        daysPerWeek: 3,
        estimatedMinutes: "45-60",
        level: "Intermediate",
        trainingType: "Hypertrophy",
        description:
            "Three days, three clear missions. Push day builds the chest, shoulders and triceps; pull day develops the back and biceps through pulldowns, rows and curls; leg day puts squats, hinges and leg presses to work. This intermediate program is ideal if you love the classic bodybuilding split but can only commit to three gym visits. Make your compound lifts count, then finish with deliberate accessory work and repeatable progression.",

        days: [

            {
                name: "Day 1 - Push",

                exercises: [
                    {
                        id: "barbell-bench-press",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "incline-dumbbell-press",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "dumbbell-shoulder-press",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "lateral-raise",
                        sets: 3,
                        reps: "12-20"
                    },
                    {
                        id: "tricep-pushdown",
                        sets: 3,
                        reps: "10-15"
                    }
                ]
            },


            {
                name: "Day 2 - Pull",

                exercises: [
                    {
                        id: "lat-pulldown",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "chest-supported-row",
                        sets: 3,
                        reps: "8-12"
                    },
                    {
                        id: "seated-cable-row",
                        sets: 2,
                        reps: "8-12"
                    },
                    {
                        id: "face-pull",
                        sets: 3,
                        reps: "12-20"
                    },
                    {
                        id: "dumbbell-curl",
                        sets: 3,
                        reps: "8-15"
                    },
                    {
                        id: "hammer-curl",
                        sets: 2,
                        reps: "10-15"
                    }
                ]
            },


            {
                name: "Day 3 - Legs",

                exercises: [
                    {
                        id: "back-squat",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "romanian-deadlift",
                        sets: 3,
                        reps: "6-10"
                    },
                    {
                        id: "leg-press",
                        sets: 3,
                        reps: "8-15"
                    },
                    {
                        id: "leg-curl",
                        sets: 3,
                        reps: "10-15"
                    },
                    {
                        id: "standing-calf-raise",
                        sets: 3,
                        reps: "10-20"
                    }
                ]
            }

        ]
    }
,

{
    "id": "two-day-full-body-gym-hypertrophy",
    "name": "2-Day Full-Body Gym Hypertrophy",
    "daysPerWeek": 2,
    "estimatedMinutes": "45-60",
    "level": "Beginner / Intermediate",
    "trainingType": "Hypertrophy",
    "description": "A busy week can still be a productive training week. These two comprehensive gym sessions combine squats or leg presses, chest presses, pulldowns and rows with posterior-chain work and focused arm and shoulder accessories. Designed for beginners and intermediate lifters who want broad muscle-building coverage in just two visits. Space sessions apart when possible and aim to improve a repetition or a small amount of weight rather than cramming in extra sets.",
    "days": [
        {
            "name": "Day 1 - Full Body A",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "romanian-deadlift",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 2,
                    "reps": "12-20"
                },
                {
                    "id": "cable-curl",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 2 - Full Body B",
            "exercises": [
                {
                    "id": "leg-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "seated-cable-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "hip-thrust",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "face-pull",
                    "sets": 2,
                    "reps": "12-20"
                },
                {
                    "id": "tricep-pushdown",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        }
    ]
},

{
    "id": "two-day-dumbbell-only-full-body",
    "name": "2-Day Dumbbell-Only Full Body",
    "daysPerWeek": 2,
    "estimatedMinutes": "30-45",
    "level": "Beginner",
    "trainingType": "Hypertrophy",
    "description": "Turn a pair of dumbbells and a bench into your own muscle-building studio. Two sessions combine goblet squats, split squats, single-leg hinges, presses and rows with targeted shoulder and arm work. Perfect for beginners who prefer a home-friendly setup and a straightforward schedule. Use a stable bench, move through comfortable ranges and earn heavier weights by mastering the prescribed repetitions first.",
    "days": [
        {
            "name": "Day 1 - Dumbbell Full Body A",
            "exercises": [
                {
                    "id": "goblet-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-bench-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-leg-romanian-deadlift",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 2,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 2 - Dumbbell Full Body B",
            "exercises": [
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "hammer-curl",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "dumbbell-overhead-extension",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        }
    ]
},

{
    "id": "two-day-bodyweight-strength-foundation",
    "name": "2-Day Bodyweight Strength Foundation",
    "daysPerWeek": 2,
    "estimatedMinutes": "30-45",
    "level": "Beginner",
    "trainingType": "Hypertrophy",
    "description": "Learn to make your own bodyweight work for you. One session emphasizes pushing and legs with push-ups, split squats and dips; the other brings pull-ups, chin-ups, lunges and posterior-chain work into the picture. Core exercises reinforce control throughout. Ideal for beginners who prefer training outside a commercial gym, with access to secure pulling and dip supports. Scale demanding movements to your ability and progress only when repetitions stay clean.",
    "days": [
        {
            "name": "Day 1 - Push and Legs",
            "exercises": [
                {
                    "id": "push-up",
                    "sets": 4,
                    "reps": "8-20"
                },
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-15"
                },
                {
                    "id": "dip",
                    "sets": 3,
                    "reps": "6-12"
                },
                {
                    "id": "glute-bridge",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "plank",
                    "sets": 3,
                    "reps": "30-60 sec"
                }
            ]
        },
        {
            "name": "Day 2 - Pull and Posterior Chain",
            "exercises": [
                {
                    "id": "pull-up",
                    "sets": 4,
                    "reps": "5-12"
                },
                {
                    "id": "back-extension",
                    "sets": 3,
                    "reps": "10-20"
                },
                {
                    "id": "lunge",
                    "sets": 3,
                    "reps": "10-15"
                },
                {
                    "id": "chin-up",
                    "sets": 2,
                    "reps": "5-12"
                },
                {
                    "id": "single-leg-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "side-plank",
                    "sets": 3,
                    "reps": "20-45 sec"
                }
            ]
        }
    ]
},

{
    "id": "two-day-strength-cardio-starter",
    "name": "2-Day Strength and Cardio Starter",
    "daysPerWeek": 2,
    "estimatedMinutes": "45-60",
    "level": "Beginner",
    "trainingType": "Hybrid",
    "description": "Take the first step toward being stronger and fitter at the same time. Two approachable gym sessions pair resistance training for the major muscle groups with stationary-bike and rowing work. Leg presses, dumbbell presses, rows and hinges give your muscles a reason to adapt while cardio builds your aerobic foundation. Start at a sustainable effort and gradually improve either resistance performance or cardio duration and pace without exhausting yourself.",
    "days": [
        {
            "name": "Day 1 - Full Body and Bike",
            "exercises": [
                {
                    "id": "leg-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-bench-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "seated-cable-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "15-20 min"
                }
            ]
        },
        {
            "name": "Day 2 - Full Body and Rower",
            "exercises": [
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "indoor-rower",
                    "sets": 1,
                    "reps": "15-20 min"
                }
            ]
        }
    ]
},

{
    "id": "three-day-full-body-home-hypertrophy",
    "name": "3-Day Full-Body Home Hypertrophy",
    "daysPerWeek": 3,
    "estimatedMinutes": "30-45",
    "level": "Beginner / Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Bring the muscle-building experience home. Three dumbbell and bodyweight sessions rotate goblet squats, presses, rows, split squats and single-leg hinges, with dedicated shoulder and arm work for a well-rounded physique. Built for beginners and intermediate lifters who want to train consistently without commuting to a gym. Keep a stable training surface and use controlled repetitions to make the equipment you have count.",
    "days": [
        {
            "name": "Day 1 - Home Full Body A",
            "exercises": [
                {
                    "id": "goblet-squat",
                    "sets": 3,
                    "reps": "8-15"
                },
                {
                    "id": "dumbbell-bench-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "glute-bridge",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 2 - Home Full Body B",
            "exercises": [
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "push-up",
                    "sets": 3,
                    "reps": "8-20"
                },
                {
                    "id": "single-leg-romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "hammer-curl",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 3 - Home Full Body C",
            "exercises": [
                {
                    "id": "lunge",
                    "sets": 3,
                    "reps": "10-15"
                },
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 2,
                    "reps": "12-20"
                },
                {
                    "id": "dumbbell-overhead-extension",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        }
    ]
},

{
    "id": "three-day-push-pull-legs-express",
    "name": "3-Day Push Pull Legs Express",
    "daysPerWeek": 3,
    "estimatedMinutes": "30-45",
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Get in, train with purpose and get on with your day. This condensed three-day bodybuilding split covers chest, shoulders and triceps on push day, back and biceps on pull day, and squats, hinges and leg accessories on leg day. Designed for intermediate lifters who can spare roughly 30–45 minutes per visit. Prioritize the main lifts, avoid rushing challenging sets and make steady progress through the prescribed rep ranges.",
    "days": [
        {
            "name": "Day 1 - Push",
            "exercises": [
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "incline-dumbbell-press",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "tricep-pushdown",
                    "sets": 3,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 2 - Pull",
            "exercises": [
                {
                    "id": "pull-up",
                    "sets": 3,
                    "reps": "6-12"
                },
                {
                    "id": "barbell-row",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "seated-cable-row",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "face-pull",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "dumbbell-curl",
                    "sets": 3,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 3 - Legs",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-extension",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "leg-curl",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "standing-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        }
    ]
},

{
    "id": "three-day-upper-lower-full-body",
    "name": "3-Day Upper Lower Full-Body Rotation",
    "daysPerWeek": 3,
    "estimatedMinutes": "45-60",
    "level": "Beginner / Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Enjoy the focus of a split without losing the reach of full-body training. The first session develops the upper body with presses and rows, the second targets the legs with squats, hinges and accessories, and the third revisits the whole physique. Ideal for beginners and intermediate lifters who want three gym days with distinct purposes. Space workouts for recovery and build performance through small, consistent improvements.",
    "days": [
        {
            "name": "Day 1 - Upper",
            "exercises": [
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "seated-cable-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-curl",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "tricep-pushdown",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 2 - Lower",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-curl",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "standing-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 3 - Full Body",
            "exercises": [
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "chest-supported-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "hip-thrust",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 2,
                    "reps": "12-20"
                }
            ]
        }
    ]
},

{
    "id": "three-day-bodyweight-home-progression",
    "name": "3-Day Bodyweight Home Progression",
    "daysPerWeek": 3,
    "estimatedMinutes": "30-45",
    "level": "Beginner / Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Discover how much you can accomplish without a rack of weights. Three sessions separate pushing and core work, leg training, and pulling and posterior-chain movements. Push-ups, squats, lunges, pull-ups and chin-ups form a practical foundation, with core exercises supporting control. Built for home trainees with secure bars and supports where required. Choose manageable variations and progress toward harder repetitions as your strength improves.",
    "days": [
        {
            "name": "Day 1 - Push and Core",
            "exercises": [
                {
                    "id": "push-up",
                    "sets": 4,
                    "reps": "8-20"
                },
                {
                    "id": "dip",
                    "sets": 3,
                    "reps": "6-12"
                },
                {
                    "id": "pike-push-up",
                    "sets": 3,
                    "reps": "8-15"
                },
                {
                    "id": "plank",
                    "sets": 3,
                    "reps": "30-60 sec"
                },
                {
                    "id": "dead-bug",
                    "sets": 3,
                    "reps": "10-16"
                }
            ]
        },
        {
            "name": "Day 2 - Legs",
            "exercises": [
                {
                    "id": "bodyweight-squat",
                    "sets": 4,
                    "reps": "12-25"
                },
                {
                    "id": "lunge",
                    "sets": 3,
                    "reps": "10-16"
                },
                {
                    "id": "glute-bridge",
                    "sets": 4,
                    "reps": "12-25"
                },
                {
                    "id": "single-leg-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "side-plank",
                    "sets": 3,
                    "reps": "20-45 sec"
                }
            ]
        },
        {
            "name": "Day 3 - Pull and Posterior Chain",
            "exercises": [
                {
                    "id": "pull-up",
                    "sets": 4,
                    "reps": "5-12"
                },
                {
                    "id": "chin-up",
                    "sets": 3,
                    "reps": "5-12"
                },
                {
                    "id": "back-extension",
                    "sets": 3,
                    "reps": "10-20"
                },
                {
                    "id": "bird-dog",
                    "sets": 3,
                    "reps": "10-16"
                },
                {
                    "id": "hanging-knee-raise",
                    "sets": 3,
                    "reps": "8-15"
                }
            ]
        }
    ]
},

{
    "id": "three-day-dumbbell-upper-lower-full-body",
    "name": "3-Day Dumbbell Upper Lower Full Body",
    "daysPerWeek": 3,
    "estimatedMinutes": "45-60",
    "level": "Beginner / Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Simple equipment, seriously purposeful training. This three-day rotation gives your upper body a dedicated session of presses, rows and arm work, your lower body a session of squats, split squats and hinges, and your whole physique a final session. Ideal for beginner and intermediate dumbbell lifters who want more structure. Make controlled repetitions your standard and increase resistance as your equipment and ability allow.",
    "days": [
        {
            "name": "Day 1 - Dumbbell Upper",
            "exercises": [
                {
                    "id": "dumbbell-bench-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "rear-delt-fly",
                    "sets": 2,
                    "reps": "12-20"
                },
                {
                    "id": "hammer-curl",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "dumbbell-overhead-extension",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 2 - Dumbbell Lower",
            "exercises": [
                {
                    "id": "goblet-squat",
                    "sets": 4,
                    "reps": "8-15"
                },
                {
                    "id": "single-leg-romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "glute-bridge",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "single-leg-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 3 - Dumbbell Full Body",
            "exercises": [
                {
                    "id": "lunge",
                    "sets": 3,
                    "reps": "10-15"
                },
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-curl",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        }
    ]
},

{
    "id": "three-day-gym-strength-conditioning",
    "name": "3-Day Gym Strength and Conditioning",
    "daysPerWeek": 3,
    "estimatedMinutes": "45-60",
    "level": "Intermediate",
    "trainingType": "Hybrid",
    "description": "Build muscle that can do more than look strong. This three-day hybrid program combines upper-body, lower-body and full-body resistance sessions with rowing, cycling and SkiErg finishes. Bench presses, rows, squats and split squats supply the lifting stimulus, while short cardio efforts challenge your fitness. Designed for intermediate trainees who enjoy variety. Keep the conditioning demanding but manageable so it does not undermine your next lifting session.",
    "days": [
        {
            "name": "Day 1 - Upper and Rower",
            "exercises": [
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "barbell-row",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "indoor-rower",
                    "sets": 1,
                    "reps": "12-15 min"
                }
            ]
        },
        {
            "name": "Day 2 - Lower and Bike",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-press",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "12-15 min"
                }
            ]
        },
        {
            "name": "Day 3 - Full Body and SkiErg",
            "exercises": [
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "ski-erg",
                    "sets": 1,
                    "reps": "12-15 min"
                }
            ]
        }
    ]
},

{
    "id": "four-day-upper-lower-express",
    "name": "4-Day Upper Lower Hypertrophy Express",
    "daysPerWeek": 4,
    "estimatedMinutes": "30-45",
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "description": "A focused four-day split for lifters who value their time as much as their gains. Two upper sessions use presses, rows, pulldowns and accessories; two lower sessions target the legs with squats, hinges, leg presses and hip thrusts. The shorter exercise lists keep visits manageable without losing the weekly structure. Use your training log to pursue gradual improvements and take sufficient rest for quality working sets.",
    "days": [
        {
            "name": "Day 1 - Upper A",
            "exercises": [
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "seated-cable-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 2,
                    "reps": "12-20"
                },
                {
                    "id": "tricep-pushdown",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 2 - Lower A",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-curl",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "standing-calf-raise",
                    "sets": 2,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 3 - Upper B",
            "exercises": [
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "face-pull",
                    "sets": 2,
                    "reps": "12-20"
                },
                {
                    "id": "dumbbell-curl",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 4 - Lower B",
            "exercises": [
                {
                    "id": "leg-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "hip-thrust",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-extension",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "seated-calf-raise",
                    "sets": 2,
                    "reps": "12-20"
                }
            ]
        }
    ]
},

{
    "id": "four-day-dumbbell-upper-lower",
    "name": "4-Day Dumbbell-Only Upper Lower",
    "daysPerWeek": 4,
    "estimatedMinutes": "30-45",
    "level": "Beginner / Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Make your dumbbells the centrepiece of a complete training week. Four sessions alternate upper-body presses, rows and shoulder and arm work with goblet squats, lunges, split squats and single-leg hinges. Ideal for beginners and intermediate lifters with a bench and dumbbells. Concentrate on stable positions and consistent rep quality, particularly on unilateral movements, and increase difficulty when you can control the current workload.",
    "days": [
        {
            "name": "Day 1 - Upper A",
            "exercises": [
                {
                    "id": "dumbbell-bench-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 2,
                    "reps": "12-20"
                },
                {
                    "id": "hammer-curl",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 2 - Lower A",
            "exercises": [
                {
                    "id": "goblet-squat",
                    "sets": 4,
                    "reps": "8-15"
                },
                {
                    "id": "single-leg-romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lunge",
                    "sets": 3,
                    "reps": "10-15"
                },
                {
                    "id": "single-leg-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 3 - Upper B",
            "exercises": [
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "rear-delt-fly",
                    "sets": 2,
                    "reps": "12-20"
                },
                {
                    "id": "dumbbell-overhead-extension",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 4 - Lower B",
            "exercises": [
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-leg-romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "glute-bridge",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "single-leg-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        }
    ]
},

{
    "id": "four-day-bodyweight-upper-lower",
    "name": "4-Day Home Bodyweight Upper Lower",
    "daysPerWeek": 4,
    "estimatedMinutes": "30-45",
    "level": "Beginner / Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Build a capable physique using bodyweight as your resistance. Two upper days combine push-ups, pull-ups, dips and core work, while two lower days feature squats, lunges, glute bridges and single-leg movements. This four-day home split suits lifters who want a more structured calisthenics routine and have secure bars and supports. Scale each movement to your current strength and use controlled progression rather than chasing repetitions at any cost.",
    "days": [
        {
            "name": "Day 1 - Upper A",
            "exercises": [
                {
                    "id": "push-up",
                    "sets": 4,
                    "reps": "8-20"
                },
                {
                    "id": "pull-up",
                    "sets": 4,
                    "reps": "5-12"
                },
                {
                    "id": "dip",
                    "sets": 3,
                    "reps": "6-12"
                },
                {
                    "id": "plank",
                    "sets": 3,
                    "reps": "30-60 sec"
                }
            ]
        },
        {
            "name": "Day 2 - Lower A",
            "exercises": [
                {
                    "id": "bodyweight-squat",
                    "sets": 4,
                    "reps": "15-25"
                },
                {
                    "id": "lunge",
                    "sets": 3,
                    "reps": "10-16"
                },
                {
                    "id": "glute-bridge",
                    "sets": 4,
                    "reps": "12-25"
                },
                {
                    "id": "single-leg-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 3 - Upper B",
            "exercises": [
                {
                    "id": "pike-push-up",
                    "sets": 4,
                    "reps": "8-15"
                },
                {
                    "id": "chin-up",
                    "sets": 4,
                    "reps": "5-12"
                },
                {
                    "id": "push-up",
                    "sets": 3,
                    "reps": "8-20"
                },
                {
                    "id": "hanging-knee-raise",
                    "sets": 3,
                    "reps": "8-15"
                }
            ]
        },
        {
            "name": "Day 4 - Lower B",
            "exercises": [
                {
                    "id": "bulgarian-split-squat",
                    "sets": 4,
                    "reps": "8-15"
                },
                {
                    "id": "single-leg-romanian-deadlift",
                    "sets": 3,
                    "reps": "8-15"
                },
                {
                    "id": "back-extension",
                    "sets": 3,
                    "reps": "10-20"
                },
                {
                    "id": "side-plank",
                    "sets": 3,
                    "reps": "20-45 sec"
                }
            ]
        }
    ]
},

{
    "id": "four-day-gym-muscle-cardio-balance",
    "name": "4-Day Gym Muscle and Cardio Balance",
    "daysPerWeek": 4,
    "estimatedMinutes": "45-60",
    "level": "Intermediate",
    "trainingType": "Hybrid",
    "description": "Train for the best of both worlds. A dedicated upper session and lower session anchor the week, a cardio day builds aerobic capacity, and a combined full-body and rowing session ties everything together. Presses, rows, squats and hinges keep muscle development in focus. Built for intermediate gym users who want strength and fitness without choosing one over the other. Adjust cardio effort to preserve quality in your lifting sessions.",
    "days": [
        {
            "name": "Day 1 - Upper",
            "exercises": [
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "seated-cable-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                }
            ]
        },
        {
            "name": "Day 2 - Cardio",
            "exercises": [
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "30-40 min"
                }
            ]
        },
        {
            "name": "Day 3 - Lower",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-curl",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 4 - Full Body and Rower",
            "exercises": [
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "chest-supported-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "indoor-rower",
                    "sets": 1,
                    "reps": "15-20 min"
                }
            ]
        }
    ]
},

{
    "id": "four-day-strength-endurance",
    "name": "4-Day Concurrent Strength and Endurance",
    "daysPerWeek": 4,
    "estimatedMinutes": "45-60",
    "level": "Intermediate",
    "trainingType": "Hybrid",
    "description": "Become stronger without leaving your endurance behind. Two full-body lifting sessions alternate with bike intervals and steady cardio, creating a clear rhythm between resistance and aerobic work. Squats, bench presses, rows and hinges provide the strength foundation. Ideal for intermediate hybrid trainees who want distinct training priorities on different days. Progress the lifting and cardio workloads gradually rather than pushing both to the limit at once.",
    "days": [
        {
            "name": "Day 1 - Full Body Strength A",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "barbell-row",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "plank",
                    "sets": 3,
                    "reps": "30-60 sec"
                }
            ]
        },
        {
            "name": "Day 2 - Cardio Intervals",
            "exercises": [
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "25-35 min"
                }
            ]
        },
        {
            "name": "Day 3 - Full Body Strength B",
            "exercises": [
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lunge",
                    "sets": 3,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 4 - Steady Cardio",
            "exercises": [
                {
                    "id": "running",
                    "sets": 1,
                    "reps": "30-45 min"
                }
            ]
        }
    ]
},

{
    "id": "four-day-cardio-fitness-builder",
    "name": "4-Day Cardio Fitness Builder",
    "daysPerWeek": 4,
    "estimatedMinutes": "30-45",
    "level": "Beginner / Intermediate",
    "trainingType": "Cardio",
    "description": "Give your cardiovascular training a roadmap. Four sessions rotate easy cycling, rowing intervals, recovery cardio and a longer steady effort. This mix helps beginners and intermediate trainees practice different intensities instead of turning every workout into a race. Keep easy days genuinely easy, use controlled intervals and increase duration or pace gradually. A rewarding choice for building a more consistent aerobic routine.",
    "days": [
        {
            "name": "Day 1 - Easy Bike",
            "exercises": [
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "30-40 min"
                }
            ]
        },
        {
            "name": "Day 2 - Rower Intervals",
            "exercises": [
                {
                    "id": "indoor-rower",
                    "sets": 1,
                    "reps": "25-35 min"
                }
            ]
        },
        {
            "name": "Day 3 - Recovery Cardio",
            "exercises": [
                {
                    "id": "running",
                    "sets": 1,
                    "reps": "20-30 min easy"
                }
            ]
        },
        {
            "name": "Day 4 - Longer Steady Session",
            "exercises": [
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "40-45 min"
                }
            ]
        }
    ]
},

{
    "id": "five-day-ppl-upper-lower",
    "name": "5-Day Push Pull Legs Upper Lower",
    "daysPerWeek": 5,
    "estimatedMinutes": "45-60",
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Take your bodybuilding week to the next level. Three dedicated push, pull and leg sessions establish the foundation, then an upper and lower session revisit the major muscle groups with complementary movements. Free-weight compounds and machine accessories give intermediate lifters a broad range of muscle-building work. Make recovery part of the plan, use consistent technique and progress across the week rather than trying to set records every day.",
    "days": [
        {
            "name": "Day 1 - Push",
            "exercises": [
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "tricep-pushdown",
                    "sets": 3,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 2 - Pull",
            "exercises": [
                {
                    "id": "pull-up",
                    "sets": 3,
                    "reps": "6-12"
                },
                {
                    "id": "barbell-row",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "seated-cable-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "face-pull",
                    "sets": 3,
                    "reps": "12-20"
                },
                {
                    "id": "dumbbell-curl",
                    "sets": 3,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 3 - Legs",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-curl",
                    "sets": 3,
                    "reps": "10-15"
                },
                {
                    "id": "standing-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 4 - Upper",
            "exercises": [
                {
                    "id": "incline-barbell-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "machine-shoulder-press",
                    "sets": 2,
                    "reps": "8-15"
                },
                {
                    "id": "machine-row",
                    "sets": 3,
                    "reps": "8-15"
                },
                {
                    "id": "cable-curl",
                    "sets": 2,
                    "reps": "10-15"
                },
                {
                    "id": "overhead-tricep-extension",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 5 - Lower",
            "exercises": [
                {
                    "id": "hack-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "hip-thrust",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-extension",
                    "sets": 3,
                    "reps": "10-15"
                },
                {
                    "id": "seated-leg-curl",
                    "sets": 3,
                    "reps": "10-15"
                },
                {
                    "id": "seated-calf-raise",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        }
    ]
},

{
    "id": "five-day-home-dumbbell-cardio",
    "name": "5-Day Home Dumbbell and Cardio Plan",
    "daysPerWeek": 5,
    "estimatedMinutes": "30-45",
    "level": "Beginner / Intermediate",
    "trainingType": "Hybrid",
    "description": "Create a complete fitness week without a commercial gym. Three dumbbell sessions cover upper body, lower body and full body, separated by easy cardio and interval days. Presses, rows, goblet squats and split squats provide resistance work while running-based sessions develop fitness. Ideal for beginners and intermediate trainees with limited equipment. Scale the cardio to your ability and build repetitions or load as your strength develops.",
    "days": [
        {
            "name": "Day 1 - Dumbbell Upper",
            "exercises": [
                {
                    "id": "dumbbell-bench-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 2,
                    "reps": "8-12"
                },
                {
                    "id": "hammer-curl",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 2 - Easy Cardio",
            "exercises": [
                {
                    "id": "running",
                    "sets": 1,
                    "reps": "25-35 min easy"
                }
            ]
        },
        {
            "name": "Day 3 - Dumbbell Lower",
            "exercises": [
                {
                    "id": "goblet-squat",
                    "sets": 4,
                    "reps": "8-15"
                },
                {
                    "id": "single-leg-romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lunge",
                    "sets": 3,
                    "reps": "10-15"
                },
                {
                    "id": "glute-bridge",
                    "sets": 3,
                    "reps": "12-20"
                }
            ]
        },
        {
            "name": "Day 4 - Cardio Intervals",
            "exercises": [
                {
                    "id": "running",
                    "sets": 1,
                    "reps": "20-30 min"
                }
            ]
        },
        {
            "name": "Day 5 - Dumbbell Full Body",
            "exercises": [
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "single-arm-dumbbell-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lateral-raise",
                    "sets": 2,
                    "reps": "12-20"
                }
            ]
        }
    ]
},

{
    "id": "five-day-balanced-gym-cardio",
    "name": "5-Day Balanced Gym and Cardio Plan",
    "daysPerWeek": 5,
    "estimatedMinutes": "45-60",
    "level": "Intermediate",
    "trainingType": "Hybrid",
    "description": "Build a physique that feels as capable as it looks. Upper, lower and full-body lifting sessions share the week with cardio intervals and steady aerobic work. Squats, presses, rows and hip thrusts anchor the resistance side while cycling and rowing add variety to conditioning. Designed for intermediate trainees who can commit five days and want both muscle and fitness. Manage effort across the week so each discipline supports rather than crowds out the other.",
    "days": [
        {
            "name": "Day 1 - Upper",
            "exercises": [
                {
                    "id": "barbell-bench-press",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "seated-cable-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "dumbbell-shoulder-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "lat-pulldown",
                    "sets": 3,
                    "reps": "8-12"
                }
            ]
        },
        {
            "name": "Day 2 - Lower",
            "exercises": [
                {
                    "id": "back-squat",
                    "sets": 3,
                    "reps": "6-10"
                },
                {
                    "id": "romanian-deadlift",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "leg-curl",
                    "sets": 2,
                    "reps": "10-15"
                }
            ]
        },
        {
            "name": "Day 3 - Cardio Intervals",
            "exercises": [
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "25-35 min"
                }
            ]
        },
        {
            "name": "Day 4 - Full Body",
            "exercises": [
                {
                    "id": "incline-dumbbell-press",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "chest-supported-row",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "bulgarian-split-squat",
                    "sets": 3,
                    "reps": "8-12"
                },
                {
                    "id": "hip-thrust",
                    "sets": 3,
                    "reps": "8-12"
                }
            ]
        },
        {
            "name": "Day 5 - Steady Cardio",
            "exercises": [
                {
                    "id": "indoor-rower",
                    "sets": 1,
                    "reps": "30-45 min"
                }
            ]
        }
    ]
},

{
    "id": "five-day-cardio-variety",
    "name": "5-Day Cardio Variety Plan",
    "daysPerWeek": 5,
    "estimatedMinutes": "30-60",
    "level": "Intermediate",
    "trainingType": "Cardio",
    "description": "Break free from the same cardio session on repeat. This five-day plan rotates an easy run, bike intervals, recovery rowing, SkiErg tempo work and a longer steady session. Each day brings a different challenge, helping intermediate trainees build a varied aerobic routine while managing intensity. Keep recovery sessions comfortable and progress harder efforts gradually. The aim is sustainable cardiovascular performance, not five consecutive all-out workouts.",
    "days": [
        {
            "name": "Day 1 - Easy Run",
            "exercises": [
                {
                    "id": "running",
                    "sets": 1,
                    "reps": "30-40 min easy"
                }
            ]
        },
        {
            "name": "Day 2 - Bike Intervals",
            "exercises": [
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "25-35 min"
                }
            ]
        },
        {
            "name": "Day 3 - Recovery Row",
            "exercises": [
                {
                    "id": "indoor-rower",
                    "sets": 1,
                    "reps": "20-30 min easy"
                }
            ]
        },
        {
            "name": "Day 4 - SkiErg Tempo",
            "exercises": [
                {
                    "id": "ski-erg",
                    "sets": 1,
                    "reps": "25-35 min"
                }
            ]
        },
        {
            "name": "Day 5 - Longer Steady Cardio",
            "exercises": [
                {
                    "id": "stationary-bike",
                    "sets": 1,
                    "reps": "45-60 min"
                }
            ]
        }
    ]
}
,
{
  id: "stronglifts-5x5-adapted",
  name: "StrongLifts 5×5 — Level Up Adaptation",
  daysPerWeek: 3,
  estimatedMinutes: "45-75",
  level: "Beginner",
  trainingType: "Strength",
  description: "Master the barbell basics and build a foundation you can carry into years of training. This three-day Level Up adaptation alternates full-body sessions built around squats, bench presses, rows, overhead presses and deadlifts. Ideal for beginners who want a clear strength-oriented routine rather than a long list of accessories. Start conservatively, practice consistent technique and earn load increases through successful repetitions. This is a Level Up adaptation, not the official StrongLifts program.",
  templateFamily: "Full Body A/B",
  sourceName: "StrongLifts 5×5",
  sourceUrl: "https://stronglifts.com/stronglifts-5x5/",
  adaptationNote: "Level Up may add accessories, substitute equipment, and adjust weekly volume while preserving the alternating full-body backbone.",
  days: [
    { name: "Full Body A", exercises: [
      { id: "back-squat", sets: 5, reps: "5" },
      { id: "barbell-bench-press", sets: 5, reps: "5" },
      { id: "barbell-row", sets: 5, reps: "5" }
    ]},
    { name: "Full Body B", exercises: [
      { id: "back-squat", sets: 5, reps: "5" },
      { id: "overhead-press", sets: 5, reps: "5" },
      { id: "conventional-deadlift", sets: 2, reps: "5" }
    ]},
    { name: "Full Body A — Repeat", exercises: [
      { id: "back-squat", sets: 5, reps: "5" },
      { id: "barbell-bench-press", sets: 5, reps: "5" },
      { id: "barbell-row", sets: 5, reps: "5" }
    ]}
  ]
},
{
  id: "phul-adapted",
  name: "PHUL — Level Up Adaptation",
  daysPerWeek: 4,
  estimatedMinutes: "60-75",
  level: "Intermediate",
  trainingType: "Hybrid",
  description: "Combine the satisfaction of heavier lifting with the detail of bodybuilding. This four-day Level Up adaptation of the PHUL structure separates upper and lower power sessions from upper and lower hypertrophy sessions. Bench presses, rows and squats anchor strength work, while additional presses, pulls, leg work and isolation exercises support muscle development. Designed for intermediate lifters who enjoy both styles. Match effort to the purpose of each session and recover between demanding workouts.",
  templateFamily: "Power Hypertrophy Upper Lower",
  sourceName: "PHUL",
  sourceUrl: "https://www.muscleandstrength.com/workouts/phul-workout",
  adaptationNote: "Level Up preserves the power/hypertrophy upper-lower rhythm while adjusting exercise choice and direct volume.",
  days: [
    { name: "Upper Power", exercises: [
      { id: "barbell-bench-press", sets: 4, reps: "3-5" },
      { id: "barbell-row", sets: 4, reps: "3-5" },
      { id: "overhead-press", sets: 3, reps: "6-10" },
      { id: "lat-pulldown", sets: 3, reps: "6-10" },
      { id: "dumbbell-curl", sets: 3, reps: "6-10" },
      { id: "tricep-pushdown", sets: 3, reps: "6-10" }
    ]},
    { name: "Lower Power", exercises: [
      { id: "back-squat", sets: 4, reps: "3-5" },
      { id: "romanian-deadlift", sets: 4, reps: "5-8" },
      { id: "leg-press", sets: 3, reps: "6-10" },
      { id: "leg-curl", sets: 3, reps: "6-10" },
      { id: "standing-calf-raise", sets: 4, reps: "6-10" }
    ]},
    { name: "Upper Hypertrophy", exercises: [
      { id: "incline-dumbbell-press", sets: 3, reps: "8-12" },
      { id: "seated-cable-row", sets: 3, reps: "8-12" },
      { id: "dumbbell-shoulder-press", sets: 3, reps: "8-12" },
      { id: "lat-pulldown", sets: 3, reps: "10-15" },
      { id: "lateral-raise", sets: 3, reps: "12-15" },
      { id: "hammer-curl", sets: 3, reps: "10-15" },
      { id: "overhead-tricep-extension", sets: 3, reps: "10-15" }
    ]},
    { name: "Lower Hypertrophy", exercises: [
      { id: "hack-squat", sets: 3, reps: "8-12" },
      { id: "romanian-deadlift", sets: 3, reps: "8-12" },
      { id: "bulgarian-split-squat", sets: 3, reps: "10-15" },
      { id: "leg-curl", sets: 3, reps: "10-15" },
      { id: "hip-thrust", sets: 3, reps: "8-12" },
      { id: "seated-calf-raise", sets: 4, reps: "10-15" }
    ]}
  ]
},
{
  id: "metallicadpa-ppl-adapted",
  name: "A Linear Progression Based PPL Program for Beginners (Adapted)",
  daysPerWeek: 6,
  estimatedMinutes: "60-75",
  level: "Beginner / Intermediate",
  trainingType: "Hypertrophy",
  description: "Immerse yourself in the rhythm of a classic six-day bodybuilding week. This Level Up adaptation repeats pull, push and legs with complementary exercises across the A and B sessions, combining deadlifts, rows, presses and squats with targeted accessories. Suited to beginner and intermediate lifters who can sustain frequent training and adequate recovery. Progress the compound anchors deliberately and resist the temptation to add volume simply because you train often. Not the original unmodified routine.",
  templateFamily: "Push Pull Legs ×2",
  sourceLabel: "u/Metallicadpa",
  sourceName: "u/Metallicadpa · r/Fitness · Original Reddit post",
  sourceUrl: "https://www.reddit.com/r/Fitness/comments/37ylk5/a_linear_progression_based_ppl_program_for/",
  adaptationNote: "Originally shared on r/Fitness by u/Metallicadpa (the original account is now deleted). This adaptation changes exercise selection, sets and volume, and uses Level Up progression recommendations rather than automatically enforcing the original linear weight increases, AMRAP targets and deload rules. See the original thread for the unmodified program.",
  days: [
    { name: "Pull A", exercises: [
      { id: "conventional-deadlift", sets: 3, reps: "5" },
      { id: "barbell-row", sets: 3, reps: "8-12" },
      { id: "lat-pulldown", sets: 3, reps: "8-12" },
      { id: "face-pull", sets: 3, reps: "12-15" },
      { id: "dumbbell-curl", sets: 3, reps: "8-12" },
      { id: "hammer-curl", sets: 3, reps: "8-12" }
    ]},
    { name: "Push A", exercises: [
      { id: "barbell-bench-press", sets: 4, reps: "5" },
      { id: "overhead-press", sets: 3, reps: "8-12" },
      { id: "incline-dumbbell-press", sets: 3, reps: "8-12" },
      { id: "lateral-raise", sets: 3, reps: "12-15" },
      { id: "tricep-pushdown", sets: 3, reps: "8-12" },
      { id: "overhead-tricep-extension", sets: 3, reps: "8-12" }
    ]},
    { name: "Legs A", exercises: [
      { id: "back-squat", sets: 4, reps: "5" },
      { id: "romanian-deadlift", sets: 3, reps: "8-12" },
      { id: "leg-press", sets: 3, reps: "8-12" },
      { id: "leg-curl", sets: 3, reps: "8-12" },
      { id: "standing-calf-raise", sets: 4, reps: "8-12" }
    ]},
    { name: "Pull B", exercises: [
      { id: "barbell-row", sets: 4, reps: "5" },
      { id: "pull-up", sets: 3, reps: "6-10" },
      { id: "chest-supported-row", sets: 3, reps: "8-12" },
      { id: "face-pull", sets: 3, reps: "12-15" },
      { id: "hammer-curl", sets: 3, reps: "8-12" },
      { id: "dumbbell-curl", sets: 3, reps: "8-12" }
    ]},
    { name: "Push B", exercises: [
      { id: "overhead-press", sets: 4, reps: "5" },
      { id: "dumbbell-bench-press", sets: 3, reps: "8-12" },
      { id: "incline-dumbbell-press", sets: 3, reps: "8-12" },
      { id: "cable-lateral-raise", sets: 3, reps: "12-15" },
      { id: "tricep-pushdown", sets: 3, reps: "8-12" },
      { id: "overhead-tricep-extension", sets: 3, reps: "8-12" }
    ]},
    { name: "Legs B", exercises: [
      { id: "back-squat", sets: 3, reps: "8-12" },
      { id: "hip-thrust", sets: 3, reps: "8-12" },
      { id: "bulgarian-split-squat", sets: 3, reps: "8-12" },
      { id: "leg-curl", sets: 3, reps: "8-12" },
      { id: "seated-calf-raise", sets: 4, reps: "10-15" }
    ]}
  ]
}

];


presetPlans.push(...bodyweightWorkoutPlans);

// Level Up glute-focused training collection.
presetPlans.push(...[
  {
    "id": "the-booty-maker",
    "name": "The Booty Maker",
    "daysPerWeek": 4,
    "estimatedMinutes": "50-65",
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "description": "A glute-first four-day gym split for women seeking fuller, stronger glutes while maintaining balanced upper-body development. Two dedicated lower-body sessions pair heavy hip thrusts with lengthened-position work from Romanian deadlifts and split squats. Two upper-body sessions provide recovery between lower days without neglecting back, shoulders or arms. Start with the lower end of the rep targets, leaving approximately two reps in reserve; add load only after reaching the upper target with consistent technique.",
    "days": [
      {
        "name": "Day 1 - Glutes & Hamstrings",
        "exercises": [
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "bulgarian-split-squat",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "seated-leg-curl",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Day 2 - Upper A",
        "exercises": [
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "10-12"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Day 3 - Glutes & Quads",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "step-up",
            "sets": 2,
            "reps": "10-12"
          },
          {
            "id": "leg-extension",
            "sets": 2,
            "reps": "12-15"
          }
        ]
      },
      {
        "name": "Day 4 - Upper B",
        "exercises": [
          {
            "id": "chest-supported-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "plank",
            "sets": 2,
            "reps": "30-45 sec"
          }
        ]
      }
    ]
  },
  {
    "id": "glute-foundations",
    "name": "Glute Foundations",
    "daysPerWeek": 3,
    "estimatedMinutes": "35-50",
    "level": "Beginner",
    "trainingType": "Hypertrophy",
    "description": "Start building your glutes with confidence, not guesswork. This approachable three-day gym routine introduces hip thrusts, goblet squats, Romanian deadlifts, leg presses and step-ups across two dedicated lower-body sessions, with a separate upper-body day for balance. Created for women new to glute-focused lifting who want to feel comfortable with the essentials before tackling more demanding specialization. Leave recovery time between lower sessions, master your technique and build strength one repetition at a time.",
    "days": [
      {
        "name": "Day 1 - Glute Foundation A",
        "exercises": [
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "goblet-squat",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "seated-leg-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Day 2 - Upper Body",
        "exercises": [
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Day 3 - Glute Foundation B",
        "exercises": [
          {
            "id": "romanian-deadlift",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "leg-press",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "glute-bridge",
            "sets": 2,
            "reps": "12-20"
          },
          {
            "id": "step-up",
            "sets": 2,
            "reps": "8-12"
          }
        ]
      }
    ]
  },
  {
    "id": "home-glute-sculpt",
    "name": "Home Glute Builder",
    "daysPerWeek": 3,
    "estimatedMinutes": "30-45",
    "level": "Beginner / Intermediate",
    "trainingType": "Hypertrophy",
    "description": "Build stronger glutes from the comfort of home. Two lower-body sessions combine glute bridges, goblet squats, Romanian deadlifts and split squats, while a dedicated upper session keeps the rest of your physique developing. Designed for beginner and intermediate lifters with dumbbells and bodyweight rather than gym machines. Use stable supports, control the stretch and contraction, and increase reps or resistance when your current sets feel repeatable.",
    "equipmentNotes": "Dumbbells and a stable bench or step; no gym machines required.",
    "days": [
      {
        "name": "Day 1 - Glute Strength",
        "exercises": [
          {
            "id": "glute-bridge",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "single-leg-romanian-deadlift",
            "sets": 2,
            "reps": "8-12"
          }
        ]
      },
      {
        "name": "Day 2 - Upper Body",
        "exercises": [
          {
            "id": "push-up",
            "sets": 3,
            "reps": "6-15"
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Day 3 - Glutes & Single-Leg Work",
        "exercises": [
          {
            "id": "bulgarian-split-squat",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "romanian-deadlift",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "glute-bridge",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      }
    ]
  },
  {
    "id": "glute-strength-specialization",
    "name": "Glute Strength Specialization",
    "daysPerWeek": 5,
    "estimatedMinutes": "45-65",
    "level": "Advanced",
    "trainingType": "Hypertrophy",
    "description": "Make glute development the headline of your training week. This advanced five-day split distributes heavy hip thrusts, squat and hinge work, and unilateral accessories across three lower sessions, with two upper-body days to preserve balanced development. Built for experienced women who already train consistently and recover well from frequent lower-body work. Treat recovery as seriously as the lifting: avoid failure on every set and reduce volume when performance declines.",
    "days": [
      {
        "name": "Day 1 - Heavy Glutes",
        "exercises": [
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "5-8"
          },
          {
            "id": "romanian-deadlift",
            "sets": 2,
            "reps": "6-10"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Day 2 - Upper Push & Pull",
        "exercises": [
          {
            "id": "barbell-bench-press",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Day 3 - Glutes & Quads",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "bulgarian-split-squat",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "leg-extension",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Day 4 - Upper Body",
        "exercises": [
          {
            "id": "seated-cable-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Day 5 - Glute Accessory",
        "exercises": [
          {
            "id": "hip-thrust",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "step-up",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "single-leg-romanian-deadlift",
            "sets": 2,
            "reps": "10-12"
          }
        ]
      }
    ]
  }
]);

presetPlans.push(...[
  {
    "id": "hypertrophy-lab",
    "name": "The Hypertrophy Lab",
    "collection": "Science-Based Training",
    "level": "Intermediate / Advanced",
    "estimatedMinutes": "50-70",
    "description": "Turn the gym into your own muscle-building laboratory. This five-day program is built for intermediate and advanced lifters who want more than simply adding weight to the bar. Two upper days, two lower days and a dedicated arms-and-delts session combine compound lifts with targeted isolation work. Begin with three reps in reserve, work toward one or two over four weeks, then deload by reducing sets and effort. Add volume only when recovery supports it. An original Level Up adaptation of general hypertrophy principles associated with Dr. Mike Israetel, not an official RP program.",
    "days": [
      {
        "name": "Upper A",
        "exercises": [
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower A",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "standing-calf-raise",
            "sets": 3,
            "reps": "10-20"
          }
        ]
      },
      {
        "name": "Upper B",
        "exercises": [
          {
            "id": "barbell-bench-press",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "chest-supported-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower B",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "seated-calf-raise",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Arms and Delts",
        "exercises": [
          {
            "id": "cable-lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "reverse-pec-deck",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "preacher-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "overhead-tricep-extension",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      }
    ],
    "daysPerWeek": 5,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up adaptation • Mike Israetel principles"
  },
  {
    "id": "minimum-effective-dose",
    "name": "Minimum Effective Dose",
    "collection": "Science-Based Training",
    "level": "Beginner / Intermediate",
    "estimatedMinutes": "30-45",
    "description": "Make every set earn its place. Designed for beginners and intermediate lifters who want meaningful muscle-building work without spending their lives in the gym, this three-day full-body routine pairs efficient presses, pulls and lower-body movements with just two working sets per exercise. Train on nonconsecutive days, build reps before adding load and keep two to three reps in reserve. A focused approach for anyone who values consistency over marathon sessions.",
    "days": [
      {
        "name": "Full Body A",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "romanian-deadlift",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Full Body B",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "incline-dumbbell-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "leg-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Full Body C",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "machine-chest-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "hip-thrust",
            "sets": 2,
            "reps": "8-12"
          }
        ]
      }
    ],
    "daysPerWeek": 3,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "stimulus-protocol",
    "name": "The Stimulus Protocol",
    "collection": "Science-Based Training",
    "level": "Intermediate",
    "estimatedMinutes": "45-60",
    "description": "Chase the stimulus, not the ego. This four-day upper/lower program puts muscular tension front and centre with stable machine presses, supported rows, cables and dedicated leg work. It is built for intermediate lifters who enjoy controlled, purposeful repetitions and want to make their working sets count. Use a comfortable full range of motion, keep one to three reps in reserve and let clean execution guide progression rather than momentum.",
    "days": [
      {
        "name": "Upper A",
        "exercises": [
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "chest-supported-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "cable-lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower A",
        "exercises": [
          {
            "id": "hack-squat",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "leg-extension",
            "sets": 2,
            "reps": "12-15"
          },
          {
            "id": "standing-calf-raise",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Upper B",
        "exercises": [
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "reverse-pec-deck",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "preacher-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower B",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "seated-calf-raise",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      }
    ],
    "daysPerWeek": 4,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "natural-ascension",
    "name": "Natural Ascension",
    "collection": "Science-Based Training",
    "level": "Intermediate",
    "estimatedMinutes": "45-60",
    "description": "Build a physique that grows with you. Natural Ascension is a balanced four-day upper/lower split for intermediate lifters looking for sustainable muscle development without constantly reinventing their training. Presses, rows, squats and hinges form the backbone, with targeted accessories rounding out the physique. Keep most sets around two reps in reserve, build reps within the prescribed range and then increase load. The mission is steady, repeatable progress rather than a single heroic workout.",
    "days": [
      {
        "name": "Upper A",
        "exercises": [
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower A",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "standing-calf-raise",
            "sets": 3,
            "reps": "10-20"
          }
        ]
      },
      {
        "name": "Upper B",
        "exercises": [
          {
            "id": "barbell-bench-press",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "chest-supported-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower B",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "seated-calf-raise",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      }
    ],
    "daysPerWeek": 4,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "adaptive-overload",
    "name": "Adaptive Overload",
    "collection": "Science-Based Training",
    "level": "Intermediate / Advanced",
    "estimatedMinutes": "45-65",
    "description": "Make your training log your competitive advantage. This five-day upper, lower, push, pull and lower split is designed for experienced lifters ready to turn logged performance into purposeful progression. Heavy compound movements and targeted accessories give each session a distinct role while keeping the entire physique in play. Use your recorded reps and loads to guide progression, and hold or reduce volume when recovery slips. Recovery-driven set changes are manual, not automatic.",
    "days": [
      {
        "name": "Upper",
        "exercises": [
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower A",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "standing-calf-raise",
            "sets": 3,
            "reps": "10-20"
          }
        ]
      },
      {
        "name": "Push",
        "exercises": [
          {
            "id": "incline-barbell-press",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "tricep-pushdown",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Pull",
        "exercises": [
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "barbell-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "reverse-pec-deck",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "dumbbell-curl",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower B",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "seated-calf-raise",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      }
    ],
    "daysPerWeek": 5,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "project-peach",
    "name": "Project Peach",
    "collection": "Glute & Lower Body",
    "level": "Intermediate",
    "estimatedMinutes": "45-60",
    "description": "Put glute development at the heart of your training week. Project Peach is a four-day gym split for intermediate lifters who want stronger, fuller glutes while continuing to develop a balanced upper body. A glute-and-quad session combines hip thrusts, split squats and leg presses, while a glute-and-hamstring session brings hinges, thrusts and step-ups into the mix. Two upper-body days round out the week. Progress with controlled reps and give your lower body time to recover between sessions.",
    "days": [
      {
        "name": "Glutes and Quads",
        "exercises": [
          {
            "id": "hip-thrust",
            "sets": 4,
            "reps": "8-12"
          },
          {
            "id": "bulgarian-split-squat",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Upper A",
        "exercises": [
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Glutes and Hamstrings",
        "exercises": [
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "step-up",
            "sets": 2,
            "reps": "10-12"
          }
        ]
      },
      {
        "name": "Upper B",
        "exercises": [
          {
            "id": "barbell-bench-press",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "chest-supported-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      }
    ],
    "daysPerWeek": 4,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "busy-dad",
    "name": "The Busy Dad",
    "collection": "Lifestyle Training",
    "level": "Beginner / Intermediate",
    "estimatedMinutes": "35-45",
    "description": "A packed calendar does not have to mean putting your fitness on hold. The Busy Dad is built around three efficient, nonconsecutive full-body sessions of roughly 35–45 minutes, with practical presses, pulls and lower-body lifts that make the most of limited gym time. Ideal for beginners and intermediate lifters juggling work, family and everything in between. Focus on repeatable technique and small improvements each week. Make training a routine that fits your life, not another source of stress.",
    "days": [
      {
        "name": "Full Body A",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "romanian-deadlift",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Full Body B",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Full Body C",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "hip-thrust",
            "sets": 2,
            "reps": "8-12"
          }
        ]
      }
    ],
    "daysPerWeek": 3,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "weekend-warrior",
    "name": "Weekend Warrior",
    "collection": "Lifestyle Training",
    "level": "Beginner / Intermediate",
    "estimatedMinutes": "40-55",
    "description": "Two sessions. One clear mission: make your limited gym time count. Weekend Warrior delivers a pair of full-body workouts built around presses, rows, pulldowns, squats and hinges for beginner and intermediate lifters with demanding schedules. Each session covers the major movement patterns without unnecessary complexity. If your only opportunity is back-to-back days, keep effort moderate and adjust loads when fatigue builds. A practical way to keep momentum when the rest of the week belongs to everything else.",
    "days": [
      {
        "name": "Session A",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "romanian-deadlift",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Session B",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      }
    ],
    "daysPerWeek": 2,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "iron-anywhere",
    "name": "Iron Anywhere",
    "collection": "Lifestyle Training",
    "level": "Intermediate",
    "estimatedMinutes": "35-50",
    "description": "Your gym is wherever you decide to train. Iron Anywhere is a three-day upper, lower and full-body program built around dumbbells and bodyweight, ideal for intermediate lifters training at home or on the road. From presses and rows to goblet squats, Romanian deadlifts and split squats, the routine makes simple equipment work hard. Use a stable support when needed, control every repetition and progress reps or load as equipment and technique allow. No elaborate machine lineup required.",
    "days": [
      {
        "name": "Upper",
        "exercises": [
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "dumbbell-romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "bulgarian-split-squat",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "glute-bridge",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Full Body",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "push-up",
            "sets": 3,
            "reps": "8-15"
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "12-20"
          }
        ]
      }
    ],
    "daysPerWeek": 3,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "the-comeback",
    "name": "The Comeback",
    "collection": "Lifestyle Training",
    "level": "Beginner",
    "estimatedMinutes": "25-40",
    "description": "Your next chapter starts here, not where you left off. The Comeback is a gentle two-day full-body return-to-training program for beginners or anyone rebuilding consistency after time away. Straightforward presses, pulls, leg work and hip hinges offer a low-volume way to rediscover your rhythm without chasing old personal records. Start light with three to four reps in reserve and build confidence before pushing harder. The goal is to finish each session ready to come back for the next one.",
    "days": [
      {
        "name": "Full Body A",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "romanian-deadlift",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Full Body B",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "machine-chest-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "hip-thrust",
            "sets": 2,
            "reps": "8-12"
          }
        ]
      }
    ],
    "daysPerWeek": 2,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "sleeve-splitter",
    "name": "Sleeve Splitter",
    "collection": "Muscle Specialization",
    "level": "Intermediate",
    "estimatedMinutes": "45-60",
    "description": "Give your arms their own spotlight. Sleeve Splitter is a four-day specialization program for intermediate lifters chasing fuller biceps, thicker triceps and a more commanding upper-body silhouette. A dedicated arm day brings barbell and preacher curls, hammer curls, pushdowns and overhead extensions together, while two upper sessions provide additional arm stimulus and balanced chest, back and shoulder work. A separate lower day keeps the rest of your physique in the game. Chase controlled contractions and gradually progress reps or load rather than swinging through the hard sets.",
    "days": [
      {
        "name": "Upper A",
        "exercises": [
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Lower",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "standing-calf-raise",
            "sets": 3,
            "reps": "10-20"
          }
        ]
      },
      {
        "name": "Arms",
        "exercises": [
          {
            "id": "barbell-curl",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "preacher-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "tricep-pushdown",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "overhead-tricep-extension",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "12-15"
          }
        ]
      },
      {
        "name": "Upper B",
        "exercises": [
          {
            "id": "barbell-bench-press",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "chest-supported-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      }
    ],
    "daysPerWeek": 4,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  },
  {
    "id": "wingspan",
    "name": "Wingspan",
    "collection": "Muscle Specialization",
    "level": "Intermediate",
    "estimatedMinutes": "45-60",
    "description": "Build a back that commands attention from every angle. Wingspan is a four-day intermediate hypertrophy split for lifters chasing wider lats, a stronger upper back and that unmistakable V-taper. Pull-ups and pulldowns put width first, supported and cable rows develop thickness, and lateral raises complement the silhouette. Dedicated lower and push sessions keep your physique balanced, with a second back-and-legs session bringing the weekly focus full circle. Make each pull deliberate, control the stretch and build performance over time.",
    "days": [
      {
        "name": "Back Width",
        "exercises": [
          {
            "id": "pull-up",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "lat-pulldown",
            "sets": 4,
            "reps": "8-12"
          },
          {
            "id": "chest-supported-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      },
      {
        "name": "Lower",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "standing-calf-raise",
            "sets": 3,
            "reps": "10-20"
          }
        ]
      },
      {
        "name": "Push",
        "exercises": [
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      },
      {
        "name": "Back and Legs",
        "exercises": [
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "seated-cable-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          }
        ]
      }
    ],
    "daysPerWeek": 4,
    "trainingType": "Hypertrophy",
    "sourceLabel": "Level Up Original"
  }
]);

presetPlans.push(...newBeginningPrograms);
presetPlans.push(...heroSeries);
presetPlans.push(...parenthoodSeries, ...hybridAthletePlans);
presetPlans.push(...strengthSeries, ...absCoreSeries);
presetPlans.push(...signaturePrograms);
presetPlans.push(...proOriginalPrograms);

// Attributed community routines; original progression instructions are manual.
presetPlans.push(...[
  {
    "id": "reddit-basic-beginner",
    "name": "r/Fitness Basic Beginner Routine",
    "accessTier": "free",
    "sourceLabel": "r/Fitness Wiki contributors",
    "sourceName": "r/Fitness Wiki contributors",
    "sourceUrl": "https://thefitness.wiki/routines/r-fitness-basic-beginner-routine/",
    "level": "Beginner",
    "daysPerWeek": 3,
    "estimatedMinutes": "30-45",
    "trainingType": "Strength",
    "description": "Learn the foundational barbell movements with two short alternating workouts. Alternate A/B/A one week and B/A/B the next, leaving a rest day between lifting sessions. Each exercise has two sets of five and a final set of at least five, stopping with one or two good reps in reserve. Rest 2–3 minutes between sets. Follow for no more than three months. Include two conditioning days: 15–30 minutes easy and 10–15 minutes harder.",
    "progression": "Original rules: add 2.5 lb to upper lifts and 5 lb to lower lifts each exposure; double these increases if the final set exceeds ten reps. Reduce load by 10% if fewer than 15 total reps are completed. Apply these manually.",
    "adaptationNote": "Logger lists five reps per set; manually record extra repetitions on the final set. The two workouts must alternate across weeks; the displayed third session is A, so swap it with B as needed and follow the source schedule. Automatic Level Up suggestions do not enforce the original AMRAP or deload rules.",
    "days": [
      {
        "name": "Workout A",
        "exercises": [
          {
            "id": "barbell-row",
            "sets": 3,
            "reps": "5"
          },
          {
            "id": "barbell-bench-press",
            "sets": 3,
            "reps": "5"
          },
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "5"
          }
        ]
      },
      {
        "name": "Workout B",
        "exercises": [
          {
            "id": "chin-up",
            "sets": 3,
            "reps": "5"
          },
          {
            "id": "overhead-press",
            "sets": 3,
            "reps": "5"
          },
          {
            "id": "conventional-deadlift",
            "sets": 3,
            "reps": "5"
          }
        ]
      },
      {
        "name": "Workout A (alternate with B next week)",
        "exercises": [
          {
            "id": "barbell-row",
            "sets": 3,
            "reps": "5"
          },
          {
            "id": "barbell-bench-press",
            "sets": 3,
            "reps": "5"
          },
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "5"
          }
        ]
      }
    ]
  },
  {
    "id": "reddit-dumbbell-ppl",
    "name": "Dumbbell P/P/L (Proposed Alternative to Dumbbell Stopgap)",
    "accessTier": "free",
    "sourceLabel": "u/gregariousHermit",
    "sourceName": "u/gregariousHermit · r/Fitness",
    "sourceUrl": "https://thefitness.wiki/reddit-archive/dumbbell-stopgap-ppl/",
    "level": "Beginner / Intermediate",
    "daysPerWeek": 6,
    "estimatedMinutes": "35-55",
    "trainingType": "Hypertrophy",
    "description": "A dumbbell-focused push, pull and legs routine for lifters with adjustable weights, a bench and a pull-up bar. Repeat the three sessions twice weekly with a rest day, or take a rest day after each three-session cycle. Complete three sets of up to twelve reps, resting 90 seconds. Match reps on both sides for unilateral movements. Use bodyweight initially for pull-ups and hanging leg raises.",
    "progression": "Original instructions: increase weight when all three sets reach twelve; after three unchanged sessions reduce by two weight increments. Apply manually where app recommendations differ.",
    "adaptationNote": "The six-day schedule includes hanging leg raises every second workout. Use dumbbells for the reverse fly, lunge, single-leg hinge and overhead extension. Rep range 1–12 represents the original cap, not a requirement to train to failure; exercise mappings are equivalent variants where exact equipment-specific entries are unavailable.",
    "days": [
      {
        "name": "Push",
        "exercises": [
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "incline-dumbbell-fly",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "arnold-press",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "overhead-tricep-extension",
            "sets": 3,
            "reps": "1-12"
          }
        ]
      },
      {
        "name": "Pull",
        "exercises": [
          {
            "id": "pull-up",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "dumbbell-bent-over-row",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "rear-delt-fly",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "dumbbell-shrug",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "dumbbell-curl",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "hanging-leg-raise",
            "sets": 3,
            "reps": "1-12"
          }
        ]
      },
      {
        "name": "Legs",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "lunge",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "single-leg-romanian-deadlift",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "dumbbell-standing-calf-raise",
            "sets": 3,
            "reps": "1-12"
          }
        ]
      },
      {
        "name": "Push",
        "exercises": [
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "incline-dumbbell-fly",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "arnold-press",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "overhead-tricep-extension",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "hanging-leg-raise",
            "sets": 3,
            "reps": "1-12"
          }
        ]
      },
      {
        "name": "Pull",
        "exercises": [
          {
            "id": "pull-up",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "dumbbell-bent-over-row",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "rear-delt-fly",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "dumbbell-shrug",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "dumbbell-curl",
            "sets": 3,
            "reps": "1-12"
          }
        ]
      },
      {
        "name": "Legs",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "lunge",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "single-leg-romanian-deadlift",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "dumbbell-standing-calf-raise",
            "sets": 3,
            "reps": "1-12"
          },
          {
            "id": "hanging-leg-raise",
            "sets": 3,
            "reps": "1-12"
          }
        ]
      }
    ]
  }
]);

// Register in every module instance, including legacy cards and plan details.
for (const plan of finisherSeries) if (!presetPlans.some(p => p.id === plan.id)) presetPlans.push(plan);

export function getPresetPlan(id) {

    return presetPlans.find(
        plan =>
            plan.id === id
    );

}