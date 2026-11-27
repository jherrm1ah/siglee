/**
 * Today's moves without AI: used when Gemini Nano isn't available, so the
 * owner always gets concrete decisions (still worked out on this device).
 */
import { money, type Finding } from "./analyze.ts";
import type { Discovery } from "./collective.ts";
import type { Move } from "./ai.ts";

export function movesWithoutAI(findings: Finding[], discoveries: Discovery[], city: string, currency = "₦"): Move[] {
  const out: Move[] = [];
  // Findings the collective explains come first: that's where the two sides meet.
  const shared = (f: Finding) => discoveries.some((d) => d.kind === "cost" && f.kind === "cost" && d.item === f.facts.item);
  const ordered = [...findings.filter(shared), ...findings.filter((f) => !shared(f))];
  for (const f of ordered) {
    if (out.length >= 4) break;
    const shared = discoveries.find((d) => d.kind === "cost" && f.kind === "cost" && d.item === f.facts.item);
    if (shared && Number(f.facts.change_pct) > 0) {
      out.push({ title: `Buy extra ${f.facts.item} this week`, why: `Prices are rising in ${shared.cities.length} cities, not just at your supplier.`, source: "collective" });
      out.push({ title: "Keep your supplier for now", why: `Shops in ${shared.cities.filter((c) => c !== city).slice(0, 2).join(" and ")} are paying more too.`, source: "collective" });
      continue;
    }
    if (f.kind === "margin") out.push({ title: `Raise ${f.facts.item} to ${money(Number(f.facts.suggested_price), currency)}`, why: `Brings your margin back to about ${f.facts.margin_before}%.`, source: "records" });
    else if (f.kind === "credit") out.push({ title: `Remind ${f.facts.party} about ${money(Number(f.facts.amount), currency)}`, why: `Outstanding for ${f.facts.days} days.`, source: "records" });
    else if (f.kind === "soldout") out.push({ title: `Make more ${f.facts.item} on ${f.facts.weekday}`, why: "It sold out week after week.", source: "records" });
    else if (f.kind === "duplicate") out.push({ title: "Ask for the double charge back", why: `Same reference ${f.facts.ref}, charged twice.`, source: "records" });
    else if (f.kind === "weekday") out.push({ title: `Try a ${String(f.facts.weekday).slice(0, -1)} offer`, why: `${f.facts.weekday} sales are ${Math.abs(Number(f.facts.change_pct))}% below average.`, source: "records" });
  }
  return out.slice(0, 4);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
