"use client";

import { useEffect, useState } from "react";
import { MEALS, type CustomFood, type FavoriteFood, type FoodEntry, type Meal, type SavedMeal } from "@/lib/types";
import AddFood from "./AddFood";
import FoodThumb from "./FoodThumb";
import EditEntry from "./EditEntry";
import PhotoAI from "./PhotoAI";
import Sheet from "./Sheet";
import { guessMeal } from "@/lib/meals";
import { newId } from "@/lib/workouts";
import { fmt } from "./format";

interface Props {
  entries: FoodEntry[];
  days: Record<string, FoodEntry[]>;
  /** Heading for the list, e.g. "Vandaag gegeten" or "Gisteren gegeten". */
  title: string;
  /** What was eaten the day before the shown day, to copy meals from. */
  previous: FoodEntry[];
  /** "gisteren" or e.g. "ma 30 nov". */
  previousLabel: string;
  onChange: (entries: FoodEntry[]) => void;
  customFoods: CustomFood[];
  onCustomFoods: (foods: CustomFood[]) => void;
  savedMeals: SavedMeal[];
  onSavedMeals: (m: SavedMeal[]) => void;
  favorites: FavoriteFood[];
  onFavorites: (f: FavoriteFood[]) => void;
}

export default function FoodTab({
  entries, days, title, previous, previousLabel, onChange, customFoods, onCustomFoods, savedMeals, onSavedMeals, favorites, onFavorites,
}: Props) {
  const [savingMeal, setSavingMeal] = useState<{ meal: Meal; name: string } | null>(null);
  const [savedMsg, setSavedMsg] = useState("");
  const [editing, setEditing] = useState<FoodEntry | null>(null);
  // The photo AI needs a paid API key; only show it when the server has one.
  const [aiEnabled, setAiEnabled] = useState(false);
  useEffect(() => {
    fetch("/api/analyze")
      .then((r) => r.json())
      .then((d) => setAiEnabled(Boolean(d.enabled)))
      .catch(() => setAiEnabled(false));
  }, []);

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  /** The meal the "add food" screen is open for, or null when it is closed. */
  const [adding, setAdding] = useState<Meal | null>(null);
  const add = (more: FoodEntry[]) => {
    onChange([...entries, ...more]);
    const names = [...new Set(more.map((e) => e.name.replace(/ \(.*\)$/, "")))];
    if (names.length) {
      setSavedMsg(`${names.length > 2 ? `${names.length} producten` : names.join(" en ")} toegevoegd aan ${more[0].meal.toLowerCase()}.`);
    }
    setAdding(null);
    setPhotoFile(null);
  };

  return (
    <section>
      <button className="addbar" onClick={() => setAdding(guessMeal())}>
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M13 13l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <span>Eten zoeken, scannen of fotograferen</span>
        <span className="addbar-plus" aria-hidden="true">+</span>
      </button>
      {adding && (
        <Sheet title="Eten toevoegen" onClose={() => { setAdding(null); setPhotoFile(null); }}>
          <AddFood days={days} onAdd={add} customFoods={customFoods} onCustomFoods={onCustomFoods} onPhoto={setPhotoFile}
            savedMeals={savedMeals} onSavedMeals={onSavedMeals} favorites={favorites} onFavorites={onFavorites}
            initialMeal={adding} aiEnabled={aiEnabled}
          />
          {(aiEnabled || photoFile) && (
            <div style={{ marginTop: 16 }}>
              <PhotoAI onAdd={add} initialFile={photoFile} enabled={aiEnabled} meal={adding} />
            </div>
          )}
        </Sheet>
      )}

      <div style={{ marginTop: 20 }}>
        <h2>{title}</h2>
        {savedMsg && <div className="msg">{savedMsg}</div>}
        {editing && (
          <EditEntry
            entry={editing}
            onClose={() => setEditing(null)}
            onDelete={() => { onChange(entries.filter((x) => x.id !== editing.id)); setEditing(null); }}
            onSave={(next) => { onChange(entries.map((x) => (x.id === next.id ? next : x))); setEditing(null); }}
          />
        )}
        {MEALS.map((m) => {
          const items = entries.filter((e) => e.meal === m);
          const before = previous.filter((e) => e.meal === m);
          return (
            <div className="meal" key={m}>
              <h3>
                <span>{m}</span>
                <span className="mu">
                  {items.length > 0 && (
                    <span className="small meal-macros">
                      {fmt(items.reduce((a, e) => a + e.protein, 0))}E {fmt(items.reduce((a, e) => a + e.carbs, 0))}K {fmt(items.reduce((a, e) => a + e.fat, 0))}V ·{" "}
                    </span>
                  )}
                  {fmt(items.reduce((a, e) => a + e.kcal, 0))} kcal
                </span>
              </h3>
              {items.length ? (
                items.map((e) => (
                  <div className="item" key={e.id}>
                    <button className="food-name" onClick={() => setEditing(e)} title="Aanpassen">
                      <FoodThumb name={e.name} image={e.photo ?? e.image} size={40} />
                      {e.name} <span className="mu">{e.portion ? `${e.portion} · ` : ""}{fmt(e.grams)} g · {fmt(e.protein)}E {fmt(e.carbs)}K {fmt(e.fat)}V</span>
                    </button>
                    <b className="nowrap">{fmt(e.kcal)} kcal</b>
                    <button className="link" aria-label="verwijder" onClick={() => onChange(entries.filter((x) => x.id !== e.id))}>✕</button>
                  </div>
                ))
              ) : (
                null
              )}
              <button className="add-row" onClick={() => setAdding(m)}>
                <span className="add-plus" aria-hidden="true">+</span> Eten toevoegen
              </button>
              {items.length > 0 && savingMeal?.meal !== m && (
                <button className="link save-meal" onClick={() => { setSavingMeal({ meal: m, name: `Mijn ${m.toLowerCase()}` }); setSavedMsg(""); }}>
                  Opslaan als maaltijd
                </button>
              )}
              {savingMeal?.meal === m && (
                <form
                  className="row" style={{ marginTop: 6 }}
                  onSubmit={(ev) => {
                    ev.preventDefault();
                    const name = savingMeal.name.trim().slice(0, 40);
                    if (!name) return;
                    onSavedMeals([
                      ...savedMeals.filter((x) => x.name.toLowerCase() !== name.toLowerCase()),
                      { id: newId(), name, items: items.map(({ id: _id, meal: _meal, photo: _photo, ...rest }) => rest) },
                    ]);
                    setSavedMsg(`"${name}" opgeslagen. Je vindt hem bij "Mijn maaltijden" bovenaan.`);
                    setSavingMeal(null);
                  }}
                >
                  <input autoFocus value={savingMeal.name} onChange={(ev) => setSavingMeal({ ...savingMeal, name: ev.target.value })} aria-label="naam maaltijd" style={{ flex: 1 }} />
                  <button className="btn food">Opslaan</button>
                  <button type="button" className="link" onClick={() => setSavingMeal(null)}>Annuleren</button>
                </form>
              )}
              {!items.length && before.length > 0 && (
                <button
                  className="copy-meal"
                  onClick={() => onChange([...entries, ...before.map((e) => ({ ...e, id: newId() }))])}
                  title={before.map((e) => e.name).join(", ")}
                >
                  + Zelfde als {previousLabel}
                  <span className="mu small"> · {before.length} {before.length === 1 ? "product" : "producten"}, {fmt(before.reduce((a, e) => a + e.kcal, 0))} kcal</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

    </section>
  );
}
