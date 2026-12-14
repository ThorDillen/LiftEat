"use client";

import { useMemo, useState } from "react";
import type { Workout } from "@/lib/types";
import { infoFor } from "@/lib/exercises";
import { dayKey } from "@/lib/storage";
import { minutes, volume } from "@/lib/workouts";
import { fmt, fmt1 } from "./format";

/** Monday of the week a date falls in, as YYYY-MM-DD. */
function weekStart(d: Date): string {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return dayKey(x);
}

/** Weeks in a row with at least one workout, counting this week if it has one. */
function weekStreak(workouts: Workout[]): number {
  const weeks = new Set(workouts.map((w) => weekStart(new Date(w.start_time))));
  const d = new Date();
  if (!weeks.has(weekStart(d))) d.setDate(d.getDate() - 7);
  let n = 0;
  while (weeks.has(weekStart(d))) {
    n++;
    d.setDate(d.getDate() - 7);
  }
  return n;
}

const WEEKDAYS = ["ma", "di", "wo", "do", "vr", "za", "zo"];

export default function ProfileStats({ workouts, name }: { workouts: Workout[]; name: string }) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [range, setRange] = useState<"week" | "30">("week");

  const totals = useMemo(() => ({
    count: workouts.length,
    tons: workouts.reduce((a, w) => a + volume(w), 0) / 1000,
    hours: workouts.reduce((a, w) => a + Math.min(minutes(w), 180), 0) / 60,
  }), [workouts]);
  const streak = useMemo(() => weekStreak(workouts), [workouts]);
  const trainedDays = useMemo(() => new Set(workouts.map((w) => dayKey(new Date(w.start_time)))), [workouts]);

  // Calendar grid for the shown month, weeks starting on Monday.
  const first = month;
  const lead = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const keyOf = (day: number) => dayKey(new Date(first.getFullYear(), first.getMonth(), day, 12));
  const inMonth = cells.filter((c) => c && trainedDays.has(keyOf(c))).length;
  const today = dayKey(new Date());
  const thisMonth = new Date().getFullYear() === first.getFullYear() && new Date().getMonth() === first.getMonth();

  // Working sets per muscle group in the chosen period.
  const muscles = useMemo(() => {
    const from = range === "week" ? weekStart(new Date()) : dayKey(new Date(Date.now() - 29 * 864e5));
    const count = new Map<string, number>();
    for (const w of workouts) {
      if (dayKey(new Date(w.start_time)) < from) continue;
      for (const e of w.exercises) {
        const n = e.sets.filter((s) => s.done && s.type !== "warmup").length;
        if (!n) continue;
        const m = infoFor(e.title)?.muscle ?? "Overig";
        count.set(m, (count.get(m) ?? 0) + n);
      }
    }
    return [...count.entries()].sort((a, b) => b[1] - a[1]);
  }, [workouts, range]);
  const maxSets = Math.max(1, ...muscles.map(([, n]) => n));

  return (
    <>
      <div className="card profile-head">
        <div className="avatar big-avatar" aria-hidden="true">{(name || "?").trim().charAt(0).toUpperCase() || "?"}</div>
        <div>
          <h2 style={{ margin: 0 }}>{name || "Jouw profiel"}</h2>
          <div className="mu">{streak > 0 ? `${streak} ${streak === 1 ? "week" : "weken"} op rij getraind` : "Train deze week om je streak te starten"}</div>
        </div>
        <div className="streak" aria-label={`streak ${streak} weken`}><b>🔥 {streak}</b><span className="small">{streak === 1 ? "week" : "weken"}</span></div>
      </div>

      <div className="ptiles">
        <div className="card"><b className="volt">{totals.count}</b><span className="mu small">{totals.count === 1 ? "training" : "trainingen"}</span></div>
        <div className="card"><b className="liftc">{fmt1(totals.tons)} t</b><span className="mu small">getild</span></div>
        <div className="card"><b className="waterc">{fmt(totals.hours)} u</b><span className="mu small">getraind</span></div>
      </div>

      <div className="card">
        <div className="woh">
          <h2 style={{ margin: 0 }}>{first.toLocaleDateString("nl-NL", { month: "long", year: "numeric" })}</h2>
          <div className="row" style={{ gap: 6 }}>
            <button className="navbtn" aria-label="vorige maand" onClick={() => setMonth(new Date(first.getFullYear(), first.getMonth() - 1, 1))}>‹</button>
            <button className="navbtn" aria-label="volgende maand" disabled={thisMonth} onClick={() => setMonth(new Date(first.getFullYear(), first.getMonth() + 1, 1))}>›</button>
          </div>
        </div>
        <p className="mu small" style={{ margin: "4px 0 10px" }}>{inMonth} {inMonth === 1 ? "trainingsdag" : "trainingsdagen"}</p>
        <div className="cal" role="grid" aria-label="trainingskalender">
          {WEEKDAYS.map((d) => <span key={d} className="cal-head">{d}</span>)}
          {cells.map((c, i) =>
            c === null ? <span key={`e${i}`} /> : (
              <span
                key={c}
                className={`cal-day${trainedDays.has(keyOf(c)) ? " trained" : ""}${keyOf(c) === today ? " today" : ""}`}
                aria-label={`${c}${trainedDays.has(keyOf(c)) ? ", getraind" : ""}`}
              >
                {c}
              </span>
            ),
          )}
        </div>
      </div>

      <div className="card">
        <div className="woh">
          <h2 style={{ margin: 0 }}>Sets per spiergroep</h2>
          <div className="seg" role="radiogroup" aria-label="periode">
            <button role="radio" aria-checked={range === "week"} onClick={() => setRange("week")}>Deze week</button>
            <button role="radio" aria-checked={range === "30"} onClick={() => setRange("30")}>30 dagen</button>
          </div>
        </div>
        {muscles.length ? (
          <div className="mbars">
            {muscles.map(([m, n]) => (
              <div className="mbar" key={m}>
                <span>{m}</span>
                <div className="track"><i style={{ width: `${(n / maxSets) * 100}%`, background: "var(--lift)" }} /></div>
                <b className="nowrap">{n}</b>
              </div>
            ))}
          </div>
        ) : (
          <p className="mu" style={{ marginBottom: 0 }}>{range === "week" ? "Nog geen sets deze week." : "Nog geen sets in de afgelopen 30 dagen."}</p>
        )}
        <p className="mu small" style={{ marginBottom: 0 }}>Richtlijn voor spiergroei: ongeveer 10–20 werksets per spiergroep per week.</p>
      </div>
    </>
  );
}
