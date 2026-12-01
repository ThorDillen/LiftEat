"use client";

import { useState } from "react";
import type { Goals } from "@/lib/types";
import {
  ACTIVITY, AIMS, goalsFor, validProfile, weeklyChangeKg,
  type Activity, type Aim, type Profile, type Sex,
} from "@/lib/calc";
import { fmt, fmt1 } from "./format";

interface Props {
  profile: Partial<Profile> | null;
  goals: Goals;
  onSave: (profile: Profile, goals: Goals) => void;
}

export default function GoalCalculator({ profile, goals, onSave }: Props) {
  const [p, setP] = useState<Partial<Profile>>(profile ?? { sex: "man", activity: "licht", aim: "gelijk" });
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<Profile>) => {
    setP({ ...p, ...patch });
    setSaved(false);
  };
  const ok = validProfile(p);
  const result = ok ? goalsFor(p) : null;
  const change = ok ? weeklyChangeKg(p) : 0;
  const isCurrent =
    result && result.kcal === goals.kcal && result.protein === goals.protein && result.carbs === goals.carbs && result.fat === goals.fat;

  const numberField = (key: "weightKg" | "heightCm" | "age", label: string, unit: string) => (
    <label className="field">
      <span>{label}</span>
      <span className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
        <input
          type="number" inputMode="decimal" value={p[key] ?? ""} style={{ width: 90 }}
          onChange={(e) => set({ [key]: e.target.value === "" ? undefined : +e.target.value })}
        />
        <span className="mu">{unit}</span>
      </span>
    </label>
  );

  return (
    <div className="card">
      <h2>Je dagelijkse calorieën berekenen</h2>
      <div className="fields">
        {numberField("weightKg", "Gewicht", "kg")}
        {numberField("heightCm", "Lengte", "cm")}
        {numberField("age", "Leeftijd", "jaar")}
        <div className="field">
          <span>Geslacht</span>
          <div className="seg" role="radiogroup" aria-label="geslacht">
            {(["man", "vrouw"] as Sex[]).map((s) => (
              <button key={s} role="radio" aria-checked={p.sex === s} onClick={() => set({ sex: s })}>
                {s === "man" ? "Man" : "Vrouw"}
              </button>
            ))}
          </div>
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

      <div className="field" style={{ marginTop: 14 }}>
        <span>Hoe actief ben je buiten de sportschool?</span>
        <div className="options">
          {(Object.keys(ACTIVITY) as Activity[]).map((a) => (
            <button key={a} className="option" aria-pressed={p.activity === a} onClick={() => set({ activity: a })}>
              <b>{ACTIVITY[a].label}</b>
              <span className="mu small">{ACTIVITY[a].hint}</span>
            </button>
          ))}
        </div>
        <span className="mu small">Je trainingen tellen de app apart mee: op trainingsdagen krijg je er calorieën bij.</span>
      </div>

      {result ? (
        <div className="calc-result">
          <div className="calc-big">
            <b>{fmt(result.kcal)}</b> kcal per dag
          </div>
          <div className="calc-macros">
            <span><b>{result.protein} g</b> eiwit</span>
            <span><b>{result.carbs} g</b> koolhydraten</span>
            <span><b>{result.fat} g</b> vet</span>
          </div>
          <p className="mu small" style={{ margin: "8px 0 0" }}>
            Je verbruik zonder training is ongeveer {fmt(result.maintenance)} kcal.{" "}
            {change === 0
              ? "Je eet precies dat, dus je gewicht blijft gelijk."
              : `Verwacht: ${change > 0 ? "+" : "−"}${fmt1(Math.abs(change))} kg per week.`}{" "}
            Dit is een schatting: kijk na 2–3 weken naar je gewicht en stel bij.
          </p>
          <div className="row" style={{ marginTop: 12 }}>
            <button
              className="btn food" disabled={!!isCurrent}
              onClick={() => {
                if (!validProfile(p)) return;
                const { kcal, protein, carbs, fat } = result;
                onSave(p, { kcal, protein, carbs, fat });
                setSaved(true);
              }}
            >
              {isCurrent ? "Dit zijn je doelen" : "Gebruik als mijn doel"}
            </button>
            {saved && <span className="small">Opgeslagen.</span>}
          </div>
        </div>
      ) : (
        <div className="msg">Vul je gewicht (30–300 kg), lengte (120–230 cm) en leeftijd (14–100) in.</div>
      )}
    </div>
  );
}
