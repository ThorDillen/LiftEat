import { OFF_HEADERS, cleanBrand, type ProductHit } from "@/lib/off";
import { offFrontImage } from "@/lib/foodImage";

export const runtime = "nodejs";

/** Search Open Food Facts by product name. Returns names only; details come from /api/food/product. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 100) ?? "";
  if (q.length < 2) return Response.json({ hits: [] });

  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=20&langs=nl,en`;
  let res: Response;
  try {
    res = await fetch(url, { headers: OFF_HEADERS, next: { revalidate: 86400 } });
  } catch {
    return Response.json({ error: "De productdatabase is niet bereikbaar." }, { status: 502 });
  }
  if (!res.ok) return Response.json({ error: "Zoeken lukte niet, probeer het opnieuw." }, { status: 502 });

  const data = await res.json();
  const seen = new Set<string>();
  const hits: ProductHit[] = [];
  for (const h of Array.isArray(data?.hits) ? data.hits : []) {
    const name = String(h.product_name_nl || h.product_name || "").trim();
    const code = String(h.code ?? "");
    if (!name || !code || seen.has(code)) continue;
    seen.add(code);
    const image = offFrontImage(code, h.images?.selected?.front);
    hits.push({ code, name, brand: cleanBrand(h.brands), ...(image ? { image } : {}) });
  }
  return Response.json({ hits });
}
