"use client";

import { useState } from "react";
import type { Goals, WeightEntry } from "@/lib/types";
import { KG_PER_LB, calculate, validProfile, type Profile } from "@/lib/calc";
import { dayKey } from "@/lib/storage";
import { fmt, fmt1 } from "./format";

interface Props {
  weights: WeightEntry[];
  profile: Partial<Profile> | null;
  goals: Goals;
  onWeights: (w: WeightEntry[]) => void;
  /** Called when a new weight changes the calculated daily goal. */
  onProfile: (p: Profile, g: Goals) => void;
}

const parse = (t: string) => {
  const v = parseFloat(t.replace(",", "."));
  return Number.isFinite(v) ? v : undefined;
};
const shortDate = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("nl-NL", { day: "numeric", month: "short" });

export default function WeightCard({ weights, profile, goals, onWeights, onProfile }: Props) {
  const lbs = profile?.weightUnit === "lbs";
  const f = lbs ? KG_PER_LB : 1;
  const unit = lbs ? "lbs" : "kg";
  const show = (kg: number) => fmt1(kg / f);

  const today = dayKey(new Date());
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const todays = sorted.find((w) => w.date === today);
  const [text, setText] = useState(todays ? String(Math.round((todays.kg / f) * 10) / 10) : "");
  const [msg, setMsg] = useState("");

  const value = parse(text);
  const kg = value === undefined ? undefined : value * f;
  const ok = kg !== undefined && kg >= 30 && kg <= 300;

  const saveWeight = () => {
    if (!ok || kg === undefined) return;
    const next = [...weights.filter((w) => w.date !== today), { date: today, kg: Math.round(kg * 10) / 10 }];
    onWeights(next);
    // Keep the daily goal in line with the body weight (only when it really changed).
    if (profile && validProfile(profile) && Math.abs(kg - profile.weightKg) >= 0.5) {
      const p = { ...profile, weightKg: kg };
      const g = calculate(p).restDay;
      onProfile(p, g);
      setMsg(g.kcal !== goals.kcal ? `Opgeslagen. Je dagdoel is aangepast van ${fmt(goals.kcal)} naar ${fmt(g.kcal)} kcal.` : "Opgeslagen.");
    } else {
      setMsg("Opgeslagen.");
    }
  };

  // Chart: the last 90 days of weigh-ins.
  const from = new Date();
  from.setDate(from.getDate() - 90);
  const pts = sorted.filter((w) => w.date >= dayKey(from));
  const W = 600, H = 160, pad = 8;
  const t0 = pts.length ? new Date(`${pts[0].date}T12:00:00`).getTime() : 0;
  const t1 = pts.length ? new Date(`${pts[pts.length - 1].date}T12:00:00`).getTime() : 1;
  const lo = Math.min(...pts.map((p) => p.kg)) - 0.5;
  const hi = Math.max(...pts.map((p) => p.kg)) + 0.5;
  const x = (d: string) => pad + ((new Date(`${d}T12:00:00`).getTime() - t0) / Math.max(1, t1 - t0)) * (W - pad * 2);
  const y = (v: number) => pad + (1 - (v - lo) / Math.max(0.1, hi - lo)) * (H - pad * 2);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(" ");

  // Trend over the last 4 weeks, in kg per week.
  const recent = sorted.filter((w) => {
    const d = new Date();
    d.setDate(d.getDate() - 28);
    return w.date >= dayKey(d);
  });
  const weeks =
    recent.length >= 2
      ? (new Date(`${recent[recent.length - 1].date}T12:00:00`).getTime() - new Date(`${recent[0].date}T12:00:00`).getTime()) / (7 * 864e5)
      : 0;
  const trend = weeks >= 1 ? (recent[recent.length - 1].kg - recent[0].kg) / weeks : null;
  const aim = profile?.aim;
  const advice =
    trend === null ? null
      : aim === "bulken" ? (trend < 0.05 ? "Je komt nauwelijks aan: eet wat meer, bijvoorbeeld 150 kcal per dag." : trend > 0.5 ? "Je komt snel aan: overweeg wat minder te eten." : "Mooi tempo voor een bulk.")
      : aim === "cutten" || aim === "vet" ? (trend > -0.1 ? "Je valt nauwelijks af: eet wat minder, bijvoorbeeld 150 kcal per dag." : trend < -1 ? "Je valt erg snel af: eet wat meer om spier te behouden." : "Mooi tempo om af te vallen.")
      : Math.abs(trend) > 0.3 ? "Je gewicht verandert: pas je doel aan als je gelijk wilt blijven." : "Je gewicht is stabiel.";

  return (
    <div className="card">
      <h2>Gewicht</h2>
      <form className="row" onSubmit={(e) => { e.preventDefault(); saveWeight(); }}>
        <input
          inputMode="decimal" value={text} aria-label={`gewicht vandaag in ${unit}`} placeholder={lbs ? "176" : "80"}
          style={{ width: 100 }} onChange={(e) => { setText(e.target.value); setMsg(""); }}
        />
        <span className="mu">{unit}</span>
        <button className="btn food" disabled={!ok}>{todays ? "Bijwerken" : "Opslaan"}</button>
        <span className="mu small">Weeg jezelf het liefst &rsquo;s ochtends, op dezelfde manier.</span>
      </form>
      {msg && <div className="msg">{msg}</div>}

      {pts.length >= 2 ? (
        <div className="wchart">
          <div className="wchart-y mu small"><span>{show(hi - 0.5)}</span><span>{show(lo + 0.5)}</span></div>
          <div className="wchart-plot">
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-label="gewicht over tijd">
              <path d={path} fill="none" stroke="var(--food)" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </svg>
            {pts.map((p) => (
              <i key={p.date} className="wdot" style={{ left: `${(x(p.date) / W) * 100}%`, top: `${(y(p.kg) / H) * 100}%` }} title={`${shortDate(p.date)}: ${show(p.kg)} ${unit}`} />
            ))}
            <div className="wchart-x mu small"><span>{shortDate(pts[0].date)}</span><span>{shortDate(pts[pts.length - 1].date)}</span></div>
          </div>
        </div>
      ) : (
        <p className="mu small" style={{ marginBottom: 0 }}>Log je gewicht een paar keer per week; vanaf twee metingen zie je hier je lijn.</p>
      )}

      {trend !== null && (
        <p style={{ marginBottom: 0 }}>
          <b>{trend > 0 ? "+" : trend < 0 ? "−" : ""}{show(Math.abs(trend))} {unit}</b> per week{" "}
          <span className="mu">over de laatste {Math.round(weeks)} weken.</span> {advice}
        </p>
      )}

      {sorted.length > 0 && (
        <details style={{ marginTop: 10 }}>
          <summary className="mu small">Alle metingen ({sorted.length})</summary>
          <div className="wlist">
            {[...sorted].reverse().map((w) => (
              <div className="item" key={w.date}>
                <span>{shortDate(w.date)}</span>
                <b className="nowrap">{show(w.kg)} {unit}</b>
                <button className="link" aria-label={`verwijder ${shortDate(w.date)}`} onClick={() => onWeights(weights.filter((x) => x.date !== w.date))}>✕</button>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
