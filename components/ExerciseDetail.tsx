"use client";

import type { Workout } from "@/lib/types";
import { infoFor } from "@/lib/exercises";
import { exerciseRecords, exerciseSessions } from "@/lib/workouts";
import LineChart from "./LineChart";
import Sheet from "./Sheet";
import { fmt, fmt1 } from "./format";

const longDate = (iso: string) => new Date(iso).toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** One exercise: records, progress chart and every session. */
export default function ExerciseDetail({ name, history, onClose }: { name: string; history: Workout[]; onClose: () => void }) {
  const info = infoFor(name);
  const sessions = exerciseSessions(history, name);
  const rec = exerciseRecords(sessions);

  return (
    <Sheet title={name} onClose={onClose}>
      <p className="mu" style={{ marginTop: 0 }}>{info ? `${info.muscle} · ${info.equipment}` : "Eigen oefening"}</p>
      {!rec ? (
        <div className="empty">Je hebt deze oefening nog niet gedaan. Na je eerste training zie je hier je records en voortgang.</div>
      ) : (
        <>
          <div className="stat-grid">
            <div><b>{fmt1(rec.heaviest.weight_kg)}</b><span className="mu small">kg zwaarste ({rec.heaviest.reps}×)</span></div>
            <div><b>{fmt1(rec.bestE1rm)}</b><span className="mu small">kg beste 1RM (schatting)</span></div>
            <div><b>{rec.sessions}</b><span className="mu small">{rec.sessions === 1 ? "training" : "trainingen"}</span></div>
          </div>
          <div className="stat-grid" style={{ marginTop: 12 }}>
            <div><b>{fmt1(rec.bestSetVolume.weight_kg)}×{rec.bestSetVolume.reps}</b><span className="mu small">beste set (volume)</span></div>
            <div><b>{rec.mostReps}</b><span className="mu small">meeste herhalingen</span></div>
            <div><b>{fmt(rec.bestSessionVolume)}</b><span className="mu small">kg meeste volume</span></div>
          </div>

          {sessions.length >= 2 && (
            <div style={{ marginTop: 18 }}>
              <LineChart
                ariaLabel={`voortgang ${name}`} format={(v) => fmt1(v)} margin={2.5}
                series={[
                  { points: sessions.map((s) => ({ date: s.date, value: s.top })), color: "var(--lift)", label: "zwaarste set" },
                  { points: sessions.map((s) => ({ date: s.date, value: s.est })), color: "var(--food)", label: "geschatte 1RM", dashed: true },
                ]}
              />
            </div>
          )}

          <h3 style={{ margin: "20px 0 6px" }}>Geschiedenis</h3>
          {[...sessions].reverse().map((s) => (
            <div className="hist" key={s.workoutId}>
              <div className="mu small">{longDate(s.start)}</div>
              <div className="hist-sets">
                {s.sets.map((x, i) => (
                  <span key={i} className={x.weight_kg === rec.heaviest.weight_kg ? "best" : undefined}>
                    {x.type === "failure" ? "F " : x.type === "drop" ? "D " : ""}{fmt1(x.weight_kg)} × {x.reps}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
    </Sheet>
  );
}
