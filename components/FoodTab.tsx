"use client";

import { useEffect, useState } from "react";
import { MEALS, type FoodEntry } from "@/lib/types";
import AddFood from "./AddFood";
import PhotoAI from "./PhotoAI";
import { fmt } from "./format";

interface Props {
  entries: FoodEntry[];
  days: Record<string, FoodEntry[]>;
  /** Heading for the list, e.g. "Vandaag gegeten" or "Gisteren gegeten". */
  title: string;
  onChange: (entries: FoodEntry[]) => void;
}

export default function FoodTab({ entries, days, title, onChange }: Props) {
  // The photo AI needs a paid API key; only show it when the server has one.
  const [aiEnabled, setAiEnabled] = useState(false);
  useEffect(() => {
    fetch("/api/analyze")
      .then((r) => r.json())
      .then((d) => setAiEnabled(Boolean(d.enabled)))
      .catch(() => setAiEnabled(false));
  }, []);

  const add = (more: FoodEntry[]) => onChange([...entries, ...more]);

  return (
    <section>
      <AddFood days={days} onAdd={add} />
      {aiEnabled && (
        <div style={{ marginTop: 16 }}>
          <PhotoAI onAdd={add} />
        </div>
      )}

      <div style={{ marginTop: 20 }}>
        <h2>{title}</h2>
        {MEALS.map((m) => {
          const items = entries.filter((e) => e.meal === m);
          return (
            <div className="meal" key={m}>
              <h3><span>{m}</span><span className="mu">{fmt(items.reduce((a, e) => a + e.kcal, 0))} kcal</span></h3>
              {items.length ? (
                items.map((e) => (
                  <div className="item" key={e.id}>
                    <div>
                      {e.name} <span className="mu">{fmt(e.grams)} g · {fmt(e.protein)}E {fmt(e.carbs)}K {fmt(e.fat)}V</span>
                    </div>
                    <b className="nowrap">{fmt(e.kcal)} kcal</b>
                    <button className="link" aria-label="verwijder" onClick={() => onChange(entries.filter((x) => x.id !== e.id))}>✕</button>
                  </div>
                ))
              ) : (
                <div className="item mu small one">Nog niets gelogd</div>
              )}
            </div>
          );
        })}
      </div>

    </section>
  );
}
