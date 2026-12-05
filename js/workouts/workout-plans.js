import { bodyweightWorkoutPlans } from './bodyweight-workout-plans.js';
export const presetPlans = [

    {
        id: "full-body-foundation",
        name: "Full Body Foundation",
        daysPerWeek: 3,
        estimatedMinutes: "45-60",
        level: "Beginner",
        trainingType: "Hypertrophy",
        description:
            "Three balanced full-body sessions each week.",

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
            "Two upper-body and two lower-body sessions each week.",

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
            "A compact three-day push, pull and legs split.",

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
    "description": "Two comprehensive gym sessions covering every major muscle group.",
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
    "description": "A compact home-friendly plan requiring only dumbbells and a bench.",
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
    "description": "A no-gym resistance plan built around controlled bodyweight progressions.",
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
    "description": "Two balanced sessions combining full-body resistance work with accessible cardio.",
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
    "description": "Three efficient dumbbell and bodyweight sessions for home training.",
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
    "description": "A condensed gym-based push, pull and legs split.",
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
    "description": "An upper, lower and full-body rotation with balanced weekly coverage.",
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
    "description": "A home plan using bodyweight progressions with minimal equipment.",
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
    "description": "A complete dumbbell plan organized into upper, lower and full-body days.",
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
    "description": "Three gym sessions blending resistance training with short cardio finishes.",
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
    "description": "Four concise upper and lower sessions designed for shorter gym visits.",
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
    "description": "A four-day upper/lower split requiring only dumbbells and a bench.",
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
    "description": "A no-gym upper/lower split using scalable bodyweight movements.",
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
    "description": "Two focused lifting days, one cardio day and one combined session.",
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
    "description": "Alternating full-body lifting and cardio sessions across four days.",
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
    "description": "A varied four-day cardio plan with easy, interval and longer sessions.",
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
    "description": "A five-day gym split combining PPL with an additional upper/lower rotation.",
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
    "description": "Home-friendly dumbbell training alternated with simple cardio sessions.",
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
    "description": "Three lifting sessions and two cardio days for a balanced weekly schedule.",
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
    "description": "A five-day rotation using varied cardio modes and session styles.",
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
  description: "A Level Up adaptation of the alternating three-day full-body strength structure.",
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
  description: "A four-day upper/lower backbone pairing power-focused and hypertrophy-focused sessions.",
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
  name: "Linear PPL — Level Up Adaptation",
  daysPerWeek: 6,
  estimatedMinutes: "60-75",
  level: "Beginner / Intermediate",
  trainingType: "Hypertrophy",
  description: "A six-day push/pull/legs rotation with compound anchors and accessory volume.",
  templateFamily: "Push Pull Legs ×2",
  sourceName: "Metallicadpa Linear PPL",
  sourceUrl: "https://www.reddit.com/r/Fitness/comments/37ylk5/a_linear_progression_based_ppl_program_for/",
  adaptationNote: "Level Up preserves the repeated push/pull/legs structure while adapting volume, equipment, and exercise preferences.",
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
    "description": "An approachable three-day gym program for women learning to train their glutes effectively. Two lower-body workouts introduce hip thrusts, squats, hinges and unilateral work, with a separate upper-body day for balance. Keep at least two days between lower sessions where possible, prioritize repeatable technique, and build confidence before adding volume.",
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
    "description": "A dumbbell-and-bodyweight routine for building glutes at home without relying on gym machines. Two lower-body sessions alternate hip extension, single-leg work and hinges, while the middle session trains the upper body. Use a stable bench or surface where needed, and increase dumbbell load or reps as technique allows.",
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
    "description": "A five-day glute specialization split for experienced women who recover well from frequent lower-body training. Three lower sessions distribute heavy hip thrusts, squat and hinge work, and a shorter unilateral session across the week. Two upper sessions maintain balanced development. Avoid taking every set to failure; reduce lower-body volume if performance or recovery declines.",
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

export function getPresetPlan(id) {

    return presetPlans.find(
        plan =>
            plan.id === id
    );

}