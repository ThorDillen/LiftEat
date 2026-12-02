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
  /** Display name shown on the account screen. */
  name: string;
}

export const DEFAULT_GOALS: Goals = { kcal: 2400, protein: 160, carbs: 260, fat: 75 };
const EMPTY: AppData = { days: {}, goals: DEFAULT_GOALS, workouts: [], active: null, profile: null, name: "" };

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
    };
  } catch {
    return null;
  }
}

export function replaceAll(data: AppData) {
  save(data);
}

export function clearAll() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing stored.
  }
}

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
