"use client";

import type { FoodEntry, Goals, Workout } from "./types";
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
}

export const DEFAULT_GOALS: Goals = { kcal: 2400, protein: 160, carbs: 260, fat: 75 };
const EMPTY: AppData = { days: {}, goals: DEFAULT_GOALS, workouts: [], active: null, profile: null };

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
      };
    }
  } catch {
    // Private mode or corrupted data: start empty.
  }
  return EMPTY;
}

export function save(patch: Partial<AppData>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...load(), ...patch }));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
