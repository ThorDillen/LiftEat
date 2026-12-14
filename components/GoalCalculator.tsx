"use client";

import { useState } from "react";
import type { Goals } from "@/lib/types";
import {
  AIMS, CM_PER_INCH, GYM_DAYS, GYM_DAYS_ORDER, KG_PER_LB, calculate, validProfile, weeklyChangeKg,
  type Aim, type HeightUnit, type Profile, type Sex, type WeightUnit,
} from "@/lib/calc";
import { fmt, fmt1 } from "./format";

interface Props {
  profile: Partial<Profile> | null;
  goals: Goals;
  onSave: (profile: Profile, goals: Goals) => void;
}

/** Metric value → text in the chosen unit (one decimal at most). */
const show = (metric: number | undefined, factor: number) =>
  metric === undefined ? "" : String(Math.round((metric / factor) * 10) / 10);

/** Parse "72,5" or "72.5"; undefined when empty or not a number. */
const parse = (text: string) => {
  const v = parseFloat(text.replace(",", "."));
  return Number.isFinite(v) ? v : undefined;
};

function UnitToggle<T extends string>({ value, options, onChange, label }: {
  value: T; options: T[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="seg small-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o} role="radio" aria-checked={value === o} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

export default function GoalCalculator({ profile, goals, onSave, bare }: Props & { bare?: boolean }) {
  const [p, setP] = useState<Partial<Profile>>({ sex: "man", gymDays: "3-4", aim: "gelijk", ...profile });
  const wUnit: WeightUnit = p.weightUnit ?? "kg";
  const hUnit: HeightUnit = p.heightUnit ?? "cm";
  const wFactor = wUnit === "kg" ? 1 : KG_PER_LB;
  const hFactor = hUnit === "cm" ? 1 : CM_PER_INCH;
  // Keep what the person typed, so "72," is not reformatted mid-typing.
  const [wText, setWText] = useState(show(p.weightKg, wFactor));
  const [hText, setHText] = useState(show(p.heightCm, hFactor));
  const [saved, setSaved] = useState(false);

  const set = (patch: Partial<Profile>) => {
    setP((cur) => ({ ...cur, ...patch }));
    setSaved(false);
  };
  const switchWeight = (u: WeightUnit) => {
    set({ weightUnit: u });
    setWText(show(p.weightKg, u === "kg" ? 1 : KG_PER_LB));
  };
  const switchHeight = (u: HeightUnit) => {
    set({ heightUnit: u });
    setHText(show(p.heightCm, u === "cm" ? 1 : CM_PER_INCH));
  };

  const ok = validProfile(p);
  const result = ok ? calculate(p) : null;
  const change = ok ? weeklyChangeKg(p) : 0;
  const r = result?.restDay;
  const isCurrent = r && r.kcal === goals.kcal && r.protein === goals.protein && r.carbs === goals.carbs && r.fat === goals.fat;
  const trains = p.gymDays && p.gymDays !== "0";

  return (
    <div className={bare ? "" : "card"}>
      {!bare && <h2>Je dagelijkse calorieën berekenen</h2>}
      <div className="fields">
        <label className="field">
          <span>Gewicht</span>
          <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
            <input
              type="text" inputMode="decimal" value={wText} style={{ width: 80 }} aria-label={`gewicht in ${wUnit}`}
              onChange={(e) => {
                setWText(e.target.value);
                const v = parse(e.target.value);
                set({ weightKg: v === undefined ? undefined : v * wFactor });
              }}
            />
            <UnitToggle label="eenheid gewicht" value={wUnit} options={["kg", "lbs"] as WeightUnit[]} onChange={switchWeight} />
          </span>
        </label>
        <label className="field">
          <span>Lengte</span>
          <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
            <input
              type="text" inputMode="decimal" value={hText} style={{ width: 80 }} aria-label={`lengte in ${hUnit}`}
              onChange={(e) => {
                setHText(e.target.value);
                const v = parse(e.target.value);
                set({ heightCm: v === undefined ? undefined : v * hFactor });
              }}
            />
            <UnitToggle label="eenheid lengte" value={hUnit} options={["cm", "inch"] as HeightUnit[]} onChange={switchHeight} />
          </span>
        </label>
        <label className="field">
          <span>Leeftijd</span>
          <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
            <input
              type="number" inputMode="numeric" value={p.age ?? ""} style={{ width: 80 }}
              onChange={(e) => set({ age: e.target.value === "" ? undefined : +e.target.value })}
            />
            <span className="mu">jaar</span>
          </span>
        </label>
        <div className="field">
          <span>Geslacht</span>
          <UnitToggle label="geslacht" value={p.sex ?? "man"} options={["man", "vrouw"] as Sex[]} onChange={(s) => set({ sex: s })} />
        </div>
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <span>Hoe vaak per week ga je naar de gym?</span>
        <div className="seg wide-seg" role="radiogroup" aria-label="gym per week">
          {GYM_DAYS_ORDER.map((g) => (
            <button key={g} role="radio" aria-checked={p.gymDays === g} onClick={() => set({ gymDays: g })}>
              {GYM_DAYS[g].label}
            </button>
          ))}
        </div>
      </div>

      <div className="field" style={{ marginTop: 14 }}>
        <span>Wat wil je?</span>
        <div className="options">
          {(Object.keys(AIMS) as Aim[]).map((a) => (
            <button key={a} className="option" aria-pressed={p.aim === a} onClick={() => set({ aim: a })}>
              <b>{AIMS[a].label}</b>
              <span className="mu small">{AIMS[a].hint}</span>
            </button>
          ))}
        </div>
      </div>

      {result && r ? (
        <div className="calc-result">
          <div className="calc-big">
            <b>{fmt(result.average.kcal)}</b> kcal per dag gemiddeld
          </div>
          <div className="calc-macros">
            <span><b>{result.average.protein} g</b> eiwit</span>
            <span><b>{result.average.carbs} g</b> koolhydraten</span>
            <span><b>{result.average.fat} g</b> vet</span>
          </div>
          {trains && (
            <div className="calc-split">
              <span>Rustdag <b>{fmt(r.kcal)} kcal</b></span>
              <span>Trainingsdag ± <b>{fmt(result.trainingDayKcal)} kcal</b></span>
            </div>
          )}
          <p className="mu small" style={{ margin: "8px 0 0" }}>
            {trains &&
              `Op dagen dat je een training logt, komen de calorieën van die training erbij (± ${fmt(result.trainingDayKcal - r.kcal)} kcal voor 75 minuten). `}
            {change === 0
              ? "Zo blijft je gewicht gelijk."
              : `Verwacht: ${change > 0 ? "+" : "−"}${fmt1(Math.abs(change))} kg per week.`}{" "}
            Dit is een schatting: kijk na 2–3 weken naar je gewicht en stel bij.
          </p>
          <div className="row" style={{ marginTop: 12 }}>
            <button
              className="btn food" disabled={!!isCurrent}
              onClick={() => {
                if (!validProfile(p)) return;
                onSave(p, r);
                setSaved(true);
              }}
            >
              {isCurrent ? "Dit zijn je doelen" : "Gebruik als mijn doel"}
            </button>
            {saved && <span className="small">Opgeslagen.</span>}
          </div>
        </div>
      ) : (
        <div className="msg">
          Vul je gewicht, lengte en leeftijd in.
          <span className="mu small"> (gewicht 30–300 kg, lengte 120–230 cm, leeftijd 14–100)</span>
        </div>
      )}
    </div>
  );
}
