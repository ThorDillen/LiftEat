/** Exercise library, grouped by muscle group. */
export const EXERCISES: Record<string, string[]> = {
  Borst: ["Bench press", "Incline bench press (dumbbell)", "Chest fly (machine)", "Push-up", "Dips"],
  Rug: ["Deadlift", "Pull-up", "Lat pulldown", "Barbell row", "Seated cable row"],
  Schouders: ["Overhead press", "Shoulder press (machine)", "Lateral raise", "Face pull"],
  Armen: ["Bicep curl", "Hammer curl", "Triceps pushdown", "Overhead triceps extension"],
  Benen: ["Squat", "Leg press", "Romanian deadlift", "Leg curl", "Leg extension", "Lunges", "Calf raise"],
  Core: ["Plank", "Hanging leg raise", "Cable crunch"],
};

export const ALL_EXERCISES = Object.values(EXERCISES).flat();

/** Starting routines. */
export const ROUTINES: Record<string, string[]> = {
  Push: ["Bench press", "Overhead press", "Incline bench press (dumbbell)", "Lateral raise", "Triceps pushdown"],
  Pull: ["Deadlift", "Pull-up", "Barbell row", "Face pull", "Bicep curl"],
  Benen: ["Squat", "Romanian deadlift", "Leg press", "Leg curl", "Calf raise"],
};
