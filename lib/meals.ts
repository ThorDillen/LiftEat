import type { Meal } from "./types";

/** Best guess for the meal based on the time of day. */
export function guessMeal(): Meal {
  const h = new Date().getHours();
  return h < 11 ? "Ontbijt" : h < 15 ? "Lunch" : h < 20 ? "Diner" : "Snack";
}
