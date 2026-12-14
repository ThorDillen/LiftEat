"use client";

import { useState } from "react";
import type { Routine, Workout, CustomExerciseInfo } from "@/lib/types";
import { ROUTINES } from "@/lib/exercises";
import { burned, minutes, newId, personalRecords, topSet, volume, workingSets, type WorkoutSummary } from "@/lib/workouts";
import { dayKey } from "@/lib/storage";
import { exercisePhoto } from "@/lib/howto";
import WorkoutLogger from "./WorkoutLogger";
import WorkoutSummaryCard from "./WorkoutSummaryCard";
import RoutineEditor from "./RoutineEditor";
import ConfirmDialog from "./ConfirmDialog";

const Play = ({ size = 14 }: { size?: number }) => (
  <svg viewBox="0 0 12 14" width={size} height={size} aria-hidden="true"><path d="M1 1.2v11.6c0 .6.7 1 1.2.6l9-5.8a.7.7 0 0 0 0-1.2l-9-5.8C1.7.2 1 .6 1 1.2Z" fill="currentColor" /></svg>
);

/** Up to three exercise photos, stacked. */
function Faces({ names }: { names: string[] }) {
  return (
    <span className="faces" aria-hidden="true">
      {names.slice(0, 3).map((n) => (
        <span className="face" key={n}>
          <img src={exercisePhoto(n, "t")} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = "none"; }} />
          <i>{n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</i>
        </span>
      ))}
    </span>
  );
}

/** A routine as a card: photos, name, exercises and a play button. */
function RoutineCard({ name, exercises, hint, onStart, onEdit, onDelete }: {
  name: string; exercises: string[]; hint?: string; onStart: () => void; onEdit?: () => void; onDelete?: () => void;
}) {
  const [menu, setMenu] = useState(false);
  return (
    <div className="card rcard">
      <div className="rcard-main">
        <Faces names={exercises} />
        <div className="rcard-text">
          <b>{name}</b>
          <span className="rcard-list mu">{exercises.join(" · ") || "Nog geen oefeningen"}</span>
          <span className="rcard-meta">{hint ?? `${exercises.length} oefeningen · ~${Math.max(10, exercises.length * 9)} min`}</span>
        </div>
        {onEdit && (
          <button className="menubtn" aria-label={`opties ${name}`} aria-expanded={menu} onClick={() => setMenu(!menu)}>⋯</button>
        )}
        <button className="playbtn" aria-label={`Start ${name}`} onClick={onStart}><Play /></button>
      </div>
      {menu && (
        <div className="exmenu">
          <button onClick={() => { setMenu(false); onEdit?.(); }}>Bewerken</button>
          <button className="danger-text" onClick={() => { setMenu(false); onDelete?.(); }}>Verwijderen</button>
        </div>
      )}
    </div>
  );
}

/** Monday to Sunday of this week, with a dot for each day you trained. */
function WeekStrip({ history, today }: { history: Workout[]; today: string }) {
  const now = new Date(`${today}T12:00:00`);
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const trained = new Set(history.map((w) => dayKey(new Date(w.start_time))));
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return dayKey(d); });
  const count = days.filter((d) => trained.has(d)).length;
  return (
    <div className="card weekstrip" aria-label={`${count} trainingen deze week`}>
      {days.map((d, i) => (
        <div key={d} className="wday">
          <span>{"MDWDVZZ"[i]}</span>
          <i className={`${trained.has(d) ? "on" : ""}${d === today ? " now" : ""}`}>{trained.has(d) ? "✓" : ""}</i>
        </div>
      ))}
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
      <WeekStrip history={history} today={today} />
      <button className="quickstart" onClick={() => onStart("Training")}>
        <span className="qs-text">
          <b>Lege training</b>
          <span>Begin en voeg oefeningen toe terwijl je traint.</span>
        </span>
        <span className="qs-play"><Play size={18} /></span>
      </button>

      <div className="sechead">
        <h2>Schema&apos;s</h2>
        <button className="seclink" onClick={() => setEditingRoutine("new")}>+ Nieuw</button>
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

      <div className="sechead"><h2>Geschiedenis</h2></div>
      {recent.length === 0 && <div className="empty">Nog geen trainingen. Start er hierboven een.</div>}
      {recent.map((w) => {
        const start = new Date(w.start_time);
        const isToday = dayKey(start) === today;
        return (
          <div className={`card wo${isToday ? " today" : ""}`} key={w.id}>
            <div className="wo-head">
              <div>
                <b>{w.title || "Training"}</b>
                <span className="mu small">
                  {isToday ? "Vandaag" : start.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" })}
                  {" · "}{fmt(minutes(w))} min · ≈ {fmt(burned(w, bodyKg))} kcal
                </span>
              </div>
              <button className="menubtn round" aria-label={`opties ${w.title || "training"}`} aria-expanded={woMenu === w.id} onClick={() => setWoMenu(woMenu === w.id ? null : w.id)}>⋯</button>
            </div>
            {woMenu === w.id && (
              <div className="exmenu">
                <button className="danger-text" onClick={() => { setWoMenu(null); setDeleting(w); }}>Training verwijderen</button>
              </div>
            )}
            <div className="wo-stats">
              <div><b>{fmt(volume(w))} kg</b><span>volume</span></div>
              <div><b>{workingSets(w).length}</b><span>sets</span></div>
              <div><b className="volt">{w.exercises.filter((e) => prs.has(`${w.id}|${e.title}`)).length}</b><span>PR&apos;s</span></div>
            </div>
            <div className="exl">
              {w.exercises.map((e, i) => {
                const top = topSet(e);
                const n = e.sets.filter((s) => s.type !== "warmup").length;
                return (
                  <button className="exrow" key={i} onClick={() => setDetail(e.title)}>
                    <img className="exthumb" src={exercisePhoto(e.title, "t")} alt="" loading="lazy" onError={(ev) => { ev.currentTarget.style.visibility = "hidden"; }} />
                    <span>
                      {n} × {e.title}
                      {prs.has(`${w.id}|${e.title}`) && <span className="pr">PR</span>}
                    </span>
                    <span className="nowrap num mu small">
                      {top ? `${top.weight_kg ? `${fmt1(top.weight_kg)} kg × ` : ""}${top.reps}` : ""}
                    </span>
                  </button>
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
