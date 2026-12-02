"use client";

import { useState } from "react";
import type { AuthError, SupabaseClient } from "@supabase/supabase-js";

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

/** First screen when signed out: sign in, or create an account. */
export default function AuthScreen({ sb }: { sb: SupabaseClient }) {
  const [mode, setMode] = useState<"register" | "login" | "forgot">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [sentTo, setSentTo] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const addr = email.trim();
    if (mode === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(addr, { redirectTo: window.location.origin });
      setBusy(false);
      if (error) return setMsg(authMessage(error));
      setMsg(`Als er een account bestaat voor ${addr}, krijg je een mail met een link om een nieuw wachtwoord in te stellen.`);
      return;
    }
    const { data, error } =
      mode === "login"
        ? await sb.auth.signInWithPassword({ email: addr, password })
        : await sb.auth.signUp({ email: addr, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) {
      setMsg(authMessage(error));
      if (error.code === "user_already_exists" || error.code === "email_exists") setMode("login");
      return;
    }
    // With email confirmation on, sign-up returns no session until the link is clicked.
    if (mode === "register" && !data.session) setSentTo(addr);
  };

  return (
    <div className="auth">
      <div className="auth-box">
        <svg className="auth-logo" viewBox="0 0 512 512" aria-hidden="true">
          <circle cx="256" cy="256" r="150" fill="none" stroke="var(--ln)" strokeWidth="44" />
          <path d="M256 106a150 150 0 1 1-130 225" fill="none" stroke="var(--food)" strokeWidth="44" strokeLinecap="round" />
          <path d="M126 331a150 150 0 0 1-20-75" fill="none" stroke="var(--lift)" strokeWidth="44" strokeLinecap="round" />
        </svg>
        <h1>Lift &amp; Eet</h1>
        <p className="mu" style={{ marginTop: 4 }}>Je training en je voeding in één app.</p>

        {sentTo ? (
          <div className="card" style={{ marginTop: 24 }}>
            <h2>Check je mail</h2>
            <p style={{ marginTop: 0 }}>
              We stuurden een link naar <b>{sentTo}</b>. Klik erop om je account te bevestigen; daarna kom je hier vanzelf terug.
            </p>
            <p className="mu small">Niets gekregen? Kijk in je spam, of wacht even en probeer het opnieuw.</p>
            <button className="link" style={{ padding: 0 }} onClick={() => { setSentTo(""); setMode("login"); }}>
              Al bevestigd? Log in
            </button>
          </div>
        ) : (
          <div className="card" style={{ marginTop: 24 }}>
            {mode === "forgot" ? (
              <h2 style={{ marginBottom: 4 }}>Wachtwoord vergeten</h2>
            ) : (
            <div className="seg auth-seg" role="tablist">
              <button role="tab" aria-checked={mode === "register"} onClick={() => { setMode("register"); setMsg(""); }}>Account maken</button>
              <button role="tab" aria-checked={mode === "login"} onClick={() => { setMode("login"); setMsg(""); }}>Inloggen</button>
            </div>
            )}
            <form className="login" onSubmit={submit} style={{ marginTop: 16, maxWidth: "none" }}>
              <label className="field">
                <span>E-mail</span>
                <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              {mode !== "forgot" && <label className="field">
                <span>Wachtwoord</span>
                <input
                  type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
                {mode === "register" && <span className="mu small">Minstens 8 tekens.</span>}
              </label>}
              <button className="btn food auth-submit" disabled={busy}>
                {busy ? "Even geduld…" : mode === "login" ? "Inloggen" : mode === "forgot" ? "Stuur link" : "Account maken"}
              </button>
            </form>
            {mode === "login" && (
              <button className="link" style={{ padding: "10px 0 0" }} onClick={() => { setMode("forgot"); setMsg(""); }}>
                Wachtwoord vergeten?
              </button>
            )}
            {mode === "forgot" && (
              <button className="link" style={{ padding: "10px 0 0" }} onClick={() => { setMode("login"); setMsg(""); }}>
                Terug naar inloggen
              </button>
            )}
            {msg && <div className="msg">{msg}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
