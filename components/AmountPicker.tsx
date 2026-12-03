"use client";

import { useState } from "react";
import { PIECES } from "@/lib/foods";
import { fmt } from "./format";

interface Unit {
  id: string;
  /** Singular and plural label, e.g. "stuk" / "stuks". */
  label: string;
  plural: string;
  grams: number;
}

/** The units that make sense for a product: grams, its portion size, and a natural unit for basics. */
export function unitsFor(name: string, serving: number | null): Unit[] {
  const units: Unit[] = [{ id: "g", label: "g", plural: "g", grams: 1 }];
  if (serving && serving > 0) units.push({ id: "portie", label: "portie", plural: "porties", grams: serving });
  const p = PIECES[name];
  if (p && !(serving && p.label === "portie")) units.push({ id: "piece", label: p.label, plural: p.plural, grams: p.grams });
  return units;
}

/** "2 stuks", or undefined for plain grams. */
export const portionText = (amount: number, u: Unit) =>
  u.id === "g" ? undefined : `${fmt1n(amount)} ${amount === 1 ? u.label : u.plural}`;
const fmt1n = (v: number) => (Math.round(v * 10) / 10).toLocaleString("nl-NL");

interface Props {
  name: string;
  serving: number | null;
  /** Start value in grams. */
  grams: number;
  onChange: (grams: number, portion: string | undefined) => void;
}

/** Amount + unit + quick buttons. Reports grams (and a readable portion). */
export default function AmountPicker({ name, serving, grams, onChange }: Props) {
  const units = unitsFor(name, serving);
  // Start in the most natural unit when the starting amount matches it.
  const [unitId, setUnitId] = useState(() => units.find((u) => u.id !== "g" && Math.abs(grams / u.grams - Math.round(grams / u.grams)) < 0.01 && grams > 0)?.id ?? "g");
  const unit = units.find((u) => u.id === unitId) ?? units[0];
  const [text, setText] = useState(() => fmt1n(grams / unit.grams));

  const emit = (amount: number, u: Unit) => onChange(Math.round(amount * u.grams), portionText(amount, u));
  const setAmount = (amount: number) => {
    setText(fmt1n(amount));
    emit(amount, unit);
  };
  const quick = unit.id === "g" ? [50, 100, 150, 200, 250] : [0.5, 1, 2, 3];
  const amount = parseFloat(text.replace(",", ".")) || 0;

  return (
    <div className="amount">
      <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
        <input
          inputMode="decimal" value={text} aria-label={`hoeveelheid in ${unit.plural}`} style={{ width: 90 }}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            setText(e.target.value);
            const v = parseFloat(e.target.value.replace(",", "."));
            emit(Number.isFinite(v) && v > 0 ? v : 0, unit);
          }}
        />
        {units.length > 1 ? (
          <select
            value={unit.id} aria-label="eenheid"
            onChange={(e) => {
              const u = units.find((x) => x.id === e.target.value)!;
              setUnitId(u.id);
              // Keep the same amount of food when switching units.
              const next = u.id === "g" ? Math.round(amount * unit.grams) || 100 : 1;
              setText(fmt1n(next));
              emit(next, u);
            }}
          >
            {units.map((u) => <option key={u.id} value={u.id}>{u.id === "g" ? "gram" : `${u.label} (${fmt(u.grams)} g)`}</option>)}
          </select>
        ) : <span className="mu">g</span>}
      </div>
      <div className="row quick">
        {quick.map((q) => (
          <button key={q} type="button" className="chip small-chip" aria-pressed={amount === q} onClick={() => setAmount(q)}>
            {unit.id === "g" ? `${q} g` : q === 0.5 ? "½" : `${q}`}
          </button>
        ))}
      </div>
    </div>
  );
}
