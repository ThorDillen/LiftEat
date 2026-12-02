"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { disableReminders, enableReminders, pushState, type PushState } from "@/lib/push";

/** Evening reminder (around 20:00) when nothing was logged that day. */
export default function Reminders({ userId }: { userId: string }) {
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    pushState().then(setState).catch(() => setState("unsupported"));
  }, []);
  const sb = supabase();
  if (!state || !sb) return null;

  const run = async (fn: () => Promise<PushState>) => {
    setBusy(true);
    setMsg("");
    try {
      const s = await fn();
      setState(s);
      if (s === "on") setMsg("Aan. Je krijgt rond 20:00 een melding als je die dag nog niets hebt gelogd.");
      if (s === "denied") setMsg("Meldingen zijn geblokkeerd. Sta ze toe in de instellingen van je telefoon of browser.");
    } catch {
      setMsg("Dat lukte niet. Probeer het later opnieuw.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h2>Herinnering</h2>
      <p className="mu" style={{ marginTop: -4 }}>
        Elke avond rond 20:00 een melding als je die dag nog niets hebt gelogd.
      </p>
      {state === "needs-install" && (
        <p style={{ margin: 0 }}>
          Op iPhone werkt dit alleen als je de app op je beginscherm zet: tik in Safari op <b>Deel</b> → <b>Zet op beginscherm</b>, en open
          Lift &amp; Eet daarna vanaf je beginscherm.
        </p>
      )}
      {state === "unsupported" && <p className="mu" style={{ margin: 0 }}>Je browser ondersteunt geen meldingen.</p>}
      {state === "denied" && (
        <p style={{ margin: 0 }}>Meldingen zijn geblokkeerd voor deze app. Sta ze toe in de instellingen van je telefoon of browser.</p>
      )}
      {(state === "off" || state === "on") && (
        <button
          className={`btn ${state === "on" ? "" : "food"}`} disabled={busy}
          onClick={() => run(() => (state === "on" ? disableReminders(sb) : enableReminders(sb, userId)))}
        >
          {busy ? "Even geduld…" : state === "on" ? "Herinnering uitzetten" : "Herinnering aanzetten"}
        </button>
      )}
      {msg && <div className="msg">{msg}</div>}
    </div>
  );
}
