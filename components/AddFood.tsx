"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MEALS, type FoodEntry, type Meal } from "@/lib/types";
import type { Product, ProductHit } from "@/lib/off";
import { isBarcode } from "@/lib/off";
import { FOODS } from "@/lib/foods";
import { guessMeal } from "@/lib/meals";
import { newId } from "@/lib/workouts";
import BarcodeScanner from "./BarcodeScanner";
import { fmt, round1 } from "./format";

interface Props {
  /** All logged days, used for the "recently eaten" list. */
  days: Record<string, FoodEntry[]>;
  onAdd: (entries: FoodEntry[]) => void;
}

/** A pick from the basic list or from earlier entries needs no network call. */
const localProduct = (name: string, per100: Product["per100"], serving: number | null = null): Product => ({
  code: `local:${name}`, name, brand: "", per100, serving,
});

const basics = () =>
  Object.entries(FOODS).map(([name, [kcal, protein, carbs, fat]]) => localProduct(name, { kcal, protein, carbs, fat }));

/** Up to 8 distinct foods from the latest entries, as per-100 g products. */
function recentProducts(days: Record<string, FoodEntry[]>): Product[] {
  const out: Product[] = [];
  const seen = new Set<string>();
  for (const day of Object.keys(days).sort().reverse()) {
    for (const e of [...days[day]].reverse()) {
      if (seen.has(e.name) || !e.grams) continue;
      seen.add(e.name);
      const f = 100 / e.grams;
      out.push(localProduct(e.name, { kcal: e.kcal * f, protein: e.protein * f, carbs: e.carbs * f, fat: e.fat * f }, e.grams));
      if (out.length === 8) return out;
    }
  }
  return out;
}

export default function AddFood({ days, onAdd }: Props) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<ProductHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState("");
  const [picked, setPicked] = useState<Product | null>(null);
  const [grams, setGrams] = useState(100);
  const [meal, setMeal] = useState<Meal>(guessMeal);
  const [scanning, setScanning] = useState(false);
  const searchId = useRef(0);

  const recent = useMemo(() => recentProducts(days), [days]);
  const localHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q.length < 2 ? [] : basics().filter((p) => p.name.toLowerCase().includes(q)).slice(0, 4);
  }, [query]);

  const choose = (p: Product) => {
    setPicked(p);
    setGrams(Math.round(p.serving ?? 100));
    setMessage("");
  };

  const loadProduct = useCallback(async (code: string) => {
    setMessage("Product opzoeken…");
    try {
      const res = await fetch(`/api/food/product/${code}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Product niet gevonden.");
      const p = data as Product;
      setPicked(p);
      setGrams(Math.round(p.serving ?? 100));
      setMessage("");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Product niet gevonden.");
    }
  }, []);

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
        if (id === searchId.current) setMessage(e instanceof Error && e.message ? e.message : "Zoeken lukte niet.");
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
    const { kcal, protein, carbs, fat } = picked.per100;
    onAdd([{
      id: newId(), meal, name: picked.brand ? `${picked.name} (${picked.brand})` : picked.name, grams,
      kcal: Math.round(kcal * f), protein: round1(protein * f), carbs: round1(carbs * f), fat: round1(fat * f),
    }]);
    setMessage(`${picked.name} toegevoegd aan ${meal.toLowerCase()}.`);
    setPicked(null);
    setQuery("");
  };

  const f = grams / 100;

  return (
    <div className="scan">
      <h2>Wat eet je?</h2>
      <div className="row">
        <input
          type="search" value={query} placeholder="Zoek een product, bijv. ‘magere kwark’"
          aria-label="product zoeken" style={{ flex: 1, minWidth: 180 }}
          onChange={(e) => { setQuery(e.target.value); setPicked(null); }}
        />
        <button className="btn food" onClick={() => setScanning(true)}>Scan barcode</button>
      </div>

      {message && <div className="msg">{message}</div>}

      {picked ? (
        <div className="picked">
          <div className="woh">
            <b>{picked.name}</b>
            <button className="link" onClick={() => setPicked(null)}>Ander product</button>
          </div>
          <div className="mu small">
            {picked.brand && `${picked.brand} · `}per 100 g: {fmt(picked.per100.kcal)} kcal, {fmt(picked.per100.protein)} g eiwit,{" "}
            {fmt(picked.per100.carbs)} g koolh., {fmt(picked.per100.fat)} g vet
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <input
              type="number" inputMode="numeric" min={1} value={grams} aria-label="gram" style={{ width: 90 }}
              onChange={(e) => setGrams(Math.max(0, Math.round(+e.target.value || 0)))}
            />
            <span className="mu">g</span>
            {picked.serving && picked.serving !== grams && (
              <button className="link" onClick={() => setGrams(Math.round(picked.serving!))}>1 portie ({fmt(picked.serving)} g)</button>
            )}
            <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)} aria-label="maaltijd">
              {MEALS.map((m) => <option key={m}>{m}</option>)}
            </select>
            <button className="btn food" onClick={add}>Toevoegen</button>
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
              <span>{p.name}</span><span className="mu small">basis · {fmt(p.per100.kcal)} kcal/100 g</span>
            </button>
          ))}
          {hits.map((h) => (
            <button key={h.code} className="result" onClick={() => loadProduct(h.code)}>
              <span>{h.name}</span><span className="mu small">{h.brand}</span>
            </button>
          ))}
          {searching && <div className="mu small" style={{ padding: 8 }}>Zoeken…</div>}
          {!searching && !hits.length && !localHits.length && (
            <div className="mu small" style={{ padding: 8 }}>Niets gevonden. Probeer een ander woord of scan de barcode.</div>
          )}
        </div>
      ) : (
        recent.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="mu small" style={{ marginBottom: 6 }}>Recent gegeten</div>
            <div className="row">
              {recent.map((p) => (
                <button key={p.code} className="chip" onClick={() => choose(p)}>{p.name}</button>
              ))}
            </div>
          </div>
        )
      )}

      {scanning && <BarcodeScanner onDetected={onScan} onClose={() => setScanning(false)} />}
    </div>
  );
}
