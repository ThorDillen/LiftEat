"use client";

import { useRef, useState } from "react";
import { MEALS, type AnalyzeResponse, type AnalyzedItem, type FoodEntry, type Meal } from "@/lib/types";
import { FOODS, foodFor } from "@/lib/foods";
import { newId } from "@/lib/workouts";
import { fmt, round1 } from "./format";

interface Props {
  entries: FoodEntry[];
  onChange: (entries: FoodEntry[]) => void;
}

const guessMeal = (): Meal => {
  const h = new Date().getHours();
  return h < 11 ? "Ontbijt" : h < 15 ? "Lunch" : h < 20 ? "Diner" : "Snack";
};


/** Downscale a photo in the browser so uploads stay small (max 1568 px, JPEG). */
async function toJpegBase64(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1568 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Kon foto niet verwerken."))), "image/jpeg", 0.85),
  );
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

const CODE_KEY = "lifteat:access-code";
const readCode = () => {
  try {
    return localStorage.getItem(CODE_KEY) ?? "";
  } catch {
    return "";
  }
};
const storeCode = (c: string) => {
  try {
    localStorage.setItem(CODE_KEY, c);
  } catch {
    // Not stored: the code is asked again next time.
  }
};

/** An AI item with its original portion kept, so editing grams rescales the nutrients. */
type Draft = AnalyzedItem & { base: number };

export default function FoodTab({ entries, onChange }: Props) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [note, setNote] = useState("");
  const [aiMeal, setAiMeal] = useState<Meal>(guessMeal);
  const [drag, setDrag] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState("");

  const [qMeal, setQMeal] = useState<Meal>(guessMeal);
  const [qFood, setQFood] = useState(Object.keys(FOODS).sort()[0]);
  const [qGrams, setQGrams] = useState(100);

  const pick = (f: File | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    setPhoto(f);
    setPreview(URL.createObjectURL(f));
  };

  const analyze = async () => {
    if (!photo && !desc.trim()) {
      setStatus("Kies eerst een foto of beschrijf wat je eet.");
      return;
    }
    abort.current = new AbortController();
    setBusy(true);
    setDrafts(null);
    setStatus("AI kijkt naar je maaltijd…");
    try {
      const image = photo ? await toJpegBase64(photo) : undefined;
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json", "x-access-code": readCode() },
        body: JSON.stringify({ image, mediaType: image ? "image/jpeg" : undefined, description: desc }),
        signal: abort.current.signal,
      });
      const data = await res.json();
      if (res.status === 401 && data.code === "access") {
        setNeedCode(true);
        setStatus("");
        return;
      }
      if (!res.ok) throw new Error(data.error ?? "Er ging iets mis.");
      const r = data as AnalyzeResponse;
      setDrafts(r.items.map((i) => ({ ...i, base: i.grams })));
      setNote(r.note);
      setStatus(r.items.length ? "" : r.note || "Geen eten herkend.");
    } catch (e) {
      setStatus(e instanceof DOMException && e.name === "AbortError" ? "" : e instanceof Error ? e.message : "Er ging iets mis.");
    } finally {
      setBusy(false);
    }
  };

  const scaled = (d: Draft) => {
    const r = d.base ? d.grams / d.base : 0;
    return { kcal: d.kcal * r, protein: d.protein * r, carbs: d.carbs * r, fat: d.fat * r };
  };

  const addDrafts = () => {
    if (!drafts) return;
    onChange([
      ...entries,
      ...drafts.map((d) => {
        const s = scaled(d);
        return {
          id: newId(), meal: aiMeal, name: d.name, grams: Math.round(d.grams),
          kcal: Math.round(s.kcal), protein: round1(s.protein), carbs: round1(s.carbs), fat: round1(s.fat),
        };
      }),
    ]);
    setDrafts(null);
    setPhoto(null);
    setPreview(null);
    setDesc("");
    setStatus(`Toegevoegd aan ${aiMeal.toLowerCase()}.`);
  };

  const quick = foodFor(qFood, qGrams || 0);
  const totals = drafts?.reduce(
    (a, d) => {
      const s = scaled(d);
      return { kcal: a.kcal + s.kcal, protein: a.protein + s.protein };
    },
    { kcal: 0, protein: 0 },
  );

  return (
    <section>
      <div
        className={`scan${drag ? " drag" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
      >
        <h2>Wat eet je?</h2>
        <div className={`shot${preview ? " has" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview && <img src={preview} alt="Je maaltijd" />}
          <div>
            <textarea
              id="desc"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Maak een foto of beschrijf je maaltijd, bijv. ‘bord pasta bolognese met geraspte kaas’"
            />
            <div className="row" style={{ marginTop: 8 }}>
              <label className="btn" htmlFor="photo">Foto kiezen</label>
              <input id="photo" type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
              <button className="btn food" onClick={analyze} disabled={busy}>Analyseer met AI</button>
              {busy && <button className="link" onClick={() => abort.current?.abort()}>Stop</button>}
            </div>
          </div>
        </div>
        {needCode && (
          <form
            className="msg confirm"
            onSubmit={(e) => {
              e.preventDefault();
              storeCode(code.trim());
              setNeedCode(false);
              analyze();
            }}
          >
            <span>Vul de toegangscode in om de AI te gebruiken.</span>
            <span className="row">
              <input
                type="password" value={code} onChange={(e) => setCode(e.target.value)}
                aria-label="toegangscode" autoComplete="current-password" style={{ width: 160 }}
              />
              <button className="btn food">Doorgaan</button>
            </span>
          </form>
        )}
        {status && <div className="msg">{status}</div>}
        {drafts && drafts.length > 0 && (
          <div className="ai">
            <div className="mu small">Pas de grammen aan als het niet klopt.</div>
            {drafts.map((d, i) => {
              const s = scaled(d);
              return (
                <div className="airow" key={i}>
                  <span>
                    {d.name}
                    <br />
                    <span className="mu small">{fmt(s.protein)}E {fmt(s.carbs)}K {fmt(s.fat)}V</span>
                  </span>
                  <input
                    type="number" min={0} value={Math.round(d.grams)} aria-label={`gram ${d.name}`}
                    onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, grams: Math.max(0, +e.target.value || 0) } : x)))}
                  />
                  <b className="k nowrap">{fmt(s.kcal)} kcal</b>
                  <button className="link" aria-label="verwijder" onClick={() => setDrafts(drafts.filter((_, j) => j !== i))}>✕</button>
                </div>
              );
            })}
            <div className="row" style={{ marginTop: 10, justifyContent: "space-between" }}>
              <b style={{ fontSize: 18 }}>
                {fmt(totals!.kcal)} kcal <span className="mu small">· {fmt(totals!.protein)} g eiwit</span>
              </b>
              <span className="row">
                <select value={aiMeal} onChange={(e) => setAiMeal(e.target.value as Meal)} aria-label="maaltijd">
                  {MEALS.map((m) => <option key={m}>{m}</option>)}
                </select>
                <button className="btn food" onClick={addDrafts}>Toevoegen</button>
              </span>
            </div>
            {note && <div className="mu small" style={{ marginTop: 8 }}>{note}</div>}
          </div>
        )}
      </div>

      <div style={{ marginTop: 20 }}>
        <h2>Vandaag gegeten</h2>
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

      <details className="card">
        <summary><b>Snel toevoegen uit lijst</b></summary>
        <form
          className="row"
          style={{ marginTop: 10 }}
          onSubmit={(e) => {
            e.preventDefault();
            if (!(qGrams > 0)) return;
            onChange([
              ...entries,
              { id: newId(), meal: qMeal, name: qFood, grams: qGrams, kcal: Math.round(quick.kcal),
                protein: round1(quick.protein), carbs: round1(quick.carbs), fat: round1(quick.fat) },
            ]);
          }}
        >
          <select value={qMeal} onChange={(e) => setQMeal(e.target.value as Meal)} aria-label="maaltijd">
            {MEALS.map((m) => <option key={m}>{m}</option>)}
          </select>
          <select value={qFood} onChange={(e) => setQFood(e.target.value)} aria-label="product">
            {Object.keys(FOODS).sort().map((f) => <option key={f}>{f}</option>)}
          </select>
          <input type="number" min={1} value={qGrams} onChange={(e) => setQGrams(+e.target.value)} style={{ width: 90 }} aria-label="gram" />
          <span className="mu">g</span>
          <button className="btn food">Toevoegen</button>
        </form>
        <div className="mu small" style={{ marginTop: 8 }}>
          {fmt(quick.kcal)} kcal · {fmt(quick.protein)} g eiwit · {fmt(quick.carbs)} g koolh. · {fmt(quick.fat)} g vet
        </div>
      </details>
    </section>
  );
}
