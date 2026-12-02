/** A small line chart over dates: one or two series, with min/max and first/last date labels. */

export interface Series {
  points: { date: string; value: number }[];
  color: string;
  label?: string;
  /** Draw as a dashed line (e.g. an estimate). */
  dashed?: boolean;
}

interface Props {
  series: Series[];
  format: (v: number) => string;
  /** Extra room above and below the data, in data units. */
  margin?: number;
  ariaLabel: string;
}

const time = (d: string) => new Date(`${d}T12:00:00`).getTime();
const shortDate = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString("nl-NL", { day: "numeric", month: "short" });

export default function LineChart({ series, format, margin = 0.5, ariaLabel }: Props) {
  const all = series.flatMap((s) => s.points);
  if (all.length < 2) return null;
  const W = 600, H = 160, pad = 8;
  const dates = all.map((p) => p.date).sort();
  const t0 = time(dates[0]);
  const t1 = time(dates[dates.length - 1]);
  const lo = Math.min(...all.map((p) => p.value)) - margin;
  const hi = Math.max(...all.map((p) => p.value)) + margin;
  const x = (d: string) => pad + ((time(d) - t0) / Math.max(1, t1 - t0)) * (W - pad * 2);
  const y = (v: number) => pad + (1 - (v - lo) / Math.max(0.1, hi - lo)) * (H - pad * 2);

  return (
    <>
      <div className="wchart">
        <div className="wchart-y mu small"><span>{format(hi - margin)}</span><span>{format(lo + margin)}</span></div>
        <div className="wchart-plot">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={ariaLabel}>
            {series.map((s, i) => (
              <path
                key={i} fill="none" stroke={s.color} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinejoin="round"
                strokeDasharray={s.dashed ? "6 5" : undefined}
                d={[...s.points].sort((a, b) => a.date.localeCompare(b.date)).map((p, j) => `${j ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ")}
              />
            ))}
          </svg>
          {series.filter((s) => !s.dashed).flatMap((s) =>
            s.points.map((p) => (
              <i
                key={`${s.color}${p.date}`} className="wdot" title={`${shortDate(p.date)}: ${format(p.value)}`}
                style={{ left: `${(x(p.date) / W) * 100}%`, top: `${(y(p.value) / H) * 100}%`, background: s.color }}
              />
            )),
          )}
          <div className="wchart-x mu small"><span>{shortDate(dates[0])}</span><span>{shortDate(dates[dates.length - 1])}</span></div>
        </div>
      </div>
      {series.some((s) => s.label) && (
        <div className="legend-row mu small">
          {series.filter((s) => s.label).map((s) => (
            <span key={s.label}><i className={s.dashed ? "key dashed" : "key"} style={{ borderColor: s.color }} />{s.label}</span>
          ))}
        </div>
      )}
    </>
  );
}
