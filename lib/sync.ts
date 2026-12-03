"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { FoodEntry, Workout } from "./types";
import { SAVED_EVENT, isEmpty, load, write, type AppData } from "./storage";

export type SyncStatus =
  | { state: "syncing" }
  | { state: "synced"; at: number }
  | { state: "offline" }
  | { state: "error"; message: string };

const META_KEY = "lifteat:sync";

/** Which account this device last synced with, and the cloud version it saw. */
function readMeta(): { userId: string; syncedAt: number } | null {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) ?? "null");
  } catch {
    return null;
  }
}
function writeMeta(userId: string, syncedAt: number) {
  try {
    localStorage.setItem(META_KEY, JSON.stringify({ userId, syncedAt }));
  } catch {
    // Without it the next start merges instead of fast-forwarding; still correct.
  }
}

/** Cloud rows from older app versions may miss newer fields. */
function fromCloud(row: { data: unknown; updated_at: string }): AppData {
  const d = row.data as Partial<AppData>;
  return {
    days: d.days ?? {},
    goals: d.goals ?? load().goals,
    workouts: Array.isArray(d.workouts) ? d.workouts : [],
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
    updatedAt: new Date(row.updated_at).getTime(),
  };
}

function unionBy<T>(a: T[], b: T[], key: (x: T) => string): T[] {
  const seen = new Set(a.map(key));
  return [...a, ...b.filter((x) => !seen.has(key(x)))];
}

/**
 * Combine two data sets that both changed: keep every food entry and workout
 * from either side; settings come from the side that changed last.
 */
export function merge(a: AppData, b: AppData): AppData {
  const newer = a.updatedAt >= b.updatedAt ? a : b;
  const days: Record<string, FoodEntry[]> = {};
  for (const k of new Set([...Object.keys(a.days), ...Object.keys(b.days)])) {
    days[k] = unionBy(a.days[k] ?? [], b.days[k] ?? [], (e) => e.id);
  }
  const deletedWorkouts = [...new Set([...(a.deletedWorkouts ?? []), ...(b.deletedWorkouts ?? [])])].slice(-1000);
  const gone = new Set(deletedWorkouts);
  const goneEx = [...new Set([...(a.deletedExercises ?? []), ...(b.deletedExercises ?? [])])].slice(-500);
  const goneExSet = new Set(goneEx);
  return {
    days,
    workouts: unionBy<Workout>(a.workouts, b.workouts, (w) => w.id).filter((w) => !gone.has(w.id)),
    deletedWorkouts,
    active: newer.active ?? a.active ?? b.active,
    goals: newer.goals,
    profile: newer.profile ?? a.profile ?? b.profile,
    name: newer.name || a.name || b.name,
    weights: unionBy(newer.weights ?? [], (newer === a ? b : a).weights ?? [], (w) => w.date).sort((x, y) => x.date.localeCompare(y.date)),
    routines: unionBy(newer.routines ?? [], (newer === a ? b : a).routines ?? [], (r) => r.id),
    deletedExercises: goneEx,
    customExercises: [...new Set([...(newer.customExercises ?? []), ...((newer === a ? b : a).customExercises ?? [])])].filter((n) => !goneExSet.has(n) || (newer.customExercises ?? []).includes(n)),
    customExerciseInfo: Object.fromEntries(
      Object.entries({ ...((newer === a ? b : a).customExerciseInfo ?? {}), ...(newer.customExerciseInfo ?? {}) })
        .filter(([n]) => !goneExSet.has(n) || (newer.customExercises ?? []).includes(n)),
    ),
    customFoods: unionBy(newer.customFoods ?? [], (newer === a ? b : a).customFoods ?? [], (f) => f.id),
    water: { ...((newer === a ? b : a).water ?? {}), ...(newer.water ?? {}) },
    savedMeals: unionBy(newer.savedMeals ?? [], (newer === a ? b : a).savedMeals ?? [], (m) => m.id),
    favorites: unionBy(newer.favorites ?? [], (newer === a ? b : a).favorites ?? [], (f) => f.code),
    updatedAt: Date.now(),
  };
}

/**
 * Keep this device and the signed-in account in step.
 * - On start and whenever the app comes back into view, fetch the cloud copy.
 * - After every local change, upload (debounced).
 * Returns a function that stops syncing.
 */
export function startSync(
  sb: SupabaseClient,
  userId: string,
  onData: (d: AppData) => void,
  onStatus: (s: SyncStatus) => void,
): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let busy: Promise<void> = Promise.resolve();

  const push = async (data: AppData) => {
    const updated_at = new Date(data.updatedAt || Date.now()).toISOString();
    const { error } = await sb.from("user_data").upsert({ user_id: userId, data, updated_at });
    if (error) throw new Error(error.message);
    writeMeta(userId, new Date(updated_at).getTime());
    if (!stopped) onStatus({ state: "synced", at: Date.now() });
  };

  const pull = async () => {
    onStatus({ state: "syncing" });
    const { data: row, error } = await sb.from("user_data").select("data, updated_at").eq("user_id", userId).maybeSingle();
    if (error) throw new Error(error.message);
    const local = load();
    const meta = readMeta();
    const syncedAt = meta?.userId === userId ? meta.syncedAt : 0;

    if (meta && meta.userId !== userId) {
      // This device holds another account's data: never mix it into this one.
      const fresh: AppData = row
        ? fromCloud(row)
        : { ...load(), days: {}, workouts: [], weights: [], routines: [], customExercises: [], customExerciseInfo: {}, deletedExercises: [], customFoods: [], water: {}, savedMeals: [], favorites: [], deletedWorkouts: [], active: null, profile: null, name: "", updatedAt: Date.now() };
      write(fresh);
      if (!stopped) onData(fresh);
      if (row) {
        writeMeta(userId, fresh.updatedAt);
        onStatus({ state: "synced", at: Date.now() });
        return;
      }
      return push(fresh);
    }

    if (!row) return push(local); // First sign-in: this device fills the account.
    const remoteAt = new Date(row.updated_at).getTime();
    const remote = fromCloud(row);
    const localChanged = local.updatedAt > syncedAt;

    if (remoteAt <= syncedAt) {
      // Nothing new in the cloud.
      if (localChanged) return push(local);
      onStatus({ state: "synced", at: Date.now() });
      return;
    }
    if (!localChanged || isEmpty(local)) {
      // Only the cloud changed: take it over.
      write(remote);
      writeMeta(userId, remoteAt);
      if (!stopped) onData(remote);
      onStatus({ state: "synced", at: Date.now() });
      return;
    }
    // Both changed (e.g. offline on two devices): keep everything.
    const merged = merge(local, remote);
    write(merged);
    if (!stopped) onData(merged);
    return push(merged);
  };

  const run = (job: () => Promise<void>) => {
    busy = busy
      .then(job)
      .catch((e: unknown) => {
        if (stopped) return;
        onStatus(navigator.onLine === false ? { state: "offline" } : { state: "error", message: e instanceof Error ? e.message : "Synchroniseren mislukt." });
      });
  };

  const onSaved = () => {
    clearTimeout(timer);
    timer = setTimeout(() => run(() => {
      onStatus({ state: "syncing" });
      return push(load());
    }), 1500);
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") run(pull);
  };
  const onOnline = () => run(pull);

  window.addEventListener(SAVED_EVENT, onSaved);
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("online", onOnline);
  run(pull);

  return () => {
    stopped = true;
    clearTimeout(timer);
    window.removeEventListener(SAVED_EVENT, onSaved);
    document.removeEventListener("visibilitychange", onVisible);
    window.removeEventListener("online", onOnline);
  };
}
