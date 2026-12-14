import type { FoodEntry, Goals, WeightEntry, Workout } from "@/lib/types";
import { burned, volume } from "@/lib/workouts";
import { dayKey } from "@/lib/storage";
import type { Profile } from "@/lib/calc";
import GoalCalculator from "./GoalCalculator";
import WeightCard from "./WeightCard";
import NutritionWeek from "./NutritionWeek";
import { fmt } from "./format";

interface Props {
  days: Record<string, FoodEntry[]>;
  workouts: Workout[];
  goals: Goals;
  profile: Partial<Profile> | null;
  onGoals: (g: Goals) => void;
  onProfile: (p: Profile, g: Goals) => void;
  weights: WeightEntry[];
  onWeights: (w: WeightEntry[]) => void;
}

export default function ProgressTab({ days, workouts, goals, profile, onGoals, onProfile, weights, onWeights }: Props) {
  const rows = [...Array(7)].map((_, i) => {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - (6 - i));
    const k = dayKey(d);
    const items = days[k] ?? [];
    return {
      k,
      label: d.toLocaleDateString("nl-NL", { weekday: "short" }),
      kcal: items.reduce((a, e) => a + e.kcal, 0),
      protein: items.reduce((a, e) => a + e.protein, 0),
      logged: items.length > 0,
      bonus: workouts.filter((w) => dayKey(new Date(w.start_time)) === k).reduce((a, w) => a + burned(w, profile?.weightKg), 0),
      vol: workouts.filter((w) => dayKey(new Date(w.start_time)) === k).reduce((a, w) => a + volume(w), 0),
    };
  });
  const logged = rows.filter((r) => r.logged);
  const trained = rows.filter((r) => r.vol > 0).length;
  const avg = logged.length ? logged.reduce((a, r) => a + r.kcal, 0) / logged.length : 0;
  const avgP = logged.length ? logged.reduce((a, r) => a + r.protein, 0) / logged.length : 0;
  const top = Math.max(goals.kcal * 1.25, ...rows.map((r) => Math.max(r.kcal, goals.kcal + r.bonus)));
  const sortedW = [...weights].sort((x, y) => x.date.localeCompare(y.date));
  const lastW = sortedW.at(-1);
  const weekAgo = sortedW.filter((w) => w.date <= rows[0].k).at(-1);
  const dW = lastW && weekAgo && lastW !== weekAgo ? lastW.kg - weekAgo.kg : null;
  const nl1 = (n: number) => n.toLocaleString("nl-NL", { maximumFractionDigits: 1 });

  const fields: [keyof Goals, string][] = [
    ["kcal", "kcal"],
    ["protein", "eiwit g"],
    ["carbs", "koolh. g"],
    ["fat", "vet g"],
  ];

  return (
    <section>
      <p className="over">Laatste 7 dagen</p>
      <div className="tiles">
        <div className="card tile"><span className="over"><i style={{ background: "var(--lift)" }} />Trainingen</span><b>{trained}</b><span className="mu small">{fmt(rows.reduce((a, r) => a + r.vol, 0))} kg getild</span></div>
        <div className="card tile"><span className="over"><i style={{ background: "var(--food)" }} />Gem. kcal</span><b>{logged.length ? fmt(avg) : "–"}</b><span className="mu small">doel {fmt(goals.kcal)}</span></div>
        <div className="card tile"><span className="over"><i style={{ background: "var(--p)" }} />Eiwit</span><b>{logged.length ? `${fmt(avgP)} g` : "–"}</b><span className="mu small">doel {fmt(goals.protein)} g</span></div>
        <div className="card tile"><span className="over"><i style={{ background: "var(--w)" }} />Gewicht</span><b>{lastW ? `${nl1(lastW.kg)} kg` : "–"}</b>
          <span className={`small ${dW != null && dW < 0 ? "volt" : "mu"}`}>{dW != null ? `${dW > 0 ? "+" : dW < 0 ? "−" : "±"}${nl1(Math.abs(dW))} kg deze week` : lastW ? "laatste meting" : "nog niet gewogen"}</span></div>
      </div>
      <div className="card kchart">
        <div className="kchart-head"><h2>Calorieën per dag</h2><span className="mu small">doel {fmt(goals.kcal)}</span></div>
        <div className="kbars" role="img" aria-label={`calorieën per dag: ${rows.map((r) => `${r.label} ${fmt(r.kcal)}`).join(", ")}`}>
          <span className="kgoal" style={{ bottom: `calc(22px + (100% - 22px) * ${(goals.kcal / top).toFixed(4)})` }} />
          {rows.map((r, i) => (
            <div className="kcol" key={r.k}>
              <div className="kstack">
                {r.bonus > 0 && <i className="kb-lift" style={{ height: `${(r.bonus / top) * 100}%` }} />}
                <i className={r.logged ? "kb-food" : "kb-none"} style={{ height: r.logged ? `${(r.kcal / top) * 100}%` : "6px" }} title={`${fmt(r.kcal)} kcal`} />
              </div>
              <span className={i === 6 ? "" : "mu"}>{r.label.slice(0, 2)}</span>
            </div>
          ))}
        </div>
        <div className="klegend mu small"><span><i style={{ background: "var(--food)" }} />gegeten</span><span><i style={{ background: "var(--lift)" }} />training erbij</span><span><i className="dash" />doel</span></div>
      </div>
      <NutritionWeek days={days} workouts={workouts} goals={goals} bodyKg={profile?.weightKg} />
      <div style={{ marginTop: 16 }}>
        <WeightCard weights={weights} profile={profile} goals={goals} onWeights={onWeights} onProfile={onProfile} />
      </div>
      <details className="card fold" style={{ marginTop: 16 }}>
        <summary><b>Dagelijkse calorieën berekenen</b><span className="mu small">{fmt(goals.kcal)} kcal</span></summary>
        <GoalCalculator key={`${profile?.weightKg}`} profile={profile} goals={goals} onSave={onProfile} bare />
      </details>
      <details className="card fold" style={{ marginTop: 10 }}>
        <summary><b>Doelen zelf aanpassen</b><span className="mu small">{fmt(goals.protein)}E {fmt(goals.carbs)}K {fmt(goals.fat)}V</span></summary>
        <div className="row" style={{ marginTop: 10 }}>
          {fields.map(([k, label]) => (
            <label className="row" style={{ gap: 6 }} key={k}>
              <input
                key={`${k}-${goals[k]}`} type="number" min={1} style={{ width: 90 }} defaultValue={goals[k]}
                onBlur={(e) => onGoals({ ...goals, [k]: Math.max(1, +e.target.value || 1) })}
              />
              <span className="mu small">{label}</span>
            </label>
          ))}
        </div>
      </details>
    </section>
  );
}
