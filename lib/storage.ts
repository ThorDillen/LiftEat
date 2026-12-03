"use client";

import type { CustomExerciseInfo, CustomFood, FavoriteFood, FoodEntry, Goals, Routine, SavedMeal, WeightEntry, Workout } from "./types";
import type { Profile } from "./calc";

/**
 * Everything the app keeps. For now this lives in the browser's
 * localStorage; swap this module for a backend (e.g. Supabase) to sync
 * across devices without touching the components.
 */
export interface AppData {
  days: Record<string, FoodEntry[]>;
  goals: Goals;
  /** Finished workouts. */
  workouts: Workout[];
  /** The workout in progress, kept so a refresh does not lose it. */
  active: Workout | null;
  /** Body data and aim used by the calorie calculator. */
  profile: Partial<Profile> | null;
  /** Display name shown on the account screen. */
  name: string;
  /** Weigh-ins, one per day. */
  weights: WeightEntry[];
  /** Workout plans the person saved. */
  routines: Routine[];
  /** Exercise names the person added to the library. */
  customExercises: string[];
  customExerciseInfo: Record<string, CustomExerciseInfo>;
  /** Own exercises removed or renamed, so syncing never brings the old one back. */
  deletedExercises: string[];
  /** Products the person added. */
  customFoods: CustomFood[];
  /** Water drunk per day (YYYY-MM-DD → ml). */
  water: Record<string, number>;
  /** Meals saved to add again in one tap. */
  savedMeals: SavedMeal[];
  /** Starred products. */
  favorites: FavoriteFood[];
  /** Ids of workouts deleted on purpose, so syncing never brings them back. */
  deletedWorkouts: string[];
  /** Last local change (ms), used to sync with the account. */
  updatedAt: number;
}

export const DEFAULT_GOALS: Goals = { kcal: 2400, protein: 160, carbs: 260, fat: 75 };
const EMPTY: AppData = { days: {}, goals: DEFAULT_GOALS, workouts: [], active: null, profile: null, name: "", weights: [], routines: [], customExercises: [], customExerciseInfo: {}, deletedExercises: [], customFoods: [], water: {}, savedMeals: [], favorites: [], deletedWorkouts: [], updatedAt: 0 };

const KEY = "lifteat:v1";

export function load(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return {
        days: s.days ?? {},
        goals: { ...DEFAULT_GOALS, ...s.goals },
        workouts: Array.isArray(s.workouts) ? s.workouts : [],
        active: s.active ?? null,
        profile: s.profile ?? null,
        name: typeof s.name === "string" ? s.name : "",
        weights: Array.isArray(s.weights) ? s.weights : [],
        routines: Array.isArray(s.routines) ? s.routines : [],
        customExercises: Array.isArray(s.customExercises) ? s.customExercises : [],
        deletedExercises: Array.isArray(s.deletedExercises) ? s.deletedExercises : [],
        customExerciseInfo: s.customExerciseInfo && typeof s.customExerciseInfo === "object" ? s.customExerciseInfo : {},
        customFoods: Array.isArray(s.customFoods) ? s.customFoods : [],
        water: s.water && typeof s.water === "object" ? s.water : {},
        savedMeals: Array.isArray(s.savedMeals) ? s.savedMeals : [],
        favorites: Array.isArray(s.favorites) ? s.favorites : [],
        deletedWorkouts: Array.isArray(s.deletedWorkouts) ? s.deletedWorkouts : [],
        updatedAt: typeof s.updatedAt === "number" ? s.updatedAt : 0,
      };
    }
  } catch {
    // Private mode or corrupted data: start empty.
  }
  return EMPTY;
}

/** Fired after every local change so the account sync can upload it. */
export const SAVED_EVENT = "lifteat:saved";

export function save(patch: Partial<AppData>) {
  write({ ...load(), ...patch, updatedAt: Date.now() });
  window.dispatchEvent(new Event(SAVED_EVENT));
}

/** Store data as-is (used when it comes from the account), without signalling a local change. */
export function write(data: AppData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

/** The full data set as a JSON file the person can keep as a backup. */
export function exportBackup(): string {
  return JSON.stringify({ app: "lifteat", version: 1, exportedAt: new Date().toISOString(), data: load() }, null, 2);
}

/** Validate a backup file; returns null when it is not a Lift & Eet backup. */
export function parseBackup(text: string): AppData | null {
  try {
    const f = JSON.parse(text);
    const d = f?.app === "lifteat" ? f.data : null;
    if (!d || typeof d !== "object" || typeof d.days !== "object" || !Array.isArray(d.workouts)) return null;
    return {
      days: d.days,
      goals: { ...DEFAULT_GOALS, ...d.goals },
      workouts: d.workouts,
      active: d.active ?? null,
      profile: d.profile ?? null,
      name: typeof d.name === "string" ? d.name : "",
      weights: Array.isArray(d.weights) ? d.weights : [],
      routines: Array.isArray(d.routines) ? d.routines : [],
      customExercises: Array.isArray(d.customExercises) ? d.customExercises : [],
      deletedExercises: Array.isArray(d.deletedExercises) ? d.deletedExercises : [],
      customExerciseInfo: d.customExerciseInfo && typeof d.customExerciseInfo === "object" ? d.customExerciseInfo : {},
      customFoods: Array.isArray(d.customFoods) ? d.customFoods : [],
      water: d.water && typeof d.water === "object" ? d.water : {},
      savedMeals: Array.isArray(d.savedMeals) ? d.savedMeals : [],
      favorites: Array.isArray(d.favorites) ? d.favorites : [],
      deletedWorkouts: Array.isArray(d.deletedWorkouts) ? d.deletedWorkouts : [],
      updatedAt: typeof d.updatedAt === "number" ? d.updatedAt : 0,
    };
  } catch {
    return null;
  }
}

export function replaceAll(data: AppData) {
  save(data);
}

/** Wipe everything (an account that is signed in is emptied too, through the sync). */
export function clearAll() {
  save({ ...EMPTY });
}

export const isEmpty = (d: AppData) =>
  !d.workouts.length && !d.weights.length && !d.routines.length && !d.customFoods.length && !d.savedMeals.length && !d.active && !d.profile && !d.name && !Object.values(d.days).some((x) => x.length);

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
