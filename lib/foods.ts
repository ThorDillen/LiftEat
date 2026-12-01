/** Basic foods per 100 g: [kcal, protein, carbs, fat]. Approximate values. */
export const FOODS: Record<string, [number, number, number, number]> = {
  Havermout: [389, 17, 66, 7],
  Kipfilet: [165, 31, 0, 3.6],
  "Rijst (gekookt)": [130, 2.7, 28, 0.3],
  "Pasta (gekookt)": [158, 5.8, 31, 0.9],
  Banaan: [89, 1.1, 23, 0.3],
  Appel: [52, 0.3, 14, 0.2],
  "Magere kwark": [62, 11, 4, 0.2],
  "Griekse yoghurt": [97, 9, 4, 5],
  Ei: [143, 13, 1, 10],
  Volkorenbrood: [247, 13, 41, 3.4],
  Pindakaas: [588, 25, 20, 50],
  Zalm: [208, 20, 0, 13],
  Broccoli: [34, 2.8, 7, 0.4],
  "Halfvolle melk": [46, 3.5, 4.8, 1.5],
  Avocado: [160, 2, 9, 15],
  "Whey proteïne": [400, 80, 8, 6],
  Rundergehakt: [250, 26, 0, 17],
  "Aardappel (gekookt)": [87, 1.9, 20, 0.1],
  "Kaas 48+": [356, 25, 0, 28],
  Amandelen: [579, 21, 22, 50],
};

export function foodFor(name: string, grams: number) {
  const [kcal, protein, carbs, fat] = FOODS[name].map((v) => (v * grams) / 100);
  return { kcal, protein, carbs, fat };
}
