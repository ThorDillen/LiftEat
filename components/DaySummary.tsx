import type { FoodEntry, Goals, Workout } from "@/lib/types";
import { minutes } from "@/lib/workouts";
import { dayLabel, shiftDay } from "@/lib/days";
import { fmt } from "./format";

interface Props {
  entries: FoodEntry[];
  goals: Goals;
  bonus: number;
  todayWorkouts: Workout[];
  active: Workout | null;
  day: string;
  today: string;
  onDay: (day: string) => void;
  /** Water drunk on this day, its goal, and a setter (all in ml). */
  water: number;
  waterGoal: number;
  onWater: (ml: number) => void;
}

export default function DaySummary({ entries, goals, bonus, todayWorkouts, active, day, today, onDay, water, waterGoal, onWater }: Props) {
  const isToday = day === today;
  const t = entries.reduce(
    (a, e) => ({ kcal: a.kcal + e.kcal, protein: a.protein + e.protein, carbs: a.carbs + e.carbs, fat: a.fat + e.fat }),
    { kcal: 0, protein: 0, carbs: 0, fat: 0 },
  );
  const budget = goals.kcal + bonus;
  const left = budget - t.kcal;
  const C = 2 * Math.PI * 84;
  const eaten = Math.min(t.kcal / budget, 1);
  const base = goals.kcal / budget;
  const carbGoal = goals.carbs + Math.round((bonus * 0.6) / 4);
  const proteinLeft = goals.protein - t.protein;

  const macros: [string, number, number, string][] = [
    ["Eiwit", t.protein, goals.protein, "--p"],
    ["Koolh.", t.carbs, carbGoal, "--c"],
    ["Vet", t.fat, goals.fat, "--f"],
  ];

  const glasses = Math.max(1, Math.round(waterGoal / 250));
  const full = Math.min(glasses, Math.floor(water / 250));

  return (
    <div className="today-stack">
      <div className="daynav">
        <button className="navbtn" aria-label="vorige dag" onClick={() => onDay(shiftDay(day, -1))}>‹</button>
        <button className="daylabel" onClick={() => onDay(today)} disabled={isToday} title={isToday ? undefined : "Terug naar vandaag"}>
          {dayLabel(day, today)}
        </button>
        <button className="navbtn" aria-label="volgende dag" disabled={isToday} onClick={() => onDay(shiftDay(day, 1))}>›</button>
      </div>
      <div className="card kcal-hero">
        <div className="ringbox">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r="84" fill="none" stroke="var(--sf2)" strokeWidth="18" />
            <circle
              cx="100" cy="100" r="84" fill="none" stroke="var(--lift)" strokeWidth="18" opacity=".35"
              strokeDasharray={`${C * (1 - base)} ${C}`} strokeDashoffset={-C * base}
            />
            <circle
              cx="100" cy="100" r="84" fill="none" stroke={left < 0 ? "var(--lift)" : "var(--food)"}
              strokeWidth="18" strokeLinecap="round" strokeDasharray={`${C * eaten} ${C}`}
            />
          </svg>
          <div className="ringtxt">
            <div className="big">{fmt(Math.abs(left))}</div>
            <div className="mu small">{left < 0 ? "kcal te veel" : "kcal over"}</div>
          </div>
        </div>
        <div className="legend">
          <div><b>{fmt(budget)}</b><span className="mu small">doel</span></div>
          <div><b style={{ color: "var(--food-ink)" }}>{fmt(t.kcal)}</b><span className="mu small">gegeten</span></div>
          <div><b style={{ color: "var(--lift-ink)" }}>+{fmt(bonus)}</b><span className="mu small">training</span></div>
        </div>
      </div>
      <div className="macgrid">
        {macros.map(([label, value, goal, color]) => (
          <div className="card mtile" key={label}>
            <span className="over">{label}</span>
            <span className="nowrap"><b>{fmt(value)}</b> <span className="mu small">/ {fmt(goal)} g</span></span>
            <div className="track"><i style={{ width: `${Math.min(100, (value / goal) * 100)}%`, background: `var(${color})` }} /></div>
          </div>
        ))}
      </div>
      <Details entries={entries} />
      <div className="card water">
        <div className="water-head">
          <b>Water</b>
          <span className="nowrap"><b className="wnum">{(water / 1000).toLocaleString("nl-NL", { maximumFractionDigits: 2 })}</b> <span className="mu small">/ {(waterGoal / 1000).toLocaleString("nl-NL", { maximumFractionDigits: 2 })} L</span></span>
        </div>
        <div className="glasses" role="img" aria-label={`${full} van ${glasses} glazen`}>
          {Array.from({ length: glasses }, (_, i) => <i key={i} className={i < full ? "on" : ""} />)}
        </div>
        <div className="water-btns">
          <button className="btn" onClick={() => onWater(water + 250)} aria-label="250 ml water erbij">+ glas 250 ml</button>
          <button className="btn" onClick={() => onWater(water + 500)} aria-label="500 ml water erbij">+ fles 500 ml</button>
          {water > 0 && <button className="btn" onClick={() => onWater(Math.max(0, water - 250))} aria-label="250 ml eraf">−</button>}
        </div>
      </div>
      <div className={`bonus${todayWorkouts.length || (active && isToday) ? " on" : ""}`}>
        <span className="bonus-ic" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20"><path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" fill="none" /></svg>
        </span>
        <div>
          {todayWorkouts.length ? (
            <>
              <b>Trainingsdag</b>
              <span>{todayWorkouts.map((w) => w.title).join(" + ")}, {fmt(todayWorkouts.reduce((a, w) => a + minutes(w), 0))} min. Je krijgt {fmt(bonus)} kcal extra, waarvan 60% als koolhydraten.</span>
            </>
          ) : active && isToday ? (
            <><b>Je bent aan het trainen</b><span>Rond je training af met Klaar, dan groeit je budget mee.</span></>
          ) : (
            <>
              <b>Rustdag</b>
              <span>{isToday ? `Je doel is ${fmt(goals.kcal)} kcal. Log je een training, dan groeit je budget mee.` : `Je doel was ${fmt(goals.kcal)} kcal.`}</span>
            </>
          )}
          {isToday && proteinLeft > 20 && t.kcal > 0 && <span> Nog {fmt(proteinLeft)} g eiwit te gaan.</span>}
        </div>
      </div>
    </div>
  );
}

/** Fiber, sugar and salt for the day, as far as the logged products tell. */
function Details({ entries }: { entries: FoodEntry[] }) {
  if (!entries.length) return null;
  const sum = (k: "fiber" | "sugar" | "salt") => entries.reduce((a, e) => a + (e[k] ?? 0), 0);
  const known = entries.filter((e) => e.fiber !== undefined || e.sugar !== undefined || e.salt !== undefined).length;
  const rows: [string, number, number, string, string][] = [
    ["Vezels", sum("fiber"), 30, "g", "doel ± 30 g"],
    ["Suikers", sum("sugar"), 50, "g", "liefst minder dan 50 g"],
    ["Zout", sum("salt"), 6, "g", "max 6 g"],
  ];
  return (
    <details className="daydetails">
      <summary className="mu small">Vezels, suiker en zout</summary>
      {rows.map(([label, v, goal, unit, hint]) => (
        <div className="mac" key={label} title={hint}>
          <span>{label}</span>
          <div className="track">
            <i style={{ width: `${Math.min(100, (v / goal) * 100)}%`, background: label === "Vezels" ? "var(--food)" : v > goal ? "var(--lift)" : "var(--mu)" }} />
          </div>
          <span className="nowrap"><b>{label === "Zout" ? (Math.round(v * 10) / 10).toLocaleString("nl-NL") : fmt(v)}</b> / {goal} {unit}</span>
        </div>
      ))}
      <p className="mu small" style={{ margin: "8px 0 0" }}>
        {known === entries.length ? "Van alle producten bekend." : `Bekend van ${known} van de ${entries.length} producten; bij de rest staan deze waarden er niet bij.`}
      </p>
    </details>
  );
}
