"use client";

import { useEffect, useState } from "react";
import { exercisePhoto, type HowTo } from "@/lib/howto";

/**
 * The steps of an exercise as a slideshow. The two photos (start and end
 * position) cross-fade as the steps play, so you see the movement.
 */
export default function HowToSlides({ name, howTo }: { name: string; howTo: HowTo }) {
  const n = howTo.steps.length;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (!playing || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), 3200);
    return () => clearTimeout(t);
  }, [i, playing, n]);

  const go = (to: number) => { setPlaying(false); setI((to + n) % n); };
  const step = howTo.steps[i];

  return (
    <div className="howto">
      <div className="slides" aria-roledescription="slideshow" aria-label={`Zo doe je ${name}`}>
        {!broken ? (
          [0, 1].map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={p} src={exercisePhoto(name, p as 0 | 1)} alt={p === step.pose ? `${name}, ${p === 0 ? "beginhouding" : "eindhouding"}` : ""}
              className={p === step.pose ? "on" : undefined} onError={() => setBroken(true)} draggable={false}
            />
          ))
        ) : <div className="slides-empty mu">Geen foto beschikbaar</div>}
        <span className="slide-badge">STAP {i + 1}/{n}</span>
        <button className="slide-nav prev" aria-label="vorige stap" onClick={() => go(i - 1)}>‹</button>
        <button className="slide-nav next" aria-label="volgende stap" onClick={() => go(i + 1)}>›</button>
        <button className="slide-play" aria-label={playing ? "pauzeren" : "afspelen"} onClick={() => setPlaying(!playing)}>{playing ? "❚❚" : "▶"}</button>
      </div>
      <p className="slide-caption" aria-live="polite">{step.text}</p>
      <div className="slide-dots" role="tablist">
        {howTo.steps.map((_, k) => (
          <button key={k} role="tab" aria-selected={k === i} aria-label={`stap ${k + 1}`} onClick={() => go(k)} />
        ))}
      </div>
      {howTo.photoNote && <p className="mu small" style={{ margin: "4px 0 0", textAlign: "center" }}>{howTo.photoNote}</p>}
    </div>
  );
}
