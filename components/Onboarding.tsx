"use client";

import { useState } from "react";
import type { Goals } from "@/lib/types";
import {
  AIMS, CM_PER_INCH, GYM_DAYS, GYM_DAYS_ORDER, KG_PER_LB, calculate, validProfile, weeklyChangeKg,
  type Aim, type HeightUnit, type Profile, type WeightUnit,
} from "@/lib/calc";
import { fmt, fmt1 } from "./format";

interface Props {
  initial: Partial<Profile> | null;
  onDone: (profile: Profile, goals: Goals) => void;
}

const parse = (t: string) => {
  const v = parseFloat(t.replace(",", "."));
  return Number.isFinite(v) ? v : undefined;
};
const show = (metric: number | undefined, factor: number) =>
  metric === undefined ? "" : String(Math.round((metric / factor) * 10) / 10);

const STEPS = ["sex", "age", "height", "weight", "gym", "aim", "result"] as const;
type Step = (typeof STEPS)[number];

/** Questions after creating an account, one per screen, ending with the daily goal. */
export default function Onboarding({ initial, onDone }: Props) {
  const [p, setP] = useState<Partial<Profile>>({ weightUnit: "kg", heightUnit: "cm", ...initial });
  const [i, setI] = useState(0);
  const step: Step = STEPS[i];
  const wf = p.weightUnit === "lbs" ? KG_PER_LB : 1;
  const hf = p.heightUnit === "inch" ? CM_PER_INCH : 1;
  const [wText, setWText] = useState(show(p.weightKg, wf));
  const [hText, setHText] = useState(show(p.heightCm, hf));
  const [ageText, setAgeText] = useState(p.age ? String(p.age) : "");
  const set = (patch: Partial<Profile>) => setP((cur) => ({ ...cur, ...patch }));

  const valid: Record<Step, boolean> = {
    sex: !!p.sex,
    age: (p.age ?? 0) >= 14 && (p.age ?? 0) <= 100,
    height: (p.heightCm ?? 0) >= 120 && (p.heightCm ?? 0) <= 230,
    weight: (p.weightKg ?? 0) >= 30 && (p.weightKg ?? 0) <= 300,
    gym: !!p.gymDays,
    aim: !!p.aim,
    result: validProfile(p),
  };
  const next = () => valid[step] && setI((n) => Math.min(n + 1, STEPS.length - 1));
  /** Choice questions move on by themselves. */
  const choose = (patch: Partial<Profile>) => {
    set(patch);
    setTimeout(() => setI((n) => Math.min(n + 1, STEPS.length - 1)), 180);
  };

  const result = validProfile(p) ? calculate(p) : null;
  const change = validProfile(p) ? weeklyChangeKg(p) : 0;

  const unitToggle = <T extends string>(value: T, options: T[], onChange: (v: T) => void, label: string) => (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" role="radio" aria-checked={value === o} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );

  return (
    <div className="auth">
      <form className="auth-box onboard" onSubmit={(e) => { e.preventDefault(); next(); }}>
        <div className="progress" aria-hidden="true"><i style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
        <div className="mu small">Stap {i + 1} van {STEPS.length}</div>

        {step === "sex" && (
          <>
            <h1>Ben je een man of een vrouw?</h1>
            <p className="mu">Dat maakt uit voor je energieverbruik.</p>
            <div className="choices">
              {(["man", "vrouw"] as const).map((s) => (
                <button key={s} type="button" className="option big-option" aria-pressed={p.sex === s} onClick={() => choose({ sex: s })}>
                  <b>{s === "man" ? "Man" : "Vrouw"}</b>
                </button>
              ))}
            </div>
          </>
        )}

        {step === "age" && (
          <>
            <h1>Hoe oud ben je?</h1>
            <div className="big-input">
              <input
                autoFocus inputMode="numeric" value={ageText} aria-label="leeftijd" placeholder="25"
                onChange={(e) => { setAgeText(e.target.value); const v = parse(e.target.value); set({ age: v === undefined ? undefined : Math.round(v) }); }}
              />
              <span className="mu">jaar</span>
            </div>
          </>
        )}

        {step === "height" && (
          <>
            <h1>Hoe lang ben je?</h1>
            <div className="big-input">
              <input
                autoFocus inputMode="decimal" value={hText} aria-label={`lengte in ${p.heightUnit}`} placeholder={p.heightUnit === "inch" ? "70" : "180"}
                onChange={(e) => { setHText(e.target.value); const v = parse(e.target.value); set({ heightCm: v === undefined ? undefined : v * hf }); }}
              />
              {unitToggle<HeightUnit>(p.heightUnit ?? "cm", ["cm", "inch"], (u) => { set({ heightUnit: u }); setHText(show(p.heightCm, u === "inch" ? CM_PER_INCH : 1)); }, "eenheid lengte")}
            </div>
          </>
        )}

        {step === "weight" && (
          <>
            <h1>Hoeveel weeg je?</h1>
            <div className="big-input">
              <input
                autoFocus inputMode="decimal" value={wText} aria-label={`gewicht in ${p.weightUnit}`} placeholder={p.weightUnit === "lbs" ? "176" : "80"}
                onChange={(e) => { setWText(e.target.value); const v = parse(e.target.value); set({ weightKg: v === undefined ? undefined : v * wf }); }}
              />
              {unitToggle<WeightUnit>(p.weightUnit ?? "kg", ["kg", "lbs"], (u) => { set({ weightUnit: u }); setWText(show(p.weightKg, u === "lbs" ? KG_PER_LB : 1)); }, "eenheid gewicht")}
            </div>
          </>
        )}

        {step === "gym" && (
          <>
            <h1>Hoe vaak per week ga je naar de gym?</h1>
            <div className="choices five">
              {GYM_DAYS_ORDER.map((g) => (
                <button key={g} type="button" className="option big-option" aria-pressed={p.gymDays === g} onClick={() => choose({ gymDays: g })}>
                  <b>{GYM_DAYS[g].label}</b>
                </button>
              ))}
            </div>
          </>
        )}

        {step === "aim" && (
          <>
            <h1>Wat is je doel?</h1>
            <div className="choices">
              {(Object.keys(AIMS) as Aim[]).map((a) => (
                <button key={a} type="button" className="option" aria-pressed={p.aim === a} onClick={() => choose({ aim: a })}>
                  <b>{AIMS[a].label}</b>
                  <span className="mu small">{AIMS[a].hint}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === "result" && result && (
          <>
            <h1>Je dagdoel</h1>
            <div className="calc-result" style={{ marginTop: 8 }}>
              <div className="calc-big"><b>{fmt(result.average.kcal)}</b> kcal per dag gemiddeld</div>
              <div className="calc-macros">
                <span><b>{result.average.protein} g</b> eiwit</span>
                <span><b>{result.average.carbs} g</b> koolhydraten</span>
                <span><b>{result.average.fat} g</b> vet</span>
              </div>
              {p.gymDays !== "0" && (
                <div className="calc-split">
                  <span>Rustdag <b>{fmt(result.restDay.kcal)} kcal</b></span>
                  <span>Trainingsdag ± <b>{fmt(result.trainingDayKcal)} kcal</b></span>
                </div>
              )}
              <p className="mu small" style={{ margin: "8px 0 0" }}>
                {change === 0 ? "Zo blijft je gewicht gelijk." : `Verwacht: ${change > 0 ? "+" : "−"}${fmt1(Math.abs(change))} kg per week.`}{" "}
                Je kunt dit later aanpassen onder Voortgang.
              </p>
            </div>
          </>
        )}

        <div className="row onboard-nav">
          {i > 0 && <button type="button" className="btn" onClick={() => setI(i - 1)}>Terug</button>}
          {step === "result" ? (
            <button
              type="button" className="btn food grow"
              onClick={() => { if (validProfile(p) && result) onDone(p, result.restDay); }}
            >
              Start met Lift &amp; Eet
            </button>
          ) : (
            ["age", "height", "weight"].includes(step) && (
              <button className="btn food grow" disabled={!valid[step]}>Volgende</button>
            )
          )}
        </div>
        {["age", "height", "weight"].includes(step) && !valid[step] && (step === "age" ? ageText : step === "height" ? hText : wText) && (
          <p className="mu small">
            {step === "age" ? "Tussen 14 en 100 jaar." : step === "height" ? "Tussen 120 en 230 cm (47–90 inch)." : "Tussen 30 en 300 kg (66–660 lbs)."}
          </p>
        )}
      </form>
    </div>
  );
}
