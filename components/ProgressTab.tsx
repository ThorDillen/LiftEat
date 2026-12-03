import type { FoodEntry, Goals, WeightEntry, Workout } from "@/lib/types";
import { volume } from "@/lib/workouts";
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
      vol: workouts.filter((w) => dayKey(new Date(w.start_time)) === k).reduce((a, w) => a + volume(w), 0),
    };
  });
  const maxK = Math.max(goals.kcal * 1.2, ...rows.map((r) => r.kcal));
  const maxV = Math.max(1, ...rows.map((r) => r.vol));
  const logged = rows.filter((r) => r.logged);
  const trained = rows.filter((r) => r.vol > 0).length;
  const avg = logged.length ? logged.reduce((a, r) => a + r.kcal, 0) / logged.length : 0;
  const avgP = logged.length ? logged.reduce((a, r) => a + r.protein, 0) / logged.length : 0;

  const fields: [keyof Goals, string][] = [
    ["kcal", "kcal"],
    ["protein", "eiwit g"],
    ["carbs", "koolh. g"],
    ["fat", "vet g"],
  ];

  return (
    <section>
      <h2>
        {trained} {trained === 1 ? "training" : "trainingen"} deze week
        {logged.length > 0 && `, gemiddeld ${fmt(avg)} kcal per gelogde dag`}
      </h2>
      <p className="mu" style={{ marginTop: -6 }}>
        {logged.length > 0 && `Eiwit gemiddeld ${fmt(avgP)} g van ${fmt(goals.protein)} g doel. `}
        Groen is gegeten, oranje is je tilvolume.
      </p>
      <div className="card">
        <div className="week">
          {rows.map((r) => (
            <div className="weekrow" key={r.k}>
              <span>{r.label}</span>
              <div className="bars">
                <i style={{ width: `${(r.kcal / maxK) * 100}%`, background: "var(--food)", opacity: r.kcal ? 1 : 0 }} />
                <i style={{ width: `${(r.vol / maxV) * 100}%`, background: "var(--lift)", opacity: r.vol ? 1 : 0 }} />
              </div>
              <span className="small nowrap">
                {r.logged ? `${fmt(r.kcal)} kcal` : <span className="mu">geen log</span>}
                <br />
                <span className="mu">{r.vol ? `${fmt(r.vol)} kg` : "rust"}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      <NutritionWeek days={days} workouts={workouts} goals={goals} bodyKg={profile?.weightKg} />
      <div style={{ marginTop: 16 }}>
        <WeightCard weights={weights} profile={profile} goals={goals} onWeights={onWeights} onProfile={onProfile} />
      </div>
      <div style={{ marginTop: 16 }}>
        <GoalCalculator key={`${profile?.weightKg}`} profile={profile} goals={goals} onSave={onProfile} />
      </div>
      <details className="card" style={{ marginTop: 16 }}>
        <summary><b>Doelen zelf aanpassen</b></summary>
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
