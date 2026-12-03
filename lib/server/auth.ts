import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const digest = (s: string) => createHash("sha256").update(s).digest();

/**
 * Who may use the paid/limited AI routes. With Supabase configured, the
 * request must carry the signed-in user's access token. Without it, an
 * ACCESS_CODE protects a deployed app (left empty, it is open locally).
 * Returns an error response, or null when the request may go ahead.
 */
export async function requireUser(req: Request): Promise<Response | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && key) {
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!token) return Response.json({ error: "Log eerst in.", code: "login" }, { status: 401 });
    const sb = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await sb.auth.getUser(token);
    if (error || !data.user) return Response.json({ error: "Log opnieuw in.", code: "login" }, { status: 401 });
    return null;
  }
  const expected = process.env.ACCESS_CODE;
  if (!expected) {
    return process.env.NODE_ENV === "production"
      ? Response.json({ error: "Stel eerst ACCESS_CODE in op de server." }, { status: 503 })
      : null;
  }
  const given = req.headers.get("x-access-code") ?? "";
  return timingSafeEqual(digest(given), digest(expected))
    ? null
    : Response.json({ error: "Toegangscode klopt niet.", code: "access" }, { status: 401 });
}
