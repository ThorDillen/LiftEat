"use client";

import { useState } from "react";
import type { Routine, Workout } from "@/lib/types";
import { ROUTINES } from "@/lib/exercises";
import { burned, minutes, newId, personalRecords, topSet, volume, workingSets, type WorkoutSummary } from "@/lib/workouts";
import { dayKey } from "@/lib/storage";
import WorkoutLogger from "./WorkoutLogger";
import WorkoutSummaryCard from "./WorkoutSummaryCard";
import ExerciseProgress from "./ExerciseProgress";
import ExercisePicker from "./ExercisePicker";
import ExerciseDetail from "./ExerciseDetail";
import { fmt, fmt1 } from "./format";

interface Props {
  history: Workout[];
  /** Body weight for the calorie estimate. */
  bodyKg?: number;
  summary: WorkoutSummary | null;
  onCloseSummary: () => void;
  active: Workout | null;
  today: string;
  onStart: (title: string, plan?: string[]) => void;
  onChange: (w: Workout) => void;
  onFinish: () => void;
  onDiscard: () => void;
  onDelete: (id: string) => void;
  routines: Routine[];
  onRoutines: (r: Routine[]) => void;
  customExercises: string[];
  onAddCustom: (name: string) => void;
}

export default function TrainTab({
  history, bodyKg, summary, onCloseSummary, active, today, onStart, onChange, onFinish, onDiscard, onDelete, routines, onRoutines, customExercises, onAddCustom,
}: Props) {
  const [deleting, setDeleting] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);

  if (active) {
    return (
      <WorkoutLogger
        workout={active} history={history} onChange={onChange} onFinish={onFinish} onDiscard={onDiscard}
        customExercises={customExercises} onAddCustom={onAddCustom}
        onSaveRoutine={(name, exercises) => {
          // Same name replaces the old plan.
          const rest = routines.filter((r) => r.name.toLowerCase() !== name.toLowerCase());
          onRoutines([...rest, { id: newId(), name, exercises }]);
        }}
      />
    );
  }

  const prs = personalRecords(history);
  const recent = [...history].sort((a, b) => b.start_time.localeCompare(a.start_time));
  const own = new Set(routines.map((r) => r.name));
  const lastTitles = [...new Set(recent.map((w) => w.title))].filter((t) => !(t in ROUTINES) && !own.has(t)).slice(0, 3);

  return (
    <section>
      {summary && <WorkoutSummaryCard summary={summary} onClose={onCloseSummary} />}
      <div className="card">
        <h2>Training starten</h2>
        {routines.length > 0 && (
          <>
            <div className="woh" style={{ marginBottom: 6 }}>
              <span className="mu small">Je eigen schema&apos;s</span>
              <button className="link" style={{ padding: 0 }} onClick={() => setEditing(!editing)}>{editing ? "Klaar" : "Bewerken"}</button>
            </div>
            <div className="row" style={{ marginBottom: 12 }}>
              {routines.map((r) =>
                editing ? (
                  <button key={r.id} className="btn chip-del" onClick={() => onRoutines(routines.filter((x) => x.id !== r.id))} aria-label={`verwijder schema ${r.name}`}>
                    {r.name} <span aria-hidden="true">✕</span>
                  </button>
                ) : (
                  <button key={r.id} className="btn lift" onClick={() => onStart(r.name, r.exercises)} title={r.exercises.join(", ")}>{r.name}</button>
                ),
              )}
            </div>
            <span className="mu small">Standaard</span>
          </>
        )}
        <div className="row" style={{ marginTop: routines.length ? 6 : 0 }}>
          {[...Object.keys(ROUTINES), ...lastTitles].map((t, i) => (
            <button key={t} className={`btn ${i === 0 && !routines.length ? "lift" : ""}`} onClick={() => onStart(t)}>{t}</button>
          ))}
          <button className="btn" onClick={() => onStart("Training")}>Lege training</button>
        </div>
        <p className="mu small" style={{ margin: "10px 0 0" }}>
          Je gewichten van de vorige keer staan al ingevuld. Sla een training op als schema om hem hier terug te zien.
        </p>
      </div>

      <button className="btn wide-btn" style={{ marginTop: 16 }} onClick={() => setBrowsing(true)}>
        Oefeningen <span className="mu small">· bibliotheek, records en geschiedenis</span>
      </button>
      {browsing && (
        <ExercisePicker
          history={history} customExercises={customExercises} onAddCustom={onAddCustom}
          onClose={() => setBrowsing(false)} onOpen={(n) => setDetail(n)}
        />
      )}
      {detail && <ExerciseDetail name={detail} history={history} onClose={() => setDetail(null)} />}

      <ExerciseProgress history={history} />

      <h2 style={{ marginTop: 24 }}>Geschiedenis</h2>
      {recent.length === 0 && <div className="empty">Nog geen trainingen. Start er hierboven een.</div>}
      {recent.map((w) => {
        const start = new Date(w.start_time);
        const isToday = dayKey(start) === today;
        return (
          <div className={`wo${isToday ? " today" : ""}`} key={w.id}>
            <div className="woh">
              <b>{w.title || "Training"}</b>
              <span className="mu small">
                {isToday ? "Vandaag" : start.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" })}
                {" · "}
                {start.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
            <div className="stats">
              <span><b>{fmt(minutes(w))}</b> min</span>
              <span><b>{workingSets(w).length}</b> sets</span>
              <span><b>{fmt(volume(w))}</b> kg volume</span>
              <span>≈ <b>{fmt(burned(w, bodyKg))}</b> kcal</span>
            </div>
            <div className="exl">
              {w.exercises.map((e, i) => {
                const top = topSet(e);
                const n = e.sets.filter((s) => s.type !== "warmup").length;
                return (
                  <div className="exrow" key={i}>
                    <span>
                      {e.title}
                      {prs.has(`${w.id}|${e.title}`) && <span className="pr">PR</span>}
                    </span>
                    <span className="nowrap num">
                      {n}× {top ? `${top.weight_kg ? `${fmt1(top.weight_kg)} kg × ` : ""}${top.reps}` : ""}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="row" style={{ marginTop: 6 }}>
              {deleting === w.id ? (
                <>
                  <span className="small">Deze training verwijderen?</span>
                  <button className="btn" onClick={() => { onDelete(w.id); setDeleting(null); }}>Verwijderen</button>
                  <button className="link" onClick={() => setDeleting(null)}>Annuleren</button>
                </>
              ) : (
                <button className="link" style={{ padding: 0 }} onClick={() => setDeleting(w.id)}>Verwijderen</button>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
