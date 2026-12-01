"use client";

import type { FoodEntry, Goals } from "./types";

/**
 * Where the food log and goals are kept. For now this is the browser's
 * localStorage; swap this module for a backend (e.g. Supabase) to sync
 * across devices without touching the components.
 */
export interface LogStore {
  load(): { days: Record<string, FoodEntry[]>; goals: Goals };
  saveDay(day: string, entries: FoodEntry[]): void;
  saveGoals(goals: Goals): void;
}

export const DEFAULT_GOALS: Goals = { kcal: 2400, protein: 160, carbs: 260, fat: 75 };

const KEY = "lifteat:v1";

function read(): { days: Record<string, FoodEntry[]>; goals: Goals } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      return { days: s.days ?? {}, goals: { ...DEFAULT_GOALS, ...s.goals } };
    }
  } catch {
    // Private mode or corrupted data: start empty.
  }
  return { days: {}, goals: DEFAULT_GOALS };
}

function write(state: { days: Record<string, FoodEntry[]>; goals: Goals }) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

export const localStore: LogStore = {
  load: read,
  saveDay(day, entries) {
    const s = read();
    s.days[day] = entries;
    write(s);
  },
  saveGoals(goals) {
    const s = read();
    s.goals = goals;
    write(s);
  },
};

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
