import type { Goals } from "./types";

export type Sex = "man" | "vrouw";
export type Activity = "zittend" | "licht" | "actief" | "zeer";
export type Aim = "bulken" | "gelijk" | "cutten" | "vet";

export interface Profile {
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  activity: Activity;
  aim: Aim;
}

/**
 * Daily-life activity outside the gym. Workouts are logged in the app and
 * add their own calories on training days, so they are not counted here.
 */
export const ACTIVITY: Record<Activity, { label: string; hint: string; factor: number }> = {
  zittend: { label: "Zittend", hint: "kantoor of school, weinig lopen", factor: 1.2 },
  licht: { label: "Licht actief", hint: "± 6.000–8.000 stappen per dag", factor: 1.375 },
  actief: { label: "Actief", hint: "veel staan of lopen, ± 10.000 stappen", factor: 1.55 },
  zeer: { label: "Zeer actief", hint: "zwaar fysiek werk", factor: 1.725 },
};

export const AIMS: Record<Aim, { label: string; hint: string; change: number }> = {
  bulken: { label: "Bulken", hint: "spier opbouwen, +10%", change: 0.1 },
  gelijk: { label: "Gelijk blijven", hint: "je gewicht houden", change: 0 },
  cutten: { label: "Cutten", hint: "rustig afvallen, spieren behouden, −15%", change: -0.15 },
  vet: { label: "Vet verliezen", hint: "sneller afvallen, −25%", change: -0.25 },
};

/** Resting energy use (Mifflin-St Jeor). */
export function bmr(p: Profile): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "man" ? 5 : -161);
}

/** Energy use on a rest day, before the goal adjustment. */
export const maintenance = (p: Profile) => bmr(p) * ACTIVITY[p.activity].factor;

const round = (v: number, to: number) => Math.round(v / to) * to;

/**
 * Daily targets. Protein is set per kg body weight (higher while losing,
 * to protect muscle), fat at 0.8 g/kg with a floor of 20% of calories,
 * and carbohydrates fill the rest.
 */
export function goalsFor(p: Profile): Goals & { maintenance: number; bmr: number } {
  const keep = maintenance(p);
  const kcal = round(Math.max(keep * (1 + AIMS[p.aim].change), bmr(p) * 1.05), 10);
  const protein = Math.round(p.weightKg * (p.aim === "cutten" || p.aim === "vet" ? 2.2 : 1.8));
  const fat = Math.round(Math.max(p.weightKg * 0.8, (kcal * 0.2) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, carbs, fat, maintenance: round(keep, 10), bmr: Math.round(bmr(p)) };
}

/** Expected change in body weight per week, in kg (7700 kcal ≈ 1 kg). */
export const weeklyChangeKg = (p: Profile) => ((goalsFor(p).kcal - maintenance(p)) * 7) / 7700;

export function validProfile(p: Partial<Profile>): p is Profile {
  return (
    !!p.sex && !!p.activity && !!p.aim &&
    (p.weightKg ?? 0) >= 30 && (p.weightKg ?? 0) <= 300 &&
    (p.heightCm ?? 0) >= 120 && (p.heightCm ?? 0) <= 230 &&
    (p.age ?? 0) >= 14 && (p.age ?? 0) <= 100
  );
}
