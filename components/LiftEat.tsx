"use client";

import { useEffect, useMemo, useState } from "react";
import type { FoodEntry, Goals, Workout } from "@/lib/types";
import { DEFAULT_GOALS, dayKey, load, save } from "@/lib/storage";
import { burned, finishWorkout, startWorkout } from "@/lib/workouts";
import DaySummary from "./DaySummary";
import FoodTab from "./FoodTab";
import TrainTab from "./TrainTab";
import ProgressTab from "./ProgressTab";

type Tab = "food" | "train" | "prog";

export default function LiftEat() {
  const today = dayKey(new Date());
  const [tab, setTab] = useState<Tab>("food");
  const [days, setDays] = useState<Record<string, FoodEntry[]>>({});
  const [goals, setGoals] = useState<Goals>(DEFAULT_GOALS);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [active, setActive] = useState<Workout | null>(null);

  useEffect(() => {
    const s = load();
    setDays(s.days);
    setGoals(s.goals);
    setWorkouts(s.workouts);
    setActive(s.active);
    if (s.active) setTab("train");
  }, []);

  const entries = days[today] ?? [];
  const setToday = (next: FoodEntry[]) => {
    const d = { ...days, [today]: next };
    setDays(d);
    save({ days: d });
  };
  const updateGoals = (g: Goals) => {
    setGoals(g);
    save({ goals: g });
  };
  const updateActive = (w: Workout | null) => {
    setActive(w);
    save({ active: w });
  };
  const finish = () => {
    if (!active) return;
    const done = finishWorkout(active);
    const next = done.exercises.length ? [...workouts, done] : workouts;
    setWorkouts(next);
    setActive(null);
    save({ workouts: next, active: null });
  };
  const remove = (id: string) => {
    const next = workouts.filter((w) => w.id !== id);
    setWorkouts(next);
    save({ workouts: next });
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
          <DaySummary entries={entries} goals={goals} bonus={bonus} todayWorkouts={todayWorkouts} active={active} />
        </aside>
        <main>
          <div className="tabs" role="tablist">
            {(
              [
                ["food", "Voeding"],
                ["train", active ? "Training ●" : "Training"],
                ["prog", "Voortgang"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
                {label}
              </button>
            ))}
          </div>
          {tab === "food" && <FoodTab entries={entries} days={days} onChange={setToday} />}
          {tab === "train" && (
            <TrainTab
              history={workouts}
              active={active}
              today={today}
              onStart={(title) => updateActive(startWorkout(workouts, title))}
              onChange={updateActive}
              onFinish={finish}
              onDiscard={() => updateActive(null)}
              onDelete={remove}
            />
          )}
          {tab === "prog" && <ProgressTab days={days} workouts={workouts} goals={goals} onGoals={updateGoals} />}
          <p className="note">
            Alles blijft voorlopig op dit apparaat. Productgegevens komen van Open Food Facts; calorieën van training zijn een schatting.
          </p>
        </main>
      </div>
    </div>
  );
}
