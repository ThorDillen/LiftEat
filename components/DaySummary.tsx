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
}

export default function DaySummary({ entries, goals, bonus, todayWorkouts, active, day, today, onDay }: Props) {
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

  return (
    <div className="card">
      <div className="daynav">
        <button className="navbtn" aria-label="vorige dag" onClick={() => onDay(shiftDay(day, -1))}>‹</button>
        <button className="daylabel" onClick={() => onDay(today)} disabled={isToday} title={isToday ? undefined : "Terug naar vandaag"}>
          {dayLabel(day, today)}
        </button>
        <button className="navbtn" aria-label="volgende dag" disabled={isToday} onClick={() => onDay(shiftDay(day, 1))}>›</button>
      </div>
      <div className="ringbox">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="84" fill="none" stroke="var(--ln)" strokeWidth="18" />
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
        <div><b style={{ color: "var(--food)" }}>{fmt(t.kcal)}</b><span className="mu small">gegeten</span></div>
        <div><b style={{ color: "var(--lift)" }}>{fmt(bonus)}</b><span className="mu small">training</span></div>
      </div>
      {macros.map(([label, value, goal, color]) => (
        <div className="mac" key={label}>
          <span>{label}</span>
          <div className="track">
            <i style={{ width: `${Math.min(100, (value / goal) * 100)}%`, background: `var(${color})` }} />
          </div>
          <span className="nowrap"><b>{fmt(value)}</b> / {fmt(goal)} g</span>
        </div>
      ))}
      <div className="bonus">
        {todayWorkouts.length ? (
          <>
            <b>Trainingsdag:</b> {todayWorkouts.map((w) => w.title).join(" + ")},{" "}
            {fmt(todayWorkouts.reduce((a, w) => a + minutes(w), 0))} min. Je krijgt {fmt(bonus)} kcal extra, waarvan
            60% als koolhydraten.
          </>
        ) : active && isToday ? (
          <>Je bent aan het trainen. Rond je training af met Klaar, dan groeit je budget mee.</>
        ) : (
          isToday
            ? <>Rustdag: je doel is {fmt(goals.kcal)} kcal. Log je vandaag een training, dan groeit je budget mee.</>
            : <>Rustdag: je doel was {fmt(goals.kcal)} kcal.</>
        )}
        {isToday && proteinLeft > 20 && t.kcal > 0 && <> Nog {fmt(proteinLeft)} g eiwit te gaan.</>}
      </div>
    </div>
  );
}
