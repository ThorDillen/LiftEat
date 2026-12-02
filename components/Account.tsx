"use client";

import { useEffect, useRef, useState } from "react";
import { getTheme, setTheme, type Theme } from "@/lib/theme";
import type { FoodEntry, Goals, Workout } from "@/lib/types";
import { AIMS, CM_PER_INCH, GYM_DAYS, KG_PER_LB, validProfile, type Profile } from "@/lib/calc";
import { exportBackup, parseBackup, type AppData } from "@/lib/storage";
import AccountSync, { type SignedInUser } from "./AccountSync";
import Reminders from "./Reminders";
import type { SyncStatus } from "@/lib/sync";
import { fmt, fmt1 } from "./format";

interface Props {
  name: string;
  profile: Partial<Profile> | null;
  goals: Goals;
  days: Record<string, FoodEntry[]>;
  workouts: Workout[];
  onName: (name: string) => void;
  onEditProfile: () => void;
  onRestore: (data: AppData) => void;
  onClear: () => void;
  user: SignedInUser | null;
  syncStatus: SyncStatus | null;
}

export default function Account({ name, profile, goals, days, workouts, onName, onEditProfile, onRestore, onClear, user, syncStatus }: Props) {
  const [draft, setDraft] = useState(name);
  const [msg, setMsg] = useState("");
  const [pending, setPending] = useState<AppData | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [theme, setThemeState] = useState<Theme>("dark");
  useEffect(() => setThemeState(getTheme()), []);

  const loggedDays = Object.values(days).filter((d) => d.length).length;
  const firstDate = [...Object.keys(days).filter((k) => days[k].length), ...workouts.map((w) => w.start_time.slice(0, 10))].sort()[0];
  const volume = workouts.reduce(
    (a, w) => a + w.exercises.reduce((b, e) => b + e.sets.filter((s) => s.done && s.type !== "warmup").reduce((c, s) => c + s.weight_kg * s.reps, 0), 0),
    0,
  );

  const download = () => {
    const blob = new Blob([exportBackup()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `lifteat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Back-up gedownload. Bewaar het bestand goed, bijvoorbeeld in je cloud of mail.");
  };

  const pick = async (f: File | undefined) => {
    if (!f) return;
    const data = parseBackup(await f.text());
    if (file.current) file.current.value = "";
    if (!data) {
      setMsg("Dit is geen geldige Lift & Eet-back-up.");
      return;
    }
    setPending(data);
    setMsg("");
  };

  const p = profile && validProfile(profile) ? profile : null;
  const weight = p && (p.weightUnit === "lbs" ? `${fmt1(p.weightKg / KG_PER_LB)} lbs` : `${fmt1(p.weightKg)} kg`);
  const height = p && (p.heightUnit === "inch" ? `${fmt1(p.heightCm / CM_PER_INCH)} inch` : `${fmt(p.heightCm)} cm`);

  return (
    <section className="account">
      <div className="card acc-head">
        <div className="avatar big-avatar" aria-hidden="true">{(name || "?").trim().charAt(0).toUpperCase() || "?"}</div>
        <form
          className="field" style={{ flex: 1 }}
          onSubmit={(e) => { e.preventDefault(); onName(draft.trim()); setMsg("Naam opgeslagen."); }}
        >
          <span>Je naam</span>
          <span className="row">
            <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Hoe heet je?" maxLength={40} style={{ flex: 1, minWidth: 140 }} />
            <button className="btn" disabled={draft.trim() === name}>Opslaan</button>
          </span>
        </form>
      </div>

      {msg && <div className="msg">{msg}</div>}

      <div className="card">
        <div className="woh"><h2 style={{ margin: 0 }}>Je gegevens en doel</h2><button className="link" onClick={onEditProfile}>Aanpassen</button></div>
        {p ? (
          <dl className="facts">
            <div><dt>Gewicht</dt><dd>{weight}</dd></div>
            <div><dt>Lengte</dt><dd>{height}</dd></div>
            <div><dt>Leeftijd</dt><dd>{p.age} jaar</dd></div>
            <div><dt>Gym</dt><dd>{GYM_DAYS[p.gymDays].label} per week</dd></div>
            <div><dt>Doel</dt><dd>{AIMS[p.aim].label}</dd></div>
            <div><dt>Rustdag</dt><dd>{fmt(goals.kcal)} kcal</dd></div>
          </dl>
        ) : (
          <p className="mu" style={{ margin: "8px 0 0" }}>Nog niet ingevuld. Tik op Aanpassen om je dagdoel te berekenen.</p>
        )}
      </div>

      <div className="card">
        <h2>Statistieken</h2>
        <div className="stat-grid">
          <div><b>{workouts.length}</b><span className="mu small">{workouts.length === 1 ? "training" : "trainingen"}</span></div>
          <div><b>{fmt1(volume / 1000)}</b><span className="mu small">ton getild</span></div>
          <div><b>{loggedDays}</b><span className="mu small">{loggedDays === 1 ? "dag" : "dagen"} eten gelogd</span></div>
        </div>
        {firstDate && (
          <p className="mu small" style={{ margin: "10px 0 0" }}>
            Bezig sinds {new Date(firstDate + "T12:00:00").toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })}.
          </p>
        )}
      </div>

      <div className="card">
        <h2>Back-up</h2>
        <p className="mu" style={{ marginTop: -4 }}>
          Download een back-up om je gegevens veilig te bewaren of zonder account naar een ander apparaat over te zetten.
        </p>
        <div className="row">
          <button className="btn food" onClick={download}>Back-up downloaden</button>
          <label className="btn" htmlFor="restore">Back-up terugzetten</label>
          <input id="restore" ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => pick(e.target.files?.[0])} />
        </div>
        {pending && (
          <div className="msg confirm" style={{ marginTop: 12 }}>
            <span>
              Back-up gevonden met {pending.workouts.length} {pending.workouts.length === 1 ? "training" : "trainingen"} en{" "}
              {Object.values(pending.days).filter((d) => d.length).length} dag(en) eten. Dit vervangt alles wat nu op dit apparaat staat.
            </span>
            <span className="row">
              <button className="btn food" onClick={() => { onRestore(pending); setDraft(pending.name); setPending(null); setMsg("Back-up teruggezet."); }}>
                Terugzetten
              </button>
              <button className="link" onClick={() => setPending(null)}>Annuleren</button>
            </span>
          </div>
        )}
      </div>

      <AccountSync user={user} status={syncStatus} />

      {user && <Reminders userId={user.id} />}

      <div className="card">
        <h2>Weergave</h2>
        <div className="seg auth-seg" role="radiogroup" aria-label="thema">
          {([["dark", "Donker"], ["light", "Licht"], ["auto", "Automatisch"]] as const).map(([t, label]) => (
            <button key={t} role="radio" aria-checked={theme === t} onClick={() => { setTheme(t); setThemeState(t); }}>{label}</button>
          ))}
        </div>
        <p className="mu small" style={{ margin: "8px 0 0" }}>Automatisch volgt de instelling van je telefoon. Dit geldt per apparaat.</p>
      </div>

      <div className="card danger">
        <h2>Alles wissen</h2>
        {confirmClear ? (
          <div className="confirm">
            <span>
              Weet je het zeker? Al je trainingen, eten en doelen worden verwijderd{user ? ", ook uit je account" : " van dit apparaat"}.
              Download eerst een back-up als je die wilt houden.
            </span>
            <span className="row">
              <button className="btn lift" onClick={() => { onClear(); setConfirmClear(false); setDraft(""); setMsg("Alles is gewist."); }}>Ja, alles wissen</button>
              <button className="link" onClick={() => setConfirmClear(false)}>Annuleren</button>
            </span>
          </div>
        ) : (
          <button className="btn" onClick={() => setConfirmClear(true)}>Alle gegevens wissen</button>
        )}
      </div>
    </section>
  );
}
