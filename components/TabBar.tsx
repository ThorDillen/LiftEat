"use client";

export type Tab = "food" | "train" | "prog" | "account";

const ICONS: Record<Tab, React.ReactNode> = {
  food: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 4a8 8 0 0 1 7.6 10.5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
  ),
  train: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
  ),
  prog: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h16M6 15l4-4 3 3 5-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
  account: (
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  ),
};

export const TAB_LABELS: Record<Tab, string> = { food: "Vandaag", train: "Training", prog: "Voortgang", account: "Profiel" };

/** App navigation: fixed at the bottom on phones, a bar under the header on wide screens. */
export default function TabBar({ tab, onTab, training }: { tab: Tab; onTab: (t: Tab) => void; training: boolean }) {
  return (
    <nav className="tabbar" aria-label="Hoofdmenu">
      {(Object.keys(TAB_LABELS) as Tab[]).map((t) => (
        <button key={t} aria-current={tab === t ? "page" : undefined} onClick={() => onTab(t)}>
          <span className="tabicon">{ICONS[t]}{t === "train" && training && <i className="live-dot" aria-label="training bezig" />}</span>
          <span>{TAB_LABELS[t]}</span>
        </button>
      ))}
    </nav>
  );
}
