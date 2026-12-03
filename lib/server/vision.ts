import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { ApiError, GoogleGenAI } from "@google/genai";
import { z } from "zod";

/**
 * Vision AI for food photos. Gemini (free tier) when GEMINI_API_KEY is set,
 * otherwise Claude when ANTHROPIC_API_KEY is set.
 */
export const visionEnabled = () => Boolean(process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY);

export class VisionError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export interface ImageInput {
  data: string; // base64
  mediaType: "image/jpeg" | "image/png" | "image/webp";
}

/** Ask for JSON matching `schema` about an optional image plus a prompt. */
export async function askVision<T extends z.ZodType>(schema: T, prompt: string, image?: ImageInput): Promise<z.infer<T>> {
  if (process.env.GEMINI_API_KEY) return askGemini(schema, prompt, image);
  if (process.env.ANTHROPIC_API_KEY) return askClaude(schema, prompt, image);
  throw new VisionError("De AI is nog niet ingesteld.", 503);
}

async function askGemini<T extends z.ZodType>(schema: T, prompt: string, image?: ImageInput): Promise<z.infer<T>> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  try {
    const res = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: [{
        role: "user",
        parts: [...(image ? [{ inlineData: { mimeType: image.mediaType, data: image.data } }] : []), { text: prompt }],
      }],
      config: { responseMimeType: "application/json", responseJsonSchema: z.toJSONSchema(schema) },
    });
    const parsed = schema.safeParse(JSON.parse(res.text ?? ""));
    if (!parsed.success) throw new VisionError("Het antwoord was onleesbaar. Probeer het opnieuw.", 502);
    return parsed.data;
  } catch (e) {
    if (e instanceof VisionError) throw e;
    if (e instanceof SyntaxError) throw new VisionError("Het antwoord was onleesbaar. Probeer het opnieuw.", 502);
    if (e instanceof ApiError) {
      if (e.status === 429) throw new VisionError("Het gratis AI-tegoed is even op. Probeer het over een minuut opnieuw.", 429);
      if (e.status === 400) throw new VisionError("Deze foto kan niet gelezen worden.", 400);
      if (e.status === 401 || e.status === 403) throw new VisionError("De server heeft geen geldige GEMINI_API_KEY.", 500);
      console.error("Gemini error", e.status, e.message);
      throw new VisionError("De AI is even niet bereikbaar.", 502);
    }
    console.error("Gemini request failed", e);
    throw new VisionError("De AI is even niet bereikbaar.", 502);
  }
}

async function askClaude<T extends z.ZodType>(schema: T, prompt: string, image?: ImageInput): Promise<z.infer<T>> {
  const client = new Anthropic();
  const content: Anthropic.Beta.BetaContentBlockParam[] = [
    ...(image ? [{ type: "image" as const, source: { type: "base64" as const, media_type: image.mediaType, data: image.data } }] : []),
    { type: "text", text: prompt },
  ];
  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      output_config: { effort: "low", format: zodOutputFormat(schema) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      messages: [{ role: "user", content }],
    });
    if (response.stop_reason === "refusal") throw new VisionError("Hier kan de AI geen inschatting van maken.", 422);
    if (!response.parsed_output) throw new VisionError("Het antwoord was onleesbaar. Probeer het opnieuw.", 502);
    return response.parsed_output as z.infer<T>;
  } catch (e) {
    if (e instanceof VisionError) throw e;
    if (e instanceof Anthropic.AuthenticationError) throw new VisionError("De server heeft geen geldige ANTHROPIC_API_KEY.", 500);
    if (e instanceof Anthropic.RateLimitError) throw new VisionError("Even te druk. Probeer het over een minuut opnieuw.", 429);
    if (e instanceof Anthropic.BadRequestError) throw new VisionError("Deze foto kan niet gelezen worden.", 400);
    if (e instanceof Anthropic.APIError) throw new VisionError("De AI is even niet bereikbaar.", 502);
    throw e;
  }
}
