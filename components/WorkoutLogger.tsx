"use client";

import { useEffect, useRef, useState } from "react";
import type { SetType, Workout, WorkoutExercise, WorkoutSet, CustomExerciseInfo } from "@/lib/types";
import ExercisePicker from "./ExercisePicker";
import ExerciseDetail from "./ExerciseDetail";
import { exercisePhoto, howTo } from "@/lib/howto";
import ConfirmDialog from "./ConfirmDialog";
import { REST_SECONDS, bestWeight, exerciseFrom, minutes, newId, previousSets, progression, volume, workingSets } from "@/lib/workouts";
import { fmt, fmt1 } from "./format";

interface Props {
  workout: Workout;
  history: Workout[];
  onChange: (w: Workout) => void;
  onFinish: () => void;
  onDiscard: () => void;
  /** Leave the workout screen while the workout keeps running. */
  onMinimize: () => void;
  customExercises: string[];
  onAddCustom: (name: string, info?: CustomExerciseInfo) => void;
  customExerciseInfo: Record<string, CustomExerciseInfo>;
  onEditCustom: (old: string, name: string, info: CustomExerciseInfo) => void;
  onDeleteCustom: (name: string) => void;
  onSaveRoutine: (name: string, exercises: string[]) => void;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const restLabel = (s: number) => (s ? (s % 60 ? clock(s) : `${s / 60} min`) : "uit");

/** Tapping the set label cycles through the set types. */
const NEXT_TYPE: Record<SetType, SetType> = { normal: "warmup", warmup: "failure", failure: "drop", drop: "normal" };
const TYPE_LABEL: Record<SetType, string> = { normal: "", warmup: "W", failure: "F", drop: "D" };
const TYPE_NAME: Record<SetType, string> = { normal: "werkset", warmup: "opwarmset", failure: "tot falen", drop: "dropset" };
const REST_OPTIONS = [0, 60, 90, 120, 180, 240];

/** The rest timer survives switching tabs (it lives outside the component). */
let restState: { until: number; total: number } | null = null;

export default function WorkoutLogger({
  workout, history, onChange, onFinish, onDiscard, onMinimize, customExercises, customExerciseInfo, onAddCustom, onEditCustom, onDeleteCustom, onSaveRoutine,
}: Props) {
  const [now, setNow] = useState(() => Date.now());
  const [rest, setRestState] = useState(restState);
  const [restDone, setRestDone] = useState(false);
  const [picking, setPicking] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"finish" | "discard" | null>(null);
  const [routineName, setRoutineName] = useState<string | null>(null);
  const [saved, setSaved] = useState("");
  const [menu, setMenu] = useState<number | null>(null);
  const [noteOpen, setNoteOpen] = useState<Record<number, boolean>>({});
  const doneTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const setRest = (r: typeof restState) => {
    restState = r;
    setRestState(r);
  };

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  // Rest over: buzz once and show it briefly.
  const restLeft = rest ? Math.max(0, Math.ceil((rest.until - now) / 1000)) : 0;
  useEffect(() => {
    if (rest && restLeft === 0) {
      setRest(null);
      setRestDone(true);
      try { navigator.vibrate?.([200, 100, 200]); } catch { /* not supported */ }
      clearTimeout(doneTimer.current);
      doneTimer.current = setTimeout(() => setRestDone(false), 4000);
    }
  }, [rest, restLeft]);

  const startRest = (seconds: number) => {
    if (!seconds) return;
    setRestDone(false);
    setRest({ until: Date.now() + seconds * 1000, total: seconds });
  };
  const shiftRest = (by: number) => {
    if (!rest) return;
    const until = Math.max(Date.now() + 1000, rest.until + by * 1000);
    setRest({ until, total: Math.max(rest.total + by, 1) });
  };

  const update = (exercises: WorkoutExercise[]) => onChange({ ...workout, exercises });
  const setEx = (ei: number, patch: Partial<WorkoutExercise>) =>
    update(workout.exercises.map((e, i) => (i === ei ? { ...e, ...patch } : e)));
  const move = (ei: number, by: number) => {
    const to = ei + by;
    if (to < 0 || to >= workout.exercises.length) return;
    const list = [...workout.exercises];
    [list[ei], list[to]] = [list[to], list[ei]];
    update(list);
    setMenu(to);
  };
  /** Link an exercise with the next one as a superset, or unlink them. */
  const toggleSuperset = (ei: number) => {
    const a = workout.exercises[ei], b = workout.exercises[ei + 1];
    if (!b) return;
    const linked = a.superset && a.superset === b.superset;
    const id = a.superset ?? b.superset ?? newId();
    update(workout.exercises.map((e, i) =>
      i === ei + 1 ? { ...e, superset: linked ? undefined : id }
        : i === ei ? { ...e, superset: linked && workout.exercises[ei - 1]?.superset !== a.superset ? undefined : id } : e));
  };
  const setSet = (ei: number, si: number, patch: Partial<WorkoutSet>) => {
    update(workout.exercises.map((e, i) =>
      i === ei ? { ...e, sets: e.sets.map((s, j) => (j === si ? { ...s, ...patch } : s)) } : e));
    if (patch.done) startRest(workout.exercises[ei].rest ?? REST_SECONDS);
  };
  const addSet = (ei: number) =>
    update(workout.exercises.map((e, i) => {
      if (i !== ei) return e;
      const last = e.sets[e.sets.length - 1];
      return { ...e, sets: [...e.sets, { type: "normal", weight_kg: last?.weight_kg ?? 20, reps: last?.reps ?? 8, done: false }] };
    }));
  const removeSet = (ei: number, si: number) =>
    update(workout.exercises.map((e, i) => (i === ei ? { ...e, sets: e.sets.filter((_, j) => j !== si) } : e)));
  const removeExercise = (ei: number) => update(workout.exercises.filter((_, i) => i !== ei));

  const doneCount = workingSets(workout).length;
  const openSets = workout.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.done).length, 0);

  return (
    <section className="logger">
      <div className="wbar">
        <button className="iconbtn" aria-label="Verkleinen (training loopt door)" title="Verkleinen" onClick={onMinimize}>⌄</button>
        <input className="wtitle" value={workout.title} aria-label="naam training" onChange={(e) => onChange({ ...workout, title: e.target.value })} />
        <button className="btn lift" onClick={() => setConfirm("finish")}>Klaar</button>
      </div>
      {(() => {
        const total = workout.exercises.reduce((a, e) => a + e.sets.filter((x) => x.type !== "warmup").length, 0);
        return total > 0 ? (
          <div className="wprogress" role="progressbar" aria-label="sets afgevinkt" aria-valuemin={0} aria-valuemax={total} aria-valuenow={doneCount}>
            <i style={{ width: `${Math.min(100, (doneCount / total) * 100)}%` }} />
          </div>
        ) : null;
      })()}
      <div className="wstats">
        <div><span className="mu small">Duur</span><b>{clock(minutes(workout, now) * 60)}</b></div>
        <div><span className="mu small">Volume</span><b>{fmt(volume(workout))} kg</b></div>
        <div><span className="mu small">Sets</span><b className="lift-num">{doneCount}<small> / {workout.exercises.reduce((a, e) => a + e.sets.filter((x) => x.type !== "warmup").length, 0)}</small></b></div>
      </div>

      {workout.exercises.length === 0 && (
        <div className="empty big-empty">
          <b>Begin met een oefening</b>
          <span className="mu">Tik op de knop hieronder om oefeningen toe te voegen.</span>
        </div>
      )}

      {workout.exercises.map((e, ei) => {
        const prev = previousSets(history, e.title);
        const best = bestWeight(history, e.title);
        const tip = progression(history, e.title);
        const tipApplied = tip?.weight != null && e.sets.filter((s) => s.type !== "warmup" && !s.done).every((s) => s.weight_kg === tip.weight);
        const inSuperset = !!e.superset && (workout.exercises[ei - 1]?.superset === e.superset || workout.exercises[ei + 1]?.superset === e.superset);
        const linkedToNext = !!e.superset && workout.exercises[ei + 1]?.superset === e.superset;
        const restFor = e.rest ?? REST_SECONDS;
        return (
          <div className={`ex${inSuperset ? " ss" : ""}${linkedToNext ? " ss-next" : ""}`} key={ei}>
            {inSuperset && workout.exercises[ei - 1]?.superset !== e.superset && <div className="ss-label">Superset</div>}
            <div className="exhead">
              <button className="extitle" onClick={() => setDetail(e.title)} title="Uitleg, records en geschiedenis">
                {howTo(e.title) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="exthumb" src={exercisePhoto(e.title, "t")} alt="" />
                )}
                <span>{e.title}</span>
              </button>
              <span className="mu small nowrap">{best ? `Record ${fmt1(best)} kg` : "Eerste keer"}</span>
              <button className="menubtn" aria-label={`opties ${e.title}`} aria-expanded={menu === ei} onClick={() => setMenu(menu === ei ? null : ei)}>⋯</button>
            </div>
            {menu === ei && (
              <div className="exmenu">
                <button onClick={() => { setNoteOpen({ ...noteOpen, [ei]: true }); setMenu(null); }}>Notitie</button>
                {ei < workout.exercises.length - 1 && (
                  <button onClick={() => toggleSuperset(ei)}>{linkedToNext ? "Superset opheffen" : "Superset met volgende"}</button>
                )}
                <button onClick={() => move(ei, -1)} disabled={ei === 0}>Omhoog</button>
                <button onClick={() => move(ei, 1)} disabled={ei === workout.exercises.length - 1}>Omlaag</button>
                <button className="danger-text" onClick={() => { removeExercise(ei); setMenu(null); }}>Oefening verwijderen</button>
              </div>
            )}
            {(noteOpen[ei] || e.notes) && (
              <textarea
                className="exnote" rows={2} placeholder="Notitie, bijv. stoelhoogte 4" value={e.notes ?? ""}
                aria-label={`notitie ${e.title}`} onChange={(ev) => setEx(ei, { notes: ev.target.value })}
                onBlur={(ev) => { if (!ev.target.value.trim()) { setEx(ei, { notes: undefined }); setNoteOpen({ ...noteOpen, [ei]: false }); } }}
              />
            )}
            <button
              className="restline" title="Tik om de rusttijd te wijzigen"
              onClick={() => setEx(ei, { rest: REST_OPTIONS[(REST_OPTIONS.indexOf(restFor) + 1) % REST_OPTIONS.length] })}
            >
              ⏱ Rusttimer: <b>{restLabel(restFor)}</b>
            </button>
            {tip && (
              <div className="tip">
                <span><span className="mu">Vorige keer {tip.last}.</span> {tip.advice}</span>
                {tip.weight != null && !tipApplied && (
                  <button
                    className="link tip-btn"
                    onClick={() => setEx(ei, { sets: e.sets.map((s) => (s.type !== "warmup" && !s.done ? { ...s, weight_kg: tip.weight! } : s)) })}
                  >
                    Gebruik {fmt1(tip.weight)} kg
                  </button>
                )}
              </div>
            )}
            <div className="sets" role="table" aria-label={`sets ${e.title}`}>
              <div className="setrow sethead" role="row">
                <span>Set</span><span>Vorige</span><span>kg</span><span>Reps</span><span aria-label="klaar">✓</span>
              </div>
              {e.sets.map((s, si) => {
                const p = prev[si];
                const pr = s.done && s.type !== "warmup" && best > 0 && s.weight_kg > best;
                return (
                  <div key={si} className={`setrow${s.done ? " done" : ""}`} role="row">
                    <button
                      className={`settype t-${s.type}`}
                      title={`${TYPE_NAME[s.type]} (tik om te wisselen: werkset, opwarm, tot falen, dropset)`}
                      aria-label={`set ${si + 1}: ${TYPE_NAME[s.type]}, tik om te wisselen`}
                      onClick={() => setSet(ei, si, { type: NEXT_TYPE[s.type] })}
                    >
                      {TYPE_LABEL[s.type] || e.sets.slice(0, si + 1).filter((x) => x.type !== "warmup").length}
                    </button>
                    <button
                      className="prev" disabled={!p} title={p ? "Tik om over te nemen" : undefined}
                      aria-label={p ? `vorige keer ${p.weight_kg} kg × ${p.reps}, overnemen` : "geen vorige"}
                      onClick={() => p && setSet(ei, si, { weight_kg: p.weight_kg, reps: p.reps })}
                    >
                      {p ? `${fmt1(p.weight_kg)} × ${p.reps}` : "–"}
                      {pr && <span className="pr">PR</span>}
                    </button>
                    <input
                      type="number" inputMode="decimal" step="2.5" min={0} value={s.weight_kg} aria-label={`kg set ${si + 1}`}
                      onFocus={(ev) => ev.target.select()}
                      onChange={(ev) => setSet(ei, si, { weight_kg: Math.max(0, +ev.target.value || 0) })}
                    />
                    <input
                      type="number" inputMode="numeric" min={0} value={s.reps} aria-label={`reps set ${si + 1}`}
                      onFocus={(ev) => ev.target.select()}
                      onChange={(ev) => setSet(ei, si, { reps: Math.max(0, Math.round(+ev.target.value || 0)) })}
                    />
                    <button
                      className="tick" role="checkbox" aria-checked={s.done} aria-label={`set ${si + 1} klaar`}
                      onClick={() => setSet(ei, si, { done: !s.done })}
                    >
                      ✓
                    </button>
                    <button className="delset" aria-label={`verwijder set ${si + 1}`} onClick={() => removeSet(ei, si)}>✕</button>
                  </div>
                );
              })}
            </div>
            <button className="btn addset" onClick={() => addSet(ei)}>+ Set toevoegen</button>
          </div>
        );
      })}

      <div className="logger-actions">
        <button className="add-ex" onClick={() => setPicking(true)}>＋ Oefening toevoegen</button>
        {routineName === null ? (
          <button className="btn big-btn" disabled={!workout.exercises.length} onClick={() => { setRoutineName(workout.title); setSaved(""); }}>
            Opslaan als schema
          </button>
        ) : (
          <form
            className="row"
            onSubmit={(ev) => {
              ev.preventDefault();
              const n = routineName.trim().slice(0, 40);
              if (!n) return;
              onSaveRoutine(n, workout.exercises.map((x) => x.title));
              setSaved(`Schema "${n}" opgeslagen. Je vindt het bij Training.`);
              setRoutineName(null);
            }}
          >
            <input autoFocus value={routineName} onChange={(ev) => setRoutineName(ev.target.value)} aria-label="naam schema" placeholder="Naam, bijv. Upper A" style={{ flex: 1 }} />
            <button className="btn" disabled={!routineName.trim()}>Opslaan</button>
            <button type="button" className="link" onClick={() => setRoutineName(null)}>Annuleren</button>
          </form>
        )}
        {saved && <div className="msg">{saved}</div>}
        <button className="btn danger big-btn" onClick={() => setConfirm("discard")}>Training weggooien</button>
      </div>

      {(rest || restDone) && (
        <div className={`restbar${restDone ? " over" : ""}`} role="timer" aria-live="polite">
          {rest ? (
            <>
              <div className="restbar-fill" style={{ width: `${(restLeft / rest.total) * 100}%` }} />
              <button className="restbtn" onClick={() => shiftRest(-15)} aria-label="15 seconden minder">−15</button>
              <div className="restbar-time"><span className="mu small">Rust</span><b>{clock(restLeft)}</b></div>
              <button className="restbtn" onClick={() => shiftRest(15)} aria-label="15 seconden meer">+15</button>
              <button className="restbtn skip" onClick={() => setRest(null)}>Overslaan</button>
            </>
          ) : (
            <div className="restbar-time" style={{ flex: 1 }}><b>Rust voorbij, volgende set!</b></div>
          )}
        </div>
      )}

      {picking && (
        <ExercisePicker
          history={history} customExercises={customExercises} customExerciseInfo={customExerciseInfo} onAddCustom={onAddCustom}
          onClose={() => setPicking(false)}
          onPick={(names) => {
            update([...workout.exercises, ...names.map((n) => exerciseFrom(history, n))]);
            setPicking(false);
          }}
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

      {confirm === "finish" && (
        <ConfirmDialog
          title={doneCount ? "Training afronden?" : "Nog geen sets afgevinkt"}
          text={doneCount
            ? `Je slaat ${doneCount} ${doneCount === 1 ? "set" : "sets"} op.${openSets ? ` ${openSets} niet-afgevinkte ${openSets === 1 ? "set valt" : "sets vallen"} weg.` : ""}`
            : "Vink eerst de sets af die je gedaan hebt. Zonder afgevinkte sets wordt er niets opgeslagen."}
          confirmLabel={doneCount ? "Opslaan" : "Toch afsluiten"}
          tone={doneCount ? "primary" : "danger"}
          onConfirm={() => { setConfirm(null); setRest(null); onFinish(); }}
          onCancel={() => setConfirm(null)}
        />
      )}
      {confirm === "discard" && (
        <ConfirmDialog
          title="Training weggooien?"
          text="Alles van deze training wordt verwijderd. Dit kun je niet ongedaan maken."
          confirmLabel="Weggooien"
          tone="danger"
          onConfirm={() => { setConfirm(null); setRest(null); onDiscard(); }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </section>
  );
}
