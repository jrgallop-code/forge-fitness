// Original one-session hotel-gym catalogue; no weekly program or schedule.
export const hotelTravelDescription = "Check in. Work out. Keep moving forward. Travel shouldn’t mean putting your fitness goals on hold. The Hotel Travel Series is a collection of nine efficient, standalone workouts designed for hotel gyms, business trips, vacations and life on the road. Each 20–35 minute session makes the most of limited equipment, using dumbbells, a bench, a treadmill or simply your own bodyweight. Choose from upper-body, lower-body, full-body and targeted strength workouts, or squeeze in an express session when time is tight. Track your performance and continue progressing wherever life takes you. No complicated equipment, fixed training schedule or program commitment required. New destination. Same goals.";
export const hotelTravelWorkouts = [
  {
    "id": "lu-workout-hotel-upper-body",
    "name": "Hotel Upper Body",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Upper body strength",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Intermediate",
    "minutes": 30,
    "equipmentLabel": "Dumbbells + flat bench",
    "description": "Balanced upper-body strength when the hotel gym has only dumbbells and a bench. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Upper Body",
        "exercises": [
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "Each side."
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 2,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            }
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "12-15",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-15",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/upper-body.webp"
  },
  {
    "id": "lu-workout-hotel-lower-body",
    "name": "Hotel Lower Body",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Lower body strength",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Intermediate",
    "minutes": 30,
    "equipmentLabel": "Dumbbells + flat bench",
    "description": "Train your quads, hamstrings, glutes and calves without leg machines. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Lower Body",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "dumbbell-deadlift",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "lunge",
            "sets": 2,
            "reps": "8-10",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "Each leg."
          },
          {
            "id": "dumbbell-standing-calf-raise",
            "sets": 2,
            "reps": "12-15",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/lower-body.webp"
  },
  {
    "id": "lu-workout-hotel-full-body",
    "name": "Hotel Full Body",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Full body strength",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Intermediate",
    "minutes": 35,
    "equipmentLabel": "Dumbbells + flat bench",
    "description": "A balanced strength session for days when you want to cover the major muscle groups. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Full Body",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "Each side."
          },
          {
            "id": "dumbbell-deadlift",
            "sets": 2,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "plank",
            "sets": 2,
            "reps": "30 sec",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/full-body.webp"
  },
  {
    "id": "lu-workout-hotel-push",
    "name": "Hotel Push",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Push strength",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Beginner",
    "minutes": 25,
    "equipmentLabel": "Dumbbells + flat bench",
    "description": "Focus on pressing muscles with a few simple, effective exercises. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Push",
        "exercises": [
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "12-15",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "dumbbell-overhead-extension",
            "sets": 2,
            "reps": "10-15",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/push.webp"
  },
  {
    "id": "lu-workout-hotel-pull",
    "name": "Hotel Pull",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Pull strength",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Beginner",
    "minutes": 30,
    "equipmentLabel": "Dumbbells + flat bench",
    "description": "Build your back and arms without requiring a pull-up bar or cable station. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Pull",
        "exercises": [
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "Each side."
          },
          {
            "id": "rear-delt-fly",
            "sets": 3,
            "reps": "12-15",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "dumbbell-curl",
            "sets": 2,
            "reps": "10-12",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "10-12",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/pull.webp"
  },
  {
    "id": "lu-workout-hotel-glutes-legs",
    "name": "Hotel Glutes & Legs",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Glutes & legs",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Intermediate",
    "minutes": 30,
    "equipmentLabel": "Dumbbells + flat bench",
    "description": "A glute-focused session using simple hip and knee-dominant exercises. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Glutes & Legs",
        "exercises": [
          {
            "id": "dumbbell-deadlift",
            "sets": 3,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "bulgarian-split-squat",
            "sets": 2,
            "reps": "8-10",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "Each leg. Use a stable bench."
          },
          {
            "id": "glute-bridge",
            "sets": 3,
            "reps": "12-15",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            }
          },
          {
            "id": "goblet-squat",
            "sets": 2,
            "reps": "10-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/glutes-legs.webp"
  },
  {
    "id": "lu-workout-hotel-express",
    "name": "Hotel Express",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Full body strength",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Beginner",
    "minutes": 20,
    "equipmentLabel": "Dumbbells + flat bench",
    "description": "A short strength workout before checkout or a busy day. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Express",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 2,
            "reps": "10-12",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            }
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 2,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            }
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 2,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            },
            "notes": "Each side."
          },
          {
            "id": "dumbbell-deadlift",
            "sets": 2,
            "reps": "10-12",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/express.webp"
  },
  {
    "id": "lu-workout-hotel-lift-run",
    "name": "Hotel Lift & Run",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Strength + cardio",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Beginner",
    "minutes": 30,
    "equipmentLabel": "Dumbbells + flat bench + treadmill",
    "description": "Combine a few strength sets with an easy treadmill jog. Walk instead if that suits your fitness level. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Lift & Run",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 2,
            "reps": "10-12",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            }
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 2,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            }
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 2,
            "reps": "8-12",
            "restSetting": {
              "enabled": true,
              "seconds": 75
            },
            "notes": "Each side."
          },
          {
            "id": "running",
            "sets": 1,
            "reps": "",
            "notes": "Easy treadmill jog or walk, at a conversational effort.",
            "cardioTarget": {
              "durationMinutes": 8
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/lift-run.webp"
  },
  {
    "id": "lu-workout-hotel-room",
    "name": "Hotel Room Workout",
    "category": "Hotel Travel Series",
    "hotelTravel": true,
    "standaloneWorkout": true,
    "trainingType": "Bodyweight strength",
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "level": "Beginner",
    "minutes": 20,
    "equipmentLabel": "Bodyweight only",
    "description": "No gym available? Use a clear space in your room for a simple no-equipment session. Warm up first and aim to finish each strength set with 2–3 reps in reserve. Rest longer if needed. When you repeat a workout, reach the top of the rep range with good form before raising the weight.",
    "days": [
      {
        "name": "Hotel Room Workout",
        "exercises": [
          {
            "id": "bodyweight-squat",
            "sets": 2,
            "reps": "12-15",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "push-up",
            "sets": 2,
            "reps": "6-12",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "glute-bridge",
            "sets": 2,
            "reps": "12-15",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "dead-bug",
            "sets": 2,
            "reps": "8-10",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            },
            "notes": "Each side."
          },
          {
            "id": "plank",
            "sets": 2,
            "reps": "20-30 sec",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          }
        ]
      }
    ],
    "coverImage": "assets/program-covers/hotel-travel/room.webp"
  }
];
