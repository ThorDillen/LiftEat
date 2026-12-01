import type { Workout, WorkoutExercise, WorkoutSet } from "./types";
import { ROUTINES } from "./exercises";

/** Rough estimate for strength training, in kcal per minute. */
export const KCAL_PER_MIN = 5;
export const REST_SECONDS = 90;

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

export const minutes = (w: Workout, now = Date.now()) =>
  Math.max(0, ((w.end_time ? new Date(w.end_time).getTime() : now) - new Date(w.start_time).getTime()) / 60000);

export const workingSets = (w: Workout) =>
  w.exercises.flatMap((e) => e.sets.filter((s) => s.type !== "warmup" && s.done));

export const volume = (w: Workout) => workingSets(w).reduce((a, s) => a + s.weight_kg * s.reps, 0);

export const burned = (w: Workout) => Math.round(minutes(w) * KCAL_PER_MIN);

/** Heaviest done working set of one exercise. */
export const topSet = (e: WorkoutExercise) =>
  e.sets
    .filter((s) => s.type !== "warmup" && s.done)
    .reduce<WorkoutSet | undefined>((b, s) => (s.weight_kg > (b?.weight_kg ?? -1) ? s : b), undefined);

/** Best weight ever lifted for an exercise in finished workouts. */
export function bestWeight(history: Workout[], title: string): number {
  let best = 0;
  for (const w of history) for (const e of w.exercises) if (e.title === title) best = Math.max(best, topSet(e)?.weight_kg ?? 0);
  return best;
}

/** The done sets from the most recent finished workout that had this exercise. */
export function previousSets(history: Workout[], title: string): WorkoutSet[] {
  const sorted = [...history].sort((a, b) => b.start_time.localeCompare(a.start_time));
  for (const w of sorted) {
    const e = w.exercises.find((x) => x.title === title);
    const done = e?.sets.filter((s) => s.done);
    if (done?.length) return done;
  }
  return [];
}

/** Exercise keys (`workoutId|title`) where the top weight beat every earlier workout. */
export function personalRecords(history: Workout[]): Set<string> {
  const best = new Map<string, number>();
  const prs = new Set<string>();
  for (const w of [...history].sort((a, b) => a.start_time.localeCompare(b.start_time))) {
    for (const e of w.exercises) {
      const top = topSet(e)?.weight_kg ?? 0;
      const prev = best.get(e.title);
      if (prev !== undefined && top > prev) prs.add(`${w.id}|${e.title}`);
      best.set(e.title, Math.max(prev ?? 0, top));
    }
  }
  return prs;
}

/** A new exercise pre-filled with last time's sets (or 3 empty-ish sets). */
export function exerciseFrom(history: Workout[], title: string): WorkoutExercise {
  const prev = previousSets(history, title);
  const sets: WorkoutSet[] = prev.length
    ? prev.map((s) => ({ ...s, done: false }))
    : [0, 1, 2].map(() => ({ type: "normal", weight_kg: 20, reps: 8, done: false }));
  return { title, sets };
}

/** Start a workout from a routine name, the last workout with that title, or empty. */
export function startWorkout(history: Workout[], title: string): Workout {
  const last = [...history].sort((a, b) => b.start_time.localeCompare(a.start_time)).find((w) => w.title === title);
  const names = last ? last.exercises.map((e) => e.title) : (ROUTINES[title] ?? []);
  return {
    id: newId(),
    title,
    start_time: new Date().toISOString(),
    end_time: "",
    exercises: names.map((n) => exerciseFrom(history, n)),
  };
}

/** Finish: drop sets that were not ticked off and exercises left empty. */
export function finishWorkout(w: Workout): Workout {
  return {
    ...w,
    end_time: new Date().toISOString(),
    exercises: w.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length),
  };
}
