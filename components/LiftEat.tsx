"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FoodEntry, Goals, HevyWorkout } from "@/lib/types";
import { DEFAULT_GOALS, dayKey, localStore } from "@/lib/storage";
import { burned } from "@/lib/hevy";
import DaySummary from "./DaySummary";
import FoodTab from "./FoodTab";
import TrainTab from "./TrainTab";
import ProgressTab from "./ProgressTab";

type Tab = "food" | "train" | "prog";
export type HevyState = { status: "loading" } | { status: "ok" } | { status: "error"; message: string };

export default function LiftEat() {
  const today = dayKey(new Date());
  const [tab, setTab] = useState<Tab>("food");
  const [days, setDays] = useState<Record<string, FoodEntry[]>>({});
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS);
  const [workouts, setWorkouts] = useState<HevyWorkout[]>([]);
  const [hevy, setHevy] = useState<HevyState>({ status: "loading" });

  useEffect(() => {
    const s = localStore.load();
    setDays(s.days);
    setGoals(s.goals);
  }, []);

  const loadHevy = useCallback(async () => {
    setHevy({ status: "loading" });
    try {
      const res = await fetch("/api/hevy/workouts", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Kon Hevy niet laden.");
      setWorkouts(data.workouts);
      setHevy({ status: "ok" });
    } catch (e) {
      setHevy({ status: "error", message: e instanceof Error ? e.message : "Kon Hevy niet laden." });
    }
  }, []);
  useEffect(() => {
    loadHevy();
  }, [loadHevy]);

  const entries = days[today] ?? [];
  const setToday = (next: FoodEntry[]) => {
    setDays((d) => ({ ...d, [today]: next }));
    localStore.saveDay(today, next);
  };
  const updateGoals = (g: Goals) => {
    setGoals(g);
    localStore.saveGoals(g);
  };

  const todayWorkouts = useMemo(
    () => workouts.filter((w) => dayKey(new Date(w.start_time)) === today),
    [workouts, today],
  );
  const bonus = todayWorkouts.reduce((a, w) => a + burned(w), 0);

  return (
    <div className="wrap">
      <header>
        <h1>Lift &amp; Eet</h1>
        <div className="mu">
          {new Date().toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" })}
        </div>
      </header>
      <div className="grid">
        <aside className="side">
          <DaySummary entries={entries} goals={goals} bonus={bonus} todayWorkouts={todayWorkouts} />
        </aside>
        <main>
          <div className="tabs" role="tablist">
            {(
              [
                ["food", "Voeding"],
                ["train", "Training"],
                ["prog", "Voortgang"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
          {tab === "food" && <FoodTab entries={entries} onChange={setToday} />}
          {tab === "train" && <TrainTab workouts={workouts} state={hevy} onRefresh={loadHevy} today={today} />}
          {tab === "prog" && <ProgressTab days={days} workouts={workouts} goals={goals} onGoals={updateGoals} />}
          <p className="note">
            Je voedingslog blijft voorlopig in deze browser. Calorieën van de AI en van training zijn schattingen.
          </p>
        </main>
      </div>
    </div>
  );
}
