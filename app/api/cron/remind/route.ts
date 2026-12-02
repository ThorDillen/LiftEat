import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { WebPushError, sendNotification, setVapidDetails, type PushSubscription } from "web-push";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** "Today" for the reminder, in the users' time zone. */
const TIME_ZONE = "Europe/Amsterdam";

/**
 * Daily job (Vercel Cron, see vercel.json): send a reminder to every device
 * whose user has logged no food today. Only Vercel knows CRON_SECRET.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (!secret || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  if (!url || !serviceKey || !vapidPublic || !vapidPrivate) {
    return Response.json({ error: "not configured" }, { status: 503 });
  }
  setVapidDetails("https://lifteat-pi.vercel.app", vapidPublic, vapidPrivate);
  const sb = createClient(url, serviceKey, { auth: { persistSession: false } });

  const { data: subs, error } = await sb.from("push_subscriptions").select("endpoint, user_id, subscription");
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!subs?.length) return Response.json({ sent: 0, skipped: 0, removed: 0 });

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
  const userIds = [...new Set(subs.map((s) => s.user_id as string))];
  const { data: rows, error: e2 } = await sb.from("user_data").select("user_id, data").in("user_id", userIds);
  if (e2) return Response.json({ error: e2.message }, { status: 500 });
  const logged = new Set(
    (rows ?? []).filter((r) => (r.data?.days?.[today]?.length ?? 0) > 0).map((r) => r.user_id as string),
  );

  const payload = JSON.stringify({
    title: "Lift & Eet",
    body: "Je hebt vandaag nog niets gelogd. Even je eten bijwerken?",
    url: "/",
  });
  let sent = 0, skipped = 0, removed = 0;
  await Promise.all(
    subs.map(async (s) => {
      if (logged.has(s.user_id)) return void skipped++;
      try {
        await sendNotification(s.subscription as PushSubscription, payload, { TTL: 4 * 3600 });
        sent++;
      } catch (err) {
        // The device unsubscribed or the subscription expired: forget it.
        if (err instanceof WebPushError && (err.statusCode === 404 || err.statusCode === 410)) {
          await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
          removed++;
        } else {
          console.error("push failed", err instanceof WebPushError ? err.statusCode : err);
        }
      }
    }),
  );
  return Response.json({ sent, skipped, removed });
}
