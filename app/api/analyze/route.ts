import { createHash, timingSafeEqual } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { AnalyzeResponse } from "@/lib/types";

export const runtime = "nodejs";

const client = new Anthropic();

const MealSchema = z.object({
  items: z.array(
    z.object({
      name: z.string().describe("Dutch product name, e.g. 'Spaghetti (gekookt)'"),
      grams: z.number().describe("Estimated portion in grams"),
      kcal: z.number(),
      protein: z.number().describe("grams"),
      carbs: z.number().describe("grams"),
      fat: z.number().describe("grams"),
    }),
  ),
  note: z.string().describe("One short sentence in Dutch: a tip or what was uncertain"),
});

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const PROMPT = `Je bent een voedingsexpert. Schat de voedingswaarden van de maaltijd.
Splits de maaltijd in losse onderdelen met een realistische portie in gram en gebruik Nederlandse productnamen.
Geef per onderdeel de calorieën, eiwitten, koolhydraten en vetten voor die portie.
Is er geen eten te zien of beschreven, geef dan een lege lijst en leg in de notitie uit waarom.`;

const digest = (s: string) => createHash("sha256").update(s).digest();

/**
 * The analysis spends the owner's API credit, so a deployed app requires the
 * ACCESS_CODE set on the server. Locally (npm run dev) it may be left empty.
 */
function checkAccess(req: Request): Response | null {
  const expected = process.env.ACCESS_CODE;
  if (!expected) {
    if (process.env.NODE_ENV === "production") {
      return Response.json({ error: "Stel eerst ACCESS_CODE in op de server." }, { status: 503 });
    }
    return null;
  }
  const given = req.headers.get("x-access-code") ?? "";
  if (!timingSafeEqual(digest(given), digest(expected))) {
    return Response.json({ error: "Toegangscode klopt niet.", code: "access" }, { status: 401 });
  }
  return null;
}

/** Lets the app hide the photo feature when no API key is configured. */
export function GET() {
  return Response.json({ enabled: Boolean(process.env.ANTHROPIC_API_KEY) });
}

export async function POST(req: Request) {
  const denied = checkAccess(req);
  if (denied) return denied;

  let body: { image?: string; mediaType?: string; description?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Ongeldig verzoek." }, { status: 400 });
  }

  const description = (body.description ?? "").trim().slice(0, 800);
  const image = body.image;
  if (!image && !description) {
    return Response.json({ error: "Stuur een foto of een beschrijving." }, { status: 400 });
  }

  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  if (image) {
    const mediaType = body.mediaType as ImageType;
    if (!IMAGE_TYPES.includes(mediaType)) {
      return Response.json({ error: "Gebruik een JPG-, PNG-, WebP- of GIF-foto." }, { status: 400 });
    }
    if ((image.length * 3) / 4 > MAX_IMAGE_BYTES) {
      return Response.json({ error: "De foto is te groot (max. 5 MB)." }, { status: 413 });
    }
    content.push({ type: "image", source: { type: "base64", media_type: mediaType, data: image } });
  }
  content.push({
    type: "text",
    text: description ? `${PROMPT}\n\nBeschrijving van de gebruiker:\n"""${description}"""` : PROMPT,
  });

  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "low", format: zodOutputFormat(MealSchema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content }],
    });

    if (response.stop_reason === "refusal") {
      return Response.json({ error: "Hier kan de AI geen inschatting van maken." }, { status: 422 });
    }
    const parsed = response.parsed_output;
    if (!parsed) {
      return Response.json({ error: "Het antwoord was onleesbaar. Probeer het opnieuw." }, { status: 502 });
    }
    const result: AnalyzeResponse = {
      items: parsed.items.filter((i) => i.grams > 0),
      note: parsed.note,
    };
    return Response.json(result);
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return Response.json({ error: "De server heeft geen geldige ANTHROPIC_API_KEY." }, { status: 500 });
    }
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Even te druk. Probeer het over een minuut opnieuw." }, { status: 429 });
    }
    if (error instanceof Anthropic.BadRequestError) {
      return Response.json({ error: "Deze foto kan niet gelezen worden." }, { status: 400 });
    }
    if (error instanceof Anthropic.APIError) {
      console.error("Claude API error", error.status, error.message);
      return Response.json({ error: "De AI is even niet bereikbaar." }, { status: 502 });
    }
    throw error;
  }
}
