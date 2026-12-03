"use client";

import { exercisePhoto, howTo } from "@/lib/howto";

import { useMemo, useState } from "react";
import type { Workout, CustomExerciseInfo } from "@/lib/types";
import { EQUIPMENT, LIBRARY, MUSCLES, type Equipment, type Muscle } from "@/lib/exercises";
import Sheet from "./Sheet";
import CustomExerciseForm from "./CustomExerciseForm";

interface Props {
  history: Workout[];
  customExercises: string[];
  onAddCustom: (name: string, info?: CustomExerciseInfo) => void;
  customExerciseInfo: Record<string, CustomExerciseInfo>;
  onClose: () => void;
  /** Pick mode: add the chosen exercises to a workout. */
  onPick?: (names: string[]) => void;
  /** Browse mode: open an exercise's detail. */
  onOpen?: (name: string) => void;
}

/** Search and filter the library; pick several at once or open one. */
export default function ExercisePicker({ history, customExercises, customExerciseInfo, onAddCustom, onClose, onPick, onOpen }: Props) {
  const [q, setQ] = useState("");
  const [muscle, setMuscle] = useState<Muscle | "Eigen" | null>(null);
  const [equipment, setEquipment] = useState<Equipment | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const [newName, setNewName] = useState<string | null>(null);

  // How often each exercise was done, to show favourites first.
  const used = useMemo(() => {
    const m = new Map<string, number>();
    for (const w of history) for (const e of w.exercises) m.set(e.title, (m.get(e.title) ?? 0) + 1);
    return m;
  }, [history]);

  const items = useMemo(() => {
    const all = [
      ...LIBRARY.map((e) => ({ name: e.name, muscle: e.muscle as string, equipment: e.equipment as string })),
      ...customExercises.map((n) => ({ name: n, muscle: customExerciseInfo[n]?.muscle ?? "Eigen", equipment: customExerciseInfo[n]?.equipment ?? "", own: true })),
    ] as { name: string; muscle: string; equipment: string; own?: boolean }[];
    const s = q.trim().toLowerCase();
    return all
      .filter((e) => (!s || e.name.toLowerCase().includes(s) || e.muscle.toLowerCase().includes(s)) &&
        (!muscle || (muscle === "Eigen" ? e.own : e.muscle === muscle)) && (!equipment || e.equipment === equipment))
      .sort((a, b) => (used.get(b.name) ?? 0) - (used.get(a.name) ?? 0) || a.name.localeCompare(b.name));
  }, [q, muscle, equipment, customExercises, customExerciseInfo, used]);

  const toggle = (n: string) => setChosen((c) => (c.includes(n) ? c.filter((x) => x !== n) : [...c, n]));

  return (
    <>
    <Sheet
      title={onPick ? "Oefening toevoegen" : "Oefeningen"}
      onClose={onClose}
      footer={onPick && chosen.length > 0 ? (
        <button className="btn lift" style={{ width: "100%", justifyContent: "center" }} onClick={() => onPick(chosen)}>
          {chosen.length === 1 ? "1 oefening toevoegen" : `${chosen.length} oefeningen toevoegen`}
        </button>
      ) : undefined}
    >
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Zoek oefening" aria-label="oefening zoeken" style={{ width: "100%" }} />
      <button className="btn add-own" onClick={() => setNewName(q.trim())}>
        <span aria-hidden="true">＋</span> Eigen oefening maken
      </button>
      <div className="chips">
        {[...MUSCLES, ...(customExercises.length ? (["Eigen"] as const) : [])].map((m) => (
          <button key={m} className="chip" aria-pressed={muscle === m} onClick={() => setMuscle(muscle === m ? null : m)}>{m}</button>
        ))}
      </div>
      <div className="chips">
        {EQUIPMENT.map((e) => (
          <button key={e} className="chip small-chip" aria-pressed={equipment === e} onClick={() => setEquipment(equipment === e ? null : e)}>{e}</button>
        ))}
      </div>

      <div className="exlist">
        {items.map((e) => {
          const on = chosen.includes(e.name);
          const n = used.get(e.name);
          return (
            <button
              key={e.name} className={`exrow-btn${on ? " on" : ""}`} aria-pressed={onPick ? on : undefined}
              onClick={() => (onPick ? toggle(e.name) : onOpen?.(e.name))}
            >
              {howTo(e.name)
                // eslint-disable-next-line @next/next/no-img-element
                ? <img className="exthumb" src={exercisePhoto(e.name, "t")} alt="" loading="lazy" />
                : <span className="exicon" aria-hidden="true">{e.name.charAt(0)}</span>}
              <span>
                <b>{e.name}{e.own && <span className="own-tag">Eigen</span>}</b>
                <span className="mu small">{[e.muscle, e.equipment].filter(Boolean).join(" · ")}{n ? ` · ${n}× gedaan` : ""}</span>
              </span>
              {onPick && <span className="check" aria-hidden="true">{on ? "✓" : "+"}</span>}
            </button>
          );
        })}
        {!items.length && (
          <div className="empty">
            Geen oefening gevonden.
            <button className="btn food" style={{ marginTop: 10 }} onClick={() => setNewName(q.trim())}>
              {q.trim() ? `“${q.trim().slice(0, 40)}” toevoegen als eigen oefening` : "Eigen oefening maken"}
            </button>
          </div>
        )}
      </div>
    </Sheet>
      {newName !== null && (
        <CustomExerciseForm
          initialName={newName}
          taken={[...LIBRARY.map((e) => e.name), ...customExercises]}
          onClose={() => setNewName(null)}
          onSave={(n, info) => {
            onAddCustom(n, info);
            setNewName(null);
            setQ("");
            setMuscle(null);
            setEquipment(null);
            if (onPick) setChosen((c) => [...c, n]);
          }}
        />
      )}
    </>
  );
}
