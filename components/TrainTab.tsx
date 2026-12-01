import type { HevyWorkout } from "@/lib/types";
import { burned, minutes, personalRecords, volume, workingSets } from "@/lib/hevy";
import { dayKey } from "@/lib/storage";
import type { HevyState } from "./LiftEat";
import { fmt, fmt1 } from "./format";

interface Props {
  workouts: HevyWorkout[];
  state: HevyState;
  onRefresh: () => void;
  today: string;
}

export default function TrainTab({ workouts, state, onRefresh, today }: Props) {
  const prs = personalRecords(workouts);
  return (
    <section>
      <div className="woh" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Je trainingen uit Hevy</h2>
        <button className="link" onClick={onRefresh}>Vernieuwen</button>
      </div>
      {state.status === "loading" && <div className="msg">Trainingen laden…</div>}
      {state.status === "error" && <div className="msg">{state.message}</div>}
      {state.status === "ok" && workouts.length === 0 && <div className="empty">Nog geen trainingen in Hevy.</div>}
      {workouts.map((w) => {
        const start = new Date(w.start_time);
        const isToday = dayKey(start) === today;
        return (
          <div className={`wo${isToday ? " today" : ""}`} key={w.id}>
            <div className="woh">
              <b>{w.title || "Training"}</b>
              <span className="mu small">
                {isToday ? "Vandaag" : start.toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short" })}
                {" · "}
                {start.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
            <div className="stats">
              <span><b>{fmt(minutes(w))}</b> min</span>
              <span><b>{workingSets(w).length}</b> sets</span>
              <span><b>{fmt(volume(w))}</b> kg volume</span>
              <span>≈ <b>{fmt(burned(w))}</b> kcal</span>
            </div>
            <div className="exl">
              {w.exercises.map((e, i) => {
                const sets = e.sets.filter((s) => s.type !== "warmup");
                const top = sets.reduce<(typeof sets)[number] | undefined>(
                  (b, s) => ((s.weight_kg ?? 0) > (b?.weight_kg ?? 0) ? s : b), sets[0]);
                return (
                  <div className="exrow" key={i}>
                    <span>
                      {e.title}
                      {prs.has(`${w.id}|${e.title}`) && <span className="pr">PR</span>}
                    </span>
                    <span className="nowrap num">
                      {sets.length}× {top ? `${top.weight_kg ? `${fmt1(top.weight_kg)} kg × ` : ""}${top.reps ?? ""}` : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </section>
  );
}
