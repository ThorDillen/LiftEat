import type { WorkoutSummary } from "@/lib/workouts";
import { fmt, fmt1 } from "./format";

/** Shown right after finishing a workout. */
export default function WorkoutSummaryCard({ summary, onClose }: { summary: WorkoutSummary; onClose: () => void }) {
  const { workout, records } = summary;
  return (
    <div className="card summary">
      <div className="mu small">Training opgeslagen</div>
      <h2 style={{ margin: "2px 0 12px", fontSize: 26 }}>{workout.title}</h2>
      <div className="stat-grid four">
        <div><b>{summary.minutes}</b><span className="mu small">minuten</span></div>
        <div><b>{summary.sets}</b><span className="mu small">sets</span></div>
        <div><b>{fmt(summary.volume)}</b><span className="mu small">kg volume</span></div>
        <div><b>{fmt(summary.kcal)}</b><span className="mu small">kcal extra</span></div>
      </div>
      {records.length > 0 ? (
        <div className="records">
          <b>{records.length === 1 ? "Nieuw record" : `${records.length} nieuwe records`}</b>
          {records.map((r) => (
            <div className="record" key={r.title}>
              <span className="pr">PR</span>
              <span>{r.title}</span>
              <span className="nowrap"><b>{fmt1(r.weight)} kg × {r.reps}</b> <span className="mu small">(was {fmt1(r.previous)})</span></span>
            </div>
          ))}
        </div>
      ) : (
        <p className="mu" style={{ marginBottom: 0 }}>Geen nieuwe records deze keer. Volgende keer helpen de tips je verder.</p>
      )}
      <p className="mu small">Je caloriebudget van vandaag is verhoogd met {fmt(summary.kcal)} kcal.</p>
      <button className="btn food" style={{ width: "100%", justifyContent: "center" }} onClick={onClose}>Sluiten</button>
    </div>
  );
}
