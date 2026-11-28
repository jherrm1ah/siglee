import assert from "node:assert/strict";
import { test } from "node:test";
import { discover, sampleSignals } from "../src/collective.ts";

test("the collective sees what no single shop can", () => {
  const sig = sampleSignals();
  const d = discover(sig);
  console.log(d.map((x) => `${x.title} | ${x.cities.join(", ")} | ${x.band} | ${x.agreement}`).join("\n"));
  const tomato = d.find((x) => x.id === "cost:tomato")!;
  assert.deepEqual([...tomato.cities].sort(), ["Jakarta", "Lagos", "Nairobi"]);
  assert.match(tomato.title, /3 cities on 2 continents/);
  const oil = d.find((x) => x.id === "cost:cooking oil")!;
  assert.deepEqual([...oil.cities].sort(), ["Jakarta", "Mexico City", "São Paulo"]);
  assert.ok(!d.some((x) => x.id === "cost:flour" || x.id === "cost:rice"), "steady prices are not discoveries");
  assert.ok(sig.every((s) => s.sample), "sample data is labelled");
  // Signals carry nothing personal.
  assert.deepEqual(Object.keys(sig[0]!).sort(), ["at", "band", "city", "country", "item", "kind", "mid", "period", "sample"]);
});

test("prices near you: one country's cities, per item", async () => {
  const { localPrices, countriesWithSignals } = await import("../src/collective.ts");
  const sig = sampleSignals();
  const ng = localPrices(sig, "Nigeria");
  console.log(ng.map((p) => `${p.item} ${p.band}: ${p.cities.map((c) => `${c.city} ${Math.round(c.mid)}%`).join(", ")}`).join("\n"));
  assert.equal(ng[0]!.item, "tomato");
  assert.equal(ng[0]!.cities[0]!.city, "Lagos");
  assert.ok(ng.every((p) => p.cities.every((c) => ["Lagos", "Ibadan", "Kaduna"].includes(c.city))));
  assert.ok(localPrices(sig, "Brazil").find((p) => p.item === "cooking oil")!.mid >= 10);
  assert.ok(countriesWithSignals(sig).includes("Kenya"));
});

test("privacy floor: a city needs at least 5 shops before it shows", async () => {
  const { localPrices, MIN_CROWD } = await import("../src/collective.ts");
  const base = { kind: "cost" as const, band: "+20–25%", mid: 22.5, period: "2 weeks", country: "Ghana", sample: false, at: 0 };
  const few = Array.from({ length: MIN_CROWD - 1 }, () => ({ ...base, item: "yam", city: "Tamale" }));
  const many = Array.from({ length: MIN_CROWD }, () => ({ ...base, item: "yam", city: "Accra" }));
  const p = localPrices([...few, ...many], "Ghana");
  assert.deepEqual(p[0]!.cities.map((c) => c.city), ["Accra"], "Tamale (4 shops) stays hidden");
  assert.equal(p[0]!.hidden, 1);
  assert.equal(localPrices(few, "Ghana").length, 0, "one small town alone shows nothing");
});
