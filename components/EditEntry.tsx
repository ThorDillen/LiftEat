"use client";

import { useState } from "react";
import { MEALS, type FoodEntry, type Meal } from "@/lib/types";
import AmountPicker from "./AmountPicker";
import Sheet from "./Sheet";
import FoodThumb from "./FoodThumb";
import { fmt, round1 } from "./format";

/** The basic-food name without a brand suffix, so natural units still apply. */
const baseName = (n: string) => n.replace(/\s*\([^)]*\)$/, "");

/** Change the amount or meal of something already logged, or remove it. */
export default function EditEntry({ entry, onSave, onDelete, onClose }: {
  entry: FoodEntry; onSave: (e: FoodEntry) => void; onDelete: () => void; onClose: () => void;
}) {
  const [grams, setGrams] = useState(entry.grams);
  const [portion, setPortion] = useState(entry.portion);
  const [meal, setMeal] = useState<Meal>(entry.meal);
  const f = entry.grams > 0 ? grams / entry.grams : 0;
  const scale = (v?: number, digits = 1) => (v === undefined ? undefined : Math.round(v * f * 10 ** digits) / 10 ** digits);
  const kcal = Math.round(entry.kcal * f);

  return (
    <Sheet
      title={entry.name}
      onClose={onClose}
      footer={
        <div className="row" style={{ justifyContent: "space-between" }}>
          <button className="btn danger" onClick={onDelete}>Verwijderen</button>
          <button
            className="btn food" disabled={!(grams > 0)}
            onClick={() => {
              const next: FoodEntry = {
                ...entry, meal, grams, kcal,
                protein: round1(entry.protein * f), carbs: round1(entry.carbs * f), fat: round1(entry.fat * f),
                ...(entry.fiber !== undefined ? { fiber: scale(entry.fiber) } : {}),
                ...(entry.sugar !== undefined ? { sugar: scale(entry.sugar) } : {}),
                ...(entry.salt !== undefined ? { salt: scale(entry.salt, 2) } : {}),
              };
              if (portion) next.portion = portion; else delete next.portion;
              onSave(next);
            }}
          >
            Opslaan
          </button>
        </div>
      }
    >
      {entry.photo ? <img className="edit-photo" src={entry.photo} alt="" /> : (
        <div style={{ marginBottom: 12 }}><FoodThumb name={entry.name} image={entry.image} size={72} /></div>
      )}
      <div className="field">
        <span>Hoeveelheid</span>
        <AmountPicker name={baseName(entry.name)} serving={null} grams={entry.grams} onChange={(g, p) => { setGrams(g); setPortion(p); }} />
      </div>
      <label className="field" style={{ marginTop: 14 }}>
        <span>Maaltijd</span>
        <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
          {MEALS.map((m) => <option key={m}>{m}</option>)}
        </select>
      </label>
      <div className="calc-result" style={{ marginTop: 16 }}>
        <div className="calc-big"><b>{fmt(kcal)}</b> kcal</div>
        <div className="calc-macros">
          <span><b>{fmt(entry.protein * f)} g</b> eiwit</span>
          <span><b>{fmt(entry.carbs * f)} g</b> koolh.</span>
          <span><b>{fmt(entry.fat * f)} g</b> vet</span>
        </div>
      </div>
    </Sheet>
  );
}
