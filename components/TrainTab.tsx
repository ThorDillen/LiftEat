"use client";

import { useState } from "react";
import type { Workout } from "@/lib/types";
import { ROUTINES } from "@/lib/exercises";
import { burned, minutes, personalRecords, topSet, volume, workingSets } from "@/lib/workouts";
import { dayKey } from "@/lib/storage";
import WorkoutLogger from "./WorkoutLogger";
import { fmt, fmt1 } from "./format";

interface Props {
  history: Workout[];
  active: Workout | null;
  today: string;
  onStart: (title: string) => void;
  onChange: (w: Workout) => void;
  onFinish: () => void;
  onDiscard: () => void;
  onDelete: (id: string) => void;
}

export default function TrainTab({ history, active, today, onStart, onChange, onFinish, onDiscard, onDelete }: Props) {
  const [deleting, setDeleting] = useState<string | null>(null);

  if (active) {
    return <WorkoutLogger workout={active} history={history} onChange={onChange} onFinish={onFinish} onDiscard={onDiscard} />;
  }

  const prs = personalRecords(history);
  const recent = [...history].sort((a, b) => b.start_time.localeCompare(a.start_time));
  const lastTitles = [...new Set(recent.map((w) => w.title))].filter((t) => !(t in ROUTINES)).slice(0, 3);

  return (
    <section>
      <div className="card">
        <h2>Training starten</h2>
        <div className="row">
          {[...Object.keys(ROUTINES), ...lastTitles].map((t, i) => (
            <button key={t} className={`btn ${i === 0 ? "lift" : ""}`} onClick={() => onStart(t)}>{t}</button>
          ))}
          <button className="btn" onClick={() => onStart("Training")}>Lege training</button>
        </div>
        <p className="mu small" style={{ margin: "10px 0 0" }}>
          Je gewichten van de vorige keer staan al ingevuld.
        </p>
      </div>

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
              <span>≈ <b>{fmt(burned(w))}</b> kcal</span>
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
