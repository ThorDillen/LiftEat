import type { HevyWorkout } from "./types";

/** Rough estimate for strength training, in kcal per minute. */
export const KCAL_PER_MIN = 5;

export const minutes = (w: HevyWorkout) =>
  Math.max(0, (new Date(w.end_time).getTime() - new Date(w.start_time).getTime()) / 60000);

export const workingSets = (w: HevyWorkout) =>
  w.exercises.flatMap((e) => e.sets.filter((s) => s.type !== "warmup"));

export const volume = (w: HevyWorkout) =>
  workingSets(w).reduce((a, s) => a + (s.weight_kg ?? 0) * (s.reps ?? 0), 0);

export const burned = (w: HevyWorkout) => Math.round(minutes(w) * KCAL_PER_MIN);

/** Exercise keys (`workoutId|title`) where the top working weight beat every earlier workout in the list. */
export function personalRecords(workouts: HevyWorkout[]): Set<string> {
  const best = new Map<string, number>();
  const prs = new Set<string>();
  const oldestFirst = [...workouts].sort(
    (a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime(),
  );
  for (const w of oldestFirst) {
    for (const e of w.exercises) {
      const top = Math.max(0, ...e.sets.filter((s) => s.type !== "warmup").map((s) => s.weight_kg ?? 0));
      const prev = best.get(e.title);
      if (prev !== undefined && top > prev) prs.add(`${w.id}|${e.title}`);
      best.set(e.title, Math.max(prev ?? 0, top));
    }
  }
  return prs;
}
