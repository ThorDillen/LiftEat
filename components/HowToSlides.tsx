"use client";

import { useEffect, useRef, useState } from "react";
import { exercisePhoto, type HowTo } from "@/lib/howto";

/**
 * "Zo doe je hem": one card per step, each with its photo (start or end
 * position). Swipe through them; they also move on by themselves until you
 * touch them.
 */
export default function HowToSlides({ name, howTo }: { name: string; howTo: HowTo }) {
  const n = howTo.steps.length;
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);

  const scrollTo = (k: number) => {
    const el = track.current?.children[k] as HTMLElement | undefined;
    el?.parentElement?.scrollTo({ left: el.offsetLeft - (el.parentElement.offsetLeft ?? 0) - 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!auto || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => scrollTo((i + 1) % n), 3500);
    return () => clearTimeout(t);
  }, [i, auto, n]);

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const w = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? 1;
    const k = Math.round(el.scrollLeft / (w + 12));
    if (k !== i) setI(Math.max(0, Math.min(n - 1, k)));
  };

  return (
    <div className="howto">
      <div className="steptrack" ref={track} onScroll={onScroll} onPointerDown={() => setAuto(false)} onWheel={() => setAuto(false)}
        aria-roledescription="carrousel" aria-label={`Zo doe je ${name}`}>
        {howTo.steps.map((st, k) => (
          <article className="stepcard" key={k} aria-label={`Stap ${k + 1} van ${n}`}>
            <div className="stepimg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={exercisePhoto(name, st.pose)} alt={`${name}, ${st.pose === 0 ? "beginhouding" : "eindhouding"}`} loading={k < 2 ? "eager" : "lazy"} draggable={false} />
              <span className="slide-badge">STAP {k + 1}</span>
            </div>
            <p>{st.text}</p>
          </article>
        ))}
      </div>
      <div className="slide-dots">
        {howTo.steps.map((_, k) => (
          <button key={k} aria-selected={k === i} aria-label={`naar stap ${k + 1}`} onClick={() => { setAuto(false); scrollTo(k); }} />
        ))}
      </div>
      {howTo.photoNote && <p className="mu small" style={{ margin: "6px 0 0", textAlign: "center" }}>{howTo.photoNote}</p>}
    </div>
  );
}
