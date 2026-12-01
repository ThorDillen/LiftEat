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
}

export interface AnalyzeResponse {
  items: AnalyzedItem[];
  note: string;
}

/** Subset of the Hevy API workout shape that the app uses. */
export interface HevySet {
  type: "warmup" | "normal" | "failure" | "dropset" | string;
  weight_kg: number | null;
  reps: number | null;
  duration_seconds?: number | null;
}

export interface HevyExercise {
  title: string;
  sets: HevySet[];
}

export interface HevyWorkout {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  exercises: HevyExercise[];
}
