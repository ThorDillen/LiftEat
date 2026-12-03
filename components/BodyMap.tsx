/**
 * A drawn body (front and back) with the muscles an exercise trains lit up.
 * Original artwork built from simple shapes; the figure changes build for
 * "man" or "vrouw".
 */

export type Sex = "man" | "vrouw";
type Region =
  | "chest" | "deltFront" | "deltSide" | "deltRear" | "biceps" | "triceps" | "forearms" | "abs" | "obliques"
  | "quads" | "adductors" | "hamstrings" | "glutes" | "abductors" | "calves" | "traps" | "lats" | "lowerBack";

/** The Dutch muscle names used in lib/howto.ts, mapped to drawn regions. */
const REGIONS: Record<string, Region[]> = {
  "Borst": ["chest"], "Bovenkant borst": ["chest"], "Onderkant borst": ["chest"],
  "Schouders": ["deltFront", "deltSide", "deltRear"], "Voorkant schouders": ["deltFront"], "Zijkant schouders": ["deltSide"], "Achterkant schouders": ["deltRear"],
  "Biceps": ["biceps"], "Triceps": ["triceps"], "Onderarmen": ["forearms"],
  "Core": ["abs", "obliques"], "Schuine buikspieren": ["obliques"], "Heupbuigers": ["adductors"],
  "Bovenbenen": ["quads"], "Hamstrings": ["hamstrings"], "Billen": ["glutes"], "Buitenkant bovenbenen": ["abductors"], "Kuiten": ["calves"],
  "Benen": ["quads", "hamstrings", "calves"],
  "Rug": ["lats", "traps"], "Onderrug": ["lowerBack"], "Trapezius": ["traps"],
};

export const regionsFor = (muscles: string[]) => new Set(muscles.flatMap((m) => REGIONS[m] ?? []));

interface Shape { u?: boolean; r?: Region; e?: [number, number, number, number, number?]; d?: string; rect?: [number, number, number, number, number] }

/** Right half of the figure (mirrored for the left), in a 200×400 box. */
function half(view: "front" | "back", sex: Sex): Shape[] {
  const f = sex === "vrouw";
  const S = f ? 43 : 50; // shoulder
  const W = f ? 25 : 30; // waist
  const H = f ? 38 : 34; // hips
  const k = 100 + H * 0.52; // leg line
  const arm: Shape[] = [
    { r: view === "front" ? "biceps" : "triceps", e: [100 + S + 1, 128, f ? 7 : 8.5, 21, -8] },
    { r: "forearms", e: [100 + S + 6, 174, f ? 6.5 : 7.5, 24, -9] },
    { e: [100 + S + 10, 207, 5.5, 9] },
  ];
  const under: Shape[] = [
    { u: true, d: `M100 56 L${100 + S - 6} 78 L${100 + S - 1} 104 L${100 + W + 1} 150 L${100 + H} 186 L${100 + H + 1} 208 L100 222 Z` },
    { u: true, d: `M${100 + S - 6} 84 L${100 + S + 9} 88 L${100 + S + 16} 200 L${100 + S + 4} 202 L${100 + S - 5} 120 Z` },
    { u: true, d: `M102 204 L${100 + H + 1} 204 L${k + 14} 300 L${k + 11} 380 L${k - 6} 380 L${k - 10} 300 L102 240 Z` },
  ];
  const legs: Shape[] = [
    { e: [k, 303, 9, 8] },
    { e: [k + 2, 384, 7, 10] },
  ];
  if (view === "front") {
    return [
      ...under,
      { d: `M100 184 L${100 + H - 3} 184 L${100 + H + 1} 206 L100 220 Z` },
      { r: "traps", d: `M105 60 Q${100 + S - 16} 68 ${100 + S - 6} 80 L105 77 Z` },
      { r: "chest", d: `M101 79 C${100 + S * 0.5} 75 ${100 + S - 9} 79 ${100 + S - 11} ${f ? 98 : 95} C${100 + S - 11} ${f ? 114 : 108} ${100 + S * 0.5} ${f ? 122 : 118} 101 ${f ? 116 : 114} Z` },
      { r: "deltFront", e: [100 + S - 7, 94, f ? 9.5 : 11, 16, -18] },
      { r: "deltSide", e: [100 + S - 1, 92, 5, 12, -12] },
      ...arm,
      { r: "obliques", d: `M${100 + W - 7} 121 Q${100 + W + 1} 140 ${100 + W - 1} 160 Q${100 + H - 1} 176 ${100 + H - 5} 190 L${100 + W - 8} 188 Z` },
      { r: "abs", rect: [102, 120, W - 11, 20, 4] },
      { r: "abs", rect: [102, 142, W - 11, 20, 4] },
      { r: "abs", rect: [102, 164, W - 12, 24, 5] },
      { r: "quads", e: [k + 2, 252, f ? 15 : 15.5, 49, 4] },
      { r: "adductors", e: [106, 228, 5, 25, -4] },
      { r: "calves", e: [k + 2, 341, 8.5, 30, 2] },
      ...legs,
    ];
  }
  return [
    ...under,
    { d: `M100 184 L${100 + H - 3} 184 L${100 + H + 1} 206 L100 220 Z` },
    { r: "lats", d: `M103 100 C${100 + S - 12} 96 ${100 + S - 6} 116 ${100 + W + 3} 150 L${100 + W - 3} 174 Q108 160 103 140 Z` },
    { r: "traps", d: `M100 54 L${100 + S * 0.42} 72 L${100 + S - 9} 80 L104 124 L100 132 Z` },
    { r: "deltRear", e: [100 + S - 7, 94, f ? 9.5 : 11, 16, 18] },
    { r: "deltSide", e: [100 + S - 1, 92, 5, 12, 12] },
    ...arm,
    { r: "lowerBack", rect: [101, 146, 9, 42, 4] },
    { r: "glutes", e: [100 + H * 0.5, 206, H * 0.5 + (f ? 3 : 1), f ? 22 : 20] },
    { r: "abductors", e: [100 + H - 1, 194, 5.5, 12, -10] },
    { r: "hamstrings", e: [k + 1, 263, 14, 40, 3] },
    { r: "calves", e: [k + 1, 336, 11, 28, 2] },
    ...legs,
  ];
}

function Figure({ view, sex, primary, secondary }: { view: "front" | "back"; sex: Sex; primary: Set<Region>; secondary: Set<Region> }) {
  const shapes = half(view, sex);
  const fill = (r?: Region) => (!r ? "url(#bm-skin)" : primary.has(r) ? "url(#bm-hot)" : secondary.has(r) ? "url(#bm-warm)" : "url(#bm-muscle)");
  const draw = (s: Shape, i: number, base: boolean) => {
    const p = base
      ? { fill: "var(--bm-base)", stroke: "var(--bm-base)", strokeWidth: 7, strokeLinejoin: "round" as const }
      : s.u ? { fill: "var(--bm-s2)", stroke: "none" } : { fill: fill(s.r), stroke: "var(--bm-line)", strokeWidth: 1.2 };
    if (s.e) {
      const [cx, cy, rx, ry, rot = 0] = s.e;
      return <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} transform={`rotate(${rot} ${cx} ${cy})`} {...p} />;
    }
    if (s.rect) {
      const [x, y, w, h, rr] = s.rect;
      return <rect key={i} x={x} y={y} width={w} height={h} rx={rr} {...p} />;
    }
    return <path key={i} d={s.d} {...p} />;
  };
  const side = (base: boolean) => shapes.map((s, i) => draw(s, i, base));
  const headRx = sex === "vrouw" ? 15 : 16;
  return (
    <svg viewBox="20 6 160 396" className="bm-fig" aria-hidden="true">
      <g>
        {side(true)}
        <g transform="translate(200 0) scale(-1 1)">{side(true)}</g>
        <path d="M92 48 L108 48 L110 72 L90 72 Z" fill="var(--bm-base)" stroke="var(--bm-base)" strokeWidth={7} strokeLinejoin="round" />
      </g>
      <path d="M92 48 L108 48 L110 72 L90 72 Z" fill="url(#bm-skin)" />
      <ellipse cx={100} cy={32} rx={headRx} ry={20} fill="url(#bm-skin)" />
      {sex === "vrouw" && view === "back" && <path d="M84 30 Q100 6 116 30 L118 60 Q100 66 82 60 Z" fill="var(--bm-hair)" />}
      {side(false)}
      <g transform="translate(200 0) scale(-1 1)">{side(false)}</g>
    </svg>
  );
}

export default function BodyMap({ primary, secondary, sex }: { primary: string[]; secondary: string[]; sex: Sex }) {
  const p = regionsFor(primary);
  const s = new Set([...regionsFor(secondary)].filter((r) => !p.has(r)));
  return (
    <div className="bodymap">
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <radialGradient id="bm-hot" cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#ffb27a" /><stop offset=".45" stopColor="#ff6b2c" /><stop offset="1" stopColor="#b83a0c" />
          </radialGradient>
          <radialGradient id="bm-warm" cx="35%" cy="30%" r="80%">
            <stop offset="0" stopColor="#c98a5f" /><stop offset="1" stopColor="#6e3a1f" />
          </radialGradient>
          <radialGradient id="bm-muscle" cx="35%" cy="30%" r="85%">
            <stop offset="0" stopColor="var(--bm-m1)" /><stop offset="1" stopColor="var(--bm-m2)" />
          </radialGradient>
          <radialGradient id="bm-skin" cx="40%" cy="30%" r="80%">
            <stop offset="0" stopColor="var(--bm-s1)" /><stop offset="1" stopColor="var(--bm-s2)" />
          </radialGradient>
        </defs>
      </svg>
      <figure><Figure view="front" sex={sex} primary={p} secondary={s} /><figcaption>Voor</figcaption></figure>
      <figure><Figure view="back" sex={sex} primary={p} secondary={s} /><figcaption>Achter</figcaption></figure>
    </div>
  );
}
