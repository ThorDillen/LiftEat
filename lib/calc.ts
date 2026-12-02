import type { Goals } from "./types";
import { kcalPerMin } from "./workouts";

export type Sex = "man" | "vrouw";
export type GymDays = "0" | "1-2" | "3-4" | "5-6" | "7";
export type Aim = "bulken" | "gelijk" | "cutten" | "vet";
export type WeightUnit = "kg" | "lbs";
export type HeightUnit = "cm" | "inch";

export interface Profile {
  /** Always stored in kg and cm; the units only change how they are shown. */
  weightKg: number;
  heightCm: number;
  age: number;
  sex: Sex;
  gymDays: GymDays;
  aim: Aim;
  weightUnit?: WeightUnit;
  heightUnit?: HeightUnit;
}

/** Activity factor by gym visits per week (standard activity levels). */
export const GYM_DAYS: Record<GymDays, { label: string; factor: number; perWeek: number }> = {
  "0": { label: "0×", factor: 1.2, perWeek: 0 },
  "1-2": { label: "1–2×", factor: 1.375, perWeek: 1.5 },
  "3-4": { label: "3–4×", factor: 1.55, perWeek: 3.5 },
  "5-6": { label: "5–6×", factor: 1.725, perWeek: 5.5 },
  "7": { label: "7×", factor: 1.9, perWeek: 7 },
};

/** Display order (object keys like "0" and "7" would otherwise sort first). */
export const GYM_DAYS_ORDER: GymDays[] = ["0", "1-2", "3-4", "5-6", "7"];

export const AIMS: Record<Aim, { label: string; hint: string; change: number }> = {
  bulken: { label: "Bulken", hint: "spier opbouwen, +10%", change: 0.1 },
  gelijk: { label: "Gelijk blijven", hint: "je gewicht houden", change: 0 },
  cutten: { label: "Cutten", hint: "rustig afvallen, spieren behouden, −15%", change: -0.15 },
  vet: { label: "Vet verliezen", hint: "sneller afvallen, −25%", change: -0.25 },
};

/** A typical gym session: 75 minutes at a moderate intensity (MET 4.5) for this body weight. */
export const typicalWorkoutKcal = (weightKg: number) => Math.round(75 * kcalPerMin(4.5, weightKg));

export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

/** Resting energy use (Mifflin-St Jeor). */
export function bmr(p: Profile): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "man" ? 5 : -161);
}

/** Average daily energy use, gym visits included. */
export const maintenance = (p: Profile) => bmr(p) * GYM_DAYS[p.gymDays].factor;

const round = (v: number, to: number) => Math.round(v / to) * to;

export interface CalcResult {
  /** Average per day over a week. */
  average: Goals;
  /**
   * Stored as the daily goal: the average minus the share of a typical
   * workout. On a training day the app adds that workout's calories (60%
   * of them as carbohydrates), so a normal week averages out to `average`.
   */
  restDay: Goals;
  /** What a typical training day comes to. */
  trainingDayKcal: number;
  maintenance: number;
}

/**
 * Daily targets. Protein is set per kg body weight (higher while losing,
 * to protect muscle), fat at 0.8 g/kg with a floor of 20% of calories,
 * and carbohydrates fill the rest.
 */
export function calculate(p: Profile): CalcResult {
  const keep = maintenance(p);
  const kcal = round(Math.max(keep * (1 + AIMS[p.aim].change), bmr(p) * 1.05), 10);
  const protein = Math.round(p.weightKg * (p.aim === "cutten" || p.aim === "vet" ? 2.2 : 1.8));
  const fat = Math.round(Math.max(p.weightKg * 0.8, (kcal * 0.2) / 9));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));

  const session = typicalWorkoutKcal(p.weightKg);
  const share = (session * GYM_DAYS[p.gymDays].perWeek) / 7;
  const restKcal = round(kcal - share, 10);
  const restCarbs = Math.max(0, Math.round(carbs - (share * 0.6) / 4));
  return {
    average: { kcal, protein, carbs, fat },
    restDay: { kcal: restKcal, protein, carbs: restCarbs, fat },
    trainingDayKcal: restKcal + session,
    maintenance: round(keep, 10),
  };
}

/** Expected change in body weight per week, in kg (7700 kcal ≈ 1 kg). */
export const weeklyChangeKg = (p: Profile) => ((calculate(p).average.kcal - maintenance(p)) * 7) / 7700;

export function validProfile(p: Partial<Profile>): p is Profile {
  return (
    !!p.sex && !!p.gymDays && !!p.aim &&
    (p.weightKg ?? 0) >= 30 && (p.weightKg ?? 0) <= 300 &&
    (p.heightCm ?? 0) >= 120 && (p.heightCm ?? 0) <= 230 &&
    (p.age ?? 0) >= 14 && (p.age ?? 0) <= 100
  );
}
