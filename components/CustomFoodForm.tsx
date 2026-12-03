"use client";

import { useState } from "react";
import { parseLabel } from "@/lib/label";
import { thumbnail } from "@/lib/thumb";
import FoodThumb from "./FoodThumb";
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
  const [v, setV] = useState({ kcal: "", protein: "", carbs: "", fat: "", fiber: "", sugar: "", salt: "", serving: "" });
  const [reading, setReading] = useState("");
  const [image, setImage] = useState<string | undefined>();

  /** Read the nutrition table from a photo of the label, on this device. */
  const readLabel = async (file: File) => {
    setReading("Etiket lezen… (de eerste keer duurt dit wat langer)");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(["nld", "eng"]);
      const { data } = await worker.recognize(file);
      await worker.terminate();
      const found = parseLabel(data.text);
      const str = (n?: number) => (n === undefined ? undefined : String(n).replace(".", ","));
      setV((cur) => {
        const next = { ...cur };
        for (const k of ["kcal", "protein", "carbs", "fat", "fiber", "sugar", "salt", "serving"] as const) {
          const val = str(found[k]);
          if (val !== undefined) next[k] = val;
        }
        return next;
      });
      const n = Object.keys(found).length;
      setReading(n ? `${n} waarden gevonden. Controleer ze met het etiket voordat je opslaat.` : "Geen voedingswaarden gevonden. Probeer een scherpere foto, recht van voren, of vul ze zelf in.");
    } catch {
      setReading("Het etiket lezen lukte niet (internet nodig voor de eerste keer). Vul de waarden zelf in.");
    }
  };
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
          per100: {
            kcal, protein: num(v.protein) ?? 0, carbs: num(v.carbs) ?? 0, fat: num(v.fat) ?? 0,
            ...(num(v.fiber) !== undefined ? { fiber: num(v.fiber) } : {}),
            ...(num(v.sugar) !== undefined ? { sugar: num(v.sugar) } : {}),
            ...(num(v.salt) !== undefined ? { salt: num(v.salt) } : {}),
          },
          serving: num(v.serving) || null,
          ...(code ? { code } : {}),
          ...(image ? { image } : {}),
        });
      }}
    >
      <b>Eigen product toevoegen</b>
      <p className="mu small" style={{ margin: "4px 0 10px" }}>
        Neem de waarden per 100 g over van het etiket.{code ? ` Barcode ${code} wordt eraan gekoppeld, zodat scannen de volgende keer werkt.` : ""}
      </p>
      <div className="row" style={{ marginBottom: 10 }}>
        <FoodThumb name={name || "?"} image={image} size={48} />
        <label className="btn" htmlFor="product-photo">{image ? "Andere productfoto" : "Productfoto"}</label>
        <input
          id="product-photo" type="file" accept="image/*" capture="environment" hidden
          onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setImage(await thumbnail(f).catch(() => undefined)); }}
        />
        <label className="btn" htmlFor="label-photo">Foto van etiket</label>
        <input
          id="label-photo" type="file" accept="image/*" capture="environment" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) readLabel(f); e.target.value = ""; }}
        />
        <span className="mu small">het etiket vult de waarden automatisch in</span>
      </div>
      {reading && <div className="msg">{reading}</div>}
      <label className="field">
        <span>Naam</span>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Bijv. Eiwitreep chocolade" maxLength={60} />
      </label>
      <div className="fields" style={{ marginTop: 10 }}>
        {field("kcal", "Calorieën", "kcal")}
        {field("protein", "Eiwit", "g")}
        {field("carbs", "Koolhydraten", "g")}
        {field("fat", "Vet", "g")}
        {field("fiber", "Vezels", "g")}
        {field("sugar", "Suikers", "g")}
        {field("salt", "Zout", "g")}
        {field("serving", "Portie (optioneel)", "g")}
      </div>
      <div className="row" style={{ marginTop: 12 }}>
        <button className="btn food" disabled={!ok}>Opslaan en kiezen</button>
        <button type="button" className="link" onClick={onCancel}>Annuleren</button>
      </div>
    </form>
  );
}
