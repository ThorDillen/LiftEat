import type { FoodEntry, Goals, Workout } from "@/lib/types";
import { dayKey } from "@/lib/storage";
import { burned } from "@/lib/workouts";
import { fmt } from "./format";

interface Props {
  days: Record<string, FoodEntry[]>;
  workouts: Workout[];
  goals: Goals;
  bodyKg?: number;
}

/** The last 7 days of eating against the goals: averages and goal days. */
export default function NutritionWeek({ days, workouts, goals, bodyKg }: Props) {
  const rows = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const k = dayKey(d);
    const items = days[k] ?? [];
    const sum = (f: (e: FoodEntry) => number) => items.reduce((a, e) => a + f(e), 0);
    const bonus = workouts.filter((w) => dayKey(new Date(w.start_time)) === k).reduce((a, w) => a + burned(w, bodyKg), 0);
    const target = goals.kcal + bonus;
    const kcal = sum((e) => e.kcal);
    const protein = sum((e) => e.protein);
    return {
      k, label: d.toLocaleDateString("nl-NL", { weekday: "narrow" }), logged: items.length > 0,
      kcal, protein, fiber: sum((e) => e.fiber ?? 0), target,
      proteinOk: protein >= goals.protein * 0.9,
      kcalOk: Math.abs(kcal - target) <= target * 0.1,
    };
  });
  const logged = rows.filter((r) => r.logged);
  if (!logged.length) {
    return (
      <div className="card" style={{ marginTop: 16 }}>
        <h2>Voeding deze week</h2>
        <p className="mu" style={{ margin: 0 }}>Log een paar dagen je eten, dan zie je hier je gemiddelden en doeldagen.</p>
      </div>
    );
  }
  const avg = (f: (r: (typeof rows)[number]) => number) => logged.reduce((a, r) => a + f(r), 0) / logged.length;
  const proteinDays = logged.filter((r) => r.proteinOk).length;
  const kcalDays = logged.filter((r) => r.kcalOk).length;

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h2>Voeding deze week</h2>
      <div className="stat-grid">
        <div><b>{fmt(avg((r) => r.kcal))}</b><span className="mu small">kcal gemiddeld</span></div>
        <div><b>{fmt(avg((r) => r.protein))}</b><span className="mu small">g eiwit gemiddeld (doel {goals.protein})</span></div>
        <div><b>{fmt(avg((r) => r.fiber))}</b><span className="mu small">g vezels gemiddeld (doel 30)</span></div>
      </div>
      <div className="goaldays">
        <div className="goalrow">
          <span>Eiwitdoel</span>
          <span className="dots">{rows.map((r) => <i key={r.k} className={!r.logged ? "none" : r.proteinOk ? "ok" : "miss"} title={r.k}>{r.label}</i>)}</span>
          <b className="nowrap">{proteinDays}/{logged.length}</b>
        </div>
        <div className="goalrow">
          <span>Calorieën ±10%</span>
          <span className="dots">{rows.map((r) => <i key={r.k} className={!r.logged ? "none" : r.kcalOk ? "ok" : "miss"} title={r.k}>{r.label}</i>)}</span>
          <b className="nowrap">{kcalDays}/{logged.length}</b>
        </div>
      </div>
      <p className="mu small" style={{ marginBottom: 0 }}>
        Over {logged.length} {logged.length === 1 ? "gelogde dag" : "gelogde dagen"}. Op trainingsdagen telt je hogere doel mee. Grijs = niet gelogd.
      </p>
    </div>
  );
}
