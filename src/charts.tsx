/** Small, honest charts drawn from the records and the signals. */

export function Sparkline({ values, unit, currency = "₦", w = 132, h = 40 }: { values: number[]; unit: "money" | "pct"; currency?: string; w?: number; h?: number }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [4 + (i * (w - 8)) / (values.length - 1), 4 + (1 - (v - min) / span) * (h - 14)] as const);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const up = values.at(-1)! >= values[0]!;
  const bad = unit === "money" ? up : !up;
  const last = values.at(-1)!;
  const label = unit === "money" ? `${currency}${Math.round(last).toLocaleString("en-US")}` : `${Math.round(last)}%`;
  const [lx, ly] = pts.at(-1)!;
  return (
    <figure className="spark" aria-label={`Trend, now ${label}`}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <path d={`${d} L${w - 4} ${h - 6} L4 ${h - 6}Z`} className={`spark__area ${bad ? "is-bad" : "is-good"}`} />
        <path d={d} className={`spark__line ${bad ? "is-bad" : "is-good"}`} />
        <circle cx={lx} cy={ly} r="3" className={`spark__dot ${bad ? "is-bad" : "is-good"}`} />
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export function CityBars({ rows, kind }: { rows: { city: string; mid: number; n: number }[]; kind: "cost" | "demand" }) {
  const max = Math.max(...rows.map((r) => Math.abs(kind === "cost" ? r.mid : r.n)), 1);
  return (
    <div className="bars" role="table" aria-label="By city">
      {rows.map((r) => {
        const v = kind === "cost" ? r.mid : r.n;
        return (
          <div className="bars__row" role="row" key={r.city}>
            <span className="bars__city" role="cell">{r.city}</span>
            <span className="bars__track" role="cell">
              <span className={`bars__fill ${kind === "cost" && v >= 10 ? "is-hot" : ""}`} style={{ width: `${Math.max(4, (Math.abs(v) / max) * 100)}%` }} />
            </span>
            <span className="bars__val" role="cell">{kind === "cost" ? `${v > 0 ? "+" : ""}${Math.round(v)}%` : `${r.n} shops`}</span>
          </div>
        );
      })}
    </div>
  );
}
