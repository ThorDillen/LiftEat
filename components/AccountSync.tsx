"use client";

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

function statusText(s: SyncStatus | null): string {
  if (!s || s.state === "syncing") return "Synchroniseren…";
  if (s.state === "offline") return "Geen internet: je wijzigingen worden later gesynchroniseerd.";
  if (s.state === "error") return "Synchroniseren lukte niet. Het wordt opnieuw geprobeerd zodra je de app opent.";
  return `Gesynchroniseerd om ${new Date(s.at).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })}.`;
}

export default function AccountSync({ user, status }: Props) {
  const sb = supabase();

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
          Na uitloggen blijven je gegevens op dit apparaat staan.
        </p>
        <button
          className="btn"
          onClick={() => sb.auth.signOut()}
        >
          Uitloggen
        </button>
      </div>
    );
  }

  // Signed out with an account configured never reaches this screen (the app shows the sign-in page).
  return null;
}
