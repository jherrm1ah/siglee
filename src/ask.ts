/**
 * "Ask your records": a compact summary of the shop's own records, built on the device.
 * Gemini Nano answers from this summary, on the device. Nothing here is ever uploaded.
 */
import { money } from "./analyze.ts";
import type { Row } from "./records";

export interface Facts {
  from: string;
  to: string;
  sales: number;
  purchases: number;
  expenses: number;
  profit: number | null;
  top: { item: string; revenue: number; units: number }[];
  owed: { party: string; amount: number }[];
  bought: { item: string; spend: number; units: number }[];
  soldout: { item: string; days: number }[];
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

export function facts(rows: Row[]): Facts {
  const dates = rows.map((r) => r.date).sort();
  const sales = rows.filter((r) => r.type === "sale");
  const by = <K extends string>(list: Row[], key: (r: Row) => K) => {
    const m = new Map<K, Row[]>();
    for (const r of list) m.set(key(r), [...(m.get(key(r)) ?? []), r]);
    return [...m];
  };
  const withCost = sales.filter((r) => r.cost != null);
  const owed = new Map<string, number>();
  for (const r of rows) {
    if (!r.party) continue;
    if (r.type === "credit") owed.set(r.party, (owed.get(r.party) ?? 0) + r.qty * r.unitPrice);
    if (r.type === "payment") owed.set(r.party, (owed.get(r.party) ?? 0) - r.qty * r.unitPrice);
  }
  return {
    from: dates[0] ?? "",
    to: dates[dates.length - 1] ?? "",
    sales: sum(sales.map((r) => r.qty * r.unitPrice)),
    purchases: sum(rows.filter((r) => r.type === "purchase").map((r) => r.qty * r.unitPrice)),
    expenses: sum(rows.filter((r) => r.type === "expense").map((r) => r.qty * r.unitPrice)),
    profit: withCost.length ? sum(withCost.map((r) => r.qty * (r.unitPrice - (r.cost ?? 0)))) : null,
    top: by(sales, (r) => r.item)
      .map(([item, rs]) => ({ item, revenue: sum(rs.map((r) => r.qty * r.unitPrice)), units: sum(rs.map((r) => r.qty)) }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6),
    owed: [...owed].filter(([, a]) => a > 0.5).map(([party, amount]) => ({ party, amount })).sort((a, b) => b.amount - a.amount),
    bought: by(rows.filter((r) => r.type === "purchase"), (r) => r.item)
      .map(([item, rs]) => ({ item, spend: sum(rs.map((r) => r.qty * r.unitPrice)), units: sum(rs.map((r) => r.qty)) }))
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 6),
    soldout: by(rows.filter((r) => r.type === "soldout"), (r) => r.item).map(([item, rs]) => ({ item, days: new Set(rs.map((r) => r.date)).size })),
  };
}

/** The summary Gemini Nano is given, as plain lines. */
export function summary(f: Facts, currency: string): string {
  const m = (n: number) => money(n, currency);
  return [
    `Records from ${f.from} to ${f.to}.`,
    `Total sales ${m(f.sales)}. Purchases ${m(f.purchases)}. Other expenses ${m(f.expenses)}.`,
    f.profit != null ? `Gross profit on sales with a known cost: ${m(f.profit)}.` : "",
    `Best sellers by money: ${f.top.map((t) => `${t.item} ${m(t.revenue)} (${t.units} units)`).join("; ") || "none"}.`,
    `Biggest purchases: ${f.bought.map((b) => `${b.item} ${m(b.spend)} (${b.units} units)`).join("; ") || "none"}.`,
    `Customers who still owe: ${f.owed.map((o) => `${o.party} ${m(o.amount)}`).join("; ") || "nobody"}.`,
    f.soldout.length ? `Sold out: ${f.soldout.map((s) => `${s.item} on ${s.days} days`).join("; ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export const QUESTIONS = ["Who still owes me money?", "What sells best?", "How much profit did I make?", "Where does my money go?"];

/** Simple answers worked out on the device when Gemini Nano isn't available. */
export function answerWithoutAI(q: string, f: Facts, currency: string): string {
  const t = rawAnswer(q, f, currency);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function rawAnswer(q: string, f: Facts, currency: string): string {
  const m = (n: number) => money(n, currency);
  const s = q.toLowerCase();
  if (/owe|debt|credit|pay me|unpaid/.test(s))
    return f.owed.length ? `${f.owed.map((o) => `${o.party} owes ${m(o.amount)}`).join(", ")}.${f.owed.length > 1 ? ` Together that's ${m(sum(f.owed.map((o) => o.amount)))}.` : ""}` : "Nobody owes you money in these records.";
  if (/best|most|top|popular|sell/.test(s))
    return f.top.length ? `${f.top[0]!.item} brings in the most: ${m(f.top[0]!.revenue)} from ${f.top[0]!.units} sold. Next: ${f.top.slice(1, 3).map((t) => `${t.item} (${m(t.revenue)})`).join(", ") || "nothing else yet"}.` : "There are no sales in these records yet.";
  if (/profit|margin|make|earn/.test(s))
    return f.profit != null ? `On sales where the cost is known, you kept ${m(f.profit)} out of ${m(f.sales)} in sales, before other expenses of ${m(f.expenses)}.` : `Sales were ${m(f.sales)}. Add a cost column to see profit.`;
  if (/spend|spent|cost|expense|money go|buy|bought/.test(s))
    return `You spent ${m(f.purchases)} on stock and ${m(f.expenses)} on other expenses. Most went on ${f.bought.slice(0, 3).map((b) => `${b.item} (${m(b.spend)})`).join(", ") || "nothing yet"}.`;
  return `Without Gemini Nano, Siglee can answer about debts, best sellers, profit and spending. Try: "${QUESTIONS[0]}"`;
}
