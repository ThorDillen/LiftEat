import { OFF_HEADERS, cleanBrand, isBarcode, type Product } from "@/lib/off";

export const runtime = "nodejs";

/** Numbers from Open Food Facts, rounded (it sends values like 4.3000001907349). */
const num = (v: unknown) => {
  const n = typeof v === "number" && Number.isFinite(v) ? v : Number(v) || 0;
  return Math.round(n * 100) / 100;
};

/** Nutrition per 100 g for one product, by barcode. */
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!isBarcode(code)) return Response.json({ error: "Ongeldige barcode." }, { status: 400 });

  const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=code,product_name,product_name_nl,brands,nutriments,serving_quantity,image_front_small_url`;
  let res: Response;
  try {
    res = await fetch(url, { headers: OFF_HEADERS, next: { revalidate: 86400 } });
  } catch {
    return Response.json({ error: "De productdatabase is niet bereikbaar." }, { status: 502 });
  }
  const data = res.ok ? await res.json() : null;
  const p = data?.status === 1 ? data.product : null;
  if (!p) return Response.json({ error: "Dit product staat nog niet in de database.", code: "not_found" }, { status: 404 });

  const n = p.nutriments ?? {};
  const kcal = num(n["energy-kcal_100g"]) || num(n["energy_100g"]) / 4.184;
  if (!kcal && !num(n.proteins_100g) && !num(n.carbohydrates_100g)) {
    return Response.json({ error: "Van dit product zijn de voedingswaarden niet bekend.", code: "no_nutrition" }, { status: 404 });
  }
  const product: Product = {
    code: String(p.code ?? code),
    name: String(p.product_name_nl || p.product_name || "Onbekend product").trim(),
    brand: cleanBrand(p.brands),
    per100: {
      kcal, protein: num(n.proteins_100g), carbs: num(n.carbohydrates_100g), fat: num(n.fat_100g),
      // Details only when the product lists them; "unknown" is not "zero".
      ...(n.fiber_100g !== undefined ? { fiber: num(n.fiber_100g) } : {}),
      ...(n.sugars_100g !== undefined ? { sugar: num(n.sugars_100g) } : {}),
      ...(n.salt_100g !== undefined ? { salt: num(n.salt_100g) } : {}),
    },
    serving: num(p.serving_quantity) || null,
    ...(typeof p.image_front_small_url === "string" && p.image_front_small_url.startsWith("https://images.openfoodfacts.org/")
      ? { image: p.image_front_small_url } : {}),
  };
  return Response.json(product);
}
