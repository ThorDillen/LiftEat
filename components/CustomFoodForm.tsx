"use client";

import { useState } from "react";
import type { CustomFood } from "@/lib/types";
import { newId } from "@/lib/workouts";

interface Props {
  initialName?: string;
  code?: string;
  onSave: (food: CustomFood) => void;
  onCancel: () => void;
}

const num = (t: string) => {
  const v = parseFloat(t.replace(",", "."));
  return Number.isFinite(v) && v >= 0 ? v : undefined;
};

/** Enter a product by hand, with the values from its label (per 100 g). */
export default function CustomFoodForm({ initialName = "", code, onSave, onCancel }: Props) {
  const [name, setName] = useState(initialName);
  const [v, setV] = useState({ kcal: "", protein: "", carbs: "", fat: "", serving: "" });
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  const kcal = num(v.kcal);
  const ok = name.trim().length > 0 && kcal !== undefined && kcal <= 900;

  const field = (k: keyof typeof v, label: string, unit: string) => (
    <label className="field">
      <span>{label}</span>
      <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
        <input inputMode="decimal" value={v[k]} onChange={set(k)} style={{ width: 80 }} />
        <span className="mu small">{unit}</span>
      </span>
    </label>
  );

  return (
    <form
      className="picked"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || kcal === undefined) return;
        onSave({
          id: newId(),
          name: name.trim().slice(0, 60),
          per100: { kcal, protein: num(v.protein) ?? 0, carbs: num(v.carbs) ?? 0, fat: num(v.fat) ?? 0 },
          serving: num(v.serving) || null,
          ...(code ? { code } : {}),
        });
      }}
    >
      <b>Eigen product toevoegen</b>
      <p className="mu small" style={{ margin: "4px 0 10px" }}>
        Neem de waarden per 100 g over van het etiket.{code ? ` Barcode ${code} wordt eraan gekoppeld, zodat scannen de volgende keer werkt.` : ""}
      </p>
      <label className="field">
        <span>Naam</span>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Bijv. Eiwitreep chocolade" maxLength={60} />
      </label>
      <div className="fields" style={{ marginTop: 10 }}>
        {field("kcal", "Calorieën", "kcal")}
        {field("protein", "Eiwit", "g")}
        {field("carbs", "Koolhydraten", "g")}
        {field("fat", "Vet", "g")}
        {field("serving", "Portie (optioneel)", "g")}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn food" disabled={!ok}>Opslaan en kiezen</button>
        <button type="button" className="link" onClick={onCancel}>Annuleren</button>
      </div>
    </form>
  );
}
