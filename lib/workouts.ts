import type { Workout, WorkoutExercise, WorkoutSet } from "./types";
import { ROUTINES } from "./exercises";

/** Body weight used when none is known yet. */
export const DEFAULT_BODY_KG = 75;
/** A workout left open for hours should not count as hours of training. */
const MAX_COUNTED_MINUTES = 180;
export const REST_SECONDS = 90;

export const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

export const minutes = (w: Workout, now = Date.now()) =>
  Math.max(0, ((w.end_time ? new Date(w.end_time).getTime() : now) - new Date(w.start_time).getTime()) / 60000);

export const workingSets = (w: Workout) =>
  w.exercises.flatMap((e) => e.sets.filter((s) => s.type !== "warmup" && s.done));

export const volume = (w: Workout) => workingSets(w).reduce((a, s) => a + s.weight_kg * s.reps, 0);

/**
 * Intensity of a session as MET (metabolic equivalent): 3.5 for an easy
 * session with long rests up to 6 for dense training, from working sets per
 * minute (about 1 set per 4 minutes is typical).
 */
export function workoutMet(w: Workout): number {
  const mins = Math.min(minutes(w), MAX_COUNTED_MINUTES);
  const density = mins > 0 ? workingSets(w).length / mins : 0;
  return Math.min(6, Math.max(3.5, 3.5 + (density - 0.15) * 12.5));
}

/**
 * Calories burned per minute ON TOP of resting use (net MET = MET − 1),
 * since resting use is already part of the daily goal.
 */
export const kcalPerMin = (met: number, bodyKg: number) => ((met - 1) * 3.5 * bodyKg) / 200;

/** Estimated calories a workout adds to the day. */
export const burned = (w: Workout, bodyKg = DEFAULT_BODY_KG) =>
  Math.round(Math.min(minutes(w), MAX_COUNTED_MINUTES) * kcalPerMin(workoutMet(w), bodyKg));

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
  // Keep the rest time chosen for this exercise last time.
  const lastEx = [...history].sort((a, b) => b.start_time.localeCompare(a.start_time))
    .map((w) => w.exercises.find((e) => e.title === title)).find(Boolean);
  const sets: WorkoutSet[] = prev.length
    ? prev.map((s) => ({ ...s, done: false }))
    : [0, 1, 2].map(() => ({ type: "normal", weight_kg: 20, reps: 8, done: false }));
  return { title, sets, ...(lastEx?.rest !== undefined ? { rest: lastEx.rest } : {}) };
}

export interface Progression {
  /** Last time's working sets, e.g. "3× 80 kg × 8". */
  last: string;
  /** What to try now. */
  advice: string;
  /** Suggested weight for this session, when it should go up. */
  weight: number | null;
}

/** Small muscles and dumbbell moves go up in smaller steps. */
const smallStep = (title: string) => /curl|raise|extension|fly|pushdown|face pull|lateral|calf/i.test(title);

/**
 * Double progression: if every working set last time reached the reps of the
 * first working set, add weight; otherwise keep the weight and add reps.
 */
export function progression(history: Workout[], title: string): Progression | null {
  // The latest finished workout with working sets for this exercise (warm-ups alone don't count).
  let sets: WorkoutSet[] = [];
  for (const w of [...history].sort((a, b) => b.start_time.localeCompare(a.start_time))) {
    const e = w.exercises.find((x) => x.title === title);
    sets = e?.sets.filter((s) => s.done && s.type !== "warmup") ?? [];
    if (sets.length) break;
  }
  if (!sets.length) return null;
  const top = sets.reduce((b, s) => (s.weight_kg > b.weight_kg ? s : b), sets[0]);
  const target = sets[0].reps;
  const allHit = sets.every((s) => s.reps >= target && s.weight_kg >= sets[0].weight_kg);
  const fmt = (v: number) => (Math.round(v * 10) / 10).toLocaleString("nl-NL");
  const last = top.weight_kg ? `${sets.length}× ${fmt(top.weight_kg)} kg × ${target}` : `${sets.length}× ${target} herhalingen`;

  if (!top.weight_kg) return { last, advice: `Probeer ${target + 1} herhalingen per set.`, weight: null };
  if (allHit) {
    const next = top.weight_kg + (smallStep(title) ? 1 : 2.5);
    return { last, advice: `Alle sets gelukt: probeer ${fmt(next)} kg.`, weight: next };
  }
  return { last, advice: `Zelfde gewicht, probeer in elke set ${target} herhalingen te halen.`, weight: null };
}

/** Start a workout from a saved plan, a built-in routine, the last workout with that title, or empty. */
export function startWorkout(history: Workout[], title: string, plan?: string[]): Workout {
  const last = [...history].sort((a, b) => b.start_time.localeCompare(a.start_time)).find((w) => w.title === title);
  const names = plan ?? (last ? last.exercises.map((e) => e.title) : (ROUTINES[title] ?? []));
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

export interface WorkoutSummary {
  workout: Workout;
  minutes: number;
  sets: number;
  volume: number;
  kcal: number;
  /** New heaviest weights compared to all earlier workouts. */
  records: { title: string; weight: number; reps: number; previous: number }[];
}

/** What a just-finished workout achieved, compared to the history before it. */
export function summarize(done: Workout, before: Workout[], bodyKg?: number): WorkoutSummary {
  const records = done.exercises.flatMap((e) => {
    const top = topSet(e);
    const prev = bestWeight(before, e.title);
    return top && prev > 0 && top.weight_kg > prev ? [{ title: e.title, weight: top.weight_kg, reps: top.reps, previous: prev }] : [];
  });
  return { workout: done, minutes: Math.round(minutes(done)), sets: workingSets(done).length, volume: volume(done), kcal: burned(done, bodyKg), records };
}

/** Estimated one-rep max (Epley). Only meaningful up to about 12 reps. */
export const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + Math.min(reps, 12) / 30));

export interface ExerciseSession {
  workoutId: string;
  date: string;
  start: string;
  /** Done working sets in this session. */
  sets: WorkoutSet[];
  top: number;
  topReps: number;
  est: number;
}

/** Every finished session of an exercise, oldest first. */
export function exerciseSessions(history: Workout[], title: string): ExerciseSession[] {
  const out: ExerciseSession[] = [];
  for (const w of history) {
    const e = w.exercises.find((x) => x.title === title);
    const sets = e?.sets.filter((s) => s.done && s.type !== "warmup") ?? [];
    if (!sets.length) continue;
    const top = sets.reduce((b, s) => (s.weight_kg > b.weight_kg || (s.weight_kg === b.weight_kg && s.reps > b.reps) ? s : b));
    const d = new Date(w.start_time);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    out.push({ workoutId: w.id, date, start: w.start_time, sets, top: top.weight_kg, topReps: top.reps, est: Math.max(...sets.map((s) => e1rm(s.weight_kg, s.reps))) });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

/** Personal records for one exercise. */
export function exerciseRecords(sessions: ExerciseSession[]) {
  const all = sessions.flatMap((s) => s.sets);
  if (!all.length) return null;
  const heaviest = all.reduce((b, s) => (s.weight_kg > b.weight_kg || (s.weight_kg === b.weight_kg && s.reps > b.reps) ? s : b));
  const bestSetVolume = all.reduce((b, s) => (s.weight_kg * s.reps > b.weight_kg * b.reps ? s : b));
  return {
    heaviest,
    bestE1rm: Math.max(...sessions.map((s) => s.est)),
    bestSetVolume,
    mostReps: Math.max(...all.map((s) => s.reps)),
    bestSessionVolume: Math.max(...sessions.map((s) => s.sets.reduce((a, x) => a + x.weight_kg * x.reps, 0))),
    sessions: sessions.length,
  };
}
