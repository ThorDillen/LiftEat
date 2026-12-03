/** Open Food Facts: free, open product database (https://openfoodfacts.org). */

export interface ProductHit {
  code: string;
  name: string;
  brand: string;
  /** Small product photo (Open Food Facts), or a thumbnail for own products. */
  image?: string;
}

export interface Product extends ProductHit {
  /** Nutrients per 100 g. */
  per100: { kcal: number; protein: number; carbs: number; fat: number; fiber?: number; sugar?: number; salt?: number };
  /** Suggested portion in grams, when the product lists one. */
  serving: number | null;
}

/** Open Food Facts asks API users to identify their app. */
export const OFF_HEADERS = { "User-Agent": "LiftEat/0.1", accept: "application/json" };

/** Brands come as "xx:almhof" or plain text; make them readable. */
export function cleanBrand(b: unknown): string {
  const first = Array.isArray(b) ? b[0] : typeof b === "string" ? b.split(",")[0] : "";
  const b2 = String(first ?? "").replace(/^[a-z]{2}:/, "").trim();
  // Slugs such as "de-zaanse-hoeve" become "De Zaanse Hoeve".
  return /^[a-z0-9-]+$/.test(b2) && b2.includes("-")
    ? b2.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")
    : b2;
}

export const isBarcode = (s: string) => /^\d{8,14}$/.test(s);
