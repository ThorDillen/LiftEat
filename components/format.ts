export const fmt = (v: number) => Math.round(v || 0).toLocaleString("nl-NL");
export const fmt1 = (v: number) => (Math.round(v * 10) / 10).toLocaleString("nl-NL");
export const round1 = (v: number) => Math.round(v * 10) / 10;
