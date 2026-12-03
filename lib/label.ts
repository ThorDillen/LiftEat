/** Values read from a nutrition label, per 100 g. Missing ones stay undefined. */
export interface LabelValues {
  kcal?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  sugar?: number;
  salt?: number;
  /** Portion in grams if the label mentions one ("per portie (30 g)"). */
  serving?: number;
}

const NUM = String.raw`(\d+(?:[.,]\d+)?)`;
const toNum = (s: string) => parseFloat(s.replace(",", "."));

/** The first number after a keyword on the same line (labels list per 100 g first). */
function after(line: string, keyword: RegExp): number | undefined {
  const m = line.match(new RegExp(keyword.source + String.raw`[^\d<]*<?\s*` + NUM, "i"));
  return m ? toNum(m[1]) : undefined;
}

/**
 * Read a Dutch or English nutrition table from OCR text. OCR is imperfect,
 * so every value is shown for the person to check before saving.
 */
export function parseLabel(text: string): LabelValues {
  const out: LabelValues = {};
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.replace(/[|]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const low = line.toLowerCase();

    // Energy: prefer an explicit kcal value, else convert kJ.
    if (out.kcal === undefined && /energie|energy|kcal|kj/.test(low)) {
      const both = `${line} ${lines[i + 1] ?? ""}`;
      const kcal = both.match(new RegExp(NUM + String.raw`\s*kcal`, "i"));
      const kj = both.match(new RegExp(NUM + String.raw`\s*kj`, "i"));
      if (kcal) out.kcal = toNum(kcal[1]);
      else if (kj) out.kcal = Math.round(toNum(kj[1]) / 4.184);
    }
    if (/verzadigd|saturat|onverzadigd|enkelvoudig|meervoudig/.test(low)) continue; // sub-lines of fat
    if (out.sugar === undefined && /suiker|sugar/.test(low)) out.sugar = after(line, /(?:suikers?|sugars?)/);
    else if (out.fat === undefined && /^(?:vet|vetten|fat|totaal vet)\b/.test(low)) out.fat = after(line, /(?:vetten|vet|fat)/);
    else if (out.carbs === undefined && /koolhydra|carbohydrate/.test(low)) out.carbs = after(line, /(?:koolhydraten|koolhydraat|carbohydrates?)/);
    else if (out.fiber === undefined && /vezel|fibre|fiber/.test(low)) out.fiber = after(line, /(?:voedingsvezels?|vezels?|fibres?|fibers?)/);
    else if (out.protein === undefined && /eiwit|protein/.test(low)) out.protein = after(line, /(?:eiwitten|eiwit|proteins?)/);
    else if (out.salt === undefined && /^(?:zout|salt)\b/.test(low)) out.salt = after(line, /(?:zout|salt)/);

    if (out.serving === undefined) {
      const s = line.match(new RegExp(String.raw`(?:portie|serving|per stuk|per reep)[^\d]{0,20}` + NUM + String.raw`\s*g\b`, "i"));
      if (s) out.serving = toNum(s[1]);
    }
  }
  // Sanity limits per 100 g; drop values OCR clearly misread.
  const max: Record<keyof LabelValues, number> = { kcal: 900, protein: 100, carbs: 100, fat: 100, fiber: 100, sugar: 100, salt: 100, serving: 2000 };
  for (const k of Object.keys(out) as (keyof LabelValues)[]) {
    const v = out[k];
    if (v === undefined || !Number.isFinite(v) || v < 0 || v > max[k]) delete out[k];
  }
  return out;
}
