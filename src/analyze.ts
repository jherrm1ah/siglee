/**
 * Finds patterns in a shop's records, entirely on the device. Plain,
 * testable arithmetic: Gemini Nano then words the findings and turns them
 * into today's moves, but the numbers always come from here.
 */
import type { Row } from "./records";

export type FindingKind = "cost" | "margin" | "credit" | "soldout" | "duplicate" | "weekday";

export interface Signal {
  /** What changed, in general terms: e.g. "tomato". */
  item: string;
  kind: "cost" | "demand";
  /** Rounded band, e.g. "+20–25%". */
  band: string;
  /** Midpoint of the band, for aggregating. */
  mid: number;
  period: string;
  city: string;
}

export interface Finding {
  id: string;
  kind: FindingKind;
  title: string;
  detail: string;
  /** Rough money at stake (local currency), for ordering. */
  stake: number;
  /** A shareable, anonymous signal, if this finding could help others. */
  signal?: Omit<Signal, "city">;
  /** Numbers behind it, for Nano and for "Why?". */
  facts: Record<string, string | number>;
  /** A small chart drawn from the records: weekly values, oldest first. */
  series?: { label: string; values: number[]; unit: "money" | "pct" };
}

/** Weekly averages over the last `weeks` weeks (oldest first); empty weeks carry the previous value. */
export function weekly(rows: Row[], end: number, value: (r: Row) => number | null, weeks = 5): number[] {
  const out: number[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const xs = rows.filter((r) => {
      const age = end - t(r.date);
      return age >= w * 7 * DAY && age < (w + 1) * 7 * DAY;
    }).map(value).filter((v): v is number => v != null && Number.isFinite(v));
    out.push(xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : (out.at(-1) ?? 0));
  }
  return out.map((v) => Math.round(v * 10) / 10);
}

const DAY = 86_400_000;
const t = (d: string) => Date.parse(`${d}T00:00:00Z`);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : 0);
const WEEKDAYS = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];

/** Rounds a change into a 5-point band, so a shared signal never reveals an exact figure. */
export function band(p: number): { band: string; mid: number } {
  const sign = p < 0 ? "−" : "+";
  const a = Math.abs(p);
  const lo = Math.floor(a / 5) * 5;
  return { band: `${sign}${lo}–${lo + 5}%`, mid: (p < 0 ? -1 : 1) * (lo + 2.5) };
}

function supplierOf(rs: Row[]): string | undefined {
  const n = new Map<string, number>();
  for (const r of rs) if (r.party) n.set(r.party, (n.get(r.party) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0];
}

export function money(n: number, currency = "₦"): string {
  return `${currency}${Math.round(n).toLocaleString("en-US")}`;
}

export function analyze(rows: Row[], opts: { today?: string; currency?: string } = {}): Finding[] {
  if (!rows.length) return [];
  const cur = opts.currency ?? "₦";
  const end = opts.today ? t(opts.today) : Math.max(...rows.map((r) => t(r.date)));
  const recent = (r: Row) => end - t(r.date) < 14 * DAY;
  const before = (r: Row) => end - t(r.date) >= 14 * DAY && end - t(r.date) < 28 * DAY;
  const out: Finding[] = [];

  // 1. What you pay for things: up or down over the last 2 weeks.
  const bought = new Map<string, Row[]>();
  for (const r of rows.filter((r) => r.type === "purchase")) bought.set(r.item, [...(bought.get(r.item) ?? []), r]);
  for (const [item, rs] of bought) {
    const now = avg(rs.filter(recent).map((r) => r.unitPrice));
    const then = avg(rs.filter(before).map((r) => r.unitPrice));
    if (!now || !then) continue;
    const p = pct(now, then);
    if (Math.abs(p) < 8) continue;
    const spend = rs.filter(recent).reduce((s, r) => s + r.qty * r.unitPrice, 0);
    const b = band(p);
    out.push({
      id: `cost:${item}`,
      kind: "cost",
      title: `${cap(item)} cost ${p > 0 ? "up" : "down"} ${Math.abs(p)}% in 2 weeks`,
      detail: `You now pay about ${money(now, cur)} a unit, up from ${money(then, cur)}.`,
      stake: Math.abs(spend * (p / 100)),
      signal: { item, kind: "cost", band: b.band, mid: b.mid, period: "2 weeks" },
      facts: {
        item,
        now: Math.round(now),
        before: Math.round(then),
        change_pct: p,
        monthly_units: rs.filter((r) => end - t(r.date) < 28 * DAY).reduce((s, r) => s + r.qty, 0),
        ...(supplierOf(rs.filter(recent)) ? { supplier: supplierOf(rs.filter(recent))! } : {}),
      },
      series: { label: `${cap(item)} cost per unit, last 5 weeks`, values: weekly(rs, end, (r) => r.unitPrice), unit: "money" },
    });
  }

  // 2. Margins on what you sell (when the records include a cost per unit).
  const sold = new Map<string, Row[]>();
  for (const r of rows.filter((r) => r.type === "sale" && r.cost != null)) sold.set(r.item, [...(sold.get(r.item) ?? []), r]);
  for (const [item, rs] of sold) {
    const m = (xs: Row[]) => {
      const rev = xs.reduce((s, r) => s + r.qty * r.unitPrice, 0);
      const cost = xs.reduce((s, r) => s + r.qty * (r.cost ?? 0), 0);
      return rev ? Math.round(((rev - cost) / rev) * 100) : 0;
    };
    const now = m(rs.filter(recent));
    const then = m(rs.filter(before));
    if (!rs.some(recent) || !rs.some(before) || then - now < 5) continue;
    const price = Math.round(avg(rs.filter(recent).map((r) => r.unitPrice)));
    const unitCost = avg(rs.filter(recent).map((r) => r.cost ?? 0));
    const fair = Math.ceil(unitCost / (1 - then / 100) / 50) * 50;
    const lost = rs.filter(recent).reduce((s, r) => s + r.qty * r.unitPrice, 0) * ((then - now) / 100);
    out.push({
      id: `margin:${item}`,
      kind: "margin",
      title: `${cap(item)} margin fell from ${then}% to ${now}%`,
      detail: `Costs went up but the price stayed at ${money(price, cur)}. About ${money(fair, cur)} would bring it back.`,
      stake: lost,
      facts: { item, margin_now: now, margin_before: then, price, suggested_price: fair },
      series: { label: `${cap(item)} margin, last 5 weeks`, values: weekly(rs, end, (r) => (r.unitPrice ? ((r.unitPrice - (r.cost ?? 0)) / r.unitPrice) * 100 : null)), unit: "pct" },
    });
  }

  // 3. Money owed: credit sales not yet paid.
  const owed = new Map<string, { amount: number; oldest: number }>();
  for (const r of rows.filter((r) => r.party && (r.type === "credit" || r.type === "payment")).sort((a, b) => t(a.date) - t(b.date))) {
    const o = owed.get(r.party!) ?? { amount: 0, oldest: 0 };
    if (r.type === "credit") {
      if (o.amount <= 0) o.oldest = t(r.date);
      o.amount += r.qty * r.unitPrice;
    } else o.amount -= r.qty * r.unitPrice;
    owed.set(r.party!, o);
  }
  for (const [party, o] of owed) {
    const days = Math.round((end - o.oldest) / DAY);
    if (o.amount <= 0 || days < 21) continue;
    out.push({
      id: `credit:${party}`,
      kind: "credit",
      title: `${party} hasn't paid in ${days} days`,
      detail: `${money(o.amount, cur)} outstanding.`,
      stake: o.amount,
      facts: { party, amount: Math.round(o.amount), days },
    });
  }

  // 4. Selling out at the same time on the same weekday.
  const outs = new Map<string, Row[]>();
  for (const r of rows.filter((r) => r.type === "soldout")) {
    const k = `${r.item}|${new Date(t(r.date)).getUTCDay()}`;
    outs.set(k, [...(outs.get(k) ?? []), r]);
  }
  for (const [k, rs] of outs) {
    if (rs.length < 3) continue;
    const [item, wd] = k.split("|");
    const times = rs.map((r) => r.time).filter(Boolean) as string[];
    const latest = times.sort().at(-1);
    const daily = avg(rows.filter((r) => r.type === "sale" && r.item === item).map((r) => r.qty));
    out.push({
      id: `soldout:${k}`,
      kind: "soldout",
      title: `${cap(item!)} sells out${latest ? ` by ${clock(latest)}` : ""} on ${WEEKDAYS[Number(wd)]}`,
      detail: `It happened ${rs.length} weeks in a row. You could probably sell more.`,
      stake: daily * avg(rows.filter((r) => r.type === "sale" && r.item === item).map((r) => r.unitPrice)) * 0.3,
      signal: { item: item!, kind: "demand", band: "+sells out", mid: 1, period: WEEKDAYS[Number(wd)]!.slice(0, -1) },
      facts: { item: item!, weekday: WEEKDAYS[Number(wd)]!, times: rs.length, by: latest ?? "" },
    });
  }

  // 5. Charged twice: the same reference and amount more than once.
  const seen = new Map<string, Row[]>();
  for (const r of rows.filter((r) => (r.type === "expense" || r.type === "purchase") && r.ref)) {
    const k = `${r.ref}|${r.qty * r.unitPrice}`;
    seen.set(k, [...(seen.get(k) ?? []), r]);
  }
  for (const [, rs] of seen) {
    if (rs.length < 2) continue;
    const r = rs[0]!;
    out.push({
      id: `dup:${r.ref}`,
      kind: "duplicate",
      title: `Charged twice on ${shortDate(r.date)}`,
      detail: `${money(r.qty * r.unitPrice, cur)} for ${r.item}, same reference ${r.ref}.`,
      stake: r.qty * r.unitPrice * (rs.length - 1),
      facts: { item: r.item, amount: r.qty * r.unitPrice, ref: r.ref ?? "", date: r.date },
    });
  }

  // 6. A weak day of the week.
  const byDay = new Map<number, Map<string, number>>();
  for (const r of rows.filter((r) => r.type === "sale" || r.type === "credit")) {
    const wd = new Date(t(r.date)).getUTCDay();
    const m = byDay.get(wd) ?? new Map<string, number>();
    m.set(r.date, (m.get(r.date) ?? 0) + r.qty * r.unitPrice);
    byDay.set(wd, m);
  }
  const dayAvg = [...byDay].map(([wd, m]) => ({ wd, v: avg([...m.values()]), n: m.size })).filter((d) => d.n >= 2);
  if (dayAvg.length >= 5) {
    const all = avg(dayAvg.map((d) => d.v));
    const low = dayAvg.reduce((a, b) => (b.v < a.v ? b : a));
    const p = pct(low.v, all);
    if (p <= -25)
      out.push({
        id: `weekday:${low.wd}`,
        kind: "weekday",
        title: `${WEEKDAYS[low.wd]} are ${Math.abs(p)}% below your average`,
        detail: `About ${money(low.v, cur)} in sales against ${money(all, cur)} on a typical day.`,
        stake: (all - low.v) * 0.3,
        facts: { weekday: WEEKDAYS[low.wd]!, day_sales: Math.round(low.v), average: Math.round(all), change_pct: p },
      });
  }

  return out.sort((a, b) => b.stake - a.stake);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const clock = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  const hr = ((h ?? 0) + 11) % 12 + 1;
  return `${hr}${m ? `:${String(m).padStart(2, "0")}` : ""}${(h ?? 0) < 12 ? "am" : "pm"}`;
};
const shortDate = (d: string) => new Date(t(d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
