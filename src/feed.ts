/**
 * "Just shared": a live, anonymous feed of signals as shops share them.
 * No names and no amounts: the kind of seller comes from the product's category,
 * the change is the rounded band that was shared, the time is just "today" or
 * "yesterday", and a city only appears once enough shops share there (MIN_CROWD).
 */
import { categoryOf, type CategoryId } from "./catalog.ts";
import { MIN_CROWD, type StoredSignal } from "./collective.ts";

export interface FeedItem {
  key: string;
  who: string;
  item: string;
  what: string;
  when: string;
  mine: boolean;
  sample: boolean;
  /** Shared in the last few minutes. */
  fresh: boolean;
}

const SELLER: Record<CategoryId, string> = {
  food: "A food seller",
  building: "A building materials seller",
  household: "A household goods shop",
  energy: "A gas and fuel seller",
  farm: "A farm supplier",
  phones: "A phone and accessory shop",
  other: "A shop",
};

const DAY = 86_400_000;
export function whenLabel(at: number, now: number, exact = true): string {
  if (exact && now - at < 10 * 60_000) return "just now";
  const d = Math.floor((startOfDay(now) - startOfDay(at)) / DAY);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 7 ? "this week" : "earlier";
}
const startOfDay = (t: number) => t - (t % DAY);

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const what = (s: { item: string; kind: string; band: string; mid: number; period: string }) =>
  s.kind === "demand" ? `${cap(s.item)} selling out on ${s.period}s` : Math.abs(s.mid) < 5 ? `${cap(s.item)} price steady` : `${cap(s.item)} cost ${s.band}`;

export function feed(
  signals: StoredSignal[],
  opts: { now: number; mine?: (StoredSignal & { at: number })[]; country?: string | "all"; category?: CategoryId | "all"; limit?: number },
): FeedItem[] {
  const { now, mine = [], country = "all", category = "all", limit = 6 } = opts;
  const fits = (s: { item: string; country: string }) => (category === "all" || categoryOf(s.item) === category) && (country === "all" || s.country === country);
  // Privacy floor: only cities where at least MIN_CROWD shops shared about this item.
  const crowd = new Map<string, number>();
  for (const s of signals) crowd.set(`${s.item}|${s.city}`, (crowd.get(`${s.item}|${s.city}`) ?? 0) + 1);
  const latest = new Map<string, StoredSignal>();
  for (const s of signals) {
    if (!fits(s) || (crowd.get(`${s.item}|${s.city}`) ?? 0) < MIN_CROWD) continue;
    const k = `${s.item}|${s.city}`;
    if (!latest.has(k) || latest.get(k)!.at < s.at) latest.set(k, s);
  }
  // Most recent first, and interesting (moving) signals before steady ones.
  const fresh = (s: StoredSignal) => (!s.sample && now - s.at < 10 * 60_000 ? 1 : 0);
  const ranked = [...latest.values()].sort((a, b) => fresh(b) - fresh(a) || startOfDay(b.at) - startOfDay(a.at) || Math.abs(b.mid) - Math.abs(a.mid));
  const out: FeedItem[] = mine
    .filter((m) => fits(m) && now - m.at < 7 * DAY)
    .sort((a, b) => b.at - a.at)
    .slice(0, 2)
    .map((m, i) => ({ key: `mine${i}`, who: "You shared", item: m.item, what: what(m), when: whenLabel(m.at, now), mine: true, sample: false, fresh: now - m.at < 10 * 60_000 }));
  const perItem = new Map<string, number>(out.map((m) => [m.item, 1]));
  for (const s of ranked) {
    if (out.length >= limit) break;
    if ((perItem.get(s.item) ?? 0) >= 1) continue; // variety: one line per product
    perItem.set(s.item, 1);
    out.push({ key: `${s.item}|${s.city}`, who: `${SELLER[categoryOf(s.item)]} in ${s.city}`, item: s.item, what: what(s), when: whenLabel(s.at, now, !s.sample), mine: false, sample: s.sample, fresh: !s.sample && now - s.at < 10 * 60_000 });
  }
  return out;
}
