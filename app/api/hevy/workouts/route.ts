export const runtime = "nodejs";

const HEVY_URL = "https://api.hevyapp.com/v1/workouts";

/** Proxies the user's latest Hevy workouts so the API key stays on the server. */
export async function GET() {
  const key = process.env.HEVY_API_KEY;
  if (!key) {
    return Response.json(
      { error: "Hevy is nog niet gekoppeld: zet HEVY_API_KEY in .env.local.", code: "not_configured" },
      { status: 503 },
    );
  }

  let res: Response;
  try {
    res = await fetch(`${HEVY_URL}?page=1&pageSize=10`, {
      headers: { "api-key": key, accept: "application/json" },
      cache: "no-store",
    });
  } catch {
    return Response.json({ error: "Hevy is niet bereikbaar." }, { status: 502 });
  }

  if (res.status === 401 || res.status === 403) {
    return Response.json({ error: "Je Hevy API-sleutel klopt niet of is verlopen.", code: "bad_key" }, { status: 502 });
  }
  if (!res.ok) {
    return Response.json({ error: `Hevy gaf een fout (${res.status}).` }, { status: 502 });
  }
  const data = await res.json();
  return Response.json({ workouts: Array.isArray(data?.workouts) ? data.workouts : [] });
}
