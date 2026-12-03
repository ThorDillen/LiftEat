"use client";

import { useEffect, useState } from "react";
import type { Workout, WorkoutSet } from "@/lib/types";
import { EXERCISES } from "@/lib/exercises";
import { REST_SECONDS, bestWeight, exerciseFrom, minutes, newId, previousSets, progression, volume, workingSets } from "@/lib/workouts";
import type { SetType, WorkoutExercise } from "@/lib/types";
import { fmt, fmt1 } from "./format";

interface Props {
  workout: Workout;
  history: Workout[];
  onChange: (w: Workout) => void;
  onFinish: () => void;
  onDiscard: () => void;
  customExercises: string[];
  onAddCustom: (name: string) => void;
  onSaveRoutine: (name: string, exercises: string[]) => void;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const CUSTOM = "__custom";

/** Tapping the set label cycles through the set types. */
const NEXT_TYPE: Record<SetType, SetType> = { normal: "warmup", warmup: "failure", failure: "drop", drop: "normal" };
const TYPE_LABEL: Record<SetType, string> = { normal: "", warmup: "W", failure: "F", drop: "D" };
const TYPE_NAME: Record<SetType, string> = { normal: "werkset", warmup: "opwarmset", failure: "tot falen", drop: "dropset" };
const REST_OPTIONS = [0, 60, 90, 120, 180];

export default function WorkoutLogger({ workout, history, onChange, onFinish, onDiscard, customExercises, onAddCustom, onSaveRoutine }: Props) {
  const [now, setNow] = useState(() => Date.now());
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [newEx, setNewEx] = useState(EXERCISES.Borst[0]);
  const [confirm, setConfirm] = useState<"finish" | "discard" | null>(null);
  const [customName, setCustomName] = useState("");
  const [routineName, setRoutineName] = useState<string | null>(null);
  const [saved, setSaved] = useState("");
  const [menu, setMenu] = useState<number | null>(null);
  const [noteOpen, setNoteOpen] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const rest = restUntil ? Math.max(0, Math.round((restUntil - now) / 1000)) : 0;
  const startRest = (seconds = REST_SECONDS) => {
    if (!seconds) return;
    const t = Date.now();
    setNow(t);
    setRestUntil(t + seconds * 1000);
  };
  const setEx = (ei: number, patch: Partial<WorkoutExercise>) =>
    onChange({ ...workout, exercises: workout.exercises.map((e, i) => (i === ei ? { ...e, ...patch } : e)) });
  const move = (ei: number, by: number) => {
    const to = ei + by;
    if (to < 0 || to >= workout.exercises.length) return;
    const list = [...workout.exercises];
    [list[ei], list[to]] = [list[to], list[ei]];
    onChange({ ...workout, exercises: list });
    setMenu(to);
  };
  /** Link an exercise with the next one as a superset, or unlink them. */
  const toggleSuperset = (ei: number) => {
    const a = workout.exercises[ei], b = workout.exercises[ei + 1];
    if (!b) return;
    const linked = a.superset && a.superset === b.superset;
    const id = a.superset ?? b.superset ?? newId();
    onChange({
      ...workout,
      exercises: workout.exercises.map((e, i) =>
        i === ei + 1 ? { ...e, superset: linked ? undefined : id }
          : i === ei ? { ...e, superset: linked && workout.exercises[ei - 1]?.superset !== a.superset ? undefined : id } : e),
    });
  };

  const setSet = (ei: number, si: number, patch: Partial<WorkoutSet>) => {
    onChange({
      ...workout,
      exercises: workout.exercises.map((e, i) =>
        i === ei ? { ...e, sets: e.sets.map((s, j) => (j === si ? { ...s, ...patch } : s)) } : e,
      ),
    });
    if (patch.done) startRest(workout.exercises[ei].rest ?? REST_SECONDS);
  };
  const addSet = (ei: number) =>
    onChange({
      ...workout,
      exercises: workout.exercises.map((e, i) => {
        if (i !== ei) return e;
        const last = e.sets[e.sets.length - 1];
        return { ...e, sets: [...e.sets, { type: "normal", weight_kg: last?.weight_kg ?? 20, reps: last?.reps ?? 8, done: false }] };
      }),
    });
  const removeSet = (ei: number, si: number) =>
    onChange({
      ...workout,
      exercises: workout.exercises.map((e, i) => (i === ei ? { ...e, sets: e.sets.filter((_, j) => j !== si) } : e)),
    });
  const removeExercise = (ei: number) =>
    onChange({ ...workout, exercises: workout.exercises.filter((_, i) => i !== ei) });

  const doneCount = workingSets(workout).length;

  return (
    <section>
      <div className="live">
        <div>
          <input
            className="wtitle" value={workout.title} aria-label="naam training"
            onChange={(e) => onChange({ ...workout, title: e.target.value })}
          />
          <div className="stats">
            <span><b>{clock(minutes(workout, now) * 60)}</b> bezig</span>
            <span><b>{doneCount}</b> sets</span>
            <span><b>{fmt(volume(workout))}</b> kg</span>
          </div>
        </div>
        <div className="row">
          {rest > 0 ? (
            <button className="btn rest" onClick={() => setRestUntil(null)} aria-label="rusttimer stoppen">
              Rust {clock(rest)}
            </button>
          ) : (
            <button className="btn" onClick={() => startRest()}>Rust 1:30</button>
          )}
          <button className="btn lift" onClick={() => setConfirm("finish")}>Klaar</button>
        </div>
      </div>

      {confirm && (
        <div className="msg confirm">
          {confirm === "finish"
            ? doneCount
              ? `Training opslaan met ${doneCount} sets? Sets die je niet hebt afgevinkt vallen weg.`
              : "Je hebt nog geen sets afgevinkt. Er wordt dan niets opgeslagen."
            : "Training weggooien? Dit kun je niet ongedaan maken."}
          <span className="row">
            <button
              className={`btn ${confirm === "finish" ? "lift" : ""}`}
              onClick={() => { setConfirm(null); (confirm === "finish" ? onFinish : onDiscard)(); }}
            >
              {confirm === "finish" ? "Opslaan" : "Weggooien"}
            </button>
            <button className="link" onClick={() => setConfirm(null)}>Annuleren</button>
          </span>
        </div>
      )}

      {workout.exercises.length === 0 && <div className="empty">Voeg hieronder je eerste oefening toe.</div>}

      {workout.exercises.map((e, ei) => {
        const prev = previousSets(history, e.title);
        const best = bestWeight(history, e.title);
        const tip = progression(history, e.title);
        const tipApplied = tip?.weight != null && e.sets.filter((s) => s.type !== "warmup" && !s.done).every((s) => s.weight_kg === tip.weight);
        const inSuperset = !!e.superset && (workout.exercises[ei - 1]?.superset === e.superset || workout.exercises[ei + 1]?.superset === e.superset);
        const linkedToNext = !!e.superset && workout.exercises[ei + 1]?.superset === e.superset;
        const rest = e.rest ?? REST_SECONDS;
        return (
          <div className={`ex${inSuperset ? " ss" : ""}${linkedToNext ? " ss-next" : ""}`} key={ei}>
            {inSuperset && workout.exercises[ei - 1]?.superset !== e.superset && <div className="ss-label">Superset</div>}
            <div className="exhead">
              <b>{e.title}</b>
              <span className="mu small nowrap">{best ? `Record ${fmt1(best)} kg` : "Eerste keer"}</span>
              <button className="menubtn" aria-label={`opties ${e.title}`} aria-expanded={menu === ei} onClick={() => setMenu(menu === ei ? null : ei)}>⋯</button>
            </div>
            {menu === ei && (
              <div className="exmenu">
                <button onClick={() => { setNoteOpen({ ...noteOpen, [ei]: true }); setMenu(null); }}>Notitie</button>
                <button onClick={() => setEx(ei, { rest: REST_OPTIONS[(REST_OPTIONS.indexOf(rest) + 1) % REST_OPTIONS.length] })}>
                  Rust: {rest ? clock(rest) : "uit"}
                </button>
                {ei < workout.exercises.length - 1 && (
                  <button onClick={() => toggleSuperset(ei)}>{linkedToNext ? "Superset opheffen" : "Superset met volgende"}</button>
                )}
                <button onClick={() => move(ei, -1)} disabled={ei === 0}>Omhoog</button>
                <button onClick={() => move(ei, 1)} disabled={ei === workout.exercises.length - 1}>Omlaag</button>
                <button className="danger-text" onClick={() => { removeExercise(ei); setMenu(null); }}>Verwijderen</button>
              </div>
            )}
            {(noteOpen[ei] || e.notes) && (
              <textarea
                className="exnote" rows={2} placeholder="Notitie, bijv. stoelhoogte 4" value={e.notes ?? ""}
                aria-label={`notitie ${e.title}`} onChange={(ev) => setEx(ei, { notes: ev.target.value })}
                onBlur={(ev) => { if (!ev.target.value.trim()) { setEx(ei, { notes: undefined }); setNoteOpen({ ...noteOpen, [ei]: false }); } }}
              />
            )}
            {tip && (
              <div className="tip">
                <span>
                  <span className="mu">Vorige keer {tip.last}.</span> {tip.advice}
                </span>
                {tip.weight != null && !tipApplied && (
                  <button
                    className="link tip-btn"
                    onClick={() => onChange({
                      ...workout,
                      exercises: workout.exercises.map((x, i) => i !== ei ? x : {
                        ...x,
                        sets: x.sets.map((s) => (s.type !== "warmup" && !s.done ? { ...s, weight_kg: tip.weight! } : s)),
                      }),
                    })}
                  >
                    Gebruik {fmt1(tip.weight)} kg
                  </button>
                )}
              </div>
            )}
            <div className="scroll">
              <table>
                <thead>
                  <tr><th>Set</th><th>Vorige</th><th>kg</th><th>Reps</th><th aria-label="klaar">✓</th><th /></tr>
                </thead>
                <tbody>
                  {e.sets.map((s, si) => {
                    const p = prev[si];
                    const pr = s.done && s.type !== "warmup" && best > 0 && s.weight_kg > best;
                    return (
                      <tr key={si} className={s.done ? "done" : ""}>
                        <td>
                          <button
                            className={`settype t-${s.type}`}
                            title={`${TYPE_NAME[s.type]} (tik om te wisselen: werkset, opwarm, tot falen, dropset)`}
                            aria-label={`set ${si + 1}: ${TYPE_NAME[s.type]}, tik om te wisselen`}
                            onClick={() => setSet(ei, si, { type: NEXT_TYPE[s.type] })}
                          >
                            {TYPE_LABEL[s.type] || e.sets.slice(0, si + 1).filter((x) => x.type !== "warmup").length}
                          </button>
                          {pr && <span className="pr">PR</span>}
                        </td>
                        <td className="mu small nowrap">{p ? `${fmt1(p.weight_kg)} × ${p.reps}` : "–"}</td>
                        <td>
                          <input
                            type="number" inputMode="decimal" step="2.5" min={0} value={s.weight_kg}
                            aria-label={`kg set ${si + 1}`}
                            onChange={(ev) => setSet(ei, si, { weight_kg: Math.max(0, +ev.target.value || 0) })}
                          />
                        </td>
                        <td>
                          <input
                            type="number" inputMode="numeric" min={0} value={s.reps} aria-label={`reps set ${si + 1}`}
                            onChange={(ev) => setSet(ei, si, { reps: Math.max(0, Math.round(+ev.target.value || 0)) })}
                          />
                        </td>
                        <td>
                          <input
                            type="checkbox" checked={s.done} aria-label={`set ${si + 1} klaar`}
                            onChange={(ev) => setSet(ei, si, { done: ev.target.checked })}
                          />
                        </td>
                        <td><button className="link" aria-label="verwijder set" onClick={() => removeSet(ei, si)}>✕</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn addset" onClick={() => addSet(ei)}>+ Set</button>
              <span className="mu small">Rust {rest ? clock(rest) : "uit"}</span>
            </div>
          </div>
        );
      })}

      <div className="row">
        <select value={newEx} onChange={(e) => setNewEx(e.target.value)} aria-label="oefening">
          {Object.entries(EXERCISES).map(([group, list]) => (
            <optgroup key={group} label={group}>
              {list.map((x) => <option key={x}>{x}</option>)}
            </optgroup>
          ))}
          {customExercises.length > 0 && (
            <optgroup label="Eigen oefeningen">
              {customExercises.map((x) => <option key={x}>{x}</option>)}
            </optgroup>
          )}
          <option value={CUSTOM}>+ Eigen oefening…</option>
        </select>
        {newEx === CUSTOM ? (
          <form
            className="row"
            onSubmit={(ev) => {
              ev.preventDefault();
              const n = customName.trim().slice(0, 60);
              if (!n) return;
              onAddCustom(n);
              onChange({ ...workout, exercises: [...workout.exercises, exerciseFrom(history, n)] });
              setCustomName("");
              setNewEx(n);
            }}
          >
            <input autoFocus value={customName} onChange={(ev) => setCustomName(ev.target.value)} placeholder="Naam, bijv. Hip thrust" aria-label="naam eigen oefening" />
            <button className="btn lift" disabled={!customName.trim()}>Toevoegen</button>
          </form>
        ) : (
          <button
            className="btn lift"
            onClick={() => onChange({ ...workout, exercises: [...workout.exercises, exerciseFrom(history, newEx)] })}
          >
            + Oefening
          </button>
        )}
      </div>

      <div className="row" style={{ marginTop: 16 }}>
        {routineName === null ? (
          <button className="btn" disabled={!workout.exercises.length} onClick={() => { setRoutineName(workout.title); setSaved(""); }}>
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
              setSaved(`Schema "${n}" opgeslagen. Je vindt het bij Training starten.`);
              setRoutineName(null);
            }}
          >
            <input autoFocus value={routineName} onChange={(ev) => setRoutineName(ev.target.value)} aria-label="naam schema" placeholder="Naam, bijv. Upper A" />
            <button className="btn" disabled={!routineName.trim()}>Opslaan</button>
            <button type="button" className="link" onClick={() => setRoutineName(null)}>Annuleren</button>
          </form>
        )}
        <button className="link" onClick={() => setConfirm("discard")}>Training weggooien</button>
      </div>
      {saved && <div className="msg">{saved}</div>}
    </section>
  );
}
