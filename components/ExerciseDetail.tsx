"use client";

import type { CustomExerciseInfo, Workout } from "@/lib/types";
import { LIBRARY } from "@/lib/exercises";
import CustomExerciseForm from "./CustomExerciseForm";
import ConfirmDialog from "./ConfirmDialog";
import { infoFor } from "@/lib/exercises";
import { howTo } from "@/lib/howto";
import HowToSlides from "./HowToSlides";
import BodyMap, { type Sex } from "./BodyMap";
import { useState } from "react";
import { load } from "@/lib/storage";
import { exerciseRecords, exerciseSessions } from "@/lib/workouts";
import LineChart from "./LineChart";
import Sheet from "./Sheet";
import { fmt, fmt1 } from "./format";

const longDate = (iso: string) => new Date(iso).toLocaleDateString("nl-NL", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** One exercise: records, progress chart and every session. */
interface Props {
  name: string;
  history: Workout[];
  onClose: () => void;
  customExercises?: string[];
  customExerciseInfo?: Record<string, CustomExerciseInfo>;
  onEditCustom?: (old: string, name: string, info: CustomExerciseInfo) => void;
  onDeleteCustom?: (name: string) => void;
}

export default function ExerciseDetail({ name, history, onClose, customExercises, customExerciseInfo, onEditCustom, onDeleteCustom }: Props) {
  const info = infoFor(name);
  const sessions = exerciseSessions(history, name);
  const rec = exerciseRecords(sessions);
  const how = howTo(name);
  const own = info ? undefined : (customExerciseInfo ?? load().customExerciseInfo)[name];
  const isOwn = !info && (customExercises ?? load().customExercises).includes(name);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ownSteps = (own?.steps ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
  const primary = how?.primary ?? (own ? [own.muscle] : []);
  const secondary = how?.secondary ?? [];
  const [sex, setSex] = useState<Sex>(() => {
    try {
      const saved = localStorage.getItem("lifteat:bodymap");
      if (saved === "man" || saved === "vrouw") return saved;
    } catch { /* ignore */ }
    return load().profile?.sex === "vrouw" ? "vrouw" : "man";
  });
  const pickSex = (x: Sex) => {
    setSex(x);
    try { localStorage.setItem("lifteat:bodymap", x); } catch { /* ignore */ }
  };
  const avg = sessions.length ? sessions.reduce((a, x) => a + x.top, 0) / sessions.length : 0;

  return (
    <>
    <Sheet title={name} onClose={onClose}>
      <p className="mu" style={{ marginTop: 0 }}>{info ? `${info.muscle} · ${info.equipment}` : ["Eigen oefening", own?.muscle, own?.equipment].filter(Boolean).join(" · ")}</p>
      {(how || own) && (
        <>
          <div className="hero-ex">
            <div className="seg" role="radiogroup" aria-label="figuur">
              {(["man", "vrouw"] as const).map((x) => (
                <button key={x} role="radio" aria-checked={sex === x} onClick={() => pickSex(x)}>{x === "man" ? "Man" : "Vrouw"}</button>
              ))}
            </div>
            <BodyMap primary={primary} secondary={secondary} sex={sex} />
            <div className="hero-stats">
              <div><b>{avg ? fmt1(avg) : "–"}<small> kg</small></b><span>gemiddeld</span></div>
              <div><b>{rec ? fmt1(rec.heaviest.weight_kg) : "–"}<small> kg</small></b><span>zwaarste</span></div>
              <div><b>{sessions.length}<small>×</small></b><span>gedaan</span></div>
            </div>
            <div className="hero-legend">
              <span><i className="hot" /> {primary.join(", ")}</span>
              {secondary.length > 0 && <span><i className="warm" /> {secondary.join(", ")}</span>}
            </div>
          </div>
          {how ? (
            <>
              <h3 style={{ margin: "22px 0 10px" }}>Zo doe je hem</h3>
              <HowToSlides name={name} howTo={how} />
              <div className="tipbox"><b>Tip</b> {how.tip}</div>
            </>
          ) : ownSteps.length > 0 && (
            <>
              <h3 style={{ margin: "22px 0 10px" }}>Zo doe je hem</h3>
              <ol className="steps">
                {ownSteps.map((t, k) => <li key={k}><span className="stepno">STAP {k + 1}</span><span>{t}</span></li>)}
              </ol>
            </>
          )}
          <h3 style={{ margin: "22px 0 8px" }}>Jouw records</h3>
        </>
      )}
      {!rec ? (
        <div className="empty">Je hebt deze oefening nog niet gedaan. Na je eerste training zie je hier je records en voortgang.</div>
      ) : (
        <>
          <div className="stat-grid">
            <div><b>{fmt1(rec.heaviest.weight_kg)}</b><span className="mu small">kg zwaarste ({rec.heaviest.reps}×)</span></div>
            <div><b>{fmt1(rec.bestE1rm)}</b><span className="mu small">kg beste 1RM (schatting)</span></div>
            <div><b>{rec.sessions}</b><span className="mu small">{rec.sessions === 1 ? "training" : "trainingen"}</span></div>
          </div>
          <div className="stat-grid" style={{ marginTop: 12 }}>
            <div><b>{fmt1(rec.bestSetVolume.weight_kg)}×{rec.bestSetVolume.reps}</b><span className="mu small">beste set (volume)</span></div>
            <div><b>{rec.mostReps}</b><span className="mu small">meeste herhalingen</span></div>
            <div><b>{fmt(rec.bestSessionVolume)}</b><span className="mu small">kg meeste volume</span></div>
          </div>

          {sessions.length >= 2 && (
            <div style={{ marginTop: 18 }}>
              <LineChart
                ariaLabel={`voortgang ${name}`} format={(v) => fmt1(v)} margin={2.5}
                series={[
                  { points: sessions.map((s) => ({ date: s.date, value: s.top })), color: "var(--lift)", label: "zwaarste set" },
                  { points: sessions.map((s) => ({ date: s.date, value: s.est })), color: "var(--food)", label: "geschatte 1RM", dashed: true },
                ]}
              />
            </div>
          )}

          <h3 style={{ margin: "20px 0 6px" }}>Geschiedenis</h3>
          {[...sessions].reverse().map((s) => (
            <div className="hist" key={s.workoutId}>
              <div className="mu small">{longDate(s.start)}</div>
              <div className="hist-sets">
                {s.sets.map((x, i) => (
                  <span key={i} className={x.weight_kg === rec.heaviest.weight_kg ? "best" : undefined}>
                    {x.type === "failure" ? "F " : x.type === "drop" ? "D " : ""}{fmt1(x.weight_kg)} × {x.reps}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </>
      )}
      {isOwn && (onEditCustom || onDeleteCustom) && (
        <div className="own-actions">
          {onEditCustom && <button className="btn" onClick={() => setEditing(true)}>Aanpassen</button>}
          {onDeleteCustom && <button className="btn danger-outline" onClick={() => setDeleting(true)}>Verwijderen</button>}
        </div>
      )}
      {how && <p className="mu small" style={{ marginTop: 20 }}>Foto&apos;s: free-exercise-db (publiek domein).</p>}
    </Sheet>
    {editing && onEditCustom && (
      <CustomExerciseForm
        initialName={name}
        initial={own ?? { muscle: "" }}
        taken={[...LIBRARY.map((e) => e.name), ...(customExercises ?? [])].filter((x) => x !== name)}
        onClose={() => setEditing(false)}
        onSave={(n, i) => { setEditing(false); onEditCustom(name, n, i); }}
      />
    )}
    {deleting && onDeleteCustom && (
      <ConfirmDialog
        title={`${name} verwijderen?`}
        text={sessions.length
          ? `De oefening verdwijnt uit je lijst. Je ${sessions.length === 1 ? "training" : `${sessions.length} trainingen`} met deze oefening blijven staan in je geschiedenis.`
          : "De oefening verdwijnt uit je lijst."}
        confirmLabel="Verwijderen" tone="danger"
        onConfirm={() => { setDeleting(false); onDeleteCustom(name); }}
        onCancel={() => setDeleting(false)}
      />
    )}
    </>
  );
}
