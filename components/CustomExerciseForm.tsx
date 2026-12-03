"use client";

import { useState } from "react";
import type { CustomExerciseInfo } from "@/lib/types";
import { EQUIPMENT, MUSCLES } from "@/lib/exercises";
import Sheet from "./Sheet";

interface Props {
  initialName: string;
  /** Editing an existing exercise. */
  initial?: CustomExerciseInfo;
  /** Names already taken (library and own), to avoid doubles. */
  taken: string[];
  onSave: (name: string, info: CustomExerciseInfo) => void;
  onClose: () => void;
}

/** Add an exercise that is not in the library: name, muscle group, equipment and optional steps. */
export default function CustomExerciseForm({ initialName, initial, taken, onSave, onClose }: Props) {
  const [name, setName] = useState(initialName);
  const [muscle, setMuscle] = useState<string | null>(initial?.muscle ?? null);
  const [equipment, setEquipment] = useState<string | null>(initial?.equipment ?? null);
  const [steps, setSteps] = useState(initial?.steps ?? "");
  const clean = name.trim().replace(/\s+/g, " ").slice(0, 60);
  const dupe = taken.some((t) => t.toLowerCase() === clean.toLowerCase());
  const ok = clean.length > 1 && !dupe && !!muscle;

  return (
    <Sheet
      title={initial ? "Oefening aanpassen" : "Eigen oefening"}
      onClose={onClose}
      footer={
        <button
          className="btn lift" style={{ width: "100%", justifyContent: "center" }} disabled={!ok}
          onClick={() => ok && onSave(clean, { muscle: muscle!, ...(equipment ? { equipment } : {}), ...(steps.trim() ? { steps: steps.trim().slice(0, 1200) } : {}) })}
        >
          {initial ? "Wijzigingen opslaan" : "Oefening opslaan"}
        </button>
      }
    >
      {initial ? (
        <p className="mu" style={{ marginTop: 0 }}>Geef je een nieuwe naam, dan gaan je eerdere sets, records en schema&apos;s mee.</p>
      ) : <p className="mu" style={{ marginTop: 0 }}>Staat een oefening er niet bij? Maak hem zelf. Je vindt hem daarna gewoon in de lijst, met je records en grafiek.</p>}
      <label className="field">
        <span>Naam</span>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Bijv. Pendulum squat" maxLength={60} aria-invalid={dupe || undefined} />
      </label>
      {dupe && <p className="small" style={{ color: "var(--lift-ink)", margin: "4px 0 0" }}>Deze oefening bestaat al. Zoek hem op in de lijst.</p>}

      <div className="field"><span>Spiergroep</span></div>
      <div className="chips wrap" role="radiogroup" aria-label="spiergroep">
        {MUSCLES.map((m) => (
          <button key={m} type="button" role="radio" className="chip" aria-checked={muscle === m} aria-pressed={muscle === m} onClick={() => setMuscle(m)}>{m}</button>
        ))}
      </div>

      <div className="field"><span>Apparaat <span className="mu">(optioneel)</span></span></div>
      <div className="chips wrap" role="radiogroup" aria-label="apparaat">
        {EQUIPMENT.map((e) => (
          <button key={e} type="button" role="radio" className="chip small-chip" aria-checked={equipment === e} aria-pressed={equipment === e} onClick={() => setEquipment(equipment === e ? null : e)}>{e}</button>
        ))}
      </div>

      <label className="field">
        <span>Zo doe je hem <span className="mu">(optioneel, één stap per regel)</span></span>
        <textarea value={steps} onChange={(e) => setSteps(e.target.value)} rows={4} placeholder={"Ga in de machine zitten\nDuw het gewicht omhoog\nLaat langzaam zakken"} />
      </label>
    </Sheet>
  );
}
