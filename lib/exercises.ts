export const MUSCLES = ["Borst", "Rug", "Schouders", "Biceps", "Triceps", "Benen", "Billen", "Kuiten", "Core", "Onderarmen"] as const;
export type Muscle = (typeof MUSCLES)[number];

export const EQUIPMENT = ["Barbell", "Dumbbell", "Machine", "Kabel", "Lichaamsgewicht", "Kettlebell", "Smith"] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export interface LibraryExercise {
  name: string;
  muscle: Muscle;
  equipment: Equipment;
}

const ex = (name: string, muscle: Muscle, equipment: Equipment): LibraryExercise => ({ name, muscle, equipment });

/**
 * The built-in exercise library. Names stay stable: logged workouts refer
 * to exercises by name, so renaming one would split its history.
 */
export const LIBRARY: LibraryExercise[] = [
  // Borst
  ex("Bench press", "Borst", "Barbell"),
  ex("Incline bench press", "Borst", "Barbell"),
  ex("Decline bench press", "Borst", "Barbell"),
  ex("Bench press (dumbbell)", "Borst", "Dumbbell"),
  ex("Incline bench press (dumbbell)", "Borst", "Dumbbell"),
  ex("Chest fly (dumbbell)", "Borst", "Dumbbell"),
  ex("Chest fly (machine)", "Borst", "Machine"),
  ex("Chest press (machine)", "Borst", "Machine"),
  ex("Cable crossover", "Borst", "Kabel"),
  ex("Bench press (smith)", "Borst", "Smith"),
  ex("Push-up", "Borst", "Lichaamsgewicht"),
  ex("Dips", "Borst", "Lichaamsgewicht"),
  // Rug
  ex("Deadlift", "Rug", "Barbell"),
  ex("Barbell row", "Rug", "Barbell"),
  ex("T-bar row", "Rug", "Barbell"),
  ex("Dumbbell row", "Rug", "Dumbbell"),
  ex("Pull-up", "Rug", "Lichaamsgewicht"),
  ex("Chin-up", "Rug", "Lichaamsgewicht"),
  ex("Lat pulldown", "Rug", "Kabel"),
  ex("Seated cable row", "Rug", "Kabel"),
  ex("Straight-arm pulldown", "Rug", "Kabel"),
  ex("Row (machine)", "Rug", "Machine"),
  ex("Back extension", "Rug", "Lichaamsgewicht"),
  ex("Shrug (dumbbell)", "Rug", "Dumbbell"),
  // Schouders
  ex("Overhead press", "Schouders", "Barbell"),
  ex("Shoulder press (dumbbell)", "Schouders", "Dumbbell"),
  ex("Shoulder press (machine)", "Schouders", "Machine"),
  ex("Arnold press", "Schouders", "Dumbbell"),
  ex("Lateral raise", "Schouders", "Dumbbell"),
  ex("Lateral raise (cable)", "Schouders", "Kabel"),
  ex("Lateral raise (machine)", "Schouders", "Machine"),
  ex("Front raise", "Schouders", "Dumbbell"),
  ex("Rear delt fly", "Schouders", "Dumbbell"),
  ex("Reverse fly (machine)", "Schouders", "Machine"),
  ex("Face pull", "Schouders", "Kabel"),
  ex("Upright row", "Schouders", "Barbell"),
  // Biceps
  ex("Bicep curl", "Biceps", "Dumbbell"),
  ex("Barbell curl", "Biceps", "Barbell"),
  ex("EZ-bar curl", "Biceps", "Barbell"),
  ex("Hammer curl", "Biceps", "Dumbbell"),
  ex("Incline curl", "Biceps", "Dumbbell"),
  ex("Preacher curl", "Biceps", "Machine"),
  ex("Cable curl", "Biceps", "Kabel"),
  ex("Concentration curl", "Biceps", "Dumbbell"),
  // Triceps
  ex("Triceps pushdown", "Triceps", "Kabel"),
  ex("Triceps rope pushdown", "Triceps", "Kabel"),
  ex("Overhead triceps extension", "Triceps", "Kabel"),
  ex("Skull crusher", "Triceps", "Barbell"),
  ex("Close-grip bench press", "Triceps", "Barbell"),
  ex("Triceps dip (machine)", "Triceps", "Machine"),
  ex("Triceps kickback", "Triceps", "Dumbbell"),
  // Benen
  ex("Squat", "Benen", "Barbell"),
  ex("Front squat", "Benen", "Barbell"),
  ex("Hack squat", "Benen", "Machine"),
  ex("Leg press", "Benen", "Machine"),
  ex("Goblet squat", "Benen", "Dumbbell"),
  ex("Bulgarian split squat", "Benen", "Dumbbell"),
  ex("Lunges", "Benen", "Dumbbell"),
  ex("Romanian deadlift", "Benen", "Barbell"),
  ex("Leg curl", "Benen", "Machine"),
  ex("Seated leg curl", "Benen", "Machine"),
  ex("Leg extension", "Benen", "Machine"),
  ex("Squat (smith)", "Benen", "Smith"),
  // Billen
  ex("Hip thrust", "Billen", "Barbell"),
  ex("Glute bridge", "Billen", "Lichaamsgewicht"),
  ex("Hip abduction (machine)", "Billen", "Machine"),
  ex("Cable kickback", "Billen", "Kabel"),
  ex("Kettlebell swing", "Billen", "Kettlebell"),
  // Kuiten
  ex("Calf raise", "Kuiten", "Machine"),
  ex("Seated calf raise", "Kuiten", "Machine"),
  // Core
  ex("Plank", "Core", "Lichaamsgewicht"),
  ex("Hanging leg raise", "Core", "Lichaamsgewicht"),
  ex("Cable crunch", "Core", "Kabel"),
  ex("Crunch", "Core", "Lichaamsgewicht"),
  ex("Russian twist", "Core", "Lichaamsgewicht"),
  ex("Ab wheel", "Core", "Lichaamsgewicht"),
  // Onderarmen
  ex("Farmer's walk", "Onderarmen", "Dumbbell"),
  ex("Wrist curl", "Onderarmen", "Dumbbell"),
];

const BY_NAME = new Map(LIBRARY.map((e) => [e.name, e]));

/** Library info for an exercise; custom exercises have none. */
export const infoFor = (name: string): LibraryExercise | undefined => BY_NAME.get(name);

/** Library grouped by muscle (kept for simple pickers). */
export const EXERCISES: Record<string, string[]> = Object.fromEntries(
  MUSCLES.map((m) => [m, LIBRARY.filter((e) => e.muscle === m).map((e) => e.name)]),
);

export const ALL_EXERCISES = LIBRARY.map((e) => e.name);

/** Starting routines. */
export const ROUTINES: Record<string, string[]> = {
  Push: ["Bench press", "Overhead press", "Incline bench press (dumbbell)", "Lateral raise", "Triceps pushdown"],
  Pull: ["Deadlift", "Pull-up", "Barbell row", "Face pull", "Bicep curl"],
  Benen: ["Squat", "Romanian deadlift", "Leg press", "Leg curl", "Calf raise"],
};
