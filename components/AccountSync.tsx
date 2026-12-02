"use client";

import { useState } from "react";
import type { AuthError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { SyncStatus } from "@/lib/sync";

export interface SignedInUser {
  id: string;
  email: string;
}

interface Props {
  user: SignedInUser | null;
  status: SyncStatus | null;
}

const ERRORS: Record<string, string> = {
  invalid_credentials: "E-mail of wachtwoord klopt niet.",
  user_already_exists: "Er bestaat al een account met dit e-mailadres. Log in.",
  email_exists: "Er bestaat al een account met dit e-mailadres. Log in.",
  weak_password: "Kies een sterker wachtwoord (minstens 8 tekens).",
  email_not_confirmed: "Bevestig eerst je e-mailadres via de link in je mail.",
  over_email_send_rate_limit: "Er zijn net te veel mails verstuurd. Probeer het over een uur opnieuw.",
  over_request_rate_limit: "Even te veel pogingen. Probeer het zo opnieuw.",
  validation_failed: "Vul een geldig e-mailadres in.",
};
const authMessage = (e: AuthError) => (e.code && ERRORS[e.code]) || "Dat lukte niet. Controleer je gegevens en probeer opnieuw.";

function statusText(s: SyncStatus | null): string {
  if (!s || s.state === "syncing") return "Synchroniseren…";
  if (s.state === "offline") return "Geen internet: je wijzigingen worden later gesynchroniseerd.";
  if (s.state === "error") return "Synchroniseren lukte niet. Het wordt opnieuw geprobeerd zodra je de app opent.";
  return `Gesynchroniseerd om ${new Date(s.at).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}.`;
}

export default function AccountSync({ user, status }: Props) {
  const sb = supabase();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  if (!sb) {
    return (
      <div className="card">
        <h2>Inloggen en synchroniseren</h2>
        <p className="mu" style={{ margin: 0 }}>
          Nog niet ingesteld. Tot die tijd kun je de back-up gebruiken om je gegevens over te zetten.
        </p>
      </div>
    );
  }

  if (user) {
    return (
      <div className="card">
        <h2>Je account</h2>
        <p style={{ margin: "0 0 4px" }}>Ingelogd als <b>{user.email}</b></p>
        <p className={status?.state === "error" ? "small" : "mu small"} style={{ margin: 0 }}>{statusText(status)}</p>
        <p className="mu small" style={{ margin: "8px 0 12px" }}>
          Log op je andere apparaten in met hetzelfde account, dan zie je overal dezelfde trainingen en hetzelfde eten.
        </p>
        <button
          className="btn"
          onClick={async () => {
            await sb.auth.signOut();
            setMsg("Uitgelogd. Je gegevens blijven op dit apparaat staan.");
          }}
        >
          Uitloggen
        </button>
        {msg && <div className="msg">{msg}</div>}
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const { data, error } =
      mode === "login"
        ? await sb.auth.signInWithPassword({ email: email.trim(), password })
        : await sb.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) return setMsg(authMessage(error));
    if (mode === "register" && !data.session) {
      setMsg("Account aangemaakt. Klik op de link in de mail die je net kreeg, en log daarna hier in.");
      setMode("login");
    }
  };

  return (
    <div className="card">
      <h2>Inloggen en synchroniseren</h2>
      <p className="mu" style={{ marginTop: -4 }}>
        Met een account staan je trainingen en eten veilig online en zie je ze op al je apparaten. Wat nu op dit apparaat staat, gaat mee.
      </p>
      <div className="seg" role="tablist" style={{ marginBottom: 12 }}>
        <button role="tab" aria-checked={mode === "login"} onClick={() => setMode("login")}>Inloggen</button>
        <button role="tab" aria-checked={mode === "register"} onClick={() => setMode("register")}>Account maken</button>
      </div>
      <form className="login" onSubmit={submit}>
        <label className="field">
          <span>E-mail</span>
          <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span>Wachtwoord</span>
          <input
            type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </label>
        <button className="btn food" disabled={busy}>
          {busy ? "Even geduld…" : mode === "login" ? "Inloggen" : "Account maken"}
        </button>
      </form>
      {msg && <div className="msg">{msg}</div>}
    </div>
  );
}
