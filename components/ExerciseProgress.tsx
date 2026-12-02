"use client";

import { useMemo, useState } from "react";
import type { Workout } from "@/lib/types";
import { dayKey } from "@/lib/storage";
import LineChart from "./LineChart";
import { fmt1 } from "./format";

/** Estimated one-rep max (Epley). Only meaningful up to about 12 reps. */
const e1rm = (kg: number, reps: number) => (reps <= 1 ? kg : kg * (1 + Math.min(reps, 12) / 30));

interface Session {
  date: string;
  top: number;
  topReps: number;
  est: number;
}

function sessionsFor(history: Workout[], title: string): Session[] {
  const byDay = new Map<string, Session>();
  for (const w of history) {
    const e = w.exercises.find((x) => x.title === title);
    const sets = e?.sets.filter((s) => s.done && s.type !== "warmup" && s.weight_kg > 0) ?? [];
    if (!sets.length) continue;
    const top = sets.reduce((b, s) => (s.weight_kg > b.weight_kg || (s.weight_kg === b.weight_kg && s.reps > b.reps) ? s : b));
    const est = Math.max(...sets.map((s) => e1rm(s.weight_kg, s.reps)));
    const date = dayKey(new Date(w.start_time));
    const prev = byDay.get(date);
    if (!prev || est > prev.est) byDay.set(date, { date, top: top.weight_kg, topReps: top.reps, est });
  }
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export default function ExerciseProgress({ history }: { history: Workout[] }) {
  // Exercises with weight logged, most trained first.
  const options = useMemo(() => {
    const count = new Map<string, number>();
    for (const w of history)
      for (const e of w.exercises)
        if (e.sets.some((s) => s.done && s.type !== "warmup" && s.weight_kg > 0)) count.set(e.title, (count.get(e.title) ?? 0) + 1);
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [history]);
  const [pick, setPick] = useState<string>("");
  const title = options.includes(pick) ? pick : options[0];
  const sessions = useMemo(() => (title ? sessionsFor(history, title) : []), [history, title]);
  if (!title) return null;

  const first = sessions[0];
  const last = sessions[sessions.length - 1];
  const record = Math.max(...sessions.map((s) => s.top));
  const change = last.est - first.est;
  const since = new Date(`${first.date}T12:00:00`).toLocaleDateString("nl-NL", { day: "numeric", month: "short" });

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="woh">
        <h2 style={{ margin: 0 }}>Progressie per oefening</h2>
      </div>
      <select value={title} onChange={(e) => setPick(e.target.value)} aria-label="oefening kiezen" style={{ marginTop: 10, maxWidth: "100%" }}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>

      <div className="stat-grid" style={{ marginTop: 14 }}>
        <div><b>{fmt1(record)}</b><span className="mu small">record kg</span></div>
        <div><b>{fmt1(last.est)}</b><span className="mu small">geschatte 1RM</span></div>
        <div>
          <b className={change < 0 ? "down" : undefined}>{change > 0 ? "+" : change < 0 ? "−" : ""}{fmt1(Math.abs(change))}</b>
          <span className="mu small">kg 1RM sinds {since}</span>
        </div>
      </div>

      {sessions.length >= 2 ? (
        <div style={{ marginTop: 16 }}>
          <LineChart
            ariaLabel={`progressie ${title}`} format={(v) => `${fmt1(v)}`} margin={2.5}
            series={[
              { points: sessions.map((s) => ({ date: s.date, value: s.top })), color: "var(--lift)", label: "zwaarste set" },
              { points: sessions.map((s) => ({ date: s.date, value: s.est })), color: "var(--food)", label: "geschatte 1RM", dashed: true },
            ]}
          />
        </div>
      ) : (
        <p className="mu small" style={{ marginBottom: 0 }}>Na je tweede training met deze oefening zie je hier je lijn.</p>
      )}
      <p className="mu small" style={{ marginBottom: 0 }}>
        Laatste keer: {fmt1(last.top)} kg × {last.topReps}. De 1RM is een schatting van het gewicht dat je één keer zou kunnen tillen.
      </p>
    </div>
  );
}
