"use client";

import { useEffect, useRef } from "react";

interface Props {
  title: string;
  text: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  onConfirm: () => void;
  onCancel: () => void;
}

/** A centered question that always appears in view, whatever the scroll position. */
export default function ConfirmDialog({ title, text, confirmLabel, tone = "primary", onConfirm, onCancel }: Props) {
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancel.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onCancel]);
  return (
    <div className="dialog-back" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-text">
        <h2 id="dlg-title">{title}</h2>
        <p id="dlg-text" className="mu">{text}</p>
        <div className="dialog-actions">
          <button className={`btn ${tone === "danger" ? "danger" : "lift"}`} onClick={onConfirm}>{confirmLabel}</button>
          <button ref={cancel} className="btn" onClick={onCancel}>Annuleren</button>
        </div>
      </div>
    </div>
  );
}
