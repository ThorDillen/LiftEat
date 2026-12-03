"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MEALS, type CustomFood, type FavoriteFood, type FoodEntry, type Meal, type SavedMeal } from "@/lib/types";
import type { Product, ProductHit } from "@/lib/off";
import { isBarcode } from "@/lib/off";
import { FOODS, FOOD_DETAILS, PIECES } from "@/lib/foods";
import { guessMeal } from "@/lib/meals";
import { newId } from "@/lib/workouts";
import BarcodeScanner from "./BarcodeScanner";
import AmountPicker from "./AmountPicker";
import FoodThumb from "./FoodThumb";
import CustomFoodForm from "./CustomFoodForm";
import { fmt, round1 } from "./format";

interface Props {
  /** All logged days, used for the "recently eaten" list. */
  days: Record<string, FoodEntry[]>;
  onAdd: (entries: FoodEntry[]) => void;
  customFoods: CustomFood[];
  onCustomFoods: (foods: CustomFood[]) => void;
  /** A photo of a meal, to be recognized by the AI. */
  onPhoto: (file: File) => void;
  savedMeals: SavedMeal[];
  onSavedMeals: (m: SavedMeal[]) => void;
  favorites: FavoriteFood[];
  onFavorites: (f: FavoriteFood[]) => void;
}

/** A pick from the basic list or from earlier entries needs no network call. */
const localProduct = (name: string, per100: Product["per100"], serving: number | null = null): Product => ({
  code: `local:${name}`, name, brand: "", per100, serving,
});

const basics = () =>
  Object.entries(FOODS).map(([name, [kcal, protein, carbs, fat]]) => localProduct(name, { kcal, protein, carbs, fat, ...FOOD_DETAILS[name] }));

/** Up to 8 distinct foods from the latest entries, as per-100 g products. */
function recentProducts(days: Record<string, FoodEntry[]>): Product[] {
  const out: Product[] = [];
  const seen = new Set<string>();
  for (const day of Object.keys(days).sort().reverse()) {
    for (const e of [...days[day]].reverse()) {
      if (seen.has(e.name) || !e.grams) continue;
      seen.add(e.name);
      const f = 100 / e.grams;
      out.push(localProduct(e.name, {
        kcal: e.kcal * f, protein: e.protein * f, carbs: e.carbs * f, fat: e.fat * f,
        ...(e.fiber !== undefined ? { fiber: e.fiber * f } : {}),
        ...(e.sugar !== undefined ? { sugar: e.sugar * f } : {}),
        ...(e.salt !== undefined ? { salt: e.salt * f } : {}),
      }, e.grams));
      if (e.image) out[out.length - 1].image = e.image;
      if (out.length === 8) return out;
    }
  }
  return out;
}

const fromCustom = (f: CustomFood): Product => ({
  code: `custom:${f.id}`, name: f.name, brand: "", per100: f.per100, serving: f.serving, ...(f.image ? { image: f.image } : {}),
});

export default function AddFood({
  days, onAdd, customFoods, onCustomFoods, onPhoto, savedMeals, onSavedMeals, favorites, onFavorites,
}: Props) {
  const [mealToAdd, setMealToAdd] = useState<SavedMeal | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<ProductHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState("");
  const [picked, setPicked] = useState<Product | null>(null);
  const [grams, setGrams] = useState(100);
  const [portion, setPortion] = useState<string | undefined>();
  const [meal, setMeal] = useState<Meal>(guessMeal);
  const [scanning, setScanning] = useState(false);
  const searchId = useRef(0);
  /** The "add your own product" form, with a name or barcode to start from. */
  const [creating, setCreating] = useState<{ name?: string; code?: string } | null>(null);
  const [managing, setManaging] = useState(false);

  const recent = useMemo(() => recentProducts(days), [days]);
  const localHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const own = customFoods.filter((f) => f.name.toLowerCase().includes(q)).map(fromCustom);
    return [...own, ...basics().filter((p) => p.name.toLowerCase().includes(q)).slice(0, 4)];
  }, [query, customFoods]);

  const choose = (p: Product) => {
    setPortion(undefined);
    setPicked(p);
    // Start at one natural unit (1 egg, 1 portion) when there is one.
    setGrams(Math.round(p.serving ?? PIECES[p.name]?.grams ?? 100));
    setMessage("");
  };

  const loadProduct = useCallback(async (code: string) => {
    // A barcode the person linked to their own product earlier.
    const own = customFoods.find((f) => f.code === code);
    if (own) {
      setPicked(fromCustom(own));
      setGrams(Math.round(own.serving ?? 100));
      setMessage("");
      return;
    }
    setMessage("Product opzoeken…");
    try {
      const res = await fetch(`/api/food/product/${code}`);
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "not_found" || data.code === "no_nutrition") {
          setMessage(`${data.error} Voeg het zelf toe met de waarden van het etiket.`);
          setCreating({ code });
          return;
        }
        throw new Error(data.error ?? "Product niet gevonden.");
      }
      const p = data as Product;
      setPicked(p);
      setGrams(Math.round(p.serving ?? 100));
      setMessage("");
    } catch (e) {
      setMessage(
        typeof navigator !== "undefined" && !navigator.onLine
          ? "Geen internet: dit product kan nu niet worden opgezocht. Probeer het straks opnieuw, of voeg het zelf toe."
          : e instanceof TypeError ? "Opzoeken lukte niet, probeer het opnieuw." : e instanceof Error ? e.message : "Product niet gevonden.",
      );
    }
  }, [customFoods]);

  // Search Open Food Facts while typing (debounced); a typed barcode is looked up directly.
  useEffect(() => {
    const q = query.trim();
    const id = ++searchId.current;
    if (q.length < 2) {
      setHits([]);
      setSearching(false);
      return;
    }
    if (isBarcode(q)) {
      setSearching(false);
      loadProduct(q);
      return;
    }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/food/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        if (id !== searchId.current) return;
        if (!res.ok) throw new Error(data.error);
        setHits(data.hits);
        setMessage("");
      } catch (e) {
        if (id === searchId.current) {
          setMessage(
            typeof navigator !== "undefined" && !navigator.onLine
              ? "Geen internet: zoeken kan nu niet. Recent gegeten, basisproducten en je eigen producten werken wel."
              : e instanceof TypeError ? "Zoeken lukte niet, probeer het opnieuw." : e instanceof Error && e.message ? e.message : "Zoeken lukte niet.",
          );
        }
      } finally {
        if (id === searchId.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [query, loadProduct]);

  const onScan = useCallback(
    (code: string) => {
      setScanning(false);
      loadProduct(code);
    },
    [loadProduct],
  );

  const add = () => {
    if (!picked || !(grams > 0)) return;
    const f = grams / 100;
    const { kcal, protein, carbs, fat, fiber, sugar, salt } = picked.per100;
    onAdd([{
      id: newId(), meal, name: picked.brand ? `${picked.name} (${picked.brand})` : picked.name, grams,
      kcal: Math.round(kcal * f), protein: round1(protein * f), carbs: round1(carbs * f), fat: round1(fat * f),
      ...(fiber !== undefined ? { fiber: round1(fiber * f) } : {}),
      ...(sugar !== undefined ? { sugar: round1(sugar * f) } : {}),
      ...(salt !== undefined ? { salt: Math.round(salt * f * 100) / 100 } : {}),
      ...(portion ? { portion } : {}),
      ...(picked.image ? { image: picked.image } : {}),
    }]);
    setMessage(`${picked.name} toegevoegd aan ${meal.toLowerCase()}.`);
    setPicked(null);
    setQuery("");
  };

  const f = grams / 100;

  return (
    <div className="scan">
      <h2>Wat eet je?</h2>
      <div className="row searchrow">
        <input
          type="search" value={query} placeholder="Zoek een product, bijv. ‘magere kwark’"
          aria-label="product zoeken" style={{ flex: "1 1 100%" }}
          onChange={(e) => { setQuery(e.target.value); setPicked(null); }}
        />
        <label className="btn food" htmlFor="meal-photo">Foto</label>
        <input
          id="meal-photo" type="file" accept="image/*" capture="environment" hidden
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onPhoto(f); e.target.value = ""; }}
        />
        <button className="btn food" onClick={() => setScanning(true)}>Scan barcode</button>
      </div>

      {message && <div className="msg">{message}</div>}

      {creating ? (
        <CustomFoodForm
          initialName={creating.name} code={creating.code}
          onCancel={() => setCreating(null)}
          onSave={(food) => {
            onCustomFoods([...customFoods, food]);
            setCreating(null);
            setQuery("");
            choose(fromCustom(food));
          }}
        />
      ) : picked ? (
        <div className="picked">
          <div className="woh picked-head">
            <FoodThumb name={picked.name} image={picked.image} size={56} />
            <b>
              <button
                className={`star${favorites.some((f) => f.code === picked.code) ? " on" : ""}`}
                aria-label={favorites.some((f) => f.code === picked.code) ? "uit favorieten" : "als favoriet bewaren"}
                aria-pressed={favorites.some((f) => f.code === picked.code)}
                onClick={() => onFavorites(
                  favorites.some((f) => f.code === picked.code)
                    ? favorites.filter((f) => f.code !== picked.code)
                    : [{ code: picked.code, name: picked.name, brand: picked.brand, per100: picked.per100, serving: picked.serving, ...(picked.image ? { image: picked.image } : {}) }, ...favorites],
                )}
              >
                {favorites.some((f) => f.code === picked.code) ? "★" : "☆"}
              </button>{" "}
              {picked.name}
            </b>
            <button className="link" onClick={() => setPicked(null)}>Ander product</button>
          </div>
          <div className="mu small">
            {picked.brand && `${picked.brand} · `}per 100 g: {fmt(picked.per100.kcal)} kcal, {fmt(picked.per100.protein)} g eiwit,{" "}
            {fmt(picked.per100.carbs)} g koolh., {fmt(picked.per100.fat)} g vet
          </div>
          <div style={{ marginTop: 10 }}>
            <AmountPicker
              key={picked.code} name={picked.name} serving={picked.serving} grams={grams}
              onChange={(g, p) => { setGrams(g); setPortion(p); }}
            />
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)} aria-label="maaltijd">
              {MEALS.map((m) => <option key={m}>{m}</option>)}
            </select>
            <button className="btn food" onClick={add} disabled={!(grams > 0)}>Toevoegen</button>
          </div>
          <div style={{ marginTop: 8 }}>
            <b>{fmt(picked.per100.kcal * f)} kcal</b>{" "}
            <span className="mu small">
              · {fmt(picked.per100.protein * f)} g eiwit · {fmt(picked.per100.carbs * f)} g koolh. · {fmt(picked.per100.fat * f)} g vet
            </span>
          </div>
        </div>
      ) : query.trim().length >= 2 ? (
        <div className="results">
          {localHits.map((p) => (
            <button key={p.code} className="result" onClick={() => choose(p)}>
              <FoodThumb name={p.name} image={p.image} />
              <span className="rtext">
                <span>{p.name}</span>
                <span className="mu small">{p.code.startsWith("custom:") ? "eigen product" : "basis"} · {fmt(p.per100.kcal)} kcal/100 g</span>
              </span>
            </button>
          ))}
          {hits.map((h) => (
            <button key={h.code} className="result" onClick={() => loadProduct(h.code)}>
              <FoodThumb name={h.name} image={h.image} />
              <span className="rtext"><span>{h.name}</span><span className="mu small">{h.brand}</span></span>
            </button>
          ))}
          {searching && <div className="mu small" style={{ padding: 8 }}>Zoeken…</div>}
          {!searching && !hits.length && !localHits.length && (
            <div className="mu small" style={{ padding: 8 }}>Niets gevonden. Probeer een ander woord of scan de barcode.</div>
          )}
          <button className="result add-own" onClick={() => setCreating({ name: query.trim() })}>
            <span>+ Eigen product toevoegen</span><span className="mu small">met de waarden van het etiket</span>
          </button>
        </div>
      ) : (
        <>
          {favorites.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="mu small" style={{ marginBottom: 6 }}>Favorieten</div>
              <div className="row">
                {favorites.map((f) => (
                  <button key={f.code} className="chip fav pchip" onClick={() => choose({ ...f })}><FoodThumb name={f.name} image={f.image} size={26} /> {f.name}</button>
                ))}
              </div>
            </div>
          )}
          {savedMeals.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="mu small" style={{ marginBottom: 6 }}>Mijn maaltijden</div>
              <div className="row">
                {savedMeals.map((m) => (
                  <button key={m.id} className="chip" aria-pressed={mealToAdd?.id === m.id} onClick={() => setMealToAdd(mealToAdd?.id === m.id ? null : m)}>
                    {m.name} <span className="mu small">· {fmt(m.items.reduce((a, x) => a + x.kcal, 0))} kcal</span>
                  </button>
                ))}
              </div>
              {mealToAdd && (
                <div className="picked">
                  <b>{mealToAdd.name}</b>
                  <p className="mu small" style={{ margin: "4px 0 8px" }}>
                    {mealToAdd.items.map((x) => `${x.name} (${fmt(x.grams)} g)`).join(", ")}
                  </p>
                  <div className="row">
                    <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)} aria-label="maaltijd">
                      {MEALS.map((m) => <option key={m}>{m}</option>)}
                    </select>
                    <button
                      className="btn food"
                      onClick={() => {
                        onAdd(mealToAdd.items.map((x) => ({ ...x, id: newId(), meal })));
                        setMessage(`${mealToAdd.name} toegevoegd aan ${meal.toLowerCase()}.`);
                        setMealToAdd(null);
                      }}
                    >
                      Toevoegen ({fmt(mealToAdd.items.reduce((a, x) => a + x.kcal, 0))} kcal)
                    </button>
                    <button className="link" onClick={() => { onSavedMeals(savedMeals.filter((m) => m.id !== mealToAdd.id)); setMealToAdd(null); }}>
                      Verwijderen
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {recent.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <div className="mu small" style={{ marginBottom: 6 }}>Recent gegeten</div>
              <div className="row">
                {recent.map((p) => (
                  <button key={p.code} className="chip pchip" onClick={() => choose(p)}><FoodThumb name={p.name} image={p.image} size={26} /> {p.name}</button>
                ))}
              </div>
            </div>
          )}
          <div className="row" style={{ marginTop: 12, gap: 16 }}>
            <button className="link" style={{ padding: 0 }} onClick={() => setCreating({})}>+ Eigen product</button>
            {customFoods.length > 0 && (
              <button className="link" style={{ padding: 0 }} onClick={() => setManaging(!managing)}>
                Mijn producten ({customFoods.length})
              </button>
            )}
          </div>
          {managing && (
            <div className="results">
              {customFoods.map((f) => (
                <div className="item own-item" key={f.id}>
                  <button className="linkish" onClick={() => { setManaging(false); choose(fromCustom(f)); }}>
                    <FoodThumb name={f.name} image={f.image} size={30} />{" "}
                    {f.name} <span className="mu small">{fmt(f.per100.kcal)} kcal/100 g{f.code ? " · barcode" : ""}</span>
                  </button>
                  <button className="link" aria-label={`verwijder ${f.name}`} onClick={() => onCustomFoods(customFoods.filter((x) => x.id !== f.id))}>✕</button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {scanning && <BarcodeScanner onDetected={onScan} onClose={() => setScanning(false)} />}
    </div>
  );
}
