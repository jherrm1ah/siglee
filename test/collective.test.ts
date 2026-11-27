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
