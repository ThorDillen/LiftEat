"use client";

import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Shown after opening a password-reset link: choose a new password. */
export default function NewPassword({ sb, onDone }: { sb: SupabaseClient; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  return (
    <div className="auth">
      <div className="auth-box">
        <h1>Nieuw wachtwoord</h1>
        <p className="mu" style={{ marginTop: 4 }}>Kies een nieuw wachtwoord voor je account.</p>
        <form
          className="card login" style={{ marginTop: 20, maxWidth: "none" }}
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const { error } = await sb.auth.updateUser({ password });
            setBusy(false);
            if (error) {
              setMsg(error.code === "weak_password" ? "Kies een sterker wachtwoord (minstens 8 tekens)." :
                error.code === "same_password" ? "Kies een ander wachtwoord dan je oude." :
                "Dat lukte niet. Open de link uit je mail opnieuw en probeer het nog eens.");
              return;
            }
            onDone();
          }}
        >
          <label className="field">
            <span>Nieuw wachtwoord</span>
            <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <span className="mu small">Minstens 8 tekens.</span>
          </label>
          <button className="btn food auth-submit" disabled={busy}>{busy ? "Even geduld…" : "Opslaan"}</button>
          {msg && <div className="msg">{msg}</div>}
        </form>
      </div>
    </div>
  );
}
