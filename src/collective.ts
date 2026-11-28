/**
 * The collective: anonymous signals from many shops, and the patterns no
 * single shop could see. Only signals (item, rounded band, period, city) are
 * ever stored or compared; never anyone's records.
 *
 * Until enough real shops contribute, Siglee starts from clearly labelled
 * SAMPLE signals (generated here, deterministically) so the collective can be
 * seen working. Real signals shared from the app are added on top.
 */
import { band, type Signal } from "./analyze.ts";

export interface StoredSignal extends Signal {
  country: string;
  /** Sample (demo) data or shared by a real shop. */
  sample: boolean;
  at: number;
}

export const CITIES: { city: string; country: string }[] = [
  { city: "Lagos", country: "Nigeria" },
  { city: "Ibadan", country: "Nigeria" },
  { city: "Kaduna", country: "Nigeria" },
  { city: "Nairobi", country: "Kenya" },
  { city: "Mombasa", country: "Kenya" },
  { city: "Accra", country: "Ghana" },
  { city: "Jakarta", country: "Indonesia" },
  { city: "Surabaya", country: "Indonesia" },
  { city: "Dhaka", country: "Bangladesh" },
  { city: "São Paulo", country: "Brazil" },
  { city: "Mexico City", country: "Mexico" },
];

const countryOf = (city: string) => CITIES.find((c) => c.city === city)?.country ?? "";

/**
 * Sample world (demo data): tomato costs rising in Lagos, Nairobi and Jakarta;
 * cooking oil rising in São Paulo, Mexico City and Jakarta; flour and rice
 * steady; bread selling out on Fridays in many cities. Beyond food: cement,
 * iron rods and paint rising in some cities, cooking gas and fertilizer rising
 * across continents, bar soap up in East Africa and Dhaka; the rest steady.
 */
export function sampleSignals(now = Date.parse("2026-11-27T12:00:00Z")): StoredSignal[] {
  let seed = 42;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const out: StoredSignal[] = [];
  const add = (item: string, city: string, p: number, kind: Signal["kind"] = "cost", period = "2 weeks") => {
    const b = kind === "demand" ? { band: "+sells out", mid: 1 } : band(p);
    out.push({ item, kind, band: b.band, mid: b.mid, period, city, country: countryOf(city), sample: true, at: now - Math.floor(rnd() * 10) * 86_400_000 });
  };
  const spread = (base: number, w = 6) => base + (rnd() * 2 - 1) * w;
  const shopsIn = (city: string) => ({ Lagos: 34, Nairobi: 26, Jakarta: 30, Ibadan: 18, Kaduna: 16, Mombasa: 12, Accra: 14, Surabaya: 16, Dhaka: 18, "São Paulo": 16, "Mexico City": 18 })[city] ?? 10;
  for (const { city } of CITIES) {
    const n = shopsIn(city);
    const rising = ["Lagos", "Nairobi", "Jakarta"].includes(city);
    for (let i = 0; i < Math.round(n * 0.55); i++) add("tomato", city, rising ? spread(21) : spread(2, 5));
    const oil = ["São Paulo", "Mexico City", "Jakarta"].includes(city);
    for (let i = 0; i < Math.round(n * 0.3); i++) add("cooking oil", city, oil ? spread(13, 4) : spread(1, 4));
    for (let i = 0; i < Math.round(n * 0.3); i++) add("flour", city, spread(1, 4));
    for (let i = 0; i < Math.round(n * 0.25); i++) add("rice", city, spread(2, 3));
    if (rnd() < 0.85) for (let i = 0; i < Math.round(n * 0.35); i++) add("bread", city, 0, "demand", "Friday");
  }
  // Beyond food: hardware stores, household shops, gas sellers and farm suppliers (their own sample shops).
  seed = 4242;
  const story = (item: string, perShop: number, shops: (n: number) => number, risingIn: string[], rise: number, w = 4) => {
    for (const { city } of CITIES) {
      const n = Math.round(shops(shopsIn(city)) * perShop);
      for (let i = 0; i < n; i++) add(item, city, risingIn.includes(city) ? spread(rise, w) : spread(1.5, 3));
    }
  };
  const hardware = (n: number) => Math.round(n * 0.6);
  const household = (n: number) => Math.round(n * 0.45);
  const energy = (n: number) => Math.round(n * 0.45);
  const farm = (n: number) => Math.round(n * 0.45);
  story("cement", 0.9, hardware, ["Lagos", "Accra", "Dhaka"], 17);
  story("iron rods", 0.6, hardware, ["Kaduna", "Accra", "Surabaya"], 13);
  story("paint", 0.6, hardware, ["Lagos", "Nairobi", "Mexico City"], 12);
  story("tiles", 0.5, hardware, [], 0);
  story("roofing sheets", 0.45, hardware, [], 0);
  story("bar soap", 0.7, household, ["Nairobi", "Mombasa", "Dhaka"], 11, 3);
  story("detergent", 0.7, household, [], 0);
  story("cooking gas", 0.9, energy, ["Nairobi", "Mombasa", "Accra", "Dhaka"], 18);
  story("kerosene", 0.6, energy, [], 0);
  story("fertilizer", 0.9, farm, ["Kaduna", "Nairobi", "Dhaka", "São Paulo"], 16);
  story("seeds", 0.6, farm, [], 0);
  // More market staples, from the same food sellers.
  const food = (n: number) => Math.round(n * 0.5);
  story("crayfish", 0.7, food, ["Lagos", "Ibadan", "Accra"], 14);
  story("plantain", 0.6, food, [], 0);
  story("potato", 0.5, food, [], 0);
  story("fish", 0.6, food, [], 0);
  story("beef", 0.5, food, [], 0);
  return out;
}

/** How many distinct shops the sample world stands for (each contributes several signals). */
export const SAMPLE_SHOPS = 214 + 132 + 97 * 3; // food shops, hardware stores, household, gas sellers, farm suppliers

/**
 * Privacy floor: a city only counts once at least this many signals (shops)
 * agree, so no single shop's signal can ever be picked out, even in a small town.
 */
export const MIN_CROWD = 5;

export interface Discovery {
  id: string;
  item: string;
  kind: Signal["kind"];
  title: string;
  /** Cities where the signal is strong. */
  cities: string[];
  countries: string[];
  signals: number;
  /** Typical change across those cities, as a rounded band. */
  band: string;
  agreement: "High" | "Medium";
  /** Whether any real (non-sample) signals are part of it. */
  live: number;
  /** Typical change per city (for the chart), strongest first. */
  byCity: { city: string; mid: number; n: number }[];
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)]! : 0;
};

/** Patterns across everyone's signals: something rising in several cities at once. */
export function discover(signals: StoredSignal[]): Discovery[] {
  const out: Discovery[] = [];
  const byItem = new Map<string, StoredSignal[]>();
  for (const s of signals) byItem.set(`${s.kind}|${s.item}`, [...(byItem.get(`${s.kind}|${s.item}`) ?? []), s]);
  for (const [key, ss] of byItem) {
    const [kind, item] = key.split("|") as [Signal["kind"], string];
    const byCity = new Map<string, StoredSignal[]>();
    for (const s of ss) byCity.set(s.city, [...(byCity.get(s.city) ?? []), s]);
    if (kind === "cost") {
      const strong = [...byCity].filter(([, xs]) => xs.length >= MIN_CROWD && median(xs.map((x) => x.mid)) >= 10);
      if (strong.length < 2) continue;
      const mids = strong.flatMap(([, xs]) => xs.map((x) => x.mid));
      const agree = strong.flatMap(([, xs]) => xs).filter((x) => x.mid >= 10).length / strong.flatMap(([, xs]) => xs).length;
      const countries = [...new Set(strong.map(([c]) => countryOf(c) || c))];
      const cities = strong.map(([c]) => c).sort((a, b) => (byCity.get(b)?.length ?? 0) - (byCity.get(a)?.length ?? 0));
      const continents = new Set(countries.map(continentOf)).size;
      out.push({
        id: `cost:${item}`,
        item,
        kind,
        title: `${cap(item)} prices rising in ${cities.length} cities${continents > 1 ? ` on ${continents} continents` : ""} at once`,
        cities,
        countries,
        signals: strong.reduce((n, [, xs]) => n + xs.length, 0),
        band: band(median(mids)).band,
        agreement: agree >= 0.75 ? "High" : "Medium",
        live: strong.flatMap(([, xs]) => xs).filter((x) => !x.sample).length,
        byCity: [...byCity]
          .filter(([, xs]) => xs.length >= MIN_CROWD)
          .map(([city, xs]) => ({ city, mid: median(xs.map((x) => x.mid)), n: xs.length }))
          .sort((a, b) => b.mid - a.mid)
          .slice(0, 8),
      });
    } else {
      const cities = [...byCity].filter(([, xs]) => xs.length >= MIN_CROWD).map(([c]) => c);
      if (cities.length < 3) continue;
      const period = ss[0]?.period ?? "";
      out.push({
        id: `demand:${item}`,
        item,
        kind,
        title: `${cap(item)} selling out on ${period}s in ${cities.length} cities`,
        cities,
        countries: [...new Set(cities.map((c) => countryOf(c) || c))],
        signals: ss.filter((x) => cities.includes(x.city)).length,
        band: "sells out",
        agreement: cities.length >= 6 ? "High" : "Medium",
        live: ss.filter((x) => !x.sample).length,
        byCity: [...byCity].filter(([, xs]) => xs.length >= MIN_CROWD).map(([city, xs]) => ({ city, mid: xs.length, n: xs.length })).sort((a, b) => b.n - a.n).slice(0, 8),
      });
    }
  }
  return out.sort((a, b) => b.signals - a.signals);
}

const CONTINENT: Record<string, string> = { Nigeria: "Africa", Kenya: "Africa", Ghana: "Africa", Indonesia: "Asia", Bangladesh: "Asia", Brazil: "South America", Mexico: "North America" };
const continentOf = (country: string) => CONTINENT[country] ?? country;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface LocalPrice {
  item: string;
  /** Typical change across the area. */
  mid: number;
  band: string;
  cities: { city: string; mid: number; n: number }[];
  signals: number;
  /** Cities with signals, but too few shops yet to show (privacy floor). */
  hidden: number;
}

/** Prices near you: cost signals in one country (or everywhere), per item and city. */
export function localPrices(signals: StoredSignal[], country: string | "all"): LocalPrice[] {
  const inArea = signals.filter((s) => s.kind === "cost" && (country === "all" || s.country === country));
  const byItem = new Map<string, StoredSignal[]>();
  for (const s of inArea) byItem.set(s.item, [...(byItem.get(s.item) ?? []), s]);
  const out: LocalPrice[] = [];
  for (const [item, ss] of byItem) {
    const byCity = new Map<string, number[]>();
    for (const s of ss) byCity.set(s.city, [...(byCity.get(s.city) ?? []), s.mid]);
    const cities = [...byCity].filter(([, m]) => m.length >= MIN_CROWD).map(([city, m]) => ({ city, mid: median(m), n: m.length })).sort((a, b) => b.mid - a.mid);
    const hidden = [...byCity].filter(([, m]) => m.length < MIN_CROWD).length;
    if (!cities.length) continue;
    const shown = ss.filter((x) => cities.some((c) => c.city === x.city));
    const mid = median(shown.map((s) => s.mid));
    out.push({ item, mid, band: band(mid).band, cities, signals: shown.length, hidden });
  }
  // Biggest jump in any one city first, so what needs attention is at the top.
  return out.sort((a, b) => b.cities[0]!.mid - a.cities[0]!.mid || b.mid - a.mid);
}

/** Countries that have signals, most signals first. */
export function countriesWithSignals(signals: StoredSignal[]): string[] {
  const n = new Map<string, number>();
  for (const s of signals) if (s.country) n.set(s.country, (n.get(s.country) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}
