/**
 * Money at stake: what a collective discovery means for ONE shop, in its own
 * currency. Worked out on the device from the shop's private records; the
 * network only contributes the rounded, anonymous rate of change.
 */
import type { Discovery } from "./collective.ts";
import type { Row } from "./records.ts";

export interface Impact {
  item: string;
  /** Units bought in a typical month (last 4 weeks). */
  monthlyUnits: number;
  unitNow: number;
  monthlySpend: number;
  /** Expected rise over the next month, from the network (percent). */
  rise: number;
  extraMonth: number;
  ahead: { weeks: number; units: number; saves: number };
  perishable: boolean;
}

const DAY = 86_400_000;
const PERISHABLE = /tomato|pepper|onion|bread|egg|fish|meat|chicken|milk|fruit|vegetable|leaf/;

export function impact(rows: Row[], d: Discovery, today: string): Impact | null {
  if (d.kind !== "cost") return null;
  const end = Date.parse(today);
  const bought = rows.filter((r) => r.type === "purchase" && r.item === d.item && end - Date.parse(r.date) < 28 * DAY);
  if (!bought.length) return null;
  const monthlyUnits = bought.reduce((s, r) => s + r.qty, 0);
  const recent = bought.filter((r) => end - Date.parse(r.date) < 14 * DAY);
  const unitNow = (recent.length ? recent : bought).reduce((s, r) => s + r.unitPrice, 0) / (recent.length || bought.length);
  // The network's pace: the typical change in the cities where it is rising.
  const hot = d.byCity.filter((c) => d.cities.includes(c.city)).map((c) => c.mid);
  const rise = hot.length ? hot.reduce((a, b) => a + b, 0) / hot.length : 0;
  if (rise <= 0) return null;
  const monthlySpend = Math.round(monthlyUnits * unitNow);
  const rounded = Math.round(rise);
  const perishable = PERISHABLE.test(d.item);
  const weeks = perishable ? 1 : 4;
  const units = Math.max(1, Math.round((monthlyUnits / 4) * weeks));
  return {
    item: d.item,
    monthlyUnits,
    unitNow: Math.round(unitNow),
    monthlySpend,
    rise: rounded,
    extraMonth: Math.round((monthlySpend * rounded) / 100),
    ahead: { weeks, units, saves: Math.round((units * unitNow * rounded) / 100) },
    perishable,
  };
}
