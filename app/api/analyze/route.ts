import { z } from "zod";
import type { AnalyzeResponse } from "@/lib/types";
import { requireUser } from "@/lib/server/auth";
import { VisionError, askVision, visionEnabled, type ImageInput } from "@/lib/server/vision";

export const runtime = "nodejs";

const MealSchema = z.object({
  items: z.array(
    z.object({
      name: z.string().describe("Dutch product name, e.g. 'Spaghetti (gekookt)'"),
      grams: z.number().describe("Estimated portion in grams"),
      kcal: z.number(),
      protein: z.number().describe("grams"),
      carbs: z.number().describe("grams"),
      fat: z.number().describe("grams"),
      fiber: z.number().describe("grams"),
      sugar: z.number().describe("grams"),
      salt: z.number().describe("grams"),
    }),
  ),
  note: z.string().describe("One short sentence in Dutch: a tip or what was uncertain"),
});

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const PROMPT = `Je bent een voedingsexpert. Schat de voedingswaarden van de maaltijd.
Splits de maaltijd in losse onderdelen met een realistische portie in gram en gebruik Nederlandse productnamen.
Schat porties aan de hand van het bord, bestek en de verpakking als die te zien zijn.
Geef per onderdeel de calorieën, eiwitten, koolhydraten, vetten, vezels, suikers en zout voor die portie.
Is er geen eten te zien of beschreven, geef dan een lege lijst en leg in de notitie uit waarom.`;

/** Lets the app show the photo feature only when an AI is configured. */
export function GET() {
  return Response.json({ enabled: visionEnabled() });
}

export async function POST(req: Request) {
  const denied = await requireUser(req);
  if (denied) return denied;

  let body: { image?: string; mediaType?: string; description?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Ongeldig verzoek." }, { status: 400 });
  }
  const description = (body.description ?? "").trim().slice(0, 800);
  if (!body.image && !description) return Response.json({ error: "Stuur een foto of een beschrijving." }, { status: 400 });

  let image: ImageInput | undefined;
  if (body.image) {
    const mediaType = body.mediaType as ImageInput["mediaType"];
    if (!IMAGE_TYPES.includes(mediaType)) return Response.json({ error: "Gebruik een JPG-, PNG- of WebP-foto." }, { status: 400 });
    if ((body.image.length * 3) / 4 > MAX_IMAGE_BYTES) return Response.json({ error: "De foto is te groot (max. 5 MB)." }, { status: 413 });
    image = { data: body.image, mediaType };
  }

  try {
    const parsed = await askVision(MealSchema, description ? `${PROMPT}\n\nBeschrijving van de gebruiker:\n"""${description}"""` : PROMPT, image);
    const result: AnalyzeResponse = { items: parsed.items.filter((i) => i.grams > 0), note: parsed.note };
    return Response.json(result);
  } catch (e) {
    if (e instanceof VisionError) return Response.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
