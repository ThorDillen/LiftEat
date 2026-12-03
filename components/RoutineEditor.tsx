"use client";

import { useState } from "react";
import type { Routine, Workout, CustomExerciseInfo } from "@/lib/types";
import { infoFor } from "@/lib/exercises";
import { newId } from "@/lib/workouts";
import ExercisePicker from "./ExercisePicker";
import Sheet from "./Sheet";

interface Props {
  routine?: Routine;
  history: Workout[];
  customExercises: string[];
  onAddCustom: (name: string, info?: CustomExerciseInfo) => void;
  customExerciseInfo: Record<string, CustomExerciseInfo>;
  onSave: (r: Routine) => void;
  onClose: () => void;
}

/** Create or edit a routine without starting a workout. */
export default function RoutineEditor({ routine, history, customExercises, customExerciseInfo, onAddCustom, onSave, onClose }: Props) {
  const [name, setName] = useState(routine?.name ?? "");
  const [list, setList] = useState<string[]>(routine?.exercises ?? []);
  const [picking, setPicking] = useState(false);

  const move = (i: number, by: number) => {
    const to = i + by;
    if (to < 0 || to >= list.length) return;
    const next = [...list];
    [next[i], next[to]] = [next[to], next[i]];
    setList(next);
  };
  const ok = name.trim().length > 0 && list.length > 0;

  return (
    <Sheet
      title={routine ? "Schema bewerken" : "Nieuw schema"}
      onClose={onClose}
      footer={
        <button
          className="btn food" style={{ width: "100%", justifyContent: "center" }} disabled={!ok}
          onClick={() => onSave({ id: routine?.id ?? newId(), name: name.trim().slice(0, 40), exercises: list })}
        >
          Schema opslaan
        </button>
      }
    >
      <label className="field">
        <span>Naam</span>
        <input autoFocus={!routine} value={name} onChange={(e) => setName(e.target.value)} placeholder="Bijv. Upper A" maxLength={40} />
      </label>
      <h3 style={{ margin: "18px 0 6px" }}>Oefeningen</h3>
      {list.length === 0 && <p className="mu">Nog geen oefeningen. Voeg ze hieronder toe.</p>}
      {list.map((n, i) => (
        <div className="rlist" key={`${n}${i}`}>
          <span className="exicon" aria-hidden="true">{n.charAt(0)}</span>
          <span><b>{n}</b><span className="mu small">{infoFor(n)?.muscle ?? "Eigen oefening"}</span></span>
          <span className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
            <button className="menubtn" aria-label={`${n} omhoog`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
            <button className="menubtn" aria-label={`${n} omlaag`} disabled={i === list.length - 1} onClick={() => move(i, 1)}>↓</button>
            <button className="menubtn" aria-label={`${n} verwijderen`} onClick={() => setList(list.filter((_, j) => j !== i))}>✕</button>
          </span>
        </div>
      ))}
      <button className="btn big-btn" style={{ marginTop: 12 }} onClick={() => setPicking(true)}>+ Oefening toevoegen</button>
      {picking && (
        <ExercisePicker
          history={history} customExercises={customExercises} customExerciseInfo={customExerciseInfo} onAddCustom={onAddCustom}
          onClose={() => setPicking(false)}
          onPick={(names) => { setList([...list, ...names]); setPicking(false); }}
        />
      )}
    </Sheet>
  );
}
