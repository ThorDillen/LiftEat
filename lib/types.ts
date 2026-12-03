export const MEALS = ["Ontbijt", "Lunch", "Diner", "Snack"] as const;
export type Meal = (typeof MEALS)[number];

/** One logged food item. Nutrients are for the logged portion. */
export interface FoodEntry {
  id: string;
  meal: Meal;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  /** Optional details (grams), when the source knows them. */
  fiber?: number;
  sugar?: number;
  salt?: number;
  /** Small JPEG thumbnail (data URL) when the food was logged from a photo. */
  photo?: string;
  /** How it was entered, e.g. "2 stuks", when not in plain grams. */
  portion?: string;
  /** Product picture (Open Food Facts URL or own thumbnail). */
  image?: string;
}

export interface Goals {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** A food item as estimated by the AI, per the returned portion. */
export interface AnalyzedItem {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  salt?: number;
}

export interface AnalyzeResponse {
  items: AnalyzedItem[];
  note: string;
}

/** W = warm-up (not counted), F = to failure, D = drop set; F and D count as working sets. */
export type SetType = "normal" | "warmup" | "failure" | "drop";

export interface WorkoutSet {
  type: SetType;
  weight_kg: number;
  reps: number;
  /** Ticked off during the workout. Only done sets count once a workout is finished. */
  done: boolean;
}

export interface WorkoutExercise {
  title: string;
  sets: WorkoutSet[];
  /** Free text, e.g. seat height or how it felt. */
  notes?: string;
  /** Rest after a set in seconds (0 = no timer). Default 90. */
  rest?: number;
  /** Exercises with the same id are done as a superset. */
  superset?: string;
}

export interface Workout {
  id: string;
  title: string;
  start_time: string;
  /** Empty while the workout is still in progress. */
  end_time: string;
  exercises: WorkoutExercise[];
}

/** One weigh-in. */
export interface WeightEntry {
  /** YYYY-MM-DD */
  date: string;
  kg: number;
}

/** A saved workout plan: a name and its exercises in order. */
/** What the user told about an exercise they added themselves. */
export interface CustomExerciseInfo {
  muscle: string;
  equipment?: string;
  /** Own steps, one per line. */
  steps?: string;
}

export interface Routine {
  id: string;
  name: string;
  exercises: string[];
}

/** A product the person entered themselves (not in Open Food Facts). */
export interface CustomFood {
  id: string;
  name: string;
  /** Nutrients per 100 g. */
  per100: { kcal: number; protein: number; carbs: number; fat: number; fiber?: number; sugar?: number; salt?: number };
  /** Usual portion in grams, if given. */
  serving: number | null;
  /** Barcode, when it was added after a scan that found nothing. */
  code?: string;
  /** Own photo of the product (small JPEG data URL). */
  image?: string;
}

/** A combination of foods saved to add again in one tap. */
export interface SavedMeal {
  id: string;
  name: string;
  items: Omit<FoodEntry, "id" | "meal" | "photo">[];
}

/** A product starred as favorite (values per 100 g). */
export interface FavoriteFood {
  code: string;
  name: string;
  brand: string;
  per100: { kcal: number; protein: number; carbs: number; fat: number; fiber?: number; sugar?: number; salt?: number };
  serving: number | null;
  image?: string;
}
