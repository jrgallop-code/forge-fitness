import { hotelTravelWorkouts } from "./hotel-travel-workouts.js";
// Finisher Series: approved comic covers, existing logger methods only.
export const standaloneWorkouts = [
  ...hotelTravelWorkouts,
  {
    "id": "lu-workout-finisher-armageddon",
    "name": "Armageddon",
    "category": "Finisher Series",
    "finisherSeries": true,
    "finisherMethod": "Biceps / triceps supersets",
    "finisherArtSlot": 0,
    "level": "Intermediate",
    "minutes": 15,
    "description": "Finish arm day with two antagonist supersets. Alternate the paired exercises without rest, then rest 60 seconds after each complete pair. Use controlled reps and keep 1–2 reps in reserve.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "days": [
      {
        "name": "Armageddon",
        "exercises": [
          {
            "id": "dumbbell-curl",
            "sets": 3,
            "reps": "10-12",
            "supersetGroup": "A",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "rope-triceps-pushdown",
            "sets": 3,
            "reps": "12-15",
            "supersetGroup": "A",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "10-12",
            "supersetGroup": "B",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "overhead-tricep-extension",
            "sets": 2,
            "reps": "12-15",
            "supersetGroup": "B",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-finisher-chest-meltdown",
    "name": "Chest Meltdown",
    "category": "Finisher Series",
    "finisherSeries": true,
    "finisherMethod": "Drop sets",
    "finisherArtSlot": 1,
    "level": "Intermediate",
    "minutes": 10,
    "description": "A chest press and pec deck finisher. Each working set includes one immediate 20–30% load reduction for about 8 controlled extra reps. Rest 90 seconds after each completed drop sequence.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "accessTier": "pro",
    "days": [
      {
        "name": "Chest Meltdown",
        "exercises": [
          {
            "id": "machine-chest-press",
            "sets": 2,
            "reps": "10-12",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "After each main set, lower resistance by 20–30% and immediately perform the planned drop set. Record actual load and reps; rest after the drop.",
            "setTargets": [
              {
                "reps": "10-12",
                "weight": null,
                "rir": 1,
                "dropSets": [
                  {
                    "reps": "8",
                    "weight": null
                  }
                ]
              },
              {
                "reps": "10-12",
                "weight": null,
                "rir": 1,
                "dropSets": [
                  {
                    "reps": "8",
                    "weight": null
                  }
                ]
              }
            ]
          },
          {
            "id": "pec-deck",
            "sets": 2,
            "reps": "12-15",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "After each main set, lower resistance by 20–30% and immediately perform the planned drop set. Record actual load and reps; rest after the drop.",
            "setTargets": [
              {
                "reps": "12-15",
                "weight": null,
                "rir": 1,
                "dropSets": [
                  {
                    "reps": "8",
                    "weight": null
                  }
                ]
              },
              {
                "reps": "12-15",
                "weight": null,
                "rir": 1,
                "dropSets": [
                  {
                    "reps": "8",
                    "weight": null
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-finisher-delt-destroyer",
    "name": "Delt Destroyer",
    "category": "Finisher Series",
    "finisherSeries": true,
    "finisherMethod": "Giant sets",
    "finisherArtSlot": 2,
    "level": "Intermediate",
    "minutes": 12,
    "description": "Three rounds of a four-exercise shoulder giant set. Complete all movements in order without scheduled rest; rest 60 seconds after the full round. Use moderate loads, especially for the press after lateral raises.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "accessTier": "pro",
    "days": [
      {
        "name": "Delt Destroyer",
        "exercises": [
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12",
            "supersetGroup": "A",
            "groupType": "circuit",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 3,
            "reps": "10",
            "supersetGroup": "A",
            "groupType": "circuit",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "rear-delt-fly",
            "sets": 3,
            "reps": "12",
            "supersetGroup": "A",
            "groupType": "circuit",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "dumbbell-front-raise",
            "sets": 3,
            "reps": "10",
            "supersetGroup": "A",
            "groupType": "circuit",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-finisher-quad-apocalypse",
    "name": "Quad Apocalypse",
    "category": "Finisher Series",
    "finisherSeries": true,
    "finisherMethod": "Supersets",
    "finisherArtSlot": 3,
    "level": "Intermediate",
    "minutes": 15,
    "description": "Pair leg press with leg extension for three rounds, then finish with heel-elevated squats and timed wall sits. Rest 90 seconds after each complete pair. Start the wall-sit timer, stop it at the target, then mark the set complete.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "days": [
      {
        "name": "Quad Apocalypse",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "12",
            "supersetGroup": "A",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "Use a controlled range of motion and leave 1–2 reps in reserve."
          },
          {
            "id": "leg-extension",
            "sets": 3,
            "reps": "15",
            "supersetGroup": "A",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "heel-elevated-squat",
            "sets": 2,
            "reps": "15",
            "supersetGroup": "B",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "Use bodyweight or a light dumbbell."
          },
          {
            "id": "wall-sit",
            "sets": 2,
            "reps": "30 sec",
            "supersetGroup": "B",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            },
            "notes": "Stop the hold timer before completing the set.",
            "trackingType": "duration"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-finisher-back-attack",
    "name": "Back Attack",
    "category": "Finisher Series",
    "finisherSeries": true,
    "finisherMethod": "Mechanical drop sets",
    "finisherArtSlot": 4,
    "level": "Intermediate",
    "minutes": 12,
    "description": "Use the existing paired-exercise logger for mechanical drop sets. Move from a wide-elbow chest-supported row to a neutral-grip row with the same manageable dumbbells. Then pair straight-arm and bent-arm pulldowns. Only maintain the same load when the setup and technique allow; otherwise adjust it. Rest 60 seconds after each pair.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "accessTier": "pro",
    "days": [
      {
        "name": "Back Attack",
        "exercises": [
          {
            "id": "chest-supported-rear-delt-row",
            "sets": 3,
            "reps": "10",
            "supersetGroup": "A",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            },
            "notes": "Use dumbbells on an incline bench, elbows out."
          },
          {
            "id": "dumbbell-hammer-grip-incline-bench-row",
            "sets": 3,
            "reps": "8-10",
            "supersetGroup": "A",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            },
            "notes": "Keep the same dumbbells and switch to a tucked-elbow neutral grip."
          },
          {
            "id": "straight-arm-pulldown",
            "sets": 2,
            "reps": "12",
            "supersetGroup": "B",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            }
          },
          {
            "id": "lat-pulldown",
            "sets": 2,
            "reps": "8-10",
            "supersetGroup": "B",
            "groupType": "superset",
            "restSetting": {
              "enabled": true,
              "seconds": 60
            },
            "notes": "Use an appropriate cable load; do not force the same load if changing stations."
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-finisher-glute-inferno",
    "name": "Glute Inferno",
    "category": "Finisher Series",
    "finisherSeries": true,
    "finisherMethod": "Tri-sets",
    "finisherArtSlot": 5,
    "level": "Intermediate",
    "minutes": 15,
    "description": "Three rounds combining hip extension, a controlled hinge and abduction. Perform each exercise consecutively and rest 90 seconds after the round. Leave 1–2 good reps in reserve.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "days": [
      {
        "name": "Glute Inferno",
        "exercises": [
          {
            "id": "dumbbell-hip-thrust",
            "sets": 3,
            "reps": "12",
            "supersetGroup": "A",
            "groupType": "circuit",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "dumbbell-romanian-deadlift",
            "sets": 3,
            "reps": "12",
            "supersetGroup": "A",
            "groupType": "circuit",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          },
          {
            "id": "band-hip-abduction",
            "sets": 3,
            "reps": "20",
            "supersetGroup": "A",
            "groupType": "circuit",
            "restSetting": {
              "enabled": true,
              "seconds": 90
            }
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-finisher-grip-of-steel",
    "name": "Grip of Steel",
    "category": "Finisher Series",
    "finisherSeries": true,
    "finisherMethod": "Timed holds",
    "finisherArtSlot": 6,
    "level": "Intermediate",
    "minutes": 12,
    "description": "A short grip and forearm finisher. Use the existing hold stopwatch for farmer's holds and dead hangs, then finish with wrist curls. Rest 30–45 seconds manually between sets. Stop before your grip slips or you lose control.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "accessTier": "free",
    "days": [
      {
        "name": "Grip of Steel",
        "exercises": [
          {
            "id": "farmers-hold",
            "sets": 3,
            "reps": "30 sec",
            "trackingType": "duration",
            "restSetting": {
              "enabled": false,
              "seconds": 60
            },
            "notes": "Select added weight and start the existing hold timer. Use manageable dumbbells and stop before grip failure."
          },
          {
            "id": "dead-hang",
            "sets": 2,
            "reps": "30 sec",
            "trackingType": "duration",
            "restSetting": {
              "enabled": false,
              "seconds": 60
            },
            "notes": "Use a secure bar; stop if shoulder discomfort or grip slipping occurs."
          },
          {
            "id": "wrist-curl",
            "sets": 2,
            "reps": "15",
            "restSetting": {
              "enabled": false,
              "seconds": 60
            }
          },
          {
            "id": "reverse-wrist-curl",
            "sets": 2,
            "reps": "15",
            "restSetting": {
              "enabled": false,
              "seconds": 60
            }
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-core-control",
    "name": "Core Control",
    "category": "Abs & Core",
    "level": "Beginner",
    "minutes": 15,
    "description": "Build controlled trunk stability with slow, deliberate reps.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Core Control",
        "exercises": [
          {
            "id": "dead-bug",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "plank",
            "sets": 3,
            "reps": "20-30 sec"
          },
          {
            "id": "bird-dog",
            "sets": 2,
            "reps": "8-12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-ab-attack-20",
    "name": "Ab Attack 20",
    "category": "Abs & Core",
    "level": "Intermediate",
    "minutes": 20,
    "description": "A focused abdominal session combining loaded flexion and bracing.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Ab Attack 20",
        "exercises": [
          {
            "id": "cable-crunch",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "hanging-knee-raise",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "plank",
            "sets": 3,
            "reps": "30-45 sec"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-anti-rotation-core",
    "name": "Anti-Rotation Core",
    "category": "Abs & Core",
    "level": "Intermediate",
    "minutes": 15,
    "description": "Resist rotation and maintain a steady pelvis.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Anti-Rotation Core",
        "exercises": [
          {
            "id": "pallof-press",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "side-plank",
            "sets": 3,
            "reps": "20-30 sec"
          },
          {
            "id": "bird-dog",
            "sets": 2,
            "reps": "10"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-lower-abs-express",
    "name": "Lower Abs Express",
    "category": "Abs & Core",
    "level": "Beginner",
    "minutes": 10,
    "description": "Train pelvic control with knee raises and dead bugs; no isolated lower-ab claim.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Lower Abs Express",
        "exercises": [
          {
            "id": "hanging-knee-raise",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "dead-bug",
            "sets": 2,
            "reps": "8-12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-core-foundations",
    "name": "Core Foundations",
    "category": "Abs & Core",
    "level": "Beginner",
    "minutes": 12,
    "description": "Accessible bracing practice without gym equipment.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Core Foundations",
        "exercises": [
          {
            "id": "bird-dog",
            "sets": 2,
            "reps": "8-10"
          },
          {
            "id": "dead-bug",
            "sets": 2,
            "reps": "8-10"
          },
          {
            "id": "plank",
            "sets": 2,
            "reps": "20 sec"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-weighted-abs",
    "name": "Weighted Abs",
    "category": "Abs & Core",
    "level": "Intermediate",
    "minutes": 20,
    "description": "Progress resistance through controlled cable crunches and anti-rotation.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Weighted Abs",
        "exercises": [
          {
            "id": "cable-crunch",
            "sets": 4,
            "reps": "10-15"
          },
          {
            "id": "pallof-press",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "hanging-knee-raise",
            "sets": 2,
            "reps": "10-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-oblique-focus",
    "name": "Oblique Focus",
    "category": "Abs & Core",
    "level": "Beginner",
    "minutes": 15,
    "description": "Train lateral stability and anti-rotation on both sides.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Oblique Focus",
        "exercises": [
          {
            "id": "side-plank",
            "sets": 3,
            "reps": "20-40 sec"
          },
          {
            "id": "pallof-press",
            "sets": 3,
            "reps": "10-12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-rollout-lab",
    "name": "Rollout Lab",
    "category": "Abs & Core",
    "level": "Advanced",
    "minutes": 18,
    "description": "Build anti-extension strength using a manageable rollout range.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Rollout Lab",
        "exercises": [
          {
            "id": "ab-wheel-rollout",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "dead-bug",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "plank",
            "sets": 2,
            "reps": "30 sec"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-home-core",
    "name": "Home Core",
    "category": "Abs & Core",
    "level": "Beginner",
    "minutes": 15,
    "description": "A floor-only session for controlled core training.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Home Core",
        "exercises": [
          {
            "id": "dead-bug",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "side-plank",
            "sets": 2,
            "reps": "20 sec"
          },
          {
            "id": "bird-dog",
            "sets": 3,
            "reps": "10"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-core-finisher",
    "name": "Core Finisher",
    "category": "Abs & Core",
    "level": "Beginner",
    "minutes": 8,
    "description": "A short add-on after lifting.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Core Finisher",
        "exercises": [
          {
            "id": "plank",
            "sets": 2,
            "reps": "30 sec"
          },
          {
            "id": "dead-bug",
            "sets": 2,
            "reps": "10"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-hanging-core",
    "name": "Hanging Core",
    "category": "Abs & Core",
    "level": "Intermediate",
    "minutes": 15,
    "description": "Focus on controlled knee raises without swinging.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Hanging Core",
        "exercises": [
          {
            "id": "hanging-knee-raise",
            "sets": 4,
            "reps": "8-12"
          },
          {
            "id": "side-plank",
            "sets": 2,
            "reps": "30 sec"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-total-core",
    "name": "Total Core",
    "category": "Abs & Core",
    "level": "Advanced",
    "minutes": 25,
    "description": "Combine flexion, anti-extension and lateral stability.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Total Core",
        "exercises": [
          {
            "id": "cable-crunch",
            "sets": 3,
            "reps": "12-15"
          },
          {
            "id": "ab-wheel-rollout",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "side-plank",
            "sets": 3,
            "reps": "30 sec"
          },
          {
            "id": "pallof-press",
            "sets": 2,
            "reps": "12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-quadzilla",
    "name": "Quadzilla",
    "category": "Quads",
    "level": "Intermediate",
    "minutes": 50,
    "description": "Quad-focused gym day with a squat, press and isolation.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Quadzilla",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "leg-extension",
            "sets": 3,
            "reps": "12-15"
          },
          {
            "id": "bulgarian-split-squat",
            "sets": 2,
            "reps": "8-12"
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
    "id": "lu-workout-quad-express",
    "name": "Quad Express",
    "category": "Quads",
    "level": "Beginner",
    "minutes": 25,
    "description": "A compact machine-focused leg session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Quad Express",
        "exercises": [
          {
            "id": "leg-press",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "leg-extension",
            "sets": 3,
            "reps": "12-15"
          },
          {
            "id": "standing-calf-raise",
            "sets": 2,
            "reps": "15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-iron-foundation",
    "name": "Iron Foundation",
    "category": "Quads",
    "level": "Intermediate",
    "minutes": 45,
    "description": "Build leg strength through front squats and unilateral work.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Iron Foundation",
        "exercises": [
          {
            "id": "front-squat",
            "sets": 4,
            "reps": "5-8"
          },
          {
            "id": "lunge",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "leg-extension",
            "sets": 3,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-posterior-power",
    "name": "Posterior Power",
    "category": "Hamstrings",
    "level": "Intermediate",
    "minutes": 40,
    "description": "Hip hinge and knee flexion for the posterior chain.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Posterior Power",
        "exercises": [
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-10"
          },
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "lunge",
            "sets": 2,
            "reps": "8-12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-hamstring-express",
    "name": "Hamstring Express",
    "category": "Hamstrings",
    "level": "Beginner",
    "minutes": 25,
    "description": "A short hinge and hamstring curl session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Hamstring Express",
        "exercises": [
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-leg-curl",
            "sets": 3,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-heavy-metal",
    "name": "Heavy Metal",
    "category": "Hamstrings",
    "level": "Advanced",
    "minutes": 45,
    "description": "Heavy hip hinges followed by controlled accessory work.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Heavy Metal",
        "exercises": [
          {
            "id": "trap-bar-deadlift",
            "sets": 3,
            "reps": "4-6"
          },
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "8"
          },
          {
            "id": "leg-curl",
            "sets": 3,
            "reps": "12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-booty-builder",
    "name": "Booty Builder",
    "category": "Glutes",
    "level": "Beginner",
    "minutes": 35,
    "description": "Train hip extension and single-leg strength.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Booty Builder",
        "exercises": [
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "glute-bridge",
            "sets": 3,
            "reps": "12-15"
          },
          {
            "id": "step-up",
            "sets": 3,
            "reps": "10"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-glute-authority",
    "name": "Glute Authority",
    "category": "Glutes",
    "level": "Intermediate",
    "minutes": 45,
    "description": "Progress hip thrusts and split squats.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Glute Authority",
        "exercises": [
          {
            "id": "hip-thrust",
            "sets": 4,
            "reps": "6-10"
          },
          {
            "id": "bulgarian-split-squat",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "cable-pull-through",
            "sets": 3,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-peach-perfect",
    "name": "Peach Perfect",
    "category": "Glutes",
    "level": "Intermediate",
    "minutes": 35,
    "description": "A unilateral and hip extension session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Peach Perfect",
        "exercises": [
          {
            "id": "single-leg-romanian-deadlift",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "lunge",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "glute-bridge",
            "sets": 3,
            "reps": "15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-glutes-express",
    "name": "Glutes Express",
    "category": "Glutes",
    "level": "Beginner",
    "minutes": 15,
    "description": "A quick lower-body accessory session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Glutes Express",
        "exercises": [
          {
            "id": "glute-bridge",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "bodyweight-squat",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-chest-architect",
    "name": "Chest Architect",
    "category": "Chest",
    "level": "Intermediate",
    "minutes": 40,
    "description": "Horizontal and incline pressing with flyes.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Chest Architect",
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
            "id": "cable-fly",
            "sets": 3,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-upper-shelf",
    "name": "Upper Shelf",
    "category": "Chest",
    "level": "Intermediate",
    "minutes": 35,
    "description": "Incline-focused chest session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Upper Shelf",
        "exercises": [
          {
            "id": "incline-barbell-press",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "pec-deck",
            "sets": 2,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-iron-press",
    "name": "Iron Press",
    "category": "Chest",
    "level": "Advanced",
    "minutes": 40,
    "description": "Strength-oriented pressing with machine accessories.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Iron Press",
        "exercises": [
          {
            "id": "barbell-bench-press",
            "sets": 4,
            "reps": "4-6"
          },
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "cable-fly",
            "sets": 2,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-chest-express",
    "name": "Chest Express",
    "category": "Chest",
    "level": "Beginner",
    "minutes": 20,
    "description": "A compact chest session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Chest Express",
        "exercises": [
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "pec-deck",
            "sets": 3,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-wingspan",
    "name": "Wingspan",
    "category": "Back",
    "level": "Intermediate",
    "minutes": 40,
    "description": "Vertical pulls and lat-focused accessories.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Wingspan",
        "exercises": [
          {
            "id": "pull-up",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "straight-arm-pulldown",
            "sets": 3,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-back-wall",
    "name": "Back Wall",
    "category": "Back",
    "level": "Intermediate",
    "minutes": 40,
    "description": "Rows for upper-back strength and thickness.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Back Wall",
        "exercises": [
          {
            "id": "barbell-row",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "chest-supported-row",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 3,
            "reps": "10-12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-v-taper",
    "name": "V-Taper",
    "category": "Back",
    "level": "Intermediate",
    "minutes": 40,
    "description": "Lat and shoulder work for a balanced upper-body session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "V-Taper",
        "exercises": [
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-pull-express",
    "name": "Pull Express",
    "category": "Back",
    "level": "Beginner",
    "minutes": 25,
    "description": "Simple cable pulling session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Pull Express",
        "exercises": [
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "seated-cable-row",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "face-pull",
            "sets": 2,
            "reps": "15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-the-armory",
    "name": "The Armory",
    "category": "Arms",
    "level": "Intermediate",
    "minutes": 35,
    "description": "Balanced biceps and triceps work.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "The Armory",
        "exercises": [
          {
            "id": "barbell-curl",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "tricep-pushdown",
            "sets": 3,
            "reps": "10-15"
          },
          {
            "id": "hammer-curl",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "overhead-tricep-extension",
            "sets": 3,
            "reps": "12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-sleeve-buster",
    "name": "Sleeve Buster",
    "category": "Arms",
    "level": "Intermediate",
    "minutes": 30,
    "description": "Focused elbow flexion and extension.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Sleeve Buster",
        "exercises": [
          {
            "id": "incline-dumbbell-curl",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "skull-crusher",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "cable-curl",
            "sets": 2,
            "reps": "12-15"
          },
          {
            "id": "tricep-pushdown",
            "sets": 2,
            "reps": "15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-curl-culture",
    "name": "Curl Culture",
    "category": "Arms",
    "level": "Beginner",
    "minutes": 20,
    "description": "Three complementary curl variations.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Curl Culture",
        "exercises": [
          {
            "id": "dumbbell-curl",
            "sets": 3,
            "reps": "10-12"
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "12"
          },
          {
            "id": "preacher-curl",
            "sets": 2,
            "reps": "12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-triple-threat",
    "name": "Triple Threat",
    "category": "Arms",
    "level": "Intermediate",
    "minutes": 25,
    "description": "Triceps-focused presses and extensions.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Triple Threat",
        "exercises": [
          {
            "id": "close-grip-bench-press",
            "sets": 3,
            "reps": "8-10"
          },
          {
            "id": "tricep-pushdown",
            "sets": 3,
            "reps": "12"
          },
          {
            "id": "dumbbell-overhead-extension",
            "sets": 2,
            "reps": "12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-boulder-shoulders",
    "name": "Boulder Shoulders",
    "category": "Shoulders",
    "level": "Intermediate",
    "minutes": 35,
    "description": "Pressing plus lateral and rear-delt isolation.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Boulder Shoulders",
        "exercises": [
          {
            "id": "dumbbell-shoulder-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "15"
          },
          {
            "id": "reverse-pec-deck",
            "sets": 3,
            "reps": "15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-wide-load",
    "name": "Wide Load",
    "category": "Shoulders",
    "level": "Beginner",
    "minutes": 20,
    "description": "Lateral delt emphasis with controlled reps.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Wide Load",
        "exercises": [
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-20"
          },
          {
            "id": "cable-lateral-raise",
            "sets": 3,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-rear-guard",
    "name": "Rear Guard",
    "category": "Shoulders",
    "level": "Beginner",
    "minutes": 20,
    "description": "Rear-delt and scapular control.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Rear Guard",
        "exercises": [
          {
            "id": "rear-delt-fly",
            "sets": 3,
            "reps": "12-15"
          },
          {
            "id": "face-pull",
            "sets": 3,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-overhead-authority",
    "name": "Overhead Authority",
    "category": "Shoulders",
    "level": "Intermediate",
    "minutes": 35,
    "description": "Overhead strength followed by isolation.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Overhead Authority",
        "exercises": [
          {
            "id": "overhead-press",
            "sets": 4,
            "reps": "5-8"
          },
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "15"
          },
          {
            "id": "reverse-pec-deck",
            "sets": 2,
            "reps": "15"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-push-precision",
    "name": "Push Precision",
    "category": "Push / Pull",
    "level": "Intermediate",
    "minutes": 40,
    "description": "Chest, shoulders and triceps in one session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Push Precision",
        "exercises": [
          {
            "id": "incline-dumbbell-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "dumbbell-shoulder-press",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "lateral-raise",
            "sets": 2,
            "reps": "15"
          },
          {
            "id": "tricep-pushdown",
            "sets": 3,
            "reps": "12"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-pull-power",
    "name": "Pull Power",
    "category": "Push / Pull",
    "level": "Intermediate",
    "minutes": 40,
    "description": "Vertical and horizontal pulls with curls.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Pull Power",
        "exercises": [
          {
            "id": "pull-up",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "barbell-row",
            "sets": 3,
            "reps": "8-10"
          },
          {
            "id": "face-pull",
            "sets": 2,
            "reps": "15"
          },
          {
            "id": "hammer-curl",
            "sets": 3,
            "reps": "10"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-full-body-foundations",
    "name": "Full Body Foundations",
    "category": "Full Body",
    "level": "Beginner",
    "minutes": 40,
    "description": "A balanced gym session for major muscle groups.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Full Body Foundations",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "seated-cable-row",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "romanian-deadlift",
            "sets": 2,
            "reps": "10"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-total-package",
    "name": "Total Package",
    "category": "Full Body",
    "level": "Intermediate",
    "minutes": 50,
    "description": "A complete compound-focused lifting session.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Total Package",
        "exercises": [
          {
            "id": "back-squat",
            "sets": 3,
            "reps": "6-10"
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "8-12"
          },
          {
            "id": "lat-pulldown",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "romanian-deadlift",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "plank",
            "sets": 2,
            "reps": "30 sec"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-dumbbell-domination",
    "name": "Dumbbell Domination",
    "category": "Home",
    "level": "Intermediate",
    "minutes": 35,
    "description": "Full-body training with dumbbells.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Dumbbell Domination",
        "exercises": [
          {
            "id": "goblet-squat",
            "sets": 3,
            "reps": "12"
          },
          {
            "id": "dumbbell-bench-press",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "single-arm-dumbbell-row",
            "sets": 3,
            "reps": "10"
          },
          {
            "id": "single-leg-romanian-deadlift",
            "sets": 2,
            "reps": "10"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-nap-time-workout",
    "name": "Nap Time Workout",
    "category": "Home",
    "level": "Beginner",
    "minutes": 15,
    "description": "Quick bodyweight session for busy days.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Nap Time Workout",
        "exercises": [
          {
            "id": "bodyweight-squat",
            "sets": 2,
            "reps": "15"
          },
          {
            "id": "push-up",
            "sets": 2,
            "reps": "8-12"
          },
          {
            "id": "glute-bridge",
            "sets": 2,
            "reps": "15"
          },
          {
            "id": "bird-dog",
            "sets": 2,
            "reps": "10"
          }
        ]
      }
    ]
  },
  {
    "id": "lu-workout-zero-equipment",
    "name": "Zero Equipment",
    "category": "Home",
    "level": "Beginner",
    "minutes": 25,
    "description": "Full-body movement without equipment.",
    "standaloneWorkout": true,
    "sourceLabel": "Level Up",
    "days": [
      {
        "name": "Zero Equipment",
        "exercises": [
          {
            "id": "bodyweight-squat",
            "sets": 3,
            "reps": "15"
          },
          {
            "id": "push-up",
            "sets": 3,
            "reps": "8-15"
          },
          {
            "id": "lunge",
            "sets": 2,
            "reps": "10"
          },
          {
            "id": "glute-bridge",
            "sets": 3,
            "reps": "15"
          },
          {
            "id": "plank",
            "sets": 2,
            "reps": "30 sec"
          }
        ]
      }
    ]
  }
];
