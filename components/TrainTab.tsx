"use client";

import { useState } from "react";
import type { Routine, Workout, CustomExerciseInfo } from "@/lib/types";
import { ROUTINES } from "@/lib/exercises";
import { burned, minutes, newId, personalRecords, topSet, volume, workingSets, type WorkoutSummary } from "@/lib/workouts";
import { dayKey } from "@/lib/storage";
import WorkoutLogger from "./WorkoutLogger";
import WorkoutSummaryCard from "./WorkoutSummaryCard";
import RoutineEditor from "./RoutineEditor";
import ConfirmDialog from "./ConfirmDialog";

/** A routine as a card: its exercises and a start button. */
function RoutineCard({ name, exercises, hint, onStart, onEdit, onDelete }: {
  name: string; exercises: string[]; hint?: string; onStart: () => void; onEdit?: () => void; onDelete?: () => void;
}) {
  const [menu, setMenu] = useState(false);
  return (
    <div className="card rcard">
      <div className="exhead">
        <b>{name}</b>
        <span className="mu small">{hint ?? `${exercises.length} oefeningen`}</span>
        {onEdit ? (
          <button className="menubtn" aria-label={`opties ${name}`} aria-expanded={menu} onClick={() => setMenu(!menu)}>⋯</button>
        ) : <span />}
      </div>
      {menu && (
        <div className="exmenu">
          <button onClick={() => { setMenu(false); onEdit?.(); }}>Bewerken</button>
          <button className="danger-text" onClick={() => { setMenu(false); onDelete?.(); }}>Verwijderen</button>
        </div>
      )}
      <p className="mu rcard-list">{exercises.join(", ") || "Nog geen oefeningen"}</p>
      <button className="btn food" style={{ width: "100%", justifyContent: "center" }} onClick={onStart}>Start schema</button>
    </div>
  );
}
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
  onMinimize: () => void;
  onDelete: (id: string) => void;
  routines: Routine[];
  onRoutines: (r: Routine[]) => void;
  customExercises: string[];
  onAddCustom: (name: string, info?: CustomExerciseInfo) => void;
  customExerciseInfo: Record<string, CustomExerciseInfo>;
  onEditCustom: (old: string, name: string, info: CustomExerciseInfo) => void;
  onDeleteCustom: (name: string) => void;
}

export default function TrainTab({
  history, bodyKg, summary, onCloseSummary, active, today, onStart, onChange, onFinish, onDiscard, onMinimize, onDelete, routines, onRoutines, customExercises, customExerciseInfo, onAddCustom, onEditCustom, onDeleteCustom,
}: Props) {
  const [deleting, setDeleting] = useState<Workout | null>(null);
  const [woMenu, setWoMenu] = useState<string | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<Routine | "new" | null>(null);
  const [deletingRoutine, setDeletingRoutine] = useState<Routine | null>(null);
  const [browsing, setBrowsing] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);

  if (active) {
    return (
      <WorkoutLogger
        workout={active} history={history} onChange={onChange} onFinish={onFinish} onDiscard={onDiscard} onMinimize={onMinimize}
        customExercises={customExercises} customExerciseInfo={customExerciseInfo} onAddCustom={onAddCustom}
        onEditCustom={onEditCustom} onDeleteCustom={onDeleteCustom}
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
      <h2 className="section-title">Snel starten</h2>
      <button className="btn food big-btn" style={{ marginTop: 10 }} onClick={() => onStart("Training")}>+ Lege training starten</button>

      <div className="woh" style={{ marginTop: 24 }}>
        <h2 style={{ margin: 0 }}>Schema&apos;s</h2>
        <button className="btn" onClick={() => setEditingRoutine("new")}>+ Nieuw schema</button>
      </div>
      <div className="routines">
        {routines.map((r) => (
          <RoutineCard
            key={r.id} name={r.name} exercises={r.exercises}
            onStart={() => onStart(r.name, r.exercises)}
            onEdit={() => setEditingRoutine(r)}
            onDelete={() => setDeletingRoutine(r)}
          />
        ))}
        {[...Object.entries(ROUTINES), ...lastTitles.map((t) => [t, null] as const)].map(([t, list]) => (
          <RoutineCard
            key={t} name={t} exercises={list ?? (recent.find((w) => w.title === t)?.exercises.map((e) => e.title) ?? [])}
            hint={list ? "Voorbeeldschema" : "Eerdere training"}
            onStart={() => onStart(t)}
          />
        ))}
      </div>
      {editingRoutine && (
        <RoutineEditor
          routine={editingRoutine === "new" ? undefined : editingRoutine}
          history={history} customExercises={customExercises} customExerciseInfo={customExerciseInfo} onAddCustom={onAddCustom}
          onClose={() => setEditingRoutine(null)}
          onSave={(r) => {
            const rest = routines.filter((x) => x.id !== r.id && x.name.toLowerCase() !== r.name.toLowerCase());
            onRoutines([...rest, r]);
            setEditingRoutine(null);
          }}
        />
      )}
      {deletingRoutine && (
        <ConfirmDialog
          title={`Schema "${deletingRoutine.name}" verwijderen?`}
          text="Je trainingen blijven bewaard; alleen het schema verdwijnt."
          confirmLabel="Verwijderen" tone="danger"
          onConfirm={() => { onRoutines(routines.filter((x) => x.id !== deletingRoutine.id)); setDeletingRoutine(null); }}
          onCancel={() => setDeletingRoutine(null)}
        />
      )}

      <button className="btn wide-btn" style={{ marginTop: 16 }} onClick={() => setBrowsing(true)}>
        Oefeningen <span className="mu small">· bibliotheek, records en geschiedenis</span>
      </button>
      {browsing && (
        <ExercisePicker
          history={history} customExercises={customExercises} customExerciseInfo={customExerciseInfo} onAddCustom={onAddCustom}
          onClose={() => setBrowsing(false)} onOpen={(n) => setDetail(n)}
        />
      )}
      {detail && (
        <ExerciseDetail
          name={detail} history={history} onClose={() => setDetail(null)}
          customExercises={customExercises} customExerciseInfo={customExerciseInfo}
          onEditCustom={(o, n, i) => { onEditCustom(o, n, i); setDetail(n); }}
          onDeleteCustom={(n) => { onDeleteCustom(n); setDetail(null); }}
        />
      )}

      <ExerciseProgress history={history} />

      <h2 style={{ marginTop: 24 }}>Geschiedenis</h2>
      {recent.length === 0 && <div className="empty">Nog geen trainingen. Start er hierboven een.</div>}
      {recent.map((w) => {
        const start = new Date(w.start_time);
        const isToday = dayKey(start) === today;
        return (
          <div className={`wo${isToday ? " today" : ""}`} key={w.id}>
            <div className="exhead">
              <b>{w.title || "Training"}</b>
              <span className="mu small">
                {isToday ? "Vandaag" : start.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" })}
                {" · "}
                {start.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}
              </span>
              <button className="menubtn" aria-label={`opties ${w.title || "training"}`} aria-expanded={woMenu === w.id} onClick={() => setWoMenu(woMenu === w.id ? null : w.id)}>⋯</button>
            </div>
            {woMenu === w.id && (
              <div className="exmenu">
                <button className="danger-text" onClick={() => { setWoMenu(null); setDeleting(w); }}>Training verwijderen</button>
              </div>
            )}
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
          </div>
        );
      })}
      {deleting && (
        <ConfirmDialog
          title="Training verwijderen?"
          text={`${deleting.title || "Training"} van ${new Date(deleting.start_time).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" })} verdwijnt, ook uit je records en grafieken. Dit kun je niet ongedaan maken.`}
          confirmLabel="Verwijderen" tone="danger"
          onConfirm={() => { onDelete(deleting.id); setDeleting(null); }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
