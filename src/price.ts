/**
 * Fair price check and estimated price, without anyone sharing a price.
 * The shop's own prices (private, on the device) are compared with the
 * network's rounded rate of change for the same product nearby.
 */
import type { Finding } from "./analyze.ts";
import { MIN_CROWD, type StoredSignal } from "./collective.ts";

export interface FairCheck {
  item: string;
  supplier?: string;
  /** Your own change over 2 weeks (percent). */
  yours: number;
  /** The market's typical change nearby (percent, middle of the band) and where it comes from. */
  market: { mid: number; lo: number; hi: number; where: string; shops: number };
  verdict: "above" | "in line" | "below";
  /** Extra paid per unit, and per month, beyond the market's rise (0 unless above). */
  extraPerUnit: number;
  extraMonth: number;
  /** Estimated price in 2 weeks if the market keeps its pace: a range. */
  next: { lo: number; hi: number };
  unitNow: number;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)]! : 0;
};

/** The market's change for an item: the shop's city if enough shops share there, else its country. */
export function marketFor(signals: StoredSignal[], item: string, city: string, country: string): FairCheck["market"] | null {
  const cost = signals.filter((s) => s.kind === "cost" && s.item === item);
  const here = cost.filter((s) => s.city === city);
  const pool = here.length >= MIN_CROWD ? here : cost.filter((s) => s.country === country);
  if (pool.length < MIN_CROWD) return null;
  const mid = median(pool.map((s) => s.mid));
  return { mid, lo: mid - 2.5, hi: mid + 2.5, where: here.length >= MIN_CROWD ? city : country, shops: pool.length };
}

/** Margin of tolerance above the market band before we call it overcharging. */
const SLACK = 3;

export function fairCheck(f: Finding, signals: StoredSignal[], city: string, country: string): FairCheck | null {
  if (f.kind !== "cost") return null;
  const item = String(f.facts.item);
  const market = marketFor(signals, item, city, country);
  if (!market) return null;
  const yours = Number(f.facts.change_pct);
  const before = Number(f.facts.before);
  const unitNow = Number(f.facts.now);
  const verdict = yours > market.hi + SLACK ? "above" : yours < market.lo - SLACK ? "below" : "in line";
  const extraPerUnit = verdict === "above" ? Math.round((before * (yours - market.mid)) / 100) : 0;
  const units = Number(f.facts.monthly_units ?? 0);
  // If the market keeps its pace for another 2 weeks. When you're above the market, expect it to settle at the market.
  const base = verdict === "above" ? before * (1 + market.mid / 100) : unitNow;
  return {
    item,
    supplier: f.facts.supplier ? String(f.facts.supplier) : undefined,
    yours,
    market,
    verdict,
    extraPerUnit,
    extraMonth: extraPerUnit * units,
    next: { lo: Math.round(base * (1 + Math.max(0, market.lo) / 100)), hi: Math.round(base * (1 + Math.max(0, market.hi) / 100)) },
    unitNow,
  };
}

export const fmtBand = (m: { lo: number; hi: number }) => `${m.lo < 0 ? "−" : "+"}${Math.abs(Math.round(m.lo))}–${Math.round(m.hi)}%`;
