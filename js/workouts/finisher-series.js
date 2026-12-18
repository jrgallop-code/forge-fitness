/* Standalone finishers using the existing superset and manual drop-set controls. */
export const finisherSeries = [
  {
    "id": "finisher-armageddon",
    "name": "Armageddon",
    "accessTier": "free",
    "estimatedMinutes": "15",
    "daysPerWeek": 1,
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "catalogueCategory": "finisher",
    "collection": "Finisher Series",
    "sourceLabel": "Level Up Original",
    "description": "Biceps and triceps antagonist supersets. Use as a short standalone workout or add after your main workout.",
    "progression": "Leave 1–3 reps in reserve. For paired exercises, move between them with minimal setup rest, then rest 60–90 seconds after the pair. For straight sets, rest 60–90 seconds. On the final isolation set only, an optional manual drop set can reduce the load 20–25% for controlled extra reps; use the existing logger drop-set control. Skip extra work if recovery is limited.",
    "days": [
      {
        "name": "Armageddon",
        "exercises": [
          {
            "id": "dumbbell-curl",
            "sets": 3,
            "reps": "10-12",
            "supersetGroup": "a"
          },
          {
            "id": "rope-triceps-pushdown",
            "sets": 3,
            "reps": "10-12",
            "supersetGroup": "a"
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "12-15",
            "supersetGroup": "b"
          },
          {
            "id": "single-arm-triceps-pushdown",
            "sets": 2,
            "reps": "12-15",
            "supersetGroup": "b"
          }
        ]
      }
    ]
  },
  {
    "id": "finisher-chest-meltdown",
    "name": "Chest Meltdown",
    "accessTier": "pro",
    "estimatedMinutes": "15",
    "daysPerWeek": 1,
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "catalogueCategory": "finisher",
    "collection": "Finisher Series",
    "sourceLabel": "Level Up Original",
    "description": "Chest press and fly pairings for a controlled pump. Use as a short standalone workout or add after your main workout.",
    "progression": "Leave 1–3 reps in reserve. For paired exercises, move between them with minimal setup rest, then rest 60–90 seconds after the pair. For straight sets, rest 60–90 seconds. On the final isolation set only, an optional manual drop set can reduce the load 20–25% for controlled extra reps; use the existing logger drop-set control. Skip extra work if recovery is limited.",
    "days": [
      {
        "name": "Chest Meltdown",
        "exercises": [
          {
            "id": "machine-chest-press",
            "sets": 3,
            "reps": "10-12",
            "supersetGroup": "a"
          },
          {
            "id": "cable-fly",
            "sets": 3,
            "reps": "12-15",
            "supersetGroup": "a"
          }
        ]
      }
    ]
  },
  {
    "id": "finisher-delt-destroyer",
    "name": "Delt Destroyer",
    "accessTier": "pro",
    "estimatedMinutes": "15",
    "daysPerWeek": 1,
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "catalogueCategory": "finisher",
    "collection": "Finisher Series",
    "sourceLabel": "Level Up Original",
    "description": "Side and rear delt supersets. Use as a short standalone workout or add after your main workout.",
    "progression": "Leave 1–3 reps in reserve. For paired exercises, move between them with minimal setup rest, then rest 60–90 seconds after the pair. For straight sets, rest 60–90 seconds. On the final isolation set only, an optional manual drop set can reduce the load 20–25% for controlled extra reps; use the existing logger drop-set control. Skip extra work if recovery is limited.",
    "days": [
      {
        "name": "Delt Destroyer",
        "exercises": [
          {
            "id": "lateral-raise",
            "sets": 3,
            "reps": "12-15",
            "supersetGroup": "a"
          },
          {
            "id": "rear-delt-fly",
            "sets": 3,
            "reps": "12-15",
            "supersetGroup": "a"
          },
          {
            "id": "cable-lateral-raise",
            "sets": 2,
            "reps": "12-15"
          }
        ]
      }
    ]
  },
  {
    "id": "finisher-quad-apocalypse",
    "name": "Quad Apocalypse",
    "accessTier": "free",
    "estimatedMinutes": "15",
    "daysPerWeek": 1,
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "catalogueCategory": "finisher",
    "collection": "Finisher Series",
    "sourceLabel": "Level Up Original",
    "description": "Quad-focused leg press and extension sets. Use as a short standalone workout or add after your main workout.",
    "progression": "Leave 1–3 reps in reserve. For paired exercises, move between them with minimal setup rest, then rest 60–90 seconds after the pair. For straight sets, rest 60–90 seconds. On the final isolation set only, an optional manual drop set can reduce the load 20–25% for controlled extra reps; use the existing logger drop-set control. Skip extra work if recovery is limited.",
    "days": [
      {
        "name": "Quad Apocalypse",
        "exercises": [
          {
            "id": "leg-press",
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
    "id": "finisher-back-attack",
    "name": "Back Attack",
    "accessTier": "pro",
    "estimatedMinutes": "15",
    "daysPerWeek": 1,
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "catalogueCategory": "finisher",
    "collection": "Finisher Series",
    "sourceLabel": "Level Up Original",
    "description": "Back thickness and lat isolation supersets. Use as a short standalone workout or add after your main workout.",
    "progression": "Leave 1–3 reps in reserve. For paired exercises, move between them with minimal setup rest, then rest 60–90 seconds after the pair. For straight sets, rest 60–90 seconds. On the final isolation set only, an optional manual drop set can reduce the load 20–25% for controlled extra reps; use the existing logger drop-set control. Skip extra work if recovery is limited.",
    "days": [
      {
        "name": "Back Attack",
        "exercises": [
          {
            "id": "seated-cable-row",
            "sets": 3,
            "reps": "10-12",
            "supersetGroup": "a"
          },
          {
            "id": "straight-arm-pulldown",
            "sets": 3,
            "reps": "12-15",
            "supersetGroup": "a"
          },
          {
            "id": "lat-pulldown",
            "sets": 2,
            "reps": "10-12"
          }
        ]
      }
    ]
  },
  {
    "id": "finisher-glute-inferno",
    "name": "Glute Inferno",
    "accessTier": "free",
    "estimatedMinutes": "15",
    "daysPerWeek": 1,
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "catalogueCategory": "finisher",
    "collection": "Finisher Series",
    "sourceLabel": "Level Up Original",
    "description": "Glute thrust and abduction supersets. Use as a short standalone workout or add after your main workout.",
    "progression": "Leave 1–3 reps in reserve. For paired exercises, move between them with minimal setup rest, then rest 60–90 seconds after the pair. For straight sets, rest 60–90 seconds. On the final isolation set only, an optional manual drop set can reduce the load 20–25% for controlled extra reps; use the existing logger drop-set control. Skip extra work if recovery is limited.",
    "days": [
      {
        "name": "Glute Inferno",
        "exercises": [
          {
            "id": "hip-thrust",
            "sets": 3,
            "reps": "10-12",
            "supersetGroup": "a"
          },
          {
            "id": "hip-abduction-machine",
            "sets": 3,
            "reps": "15-20",
            "supersetGroup": "a"
          }
        ]
      }
    ]
  },
  {
    "id": "finisher-grip-of-steel",
    "name": "Grip of Steel",
    "accessTier": "free",
    "estimatedMinutes": "10",
    "daysPerWeek": 1,
    "level": "Intermediate",
    "trainingType": "Hypertrophy",
    "catalogueCategory": "finisher",
    "collection": "Finisher Series",
    "sourceLabel": "Level Up Original",
    "description": "Forearm flexion and extension supersets. Use as a short standalone workout or add after your main workout.",
    "progression": "Leave 1–3 reps in reserve. For paired exercises, move between them with minimal setup rest, then rest 60–90 seconds after the pair. For straight sets, rest 60–90 seconds. On the final isolation set only, an optional manual drop set can reduce the load 20–25% for controlled extra reps; use the existing logger drop-set control. Skip extra work if recovery is limited.",
    "days": [
      {
        "name": "Grip of Steel",
        "exercises": [
          {
            "id": "wrist-curl",
            "sets": 3,
            "reps": "12-15",
            "supersetGroup": "a"
          },
          {
            "id": "reverse-wrist-curl",
            "sets": 3,
            "reps": "12-15",
            "supersetGroup": "a"
          },
          {
            "id": "hammer-curl",
            "sets": 2,
            "reps": "10-12"
          }
        ]
      }
    ]
  }
];
